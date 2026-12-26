// The human figure: a real body, face, hands, boots and clothes with folds, moved by a skeleton.
// Shapes come from assets/human.bin (made by tools/human, from the CC0 MakeHuman base mesh). Front is -z, metres, origin between the hips.
import * as THREE from 'three';
import BIN from '../assets/human.bin';import faceA from '../assets/face_a.webp';import faceN from '../assets/face_n.webp';import faceH from '../assets/face_h.webp';
import {patch,U} from './gfx.js';
import {clamp,lerp,ss} from './util.js';
let D=null,H=null;const memo=new Map(),TX={a:{value:null},n:{value:null},h:{value:null}};
export async function loadHuman(){if(H)return;
 const buf=await new Response(new Blob([BIN]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=new DataView(buf).getUint32(0,true);H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));D=new Uint8Array(buf,4+n);
 if(typeof Image==='undefined')return;const im=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const t=new THREE.Texture(i);t.flipY=false;t.anisotropy=4;t.needsUpdate=true;ok(t)};i.onerror=()=>no(new Error('A face texture could not be read'));i.src=u});[TX.a.value,TX.n.value,TX.h.value]=await Promise.all([faceA,faceN,faceH].map(im))}
// arrays are stored column by column, delta coded, low bytes before high bytes
function get(k){let a=memo.get(k);if(a)return a;const [o,n,c,d]=H[k],m=n*c;a=new Int16Array(m);for(let j=0;j<c;j++){let v=0;for(let i=0;i<n;i++){const q=o+j*n+i,x=D[q]|D[q+m]<<8;v=d?(v+x)&65535:x;a[i*c+j]=v<<16>>16}}memo.set(k,a);return a}
export const joints=s=>H.joints[s],grips=s=>H.grip[s],soles=s=>H.sole[s],eyesOf=s=>H.eye[s],rowsOf=k=>H[k];
const REAL={slim:1,broad:1};
// a part in its resting pose: base shape plus weighted changes
export function shape(name,s,mix={}){const b=get(name+'.'+s),k=1/H.sc,P=new Float32Array(b.length);for(let i=0;i<b.length;i++)P[i]=b[i]*k;for(const m in mix)if(mix[m]){const key=REAL[m]?`${name}.${s}.${m}`:`${name}.${m}`;if(!H[key])continue;const d=get(key),w=mix[m]*k;for(let i=0;i<d.length;i++)P[i]+=d[i]*w}return P}
export function normals(P,Q,n=P.length/3){const N=new Float32Array(P.length);for(let f=0;f<Q.length;f+=4){const a=Q[f]*3,b=Q[f+1]*3,c=Q[f+2]*3,d=Q[f+3]*3,ux=P[c]-P[a],uy=P[c+1]-P[a+1],uz=P[c+2]-P[a+2],vx=P[d]-P[b],vy=P[d+1]-P[b+1],vz=P[d+2]-P[b+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const i of[a,b,c,d]){N[i]+=x;N[i+1]+=y;N[i+2]+=z}}
 for(let i=0;i<n*3;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}return N}
export const quads=k=>get(k),skinOf=n=>[get(n+'.si'),get(n+'.sw')];
// how far each point stands proud of its neighbours: worn edges are lighter, creases darker
export function curvature(P,N,Q){const n=P.length/3,A=new Float32Array(n*3),C=new Uint8Array(n),o=new Float32Array(n);for(let f=0;f<Q.length;f+=4)for(let k=0;k<4;k++){const i=Q[f+k],a=Q[f+(k+1&3)]*3,b=Q[f+(k+3&3)]*3;A[i*3]+=P[a]+P[b];A[i*3+1]+=P[a+1]+P[b+1];A[i*3+2]+=P[a+2]+P[b+2];C[i]+=2}
 for(let i=0;i<n;i++){const c=C[i]||1,j=i*3;o[i]=((P[j]-A[j]/c)*N[j]+(P[j+1]-A[j+1]/c)*N[j+1]+(P[j+2]-A[j+2]/c)*N[j+2])}
 for(let r=0;r<2;r++){const S=new Float32Array(n);for(let f=0;f<Q.length;f+=4)for(let k=0;k<4;k++)S[Q[f+k]]+=o[Q[f+(k+1&3)]]+o[Q[f+(k+3&3)]];for(let i=0;i<n;i++)o[i]=.4*o[i]+.6*S[i]/(C[i]||1)}return o}
// joins parts into one skinned geometry. part: {P,N,Q,si,sw,L (4 per point),uv,keep(face)}
export function join(parts,morphs=0){let nv=0;for(const p of parts)nv+=p.P.length/3;const P=new Float32Array(nv*3),N=new Float32Array(nv*3),L=new Float32Array(nv*4),UV=new Float32Array(nv*2),I=[],si=new Uint8Array(nv*4),sw=new Uint8Array(nv*4),M=Array.from({length:morphs},()=>new Float32Array(nv*3));let o=0;
 for(const p of parts){const n=p.P.length/3;P.set(p.P,o*3);N.set(p.N,o*3);if(p.L)L.set(p.L,o*4);if(p.uv)UV.set(p.uv,o*2);for(let i=0;i<n*4;i++){si[o*4+i]=p.si[i];sw[o*4+i]=p.sw[i]}p.M?.forEach((m,j)=>M[j].set(m,o*3));const Q=p.Q;for(let f=0;f<Q.length;f+=4){const a=Q[f],b=Q[f+1],c=Q[f+2],d=Q[f+3];if(p.keep&&!p.keep(a,b,c,d))continue;I.push(a+o,b+o,c+o,a+o,c+o,d+o)}o+=n}
 const g=new THREE.BufferGeometry(),A=(k,a,n,z)=>g.setAttribute(k,new THREE.BufferAttribute(a,n,z));A('position',P,3);A('normal',N,3);A('aL',L,4);A('uv',UV,2);A('skinIndex',si,4);A('skinWeight',sw,4,true);g.setIndex(nv>65535?new THREE.Uint32BufferAttribute(I,1):new THREE.Uint16BufferAttribute(I,1));
 if(morphs){g.morphAttributes.position=M.map(m=>new THREE.BufferAttribute(m,3));g.morphTargetsRelative=true}g.computeBoundingSphere();g.boundingSphere.radius*=1.6;return g}
// ------------------------------------------------------------------ materials
const own=(m,u)=>{const o=m.onBeforeCompile;m.onBeforeCompile=s=>{o(s);Object.assign(s.uniforms,u)};m.userData.u=u;return m};
const COMMON=`precision highp sampler2DArray;uniform sampler2DArray uAlb,uNor;uniform vec3 uMean[16];uniform sampler2D uDetail;uniform float uWet;varying vec3 vB,vBn;varying vec4 vL;
vec4 tri3(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}
float hB=0.;vec3 bumpN(vec3 n,float h){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);vec3 r=abs(d)*n-g;float l=dot(r,r);return l>1e-24?r*inversesqrt(l):n;}
float ln(float x,float w){float a=fwidth(x);return 1.-smoothstep(w,w+a+1e-6,abs(x));}`;
const VERT='attribute vec4 aL;varying vec3 vB,vBn;varying vec4 vL;';
// outfit numbers: 0 flight suit, 1 bomber, 2 sheepskin, 3 down, 4 racing, 5 shirt and waistcoat. kinds in vL.z: 0 top, 1 trousers, 2 boot, 3 glove, 4 sole, 5 waistcoat
export function clothMat(u){return own(patch(new THREE.MeshStandardMaterial({roughness:.8,metalness:0}),{key:'cloth',vpars:VERT,vert:'vB=position;vBn=normal;vL=aL;',
 fpars:COMMON+`uniform vec3 cTop,cLeg,cTrim,cBoot,cGlove,cArm,cSkin,cPant;uniform vec4 uK,uY,uX;uniform vec2 uNk;float rG=.8,sH=0.;vec3 gC=vec3(0.);`,
 frag:`{int k=int(vL.z+.5),O=int(uK.x+.5);vec3 w=pow(abs(normalize(vBn)),vec3(4.));w/=w.x+w.y+w.z;float t=vL.x,o=vL.y,cv=vL.w;vec3 p=vB,c=cTop;float ax=abs(p.x),fr=step(p.z,uY.w),fab=0.;
  float arm=k==0?smoothstep(.02,.06,t):0.;float y=p.y;
  if(k==0){if(y>uNk.y&&length(vec2(p.x,p.z-uY.x))<uNk.x)discard;if(O==5&&arm>.5&&t>1.40)discard;c=mix(cTop,cArm,arm);
   if(O==1||O==2)fab=1.;if(O==3)fab=2.;if(O==4)fab=2.;
   float seam=ln(t-.055,.0035);hB-=.0012*seam;c*=1.-.35*seam;
   float cuff=smoothstep(1.90,1.905,t)*arm,hem=1.-smoothstep(uY.y+.052,uY.y+.0535,y);hem*=1.-arm;
   if(uX.x>.5){float rb=max(cuff,hem);if(rb>.01){float q=hem>.5?atan(p.x,p.z)*60.:atan(p.y-p.z*.7,o)*24.;float s=.5+.5*sin(q);if(O==2){c=mix(c,cTrim,rb);fab=mix(fab,4.,rb);}else{c=mix(c,(uX.x>1.5?cTrim:cTop*.45)*(.72+.4*s),rb);hB+=.0013*s*rb;fab=mix(fab,3.,rb);}}hB+=.002*rb;}
   else if(cuff>.01){hB+=.0012*cuff;c=mix(c,O==4||O==3?cTrim:c*.86,cuff);}
   if(O!=5){float z=ln(p.x,.0042)*fr;float tk=step(.5,fract(y*330.));c=mix(c,vec3(.34,.33,.31)*(.45+.75*tk),z*(1.-hem*0.));hB+=.0010*z;float pk=ln(ax-.014,.0011)*fr*(1.-arm);hB-=.0010*pk;c*=1.-.3*pk;}
   if(O==1||O==2){float yo=ln(y-uY.z,.0010)*(1.-arm);hB-=.0010*yo;c*=1.-.25*yo;float el=ln(t-.62,.004)*arm+ln(t-1.32,.004)*arm;hB-=.0008*el;c*=1.-.22*el;}
   if(O==4){float st=smoothstep(.62,.66,o)*arm;c=mix(c,cTrim,clamp(st,0.,1.));hB-=.0012*ln(o-.64,.012)*arm;
    if(uX.y<.5){float b=step(abs(y-uY.z+.02),.021),b2=step(abs(abs(y-uY.z+.02)-.029),.0045);c=mix(c,cTrim,b*(1.-arm));c=mix(c,vec3(.78,.76,.7),b2*(1.-arm));}
    else{float q=y-.24-p.x*1.1*(fr*2.-1.),e=abs(q);c=mix(c,e<.05?cTrim:e<.064?vec3(.85,.84,.8):e<.078?cTop*.45:cTop,(1.-arm));}}
   if(uX.y>1.5){float g=step(1.70,t)*step(t,1.86)*step(.45,fract((t-1.70)*18.75))*arm;c=mix(c,vec3(.55,.36,.08),g);}
   if(O==0){float el=ln(t-.70,.004)*arm;hB-=.0008*el;float pn=ln(o-.0,.010)*arm;hB-=.0006*pn;c*=1.-.15*pn-.2*el;}
   if(O==3){hB+=0.;}
  }else if(k==5){if(y>uNk.y&&length(vec2(p.x,p.z-uY.x))<uNk.x+.004)discard;float op=.012+.33*pow(clamp((y-.13)/.30,0.,1.),1.15);if(fr>.5&&ax<op)discard;float ah=.128+.05*smoothstep(.36,.24,y)+.012*smoothstep(.40,.46,y);if(ax>ah)discard;float e=min(ah-ax,fr>.5?ax-op:1.);float s=1.-smoothstep(.006,.0068,e);hB+=.0008*(1.-s);c=cTop*(1.-.18*ln(e-.0075,.0006));if(fr>.5&&ax>.055&&ax<.115){float q=abs(y-.12);c*=1.-.35*ln(q-.008,.0009);hB+=.0008*step(q,.008);}
   if(fr<.5){c=mix(c,cTop*.55+.02,.55);fab=2.;}
  }else if(k==1){c=cLeg;float sd=ln(o-.0,.012)*step(.12,t);hB-=.0010*sd;c*=1.-.22*sd;if(y<uK.w-.012)discard;float hm=ln(t-1.80,.0025);hB-=.0008*hm;
   float fly=ln(p.x+.004,.0012)*fr*step(-.09,y);hB-=.0012*fly;c*=1.-.3*fly;
   if(O==4){fab=2.;float st=smoothstep(.72,.75,o);c=mix(c,cTrim,st);}
   if(O==0||O==3){float q=smoothstep(.52,.56,o),pt=q*step(.36,t)*step(t,.74),e=min(min(t-.36,.74-t)*.42,(o-.54)*.07);if(pt>.5){hB+=.0022*smoothstep(0.,.0015,e);c*=1.-.3*ln(e-.004,.0006);if(t<.44){hB+=.001;c=mix(c,cTrim*.9,O==0?0.:1.);c*=1.-.3*ln(t-.44,.003);}}}
   if(O==0||O==4){float kn=step(o,.62)*step(.86,t)*step(t,1.17)*step(p.z,uK.z+.04)*step(vBn.z,0.),e=min(min(t-.86,1.17-t)*.42,(.62-o)*.05);if(kn>.5){hB+=.0016*smoothstep(0.,.0015,e);c*=O==4?.4:.9;c*=1.-.3*ln(e-.004,.0006);hB+=O==4?.0014*sin(t*120.):0.;}}
  }else if(k==2){fab=1.;c=cBoot;float hb=t;if(hb>uX.z)discard;int B=int(uK.y+.5);float sk=0.;
   if(B==2){float s=ln(o,.05)*0.;c=mix(c,vec3(.8,.79,.76),step(.036,hb)*step(hb,.060)*step(ax*0.+o,.9)*0.);fab=2.;}
   float tp=ln(hb-uX.z+.012,.0009);c*=1.-.35*tp;hB-=.0006*tp;float wl=ln(hb+.052,.0016);c*=1.-.4*wl;hB-=.001*wl;
   if(B==0){for(int i=0;i<2;i++){float q=abs(hb-(i==0?.055:.205));if(q<.0095){c=cBoot*.62;hB+=.0024;}if(abs(q-.0078)<.0006)c*=.6;}}
   if(B!=0){float q=step(o,.32)*step(p.z,uK.z-.012),l=fract((hb+.046)*58.);float on=q*step(-.040,hb)*step(hb,uX.z-.01);if(on>.5&&abs(l-.5)<.17){c=B==2?vec3(.82,.8,.75):vec3(.42,.30,.14);hB+=.0024;}if(on>.5){c*=.92;}}
  }else if(k==3){fab=1.;c=cGlove;if(vL.x>uX.w)discard;float cf=step(t,-.030);if(cf>.5){hB+=.0016;c*=.86;}float q=ln(t+.030,.0010)+ln(t+.055,.0010);c*=1.-.4*min(q,1.);for(int i=0;i<3;i++){float l=ln(o-(float(i)-1.)*.021,.0010)*step(.03,t)*step(t,.078);hB+=.0008*l;}
  }else{fab=5.;c=o>.5?vec3(.62,.6,.55):vec3(.022,.02,.018);hB+=.002*step(.5,fract(p.z*55.))*step(vBn.y,-.5);}
  // what the material itself does up close
  float far=clamp(length(vViewPosition)*.18,0.,1.);
  if(fab<.5||fab>1.5&&fab<2.5){vec3 q=p*5.2;vec3 n=texture(uNor,vec3(q.xy,9.)).rgb*w.z+texture(uNor,vec3(q.zy,9.)).rgb*w.x+texture(uNor,vec3(q.xz,9.)).rgb*w.y;float nl=fab>1.5?.10:1.;hB+=(n.b-.5)*.0009*nl;c*=1.+(n.b-.5)*.42*nl;vec4 d=tri3(uDetail,p*1.7,w);c*=.90+.2*d.r;rG=fab>1.5?.50+.1*d.g:.90-.1*n.b;sH=fab>1.5?0.:.5;}
  else if(fab<1.5){vec4 d=tri3(uDetail,p*13.,w),e=tri3(uDetail,p*3.1,w),b=tri3(uDetail,p*41.,w);hB+=.00028*(d.r-.5)+.00042*d.b*(k==2?.5:1.)+.00009*(b.r-.5);float wear=smoothstep(.0002,.0016,cv+.0010*(e.r-.5))*(k==0?1.:.7);c*=.72+.42*e.g+.16*(d.r-.5);c=mix(c,c*1.7+.035*vec3(1.,.8,.6),wear*.55);rG=clamp(.46+.30*(d.b*.5+.3*e.r)-.08*wear,.3,.9);}
  else if(fab<3.5){rG=.92;}
  else if(fab<4.5){vec4 d=tri3(uDetail,p*9.,w),e=tri3(uDetail,p*24.,w);hB+=.0045*(d.r-.5)+.0022*(e.g-.5);c*=.62+.42*d.r+.35*e.g;rG=.97;sH=1.;}
  else rG=.7;
  float cav=clamp(cv*340.,-1.,.6);c*=1.+.32*min(cav,0.)+.08*max(cav,0.);
  diffuseColor.rgb=c;if(uWet>.01){diffuseColor.rgb*=1.-.3*uWet;rG=mix(rG,.32,uWet*.7);}}`,
 normal:'normal=bumpN(normal,hB);',emis:'roughnessFactor=rG;',
 light:'{float f=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);reflectedLight.indirectDiffuse*=1.+sH*.9*f*f*f;reflectedLight.directDiffuse*=1.+sH*.5*f*f*f;}'}),u)}
// kinds in vL.z: 0 face (textured), 1 other skin, 2 eyelashes. vL.x is 1 where the face textures apply
export function skinMat(u){const m=own(patch(new THREE.MeshStandardMaterial({roughness:.5,metalness:0}),{key:'skin',vpars:VERT+'varying vec2 vU;',vert:'vB=position;vBn=normal;vL=aL;vU=uv;',
 fpars:COMMON+`varying vec2 vU;uniform sampler2D tA,tN,tH;uniform vec3 cSkin,cHair,cLip,cEye;uniform vec4 uF,uG;uniform vec3 uHd;float rG=.5;vec2 gT=vec2(0.);float oc=1.;`,
 frag:`{vec3 p=vB,w=pow(abs(normalize(vBn)),vec3(4.));w/=w.x+w.y+w.z;vec3 c=cSkin;float lum=dot(cSkin,vec3(.3,.6,.1));
  if(vL.z>1.5){float q=vU.x*620.,j=floor(q),f=abs(fract(q)-.5)*2.,l=vU.y,r=fract(sin(j*12.7)*43758.5);float a=fwidth(q);if(l>.55+.45*r||f>mix(vL.y>.5?.42:.95,.18,l)+a*.7)discard;if(vL.y>.5&&l>.12+.25*r)discard;c=vec3(.016,.010,.007);rG=.6;}
  else{float hd=vL.z<.5?vL.x:0.;vec4 A=texture2D(tA,vU),Nn=texture2D(tN,vU),Hh=texture2D(tH,vU);vec4 d=tri3(uDetail,p*6.,w),e=tri3(uDetail,p*60.,w);
   float sh=mix(.80+.03*(d.r-.5),A.r*1.25*.8+.02,hd),rd=mix(.42+.25*(d.g-.5),A.g,hd);vec3 red=mix(vec3(.62,.16,.11),vec3(.30,.075,.05),smoothstep(.4,.08,lum));
   c*=.70+.32*sh;c=mix(c,c*vec3(1.10,.80,.74),clamp(rd*1.3,0.,1.)*.95);
   if(hd>.5){float q=uF.w;if(q>.0){vec2 z=(vU-vec2(.5,.52))*vec2(1.,1.);c=mix(c,c*vec3(1.12,.70,.66),q*clamp(A.g*1.8-.5,0.,1.));}
    if(uG.x>.0){vec2 g=vU*95.;vec2 id=floor(g),f=fract(g)-.5;float r=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5),r2=fract(r*57.3);f-=(vec2(r,r2)-.5)*.5;float fz=smoothstep(.10,.26,A.g)*smoothstep(uHd.y-.075,uHd.y-.02,p.y)*smoothstep(uHd.y+.09,uHd.y+.03,p.y);c=mix(c,c*vec3(.70,.50,.36),uG.x*fz*step(.62,r)*smoothstep(.30,.12,length(f)));}
    if(uG.y>.0){float sx=p.x+.047+(p.y-uHd.y+.02)*.3,sc=exp(-sx*sx/3.2e-6)*smoothstep(-.050,-.043,p.y-uHd.y)*(1.-smoothstep(-.012,-.004,p.y-uHd.y))*step(p.z,uHd.z+.02);c=mix(c,mix(cSkin,vec3(.85,.62,.55),.45),sc*.8);hB-=.0006*sc;}
    c=mix(c,cLip*(.62+.5*sh),A.b*.62);
    float st=Hh.g*uF.y;c=mix(c,mix(cHair*.35,c*.35,.35),clamp(st,0.,1.)*.9);
    float bz=1.-uF.x,br=smoothstep(bz-.12,bz+.55,Hh.r)*smoothstep(uHd.y+.002,uHd.y+.008,p.y);c=mix(c,cHair*.26+.004,clamp(br*1.35,0.,1.)*.88);
    float sc=Hh.b*uF.z;float n=texture2D(uDetail,vU*vec2(26.,9.)).r;c=mix(c,cHair*(.30+.35*n),sc*.93);
    gT=(Nn.rg*2.-1.);rG=clamp(Nn.b*.80,.25,.9);rG=mix(rG,.62,max(sc,br));}
   else{hB+=.00018*(e.r-.5)+.0002*(d.b-.5);rG=.52;}
   float cav=clamp(vL.w*260.,-1.,.4);c*=1.+.35*min(cav,0.);oc=1.+.35*min(cav,0.);}
  diffuseColor.rgb=c;}`,
 normal:`if(vL.z<.5&&vL.x>.5){vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vU),s1=dFdy(vU);vec3 p1=cross(q1,normal),p0=cross(normal,q0);vec3 T=p1*s0.x+p0*s1.x,Bt=p1*s0.y+p0*s1.y;float dm=max(dot(T,T),dot(Bt,Bt));if(dm>0.)normal=normalize(normal-(T*gT.x+Bt*gT.y)*inversesqrt(dm)*uG.z);}else if(vL.z<1.5)normal=bumpN(normal,hB);`,
 emis:'roughnessFactor=rG;',
 // light spreads under skin: the edge of a shadow turns red and nothing goes fully black
 light:`if(vL.z<1.5){vec3 sn=normalize((viewMatrix*vec4(uSun,0.)).xyz);float nl=dot(normal,sn),bq=(nl-.02)/.24,b=exp(-bq*bq);reflectedLight.directDiffuse*=mix(vec3(1.),vec3(1.10,.98,.95),b);float lt=clamp(dot(reflectedLight.directDiffuse,vec3(.33))/max(dot(diffuseColor.rgb*uSunCol,vec3(.33))*.318*max(nl,.06),1e-4),0.,1.);reflectedLight.directDiffuse+=diffuseColor.rgb*uSunCol*vec3(.026,.007,.004)*b*max(lt,.25*step(nl,.0));reflectedLight.indirectDiffuse*=vec3(1.1,1.02,1.);float f=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);reflectedLight.indirectDiffuse*=oc*(1.-.28*f*f);}`}),{tA:TX.a,tN:TX.n,tH:TX.h,...u});return m}
// both eyes: local position from the middle of each eyeball arrives in aL.xyz, its radius in aL.w
export function eyeMat(u){return own(patch(new THREE.MeshStandardMaterial({roughness:.08,metalness:0}),{key:'eye',vpars:'attribute vec4 aL;varying vec4 vL;',vert:'vL=aL;',fpars:`varying vec4 vL;uniform vec3 cEye;uniform vec2 uGz;uniform sampler2D uDetail;float oc=1.;`,
 frag:`{vec3 d=normalize(vL.xyz),g=normalize(vec3(uGz,-1.));float a=acos(clamp(dot(d,g),-1.,1.));vec3 X=normalize(cross(vec3(0.,1.,0.),g)),Y=cross(g,X);float th=atan(dot(d,Y),dot(d,X)),r=a/.42;
  float f=texture2D(uDetail,vec2(th*1.9099,r*.16)).r*.6+texture2D(uDetail,vec2(th*4.456,r*.05)).b*.4;vec3 eC=mix(vec3(dot(cEye,vec3(.3,.6,.1))),cEye,.62),ir=eC*(.35+1.35*f)*mix(1.45,.62,smoothstep(.35,1.,r));ir=mix(ir,ir*vec3(1.5,1.1,.6),smoothstep(.62,.36,r)*.5);
  float px=fwidth(r);ir*=1.-.75*smoothstep(.82,1.02,r);ir=mix(vec3(.004),ir,smoothstep(.34-px,.38+px,r));
  float v=texture2D(uDetail,d.xy*1.4).b;vec3 sc=mix(vec3(.62,.56,.52),vec3(.55,.30,.26),smoothstep(.5,1.1,a)*(.35+.5*v));
  oc=smoothstep(1.02,.45,abs(d.y+.05)*1.55)*.75+.25;oc*=1.-.5*smoothstep(.30,.62,d.y);
  diffuseColor.rgb=mix(ir,sc,smoothstep(.96-px,1.06+px,r))*oc;}`,emis:'roughnessFactor=.06;',light:'reflectedLight.indirectDiffuse*=oc;reflectedLight.indirectSpecular*=oc*.6;'}),u)}
// strands on narrow cards. uv: across 0..1, along 0..1; aL: random, shade, wave, density
export function hairMat(u){return own(patch(new THREE.MeshStandardMaterial({roughness:.5,metalness:0,side:THREE.DoubleSide}),{key:'hair',vpars:'attribute vec4 aL;attribute vec3 aTg;varying vec4 vL;varying vec2 vU;varying vec3 vTg;',vert:'vL=aL;vU=uv;vTg=normalize(normalMatrix*aTg);',fpars:`varying vec4 vL;varying vec2 vU;varying vec3 vTg;uniform vec3 cHair;uniform sampler2D uDetail;float sB=0.;`,
 frag:`{float n=texture2D(uDetail,vec2(vU.x*.11+vL.x*7.3,vU.y*.035+vL.x*3.1)).r,n2=texture2D(uDetail,vec2(vU.x*.34+vL.x*5.1,vU.y*.05+vL.x)).g;float s=n*.6+n2*.4,e=abs(vU.x-.5)*2.,cut=mix(.27,.60,vU.y*vU.y)*vL.w+.20*e*e*e;if(s<cut)discard;sB=s;
  vec3 c=cHair*(.32+.95*smoothstep(.3,.75,s))*vL.y;diffuseColor.rgb=c*mix(.62,1.06,smoothstep(0.,.45,vU.y));}`,
 normal:'if(dot(normal,normalize(vViewPosition))<0.)normal=-normal;',
 light:`{vec3 V=normalize(vViewPosition),S=normalize((viewMatrix*vec4(uSun,0.)).xyz),h=normalize(V+S),T=normalize(vTg+normal*(sB-.5)*.5);float th=dot(T,h),a=sqrt(max(.0001,1.-th*th)),sh=clamp(dot(reflectedLight.directDiffuse,vec3(.33))/max(dot(diffuseColor.rgb*uSunCol,vec3(.33))*.2,.002),0.,1.);reflectedLight.directSpecular=reflectedLight.directSpecular*.15+uSunCol*sh*(pow(a,90.)*.05+pow(a,18.)*.22*(diffuseColor.rgb+.012));reflectedLight.indirectSpecular*=.35;}`}),u)}
