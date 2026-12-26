// The title screen goes from island to island. While one is on show the next is built behind it, a few milliseconds a frame,
// with the same machinery that builds the region ahead in a free flight. Then the last picture of the old island is laid over
// the screen, the islands change places under it, and once the new one stands ready the old picture fades away.
import * as THREE from 'three';
import {Realm} from './realm.js';
import {clamp} from './util.js';
// a day goes by on the way round
const DAY=[['marisol','golden'],['nation','dusk'],['frost','night'],['mikazuki','morning'],['ixkaan','day']];
// where the title looks at each island from: c centre of the turn, r its radius, y height over the sea, l what it looks at,
// a the angle it swings about (0 = south of the centre, looking north), s how far it swings, w how fast. The sights stand in
// the upper part of the picture, clear of the title; behind the menu the camera looks up a little (m)
const VIEW={
 marisol:{c:[-80,100],r:1150,y:137.5,l:[-230,135,-120],a:.55,s:.7,w:.005},
 nation:{c:[1900,-380],r:400,y:62,l:[1900,-14,-380],a:1.55,s:.3,w:.021,m:.09},
 frost:{c:[-520,600],r:650,y:110,l:[-520,95,600],a:-.03,s:.24,w:.02,m:.02},
 mikazuki:{c:[60,-260],r:185,y:15,l:[78,-5,-256],a:.3,s:.3,w:.028,m:.05},
 ixkaan:{c:[60,-250],r:430,y:85,l:[60,-4,-250],a:.36,s:.3,w:.019,m:.08}};
const SHOW=30,FADE=2.4,LONG=12;
export class Tour{
 constructor(G){this.G=G;this.R=new Realm(G.gfx,{made:w=>{w.fxCb=(...a)=>G.w===w&&G.fx.fx(...a)}});this.t=0;this.up=0;this.phase='';this.pic=null;this.hold=false}
 // the camera on the title and behind the menus, t seconds after the island came up
 look(w,c,t){const V=VIEW[w.id];if(!V){const r=w.def.size*.27,a=.55+Math.sin(t*.005)*.7,x=Math.sin(a)*r,z=100+Math.cos(a)*r;c.position.set(x,Math.max((w.def.runway.h+190)*.55,w.hf.at(x,z)+40)+Math.sin(t*.2)*4,z);c.lookAt(-150,54,-120);return}
  const a=V.a+Math.sin(t*V.w)*V.s,x=V.c[0]+Math.sin(a)*V.r,z=V.c[1]+Math.cos(a)*V.r,k=clamp(V.y/35);c.position.set(x,Math.max(V.y,w.hf.at(x,z)+40*k)+Math.sin(t*.2)*4*k*k,z);c.lookAt(...V.l);if(V.m&&this.G.mode!=='title')c.rotateX(V.m)}
 // the islands may change while the title or the first menu is up, not under a page that someone is reading or setting
 get free(){const G=this.G;return !this.hold&&(G.mode==='title'||G.mode==='menu'&&!!G.ui.querySelector('.home'))}
 // the next stop, and its hour
 get to(){return DAY[(DAY.findIndex(d=>d[0]===this.G.w.id)+1)%DAY.length]}
 // is the picture covered? Then nothing that happens below shows, and slow frames say nothing about this machine
 get busy(){return !!this.phase||this.toil>0&&this.toil<LONG}
 step(real){const G=this.G,R=this.R,dt=Math.min(real,1);this.up+=dt;if(this.phase)return this.change(dt);if(!this.free){this.toil=0;return}this.t+=dt;
  const n=R.next,[id,tod]=this.to;
  if(n&&(n.id!==id||n.gk!==G.gfx.heavy()))return R.drop();
  if(!n){if(this.up>4&&this.t>2){R.w=G.w;R.next={id,gk:G.gfx.heavy(),job:R.build(id)};this.toil=0}return}
  if(!n.ready){this.toil+=dt;const ms=this.ms||clamp(real*150,6,40),s=/* a slow machine gives the same share of its longer frames */performance.now();let r;do r=n.job.next();while(!r.done&&r.value!=='rest'&&performance.now()-s<ms);if(r.done){n.ready=true;this.toil=0}return}
  // let whoever is flying past leave the picture first
  if(G.fb)G.fb.hold=this.t>SHOW-7;if(this.t>SHOW&&(!G.fb?.air.length||this.t>SHOW+12)){this.phase='shot';this.tod=tod}}
 // called once a frame has been drawn: keep it as a picture
 drawn(){if(this.phase==='shot'){const s=this.G.gfx.canvas,k=Math.min(1,2560/s.width),p=document.createElement('canvas');p.className='still';p.width=Math.round(s.width*k);p.height=Math.round(s.height*k);p.getContext('2d').drawImage(s,0,0,p.width,p.height);s.after(p);this.pic=p;this.phase='swap'}
  else if(this.phase==='settle')this.n++}
 // no picture is needed while the graphics card is still getting its programs ready
 get wait(){return this.phase==='swap'||this.phase==='shade'||this.phase==='settle'&&this.s<4&&!this.G.gfx.built()}
 change(dt){const G=this.G;
  if(this.phase==='swap'){this.swap(this.tod);this.job=G.w.shadeJob();this.phase='shade'}
  else if(this.phase==='shade'){const s=performance.now();let r;do r=this.job.next();while(!r.done&&performance.now()-s<12);if(r.done){this.job=null;G.gfx.prime();this.phase='settle';this.n=this.s=0}}
  else if(this.phase==='settle'){this.s+=dt;if(this.s>.35&&(this.n>=12||this.n>2&&this.s>1.5)){const p=this.gone=this.pic;this.pic=null;this.phase='';this.t=0;p.classList.add('out');setTimeout(()=>p.remove(),FADE*1e3+300);if(G.fb){G.fb.hold=false;G.fb.next=1.5}Object.assign(G.tune,{n:0,s:0,wn:0,ws:0})}}}
 // the island built in the background becomes the one on show, and the old one goes
 swap(tod){const G=this.G,n=this.R.next,old=G.w,w=n.world;this.R.next=null;G.dayOff();G.fb?.clear();G.fx.clear();old.live=false;w.root.visible=true;w.rest(false);w.activate(true);G.w=this.R.w=w;G.gxT=false;G.gfx.setTOD(tod,w.env);G.gfx.wx.start('clear',w);G.tt=0;old.dispose();this.t=0}
 // somebody wants to fly: true if the island they want is the one waiting in the wings
 take(id,tod){const n=this.R.next,ok=n?.ready&&n.id===id&&n.gk===this.G.gfx.heavy();if(ok){this.swap(tod);this.G.w.shade()}this.stop();return !!ok}
 stop(){if(this.job){for(const _ of this.job);this.job=null}if(this.R.next)this.R.drop();this.pic?.remove();this.gone?.remove();this.pic=this.gone=null;this.phase='';this.t=this.toil=0;if(this.G.fb)this.G.fb.hold=false}
}
