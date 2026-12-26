// Rendering core: shared uniforms, sky, terrain, water, clouds, materials, post.
import * as THREE from 'three';
import {clamp,lerp,ss,rng,noise,TAU,D2R,fbm} from './util.js';
import {GRID} from './islands.js';
import {GROUND} from './ground.js';
import {loadHuman} from './human.js';
import {loadImages,buildArrays,leafAtlas,grassAtlas} from './tex.js';
import {setAtlas} from './flora.js';
import {Sky3,Wisps} from './clouds.js';
import {GUST_GLSL} from './gust.js';
import {bakeRelief} from './relief.js';
import {SEA_GLSL,seaGeometry,shadowHeights} from './sea.js';
import {Weather} from './weather.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {Pass,FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {recipe,view} from './tweaks.js';
import {Mirror} from './mirror.js';
const C=h=>new THREE.Color(h);

// ------------------------------------------------------------------ time of day
export const TOD={
 day:{el:44,az:140,sun:'#ffefd6',si:3.9,zen:'#2660ae',hor:'#b5d0e2',glow:'#ffe9c6',amb:.56,gnd:'#8a8f72',fog:.000135,cloud:'#ffffff',cshade:'#8fa9c8',exp:1.0,night:0},
 morning:{el:20,az:85,sun:'#ffdcae',si:3.8,zen:'#3a70b4',hor:'#e6d6c6',glow:'#ffcf98',amb:.86,gnd:'#8d8270',fog:.00019,cloud:'#fff3e4',cshade:'#9fa6c4',exp:1.02,night:0},
 golden:{el:14,az:262,sun:'#ffc78f',si:4.3,zen:'#3b66a6',hor:'#eec49a',glow:'#ffa45c',amb:1.5,hz:.62,gnd:'#8a6c58',fog:.00018,cloud:'#ffe2c0',cshade:'#97899f',exp:1.05,night:0},
 dusk:{el:4.5,az:280,sun:'#ff9468',si:2.9,zen:'#2a3d70',hor:'#cf9a90',glow:'#ff7a48',amb:1.95,hz:.8,gnd:'#5a4a62',fog:.0002,cloud:'#ffb79a',cshade:'#665f86',exp:1.12,night:.55},
 night:{el:38,az:205,sun:'#a9c4ff',si:.85,zen:'#0a1636',hor:'#24406e',glow:'#8fb2ff',amb:.42,gnd:'#1b2440',fog:.00016,cloud:'#5a6d9c',cshade:'#1d2950',exp:1.25,night:1},
 overcast:{el:35,az:180,sun:'#e6ecf5',si:2.0,zen:'#6f8cab',hor:'#cad8e4',glow:'#f4f4f4',amb:.85,gnd:'#98a0a8',fog:.00026,cloud:'#f2f6fb',cshade:'#96a6ba',exp:1.02,night:0},
};
export const U={ // shared uniforms
 uTime:{value:0},uDetN:{value:null},uAmb:{value:.6},uSun:{value:new THREE.Vector3(0,1,0)},uSunCol:{value:C('#fff')},uZen:{value:C('#fff')},uHor:{value:C('#fff')},uGlow:{value:C('#fff')},
 uFogD:{value:.0002},uNight:{value:0},uDetail:{value:null},uWaterN:{value:null},uNM:{value:null},uCol:{value:null},uHalf:{value:2048},uAurora:{value:0},uHoles:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,-9999,0,0))},
 uCloudT:{value:C('#fff')},uCloudS:{value:C('#fff')},uWind:{value:new THREE.Vector2(1,0)},uSnow:{value:0},uRock:{value:C('#777')},uCShadow:{value:.35},uAlb:{value:null},uNor:{value:null},uMean:{value:[...Array(16)].map(()=>new THREE.Vector3(.5,.5,.5))},uTS:{value:null},uRel:{value:null},uTL:{value:new THREE.Vector3(1e9,1e9,1e9)},uRockC:{value:new THREE.Vector4(0,0,0,0)},uHt:{value:null},uRefl:{value:1},uShR:{value:new THREE.Vector4(0,0,0,70)},uRockL:{value:new THREE.Vector2(5,4)},uLod:{value:new THREE.Vector2(70,240)},uHemiS:{value:C('#fff')},uHemiG:{value:C('#888')},uInCave:{value:0},
 uGust:{value:new THREE.Vector4(1,0,0,0)},uMist:{value:new THREE.Vector4(0,30,0,0)},uOver:{value:0},uWet:{value:0},uRain:{value:0},uChop:{value:0},uBow:{value:0},uFlut:{value:new THREE.Vector4(0,.02,0,0)},uCov:{value:.5},uLow:{value:0},uClT:{value:null},uSea:{value:null},uSeaO:{value:null},uFoamT:{value:null},uCan:{value:null},uUp:{value:C('#000')},uMir:{value:null},uMirM:{value:new THREE.Matrix4()},uMirK:{value:0},uCalm:{value:new THREE.Vector3(0,0,0)},uSwell:{value:.8},uSh:{value:null},uSnowB:{value:0},
};
// Shader functions here keep to one return each: Direct3D (Windows) warns about early ones
export const SKY_GLSL=`
uniform vec3 uSun,uSunCol,uZen,uHor,uGlow;uniform float uNight,uFogD,uTime,uInCave,uCov,uLow;uniform vec4 uMist;uniform sampler2D uClT;
// the same clouds that hang in the sky: how much of one lies over q, and how much sun gets past it to a point
float cloudAt(vec2 q){q+=uTime*vec2(5.,2.);float c;if(uLow>.5)c=textureLod(uClT,q*.00017,0.).r;else c=textureLod(uClT,q*.000115,0.).r*.62+textureLod(uClT,q*.00031+.4,0.).g*.38;return smoothstep(uCov+.03,uCov+.22,c);}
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
 U.uClT.value=U.uDetail.value=dataTex(256,(x,y)=>{const a=pf(x,y,8,5,1),b=pf(x,y,4,4,20),c=1-Math.abs(pf(x,y,6,4,40))*2.4;return [.5+a,.5+b,c,r()]});
 {const D=U.uDetail.value.image.data,S=256,o=5,at=(i,j,c)=>D[((j&255)*S+(i&255))*4+c]/255;U.uDetN.value=dataTex(S,(x,y)=>{const i=Math.round(x*S),j=Math.round(y*S),r=at(i,j,0),b=at(i,j,2);return [.5+(at(i+o,j,0)-r)*.7,.5+(at(i,j+o,0)-r)*.7,.5+(at(i+o,j,2)-b)*.5,.5+(at(i,j+o,2)-b)*.5]})}
 const waves=[];const wr=rng(9);for(let i=0;i<26;i++){const k=1+Math.floor(wr()*wr()*13),l=Math.floor((wr()-.5)*14);waves.push([k,l,wr()*TAU,1/Math.pow(Math.hypot(k,l),1.05)])}
 U.uWaterN.value=dataTex(256,(x,y)=>{let dx=0,dy=0;for(const [k,l,p,a] of waves){const c=Math.cos((x*k+y*l)*TAU+p)*a;dx+=c*k;dy+=c*l}return [.5+dx*.045,.5+dy*.045,1,1]},16);
}
// ------------------------------------------------------------------ materials
const FOGFRAG=`{vec3 wv=transpose(mat3(viewMatrix))*(-vViewPosition);gl_FragColor.rgb=fogApply(gl_FragColor.rgb,wv);}`;
export function patch(m,{vert='',frag='',vpars='',fpars='',normal='',emis='',light='',key=''}={}){
 if(key.slice(0,4)!=='terr'&&key.slice(0,5)!=='flora')light='{vec3 q0=cameraPosition+transpose(mat3(viewMatrix))*(-vViewPosition);gCl=1.-uCShadow*(1.-cloudSun(q0));reflectedLight.directDiffuse*=gCl;reflectedLight.directSpecular*=gCl;}\n'+light;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;uniform vec2 uWind;\n'+GUST_GLSL+vpars).replace('#include <begin_vertex>','#include <begin_vertex>\n'+vert);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+SKY_GLSL+(key.slice(0,4)==='terr'||key.slice(0,5)==='flora'?'':'uniform float uCShadow;float gCl=1.;\n')+fpars).replace('#include <map_fragment>','#include <map_fragment>\n'+frag)
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+normal).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+emis)
   .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+light).replace('#include <fog_fragment>',FOGFRAG);};
 m.customProgramCacheKey=()=>'p'+key+vert.length+'_'+frag.length+'_'+emis.length;return m}
export const stdMat=(o={},p={})=>patch(new THREE.MeshStandardMaterial({roughness:.75,metalness:0,...o}),p);
// props: vertex color + aFx (x emissive: >0 always, <0 night only; y window facade kind; z sway)
const PROP_V='attribute vec3 aFx;attribute float aMt;varying float vMt;varying vec3 vFx;varying vec2 vFuv;varying vec3 vWp;';
const PROP_F=`precision highp sampler2DArray;uniform sampler2DArray uAlb,uNor;uniform vec3 uMean[16];uniform sampler2D uDetail,uNM,uCol;uniform float uHalf,uWet,uSnowB;varying float vMt;float gK=0.,gH=.5;vec2 gD=vec2(0.);varying vec3 vFx;varying vec2 vFuv;varying vec3 vWp;float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float gWin=0.,gFr=0.;float gLit=0.;`;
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
 if(vFx.y>.5){bool gl=vFx.y>1.5&&vFx.y<2.5,sl=vFx.y>2.5&&vFx.y<3.5,ho=vFx.y>3.5;vec2 g=gl?vec2(1.9,3.5):sl?vec2(5.2,6.5):ho?vec2(2.7,5.):vec2(2.3,2.9);vec2 q=ho?vec2((vFuv.x-500.)/g.x+200.5,vFuv.y/g.y):vFuv/g,f=fract(q),id=floor(q);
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
 if(gK<-.5){if(gK>-1.5)roughnessFactor=.34;else if(gK>-2.5){roughnessFactor=.36;metalnessFactor=.92;}else if(gK>-3.5)roughnessFactor=.62;else if(gK>-4.5)roughnessFactor=.5;else if(gK>-5.5){roughnessFactor=.5;}else if(gK>-6.5)roughnessFactor=.70-.24*gH;else if(gK<-9.5)roughnessFactor=.28;else if(gK<-8.5)roughnessFactor=.26+.22*gH;else if(gK<-7.5)roughnessFactor=.97;else{roughnessFactor=.05;metalnessFactor=.35;}}else if(gK>.5)roughnessFactor=.95-.2*gH;roughnessFactor=mix(roughnessFactor,.12,gWin);metalnessFactor=mix(metalnessFactor,.35,gWin);if(uWet>.01&&gK>-3.5){float up=smoothstep(.55,.95,dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)),pd=smoothstep(.45,.62,texture2D(uDetail,vWp.xz*.05).r);roughnessFactor=mix(roughnessFactor,mix(.5,.13,pd*up),uWet*(.35+.5*up));diffuseColor.rgb*=1.-uWet*(.16+.2*up);}
 float em=vFx.x>0.?vFx.x:-vFx.x*uNight;totalEmissiveRadiance+=vColor.rgb*em*2.2+mix(vec3(1.,.55,.22),vec3(.95,.8,.6),clamp(gLit*1.6-.8,0.,1.))*gWin*gLit*uNight*.55;`,light:`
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
function bakeMaps(hf,sun){const n=GRID,d=new Uint8Array(n*n*4),H=hf.H,w=n+1,c=hf.cell;
 const sl=Math.hypot(sun.x,sun.z)||1e-3,dx=sun.x/sl,dz=sun.z/sl,ty=sun.y/sl;let mx=0;for(const h of H)if(h>mx)mx=h;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*w+i,i0=i?k-1:k,j0=j?k-w:k,h=H[k];const nx=H[i0]-H[k+1],nz=H[j0]-H[k+w],l=1/Math.sqrt(nx*nx+nz*nz+4*c*c);
  let sh=1;if(h>-3){let t=1.5;for(let s=0;s<46;s++){const x=i+dx*t,z=j+dz*t;if(x<0||z<0||x>=n||z>=n)break;const y=h+1.5+ty*t*c;if(y>mx)break;const xi=x|0,zi=z|0,q=zi*w+xi,fx=x-xi,fz=z-zi;const th=(H[q]*(1-fx)+H[q+1]*fx)*(1-fz)+(H[q+w]*(1-fx)+H[q+w+1]*fx)*fz;const g=(y-th)/(t*c*.05+2);if(g<sh){sh=g;if(sh<=0){sh=0;break}}t*=1.09;t+=.35}}
  // cheap AO from laplacian
  const R=4,a=(H[j*w+Math.max(0,i-R)]+H[j*w+Math.min(n,i+R)]+H[Math.max(0,j-R)*w+i]+H[Math.min(n,j+R)*w+i])/4;const ao=clamp(1-(a-h)*.018,.45,1);
  const o=(j*n+i)*4;d[o]=(nx*l*.5+.5)*255;d[o+1]=(nz*l*.5+.5)*255;d[o+2]=sh*ao*255;d[o+3]=(h<0?.5*(1-Math.sqrt(clamp(-h/46))):.5+.5*clamp(h/20))*255}
 const t=new THREE.DataTexture(d,n,n);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
// grass in the open is olive, straw and moss rather than paint-box green
function natural(c,n){const [r,g,b]=c,mx=Math.max(r,g,b),w=clamp((g-Math.max(r,b)*.93)/.08)*clamp(((mx-Math.min(r,g,b))/mx-.16)/.16);if(w<=0)return c;const l=r*.3+g*.6+b*.1,k=.5+.5*Math.sin(n*5);return [r+(l*(.86+.16*k)-r)*.62*w,g+(l*(1.02+.02*k)-g)*.62*w,b+(l*(.5+.04*k)-b)*.62*w]}
export function paintMap(hf,paint){ // color texture on canvas
 const def=hf.def,S=1024,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');const im=g.createImageData(S,S),D=im.data;
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=(i+.5)/S*def.size-hf.half,z=(j+.5)/S*def.size-hf.half,h=hf.at(x,z),k=(j*S+i)*4;let col;
  if(h<-2)col=def.snow?[.42,.46,.48]:[.8,.74,.58];else{const n=fbm(x*.008,z*.008,3)*1.6;col=natural(def.color(h,hf.slope(x,z),x,z,n),n)}
  D[k]=clamp(col[0])*255;D[k+1]=clamp(col[1])*255;D[k+2]=clamp(col[2])*255;D[k+3]=255}
 g.putImageData(im,0,0);const c2=document.createElement('canvas');c2.width=c2.height=2048;const g2=c2.getContext('2d');g2.imageSmoothingQuality='high';g2.drawImage(c,0,0,2048,2048);
 g2.setTransform(2048/def.size,0,0,2048/def.size,1024,1024);paint&&paint(g2);
 const t=new THREE.CanvasTexture(c2);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.anisotropy=8;t.canvas2=c2;return t}
const CH=64,NC=GRID/CH;let IDX=null;
function chunkIdx(){if(IDX)return IDX;IDX=[1,2,4,8].map(s=>{const a=[],w=CH+1,sk=w*w;const v=(i,j)=>j*w+i;for(let j=0;j<CH;j+=s)for(let i=0;i<CH;i+=s){const p=v(i,j),q=v(i+s,j),r=v(i,j+s),t=v(i+s,j+s);a.push(p,r,q,q,r,t)}
  const e=(side,k)=>sk+side*w+k;for(let k=0;k<CH;k+=s){let p,q;p=v(k,0);q=v(k+s,0);a.push(p,q,e(0,k),q,e(0,k+s),e(0,k));p=v(k,CH);q=v(k+s,CH);a.push(p,e(1,k),q,q,e(1,k),e(1,k+s));p=v(0,k);q=v(0,k+s);a.push(p,e(2,k),q,q,e(2,k),e(2,k+s));p=v(CH,k);q=v(CH,k+s);a.push(p,q,e(3,k),q,e(3,k+s),e(3,k))}
  return new THREE.BufferAttribute(new Uint16Array(a),1)});return IDX}
export class Terrain{
 constructor(hf){this.hf=hf;this.group=new THREE.Group();this.chunks=[];const idx=chunkIdx(),w=CH+1;
 const mk=low=>{const m=patch(new THREE.MeshLambertMaterial(),{key:'terr'+low,...GROUND});m.defines={...m.defines,...(low?{LOWQ:1}:{}),...(low>1?{MINQ:1}:{}),...(hf.def.tunnel?{HOLES:1}:{})};return m};this.mats=[mk(0),mk(1),mk(2)];this.mat=this.mats[0];
  this.setQ=t=>{const m=this.mats[2-t];if(m!==this.mat){this.mat=m;this.chunks.forEach(c=>c.material=m)}};
  for(let cj=0;cj<NC;cj++)for(let ci=0;ci<NC;ci++){let mx=-1e9;const aM=new Float32Array((w*w+4*w)*3),W=GRID+1,at=(i,j)=>hf.H[Math.min(GRID,Math.max(0,j))*W+Math.min(GRID,Math.max(0,i))];const pos=new Float32Array((w*w+4*w)*3);let o=0;const put=(i,j,dy)=>{const h=hf.H[(cj*CH+j)*(GRID+1)+ci*CH+i];if(h>mx)mx=h;{const X=ci*CH+i,Z=cj*CH+j;for(let l=0;l<3;l++){const s=1<<l;if(X%s||Z%s)continue;const a=(X/s)&1,b=(Z/s)&1;if(a||b)aM[o+l]=(a&&b?(at(X+s,Z-s)+at(X-s,Z+s))/2:a?(at(X-s,Z)+at(X+s,Z))/2:(at(X,Z-s)+at(X,Z+s))/2)-h}}pos[o++]=(ci*CH+i)*hf.cell-hf.half;pos[o++]=h+dy;pos[o++]=(cj*CH+j)*hf.cell-hf.half};
   for(let j=0;j<w;j++)for(let i=0;i<w;i++)put(i,j,0);for(let k=0;k<w;k++)put(k,0,-22);for(let k=0;k<w;k++)put(k,CH,-22);for(let k=0;k<w;k++)put(0,k,-22);for(let k=0;k<w;k++)put(CH,k,-22);
   if(mx<-15)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aM',new THREE.BufferAttribute(aM,3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(pos.length).map((_,i)=>i%3==1?1:0),3));g.setIndex(idx[0]);g.computeBoundingSphere();g.computeBoundingBox();
   const m=new THREE.Mesh(g,this.mat);m.receiveShadow=true;m.matrixAutoUpdate=false;m.err=[0,0,0];m.tl=new THREE.Vector3();m.onBeforeRender=(r,sc,c,g,mt)=>{U.uTL.value.copy(m.tl);mt.uniformsNeedUpdate=true};m.at=[ci,cj];this.group.add(m);this.chunks.push(m)}
  }
 // where something is built, the ground keeps enough detail that its simplified shape is never visibly off:
 // an error of e metres is only allowed beyond e*K metres
 protect(P,K=420){const hf=this.hf,c=hf.cell,n=GRID+1,H=hf.H,by=new Map(this.chunks.map(m=>[m.at[0]*99+m.at[1],m]));const far=(x,z,s)=>{const u=(x+hf.half)/(c*s),v=(z+hf.half)/(c*s),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,g=(p,q)=>H[Math.min(n-1,q*s)*n+Math.min(n-1,p*s)];return a+b<=1?g(i,j)+(g(i+1,j)-g(i,j))*a+(g(i,j+1)-g(i,j))*b:g(i+1,j+1)+(g(i,j+1)-g(i+1,j+1))*(1-a)+(g(i+1,j)-g(i+1,j+1))*(1-b)};
  for(const [x,z] of P){const m=by.get(Math.floor((x+hf.half)/c/CH)*99+Math.floor((z+hf.half)/c/CH));if(!m)continue;const h=far(x,z,1);for(let l=0;l<3;l++){const e=far(x,z,2<<l)-h,k=(e>0?e:-e*.5)-.25;if(k>0)m.err[l]=Math.max(m.err[l],Math.min(k*K,5200))}}}
 update(cam,q){const idx=chunkIdx(),s=this.hf.cell*CH;for(const m of this.chunks){const D=m.geometry.boundingBox.distanceToPoint(cam),d=D/(s*q),e=m.err,t=m.tl;t.x=Math.max(.7*s*q,e[0]);t.y=Math.max(2*s*q,e[1],t.x*1.3);t.z=Math.max(4.4*s*q,e[2],t.y*1.3);const l=D<t.x?0:D<t.y?1:D<t.z?2:3;if(m.lod!==l){m.lod=l;m.geometry.setIndex(idx[l])}m.renderOrder=.1+Math.min(d,99)*.003}}
 dispose(){this.chunks.forEach(c=>c.geometry.dispose());this.mats.forEach(m=>m.dispose())}
}
// ------------------------------------------------------------------ water
let SEAQ='high';
export function makeWater(lake){
 const m=new THREE.Mesh(lake?new THREE.BufferGeometry():seaGeometry(SEAQ),new THREE.ShaderMaterial({transparent:true,side:lake?THREE.FrontSide:THREE.DoubleSide,defines:lake?{LAKE:1}:{},uniforms:{...U,uDeep:{value:C('#0b3d5a')},uShal:{value:C('#3aa7a0')},uLake:{value:0},uStep:{value:.03}},
  vertexShader:`#include <common>\nvarying vec3 vW;varying vec2 vP;varying float vSea;uniform float uTime,uHalf,uStep,uInCave;uniform sampler2D uHt,uDetail,uSeaO;`+SEA_GLSL+`void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xz;vSea=0.;
  #ifndef LAKE
  {float r=length(position.xz);if(uInCave<.5&&r<2600.){vec4 m=seaMap(vP);vec2 off;float ls;vec4 s=swell(vP,m.g,max(1.,r*uStep*1.6),off,ls);w.y+=s.x;w.xz+=off;vSea=s.x;
   if(r<420.&&m.r<125.){float dp=-textureLod(uHt,vP/(uHalf*2.)+.5,0.).r;Brk b=breakers(vP,m,dp);float k=1.-smoothstep(190.,420.,r);w.y+=(b.h+swash(vP,m,b.beach))*k;w.xz-=(textureLod(uSeaO,vP/(uHalf*2.)+.5,0.).rg*2.-1.)*b.lip*k;}
   w.y=mix(w.y,0.,smoothstep(1800.,2600.,r));}}
  #endif
  vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`#include <common>\nvarying vec3 vW;varying vec2 vP;varying float vSea;uniform sampler2D uNM,uWaterN,uDetail,uCol,uHt,uSeaO,uFoamT,uSh,uMir;uniform mat4 uMirM;uniform float uMirK;uniform float uHalf,uLake,uAmb,uRefl,uRain,uChop,uCShadow;uniform vec3 uDeep,uShal,uHemiS,uCloudT,uCloudS;`+SKY_GLSL+GUST_GLSL+SEA_GLSL+`
  // rings where raindrops land
  vec2 drip(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float h=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453),t=fract(uTime*1.25+h*7.),q=floor(uTime*1.25+h*7.);vec2 o=(fract(vec2(h*37.+q*.37,h*91.+q*.61))-.5)*.5,d=f-o;float l=length(d)+1e-4,w=l-t*.42;return d/l*sin(w*42.)*(1.-smoothstep(.02,.075,abs(w)))*(1.-t);}

  // hills, cliffs and forests mirrored in the water: walk the reflected ray over the height map
  vec4 land(vec3 o,vec3 r){float t=6.;vec4 res=vec4(0.);for(int i=0;i<18;i++){vec3 q=o+r*t;vec2 u=q.xz/(uHalf*2.)+.5;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))break;float h=textureLod(uHt,u,0.).r+3.;if(h>q.y&&h>3.6){vec4 n=textureLod(uNM,u,1.);vec3 N=vec3(n.r*2.-1.,0.,n.g*2.-1.);N.y=sqrt(max(.02,1.-dot(N.xz,N.xz)));vec3 c=textureLod(uCol,u,2.).rgb*mix(.55,1.,smoothstep(.6,.85,N.y));c*=uSunCol*.318*max(dot(N,uSun),0.)*n.b+uHemiS*.8;res=vec4(fogApply(c,q-cameraPosition),smoothstep(0.,16.,h-q.y)*.7);break;}t*=1.32;}return res;}

  vec2 wn(vec2 p,float s,vec2 v){return texture2D(uWaterN,p*s+v*uTime).rg*2.-1.;}
  void main(){
  vec3 rel=vW-cameraPosition;float dist=length(rel);vec3 V=-rel/dist;vec2 p=vP;vec2 tuv=vW.xz/(uHalf*2.)+.5;bool in1=all(greaterThan(tuv,vec2(.001)))&&all(lessThan(tuv,vec2(.999)));
  float depth=46.;
  #ifdef LAKE
   depth=uLake;
  #else
   if(in1)depth=vW.y-texture2D(uHt,tuv).r;if(uInCave>.3)depth=5.;
  #endif
  float fade=1./(1.+dist*.0016),A=0.,lost=0.,crest=0.;vec2 sl=vec2(0.),off,sd=vec2(1.,0.);Brk b=Brk(0.,0.,0.,0.,0.,0.);vec4 m=vec4(900.,0.,0.,0.);float od=1.;
  #ifndef LAKE
  if(uInCave<.5){m=seaMap(p);A=m.g;vec4 s=swell(p,A,dist*.0011/max(V.y,.05),off,lost);sl=s.yz;crest=s.w;if(in1&&m.r<125.){vec4 so=texture2D(uSeaO,tuv);sd=so.rg*2.-1.;sd/=max(length(sd),.2);b=breakers(p,m,-texture2D(uHt,p/(uHalf*2.)+.5).r);float far=1.-smoothstep(500.,1500.,dist);sl+=sd*b.sl*far;}if(in1)od=texture2D(uSeaO,tuv).b;}
  #endif
  mat2 r1=mat2(.829,.559,-.559,.829),r2=mat2(.391,-.920,.920,.391);vec2 n=(wn(r1*p,.045,vec2(.018,.011))*r1)*.5+(wn(r2*p,.0197,vec2(-.012,.009))*r2)*.6+(wn(r2*r1*p,.0043,vec2(.0021,-.0017))*(r2*r1))*.75;n+=wn(p,.16,vec2(-.03,.05))*.55*exp(-dist*.012)+wn(r1*p,.43,vec2(.05,.07))*r1*.38*exp(-dist*.045);
  float gs=gustAt(p);n*=1.+.9*uChop+.9*gs;if(gs>.01)n+=wn(p,.085,vec2(-.05,.07))*.55*gs*exp(-dist*.0035);
  if(uRain>.01&&dist<130.){float k=uRain*(1.-smoothstep(40.,130.,dist));n+=(drip(p*.9)+drip(p*1.7+3.7)*.8)*2.4*k;}
  float rip=uLake>.5?.34:.25;vec3 N=normalize(vec3(-n.x*rip*fade-sl.x,1.,-n.y*rip*fade-sl.y));
  if(dot(N,V)<.02)N=normalize(N+V*(.04-dot(N,V)));
  float ndv=max(dot(N,V),0.),F=.02+.98*pow(1.-ndv,5.);F=mix(F,F*.72,smoothstep(100.,3000.,dist))*(1.-min(.45,lost*9.));
  float cl=cloudSun(vW),hill=in1?smoothstep(-5.,12.,vW.y-texture2D(uSh,tuv).r):1.,sh=(1.-uCShadow*(1.-cl))*mix(.25,1.,hill);
  vec3 R=reflect(-V,N);R.y=abs(R.y);R=normalize(vec3(R.x,R.y+lost*2.2,R.z));vec3 refl=skyBase(R);
  if(uRefl>.5&&R.y>.03){float q=cloudAt(vW.xz+R.xz/R.y*700.);refl=mix(refl,mix(uCloudS,uCloudT,.45)*.92,q*.62*smoothstep(.03,.2,R.y));}
  if(uLake<.5&&uMirK>.5){vec4 q=uMirM*vec4(vW.x,0.,vW.z,1.);vec2 mv=q.xy/q.w+vec2(N.x*viewMatrix[0][0]+N.z*viewMatrix[2][0],abs(N.x*viewMatrix[0][2]+N.z*viewMatrix[2][2])*.9)*vec2(.55,.55)*(.25+.75*smoothstep(0.,60.,dist))*exp(-dist*.0006);vec4 mr=texture2D(uMir,clamp(mv,.002,.998));mr.a=clamp(mr.a,0.,1.)*(1.-smoothstep(.94,1.,max(abs(mv.x*2.-1.),abs(mv.y*2.-1.))));refl=mix(refl,mr.rgb,mr.a);}
  else if(uLake<.5&&F>.05&&uRefl>.5){vec3 R2=normalize(vec3(R.x,max(R.y,.012),R.z));vec4 ld=land(vW,R2);refl=mix(refl,ld.rgb,ld.a);}
  float sunl=max(uSun.y,.08)*.55+.3;vec3 lc=(uSunCol*sunl*.36*sh+uHor*.22);
  float path=depth*(.45+.55/max(V.y,.22));vec3 body=mix(uShal,uDeep,1.-exp(-depth*.115));body+=uShal*.14*max(0.,n.x+n.y)*exp(-depth*.03);body*=lc*mix(1.15,1.,uNight);body*=1.-.34*gs;
  // light coming through the thin tops of the waves
  float thru=pow(max(dot(-V,normalize(vec3(uSun.x,.12,uSun.z))),0.),3.);body+=uShal*vec3(.75,1.1,.85)*uSunCol*sh*(max(crest,0.)*(.30+1.3*thru)*.5+b.fc*(.05+.24*thru)+max(b.h,0.)*.05);
  float gl=max(dot(R,uSun),0.),wide=clamp(lost*40.+smoothstep(60.,1600.,dist)*.6,0.,1.);vec3 spec=uSunCol*(pow(gl,mix(640.,150.,wide))*mix(5.2,1.1,wide)+pow(gl,mix(90.,40.,wide))*.08)*(1.-uInCave)*sh*sh;
  refl*=1.-.3*gs;vec3 c=mix(body,refl,F)+spec;
  float alpha=1.-exp(-(path+.03)*.24);alpha=mix(alpha,1.,F);alpha=max(alpha,b.fc*.75);
  #ifdef LAKE
   alpha=max(alpha,.3);
  #else
  {vec2 dr=uTime*vec2(.10,.05);vec4 f1=texture2D(uFoamT,(p-dr)*.045),f2=texture2D(uFoamT,(p+dr*1.3)*.13+.37);float ns=texture2D(uDetail,p*.013+uTime*.004).r,fine=mix(f1.r*.62+f2.g*.5,.42,smoothstep(150.,700.,dist));
   float rough=1.-b.beach,surf=0.;
   // the edge of the sheet on the sand, what it leaves behind, and the white water of the breakers
   if(m.r<125.&&uInCave<.3){surf=b.fm*1.15+b.beach*(1.-smoothstep(6.,52.,m.r))*(.12+.40*ns)+b.beach*(1.-smoothstep(.02,.10,depth))*.75;
    // against rock and quays it heaves instead
    float he=.5+.5*sin(uTime*.95+ns*9.+p.x*.03);surf+=rough*m.b*(1.-smoothstep(0.,4.5+4.*he+5.*ns,m.r))*(.55+.35*he);}
   {float o=od*25.-5.,he=.5+.5*sin(uTime*1.1+p.x*.09+p.y*.07);surf+=(1.-smoothstep(-1.,3.2+3.4*he+2.*ns,o))*(.62+.45*A)*(.7+.3*he);}
   // white caps where wind and swell pinch a crest
   float cap=smoothstep(.10,.24,crest*(.55+.9*ns)*(.5+.9*uChop+.5*gs)+.035*uChop+.03*gs)*(.35+.65*uChop+.5*gs)*smoothstep(3.,10.,depth);
   {float w1=texture2D(uDetail,mat2(.89,.45,-.45,.89)*p*vec2(.021,.062)+uTime*vec2(-.012,.004)).r,w2=texture2D(uDetail,p*.11-uTime*.02).g;cap+=smoothstep(.60,.72,w1*.62+w2*.40+.05*uChop+.03*gs)*(.06+.52*uChop+.4*gs)*smoothstep(6.,16.,depth);}cap=min(cap,.42+.30*uChop+.2*fine);
   surf=clamp(surf+cap,0.,1.15);float foam=smoothstep(1.-surf,1.32-surf,fine+.10)*clamp(surf*1.6,0.,1.),churn=f2.g*.55+f1.g*.45;foam=max(foam,smoothstep(.62,1.05,surf+churn*.35-.17)*(.62+.38*churn));
   // froth is lumpy: lit from the sun's side
   vec2 fs=vec2(texture2D(uFoamT,(p+dr*1.3+uSun.xz*.35)*.13+.37).g-f2.g,texture2D(uFoamT,(p-dr+uSun.xz*.9)*.045).g-f1.g);float lump=clamp(1.-(fs.x*.75+fs.y*.7)*(1.-smoothstep(80.,400.,dist)),.45,1.4);
   vec3 fcol=(uSunCol*sunl*.31*sh*lump*(.78+.3*clamp(dot(N,uSun)+.25,0.,1.))+uHor*.33)*(.72+.34*churn);c=mix(c,fcol,foam*.95);alpha=max(alpha,foam*.96);alpha*=smoothstep(0.,.035,depth);}
  #endif
  c=fogApply(c,rel);gl_FragColor=vec4(c,mix(alpha,1.,smoothstep(500.,2500.,dist)));}`}));
 m.frustumCulled=false;m.renderOrder=1;return m}
export function lakeMesh(r,deep='#0e5a78',shal='#39b6b4',d=6){const w=makeWater(true);w.geometry.dispose();w.geometry=new THREE.CircleGeometry(r,48).rotateX(-Math.PI/2);w.material.uniforms={...w.material.uniforms,uDeep:{value:C(deep)},uShal:{value:C(shal)},uLake:{value:d}};w.frustumCulled=true;return w}
// ------------------------------------------------------------------ sky dome
export function makeSky(){
 const m=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:true,depthFunc:THREE.LessEqualDepth,uniforms:{...U,uDisc:{value:1}},
  vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*1000.,1.);gl_Position=p.xyww;}`,
  fragmentShader:`#include <common>\nvarying vec3 vD;uniform sampler2D uDetail;uniform float uAurora,uDisc,uOver,uBow;uniform vec3 uCloudT,uCloudS,uUp;`+SKY_GLSL+`
  float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);float s=max(dot(d,uSun),0.);
  if(d.y>.02){vec2 q=d.xz/(d.y+.12);float a=texture2D(uDetail,q*.045+uTime*.0006).r*.6+texture2D(uDetail,q*vec2(.13,.19)+uTime*.0012).g*.4;float ci=smoothstep(.5,.78,a)*smoothstep(.02,.3,d.y)*.5;c=mix(c,mix(uCloudT,uCloudS,.25)*(.75+.5*pow(s,6.)),ci*(1.-uNight*.6));
   // evening: ripples of high cloud burn from the horizon up
   if(uUp.r>.01){float b=texture2D(uDetail,q*vec2(.09,.31)+uTime*.0007).b*.55+a*.6,rp=smoothstep(.42,.74,b)*smoothstep(.02,.16,d.y);c+=uUp*(rp*.6+ci*.6)*(.08+1.05*pow(.5+.5*dot(normalize(d.xz+1e-4),normalize(uSun.xz)),3.))*(1.-smoothstep(.35,.95,d.y));}}
  if(uNight>.05){vec3 g=floor(d*190.);float r=h31(g);vec3 o=fract(d*190.)-.5;float st=step(.9935,r)*smoothstep(.42,.0,length(o))*(.6+.4*sin(uTime*2.+r*900.));c+=vec3(.9,.95,1.)*st*uNight*1.7*smoothstep(0.,.25,d.y);
   if(uAurora>.01&&d.y>.05){float az=atan(d.x,-d.z);vec2 q=vec2(az*2.2,0.);float w=texture2D(uDetail,vec2(az*.35+uTime*.004,.3+uTime*.003)).r;float band=exp(-pow((d.y-.24-w*.34)/.075,2.));float rays=texture2D(uDetail,vec2(az*2.6+w*.4,uTime*.01)).g;float up=smoothstep(-.02,.22,d.y-.24-w*.34);c+=mix(vec3(.1,1.,.55),vec3(.55,.2,1.),clamp(up*1.6,0.,1.))*(band+smoothstep(.2,.0,abs(up-.4))*.25)*(.25+1.4*rays*rays)*uAurora*uNight*smoothstep(1.9,.8,abs(az))*.85;}}
  float disc=smoothstep(.99955,.99972,s);c+=uSunCol*disc*mix(9.,2.2,uNight)*uDisc*(1.-uOver);
  if(uOver>.005){vec2 q=d.xz/(max(d.y,0.)+.2);float a=texture2D(uDetail,q*.045+uTime*.0011).r*.6+texture2D(uDetail,q*.13-uTime*.0008).g*.28+texture2D(uDetail,q*.021+.3).r*.3;vec3 oc=mix(uCloudS*.62,uCloudT*.95,smoothstep(.36,.82,a));oc=mix(uHor,oc,smoothstep(.0,.3,d.y));c=mix(c,oc,uOver*smoothstep(-.02,.1,d.y));}
  if(uBow>.01&&d.y>-.02){float g=acos(clamp(-dot(d,uSun),-1.,1.)),x=(g-.705)/.045;vec3 b=clamp(vec3(1.-abs(x-.86)*2.6,1.-abs(x-.5)*2.6,1.-abs(x-.16)*2.6),0.,1.)+vec3(.35,0.,.4)*clamp(1.-abs(x-.02)*6.,0.,1.);float x2=(g-.89)/.075;vec3 b2=clamp(vec3(1.-abs(x2-.16)*2.6,1.-abs(x2-.5)*2.6,1.-abs(x2-.86)*2.6),0.,1.);c+=(b*.34+b2*.08+.05*(1.-smoothstep(.66,.72,g)))*uBow*dot(uHor,vec3(.33))*smoothstep(-.02,.08,d.y);}
  if(d.y<0.)c=mix(c,uHor*.75,smoothstep(0.,-.2,d.y));
  gl_FragColor=vec4(c,1.);}`}));
 m.frustumCulled=false;m.renderOrder=.8;return m}
// ------------------------------------------------------------------ clouds
export class Clouds{
 constructor(def,seed,cover=1,base=620){const r=rng(seed);const ps=[];const n=Math.round(46*cover);const span=def.size*.78;
  for(let i=0;i<n;i++){const cx=(r()-.5)*2*span,cz=(r()-.5)*2*span,cy=base+r()*260,sc=60+r()*120,k=9+(r()*8|0);for(let j=0;j<k;j++){const a=r()*TAU,q=Math.sqrt(r());const x=Math.cos(a)*q*sc*1.7,z=Math.sin(a)*q*sc*1.05,y=(1-q)*sc*.62*r()+r()*8;ps.push([cx+x,cy+y,cz+z,sc*(.62+.55*r())*(1.15-q*.5),r()*TAU,y/(sc*.5),r()])}}
  // a few towers among them
  {const r=rng(seed+91);for(let i=0;i<6;i++){const cx=(r()-.5)*2*span,cz=(r()-.5)*2*span,H=420+r()*380,W=130+r()*80;for(let j=0;j<24;j++){const t=Math.pow(r(),.8),a=r()*TAU,q=Math.sqrt(r())*W*(1.15-.55*t);ps.push([cx+Math.cos(a)*q,base-60+t*H,cz+Math.sin(a)*q*.8,W*(.62+.5*r())*(1.05-.35*t),r()*TAU,.2+t*1.1,r()])}}}
  this.ps=ps;this.span=span;const g=new THREE.InstancedBufferGeometry();const q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
  this.a=new THREE.InstancedBufferAttribute(new Float32Array(ps.length*4),4);this.b=new THREE.InstancedBufferAttribute(new Float32Array(ps.length*3),3);g.setAttribute('aA',this.a);g.setAttribute('aB',this.b);g.instanceCount=ps.length;
  this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U},vertexShader:`attribute vec4 aA;attribute vec3 aB;varying vec2 vU;varying vec3 vR,vB,vN;void main(){vB=aB;vU=uv;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);float c=cos(aB.x),s=sin(aB.x);vec2 p=mat2(c,s,-s,c)*position.xy;vec3 w=aA.xyz+(r*p.x+u*p.y*.82)*aA.w*2.;vN=r*p.x+u*p.y;vR=w-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:`#include <common>\nvarying vec2 vU;varying vec3 vR,vB,vN;uniform sampler2D uDetail;uniform vec3 uCloudT,uCloudS,uUp;`+SKY_GLSL+`void main(){vec2 p=vU*2.-1.;float r=length(p);float n=texture2D(uDetail,vU*.32+vB.z*3.7+uTime*.0012).r*.65+texture2D(uDetail,vU*.9+vB.z).g*.35;float a=smoothstep(1.,.25,r+(n-.5)*1.15)*.8*smoothstep(1.,.82,r);float dist=length(vR);a*=smoothstep(12.,90.,dist)*(1.-smoothstep(5200.,8200.,dist));if(a<.008)discard;
   float l=clamp(.42+dot(vN*2.,uSun)*.5+vB.y*.32+(n-.5)*.7,0.,1.);float back=pow(max(dot(normalize(vR),uSun),0.),12.);vec3 c=mix(uCloudS,uCloudT*1.12,l)+uGlow*back*(1.-a)*.9;c=mix(c,uCloudT,.12);c+=uUp*clamp(.62-vB.y*.5-vN.y*1.1,0.,1.)*(.35+.65*max(dot(normalize(vR),uSun),0.));
   float f=1.-exp(-pow(dist*uFogD*.72,1.5));c=mix(c,skyBase(normalize(vec3(vR.x,max(vR.y,0.),vR.z))),f);gl_FragColor=vec4(c,a);}`}));
  this.mesh.frustumCulled=false;this.mesh.renderOrder=5;this.t=0;this.fill(new THREE.Vector3())}
 fill(cam){const ps=this.ps;for(const p of ps){const dx=p[0]-cam.x,dy=p[1]-cam.y,dz=p[2]-cam.z;p.d=dx*dx+dy*dy+dz*dz}ps.sort((a,b)=>b.d-a.d);const A=this.a.array,B=this.b.array;for(let i=0;i<ps.length;i++){const p=ps[i];A[i*4]=p[0];A[i*4+1]=p[1];A[i*4+2]=p[2];A[i*4+3]=p[3];B[i*3]=p[4];B[i*3+1]=p[5];B[i*3+2]=p[6]}this.a.needsUpdate=this.b.needsUpdate=true}
 update(dt,cam){const s=this.span;for(const p of this.ps){p[0]+=dt*2.2;if(p[0]>s*1.2)p[0]-=s*2.4}if(++this.t%12==0)this.fill(cam)}
 dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose()}
}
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
  const c=this.g.cam,u=this.q.material.uniforms;R.setRenderTarget(this.rt);R.clear();R.render(this.g.scene,c);u.t.value=this.rt.texture;u.d.value=this.rt.depthTexture;u.uF.value=L.f;u.uK.value=L.k;u.uN.value=L.n;u.uC.value.set(c.near,c.far);u.uP.value.set(H/W/1000,1/1000);R.setRenderTarget(rb);this.q.render(R)}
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
  this.q1=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,defines:{N:n},vertexShader:PV,fragmentShader:Z+`uniform mat4 uIV;uniform vec3 uCP,uF;uniform float uHalf,uCShadow;uniform sampler2D uSh;uniform vec4 uSS;`+SKY_GLSL.replaceAll('cameraPosition','uCP')+`
   void main(){vec4 a=uIV*vec4(v*2.-1.,1.,1.);vec3 r=normalize(a.xyz/a.w-uCP);float D=min(z(v)/max(dot(r,uF),.1),4200.),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float t0=0.,L=0.,A=0.;for(int i=0;i<N;i++){float q=(float(i)+1.)/float(N),t1=D*q*q,t=mix(t0,t1,j),dt=t1-t0;t0=t1;vec3 p=uCP+r*t;float de=exp(-max(p.y,0.)/420.)*exp(-t*uFogD*1.1)*dt;float s=1.-(1.-cloudSun(p))*clamp(uCShadow*1.6,0.,1.);
     vec2 h=p.xz/(uHalf*2.)+.5;if(all(greaterThan(h,vec2(0.)))&&all(lessThan(h,vec2(1.))))s*=smoothstep(-6.,16.,p.y-textureLod(uSh,h,0.).r);
     A+=de;L+=de*s;}
    // light spilling past leaves and rooftops: follow the line from here to the sun and count the open sky on it
    float S=0.,W=0.;if(uSS.z>0.){vec2 e=uSS.xy-v;float g=length(e*vec2(uSS.w,1.));if(g<1.1){for(int i=0;i<N*2;i++){vec2 q=v+e*(float(i)+j)/float(N*2);float w=1.-.6*float(i)/float(N*2);if(all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.))))S+=w*step(.99995,textureLod(d,q,0.).r);W+=w;}S=S/W*exp(-g*3.4)*(1.-smoothstep(.8,1.1,g))*uSS.z;}W=step(.99995,textureLod(d,v,0.).r);}
    gl_FragColor=vec4(L,A,S,W);}`}));
  this.q2=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{d:u.d,uC:u.uC,uP:u.uP,t:{value:this.a.texture}},vertexShader:PV,fragmentShader:Z+`uniform sampler2D t;void main(){float c=z(v),w=0.;vec4 s=vec4(0.);for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 q=v+vec2(float(i),float(j))*uP;float k=max(0.,1.-abs(z(q)-c)/(c*.10+.5))+.001;s+=texture2D(t,q)*k;w+=k;}gl_FragColor=s/w;}`}))}
 setSize(w,h){w=Math.max(2,Math.round(w*this.k));h=Math.max(2,Math.round(h*this.k));this.a.setSize(w,h);this.b.setSize(w,h);this.u.uP.value.set(1/w,1/h)}
 render(R,wb,rb){const g=this.g,G=g.grade.uniforms,c=g.cam,u=this.u,on=!g.lens&&rb.depthTexture&&U.uInCave.value<.5&&U.uOver.value<.97&&U.uSh.value;G.uRayK.value=0;if(!on)return;
  u.d.value=rb.depthTexture;u.uC.value.set(c.near,c.far);u.uIV.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse);u.uCP.value.copy(c.position);c.getWorldDirection(u.uF.value);{const q=new THREE.Vector3().copy(U.uSun.value).multiplyScalar(5000).add(c.position).project(c);u.uSS.value.set(q.x*.5+.5,q.y*.5+.5,q.z<1&&Math.abs(q.x)<1.7&&Math.abs(q.y)<1.7?1-ss(1,1.7,Math.max(Math.abs(q.x),Math.abs(q.y))):0,c.aspect)}
  R.setRenderTarget(this.a);this.q1.render(R);R.setRenderTarget(this.b);this.q2.render(R);G.uRay.value=this.b.texture;G.uRayK.value=(1-U.uInCave.value*2)*(1-U.uOver.value)*(1-U.uNight.value*.55);G.uIV.value.copy(u.uIV.value);G.uCP.value.copy(c.position)}
 dispose(){this.a.dispose();this.b.dispose();this.q1.material.dispose();this.q2.material.dispose()}
}
export class Gfx{
 // gx: gives the player's own choices from the graphics page
 constructor(canvas,quality='high',gx=()=>({})){this.gx=gx;this.canvas=canvas;const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',logarithmicDepthBuffer:false});
  r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.NoToneMapping;r.outputColorSpace=THREE.LinearSRGBColorSpace;r.info.autoReset=false;
  this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(60,1,.35,16000);
  this.sky=makeSky();this.scene.add(this.sky);
  this.sun=new THREE.DirectionalLight('#fff',3);this.sun.castShadow=true;this.scene.add(this.sun,this.sun.target);this.hemi=new THREE.HemisphereLight('#fff','#888',.5);this.scene.add(this.hemi);
  this.pm=new THREE.PMREMGenerator(r);this.envS=new THREE.Scene();this.envSky=makeSky();this.envSky.material.uniforms.uDisc={value:0};this.envS.add(this.envSky);
  this.water=makeWater();this.scene.add(this.water);this.seaG='high';this.sky3=new Sky3(this);this.wisps=new Wisps();this.scene.add(this.wisps.m);this.scene.add(this.sky3.mesh);
  this.scale=1;this.setQuality(quality);this.wx=new Weather(this);addEventListener('resize',()=>this.resize())}
 setQuality(q){this.q=q;const gx=this.gx(),Q=this.Q=recipe(q,gx);this.lo=q==='low'||q==='lowest';if(Q.ms>this.maxMs())Q.ms=this.maxMs();Q.sh=Math.min(Q.sh,this.r.capabilities.maxTextureSize);this.sky3.steps(Q.steps);this.mirror?.dispose();this.mirror=Q.mir?new Mirror(this,Q.mir):null;HUMAN.lod=Q.tex?2:1;U.uRefl.value=Q.sea==='low'||Q.sea==='lowest'?0:1;U.uLow.value=this.lo?1:0;if(this.seaG!==Q.sea){this.seaG=Q.sea;this.water.geometry.dispose();this.water.geometry=seaGeometry(Q.sea)}this.water.material.uniforms.uStep.value=this.water.geometry.userData.step;U.uLod.value.set(...Q.near);
  this.sun.castShadow=!!Q.sh;this.sun.shadow.mapSize.set(Q.sh||1024,Q.sh||1024);if(this.sun.shadow.map){this.sun.shadow.map.dispose();this.sun.shadow.map=null}this.sun.shadow.bias=-.0004;this.sun.shadow.normalBias=.6;
  if(this.comp){this.comp.renderTarget1.dispose();this.comp.renderTarget2.dispose();this.bloom?.dispose();this.bloom=null;this.grade?.material.dispose()}
  const rt=new THREE.WebGLRenderTarget(4,4,{type:this.r.extensions.has('EXT_color_buffer_float')||this.r.extensions.has('EXT_color_buffer_half_float')?THREE.HalfFloatType:THREE.UnsignedByteType,samples:Q.ms});if(Q.ao||Q.ray)rt.depthTexture=new THREE.DepthTexture(4,4,THREE.FloatType);this.comp=new EffectComposer(this.r,rt);this.rp=new RenderPass(this.scene,this.cam);this.comp.addPass(this.rp);this.lp?.dispose();this.lp=new LensPass(this);this.comp.addPass(this.lp);this.ao?.dispose();this.ao=Q.ao?new AOPass(this):null;if(this.ao)this.comp.addPass(this.ao);this.rays?.dispose();this.rays=Q.ray?new RayPass(this,...Q.ray):null;if(this.rays)this.comp.addPass(this.rays);
  if(Q.bloom){this.bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.32,.65,1.05);if(q==='medium'){const f=this.bloom.setSize.bind(this.bloom);this.bloom.setSize=(w,h)=>f(w/2,h/2)}this.comp.addPass(this.bloom)}
  this.grade=new ShaderPass({uniforms:{tDiffuse:{value:null},uExp:{value:1},uVig:{value:.32},uSat:{value:.93},uFade:{value:0},uSpeed:{value:0},uT:U.uTime,uFlash:{value:0},uSunS:{value:new THREE.Vector3()},uAsp:{value:1},uGlowC:U.uGlow,uFrame:{value:0},uDrop:{value:0},uDropT:{value:0},uLook:{value:0},uEv:{value:1},uBri:{value:view('bri',gx)},uAO:{value:null},uAOk:{value:0},uRay:{value:null},uRayK:{value:0},uIV:{value:new THREE.Matrix4()},uCP:{value:new THREE.Vector3()},uSun:U.uSun,uSunCol:U.uSunCol,uFogD:U.uFogD,uMist:U.uMist,uSnow:U.uSnow},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform float uExp,uVig,uSat,uFade,uSpeed,uT,uFlash,uAsp,uDrop,uDropT,uLook,uEv,uBri,uAOk;uniform sampler2D uAO,uRay;uniform float uRayK,uFogD,uSnow;uniform mat4 uIV;uniform vec4 uMist;uniform vec3 uCP,uSun,uSunCol;uniform vec3 uSunS,uGlowC;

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
   void main(){vec2 p=v-.5;vec3 c;vec2 dr=vec2(0.);if(uDrop>.005){vec2 a=vec2(v.x*uAsp,v.y);dr=beads(a*9.,uDropT,uDrop*.34)+beads(a*17.+3.3,uDropT*1.3,uDrop*.42)*.8+runs(a,uDropT,uDrop);dr*=smoothstep(.0,.15,uDrop);}
   vec2 v0=v-dr*vec2(.055/uAsp,.055);if(uSpeed>.01){c=vec3(0.);for(int i=0;i<6;i++){c+=texture2D(tDiffuse,v0-p*uSpeed*.05*dot(p,p)*4.*float(i)/6.).rgb;}c/=6.;}else c=texture2D(tDiffuse,v0).rgb;{float q=dot(dr,dr);c*=1.-.42*smoothstep(.25,1.,q)+.0;c+=c*.5*smoothstep(.2,.75,dr.y)*step(.01,q);}
   c=max(c,0.);if(uAOk>0.)c*=mix(vec3(1.),mix(vec3(.10,.12,.17),vec3(1.),texture2D(uAO,v0).r),uAOk);
   if(uRayK>.01){vec4 w=uIV*vec4(v0*2.-1.,1.,1.);float mu=dot(normalize(w.xyz/w.w-uCP),uSun),ph=.05+.22*pow(.5+.5*mu,3.)+.62*pow(max(mu,0.),14.);vec4 r=texture2D(uRay,v0);
    float k=uFogD*1.5*(1.-.35*uSnow)+uMist.x*.0012,far=1.-exp(-r.x*k),all1=1.-exp(-r.y*k),near=r.z*(1.-.72*r.w);
    c*=1.-uRayK*.55*max(all1-far,0.)*(.35+.65*smoothstep(-.2,.9,mu));c+=uSunCol*uGlowC*ph*uRayK*(1.-.55*uSnow)*(max(far-all1*.55,0.)*.72+0.)+uSunCol*uGlowC*near*uRayK*.20;}
   if(uSunS.z>0.){vec2 q=(v-uSunS.xy)*vec2(uAsp,1.);float d=length(q);c+=uGlowC*uSunS.z*(.10*exp(-d*3.2)+.03*exp(-pow(abs(q.y)*26.,1.))*exp(-abs(q.x)*2.6));vec2 g=(v-.5)*vec2(uAsp,1.)+(uSunS.xy-.5)*vec2(uAsp,1.)*.55;float gd=length(g);c+=uGlowC*vec3(.6,.9,1.)*uSunS.z*.035*smoothstep(.13,.10,gd)*smoothstep(.02,.12,gd);vec2 g2=(v-.5)*vec2(uAsp,1.)+(uSunS.xy-.5)*vec2(uAsp,1.)*.25;c+=vec3(1.,.6,.4)*uSunS.z*.05*smoothstep(.035,.03,length(g2));}
   c*=uExp*uEv*uBri;c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);c=mix(c,c*c*(3.-2.*c),.42);
   c*=1.-uVig*smoothstep(.25,.95,length(p)*1.15);c=mix(c,vec3(1.),uFlash);c*=1.-uFade;
   c=mix(c*12.92,1.055*pow(max(c,vec3(1e-4)),vec3(1./2.4))-.055,step(.0031308,c));if(uLook>.5)c=film(c);c+=(h(v*917.+fract(uT))-.5)/255.;gl_FragColor=vec4(c,1.);}`});{const u=this.grade.uniforms;/* the pass copies what it is given, so tie these back to the live ones */Object.assign(u,{uT:U.uTime,uGlowC:U.uGlow,uSun:U.uSun,uSunCol:U.uSunCol,uFogD:U.uFogD,uMist:U.uMist,uSnow:U.uSnow})}this.comp.addPass(this.grade);this.resize()}
 // the most edge smoothing this graphics card can do on the kind of picture used here
 maxMs(){if(this._ms===undefined){const g=this.r.getContext(),n=g.getInternalformatParameter(g.RENDERBUFFER,this.r.extensions.has('EXT_color_buffer_float')||this.r.extensions.has('EXT_color_buffer_half_float')?g.RGBA16F:g.RGBA8,g.SAMPLES);this._ms=n?.length?Math.max(...n):0}return this._ms}
 // what an island was built with, to know when it has to be built again
 heavy(){return this.Q.veg+'/'+this.Q.tex}
 resize(){const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,2),p=(this.Q.res?Math.min((devicePixelRatio||1)*this.Q.res,Math.sqrt(16e6/(w*h))):Math.min(d,Math.sqrt(this.Q.mp*1e6/(w*h))))*this.scale;this.r.setPixelRatio(Math.max(.3,p));this.r.setSize(w,h,false);this.canvas.style.width='100%';this.canvas.style.height='100%';this.comp.setPixelRatio(Math.max(.3,p));this.comp.setSize(w,h);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();this.grade.uniforms.uAsp.value=w/h}
 big(w,h){this.r.setPixelRatio(1);this.r.setSize(w,h,false);this.canvas.style.width=this.canvas.style.height='100%';this.comp.setPixelRatio(1);this.comp.setSize(w,h)}
 fxLook(k,ev){const u=this.grade.uniforms;u.uLook.value=k;u.uEv.value=ev}
 // surface textures sized for the chosen quality
 async textures(){const t=this.Q.tex,S=[512,1024,1024][t],N=[256,512,1024][t];if(this.texS===S+'/'+N)return;await Promise.all([loadImages(),loadHuman()]);const a=buildArrays(S,N,[1,2,4][t]);U.uAlb.value?.dispose();U.uNor.value?.dispose();U.uAlb.value=a.alb;U.uNor.value=a.nor;U.uMean.value=a.mean;if(!this.texS){setAtlas(leafAtlas(512));this.grassT=grassAtlas(384)}this.texS=S+'/'+N}
 setTOD(name,hf){const t=this.tod=TOD[name];this.todName=name;const e=t.el*D2R,a=t.az*D2R;U.uSun.value.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e));
  U.uSunCol.value.set(t.sun).multiplyScalar(t.si);U.uZen.value.set(t.zen);U.uHor.value.set(t.hor);U.uGlow.value.set(t.glow);U.uFogD.value=t.fog;U.uNight.value=t.night;U.uAmb.value=t.amb;U.uCloudT.value.set(t.cloud);U.uCloudS.value.set(t.cshade);U.uCShadow.value=name==='night'?.15:.6;U.uCov.value=name==='overcast'?.4:.53;{const k=1-ss(.09,.40,U.uSun.value.y);U.uUp.value.copy(U.uGlow.value).multiply(C('#ffc49a')).multiplyScalar(name==='overcast'||name==='night'?0:k*(name==='dusk'?.72:.34));this.up0=U.uUp.value.clone()}
  this.sun.color.set(t.sun);this.sun.intensity=t.si;this.hemi.color.set(t.hor).lerp(C(t.hz?'#5f86c8':t.zen),(t.hz||.45)*.7);this.hemi.groundColor.set(t.gnd);for(const q of[this.hemi.color,this.hemi.groundColor]){const l=q.r*.25+q.g*.6+q.b*.15;q.lerp(new THREE.Color(l,l,l),t.night>.9?.15:.42)}this.hemi.intensity=t.amb*1.7;U.uHemiS.value.copy(this.hemi.color).multiplyScalar(t.amb*.62);U.uHemiG.value.copy(this.hemi.groundColor).multiplyScalar(t.amb*.5);this.grade.uniforms.uExp.value=t.exp;
  if(hf){if(U.uNM.value)U.uNM.value.dispose();U.uNM.value=bakeMaps(hf,U.uSun.value);U.uSh.value=shadowHeights(hf,U.uSun.value,U.uSh.value);if(this.hfT!==hf){this.hfT=hf;U.uHt.value?.dispose();const n=GRID+1,a=new Uint16Array(n*n);for(let i=0;i<a.length;i++)a[i]=THREE.DataUtils.toHalfFloat(hf.H[i]);const t=new THREE.DataTexture(a,n,n,THREE.RedFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;U.uHt.value=t;this.rel?.dispose();this.rel=bakeRelief(this.r,t,hf,this.Q.tex?2048:1024);U.uRel.value=this.rel.texture}}
  if(this.env)this.env.dispose();this.env=this.pm.fromScene(this.envS,0,.1,100);this.scene.environment=this.env.texture;this.scene.environmentIntensity=.55;this.wx?.snap()}
 frame(dt,focus,shadowR=70){shadowR*=this.Q.shr;const c=this.cam;{const n=clamp(focus.distanceTo(c.position)*.08,.35,.9);if(Math.abs(n-c.near)>.04){c.near=n;c.updateProjectionMatrix()}}U.uTime.value+=dt;this.water.position.set(c.position.x,0,c.position.z);
  const s=this.sun.shadow.camera;if(this.sr!==shadowR){this.sr=shadowR;s.left=s.bottom=-shadowR;s.right=s.top=shadowR;s.near=1;s.far=1200;s.updateProjectionMatrix()}
  U.uShR.value.set(focus.x,focus.y,focus.z,this.Q.sh?shadowR:.01);const tx=shadowR*2/this.sun.shadow.mapSize.x;const f=focus;const L=U.uSun.value;/* texel snap */const m=this._m||(this._m=new THREE.Matrix4());m.lookAt(L,new THREE.Vector3(),new THREE.Vector3(0,1,0));const inv=m.clone().transpose();const p=f.clone().applyMatrix4(inv);p.x=Math.round(p.x/tx)*tx;p.y=Math.round(p.y/tx)*tx;p.applyMatrix4(m);this.sun.target.position.copy(p);this.sun.position.copy(p).addScaledVector(L,600);
  const v=L.clone().multiplyScalar(5000).add(c.position).project(c);const vis=v.z<1&&Math.abs(v.x)<1.15&&Math.abs(v.y)<1.15&&!this.sunBlocked;this.sunV=lerp(this.sunV||0,vis?1:0,.12);this.grade.uniforms.uSunS.value.set(v.x*.5+.5,v.y*.5+.5,this.sunV*(1-U.uNight.value)*(1-U.uInCave.value)*(1-U.uOver.value));
  this.rp.enabled=!this.lens;this.r.info.reset();{const z=this.r.getDrawingBufferSize(this._v2||(this._v2=new THREE.Vector2()));this.sky3.render(c,z.x,z.y)}this.mirror?.render(this.r);this.comp.render(dt)}
}
