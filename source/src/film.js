// Replays: a recorded flight is played back on a fresh copy of its mission, and a director chooses where the cameras stand.
import * as THREE from 'three';
import {Mission} from './mission.js';
import {MissionView,PlayerView} from './view.js';
import {REGIONS} from './islands.js';
import {byId,VNAME} from './missions.js';
import {dailyDef,dayKey} from './daily.js';
import {pilotOf} from './look.js';
import {Save} from './extras.js';
import {Store} from './store.js';
import {clamp,lerp,ss,hyp,rng,noise,wrapPi,D2R,TAU,damp} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),HZ=30,W=28,ST=['','aim','fly','stuck','done'],UP=V(0,1,0);
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
// ------------------------------------------------------------------ recording
export const row=(v,s)=>[v.p.x,v.p.y,v.p.z,v.h,v.pitch,v.bank,v.v.x,v.v.y,v.v.z,v.thr||0,v.flare||0,v.sq||0,v.chute||0,v.flap||0,v.phase||0,v.grounded?1:0,v.rpm||0,v.va||0,v.hover||0,v.walk||0,v.crashed?1:0,v.spin||0,v.state||'',v.aim?.yaw||0,v.aim?.el||0,v.aim?.pow||0,s.x,s.y];
// things in a mission that move by their own rules
export function extras(m){let o=null;const S=(k,v)=>{(o||(o={}))[k]=v},R3=v=>Math.round(v*1e3)/1e3;if(m.race)S('a',[m.race.gi,...m.race.riv.map(a=>[a.p.x,a.p.y,a.p.z,a.h,a.pitch,a.bank].map(R3))]);if(m.smoke)S('m',1);if(m.drops?.length)S('d',m.drops.map(s=>[s.x,s.y,s.z,s.vx,s.vy,s.vz]));if(m.shots.length)S('s',m.shots.map(s=>[s.x,s.y,s.z,s.vx,s.vy,s.vz]));if(m.rocks.length)S('r',m.rocks.map(s=>[s.x,s.y,s.z]));if(m.ball)S('b',[m.ball.x,m.ball.y,m.ball.z,m.ball.vx,m.ball.vz]);
 if(m.boss){const b=m.boss;S('k',[b.x,b.y,b.z,b.h,b.st,b.t,b.key,b.dive,b.step,b.inv,b.hp])}if(m.forms){const f=m.forms[m.fi];S('f',f?[m.fi,f.cx,f.cz,f.y,f.rot,f.slot,f.R,f.in||0,f.d||0]:[m.fi])}return o}
// events keep plain values only; the thing they happened to is kept as its place in the mission's own list
const LIST={ring:['r','rings'],reveal:['r','rings'],pop:['b','balloons'],target:['q','targets'],pad:['q','pads'],padgone:['q','pads'],dip:['q','dips'],fireout:['q','fires']};
export function note(m,e,i){const p={};for(const k in e)if(k!=='t'&&['number','string','boolean'].includes(typeof e[k]))p[k]=e[k];const L=LIST[e.t];if(m.boards)p.bi=m.bi;return [i,e.t,L?m[L[1]].indexOf(e[L[0]]):-1,p]}
export const pack=R=>{const a=new Float32Array(R.length*W);R.forEach((r,i)=>{for(let k=0;k<W;k++)a[i*W+k]=k===22?Math.max(0,ST.indexOf(r[22])):r[k]});return a};
export const unpack=a=>Array.from({length:a.length/W|0},(_,i)=>{const r=Array.from(a.subarray(i*W,i*W+W));r[22]=ST[r[22]]||'';return r});
// ------------------------------------------------------------------ the director
const SIZE={stunt:4.4,glider:4.3,belt:2,gyro:3.9,plane:5,bird:2.6,hopper:2.5,diver:2.5,shell:1.9},NEAR={stunt:14,glider:12,belt:7.5,gyro:14,plane:16,bird:8.5,hopper:9,diver:8,shell:10};
// a camera bolted to the craft: where it sits and where it looks, in the craft's own directions (front is -z)
const RIG={stunt:[[2.6,.5,-3.3],[0,.35,.2]],glider:[[4.4,.55,-1.9],[0,-.65,.2]],belt:[[1.7,.75,-2.4],[0,.35,0]],gyro:[[2.1,.85,-3.1],[0,.1,.1]],plane:[[3.4,.75,-3.4],[0,.35,.2]],bird:[[1.5,.75,-2.5],[0,.05,.3]],hopper:[[1.8,.9,-2.7],[0,0,0]],diver:[[1.2,-.5,-2.5],[0,.1,0]],shell:[[1.2,.8,-2.6],[0,0,0]]};
const WT={ring:3,pop:4,target:5,pad:5,land:2,crash:9,board:8,goal:9,chute:6,takeoff:5,photo:3,formed:6,bosshit:6,bossdead:9,splash:4,dip:5,fireout:8,drop:4,fire:2,bounce:1};
export class Director{
 constructor(R,ev,m,w){this.R=R;this.w=w;this.kind=m.v.kind;this.D=(R.length-1)/HZ;this.r=rng(R.length*7+3);this.sz=SIZE[this.kind];this.nr=NEAR[this.kind];
  this.ev=ev.map(([i,k,n,p])=>({t:i/HZ,k,w:(WT[k]||0)+(k==='ring'&&['b','t'].includes(m.rings[n]?.kind)?2:0)+(k==='bounce'&&p.perfect?2:0),ring:k==='ring'?m.rings[n]:null,n,p})).filter(e=>e.w);const ld=this.ev.filter(e=>e.k==='land').pop();if(ld&&ld.t>this.D-16)ld.w=8;
  this.tn=R.map((a,i)=>i%15?0:w.inTunnel?.({x:a[0],y:a[1],z:a[2]})?1:0)}
 pos(t){const k=clamp(t*HZ,0,this.R.length-1),i=Math.min(this.R.length-2,k|0),A=this.R[Math.max(0,i)],B=this.R[i+1]||A,f=k-i;return V(lerp(A[0],B[0],f),lerp(A[1],B[1],f),lerp(A[2],B[2],f))}
 soft(t,s){const o=V();for(let i=-3;i<=3;i++)o.add(this.pos(t+i*s/3));return o.multiplyScalar(1/7)}
 rowAt(t){return this.R[clamp(Math.round(t*HZ),0,this.R.length-1)]}
 // direction of travel along the ground; the nose decides when it hardly moves
 dir(t,s=.6){const d=this.pos(t+s).sub(this.pos(t-s));const l=hyp(d.x,d.z),h=this.rowAt(t)[3],k=ss(1,5,l/(2*s));return V(lerp(Math.sin(h),l?d.x/l:0,k),0,lerp(-Math.cos(h),l?d.z/l:0,k)).normalize()}
 speed(t){return this.pos(t+.3).distanceTo(this.pos(t-.3))/.6}
 cave(t){return !!this.tn[clamp(Math.round(t*HZ/15)*15,0,this.tn.length-1)]}
 floor(x,z){return Math.max(0,this.w.hf.at(x,z))}
 // which parts of the flight are shown
 segs(cut){const D=this.D,E=this.ev;if(this.kind==='shell'){const o=E.filter(e=>e.k==='fire').map(f=>{const h=E.find(e=>e.t>f.t&&['board','splash'].includes(e.k)),n=E.find(e=>e.t>f.t&&e.k==='fire');return [Math.max(0,f.t-1.1),Math.min(D,h?h.t+1.7:f.t+6,n?n.t-1.15:D)]});return o.length?o:[[0,D]]}
  let a=0;const p0=this.pos(0);while(a<D-3&&this.pos(a).distanceTo(p0)<1.2)a+=.25;a=Math.max(0,a-1.6);if(!cut||D-a<34)return [[a,D]];
  const S=[[a,a+5],[D-9,D]],land=E.find(e=>(e.k==='land'||e.k==='crash')&&e.t>D-14);if(land)S[1][0]=Math.min(S[1][0],land.t-6);
  // the liveliest moments, kept apart from one another; quiet stretches are filled from fast or steep flying
  const C=E.filter(e=>e.t>a+8&&e.t<S[1][0]-3).map(e=>({t:e.t,w:e.w+E.filter(q=>Math.abs(q.t-e.t)<4).length*.6}));for(let t=a+9;t<S[1][0]-6;t+=4){const q=this.rowAt(t);C.push({t,w:Math.min(3.2,Math.abs(q[5])*1.6+this.speed(t)/40+(this.pos(t).y-this.floor(q[0],q[2])<16?1:0))})}
  C.sort((x,y)=>y.w-x.w);const T=[];for(const c of C){if(T.length>=5)break;if(T.every(x=>Math.abs(x-c.t)>8))T.push(c.t)}for(const t of T)S.push([t-3.4,t+2.6]);S.sort((x,y)=>x[0]-y[0]);
  const o=[];for(const s of S){const l=o[o.length-1];if(l&&s[0]<l[1]+1.5)l[1]=Math.max(l[1],s[1]);else o.push([Math.max(a,s[0]),Math.min(D,s[1])])}return o}
 plan(cut){this.cut=cut;const S=this.segs(cut);this.S=S;const out=[],D=this.D;let a='',b='';const put=s=>{out.push(s);b=a;a=s.k};
  S.forEach(([t0,t1],si)=>{let t=t0,g=0;while(t<t1-.05&&g++<200){const left=t1-t;let e=this.ev.filter(q=>q.t>t+1.3&&q.t<Math.min(t1,t+7.5)&&q.w>=3).sort((x,y)=>y.w-x.w)[0];if(e&&e.w<5&&(a==='gate'||this.r()<.35))e=null;
    let len=lerp(4.2,6.2,this.r()),K=null;if(this.kind==='shell'){const f=this.ev.find(q=>q.k==='fire'&&q.t>=t-.1&&q.t<t1);K=f?['muzzle']:['gate','chase'];len=f?f.t-t+1.15:left;e=this.ev.find(q=>q.k==='board'&&q.t>t&&q.t<=t1)||null;if(f)e=null}
    else if(si===0&&t===t0){K=['crane'];len=Math.min(5,left);e=null}
    else if(e&&e.t-t>5&&left>8){len=e.t-t-2.8;e=null}
    else if(e){K={land:['ground'],crash:['ground','heli'],pad:['ground'],ring:['gate'],pop:['gate','pass'],dip:['ground'],fireout:['heli','pass'],board:['gate'],takeoff:['ground'],chute:['heli','orbit'],goal:['orbit']}[e.k]||['heli','pass'];len=e.t-t+(e.k==='land'?2.2:1.3)}
    else if(this.ev.some(q=>q.k==='land'&&q.t<=t&&t-q.t<3)&&t1===D){K=['end'];len=left}
    if(left-len<2.2)len=left;put(this.choose(t,t+len,K,e,a,b));t+=len}});
  return this.shots=out}
 choose(t0,t1,K,e,a,b){const cave=this.cave((t0+t1)/2)||this.cave(t0)||this.cave(t1),all=cave?['trail','wing']:(K||['chase','wing','lead','orbit','heli','pass','pass']);let best=null;const pool=cave||K?all:all.filter(k=>k!==a&&k!==b);
  for(let i=0;i<(K?6:9);i++){const k=pool[K?i%pool.length:this.r()*pool.length|0],s=this.make(k,t0,t1,e,i);const q=this.seen(s)+this.r()*.18;if(!best||q>best.q)best={...s,q}}
  if(best.q<.62&&!cave){const s=this.make('chase',t0,t1,null,0);if(this.seen(s)>best.q)best=s}return best}
 make(k,t0,t1,e,i=0){const r=this.r,s={k,t0,t1,e},sd=i%2?1:-1,near=this.nr;s.sd=sd;s.f=r();const tm=e?e.t:(t0+t1)/2,P=this.pos(tm),d=this.dir(tm),q=V(-d.z,0,d.x),sp=this.speed(tm);
  if(k==='pass')s.p=P.clone().addScaledVector(q,sd*near*(.75+r()*.6)).addScaledVector(UP,lerp(-2.5,5,r())).addScaledVector(d,sp*.25);
  if(k==='gate'){const R=e?.ring;if(R)s.g=V(...R.p);s.p=P.clone().addScaledVector(d,near*.75+(R?R.r*.5:3)+sp*.18).addScaledVector(q,sd*(R?R.r*.55:near*.35)).addScaledVector(UP,lerp(-.5,3,r()));if(e?.k==='board'){const h=this.rowAt(t0)[3];s.g=P.clone();s.p=P.clone().add(V(-Math.sin(h+sd*.75)*25,4,Math.cos(h+sd*.75)*25))}}
  if(k==='ground'){s.p=P.clone().addScaledVector(d,near*.55+clamp(sp,0,22)*.35).addScaledVector(q,sd*near*(.35+.3*r()));s.p.y=Math.max(this.floor(s.p.x,s.p.z),this.w.ground(s.p.x,s.p.z,P.y+1).y)+.75}
  if(k==='heli'){s.hv=this.dir(tm,2.2);s.hv=V(-s.hv.z,0,s.hv.x).multiplyScalar(sd*near*2.5)}
  if(k==='orbit'||k==='end'){s.a=r()*TAU;s.sp=(k==='end'?.16:.32)*sd}
  if(k==='muzzle'){const h=this.rowAt(tm)[3];s.p=P.clone().add(V(-Math.sin(h+sd*.5)*17,5+r()*3,Math.cos(h+sd*.5)*17))}
  if(s.p&&k!=='ground')s.p.y=Math.max(s.p.y,this.floor(s.p.x,s.p.z)+1.5);return s}
 // where the camera is at time t: position, what it looks at, zoom, and roll
 at(s,t){const n=this.nr,P=this.pos(t),z=this.sz,zoom=(d,k=1.5,a=15,b=58)=>clamp(2*Math.atan(z*k/Math.max(1,d))/D2R,a,b),o={p:null,l:P,fov:50,roll:0};
  switch(s.k){
   case 'chase':{const d=this.dir(t,.9);o.p=this.soft(t,.25).addScaledVector(d,-n*.78).addScaledVector(V(-d.z,0,d.x),s.sd*n*.16).addScaledVector(UP,n*.2);o.l=P.clone().addScaledVector(d,5);o.fov=58;o.roll=this.kind==='shell'?0:clamp(-(this.kind==='stunt'?Math.sin(this.rowAt(t)[5]):this.rowAt(t)[5])*.18,-.3,.3);break}
   case 'trail':o.p=this.pos(t-n*.75/Math.max(5,this.speed(t))).addScaledVector(UP,.9);if(o.p.distanceTo(P)<3)o.p.addScaledVector(this.dir(t),-n*.6);o.fov=64;break;
   case 'lead':{const d=this.dir(t,.9);o.p=this.soft(t,.25).addScaledVector(d,n*.62).addScaledVector(V(-d.z,0,d.x),s.sd*n*.36).addScaledVector(UP,lerp(-.12,.14,s.f)*n);o.fov=46;break}
   case 'wing':{const a=this.rowAt(t),q=new THREE.Quaternion().setFromEuler(new THREE.Euler(this.mix(t,4),-this.mix(t,3,true),-this.mix(t,5),'YXZ')),R=RIG[this.kind];o.p=V(R[0][0]*s.sd,R[0][1],R[0][2]).applyQuaternion(q).add(P);o.l=V(...R[1]).applyQuaternion(q).add(P);o.up=UP.clone().applyQuaternion(q).lerp(UP,.35).normalize();o.fov=56;break}
   case 'orbit':case 'end':{const a=s.a+s.sp*(t-s.t0),R=n*(s.k==='end'?.72:.85),y=s.k==='end'?1.2+(t-s.t0)*.35:n*lerp(.05,.4,s.f);o.p=this.soft(t,.2).add(V(Math.cos(a)*R,y,Math.sin(a)*R));o.fov=48;break}
   case 'heli':o.p=this.soft(t,1.1).add(s.hv).addScaledVector(UP,n*.45);o.l=this.soft(t,.15);o.fov=zoom(n*2.5,1.75);break;
   case 'crane':{const k=ss(0,1,(t-s.t0)/(s.t1-s.t0)),d=this.dir(t,.9),a=lerp(1.25*s.sd,.25*s.sd,k),R=lerp(n*2.3,n*.85,k);o.p=this.soft(t,.25).add(V(-d.x*Math.cos(a)-d.z*Math.sin(a),0,-d.z*Math.cos(a)+d.x*Math.sin(a)).multiplyScalar(R)).addScaledVector(UP,lerp(n*1.05,n*.2,k));o.fov=lerp(44,56,k);break}
   default:{o.p=s.p.clone();const d=o.p.distanceTo(P);if(s.g){const k=clamp(1-Math.abs(t-s.e.t)/2.2)*.3;o.l=P.clone().lerp(s.g,k);o.fov=zoom(d,s.e?.ring?2.6:3,20,60)}else o.fov=s.k==='muzzle'?lerp(50,62,ss(-.2,.8,t-s.t1+1.15)):zoom(d,1.9)}}
  if(!['wing','trail'].includes(s.k)||!this.cave(t))if(s.k!=='trail'){const f=Math.max(this.floor(o.p.x,o.p.z),0)+.6;if(o.p.y<f)o.p.y=f}return o}
 mix(t,k,ang){const q=clamp(t*HZ,0,this.R.length-1),i=q|0,A=this.R[i][k],B=(this.R[i+1]||this.R[i])[k];return ang?A+wrapPi(B-A)*(q-i):lerp(A,B,q-i)}
 // share of the shot in which nothing stands between the camera and the pilot
 seen(s){let ok=0;const N=7;for(let i=0;i<N;i++){const t=lerp(s.t0+.05,s.t1-.05,i/(N-1)),o=this.at(s,t),P=this.pos(t),c=o.p,d=c.distanceTo(P);if(this.cave(t)&&s.k!=='trail'&&s.k!=='wing')continue;let bad=this.w.solids.hit(c.x,c.y,c.z,.5)||s.p&&d>(s.k==='muzzle'?400:150)||d<1.5;for(let j=1;j<10&&!bad&&!this.cave(t);j++){const f=j/10.5,x=lerp(c.x,P.x,f),y=lerp(c.y,P.y,f),z=lerp(c.z,P.z,f);if(this.w.hf.at(x,z)>y-.1||this.w.solids.hit(x,y,z,.15))bad=true}if(!bad&&this.w.flora?.blocks(c,P))bad=true;if(!bad)ok++}return ok/N}
 // time runs slowly through the best moments
 rate(t,s){let k=1;for(const e of this.ev)if(e.w>=5&&!['fire','photo'].includes(e.k)&&(s.e===e))k=Math.min(k,1-.66*clamp(1.35-Math.abs(t-e.t-.03)/.42));return k}
}
export const CAMS=[['auto','Director'],['chase','Behind'],['lead','In front'],['wing','On the craft'],['orbit','Circling'],['heli','Helicopter']];
// ------------------------------------------------------------------ playback, mixed into the game
export const filmPart={
 // the copy of the mission that acts out the recording
 filmReset(){this.w.restart(false);const w=this.w,F=this.F;F.mv?.dispose();const m=F.m=new Mission(this.def,w,this.pv.pd,{skill:F.k});const v0=m.v;m.v=F.v={kind:this.def.v,p:{x:0,y:0,z:0},v:{x:0,y:0,z:0},off:v0.off,base:v0.base,h0:v0.h0,aim:{yaw:0,el:0,pow:0},fuel:1,inf:true,get speed(){return Math.hypot(this.v.x,this.v.y,this.v.z)}};m.free=!!this.def.free;if(m.race)m.race.phase='film';F.mv=new MissionView(m,w,this.gfx.scene);F.ei=0;F.t=0;F.st=0;this.m=m;this.mv=F.mv;this.filmRow(0)},
 filmRow(t){const F=this.F,R=F.R,v=F.v,q=clamp(t*HZ,0,R.length-1),i=q|0,A=R[i],B=R[i+1]||A,f=q-i,L=k=>lerp(A[k],B[k],f);v.p.x=L(0);v.p.y=L(1);v.p.z=L(2);if(Math.abs(wrapPi(B[3]-A[3]))>1){const N=f<.5?A:B;v.h=N[3];v.pitch=N[4];v.bank=N[5]}else{v.h=A[3]+wrapPi(B[3]-A[3])*f;v.pitch=L(4);v.bank=A[5]+wrapPi(B[5]-A[5])*f}v.v.x=A[6];v.v.y=A[7];v.v.z=A[8];v.thr=A[9];v.flare=A[10];v.sq=L(11);v.chute=L(12);v.flap=A[13];v.phase=L(14);v.grounded=!!A[15];v.rpm=A[16];v.va=A[17];v.hover=A[18];v.walk=A[19];v.crashed=!!A[20];v.spin=L(21);v.state=A[22];v.aim.yaw=A[23];v.aim.el=A[24];v.aim.pow=A[25];v.phaseN=v.chute>0?'chute':'free';F.in={x:A[26],y:A[27]};
  const m=F.m,X=F.X[i],Y=F.X[i+1]||X,l=(a,b,k)=>lerp(a[k],(b||a)[k],f);m.shots=X?.s?X.s.map((s,n)=>({x:s[0]+s[3]*f/HZ,y:s[1]+s[4]*f/HZ,z:s[2]+s[5]*f/HZ,vx:s[3],vy:s[4],vz:s[5]})):[];m.drops=X?.d?X.d.map(s=>({x:s[0]+s[3]*f/HZ,y:s[1]+s[4]*f/HZ,z:s[2]+s[5]*f/HZ,vx:s[3],vy:s[4],vz:s[5]})):[];m.rocks=X?.r?X.r.map((s,n)=>({x:s[0],y:s[1],z:s[2]})):[];
  if(X?.b&&m.ball)Object.assign(m.ball,{x:l(X.b,Y.b,0),y:l(X.b,Y.b,1),z:l(X.b,Y.b,2),vx:X.b[3],vz:X.b[4]});if(X?.k&&m.boss){const a=X.k,b=Y.k;Object.assign(m.boss,{x:l(a,b,0),y:l(a,b,1),z:l(a,b,2),h:a[3],st:a[4],t:a[5],key:l(a,b,6),dive:a[7],step:l(a,b,8),inv:a[9],hp:a[10]})}
  if(X?.a&&m.race){m.race.gi=X.a[0];m.race.riv.forEach((a,k)=>{const P=X.a[k+1],Q=Y?.a?.[k+1]||P,fl=Math.abs(wrapPi(Q[3]-P[3]))>1;a.p.x=lerp(P[0],Q[0],f);a.p.y=lerp(P[1],Q[1],f);a.p.z=lerp(P[2],Q[2],f);a.v.x=(Q[0]-P[0])*HZ;a.v.y=(Q[1]-P[1])*HZ;a.v.z=(Q[2]-P[2])*HZ;a.h=fl?P[3]:P[3]+wrapPi(Q[3]-P[3])*f;a.pitch=lerp(P[4],Q[4],f);a.bank=P[5]+wrapPi(Q[5]-P[5])*f})}if(this.pv)this.pv.smokeOn=!!X?.m;
  if(X?.f&&m.forms){m.fi=X.f[0];const q=m.forms[m.fi];if(q&&X.f.length>1){const g=Y.f&&Y.f[0]===X.f[0]&&Y.f.length>1?Y.f:X.f;Object.assign(q,{cx:l(X.f,g,1),cz:l(X.f,g,2),y:l(X.f,g,3),rot:l(X.f,g,4),slot:X.f[5],R:X.f[6],in:X.f[7],d:X.f[8]})}}},
 // carry the mission from where it is to time t, in the same small steps it was flown in
 filmTo(t,quiet){const F=this.F,m=F.m;if(t<F.t-1e-6)this.filmReset();while(F.st<t){F.st+=1/60;m.t=F.st;for(const b of m.balloons){if(b.pop)continue;b.live+=1/60;if(b.vx||b.vy||b.vz){const dt=1/60;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const g=Math.max(0,this.w.hf.at(b.x,b.z))+b.r;b.vy-=7*dt;if(b.y<g){b.y=g;b.vy=Math.abs(b.vy)*.6+7;b.vx+=Math.sin(b.phase+b.live*3)*3;b.vz+=Math.cos(b.phase*2+b.live*3)*3}b.vx*=1-.12*dt;b.vz*=1-.12*dt}else if(b.bob)b.y=b.y0+Math.sin(b.live*.8+b.phase)*5}
   for(const q of m.targets)if(q.mv&&!q.hit){q.x=q.x0+Math.sin(m.t*.6+q.i)*26;q.y=q.y0+Math.sin(m.t*.9+q.i)*8}if(m.boards)m.boards.forEach((b,i)=>{if(b.mv){const a=Math.sin(m.t*.55+i)*b.mv;b.x=b.x0+Math.cos(b.h)*a;b.z=b.z0+Math.sin(b.h)*a}});
   while(F.ei<F.E.length&&F.E[F.ei][0]/HZ<=F.st){const e=F.E[F.ei++];if(!quiet)this.filmRow(F.st);this.filmEvent(e,quiet)}}F.t=t;this.filmRow(t)},
 filmEvent([i,k,n,p],quiet){const m=this.F.m,e={t:k,...p},L=LIST[k],o=L&&m[L[1]][n];if(L){if(!o)return;e[L[0]]=o}
  if(k==='ring'){o.done=true;if(o.next!==undefined)m.rings[o.next].on=true}else if(k==='timeout'){const r=m.rings.find(r=>r.kind==='t'&&r.on&&!r.done);if(r)r.on=false}else if(k==='pop'){m.pop(o);m.ev.length=0}else if(k==='target')o.hit=true;else if(k==='pad'){o.done=true;m.padI++;const q=m.pads[m.padI];if(q)q.dead=false}else if(k==='padgone')o.dead=true;else if(k==='dip')o.done=true;else if(k==='fireout')o.out=true;else if(k==='finish')m.state='done';else if(k==='thermdie')this.w.thermals.forEach(t=>t.off=true);if(p.bi!==undefined)m.bi=Math.min(p.bi,m.boards.length-1);
  if(!quiet&&!['note','photo','nofilm','empty','stall','reload','missed','pad','dry','full'].includes(k))this.event(e);if(!quiet&&k==='pad')this.au.fx('pad')},
 film({R,X,E,from,name,sub,k}){const w=this.w;this.F={k:k||this.m?.k?.id,R,X:X||[],E:E||[],from,m0:this.m,mv0:this.mv,flags:this.flags,cam0:[this.gfx.cam.position.clone(),this.gfx.cam.quaternion.clone(),this.gfx.cam.fov],wp:{pads:w.pads,th:w.thermals,wb:w.windBase,off:w.thermals.map(t=>t.off),dead:w.solids.all.filter(c=>c.tmp).map(c=>[c,c.dead])},cam:0,rate:1,play:true,D:(R.length-1)/HZ,show:4,name,sub};if(this.mv)this.mv.g.visible=false;if(this.ghost)this.ghost.pv.g.visible=this.ghost.pv.blob.visible=false;this.flags={...this.flags};this.mode='replay';this.hud.clear();this.pv.g.visible=this.pv.pilot.g.visible=true;this.filmReset();
  const F=this.F;F.dir=new Director(R,F.E,F.m,w);F.cut=F.D>45||this.def.v==='shell';F.dir.plan(F.cut);this.filmJump(F.dir.S[0][0]);this.au.play(this.def.v);this.au.setDuck(1);this.shake=0;this.filmUi();this.back=()=>this.endReplay()},
 replay(from='result'){if(this.rec.length<20){this.au.fx('no');return}const d=this.def,s=this.score;this.film({R:this.rec.slice(),X:this.recX.slice(),E:this.recE.slice(),from,name:d.free&&!d.race&&!d.show?'Free flight':d.name,sub:d.free?REGIONS[d.isle].name:`${REGIONS[d.isle].name}${s&&!s.fail?`, ${s.total} points`:''}`})},
 // back to whatever was on screen before
 filmEnd(){const F=this.F,w=this.w;if(!F)return;F.mv.dispose();this.m=F.m0;this.mv=F.mv0;this.flags=F.flags;if(this.mv)this.mv.g.visible=true;w.pads=F.wp.pads;w.thermals=F.wp.th;w.thermals.forEach((t,i)=>t.off=F.wp.off[i]);w.windBase=F.wp.wb;w.solids.all.forEach(c=>{if(c.tmp)c.dead=true});F.wp.dead.forEach(([c,d])=>c.dead=d);this.pv?.trails.forEach(t=>t.clear());this.w.camHole=null;this.gfx.lens=null;this.gfx.lp.free();const c=this.gfx.cam;c.up.set(0,1,0);c.position.copy(F.cam0[0]);c.quaternion.copy(F.cam0[1]);this.setFov(F.cam0[2]);if(this.pv&&this.m)this.pv.update(this.m.v,1/60,{fx(){},add(){}},{},w,null);this.toasts=[];this.F=null;return F.from},
 endReplay(){const f=this.filmEnd();if(f==='pause')return this.pause(true,'freplay');if(f==='result'){this.mode='result';this.again=true;this.airP&&(this.def.race||this.def.show)?this.airPanel(...this.airP):this.results();this.again=false;return}const go=this.filmBack;this.asPilot=null;this.clearFlight();this.gfx.wx.start('clear',this.w);this.mode='menu';this.au.play('menu');go?.()},
 filmJump(t){const F=this.F,back=t<F.t;this.filmTo(clamp(t,0,F.D),true);this.pv.trails.forEach(r=>r.clear());if(back)this.toasts=[];this.pv.update(F.v,1/30,{fx(){},add(){}},F.in,this.w,null);F.cx=null},
 // which shot covers time t, moving over the parts that were cut
 filmShot(){const F=this.F,S=F.dir.shots;let s=S.find(q=>F.t>=q.t0-1e-4&&F.t<q.t1);if(!s){s=S.find(q=>q.t0>F.t);if(!s)return null;this.filmJump(s.t0)}return s},
 filmStep(dt,inp){const F=this.F,c=this.gfx.cam,d=F.dir;F.show=Math.max(0,F.show-dt);if(inp.view)this.filmAct('cam');if(inp.photo)return this.photoOpen('replay');
  let s=this.filmShot();if(!s||F.t>=F.D-.02){this.endReplay();return null}
  const auto=F.cam===0,k=F.play?F.rate*(auto?d.rate(F.t,s):1):0;this.fdt=dt*k;if(k){const e=Math.min(F.D,F.t+dt*k);this.filmTo(e);this.pv.gust=0;this.pv.update(F.v,dt*k,this.fx,F.in,this.w,F.v.grounded&&F.m.state==='done'?F.mood||'cheer':null);s=this.filmShot()||s;F.m.ev.length=0}
  let sh=s;if(!auto){const kk=CAMS[F.cam][0];if(!F.own||F.own.k!==kk)F.own=d.make(kk,F.t,F.t+1e3,null,0);sh=F.own;if(kk==='heli'){const q=d.dir(F.t,2.4);F.hq=F.hq?.lerp(V(-q.z,0,q.x).multiplyScalar(-d.nr*2.5),1-Math.exp(-dt*k*.8))||V(-q.z,0,q.x).multiplyScalar(-d.nr*2.5);sh.hv=F.hq}if(d.cave(F.t)&&kk!=='wing')sh={...sh,k:'trail'}}else F.own=F.hq=null;
  const o=d.at(sh,F.t);c.up.copy(o.up||UP);c.position.copy(o.p);c.lookAt(o.l);if(o.roll)c.rotateZ(o.roll);this.w.camHole=o.p;const T=this.hh=(this.hh||0)+dt*(F.play?1:0),q=sh.p?.004:.0016;c.rotateX(noise(T*.7,3)*q);c.rotateY(noise(T*.6,9)*q*1.3);this.setFov(o.fov);
  // the background goes soft in close shots, on the better graphics settings
  const soft=sh.k==='wing'||sh.k==='lead'||sh.k==='end';this.gfx.lens=soft&&['high','ultra','ultraplus'].includes(this.gfx.q)?{f:o.p.distanceTo(F.v.p),k:.32,n:22}:null;this.filmDraw();return V(F.v.p.x,F.v.p.y,F.v.p.z)},
 filmUi(){const F=this.F,b=(a,t,x='')=>`<button class="fb" data-a="rp:${a}" ${x}>${t}</button>`;const D=F.D,ev=F.dir.ev.filter(e=>e.w>=3);const K=this.inp.device==='touch'?'':this.inp.device==='pad'?'A pauses, Y changes the camera, D-pad up opens photo mode, B goes back':'Space pauses, V changes the camera, P opens photo mode, Esc goes back';
  this.show(`<div class="film"><div class="lb"></div><div class="lb b"></div><div class="ft"><b>${esc(F.name)}</b><span>${esc(F.sub||'')}</span></div><div class="fc"><div class="tl" data-tl>${F.dir.S.map(s=>`<i style="left:${s[0]/D*100}%;width:${(s[1]-s[0])/D*100}%"></i>`).join('')}${ev.map(e=>`<u style="left:${e.t/D*100}%"></u>`).join('')}<b></b></div><div class="row">${b('play',F.play?'Pause':'Play','data-f')}${b('cam','Camera: '+CAMS[F.cam][1])}${this.def.v==='shell'?'':b('cut',F.cut?'Showing: highlights':'Showing: whole flight')}${b('rate','Speed: '+({1:'normal','0.5':'half','0.25':'quarter','2':'double'}[F.rate]))}${b('photo','Photo mode')}${b('close','Close')}<span>${K}</span></div></div></div>`);
  const tl=this.ui.querySelector('[data-tl]');tl.addEventListener('pointerdown',e=>{const go=q=>{const r=tl.getBoundingClientRect();this.filmSeek(clamp((q.clientX-r.left)/r.width)*D)};go(e);const mv=q=>go(q),up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up)};addEventListener('pointermove',mv);addEventListener('pointerup',up)});F.el={bar:tl.querySelector('b'),root:this.ui.querySelector('.film')}},
 filmDraw(){const F=this.F,e=F.el;if(!e)return;e.bar.style.left=F.t/F.D*100+'%';const on=F.show>0||!F.play;if(on!==F.on){F.on=on;e.root.classList.toggle('on',on)}},
 filmSeek(t){const F=this.F;if(!F)return;t=clamp(t,0,F.D-.1);if(F.cut&&!F.dir.shots.some(s=>t>=s.t0&&t<s.t1)){const n=F.dir.shots.filter(s=>s.t0<=t).pop()||F.dir.shots[0];t=t-n.t1<1?n.t0:(F.dir.shots.find(s=>s.t0>t)||n).t0}F.show=3.5;this.filmJump(t)},
 filmNav(n){const F=this.F;F.show=3.5;if(n==='left'||n==='right'){this.filmSeek(F.t+(n==='left'?-4:4));return true}if(n==='up'||n==='down'){this.filmAct('rate',n==='up'?1:-1);return true}if(n==='ok'){this.filmAct('play');return true}return false},
 filmAct(a,d=1){const F=this.F;if(!F)return;F.show=3.5;if(a==='play')F.play=!F.play;if(a==='cam'){F.cam=(F.cam+1)%CAMS.length;F.own=null}if(a==='rate'){const L=[.25,.5,1,2];F.rate=L[(L.indexOf(F.rate)+d+4)%4]}if(a==='cut'){F.cut=!F.cut;F.dir.plan(F.cut)}if(a==='photo')return this.photoOpen('replay');if(a==='close')return this.endReplay();const k=this.sel?.dataset.a;F.on=null;this.filmUi();const e=this.ui.querySelector(`[data-a="${k||'rp:'+a}"]`);if(e)this.focus(e)},
 // ---------------- best flights
 keepFlight(d,s){if(s.fail||d.free||this.rec.length<60)return;const F=this.save.films;if(F[d.id]&&F[d.id].s>s.total)return;const p=pilotOf(this.save);F[d.id]={s:s.total,d:dayKey(),t:Math.round(this.m.t*100)/100};for(const k in F)if(k.startsWith('daily-')&&k!==d.id){delete F[k];Store.del('flights',k)}Store.put('flights',d.id,{v:1,R:pack(this.rec),X:this.recX.slice(),E:this.recE.slice(),pilot:p,liv:this.save.livery,wx:this.def.wx,k:this.m.k.id})},
 filmDef(id){return byId[id]||(id==='daily-'+dayKey()?dailyDef():null)},
 filmList(){return Object.entries(this.save.films).map(([id,f])=>({id,...f,def:this.filmDef(id)})).filter(f=>f.def)},
 async watch(id,back){const d=this.filmDef(id),f=await Store.get('flights',id);if(!d||!f){this.au.fx('no');delete this.save.films[id];Save.save();return back?.()}const F=this.save.films[id]||{};this.filmBack=back;await this.loadWorld(d.isle,d.tod);this.asPilot={p:f.pilot,l:f.liv};this.setup(d);this.film({k:f.k||'normal',R:unpack(f.R),X:f.X,E:f.E,from:'watch',name:d.name,sub:`${f.pilot?.name||''}, ${F.s??''} points, ${REGIONS[d.isle].name}`})},
};
