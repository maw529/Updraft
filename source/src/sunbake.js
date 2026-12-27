// What the sun does to the land, worked out on the graphics card so it can be redone as the hours pass:
//  - lightMap: slopes, soft hill shadows and hollows for the ground and everything on it
//  - shadowMap: how high the shadow of the hills reaches, for haze and sunbeams
import * as THREE from 'three';
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {GRID} from './islands.js';
const V='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const HEAD='precision highp float;precision highp sampler2D;varying vec2 v;uniform sampler2D uH;uniform float uC,uMx,uN;uniform vec3 uS;float at(ivec2 p){return texelFetch(uH,clamp(p,ivec2(0),ivec2(int(uN)-1)),0).r;}float hb(vec2 p){vec2 i=floor(p),f=p-i;ivec2 k=ivec2(i);return mix(mix(at(k),at(k+ivec2(1,0)),f.x),mix(at(k+ivec2(0,1)),at(k+ivec2(1,1)),f.x),f.y);}';
const LIGHT=HEAD+`
 void main(){ivec2 p=ivec2(gl_FragCoord.xy);float h=at(p);vec2 n=vec2(at(p-ivec2(1,0))-at(p+ivec2(1,0)),at(p-ivec2(0,1))-at(p+ivec2(0,1)));float l=inversesqrt(dot(n,n)+4.*uC*uC),sl=max(length(uS.xz),1e-3);vec2 d=uS.xz/sl;float ty=uS.y/sl,sh=1.;
  if(h>-3.){float t=1.5;for(int s=0;s<46;s++){vec2 q=vec2(p)+d*t;if(any(lessThan(q,vec2(0.)))||any(greaterThanEqual(q,vec2(uN-1.))))break;float y=h+1.5+ty*t*uC;if(y>uMx)break;float g=(y-hb(q))/(t*uC*.05+2.);sh=min(sh,g);if(sh<=0.)break;t=t*1.09+.35;}sh=max(sh,0.);}
  float a=(at(p-ivec2(4,0))+at(p+ivec2(4,0))+at(p-ivec2(0,4))+at(p+ivec2(0,4)))*.25,ao=clamp(1.-(a-h)*.018,.45,1.);
  gl_FragColor=vec4(n*l*.5+.5,sh*ao,h<0.?.5*(1.-sqrt(clamp(-h/46.,0.,1.))):.5+.5*clamp(h/20.,0.,1.));}`;
const SHADE=HEAD+`
 void main(){vec2 p=v*(uN-1.);float sl=max(length(uS.xz),1e-3);vec2 d=uS.xz/sl;float ty=min(uS.y/sl,9.)*uC,m=-300.,t=1.6;for(int s=0;s<64;s++){vec2 q=p+d*t;if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(uN-1.)))||uMx-ty*t<m)break;m=max(m,hb(q)-ty*t);t=t*1.06+1.1;}gl_FragColor=vec4(m,0.,0.,1.);}`;
let mats=null,qs;
export function floatHeights(hf){const n=GRID+1,t=new THREE.DataTexture(hf.H,n,n,THREE.RedFormat,THREE.FloatType);t.needsUpdate=true;return t}
export function* halfHeights(hf){const n=GRID+1,a=new Uint16Array(n*n),H=hf.H;let m=0;for(let i=0;i<a.length;i++){a[i]=THREE.DataUtils.toHalfFloat(H[i]);if(H[i]>m)m=H[i];if((i&131071)===131071)yield}hf.top=m;const t=new THREE.DataTexture(a,n,n,THREE.RedFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t}
export const lightTarget=()=>new THREE.WebGLRenderTarget(GRID,GRID,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:4});
export const shadeTarget=()=>new THREE.WebGLRenderTarget(385,385,{depthBuffer:false,type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
// fill a target in n strips from bottom to top, a yield after each; the smaller sizes of it are made with the last
export function* strips(R,q,t,n){const mip=t.texture.generateMipmaps,H=t.height;for(let i=0;i<n;i++){const a=Math.round(H*i/n),b=Math.round(H*(i+1)/n),old=R.getRenderTarget();t.scissorTest=n>1;t.scissor.set(0,a,t.width,b-a);t.texture.generateMipmaps=mip&&i===n-1;R.setRenderTarget(t);q.render(R);R.setRenderTarget(old);t.scissorTest=false;t.scissor.set(0,0,t.width,H);t.texture.generateMipmaps=mip;yield'rest'}}
export function bakeSun(...a){for(const _ of sunJob(...a));}
export function* sunJob(R,hf,ht,sun,A,B,n=1){sun=sun.clone();if(!mats){const mk=f=>new THREE.ShaderMaterial({uniforms:{uH:{value:null},uC:{value:1},uMx:{value:0},uN:{value:GRID+1},uS:{value:new THREE.Vector3()}},vertexShader:V,fragmentShader:f,depthTest:false,depthWrite:false});mats=[mk(LIGHT),mk(SHADE)];qs=mats.map(m=>new FullScreenQuad(m))}
 if(hf.top===undefined){let m=0;for(const h of hf.H)if(h>m)m=h;hf.top=m}
 for(const [i,t] of[A,B].entries()){if(!t)continue;const m=mats[i],q=qs[i];for(const J=strips(R,q,t,i?1:n);;){const u=m.uniforms;u.uH.value=ht;u.uC.value=hf.cell;u.uMx.value=hf.top;u.uS.value.copy(sun);if(J.next().done)break;yield'rest'}}}
