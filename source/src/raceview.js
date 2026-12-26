// What an air race looks like: the gates with their inflatable pylons, and the five rivals with their own planes and faces.
import * as THREE from 'three';
import {B} from './build.js';
import {propMat,U} from './gfx.js';
import {PILOTS} from './look.js';
import {TAU,hyp,damp} from './util.js';
import {biplaneLite} from './biplane.js';
import {ringMesh,PlayerView} from './view.js';
const QUIET={fx(){},add(){}};
// a rival as the pilot model wants it: the build of a club pilot, but their own face and clothes
export const rivalPilot=q=>{const p=PILOTS.find(a=>a.id===q.like)||PILOTS[2];return {...p,id:q.id,name:q.name,bio:q.bio,look:{...p.look,...q.look}}};
// tall cones of cloth filled with air, in bands of red and white, leaning a little as real ones do
function pylon(b,x,y,z,h,c){const n=7;b.mt=10;for(let i=0;i<n;i++){const a=i/n,e=(i+1)/n,r=q=>1.55*(1-q)+.42*q;b.cyl(x,y+a*h,z,r(a),r(e),h/n,i%2?'#fffaf0':c,{seg:16})}b.sph(x,y+h,z,.44,c,{seg:12});b.mt=9;b.cyl(x,y-.6,z,1.9,1.75,.8,'#3a3f45',{seg:16})}
export class RaceView{
 constructor(R,w,scene){this.R=R;this.scene=scene;this.w=w;this.g=new THREE.Group();scene.add(this.g);const b=new B();b.solid=false;
  this.gates=R.c.gates.map(a=>{const o=ringMesh(a.r,a.j?'n':'r');o.position.set(...a.p);o.rotation.set(Math.asin(a.d[1])*.6,-a.h,0,'YXZ');this.g.add(o);const c=Math.cos(a.h),s=Math.sin(a.h);
   if(!a.cave)for(const q of[-1,1]){const x=a.p[0]+c*q*(a.r+5),z=a.p[2]+s*q*(a.r+5),y=Math.max(0,w.hf.at(x,z)),h=a.p[1]+a.r*.35-y;if(h>6&&h<46&&!w.solids.hit(x,y+h*.5,z,2.5))pylon(b,x,y,z,h,a.j?'#e8452f':'#17181c')}
   return o});
  // a chequered banner over the line
  {const a=R.c.gates[0],n=18,W=2*(a.r+4)/n;b.mt=10;b.push(a.p[0],a.p[1]+a.r+1.2,a.p[2],-a.h);for(let i=0;i<n;i++)for(let k=0;k<3;k++)b.box((i-n/2+.5)*W,k*1.1,0,W,1.1,.16,(i+k)%2?'#fffaf0':'#17181c');b.pop()}
  if(b.P.length)this.g.add(b.mesh(propMat));
  this.riv=R.riv.map(a=>{const pv=new PlayerView('stunt',rivalPilot(a.q),{n:a.q.name,c:a.q.liv},scene);pv.smoke.col.set(a.q.liv[0]==='#17181c'?a.q.liv[2]:a.q.liv[0]).lerp(new THREE.Color('#fff'),.45);pv.trails.forEach(t=>{t.m.visible=false});pv.trails=[];pv.lite=biplaneLite({c:a.q.liv},rivalPilot(a.q).look);pv.lite.rotation.order='YXZ';scene.add(pv.lite);return pv})}
 update(dt,fx,cam){const R=this.R,n=this.gates.length,t=U.uTime.value;
  this.gates.forEach((o,j)=>{const k=((j-R.gi)%n+n)%n,on=R.phase!=='done'&&k<3,u=o.userData;o.visible=on||j===0;if(!o.visible)return;u.film.visible=k===0;u.tor.material.emissiveIntensity=k===0?.75+.25*Math.sin(t*5):.12;u.spin.rotation.z=t*(k===0?.5:0);const s=k===0?1:.96;o.scale.setScalar(s)});
  // up close a rival is the full plane with its pilot; further off a light copy takes its place
  this.riv.forEach((pv,i)=>{const a=R.riv[i],d=cam?Math.hypot(a.p.x-cam.x,a.p.y-cam.y,a.p.z-cam.z):0,L=pv.lite;pv.full=d<(pv.full?44:38);pv.g.visible=pv.full;L.visible=!pv.full&&d<3200;pv.smokeOn=R.phase==='race'&&a.rolling>0&&d<900;
   pv.smoke.m.visible=d<900;if(pv.full)pv.update(a,dt,QUIET,{},this.w);else{L.position.set(a.p.x,a.p.y,a.p.z);L.rotation.set(a.pitch,-a.h,-a.bank);L.children[0].castShadow=d<220;pv.blob.visible=false;pv.puff(a,dt,L)}})}
 dispose(){this.scene.remove(this.g);this.riv.forEach(p=>{p.dispose();this.scene.remove(p.lite);p.lite.traverse(o=>o.geometry?.dispose())})}
}
