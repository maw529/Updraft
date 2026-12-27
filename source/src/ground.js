// Terrain surface shader: photographed layers tinted by each island's colour map, triplanar cliffs, baked and tree shadows.
import {GUST_GLSL,JET_GLSL} from './gust.js';
import {POOL_GLSL} from './stormlight.js';
import {DRIFT_GLSL} from './wild.js';
import {CAVE_GLSL} from './cavecut.js';
export const GROUND={vpars:'varying vec3 vWp;varying float vSk;attribute vec3 aM;uniform vec3 uTL;',
// each vertex slides onto the next coarser grid before that grid takes over, so shapes never jump
vert:'{float D=distance(cameraPosition,position);vec3 k=smoothstep(uTL*.72,uTL,vec3(D));transformed.y+=aM.x*k.x+aM.y*k.y+aM.z*k.z;}vWp=transformed;vSk=normal.x;',
fpars:JET_GLSL+CAVE_GLSL+`varying vec3 vWp;varying float vSk;precision highp sampler2DArray;uniform sampler2DArray uAlb,uNor;uniform vec3 uMean[16];uniform sampler2D uDetail,uNM,uCol,uTS,uRel,uHt;uniform vec4 uRockC;float gCav=.5;uniform float uHalf,uSnow,uCShadow,uWet,uSoft,uOver,uRain;uniform vec3 uCloudT,uCloudS;float gPud=0.;`+GUST_GLSL+`uniform vec3 uRock;uniform vec2 uRockL;uniform vec4 uShR;
#ifndef MINQ
uniform sampler2D uCan,uSea;`+DRIFT_GLSL+`
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
#endif
uniform sampler2D uFoamT,uLit;float gCau=0.,gWetB=0.;float gBake=1.,gRock=0.,gNear=0.,gRough=.95,gSnowW=0.;vec3 gN,gP=vec3(0.);vec2 gX,gY;
`+POOL_GLSL+`
vec3 lay(float l,vec2 uv,vec2 dx,vec2 dy){vec3 c=textureGrad(uAlb,vec3(uv,l),dx,dy).rgb,m=uMean[int(l)];const vec3 L=vec3(.25,.65,.1);return mix(vec3(dot(c,L)/dot(m,L)),min(c/m,vec3(3.)),.22);}
// one ground layer: close detail up close, larger tiles further out so repetition never lines up
#ifdef MINQ
#define NOR(u,x,y) vec3(.5)
#else
#define NOR(u,x,y) textureGrad(uNor,u,x,y).rgb
#endif
#ifdef LOWQ
// cheap path: one scale at a time, no small bumps
vec3 flat2(float l,float s,float far,float w,inout vec2 n,inout float h){h+=w*.5;float f=smoothstep(.3,.7,far);vec3 a=f<.99?lay(l,vWp.xz*s,gX*s,gY*s):vec3(0.),b=f>.01?lay(l,vWp.xz*s*.137,gX*s*.137,gY*s*.137):vec3(0.);return mix(a,b,f);}
#else
vec3 flat2(float l,float s,float far,float w,inout vec2 n,inout float h){vec2 p=vWp.xz;vec2 q=mat2(.86,.51,-.51,.86)*p;vec2 qx=mat2(.86,.51,-.51,.86)*gX,qy=mat2(.86,.51,-.51,.86)*gY;
 vec3 b=lay(l,q*s*.137,qx*s*.137,qy*s*.137);if(far<.97){vec3 a=lay(l,p*s,gX*s,gY*s);b=mix(a*mix(vec3(1.),b,.55),b,far);vec3 m=textureGrad(uNor,vec3(p*s,l),gX*s,gY*s).rgb;n+=w*(1.-far)*vec2(m.r*2.-1.,1.-m.g*2.);h+=w*m.b*(1.-far);}
 if(far>=.25){vec3 m2=textureGrad(uNor,vec3(q*s*.137,l),qx*s*.137,qy*s*.137).rgb;n+=w*.6*smoothstep(.25,.6,far)*vec2(m2.r*2.-1.,1.-m2.g*2.);h+=w*m2.b*far;}return b;}
#endif`,
frag:`
#ifdef HOLES
 if(cavNear(vWp)&&cavF(vWp)<-.2)discard;
 // the curtains that close the seams between tiles must not hang into the cave
 if(vSk>.01&&(uInCave>.05||cavNear(vWp)||textureLod(uHt,vWp.xz/(uHalf*2.)+.5,0.).r-vWp.y>6.&&distance(cameraPosition,vWp)<700.))discard;
#endif
 vec2 tuv=vWp.xz/(uHalf*2.)+.5;vec4 nm=texture2D(uNM,tuv);gN=vec3(nm.r*2.-1.,0.,nm.g*2.-1.);gN.y=sqrt(max(.02,1.-dot(gN.xz,gN.xz)));gBake=mix(nm.b,1.,uSoft);vec4 rl4=texture2D(uRel,tuv);vec3 gM=gN;gN=vec3(rl4.r*2.-1.,0.,rl4.g*2.-1.);gN.y=sqrt(max(.02,1.-dot(gN.xz,gN.xz)));gCav=rl4.b;float run=rl4.a*2.-1.;
 float dist=length(vViewPosition);gNear=1.-smoothstep(60.,420.,dist);gX=dFdx(vWp.xz);gY=dFdy(vWp.xz);float hx=dFdx(vWp.y),hy=dFdy(vWp.y);
 vec4 d1=texture2D(uDetail,vWp.xz*.115),d2=texture2D(uDetail,vWp.xz*.013),d3=texture2D(uDetail,vWp.xz*.0031);
 vec3 base=texture2D(uCol,tuv+(d1.rg-.5)*.0007).rgb;float slope=1.-mix(gM.y,gN.y,.55);
 float ks=slope+(d1.r-.5)*.14+(d2.r-.5)*.22-uSnow*(.1+.12*smoothstep(250.,700.,vWp.y)*d2.b);
 float far=smoothstep(28.,190.,dist);
 float mx=max(base.r,base.b),grey=1.-smoothstep(.03,.12,(max(mx,base.g)-min(min(base.r,base.g),base.b))/max(mx,.02));
 float wG=smoothstep(-.02,.035,base.g-mx*.93+(d1.r-.5)*.03-.14*max(0.,base.r-base.g*.98)*step(.001,base.r)/max(base.r,.02)*4.*(1.-smoothstep(5.,11.,vWp.y)))*(1.-uSnow);float wS=(1.-wG)*(1.-smoothstep(5.,9.,vWp.y+(d2.r-.5)*4.))*(1.-uSnow)*(1.-grey);float wA=(1.-wG)*(1.-uSnow)*grey*(1.-wS);float wN=uSnow*smoothstep(.3,.55,base.b);float sea=smoothstep(-.6,-1.6,vWp.y),bed=sea*(1.-smoothstep(.10,.30,dot(base,vec3(.3,.6,.1))));wG*=1.-sea;wA*=1.-sea;wS=mix(wS,1.,sea);wN*=1.-sea;float wD=max(0.,1.-wG-wS-wA-wN);
 base*=1.+(d2.g-.5)*.45*(1.-wA)+(d3.r-.5)*.5*(1.-uSnow);base=mix(base,base*vec3(1.2,1.03,.72),clamp((d3.g-.46)*2.6,0.,1.)*wG);
 if(wG>.01){float hol=clamp((.5-gCav)*2.4+run*.5,-1.,1.);base*=1.-wG*.30*max(hol,0.);base=mix(base,base*vec3(1.26,1.08,.80),wG*.75*max(-hol,0.));
  float cl=texture2D(uDetail,vWp.xz*.031).r*.6+texture2D(uDetail,vWp.xz*.083).g*.4,md=smoothstep(35.,130.,dist)*(1.-smoothstep(900.,2600.,dist));cl+=(d1.r-.5)*.22;float bush=smoothstep(.5,.78,cl+max(hol,0.)*.12);base*=1.-wG*md*bush*.34;}
#ifndef MINQ
 // coral heads and dark hollows between them, seen from the air
 if(bed>.01){float q=texture2D(uDetail,vWp.xz*.047).r*.36+texture2D(uDetail,mat2(.8,.6,-.6,.8)*vWp.xz*.0313).g*.36+d1.g*.32,f=bed*(1.-smoothstep(500.,1500.,dist)),live=smoothstep(.95,1.25,base.r/max(base.g,.01));base*=1.-f*.55*smoothstep(.50,.36,q);base=mix(base,mix(vec3(.30,.19,.08),mix(vec3(.24,.14,.20),vec3(.20,.24,.12),smoothstep(.4,.6,d3.b)),smoothstep(.42,.6,d2.g))*(.7+.7*d1.r),f*live*smoothstep(.55,.68,q)*.75);}
#endif
 vec3 rat=vec3(0.);vec2 nd=vec2(0.);float hh=0.;
 if(wG>.01){
#ifdef LOWQ
 rat+=wG*flat2(0.,.21,far,wG,nd,hh);
#else
 float m=smoothstep(.45,.58,d2.b*.6+d3.b*.4);if(far>.97)m=step(.5,m);if(m<.98)rat+=wG*(1.-m)*flat2(0.,.21,far,wG*(1.-m),nd,hh);if(m>.02)rat+=wG*m*mix(vec3(1.),flat2(1.,.12,far,wG*m,nd,hh),.8);
#endif
 }
 if(wS>.01){rat+=wS*mix(vec3(1.),flat2(3.,.24,far,wS*.35,nd,hh),.5);
  // wind ripples, dying out with distance
  float rf=(1.-smoothstep(25.,95.,dist))*wS*smoothstep(.35,.6,d2.g+.1)*smoothstep(.9,2.4,vWp.y);if(rf>.01){vec2 rd=vec2(.83,.55);float ph=dot(vWp.xz,rd)*9.+d2.r*26.+d3.g*40.+d1.r*2.6,am=.55+.5*d1.b;nd+=rd*cos(ph)*rf*am*.42;rat*=1.+sin(ph)*rf*am*.07;}}
 if(wD>.01)rat+=wD*flat2(2.,.27,far,wD,nd,hh);
 if(wA>.01)rat+=wA*flat2(15.,.3,far,wA*.5,nd,hh);
 if(wN>.01){rat+=wN*mix(vec3(1.),flat2(7.,.09,far,wN*1.4,nd,hh),.7);gSnowW=wN;}
 base*=mix(vec3(1.),rat,.92);gP=vec3(nd.x,0.,nd.y);

#ifndef MINQ
 {float sc=smoothstep(.1,.2,ks+(d1.g-.5)*.1)*wG*(1.-smoothstep(.0,.35,run))*.85;if(sc>.01){vec2 n2=vec2(0.);float h2=0.;vec3 so=flat2(2.,.27,far,1.,n2,h2);vec3 sl=mix(vec3(dot(base,vec3(.3,.6,.1)))*vec3(1.25,1.02,.74),uRock*uRock*1.15,.45);sc*=smoothstep(.25,.6,sc+h2*.35);base=mix(base,sl*so,sc);nd=mix(nd,n2,sc);wG*=1.-sc;}}
#endif
#ifndef MINQ
 if(wG>.02||wD+wS>.3&&vWp.y<4.){vec4 cn=texture2D(uCan,tuv);
  // what the trees have dropped: single leaves close by, their colour further off
  float lit=wG*smoothstep(.18,.7,cn.a+(d1.r-.5)*.55+(d2.g-.5)*.3)*.82;if(lit>.01){vec3 lc=cn.rgb*cn.rgb,mul=lc*(.34+.3*d1.g);float nr=1.-smoothstep(9.,34.,dist);
   if(nr>.01){vec3 near=lc*(.20+.14*d1.r);for(int i=0;i<2;i++){vec2 q=vWp.xz*(i==0?4.6:7.1)+float(i)*3.7,id=floor(q);float a=h1(id)*6.283,b=h1(id+7.1);vec2 f=fract(q)-.5-(vec2(b,h1(id+3.3))-.5)*.45;f=mat2(cos(a),sin(a),-sin(a),cos(a))*f;float e=1.-smoothstep(.8,1.,length(f*vec2(2.7,4.9-2.*abs(f.x))));near=mix(near,lc*mix(vec3(.5,.42,.34),vec3(1.2,1.25,1.05),fract(b*9.7))*(.72+.5*smoothstep(.0,.12,abs(f.y))),e*step(.16,fract(b*5.3)));}mul=mix(mul,near,nr);}
   base=mix(base,mul,lit*mix(.62,.86,nr));nd*=1.-.4*lit;}
  // meadows in flower, seen from further away than the plants are drawn
  float fl=drift(vWp.xz)*wG*(1.-smoothstep(.1,.5,cn.a))*smoothstep(.72,.84,gM.y)*smoothstep(30.,110.,dist)*(1.-smoothstep(1500.,3200.,dist));if(fl>.01)base=mix(base,bloomCol(bloomKind(vWp.xz))*.62,fl*smoothstep(.36,.66,d1.g*.55+d1.r*.45)*.55);
  // dark wet mud and washed pebbles along quiet water
  if(vWp.y<4.5&&vWp.y>-.6){vec4 se=texture2D(uSea,tuv);float bk=smoothstep(-15.,-1.5,se.r+(d2.r-.5)*9.)*(1.-smoothstep(.2,.7,se.b))*(1.-uSnow)*(1.-.75*wS)*(1.-wA);if(bk>.01){float pb=smoothstep(.62,.74,d1.b+(hh-.5)*.3);base=mix(base,mix(vec3(.105,.078,.05)*(.7+.6*d1.r),vec3(.24,.23,.21)*(.6+.8*d1.g),pb*.6),bk*.82);gWetB=bk*(1.-.5*pb);wG*=1.-bk;}}}
#endif
 gRock=smoothstep(.2,.36,ks+(hh-.5)*.12*(1.-far))*step(.6,vWp.y+d1.r);gRough=mix(.96,.62,wN);
 if(gRock>.002){vec3 bw=pow(abs(gN),vec3(6.));bw/=bw.x+bw.y+bw.z;
#ifdef LOWQ
 #ifdef MINQ
 bw=max(bw-.4,0.)+1e-4;
#else
 bw=max(bw-.22,0.);
#endif
 bw/=bw.x+bw.y+bw.z;
#endif
vec3 rk=vec3(1.),pn=vec3(0.);float hr=0.;float rl=d3.b+d2.r*.5>.72?uRockL.y:uRockL.x;
  for(int k=0;k<2;k++){float s=k==0?.085:.0125;float wk=k==0?1.-smoothstep(60.,460.,dist):1.;if(wk<.01)continue;
#ifdef LOWQ
 wk=k==0?1.-smoothstep(70.,150.,dist):smoothstep(55.,120.,dist);if(wk<.02)continue;
#endif
vec3 r=vec3(0.);vec3 q=vec3(0.);float hq=0.;
   if(bw.x>.08){vec2 u=vec2(vWp.z,-vWp.y)*s,x=vec2(gX.y,-hx)*s,y=vec2(gY.y,-hy)*s;r+=bw.x*lay(rl,u,x,y);vec3 m=NOR(vec3(u,rl),x,y);q+=bw.x*vec3(0.,m.g*2.-1.,m.r*2.-1.);hq+=bw.x*m.b;}
   if(bw.z>.08){vec2 u=vec2(vWp.x,-vWp.y)*s+.37,x=vec2(gX.x,-hx)*s,y=vec2(gY.x,-hy)*s;r+=bw.z*lay(rl,u,x,y);vec3 m=NOR(vec3(u,rl),x,y);q+=bw.z*vec3(m.r*2.-1.,m.g*2.-1.,0.);hq+=bw.z*m.b;}
   if(bw.y>.08){vec2 u=vWp.xz*s,x=gX*s,y=gY*s;r+=bw.y*lay(rl,u,x,y);vec3 m=NOR(vec3(u,rl),x,y);q+=bw.y*vec3(m.r*2.-1.,0.,1.-m.g*2.);hq+=bw.y*m.b;}
   r/=max(.5,bw.x*step(.08,bw.x)+bw.y*step(.08,bw.y)+bw.z*step(.08,bw.z));
   if(k==0){rk=mix(vec3(1.),r,wk);pn=q*wk;hr=hq*wk;}else{
#ifdef LOWQ
 rk*=mix(vec3(1.),r,.85*wk);pn+=q*1.5*wk;hr=mix(hr,hq,wk);
#else
 rk*=mix(vec3(1.),r,.85);pn+=q*1.5;hr=mix(hq,hr,wk*.6);
#endif
 }}
  float ly=vWp.y*.075+(d2.g-.5)*1.6+(d3.r-.5)*6.;float lk=floor(ly),lf=fract(ly);float lh=fract(sin(lk*12.9898)*43758.5453),lh2=fract(sin((lk+1.)*12.9898)*43758.5453);float lay1=mix(lh,lh2,smoothstep(.82,1.,lf));float band=(.8+.36*lay1)*(1.-.22*smoothstep(.12,.0,abs(lf-.9))*uRockC.w);
  vec3 rc=mix(uRock*uRock,uRockC.rgb,lay1*uRockC.w);rc=mix(rc,texture2D(uCol,tuv).rgb*.8,uRockL.x>4.5&&uSnow<.5&&uHalf>2500.?.55:0.);vec3 rock=rc*rk*band*(.78+.4*d3.g);rock=mix(rock,rock*vec3(1.1,1.,.88),d2.b*.5);rock*=mix(.68,1.2,smoothstep(.1,.9,gCav));rock=mix(rock,rock*vec3(.7,.73,.7),smoothstep(.2,.9,run)*.45);
  // moss and snow settle on ledges
  float ledge=smoothstep(.62,.86,gN.y+pn.y*.35+(hr-.5)*.4);if(uSnow>.5){rock=mix(rock,vec3(.8,.86,.93),ledge*.9);gSnowW=max(gSnowW*(1.-gRock),ledge*gRock);}
  float k=smoothstep(.0,1.,gRock+(hr-.5)*.5*gRock*(1.-gRock)*4.);base=mix(base,rock,k);gP=mix(gP,pn*1.25,k);gRough=mix(gRough,.86,k);gRock=k;}
 diffuseColor.rgb=base*(1.-.13*uSnow*gSnowW);float wet=(1.-smoothstep(.15,1.9,vWp.y+(d2.r-.5)*1.4))*step(-.5,vWp.y);diffuseColor.rgb*=1.-.5*wet;gRough=mix(gRough,.32,max(wet*.8,gWetB*.8));
 float gs=gustAt(vWp.xz)*wG*(1.-gRock);diffuseColor.rgb=mix(diffuseColor.rgb*(1.+gs*.8*(.7+d2.r*.6)),vec3(dot(diffuseColor.rgb,vec3(.4,.55,.05)))*vec3(1.5,1.55,1.2),gs*.32);
 if(vWp.y<0.){float dp=-vWp.y;diffuseColor.rgb*=exp(-dp*vec3(.26,.055,.04));
#ifndef MINQ
  float cf=(1.-smoothstep(110.,420.,dist))*smoothstep(.05,.7,dp)*exp(-dp*.11);if(cf>.01){vec2 q=vWp.xz+d1.rg*1.6;float a=texture2D(uFoamT,q*.083+uTime*vec2(.0105,.0062)).r,b=texture2D(uFoamT,mat2(.81,.59,-.59,.81)*q*.097-uTime*vec2(.0083,-.0094)).r;gCau=cf*(pow(min(a,b)*1.55,2.2)*2.7-.22);}
#endif
 }
 if(uWet>.01){float w=uWet*(1.-uSnow),pd=smoothstep(.56,.66,d2.b*.55+d1.g*.45)*(1.-smoothstep(.015,.05,slope))*(1.-gRock)*(1.-.93*wG);diffuseColor.rgb*=1.-w*mix(.26,.5,pd);gPud=w*pd*step(.05,vWp.y);gRough=mix(gRough,mix(.62,.08,pd),w);gP*=1.-w*pd;}`,
normal:`vec3 nW=gN;nW=normalize(nW+gP*mix(1.05,.5,smoothstep(400.,2600.,length(vViewPosition))));normal=normalize((viewMatrix*vec4(nW,0.)).xyz);`,

light:`vec3 Vv=normalize(vViewPosition);vec3 Lv=(viewMatrix*vec4(uSun,0.)).xyz;
#ifndef LOWQ
 if(gRough<.8){float sm=1.-gRough;float hv=max(dot(normal,normalize(Lv+Vv)),0.);reflectedLight.directDiffuse+=uSunCol*pow(hv,mix(12.,70.,sm))*sm*.22*step(0.,dot(normal,Lv));}
#endif
 float cs=1.-cloudSun(vWp);float fr=smoothstep(uShR.w*.72,uShR.w*.98,distance(vWp,uShR.xyz));float ts=mix(1.,texture2D(uTS,tuv).r,fr);
 reflectedLight.directDiffuse*=gBake*ts*(1.-uCShadow*cs)*(1.+gCau);reflectedLight.indirectDiffuse*=clamp(1.+dot(gP,vec3(.5,.8,.35)),.25,1.9);{vec3 bc=textureLod(uCol,tuv,5.).rgb;reflectedLight.indirectDiffuse+=diffuseColor.rgb*uSunCol*(1.-.5*uCShadow*cs)*(.016+.07*gRock+bc*(.05+.55*(1.-nW.y))*(max(uSun.y,0.)+.12)*(1.-.8*uSnow))*(1.+gP.y*.6-gP.x*.4);}float cv=smoothstep(.05,.62,gCav);reflectedLight.indirectDiffuse*=mix(.68,1.05,cv);reflectedLight.directDiffuse*=mix(.84,1.,cv);reflectedLight.indirectDiffuse*=(.84+.16*gBake)*(.88+.12*ts);
 if(uWet>.01&&uSnow<.5){vec3 rl=cameraPosition-vWp;float dd=length(rl);vec3 V2=rl/max(dd,.01);if(gPud>.02&&dd<900.){vec4 q=pool(vWp,V2,dd);float k=gPud*clamp(q.a*1.25+.08,0.,1.)*(1.-smoothstep(500.,900.,dd));reflectedLight.directDiffuse*=1.-k;reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,q.rgb,k);}
  // a wet skin on everything else catches the sky at low angles
  reflectedLight.indirectDiffuse+=skyBase(vec3(0.,.35,.94))*pow(1.-max(dot(V2,nW),0.),4.)*uWet*.14*(1.-gPud);}
 if(uJet.w>.004)reflectedLight.directDiffuse+=(diffuseColor.rgb*(3.2+7.*uNight)+.02)*jetL(vWp,nW);
 if(uNight>.02)reflectedLight.indirectDiffuse+=diffuseColor.rgb*texture2D(uLit,tuv).rgb*uNight*1.7*(1.+gP.x*.3+gP.z*.2);
 if(gSnowW>.3){float sp=step(.988,texture2D(uDetail,vWp.xz*.35).a)*gNear;reflectedLight.directDiffuse+=sp*uSunCol*.7*gBake*gSnowW;}`};
