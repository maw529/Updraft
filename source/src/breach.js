// The water a whale throws about. Four things together: sheets that are flung up round it and tear into fingers, clumps of white water,
// thousands of drops drawn as short streaks, and mist that hangs and drifts. The sea itself (src/gfx.js) gets the rings, the foam that
// stays behind and the pale shape under the surface, through the shared uniforms uSp, uSq, uWhA, uWhB.
import * as THREE from 'three';
import {U,SKY_GLSL} from './gfx.js';
import {TAU,clamp,lerp,rng,ss} from './util.js';
import {Night} from './night.js';
import {OUT,SLAM,BLOWS} from './whale.js';
const V=THREE.Vector3,R=Math.random,X=s=>(R()-.5)*2*s;
// for the sea shader: p a place on the water, V the eye, N the wave's own direction
export const WHALE_GLSL=`
uniform vec4 uSp[3],uSq[3],uWhA[7],uWhB[7];uniform float uWhK,uWhW[7];uniform vec3 uSpC;
float splAt(vec2 p,int i,out vec2 dir){vec2 d=p-uSp[i].xy;d-=uSq[i].xy*clamp(dot(d,uSq[i].xy),-uSq[i].z,uSq[i].z);float r=length(d);dir=d/max(r,.01);return r;}
// rings that run out from where it went in: height, then slope
vec3 splRing(vec2 p){vec3 o=vec3(0.);for(int i=0;i<3;i++){float k=uSp[i].w,t=uSp[i].z;vec2 u;float r=splAt(p,i,u);if(k>.01&&r<130.){float f=r-uSq[i].w*.8-5.4*t,g=f<0.?f*.45:f,A=k*.62*exp(-t*.24)*smoothstep(.1,.9,t)*exp(-g*g*.030)/(1.+r*.030),c=k*exp(-r*r/(uSq[i].w*uSq[i].w*1.6))*(.75*sin(min(t,3.)*2.3)*exp(-t*1.1));o.x+=A*cos(f*.70)-c;o.yz+=u*(-A*.70*sin(f*.70)+c*r*1.2/(uSq[i].w*uSq[i].w));}}return o;}
// white water left behind: solid at first, then lace, then gone
float splFoam(vec2 p,float n,float n2){float o=0.;for(int i=0;i<3;i++){float k=uSp[i].w,t=uSp[i].z;vec2 u;float r=splAt(p,i,u);if(k>.01&&r<70.){float G=uSq[i].w*(1.+1.05*(1.-exp(-t*.50)))+.10*t;o=max(o,k*(1.-smoothstep(.10,1.22,r/G+(n-.5)*.9+(n2-.5)*.35))*(.62+.36*n2)*mix(1.,.30+.30*n2,smoothstep(1.2,9.,t))*(1.-smoothstep(12.,25.,t)));}}return clamp(o,0.,.92);}
float splMilk(vec2 p){float o=0.;for(int i=0;i<3;i++){float k=uSp[i].w,t=uSp[i].z;vec2 u;float r=splAt(p,i,u);if(k>.01&&r<70.)o=max(o,k*(1.-smoothstep(.3,1.45,r/(uSq[i].w*(1.+1.2*(1.-exp(-t*.45)))+.12*t)))*smoothstep(0.,.5,t)*(1.-smoothstep(5.,26.,t)));}return clamp(o,0.,1.);}
`;
const LIT=`uniform float uCShadow;uniform sampler2D uDetail,uFoamT;vec3 wSun(){vec3 c=uSunCol*(max(uSun.y,.08)*.55+.3)*.33;return mix(c,vec3(dot(c,vec3(.3,.55,.15))),.35);}vec3 wAmb(){return uHor*.40+uZen*.10;}`;
const OVER={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor};
// ------------------------------------------------------------------ drops, clumps, mist. Thrown once, then the graphics card does the rest
// kind 0 a drop or string of water, 1 a clump of white water, 2 mist
class Spray{
 constructor(n){this.n=n;this.i=0;this.t=0;this.end=0;const g=this.geo=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(2,2);g.index=q.index;g.setAttribute('position',q.attributes.position);this.A=['aP','aV','aK'].map(k=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(THREE.DynamicDrawUsage);if(k==='aP')for(let i=0;i<n;i++)a.array[i*4+3]=-1e4;g.setAttribute(k,a);return a});g.instanceCount=n;this.lo=n;this.hi=-1;
  this.u={uS:{value:0},uCen:{value:new V()}};this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({...OVER,uniforms:{...U,...this.u},vertexShader:`attribute vec4 aP,aV,aK;uniform float uS;uniform vec2 uWind;varying vec2 v;varying vec4 k;varying vec3 w,ax;varying float sh;`+SKY_GLSL+LIT+`
  void main(){float a=uS-aP.w,kd=aK.z;v=position.xy;k=vec4(0.);w=vec3(0.);ax=vec3(0.,1.,0.);sh=1.;gl_Position=vec4(2.,2.,2.,1.);if(a>=0.&&a<aV.w){float d=kd<.5?.16:kd<1.5?.75:2.3,g=kd<.5?9.8:kd<1.5?8.6:.35,e=exp(-d*a);vec3 p=aP.xyz+aV.xyz*(1.-e)/d,q=aV.xyz*e;float f=(a-(1.-e)/d)/d;p.y-=g*f;q.y-=g*(1.-e)/d;if(kd>1.5)p.xz+=vec2(3.4,1.6)*a*.55;
    float t=a/aV.w,z=mix(aK.x,aK.y,kd<.5?t:sqrt(t)),al=kd<.5?smoothstep(1.,.75,t):1.;al*=smoothstep(-.35,.25,p.y);if(al>.01){k=vec4(kd,t,fract(aK.w),al);w=p;vec4 c=viewMatrix*modelMatrix*vec4(p,1.);vec3 b=mat3(viewMatrix)*q;vec2 u=vec2(0.,1.);float L=1.,W=1.;
     if(kd<.5){float s=length(b.xy);u=s>.01?b.xy/s:u;L=1.+s*.022/max(z,.012);W=max(.50,-c.z*.00070/z);al*=min(1.,.62/W);k.w=min(1.,al);}else if(kd<1.5){float s=length(b.xy);u=s>.01?b.xy/s:u;float tw=(fract(aK.w*7.)-.5)*.9*smoothstep(9.,2.,s);u=normalize(u+vec2(-u.y,u.x)*tw);L=1.10+min(s*.055,.62);W=.88;}else{float r=aK.w*6.283+(fract(aK.w*7.)-.5)*a*1.4;u=vec2(sin(r),cos(r));}
     ax=vec3(u,z);vec2 s=vec2(u.y,-u.x);c.xy+=(s*position.x*W+u*position.y*L)*z;gl_Position=projectionMatrix*c;sh=1.-uCShadow*(1.-cloudSun(p));}}}`,
   fragmentShader:`varying vec2 v;varying vec4 k;varying vec3 w,ax;varying float sh;`+SKY_GLSL+LIT+`
  void main(){float r=length(v),t=k.y,sd=k.z,a=0.;vec3 sl=normalize(mat3(viewMatrix)*uSun),n=vec3(0.,0.,1.);float body=1.;vec3 vd=normalize(w-cameraPosition);float back=pow(max(dot(vd,uSun),0.),4.);
   if(k.x<.5){a=smoothstep(1.,.35,r)*(.70+.30*sd);n=vec3(v.x*.8,v.y*.5,.6);body=1.1;}
   else{vec2 uv=v*(k.x<1.5?vec2(.125,.105):vec2(.075))+vec2(sd*7.31,sd*3.17+(k.x<1.5?t*.05:0.)),dx=vec2(.016,0.);float h=texture2D(uDetail,uv).r,n1=texture2D(uDetail,uv*3.7+.3).g,n2=texture2D(uFoamT,uv*vec2(4.2,3.5)).g,hx=texture2D(uDetail,uv+dx).r,hy=texture2D(uDetail,uv+dx.yx).r;
    if(k.x<1.5){float dn=1.-r*r+(h-.5)*1.5+(n1-.5)*.75+(n2-.45)*.55,th=mix(.28,1.55,sqrt(t)*t+.12*t);a=smoothstep(th,th+.62,dn)*smoothstep(1.,.70,r)*.92;n=normalize(vec3(v*.7-vec2(hx-h,hy-h)*3.2,.75));body=(.64+.42*fract(sd*13.7))*(1.+.75*(h-.45)+.45*(n1-.5))*mix(.86,1.08,smoothstep(.2,5.,w.y));}
    else{float dn=1.-r+(h*.62+n1*.38-.5)*1.9;a=smoothstep(.05,.95,dn)*smoothstep(1.,.45,r)*.24*(1.-t)*(1.-t)*smoothstep(0.,.10,t);n=normalize(vec3(v*.6,.8));body=1.;}
    vec2 s=vec2(ax.y,-ax.x);n=vec3(s*n.x+ax.xy*n.y,n.z);}
   a*=k.w;if(a<.012)discard;float df=clamp(dot(n,sl)*.60+.48,0.,1.),up=.72+.28*dot(n,mat3(viewMatrix)*vec3(0.,1.,0.));vec3 c=(wSun()*(df*1.12+back*.8)*sh+wAmb()*up)*body;c=fogApply(c,w-cameraPosition);gl_FragColor=vec4(c*a,a);}`}));this.m.frustumCulled=false;this.m.renderOrder=3.4;this.m.visible=false}
 add(x,y,z,vx,vy,vz,life,s0,s1,kind){const i=this.i=(this.i+1)%this.n,j=i*4,[P,W,K]=this.A;P.array[j]=x;P.array[j+1]=y;P.array[j+2]=z;P.array[j+3]=this.t;W.array[j]=vx;W.array[j+1]=vy;W.array[j+2]=vz;W.array[j+3]=life;K.array[j]=s0;K.array[j+1]=s1;K.array[j+2]=kind;K.array[j+3]=R();this.lo=Math.min(this.lo,i);this.hi=Math.max(this.hi,i);this.end=Math.max(this.end,this.t+life)}
 step(dt){this.t+=dt;this.u.uS.value=this.t;this.m.visible=this.t<this.end;if(this.hi>=0){for(const a of this.A){/* the renderer clears these once they are sent */if(a.updateRanges.length>12){a.clearUpdateRanges();this.lo=0;this.hi=this.n-1}a.addUpdateRange(this.lo*4,(this.hi-this.lo+1)*4);a.needsUpdate=true}this.lo=this.n;this.hi=-1}}}
// ------------------------------------------------------------------ a sheet of water flung up round a line on the sea, thrown for T seconds
let CG=null;const crownGeo=()=>{if(CG)return CG;const nu=120,nv=16,P=[],I=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(i/nu,j/nv,0);for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;I.push(a,a+1,b,a+1,b+1,b)}const g=CG=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);return g};
class Crown{
 constructor(){this.u={uC:{value:new THREE.Vector4()},uD:{value:new THREE.Vector4()},uE:{value:new THREE.Vector4()},uA:{value:99},uSd:{value:0}};this.m=new THREE.Mesh(crownGeo(),new THREE.ShaderMaterial({...OVER,side:THREE.DoubleSide,uniforms:{...U,...this.u},vertexShader:`uniform vec4 uC,uD,uE;uniform float uA,uSd;varying vec3 w;varying vec4 k;varying float sh;`+SKY_GLSL+LIT+`
  // uC where and which way, uD half length, radius, speed out, speed up, uE how long it is thrown, how much more to the sides, height of the fingers, tilt
  void main(){float al=position.x*6.2832,v=position.y,ca=cos(al),sa=sin(al),T=uE.x,tb=min(uA,T),ta=tb*(1.-v),a=uA-ta;vec2 f=uC.zw,s=vec2(-f.y,f.x);
   vec2 b=f*(ca*uD.y+uD.x*clamp(ca*1.6,-1.,1.))+s*sa*uD.y,n=normalize(f*ca+s*sa);float side=abs(sa),
    fg=texture2D(uDetail,vec2(position.x*2.+uSd,uSd*.7)).r*.55+texture2D(uDetail,vec2(position.x*6.+uSd*3.,uSd*.3)).g*.45,h=1.+uE.z*(smoothstep(.25,.75,fg)-.5)*(.5+.5*v),
    p=mix(1.,uE.y,side)*h*exp(-ta*(1.25/T));
   vec3 q=vec3(uC.x+b.x,0.,uC.y+b.y),vl=vec3(n.x*uD.z,uD.w*(1.+uE.w*sa),n.y*uD.z)*p;q+=vl*a;q.xz+=n*ta*1.6;q.y-=4.6*a*a;w=q;k=vec4(position.x,v,ta*uD.w,a);sh=1.-uCShadow*(1.-cloudSun(q));gl_Position=uA>4.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*modelMatrix*vec4(q,1.);}`,
  fragmentShader:`varying vec3 w;varying vec4 k;varying float sh;uniform float uA,uSd;uniform vec4 uD;`+SKY_GLSL+LIT+`
  void main(){float per=(uD.x*4.+uD.y*6.28)*.058;vec2 uv=vec2(k.x*per+uSd,k.z*.050);float n=texture2D(uFoamT,uv*1.7).r,n2=texture2D(uDetail,uv*1.3).r,n3=texture2D(uFoamT,uv*4.3+.4).g,h=n2*.55+n*.28+n3*.32,th=-.22+k.w*.34+pow(k.y,1.6)*1.05+uA*.17;
   float a=smoothstep(th,th+.42,h)*smoothstep(-.4,.5,w.y)*smoothstep(0.,.10,uA);if(a<.012)discard;
   vec3 X=dFdx(w),Y=dFdy(w),nr=normalize(cross(X,Y)+vec3(1e-6)),vd=normalize(w-cameraPosition);nr*=-sign(dot(nr,vd));nr=normalize(nr+vec3(n-.4,n3-.4,n2-.5)*.7);float df=clamp(dot(nr,uSun)*.5+.5,0.,1.),back=pow(max(dot(vd,uSun),0.),3.);
   vec3 c=(wSun()*(df*1.1+back*.9*(1.-.5*a))*sh+wAmb()*(.70+.30*nr.y))*(.74+.42*h);c=mix(c*vec3(.72,.90,.95),c,smoothstep(.0,.35,h-th));c=fogApply(c,w-cameraPosition);gl_FragColor=vec4(c*a,a);}`}));this.m.frustumCulled=false;this.m.renderOrder=3.3;this.m.visible=false}
 go(x,z,f,len,rad,out,up,T,side,fing,tilt){const u=this.u;u.uC.value.set(x,z,f[0],f[1]);u.uD.value.set(len,rad,out,up);u.uE.value.set(T,side,fing,tilt);u.uA.value=0;u.uSd.value=R()*9}
 step(dt){const u=this.u;u.uA.value=Math.min(99,u.uA.value+dt);this.m.visible=u.uA.value<4}}
const p=new V(),q=new V(),o=new V(),v0=new V();
export class Breach{
 constructor(w,whale){this.w=w;this.a=whale;const g=w.gfx?.q,n=g==='lowest'?1200:g==='low'?2600:g==='medium'?5000:8000;this.k=n/8000;this.sp=new Spray(n);this.cr=[0,1,2,3].map(()=>new Crown());const G=this.G=new THREE.Group();G.add(this.sp.m,...this.cr.map(c=>c.m));G.userData.moves=1;G.name='breach';w.add(G);this.ev=[];this.last=new V();this.em=0;this.sn=[];const r=rng(9),P=whale.m.geometry.attributes.position.count;this.pts=[...Array(240)].map(()=>(r()*P)|0);this.old=null;
  // vertices of the flukes, for the water that pours off them
  const Q=whale.m.geometry.attributes.aQ;this.tail=[];for(let i=0;i<P;i+=7)if(Q.getX(i)===2&&Q.getY(i)>.55)this.tail.push(i)}
 // foam and rings on the sea: 0 the way out, 1 the landing, 2 the tail and the blows
 mark(i,x,z,f,len,rad,k){this.ev[i]={x,z,f,len,rad,k,t:0}}
 sound(k,a,d){this.sn.push([d/340,k,a*Math.pow(clamp(1.15-d/900),1.5)])}
 vert(i,out){const m=this.a.m;out.fromBufferAttribute(m.geometry.attributes.position,i);m.applyBoneTransform(i,out);return out.applyMatrix4(m.matrixWorld)}
 // c: second of the round, was: the one before (null after a jump in time)
 step(t,dt,c,was,P,d){const S=this.sp,A=this.a,g=A.g,near=d<2600,w=this.w;for(const s of this.sn)s[0]-=dt;while(this.sn[0]?.[0]<=0){const [,k,a]=this.sn.shift();if(a>.02)w.ev.push({t:'snd',k,a})}
  for(const e of this.ev)if(e)e.t+=dt;if(was===null){if(this.c!==undefined&&dt>0||t===0){this.ev=[];S.end=0;this.cr.forEach(q=>q.u.uA.value=99)}}this.c=c;
  if(!near||!w.cam){S.m.visible=false;this.cr.forEach(q=>q.m.visible=false);this.sea(false);return}
  const at=x=>was!==null&&was<x&&c>=x,f=[-Math.sin(g.rotation.y),-Math.cos(g.rotation.y)],sd=[-f[1],f[0]],K=this.k,n=(x)=>Math.floor(x*K*dt*60+R());g.updateMatrixWorld(true);const rt=w.root;const loc=u=>u.sub(rt.position);
  const vel=v0.copy(g.position).sub(this.last).divideScalar(Math.max(dt,1e-3));if(vel.length()>40)vel.set(0,0,0);this.last.copy(g.position);
  // the blow: a bushy cloud, thrown from two holes that point slightly apart, falling back as fine rain
  for(const b of BLOWS)if(c>b&&c<b+.75&&was!==null){const k=1-(c-b)/.75;loc(A.at(2,0,1.05,-.78,p));for(let i=n(6)+(R()<.6);i>0;i--){const s=R()<.5?-1:1,u=(8+R()*7)*(.45+.55*k);S.add(p.x+X(.1),Math.max(.3,p.y),p.z+X(.1),sd[0]*s*u*.20+X(1.3)+f[0]*u*.12,u,sd[1]*s*u*.20+X(1.3)+f[1]*u*.12,1.7+R()*1.5,.28,1.5+R()*1.4,2)}for(let i=n(16);i>0;i--)S.add(p.x,Math.max(.3,p.y),p.z,X(1.6),(5+R()*5)*k,X(1.6),1.6,.022,.014,0)}
  if(at(BLOWS[0])||at(BLOWS[1])||at(BLOWS[2]))this.sound('blow',1,d);
  // out of the sea: the water bulges, then bursts round the head, and sheets hang from the body all the way up
  const fx=g.position.x,fz=g.position.z;
  if(at(OUT)){const x=fx+f[0]*3.6,z=fz+f[1]*3.6;this.mark(0,x,z,f,1.5,3.4,1);this.cr[0].go(x,z,f,.9,1.5,2.4,6.4,.6,1.15,.7,0);this.sound('blow',.7,d);Night.now?.splash(x+rt.position.x,z+rt.position.z,3);
   for(let i=0;i<900*K;i++){const a=R()*TAU,u=1+R()*3.4;S.add(x+Math.cos(a)*1.6,.1,z+Math.sin(a)*1.6,Math.cos(a)*u+vel.x*.5,4+R()*7,Math.sin(a)*u+vel.z*.5,1.9,.025+R()*R()*.07,.015,0)}for(let i=0;i<80*K+10;i++){const a=R()*TAU,u=1.5+R()*2.6;S.add(x+Math.cos(a)*1.3,.1,z+Math.sin(a)*1.3,Math.cos(a)*u+vel.x*.5,3+R()*5,Math.sin(a)*u+vel.z*.5,1.1+R()*.5,.7,1.7+R(),1)}}
  // where the body goes through the surface it keeps tearing the water open
  if(c>OUT&&c<SLAM+.2&&was!==null){const sp=Math.sin(P.pitch);if(sp>.2){const s=clamp(P.y/sp,-8,8.5),cp=Math.cos(P.pitch),x=fx-f[0]*s*cp,z=fz-f[1]*s*cp;if(Math.abs(s)<8.4){if(this.ev[0]){this.ev[0].x=lerp(this.ev[0].x,x,.15);this.ev[0].z=lerp(this.ev[0].z,z,.15);this.ev[0].t=Math.min(this.ev[0].t,1.2)}
    for(let i=n(20);i>0;i--){const a=R()*TAU,u=1+R()*2.6;S.add(x+Math.cos(a)*1.9,.05,z+Math.sin(a)*1.9,Math.cos(a)*u,2+R()*5,Math.sin(a)*u,1.4,.022+R()*R()*.06,.015,0)}for(let i=n(2.2);i>0;i--){const a=R()*TAU,u=.8+R()*2;S.add(x+Math.cos(a)*1.9,.1,z+Math.sin(a)*1.9,Math.cos(a)*u,1.5+R()*3,Math.sin(a)*u,.9,.6,1.5+R()*.7,1)}}}
   // and it streams off the skin
   const wet=ss(OUT,OUT+.4,c)*(1-.55*ss(OUT+1.4,SLAM,c));for(let i=n(46*wet);i>0;i--){this.vert(this.pts[R()*this.pts.length|0],p);loc(p);if(p.y<.4)continue;const u=.45+.4*R();S.add(p.x+X(.1),p.y-.1,p.z+X(.1),vel.x*u+X(.7),vel.y*u*.8-R()*1.2,vel.z*u+X(.7),2.2,.020+R()*R()*.075,.014,0)}
   for(let i=n(3*wet);i>0;i--){this.vert(this.pts[R()*this.pts.length|0],p);loc(p);if(p.y<.6)continue;S.add(p.x,p.y-.3,p.z,vel.x*.6+X(.5),vel.y*.5-1,vel.z*.6+X(.5),.7+R()*.6,.25,.9+R()*.8,2)}}
  // the slam. Most of the water goes out to both sides of the body; a second later the hole it made closes and shoots up
  if(at(SLAM)){const x=fx-f[0]*.6,z=fz-f[1]*.6;this.mark(1,x,z,f,7,4.6,1.1);this.slam={x,z,f,t:0};this.cr[1].go(x,z,f,6.4,1.7,5.2,8.0,.55,1.35,.55,.10);this.cr[2].go(x,z,f,5.8,1.2,2.8,9.8,.60,1.25,.6,-.10);this.sound('breach',1,d);Night.now?.splash(x+rt.position.x,z+rt.position.z,8);
   const h1=.75+R()*.5,h2=R()*6,hp=s=>(.62+.50*Math.exp(-Math.pow((s-.25*h1)/.42,2)))*(1+.26*Math.sin(s*7+h2)+.16*Math.sin(s*17+h2*3));const spot=()=>{const s=X(1),e=R()<.82?(R()<.5?-1:1):X(1);return [s*8.2,e]};
   for(let i=0;i<3600*K;i++){const [s,e]=spot(),u=2+R()*R()*12,up=(2.5+Math.sqrt(R())*R()*13)*hp(s);S.add(x+f[0]*s+sd[0]*e*1.7,.1,z+f[1]*s+sd[1]*e*1.7,sd[0]*e*u+f[0]*(s*.3+X(1.6)),up,sd[1]*e*u+f[1]*(s*.3+X(1.6)),2.9,.025+R()*R()*R()*.12,.015,0)}
   for(let i=0;i<190*K+45;i++){const [s,e]=spot(),q=R(),u=.6+q*5,up=(2.4+(1-q*.45)*Math.pow(R(),.65)*14.5)*hp(s),m=1-.3*q;S.add(x+f[0]*s+sd[0]*e*1.5,.1,z+f[1]*s+sd[1]*e*1.5,sd[0]*e*u+f[0]*(s*.25+X(1.2)),up,sd[1]*e*u+f[1]*(s*.25+X(1.2)),1.2+R()*1.1,(.7+R()*.5)*m,(1.8+R()*1.9)*m,1)}
   for(let i=0;i<20*K+4;i++){const [s,e]=spot();S.add(x+f[0]*s+sd[0]*e*3,1+R()*2,z+f[1]*s+sd[1]*e*3,sd[0]*e*6+X(2),6+R()*9,sd[1]*e*6+X(2),4+R()*3.4,1.4,6+R()*4,2)}}
  const L=this.slam;if(L){L.t+=dt;if(L.t>.75&&!L.j){L.j=1;this.cr[3].go(L.x,L.z,L.f,3.4,.8,1.1,7.2,.5,1,.9,0);for(let i=0;i<800*K;i++){const s=X(4);S.add(L.x+L.f[0]*s+X(.8),.1,L.z+L.f[1]*s+X(.8),X(2.2),4+R()*8.5,X(2.2),2.2,.025+R()*R()*.09,.015,0)}for(let i=0;i<60*K+6;i++){const s=X(4);S.add(L.x+L.f[0]*s+X(.8),.1,L.z+L.f[1]*s+X(.8),X(1.8),3+R()*6.5,X(1.8),1.2+R()*.6,.8,2.4+R(),1)}}
   if(L.t<2.6)for(let i=n(16*(1-L.t/2.6));i>0;i--){const a=R()*TAU,u=3+R()*7;S.add(L.x+Math.cos(a)*u+L.f[0]*X(5),.05,L.z+Math.sin(a)*u+L.f[1]*X(5),X(.8),1.4+R()*2.4,X(.8),.7,.03+R()*.03,.015,0)}if(L.t>4)this.slam=null}
  // the dive: water pours off the flukes, and a smooth patch is left where they went under
  if(c>9.2&&c<12.1&&was!==null){A.at(9,0,0,.6,q);const tv=this.tv||(this.tv=new V()),tl=this.tl||(this.tl=q.clone());tv.lerp(o.copy(q).sub(tl).divideScalar(Math.max(dt,1e-3)),.5);tl.copy(q);if(tv.length()>14)tv.set(0,0,0);if(c>9.5)for(let i=n(34);i>0;i--){this.vert(this.tail[R()*this.tail.length|0],p);loc(p);if(p.y<.3)continue;S.add(p.x,p.y-.08,p.z,tv.x*.92+X(.25),Math.min(0,tv.y*.5)-R()*.8,tv.z*.92+X(.25),1.0,.014+R()*R()*.045,.012,0)}}
  if(at(11.75)){this.vert(this.tail[0],p);loc(p);this.mark(2,p.x,p.z,f,.6,2.0,.62)}
  A.own.uDrp.value=clamp(Math.max(c>OUT-.1&&c<20?1-.5*ss(OUT+.8,SLAM,c):0,c>9.6&&c<12.2?.45:0));A.own.uAx.value=Math.abs(Math.sin(P.pitch));
  S.step(dt);this.cr.forEach(q=>q.step(dt));this.sea(w.live&&d<1800)}
 // hand over to the sea shader; only the whale of the island we are on
 sea(on){const w=this.w,U_=U;if(!w.live)return;const r=w.root.position;for(let i=0;i<3;i++){const e=this.ev[i],a=U_.uSp.value[i],b=U_.uSq.value[i];if(e&&e.t<26){a.set(e.x+r.x,e.z+r.z,e.t,e.k);b.set(e.f[0],e.f[1],e.len,e.rad)}else a.w=0}
  U_.uSpC.value.set(this.a.x+r.x,this.a.z+r.z,this.ev.some(e=>e&&e.t<26)?230:0);
  U_.uWhK.value=on&&this.a.g.position.y>-13?1:0;if(!U_.uWhK.value)return;const A=this.a,W=U_.uWhW.value,seg=(i,a,ra,b,rb,wt)=>{U_.uWhA.value[i].set(a.x,a.y,a.z,ra);U_.uWhB.value[i].set(b.x,b.y,b.z,rb);W[i]=wt};
  const flip=Math.cos(A.g.rotation.z)<0;A.at(2,0,-.2,-3.9,p);A.at(2,0,-.1,0,q);seg(0,p,.75,q,1.6,.10);A.at(0,0,-.3,.6,o);seg(1,q,1.6,o,1.75,flip?.55:.06);A.at(6,0,0,0,p);seg(2,o,1.75,p,.72,.03);A.at(9,0,0,0,q);seg(3,p,.72,q,.36,.02);
  [0,1].forEach(i=>{const L=A.F[i],s=i?-1:1;L[0].localToWorld(p.set(0,0,0));L[2].localToWorld(q.set(s*1.7,0,.2));seg(4+i,p,.50,q,.26,.95)});A.at(9,2.4,.1,1.1,p);A.at(9,-2.4,.1,1.1,q);seg(6,p,.42,q,.42,.12)}
}
