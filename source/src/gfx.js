// Rendering core: shared uniforms, sky, terrain, water, clouds, materials, post.
import * as THREE from 'three';
import {clamp,lerp,ss,rng,noise,TAU,D2R,fbm} from './util.js';
import {GRID} from './islands.js';
import {HEAT,jetDetail} from './jet.js';
import {GROUND} from './ground.js';
import {seabed} from './reef.js';
import {finishPass,moodStep,MOOD_U,MOOD_GLSL} from './finish.js';
import {FLASH_GLSL,POOL_GLSL} from './stormlight.js';
import {loadHuman} from './human.js';
import {loadImages,buildArrays,leafAtlas,grassAtlas} from './tex.js';
import {setAtlas} from './flora.js';
import {Sky3,Wisps,Puffs,cloudTop} from './clouds.js';
import {cover,TILE,DN,DR} from './cloudfield.js';
import {GUST_GLSL,JET_GLSL} from './gust.js';
import {bakeRelief,reliefJob} from './relief.js';
import {SEA_GLSL,seaGeometry} from './sea.js';import {WHALE_GLSL} from './breach.js';
import {bakeSun,sunJob,floatHeights,halfHeights,lightTarget,shadeTarget} from './sunbake.js';
import {Weather} from './weather.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {Pass,FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {recipe,view} from './tweaks.js';
import {Mirror} from './mirror.js';
import {Night,lampsStep} from './night.js';
const C=h=>new THREE.Color(h);

// ------------------------------------------------------------------ time of day
export const TOD={
 day:{el:44,az:140,sun:'#ffefd6',si:3.9,zen:'#2660ae',hor:'#b5d0e2',glow:'#ffe9c6',amb:.56,gnd:'#8a8f72',fog:.000135,cloud:'#ffffff',cshade:'#8fa9c8',exp:1.0,night:0},
 morning:{el:20,az:85,sun:'#ffdcae',si:3.8,zen:'#3a70b4',hor:'#e6d6c6',glow:'#ffcf98',amb:.86,gnd:'#8d8270',fog:.00019,cloud:'#fff3e4',cshade:'#9fa6c4',exp:1.02,night:0},
 golden:{el:14,az:262,sun:'#ffc78f',si:4.3,zen:'#3b66a6',hor:'#eec49a',glow:'#ffa45c',amb:1.5,hz:.62,gnd:'#8a6c58',fog:.00018,cloud:'#ffe2c0',cshade:'#97899f',exp:1.05,night:0},
 dusk:{el:4.5,az:280,sun:'#ff9468',si:2.9,zen:'#2a3d70',hor:'#cf9a90',glow:'#ff7a48',amb:1.95,hz:.8,gnd:'#5a4a62',fog:.0002,cloud:'#ffb79a',cshade:'#665f86',exp:1.12,night:.55},
 night:{el:38,az:205,sun:'#a9c4ff',si:1,zen:'#0a1636',hor:'#24406e',glow:'#8fb2ff',amb:.52,gnd:'#1b2440',fog:.00016,cloud:'#5a6d9c',cshade:'#1d2950',exp:1.3,night:1},
 overcast:{el:35,az:180,sun:'#e6ecf5',si:1.8,zen:'#6f8cab',hor:'#cad8e4',glow:'#f4f4f4',amb:1.2,gnd:'#98a0a8',fog:.00026,cloud:'#f2f6fb',cshade:'#96a6ba',exp:1.02,night:0},
};
// everything one hour sets, as plain numbers and colours that can be blended
export function deriveTOD(name){const t=TOD[name],o={el:t.el,az:t.az,si:t.si,amb:t.amb,fog:t.fog,exp:t.exp,night:t.night};for(const k of['sun','zen','hor','glow','cloud','cshade'])o[k]=C(t[k]);
 const y=Math.sin(t.el*D2R),dark=name==='overcast'||name==='night';o.csh=name==='night'?.15:.6;o.soft=name==='overcast'?.6:0;o.cov=name==='overcast'?.4:.53;o.up=C(t.glow).multiply(C('#ffc49a')).multiplyScalar(dark?0:(1-ss(.09,.40,y))*(name==='dusk'?.72:.34));
 o.hs=C(t.hor).lerp(C(t.hz?'#5f86c8':t.zen),(t.hz||.45)*.7);o.hg=C(t.gnd);for(const q of[o.hs,o.hg]){const l=q.r*.25+q.g*.6+q.b*.15;q.lerp(new THREE.Color(l,l,l),t.night>.9?.15:.42)}return o}
export const U={ // shared uniforms
 uTime:{value:0},uDetN:{value:null},uAmb:{value:.6},uSun:{value:new THREE.Vector3(0,1,0)},uSunCol:{value:C('#fff')},uZen:{value:C('#fff')},uHor:{value:C('#fff')},uGlow:{value:C('#fff')},
 uFogD:{value:.0002},uNight:{value:0},uDetail:{value:null},uWaterN:{value:null},uNM:{value:null},uCol:{value:null},uHalf:{value:2048},uAurora:{value:0},uHoles:{value:Array.from({length:24},()=>new THREE.Vector4(0,-9999,0,0))},uLamp:{value:new THREE.Vector4(0,0,0,0)},uRoof:{value:0},uMthA:{value:new THREE.Vector3()},uMthB:{value:new THREE.Vector3()},uLampD:{value:new THREE.Vector3(0,0,-1)},
 uCloudT:{value:C('#fff')},uCloudS:{value:C('#fff')},uWind:{value:new THREE.Vector2(1,0)},uSnow:{value:0},uRock:{value:C('#777')},uCShadow:{value:.35},uSoft:{value:0},uAlb:{value:null},uNor:{value:null},uMean:{value:[...Array(16)].map(()=>new THREE.Vector3(.5,.5,.5))},uTS:{value:null},uRel:{value:null},uTL:{value:new THREE.Vector3(1e9,1e9,1e9)},uRockC:{value:new THREE.Vector4(0,0,0,0)},uHt:{value:null},uRefl:{value:1},uShR:{value:new THREE.Vector4(0,0,0,70)},uRockL:{value:new THREE.Vector2(5,4)},uLod:{value:new THREE.Vector2(70,240)},uHemiS:{value:C('#fff')},uHemiG:{value:C('#888')},uInCave:{value:0},
 uGust:{value:new THREE.Vector4(1,0,0,0)},uMist:{value:new THREE.Vector4(0,30,0,0)},uOver:{value:0},uWet:{value:0},uRain:{value:0},uChop:{value:0},uBow:{value:0},uFlut:{value:new THREE.Vector4(0,.02,0,0)},uCov:{value:.5},uClT:{value:null},uClK:{value:new THREE.Vector2(0,0)},uSea:{value:null},uSeaO:{value:null},uFoamT:{value:null},uCan:{value:null},uUp:{value:C('#000')},uMir:{value:null},uMirM:{value:new THREE.Matrix4()},uMirK:{value:0},uCalm:{value:new THREE.Vector3(0,0,0)},uSwell:{value:.8},uSh:{value:null},uSnowB:{value:0},uMW:{value:null},uMWk:{value:0},uWk:{value:null},uWkO:{value:new THREE.Vector4(0,0,640,0)},uPlk:{value:0},uClr:{value:.13},uBolt:{value:[0,1,2].map(()=>new THREE.Vector4(0,900,0,0))},uFlk:{value:0},uStm:{value:0},uLit:{value:null},uJet:{value:new THREE.Vector4(0,-999,0,0)},uJetX:{value:new THREE.Vector3(.44,0,0)},uJetC:{value:C('#fff')},uOrg:{value:new THREE.Vector2()},
 uSp:{value:[0,1,2].map(()=>new THREE.Vector4())},uSq:{value:[0,1,2].map(()=>new THREE.Vector4(1,0,1,1))},uWhA:{value:Array.from({length:7},()=>new THREE.Vector4(0,-99,0,1))},uWhB:{value:Array.from({length:7},()=>new THREE.Vector4(0,-99,0,1))},uWhW:{value:new Float32Array(7)},uWhK:{value:0},uSpC:{value:new THREE.Vector3()},uStW:{value:new THREE.Vector4(0,0,1960,0)},
};
// stormAt: how far off the storm wall is along rel (level distance) and how much of it is there. stormHides: 1 where something at rel from the eye lies behind it, 0 where nothing is in the way
export const HIDE_GLSL=`vec2 stormAt(vec3 rel){vec2 o=cameraPosition.xz-uStW.xy;float l=max(length(rel.xz),1e-3);vec2 e=rel.xz/l;float d=dot(o,o),R=uStW.z,b=dot(o,e),h=1.,t=0.;if(d<R*R)t=sqrt(max(b*b-d+R*R,0.))-b;else{/* from outside: how close the line of sight comes to the middle, so the hiding thins out with the heaps at the rim */float m=min(b,0.),c=sqrt(max(d-m*m,0.));h=1.-smoothstep(R+170.,R+460.,c);t=max(0.,-b-sqrt(max((R+340.)*(R+340.)-c*c,0.)));}return vec2(t,uStW.w*h*(1.-smoothstep(900.,1380.,cameraPosition.y+t*rel.y/l)));}float stormHides(vec3 rel){vec2 a=stormAt(rel);return a.y*smoothstep(0.,320.,length(rel.xz)-a.x);}`;
// the storm that stands round the Aerie, as the sea sees it. uStW: its middle, its radius, 1 while it is drawn
export const STORM_GLSL=`uniform vec4 uStW;uniform vec3 uUp;
vec3 stormCol(float y){return uCloudS*mix(.50,.95,smoothstep(60.,1250.,y))+uUp*.07;}
vec3 stormBase(vec3 rel){return fogApply(stormCol(0.),rel*.8);}
${HIDE_GLSL}
// what a ray that leaves p sees of the wall
vec3 stormSeen(vec3 c,vec3 p,vec3 r){vec2 o=p.xz-uStW.xy;float l=max(length(r.xz),1e-3);vec2 e=r.xz/l;float R=uStW.z,b=dot(o,e),k=dot(o,o)-R*R,q=b*b-k,s=sqrt(max(q,0.)),t=k<0.?s-b:-b-s,y=t*r.y/l,w=t>0.?uStW.w*(1.-smoothstep(600.,1200.,y))*(k<0.?1.:.85*smoothstep(0.,R*R*.95,q)):0.;return mix(c,fogApply(stormCol(y),r*clamp(t,1.,9000.)*.8),w);}
// spray and rain hang over the water at its foot, so nothing shows where one ends and the other begins
vec3 stormFoot(vec3 c,vec3 p,vec3 rel,float n){float s=abs(distance(p.xz,uStW.xy)-uStW.z),k=1.-smoothstep(30.,1000.,s+(n-.5)*min(s,520.)*1.3);return mix(c,stormBase(rel),k*sqrt(k)*uStW.w);}`;
// Shader functions here keep to one return each: Direct3D (Windows) warns about early ones
export const SKY_GLSL=`
uniform vec3 uSun,uSunCol,uZen,uHor,uGlow;uniform float uNight,uFogD,uTime,uInCave;uniform vec2 uOrg,uClK;uniform vec4 uMist;uniform sampler2D uClT;
// the same clouds that hang in the sky: how much of one lies over q, and how much sun gets past it to a point
float cloudAt(vec2 q){vec2 f=textureLod(uClT,(q+uOrg+uTime*vec2(5.,2.))/${TILE.toFixed(1)},0.).rg;return 1.-smoothstep(-70.,45.,mix(f.r,f.g,uClK.x)*${DR.toFixed(1)}-${DN.toFixed(1)}-uClK.y);}
float cloudSun(vec3 p){return p.y>900.?1.:1.-cloudAt(p.xz+uSun.xz/max(uSun.y,.16)*(760.-p.y));}
vec3 skyBase(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-h*3.4));float s=max(dot(d,uSun),0.);
 float low=1.-smoothstep(0.,.45,h);
 c+=uGlow*(pow(s,5.)*.15*(.35+low)+pow(s,64.)*.3)*(1.-uNight*.75);return c;}
vec3 fogApply(vec3 col,vec3 rel){float dist=length(rel);vec3 d=rel/max(dist,.001);
 // haze lies low: thick in the valleys and over the sea, thin round the summits. It takes the blue out of far light first
 float a0=max(cameraPosition.y,0.)/330.,a1=max(cameraPosition.y+rel.y,0.)/330.,da=a1-a0,e0=exp(-a0),lie=abs(da)<.01?e0:(e0-exp(-a1))/da;
 float tau=pow(dist*uFogD,1.28)*1.55*(.22+.95*lie);
 if(uMist.x>.003){float H=uMist.y,y0=max(cameraPosition.y,0.)/H,y1=max(cameraPosition.y+rel.y,0.)/H,dy=y1-y0,a=exp(-y0),m=abs(dy)<.01?a:(a-exp(-y1))/dy;vec2 q=cameraPosition.xz+rel.xz;
  float n=.5+.5*sin(q.x*.0085+uMist.z*1.7+1.8*sin(q.y*.0063-uMist.z))*sin(q.y*.0107-uMist.z*1.1+1.3*sin(q.x*.0047));tau+=dist*.0062*uMist.x*m*(.3+1.4*n);}
 tau=mix(tau,dist*.012,uInCave);vec3 tr=exp(-tau*mix(vec3(.80,1.,1.26),vec3(1.),uInCave));
 vec3 fc=mix(skyBase(normalize(vec3(d.x,max(d.y*.5,.015),d.z))),vec3(.004,.02,.03),uInCave);return col*tr+fc*(1.-tr);}
`;
// ------------------------------------------------------------------ tileable textures
function pn(x,y,px,py,seed){ // periodic value-gradient noise
 const h=(i,j)=>{i=((i%px)+px)%px;j=((j%py)+py)%py;let n=Math.imul(i*374761393+j*668265263+seed*974711,1274126177);n=(n^(n>>>13));n=Math.imul(n,1103515245);return((n^(n>>>16))>>>0)/4294967296*TAU};
 const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
 const g=(i,j,a,b)=>{const t=h(i,j);return Math.cos(t)*a+Math.sin(t)*b};
 return lerp(lerp(g(X,Y,fx,fy),g(X+1,Y,fx-1,fy),u),lerp(g(X,Y+1,fx,fy-1),g(X+1,Y+1,fx-1,fy-1),u),v)*1.45}
function pf(x,y,f,o,s){let r=0,a=.5;for(let i=0;i<o;i++){r+=a*pn(x*f,y*f,f,f,s+i);f*=2;a*=.5}return r}
function dataTex(S,fn,aniso=8){const d=new Uint8Array(S*S*4);for(let j=0;j<S;j++)for(let i=0;i<S;i++){const o=fn(i/S,j/S),k=(j*S+i)*4;for(let c=0;c<4;c++)d[k+c]=clamp(o[c])*255}
 const t=new THREE.DataTexture(d,S,S);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.needsUpdate=true;return t}
export function makeTextures(){
 const r=rng(5);
 U.uClT.value=cloudTop();U.uDetail.value=dataTex(256,(x,y)=>{const a=pf(x,y,8,5,1),b=pf(x,y,4,4,20),c=1-Math.abs(pf(x,y,6,4,40))*2.4;return [.5+a,.5+b,c,r()]});
 {const D=U.uDetail.value.image.data,S=256,o=5,at=(i,j,c)=>D[((j&255)*S+(i&255))*4+c]/255;U.uDetN.value=dataTex(S,(x,y)=>{const i=Math.round(x*S),j=Math.round(y*S),r=at(i,j,0),b=at(i,j,2);return [.5+(at(i+o,j,0)-r)*.7,.5+(at(i,j+o,0)-r)*.7,.5+(at(i+o,j,2)-b)*.5,.5+(at(i,j+o,2)-b)*.5]})}
 const waves=[];const wr=rng(9);for(let i=0;i<26;i++){const k=1+Math.floor(wr()*wr()*13),l=Math.floor((wr()-.5)*14);waves.push([k,l,wr()*TAU,1/Math.pow(Math.hypot(k,l),1.05)])}
 U.uWaterN.value=dataTex(256,(x,y)=>{let dx=0,dy=0;for(const [k,l,p,a] of waves){const c=Math.cos((x*k+y*l)*TAU+p)*a;dx+=c*k;dy+=c*l}return [.5+dx*.045,.5+dy*.045,1,1]},16);
}
// ------------------------------------------------------------------ materials
const FOGFRAG=`{vec3 wv=transpose(mat3(viewMatrix))*(-vViewPosition);gl_FragColor.rgb=fogApply(gl_FragColor.rgb,wv);}`;
// gRf: how far a point lies under the rock. The sun and the lamps above cannot reach into a cave, and the sky only a little
export function patch(m,{vert='',frag='',vpars='',fpars='',normal='',emis='',light='',key=''}={}){const rock=fpars.includes('uLampD');/* the cave's own walls know their light already */
 if(key.slice(0,4)!=='terr'&&key.slice(0,5)!=='flora')light='{vec3 q0=cameraPosition+transpose(mat3(viewMatrix))*(-vViewPosition);gCl=1.-uCShadow*(1.-cloudSun(q0));'+(rock?'':'if(uRoof>.5){gRf=max(smoothstep(1.5,7.,textureLod(uHt,q0.xz/(uHalf*2.)+.5,0.).r-q0.y),1.-smoothstep(9.,17.,min(distance(q0,uMthA),distance(q0,uMthB))));gCl*=1.-gRf;float am=1.-.6*gRf*(1.-uInCave)*(1.-.6*uNight);reflectedLight.indirectDiffuse*=am;reflectedLight.indirectSpecular*=am;/* what the walls send back of the lamp, and the glow of the cave itself */reflectedLight.indirectDiffuse+=diffuseColor.rgb*gRf*(vec3(.105,.088,.066)*uLamp.w*exp(-distance(q0,uLamp.xyz)*.07)+vec3(.010,.040,.050)*uNight);}')+'reflectedLight.directDiffuse*=gCl;reflectedLight.directSpecular*=gCl;if(uJet.w>.004){vec3 jl=jetL(q0,inverseTransformDirection(normal,viewMatrix));reflectedLight.directDiffuse+=diffuseColor.rgb*jl*(1.-metalnessFactor*.6);}}\n'+light;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;uniform vec2 uWind;\n'+GUST_GLSL+vpars).replace('#include <begin_vertex>','#include <begin_vertex>\n'+vert);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+SKY_GLSL+(key.slice(0,4)==='terr'||key.slice(0,5)==='flora'?'':'uniform float uCShadow,uRoof;uniform vec3 uMthA,uMthB;float gCl=1.,gRf=0.;\n'+(rock?'':'uniform vec4 uLamp;')+(/sampler2D[^;]*\buHt\b/.test(fpars)?'':'uniform sampler2D uHt;')+(/uniform float[^;]*\buHalf\b/.test(fpars)?'':'uniform float uHalf;')+JET_GLSL)+fpars).replace('#include <map_fragment>','#include <map_fragment>\n'+frag)
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+normal).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+emis)
   .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+light).replace('#include <fog_fragment>',FOGFRAG);};
 m.customProgramCacheKey=()=>'p'+key+vert.length+'_'+frag.length+'_'+emis.length;return m}
export const stdMat=(o={},p={})=>patch(new THREE.MeshStandardMaterial({roughness:.75,metalness:0,...o}),p);
// props: vertex color + aFx (x emissive: >0 always, <0 night only; y window facade kind; z sway)
const PROP_V='attribute vec3 aFx;attribute float aMt;varying float vMt;varying vec3 vFx;varying vec2 vFuv;varying vec3 vWp;';
const PROP_F=`precision highp sampler2DArray;uniform sampler2DArray uAlb,uNor;uniform vec3 uMean[16];uniform sampler2D uDetail,uNM,uCol,uLit,uHt;uniform float uHalf,uWet,uSnowB,uOver,uRain;uniform vec3 uCloudT,uCloudS;float gPud=0.;varying float vMt;float gK=0.,gH=.5;vec2 gD=vec2(0.);varying vec3 vFx;varying vec2 vFuv;varying vec3 vWp;float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float gWin=0.,gFr=0.;float gLit=0.,gPap=0.;`+POOL_GLSL;
// how finely people are drawn: 2 every fold, 1 lighter
export const HUMAN={lod:2};
export let propMat,propMatDS,vegMat,sailMat;
function mkProp(side,leaf=false,sail=false,flat=false){const M=patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.02,side}),{key:flat?'flat':leaf?'leaf':sail?'sail':'prop',vpars:(sail?'#define SAIL\nuniform vec4 uFlut;\n':'')+PROP_V,
 vert:`vFx=aFx;vMt=aMt;vFuv=uv;vWp=(modelMatrix*vec4(position,1.)).xyz;${flat?'transformed.y+=clamp((distance(cameraPosition,vWp)-60.)*.004,0.,3.);':''}
 #ifdef USE_INSTANCING
  vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float sw=sin(uTime*1.7+ip.x*.13+ip.z*.17)*.5+sin(uTime*3.1+ip.x*.3+position.y)*.2;transformed.xz+=uWind*(sw+gustAt(ip.xz)*1.5)*aFx.z*.35;
 #endif
 #ifdef SAIL
  {float le=-1.9+.539*abs(position.x)+.0096*position.x*position.x,te=1.0+.069*abs(position.x)+.22*sin(abs(position.x)*.616),c=clamp((position.z-le)/max(te-le,.2),0.,1.),q=c*c;float ph=uFlut.x;transformed.y+=q*(sin(ph-c*5.+abs(position.x)*2.1)+.55*sin(ph*1.73-c*7.+position.x*3.7))*uFlut.y+4.*c*(1.-c)*uFlut.z*.10;}
 #endif`,fpars:PROP_F+(leaf?'\n#define LEAF':'')+(sail?'\n#define SAIL\nfloat sB=0.;':''),
 frag:`
 #if defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)
 diffuseColor.rgb*=vColor.rgb;
 #endif
 if(vFx.z>.1){float nd=length(vViewPosition);if(nd<9.&&h21(gl_FragCoord.xy*.37)>smoothstep(3.,9.,nd))discard;}
#ifdef LEAF
 if(vFx.y<-.5){vec3 dx=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));float e=abs(dot(dx,normalize(vViewPosition)));vec4 L=texture2D(uDetail,vWp.xz*.21+vWp.y*vec2(.17,.13)),L2=texture2D(uDetail,vWp.zy*.47+vWp.x*.2);float n=L.r*.55+L2.r*.45;if(e<.42&&n<.62-e*.55)discard;diffuseColor.rgb*=.5+1.0*smoothstep(.3,.72,n);diffuseColor.rgb*=mix(vec3(.92,1.,1.),vec3(1.1,1.04,.85),L2.g);}
#endif
 // facades: 1 punched windows, 2 curtain wall, 3 castle slits, 4 cottage windows with shutters
 // 5 timber frame with paper screens, 6 tall round-headed church windows
 if(vFx.y>4.5){float nd=max(fwidth(vFuv.x),fwidth(vFuv.y)),nr=1.-smoothstep(.10,.45,nd),px=nd*.8;
  if(vFx.y<5.5){vec2 g=vec2(1.82,3.2),q=vec2(vFuv.x/g.x,(vFuv.y+1.2)/g.y),id=floor(q),f=fract(q)*g;float r=h21(id+floor(vColor.rg*37.)),r2=h21(id+7.7),ex=min(f.x,g.x-f.x);
   float wood=max(max(1.-smoothstep(.07,.085+px,ex),1.-smoothstep(.13,.15+px,f.y)),max(1.-smoothstep(.07,.09+px,abs(f.y-2.2)),smoothstep(3.07-px,3.09,f.y)));bool lo=f.y<2.2;vec3 W=vec3(.105,.062,.038),P=diffuseColor.rgb;float pa=0.;
   if(lo&&r<.58){vec2 c=vec2(fract(f.x/.303),fract((f.y-.62)/.302));float mu=max(1.-smoothstep(.05,.09+px*3.3,min(c.x,1.-c.x)),1.-smoothstep(.05,.09+px*3.3,min(c.y,1.-c.y)));mu=mix(.22,mu,nr);float st=1.-smoothstep(.03,.05+px,abs(f.x-g.x*.5));P=mix(vec3(.70,.66,.55)*(.92+.12*r2),W*1.5,max(mu*.85,st));pa=(1.-max(mu*.85,st))*step(.62,f.y);if(f.y<.62)P=W*(1.5+.35*sin(f.x*41.)*nr);}
   else if(lo&&r<.80){float s=smoothstep(.2,.36,abs(fract(f.x/.115)-.5)*2.);P=mix(vec3(.012),W*1.7,mix(.6,s,nr));}
   P=mix(P,W,wood);diffuseColor.rgb=P*(1.-.30*nr*smoothstep(.34,.0,f.y-1.9)*step(1.9,f.y)*step(f.y,2.14));gWin=pa*.02;gLit=step(.35,r2);gFr=max(wood,lo&&r<.8?1.:0.);gPap=pa*step(.30,r2);}
  else{vec2 g=vec2(4.8,60.);float x=(fract((vFuv.x+.0)/g.x)-.5)*g.x,y=vFuv.y-5.2,hh=4.1,wd=.92;float dA=y<hh?abs(x)-wd:length(vec2(x,y-hh))-wd;float in1=(1.-smoothstep(-px,px,dA))*step(0.,y),sr=(1.-smoothstep(.24,.27+px,dA))*step(-.28,y)*(1.-in1);
   vec2 L=vec2(x*1.1+y*.62,x*1.1-y*.62)*2.3;vec2 lf=abs(fract(L)-.5);float ld=smoothstep(.42,.47,max(lf.x,lf.y))*nr;float mu=max(1.-smoothstep(.05,.07+px,abs(x)),1.-smoothstep(.05,.07+px,abs(y-2.05)));mu=max(mu,1.-smoothstep(.05,.07+px,abs(y-hh)));float r=h21(floor(L)+3.);vec3 G=r<.18?vec3(.10,.17,.30):r<.34?vec3(.24,.07,.05):r<.48?vec3(.26,.19,.05):vec3(.045,.075,.09);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.50,.42),sr);diffuseColor.rgb=mix(diffuseColor.rgb,mix(mix(G,vec3(.03),ld*.8),vec3(.42,.38,.32),mu),in1);gWin=in1*(1.-mu)*.75;gLit=.9;gFr=max(sr,in1*mu);}}
 else if(vFx.y>.5){bool gl=vFx.y>1.5&&vFx.y<2.5,sl=vFx.y>2.5&&vFx.y<3.5,ho=vFx.y>3.5&&vFx.y<4.5;vec2 g=gl?vec2(1.9,3.5):sl?vec2(5.2,6.5):ho?vec2(2.7,5.):vec2(2.3,2.9);vec2 q=ho?vec2((vFuv.x-500.)/g.x+200.5,vFuv.y/g.y):vFuv/g,f=fract(q),id=floor(q);
  float aa=clamp(max(fwidth(q.x),fwidth(q.y))*1.2,.015,1.),far=smoothstep(.1,.34,aa),nr=1.-far;
  vec2 lo=gl?vec2(.06,.12):sl?vec2(.45,.36):ho?vec2(.315,.22):vec2(.26,.3),hi=gl?vec2(.94,.9):sl?vec2(.55,.7):ho?vec2(.685,.5):vec2(.74,.8);
  float w=smoothstep(lo.x-aa,lo.x+aa,f.x)*(1.-smoothstep(hi.x-aa,hi.x+aa,f.x))*smoothstep(lo.y-aa,lo.y+aa,f.y)*(1.-smoothstep(hi.y-aa,hi.y+aa,f.y));w=mix(w,(hi.x-lo.x)*(hi.y-lo.y),smoothstep(.4,1.2,aa));if(vFuv.y<.6||sl&&vFuv.y<g.y*.05)w=0.;
  vec2 em=min(f-lo,hi-f)*g;float ed=min(em.x,em.y),px=aa*g.y;float bar=gl?0.:max(1.-smoothstep(.025,.03+px,abs(f.x-.5)*g.x),1.-smoothstep(.025,.03+px,abs(f.y-mix(lo.y,hi.y,.55))*g.y));float fr=sl?0.:w*nr*max(1.-smoothstep(.06,.07+px,ed),bar);
  float sill=gl||sl?0.:nr*step(lo.x-.05,f.x)*step(f.x,hi.x+.05)*smoothstep(lo.y-(ho?.035:.075)-aa,lo.y-(ho?.03:.065),f.y)*(1.-smoothstep(lo.y-.015,lo.y,f.y))*step(.6,vFuv.y);
  float r=h21(id+floor(vColor.rg*37.)),r2=h21(id+5.3);diffuseColor.rgb*=1.-.3*step(vFuv.y,.6)*(ho||sl?0.:1.);diffuseColor.rgb*=1.-.38*nr*step(lo.x,f.x)*step(f.x,hi.x)*(1.-smoothstep(0.,.05,lo.y-(ho?.035:.075)-f.y))*step(f.y,lo.y-(ho?.035:.075))*(gl||sl?0.:1.);
  if(ho){float sh=nr*smoothstep(0.,.02,f.x-(lo.x-.16))*step(f.x,hi.x+.16)*(1.-step(lo.x-.01,f.x)*step(f.x,hi.x+.01))*step(lo.y,f.y)*step(f.y,hi.y)*step(.6,vFuv.y);float k=h21(floor(vColor.rg*61.));vec3 sc=k<.33?vec3(.06,.2,.2):k<.66?vec3(.08,.16,.07):vec3(.1,.17,.32);diffuseColor.rgb=mix(diffuseColor.rgb,sc*(.7+.5*smoothstep(.2,.6,abs(fract(f.y*g.y*9.)-.5)*2.)),sh);gD.x+=0.;}
  gWin=w*(1.-fr)*(sl?.0:1.);gLit=step(gl?.5+.42*h21(vec2(id.y,3.)):.62,r)*(.3+.9*h21(id+7.));if(sl)gLit=0.;
  vec3 gc=gl?mix(vec3(.05,.1,.15),vec3(.13,.23,.3),r2):mix(vec3(.025,.035,.05),vec3(.1,.11,.12),r2*r2);
  if(!gl&&!sl){float cu=smoothstep(.2,.42,abs(f.x-.5)/(hi.x-lo.x))*step(.35,r2);gc=mix(gc,vec3(.42,.38,.32)*(.75+.25*sin(f.x*g.x*40.)),cu*nr*.75);}else if(gl)gc=mix(gc,vec3(.3,.3,.28),nr*step(.6,r)*smoothstep(lo.y+(hi.y-lo.y)*r2,lo.y+(hi.y-lo.y)*r2+.01,f.y)*.6);
  gc*=1.-.55*nr*smoothstep(.3,.0,(hi.y-f.y)*g.y);diffuseColor.rgb=mix(diffuseColor.rgb,gc,w*.95);diffuseColor.rgb=mix(diffuseColor.rgb,gl?vec3(.16,.18,.2):vec3(.62,.6,.55),fr);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.52,.46),sill);if(gl)diffuseColor.rgb*=1.+.12*(1.-smoothstep(.04,.04+aa,f.y));gFr=max(fr,sill);}
  float mt=floor(vMt+.5);
#ifdef SAIL
 {mt=0.;float X=abs(vFuv.x)/5.1,u=vFuv.y,b=abs(fract(X*11.+.5)-.5)*.4636,aa=fwidth(X)*5.1,pk=1.-smoothstep(.016,.016+aa,b),st=1.-smoothstep(.0012,.0014+aa,abs(b-.014));vec3 g=vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)));diffuseColor.rgb=mix(g,diffuseColor.rgb,.80)*.88;
  vec2 w=vec2(vFuv.x,u*(2.9-2.*X));float cr=texture2D(uDetail,w*.33).b*.6+texture2D(uDetail,w*1.3).r*.4;diffuseColor.rgb*=.90+.16*cr;diffuseColor.rgb*=1.-.10*pk-.28*st;float hem=smoothstep(.975,.98,u);diffuseColor.rgb*=1.-.16*hem-.3*(1.-smoothstep(.0,.0006+fwidth(u),abs(u-.975)));
  float gf=1.-smoothstep(.002,.006,aa);if(gf>0.){vec2 q=abs(fract(w*125.)-.5);diffuseColor.rgb*=1.-.07*gf*smoothstep(.40,.47,max(q.x,q.y));}
  sB=.0018*pk+.0035*cr*(1.-pk);}
#endif
 if(mt>.5){int L=int(mt)-1;bool ash=L==16,wv=L==17;if(ash)L=12;if(wv)L=9;float sc=ash?.15:L==12?.42:L==13?.4:L==14?.34:L==8?.42:L==6?.24:wv?9.5:L==9?3.6:L==7?.16:.3;vec2 q=vFuv*sc;if(L==8)q=q.yx;vec2 dx=dFdx(q),dy=dFdy(q);float K=wv?.5:L==14?.42:ash?.7:L==13?.75:L==12?.95:.85;
   vec3 a=textureGrad(uAlb,vec3(q,float(L)),dx,dy).rgb/uMean[L];vec3 n=textureGrad(uNor,vec3(q,float(L)),dx,dy).rgb;float g=(1.-gWin)*(1.-gFr);K*=g;diffuseColor.rgb*=mix(vec3(1.),mix(vec3(dot(a,vec3(.3,.6,.1))),a,ash?0.:.35),K);gD=(n.rg*2.-1.)*g*(L==14?.7:wv?.45:1.);gH=n.b;gK=mt;
   float w=texture2D(uDetail,vWp.xz*.06+vWp.y*.021).r*.6+texture2D(uDetail,vec2(vWp.x+vWp.z,vWp.y*.16)*.11).g*.4;if(L!=9)diffuseColor.rgb*=.88+.24*w;
   // years of weather: rain streaks and bare patches on plaster and brick, moss and bleaching on tiles
   if(L==14||L==12&&!ash){float sr=texture2D(uDetail,vec2((vWp.x+vWp.z)*.23,vWp.y*.021)).g,pt=texture2D(uDetail,vec2(vWp.x+vWp.z*.8,vWp.y*1.3)*.047).r;diffuseColor.rgb*=1.-.30*smoothstep(.50,.80,sr)*g;float lm=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lm*.8+.10,lm*.8+.092,lm*.8+.078),(.10+.42*smoothstep(.60,.72,pt))*g);}
   else if(L==13){float ms=texture2D(uDetail,vWp.xz*.085+vWp.y*.02).r*.6+texture2D(uDetail,vWp.xz*.31).g*.4;float lm=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,lm*vec3(1.02,1.05,.78),.42*smoothstep(.50,.68,ms));diffuseColor.rgb*=1.-.24*smoothstep(.56,.34,ms);}}
  else if(mt<-.5){gK=mt;
   // -4 skin, -5 hair, -6 leather
   // -9 sprayed panels with seams, rivets and a little oil and dust, -10 carbon fibre
   if(mt<-9.5){vec2 q=vFuv*220.;float aa=clamp(max(fwidth(q.x),fwidth(q.y)),0.,1.),w=step(.5,fract((floor(q.x)+floor(q.y))*.25));diffuseColor.rgb*=mix(.62+.76*w,1.,smoothstep(.3,.9,aa));}
   else if(mt<-8.5){vec2 q=vFuv/vec2(.44,.56),f=abs(fract(q+.5)-.5)*vec2(.44,.56),aw=fwidth(vFuv);float e=min(f.x+step(.25,aw.x)*9.,f.y),aa=max(aw.x,aw.y),ln=(1.-smoothstep(.0011,.0014+aa,e))*(1.-smoothstep(.004,.016,aa));
    vec2 r=f.x<f.y?vec2(f.x-.012,fract(vFuv.y*32.)/32.-.0156):vec2(f.y-.012,fract(vFuv.x*32.)/32.-.0156);float rv=1.-smoothstep(.0017,.0024+aa,length(r));rv*=1.-smoothstep(.0015,.005,aa);
    float n=texture2D(uDetail,vFuv*.9).r*.6+texture2D(uDetail,vFuv*3.7).g*.4,st=texture2D(uDetail,vec2(vFuv.x*3.,vFuv.y*.35)).b;diffuseColor.rgb*=(.90+.18*n)*(1.-.45*ln)*(1.-.22*rv);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.13,.10),.09*smoothstep(.55,.85,st));gH=n;}
   else if(mt<-7.5){float n=texture2D(uDetail,vFuv*4.).r*.6+texture2D(uDetail,vFuv*13.).g*.4;diffuseColor.rgb*=.45+1.0*n;gH=n;}else if(mt<-6.5){if(vFx.x<0.)diffuseColor.rgb=mix(vec3(.035,.048,.060)*(.7+.8*h21(floor(vWp.xz*.4)+floor(vWp.y*.4))),diffuseColor.rgb,uNight);}else if(mt<-5.5){float n=texture2D(uDetail,vFuv*9.).r*.55+texture2D(uDetail,vFuv*31.).g*.45;diffuseColor.rgb*=.74+.48*n;gH=n;}
   else if(mt<-4.5){float n=texture2D(uDetail,vec2(vFuv.x*150.,vFuv.y*2.2)).r*.65+texture2D(uDetail,vec2(vFuv.x*420.,vFuv.y*5.)).g*.35;diffuseColor.rgb*=.5+.95*n;gH=n;}
   else if(mt<-3.5)diffuseColor.rgb*=.965+.07*texture2D(uDetail,vFuv*vec2(120.,20.)).r;}`,normal:`
#ifdef SAIL
 {vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r1=cross(b,normal),r2=cross(normal,a);float d=dot(a,r1);vec3 r=abs(d)*normal-sign(d)*(dFdx(sB)*r1+dFdy(sB)*r2);if(dot(r,r)>1e-24)normal=normalize(r);}
#endif
 if(gK>.5&&dot(gD,gD)>1e-5){vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vFuv),s1=dFdy(vFuv);vec3 Nn=normal,p1=cross(q1,Nn),p0=cross(Nn,q0);vec3 T=p1*s0.x+p0*s1.x,Bt=p1*s0.y+p0*s1.y;float dm=max(dot(T,T),dot(Bt,Bt));if(dm>0.)normal=normalize(Nn+(T*gD.x+Bt*gD.y)*inversesqrt(dm)*.9);}`,
 emis:`
#ifdef SAIL
 roughnessFactor=.46;
#endif
 if(gK<-.5){if(gK>-1.5)roughnessFactor=.34;else if(gK>-2.5){roughnessFactor=.36;metalnessFactor=.92;}else if(gK>-3.5)roughnessFactor=.62;else if(gK>-4.5)roughnessFactor=.5;else if(gK>-5.5){roughnessFactor=.5;}else if(gK>-6.5)roughnessFactor=.70-.24*gH;else if(gK<-9.5)roughnessFactor=.28;else if(gK<-8.5)roughnessFactor=.26+.22*gH;else if(gK<-7.5)roughnessFactor=.97;else{roughnessFactor=.05;metalnessFactor=.35;}}else if(gK>.5)roughnessFactor=.95-.2*gH;roughnessFactor=mix(roughnessFactor,.12,gWin);metalnessFactor=mix(metalnessFactor,.35,gWin);if(uWet>.01&&gK>-3.5){float up=smoothstep(.55,.95,dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)),pd=smoothstep(.515,.60,texture2D(uDetail,vWp.xz*.05).r*.8+texture2D(uDetail,vWp.xz*.19).g*.2);gPud=pd*smoothstep(.985,.999,up)*uWet;roughnessFactor=mix(roughnessFactor,mix(.5,.13,pd*up),uWet*(.35+.5*up));diffuseColor.rgb*=1.-uWet*(.16+.2*up);}
 float em=vFx.x>0.?vFx.x:-vFx.x*uNight;totalEmissiveRadiance+=vColor.rgb*em*2.2+mix(vec3(1.,.55,.22),vec3(.95,.8,.6),clamp(gLit*1.6-.8,0.,1.))*gWin*gLit*uNight*.55+vec3(1.,.60,.27)*gPap*uNight*.42;`,light:`
 vec3 wp=cameraPosition+transpose(mat3(viewMatrix))*(-vViewPosition);
 // under water the red goes first
 if(wp.y<-.15&&uInCave<.5){vec3 k=exp(wp.y*vec3(.26,.055,.04));float cq=min(texture2D(uDetail,wp.xz*.071+uTime*vec2(.012,.007)).b,texture2D(uDetail,wp.zx*.083-uTime*vec2(.009,.011)).b),ca=1.+smoothstep(.35,1.,cq)*2.2*exp(wp.y*.12);reflectedLight.directDiffuse*=k*1.35*ca;reflectedLight.indirectDiffuse*=k*1.35;reflectedLight.directSpecular*=.1;reflectedLight.indirectSpecular*=.1;}
 // lamplight, strongest near the ground it falls on
 if(uNight>.02){vec2 bt=wp.xz/(uHalf*2.)+.5;vec3 lt=textureLod(uLit,bt,0.).rgb;reflectedLight.indirectDiffuse+=diffuseColor.rgb*lt*uNight*1.25*(1.-gRf)*exp(-max(wp.y-max(textureLod(uHt,bt,0.).r,0.),0.)*.13);}
 if(gPud>.02){vec3 rl=transpose(mat3(viewMatrix))*(-vViewPosition);float dd=length(rl);vec4 q=pool(cameraPosition+rl,-rl/max(dd,.01),dd);float k=gPud*clamp(q.a*1.3+.10,0.,1.);reflectedLight.directDiffuse*=1.-k;reflectedLight.indirectDiffuse*=1.-k;reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,q.rgb,k);reflectedLight.directSpecular*=1.-k;}
 // sunlight that comes back up off the ground, in the colour of whatever lies there
 {vec3 wn=inverseTransformDirection(normal,viewMatrix);float dn=.5-.5*wn.y;if(dn>.06){vec2 bt=vWp.xz/(uHalf*2.)+.5;vec3 gc=textureLod(uCol,bt,3.).rgb;gc=mix(vec3(dot(gc,vec3(.3,.6,.1))),gc,1.25)*(1.-.6*uSnowB);reflectedLight.indirectDiffuse+=diffuseColor.rgb*gc*uSunCol*gCl*textureLod(uNM,bt,2.).b*(max(uSun.y,0.)+.10)*dn*.62;}}
#ifdef SAIL
 {vec3 sn=normalize((viewMatrix*vec4(uSun,0.)).xyz);float nl=dot(normal,sn);reflectedLight.directDiffuse+=diffuseColor.rgb*(.35+.65*diffuseColor.rgb)*uSunCol*max(0.,-nl)*.105*step(.0,-nl);}
#endif
 if(gK<-3.5&&gK>-4.5){float wr=clamp(dot(normal,normalize(vViewPosition)),0.,1.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.10,.03,.018)*(1.-wr*.6);reflectedLight.indirectDiffuse*=1.08;}if(gK>.5){float ao=.62+.5*gH;reflectedLight.indirectDiffuse*=ao;reflectedLight.directDiffuse*=.8+.35*gH;}`});return M}
// vertex colour goes in first so window frames and glass keep their own colour
const ownColour=m=>{const o=m.onBeforeCompile;m.onBeforeCompile=s=>{o(s);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','')};return m};
// paint on the ground lifts slightly with distance, so far-off ground never flickers through it
let GM=null;export const groundMat=()=>GM||(GM=ownColour(mkProp(THREE.FrontSide,false,false,true)));
export function initMaterials(){makeTextures();propMat=ownColour(mkProp(THREE.FrontSide));propMatDS=ownColour(mkProp(THREE.DoubleSide));vegMat=ownColour(mkProp(THREE.FrontSide,true));sailMat=ownColour(mkProp(THREE.DoubleSide,false,true));}

// ------------------------------------------------------------------ terrain
// grass in the open is olive, straw and moss rather than paint-box green
function natural(c,n){const [r,g,b]=c,mx=Math.max(r,g,b),w=clamp((g-Math.max(r,b)*.93)/.08)*clamp(((mx-Math.min(r,g,b))/mx-.16)/.16);if(w<=0)return c;const l=r*.3+g*.6+b*.1,k=.5+.5*Math.sin(n*5);return [r+(l*(.86+.16*k)-r)*.62*w,g+(l*(1.02+.02*k)-g)*.62*w,b+(l*(.5+.04*k)-b)*.62*w]}
export function* paintMap(hf,paint,id){ // color texture on canvas
 const def=hf.def,bed=seabed({...def,id},hf),S=1024,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');const im=g.createImageData(S,S),D=im.data;
 for(let j=0;j<S;j++,j%8||(yield))for(let i=0;i<S;i++){const x=(i+.5)/S*def.size-hf.half,z=(j+.5)/S*def.size-hf.half,h=hf.at(x,z),k=(j*S+i)*4;let col;
  if(h<-1)col=h<-18?def.color(-2.5,0,x,z,0):bed.color(h,x,z);else{const n=fbm(x*.008,z*.008,3)*1.6;col=natural(def.color(h,hf.slope(x,z),x,z,n),n)}
  D[k]=clamp(col[0])*255;D[k+1]=clamp(col[1])*255;D[k+2]=clamp(col[2])*255;D[k+3]=255}
 g.putImageData(im,0,0);yield;const c2=document.createElement('canvas');c2.width=c2.height=2048;yield;const g2=c2.getContext('2d');g2.imageSmoothingQuality='high';g2.drawImage(c,0,0,2048,2048);yield;
 g2.setTransform(2048/def.size,0,0,2048/def.size,1024,1024);paint&&paint(g2);
 const t=new THREE.CanvasTexture(c2);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.anisotropy=8;t.canvas2=c2;return t}
const CH=64,NC=GRID/CH;let IDX=null;
function chunkIdx(){if(IDX)return IDX;IDX=[1,2,4,8].map(s=>{const a=[],w=CH+1,sk=w*w;const v=(i,j)=>j*w+i;for(let j=0;j<CH;j+=s)for(let i=0;i<CH;i+=s){const p=v(i,j),q=v(i+s,j),r=v(i,j+s),t=v(i+s,j+s);a.push(p,r,q,q,r,t)}
  const e=(side,k)=>sk+side*w+k;for(let k=0;k<CH;k+=s){let p,q;p=v(k,0);q=v(k+s,0);a.push(p,q,e(0,k),q,e(0,k+s),e(0,k));p=v(k,CH);q=v(k+s,CH);a.push(p,e(1,k),q,q,e(1,k),e(1,k+s));p=v(0,k);q=v(0,k+s);a.push(p,e(2,k),q,q,e(2,k),e(2,k+s));p=v(CH,k);q=v(CH,k+s);a.push(p,q,e(3,k),q,e(3,k+s),e(3,k))}
  return new THREE.BufferAttribute(new Uint16Array(a),1)});return IDX}
export class Terrain{
 constructor(hf){this.hf=hf;this.group=new THREE.Group();this.chunks=[]}
 *make(){const hf=this.hf,idx=chunkIdx(),w=CH+1;
 const mk=low=>{const m=patch(new THREE.MeshLambertMaterial(),{key:'terr'+low,...GROUND});m.defines={...m.defines,...(low?{LOWQ:1}:{}),...(low>1?{MINQ:1}:{}),...(hf.def.tunnel?{HOLES:1}:{})};return m};this.mats=[mk(0),mk(1),mk(2)];this.mat=this.mats[0];
  this.setQ=t=>{const m=this.mats[2-t];if(m!==this.mat){this.mat=m;this.chunks.forEach(c=>c.material=m)}};
  for(let cj=0;cj<NC;cj++)for(let ci=0;ci<NC;ci++){if(ci%4===0)yield;let mx=-1e9;const aM=new Float32Array((w*w+4*w)*3),W=GRID+1,at=(i,j)=>hf.H[Math.min(GRID,Math.max(0,j))*W+Math.min(GRID,Math.max(0,i))];const pos=new Float32Array((w*w+4*w)*3);let o=0;const put=(i,j,dy)=>{const h=hf.H[(cj*CH+j)*(GRID+1)+ci*CH+i];if(h>mx)mx=h;{const X=ci*CH+i,Z=cj*CH+j;for(let l=0;l<3;l++){const s=1<<l;if(X%s||Z%s)continue;const a=(X/s)&1,b=(Z/s)&1;if(a||b)aM[o+l]=(a&&b?(at(X+s,Z-s)+at(X-s,Z+s))/2:a?(at(X-s,Z)+at(X+s,Z))/2:(at(X,Z-s)+at(X,Z+s))/2)-h}}pos[o++]=(ci*CH+i)*hf.cell-hf.half;pos[o++]=h+dy;pos[o++]=(cj*CH+j)*hf.cell-hf.half};
   for(let j=0;j<w;j++)for(let i=0;i<w;i++)put(i,j,0);for(let k=0;k<w;k++)put(k,0,-22);for(let k=0;k<w;k++)put(k,CH,-22);for(let k=0;k<w;k++)put(0,k,-22);for(let k=0;k<w;k++)put(CH,k,-22);
   if(mx<-15)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aM',new THREE.BufferAttribute(aM,3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(pos.length).map((_,i)=>i%3==1||i%3==0&&i>=w*w*3?1:0),3));g.setIndex(idx[0]);g.computeBoundingSphere();g.computeBoundingBox();
   const m=new THREE.Mesh(g,this.mat);m.receiveShadow=true;m.matrixAutoUpdate=false;m.err=[0,0,0];m.tl=new THREE.Vector3();m.onBeforeRender=(r,sc,c,g,mt)=>{U.uTL.value.copy(m.tl);mt.uniformsNeedUpdate=true};m.at=[ci,cj];this.group.add(m);this.chunks.push(m)}
  }
 // where something is built, the ground keeps enough detail that its simplified shape is never visibly off:
 // an error of e metres is only allowed beyond e*K metres
 protect(P,K=420,tol=.25){const hf=this.hf,c=hf.cell,n=GRID+1,H=hf.H,by=new Map(this.chunks.map(m=>[m.at[0]*99+m.at[1],m]));const far=(x,z,s)=>{const u=(x+hf.half)/(c*s),v=(z+hf.half)/(c*s),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,g=(p,q)=>H[Math.min(n-1,q*s)*n+Math.min(n-1,p*s)];return a+b<=1?g(i,j)+(g(i+1,j)-g(i,j))*a+(g(i,j+1)-g(i,j))*b:g(i+1,j+1)+(g(i,j+1)-g(i+1,j+1))*(1-a)+(g(i+1,j)-g(i+1,j+1))*(1-b)};
  for(const [x,z] of P){const m=by.get(Math.floor((x+hf.half)/c/CH)*99+Math.floor((z+hf.half)/c/CH));if(!m)continue;const h=far(x,z,1);for(let l=0;l<3;l++){const e=far(x,z,2<<l)-h,k=(e>0?e:-e*.5)-tol;if(k>0)m.err[l]=Math.max(m.err[l],Math.min(k*K,5200))}}}
 update(cam,q){const idx=chunkIdx(),s=this.hf.cell*CH;for(const m of this.chunks){const D=m.geometry.boundingBox.distanceToPoint(cam),d=D/(s*q),e=m.err,t=m.tl;t.x=Math.max(.7*s*q,e[0]);t.y=Math.max(2*s*q,e[1],t.x*1.3);t.z=Math.max(4.4*s*q,e[2],t.y*1.3);const l=D<t.x?0:D<t.y?1:D<t.z?2:3;if(m.lod!==l){m.lod=l;m.geometry.setIndex(idx[l])}m.renderOrder=.1+Math.min(d,99)*.003}}
 dispose(){this.chunks.forEach(c=>c.geometry.dispose());this.mats.forEach(m=>m.dispose())}
}
// ------------------------------------------------------------------ water
let SEAQ='high';
export function makeWater(lake){
 const m=new THREE.Mesh(lake?new THREE.BufferGeometry():seaGeometry(SEAQ),new THREE.ShaderMaterial({transparent:true,side:lake?THREE.FrontSide:THREE.DoubleSide,defines:lake?{LAKE:1}:{},uniforms:{...U,uDeep:{value:C('#0b3d5a')},uShal:{value:C('#3aa7a0')},uLake:{value:0},uStep:{value:.03}},
  vertexShader:`#include <common>\nvarying vec3 vW;varying vec2 vP;varying float vSea;uniform vec2 uOrg;uniform float uTime,uHalf,uStep,uInCave;uniform sampler2D uHt,uDetail,uSeaO;`+SEA_GLSL+WHALE_GLSL+`void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xz;vSea=0.;
  #ifndef LAKE
  {float r=length(position.xz);if(r<2600.){vec4 m=seaMap(vP);vec2 off;float ls;vec4 s=swell(vP,m.g,max(1.,r*uStep*1.6),off,ls);w.y+=s.x;w.xz+=off;vSea=s.x;if(distance(vP,uSpC.xy)<uSpC.z)w.y+=splRing(vP).x;
   if(r<420.&&m.r<125.){float dp=-textureLod(uHt,vP/(uHalf*2.)+.5,0.).r;Brk b=breakers(vP,m,dp);float k=1.-smoothstep(190.,420.,r);w.y+=(b.h+swash(vP,m,b.beach))*k;w.xz-=(textureLod(uSeaO,vP/(uHalf*2.)+.5,0.).rg*2.-1.)*b.lip*k;}
   w.y=mix(w.y,0.,smoothstep(1800.,2600.,r));vec2 hu=vP/(uHalf*2.)+.5;if(abs(hu.x-.5)<.499&&abs(hu.y-.5)<.499)w.y*=1.-smoothstep(1.,5.,textureLod(uHt,hu,0.).r);}}
  #endif
  vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`#include <common>\nvarying vec3 vW;varying vec2 vP;varying float vSea;uniform sampler2D uNM,uWaterN,uDetail,uCol,uHt,uSeaO,uFoamT,uSh,uMir,uMW,uWk,uLit;uniform vec4 uWkO;uniform float uPlk,uMWk,uOver,uClr;uniform mat4 uMirM;uniform float uMirK;uniform float uHalf,uLake,uAmb,uRefl,uRain,uChop,uCShadow;uniform vec3 uDeep,uShal,uHemiS,uCloudT,uCloudS,uLampD;uniform vec4 uHoles[24],uLamp;`+JET_GLSL+SKY_GLSL+GUST_GLSL+SEA_GLSL+WHALE_GLSL+STORM_GLSL+`
  // rings where raindrops land
  vec2 drip(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float h=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453),t=fract(uTime*1.25+h*7.),q=floor(uTime*1.25+h*7.);vec2 o=(fract(vec2(h*37.+q*.37,h*91.+q*.61))-.5)*.5,d=f-o;float l=length(d)+1e-4,w=l-t*.42;return d/l*sin(w*42.)*(1.-smoothstep(.02,.075,abs(w)))*(1.-t);}

  // hills, cliffs and forests mirrored in the water: walk the reflected ray over the height map
  vec4 land(vec3 o,vec3 r){float t=6.;vec4 res=vec4(0.);for(int i=0;i<18;i++){vec3 q=o+r*t;vec2 u=q.xz/(uHalf*2.)+.5;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))break;float h=textureLod(uHt,u,0.).r+3.;if(h>q.y&&h>3.6){vec4 n=textureLod(uNM,u,1.);vec3 N=vec3(n.r*2.-1.,0.,n.g*2.-1.);N.y=sqrt(max(.02,1.-dot(N.xz,N.xz)));vec3 c=textureLod(uCol,u,2.).rgb*mix(.55,1.,smoothstep(.6,.85,N.y));c*=uSunCol*.318*max(dot(N,uSun),0.)*n.b+uHemiS*.8;res=vec4(fogApply(c,q-cameraPosition),smoothstep(0.,16.,h-q.y)*.7);break;}t*=1.32;}return res;}

  vec2 wn(vec2 p,float s,vec2 v){return texture2D(uWaterN,p*s+v*uTime).rg*2.-1.;}
  void main(){
  vec3 rel=vW-cameraPosition;float dist=length(rel);vec3 V=-rel/dist;vec2 p=vP;vec2 tuv=vW.xz/(uHalf*2.)+.5;bool in1=all(greaterThan(tuv,vec2(.001)))&&all(lessThan(tuv,vec2(.999)));
  float depth=46.,cv=0.,cd=1.;
  #ifdef LAKE
   depth=uLake;
  #else
   if(in1){float lh=texture2D(uHt,tuv).r;depth=vW.y-lh;
    // water under the land is water in a cave: still, clear and lit only from the mouths
    if(uHoles[0].w>0.){bool nr=min(distance(vW,uHoles[0].xyz),distance(vW,uHoles[10].xyz))<46.;cv=nr?smoothstep(-1.6,0.,lh):smoothstep(1.5,5.,lh);cd=mix(1.,exp(-max(0.,min(distance(vW,uHoles[0].xyz),distance(vW,uHoles[10].xyz))-14.)/26.),cv);cd=max(cd,cv*.8*exp(-distance(vW.xz,uHoles[20].xz)/9.));depth=mix(depth,2.6,cv);}}
  #endif
  float fade=1./(1.+dist*.0016),A=0.,lost=0.,crest=0.;vec2 sl=vec2(0.),off,sd=vec2(1.,0.);Brk b=Brk(0.,0.,0.,0.,0.,0.);vec4 m=vec4(900.,0.,0.,0.);float od=1.;
  #ifndef LAKE
  if(cv<.5){m=seaMap(p);A=m.g;vec4 s=swell(p,A,dist*.0011/max(V.y,.05),off,lost);sl=s.yz;crest=s.w;if(in1&&m.r<125.){vec4 so=texture2D(uSeaO,tuv);sd=so.rg*2.-1.;sd/=max(length(sd),.2);b=breakers(p,m,-texture2D(uHt,p/(uHalf*2.)+.5).r);float far=1.-smoothstep(500.,1500.,dist);sl+=sd*b.sl*far;}if(in1)od=texture2D(uSeaO,tuv).b;if(distance(p,uSpC.xy)<uSpC.z)sl+=splRing(p).yz;}
  #endif
  mat2 r1=mat2(.829,.559,-.559,.829),r2=mat2(.391,-.920,.920,.391);vec2 n=(wn(r1*p,.045,vec2(.018,.011))*r1)*.5+(wn(r2*p,.0197,vec2(-.012,.009))*r2)*.6+(wn(r2*r1*p,.0043,vec2(.0021,-.0017))*(r2*r1))*.75;n+=wn(p,.16,vec2(-.03,.05))*.55*exp(-dist*.012)+wn(r1*p,.43,vec2(.05,.07))*r1*.38*exp(-dist*.045);
  float gs=gustAt(p);n*=1.+.9*uChop+.9*gs;if(gs>.01)n+=wn(p,.085,vec2(-.05,.07))*.55*gs*exp(-dist*.0035);
  if(uRain>.01&&dist<130.){float k=uRain*(1.-smoothstep(40.,130.,dist));n+=(drip(p*.9)+drip(p*1.7+3.7)*.8)*2.4*k;}
  float rip=mix(uLake>.5?.34:.25,.07,cv);vec3 N=normalize(vec3(-n.x*rip*fade-sl.x,1.,-n.y*rip*fade-sl.y));
  if(dot(N,V)<.02)N=normalize(N+V*(.04-dot(N,V)));
  float ndv=max(dot(N,V),0.),F=.02+.98*pow(1.-ndv,5.);F=mix(F,F*.72,smoothstep(100.,3000.,dist))*(1.-min(.45,lost*9.));
  float cl=cloudSun(vW),hill=in1?smoothstep(-5.,12.,vW.y-texture2D(uSh,tuv).r):1.,sh=(1.-uCShadow*(1.-cl))*mix(.25,1.,hill);
  vec3 R=reflect(-V,N);R.y=abs(R.y);R=normalize(vec3(R.x,R.y+lost*2.2,R.z));vec3 refl=skyBase(R);
  if(uNight>.4){vec3 w=texture2D(uMW,R.xz/(1.+R.y)*.5+.5).rgb;refl+=w*w*uMWk*uNight*(1.-uOver)*smoothstep(.0,.3,R.y)*.34;}
  if(uRefl>.5&&R.y>.03){float q=cloudAt(vW.xz+R.xz/R.y*700.);refl=mix(refl,mix(uCloudS,uCloudT,.45)*.92,q*.62*smoothstep(.03,.2,R.y));}
  if(uLake<.5&&uStW.w>.01)refl=stormSeen(refl,vW,R);
  if(uLake<.5&&uMirK>.5){vec4 q=uMirM*vec4(vW.x,0.,vW.z,1.);vec2 mv=q.xy/q.w+vec2(N.x*viewMatrix[0][0]+N.z*viewMatrix[2][0],abs(N.x*viewMatrix[0][2]+N.z*viewMatrix[2][2])*.9)*vec2(.55,.55)*(.25+.75*smoothstep(0.,60.,dist))*exp(-dist*.0006);vec4 mr=texture2D(uMir,clamp(mv,.002,.998));mr.a=clamp(mr.a,0.,1.)*(1.-smoothstep(.94,1.,max(abs(mv.x*2.-1.),abs(mv.y*2.-1.))));refl=mix(refl,mr.rgb,mr.a);}
  else if(uLake<.5&&F>.05&&uRefl>.5){vec3 R2=normalize(vec3(R.x,max(R.y,.012),R.z));vec4 ld=land(vW,R2);refl=mix(refl,ld.rgb,ld.a);}
  float sunl=max(uSun.y,.08)*.55+.3;vec3 lc=(uSunCol*sunl*.36*sh+uHor*.22);
  float path=depth*(.45+.55/max(V.y,.22));vec3 body=mix(uShal,uDeep,1.-exp(-depth*.115));body+=uShal*.14*max(0.,n.x+n.y)*exp(-depth*.03);body*=lc*mix(1.15,1.,uNight);body*=1.-.34*gs;
  // a whale below: its shape by the ray that goes on into the water, paler where it is white, greener the deeper it is
  float whf=0.;
  #ifndef LAKE
  if(distance(p,uSpC.xy)<uSpC.z){float mk=splMilk(p);body=mix(body,mix(uShal,vec3(.42,.80,.80),.45)*(uSunCol*sunl*.30*sh+uHor*.22),mk*.62);}
  if(uWhK>.5&&distance(vW.xz,uWhB[1].xz)<30.){vec3 rd=refract(-V,N,.75);float ds=texture2D(uDetail,p*.09+uTime*.02).r-.5;for(int i=0;i<7;i++){vec3 w0=vW-uWhA[i].xyz,ab=uWhB[i].xyz-uWhA[i].xyz;float bb=dot(rd,ab),cc=dot(ab,ab),d0=dot(rd,w0),e0=dot(ab,w0),t0=clamp((e0-bb*d0)/max(cc-bb*bb,.01),0.,1.),s0=max(bb*t0-d0,0.),t1=clamp((e0+bb*s0)/max(cc,.01),0.,1.),r0=mix(uWhA[i].w,uWhB[i].w,t1),l0=length(w0+rd*s0-ab*t1);
    float dp=max(0.,s0*-rd.y),k0=smoothstep(r0*1.25,r0*.55,l0+ds*r0*.5)*exp(-s0*.20);vec3 wc=mix(vec3(.010,.018,.024),vec3(.50,.62,.60),uWhW[i])*exp(-dp*vec3(.30,.07,.055))*(uSunCol*sunl*.33*sh+uHor*.30);body=mix(body,wc,k0);
    // it breaks the surface here
    float t2=clamp(e0/max(cc,.01),0.,1.);whf=max(whf,smoothstep(1.3,.05,abs(length(w0-ab*t2)-mix(uWhA[i].w,uWhB[i].w,t2)+.1)+ds*.9));}}
  #endif
  // light coming through the thin tops of the waves
  float thru=pow(max(dot(-V,normalize(vec3(uSun.x,.12,uSun.z))),0.),3.);body+=uShal*vec3(.75,1.1,.85)*uSunCol*sh*(max(crest,0.)*(.30+1.3*thru)*.5+b.fc*(.05+.24*thru)+max(b.h,0.)*.05);
  body*=mix(1.,cd*cd,cv);refl*=mix(1.,cd*cd*.7,cv);
  if(cv>.01){float ck=cv*(1.-smoothstep(.02,.3,cd))*mix(.25,1.,max(uInCave,uNight))*(1.3+uNight);refl+=vec3(.004,.030,.040)*ck;float sp=texture2D(uDetail,p*.021+uTime*.003).r*texture2D(uDetail,p*.057-uTime*.004).g;body+=vec3(.002,.075,.085)*ck*smoothstep(.12,.42,sp);vec3 LL=uLamp.xyz-vW;float lq=length(LL);LL/=max(lq,.01);float cn=uLamp.w*(1.4+1.4*uNight)*cv*(.2+1.6*smoothstep(.5,.95,dot(-LL,uLampD)))/(1.+lq*lq*.003);body+=vec3(.05,.10,.085)*cn;refl+=vec3(1.,.86,.66)*cn*pow(max(0.,dot(reflect(-V,N),LL)),60.)*.7;}
  float gl=max(dot(R,uSun),0.),wide=clamp(lost*40.+smoothstep(60.,1600.,dist)*.6,0.,1.);vec3 spec=uSunCol*(pow(gl,mix(640.,150.,wide))*mix(5.2,1.1,wide)+pow(gl,mix(90.,40.,wide))*.08)*(1.-cv)*sh*sh;
  refl*=1.-.3*gs;vec3 c=mix(body,refl,F)+spec;
  float alpha=1.-exp(-(path+.03)*mix(uClr+.10*uChop,.11,cv));alpha=mix(alpha,1.,max(F,smoothstep(6.5,14.5,depth)*(1.-cv)));/* the seabed is only drawn down to 15 m */alpha=max(alpha,b.fc*.75);
  vec3 lamp=vec3(0.);if(uJet.w>.004)c+=jetL(vW,N)*(uShal*.22+.05);if(uNight>.02&&in1){lamp=texture2D(uLit,tuv).rgb*uNight;c+=lamp*(uShal*.10+.035);}
  #ifdef LAKE
   alpha=max(alpha,.3);
  #else
  {vec2 dr=uTime*vec2(.10,.05);vec4 f1=texture2D(uFoamT,(p-dr)*.045),f2=texture2D(uFoamT,(p+dr*1.3)*.13+.37);float ns=texture2D(uDetail,p*.013+uTime*.004).r,fine=mix(f1.r*.62+f2.g*.5,.42,smoothstep(150.,700.,dist));
   float rough=1.-b.beach,surf=0.;
   // the edge of the sheet on the sand, what it leaves behind, and the white water of the breakers
   if(m.r<125.&&cv<.3){surf=b.fm*1.15+b.beach*(1.-smoothstep(6.,52.,m.r))*(.12+.40*ns)+b.beach*(1.-smoothstep(.02,.10,depth))*.75;
    // against rock and quays it heaves instead
    float he=.5+.5*sin(uTime*.95+ns*9.+p.x*.03);surf+=rough*m.b*(1.-smoothstep(0.,4.5+4.*he+5.*ns,m.r))*(.55+.35*he);}
   {float o=od*25.-5.,he=.5+.5*sin(uTime*1.1+p.x*.09+p.y*.07);surf+=(1.-smoothstep(-1.,3.2+3.4*he+2.*ns,o))*(.62+.45*A)*(.7+.3*he);}
   // white caps where wind and swell pinch a crest
   float cap=smoothstep(.10,.24,crest*(.55+.9*ns)*(.5+.9*uChop+.3*gs)+.022*uChop+.008*gs)*(.35+.45*uChop+.22*gs)*smoothstep(3.,10.,depth);
   {vec2 wp=mat2(uGust.x,-uGust.y,uGust.y,uGust.x)*p;float w1=texture2D(uDetail,wp*vec2(.047,.019)+uTime*vec2(-.05,.004)).r,w2=texture2D(uDetail,p*.13-uTime*.02).g,w3=texture2D(uDetail,p*.0043+uTime*.002).g;cap+=smoothstep(.655,.77,w1*.56+w2*.40+.045*uChop+.10*(w3-.5)+.015*gs)*(.05+.46*uChop+.18*gs)*smoothstep(6.,16.,depth);
    // long threads of foam drawn out down the wind
    float l1=texture2D(uDetail,wp*vec2(.0041,.083)+vec2(uTime*-.004,0.)).r,l2=texture2D(uDetail,wp*vec2(.011,.21)+.4).g;cap+=smoothstep(.58,.76,l1*.6+l2*.42)*max(uChop-.25,0.)*.30*smoothstep(8.,20.,depth);}cap=min(cap,.40+.26*uChop+.2*fine);
   surf+=whf*.62;if(distance(p,uSpC.xy)<uSpC.z)surf=max(surf,splFoam(p,texture2D(uDetail,p*.027).r,texture2D(uDetail,p*.081+.3).g));
   surf=clamp(surf+cap*(1.-.8*smoothstep(.15,.6,uChop)),0.,1.15)*(1.-cv);float foam=smoothstep(1.-surf,1.32-surf,fine+.10)*clamp(surf*1.6,0.,1.),churn=f2.g*.55+f1.g*.45;foam=max(foam,smoothstep(.62,1.05,surf+churn*.35-.17)*(.62+.38*churn))*(1.-cv);{float lace=f2.g*.50+f1.g*.30+f2.r*.30;foam=max(foam,smoothstep(.15,.6,uChop)*cap*(.20+1.25*smoothstep(.22,.80,lace))*(1.-cv));}foam=mix(foam,min(foam,.30+.45*b.fm+.10*surf),smoothstep(160.,900.,dist)*min(1.,uChop*1.4));
   // froth is lumpy: lit from the sun's side
   vec2 fs=vec2(texture2D(uFoamT,(p+dr*1.3+uSun.xz*.35)*.13+.37).g-f2.g,texture2D(uFoamT,(p-dr+uSun.xz*.9)*.045).g-f1.g);float lump=clamp(1.-(fs.x*.75+fs.y*.7)*(1.-smoothstep(80.,400.,dist)),.45,1.4);
   vec3 fcol=(uSunCol*sunl*.31*sh*lump*(.78+.3*clamp(dot(N,uSun)+.25,0.,1.))+uHor*.33)*(.72+.34*churn);fcol+=lamp*.5;c=mix(c,fcol,foam*.95);alpha=max(alpha,foam*.96);
   // sea sparkle: plankton that lights up blue where the water is stirred, in breakers and in the wake of whatever passes
   if(uPlk>.01&&cv<.3){vec2 q=abs(p-uWkO.xy)/uWkO.z;float win=1.-smoothstep(.40,.49,max(q.x,q.y)),k=win>0.?texture2D(uWk,p/uWkO.z).r*win:0.,pa=smoothstep(.40,.60,texture2D(uDetail,p*.0011+.2).r*.7+texture2D(uDetail,p*.0047).g*.3);
    float s1=texture2D(uDetail,p*.067+n*.05+uTime*.003).g,s2=texture2D(uFoamT,p*.083+n*.04).r,mote=smoothstep(.80,.93,texture2D(uFoamT,p*.21+uTime*vec2(.004,-.003)).r)*(1.-smoothstep(50.,220.,dist)),near=1.-smoothstep(500.,2200.,dist);
    float br=(b.fm*.75+b.fc*.55)*(.18+.95*pa),glow=k*(.34+.95*smoothstep(.34,.68,s1*.7+texture2D(uDetail,p*.21-uTime*.004).r*.3)+.26*smoothstep(.15,.9,s2)*(1.-.6*smoothstep(150.,600.,dist)))+br*(.30+1.2*smoothstep(.42,.64,s1))*near+foam*(.05+.32*pa)*near+mote*(k*1.6+pa*.10);
    c=mix(c,c*.55,clamp(k*.8,0.,.8)*uPlk);c+=mix(vec3(.004,.20,.62),vec3(.10,.95,1.05),clamp(glow*.62,0.,1.))*glow*uPlk*.62;alpha=max(alpha,clamp(glow*uPlk,0.,.9));}
   alpha*=smoothstep(0.,.035,depth);}
  #endif
  c=mix(fogApply(c,rel),c*exp(-dist*.004),cv*(1.-smoothstep(.55,1.,cd)));if(uLake<.5&&uStW.w>.01)c=stormFoot(c,vW,rel,texture2D(uDetail,p*.0011+uTime*.0012).r*.65+texture2D(uDetail,p*.0043-uTime*.002).g*.35);if(!(c.r+c.g+c.b>=0.&&c.r+c.g+c.b<400.))c=uHor;alpha=alpha>=0.?alpha:0.;gl_FragColor=vec4(c,mix(alpha,1.,smoothstep(500.,2500.,dist)));}`}));
 m.frustumCulled=false;m.renderOrder=1;return m}
export function lakeMesh(r,deep='#0e5a78',shal='#39b6b4',d=6){const w=makeWater(true);w.geometry.dispose();w.geometry=new THREE.CircleGeometry(r,48).rotateX(-Math.PI/2);w.material.uniforms={...w.material.uniforms,uDeep:{value:C(deep)},uShal:{value:C(shal)},uLake:{value:d}};w.frustumCulled=true;return w}
// ------------------------------------------------------------------ sky dome
export function makeSky(){
 const m=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:true,depthFunc:THREE.LessEqualDepth,uniforms:{...U,uDisc:{value:1}},
  vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*1000.,1.);gl_Position=p.xyww;}`,
  fragmentShader:`#include <common>\nvarying vec3 vD;uniform sampler2D uDetail,uMW;uniform float uAurora,uDisc,uOver,uBow,uMWk;uniform vec3 uCloudT,uCloudS,uUp;uniform float uStm;`+SKY_GLSL+FLASH_GLSL+`
  void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);float s=max(dot(d,uSun),0.);
  if(d.y>.02){vec2 q=d.xz/(d.y+.12);float a=texture2D(uDetail,q*.045+uTime*.0006).r*.6+texture2D(uDetail,q*vec2(.13,.19)+uTime*.0012).g*.4;float ci=smoothstep(.5,.78,a)*smoothstep(.02,.3,d.y)*.5;c=mix(c,mix(uCloudT,uCloudS,.25)*(.75+.5*pow(s,6.)),ci*(1.-uNight*.6));
   // evening: ripples of high cloud burn from the horizon up
   if(uUp.r>.01){float b=texture2D(uDetail,q*vec2(.09,.31)+uTime*.0007).b*.55+a*.6,rp=smoothstep(.42,.74,b)*smoothstep(.02,.16,d.y);c+=uUp*(rp*.6+ci*.6)*(.08+1.05*pow(.5+.5*dot(normalize(d.xz+1e-4),normalize(uSun.xz)),3.))*(1.-smoothstep(.35,.95,d.y));}}
  if(uNight>.05){// the Milky Way. The sky behind it is darkest away from the moon
   {vec3 w=texture2D(uMW,d.xz/(1.+max(d.y,0.))*.5+.5).rgb;float far=1.-.72*smoothstep(-.1,1.,dot(d,uSun));c*=1.-.30*uMWk*uNight*far*smoothstep(.05,.6,d.y);c+=w*w*uMWk*uNight*uNight*far*smoothstep(.0,.26,d.y)*vec3(.40,.42,.47);}
   if(uAurora>.01&&d.y>.05){float az=atan(d.x,-d.z);vec2 q=vec2(az*2.2,0.);float w=texture2D(uDetail,vec2(az*.35+uTime*.004,.3+uTime*.003)).r;float band=exp(-pow((d.y-.24-w*.34)/.075,2.));float rays=texture2D(uDetail,vec2(az*2.6+w*.4,uTime*.01)).g;float up=smoothstep(-.02,.22,d.y-.24-w*.34);c+=mix(vec3(.1,1.,.55),vec3(.55,.2,1.),clamp(up*1.6,0.,1.))*(band+smoothstep(.2,.0,abs(up-.4))*.25)*(.25+1.4*rays*rays)*uAurora*uNight*smoothstep(1.9,.8,abs(az))*.85;}}
  float disc=smoothstep(.99955,.99972,s);
  // a moon with seas and craters and a soft ring of light; by day the same place holds the sun
  if(uNight>.5&&s>.90){vec3 rt=normalize(cross(vec3(0.,1.,0.),uSun)),up=cross(uSun,rt);vec2 m=vec2(dot(d,rt),dot(d,up))/.0285;float r2=dot(m,m),in1=1.-smoothstep(.90,1.02,r2);
   if(in1>0.){vec2 q=m*(1.+.22*r2);float sea=texture2D(uDetail,q*.075+vec2(.31,.62)).r*.6+texture2D(uDetail,q*.17+vec2(.11,.35)).g*.4,cr=texture2D(uDetail,q*.42+.2).r*.5+texture2D(uDetail,q*.9+.7).g*.5;disc=in1*(1.02-.64*smoothstep(.43,.58,sea)-.34*smoothstep(.42,.66,cr))*(1.-.25*r2*r2)*.27;}else disc=0.;
   c+=(uSunCol*disc*3.1+uSunCol*(exp(-max(sqrt(r2)-1.,0.)*1.1)*.20+pow(s,90.)*.05))*uDisc*(1.-uOver);}
  else c+=uSunCol*disc*mix(9.,2.2,uNight)*uDisc*(1.-uOver);
  if(uOver>.005){vec2 q=d.xz/(max(d.y,0.)+.2);vec2 wq=q+(texture2D(uDetail,q*.034+uTime*.0005).rg-.5)*2.2;float big=texture2D(uDetail,wq*.021+.3).r,mid=texture2D(uDetail,wq*.063+uTime*.0011).r,fin=texture2D(uDetail,wq*.17-uTime*.0008).g,a=big*.45+mid*.42+fin*.25;
   // seen from below: hanging folds, dark where the cloud is thick, paler where light leaks through
   float th=smoothstep(.40,.78,a),fold=abs(mid*2.-1.)*.5+abs(fin*2.-1.)*.25;vec3 oc=mix(uCloudS*mix(.62,.46,uStm),uCloudT*mix(.95,.80,uStm),th)*(1.-uStm*.30*(1.-fold));oc=mix(uHor*mix(1.,1.12,uStm),oc,smoothstep(.0,.3,d.y));
   if(uFlk>.003){vec3 p=cameraPosition+d*min((980.-min(cameraPosition.y,900.))/max(d.y,.03),16000.);oc+=flashAt(p,1150.)*(.10+1.25*(1.-th)*(1.-th)+.5*fold)*smoothstep(.0,.12,d.y);}c=mix(c,oc,uOver*smoothstep(-.02,.1,d.y));}
  if(uBow>.01&&d.y>-.02){float g=acos(clamp(-dot(d,uSun),-1.,1.)),x=(g-.705)/.045;vec3 b=clamp(vec3(1.-abs(x-.86)*2.6,1.-abs(x-.5)*2.6,1.-abs(x-.16)*2.6),0.,1.)+vec3(.35,0.,.4)*clamp(1.-abs(x-.02)*6.,0.,1.);float x2=(g-.89)/.075;vec3 b2=clamp(vec3(1.-abs(x2-.16)*2.6,1.-abs(x2-.5)*2.6,1.-abs(x2-.86)*2.6),0.,1.);c+=(b*.34+b2*.08+.05*(1.-smoothstep(.66,.72,g)))*uBow*dot(uHor,vec3(.33))*smoothstep(-.02,.08,d.y);}
  if(d.y<0.)c=mix(c,uHor*.75,smoothstep(0.,-.2,d.y));
  gl_FragColor=vec4(c,1.);}`}));
 m.frustumCulled=false;m.renderOrder=.8;return m}
// ------------------------------------------------------------------ clouds
// ------------------------------------------------------------------ renderer + post
// Soft backgrounds: with a lens set ({f: distance in focus, k: strength, n: samples}) the scene is drawn with its depth kept,
// then blurred by how far each point is from the focus. Without one it costs nothing.
class LensPass extends Pass{
 constructor(g){super();this.g=g;this.needsSwap=false;this.w=this.h=4;this.q=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},d:{value:null},uF:{value:10},uK:{value:.3},uN:{value:22},uC:{value:new THREE.Vector2()},uP:{value:new THREE.Vector2()}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 v;uniform sampler2D t,d;uniform float uF,uK,uN;uniform vec2 uC,uP;float z(vec2 p){return uC.x*uC.y/(uC.y-texture2D(d,p).r*(uC.y-uC.x));}
  float coc(float q){float e=abs(q-uF);e=max(0.,e-uF*.05);return min(1.,e/q*1.25)*uK*22.;}
  void main(){float z0=z(v),c0=coc(z0);vec3 s=texture2D(t,v).rgb;float n=1.,r=.7,a=0.,m=uK*22.;vec3 o=min(s,vec3(24.));float st=m*m/(2.*uN);for(int i=0;i<96;i++){if(float(i)>=uN)break;a+=2.39996323;r=m*sqrt((float(i)+.5)/uN);vec2 p=v+vec2(cos(a),sin(a))*r*uP;float zz=z(p),c=coc(zz);if(zz>z0)c=min(c,c0*2.);float w=smoothstep(r-1.,r+1.,c);o+=mix(o/n,min(texture2D(t,p).rgb,vec3(24.)),w);n+=1.;}gl_FragColor=vec4(o/n,1.);}`}))}
 setSize(w,h){this.w=w;this.h=h}
 render(R,wb,rb){const L=this.g.lens;if(!L){return}const W=rb.width,H=rb.height;if(!this.rt||this.rt.width!==W||this.rt.height!==H){this.free();this.rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:this.g.Q.ms,depthTexture:new THREE.DepthTexture(W,H,THREE.FloatType)})}
  const c=this.g.cam,u=this.q.material.uniforms;R.setRenderTarget(this.rt);R.clear();this.g.paint();u.t.value=this.rt.texture;u.d.value=this.rt.depthTexture;u.uF.value=L.f;u.uK.value=L.k;u.uN.value=L.n;u.uC.value.set(c.near,c.far);u.uP.value.set(H/W/1000,1/1000);R.setRenderTarget(rb);this.q.render(R)}
 free(){if(this.rt){this.rt.depthTexture?.dispose();this.rt.dispose();this.rt=null}}
 dispose(){this.free();this.q.material.dispose()}
}
// soft contact shading: how closed-in each visible point is, worked out at half size from the depth buffer
const PV='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
class AOPass extends Pass{
 constructor(g){super();this.g=g;this.needsSwap=false;const mk=()=>new THREE.WebGLRenderTarget(4,4,{depthBuffer:false});this.a=mk();this.b=mk();const u=this.u={d:{value:null},uC:{value:new THREE.Vector2()},uT2:{value:new THREE.Vector2()},uP:{value:new THREE.Vector2()}};
  const Z=`varying vec2 v;uniform sampler2D d;uniform vec2 uC,uT2,uP;float z(vec2 p){return uC.x*uC.y/(uC.y-textureLod(d,p,0.).r*(uC.y-uC.x));}vec3 pos(vec2 p){float q=z(p);return vec3((p*2.-1.)*uT2*q,-q);}`;
  this.q1=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:PV,fragmentShader:Z+`
   void main(){vec3 P=pos(v);float D=-P.z;if(D>380.){gl_FragColor=vec4(1.);return;}vec3 l=P-pos(v-vec2(uP.x,0.)),r=pos(v+vec2(uP.x,0.))-P,b=P-pos(v-vec2(0.,uP.y)),t=pos(v+vec2(0.,uP.y))-P;vec3 N=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
    float R=clamp(D*.045,.45,7.),s=R/(D*uT2.y)*.5,a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,o=0.;s=min(s,.16);
    for(int i=0;i<10;i++){a+=2.39996323;float k=sqrt((float(i)+.5)/10.)*s;vec2 q=v+vec2(cos(a)*uT2.y/uT2.x,sin(a))*k;vec3 V=pos(q)-P;float vv=dot(V,V);o+=max(0.,dot(V,N)-.012*D*.2-.02)/(sqrt(vv)+.02)*max(0.,1.-vv/(R*R*1.6));}
    float ao=clamp(1.-o*.2,0.,1.);gl_FragColor=vec4(mix(ao,1.,smoothstep(200.,380.,D)));}`}));
  this.q2=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{...u,t:{value:this.a.texture}},vertexShader:PV,fragmentShader:Z+`uniform sampler2D t;void main(){float c=z(v),s=0.,w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 q=v+vec2(float(i),float(j))*uP;float k=max(0.,1.-abs(z(q)-c)/(c*.03+.1))+.001;s+=texture2D(t,q).r*k;w+=k;}gl_FragColor=vec4(s/w);}`}))}
 setSize(w,h){w=Math.max(2,w>>1);h=Math.max(2,h>>1);this.a.setSize(w,h);this.b.setSize(w,h);this.u.uP.value.set(1/w,1/h)}
 render(R,wb,rb){const g=this.g,G=g.grade.uniforms;if(g.lens||!rb.depthTexture){G.uAOk.value=0;return}const c=g.cam,k=Math.tan(c.fov*Math.PI/360)/c.zoom;this.u.d.value=rb.depthTexture;this.u.uC.value.set(c.near,c.far);this.u.uT2.value.set(k*c.aspect,k);R.setRenderTarget(this.a);this.q1.render(R);R.setRenderTarget(this.b);this.q2.render(R);G.uAO.value=this.b.texture;G.uAOk.value=.85*(1-U.uMist.value.x*.6)}
 dispose(){this.a.dispose();this.b.dispose();this.q1.material.dispose();this.q2.material.dispose()}
}
// sunbeams: walk each line of sight through the haze and ask, step by step, whether the sun reaches it
// past the clouds, the hills and (close by) the trees and buildings that cast real shadows
class RayPass extends Pass{
 constructor(g,n,k){super();this.g=g;this.k=k;this.needsSwap=false;const mk=()=>new THREE.WebGLRenderTarget(4,4,{depthBuffer:false,type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});this.a=mk();this.b=mk();
  const u=this.u={...U,d:{value:null},uC:{value:new THREE.Vector2()},uP:{value:new THREE.Vector2()},uIV:{value:new THREE.Matrix4()},uCP:{value:new THREE.Vector3()},uF:{value:new THREE.Vector3()},uSS:{value:new THREE.Vector4()}};
  const Z=`varying vec2 v;uniform sampler2D d;uniform vec2 uC,uP;float z(vec2 p){return uC.x*uC.y/(uC.y-textureLod(d,p,0.).r*(uC.y-uC.x));}`;
  this.q1=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,defines:{N:n},vertexShader:PV,fragmentShader:Z+`uniform mat4 uIV;uniform vec3 uCP,uF;uniform float uHalf,uCShadow;uniform sampler2D uSh;uniform vec4 uSS;`+(SKY_GLSL+'uniform vec4 uStW;'+HIDE_GLSL).replaceAll('cameraPosition','uCP')+`
   void main(){vec4 a=uIV*vec4(v*2.-1.,1.,1.);vec3 r=normalize(a.xyz/a.w-uCP);float D=min(z(v)/max(dot(r,uF),.1),4200.);/* the storm wall ends the view, whatever is drawn behind it */vec2 sw=stormAt(r);D=mix(D,min(D,sw.x/max(length(r.xz),.05)+160.),sw.y);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float t0=0.,L=0.,A=0.;for(int i=0;i<N;i++){float q=(float(i)+1.)/float(N),t1=D*q*q,t=mix(t0,t1,j),dt=t1-t0;t0=t1;vec3 p=uCP+r*t;float de=exp(-max(p.y,0.)/420.)*exp(-t*uFogD*1.1)*dt;float s=1.-(1.-cloudSun(p))*clamp(uCShadow*1.6,0.,1.);
     vec2 h=p.xz/(uHalf*2.)+.5;if(all(greaterThan(h,vec2(0.)))&&all(lessThan(h,vec2(1.))))s*=smoothstep(-6.,16.,p.y-textureLod(uSh,h,0.).r);
     A+=de;L+=de*s;}
    // light spilling past leaves and rooftops: follow the line from here to the sun and count the open sky on it
    float S=0.,W=0.;if(uSS.z>0.){vec2 e=uSS.xy-v;float g=length(e*vec2(uSS.w,1.));if(g<1.1){for(int i=0;i<N*2;i++){vec2 q=v+e*(float(i)+j)/float(N*2);float w=1.-.6*float(i)/float(N*2);if(all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.))))S+=w*step(.99995,textureLod(d,q,0.).r);W+=w;}S=S/W*exp(-g*3.4)*(1.-smoothstep(.8,1.1,g))*uSS.z;}W=step(.99995,textureLod(d,v,0.).r)*(1.-sw.y);}
    gl_FragColor=vec4(L,A,S,W);}`}));
  this.q2=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{d:u.d,uC:u.uC,uP:u.uP,t:{value:this.a.texture}},vertexShader:PV,fragmentShader:Z+`uniform sampler2D t;void main(){float c=z(v),w=0.;vec4 s=vec4(0.);for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 q=v+vec2(float(i),float(j))*uP;float k=max(0.,1.-abs(z(q)-c)/(c*.10+.5))+.001;s+=texture2D(t,q)*k;w+=k;}gl_FragColor=s/w;}`}))}
 setSize(w,h){w=Math.max(2,Math.round(w*this.k));h=Math.max(2,Math.round(h*this.k));this.a.setSize(w,h);this.b.setSize(w,h);this.u.uP.value.set(1/w,1/h)}
 render(R,wb,rb){const g=this.g,G=g.grade.uniforms,c=g.cam,u=this.u,on=!g.lens&&rb.depthTexture&&U.uInCave.value<.5&&U.uOver.value<.97&&U.uSh.value;G.uRayK.value=0;if(!on)return;
  u.d.value=rb.depthTexture;u.uC.value.set(c.near,c.far);u.uIV.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse);u.uCP.value.copy(c.position);c.getWorldDirection(u.uF.value);{const q=new THREE.Vector3().copy(U.uSun.value).multiplyScalar(5000).add(c.position).project(c);u.uSS.value.set(q.x*.5+.5,q.y*.5+.5,q.z<1&&Math.abs(q.x)<1.7&&Math.abs(q.y)<1.7?1-ss(1,1.7,Math.max(Math.abs(q.x),Math.abs(q.y))):0,c.aspect)}
  R.setRenderTarget(this.a);this.q1.render(R);R.setRenderTarget(this.b);this.q2.render(R);G.uRay.value=this.b.texture;G.uRayK.value=(1-U.uInCave.value*2)*(1-U.uOver.value)*(1-U.uNight.value*.55);G.uIV.value.copy(u.uIV.value);G.uCP.value.copy(c.position)}
 dispose(){this.a.dispose();this.b.dispose();this.q1.material.dispose();this.q2.material.dispose()}
}
class ScenePass extends Pass{
 constructor(g){super();this.g=g;this.needsSwap=false}
 render(R,wb,rb){const a=R.autoClear;R.autoClear=false;R.setRenderTarget(this.renderToScreen?null:rb);R.clear();this.g.paint();R.autoClear=a}
}
const _hz=new THREE.Vector3();
// A shader costs a stutter to build, so none is ever thrown away: the last material that uses one stays, unseen, and
// whatever needs the same shader later finds it ready
function keepPrograms(r){const P=THREE.Material.prototype,off=P.dispose;if(P.kept)return;P.kept=new Set();P.dispose=function(){const L=r.properties.has(this)&&r.properties.get(this).programs;if(L)for(const p of L.values())if(p.usedTimes<2){
  if(this.uniforms){const o={};for(const k in this.uniforms){const u=this.uniforms[k],t=u?.value,n=t?.isDataTexture?t.image?.data?.byteLength||0:0;o[k]=n>1.2e6?{value:null}:u}this.uniforms=o;r.properties.get(this).uniforms=o}
  P.kept.add(this);return}P.kept.delete(this);off.call(this)}}
export class Gfx{
 // the neighbouring region first, seen from where the camera is in its own coordinates, then everything here on top
 paint(){const R=this.r,c=this.cam,n=this.near,ac=R.autoClear;R.autoClear=false;if(n?.ready){const [x,z]=n.off(),k=n.cam;k.copy(c,false);k.position.set(c.position.x-x,c.position.y,c.position.z-z);k.quaternion.copy(c.quaternion);k.updateMatrixWorld();this.alone(n.world,k,x,z)}R.render(this.scene,c);R.autoClear=ac}
 alone(w,cam,x,z,shadow){const R=this.r,S=this.scene,old=this.use(w.env),sh=U.uShR.value.clone(),su=R.shadowMap.autoUpdate,hid=[],M=this.sun.shadow.matrix,m0=M.clone();U.uShR.value.set(0,1e7,0,1);M.multiply(new THREE.Matrix4().makeTranslation(x,0,z));R.shadowMap.autoUpdate=!!shadow;for(const o of S.children)if(o.visible&&!o.isLight&&o!==w.root&&o!==this.sun.target){o.visible=false;hid.push(o)}const v=w.root.visible;w.root.visible=true;lampsStep(w);
  R.render(S,cam);w.root.visible=v;for(const o of hid)o.visible=true;R.shadowMap.autoUpdate=su;M.copy(m0);U.uShR.value.copy(sh);this.use(old)}
 // have the programs for everything under these roots built without drawing any of it. Where the driver can, it does so on
 // other threads, and wait(): true once they are all done
 *compile(roots){const R=this.r,seen=new Set(),L=[],t=()=>{if(!this.dot)this.dotUp();};t();for(const g of roots)g.traverse(o=>{if(!(o.isMesh||o.isPoints||o.isLine||o.isSprite)||!o.material)return;const a=o.geometry?.attributes||{},k=[].concat(o.material).map(m=>m.uuid).join()+[o.isSprite,o.isInstancedMesh,!!o.instanceColor,o.isSkinnedMesh,!!a.color,a.color?.itemSize,!!a.uv,!!a.uv1,!!a.tangent,!!a.normal,o.receiveShadow].join();if(!seen.has(k)){seen.add(k);L.push(o)}});
  for(let i=0;i<L.length;i+=3){const S=L.slice(i,i+3),q=R.getRenderTarget();R.setRenderTarget(this.dot);R.compile({traverse:f=>S.forEach(f),traverseVisible(){}},this.dotCam,this.scene);R.setRenderTarget(q);yield}}
 built(){return this.r.info.programs.every(p=>p.isReady())}
 dotUp(){this.dot=new THREE.WebGLRenderTarget(4,4);this.dotCam=new THREE.PerspectiveCamera(60,1,1,9e3);this.dotCam.position.set(0,2500,0);this.dotCam.lookAt(0,0,0);this.dotCam.updateMatrixWorld()}
 // everything on stage at the start of a flight, seen or not, so that nothing has to be built when it first comes into view
 prime(w){for(const _ of this.compile([this.scene]));if(w&&this.shaded!==w){this.shaded=w;this.dot||this.dotUp();for(const _ of this.shades(w));}const q=this.night?.sm;if(q&&this.primed!==q){this.primed=q;const R=this.r,t=R.getRenderTarget();R.setRenderTarget(this.dot);R.compile(q,this.dotCam);R.setRenderTarget(t)}}
 // Send a big picture to the graphics card a strip at a time, a yield after each: whole maps in one go are what the eye
 // catches as a hitch
 *feed(t){const R=this.r,gl=R.getContext(),I=t.image,d=I?.data,c=typeof HTMLCanvasElement!=='undefined'&&I instanceof HTMLCanvasElement,W=I?.width,H=I?.height,F={[THREE.RedFormat]:[gl.RED,1],[THREE.RGBAFormat]:[gl.RGBA,4]}[t.format],T={[THREE.UnsignedByteType]:gl.UNSIGNED_BYTE,[THREE.HalfFloatType]:gl.HALF_FLOAT,[THREE.FloatType]:gl.FLOAT}[t.type],B=(F?.[1]||4)*(d?.BYTES_PER_ELEMENT||1);
  if(!F||!T||!(c||d&&!t.flipY)||W*H*B<2.6e6||t.mipmaps.length||R.properties.has(t)&&R.properties.get(t).__webglTexture){R.initTexture(t);yield'rest';return}
  t.source.dataReady=false;R.initTexture(t);t.source.dataReady=true;const id=R.properties.get(t).__webglTexture,s=R.state,n=Math.max(16,Math.floor(2.1e6/(W*B)));let g=null;if(c){const q=document.createElement('canvas');q.width=W;q.height=n;g=q.getContext('2d')}
  for(let y=0;y<H;y+=n){yield'rest';if(R.properties.get(t).__webglTexture!==id)return;const k=Math.min(n,H-y);let src=d;if(c){g.globalCompositeOperation='copy';g.drawImage(I,0,y,W,k,0,0,W,k);src=k===n?g.canvas:g.getImageData(0,0,W,k)}
   s.activeTexture(gl.TEXTURE0);s.bindTexture(gl.TEXTURE_2D,id);s.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,t.flipY);s.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha);s.pixelStorei(gl.UNPACK_ALIGNMENT,t.unpackAlignment);
   if(c)gl.texSubImage2D(gl.TEXTURE_2D,0,0,t.flipY?H-y-k:y,F[0],T,src);else gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,W,k,F[0],T,d.subarray(y*W*F[1],(y+k)*W*F[1]))}
  if(t.generateMipmaps){yield'rest';if(R.properties.get(t).__webglTexture!==id)return;s.activeTexture(gl.TEXTURE0);s.bindTexture(gl.TEXTURE_2D,id);gl.generateMipmap(gl.TEXTURE_2D)}yield'rest'}
 // hand a finished island to the graphics card a piece at a time, drawn into one corner pixel, so nothing stutters when it appears
 *warm(w,extra=[]){const R=this.r;for(const k of['uCol','uTS','uCan','uSea','uSeaO','uHt','uHtF']){const t=w.env[k];if(t&&!t.isRenderTargetTexture)yield*this.feed(t)}
  const L=[];w.root.traverse(o=>{if((o.isMesh||o.isPoints||o.isLine)&&o.geometry)L.push(o)});yield*this.compile([w.root,...extra]);for(let k=0;k<600&&!this.built();k++)yield'rest';
  // the first question about a new shader waits for the card to catch up, so many are asked at once
  {const all=R.extensions.has('KHR_parallel_shader_compile')?10:2;if(all<10)for(let k=0;k<40;k++)yield'rest';let n=0;for(const p of R.info.programs)if(!p.asked){p.asked=1;p.getUniforms();p.getAttributes();if(++n%all===0)yield'rest'}yield'rest'}
  // first the things that cast shadows, one of each sort: their shadow programs are built in this step
  yield*this.shades(w);const used=new Set();
  let i=0;while(i<L.length){let n=0;const S=[];let fresh=0;while(i<L.length&&n<60000&&S.length<20&&fresh<3){const o=L[i++];S.push(o);n+=o.geometry.attributes.position?.count||0;for(const m of[].concat(o.material)){if(!used.has(m)){used.add(m);fresh++}for(const k of['map','emissiveMap'])if(m[k]&&m[k].image)R.initTexture(m[k])}}
   yield*this.dab(w,S)}}
 // one of each sort of thing that throws a shadow: their shadow shaders are made here, not when the first one comes near
 *shades(w){const kinds=new Map();w.root.traverse(o=>{if(o.isMesh&&o.geometry&&o.castShadow){const m=[].concat(o.material)[0],k=[!!m.map&&(m.alphaTest>0),m.alphaTest>0,o.isInstancedMesh,m.side,o.customDepthMaterial?.uuid,!!o.geometry.attributes.uv].join();if(!kinds.has(k))kinds.set(k,o)}});for(const o of kinds.values())yield*this.dab(w,[o],true)}
 // draw a few things of an island into one corner pixel
 *dab(w,S,shadow){const R=this.r;
   {const on=new Set(S),was=S.map(o=>o.frustumCulled),hid=[];w.root.traverse(o=>{if((o.isMesh||o.isPoints||o.isLine)&&!on.has(o)&&o.layers.mask){hid.push([o,o.layers.mask]);o.layers.mask=0}});S.forEach(o=>o.frustumCulled=false);const t=R.getRenderTarget();if(!w.root.parent)this.scene.add(w.root);R.setRenderTarget(this.dot);this.alone(w,this.dotCam,0,0,shadow);R.setRenderTarget(t);S.forEach((o,i)=>o.frustumCulled=was[i]);hid.forEach(q=>q[0].layers.mask=q[1]);yield'rest'}}
 // flat clouds for the lighter levels. They belong to the sky, not to an island, and wrap round the camera
 puffs(){return this.puff||(this.puff=(c=>{this.scene.add(c.mesh);return c})(new Puffs()))}
 // gx: gives the player's own choices from the graphics page
 constructor(canvas,quality='high',gx=()=>({})){this.gx=gx;this.canvas=canvas;const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',logarithmicDepthBuffer:false});
  r.debug.checkShaderErrors=typeof DEV!=='undefined'&&DEV;/* asking about errors makes the game wait for the card each time */keepPrograms(r);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.NoToneMapping;r.outputColorSpace=THREE.LinearSRGBColorSpace;r.info.autoReset=false;
  this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(60,1,.35,16000);
  this.sky=makeSky();this.scene.add(this.sky);
  this.sun=new THREE.DirectionalLight('#fff',3);this.sun.castShadow=true;this.scene.add(this.sun,this.sun.target);this.hemi=new THREE.HemisphereLight('#fff','#888',.5);this.scene.add(this.hemi);
  this.pm=new THREE.PMREMGenerator(r);this.envS=new THREE.Scene();this.envSky=makeSky();this.envSky.material.uniforms.uDisc={value:0};this.envS.add(this.envSky);
  this.water=makeWater();this.scene.add(this.water);this.seaG='high';this.sky3=new Sky3(this);this.wisps=new Wisps();this.scene.add(this.wisps.m);this.scene.add(this.sky3.mesh);
  this.night=new Night(this);this.scale=1;this.setQuality(quality);this.wx=new Weather(this);addEventListener('resize',()=>this.resize())}
 setQuality(q){this.q=q;const gx=this.gx();this.moodK=view('mood',gx);const Q=this.Q=recipe(q,gx);this.lo=q==='low'||q==='lowest';if(Q.ms>this.maxMs())Q.ms=this.maxMs();Q.sh=Math.min(Q.sh,this.r.capabilities.maxTextureSize);this.sky3.steps(Q.steps);jetDetail(Q.jet);this.mirror?.dispose();this.mirror=Q.mir?new Mirror(this,Q.mir):null;HUMAN.lod=Q.tex?2:1;U.uRefl.value=Q.sea==='low'||Q.sea==='lowest'?0:1;if(this.seaG!==Q.sea){this.seaG=Q.sea;this.water.geometry.dispose();this.water.geometry=seaGeometry(Q.sea)}this.water.material.uniforms.uStep.value=this.water.geometry.userData.step;U.uLod.value.set(...Q.near);
  this.sun.castShadow=!!Q.sh;this.sun.shadow.mapSize.set(Q.sh||1024,Q.sh||1024);if(this.sun.shadow.map){this.sun.shadow.map.dispose();this.sun.shadow.map=null}this.sun.shadow.bias=-.0004;this.sun.shadow.normalBias=.6;
  if(this.comp){this.comp.renderTarget1.dispose();this.comp.renderTarget2.dispose();this.bloom?.dispose();this.bloom=null;this.grade?.material.dispose()}
  const rt=new THREE.WebGLRenderTarget(4,4,{type:this.r.extensions.has('EXT_color_buffer_float')||this.r.extensions.has('EXT_color_buffer_half_float')?THREE.HalfFloatType:THREE.UnsignedByteType,samples:Q.ms});if(Q.ao||Q.ray)rt.depthTexture=new THREE.DepthTexture(4,4,THREE.FloatType);this.comp=new EffectComposer(this.r,rt);this.rp=new ScenePass(this);this.comp.addPass(this.rp);this.lp?.dispose();this.lp=new LensPass(this);this.comp.addPass(this.lp);this.ao?.dispose();this.ao=Q.ao?new AOPass(this):null;if(this.ao)this.comp.addPass(this.ao);this.rays?.dispose();this.rays=Q.ray?new RayPass(this,...Q.ray):null;if(this.rays)this.comp.addPass(this.rays);
  if(Q.bloom){this.bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.32,.65,1.05);{/* one broken pixel (0/0 at the edge of a triangle) must not light up a tenth of the screen */const h=this.bloom.materialHighPassFilter,k='clamp( texture2D( tDiffuse, vUv ), 0.0, 65504.0 )';if(!h.fragmentShader.includes(k))console.warn('bloom guard not in place');h.fragmentShader=h.fragmentShader.replace(k,'texture2D(tDiffuse,vUv);{float s=texel.r+texel.g+texel.b;if(!(s>=0.&&s<1e5))texel=vec4(0.);texel=clamp(texel,0.,60.);}')}if(q==='medium'){const f=this.bloom.setSize.bind(this.bloom);this.bloom.setSize=(w,h)=>f(w/2,h/2)}this.comp.addPass(this.bloom)}
  this.fin?.material.dispose();this.fin=null;const mo=this.grade?.uniforms;this.grade=new ShaderPass({uniforms:{tDiffuse:{value:null},...MOOD_U(),uExp:{value:1},uVig:{value:.32},uSat:{value:.93},uFade:{value:0},uSpeed:{value:0},uT:U.uTime,uFlash:{value:0},uSunS:{value:new THREE.Vector3()},uAsp:{value:1},uGlowC:U.uGlow,uFrame:{value:0},uDrop:{value:0},uDropT:{value:0},uHz:{value:[new THREE.Vector4(),new THREE.Vector4()]},uHzK:{value:new THREE.Vector2()},uFly:{value:0},uFlyT:{value:0},uLook:{value:0},uEv:{value:1},uBri:{value:view('bri',gx)},uAO:{value:null},uAOk:{value:0},uRay:{value:null},uRayK:{value:0},uIV:{value:new THREE.Matrix4()},uCP:{value:new THREE.Vector3()},uSun:U.uSun,uSunCol:U.uSunCol,uFogD:U.uFogD,uMist:U.uMist,uSnow:U.uSnow},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform float uExp,uVig,uSat,uFade,uSpeed,uT,uFlash,uAsp,uDrop,uDropT,uFly,uFlyT,uLook,uEv,uBri,uAOk;uniform vec4 uHz[2];uniform vec2 uHzK;uniform sampler2D uAO,uRay;uniform float uRayK,uFogD,uSnow;uniform mat4 uIV;uniform vec4 uMist;uniform vec3 uCP,uSun,uSunCol;uniform vec3 uSunS,uGlowC;
   ${MOOD_GLSL}
   vec3 aces(vec3 x){x*=.72;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   // photo mode's looks, applied to the finished colours
   vec3 film(vec3 c){float l=dot(c,vec3(.3,.59,.11));vec2 q=v*vec2(uAsp,1.);float g=h(floor(q*620.)+fract(uT))-.5;
    if(uLook<1.5){c=mix(vec3(.055,.06,.075),vec3(.985,.97,.93),c);c+=vec3(-.012,.008,.03)*(1.-l)+vec3(.035,.012,-.03)*l;c+=g*.05;}
    else if(uLook<2.5){c=pow(c,vec3(.92,1.,1.1))*vec3(1.05,1.,.9);}
    else if(uLook<3.5){c=pow(c,vec3(1.1,1.02,.92))*vec3(.92,1.,1.06);}
    else if(uLook<4.5){c=mix(vec3(l),c,.62);c=mix(vec3(.2,.17,.24),vec3(1.,.985,.97),pow(c,vec3(.85)));}
    else if(uLook<5.5){c=mix(vec3(l),c,1.2);c=mix(vec3(.13,.09,.12),vec3(1.,.95,.8),c)*vec3(1.04,.99,.93);c=mix(c,vec3(.98,.72,.46),.10*smoothstep(.35,1.,length(v-.5)*1.5));c+=g*.03;}
    else{l=clamp((l-.5)*1.18+.5,0.,1.);l=l*l*(3.-2.*l)*.4+l*.6;c=uLook<6.5?vec3(l)+g*.035:mix(vec3(.13,.07,.03),vec3(1.,.93,.79),l)+g*.03;}
    return clamp(c,0.,1.);}
   // raindrops on the lens: small ones that dry, and runners that slide down and leave a trail
   vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
   vec2 beads(vec2 u,float t,float a){vec2 i=floor(u),f=fract(u)-.5;vec3 r=h3(i);vec2 o=vec2(0.);if(r.z<=a){float k=fract(t*.13+r.x*9.),e=smoothstep(0.,.03,k)*(1.-smoothstep(.45,1.,k));vec2 d=f-(r.xy-.5)*.55;d.y*=.86;float R=.13+.2*r.y;float l=length(d)/R;if(l<1.)o=d/R*(1.-l*l*.35)*e;}return o;}
   vec2 runs(vec2 u,float t,float a){vec2 g=vec2(5.,1.15);float col=floor(u.x*g.x);vec3 rc=h3(vec2(col,7.));u.y=u.y*g.y+t*(.12+.2*rc.x)+rc.y;float row=floor(u.y);vec3 r=h3(vec2(col,row));vec2 o=vec2(0.);if(r.z<=a*.8){vec2 f=vec2(fract(u.x*g.x)-.5,fract(u.y));float T=fract(t*.21+r.x*5.);float y=.85-.7*(T<.75?T*T*.6:T*T*.9);float wob=sin(u.y*9.+r.y*20.)*.09;vec2 d=vec2((f.x-(r.x-.5)*.5-wob)/g.x,(f.y-y)/g.y);float R=.017+.012*r.y;float l=length(d*vec2(1.,.8))/R;if(l<1.)o=d/R*(1.-l*l*.3);float tr=step(y,f.y)*(1.-smoothstep(y,y+.42,f.y))*(1.-smoothstep(.0,R*.55,abs(d.x)));o+=vec2(d.x/R*.6,0.)*tr;}return o;}
   // at speed the wind drives the drops outwards from the middle, each dragging a thread of water behind it
   vec2 blown(vec2 q,float t,float n,float a){float r=length(q)+1e-4,th=atan(q.y,q.x)/6.2831853*n,id=floor(th);vec3 h=h3(vec2(id,n));float s=log(r)*1.35-t*(.8+.7*h.x)+h.y*9.,row=floor(s);vec3 k=h3(vec2(id*3.1+n,row));vec2 o=vec2(0.);if(k.z<=a){float w=(fract(th)-.5-(k.x-.5)*.5)/n*6.2831853*r,f=fract(s),y=f-.72,R=.0045+.0085*k.y*k.y;w+=sin(f*11.+k.x*30.)*.0035*r;vec2 dir=q/r,sd=vec2(-dir.y,dir.x);float l=length(vec2(w/R,y*r/(R*3.2)));if(l<1.)o=(sd*w/R+dir*y*r/(R*3.2))*(1.-l*l*.3);float tl=step(y,0.)*smoothstep(-.62,-.02,y)*(1.-smoothstep(.0,R*(.25+.55*smoothstep(-.5,0.,y)),abs(w)));o+=sd*(w/R)*tl*1.1;}return o*smoothstep(.10,.26,r);}
   void main(){vec2 p=v-.5;vec3 c;vec2 dr=vec2(0.);if(uDrop>.005){vec2 a=vec2(v.x*uAsp,v.y);float st=1.-uFly;dr=beads(a*13.,uDropT,uDrop*.08*(1.-.7*uFly))+beads(a*27.+3.3,uDropT*1.3,uDrop*.26*(1.-.6*uFly))*.8+beads(a*49.+7.1,uDropT*.7,uDrop*.24)*.6;if(st>.02)dr+=runs(a,uDropT,uDrop*st);if(uFly>.02){vec2 q=(p-vec2(0.,.04))*vec2(uAsp,1.);dr+=blown(q,uFlyT,46.,uDrop*uFly*.42)+blown(q,uFlyT*1.35+3.,83.,uDrop*uFly*.36)*.8;}dr*=smoothstep(.0,.15,uDrop);}
   vec2 v0=v-dr*vec2(.055/uAsp,.055);
   if(uHzK.x>.00002)for(int i=0;i<2;i++){/* hot air: the picture behind the exhaust wavers */vec2 As=vec2(uAsp,1.),P=(v-uHz[i].xy)*As,D=(uHz[i].zw-uHz[i].xy)*As;float h=clamp(dot(P,D)/max(dot(D,D),1e-6),0.,1.),k=(1.-smoothstep(.15,1.,length(P-D*h)/(uHzK.y*(.5+1.4*h))))*smoothstep(0.,.12,h)*(1.-.6*h);vec2 q=P/uHzK.y;v0+=vec2(sin(q.y*4.1+uT*29.+sin(q.x*5.3+uT*7.)*1.7),sin(q.x*4.7+q.y*2.3+uT*23.))*k*uHzK.x/As;}
   if(uSpeed>.01){c=vec3(0.);for(int i=0;i<6;i++){c+=texture2D(tDiffuse,v0-p*uSpeed*.05*dot(p,p)*4.*float(i)/6.).rgb;}c/=6.;}else c=texture2D(tDiffuse,v0).rgb;{float q=dot(dr,dr);c*=1.-.42*smoothstep(.25,1.,q)+.0;c+=c*.5*smoothstep(.2,.75,dr.y)*step(.01,q);}
   c=max(c,0.);if(uAOk>0.)c*=mix(vec3(1.),mix(vec3(.10,.12,.17),vec3(1.),texture2D(uAO,v0).r),uAOk);
   if(uRayK>.01){vec4 w=uIV*vec4(v0*2.-1.,1.,1.);float mu=dot(normalize(w.xyz/w.w-uCP),uSun),ph=.05+.22*pow(.5+.5*mu,3.)+.62*pow(max(mu,0.),14.);vec4 r=texture2D(uRay,v0);
    float k=uFogD*1.5*(1.-.35*uSnow)+uMist.x*.0012,far=1.-exp(-r.x*k),all1=1.-exp(-r.y*k),near=r.z*(1.-.72*r.w);
    c*=1.-uRayK*.55*max(all1-far,0.)*(.35+.65*smoothstep(-.2,.9,mu));c+=uSunCol*uGlowC*ph*uRayK*(1.-.55*uSnow)*(max(far-all1*.55,0.)*.72+0.)+uSunCol*uGlowC*near*uRayK*.20;}
   if(uSunS.z>0.){vec2 q=(v-uSunS.xy)*vec2(uAsp,1.);float d=length(q);c+=uGlowC*uSunS.z*(.10*exp(-d*3.2)+.03*exp(-pow(abs(q.y)*26.,1.))*exp(-abs(q.x)*2.6));vec2 g=(v-.5)*vec2(uAsp,1.)+(uSunS.xy-.5)*vec2(uAsp,1.)*.55;float gd=length(g);c+=uGlowC*vec3(.6,.9,1.)*uSunS.z*.035*smoothstep(.13,.10,gd)*smoothstep(.02,.12,gd);vec2 g2=(v-.5)*vec2(uAsp,1.)+(uSunS.xy-.5)*vec2(uAsp,1.)*.25;c+=vec3(1.,.6,.4)*uSunS.z*.05*smoothstep(.035,.03,length(g2));}
   c*=uExp*uEv*uBri;c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);c=mix(c,c*c*(3.-2.*c),.42);
   c*=1.-uVig*smoothstep(.25,.95,length(p)*1.15);c=mix(c,vec3(1.),uFlash);c*=1.-uFade;
   c=mix(c*12.92,1.055*pow(max(c,vec3(1e-4)),vec3(1./2.4))-.055,step(.0031308,c));if(uMoK.w>.01)c=mood(c);if(uLook>.5)c=film(c);c+=(h(v*917.+fract(uT))-.5)/255.;gl_FragColor=vec4(c,1.);}`});{const u=this.grade.uniforms;/* the pass copies what it is given, so tie these back to the live ones */Object.assign(u,{uT:U.uTime,uGlowC:U.uGlow,uSun:U.uSun,uSunCol:U.uSunCol,uFogD:U.uFogD,uMist:U.uMist,uSnow:U.uSnow})}if(mo)for(const k of['uMoL','uMoH','uMoK'])this.grade.uniforms[k].value.copy(mo[k].value);this.comp.addPass(this.grade);if(Q.fin){this.fin=finishPass();this.fin.uniforms.uShp.value=this.lo?.25:.5;this.comp.addPass(this.fin)}this.resize()}
 // the most edge smoothing this graphics card can do on the kind of picture used here
 maxMs(){if(this._ms===undefined){const g=this.r.getContext(),n=g.getInternalformatParameter(g.RENDERBUFFER,this.r.extensions.has('EXT_color_buffer_float')||this.r.extensions.has('EXT_color_buffer_half_float')?g.RGBA16F:g.RGBA8,g.SAMPLES);this._ms=n?.length?Math.max(...n):0}return this._ms}
 // what an island was built with, to know when it has to be built again
 heavy(){return this.Q.veg+'/'+this.Q.tex}
 resize(){const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,2),p=(this.Q.res?Math.min((devicePixelRatio||1)*this.Q.res,Math.sqrt(16e6/(w*h))):Math.min(d,Math.sqrt(this.Q.mp*1e6/(w*h))))*this.scale;this.r.setPixelRatio(Math.max(.3,p));this.r.setSize(w,h,false);this.canvas.style.width='100%';this.canvas.style.height='100%';this.comp.setPixelRatio(Math.max(.3,p));this.comp.setSize(w,h);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();this.grade.uniforms.uAsp.value=w/h}
 big(w,h){this.r.setPixelRatio(1);this.r.setSize(w,h,false);this.canvas.style.width=this.canvas.style.height='100%';this.comp.setPixelRatio(1);this.comp.setSize(w,h)}
 // where the jet pack's hot air stands in the picture
 haze(c){const u=this.grade.uniforms,K=u.uHzK.value;K.x=0;if(HEAT.k<.02||!this.Q.haze)return;const p=HEAT.p[0],d=p.distanceTo(c.position);if(d<1||d>60)return;const f=1/(2*Math.tan(c.fov*Math.PI/360)/c.zoom*d);for(let i=0;i<2;i++){const a=_hz.copy(HEAT.p[i*2]).project(c);if(a.z>1)return;const z=u.uHz.value[i];z.x=a.x*.5+.5;z.y=a.y*.5+.5;const b=_hz.copy(HEAT.p[i*2+1]).project(c);z.z=b.x*.5+.5;z.w=b.y*.5+.5}K.set(HEAT.k*.026*f,.20*f)}
 fxLook(k,ev){const u=this.grade.uniforms;u.uLook.value=k;u.uEv.value=ev}
 // surface textures sized for the chosen quality
 async textures(){const t=this.Q.tex,S=[512,1024,1024][t],N=[256,512,1024][t];if(this.texS===S+'/'+N)return;await Promise.all([loadImages(),loadHuman()]);const a=buildArrays(S,N,[1,2,4][t]);U.uAlb.value?.dispose();U.uNor.value?.dispose();U.uAlb.value=a.alb;U.uNor.value=a.nor;U.uMean.value=a.mean;if(!this.texS){setAtlas(leafAtlas(512));this.grassT=grassAtlas(384)}this.texS=S+'/'+N}
 // everything about one island that its shaders read. It goes live with use()
 landMaps(hf){for(const J=this.landJob(hf);;){const q=J.next();if(q.done)return q.value}}
 *landJob(hf,slow){const env={hf,uHtF:floatHeights(hf)};yield'rest';env.uHt=yield*halfHeights(hf);yield;env.nm=lightTarget();env.sh=shadeTarget();yield'rest';env.rel=yield*reliefJob(this.r,env.uHt,hf,this.Q.tex?2048:1024,slow?12:1);env.uRel=env.rel.texture;env.uNM=env.nm.texture;env.uSh=env.sh.texture;return env}
 // the same over a few frames, into spare maps that take the place of the old ones when they are done
 *sunSlow(env){const S=this.spare||(this.spare={nm:lightTarget(),sh:shadeTarget()}),at=U.uSun.value.clone();yield*sunJob(this.r,env.hf,env.uHtF,at,S.nm,S.sh,8);if(!env.nm)return;const live=U.uNM.value===env.nm.texture,o={nm:env.nm,sh:env.sh};env.nm=S.nm;env.sh=S.sh;env.uNM=S.nm.texture;env.uSh=S.sh.texture;if(live){U.uNM.value=env.uNM;U.uSh.value=env.uSh}this.spare=o;env.sunAt=(env.sunAt||new THREE.Vector3()).copy(at)}
 sunOn(env){bakeSun(this.r,env.hf,env.uHtF,U.uSun.value,env.nm,env.sh);env.sunAt=(env.sunAt||new THREE.Vector3()).copy(U.uSun.value)}
 freeLand(env){for(const t of[env.uHtF,env.uHt,env.nm,env.sh,env.rel,env.lit])t?.dispose()}
 // swap the live island values for another set; returns what was there before
 use(env){const o={};for(const k in env){const u=U[k];if(!u)continue;const v=env[k],c=u.value;if(k==='uHoles'){o[k]=c.map(q=>q.clone());v.forEach((q,i)=>c[i].copy(q))}else if(c?.copy&&!c.isTexture&&v?.copy){o[k]=c.clone();c.copy(v)}else{o[k]=c;u.value=v}}return o}
 setTOD(name,land){this.light(deriveTOD(name),name);if(land)this.sunOn(land);this.glare();this.wx?.snap()}
 // put a light in the sky: one of the six hours, or anything between two of them
 light(t,name){this.tod=t;this.todName=name;const e=t.el*D2R,a=t.az*D2R;U.uSun.value.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e));
  U.uSunCol.value.copy(t.sun).multiplyScalar(t.si);U.uZen.value.copy(t.zen);U.uHor.value.copy(t.hor);U.uGlow.value.copy(t.glow);U.uFogD.value=t.fog;U.uNight.value=t.night;U.uAmb.value=t.amb;U.uCloudT.value.copy(t.cloud);U.uCloudS.value.copy(t.cshade);U.uCShadow.value=t.csh;U.uSoft.value=t.soft||0;U.uCov.value=t.cov;U.uUp.value.copy(t.up);(this.up0||(this.up0=C('#000'))).copy(t.up);
  this.sun.color.copy(t.sun);this.sun.intensity=t.si;this.hemi.color.copy(t.hs);this.hemi.groundColor.copy(t.hg);this.hemi.intensity=t.amb*1.7;U.uHemiS.value.copy(t.hs).multiplyScalar(t.amb*.62);U.uHemiG.value.copy(t.hg).multiplyScalar(t.amb*.5);this.grade.uniforms.uExp.value=t.exp;this.wx?.snap()}
 // what shiny things reflect
 // The glow of the sky on things. It is always the same texture, or every material would have to be looked at again
 *glareSlow(){const p=this.pm,g=p._cubeMapGenerator,L=[];if(!p.own||!g){this.glare();return}g.render=(t,l,m)=>{const v={};for(const k in m.uniforms)v[k]=m.uniforms[k].value;L.push([t,l,m,v])};try{p.fromScene(this.envS,0,.1,100)}finally{delete g.render}yield;for(const [t,l,m,v] of L){for(const k in v)m.uniforms[k].value=v[k];g.render(t,l,m);yield}}
 glare(){const p=this.pm;if(!p.own){const a=p._allocateTarget;p._allocateTarget=()=>p.own||(p.own=a.call(p))}this.env=p.fromScene(this.envS,0,.1,100);this.scene.environment=this.env.texture;this.scene.environmentIntensity=.55}
 frame(dt,focus,shadowR=70){cover(U.uCov.value,U.uClK.value);if(this.puff){this.puff.mesh.visible=!this.Q.vol;if(!this.Q.vol)this.puff.update(this.cam.position,this.sky3.base)}shadowR*=this.Q.shr;const c=this.cam;{const n=clamp(focus.distanceTo(c.position)*.08,.35,.9);if(Math.abs(n-c.near)>.04){c.near=n;c.updateProjectionMatrix()}}U.uTime.value+=dt;this.water.position.set(c.position.x,0,c.position.z);
  const s=this.sun.shadow.camera;if(this.sr!==shadowR){this.sr=shadowR;s.left=s.bottom=-shadowR;s.right=s.top=shadowR;s.near=1;s.far=1200;s.updateProjectionMatrix()}
  U.uShR.value.set(focus.x,focus.y,focus.z,this.Q.sh?shadowR:.01);const tx=shadowR*2/this.sun.shadow.mapSize.x;/* the slack that keeps surfaces from shading themselves follows the size of a shadow pixel: a fixed one tore shadows loose from feet and wheels */this.sun.shadow.normalBias=clamp(tx*1.3,.035,.6);this.sun.shadow.bias=-clamp(tx*.9,.03,.48)/1199;const f=focus;const L=U.uSun.value;/* texel snap */const m=this._m||(this._m=new THREE.Matrix4());m.lookAt(L,new THREE.Vector3(),new THREE.Vector3(0,1,0));const inv=m.clone().transpose();const p=f.clone().applyMatrix4(inv);p.x=Math.round(p.x/tx)*tx;p.y=Math.round(p.y/tx)*tx;p.applyMatrix4(m);this.sun.target.position.copy(p);this.sun.position.copy(p).addScaledVector(L,600);
  const v=L.clone().multiplyScalar(5000).add(c.position).project(c);const vis=v.z<1&&Math.abs(v.x)<1.15&&Math.abs(v.y)<1.15&&!this.sunBlocked;this.sunV=lerp(this.sunV||0,vis?1:0,.12);this.haze(c);this.grade.uniforms.uSunS.value.set(v.x*.5+.5,v.y*.5+.5,this.sunV*(1-U.uNight.value)*(1-U.uInCave.value)*(1-U.uOver.value));
  this.rp.enabled=!this.lens;this.r.info.reset();{const z=this.r.getDrawingBufferSize(this._v2||(this._v2=new THREE.Vector2()));this.sky3.render(c,z.x,z.y);if(this.fin)this.fin.uniforms.uPx.value.set(1/z.x,1/z.y)}
  moodStep(this.grade.uniforms,this.isle,this.moodK*(1-.45*U.uNight.value)*(1-.4*U.uOver.value)*(1-U.uInCave.value*.6),this.moodJump?-1:dt);this.moodJump=false;this.mirror?.render(this.r);this.comp.render(dt)}
}
