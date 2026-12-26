// Traffic behind the title: now and then somebody from the club flies across the view.
import * as THREE from 'three';
import {PlayerView} from './view.js';
import {PILOTS} from './look.js';
import {clamp,lerp,wrapPi,TAU} from './util.js';
// speed in m/s, distance from the camera, how much the path may climb
const CAST=[['glider',9,[13,21],-.05],['belt',7,[8.5,14],.04],['gyro',11,[11,20],.02],['bird',8,[9,15],.03],['plane',14,[14,24],.02],['glider',10,[20,32],-.05],['shell',13,[13,20],0],['stunt',17,[13,22],.03],['belt',7.5,[10,16],.12]];
// radius of the ball that holds each vehicle
const SIZE={stunt:6,glider:6.2,belt:2.6,gyro:5,plane:7,bird:3.4,shell:2.2};
const FR=new THREE.Frustum(),PM=new THREE.Matrix4(),BALL=new THREE.Sphere();
const R=(a,b)=>a+Math.random()*(b-a);
export class Flybys{
 constructor(scene,fx){this.scene=scene;this.fx=fx;this.cast=[];this.air=[];this.next=.6;this.build=0;this.t=0;this.last=null;const s=Math.random()*6|0;this.who=CAST.map((c,i)=>PILOTS[(s+i)%6])}
 // models are made one at a time so the picture never stops for long
 make(){const i=this.cast.length;if(i>=CAST.length)return;const [kind,sp,ds,cl]=CAST[i],pv=new PlayerView(kind,this.who[i],i%5,this.scene);if(pv.cannon)pv.cannon.visible=false;this.cast.push({kind,sp,ds,cl,pv});this.hide(pv)}
 hide(pv){pv.g.visible=pv.blob.visible=false;pv.trails.forEach(t=>{t.m.visible=false})}
 // is any part of a vehicle of this kind, at this point, in the picture?
 inView(cam,kind,p){FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));BALL.center.copy(p);BALL.radius=SIZE[kind]+.6;return FR.intersectsSphere(BALL)}
 trailInView(cam,pv){return pv.trails.some(t=>t.p.some(q=>q[3]>.01&&FR.containsPoint(BALL.center.set(q[0],q[1],q[2]))))}
 launch(cam,world){const free=this.cast.filter(c=>!this.air.some(a=>a.c===c)&&(c.kind!==this.last||this.cast.length<3));if(!free.length)return;const c=free[Math.random()*free.length|0];this.last=c.kind;
  const f=new THREE.Vector3();cam.getWorldDirection(f);const tilt=f.y/Math.hypot(f.x,f.z);f.y=0;f.normalize();const r=new THREE.Vector3(-f.z,0,f.x),ty=Math.tan(cam.fov*Math.PI/360),tx=ty*cam.aspect,side=Math.random()<.5?-1:1;
  const at=(d,x,y)=>cam.position.clone().addScaledVector(f,d).addScaledVector(r,x).add(new THREE.Vector3(0,y+d*tilt,0));
  // mostly across the view, sometimes from far off towards the camera and out past the edge
  const near=R(...c.ds),come=c.kind!=='shell'&&Math.random()<.35,d0=come?near*2.6:near*R(.95,1.35),d1=near*(come?.75:R(.8,1.25)),wide=SIZE[c.kind]*1.3+1;
  const y0=d0*ty*R(.15,.5),y1=d1*ty*R(.25,.62)+c.cl*near;const p0=at(d0,-side*(d0*tx+wide),y0),p2=at(d1,side*(d1*tx*1.06+wide),y1),p1=p0.clone().lerp(p2,.5).addScaledVector(f,R(-.12,.3)*near);if(c.kind==='shell'){p1.y+=near*.42;p0.y-=near*.25;p2.y-=near*.25}else p1.y+=R(-.05,.1)*near;
  // stay clear of hills and buildings
  let up=0;for(let i=0;i<=16;i++){const q=this.at(p0,p1,p2,i/16),g=world.ground(q.x,q.z,1e4).y;up=Math.max(up,g+9-q.y)}if(up>near*.5)return;for(const q of[p0,p1,p2])q.y+=up;
  // the first moment must be outside the picture, whatever the window's shape
  for(let i=0;i<40&&this.inView(cam,c.kind,p0);i++)p0.addScaledVector(r,-side*2);if(this.inView(cam,c.kind,p0))return;
  let len=0,q=p0;for(let i=1;i<=16;i++){const n=this.at(p0,p1,p2,i/16);len+=n.distanceTo(q);q=n}c.pv.g.visible=true;c.pv.trails.forEach(t=>{t.clear();t.m.visible=true});this.air.push({c,p0,p1,p2,len,s:0,v:{kind:c.kind,p:{x:0,y:0,z:0},v:{x:0,y:0,z:0},speed:c.sp,va:c.sp,h:0,pitch:0,bank:0,grounded:false,crashed:false,off:1,thr:c.kind==='belt'?11:.85,hover:0,rpm:1,flap:.8,phase:0,state:'fly',spin:0,walk:0,flare:0,h0:0},b:0,wob:Math.random()*9});return true}
 at(a,b,c,t){const u=1-t;return new THREE.Vector3(a.x*u*u+2*b.x*u*t+c.x*t*t,a.y*u*u+2*b.y*u*t+c.y*t*t,a.z*u*u+2*b.z*u*t+c.z*t*t)}
 step(dt,cam,world){this.t+=dt;if((this.build-=dt)<=0){this.build=.7;this.make()}
  if(!this.hold)if(!this.air.length||this.air.length<2&&Math.random()<dt*.03)if((this.next-=dt)<=0)this.next=this.launch(cam,world)?R(2,5):.4;
  for(const a of this.air){a.s+=a.c.sp*dt;const t=a.s/a.len,v=a.v;const p=this.at(a.p0,a.p1,a.p2,Math.min(t,1)),q=t<.98?this.at(a.p0,a.p1,a.p2,t+.02).sub(p).normalize():a.p2.clone().sub(a.p1).normalize(),T=this.t+a.wob;
   // past the end of the path it flies straight on, and only leaves once it and its trail are out of the picture
   if(t>1)p.addScaledVector(q,a.s-a.len);p.y+=Math.sin(T*1.1)*.25*Math.min(1,t*6);if(t>.6&&!this.inView(cam,a.c.kind,p)&&!this.trailInView(cam,a.c.pv)){this.hide(a.c.pv);a.end=1;continue}const h=Math.atan2(q.x,-q.z),turn=a.h===undefined?0:wrapPi(h-a.h)/Math.max(dt,.001);a.h=h;a.b=lerp(a.b,clamp(turn*1.6,-.7,.7),1-Math.exp(-3*dt));
   v.h=h;v.p.x=p.x;v.p.y=p.y;v.p.z=p.z;v.v.x=q.x*a.c.sp;v.v.y=q.y*a.c.sp;v.v.z=q.z*a.c.sp;const up=Math.asin(clamp(q.y,-1,1));v.pitch=v.kind==='belt'?-.38+Math.sin(T*.9)*.06:up;v.bank=v.kind==='shell'?a.s*.16:a.b+Math.sin(T*.8)*.07;v.phase+=dt*5.5;v.thr=v.kind==='belt'?10+3*Math.sin(T*2):.85;a.c.pv.update(v,dt,this.fx,{x:0,y:0},world,null);a.c.pv.blob.visible=false;
   if(v.kind==='shell'&&a.c.pv.cannon)a.c.pv.cannon.visible=false}
  this.air=this.air.filter(a=>!a.end)}
 clear(){for(const a of this.air)this.hide(a.c.pv);this.air=[]}
 dispose(){this.cast.forEach(c=>c.pv.dispose());this.cast=[];this.air=[]}
}
