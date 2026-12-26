// The other islands seen across the water: light copies of land and landmarks, made beforehand by tools/far.mjs.
// They are lit by the same sun, haze and cloud shadows as everything else.
import * as THREE from 'three';
import {U,SKY_GLSL} from './gfx.js';
import {REGIONS} from './islands.js';
import {AT,org} from './realm.js';
import DATA from '../assets/far.bin';
const VS=`varying vec3 vN,vW;varying vec2 vT;varying float vE;
#ifdef PROP
attribute vec4 aC;varying vec3 vC;
#endif
void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;vT=uv;
#ifdef PROP
 vC=pow(aC.rgb,vec3(2.2));vE=aC.a;
#endif
 gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`#include <common>\nvarying vec3 vN,vW;varying vec2 vT;varying float vE;uniform sampler2D tC;uniform vec3 uHemiS,uHemiG;uniform float uCShadow;uniform vec3 uBox;`+SKY_GLSL+`
#ifdef PROP
varying vec3 vC;
#endif
void main(){vec3 rel=vW-cameraPosition;
#ifdef PROP
 vec3 a=vC;vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(N,rel)>0.)N=-N;
#else
 if(vW.y<-1.2)discard;vec3 a=pow(texture2D(tC,vT).rgb,vec3(2.2));vec3 N=normalize(vN);
#endif
 float s=max(dot(N,uSun),0.)*(1.-uCShadow*(1.-cloudSun(vW)));vec3 c=a*(uSunCol*.318*s+uHemiS*(.62+.38*N.y)+uHemiG*.35*(1.-N.y));
#ifdef PROP
 c+=(vE>.5?a*1.6:vec3(1.,.62,.3)*.22)*step(.05,vE)*uNight;
#endif
 gl_FragColor=vec4(fogApply(c,rel),1.);}`;
async function unpack(){const r=await new Response(new Blob([DATA]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=new Uint32Array(r,0,1)[0],H=JSON.parse(new TextDecoder().decode(new Uint8Array(r,4,n)));return {H,B:r,o:4+n+(4-n%4)%4}}
export class Far{
 constructor(gfx){this.g=new THREE.Group();this.is={};this.map={};this.top={};gfx.scene.add(this.g);this.ready=this.load().catch(e=>console.warn('far islands left out: '+e.message))}
 async load(){if(typeof DecompressionStream==='undefined')return;const {H,B,o}=await unpack();for(const id in H){if(!AT[id])continue;await new Promise(r=>setTimeout(r));const q=H[id],size=REGIONS[id].size,n=q.n,g=new THREE.Group(),h=new Int16Array(B,o+q.h,n*n),c=size/(n-1);for(let i=1;i<n*n;i++)h[i]+=i%n?h[i-1]:h[i-n];
   const pos=new Float32Array(n*n*3),nor=new Float32Array(n*n*3),uv=new Float32Array(n*n*2),ix=[],at=(i,j)=>h[Math.min(n-1,Math.max(0,j))*n+Math.min(n-1,Math.max(0,i))]/16;
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,a=at(i-1,j)-at(i+1,j),b=at(i,j-1)-at(i,j+1),l=1/Math.hypot(a,2*c,b);pos.set([i*c-size/2,at(i,j),j*c-size/2],k*3);nor.set([a*l,2*c*l,b*l],k*3);uv.set([i/(n-1),j/(n-1)],k*2);if(i<n-1&&j<n-1&&Math.max(at(i,j),at(i+1,j),at(i,j+1),at(i+1,j+1))>-1)ix.push(k,k+n,k+1,k+1,k+n,k+n+1)}
   const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(pos,3));G.setAttribute('normal',new THREE.BufferAttribute(nor,3));G.setAttribute('uv',new THREE.BufferAttribute(uv,2));G.setIndex(ix);
   const im=await createImageBitmap(new Blob([new Uint8Array(B,o+q.c,q.cl)],{type:'image/webp'})),t=new THREE.Texture(im);t.flipY=false;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;
   {const S=200,m=document.createElement('canvas');m.width=m.height=S;const x=m.getContext('2d');x.drawImage(im,0,0,S,S);const I=x.getImageData(0,0,S,S),d=I.data;let top=0;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const u=i/(S-1)*(n-1),v=j/(S-1)*(n-1),a=u|0,b=v|0,f=u-a,e=v-b,y=(at(a,b)*(1-f)+at(a+1,b)*f)*(1-e)+(at(a,b+1)*(1-f)+at(a+1,b+1)*f)*e,k=(j*S+i)*4;top=Math.max(top,y);if(y<0){d[k]=108;d[k+1]=196;d[k+2]=204;d[k+3]=Math.max(0,150*(1+y/16))}else{const l=.78+.5*(at(a-1,b-1)-at(a+1,b+1))/(-3*c);const q=Math.max(.45,Math.min(1.5,l));d[k]*=q;d[k+1]*=q;d[k+2]*=q;d[k+3]=255}}x.putImageData(I,0,0);this.map[id]=m;this.top[id]=top}
   const mk=(d,u)=>new THREE.ShaderMaterial({side:THREE.DoubleSide,defines:d,uniforms:{...U,tC:{value:u}},vertexShader:VS,fragmentShader:FS});g.add(new THREE.Mesh(G,mk({},t)));
   const P=new THREE.BufferGeometry(),pq=new Int16Array(B,o+q.p,q.pn*3),pf=new Float32Array(pq.length);for(let i=0;i<pq.length;i++)pf[i]=pq[i]/8;P.setAttribute('position',new THREE.BufferAttribute(pf,3));P.setAttribute('aC',new THREE.BufferAttribute(new Uint8Array(B,o+q.pc,q.pn*4),4,true));P.setIndex(new THREE.BufferAttribute(q.pn>65535?new Uint32Array(B,o+q.i,q.in):new Uint16Array(B,o+q.i,q.in),1));
   g.add(new THREE.Mesh(P,mk({PROP:1},t)));g.visible=false;g.name=id;this.is[id]=g;this.g.add(g)}}
 // here: the region being flown over; next: the one drawn in full beside it
 step(here,next){const a=org(here);for(const id in this.is){const g=this.is[id],b=org(id);g.visible=id!==here&&id!==next&&!REGIONS[id].hidden;g.position.set(b[0]-a[0],0,b[1]-a[1])}}
}
