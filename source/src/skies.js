// Weather that has a place: rain fronts drift over the archipelago, and one storm stands still round something that is on no chart.
import * as THREE from 'three';
import {U,SKY_GLSL} from './gfx.js';
import {FLASH_GLSL} from './stormlight.js';
import {AT,org} from './realm.js';
import {veil} from './weather.js';
import {TAU,ss,hyp,rng} from './util.js';
export const RING={x:AT.aerie[0],z:AT.aerie[1],in:1640,out:2350};
// fronts that travel west to east and come round again: where they start, how fast, how wide, what they bring
const FRONTS=[{x:-9000,z:-3600,v:15,R:2300,k:'rain'},{x:-3000,z:3900,v:12,R:2000,k:'shower'},{x:2200,z:-2300,v:17,R:2500,k:'storm'},{x:7000,z:2300,v:13,R:2100,k:'mist'},{x:11000,z:-5200,v:14,R:2300,k:'rain'},{x:4200,z:6900,v:16,R:1900,k:'breezy'}];
const X0=-13000,W=29000;
// a soft dark drum of cloud: hides what is behind it, streaked with rain below
const wallMat=(o)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:o.side??THREE.DoubleSide,uniforms:{...U,uK:{value:o.k},uFl:{value:new THREE.Vector4(0,0,0,0)},uTop:{value:o.top},uThin:{value:o.thin||0}},
 vertexShader:`varying vec3 w,p;varying vec2 v;void main(){v=uv;p=position;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
 fragmentShader:`#include <common>\nvarying vec3 w,p;varying vec2 v;uniform sampler2D uDetail;uniform float uK,uTop,uThin;uniform vec4 uFl;uniform vec3 uCloudT,uCloudS,uUp;${SKY_GLSL}
 void main(){float h=p.y/uTop;vec3 rel=w-cameraPosition;float d=length(rel);float R=texture2D(uDetail,vec2(v.x*26.,h*.35+uTime*.02)).r*.6+texture2D(uDetail,vec2(v.x*61.,h*.5+uTime*.045)).g*.4,m=texture2D(uDetail,vec2(v.x*5.+uTime*.0006,h*.4)).g;
  float al=(1.-smoothstep(.62,1.,h+(m-.5)*.3))*mix(1.,smoothstep(.36,.62,R*.7+m*.3),uThin);al*=uK*smoothstep(30.,260.,d);if(uThin>.5){vec3 n=normalize(vec3(p.x,0.,p.z));al*=smoothstep(.0,.65,abs(dot(n,normalize(rel))));}
  vec3 c=uCloudS*mix(.42,.95,smoothstep(.0,.9,h))*(.9+.2*R);c+=uUp*.15*(1.-h);float f=uFl.x*exp(-pow(abs(fract(v.x-uFl.y+.5)-.5)*11.,2.))*exp(-pow((h-uFl.z)*2.4,2.));c+=vec3(.75,.82,1.)*f*.8;gl_FragColor=vec4(fogApply(c,rel*mix(.8,.55,h)),al);}`});
// heaps of cloud, each a soft ball lit from above, drawn far to near
const heapMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,uFl:{value:new THREE.Vector4(0,0,0,0)},uSpin:{value:0},uDk:{value:1},uSide:{value:new THREE.Vector4(0,0,0,0)}},
 vertexShader:`attribute vec4 aA;attribute vec3 aB;varying vec2 vU;varying vec3 vR,vB,vN;varying float vH,vF;uniform vec4 uFl;void main(){vB=aB;vU=uv;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);float c=cos(aB.x),s=sin(aB.x);vec2 p=mat2(c,s,-s,c)*position.xy;vec3 o=(modelMatrix*vec4(aA.xyz,1.)).xyz,w=o+(r*p.x+u*p.y*.86)*aA.w*2.;vN=r*p.x+u*p.y;vR=w-cameraPosition;vH=aB.y;float a=atan(aA.z,aA.x)/6.2832+.5;vF=uFl.x*exp(-pow(abs(fract(a-uFl.y+.5)-.5)*12.,2.))*exp(-pow((aB.y-uFl.z)*2.4,2.));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`#include <common>\nvarying vec2 vU;varying vec3 vR,vB,vN;varying float vH,vF;uniform sampler2D uDetail;uniform float uDk;uniform vec3 uCloudT,uCloudS,uUp;${SKY_GLSL}${FLASH_GLSL}
 void main(){vec2 p=vU*2.-1.;float r=length(p),n=texture2D(uDetail,vU*.30+vB.z*3.7+uTime*.0009).r*.55+texture2D(uDetail,vU*.8+vB.z).g*.3+texture2D(uDetail,vU*2.1+vB.z*2.).r*.15;float a=smoothstep(1.,.22,r+(n-.5)*1.3)*.94*smoothstep(1.,.8,r),d=length(vR);a*=smoothstep(40.,300.,d);if(a<.01)discard;
  float l=clamp(.30+dot(vN*2.,vec3(uSun.x*.6,max(uSun.y,.25)+.35,uSun.z*.6))*.52+(vH-.4)*.55+(n-.5)*1.1,0.,1.),dk=mix(1.,mix(.40,1.,smoothstep(.05,.8,vH)),uDk);vec3 c=mix(uCloudS*.8,uCloudT*1.08,l*mix(1.,.35+.65*smoothstep(.1,.85,vH),uDk))*dk;c+=uGlow*pow(max(dot(normalize(vR),uSun),0.),12.)*(1.-a)*.8;c+=uUp*clamp(.5-vH*.4-vN.y,0.,1.)*.6;c+=vec3(.75,.82,1.)*vF*(.35+1.3*n);if(uFlk>.003)c+=flashAt(cameraPosition+vR,520.)*(.3+1.2*n);
  gl_FragColor=vec4(fogApply(c,vR*mix(.72,.5,vH)),a);}`});
class Heaps{
 // P: [x, y, z, radius, share of the height]
 constructor(P){this.P=P;const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);this.a=new THREE.InstancedBufferAttribute(new Float32Array(P.length*4),4);this.b=new THREE.InstancedBufferAttribute(new Float32Array(P.length*3),3);g.setAttribute('aA',this.a);g.setAttribute('aB',this.b);g.instanceCount=P.length;this.m=new THREE.Mesh(g,heapMat());this.m.frustumCulled=false;this.m.renderOrder=6;this.n=0}
 // c: the camera, seen from the middle of the heap; w: how fast the ring turns; keep: which to draw
 fill(c,turn=0,keep=null){const C=Math.cos(turn),S=Math.sin(turn);let L=this.P;for(const p of L){p.X=p[0]*C-p[2]*S;p.Z=p[0]*S+p[2]*C;p.d=(p.X-c.x)**2+(p[1]-c.y)**2+(p.Z-c.z)**2}if(keep)L=L.filter(keep);L=L.slice().sort((a,b)=>b.d-a.d);const A=this.a.array,B=this.b.array;L.forEach((p,i)=>{A[i*4]=p.X;A[i*4+1]=p[1];A[i*4+2]=p.Z;A[i*4+3]=p[3];B[i*3]=p[5];B[i*3+1]=p[4];B[i*3+2]=p[6]});this.m.geometry.instanceCount=L.length;this.a.needsUpdate=this.b.needsUpdate=true}}
export class Skies{
 constructor(G){this.G=G;G.gfx.skies=this;this.g=new THREE.Group();G.gfx.scene.add(this.g);this.t=0;this.fl=0;this.nf=2;const r=rng(77),drum=(R,o)=>{const g=new THREE.CylinderGeometry(R,R,1,96,1,true);g.translate(0,.5,0);g.scale(1,o.top,1);const m=new THREE.Mesh(g,wallMat(o));m.position.y=-4;m.renderOrder=5;return m};
  // the standing storm: a drum in the middle of the wall and some four hundred heaps round it, wider towards the top
  this.drum=drum(1960,{k:1,top:1420});this.g.add(this.drum);const P=[];for(let i=0;i<640;i++){const o=i%10<7,h=o&&i%10<3?r()*.22:Math.pow(r(),.85),a=r()*TAU,R=(o?2120+130*h:1790-40*h)+(r()-.5)*150+h*h*(o?190:-20);P.push([Math.cos(a)*R,60+h*1360*(.86+.3*Math.sin(a*3+1)*Math.sin(a*7)),Math.sin(a)*R,(170+r()*150)*(1.12-.25*h),h,r()*TAU,r()]);P[P.length-1].o=o}this.ringH=new Heaps(P);this.g.add(this.ringH.m);
  this.rain=FRONTS.map((f,i)=>{const g=new THREE.Group(),dark=f.k==='storm'?1:f.k==='rain'?.75:f.k==='shower'?.5:.12,Q=[];for(let k=0;k<(f.k==='breezy'?26:44);k++){const a=r()*TAU,q=Math.sqrt(r())*f.R*.62,h=r();Q.push([Math.cos(a)*q,(f.k==='mist'?70:560)+h*(f.k==='storm'?520:230)*(1.1-q/f.R),Math.sin(a)*q*.8,190+r()*170,.25+.7*h,r()*TAU,r()])}const H=new Heaps(Q);H.m.material.uniforms.uDk.value=dark;g.add(H.m);let c=null;if(['rain','storm','shower'].includes(f.k)){const V=[];for(let i=0;i<(f.k==='shower'?9:15);i++){const a=r()*TAU,q=Math.sqrt(r())*f.R*.5;V.push([Math.cos(a)*q,Math.sin(a)*q,f.R*(.22+.34*r()),r()])}c=veil(V);c.userData.k=f.k==='storm'?.95:f.k==='rain'?.8:.55;g.add(c)}g.visible=false;G.gfx.scene.add(g);return {f,g,H,c}})}
 // how far through the wall a point of the sea is: 0 outside, 1 in the thick of it, 0 again in the eye
 ring(X,Z){const d=hyp(X-RING.x,Z-RING.z);return ss(RING.out+350,RING.out-150,d)*ss(RING.in-160,RING.in+130,d)}
 front(f,t=this.t){return [X0+(((f.x-X0+f.v*t)%W)+W)%W,f.z+260*Math.sin(t*.004+f.R)]}
 // what falls from the sky over a point of the sea
 at(X,Z,moving){if(this.ring(X,Z)>.12)return 'storm';if(hyp(X-RING.x,Z-RING.z)<RING.in)return 'clear';if(!moving)return null;let b=null,m=1;for(const f of FRONTS){const [x,z]=this.front(f),d=hyp(X-x,Z-z)/f.R;if(d<m){m=d;b=f}}return b?(m>.72&&(b.k==='storm'||b.k==='rain')?(b.k==='storm'?'rain':'shower'):m>.86&&b.k==='shower'?'rainbow':b.k):'clear'}
 // depth of cloud round a camera inside the wall
 depth(p){const a=org(this.G.w.id),k=this.ring(p.x+a[0],p.z+a[1]);return k*(1-ss(1000,1350,p.y))}
 step(dt){const G=this.G,on=!!G.w&&G.realm.on&&!!G.def?.free&&!G.def.race&&!G.def.show;this.on=on;this.g.visible=on;const live=on&&(G.fr.wx||'live')==='live';const wx=G.gfx.wx;wx.zones=live;if(!on){for(const q of this.rain)q.g.visible=false;wx.spot=null;return}this.t+=dt;const a=org(G.w.id),c=G.gfx.cam.position,X=c.x+a[0],Z=c.z+a[1];this.g.position.set(RING.x-a[0],0,RING.z-a[1]);
  const k=this.at(X,Z,live);if(k)wx.spot=k;else if(wx.spot){wx.spot=null;wx.k=wx.kind}
  const d0=hyp(X-RING.x,Z-RING.z),out=d0>1960;this.n=(this.n||0)+1;
  // from outside only the outer heaps show and from the eye only the inner ones; the drum hides the rest
  if(this.n%14===1||this.wasO!==out){this.wasO=out;this.drum.material.side=out?THREE.FrontSide:THREE.BackSide;const deep=d0>RING.in-100&&d0<RING.out+100,cx=X-RING.x,cz=Z-RING.z;this.ringH.fill({x:cx,y:c.y,z:cz},this.t*.0035,deep?null:out?p=>p.o&&(p.X*cx+p.Z*cz>-300*d0||p[1]>1250):p=>!p.o)}
  this.nf-=dt;this.nf2=(this.nf2||0)-dt;const F=[this.drum.material.uniforms.uFl.value,this.ringH.m.material.uniforms.uFl.value];if(this.nf<0){this.nf=1.6+Math.random()*5;this.fl=1;const a=Math.random(),h=.15+Math.random()*.55;F[0].y=1.25-a;F[1].y=a;F[0].z=F[1].z=h}this.fl=Math.max(0,this.fl-dt*2.6);const f=this.fl*(this.fl>.55||this.fl<.3?1:.25)*(wx.flashOn===false?.15:1);F[0].x=F[1].x=f*2;
  for(const [i,q] of this.rain.entries()){const [x,z]=this.front(q.f),d=hyp(X-x,Z-z);q.g.visible=live&&d<10500&&d>q.f.R*.75;if(q.g.visible){q.g.position.set(x-a[0],0,z-a[1]);if((this.n+i*2)%14===1||!q.on)q.H.fill({x:X-x,y:c.y,z:Z-z});if(q.c)q.c.material.uniforms.uK.value=q.c.userData.k*ss(q.f.R*.75,q.f.R*1.2,d);if(q.f.k==='storm'&&this.nf2<0&&d<9000){this.nf2=1.2+Math.random()*4;const b=Math.random()*TAU,e=Math.random()*q.f.R*.5;wx.spark(x-a[0]+Math.cos(b)*e,820+Math.random()*300,z-a[1]+Math.sin(b)*e,1)}}q.on=q.g.visible}}
 // marks for the chart
 marks(){return (this.G.fr.wx||'live')==='live'?FRONTS.map(f=>({k:f.k,R:f.R,p:this.front(f)})):[]}
}
