// Geometry builder: merges coloured primitives into one mesh and registers colliders.
import * as THREE from 'three';
import {TAU,clamp} from './util.js';
const cache={},cc={};
const geo=(k,f)=>cache[k]||(cache[k]=(()=>{let g=f();return g.index?g:g})());
const col=c=>cc[c]||(cc[c]=(()=>{const k=new THREE.Color(c);return [k.r,k.g,k.b]})());
// scenery colours are the colours of real plaster, tile, steel and old paint: strong hues are muted and slightly darker.
// on only while an island is being built, so rings, targets and signs of the game itself stay bright
export const WEATHER={on:false};const wc={};
const aged=c=>wc[c]||(wc[c]=(()=>{const k=new THREE.Color(c),h={};k.getHSL(h,THREE.SRGBColorSpace);const s=h.l>.9||h.l<.1?h.s*.6:h.s<=.34?h.s:.34+(h.s-.34)*.46;k.setHSL(h.h,s,h.l>.88?.88+(h.l-.88)*.55:h.l*.95,THREE.SRGBColorSpace);return [k.r,k.g,k.b]})());
const _m=new THREE.Matrix4(),_n=new THREE.Matrix3(),_v=new THREE.Vector3(),_e=new THREE.Euler(),_q=new THREE.Quaternion(),_s=new THREE.Vector3(),_p=new THREE.Vector3();
// surface kind per vertex: n>0 = texture layer n-1 (see tex.js), 0 plain, -1 gloss paint, -2 metal, -3 rubber/leather.
// When a builder does not say, it is guessed from colour, size and shape.
const _h={},hsl=c=>{const k=typeof c==='string'?c:c.join();if(!_h[k]){const o={};(typeof c==='string'?new THREE.Color(c):new THREE.Color(...c)).getHSL(o);_h[k]=[o.h,o.s,o.l]}return _h[k]};
const guess=(c,size,roof,win,stat)=>{const [h,s,l]=hsl(c);if(win===1)return h<.09&&s>.25&&l<.62?13:15;if(win===2||win===4)return 15;if(win===3)return 17;if(roof)return l>.85?8:14;const wood=h>.035&&h<.13&&s>.18&&s<.75&&l<.62&&l>.1;
 if(stat||size>4){if(wood)return 9;if(s<.17)return l<.4?(size>3?16:-3):l<.82?(size>1.6?7:-2):15;return size>1.6?15:-1}
 return s<.2?(l>.36?-2:-3):wood&&l<.45?-3:-1};
const uvAuto=(g,v,n,sx,sy,sz)=>{const t=g.type[0]+g.type[1];if(t==='Cy'||t==='Co'){if(Math.abs(n.y)>.95)return [v.x*sx,v.z*sz];return null}if(t==='Sp'||t==='To'||t==='La')return null;const x=n.x/sx,y=n.y/sy,z=n.z/sz,l=Math.hypot(x,y,z)||1,ny=y/l;if(Math.abs(ny)>.95)return [v.x*sx,v.z*sz];const q=Math.hypot(x,z)||1;return [(v.x*sx*z-v.z*sz*x)/q,v.y*sy/Math.sqrt(Math.max(.05,1-ny*ny))]};
export class B{
 constructor(world=null){this.w=world;this.P=[];this.N=[];this.C=[];this.F=[];this.U=[];this.I=[];this.M=new THREE.Matrix4();this.st=[];this.em=0;this.T=[];this.sway=0;this.solid=true}
 push(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1){this.st.push(this.M.clone());_m.compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz,'YXZ')),_s.set(s,s,s));this.M.multiply(_m);return this}
 pop(){this.M=this.st.pop();return this}
 add(g,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,win=0,uvf=null){
  _m.compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz,'YXZ')),_s.set(sx,sy,sz));_m.premultiply(this.M);_n.getNormalMatrix(_m);
  const tc=g.attributes.color,p=g.attributes.position,n=g.attributes.normal,b=this.P.length/3,k=typeof c==='string'?(WEATHER.on&&!this.em?aged(c):col(c)):c,uv=g.attributes.uv,mt=this.mt!==undefined?(typeof this.mt==='function'?this.mt(c):this.mt):this.em?0:guess(c,Math.max(sx,sy,sz)*this.M.elements[5],!uv&&!g.index,win,!!this.w),R0=(sx+sz)*3.14159;
  for(let i=0;i<p.count;i++){_v.fromBufferAttribute(p,i);if(uvf){const q=uvf(_v,_p.fromBufferAttribute(n,i),sx,sy,sz);this.U.push(q[0],q[1])}else{const q=uvAuto(g,_v,_p.fromBufferAttribute(n,i),sx,sy,sz);if(q)this.U.push(q[0],q[1]);else this.U.push(uv?uv.getX(i)*R0:0,uv?uv.getY(i)*(g.type==='SphereGeometry'?sy*3.14:sy):0)}this.T.push(mt);_v.applyMatrix4(_m);this.P.push(_v.x,_v.y,_v.z);_v.fromBufferAttribute(n,i).applyMatrix3(_n).normalize();this.N.push(_v.x,_v.y,_v.z);if(tc)this.C.push(k[0]*tc.getX(i),k[1]*tc.getY(i),k[2]*tc.getZ(i));else this.C.push(k[0],k[1],k[2]);this.F.push(this.em,win,this.sway)}
  if(g.index)for(let i=0;i<g.index.count;i++)this.I.push(b+g.index.getX(i));else for(let i=0;i<p.count;i++)this.I.push(b+i);return this}
 // box: centred on x,z sitting on y
 box(x,y,z,w,h,d,c,{ry=0,rx=0,rz=0,win=0,col:cl=this.solid}={}){this.add(geo('box',()=>new THREE.BoxGeometry(1,1,1)),c,x,y+h/2,z,w,h,d,rx,ry,rz,win,win?(v,n,sx,sy,sz)=>[Math.abs(n.y)>.5?0:Math.abs(n.x)>.5?v.z*sz+500:v.x*sx+500,Math.abs(n.y)>.5?0:(v.y+.5)*sy+Math.min(0,y)]:null);if(cl&&this.w)this.cbox(x,y,z,w,h,d,ry);return this}
 cyl(x,y,z,r0,r1,h,c,{seg=12,rx=0,ry=0,rz=0,open=false,win=0,col:cl=this.solid}={}){this.add(geo(`c${(r1/r0).toFixed(3)}_${seg}_${open}`,()=>new THREE.CylinderGeometry(r1/r0,1,1,seg,1,open)),c,x,y+h/2,z,r0,h,r0,rx,ry,rz,win,win?(v,n,sx,sy)=>[Math.abs(n.y)>.9?0:Math.atan2(v.x,v.z)*r0+500,Math.abs(n.y)>.9?0:(v.y+.5)*sy+Math.min(0,y)]:null);if(cl&&this.w&&!rx&&!rz)this.ccyl(x,y,z,Math.max(r0,r1),h);return this}
 sph(x,y,z,r,c,{sx=1,sy=1,sz=1,seg=14,rx=0,ry=0,rz=0}={}){return this.add(geo('s'+seg,()=>new THREE.SphereGeometry(1,seg,Math.max(6,seg*.65|0))),c,x,y,z,r*sx,r*sy,r*sz,rx,ry,rz)}
 cone(x,y,z,r,h,c,{seg=12,rx=0,ry=0,rz=0}={}){return this.add(geo('k'+seg,()=>new THREE.ConeGeometry(1,1,seg)),c,x,y+h/2,z,r,h,r,rx,ry,rz)}
 tor(x,y,z,R,r,c,{seg=32,tseg=8,rx=0,ry=0,rz=0,arc=TAU}={}){return this.add(geo(`t${(r/R).toFixed(4)}_${seg}_${tseg}_${arc.toFixed(3)}`,()=>new THREE.TorusGeometry(1,r/R,tseg,seg,arc)),c,x,y,z,R,R,R,rx,ry,rz)}
 // gable roof w along x, d along z ridge along x
 roof(x,y,z,w,h,d,c,{ry=0}={}){return this.add(geo('roof',()=>{const s=new THREE.BufferGeometry();const v=[[-.5,0,.5],[.5,0,.5],[.5,1,0],[-.5,1,0],[.5,0,-.5],[-.5,0,-.5]];const f=[[0,1,2],[0,2,3],[4,5,3],[4,3,2],[1,4,2],[5,0,3],[0,5,4],[0,4,1]];const a=[];for(const t of f)for(const i of t)a.push(...v[i]);s.setAttribute('position',new THREE.Float32BufferAttribute(a,3));s.computeVertexNormals();return s}),c,x,y,z,w,h,d,0,ry,0)}
 beam(a,b,r,c,{seg=6,r1=r}={}){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||.001;const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx/l,dy/l,dz/l));const e=new THREE.Euler().setFromQuaternion(q,'YXZ');return this.add(geo(`c${(r1/r).toFixed(3)}_${seg}_false`,()=>new THREE.CylinderGeometry(r1/r,1,1,seg,1,false)),c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,l,r,e.x,e.y,e.z)}
 tri(pts,c,{flat=true}={}){const b=this.P.length/3,k=typeof c==='string'?(WEATHER.on&&!this.em?aged(c):col(c)):c;const a=pts.map(p=>_v.set(...p).applyMatrix4(this.M).toArray());const n=new THREE.Vector3().subVectors(new THREE.Vector3(...a[1]),new THREE.Vector3(...a[0])).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...a[2]),new THREE.Vector3(...a[0]))).normalize();a.forEach((p,i)=>{this.P.push(...p);this.N.push(n.x,n.y,n.z);this.C.push(k[0],k[1],k[2]);this.F.push(this.em,0,this.sway);const o=pts[i];this.U.push(o[0],Math.abs(n.y)>.35?o[2]:o[1]);this.T.push(typeof this.mt==='function'?this.mt(c):this.mt||0)});for(let i=1;i<a.length-1;i++)this.I.push(b,b+i,b+i+1);return this}
 lathe(x,y,z,prof,c,{seg=20,s=1}={}){return this.add(new THREE.LatheGeometry(prof.map(p=>new THREE.Vector2(p[0],p[1])),seg),c,x,y,z,s,s,s)}
 cbox(x,y,z,w,h,d,ry=0){_v.set(x,y,z).applyMatrix4(this.M);const e=this.M.elements,base=Math.atan2(-e[2],e[0]),s=Math.hypot(e[0],e[1],e[2]);const a=base+ry;this.w.addCollider({t:0,x:_v.x,z:_v.z,y0:_v.y,y1:_v.y+h*s,hx:w*s/2,hz:d*s/2,c:Math.cos(a),s:Math.sin(a)});return this}
 ccyl(x,y,z,r,h){_v.set(x,y,z).applyMatrix4(this.M);const e=this.M.elements,s=Math.hypot(e[0],e[1],e[2]);this.w.addCollider({t:1,x:_v.x,z:_v.z,y0:_v.y,y1:_v.y+h*s,r:r*s});return this}
 geom(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.C,3));g.setAttribute('aFx',new THREE.Float32BufferAttribute(this.F,3));g.setAttribute('aMt',new THREE.Float32BufferAttribute(this.T,1));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.U,2));g.setIndex(this.P.length/3>65535?new THREE.Uint32BufferAttribute(this.I,1):new THREE.Uint16BufferAttribute(this.I,1));g.computeBoundingSphere();return g}
 mesh(mat,{cast=true,recv=true}={}){const m=new THREE.Mesh(this.geom(),mat);m.castShadow=cast;m.receiveShadow=recv;return m}
}
// ------------------------------------------------------------------ collision world (no rendering)
export class Solids{
 constructor(){this.g=new Map();this.s=48;this.all=[]}
 addCollider(c){const r=c.t?c.r:Math.hypot(c.hx,c.hz);this.all.push(c);const s=this.s;for(let i=Math.floor((c.x-r)/s);i<=Math.floor((c.x+r)/s);i++)for(let j=Math.floor((c.z-r)/s);j<=Math.floor((c.z+r)/s);j++){const k=i*4096+j;let a=this.g.get(k);if(!a)this.g.set(k,a=[]);a.push(c)}}
 near(x,z){return this.g.get(Math.floor(x/this.s)*4096+Math.floor(z/this.s))||[]}
 // highest walkable top below y (with step tolerance)
 floor(x,z,y,step=1.2){let h=-1e9;for(const c of this.near(x,z)){if(c.dead)continue;if(c.y1>y+step||c.y1<h)continue;if(c.t?Math.hypot(x-c.x,z-c.z)<c.r:(()=>{const dx=x-c.x,dz=z-c.z;return Math.abs(dx*c.c-dz*c.s)<c.hx&&Math.abs(dx*c.s+dz*c.c)<c.hz})())h=c.y1}return h}
 // sphere test -> {nx,ny,nz,d} push out
 hit(x,y,z,r){for(const c of this.near(x,z)){if(c.dead)continue;if(y+r<c.y0||y-r>c.y1)continue;const dx=x-c.x,dz=z-c.z;
   if(c.t){const d=Math.hypot(dx,dz);if(d<c.r+r){if(y>c.y1){const o=y-c.y1;if(d<c.r)return {nx:0,ny:1,nz:0,d:r-o}}return {nx:dx/(d||1),ny:0,nz:dz/(d||1),d:c.r+r-d}}}
   else{const lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c;const ox=Math.abs(lx)-c.hx,oz=Math.abs(lz)-c.hz;if(ox<r&&oz<r){if(y>c.y1&&ox<0&&oz<0)return {nx:0,ny:1,nz:0,d:r-(y-c.y1)};let ax=0,az=0,d;if(ox>oz){ax=Math.sign(lx)||1;d=r-ox}else{az=Math.sign(lz)||1;d=r-oz}return {nx:ax*c.c+az*c.s,ny:0,nz:-ax*c.s+az*c.c,d}}}}return null}
}
