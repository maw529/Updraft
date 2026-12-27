// Under the water: coral, sea grass, fish and what has sunk, seen through the shallows from above.
// Coral and grass are placed by the graphics card round the camera, from a small map of what grows where (R reef, G grass).
// Everything here is for the eye only: nothing can be bumped into and nothing scores.
import * as THREE from 'three';
import {U,SKY_GLSL,propMat} from './gfx.js';
import {B} from './build.js';
import {TAU,clamp,fbm,hyp,rng,ss} from './util.js';
const mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
// what grows at a point of the seabed, and what colour it is seen from the air
export function seabed(def,hf){const s=def.seed*1.7,cold=!!def.snow,ash=def.id==='cinder',k=cold?.5:ash?.55:1;
 // coral needs the open sea: none in rivers and narrow inlets
 const RIM=[...Array(6)].map((_,i)=>[Math.cos(i*TAU/6+.3)*62,Math.sin(i*TAU/6+.3)*62]),open=(x,z)=>{let n=0;for(const q of RIM)n+=clamp((1.2-hf.at(x+q[0],z+q[1]))*.35);return ss(2.9,4.2,n)};
 const reef=(x,z,h)=>{const d=-h;if(d<1||d>14)return 0;const m=mask(x,z,d);return m>.01?m*open(x,z):0},mask=(x,z,d)=>ss(.03,.24,fbm(x*.0056+s,z*.0056-s,3)+fbm(x*.024-s,z*.024+s,2)*.42)*ss(1,2.1,d)*ss(14,8,d)*k,
 grass=(x,z,h)=>{const d=-h;if(d<1.2||d>17)return 0;return ss(.06,.2,fbm(x*.0046-s+30,z*.0046+s+9,3)+fbm(x*.03+7,z*.03+s,2)*.3)*ss(1.2,2.6,d)*ss(17,10,d)*(1-reef(x,z,h))*(ash?.4:1)};
 const R=cold?[[.30,.31,.22],[.40,.42,.40],[.25,.29,.17]]:ash?[[.20,.18,.17],[.30,.20,.17],[.22,.24,.16]]:[[.35,.27,.19],[.47,.33,.27],[.31,.34,.20],[.50,.43,.24]],G=cold?[.22,.27,.14]:[.16,.25,.11];
 const color=(h,x,z)=>{let c=def.color(Math.max(h,-2.5),0,x,z,0);if(h>-.6)return c;if(!ash)c=mix(c,cold?[.66,.71,.70]:[.90,.89,.85],.62*ss(-.6,-2.6,h));if(h>-1)return c;const n=fbm(x*.05+3,z*.05,2);c=mix(c,[c[0]*.86,c[1]*.88,c[2]*.9],clamp(.5+n*1.4));const r=reef(x,z,h),g=grass(x,z,h);if(g>.01)c=mix(c,G,g*clamp(.72+n*.9));
  if(r>.01){const q=clamp(.5+fbm(x*.017+s,z*.017,2)*1.6)*(R.length-1),i=Math.min(R.length-2,q|0),t=clamp(.5+fbm(x*.09,z*.09+s,2)*2.2);c=mix(mix(c,[c[0]*1.04,c[1]*1.05,c[2]*1.03],ss(0,.2,r)),mix(mix(R[i],R[i+1],q-i),R[(i+2)%R.length],t*.55),ss(.18,.62,r)*(.62+.38*t))}return c};
 return {reef,grass,color}}
// ------------------------------------------------------------------ shapes
class G{constructor(){this.P=[];this.N=[];this.K=[];this.I=[];this.C=[];this.c=[1,1,1]}
 // k: x shade of the part, y how much it sways
 v(p,n,a=1,b=0){this.P.push(...p);this.N.push(...n);this.K.push(a,b);this.C.push(...this.c);return this.P.length/3-1}
 // another shape set into this one: place, turn, size, colour
 add(g,x,y,z,a,s,c,sy=1){const o=this.P.length/3,C=Math.cos(a),S=Math.sin(a);this.c=c;for(let i=0;i<g.P.length;i+=3){const k=i/3*2,X=g.P[i],Z=g.P[i+2],nx=g.N[i],nz=g.N[i+2];this.v([x+(X*C+Z*S)*s,y+g.P[i+1]*s*sy,z+(Z*C-X*S)*s],[nx*C+nz*S,g.N[i+1],nz*C-nx*S],g.K[k],g.K[k+1])}for(const i of g.I)this.I.push(i+o);return this}
 tri(a,b,c){this.I.push(a,b,c)}
 cone(a,b,r0,r1,n,k0,k1,s0=0,s1=0){const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),u=new THREE.Vector3(d.y,-d.x,.3).cross(d).normalize(),w=new THREE.Vector3().crossVectors(d,u),L=[];for(let i=0;i<n;i++){const t=i/n*TAU,c=Math.cos(t),s=Math.sin(t),q=[u.x*c+w.x*s,u.y*c+w.y*s,u.z*c+w.z*s];L.push([this.v([a[0]+q[0]*r0,a[1]+q[1]*r0,a[2]+q[2]*r0],q,k0,s0),this.v([b[0]+q[0]*r1,b[1]+q[1]*r1,b[2]+q[2]*r1],q,k1,s1)])}for(let i=0;i<n;i++){const A=L[i],C=L[(i+1)%n];this.tri(A[0],C[0],A[1]);this.tri(C[0],C[1],A[1])}return this}
 geo(){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.N,3));g.setAttribute('aK',new THREE.Float32BufferAttribute(this.K,2));if(this.C.some(v=>v!==1))g.setAttribute('aCol',new THREE.Float32BufferAttribute(this.C,3));g.setIndex(this.I);return g}}
function dome(r,seg,rows,lump,flat=1){const g=new G(),R=[];for(let j=0;j<=rows;j++){const a=j/rows*Math.PI*(rows>1?.56:.42),row=[];for(let i=0;i<seg;i++){const t=i/seg*TAU,l=1+lump*(Math.sin(t*3+j*1.9)*.5+Math.sin(t*5.3+j*2.7+1)*.5)*Math.sin(a),x=Math.sin(a)*Math.cos(t),y=Math.cos(a),z=Math.sin(a)*Math.sin(t);row.push(g.v([x*r*l,y*r*flat*l,z*r*l],[x,y,z],.55+.5*Math.max(0,y)))}R.push(row)}for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){const k=(i+1)%seg;g.tri(R[j][i],R[j][k],R[j+1][i]);g.tri(R[j][k],R[j+1][k],R[j+1][i])}return g}
function staghorn(seed=5,stems=6,deep=2){const g=new G(),r=rng(seed),go=(p,d,l,w,n)=>{const q=[p[0]+d[0]*l,p[1]+d[1]*l,p[2]+d[2]*l];g.cone(p,q,w,w*.62,3,.5+p[1]*.6,.62+q[1]*.75);if(n)for(let i=0;i<2;i++){const e=new THREE.Vector3(d[0]+(r()-.5)*1.5,d[1]+.25+(r()-.3)*.5,d[2]+(r()-.5)*1.5).normalize();go(q,[e.x,e.y,e.z],l*.78,w*.62,n-1)}};for(let i=0;i<stems;i++){const a=i/stems*TAU+r(),e=new THREE.Vector3(Math.cos(a)*(.5+r()*.5),.75,Math.sin(a)*(.5+r()*.5)).normalize();go([Math.cos(a)*.1,-.05,Math.sin(a)*.1],[e.x,e.y,e.z],.34,.062,deep)}return g}
function table(){const g=new G();g.cone([0,-.1,0],[0,.42,0],.16,.30,6,.4,.5);const n=17,O=[],M=[],D=[],c=g.v([0,.44,0],[0,1,0],.8),b=g.v([0,.36,0],[0,-1,0],.3);for(let i=0;i<n;i++){const t=i/n*TAU,r=.86+.14*Math.sin(t*3+1)+.07*Math.sin(t*7),x=Math.cos(t),z=Math.sin(t);M.push(g.v([x*r*.6,.47+.02*(i&1),z*r*.6],[x*.2*(i&1?1:-1),1,z*.2],i&1?.98:.76));O.push(g.v([x*r,.50+.03*(i%3),z*r],[x*.5,.85,z*.5],i&1?1.18:.95));D.push(g.v([x*r,.50,z*r],[x*.3,-.9,z*.3],.35))}for(let i=0;i<n;i++){const k=(i+1)%n;g.tri(c,M[k],M[i]);g.tri(M[i],M[k],O[i]);g.tri(M[k],O[k],O[i]);g.tri(b,D[i],D[k])}return g}
function fan(deep=3){const g=new G(),go=(x,y,a,l,w,n)=>{const X=x+Math.sin(a)*l,Y=y+Math.cos(a)*l,q=w*.7,c=Math.cos(a),s=Math.sin(a),A=g.v([x-c*w,y+s*w,0],[0,0,1],.5+y*.5,y*.5),B_=g.v([x+c*w,y-s*w,0],[0,0,1],.5+y*.5,y*.5),C=g.v([X-c*q,Y+s*q,.02],[0,0,1],.6+Y*.6,Y*.5),D=g.v([X+c*q,Y-s*q,.02],[0,0,1],.6+Y*.6,Y*.5);g.tri(A,B_,C);g.tri(B_,D,C);if(n)for(const d of[-.34,.0,.34])go(X,Y,a+d*(1.1-.1*n),l*.72,q*.9,n-1)};go(0,-.05,0,.34,.05,deep);for(let i=0;i<3;i++){const a=i*2.1+.4,x=Math.cos(a)*.34,z=Math.sin(a)*.34,h=.45+.18*i;g.cone([x,-.05,z],[x*1.15,h,z*1.15],.09,.14,6,.5,1.1)}return g}
function tuft(){const g=new G(),r=rng(8);for(let i=0;i<9;i++){const a=r()*TAU,d=.45*Math.sqrt(r()),x=Math.cos(a)*d,z=Math.sin(a)*d,b=r()*TAU,c=Math.cos(b)*.035,s=Math.sin(b)*.035,h=.6+.5*r(),l=(r()-.5)*.3,m=(r()-.5)*.3,A=g.v([x-c,-.05,z-s],[0,.8,.6],.45),B_=g.v([x+c,-.05,z+s],[0,.8,.6],.45),C=g.v([x-c*1.1+l*.4,h*.55,z-s*1.1+m*.4],[0,.8,.6],.85,.4),D=g.v([x+c*1.1+l*.4,h*.55,z+s*1.1+m*.4],[0,.8,.6],.85,.4),E=g.v([x+l,h,z+m],[0,.8,.6],1.25,1);g.tri(A,B_,C);g.tri(B_,D,C);g.tri(C,D,E)}return g}
function kelp(){const g=new G(),r=rng(3);for(let q=0;q<3;q++){const a=q*2.1,x=Math.cos(a)*.16,z=Math.sin(a)*.16,h=.8+.2*r();g.cone([x,-.03,z],[x*1.3,h,z*1.3],.012,.008,3,.6,1,0,1);for(let i=0;i<8;i++){const y=h*(i+1.2)/9,b=i*2.4+q,c=Math.cos(b),s=Math.sin(b),l=.13+.05*r(),X=x*1.1,Z=z*1.1,A=g.v([X,y,Z],[0,.7,.7],.7,y),B_=g.v([X+c*l*.5-s*.028,y+.05,Z+s*l*.5+c*.028],[0,.7,.7],1,y),C=g.v([X+c*l*.5+s*.028,y+.03,Z+s*l*.5-c*.028],[0,.7,.7],.9,y),D=g.v([X+c*l,y+.02,Z+s*l],[0,.7,.7],1.2,y+.1);g.tri(A,B_,C);g.tri(B_,D,C)}}return g}
// a coral head: a mound of old limestone with a whole garden on it
const LIVE=[[.58,.45,.24],[.44,.48,.26],[.60,.40,.36],[.50,.42,.52],[.70,.58,.40],[.58,.38,.46],[.42,.48,.42],[.68,.48,.26],[.50,.40,.26],[.64,.60,.48]];
function garden(seed,lite){const g=new G(),r=rng(seed*77+3),hue=()=>{const c=LIVE[(r()*LIVE.length)|0],v=.85+.4*r();return c.map(q=>q*v)},at=(d,f)=>{const a=r()*TAU,q=d*(.75+.4*r()),y=.42*Math.sqrt(Math.max(0,1-q*q*.72));f(Math.cos(a)*q,y,Math.sin(a)*q,r()*TAU)};
 g.add(lite?dome(1,7,2,.2,.46):dome(1,9,3,.26,.46),0,-.10,0,0,lite?.92:1.0,lite?[.50,.45,.32]:[.40,.35,.26]);const lump=lite?dome(1.18,6,1,0,.9):dome(1,7,2,.10,.8);for(let i=0;i<13;i++)at(i<2?.22:i<7?.62:1,(x,y,z,a)=>g.add(lump,x,y-.09,z,a,.17+.24*r()*r()+.06*(i&1),hue(),.8+.4*r()));for(let i=0;i<4;i++)at(.75,(x,y,z,a)=>g.add(staghorn(seed*9+i,lite?3:4,lite?0:1),x,y-.02,z,a,(lite?1.5:1)*(.40+.3*r()),hue()));
 at(.75,(x,y,z,a)=>g.add(lite?lump:table(),x,y-(lite?-.08:.04),z,a,.30+.16*r(),hue(),lite?.3:1.1));for(let i=0;i<2;i++)at(.85,(x,y,z,a)=>g.add(fan(lite?0:2),x,y-.04,z,a,.30+.2*r(),hue()));return g}
// ------------------------------------------------------------------ what grows
// h height for scale 1, s smallest and largest, on 0 reef 1 grass 2 open ground, p share of the reef points
const SEA_F=`uniform vec3 uHemiS,uHemiG;uniform float uCShadow;uniform sampler2D uFoamT,uDetail;
vec3 sunk(vec3 a,vec3 N,vec3 w,vec3 rel,float self){float dp=max(-w.y,0.),d=length(rel),k=1.;
#ifdef FINE
 {float cf=(1.-smoothstep(90.,320.,d))*exp(-dp*.12);if(cf>.01){vec2 q=w.xz+N.xz*.6;float a1=texture2D(uFoamT,q*.083+uTime*vec2(.0105,.0062)).r,b1=texture2D(uFoamT,mat2(.81,.59,-.59,.81)*q*.097-uTime*vec2(.0083,-.0094)).r;k+=cf*(pow(min(a1,b1)*1.55,2.2)*2.7-.22);}}
#endif
 float s=max(dot(N,uSun),0.)*.8+.2;s*=(1.-uCShadow*(1.-cloudSun(w)))*k;return fogApply(a*(uSunCol*.318*s+uHemiS*(.55+.45*N.y)+uHemiG*.2+self)*exp(-dp*vec3(.26,.055,.04)),rel);}`;
const HUES=[
 [[.62,.50,.28],[.44,.56,.36],[.66,.42,.42],[.36,.46,.54]],// brain
 [[.80,.60,.36],[.52,.58,.86],[.86,.70,.52],[.74,.44,.56]],// staghorn
 [[.62,.48,.36],[.46,.56,.42],[.54,.44,.60],[.72,.60,.40]],// table
 [[.74,.30,.56],[.88,.56,.18],[.56,.28,.66],[.84,.30,.24]],// fans and sponges
 [[.26,.40,.14],[.34,.44,.18],[.22,.34,.14],[.40,.44,.20]],// grass
 [[.52,.47,.40],[.44,.44,.36],[.56,.48,.40],[.40,.42,.32]],// rock
 [[.36,.34,.12],[.44,.36,.14],[.30,.32,.12],[.40,.40,.18]]];// kelp
function grower(kind,geo,n,S,o,bed,size,salt=0){const r=rng(41+kind*7+salt*31),a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=r();const at=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);at.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('aO',at);geo.instanceCount=0;const ctr=new THREE.Vector2(1e9,0);
 const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({side:THREE.DoubleSide,defines:{ON:o.on,...(o.fine?{FINE:1}:{}),...(geo.attributes.aCol?{GARDEN:1}:{})},uniforms:{...U,uBed:{value:bed},uS:{value:S},uCtr:{value:ctr},uO:{value:new THREE.Vector4(o.s[0],o.s[1],o.h,o.p)},uHue:{value:HUES[kind].map(c=>new THREE.Vector3(...c))},uSway:{value:o.sway||0}},
  vertexShader:`attribute vec4 aO;attribute vec2 aK;
#ifdef GARDEN
attribute vec3 aCol;
#endif
uniform sampler2D uBed,uHt;uniform vec2 uCtr;uniform float uS,uHalf,uTime,uSway;uniform vec4 uO;uniform vec3 uHue[4];varying vec3 vC,vN,vW,vL;
  void main(){gl_Position=vec4(2.,2.,2.,1.);vec2 q=fract(aO.xy-uCtr/uS)-.5,p=q*uS+uCtr,uv2=p/(uHalf*2.)+.5;if(any(lessThan(uv2,vec2(.004)))||any(greaterThan(uv2,vec2(.996))))return;
   vec4 b=textureLod(uBed,uv2,0.);
   #if ON==0
    float w=b.r;
   #elif ON==1
    float w=b.g;
   #else
    float w=max(b.r*.6,b.b);
   #endif
   float e=fract(aO.z*17.31),f=fract(aO.w*9.17);if(aO.z>w*uO.w)return;float h=textureLod(uHt,uv2,0.).r;if(h>-1.1)return;float s=mix(uO.x,uO.y,e*e)*(.55+.45*w)*(1.-smoothstep(.40,.495,max(abs(q.x),abs(q.y))));s=min(s,-h*.72/uO.z);if(s<.12)return;
   float a=aO.w*6.2832,ca=cos(a),sa=sin(a);vec3 l=position*s;l.y*=.8+.5*f;l.xz=mat2(ca,sa,-sa,ca)*l.xz;float sw=aK.y*uSway*s;l.xz+=vec2(sin(uTime*.9+p.x*.21+p.y*.13),cos(uTime*.74+p.y*.19))*sw;
   vec3 w3=vec3(p.x,h-.06*s,p.y)+l;
   // the surface bends the light, so what lies deep seems to swim a little
   w3.xz+=vec2(sin(uTime*1.7+w3.x*.55+w3.z*.2),cos(uTime*1.4+w3.z*.6))*.016*-w3.y;
   vN=normal;vN.xz=mat2(ca,sa,-sa,ca)*vN.xz;float i4=floor(f*3.999);
   #ifdef GARDEN
    vC=mix(aCol,vec3(dot(aCol,vec3(.4,.5,.1)))*vec3(1.12,.98,.80),.35*fract(e*7.3))*(.8+.4*e)*aK.x;
   #else
    vC=(i4<1.?uHue[0]:i4<2.?uHue[1]:i4<3.?uHue[2]:uHue[3])*aK.x*(.75+.5*e);
   #endif
   vC*=vC;vW=w3;vL=position*3.;gl_Position=projectionMatrix*viewMatrix*vec4(w3,1.);}`,
  fragmentShader:`#include <common>\nvarying vec3 vC,vN,vW,vL;`+SKY_GLSL+SEA_F+`void main(){vec3 N=normalize(vN),rel=vW-cameraPosition;if(!gl_FrontFacing)N=-N;float t=texture2D(uDetail,vL.xz*.31+vL.y*.23).b;gl_FragColor=vec4(sunk(vC*(.72+.6*t),N,vW,rel,0.),1.);}`}));m.frustumCulled=false;
 const D=bed.image.data,N=bed.image.width,fr=x=>x-Math.floor(x),ch=o.on===1?1:0;
 // near: how far from the eye the detailed shape is used; far marks the mesh that takes over from there
 m.userData.pick=(cx,cz,ex,ez,near,far)=>{ctr.set(cx,cz);let k=0;const A=at.array;for(let i=0;i<n;i++){const x=(fr(a[i*4]-cx/S)-.5)*S+cx,z=(fr(a[i*4+1]-cz/S)-.5)*S+cz,u=(x/size+.5)*N-.5,w=(z/size+.5)*N-.5,iu=Math.floor(u),iw=Math.floor(w);if(iu<0||iw<0||iu>N-2||iw>N-2)continue;const j=(iw*N+iu)*4,f=Math.max(D[j+ch],D[j+4+ch],D[j+N*4+ch],D[j+N*4+4+ch])/255,g=o.on===2?Math.max(f*.6,Math.max(D[j+2],D[j+6],D[j+N*4+2],D[j+N*4+6])/255):f;if(a[i*4+2]>g*o.p)continue;
   if(near){const d=(x-ex)*(x-ex)+(z-ez)*(z-ez)<near*near;if(d===!!far)continue}A[k*4]=a[i*4];A[k*4+1]=a[i*4+1];A[k*4+2]=a[i*4+2];A[k*4+3]=a[i*4+3];k++}geo.instanceCount=k;m.visible=k>0;at.clearUpdateRanges();at.addUpdateRange(0,k*4);at.needsUpdate=true};return m}
// ------------------------------------------------------------------ what swims
// a body as rings along z (nose at -z): [z, half width, half height, y]
function body(R,seg,cut=0){const g=new G(),L=[];for(const [z,w,h,y=0] of R){const row=[];for(let i=0;i<seg;i++){const t=i/seg*TAU,c=Math.cos(t),s=Math.sin(t);row.push(g.v([c*w,y+s*h,z],[c,s,0],s>.2?.9:s<-.2?1.35:1.1,Math.max(0,z+.1)))}L.push(row)}for(let j=0;j<L.length-1;j++)for(let i=0;i<seg;i++){const k=(i+1)%seg;g.tri(L[j][i],L[j+1][i],L[j][k]);g.tri(L[j][k],L[j+1][i],L[j+1][k])}return g}
const fin=(g,p,k=.8,w=0)=>{const a=p.map(q=>g.v(q.slice(0,3),[0,1,0],k,q[3]??Math.max(0,q[2]+.1)+w));for(let i=1;i<a.length-1;i++)g.tri(a[0],a[i],a[i+1])};
function fishG(){const g=body([[-.5,.01,.01],[-.34,.09,.14],[-.08,.12,.21],[.2,.07,.14],[.38,.02,.05]],6);fin(g,[[0,0,.34],[0,.2,.56],[0,.02,.46],[0,-.2,.56]]);fin(g,[[0,.18,-.16],[0,.32,.06],[0,.13,.2]]);return g}
function sharkG(){const g=body([[-.5,.01,.012],[-.42,.05,.045],[-.2,.085,.085],[.04,.075,.075],[.3,.03,.035],[.44,.012,.02]],8);fin(g,[[0,.0,.42],[0,.19,.58],[0,.02,.49],[0,-.09,.53]],.7);fin(g,[[0,.07,-.10],[0,.20,.05],[0,.06,.07]],.65);for(const s of[-1,1])fin(g,[[s*.06,-.02,-.14],[s*.27,-.05,.03],[s*.06,-.03,-.01]],.75);return g}
function whaleG(){const g=body([[-.5,.02,.03],[-.44,.07,.08],[-.26,.11,.115],[.04,.10,.10],[.3,.035,.04],[.44,.012,.018]],8);fin(g,[[0,0,.42],[-.15,0,.55],[0,0,.50],[.15,0,.55]],.8);for(const s of[-1,1])fin(g,[[s*.09,-.04,-.22],[s*.2,-.06,-.10],[s*.08,-.05,-.14]],.8);g.cone([-.01,.0,-.49],[-.03,.02,-.86],.012,.003,4,2.2,2.4);return g}
// rays beat their wings: the sway number says how far out on the wing a point is
function rayG(){const g=new G(),R=[],n=6;for(let j=0;j<=4;j++){const row=[],z=-.38+j*.18;for(let i=-n;i<=n;i++){const u=Math.abs(i)/n,q=[.18,.62,.98,.72,.16][j],x=i/n*q*.62,b=(1-u*u)*[.02,.07,.075,.05,.015][j];row.push(g.v([x,b,z+u*u*.16],[i/n*.3,.95,0],.55+.3*u+(j===0?.2:0),u*q))}R.push(row)}for(let j=0;j<4;j++)for(let i=0;i<n*2;i++){g.tri(R[j][i],R[j+1][i],R[j][i+1]);g.tri(R[j][i+1],R[j+1][i],R[j+1][i+1])}g.cone([0,.01,.3],[0,.0,1.05],.014,.003,3,.6,.5);return g}
function turtleG(){const g=dome(.36,10,3,.0,.42);for(let i=0;i<g.P.length;i+=3)g.P[i+2]*=1.18;g.cone([0,.06,-.34],[0,.08,-.58],.075,.06,6,1.3,1.5);for(const s of[-1,1]){fin(g,[[s*.24,.02,-.24,.1],[s*.74,.0,-.10,1],[s*.62,-.02,.06,1],[s*.26,.01,-.06,.1]],1.25);fin(g,[[s*.2,.01,.3,.1],[s*.44,-.01,.48,.5],[s*.18,.01,.42,.1]],1.2)}return g}
// L: [x, y, z, radius, phase, turn rate, size, r, g, b] ; mode 0 wags its tail, 1 beats wings, 2 paddles
function swimmers(geo,L,mode,fine,share){const n=L.length,a=new Float32Array(n*4),b=new Float32Array(n*3),c=new Float32Array(n*3);L.forEach((q,i)=>{a.set(q.slice(0,4),i*4);b.set(q.slice(4,7),i*3);c.set(q.slice(7,10),i*3)});geo.setAttribute('aA',new THREE.InstancedBufferAttribute(a,4));geo.setAttribute('aB',new THREE.InstancedBufferAttribute(b,3));geo.setAttribute('aC',new THREE.InstancedBufferAttribute(c,3));geo.instanceCount=n;
 const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({side:THREE.DoubleSide,defines:{MODE:mode,...(fine?{FINE:1}:{})},uniforms:{...U,uFear:share,uFar:{value:mode||n<40?900:420}},
  vertexShader:`attribute vec4 aA;attribute vec3 aB,aC;attribute vec2 aK;uniform float uTime,uFar;uniform vec4 uFear;varying vec3 vC,vN,vW,vL;
  void main(){gl_Position=vec4(2.,2.,2.,1.);float t=uTime*aB.y,th=aB.x+t+.35*sin(uTime*.23+aB.x*5.),R=aA.w*(1.+.16*sin(uTime*.31+aB.x*3.7));vec3 o=vec3(aA.x+cos(th)*R,aA.y+.18*aB.z*sin(uTime*.6+aB.x*9.),aA.z+sin(th)*R*.8);if(distance(o,cameraPosition)>uFar)return;
   vec2 d=normalize(vec2(-sin(th),cos(th)*.8)*sign(aB.y));vec2 fl=o.xz-uFear.xy;float fd=length(fl),fk=uFear.w*(1.-smoothstep(uFear.z*.25,uFear.z,fd));o.xz+=fl/max(fd,.1)*fk*7.;o.y-=fk*.5;d=normalize(mix(d,fl/max(fd,.1),fk*.8)+vec2(1e-4));
   vec3 l=position;float T=uTime*(6.+4.*fk)+aB.x*13.;
   #if MODE==0
    l.x+=sin(T-l.z*5.)*.20*aK.y*(aK.y+.25);
   #elif MODE==1
    l.y+=sin(uTime*2.1+aB.x*7.-aK.y*1.1)*.26*aK.y*aK.y;
   #else
    l.y+=sin(uTime*2.4+aB.x*7.)*.20*aK.y;l.z+=cos(uTime*2.4+aB.x*7.)*.10*aK.y;
   #endif
   l*=aB.z;vec3 w=vec3(o.x+l.x*-d.y-l.z*d.x,min(o.y+l.y,-.12),o.z+l.x*d.x-l.z*d.y);w.xz+=vec2(sin(uTime*1.7+w.x*.55+w.z*.2),cos(uTime*1.4+w.z*.6))*.014*-w.y;vN=normalize(vec3(normal.x*-d.y,normal.y,normal.x*d.x));vC=aC*aK.x*1.3;vW=w;vL=position;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`#include <common>\nvarying vec3 vC,vN,vW,vL;`+SKY_GLSL+SEA_F+`void main(){vec3 N=normalize(vN),rel=vW-cameraPosition;if(!gl_FrontFacing)N=-N;vec3 a=vC;
   #if MODE==2
    a*=.72+.55*smoothstep(.02,.10,abs(fract(vL.x*4.2+.5*floor(vL.z*4.6))-.5));
   #elif MODE==1
    a*=.85+.5*smoothstep(.55,.8,texture2D(uDetail,vL.xz*.9).r);
   #endif
   gl_FragColor=vec4(sunk(a,N,vW,rel,0.),1.);}`}));m.frustumCulled=false;return m}
// ------------------------------------------------------------------ what has sunk
const moss='#4f5a44',rust='#7a4a30',old='#6d6a5c',wood='#8a6c4e',stone='#77766a';
const CRUST={marisol:[1.2,1.9,4],frost:[3,.6,9],mikazuki:[4.2,1,4],nation:[1.6,2.9,4.6],ixkaan:[4.2,2.8,3.6],shoals:[1.9,2.9,5.5],cinder:[1.6,2.9,3.6],aerie:[5,1.6,4]};
const SUNK={
 // the mail plane that never came back, and jars from a much older ship
 marisol(b){b.push(0,0,0,.6,.14,.22);b.beam([0,1,-3.6],[0,1.3,4.6],.92,'#6f8a86',{seg:10,r1:.3});b.cyl(0,.35,-4.1,.98,.98,1.1,rust,{seg:12,rx:Math.PI/2});b.box(0,2.1,-1.4,12.4,.18,1.9,'#7c5146');b.box(-3.6,.35,-1.4,5.2,.16,1.7,'#7c5146',{rz:.12});for(const s of[-1,1])b.beam([s*3.6,.5,-1.4],[s*3.6,2.1,-1.4],.07,old);b.box(0,1.4,4.3,4,.12,1.2,'#6f8a86');b.box(0,1.4,4.5,.14,1.7,1.2,'#7c5146');b.box(0,.9,-5.1,.3,2.9,.12,wood,{rz:.5});b.pop();b.box(5.4,-.05,3.2,5.4,.16,1.7,'#7c5146',{ry:.9,rz:.06});
  for(let i=0;i<12;i++){const a=i*2.4,r=8+i*.42;b.push(Math.cos(a)*r,.18,Math.sin(a)*r,a,1.35+.3*Math.sin(i),0,1);b.lathe(0,-.6,0,[[.02,0],[.2,.1],[.34,.5],[.3,.9],[.12,1.12],[.14,1.3],[.1,1.3]],'#9a6a48',{seg:8});b.pop()}},
 // an old whaler: keel, ribs and a fallen mast
 frost(b){for(let i=-6;i<=6;i++){const w=3.1*Math.sqrt(Math.max(.05,1-(i/7)**2)),z=i*1.7;for(const s of[-1,1]){if((i*7+s*3)%5===0)continue;const h=2.6+.5*Math.abs(i)/6-((i+s)%3?0:1.1);b.beam([0,0,z],[s*w*.8,.5,z],.16,wood);b.beam([s*w*.8,.5,z],[s*w*1.05,h*.6,z],.14,wood);b.beam([s*w*1.05,h*.6,z],[s*w*.96,h,z],.11,wood)}}b.beam([0,.05,-11.6],[0,.05,11.6],.26,wood);b.beam([0,.1,-11.4],[0,3.1,-13.4],.22,wood);for(const s of[-1,1])for(let k=0;k<3;k++)b.beam([s*2.9,.7+k*.55,-5.5+k],[s*3.1,.75+k*.55,4.8-k*2],.12,'#9a7c5c');b.beam([-6,.2,-4],[5.4,1.6,5.2],.26,'#9a7c5c',{r1:.14});b.beam([-2.4,.7,-3.6],[1.2,.9,-.6],.1,wood)},
 // a gate of the old village that slid into the bay
 mikazuki(b){b.push(0,.5,0,.3,1.12,.12);const c='#b8452f';for(const s of[-1,1])b.cyl(s*3.2,-.4,0,.42,.34,6.4,c,{seg:10});b.box(0,5.6,0,9.6,.5,.62,c);b.box(0,6.1,0,10.6,.4,.8,'#3c3834');b.box(0,4.4,0,7.6,.4,.4,c);b.pop();for(let i=0;i<5;i++){const a=i*1.3+.4,r=6+i*1.3;b.push(Math.cos(a)*r,0,Math.sin(a)*r,a,i%2?1.2:.1,.12);b.cyl(0,-.1,0,.42,.3,1.3,stone,{seg:8});b.box(0,1.2,0,.8,.62,.8,stone);b.cone(0,1.8,0,.86,.5,stone,{seg:6});b.pop()}},
 // somebody's idea of a coral reef: a bus, three cars and a bath
 nation(b){const car=(x,z,a,c,t=0)=>{b.push(x,.05,z,a,0,t);b.box(0,.35,0,1.8,.6,4.2,c);b.box(0,.95,.2,1.5,.6,2.1,'#3a4848');b.box(0,1.5,.2,1.55,.08,2.1,c);for(const s of[-1,1])for(const q of[-1,1])b.cyl(s*.85,.1,q*1.3,.36,.36,.24,'#2a2a28',{rz:Math.PI/2,seg:9});b.pop()};b.push(0,0,0,.4,0,.1);b.box(0,.5,0,2.5,2.3,9.6,'#a9822c');b.box(0,1.7,.3,2.56,.8,8.6,'#34403e');b.box(0,2.8,0,2.4,.16,9.4,'#97752a');b.box(0,.5,-5.3,2.2,1.2,1.4,'#a9822c');for(const s of[-1,1])for(const z of[-3.4,3])b.cyl(s*1.2,.1,z,.5,.5,.3,'#2a2a28',{rz:Math.PI/2,seg:10});b.pop();car(6,2,.9,'#8a4038');car(7.4,-4.5,-.5,'#4f7278',.35);car(-6.2,3.4,2.2,'#7f8a72');b.push(-5,.1,-4.6,.7,0,.1);b.sph(0,.6,0,.9,'#b9b6aa',{sx:1.7,sy:.6,seg:10});b.pop()},
 // steps and heads of stone from a city the sea took back
 ixkaan(b){for(let i=0;i<5;i++)b.box(0,-.3+i*.7,3-i*.9,9-i*1.1,.8,7-i*1.2,i%2?'#8b8874':stone);for(const [x,z,a,t] of[[-7,-3,.5,.12],[7.5,-1.5,-.7,-.3]]){b.push(x,-.2,z,a,.1,t);b.box(0,0,0,2.9,3.5,2.5,stone);b.box(0,3.2,-.1,3.4,.9,2.9,'#8b8874');for(const s of[-1,1]){b.box(s*.7,2,-1.3,.75,.42,.2,'#4c4d42');b.box(s*1.75,1.5,0,.6,1.1,.9,'#8b8874')}b.box(0,1.1,-1.42,.62,1.2,.5,stone);b.box(0,.55,-1.34,1.5,.42,.25,'#4c4d42');b.pop()}for(let i=0;i<5;i++){const a=i*1.2+2;b.push(Math.cos(a)*9,.1,Math.sin(a)*8,a*2,i%2?1.5:.06,0);b.cyl(0,0,0,.62,.56,i%2?3:1.7,'#8b8874',{seg:9});b.pop()}},
 // a trawler on her side, her anchor, and a chest nobody has claimed
 shoals(b){b.push(0,.2,0,.5,.05,.62);b.beam([0,1.2,-6.5],[0,1.2,6.2],1.9,'#4c5f66',{seg:8,r1:1.5});b.beam([0,1.5,-6.3],[0,2.6,-8.4],1.2,'#4c5f66',{seg:6,r1:.2});b.box(0,2.5,0,3.2,.2,12,wood);b.box(0,2.6,2.4,2.3,2.2,2.8,'#a7a592');b.box(0,3.6,2.4,2.36,.7,2.86,'#30403f');b.beam([0,2.6,-2.6],[0,8,-2.6],.14,rust);b.beam([0,6.6,-2.6],[0,4.2,1],.08,rust);b.pop();b.push(6.6,.2,-5,.8,1.2,0);b.beam([0,0,0],[0,2.8,0],.16,rust);b.tor(0,3,0,.35,.09,rust,{seg:12});b.beam([-1.2,.7,0],[0,0,0],.15,rust);b.beam([1.2,.7,0],[0,0,0],.15,rust);b.box(0,2.3,0,1.7,.16,.16,rust);b.pop();b.push(-4.6,.05,4.4,.7,0,.1);b.box(0,0,0,1.3,.6,.8,wood);b.box(0,.66,.42,1.3,.1,.8,wood,{rx:-1});b.mt=-2;for(let i=0;i<9;i++)b.sph((i%3-1)*.35,.62,((i/3|0)-1)*.2,.17,'#e0b23c',{seg:6,sy:.6});b.mt=undefined;b.pop()},
 // a small research submarine
 cinder(b){b.push(0,.5,0,.7,.06,.2);b.sph(0,1.5,0,1.5,'#a98a34',{sz:3,seg:14});b.cyl(0,2.6,-.3,.72,.66,1.5,'#a98a34',{seg:12});b.cyl(0,4.05,-.3,.76,.76,.14,rust,{seg:12});b.beam([.2,4,-.2],[.2,5.3,-.2],.07,old);for(const s of[-1,1]){for(const z of[-2.4,-.9,.6])b.cyl(s*1.32,1.5,z,.36,.36,.22,'#2c3c3e',{rz:Math.PI/2,seg:10});b.beam([s*1.1,.05,-2.6],[s*1.1,.05,2.6],.13,rust)}b.box(0,.6,4.1,.16,1.9,1,rust);b.box(0,1.4,4.1,2.2,.14,.9,rust);b.pop();for(let i=0;i<14;i++){const a=i*.9,r=7+2*Math.sin(i*3);b.cyl(Math.cos(a)*r,-.4,Math.sin(a)*r,.75,.72,.9+1.7*Math.abs(Math.sin(i*1.7)),'#3b3a3c',{seg:6})}},
 // stones that fell out of the sky
 aerie(b){b.push(0,1.4,0,.4,1.25,.2);b.tor(0,0,0,5,.55,stone,{seg:26,tseg:7,arc:4.6});b.pop();for(let i=0;i<8;i++){const a=i*.8,r=7.5+(i%3);b.push(Math.cos(a)*r,.15,Math.sin(a)*r,a*3,i%3?1.5:.1,0);b.cyl(0,0,0,.7,.6,i%3?3.6:2.1,'#99968a',{seg:10});b.box(0,-.1,0,1.7,.4,1.7,'#99968a');b.pop()}b.push(-3,0,-4,.6,.3,.35);b.sph(0,1,0,1.5,'#99968a',{sy:1.25,seg:12});b.box(0,.7,-1.4,.42,.9,.5,'#99968a');for(const s of[-1,1])b.box(s*.55,1.3,-1.28,.5,.2,.3,'#55564c');b.pop()}};
// years under water: crusts of coral and weed on every edge
const crust=(b,n,r,x,y,z)=>{b.mt=undefined;for(let i=0;i<n;i++){const c=['#a8763f','#8d8a4e','#a5605c','#7d6a8a','#b99a66','#66785a'][(r()*6)|0],s=.12+.34*r()*r();b.sph(x*(r()*2-1),y*r(),z*(r()*2-1),s,c,{seg:6,sy:.7})}};
export class Reef{
 constructor(w){this.w=w;this.g=new THREE.Group();this.fear={value:new THREE.Vector4(0,0,26,0)};this.n=0;w.root.add(this.g)}
 *make(){const w=this.w,ash=w.id==='cinder',Q=w.gfx.Q,def=w.def,hf=w.hf,S=seabed({...def,id:w.id},hf),n=512,size=def.size,d=new Uint8Array(n*n*4),r=rng(def.seed*31+4),spots=[];yield;
  for(let j=0;j<n;j++){if(j%24===23)yield;for(let i=0;i<n;i++){const x=(i+.5)/n*size-size/2,z=(j+.5)/n*size-size/2,h=hf.at(x,z);if(h>-1||h<-17)continue;const k=(j*n+i)*4,a=S.reef(x,z,h);d[k]=a*255;d[k+1]=S.grass(x,z,h)*255;d[k+2]=h>-11?90:0;if(i%5===2&&j%5===2&&h<-2&&h>-10&&Math.max(Math.abs(x),Math.abs(z))<size*.46)spots.push([x,z,h,a])}yield;}yield;
  const bed=this.bed=new THREE.DataTexture(d,n,n);bed.minFilter=bed.magFilter=THREE.LinearFilter;bed.needsUpdate=true;yield;
  // shoals of fish keep to the coral, the big ones cruise wherever there is room
  for(let i=spots.length-1;i>0;i--){const k=(r()*(i+1))|0;[spots[i],spots[k]]=[spots[k],spots[i]]}yield;const far=(L,x,z,m)=>L.every(q=>hyp(q[0]-x,q[1]-z)>m),A=[],Bg=[],near=(x,z)=>-Math.min(...[w.def.dock?.p,w.def.spots.pier,w.def.spots.runway,w.def.spots.village].filter(Boolean).map(p=>hyp(p[0]-x,p[1]-z)));
  const byShore=spots.slice(0,900).sort((a,b)=>near(b[0],b[1])*(1+0)-near(a[0],a[1]));yield;for(const q of byShore.slice(0,260).concat(spots))if(q[3]>.45&&A.length<22&&far(A,q[0],q[1],95))A.push(q);yield;
  const room=(x,z,R,y)=>{for(let i=0;i<10;i++){const a=i/10*TAU;if(hf.at(x+Math.cos(a)*R*1.2,z+Math.sin(a)*R)>y-.7)return false}return true};for(const q of spots){if(Bg.length>=20)break;const R=14+r()*26,y=-1.1-Math.min(2.6,(-q[2]-2)*.4)*r();if(q[2]<-2.6&&far(Bg,q[0],q[1],120)&&room(q[0],q[1],R,y))Bg.push([q[0],q[1],R,y]);yield;}yield;
  const fine=!w.gfx.lo,cold=!!def.snow,F=[],PAL=cold?[[.42,.47,.52],[.55,.58,.60],[.50,.30,.24]]:[[.86,.62,.08],[.10,.30,.72],[.62,.68,.72],[.84,.34,.10],[.16,.56,.52],[.60,.20,.44]];
  for(const q of A){const c=PAL[(r()*PAL.length)|0],m=Q.veg<.6?18:Q.veg<1?34:56,R=2.6+r()*3.4,sp=(r()<.5?-1:1)*(1.3+r()*.9)/R,sz=.62+r()*r()*.8,ph=r()*TAU,y0=Math.max(-2,q[2]*.45);for(let i=0;i<m;i++){const v=.8+.4*r();F.push([q[0]+(r()-.5)*2,Math.min(-.45,y0+(r()-.5)*1.5),q[1]+(r()-.5)*2,R*(.55+.7*r()),ph+(r()+r()-1)*1.25,sp*(.94+.12*r()),sz*(.8+.4*r()),c[0]*v,c[1]*v,c[2]*v])}yield;}yield;
  if(F.length)this.g.add(swimmers(fishG().geo(),F,0,fine,this.fear));const pick=(k,o)=>Bg.filter((_,i)=>i%5===k||i%5===o),big=(L,f)=>L.flatMap(q=>{const s=r()<.5?-1:1,p=r()*TAU;return f(q,s,p)}),turn=(R,v)=>v/R;
  const kinds=cold?[[whaleG,0,pick(0,2),(q,s,p)=>[0,1,2].map(i=>[q[0]+i*3,q[3]-.2,q[1]-i*2,q[2]+i*3.4,p-i*.16*s,s*turn(q[2],2.4),4.2-i*.5,.50,.52,.54])]]
   :[[rayG,1,pick(0,3),(q,s,p)=>[...Array(1+(r()*3|0))].map((_,i)=>[q[0],q[3]-.2*i,q[1],q[2]+i*3.4,p-i*.18*s,s*turn(q[2],1.7),2.6+r()*1.2,.16,.15,.17])],[turtleG,2,pick(1,1),(q,s,p)=>[[q[0],Math.max(q[3],-1.6),q[1],q[2]*.6,p,s*turn(q[2]*.6,.9),1.5+r()*.5,.30,.27,.12]]],[sharkG,0,pick(2,4),(q,s,p)=>[...Array(1+(r()*2|0))].map((_,i)=>[q[0],q[3]-.5,q[1],q[2]+i*4,p-i*.3*s,s*turn(q[2],1.9),2.5+r()*1.3,.30,.31,.31])]];yield;
  for(const [G_,mode,L,f] of kinds){const l=big(L,f);if(l.length)this.g.add(swimmers(G_().geo(),l,mode,fine,this.fear))}yield;
  this.plant();yield;
  // one thing that went down long ago, on a flat piece of ground that can be seen from the air
  const high=p=>{let m=0;for(let i=0;i<10;i++){const a=i/10*TAU;for(const R of[60,130])m=Math.max(m,hf.at(p[0]+Math.cos(a)*R,p[1]+Math.sin(a)*R)-R*.35)}return m};let best=null;for(const p of spots){if(p[2]>-5||p[2]<-9.2)continue;let m=0;for(let i=0;i<8;i++){const a=i/8*TAU;m=Math.max(m,Math.abs(hf.at(p[0]+Math.cos(a)*9,p[1]+Math.sin(a)*9)-p[2]))}if(m>2.2)continue;const o=near(p[0],p[1]),s=m*70+Math.abs(-o-330)*.35+Math.abs(p[2]+(ash?5:6.2))*22+(-o<120?400:0)+high(p)*2;if(!best||s<best[0])best=[s,p,m];yield;}yield;
  if(best&&SUNK[w.id]){const [x,z,h]=best[1],b=new B();b.solid=false;const nx=(hf.at(x-6,z)-hf.at(x+6,z))/12,nz=(hf.at(x,z-6)-hf.at(x,z+6))/12;yield;b.push(x,h-.35,z,r()*TAU);SUNK[w.id](b);const c=CRUST[w.id];if(c)crust(b,46,rng(def.seed+9),...c);b.pop();const m=b.mesh(propMat,{cast:false,recv:false});this.g.add(m);this.sunk=[x,h,z]}yield;}
 // coral and grass; made again when the amount of plants is changed
 plant(){const Q=this.w.gfx.Q,fine=!this.w.gfx.lo,cold=!!this.w.def.snow,bed=this.bed;this.kv=Q.veg+'/'+fine;if(this.grow){this.g.remove(this.grow);for(const m of this.grow.children){m.geometry.dispose();m.material.dispose()}}this.grow=new THREE.Group();this.g.add(this.grow);
  const q=Q.veg,k=q<.35?0:q<.6?.3:q<.9?.62:q<1.2?1:q<1.8?1.6:2.2,sz=q<.6?150:q<.9?190:q<1.2?230:q<1.8?280:330;if(!k)return;const size=this.w.def.size,add=(kind,g,m,o,near,far,salt)=>{const x=grower(kind,g.geo(),Math.round(m*k),sz*(o.z||1),{...o,fine},bed,size,salt);x.userData.lod=[near||0,far];this.grow.add(x)};this.S=sz;this.gx=this.gz=1e9;const nr=fine?q<.9?42:q<1.2?75:q<1.8?120:170:0;
  if(cold){add(6,kelp(),1500,{on:0,s:[2.6,6],h:1,p:.9,sway:.16});add(5,dome(.8,8,3,.22),700,{on:2,s:[.5,2.4],h:.9,p:.45})}
  else{for(let i=0;i<4;i++){const o={on:0,s:[.9,3.1],h:.95,p:1.15,z:.82,sway:.02};if(nr)add(0,garden(i+1),420,o,nr,false,i+1);add(0,garden(i+1,true),420,o,nr,true,i+1)}add(0,dome(.75,9,3,.07),380,{on:0,s:[.4,1.7],h:.85,p:.75,z:.8});add(1,staghorn(),260,{on:0,s:[1,2.6],h:.95,p:.8,z:.7});add(3,fan(),320,{on:0,s:[.9,1.9],h:1.15,p:.8,sway:.07,z:.7});add(5,dome(.8,8,3,.22),170,{on:2,s:[.4,1.7],h:.9,p:.34})}
  add(4,tuft(),3400,{on:1,s:[.7,1.7],h:1.1,p:1,sway:.16,z:.7})}
 // near: is there any shallow water worth drawing for round the camera?
 step(dt,cam,v){if(this.n++%20===0){const hf=this.w.hf,far=this.w.gfx.lo?420:760;let on=false;if(cam.y<520&&U.uInCave.value<.5)for(let i=0;i<40&&!on;i++){const a=i*2.4,q=far*Math.sqrt(i/40),h=hf.at(cam.x+Math.cos(a)*q,cam.z+Math.sin(a)*q);on=h<-1&&h>-15}this.g.visible=on;if(this.grow)this.grow.visible=on&&cam.y<200;if(on&&this.kv!==this.w.gfx.Q.veg+'/'+!this.w.gfx.lo)this.plant()}
  // the patch of plants lies ahead of the camera
  if(this.grow?.visible&&this.g.visible&&this.S){const e=this.eye||(this.eye=new THREE.Vector3());this.w.gfx.cam.getWorldDirection(e);const x=cam.x+e.x*this.S*.33,z=cam.z+e.z*this.S*.33;if(hyp(x-this.gx,z-this.gz)>this.S*.028){this.gx=x;this.gz=z;for(const m of this.grow.children)m.userData.pick(x,z,cam.x,cam.z,...m.userData.lod)}}
  const f=this.fear.value;let k=0;if(v&&v.p.y<16){f.x=v.p.x;f.y=v.p.z;k=1-v.p.y/16}f.w+=(k-f.w)*(1-Math.exp(-3*Math.max(dt,0)))}
 dispose(){this.bed?.dispose()}
}
