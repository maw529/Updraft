// Volumetric cumulus: ray-marched at low resolution, then laid over the scene with real depth so peaks and planes pass through them.
import * as THREE from 'three';
import {U,SKY_GLSL,STORM_GLSL,HIDE_GLSL} from './gfx.js';
import {FLASH_GLSL} from './stormlight.js';
import {clamp,rng,ss,TAU} from './util.js';
import {cloudField,cloudDist,FAIR,TILE,SPAN,FOOT,DN,DR} from './cloudfield.js';
// for thin things in the air (updrafts): how much of the real clouds does not hang in front of them. uScr: one pixel, and 1 while those clouds are drawn
export const CLEAR_GLSL='uniform sampler2D uCl0,uCl1;uniform vec3 uScr;float clearOf(float d){vec2 u=gl_FragCoord.xy*uScr.xy;return 1.-uScr.z*clamp(texture2D(uCl0,u).a,0.,1.)*smoothstep(0.,70.,d-texture2D(uCl1,u).r);}';
export const hides=()=>HIDE_GLSL;
const BASE=660,f1=v=>v.toFixed(1);
const N=64;let T3=null;
function noise3(){if(T3)return T3;const d=new Uint8Array(N*N*N*2);const h=(i,j,k,s)=>{let n=Math.imul(i*374761393+j*668265263+k*1274126177+s*974711,1103515245);n=Math.imul(n^(n>>>15),1274126177);return((n^(n>>>16))>>>0)/4294967296};
 const pts=(f,s)=>{const P=new Float32Array(f*f*f*3);for(let i=0;i<f*f*f*3;i++)P[i]=h(i,s,7,s);return P};const wor=(P,f,x,y,z)=>{x*=f;y*=f;z*=f;const X=x|0,Y=y|0,Z=z|0;let m=9;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){const i=((((Z+c+f)%f)*f+(Y+b+f)%f)*f+(X+a+f)%f)*3,u=X+a+P[i]-x,v=Y+b+P[i+1]-y,w=Z+c+P[i+2]-z,q=u*u+v*v+w*w;if(q<m)m=q}return 1-Math.min(1,Math.sqrt(m))};
 const A=pts(4,1),B=pts(8,2),C=pts(16,3),v=new Float32Array(N*N*N),w=new Float32Array(N*N*N);let k=0;for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++,k++){const p=x/N,q=y/N,r=z/N,b=wor(B,8,p,q,r),c=wor(C,16,p,q,r);v[k]=wor(A,4,p,q,r)*.6+b*.28+c*.12;w[k]=b*.6+c*.4}
 for(let i=0;i<v.length;i++){d[i*2]=clamp((v[i]-.15)/.75)*255;d[i*2+1]=clamp((w[i]-.1)/.8)*255}
 const t=T3=new THREE.Data3DTexture(d,N,N,N);t.format=THREE.RGFormat;t.type=THREE.UnsignedByteType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t}
export class Sky3{
 constructor(gfx){this.gfx=gfx;this.base=BASE;const u=this.u={...U,uN3:{value:null},uF3:{value:null},uIV:{value:new THREE.Matrix4()},uCP:{value:new THREE.Vector3()},uB:{value:new THREE.Vector2(600,1500)}};
  this.mat=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:u,depthTest:false,depthWrite:false,vertexShader:'out vec3 vD;uniform mat4 uIV;uniform vec3 uCP;void main(){vec4 a=uIV*vec4(position.xy,1.,1.);vD=a.xyz/a.w-uCP;gl_Position=vec4(position.xy,0.,1.);}',
   defines:{STEPS:72},fragmentShader:`precision highp sampler3D;in vec3 vD;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;uniform sampler3D uN3,uF3;uniform sampler2D uDetail;uniform vec3 uCP,uCloudT,uCloudS,uUp;uniform vec2 uB;uniform float uStm;`+SKY_GLSL+FLASH_GLSL+`
   // the modelled shapes: metres to the nearest cloud, less than nothing inside one
   float field(vec3 p){float h=p.y-uB.x;vec2 f=textureLod(uF3,vec3((p.xz+uOrg+uTime*vec2(5.,2.))/${f1(TILE)},h/${f1(SPAN)}),0.).rg;
    return mix(f.r,f.g,uClK.x)*${f1(DR)}-${f1(DN)}+max(0.,max(-h,h-${f1(SPAN)}))-uClK.y*clamp((h-${f1(FOOT)})/120.,0.,1.);}
   vec3 air(vec3 p){return p+vec3(uOrg.x+uTime*6.,-uTime*1.5,uOrg.y+uTime*2.4);}
   // round billows pushed out of the heads, and finer ones out of those; feet stay calmer
   float billow(vec3 q,float h){return (.52-textureLod(uN3,q*.0019,0.).r)*mix(50.,175.,smoothstep(10.,170.,h));}
   float curl(vec3 q,float t){return (.60-textureLod(uN3,q*.0066,0.).g)*36.+(.55-textureLod(uN3,q*.0231,0.).g)*9.*(1.-smoothstep(1800.,4200.,t));}
   float thick(vec3 p){float h=p.y-uB.x-${f1(FOOT)};return clamp(-(field(p)+billow(air(p),h))/60.,0.,1.);}
   float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
   void main(){vec3 d=normalize(vD);o0=vec4(0.);o1=vec4(20000.,0.,0.,1.);float dy=abs(d.y)<1e-4?1e-4:d.y,a=(uB.x-uCP.y)/dy,b=(uB.y-uCP.y)/dy;float t0=max(min(a,b),0.),t1=min(max(a,b),11000.);if(t0<t1){
    float t=t0,T=1.,wd=0.,wt=0.;vec3 L=vec3(0.);float mu=dot(d,uSun),ph=.72+.28*mu+.85*pow(max(mu,0.),10.),j=hash(gl_FragCoord.xy);t+=j*max(9.,t0*.010);
    for(int i=0;i<STEPS;i++){if(t>t1||T<.02)break;float st=max(9.,t*.012)*(1.+float(i)*.022);vec3 p=uCP+d*t;float f=field(p);
     if(f>95.)t+=max(f-85.,st);
     else{float h=p.y-uB.x-${f1(FOOT)};vec3 q=air(p);f+=billow(q,h);
      if(f>45.)t+=max(f-38.,st*.8);
      else{float cr=curl(q,t),bl=billow(q,h);f+=cr;
       if(f>=0.)t+=max(f*.8,st*.6);
       else{float de=clamp(-f/42.,0.,1.),od=thick(p+uSun*28.)*42.+thick(p+uSun*85.)*75.+thick(p+uSun*190.)*130.,hh=clamp(h/420.,0.,1.);
        // sunlight that gets here straight, and what has bounced its way through the cloud
        float li=exp(-od*.017)*.72+exp(-od*.0040)*.32,rim=1.-exp(-de*4.);
        // folds between the billows stay in shade, their crowns catch the light
        float cv=1.-.30*smoothstep(-40.,46.,cr*.8+bl*.6);
        vec3 c=uCloudT*(li*ph*(.62+.38*rim))*1.42*cv+mix(uCloudS,uCloudT,.10+.30*hh)*(.52+.30*hh)*(.4+.6*cv)+uGlow*li*pow(max(mu,0.),14.)*.7;
        // a low sun shines in under the clouds and sets their undersides alight
        float u=1.-hh;c=mix(c,c*.72,smoothstep(.0,.3,uUp.r)*(1.-min(li,1.)));c+=uUp*u*u*u*(.30+.70*max(mu,0.));
        c*=mix(1.,.52+.55*hh*hh,uStm);
        // lightning: the cloud glows from within, brightest where it is thin over the spark
        if(uFlk>.003)c+=flashAt(p,430.)*(.30+1.1*smoothstep(-50.,40.,cr*.8+bl*.5));
        float s=exp(-de*st*.034),w=T*(1.-s);L+=c*w;wd+=t*w;wt+=w;T*=s;t+=st;}}}}
    float al=1.-T;if(al>.01){float dist=wd/max(wt,1e-4);vec3 c=L/al;float f=1.-exp(-pow(dist*uFogD*.6,1.4));c=mix(c,skyBase(normalize(vec3(d.x,max(d.y,.01),d.z))),f);al*=(1.-smoothstep(7500.,10800.,dist))*(1.-uInCave)*smoothstep(4.,60.,dist+40.*step(uCP.y,uB.x));o0=vec4(c*al,al);o1=vec4(dist,0.,0.,1.);}}}`});
  const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));this.q=new THREE.Mesh(tri,this.mat);this.q.frustumCulled=false;this.sc=new THREE.Scene();this.sc.add(this.q);this.oc=new THREE.Camera();
  this.mesh=new THREE.Mesh(tri,new THREE.ShaderMaterial({uniforms:{uStW:U.uStW,uUp:U.uUp,t0:{value:null},t1:{value:null},uIV:u.uIV,uCP:u.uCP,uF:{value:new THREE.Vector3()},uPx:{value:new THREE.Vector2()},uNF:{value:new THREE.Vector2()}},transparent:true,depthWrite:false,premultipliedAlpha:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
   vertexShader:'varying vec2 v;varying vec3 vD;uniform mat4 uIV;uniform vec3 uCP;void main(){v=position.xy*.5+.5;vec4 a=uIV*vec4(position.xy,1.,1.);vD=a.xyz/a.w-uCP;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 v;varying vec3 vD;uniform sampler2D t0,t1;uniform vec3 uF;uniform vec2 uNF,uPx;uniform vec4 uStW;${hides()}void main(){vec4 c=texture2D(t0,v)*.36;c+=(texture2D(t0,v+uPx*vec2(.8,.3))+texture2D(t0,v+uPx*vec2(-.3,.8))+texture2D(t0,v+uPx*vec2(-.8,-.3))+texture2D(t0,v+uPx*vec2(.3,-.8)))*.16;if(c.a<.004)discard;float d=min(min(texture2D(t1,v).r,texture2D(t1,v+uPx).r),texture2D(t1,v-uPx).r);if(uStW.w>.01)c*=1.-stormHides(normalize(vD)*d);float z=max(d*dot(normalize(vD),uF),uNF.x*1.01);gl_FragDepth=clamp((uNF.y+uNF.x-2.*uNF.x*uNF.y/z)/(uNF.y-uNF.x)*.5+.5,0.,1.);gl_FragColor=c;}`}));this.mesh.frustumCulled=false;this.mesh.renderOrder=4.5;const m=this.mesh.material.uniforms;this.seen={uCl0:m.t0,uCl1:m.t1,uScr:{value:new THREE.Vector3()}}}
 steps(n){if(this.mat.defines.STEPS!==n){this.mat.defines.STEPS=n;this.mat.needsUpdate=true}}
 render(cam,w,h){const on=!!this.gfx.Q.vol;this.mesh.visible=on;this.seen.uScr.value.set(1/w,1/h,on?1:0);if(!on)return;const u=this.u,R=this.gfx.r;if(!u.uN3.value){u.uN3.value=noise3();u.uF3.value=field3()}const k=this.gfx.Q.vol,W=Math.max(64,Math.round(w*k)),H=Math.max(36,Math.round(h*k));if(!this.rt||this.rt.width!==W||this.rt.height!==H){this.rt?.dispose();this.rt=new THREE.WebGLRenderTarget(W,H,{count:2,type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});this.mesh.material.uniforms.t0.value=this.rt.textures[0];this.mesh.material.uniforms.t1.value=this.rt.textures[1];this.mesh.material.uniforms.uPx.value.set(1/W,1/H)}
  cam.updateMatrixWorld();u.uIV.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);u.uCP.value.copy(cam.position);u.uB.value.set(this.base-FOOT,this.base-FOOT+SPAN);cam.getWorldDirection(this.mesh.material.uniforms.uF.value);this.mesh.material.uniforms.uNF.value.set(cam.near,cam.far);const o=R.getRenderTarget(),s=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setRenderTarget(this.rt);R.render(this.sc,this.oc);R.setRenderTarget(o);R.shadowMap.autoUpdate=s}
}
// ---- the modelled clouds as textures: the full map, and the same seen from above (shared by shadows and reflections)
let F3=null;
function field3(){if(F3)return F3;const f=cloudField(),t=F3=new THREE.Data3DTexture(f.d3,f.S,f.S,f.H);t.format=THREE.RGFormat;t.type=THREE.UnsignedByteType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.wrapR=THREE.ClampToEdgeWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t}
export function cloudTop(){const f=cloudField(),t=new THREE.DataTexture(f.d2,f.S,f.S);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t}
// how deep in cloud a point is, 0 to 1
export function inCloud(gfx,p){const h=p.y-gfx.sky3.base;if(U.uInCave.value>.5||h<-FOOT||h>SPAN)return 0;const T=U.uTime.value,O=U.uOrg.value,K=U.uClK.value;return clamp((6-cloudDist(p.x+O.x+T*5,p.z+O.y+T*2,h,K))/52)}
// ---- the same clouds for the lower levels: soft discs where the big heads are
const wrap=v=>v-Math.round(v/TILE)*TILE;
export class Puffs{
 constructor(){const P=cloudField().P,n=P.length;this.ps=P.map((p,i)=>({p,i,d:0,x:0,z:0}));const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
  this.a=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);this.b=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);g.setAttribute('aA',this.a);g.setAttribute('aB',this.b);g.instanceCount=0;this.g=g;
  this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,uMv:{value:new THREE.Vector2()}},vertexShader:`attribute vec4 aA;attribute vec3 aB;uniform vec2 uMv;varying vec2 vU;varying vec3 vR,vB,vN;void main(){vB=aB;vU=uv;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);float c=cos(aB.x),s=sin(aB.x);vec2 p=mat2(c,s,-s,c)*position.xy;vec3 w=aA.xyz+vec3(uMv.x,0.,uMv.y)+(r*p.x+u*p.y*.86)*aA.w*2.7;vN=r*p.x+u*p.y;vR=w-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:`#include <common>\nvarying vec2 vU;varying vec3 vR,vB,vN;uniform sampler2D uDetail;uniform vec3 uCloudT,uCloudS;`+SKY_GLSL+STORM_GLSL+FLASH_GLSL+`void main(){vec2 p=vU*2.-1.;float r=length(p);float n=texture2D(uDetail,vU*.32+vB.z*3.7+uTime*.0012).r*.65+texture2D(uDetail,vU*.9+vB.z).g*.35;float a=smoothstep(1.,.34,r+(n-.5)*1.25)*.86*smoothstep(1.,.82,r);float dist=length(vR);a*=smoothstep(12.,90.,dist)*(1.-smoothstep(3900.,4700.,max(abs(vR.x),abs(vR.z))))*(1.-uInCave);if(uStW.w>.01)a*=1.-stormHides(vR);if(a<.008)discard;
    float l=clamp(.27+dot(vN*2.,uSun)*.5+vB.y*.52+(n-.5)*.8,0.,1.);float back=pow(max(dot(normalize(vR),uSun),0.),12.);vec3 c=mix(uCloudS,uCloudT*1.14,l)+uGlow*back*(1.-a)*.9;c=mix(c,uCloudT,.12);c+=uUp*clamp(.62-vB.y*.5-vN.y*1.1,0.,1.)*(.35+.65*max(dot(normalize(vR),uSun),0.));
    if(uFlk>.003)c+=flashAt(cameraPosition+vR,430.)*(.3+1.1*n);float f=1.-exp(-pow(dist*uFogD*.72,1.5));c=mix(c,skyBase(normalize(vec3(vR.x,max(vR.y,0.),vR.z))),f);gl_FragColor=vec4(c,a);}`}));
  this.mesh.frustumCulled=false;this.mesh.renderOrder=4.5;this.t=0}
 // lays the discs out round the camera, farthest first; between two layouts they only drift
 fill(cam,base){const T=U.uTime.value,O=U.uOrg.value,K=U.uClK.value,A=this.a.array,B=this.b.array,ox=O.x+T*5,oz=O.y+T*2;this.at=[ox,oz,K.x];for(const s of this.ps){const p=s.p,dy=p[1]+base-cam.y;s.x=cam.x+wrap(p[0]-ox-cam.x);s.z=cam.z+wrap(p[2]-oz-cam.z);s.r=p[3]*(p[6]<300?1.5:1.06)*(p[4]>FAIR?clamp((K.x-.3)/.6):1)+K.y*.6*K.x;const dx=s.x-cam.x,dz=s.z-cam.z;s.d=s.r<20?-1:dx*dx+dy*dy+dz*dz}
  this.ps.sort((a,b)=>b.d-a.d);let i=0;for(const s of this.ps){if(s.d<0)break;const p=s.p;A[i*4]=s.x;A[i*4+1]=p[1]+base;A[i*4+2]=s.z;A[i*4+3]=s.r;B[i*3]=p[5]*TAU;B[i*3+1]=clamp(p[1]/(p[6]*.42),0,1.3);B[i*3+2]=p[5];i++}this.g.instanceCount=i;this.a.needsUpdate=this.b.needsUpdate=true}
 update(cam,base){if(this.t++%12===0||!this.at||Math.abs(this.at[2]-U.uClK.value.x)>.04)this.fill(cam,base);this.mesh.material.uniforms.uMv.value.set(this.at[0]-U.uOrg.value.x-U.uTime.value*5,this.at[1]-U.uOrg.value.y-U.uTime.value*2)}
 shift(){this.t=0}
}
// ---- shreds of cloud that hang in the air and stream past as you fly through
export class Wisps{
 constructor(n=90){const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1),r=rng(63),a=new Float32Array(n*4);for(let i=0;i<a.length;i++)a[i]=r();g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('aR',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;this.k=0;this.v=new THREE.Vector3();this.last=null;
  this.u={...U,uC:{value:new THREE.Vector3()},uV:{value:new THREE.Vector3()},uK:{value:0}};const m=this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:this.u,
   vertexShader:`attribute vec4 aR;uniform vec3 uC,uV;uniform float uTime;varying vec2 v;varying vec4 vA;varying vec3 vR;void main(){v=position.xy*2.;const float B=130.;vec3 k=(fract((aR.xyz*B-uC+vec3(uTime*2.,0.,uTime))/B)-.5)*B;float d=length(k),sp=length(uV);vec3 dir=sp>3.?uV/sp:vec3(1.,0.,0.);dir=normalize(dir+(aR.yzw-.5)*.35);vec3 sd=normalize(cross(dir,normalize(k+vec3(.01))));float w=5.+9.*aR.w,l=w*(1.4+min(sp,60.)*.035);
    vA=vec4(aR.w,aR.x,smoothstep(3.,16.,d)*(1.-smoothstep(38.,63.,d)),0.);vR=k;gl_Position=projectionMatrix*viewMatrix*vec4(uC+k+dir*position.y*l*2.+sd*position.x*w*2.,1.);}`,
   fragmentShader:`#include <common>\nvarying vec2 v;varying vec4 vA;varying vec3 vR;uniform sampler2D uDetail;uniform float uK;uniform vec3 uCloudT,uCloudS,uUp;`+SKY_GLSL+`void main(){float r=length(v);if(r>1.)discard;vec2 q=v*vec2(.10,.07)+vA.xy*7.;float n=texture2D(uDetail,q).r*.6+texture2D(uDetail,q*2.7+.3).g*.4;float a=(1.-r*r)*smoothstep(.38,.72,n)*vA.z*uK*.42;if(a<.004)discard;float mu=max(dot(normalize(vR),uSun),0.);gl_FragColor=vec4(mix(uCloudS,uCloudT,.62+.3*n)*(.92+.4*pow(mu,8.))+uUp*.25,a);}`}));m.frustumCulled=false;m.renderOrder=6;m.visible=false}
 step(dt,cam,depth){const c=cam.position;if(!this.last)this.last=c.clone();if(dt>0){const q=new THREE.Vector3().subVectors(c,this.last).divideScalar(dt);if(q.length()<140)this.v.lerp(q,1-Math.exp(-6*dt))}this.last.copy(c);this.k+=(depth-this.k)*(1-Math.exp(-3.2*Math.max(dt,0)));this.m.visible=this.k>.01;this.u.uK.value=this.k;this.u.uC.value.copy(c);this.u.uV.value.copy(this.v)}
}
