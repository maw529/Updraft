// Molten rock: a lake in a crater, and streams that run to the sea under a broken black crust.
import * as THREE from 'three';
import {U,SKY_GLSL} from './gfx.js';
let mat;
// uv.x across (0..1), uv.y metres downstream; a lake uses flow 0
const lavaMat=()=>mat||(mat=new THREE.ShaderMaterial({polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,uniforms:U,vertexShader:`attribute vec3 aL;varying vec2 v;varying vec3 w,vL;void main(){v=uv;vL=aL;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
 fragmentShader:`#include <common>\nvarying vec2 v;varying vec3 w,vL;uniform sampler2D uDetail;uniform vec3 uHemiS;${SKY_GLSL}
 void main(){float fl=vL.x,wd=vL.y;vec2 p=mix(w.xz,vec2(v.x*wd,v.y-uTime*fl),step(.01,fl));float lk=1.-step(.01,fl);
  vec2 q=p*.012+vec2(uTime*.0016,-uTime*.0011)*lk;
  // a wide, slow swirl bends the plates of a lake, so they never line up in rows
  vec4 big=texture2D(uDetail,mat2(.76,.65,-.65,.76)*p*.0031+uTime*.0004);q=mix(q,mat2(.91,-.41,.41,.91)*q*.83+(big.rg-.5)*.9+(texture2D(uDetail,p.yx*.0067).gr-.5)*.35,lk);vec4 a=texture2D(uDetail,q),b=texture2D(uDetail,q*3.1+a.rg*.13),c=texture2D(uDetail,q*9.+b.gr*.1);
  // plates of crust with glowing seams between them
  float n=a.r*.55+b.g*.3+c.r*.15,s=abs(fract(n*5.)-.5)*2.,seam=smoothstep(.62,.98,s),hot=smoothstep(.52,.72,a.g+.25*(b.r-.5)+(big.g-.5)*.55*lk);
  float edge=mix(1.,smoothstep(.0,.2,v.x)*smoothstep(1.,.8,v.x),1.-lk)*(1.-lk*smoothstep(.72,1.,v.y));
  float h=clamp(seam*.75+hot*.8*(.6+.4*c.g),0.,1.)*mix(.35,1.,edge);h*=.86+.14*sin(uTime*1.3+a.b*12.);
  vec3 crust=mix(vec3(.022,.018,.017),vec3(.06,.05,.046),c.r)*(uSunCol*.3*max(uSun.y,.05)+uHemiS);
  vec3 glow=mix(vec3(.9,.06,.005),vec3(1.9,.62,.09),smoothstep(.2,.85,h))*h*(1.2+1.5*uNight)*1.7;
  vec3 r=w-cameraPosition;gl_FragColor=vec4(fogApply(crust*(1.-h*.7)+glow,r),smoothstep(0.,.12,edge+lk));}`,transparent:true,depthWrite:true}));
// gap: the direction in which the lake spills over; no cooled rim there
export function lavaLake(w,x,y,z,R,gap=null,n=64){const P=[x,y,z],T=[.5,0],L=[0,R,0],I=[];for(let k=1;k<=6;k++)for(let i=0;i<n;i++){const a=i/n*Math.PI*2;P.push(x+Math.cos(a)*R*k/6,y,z+Math.sin(a)*R*k/6);{const u=gap===null?9:Math.atan2(Math.sin(a-gap),Math.cos(a-gap))/.22;T.push(.5,k/6*(1-.4*Math.exp(-u*u)))}L.push(0,R,0);const c=1+(k-1)*n+i,d=1+(k-1)*n+(i+1)%n;if(k===1)I.push(0,d,c);else{const e=c-n,f=d-n;I.push(e,d,c,e,f,d)}}return mesh(w,P,T,L,I)}
// line: points [x, z]; the stream lies on the land and ends at the shore
export function lavaRiver(w,line,wd,{lift=1.1,flow=5,mouth=0}={}){const P=[],T=[],L=[],I=[];let d=0,m=0,k=0;const H=(x,z)=>w.hf.at(x,z);for(let i=0;i<line.length;i++){const p=line[i],a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;if(i)d+=Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]);const h=H(p[0],p[1]);if(h<-.6)break;const W=wd*(.8+.35*Math.sin(d*.021)+.2*Math.sin(d*.057+1))*(1+mouth*Math.exp(-d/40));for(let j=0;j<=6;j++){const u=(j/6-.5)*W,X=p[0]+nx*u,Z=p[1]+nz*u;P.push(X,Math.max(h*.4+H(X,Z)*.6,H(X,Z)-.4)+lift*(1-Math.pow(Math.abs(j/3-1),2)*.6),Z);T.push(j/6,d);L.push(flow,W,0)}if(k)for(let j=0;j<6;j++){const c=(k-1)*7+j,e=c+7;I.push(c,c+1,e,c+1,e+1,e)}k++;m=i}
 mesh(w,P,T,L,I);return line[m]}
function mesh(w,P,T,L,I){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setAttribute('aL',new THREE.Float32BufferAttribute(L,3));g.setIndex(I);g.computeBoundingSphere();if(typeof document==='undefined')return null;const m=new THREE.Mesh(g,lavaMat());m.material.side=THREE.DoubleSide;w.add(m);return m}
