// The living world of Free flight: now and then somebody calls on the radio. A dinghy adrift, a parcel, a rival who fancies a race,
// a fair letting its balloons go. Nothing has to be answered: fly over and help, or fly on. One at a time, never while in a story.
import * as THREE from 'three';
import {B} from './build.js';
import {propMat} from './gfx.js';
import {Pilot,POSES} from './actors.js';
import {PILOTS} from './look.js';
import {RIVALS} from './race.js';
import {CALLS,PARCELS} from './script.js';
import {CAST} from './story.js';
import {Leader} from './leader.js';
import {makeRival,moveRival,dropRival,restRival,hoop,beam} from './storyview.js';
import {REGIONS} from './islands.js';
import {org,AT} from './realm.js';
import {Save} from './extras.js';
import {clamp,lerp,hyp,TAU,fmtTime} from './util.js';
const R=Math.random,pick=a=>a[R()*a.length|0],FAST=['plane','gyro','stunt'],CRUISE={glider:15,belt:16,gyro:34,plane:38,stunt:50,bird:16,hopper:12};
// the voice of each island, and of anybody passing
const LOCAL={marisol:['marlow','pip'],nation:['baxter','pip'],frost:['drake','odile'],mikazuki:['lark','odile'],ixkaan:['rook','juno'],shoals:['pip','magpie'],cinder:['juno','odile'],aerie:['vane','drake']};
const SAY=CALLS,by=(t,who)=>t[who]||t.any;
const NAME={rescue:'Dinghy adrift',parcel:'Air mail',race:'Race offered',fair:'Balloons away',runaway:'Runaway balloon'},DONE={rescue:'Rescued',parcel:'Delivered',race:'Race won',fair:'Balloons caught',runaway:'Caught'};
const solo=()=>{const b=new B();b.solid=false;return b};
function dinghy(){const g=new THREE.Group(),b=solo();b.mt=0;for(const s of[-1,1])b.beam([s*.95,.2,-1.5],[s*.95,.2,1.5],.36,'#ff7a2a',{seg:10});b.beam([-.95,.2,1.5],[.95,.2,1.5],.36,'#ff7a2a',{seg:10});b.beam([-.95,.2,-1.5],[0,.3,-2.4],.34,'#ff7a2a',{seg:10});b.beam([.95,.2,-1.5],[0,.3,-2.4],.34,'#ff7a2a',{seg:10});b.box(0,.02,0,1.8,.12,3,'#3a3f45');b.beam([-.5,.35,.9],[-2.1,.1,.2],.05,'#c9975c',{seg:5});g.add(b.mesh(propMat));
 const p=new Pilot(pick(PILOTS),{lod:.5});p.set(POSES.wave,1,100);p.g.position.set(0,.12+.92*p.H,.1);g.add(p.g);g.userData.man=p;return g}
function ring(){const b=solo();b.mt=0;b.tor(0,0,0,.8,.2,'#fffaf0',{seg:30,tseg:9,rx:Math.PI/2});for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;b.sph(Math.cos(a)*.8,0,Math.sin(a)*.8,.27,'#e8452f',{sy:.82,seg:9})}return b.mesh(propMat)}
function balloonMesh(c,s=1){const b=solo();b.mt=-1;b.sph(0,0,0,1.5*s,c,{sy:1.18,seg:16});b.cone(0,-1.9*s,0,.22*s,.35*s,c,{seg:8});b.mt=0;b.beam([0,-2*s,0],[.15*s,-5*s,0],.025,'#f4efe4',{seg:3});return b.mesh(propMat)}
function weatherBalloon(){const b=solo();b.mt=-2;b.sph(0,8,0,4.6,'#d9e2e8',{sy:1.12,seg:26});b.cone(0,2.6,0,.8,1.4,'#c3ced6',{seg:12});b.mt=0;for(const [x,z] of[[-.6,-.6],[.6,-.6],[.6,.6],[-.6,.6]])b.beam([x*.3,2.6,z*.3],[x,-.6,z],.03,'#5d432c',{seg:4});b.box(0,-1.7,0,1.6,1.2,1.6,'#b98a5a');b.box(0,-.5,0,1.75,.16,1.75,'#7a5232');b.em=1.4;b.sph(0,-1.95,0,.16,'#ff5a3c',{seg:7});return b.mesh(propMat)}
const freeSky=G=>G.m&&G.def.free&&!G.def.race&&!G.def.show&&!G.tale&&!G.trek;
export const livingPart={
 get good(){return this.save.good||(this.save.good={n:0})},
 goodN(){return this.save.good?.n||0},
 lifeStart(){this.lifeEnd();if(freeSky(this)&&this.save.opts.calls!==false)this.hp={wait:24+R()*14,ev:null,q:[],cur:null,last:[]}},
 // whoever may call is drawn up before take-off and kept, because making a plane or a person in mid-air shows as a hitch
 lifeKit(){if(this.kit||this.save.opts.calls===false)return;const s=this.gfx.scene,g=new THREE.Group(),boat=dinghy(),R2=RIVALS.filter(r=>SAY.race.ask[r.id]).sort(()=>R()-.5).slice(0,2);g.visible=false;g.add(boat,ring());s.add(g);this.kit={g,boat,n:0,riv:R2.map(q=>{const o=makeRival(q.id,null,s);restRival(o);return o})}},
 lifeEnd(){const h=this.hp;if(h?.ev)this.lifeDrop();this.hp=null},
 lifeDrop(){const e=this.hp?.ev;if(!e)return;const K=this.kit;if(K&&e.d===K.boat)K.g.add(e.d);this.gfx.scene.remove(e.g);e.g.traverse(o=>{if(o.geometry&&!o.userData.keep)o.geometry.dispose()});if(e.riv)K?.riv.includes(e.riv)?restRival(e.riv):dropRival(e.riv,this.gfx.scene);this.hp.ev=null},
 // the pilot changes to another ride: a race is off, and the spring boots can't answer a call from up high
 lifeRide(v){const h=this.hp,e=h?.ev;if(!e||e.over)return;if(v==='hopper'){this.lifeDrop();h.wait=14}else if(e.kind==='race')this.lifeGone(SAY.race.gone)},
 // the crossing moves the origin: everything that hangs in the sky moves with it
 lifeShift(dx,dz){const e=this.hp?.ev;if(!e)return;e.x-=dx;e.z-=dz;for(const o of e.move||[]){o.x-=dx;o.z-=dz}if(e.lead){for(const p of e.lead.line)p[0]-=dx,p[2]-=dz;e.lead.p.x-=dx;e.lead.p.z-=dz;e.lead.w=this.w}e.w=this.w},
 say(who,s,md){const h=this.hp;if(h)h.q.push([who,s,md])},
 lifePick(){const v=this.m.v,k=v.kind,w=this.w,T=this.lifeCan(),L=this.hp.last;const c=T.filter(q=>!L.includes(q));return pick(c.length?c:T)},
 lifeCan(){const v=this.m.v,k=v.kind,w=this.w,o=[];o.push('parcel','parcel');if(k!=='hopper')o.push('rescue','rescue','runaway');if(FAST.includes(k))o.push('race','race');const f=(w.sites||[]).find(s=>s.k==='fest');if(f&&hyp(f.x-v.p.x,f.z-v.p.z)<(FAST.includes(k)?2200:900)&&k!=='hopper')o.push('fair','fair','fair');return o},
 lifeBegin(kind){const G=this,h=this.hp,v=this.m.v,w=this.w,who=pick(LOCAL[w.id]||['pip']),sl=!FAST.includes(v.kind),reach=v.kind==='hopper'?.35:sl?.5:1;let e=null;
  // somewhere ahead: between a and b metres off, tried in a widening fan
  const spot=(a,b,ok)=>{for(let i=0;i<70;i++){const t=v.h+(R()-.5)*(1.2+i*.09),d=lerp(a,b,R())*reach*(i>45?1.6:1),x=v.p.x+Math.sin(t)*d,z=v.p.z-Math.cos(t)*d;if(Math.abs(x)<w.def.size*.49&&Math.abs(z)<w.def.size*.49&&ok(x,z))return [x,z]}return null};
  const wet=(x,z)=>{for(let i=0;i<8;i++){const a=i/8*TAU;if(w.hf.at(x+Math.cos(a)*16,z+Math.sin(a)*16)>-2.4)return false}return w.hf.at(x,z)<-3&&!w.solids.hit(x,1,z,12)},air=(x,z)=>{const y=Math.max(0,w.hf.at(x,z));return y<v.p.y+140&&!w.solids.hit(x,y+34,z,26)&&!w.inTunnel?.({x,y,z})},hy=(x,z,k=34)=>Math.max(0,w.hf.at(x,z))+k,low=v.kind==='hopper'?9:34;
  const g=new THREE.Group();
  if(kind==='rescue'){const p=spot(450,1100,wet);if(!p)return false;const d=this.kit?.boat||dinghy();g.add(d);e={x:p[0],z:p[1],y:0,d,life:230};this.say(who,by(SAY.rescue.ask,who),'w')}
  else if(kind==='parcel'){const a=spot(320,650,air);if(!a)return false;let b=null;for(let i=0;i<60&&!b;i++){const t=R()*TAU,d=lerp(600,1300,R())*reach,x=a[0]+Math.cos(t)*d,z=a[1]+Math.sin(t)*d;if(Math.abs(x)<w.def.size*.47&&Math.abs(z)<w.def.size*.47&&air(x,z))b=[x,z]}if(!b)return false;const s=[a,b].map(p=>({x:p[0],z:p[1],y:hy(p[0],p[1],low)}));const H=s.map(p=>{const o=new THREE.Group(),q=hoop(11),c=hoop(10.2);c.rotation.x=Math.PI/2;o.add(q,c);const l=beam(3,60,'#ffd9a0');l.position.y=-30;o.add(l);o.position.set(p.x,p.y,p.z);o.visible=false;g.add(o);o.userData.s=[q,c];return o});const bx=solo();bx.box(0,-.45,0,1.1,.9,1.1,'#c9975c');bx.box(0,-.46,0,.16,.93,1.13,'#e8452f');bx.box(0,-.46,0,1.13,.93,.16,'#e8452f');const box=bx.mesh(propMat);g.add(box);const dd=hyp(b[0]-a[0],b[1]-a[1]);e={x:s[0].x,z:s[0].z,y:s[0].y,s,H,box,i:0,life:200,par:dd/CRUISE[v.kind]*1.35+6,move:s};this.say(who,by(SAY.parcel.ask,who)(pick(PARCELS)))}
  else if(kind==='race'){const S=Object.entries(w.subjects||{}).filter(([k,q])=>q?.pos&&!['whale','quetzal','cruise','rex','blimp','serpent','rocket'].includes(k)).map(([k,q])=>[k,q.pos,hyp(q.pos.x-v.p.x,q.pos.z-v.p.z)]).filter(q=>q[2]>1100&&q[2]<3000&&q[1].y<520);if(!S.length)return false;S.sort((a,b)=>Math.abs(a[2]-1900)-Math.abs(b[2]-1900));const [key,P,D]=pick(S.slice(0,4)),K=this.kit,rv=K?.riv[K.n++%2],q=rv?.q||pick(RIVALS.filter(r=>SAY.race.ask[r.id])),t=Math.atan2(P.x-v.p.x,-(P.z-v.p.z)),f=(d,s,up)=>{const x=v.p.x+Math.sin(t)*d+Math.cos(t)*s,z=v.p.z-Math.cos(t)*d+Math.sin(t)*s;return [x,Math.max(0,w.hf.at(x,z))+up,z]};
   let ty=Math.max(P.y+30,hy(P.x,P.z,48));while(ty<900&&w.solids.hit(P.x,ty,P.z,24))ty+=12;const V=CRUISE[v.kind]*(v.kind==='stunt'?1.02:.98),path=[f(230,30,90),f(D*.3,-90,80),f(D*.55,110,80),f(D*.78,-40,85),[P.x,ty,P.z],f(D+500,40,140)];path[0][1]=Math.max(path[0][1],v.p.y);
   const stub={get v(){return G.m.v},emit(t,o={}){if(t==='leadswap')G.toast(o.up?'You are ahead':'Overtaken',{c:o.up?'#ffd23f':'#ff9a7a',l:1.6})},state:'free'},lead=new Leader(w,stub,{who:q.id,mode:'follow',path,v:V*.72,ahead:0,agl:36,near:100});
   const o=new THREE.Group(),r1=hoop(24),r2=hoop(23);r2.rotation.x=Math.PI/2;o.add(r1,r2);o.position.set(P.x,ty,P.z);o.userData.s=[r1,r2];g.add(o);let end=0,bd=1e9;lead.line.forEach((l,i)=>{const d=hyp(l[0]-P.x,l[2]-P.z);if(d<bd)bd=d,end=lead.S[i]});
   e={x:P.x,y:ty,z:P.z,lead,V,riv:rv?Object.assign(rv,{a:lead}):makeRival(q.id,lead,this.gfx.scene),end,o,life:75,who:q.id,to:this.subName(key)};this.say(q.id,SAY.race.ask[q.id])}
  else if(kind==='fair'){const f=w.sites.find(s=>s.k==='fest');if(!f)return false;const y=Math.max(0,w.hf.at(f.x,f.z)),C=['#e8452f','#ffd23f','#5bc0eb','#8ac926','#e85d9e','#ff8a3c'],b=[...Array(15)].map((_,i)=>{const a=i*2.4,q=5+Math.sqrt(i)*9,m=balloonMesh(C[i%6],1.35);g.add(m);return {x:f.x+Math.cos(a)*q,z:f.z+Math.sin(a)*q,y:y+12+i*3.4,vy:1.1+R()*.9,a,m}});e={x:f.x,z:f.z,y:y+50,b,n:0,life:150,move:b};this.say(who,by(SAY.fair.ask,who)(f.n?'the '+f.n.replace(/^the /i,''):'the fair'),'h')}
  else{const p=spot(420,900,air);if(!p)return false;const m=weatherBalloon();g.add(m);e={x:p[0],z:p[1],y:Math.max(hy(p[0],p[1],sl?30:60),v.p.y-(sl?70:20)),m,life:170,vy:sl?.5:1.6};e.y0=e.y;this.say(who,by(SAY.runaway.ask,who),'w')}
  e.kind=kind;e.who??=who;e.g=g;e.t=0;e.w=w;this.gfx.scene.add(g);h.ev=e;h.last=[kind,...h.last].slice(0,2);this.toast(NAME[kind],{c:'#ffd23f',l:3});this.au.fx('radio',Object.keys(CAST).indexOf(e.who));return true},
 // finished: how well decides only the words, a good turn is a good turn
 lifeWin(s,big){const e=this.hp.ev,g=this.good,v=this.m.v;g.n++;g[e.kind]=(g[e.kind]||0)+1;Save.save();e.over=1;e.t=0;this.say(e.who,s,'h');this.au.fx('fan',big?3:2);this.toast(DONE[e.kind],{big:true,l:2.2});this.toast(`Good turn number ${g.n}`,{c:'#ffd23f',l:3});this.fx.fx('confetti',v.p.x+Math.sin(v.h)*14,v.p.y+3,v.p.z-Math.cos(v.h)*14);this.careerToast()},
 lifeGone(s){const e=this.hp.ev;e.over=1;e.t=0;if(s)this.say(e.who,s,['rescue','runaway'].includes(e.kind)?'w':'')},
 lifeStep(dt){const h=this.hp;if(!h)return;const m=this.m,v=m.v;this.radioStep(h,dt);if(!freeSky(this))return this.lifeEnd();
  let e=h.ev;if(!e){if(v.grounded&&v.kind!=='hopper'&&h.wait<8||v.crashed||this.skies?.on&&this.skies.depth(v.p)>.05)return;if((h.wait-=dt)<0&&!h.cur&&!h.q.length){for(let i=0;i<4;i++)if(this.lifeBegin(this.lifePick()))break;h.wait=h.ev?0:14}return}
  e.t+=dt;const d=Math.hypot(e.x-v.p.x,e.y-v.p.y,e.z-v.p.z),flat=hyp(e.x-v.p.x,e.z-v.p.z);const w=this.w,T=this.lifeT=(this.lifeT||0)+dt;
  if(e.over){if(e.riv)moveRival(e.riv,dt,this.gfx.cam.position,w,true);if(e.lead){e.lead.step(dt)}if(e.kind==='rescue')this.lifeBoat(e,dt,T,flat);if(e.kind==='runaway'){e.y=Math.max(Math.max(0,w.hf.at(e.x,e.z))+2.6,e.y-dt*9);e.m.position.set(e.x,e.y,e.z)}if(e.b)for(const q of e.b){q.y+=q.vy*dt*2;q.m.position.y=q.y}if(e.box&&e.i>1&&e.fall){e.fall.y=Math.max(e.fall.g,e.fall.y-7*dt);e.box.position.set(e.fall.x,e.fall.y,e.fall.z);e.box.visible=true}if(e.t>(e.kind==='race'?9:14)&&flat>(e.kind==='rescue'?500:0)||e.t>45){this.lifeDrop();h.wait=38+R()*45}return}
  if(e.t>e.life&&!e.hot||flat>4200){this.lifeGone(SAY[e.kind].gone);if(e.kind==='rescue')e.saved=1;return}
  if(v.crashed)return;
  if(e.kind==='rescue'){this.lifeBoat(e,dt,T,flat);const up=v.p.y-(v.off||0);if(flat<36&&up<34){e.saved=1;e.r=ring();e.g.add(e.r);e.rp={x:v.p.x,y:v.p.y-1,z:v.p.z,t:0,x0:v.p.x,y0:v.p.y-1,z0:v.p.z};this.lifeWin(by(SAY.rescue.ok,e.who),flat<16)}else if(flat<60&&up<80&&!e.hint){e.hint=1;this.toast('Lower. Skim the waves.',{l:2})}}
  else if(e.kind==='parcel'){e.H.forEach((o,i)=>{o.visible=i===e.i;o.userData.s[0].rotation.y=T*.8;o.userData.s[1].rotation.z=T*.6});if(e.i===1)e.pt=(e.pt||0)+dt;if(d<13.5){if(!e.i){e.i=1;e.hot=1;Object.assign(e,{x:e.s[1].x,y:e.s[1].y,z:e.s[1].z});this.au.fx('bonus');this.toast('Parcel aboard',{c:'#ffd23f'})}else{const ok=e.pt<e.par;e.i=2;e.fall={x:v.p.x,y:v.p.y-1.6,z:v.p.z,g:Math.max(0,w.hf.at(v.p.x,v.p.z))+.9};e.H.forEach(o=>o.visible=false);this.lifeWin(by(ok?SAY.parcel.ok:SAY.parcel.slow,e.who),ok)}}
   e.box.visible=e.i<2;if(e.i===0)e.box.position.set(e.x,e.y+Math.sin(T*2)*.4,e.z);else if(e.i===1)e.box.position.set(v.p.x,v.p.y-(v.off||1)-1.1+Math.sin(T*3)*.12,v.p.z)}
  else if(e.kind==='race'){const L=e.lead;L.step(dt);moveRival(e.riv,dt,this.gfx.cam.position,w,true);e.o.userData.s[0].rotation.y=T*.6;e.o.userData.s[1].rotation.z=T*.5;
   if(!e.hot){e.o.visible=false;if(L.d<95&&e.t>3||L.s>e.end*.34){if(L.d<260){e.hot=1;e.pt=0;L.mode='beat';L.v0=e.V;L.lead=0;e.o.visible=true;this.say(e.who,SAY.race.go);this.toast(`First to ${e.to}`,{big:true,l:2.4});this.au.fx('go')}else this.lifeGone(SAY.race.gone)}}
   else{e.pt+=dt;if(d<27){this.lifeWin(SAY.race.ok[e.who],true);this.toast(`${fmtTime(e.pt)} to ${e.to}`,{l:3})}else if(L.s>=e.end){this.lifeGone(SAY.race.no[e.who]);this.toast(`${CAST[e.who].name} got there first`,{l:3});this.au.fx('no')}else if(e.pt>150)this.lifeGone(SAY.race.gone)}}
  else if(e.kind==='fair'){let left=0;const wi=w.wind(e.x,e.y,e.z),wx=wi.x*.35,wz=wi.z*.35;let near=null,nd=1e9;for(const q of e.b){if(q.pop)continue;q.y+=q.vy*dt;q.x+=wx*dt+Math.sin(T*.7+q.a)*dt*.6;q.z+=wz*dt+Math.cos(T*.6+q.a)*dt*.6;q.m.position.set(q.x,q.y,q.z);q.m.rotation.z=Math.sin(T+q.a)*.08;const c=Math.hypot(q.x-v.p.x,q.y-v.p.y,q.z-v.p.z);if(c<8.5){q.pop=1;q.m.visible=false;e.n++;e.hot=1;this.au.fx('pop');this.fx.fx('confetti',q.x,q.y,q.z);this.toast(`${e.n} of 15`,{c:'#ffd23f',l:1.2})}else{left++;if(c<nd)nd=c,near=q}}if(near)Object.assign(e,{x:near.x,y:near.y,z:near.z});e.bt=(e.bt||0)+(e.hot?dt:0);if(!left||e.bt>70||e.t>e.life){if(e.n>=9)this.lifeWin(by(SAY.fair.ok,e.who),true);else if(e.n>=4)this.lifeWin(SAY.fair.some);else this.lifeGone(SAY.fair.gone)}}
  else{const wi=w.wind(e.x,e.y,e.z);e.y+=e.vy*dt;e.x+=wi.x*.3*dt;e.z+=wi.z*.3*dt;e.m.position.set(e.x,e.y,e.z);e.m.rotation.set(Math.sin(T*.8)*.06,T*.2,Math.cos(T*.7)*.06);if(d<11.5||Math.hypot(e.x-v.p.x,e.y+8-v.p.y,e.z-v.p.z)<10)this.lifeWin(by(SAY.runaway.ok,e.who),true);else if(e.y>e.y0+330)this.lifeGone(SAY.runaway.gone)}},
 lifeBoat(e,dt,T,flat){const w=e.w,y=w.sea?w.sea.at(e.x,e.z):0,D=e.d,p=D.userData.man,v=this.m.v;D.position.set(e.x,y,e.z);D.rotation.set(Math.sin(T*1.1)*.07,(e.rot=(e.rot||0)+dt*.06),Math.cos(T*.9)*.08);p.g.visible=flat<700;if(flat<700){p.set(e.saved?POSES.cheer:POSES.wave,dt,6);p.g.rotation.y=Math.atan2(-(v.p.x-e.x),-(v.p.z-e.z))-e.rot}
  if(!e.saved&&(e.sm=(e.sm||0)-dt)<0){e.sm=.11;const c=this._org||(this._org=new THREE.Color('#ff6a1e'));this.fx.add(e.x+.9,y+.9,e.z+1.2,2.2+R()*1.2,4.2+R()*1.4,.5+R()*.6,7.5,1.4,13,c,.34,0,-.1,.22)}
  const r=e.rp;if(r){r.t+=dt;const k=Math.min(1,r.t/1.1),tx=e.x+2.6,tz=e.z+.6;e.r.position.set(lerp(r.x0,tx,k),k<1?lerp(r.y0,y,k*k):w.sea?w.sea.at(tx,tz)+.1:0,lerp(r.z0,tz,k));e.r.rotation.set(k<1?r.t*5:0,r.t,0);if(k===1&&!r.s){r.s=1;this.fx.fx('splash',tx,.2,tz,.6)}}},
 // where it is, for the arrow and the small map: [x, y, z, size]
 lifeMark(){const e=this.hp?.ev;if(!e||e.over)return null;if(e.kind==='race'&&!e.hot){const p=e.lead.p;return [p.x,p.y+2,p.z,6]}return [e.x,e.y+(e.kind==='rescue'?6:0),e.z,e.kind==='race'?24:e.kind==='rescue'?9:11]},
 lifeHud(h,W,H,L,T){const s=this.hp;if(!s)return;const e=s.ev;if(e&&!e.over){let t=e.kind==='race'?(e.hot?`First to ${e.to}`:`Fly up beside ${CAST[e.who].name} to race`):e.kind==='rescue'?'Fly low over the dinghy':e.kind==='parcel'?(e.i?`Deliver the parcel${e.pt<e.par?`, ${Math.ceil(e.par-e.pt)} s for a tip`:''}`:'Pick up the parcel'):e.kind==='fair'?`Pop the balloons: ${e.n} of 15`:'Touch the silver balloon';h.text(t,L,T+78,17,'#fffaf0','left',undefined,700);
   if(e.kind==='race'){const a=e.lead,q=h.proj(this,a.p.x,a.p.y+3.4,a.p.z,W,H);if(!q.b&&a.d>9&&a.d<900&&q.x>0&&q.x<W&&q.y>0&&q.y<H)h.text(CAST[e.who].name,q.x,q.y-8,Math.max(12,17-a.d/90),'#fffaf0','center',undefined,700);if(e.hot){const gap=(a.s-(a.ps||0))/Math.max(20,a.va);h.text(gap>0?`${gap.toFixed(1)} s behind`:`${(-gap).toFixed(1)} s ahead`,L,T+102,17,gap>0?'#ff9a7a':'#ffd23f','left',undefined,750)}}}
  this.radioHud(h,W,H,L,T,s.cur)},
};
