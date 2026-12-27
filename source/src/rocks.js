// Natural stone: a triplanar rock material, eroded sea arches and buttes, and boulders scattered over each island.
import * as THREE from 'three';
import {stdMat} from './gfx.js';
import {LAYER} from './tex.js';
import {rng,TAU,clamp,ss,noise,fbm,lerp} from './util.js';
const n3=(x,y,z)=>(noise(x+y*.71,z-y*.53)+noise(y+z*.37+31,x-z*.61+7))*.6;
const f3=(x,y,z,o=4)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*n3(x+i*9,y,z-i*5);x*=2.1;y*=2.1;z*=2.1;a*=.5}return s};
let RM=null;
export function rockMat(){if(RM)return RM;return RM=stdMat({vertexColors:true,roughness:.92},{key:'rock',
 vpars:'varying vec3 vWp,vWn;',
 vert:`{vec4 q=vec4(position,1.);vec3 nn=normal;
 #ifdef USE_INSTANCING
  q=instanceMatrix*q;nn=mat3(instanceMatrix)*nn;
 #endif
 vWp=(modelMatrix*q).xyz;vWn=normalize(mat3(modelMatrix)*nn);}`,
 fpars:`varying vec3 vWp,vWn;precision highp sampler2DArray;uniform sampler2DArray uAlb,uNor;uniform vec3 uMean[16];uniform sampler2D uDetail,uNM;uniform float uHalf,uSnow,uWet;vec3 gRn=vec3(0.);float gRh=.5;`,
 frag:`{vec3 N=normalize(vWn),bw=pow(abs(N),vec3(5.));bw/=bw.x+bw.y+bw.z;vec3 X=dFdx(vWp),Y=dFdy(vWp),tot=vec3(1.);gRh=0.;float dist=length(vViewPosition);
  for(int k=0;k<2;k++){float s=k==0?.19:.033,L=k==0?${LAYER.rock}.:${LAYER.cliff}.,wk=k==0?1.-smoothstep(60.,260.,dist):1.;if(wk<.02)continue;vec3 c=vec3(0.);
   if(bw.x>.05){vec2 u=vec2(vWp.z,-vWp.y)*s,a=vec2(X.z,-X.y)*s,b=vec2(Y.z,-Y.y)*s;c+=bw.x*textureGrad(uAlb,vec3(u,L),a,b).rgb;vec3 m=textureGrad(uNor,vec3(u,L),a,b).rgb;gRn+=wk*bw.x*vec3(0.,m.g*2.-1.,m.r*2.-1.);gRh+=bw.x*m.b*.5;}
   if(bw.z>.05){vec2 u=vec2(vWp.x,-vWp.y)*s+.37,a=vec2(X.x,-X.y)*s,b=vec2(Y.x,-Y.y)*s;c+=bw.z*textureGrad(uAlb,vec3(u,L),a,b).rgb;vec3 m=textureGrad(uNor,vec3(u,L),a,b).rgb;gRn+=wk*bw.z*vec3(m.r*2.-1.,m.g*2.-1.,0.);gRh+=bw.z*m.b*.5;}
   if(bw.y>.05){vec2 u=vWp.xz*s,a=X.xz*s,b=Y.xz*s;c+=bw.y*textureGrad(uAlb,vec3(u,L),a,b).rgb;vec3 m=textureGrad(uNor,vec3(u,L),a,b).rgb;gRn+=wk*bw.y*vec3(m.r*2.-1.,0.,1.-m.g*2.);gRh+=bw.y*m.b*.5;}
   c/=uMean[int(L)];c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.3);tot*=mix(vec3(1.),c,.9*wk);}
  float d=texture2D(uDetail,vWp.xz*.03+vWp.y*.011).r;diffuseColor.rgb*=mix(vec3(1.),tot,.8)*(.8+.45*d);
  diffuseColor.rgb*=1.-.45*(1.-smoothstep(.2,2.2,vWp.y+d))*step(-.5,vWp.y);
  float sn=uSnow*smoothstep(.45,.8,N.y+(gRh-.4)*.5);sn=clamp(sn,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.93),sn);diffuseColor.rgb*=1.-.35*uWet*(1.-uSnow);}`,
 normal:`normal=normalize((viewMatrix*vec4(normalize(normalize(vWn)+gRn*.95),0.)).xyz);`,
 light:`reflectedLight.directDiffuse*=mix(1.,texture2D(uNM,vWp.xz/(uHalf*2.)+.5).b,.6);`})}
// grid of (rows+1)x(cols+1) points, columns wrapping
function skin(rows,cols,f,tint){const P=[],C=[],I=[];for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){const p=f(i/rows,j===cols?0:j/cols);P.push(p[0],p[1],p[2]);const c=tint(p,i/rows);C.push(c[0],c[1],c[2])}
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;I.push(a,b,a+1,a+1,b,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
 const N=g.attributes.normal;for(let i=0;i<=rows;i++){const a=i*(cols+1),b=a+cols,v=new THREE.Vector3(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z)}
 return g}
const mesh=g=>{const m=new THREE.Mesh(g,rockMat());m.castShadow=m.receiveShadow=true;return m};
const lin=h=>{const c=new THREE.Color(h);return [c.r,c.g,c.b]};
const strata=(cols,k)=>(p)=>{const u=p[1]*k+f3(p[0]*.03,p[1]*.02,p[2]*.03,2)*1.6,i=Math.floor(u),f=ss(.7,1,u-i),q=n=>cols[((n*7919)%cols.length+cols.length)%cols.length],a=q(i),b=q(i+1),v=.86+.28*(f3(p[0]*.12,p[1]*.12,p[2]*.12,2)+.5);return [0,1,2].map(j=>lerp(a[j],b[j],f)*v)};
export function seaArch(x,z){const tint=strata(['#b39a78','#a58a69','#bda787','#94795b'].map(lin),.16);
 return mesh(skin(76,34,(u,v)=>{const t=u*Math.PI,a=v*TAU,ct=Math.cos(t),st=Math.sin(t),cx=x+ct*35,cy=st*47-5,leg=Math.abs(ct);let R=8.5+7.5*leg*leg+1.5*Math.sin(u*9+1);const nx=ct*Math.cos(a),ny=st*Math.cos(a),nz=Math.sin(a);
  const X=cx+nx*R,Y=cy+ny*R,Z=z+nz*R*1.25;const e=f3(X*.055,Y*.055,Z*.055,5)*7,l=(Math.abs(((Y*.16+f3(X*.03,3,Z*.03,2)*1.6)%1+1)%1-.5)-.25)*2.4;R=Math.max(4.5,R+Math.min(e,Math.cos(a)<-.2?1.2:9)+l);return [cx+nx*R,cy+ny*R,z+nz*R*1.25]},tint))}
// a mesa: rubble skirt, sheer fluted walls with ledges, flat cap
export function butte(x,y0,z,R,H){const tint0=strata(['#c4764f','#b5653f','#cf8a60','#a95a3a','#c67c55'].map(lin),.13),sc=lin('#a5623f');const N=44;
 return mesh(skin(N,54,(u,v)=>{const a=v*TAU,c=Math.cos(a),s=Math.sin(a),k=x*.7+z;let y,r;const jag=f3(c*1.7+k,0,s*1.7,3);if(u<.34){const t=u/.34;y=lerp(-6,H*.4,t);r=lerp(2.15,1.13,Math.pow(t,.62))*R*(1+.10*f3(c*4+k,t*2,s*4,3))+jag*R*.22}
  else if(u<.9){const t=(u-.34)/.56;y=lerp(H*.4,H*1.0,t);const st=Math.floor(t*4+jag*.5)*.028,fl=Math.pow(Math.abs(Math.sin(a*9+jag*5+t)),.5);r=R*(1.06-st-.05*t)+(fl-.7)*R*.16+jag*R*.22+f3(c*R*.09,y*.09,s*R*.09,3)*R*.13}
  else{const t=(u-.9)/.1;y=H*(1+.02*Math.sin(t*3))+f3(c*3*(1-t),k,s*3*(1-t),2)*1.6*(1-t);r=R*(.92+jag*.22)*(1-t)}
  return [x+c*r,y0+y,z+s*r]},(p,u)=>{const q=tint0(p),w=1-ss(.24,.36,u);return q.map((v,i)=>lerp(v,sc[i]*(.8+.4*(f3(p[0]*.3,p[1]*.3,p[2]*.3,2)+.5)),w))}))}
// ---- loose stones
function stone(seed,D){const g=new THREE.IcosahedronGeometry(1,D),p=g.attributes.position,c=[],K=new Map();for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const s=seed*13.7;let r=1+f3(x*.9+s,y*.9,z*.9-s,3)*.75;for(const q of[[.8,.35,.5],[-.6,.5,.62],[.1,.92,-.35],[-.75,.2,-.63]]){const d=(x*q[0]+y*q[1]+z*q[2])*r;if(d>.74)r*=.74/d}p.setXYZ(i,x*r*1.15,y*r*.78,z*r);const k=.8+.4*(f3(x*2+s,y*2,z*2,2)+.5);c.push(k,k,k)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.deleteAttribute('uv');
 // smooth normals over shared corners
 g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*500)).join();const a=K.get(k)||[0,0,0,[]];a[0]+=N.getX(i);a[1]+=N.getY(i);a[2]+=N.getZ(i);a[3].push(i);K.set(k,a)}for(const a of K.values()){const l=Math.hypot(a[0],a[1],a[2])||1;for(const i of a[3])N.setXYZ(i,a[0]/l,a[1]/l,a[2]/l)}return g}
const TINT={marisol:['#8f7f6c','#a08e78'],frost:['#6b7078','#7f848b'],mikazuki:['#6f6c67','#7f7a70'],nation:['#97704f','#8a7f74'],ixkaan:['#a39c86','#8d8871'],shoals:['#a89a86','#8b8274'],cinder:['#3a3634','#4d443e'],aerie:['#9a8f7c','#857c70']};
export class Boulders{
 constructor(w){this.w=w}
 *make(free){const w=this.w,r=rng(w.def.seed*17+3),d=w.def,L=this.L=[],col=TINT[w.id].map(h=>new THREE.Color(h)),snow=!!d.snow;yield;
  for(let i=0;i<60000&&L.length<2600;i++){if(i%3000===2999)yield;const x=(r()-.5)*d.size*.9,z=(r()-.5)*d.size*.9,h=w.hf.at(x,z);if(h<.25)continue;const s=w.hf.slope(x,z),cl=noise(x*.011+5,z*.011)+.3;let q=0;if(h<3)q=.10*ss(.0,.5,cl);else if(s>.14&&s<.6)q=ss(.14,.3,s)*(.15+.5*ss(.1,.6,cl));else if(s<=.14)q=.022*ss(.1,.6,cl);if(r()>q||!free(x,z,4))continue;
   const m=1+((r()*3)|0);for(let k=0;k<m;k++){const a=r()*TAU,e=k?1.2+r()*3.5:0,X=x+Math.cos(a)*e,Z=z+Math.sin(a)*e,S=(k?.22:.5)+Math.pow(r(),3)*(k?.5:1.3);if(k&&!free(X,Z,2))continue;L.push({x:X,z:Z,y:w.hf.at(X,Z)-S*.22,s:S,v:(r()*3)|0,ry:r()*TAU,rx:(r()-.5)*.5,sy:.75+r()*.5,c:col[0].clone().lerp(col[1],r()).multiplyScalar(.8+r()*.4),n:snow});yield;}yield;}yield;
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();yield;for(const t of L){M.compose(new THREE.Vector3(t.x,t.y,t.z),q.setFromEuler(e.set(t.rx,t.ry,t.rx*.7)),new THREE.Vector3(t.s,t.s*t.sy,t.s));t.m=M.elements.slice();yield;}yield;
  this.root=new THREE.Group();this.cap=170;this.im=[0,1,2].map(v=>{const m=new THREE.InstancedMesh(stone(v+1,3),rockMat(),this.cap);m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(this.cap*3),3);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;this.root.add(m);return m});yield;this.at=new THREE.Vector3(1e9,0,0)}
 // stones shrink into the ground at the edge of their range, so none pops up
 update(cam,k=1){if(this.at.distanceToSquared(cam)<9)return;this.at.copy(cam);const n=[0,0,0];for(const t of this.L){const R=(70+t.s*120)*k,dx=t.x-cam.x,dz=t.z-cam.z;if(dx>R||dx<-R||dz>R||dz<-R)continue;const d=Math.hypot(dx,t.y-cam.y,dz);if(d>R)continue;const i=n[t.v];if(i>=this.cap)continue;n[t.v]++;const m=this.im[t.v],f=clamp((R-d)/(R*.25)),A=m.instanceMatrix.array,o=i*16;for(let j=0;j<12;j++)A[o+j]=t.m[j]*f;A[o+12]=t.x;A[o+13]=t.y;A[o+14]=t.z;A[o+15]=1;m.instanceColor.array.set([t.c.r,t.c.g,t.c.b],i*3)}
  this.im.forEach((m,v)=>{m.count=n[v];m.visible=n[v]>0;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true})}
 dispose(){this.im.forEach(m=>{m.geometry.dispose();m.dispose()})}
}
