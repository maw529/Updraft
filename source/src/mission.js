// Mission runtime: objectives, scoring and events. Headless-safe; the view reads its arrays.
import {polyDist,clamp,lerp,ss,hyp,rng,TAU,D2R,wrapPi,damp,noise} from './util.js';
import {VEH,addRide} from './vehicles.js';
import {Stunt} from './stunt.js';
import {Race,autopilot} from './race.js';
import {Tricks} from './tricks.js';
import {CLASSES} from './missions.js';
import {Leader} from './leader.js';
import {skillOf,nudge} from './skill.js';
addRide('stunt',Stunt);
const D3=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export class Mission{
 constructor(def,w,pilot,o={}){const K=this.k=skillOf(o.skill);if(def.par&&K.par!==1)def={...def,par:def.par.map(p=>Math.round(p*K.par))};this.d=def;this.w=w;this.pilot=pilot;this.t=0;this.ev=[];this.state='play';this.dmg=0;this.items=[];this.shots=[];this.rocks=[];this.endT=0;this.free=!!def.free;
  const g=(x,z)=>Math.max(0,w.hf.at(x,z));def.prep?.(w);w.solids.all.forEach(c=>{if(c.tmp)c.dead=true});w.pads=[];w.thermals=(def.thermals||[]).map(t=>({x:t[0],z:t[1],r:t[2],s:t[3],top:t[4]}));const wd=def.wind||[1.2,.6,.3];const kw=Math.min(1.25,(1+K.wind)/2);w.windBase={x:wd[0]*kw,z:wd[1]*kw,gust:wd[2]*K.wind,ridge:def.v==='glider'?1.1:.5};
  // landing
  // in the story nobody waits at a landing pad out in the wild; at home on Isla Marisol the club does
  w.quiet=!!def.story&&w.id!=='marisol';
  let L=def.land;if(def.landSky){const q=w.skyPad;this.land={x:q[0],y:q[1],z:q[2],r:def.landR||11};w.pads.push({...this.land,main:true})}else if(L){let p=L.p==='nycPark'?w.nycPark:L.p;this.land={x:p[0],z:p[1],y:g(p[0],p[1]),r:L.r,strip:L.strip,wet:def.v==='plane'&&w.hf.at(p[0],p[1])<0};w.pads.push({...this.land,main:true})}
  if(def.landRw){const R=def.landRw.p?def.landRw:w.def.runway;this.landRw=R;this.land={x:R.p[0],z:R.p[1],y:R.h,r:R.len/2,strip:true,rw:true}}
  if(def.goalPad){const p=def.goalPad.p;this.goalPad={x:p[0],z:p[1],y:g(...p),r:def.goalPad.r}}
  // vehicle
  let s=def.start;if(def.cannon){let p=def.cannon.p;if(p==='rushFoot')p=[w.def.spots.rushmore[0],w.def.spots.rushmore[1]+128];this.cannon={x:p[0],y:g(...p),z:p[1],hdg:def.cannon.hdg};s={p:[p[0],g(...p),p[1]],hdg:def.cannon.hdg}}
  const V=VEH[def.v];const off={glider:1.62,belt:.92,gyro:1.05,bird:.95,diver:.95,hopper:1.55,shell:0,plane:1.6,stunt:1.3}[def.v];let y=s.p[1];if(y===null)y=w.ground(s.p[0],s.p[2],1e4).y+off;
  this.v=new V(w,{p:[s.p[0],y,s.p[2]],hdg:s.hdg||0,air:s.air,spd:s.spd,pilot,fuel:def.fuel||1,tank:def.tank,inf:this.free||!!def.ball});this.v.soft=K.soft*(def.soft||1);this.v.lean=K.lean;this.v.burn=K.fuel;if(def.fuelStart)this.v.fuel=def.fuelStart;if(def.v==='belt'&&!s.air)this.v.grounded=true;
  this.rings=def.rings?def.rings(w):[];this.rings.forEach((r,i)=>{r.i=i;r.on=!r.hidden;r.done=false;r.t=0;
   if(!w.inTunnel?.({x:r.p[0],y:r.p[1],z:r.p[2]}))for(let k=0;k<30;k++){let bad=false;for(let a=0;a<12&&!bad;a++){const q=a/12*TAU,c=Math.cos(q)*r.r;if(w.solids.hit(r.p[0]+Math.cos(r.h)*c,r.p[1]+Math.sin(q)*r.r,r.p[2]+Math.sin(r.h)*c,.6))bad=true}if(!bad)break;r.p[1]+=4}if(K.ring!==1)this.fitRing(r,K.ring)});this.nRing=this.rings.filter(r=>r.kind!=='t').length;
  // story flights with a ring for a finishing line: it only opens once all the others are done, however near the start it stands
  if(def.story&&def.goalRing&&this.rings.length>1){const r=this.rings[this.rings.length-1];r.on=false;r.last=true}
  this.balloons=(def.balloons?def.balloons(w):[]).map(b=>this.mkB(b));this.nBal=this.balloons.reduce((a,b)=>a+1+(b.split||0),0);this.popped=0;
  this.targets=(def.targets?def.targets(w):[]).map((p,i)=>({x:p[0],y:p[1],z:p[2],mv:p[3],x0:p[0],y0:p[1],hit:false,i}));
  const pd=typeof def.pads==='function'?def.pads(w):def.pads||[];this.pads=pd.map((p,i)=>{const q={x:p[0],y:p[1],z:p[2],r:7,float:true,i,dead:i>0,done:false,tmp:true};const c={t:1,x:q.x,z:q.z,y0:q.y-1.6,y1:q.y,r:7,dead:i>0,tmp:true};w.addCollider(c);q.col=c;w.pads.push(q);return q});this.padI=0;
  this.photos=(def.photos||[]).map(k=>({k,best:0}));this.film=def.film||0;this.album=[];
  if(def.ball){const b=def.ball;this.ball={x:b.p[0],z:b.p[1],y:g(...b.p)+b.r+.5,r:b.r,vx:0,vy:0,vz:0,rx:0,rz:0};this.goal={x:def.goal.p[0],z:def.goal.p[1],y:g(...def.goal.p),r:def.goal.r}}
  if(def.boss){const b=def.boss,p=b.path[0];this.boss={lure:b.lure,hp:b.hp,max:b.hp,x:p[0],z:p[1],y:b.sea?0:g(...p),h:0,i:1,st:'walk',t:0,path:b.path,sea:b.sea,inv:0,dive:0,step:0,key:0}}
  this.dips=(def.dips?def.dips(w):[]).map((p,i)=>({x:p[0],z:p[1],y:0,r:(p[2]||26)*(K.ring>1?1.25:1),done:false,i}));this.fires=(def.fires?def.fires(w):[]).map((p,i)=>({x:p[0],z:p[1],y:g(p[0],p[1]),r:(p[2]||22)*(K.ring>1?1.25:1),out:false,i}));this.drops=[];
  if(def.boards){this.boards=def.boards(w).map(p=>({x:p[0],y:def.abs?p[1]:g(p[0],p[2])+p[1],z:p[2],r:10,mv:p[3]||0,x0:p[0],z0:p[2],best:0,done:false}));this.boards.forEach(b=>{b.h=Math.atan2(b.x-this.cannon.x,-(b.z-this.cannon.z))});this.bi=0;this.left=def.shots;this.aimAt()}
  if(def.forms){this.forms=def.forms.map((n,i)=>({n,i,held:0,done:false}));this.fi=0;this.mkForm()}
  // places to go to: fly past, hover at, or land beside
  this.visits=(def.visits?def.visits(w):[]).map((q,i)=>{const [x,y,z]=q.p;return {...q,x,y:y===null?w.ground(x,z,1e4).y+(q.land?0:q.up||9):y,z,r:(q.r||12)*(K.ring>1?1.25:1),i,t:0,done:false}});this.visI=0;if(def.lead)this.lead=new Leader(w,this,def.lead.mode==='beat'?{...def.lead,v:def.lead.v*K.rival}:{...def.lead,near:(def.lead.near||130)*(K.ring>1?1.2:1)});
  this.maxAlt=0;this.reached=false;this.airT=0;this.started=false;
  if(def.race)this.race=new Race(w,this,{cup:def.cup||0,seed:def.seed,pace:K.cup});else if(this.free&&!['hopper','diver','shell'].includes(def.v)){this.tricks=new Tricks(w,this.v,{show:!!def.show});if(def.show)this.show={t:def.show,left:def.show}}}
 // carried over to the neighbouring island in mid-flight
 move(w,def){this.d=def;this.w=this.v.w=w;w.pads=[];w.thermals=(def.thermals||[]).map(t=>({x:t[0],z:t[1],r:t[2],s:t[3],top:t[4]}));const b=this.v.kind==='glider'?1.1:.5;w.windBase={x:1.6,z:.8,gust:.3,ridge:b};if(this.tricks)this.tricks.move(w);if(def.start)this.shots.length=this.drops.length=0}
 // ---------------------------------------------------------------- places to carry on from after a crash (story flights only)
 // each step forward is remembered with where the pilot was; a flight beside somebody is remembered every so often instead
 keep(){const d=this.d,v=this.v;if(!d.story||this.free||this.race||this.pads.length||this.balloons.length||this.forms||this.boards||this.goalPad||v.crashed)return;
  const L=this.lead,follow=L?.mode==='follow',n=follow?(L.d<L.near?Math.floor(this.t/25):0):this.rings.filter(r=>r.done).length+this.visI+this.dips.filter(q=>q.done).length+this.fires.filter(q=>q.out).length+(this.boss&&!this.boss.lure?this.boss.max-this.boss.hp:0)+this.targets.filter(q=>q.hit).length+(this.reached?1:0);
  if(n<=(this.cpN||0))return;this.cpN=n;const p=v.p,w=this.w,wing=['plane','stunt','gyro','bird','glider'].includes(v.kind),air=!v.grounded||wing;let y=p.y;
  // the next few seconds have to be clear, or the first thing they would do is crash again
  if(wing&&!w.inTunnel?.(p)){const V=Math.max(20,v.va||20);for(let t=0;t<=5;t+=.5)y=Math.max(y,w.ground(p.x+Math.sin(v.h)*V*t,p.z-Math.cos(v.h)*V*t,1e4).y+v.off+(v.kind==='glider'?14:22))}
  const of=this.objList().find(o=>o.of>1);this.cp={say:of&&!of.pc?`${of.n} of ${of.of}`:'',t:this.t,dmg:this.dmg,fresh:this.fresh||0,start:{p:[p.x,y,p.z],hdg:v.h/D2R,air,spd:wing?Math.max(v.va||0,{plane:36,stunt:48,gyro:32,bird:14,glider:14}[v.kind]):undefined},fuel:v.fuel,tank:v.tank,rings:this.rings.map(r=>r.done),visI:this.visI,dips:this.dips.map(q=>q.done),fires:this.fires.map(q=>[q.out,q.acc]),hits:this.targets.map(q=>q.hit),reached:this.reached,maxAlt:this.maxAlt,boss:this.boss&&{hp:this.boss.hp,x:this.boss.x,z:this.boss.z,h:this.boss.h,i:this.boss.i},lead:L&&{s:L.s,va:L.va,ps:L.ps,t:L.t,with:L.with,all:L.all,done:L.done,won:L.won,lead:L.lead}}}
 carryOn(c){const v=this.v;this.cp=c;this.t=c.t;this.airT=4;this.started=true;this.dmg=c.dmg;this.fresh=c.fresh=(c.fresh||0)+1;v.fuel=Math.max(c.fuel,.35);if(c.tank!==undefined)v.tank=c.tank;this.rings.forEach((r,i)=>{r.done=c.rings[i]});const l=this.rings[this.rings.length-1];if(l?.last&&this.rings.slice(0,-1).every(r=>r.done))l.on=true;
  for(let i=0;i<c.visI;i++){this.visits[i].done=true;this.visits[i].on?.(this.w)}this.visI=c.visI;this.dips.forEach((q,i)=>{q.done=c.dips[i]});this.fires.forEach((q,i)=>{[q.out,q.acc]=c.fires[i]});this.targets.forEach((q,i)=>{q.hit=c.hits[i]});this.reached=c.reached;this.maxAlt=c.maxAlt;if(c.boss)Object.assign(this.boss,c.boss);if(c.lead){Object.assign(this.lead,c.lead);this.lead.pose(0)}
  this.cpN=0;this.keep();this.cp=c}
 // a wider ring only as wide as the place allows
 fitRing(r,k){const w=this.w,R=r.r;if(k<1){r.r=Math.max(4.5,R*k);return}for(const q of[k,(1+k)/2]){let ok=true;for(let a=0;a<16&&ok;a++){const u=a/16*TAU,c=Math.cos(u)*R*q,x=r.p[0]+Math.cos(r.h)*c,y=r.p[1]+Math.sin(u)*R*q,z=r.p[2]+Math.sin(r.h)*c;ok=!w.solids.hit(x,y,z,.6)&&y>Math.max(0,w.hf.at(x,z))+1&&!w.inTunnel?.({x,y,z})}if(ok){r.r=R*q;return}}}
 emit(t,d={}){this.ev.push({t,...d})}
 mkB(b){return {x:b.p[0],y:b.p[1],z:b.p[2],y0:b.p[1],r:b.r,c:b.c,split:b.split,bob:b.bob,pop:false,vx:b.vx||0,vy:b.vy||0,vz:b.vz||0,live:b.live||0,phase:b.p[0]*.7}}
 aimAt(){}
 // ---------------------------------------------------------------- formation flying
 mkForm(){const f=this.forms[this.fi];if(!f)return;const v=this.v;const r=rng(this.fi*31+7);const a=r()*TAU;f.cx=v.p.x+Math.cos(a)*34;f.cz=v.p.z+Math.sin(a)*34;const L=this.land;f.cx=lerp(f.cx,L.x,.25);f.cz=lerp(f.cz,L.z,.25);f.y=v.p.y-30;f.rot=0;f.slot=(r()*f.n)|0;f.R=2.6+f.n*.42;f.t=0;this.emit('form',{n:f.n})}
 slotPos(f,i){const a=i/f.n*TAU+f.rot;return {x:f.cx+Math.cos(a)*f.R,y:f.y,z:f.cz+Math.sin(a)*f.R,a}}
 stepForms(dt){const f=this.forms[this.fi];if(!f)return;f.t+=dt;f.y-=50*dt;f.rot+=dt*.12;f.cx+=Math.sin(f.t*.5)*1.2*dt;const s=this.slotPos(f,f.slot),v=this.v;const d=D3(s,v.p);f.d=d;const need=1.6+this.d.c*.5;if(d<2.6){f.held+=dt;if(!f.in){f.in=1;this.emit('slot')}}else{f.held=Math.max(0,f.held-dt*.5);f.in=0}if(f.held>need){f.done=true;this.emit('formed',{i:this.fi});this.fi++;if(this.fi<this.forms.length)this.mkForm()}
  else if(f.y<1150||f.y-v.p.y>260||f.t>22){this.emit('formlost');this.fi++;if(this.fi<this.forms.length&&v.p.y>1700)this.mkForm();else this.fi=this.forms.length}}
 // ---------------------------------------------------------------- main step
 // an air race has its own rules; before the start and after the finish the plane is flown for you
 stepRace(dt,i){const R=this.race,v=this.v;if(R.phase!=='count'){if(v.crashed)this.tumble(dt);else v.step(dt,R.phase==='done'?autopilot(R):i);this.events()}R.step(dt);this.stepWorld(dt)}
 // skimming the lake or a stream of molten rock; high above either one there is only warm air
 onLava(p){const L=this.w.lava;if(hyp(p.x-L.x,p.z-L.z)<L.r)return p.y<L.y+4;if(p.y-this.w.hf.at(p.x,p.z)>2.6)return false;return L.runs.some(([line,w])=>polyDist(p.x,p.z,line)<w)}
 // the work is done and the talking starts: whatever is still in the air is flown for you, in a wide, level circle clear of everything
 cruise(dt){const v=this.v;if(this.state==='crash'||!['plane','stunt','gyro','bird','glider'].includes(v.kind))return false;const p=v.p,w=this.w;let c=this.cru;
  if(c===undefined){const ok=!v.grounded&&p.y-v.off-w.ground(p.x,p.z,p.y).y>6;c=this.cru=ok?{V:{plane:38,stunt:46,gyro:26,bird:16,glider:14}[v.kind],b:{bird:.5,glider:.42}[v.kind]||.46,s:v.bank<-.05?-1:1,y:Math.max(p.y,45),t:0,vy:v.v.y,k:0}:null}
  if(!c)return false;c.t+=dt;c.k-=dt;if(c.k<=0){c.k=.3;let top=0;for(let a=0;a<=8;a++){const h=v.h+c.s*a*.12,d=a*Math.max(18,v.va*.9);for(const o of[-22,0,22])top=Math.max(top,w.ground(p.x+Math.sin(h)*d+Math.cos(h)*o,p.z-Math.cos(h)*d+Math.sin(h)*o,1e4).y)}c.top=top+32}
  const G=9.81,ty=Math.max(c.y,c.top);v.t+=dt;v.va=damp(v.va,c.V,.7,dt);v.thr=damp(v.thr||0,.62,1,dt);const lim=v.va*.55;c.vy=damp(c.vy,clamp((ty-p.y)*.5,-3,lim),ty-p.y>12?3.5:1.6,dt);
  v.bank=damp(Math.atan2(Math.sin(v.bank),Math.cos(v.bank)),c.b*c.s,1.5,dt);v.h+=G*Math.tan(clamp(v.bank,-1.1,1.1))/Math.max(v.va,12)*dt;const pit=Math.atan2(c.vy,Math.max(v.va,8));v.pitch=damp(v.pitch,pit,4,dt);v.gam=v.pitch;if(v.vyy!==undefined)v.vyy=0;v.sink=0;
  v.v.x=Math.sin(v.h)*v.va;v.v.z=-Math.cos(v.h)*v.va;v.v.y=c.vy;p.x+=v.v.x*dt;p.z+=v.v.z*dt;p.y=Math.max(p.y+c.vy*dt,w.ground(p.x,p.z,p.y).y+v.off+2);if(v.level)v.level();v.sx=v.bank/1.3;v.sy=0;return true}
 step(dt,i){this.t+=dt;if(this.race)return this.stepRace(dt,i);const v=this.v,p0={x:v.p.x,y:v.p.y,z:v.p.z};
  if(this.state!=='play'){if(v.crashed)this.tricks?.step(dt);if(this.show&&this.state==='crash')this.show.t-=dt;this.endT+=dt;if(v.crashed)this.tumble(dt);else if(this.cruise(dt));else if(this.show)v.step(dt,{x:0,y:0,a:true});else v.step(dt,{x:0,y:0,a:v.kind==='belt'&&!v.grounded&&this.state==='done',b:['gyro','plane','stunt'].includes(v.kind)});this.stepWorld(dt);return}
  if(this.k.guard&&!this.lead?.done)i=nudge(this,i,dt);v.step(dt,i);if(!v.grounded){this.airT+=dt;this.started=true}this.maxAlt=Math.max(this.maxAlt,v.p.y);const p=v.p;
  if(this.w.hot&&D3(p,this.w.hot)<this.w.hot.r)v.crash('fire',9);
  if(this.w.lava&&this.onLava(p))v.crash('lava',9);
  // rings
  for(const r of this.rings){if(r.done||!r.on)continue;if(r.kind==='t'){r.t-=dt;if(r.t<=0){r.on=false;this.emit('timeout');continue}}
   const nx=Math.sin(r.h)*Math.cos(r.tilt),ny=Math.sin(r.tilt),nz=-Math.cos(r.h)*Math.cos(r.tilt);const a=(p0.x-r.p[0])*nx+(p0.y-r.p[1])*ny+(p0.z-r.p[2])*nz,b=(p.x-r.p[0])*nx+(p.y-r.p[1])*ny+(p.z-r.p[2])*nz;
   if(a*b<=0&&a!==b){const t=a/(a-b),x=lerp(p0.x,p.x,t)-r.p[0],y=lerp(p0.y,p.y,t)-r.p[1],z=lerp(p0.z,p.z,t)-r.p[2];if(Math.hypot(x,y,z)<r.r+.6){r.done=true;const n=this.rings.filter(q=>q.done).length;this.emit('ring',{r,n});{const q=this.rings[this.rings.length-1];if(q.last&&!q.on&&n===this.rings.length-1){q.on=true;this.emit('reveal',{r:q})}}if(r.next!==undefined){const q=this.rings[r.next];q.on=true;q.t=q.time||1e9;this.emit('reveal',{r:q})}
     if(this.d.goalRing&&this.rings.every(q=>q.done||q!==this.rings[this.rings.length-1])&&r===this.rings[this.rings.length-1])this.finish()}}}
  // balloons
  for(const b of this.balloons){if(b.pop)continue;b.live+=dt;if(b.vx||b.vy||b.vz){b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const g=Math.max(0,this.w.hf.at(b.x,b.z))+b.r;b.vy-=7*dt;if(b.y<g){b.y=g;b.vy=Math.abs(b.vy)*.6+7;b.vx+=Math.sin(b.phase+b.live*3)*3;b.vz+=Math.cos(b.phase*2+b.live*3)*3}b.vx*=1-.12*dt;b.vz*=1-.12*dt}else if(b.bob)b.y=b.y0+Math.sin(b.live*.8+b.phase)*5;if(b.live>.35&&D3(p,b)<b.r+1.5)this.pop(b)}
  // targets
  for(const t of this.targets)if(t.mv&&!t.hit){t.x=t.x0+Math.sin(this.t*.6+t.i)*26;t.y=t.y0+Math.sin(this.t*.9+t.i)*8}
  // missiles
  if(v.kind==='gyro'&&i.zP&&v.cool<=0&&!v.grounded){v.cool=.45;const f=v.fwd();this.side=-(this.side||1);const rx=Math.cos(v.h)*this.side,rz=Math.sin(v.h)*this.side;const sp=v.va+95;this.shots.push({x:p.x+rx,y:p.y-.4,z:p.z+rz,vx:f.x*sp,vy:f.y*sp+1,vz:f.z*sp,t:0});this.emit('fire')}
  // the seaplane's water: let go in one go, and it falls the way everything else does
  if(v.kind==='plane'&&i.zP&&!v.grounded){if(v.tank>.35){this.drops.push({x:p.x,y:p.y-1.2,z:p.z,vx:v.v.x,vy:v.v.y-1.5,vz:v.v.z,s:v.tank,t:0});v.tank=0;this.emit('drop')}else this.emit('dry')}
  for(const q of this.dips)if(!q.done&&v.grounded&&v.wet&&hyp(p.x-q.x,p.z-q.z)<q.r){q.done=true;this.emit('dip',{q,n:this.dips.filter(a=>a.done).length})}
  // photo
  if(this.photoNow){this.photoNow=null}
  // pads
  if(this.pads.length&&this.padI<this.pads.length){const q=this.pads[this.padI];if(v.grounded&&hyp(p.x-q.x,p.z-q.z)<q.r+.4&&Math.abs(v.alt-q.y)<.6){if(!q.done){q.done=true;q.acc=1-hyp(p.x-q.x,p.z-q.z)/q.r;if(this.d.sip)v.fuel=Math.min(1,v.fuel+this.d.sip);this.emit('pad',{q});this.padI++;const n=this.pads[this.padI];if(n){n.dead=false;n.col.dead=false}}}}
  for(const q of this.pads)if(q.done&&!q.dead&&(!v.grounded&&p.y-q.y>3||hyp(p.x-q.x,p.z-q.z)>q.r+3)){q.dead=true;q.col.dead=true;this.emit('padgone',{q})}
  if(this.ball)this.stepBall(dt,p0);
  if(this.boss)this.stepBoss(dt);
  if(this.forms&&v.phaseN==='free')this.stepForms(dt);else if(this.forms&&this.fi<this.forms.length)this.fi=this.forms.length;
  if(this.boards)this.stepBoards(p0);
  this.stepWorld(dt);
  if(this.visits.length)this.stepVisits(dt);if(this.lead)this.lead.step(dt);
  // altitude
  const agl=p.y-v.off;if(this.d.reach&&!this.reached&&agl>=this.d.reach){this.reached=true;this.emit('reach')}
  if(this.d.dieAt&&this.t>this.d.dieAt&&!this.died){this.died=true;this.w.thermals.forEach(t=>t.off=true);this.emit('thermdie')}
  if(this.d.hold&&!this.h30&&this.t>this.d.hold-30){this.h30=1;this.emit('note',{m:'Thirty seconds to go. Set up your approach.'})}
  this.events();if(this.tricks){this.tricks.step(dt);if(this.show){this.show.t-=dt;if(this.show.t<=0&&this.state==='play'){this.tricks.bank();this.state='done';this.emit('showend')}}}
  if(this.d.story&&this.state==='play')this.keep();
  if(this.d.goalObj&&this.state==='play'&&this.objDone())this.finish();
  if(this.goalPad&&v.grounded!==undefined){const q=this.goalPad;if(p.y-v.off<q.y+1.2&&hyp(p.x-q.x,p.z-q.z)<q.r&&v.sq>.8){this.accD=hyp(p.x-q.x,p.z-q.z);this.finish()}}
 }
 stepVisits(dt){const v=this.v,p=v.p,q=this.visits[this.visI];if(!q)return;const d=q.land?hyp(p.x-q.x,p.z-q.z):Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z),sp=Math.hypot(v.v.x,v.v.y,v.v.z);let ok=d<q.r;if(q.land)ok=ok&&v.grounded&&Math.abs(v.alt-q.y)<4&&sp<2.5;else if(q.hover)ok=ok&&sp<7;if(!ok){q.t=Math.max(0,q.t-dt);return}q.t+=dt;if(q.t>=(q.land?.8:q.hover||0)){q.done=true;this.visI++;if(this.d.visitFuel)v.fuel=Math.min(1,v.fuel+this.d.visitFuel);q.on?.(this.w);this.emit('visit',{q,n:this.visI});if(this.visI>=this.visits.length&&this.d.goalVisit)this.finish()}}
 events(){const v=this.v;for(const e of v.ev.splice(0)){this.emit(e.t,e);if(e.t==='crash'){if(this.free){this.state='crash'}else{this.state='crash';this.why=e.why}}if(e.t==='bump')this.dmg+=e.s>8?3:1;
   if(e.t==='land'&&!this.free){this.landHit=e.impact;if(v.kind==='glider'||v.kind==='diver'){this.accD=this.land?hyp(v.p.x-this.land.x,v.p.z-this.land.z):0;this.finish()}}}
  if(this.state!=='play'||this.free)return;
  if(v.kind==='belt'&&this.land&&!this.d.goalRing){const on=v.grounded&&hyp(v.p.x-this.land.x,v.p.z-this.land.z)<this.land.r&&Math.abs(v.alt-this.land.y)<3;if(on&&this.objDone()&&this.started&&this.airT>2){this.rest=(this.rest||0)+1/60;if(this.rest>.9){this.accD=hyp(v.p.x-this.land.x,v.p.z-this.land.z);this.finish()}}else{this.rest=0;if(on&&this.airT>4&&!this.nag){this.nag=1;this.emit('note',{m:'There is still something left to do up there.'})}if(!on)this.nag=0}
   if(v.fuel<=0&&v.grounded)this.outT=(this.outT||0)+1/60;else this.outT=0;if(this.outT>2.5){if(on){this.accD=hyp(v.p.x-this.land.x,v.p.z-this.land.z);this.finish()}else{this.state='crash';this.why='fuel';this.emit('crash',{why:'fuel',soft:true})}}}
  if(v.kind==='belt'&&this.ball&&v.fuel<=0){v.fuel=.15}
  if(v.kind==='plane'&&v.grounded&&this.airT>3&&(v.wet||!this.landRw)){const L=this.land,d=L?hyp(v.p.x-L.x,v.p.z-L.z):1e9,inn=!this.landRw&&d<L.r;if(v.va<(inn?3:.8)){const ok=this.objDone();if(inn&&ok){this.accD=d;this.finish()}else{if(!this.nag){this.nag=1;this.emit('note',{m:!ok?'There is still something left to do. Throttle up and go again.':this.landRw?'The runway is where this one ends.':'Taxi over to the ring of buoys.'})}if((this.sit=(this.sit||0)+1/60)>16){this.accD=d;this.onRw=false;this.finish()}}}else{this.nag=0;this.sit=0}}
  else if((v.kind==='gyro'||v.kind==='plane'||v.kind==='stunt'&&this.landRw)&&v.grounded&&this.airT>3){if(v.va<1.2){const R=this.landRw,h=R.hdg*D2R,dx=v.p.x-R.p[0],dz=v.p.z-R.p[1];const al=dx*Math.sin(h)-dz*Math.cos(h),ac=dx*Math.cos(h)+dz*Math.sin(h);this.onRw=Math.abs(al)<R.len/2+6&&Math.abs(ac)<R.w/2+4;this.accD=Math.abs(ac);if(this.onRw&&!this.objMin()){if(!this.nag){this.nag=1;this.emit('note',{m:'Objectives remain. Throttle up and go again.'})}if((this.sit=(this.sit||0)+1/60)>12)this.finish()}else this.finish()}}else{this.nag=0;this.sit=0}
 }
 stepWorld(dt){for(const s of this.shots){if(s.dead)continue;s.t+=dt;let best=null,bd=.985;const sp=Math.hypot(s.vx,s.vy,s.vz);const cand=[...this.targets.filter(t=>!t.hit).map(t=>({x:t.x,y:t.y,z:t.z,r:6.5,t})),...this.balloons.filter(b=>!b.pop).map(b=>({x:b.x,y:b.y,z:b.z,r:b.r+1.5,b})),...(this.boss&&this.boss.hp>0?[{x:this.boss.x,y:this.boss.y+(this.boss.sea?9:15),z:this.boss.z,r:13,boss:1}]:[]),...(this.extra||[])];
   for(const c of cand){const dx=c.x-s.x,dy=c.y-s.y,dz=c.z-s.z,d=Math.hypot(dx,dy,dz);const cs=(dx*s.vx+dy*s.vy+dz*s.vz)/(d*sp);if(d<c.r+sp*dt){s.dead=true;this.emit('boom',{x:s.x,y:s.y,z:s.z});if(c.t){c.t.hit=true;this.emit('target',{q:c.t,n:this.targets.filter(q=>q.hit).length})}if(c.b)this.pop(c.b);if(c.boss)this.hurt();if(c.cb)c.cb();break}if(cs>bd&&d<420){bd=cs;best=[dx/d,dy/d,dz/d]}}if(s.dead)continue;
   if(best){const k=1-Math.exp(-2.6*dt);s.vx=lerp(s.vx,best[0]*sp,k);s.vy=lerp(s.vy,best[1]*sp,k);s.vz=lerp(s.vz,best[2]*sp,k)}s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;if(s.t>4||s.y<Math.max(0,this.w.hf.at(s.x,s.z))||this.w.solids.hit(s.x,s.y,s.z,.3)){s.dead=true;this.emit('boom',{x:s.x,y:s.y,z:s.z})}}
  this.shots=this.shots.filter(s=>!s.dead);
  for(const s of this.drops){s.t+=dt;s.vy-=9.8*dt;const k=Math.exp(-.12*dt);s.vx*=k;s.vz*=k;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;const q=this.w.ground(s.x,s.z,s.y+3);if(s.y<=q.y+1){s.dead=true;this.emit('douse',{x:s.x,y:q.y,z:s.z,wet:!!q.water});for(const f of this.fires)if(!f.out&&hyp(f.x-s.x,f.z-s.z)<f.r*(.55+.45*s.s)){f.out=true;f.acc=1-hyp(f.x-s.x,f.z-s.z)/f.r;this.emit('fireout',{q:f,n:this.fires.filter(a=>a.out).length})}}}this.drops=this.drops.filter(s=>!s.dead);
  for(const r of this.rocks){r.t+=dt;r.vy-=9*dt;r.x+=r.vx*dt;r.y+=r.vy*dt;r.z+=r.vz*dt;if(this.state==='play'&&!r.hit&&D3(r,this.v.p)<3.4){r.hit=true;this.dmg+=5;this.emit('hurt');if(this.v.va)this.v.va*=.7;this.v.bank+=.8}if(r.t>7||r.y<-3)r.dead=true}this.rocks=this.rocks.filter(r=>!r.dead)}
 // where a load let go now would land
 aim(){const v=this.v;let x=v.p.x,y=v.p.y-1.2,z=v.p.z,a=v.v.x,b=v.v.y-1.5,c=v.v.z;for(let i=0;i<160;i++){const h=.05,k=Math.exp(-.12*h);b-=9.8*h;a*=k;c*=k;x+=a*h;y+=b*h;z+=c*h;const g=Math.max(0,this.w.hf.at(x,z));if(y<=g+1)return {x,y:g,z}}return null}
 tumble(dt){const v=this.v;v.v.y-=9.8*dt;v.p.x+=v.v.x*dt;v.p.y+=v.v.y*dt;v.p.z+=v.v.z*dt;const g=this.w.ground(v.p.x,v.p.z,v.p.y);if(v.p.y<g.y+.5){v.p.y=g.y+.5;v.v.y=g.water?0:Math.abs(v.v.y)*.3;v.v.x*=.8;v.v.z*=.8}v.spin=(v.spin||0)+dt*Math.min(8,Math.hypot(v.v.x,v.v.z));if(this.w.hf.at(v.p.x,v.p.z)<0&&v.p.y<1){v.v.x*=.94;v.v.z*=.94;v.p.y=.15+Math.sin(this.t*2)*.1;v.wet=true}}
 pop(b){b.pop=true;this.popped++;this.emit('pop',{b,n:this.popped});if(b.split)for(let k=0;k<b.split;k++){const a=k/b.split*TAU;this.balloons.push(this.mkB({p:[b.x+Math.cos(a)*4,b.y,b.z+Math.sin(a)*4],r:4.2,c:['#ff5a3c','#ffd23f','#8ac926','#e85d9e','#b388ff'][k%5],vx:Math.cos(a)*8,vz:Math.sin(a)*8,vy:7}))}}
 stepBall(dt,p0){const b=this.ball,v=this.v;if(!b.live)b.vx=b.vy=b.vz=0;else b.vy-=12*dt;const n=5;for(let k=0;k<n;k++){const h=dt/n;b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;const g=Math.max(0,this.w.hf.at(b.x,b.z));if(b.y-b.r<g){const m=this.w.hf.normal(b.x,b.z,{});const vn=b.vx*m.x+b.vy*m.y+b.vz*m.z;b.y=g+b.r;if(vn<0){const e=vn<-3?1.55:1;b.vx-=m.x*vn*e;b.vy-=m.y*vn*e;b.vz-=m.z*vn*e;if(vn<-4)this.emit('ballhit',{s:-vn})}const f=Math.exp(-.35*h);b.vx*=f;b.vz*=f}
   const s=this.w.solids.hit(b.x,b.y,b.z,b.r*.9);if(s&&s.ny<.5){b.x+=s.nx*s.d;b.z+=s.nz*s.d;const vn=b.vx*s.nx+b.vz*s.nz;if(vn<0){b.vx-=s.nx*vn*1.6;b.vz-=s.nz*vn*1.6}}
   const dx=b.x-v.p.x,dy=b.y-v.p.y,dz=b.z-v.p.z,d=Math.hypot(dx,dy,dz)||1,R=b.r+.9;if(d<R){const nx=dx/d,ny=dy/d,nz=dz/d;const rv=(v.v.x-b.vx)*nx+(v.v.y-b.vy)*ny+(v.v.z-b.vz)*nz;if(rv>0){b.live=true;const j=rv*1.45;b.vx+=nx*j*.92;b.vy+=ny*j*.8+Math.min(3,rv*.15);b.vz+=nz*j*.92;v.v.x-=nx*j*.45;v.v.y-=ny*j*.45;v.v.z-=nz*j*.45;if(rv>1.5)this.emit('ballhit',{s:rv,me:1})}v.p.x-=nx*(R-d);v.p.y-=ny*(R-d);v.p.z-=nz*(R-d)}}
  if(b.y-b.r<=0.05&&this.w.hf.at(b.x,b.z)<-1||hyp(b.x-this.goal.x,b.z-this.goal.z)>620){const q=this.d.ball.p;b.x=q[0];b.z=q[1];b.y=this.w.hf.at(...q)+b.r+14;b.vx=b.vy=b.vz=0;b.live=false;b.y-=13.5;this.emit('note',{m:'Ball out of play. A fresh one is waiting at the start.'})}
  b.rx+=b.vz/b.r*dt;b.rz-=b.vx/b.r*dt;const q=this.goal;if(hyp(b.x-q.x,b.z-q.z)<q.r-1&&b.y<q.y+b.r+5){this.scored=true;this.emit('goal');this.finish()}}
 hurt(){const b=this.boss;if(b.lure){b.x+=Math.sin(b.h)*3;this.emit('note',{m:'He does not mind. That tickled.'});return}if(b.inv>0||b.dive>.5||b.hp<=0)return;b.hp--;b.inv=2.6;b.st='ouch';b.t=0;this.emit('bosshit',{hp:b.hp});if(b.hp<=0){b.st='dead';this.emit('bossdead')}}
 stepBoss(dt){const b=this.boss,v=this.v;b.t+=dt;b.inv-=dt;b.key+=dt*(b.st==='dead'?0:1.6+(b.max-b.hp)*.7);const dx=v.p.x-b.x,dz=v.p.z-b.z,d=hyp(dx,dz);const g=b.sea?0:Math.max(0,this.w.hf.at(b.x,b.z));
  if(b.st==='dead'){b.y=damp(b.y,g-(b.sea?14:0),.6,dt);return}
  const face=(x,z,k)=>{b.h+=clamp(wrapPi(Math.atan2(x,-z)-b.h),-k*dt,k*dt)};
  if(b.lure){const [gx,gz,gr]=b.lure,gd=hyp(gx-b.x,gz-b.z);b.gd0=b.gd0||gd;b.gd=gd;if(gd<gr&&this.state==='play'){this.led=true;this.emit('led');this.finish();return}
   const sees=d<(b.sees||340);if(sees!==!!b.keen){b.keen=sees;this.emit(sees?'keen':'bored')}const w=b.w||(b.w=[b.x,b.z]),ux=dx/(d||1)*.6+(gx-b.x)/gd*.8,uz=dz/(d||1)*.6+(gz-b.z)/gd*.8,tx=sees?b.x+ux*200:w[0]+Math.sin(b.t*.3)*60,tz=sees?b.z+uz*200:w[1]+Math.cos(b.t*.3)*60;if(sees){w[0]=b.x;w[1]=b.z}const e=hyp(tx-b.x,tz-b.z),sp=sees?clamp(e*.09,7,21):8;if(e>16)face(tx-b.x,tz-b.z,1.5);b.x+=Math.sin(b.h)*sp*dt;b.z-=Math.cos(b.h)*sp*dt;b.step+=dt*sp*.13;b.ang=(b.ang||0)+dt;if(b.ang>8.5/this.k.foe&&sees&&d<260){b.ang=0;this.emit('roar');const T=clamp(d/70,.8,3.4),y0=b.y+22;this.rocks.push({x:b.x,y:y0,z:b.z,vx:(v.p.x+v.v.x*T*.55-b.x)/T,vz:(v.p.z+v.v.z*T*.55-b.z)/T,vy:(v.p.y-y0)/T+4.5*T,t:0})}b.y=damp(b.y,g,8,dt);return}
  if(b.st==='walk'){const q=b.path[b.i],ex=q[0]-b.x,ez=q[1]-b.z,e=hyp(ex,ez);const sp=(b.sea?17:13)+(b.max-b.hp)*2.5;face(ex,ez,1.8);if(e<10)b.i=(b.i+1)%b.path.length;b.x+=Math.sin(b.h)*sp*dt;b.z-=Math.cos(b.h)*sp*dt;b.step+=dt*sp*.13;if(b.t>3.4/this.k.foe&&d<420){b.st='wind';b.t=0;this.emit('roar')}if(b.sea&&b.t>6){b.st='dive';b.t=0}}
  else if(b.st==='wind'){face(dx,dz,3);if(b.t>1.1){b.st='throw';b.t=0;const T=clamp(d/85,.6,3.2);const n=1+(b.hp<3?1:0);for(let k=0;k<n;k++){const lead=.75+k*.3,tx=v.p.x+v.v.x*T*lead,ty=v.p.y+v.v.y*T*.6,tz=v.p.z+v.v.z*T*lead;const y0=b.y+22;this.rocks.push({x:b.x,y:y0,z:b.z,vx:(tx-b.x)/T,vz:(tz-b.z)/T,vy:(ty-y0)/T+4.5*T,t:0})}this.emit('throw')}}
  else if(b.st==='throw'){if(b.t>.9){b.st='walk';b.t=0}}
  else if(b.st==='ouch'){if(b.t>1.5){b.st=b.sea?'dive':'walk';b.t=0}}
  else if(b.st==='dive'){b.x+=Math.sin(b.h)*24*dt;b.z-=Math.cos(b.h)*24*dt;const q=b.path[b.i];face(q[0]-b.x,q[1]-b.z,2);if(hyp(q[0]-b.x,q[1]-b.z)<14)b.i=(b.i+1)%b.path.length;if(b.t>3.2){b.st='walk';b.t=0}}
  b.dive=damp(b.dive,b.st==='dive'?1:0,2.6,dt);b.y=damp(b.y,g-b.dive*26,8,dt)}
 stepBoards(p0){const v=this.v;this.boards.forEach((b,i)=>{if(b.mv){const a=Math.sin(this.t*.55+i)*b.mv;b.x=b.x0+Math.cos(b.h)*a;b.z=b.z0+Math.sin(b.h)*a}});const b=this.boards[this.bi];if(!b)return;
  if(v.state==='aim'&&!v.aimed){v.aimed=1;const h=v.h0;v.aim.yaw=clamp(wrapPi(b.h-h)*.6,-.8,.8)}
  if(v.state==='fly'){const nx=Math.sin(b.h),nz=-Math.cos(b.h);const a=(p0.x-b.x)*nx+(p0.z-b.z)*nz,c=(v.p.x-b.x)*nx+(v.p.z-b.z)*nz;if(a<0&&c>=0){const t=a/(a-c),x=lerp(p0.x,v.p.x,t)-b.x,y=lerp(p0.y,v.p.y,t)-b.y,z=lerp(p0.z,v.p.z,t)-b.z;const d=Math.hypot(x-nx*(x*nx+z*nz),y,z-nz*(x*nx+z*nz));if(d<b.r){const s=d<1.2?25:d<2.8?22:d<4.6?18:d<6.6?14:d<8.4?10:6;b.best=s;b.hx=lerp(p0.x,v.p.x,t);b.hy=lerp(p0.y,v.p.y,t);b.hz=lerp(p0.z,v.p.z,t);v.p.x=b.hx-nx*.3;v.p.y=b.hy;v.p.z=b.hz-nz*.3;v.v.x=v.v.y=v.v.z=0;v.state='stuck';b.done=true;this.emit('board',{s,d});this.wait=1.9}}
  }
  for(const e of v.ev)if(e.t==='missed'){this.left--;this.emit('miss',{left:this.left});this.wait=1.5;if(this.left<=0)b.done=true}
  if((v.state==='stuck'||v.state==='done')&&this.wait>0){this.wait-=1/60;if(this.wait<=0){if(b.done){this.bi++;this.left=this.d.shots;v.aimed=0}if(this.bi>=this.boards.length){this.finish();return}v.state='aim';v.bank=0;v.t=0;this.emit('reload')}}}
 // photo(cam position, dir, tan(half vertical fov), aspect) -> judged best subject
 photo(c,f,tanv,asp){if(this.d.film&&this.film<=0){this.emit('nofilm');return null}if(this.d.film)this.film--;let best=null;for(const [k,s] of Object.entries(this.w.subjects)){if(s.on&&!s.on())continue;const dx=s.pos.x-c.x,dy=s.pos.y-c.y,dz=s.pos.z-c.z,d=Math.hypot(dx,dy,dz);const z=dx*f.x+dy*f.y+dz*f.z;if(z<2)continue;const cs=clamp(z/d,-1,1),ang=Math.tan(Math.acos(cs));if(ang>tanv*1.15)continue;let blocked=false;for(let i=1;i<22;i++){const t=i/22*.9;if(this.w.hf.at(c.x+dx*t,c.z+dz*t)>c.y+dy*t){blocked=true;break}}if(blocked)continue;const size=s.r/(z*tanv);const cen=1-clamp(ang/tanv);const sz=size<.06?0:size<.3?ss(.05,.3,size):size<.85?1:1-ss(.85,1.6,size)*.6;const q=clamp(sz*(.45+.55*Math.sqrt(cen)));if(q>.05&&(!best||q*(this.photos.some(p=>p.k===k)?3:1)>best.w))best={k,q,w:q*(this.photos.some(p=>p.k===k)?3:1),size}}
  const g=!best?'Nothing much':best.q>.86?'Best shot!':best.q>.6?'Lovely':best.q>.35?'OK':'Too far away';const ph=best&&this.photos.find(p=>p.k===best.k);if(ph)ph.best=Math.max(ph.best,best.q);this.emit('photo',{k:best?.k,q:best?.q||0,g,wanted:!!ph});return {k:best?.k,q:best?.q||0,g}}
 // ---------------------------------------------------------------- objectives
 objList(){const o=[],d=this.d;if(this.rings.length){const m=this.rings.filter(r=>r.kind!=='t');o.push({k:'Rings',n:m.filter(r=>r.done).length,of:m.length,need:d.need||(d.needAll?m.length:1)})}
  if(this.balloons.length)o.push({k:'Balloons',n:this.popped,of:this.nBal,need:d.need||this.nBal});if(this.targets.length)o.push({k:'Targets',n:this.targets.filter(t=>t.hit).length,of:this.targets.length,need:this.targets.length});if(this.pads.length)o.push({k:'Pads',n:this.padI,of:this.pads.length,need:this.pads.length});
  if(this.dips.length)o.push({k:'Touchdowns',n:this.dips.filter(p=>p.done).length,of:this.dips.length,need:this.dips.length});if(this.fires.length)o.push({k:'Fires out',n:this.fires.filter(p=>p.out).length,of:this.fires.length,need:this.fires.length});if(this.photos.length)o.push({k:'Photos',n:this.photos.filter(p=>p.best>.3).length,of:this.photos.length,need:this.photos.length});if(this.boss&&this.boss.lure)o.push({k:'Rustus home',n:this.led?1:0,of:1,need:1});if(this.boss&&!this.boss.lure)o.push({k:'Rustus',n:this.boss.max-this.boss.hp,of:this.boss.max,need:this.boss.max});if(this.visits.length)o.push({k:d.visitN||'Stops',n:this.visI,of:this.visits.length,need:this.visits.length});if(this.ball)o.push({k:'Goal',n:this.scored?1:0,of:1,need:1});
  if(this.lead&&this.lead.mode==='follow')o.push({k:'Alongside',n:Math.round(this.lead.share*100),of:100,need:0,pc:1});if(d.reach)o.push({k:`Climb to ${d.reach} m`,n:this.reached?1:0,of:1,need:1});if(this.forms)o.push({k:'Formations',n:this.forms.filter(f=>f.done).length,of:this.forms.length,need:0});if(this.boards)o.push({k:'Targets',n:this.bi,of:this.boards.length,need:Math.min(4,this.boards.length)});return o}
 objDone(){return this.objList().every(o=>o.n>=o.need||o.k==='Rings'&&!this.d.needAll&&!this.d.need)}
 objMin(){return this.objList().every(o=>o.n>=Math.min(o.need,1))}
 finish(){if(this.state!=='play')return;this.state='done';this.emit('finish')}
 // every line carries a short note saying what it was judged on
 score(){const d=this.d,L=[];const add=(k,v,m,note='')=>L.push({k,v:Math.round(clamp(Number.isFinite(v)?v:0,0,m)),m,note});const clk=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`,far=x=>Number.isFinite(x)?`${x.toFixed(1)} m from the centre`:'',hit=x=>Number.isFinite(x)?`touched down at ${x.toFixed(1)} m/s`:'',limit=()=>`full marks by ${clk(d.par[0])}, none after ${clk(d.par[1])}`;if(this.state==='crash')return {lines:[],total:0,fail:true,why:this.why};
  if(this.boards){this.boards.forEach((b,i)=>add('Target '+(i+1),b.best,25,b.best>=25?'bullseye':b.best?'':'missed'));return this.tot(L)}
  if(this.forms){const n=this.forms.length;add('Formations',60*this.forms.filter(f=>f.done).length/n,60,`${this.forms.filter(f=>f.done).length} of ${n}`);add('Accuracy',25*(1-ss(.08,1,this.accD/(this.land.r*1.6))),25,far(this.accD));add('Soft landing',15*(1-ss(3.2,8,this.landHit)),15,hit(this.landHit));return this.tot(L)}
  if(this.goalPad){add('Time',70*(1-ss(0,1,(this.t-d.par[0])/(d.par[1]-d.par[0]))),70,limit());add('Accuracy',20*(1-.7*this.accD/this.goalPad.r),20,far(this.accD));add('Dry feet',10-5*(this.v.penal||0),10,this.v.penal?`${this.v.penal} ${this.v.penal===1?'splash':'splashes'}`:'');return this.tot(L)}
  const P=d.pts;let f=1;const o=this.objList();
  if(this.rings.length){const w=r=>r.kind==='b'||r.kind==='t'?1.6:1;const a=this.rings.reduce((s,r)=>s+w(r),0),b=this.rings.filter(r=>r.done).reduce((s,r)=>s+w(r),0);f=b/a}
  else if(this.balloons.length)f=this.popped/this.nBal;else if(this.targets.length)f=this.targets.filter(t=>t.hit).length/this.targets.length;else if(this.pads.length)f=this.pads.reduce((s,p)=>s+(p.done?.8+.2*clamp(p.acc*1.4):0),0)/this.pads.length;else if(this.dips.length)f=this.dips.filter(p=>p.done).length/this.dips.length;else if(this.fires.length)f=this.fires.reduce((s,p)=>s+(p.out?.85+.15*clamp(p.acc*1.6):0),0)/this.fires.length;else if(this.visits.length)f=this.visI/this.visits.length;else if(this.lead&&this.lead.mode==='follow')f=clamp(this.lead.share/.85);else if(this.boss&&this.boss.lure)f=this.led?1:0;else if(this.photos.length)f=this.photos.reduce((s,p)=>s+(p.best>.88?1:p.best>.1?.25+.8*p.best:0),0)/this.photos.length;else if(this.boss)f=(this.boss.max-this.boss.hp)/this.boss.max;else if(this.ball)f=this.scored?1:0;else if(d.reach)f=this.reached?1:clamp(this.maxAlt/d.reach)*.6;else if(d.climb)f=clamp((this.maxAlt-d.climb[0]*.6)/(d.climb[1]-d.climb[0]*.6));else if(d.hold)f=1-ss(1.2,60,Math.abs(this.t-d.hold))**.55;
  add({glider:d.photos?'Photos':d.rings?'Rings':d.hold?'Timing':'Altitude'}[d.story?'':d.v]||o[0]?.k||'Goal',P.obj*clamp(f),P.obj,this.objNote());
  if(P.time){const least=q=>q.k==='Rings'&&!d.need&&!d.needAll?Math.ceil(q.of*.6):q.need,q=this.objList().find(q=>q.n<least(q));add('Time',q?0:P.time*(1-clamp((this.t-d.par[0])/(d.par[1]-d.par[0]))),P.time,q?(q.of>1?`only counts once you have ${least(q)===q.of?'all':'at least'} ${least(q)} ${q.k==='Rustus'?'hits':q.k.toLowerCase()}`:'only counts once the main goal is done'):limit())}
  if(P.first&&this.lead)add('First home',this.lead.won?0:P.first,P.first,this.lead.won?'the other pilot was quicker':'you were quicker');
  if(P.acc){let a;if(d.landRw)a=this.onRw?1-.55*clamp(this.accD/(this.landRw.w/2)):0;else if(this.land.strip){a=1-ss(.1,1,this.accD/60)}else a=1-ss(.06,1.25,this.accD/this.land.r);add('Accuracy',P.acc*a,P.acc,d.landRw?(this.onRw?far(this.accD).replace('from the centre','off the centre line'):'missed the runway'):far(this.accD))}
  if(P.imp){const im=this.landHit??9;const [a,b]=d.v==='gyro'||d.v==='plane'?[1.3,6]:d.v==='glider'?[1.5,6.5]:[2.2,10];const off=d.landRw&&!this.onRw?.4:1;add('Soft landing',P.imp*(1-ss(a,b,im))*off,P.imp,off<1?'off the runway':hit(this.landHit))}
  if(this.fresh)L.push({k:'Fresh starts',v:-Math.min(25,this.fresh*5),m:0,note:`${this.fresh} from the last checkpoint`});if(this.dmg)L.push({k:'Bumps',v:-Math.min(20,Math.round(this.dmg)),m:0,note:'points off for hitting things'});return this.tot(L)}
 objNote(){const d=this.d,n=(a,b)=>`${a} of ${b}`;if(this.rings.length){const T=this.rings.filter(r=>r.kind==='t'),m=this.rings.filter(r=>r.kind!=='t'),k=a=>a.filter(r=>r.done).length;return n(k(m),m.length)+(T.length?`, timed bonus rings ${n(k(T),T.length)}`:'')+(m.some(r=>r.kind==='b'&&!r.done)?', bonus rings count extra':'')}
  if(this.balloons.length)return n(this.popped,this.nBal);if(this.targets.length)return n(this.targets.filter(t=>t.hit).length,this.targets.length);if(this.pads.length)return `${n(this.padI,this.pads.length)}, centred landings score more`;if(this.visits.length)return n(this.visI,this.visits.length);if(this.lead&&this.lead.mode==='follow')return `${Math.round(this.lead.share*100)}% of the way side by side, full marks at 85%`;if(this.boss&&this.boss.lure)return '';if(this.dips.length)return n(this.dips.filter(p=>p.done).length,this.dips.length);if(this.fires.length)return `${n(this.fires.filter(p=>p.out).length,this.fires.length)}, a hit near the middle scores more`;if(this.photos.length)return `${n(this.photos.filter(p=>p.best>.3).length,this.photos.length)}, better framing scores more`;if(this.boss)return `${n(this.boss.max-this.boss.hp,this.boss.max)} hits`;if(this.ball)return '';if(d.reach)return `reached ${Math.round(this.maxAlt)} m of ${d.reach}`;if(d.climb)return `topped out at ${Math.round(this.maxAlt)} m, full marks at ${d.climb[1]}`;if(d.hold)return `landed at ${Math.floor(this.t/60)}:${String(Math.floor(this.t%60)).padStart(2,'0')}, aim for ${Math.floor(d.hold/60)}:${String(d.hold%60).padStart(2,'0')}`;return ''}
 tot(L){return {lines:L,total:clamp(L.reduce((s,l)=>s+l.v,0),0,100)}}
}
