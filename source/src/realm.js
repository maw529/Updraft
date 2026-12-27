// The archipelago: every region keeps its own coordinates, centred on itself, and this says where each lies in the one sea.
// The region you are in is simulated and drawn in full. The next one is built bit by bit while you fly and drawn beside it.
// In open water between the two, the origin moves over; nothing on screen changes when it does.
import * as THREE from 'three';
import {U} from './gfx.js';
import {World} from './world.js';
import {sunJob} from './sunbake.js';
import {REGIONS} from './islands.js';
import {clamp} from './util.js';
// metres east and south of Isla Marisol
export const AT={marisol:[0,0],nation:[-6300,-1100],frost:[4300,-5700],mikazuki:[9900,-1900],ixkaan:[8300,5700],shoals:[4900,350],cinder:[3100,5500],aerie:[-1900,-7100]};
export const org=id=>AT[id]||[0,0];
export const toSea=(id,x,z)=>[x+org(id)[0],z+org(id)[1]];
// how far a point of the sea (global) is outside a region's square; negative inside
export const outside=(id,X,Z)=>Math.max(Math.abs(X-AT[id][0]),Math.abs(Z-AT[id][1]))-REGIONS[id].size/2;
const NEAR=2700,KEEP=3500;
export class Realm{
 constructor(gfx,o={}){this.gfx=gfx;this.o=o;this.on=false;this.next=null;this.cam=new THREE.PerspectiveCamera()}
 // free: may fly from region to region. Otherwise the others are only scenery
 start(w,free){this.w=w;this.free=free;this.on=true;if(this.next&&this.next.id===w.id)this.drop()}
 stop(){this.drop();this.on=false}
 drop(){const n=this.next;this.next=null;this.gfx.near=null;if(n?.world)n.world.dispose()}
 off(id){const a=org(this.w.id),b=org(id);return [b[0]-a[0],b[1]-a[1]]}
 rank(X,Z){return Object.keys(AT).map(id=>[outside(id,X,Z),id]).sort((a,b)=>a[0]-b[0])}
 // which region should be ready, given where the pilot is and where they are heading
 want(p,v){const a=org(this.w.id),X=p.x+a[0],Z=p.z+a[1],t=18,k=Math.hypot(v?.x||0,v?.z||0)>5?t:0,R=this.rank(X+(v?.x||0)*k,Z+(v?.z||0)*k).filter(r=>r[1]!==this.w.id),n=this.next&&R.find(r=>r[1]===this.next.id),q=n&&n[0]<R[0][0]+(this.next.ready?250:600)?n:R[0];/* no changing one's mind over a few metres */return q&&outside(q[1],X,Z)<NEAR+600&&q[0]<NEAR?q[1]:null}
 step(dt,p,v,cam){this.ms=0;if(!this.on||!this.free)return null;const a=org(this.w.id),X=p.x+a[0],Z=p.z+a[1];let n=this.next;const want=this.want(p,v);
  if(n&&n.id!==want&&(want||outside(n.id,X,Z)>KEEP)){this.drop();n=null}
  if(!n&&want)n=this.next={id:want,job:this.build(want),ready:false};
  if(!n)return null;const here=outside(this.w.id,X,Z),there=outside(n.id,X,Z);
  if(!n.ready){const ms=there<60?24:there<500?12:there<here+500?8:4.5,t=performance.now()+ms*(clamp(dt*60,.35,1)-1);/* the same share of a short frame on a fast screen */let r;do r=n.job.next();while(!r.done&&r.value!=='rest'&&performance.now()-t<ms);this.ms=performance.now()-t+ms*(clamp(dt*60,.35,1)-1);if(r.done){n.ready=true;this.gfx.near=n}}
  else{n.world.terrain.setQ(this.gfx.Q.tex);n.world.terrain.update(n.cam.position,this.gfx.Q.lod);if(there<here-90)return n.id}
  return null}
 *build(id){yield*World.land(id);const w=new World(id,this.gfx);this.next.world=w;w.root.visible=false;w.env=yield*this.gfx.landJob(w.hf,true);w.env.uOrg=new THREE.Vector2(...org(id));yield'rest';yield*sunJob(this.gfx.r,w.hf,w.env.uHtF,U.uSun.value,w.env.nm,w.env.sh,8);w.env.sunAt=U.uSun.value.clone();yield*w.slowly();w.gk=this.gfx.heavy();this.o.made?.(w);const ex=this.o.extra?yield*this.o.extra(w):null;
  this.next.cam=this.cam;this.next.off=()=>this.off(id);yield*this.gfx.warm(w,ex?ex.roots:[]);ex?.done()}
 // the pilot has crossed over: the two change places
 swap(){const n=this.next,old=this.w,[dx,dz]=this.off(n.id);old.live=false;this.w=n.world;this.next={id:old.id,world:old,ready:true,cam:this.cam,off:()=>this.off(old.id)};n.world.root.visible=true;old.root.visible=false;n.world.activate();this.gfx.near=this.next;old.rest(true);n.world.rest(false);return {w:n.world,dx,dz}}
}
