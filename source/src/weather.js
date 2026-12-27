// Living weather. Every look is a set of numbers; the sky, light, fog, water and trees are blended towards them,
// so weather can roll in during a flight. Only Free flight lets it push the player (see World.wind).
import * as THREE from 'three';
import {U,SKY_GLSL,STORM_GLSL} from './gfx.js';
import {FLASH_GLSL} from './stormlight.js';
import {clamp,lerp,damp,rng,ss,TAU} from './util.js';
import {GUST_L,GUST_V} from './gust.js';
const C=(h,k=1)=>new THREE.Color(h).multiplyScalar(k);
// ov cloud layer, dk brightness, fog times normal, mist on low ground, rain, base wind m/s, push of a gust m/s, turb bumps, amp how strongly gusts show, bolt lightning, chop waves
const Z={ov:0,dk:1,fog:1,mist:0,rain:0,wind:1.8,push:0,turb:0,amp:0,bolt:0,chop:0,wet:0,bow:0};
export const WX={
 clear:{n:'Clear',...Z},
 breezy:{n:'Breezy',...Z,ov:.12,wind:4,push:4,turb:.25,amp:.85,chop:.45},
 mist:{n:'Misty',...Z,ov:.4,dk:.95,fog:1.7,mist:1,wind:1},
 haze:{n:'Morning mist',...Z,ov:.12,fog:1.12,mist:.4,wind:1},
 shower:{n:'Light rain',...Z,ov:.72,dk:.82,fog:1.45,mist:.1,rain:.38,wind:2.4,push:2,turb:.15,amp:.4,chop:.2,wet:.7},
 rain:{n:'Rain',...Z,ov:.92,dk:.68,fog:2.1,mist:.25,rain:.72,wind:3.4,push:3,turb:.4,amp:.6,chop:.4,wet:1},
 storm:{n:'Thunderstorm',...Z,ov:1,dk:.44,fog:2.6,mist:.2,rain:1,wind:5,push:5.5,turb:1.5,amp:1,bolt:1,chop:1,wet:1},
 rainbow:{n:'Clearing',...Z,ov:.25,dk:1,rain:.1,wind:2.4,push:2,amp:.4,chop:.2,wet:.9,bow:1},
};
const SNOWN={shower:'Snow flurries',rain:'Snow',storm:'Blizzard'};
export const wxName=(k,snow)=>k==='live'?'Changes as you fly':snow&&SNOWN[k]||WX[k].n;
export const WX_MENU=['live','clear','breezy','mist','rain','storm'];
// the changing sky: what follows what, and for how many seconds
const ROLL=[['breezy',50],['shower',35],['rain',50],['storm',70],['rain',25],['rainbow',55],['clear',45],['mist',60],['clear',30]];
const KEYS=Object.keys(Z),GREY=new THREE.Color(),STORM=new THREE.Color();
const grey=(c,k,b=1.06)=>{const l=c.r*.25+c.g*.6+c.b*.15;return GREY.setRGB(l*k*.97,l*k,l*k*b)};

// streaks of rain or flakes in a box that wraps round the camera
class Fall{
 constructor(n=5200){const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1),r=rng(77),a=new Float32Array(n*4);for(let i=0;i<a.length;i++)a[i]=r();g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('aR',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=0;this.n=n;
  this.off=new THREE.Vector3();this.last=null;this.u={...U,uC:{value:new THREE.Vector3()},uOff:{value:this.off},uRel:{value:new THREE.Vector3(0,-1,0)},uB:{value:44},uSn:{value:0},uLit:{value:C('#fff')},uAl:{value:1}};
  this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:this.u,
   vertexShader:`attribute vec4 aR;uniform vec3 uC,uOff,uRel;uniform float uB,uSn,uTime;varying vec2 v;varying float a;
   void main(){v=position.xy*2.;vec3 k=(fract((aR.xyz*uB+uOff-uC)/uB+.5)-.5)*uB;if(uSn>.5)k+=vec3(sin(uTime*1.7+aR.w*40.),0.,cos(uTime*1.3+aR.w*31.))*.35;
   float d=length(k),sp=length(uRel);vec3 dir=uRel/max(sp,.01);float len=uSn>.5?.05+min(.5,sp*.007):clamp(sp*.026,.2,1.7)*(.7+.6*aR.w);float w=uSn>.5?.028+.022*aR.w+d*.0008:.006+d*.0009;
   vec3 sd=cross(dir,normalize(k+vec3(.001)));sd/=max(length(sd),.05);if(uSn>.5&&sp<14.){vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);sd=mix(r,sd,smoothstep(8.,14.,sp));dir=mix(u,dir,smoothstep(8.,14.,sp));len=mix(w,len,smoothstep(8.,14.,sp));}
   a=smoothstep(.7,2.6,d)*(1.-smoothstep(uB*.3,uB*.5,d));gl_Position=projectionMatrix*viewMatrix*vec4(uC+k+dir*position.y*len+sd*position.x*w*2.,1.);}`,
   fragmentShader:`varying vec2 v;varying float a;uniform float uSn,uAl;uniform vec3 uLit;void main(){float s=uSn>.5?1.-smoothstep(.2,1.,length(v)):(1.-abs(v.x))*(1.-v.y*v.y);gl_FragColor=vec4(uLit,s*a*uAl);}`}));this.m.frustumCulled=false;this.m.renderOrder=7;this.m.visible=false}
 step(dt,cam,amt,snow,wx,wz,k){this.m.visible=amt>.01&&U.uInCave.value<.5;const c=cam.position;if(!this.last)this.last=c.clone();const v=this.v||(this.v=new THREE.Vector3());if(dt>0){v.copy(c).sub(this.last).divideScalar(dt);if(v.length()>140)v.set(0,0,0);(this.cv||(this.cv=new THREE.Vector3())).lerp(v,1-Math.exp(-8*dt))}this.last.copy(c);if(!this.m.visible)return;
  const fall=snow?-1.9-Math.hypot(wx,wz)*.12:-13;const B=this.u.uB.value=snow?30:44,o=this.off;o.x=(o.x+wx*dt)%B;o.y=(o.y+fall*dt)%B;o.z=(o.z+wz*dt)%B;this.u.uRel.value.set(wx,fall,wz).sub(this.cv||v);this.u.uC.value.copy(c);this.u.uSn.value=snow?1:0;this.m.geometry.instanceCount=Math.round(this.n*k*amt);
  const L=this.u.uLit.value.copy(U.uHor.value);const l=Math.max(.12,L.r*.25+L.g*.6+L.b*.15);if(snow)L.setRGB(l*1.25,l*1.28,l*1.34).addScalar(.05);else L.setRGB(l*1.15,l*1.2,l*1.28).addScalar(.03);this.u.uAl.value=snow?.9:.5}
}
// sheets of rain that hang from the clouds miles away. With wrap they stand all round the camera, otherwise where P says ([x,z,width,seed])
export const veilMat=(wrap)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,defines:wrap?{WRAP:1}:{},uniforms:{...U,uC:{value:new THREE.Vector3()},uOff:{value:new THREE.Vector2()},uK:{value:0},uTop:{value:720}},
 vertexShader:`attribute vec4 aR;uniform vec3 uC;uniform vec2 uOff,uWind;uniform float uTop;varying vec2 v;varying vec3 k,vR;void main(){v=vec2(position.x*2.,position.y+.5);
  #ifdef WRAP
   const float B=9000.;vec2 p=(fract((aR.xy*B+uOff-uC.xz)/B+.5)-.5)*B+uC.xz;float W=420.+900.*aR.z;vec2 f=p-uC.xz;float d=length(f),a=smoothstep(900.,1900.,d)*(1.-smoothstep(B*.34,B*.49,d));
  #else
   vec2 p=(modelMatrix*vec4(aR.x,0.,aR.y,1.)).xz;float W=aR.z;vec2 f=p-cameraPosition.xz;float d=length(f),a=smoothstep(500.,1500.,d);
  #endif
  vec2 s=normalize(vec2(-f.y,f.x)+vec2(1e-4));vec3 q=vec3(p.x,v.y*uTop-6.,p.y)+vec3(s.x,0.,s.y)*position.x*W;q.xz-=uWind*(1.-v.y)*70.;k=vec3(a,aR.w,W);vR=q-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
 fragmentShader:`#include <common>\nvarying vec2 v;varying vec3 k,vR;uniform sampler2D uDetail;uniform float uK;uniform vec3 uCloudT,uCloudS;${SKY_GLSL}${STORM_GLSL}${FLASH_GLSL}
 void main(){float h=v.y,x=v.x*k.z*.5+h*k.z*.05,sd=k.y*7.3;float big=texture2D(uDetail,vec2(x*.0011+sd,h*.10+uTime*.004)).r,s1=texture2D(uDetail,vec2(x*.0060+sd,h*.16+uTime*.045)).r,s2=texture2D(uDetail,vec2(x*.0170-sd,h*.30+uTime*.10)).g;
  float e=1.-smoothstep(.25,1.,abs(v.x)+(big-.5)*.5),fr=smoothstep(1200.,4500.,length(vR)),b=smoothstep(.34,.70,big*mix(.50,.74,fr)+s1*mix(.34,.21,fr)+s2*mix(.20,.08,fr)),a=e*b*k.x*uK*smoothstep(1.,.72,h)*mix(.62,1.,smoothstep(-.05,.45,h+(s1-.5)*.4));if(uStW.w>.01)a*=1.-stormHides(vR);if(a<.004)discard;
  float mu=max(dot(normalize(vR),uSun),0.);vec3 c=mix(uHor*.54,uCloudS*.74,smoothstep(.1,.9,h))*(.88+.24*s1)+uGlow*uSunCol*pow(mu,5.)*.07+uUp*.35*(1.-h);if(uFlk>.003)c+=flashAt(cameraPosition+vR,900.)*.55;gl_FragColor=vec4(fogApply(c,vR*.72),a);}`});
export function veil(P,wrap){const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1,2,4);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('aR',new THREE.InstancedBufferAttribute(new Float32Array(P.flat()),4));g.instanceCount=P.length;const m=new THREE.Mesh(g,veilMat(wrap));m.frustumCulled=false;m.renderOrder=wrap?4.58:4.56;return m}
// long low banks of mist that drift with the wind
class Banks{
 constructor(n=46){const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1,1,1),r=rng(19),a=new Float32Array(n*4);for(let i=0;i<a.length;i++)a[i]=r();g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('aR',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;
  this.off=new THREE.Vector2();this.u={...U,uC:{value:new THREE.Vector3()},uOff:{value:this.off},uAl:{value:0}};
  this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:this.u,
   vertexShader:`attribute vec4 aR;uniform vec3 uC;uniform vec2 uOff;uniform sampler2D uHt;uniform float uHalf;varying vec2 v;varying float a,k;varying vec3 vR;
   void main(){v=position.xy*2.;float B=1100.;vec2 p=(fract((aR.xy*B+uOff-uC.xz)/B+.5)-.5)*B+uC.xz;vec2 t=p/(uHalf*2.)+.5;float h=0.;if(all(greaterThan(t,vec2(0.)))&&all(lessThan(t,vec2(1.))))h=max(0.,textureLod(uHt,t,0.).r);float w=90.+120.*aR.w,hh=22.+20.*aR.z;vec3 q=vec3(p.x,h+hh*.42+26.*aR.z,p.y);vec3 f=q-uC;float d=length(f.xz);vec2 s=normalize(vec2(-f.z,f.x)+vec2(1e-4));
   vec3 P=q+vec3(s.x,0.,s.y)*position.x*w+vec3(0.,position.y*hh,0.);a=smoothstep(50.,170.,d)*(1.-smoothstep(B*.32,B*.49,d))*(1.-smoothstep(90.,240.,h))*(1.-smoothstep(40.,140.,uC.y-q.y));k=aR.z*9.;vR=P-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
   fragmentShader:`#include <common>\nvarying vec2 v;varying float a,k;varying vec3 vR;uniform sampler2D uDetail;uniform float uAl;`+SKY_GLSL+`void main(){float n=texture2D(uDetail,v*vec2(.16,.07)+k+uTime*.0035).r*.6+texture2D(uDetail,v*vec2(.4,.16)-k-uTime*.005).g*.4;float e=(1.-smoothstep(.25,1.,abs(v.x)))*(1.-smoothstep(.1,1.,abs(v.y)));float al=smoothstep(.34,.72,n*.75+e*.35)*e*a*uAl;if(al<.004)discard;vec3 c=skyBase(normalize(vec3(vR.x,abs(vR.y)*.3+2.,vR.z)));gl_FragColor=vec4(c*1.06,al);}`}));this.m.frustumCulled=false;this.m.renderOrder=4.2;this.m.visible=false}
 step(dt,cam,amt,wx,wz){this.m.visible=amt>.02&&!!U.uHt.value&&U.uInCave.value<.5;this.off.x+=(wx*.8+1)*dt;this.off.y+=wz*.8*dt;this.u.uC.value.copy(cam.position);this.u.uAl.value=amt*.5}
}
// a jagged fork from the cloud to the ground, rebuilt for each strike
class Bolt{
 constructor(){this.N=900;const g=this.g=new THREE.BufferGeometry();this.a=new Float32Array(this.N*3);g.setAttribute('position',new THREE.BufferAttribute(this.a,3));this.m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:C('#cfd8ff',7),side:THREE.DoubleSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));this.m.frustumCulled=false;this.m.renderOrder=4.8;this.m.visible=false}
 make(x,y0,z,top,cam){let n=0;const A=this.a,N=this.N;const dx=x-cam.x,dz=z-cam.z,d=Math.hypot(dx,dz)||1,sx=-dz/d,sz=dx/d,R=Math.random;const seg=(p,q,w)=>{if(n+6>N)return;const v=(a,s,w)=>{A[n*3]=a[0]+sx*w*s;A[n*3+1]=a[1];A[n*3+2]=a[2]+sz*w*s;n++};v(p,-1,w);v(p,1,w);v(q,1,w);v(p,-1,w);v(q,1,w);v(q,-1,w)};
  const W=Math.max(1.1,d*.0016);const run=(p,q,w,depth)=>{const L=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]),k=Math.max(4,Math.round(L/34));let a=p,o=0,oz=0;for(let i=1;i<=k;i++){const t=i/k,e=Math.sin(Math.PI*Math.min(1,t*1.02));o+=(R()-.5)*L*.09;oz+=(R()-.5)*L*.05;const b=[lerp(p[0],q[0],t)+(sx*o)*e+sz*oz*e,lerp(p[1],q[1],t)+(R()-.5)*8,lerp(p[2],q[2],t)+(sz*o)*e-sx*oz*e];seg(a,b,w*(1-t*.35));if(depth<2&&R()<(depth?.1:.24)){const l=(1-t)*L*(.25+R()*.4)+30,s=R()<.5?-1:1,g=.5+R()*.7;run(b,[b[0]+sx*s*l*g,Math.max(b[1]-l,y0+10),b[2]+sz*s*l*g],w*.42,depth+1)}a=b}};
  run([x+(R()-.5)*260,top,z+(R()-.5)*260],[x,y0,z],W,0);this.g.setDrawRange(0,n);this.g.attributes.position.needsUpdate=true}
}
export class Weather{
 constructor(gfx){this.gfx=gfx;this.s={...Z};this.k='clear';this.kind='clear';this.gust={dx:.894,dz:.447,ph:0,amp:0};this.fall=new Fall();this.banks=new Banks();this.bolt=new Bolt();{const r=rng(31);this.veil=veil([...Array(26)].map(()=>[r(),r(),r(),r()]),true);this.veil.visible=false;this.vo=this.veil.material.uniforms}this.F=[0,1,2].map(()=>null);this.nextF=2;gfx.scene.add(this.fall.m,this.banks.m,this.bolt.m,this.veil);this.base=null;this.dirty=false;this.fl=0;this.nextB=6;this.lens=0;this.flashOn=true;this.sunK=1;this.ambK=1;this.t=0;this.pending=[]}
 // remember the plain light of the hour; called at the end of setTOD
 snap(){const v=k=>U[k].value,c=k=>U[k].value.clone();this.base={sunC:c('uSunCol'),zen:c('uZen'),hor:c('uHor'),glow:c('uGlow'),ct:c('uCloudT'),cs:c('uCloudS'),hs:c('uHemiS'),hg:c('uHemiG'),fog:v('uFogD'),csh:v('uCShadow'),soft:v('uSoft'),cov:U.uCov.value,sun:this.gfx.sun.color.clone(),hc:this.gfx.hemi.color.clone(),exp:this.gfx.grade.uniforms.uExp.value};this.sunK=this.ambK=1;this.dirty=true}
 // kind: a WX key or 'live'; push lets the wind model use the gusts
 start(kind='clear',world=null,push=false,wind=null){this.pushing=push;this.world=world;if(wind){const l=Math.hypot(wind[0],wind[1])||1;this.gust.dx=wind[0]/l;this.gust.dz=wind[1]/l}if(kind===this.kind&&push===this.lastPush&&this.lastW===world)return this.hook();this.kind=kind;this.lastPush=push;this.lastW=world;this.ri=0;this.rt=0;this.k=kind==='live'?ROLL[0][0]:kind;Object.assign(this.s,this.goal());this.nextB=4+Math.random()*5;this.pending.length=0;this.fl=0;this.bolt.m.visible=false;this.lens=this.snow?0:this.s.rain*.85;this.hook()}
 // the pilot has crossed to the next island: same weather, new land
 moved(w,dx,dz){this.world=this.lastW=w;this.bolt.m.visible=false;for(const f of[this.fall]){if(f.last){f.last.x-=dx;f.last.z-=dz}f.off.x-=dx%44;f.off.z-=dz%44}this.banks.off.x-=dx%1100;this.banks.off.y-=dz%1100;this.vo.uOff.value.x-=dx%9000;this.vo.uOff.value.y-=dz%9000;for(const q of this.F)if(q){q.x-=dx;q.z-=dz}this.hook()}
 change(kind){this.kind=kind;this.ri=0;this.rt=0;this.k=kind==='live'?ROLL[0][0]:kind}
 // over in Free flight, the world's own wind follows the weather
 hook(){const w=this.world;if(!w)return;w.gust=this.pushing?this.gust:null;if(this.pushing){w.windBase.x=this.gust.dx*this.s.wind;w.windBase.z=this.gust.dz*this.s.wind;w.push=this.s.push;w.turb=this.s.turb}else{w.push=w.turb=0}}
 goal(){const g=WX[this.k],o={};for(const k of KEYS)o[k]=g[k];if(!this.pushing){o.amp=0;o.fog=Math.min(o.fog,1.3)}return o}
 get snow(){return !!this.world?.def.snow}
 strike(cam){const w=this.world;if(!w)return;const d=new THREE.Vector3();cam.getWorldDirection(d);const a=Math.atan2(d.x,-d.z)+(Math.random()<.72?(Math.random()-.5)*1.1:(Math.random()-.5)*TAU),R=750+Math.random()*2100,x=cam.position.x+Math.sin(a)*R,z=cam.position.z-Math.cos(a)*R,y=Math.max(0,w.hf.at(x,z));this.bolt.make(x,y,z,Math.max(760,y+260),cam.position);this.fl=1;this.flT=0;this.flN=clamp(1.15-R/3400,.35,1);this.pending.push({t:R/340,d:R});this.struck=(this.struck||0)+1}
 // a spark that stays inside the clouds: a few quick pulses that light them up from within
 spark(x,y,z,k=1){let i=this.F.findIndex(q=>!q);if(i<0)i=0;const n=2+(Math.random()*4|0),P=[];let t=0;for(let j=0;j<n;j++){P.push([t,.35+.65*Math.random(),.04+Math.random()*.09]);t+=.05+Math.random()*.16}this.F[i]={x,y,z,k,t:0,P,end:t+.5}}
 sparks(dt,cam,s){if(s.bolt>.35&&dt>0&&cam&&(this.nextF-=dt)<0){this.nextF=.7+Math.random()*Math.random()*5;const d=cam.getWorldDirection(new THREE.Vector3()),a=Math.atan2(d.x,-d.z)+(Math.random()-.5)*(Math.random()<.75?1.7:TAU),R=900+Math.random()*3600;this.spark(cam.position.x+Math.sin(a)*R,(this.gfx.sky3?.base||760)+80+Math.random()*260,cam.position.z-Math.cos(a)*R,.55+Math.random()*.75);if(Math.random()<.35)this.pending.push({t:R/340+.4,d:R*1.7+900})}
  let sum=0,amb=0;const on=this.flashOn?1:.22;for(let i=0;i<3;i++){const q=this.F[i],u=U.uBolt.value[i];u.w=0;if(!q)continue;q.t+=dt;if(q.t>q.end){this.F[i]=null;continue}let w=0;for(const [t,k,l] of q.P)if(q.t>=t)w=Math.max(w,k*Math.exp(-Math.max(0,q.t-t-l)/.09)*Math.min(1,(q.t-t)/.02+.3));u.set(q.x,q.y,q.z,w*q.k*2.1*on);sum+=u.w;const dd=cam?Math.hypot(q.x-cam.position.x,q.z-cam.position.z):4e3;amb+=w*q.k*.20*Math.exp(-dd/2600)}U.uFlk.value=sum;return amb}
 update(dt,cam,vol=1){if(!this.base)return;this.t+=dt;const s=this.s;
  if(this.spot)this.k=this.spot;else if(this.kind==='live'&&!this.zones){this.rt+=dt;if(this.rt>ROLL[this.ri][1]){this.rt=0;this.ri=(this.ri+1)%ROLL.length;this.k=ROLL[this.ri][0]}}
  const G=this.goal();for(const k of KEYS){const r=k==='wet'&&G.wet<s.wet?.03:k==='rain'?.28:k==='bow'&&G.bow<s.bow?.4:.17;s[k]=Math.abs(s[k]-G[k])<1e-4?G[k]:damp(s[k],G[k],r,dt)}
  const g=this.gust;g.ph+=dt*GUST_V/GUST_L;g.amp=s.amp;U.uGust.value.set(g.dx,g.dz,g.ph%1e4,s.amp);if(this.pushing)this.hook();
  const windy=s.wind+s.push*.3,snow=this.snow;U.uWind.value.set(g.dx,g.dz).multiplyScalar(this.pushing||s.rain>.01||s.amp>.01?clamp(.7+windy*.13,.7,1.6):1);
  // lightning: two quick peaks, then dark again, never more than one strike every few seconds
  if(s.bolt>.6&&dt>0&&cam&&(this.nextB-=dt)<0){this.nextB=5.5+Math.random()*9;this.strike(cam)}
  let fl=0;if(this.fl){this.flT+=dt;const t=this.flT;fl=(t<.07?1:t<.13?.3:t<.2?.85:Math.max(0,.85*(1-(t-.2)/.35)))*this.flN;this.bolt.m.visible=t<.34;this.bolt.m.material.opacity=t<.07?1:t<.13?.35:t<.2?.9:Math.max(0,.9-(t-.2)*6);if(t>.6){this.fl=0;this.bolt.m.visible=false;fl=0}}
  const amb=this.sparks(dt,cam,s);this.flash=fl;const f=Math.max(fl,amb)*(this.flashOn?1:.12);U.uStm.value=clamp(s.bolt*s.ov);
  const on=s.ov>1e-3||s.dk<.999||s.fog>1.001||s.rain>1e-3||s.mist>1e-3||f>0;
  if(on||this.dirty){this.dirty=on;const b=this.base,o=s.ov,nt=U.uNight.value,dk=lerp(s.dk,1,nt*.62);const mix=(u,c,k,m=1,q=1.06)=>{u.copy(c).lerp(grey(c,m,q),k);if(k>0||dk<1)u.multiplyScalar(lerp(1,dk,Math.min(1,o*1.3)));};
   mix(U.uHor.value,b.hor,o*.92,.92);const st=s.bolt*o;if(st>.01)U.uHor.value.multiply(STORM.setRGB(1-.10*st,1+.02*st,1+.08*st));const gh=grey(b.hor,.62,1.12).clone();U.uZen.value.copy(b.zen).lerp(gh,o*.94);U.uZen.value.multiplyScalar(lerp(1,dk,o));mix(U.uCloudT.value,b.ct,o,.8);mix(U.uCloudS.value,b.cs,o,.72);U.uCloudT.value.multiplyScalar(lerp(1,.78,o));U.uGlow.value.copy(b.glow).multiplyScalar(1-o*.94);
   this.sunK=lerp(1,.1+.12*dk+nt*.3,o);U.uSunCol.value.copy(b.sunC).lerp(grey(b.sunC,1),o*.85).multiplyScalar(this.sunK);this.gfx.sun.color.copy(b.sun).lerp(grey(b.sun,1),o*.8);
   this.ambK=lerp(1,.62+.62*dk,o)*(1+f*2.4);U.uHemiS.value.copy(b.hs).lerp(grey(b.hs,1),o*.6).multiplyScalar(this.ambK);U.uHemiG.value.copy(b.hg).multiplyScalar(this.ambK);this.gfx.hemi.color.copy(b.hc).lerp(grey(b.hc,1),o*.6);
   if(f>0){const q=C('#aab8ff',f*.55);U.uHor.value.add(q);U.uZen.value.add(q.multiplyScalar(.6));U.uCloudT.value.add(C('#c4ccff',f*.8));U.uCloudS.value.add(C('#9aa8ee',f*.5))}
   if(this.gfx.up0)U.uUp.value.copy(this.gfx.up0).multiplyScalar(1-o);U.uFogD.value=b.fog*s.fog;U.uSwell.value=(this.world?.swell||.8)*(1+1.25*s.chop);U.uCShadow.value=b.csh*(1-.85*o);U.uSoft.value=lerp(b.soft,.6,o);U.uCov.value=lerp(b.cov,.37,o);U.uOver.value=clamp(o*1.05-.08)}
  U.uMist.value.set(s.mist,lerp(26,48,clamp(s.mist)),this.t*.05*(1+s.wind*.2),0);U.uWet.value=snow?0:s.wet;U.uRain.value=snow?0:s.rain;U.uChop.value=s.chop;U.uBow.value=snow?0:s.bow;
  if(cam){const q={lowest:.15,low:.24,medium:.45,high:.8,ultra:1,ultraplus:1}[this.gfx.q];const gx=g.dx*windy,gz=g.dz*windy;this.fall.step(dt,cam,s.rain,snow,gx*(snow?1:.8),gz*(snow?1:.8),q*(snow?.9:1));this.banks.m.geometry.instanceCount=this.gfx.lo?16:46;this.banks.step(dt,cam,s.mist*.9+(snow&&s.rain>.6?.3:0),gx,gz)}
  // curtains of rain far off, all round
  if(cam){const u=this.vo,k=snow?0:s.rain*(this.zones?ss(.35,.9,s.rain)*.7:1);this.veil.visible=k>.03&&U.uInCave.value<.5&&this.gfx.q!=='lowest';u.uK.value=k*.62;u.uC.value.copy(cam.position);u.uOff.value.x+=g.dx*9*dt;u.uOff.value.y+=g.dz*9*dt;u.uTop.value=(this.gfx.sky3?.base||760)+70;this.veil.geometry.instanceCount=this.gfx.lo?12:26}
  // water on the lens: from rain, or thrown up by a splash
  const wetLens=snow?s.rain*.12:s.rain*.85;this.lens=Math.max(damp(this.lens,wetLens,.55,dt),0);const gu=this.gfx.grade.uniforms;gu.uDrop.value=U.uInCave.value>.5?0:clamp(this.lens);gu.uDropT.value+=dt;{const sp=this.fall.cv?this.fall.cv.length():0,k=clamp((sp-9)/34);gu.uFly.value=damp(gu.uFly.value,this.calm?0:k,2,dt);gu.uFlyT.value+=dt*(.5+gu.uFly.value*1.5)}gu.uSat.value=lerp(1.04,.9,s.ov*.6);
  if(this.lens<.004)gu.uDrop.value=0;
  for(const p of this.pending)p.t-=dt;const due=this.pending.filter(p=>p.t<=0);this.pending=this.pending.filter(p=>p.t>0);return due}
}
