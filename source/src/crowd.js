// The islanders: the same scanned-in figures as the pilots, in everyday clothes, moved by the same skeleton.
// Their movements are worked out once with a real pilot figure and kept in a small texture, so a whole crowd costs a few draw calls.
// Near the camera they are drawn in full; further off by copies of a few thousand and then a few hundred triangles.
import * as THREE from 'three';
import * as M from './human.js';
import {Pilot} from './body.js';import {POSES,cheerArms,waveArm,browArm} from './actors.js';
import {stdMat,HUMAN} from './gfx.js';
import {TAU,lerp,ss,clamp} from './util.js';
const FPS=24,NB=33,TW=NB*3+1,V3=THREE.Vector3;
// ------------------------------------------------------------------ who there is
const c0={face:'oval',eyes:'#4a2f1c',brows:'medium',nose:'straight',mouth:'soft',marks:'none',beard:'none',hairC:'#33221a',skin:'#c08457',head:'none',headC:'#33221a',headT:'#efe9d8',wear:'none',lens:'#31414d',scarf:'none',scarfP:'plain',scarfC:'#c93a28',scarfT:'#fff',trim:'#4a3527',top:'#c93a28',legs:'#2b3350',gloves:'none',gloveC:'#33261d',boots:'sport',bootC:'#e9e2cd',height:'average',build:'medium',shape:'straight'};
const who=(o,x={})=>({look:{...c0,...o},...x});
const m={shape:'straight'},f={shape:'curved'};
const WARM=[who({...m,outfit:'race',hair:'short',brows:'thick'},{slv:.62,leg:.92}),who({...m,outfit:'shirt',hair:'crop',beard:'full',head:'cap',headC:'#33424f',bootC:'#4a3324',boots:'ankle',marks:'lines',face:'long'}),who({...m,outfit:'race',build:'broad',hair:'curls',face:'round',beard:'stubble',wear:'aviator'},{slv:.60}),who({...m,outfit:'race',build:'slim',hair:'crop',face:'square',nose:'broad'},{slv:.62,straw:1}),
 who({...f,outfit:'race',hair:'tail',brows:'thin'},{slv:.42,skirt:1,leg:.4}),who({...f,outfit:'race',hair:'bob',face:'heart',nose:'button'},{slv:.58}),who({...f,outfit:'shirt',hair:'bun',face:'round',bootC:'#4a3324'},{skirt:1,leg:.4}),who({...f,outfit:'race',build:'slim',hair:'long',mouth:'full'},{slv:.40,leg:.62,straw:1})];
const COLD=[who({...m,outfit:'puffer',hair:'short',head:'beanie',headC:'#b8322c',boots:'ankle',bootC:'#4a3324',gloves:'leather'}),who({...m,outfit:'shearling',hair:'short',beard:'full',boots:'tall',bootC:'#3b2a20',top:'#5c3a25',marks:'lines'}),who({...m,outfit:'bomber',hair:'curls',face:'round',build:'broad',boots:'ankle',bootC:'#4a3324',scarf:'snood',scarfP:'stripes'}),who({...m,outfit:'puffer',hair:'crop',head:'cap',headC:'#2b3350',boots:'ankle',bootC:'#33261d',scarf:'short'}),
 who({...f,outfit:'puffer',hair:'long',head:'beanie',headC:'#e3a90a',boots:'tall',bootC:'#4a3324',gloves:'leather'}),who({...f,outfit:'shearling',hair:'braids',top:'#5c3a25',boots:'tall',bootC:'#4a3324'}),who({...f,outfit:'puffer',hair:'bob',face:'heart',boots:'ankle',bootC:'#3b2a20',scarf:'snood'}),who({...f,outfit:'bomber',hair:'tail',boots:'ankle',bootC:'#33261d',scarf:'short',scarfP:'dots'})];
export const castOf=id=>id==='frost'?COLD:WARM;
// ------------------------------------------------------------------ how they move
const S=Math.sin,C=Math.cos,up0=x=>Math.max(0,x);
const st=(o={})=>({...POSES.stand,...o});
const hands=(...a)=>({hold:a});
// every clip: seconds, and a pose for t in 0..1. `hold` puts the hands somewhere, `y` is height off the ground
export const CLIPS={
 idle:[4,t=>{const a=S(t*TAU),b=S(t*TAU*2);return st({hips:[0,0,.03*a],torso:[-.015+.012*b,.04*a,-.05*a],head:[.02,.16*S(t*TAU+1),.02]})}],
 hips:[4,t=>{const a=S(t*TAU);return {...st({hips:[0,0,-.03],torso:[.02,.03*a,.045],head:[.02,-.14+.12*a,0]}),...hands([.155,.055,-.050],[.25,-.2,-1],[1,.05,.35])}}],
 talk:[4,t=>{const a=S(t*TAU),b=S(t*TAU*3),k=.5+.5*S(t*TAU-1);return st({torso:[-.02,.06*a,-.03],head:[.04*b,.12*a,.04*b],AR:{u:[.24,-1,-.06-.22*k],f:[.10+.14*b*k,-1+1.02*k,-.30-.70*k],p:[-1,.9*k,.3*(1-k)]},AL:{u:[.20,-1,-.04-.16*(1-k)],f:[.02,-1+.85*(1-k),-.30-.60*(1-k)],p:[-1,.7*(1-k),.2]},oR:.5*k,oL:.2})}],
 shade:[3,t=>{const a=S(t*TAU);return st({torso:[.05,.05*a,.02],head:[.24,.10*a,0],AR:{...browArm(0),p:[-.1,-.9,.3]},oR:.7})}],
 wave:[1.25,t=>{const a=S(t*TAU);return {...POSES.wave,torso:[.02,0,.07+.015*a],AR:waveArm(a),head:[.12,-.08,-.05]}}],
 hail:[1.5,t=>{const a=S(t*TAU);return {...POSES.cheer,AL:{...cheerArms(.75+.25*a),h:[.25+.3*a,1,-.1]},AR:{...cheerArms(.75-.25*a),h:[.25-.3*a,1,-.1]},xL:0,xR:0,oL:1,oR:1,torso:[.05,0,.05*a],head:[.18,0,.04*a]}}],
 cheer:[.86,t=>{const h=up0(S(t*TAU)),q=up0(-S(t*TAU));return {...POSES.cheer,y:.17*h,A:cheerArms(.45+.55*h-.45*q),lL:[.05+.40*q,0,-.10],lR:[.05+.40*q,0,.10],lL2:[-.05-.78*q-.25*h,0,0],lR2:[-.05-.78*q-.12*h,0,0],torso:[.06-.12*q,0,0]}}],
 clap:[.62,t=>{const g=.012+.105*(.5+.5*C(t*TAU));return {...st({head:[.10,.05,.03],torso:[.02,0,0],y:.0}),oL:.8,oR:.8,...hands([g,.235,-.345],[-.12,1,-.55],[.8,-.7,.25])}}],
 walk:[1.2,t=>{const p=t*TAU,l=q=>[.06+.42*S(q),0,0],k=q=>[-.10-.92*Math.pow(up0(C(q-.12)),1.4)-.12*up0(-C(q-.7)),0,0],a=q=>.36*S(q);return {hips:[0,.07*S(p),.022*C(p)],torso:[-.045,-.13*S(p),-.02*C(p)],head:[.04,.06*S(p),0],lL:l(p),lR:l(p+Math.PI),lL2:k(p),lR2:k(p+Math.PI),aL:[a(p+Math.PI)+.02,0,-.10],aR:[a(p)+.02,0,.10],aL2:[.30+.18*up0(S(p+Math.PI)),-.4,0],aR2:[.30+.18*up0(S(p)),.4,0],fL:[.10*C(p+.5)-.03,0,0],fR:[-.10*C(p+.5)-.03,0,0]}}],
 run:[.68,t=>{const p=t*TAU,l=q=>[.26+.74*S(q),0,0],k=q=>[-.32-1.35*Math.pow(up0(C(q-.1)),1.2),0,0],a=q=>.75*S(q)-.05;return {y:.055*Math.abs(S(p+.5)),hips:[-.05,.10*S(p),0],torso:[-.16,-.20*S(p),0],head:[.18,.10*S(p),0],lL:l(p),lR:l(p+Math.PI),lL2:k(p),lR2:k(p+Math.PI),aL:[a(p+Math.PI),0,-.14],aR:[a(p),0,.14],aL2:[1.45,-.3,.15],aR2:[1.45,.3,-.15],xL:.6,xR:.6}}],
 dance:[1.9,t=>{const p=t*TAU,a=S(p),b=S(p*2);return {y:.03*Math.abs(b),hips:[0,.22*a,.07*a],torso:[.03,-.18*a,-.10*a],head:[.05,.12*a,.08*a],AL:{u:[.85,.02+.42*a,-.50],f:[.30,1,-.45+.2*b],p:[-.3,0,-1]},AR:{u:[.85,.02-.42*a,-.50],f:[.30,1,-.45-.2*b],p:[-.3,0,-1]},oL:.8,oR:.8,lL:[.10+.42*up0(a),0,-.08],lR:[.10+.42*up0(-a),0,.08],lL2:[-.16-.85*up0(a),0,0],lR2:[-.16-.85*up0(-a),0,0]}}],
 sit:[3,t=>{const a=S(t*TAU);return {sit:1,torso:[-.10+.03*a,0,0],head:[.06,.15*a,0],lL:[1.42,0,-.14],lR:[1.42,0,.14],lL2:[-1.30,0,0],lR2:[-1.30,0,0],A:{u:[.12,-.86,-.50-.06*a],f:[-.12,-.55+.08*a,-.84],p:[-.4,-.9,0]},xL:.25,xR:.25}}],
 sitwave:[1.25,t=>{const a=S(t*TAU);return {sit:1,torso:[0,0,.05],head:[.12,-.05,0],lL:[1.42,0,-.14],lR:[1.42,0,.14],lL2:[-1.30,0,0],lR2:[-1.30,0,0],AL:{u:[.12,-.86,-.50],f:[-.12,-.55,-.84],p:[-.4,-.9,0]},AR:waveArm(a),oR:1}}]};
export const STRIDE={walk:1.42,run:2.7};
let bank=null;
// all clips for both builds, frame by frame, as bone matrices
function* bake(){const T={},list=Object.entries(CLIPS);let n=0;for(const [k,[s]] of list){T[k]={o:n,n:Math.round(s*FPS),s};n+=T[k].n}const D=new Float32Array(n*2*TW*4),v=new V3(),sizes=[];
 for(const [q,s] of['m','f'].entries()){const p=new Pilot({id:'heron',like:'heron',look:{}},{lod:.5,civil:{...c0,outfit:'race',hair:'bald',shape:s==='f'?'curved':'straight'}});yield;const sol=M.soles(s).map(r=>[r.reduce((a,b)=>a[2]<b[2]?a:b),r.reduce((a,b)=>a[2]>b[2]?a:b)].map(a=>new V3(a[0],a[1]-.018,a[2])));
  for(const [k,[sec,fn]] of list)for(let i=0;i<T[k].n;i++){const o=fn(i/T[k].n);p.set(o,1,1e6);if(o.hold){const [a,d,pl]=o.hold;p.gripW=1;p.hold(p.parts.torso,[-1,1].map(e=>({p:[e*a[0],a[1],a[2]],d:[e*d[0],d[1],d[2]]})),1,1e3,pl)}p.g.updateMatrixWorld(true);p.sk.update();const B=p.sk.boneMatrices;
   let lo=9;for(const [e,j] of[[0,12],[1,15]]){const m4=new THREE.Matrix4().fromArray(B,j*16);for(const a of sol[e])lo=Math.min(lo,v.copy(a).applyMatrix4(m4).y)}if(o.sit)lo=B[1]*0+p.parts.hips.position.y-.09;
   const at=((q*n+T[k].o+i)*TW)*4;for(let b=0;b<NB;b++)for(let r=0;r<3;r++)for(let c=0;c<4;c++)D[at+(b*3+r)*4+c]=B[b*16+c*4+r]-(r===1&&c===3?lo-(o.y||0):0);
   const h=at+(TW-1)*4;D[h]=o.oL||0;D[h+1]=o.oR||0;D[h+2]=o.xL||0;D[h+3]=o.xR||0;if((i&15)===15)yield}
  sizes.push(p.J)}
 const t=new THREE.DataTexture(D,TW,n*2,THREE.RGBAFormat,THREE.FloatType);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return {t,T,n,J:sizes}}
// ------------------------------------------------------------------ moving them on the graphics card
const PARS=`uniform highp sampler2D tBn;attribute vec4 iM,iK;
#ifndef USE_SKINNING
attribute vec4 skinIndex,skinWeight;
#endif
vec3 upk(float v){vec3 c=vec3(floor(v/65536.),mod(floor(v/256.),256.),mod(v,256.))/255.;return c*c;}
vec4 cbR(int x){ivec2 a=ivec2(x,int(iM.x+.5)),b=ivec2(x,int(iM.y+.5));return mix(texelFetch(tBn,a,0),texelFetch(tBn,b,0),iM.z);}
mat4 crowdB(){vec4 r0=vec4(0.),r1=vec4(0.),r2=vec4(0.);for(int k=0;k<4;k++){float w=skinWeight[k];if(w>.002){int j=int(skinIndex[k]+.5)*3;r0+=w*cbR(j);r1+=w*cbR(j+1);r2+=w*cbR(j+2);}}return transpose(mat4(r0,r1,r2,vec4(0.,0.,0.,1.)));}
mat4 cB;float hdW(){float w=0.;for(int k=0;k<4;k++)if(abs(skinIndex[k]-3.)<.5)w+=skinWeight[k];return w;}
uniform vec3 uNkP;`;
const HEAD='{float hw=hdW()*(iM.w-1.);transformed+=(transformed-uNkP)*hw;}';
function crowdify(mat,u,{cols=''}={}){const o=mat.onBeforeCompile,k0=mat.customProgramCacheKey?.()||'';mat.onBeforeCompile=s=>{o(s);Object.assign(s.uniforms,u);let v=s.vertexShader,f=s.fragmentShader;
  v=v.replace('#include <common>','#include <common>\n'+PARS).replace('uniform vec4 uHd4;','vec4 uHd4;').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\ncB=crowdB();uHd4_SET objectNormal=mat3(cB)*objectNormal;').replace('uHd4_SET',v.includes('uniform vec4 uHd4;')?`uHd4=cbR(${TW-1});`:'').replace('normalMatrix*aTg','normalMatrix*(mat3(instanceMatrix)*(mat3(cB)*aTg))').replace('#include <project_vertex>',HEAD+'transformed=(cB*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
  if(cols){v=v.replace('#include <common>','#include <common>\nvarying vec3 kT,kL,kS,kH;').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nkT=upk(iK.x);kL=upk(iK.y);kS=upk(iK.z);kH=upk(iK.w);');f=f.replace('#include <common>','#include <common>\nvarying vec3 kT,kL,kS,kH;');
   if(cols==='cloth')f=f.replace('uniform vec3 cTop,cLeg,cTrim,cBoot,cGlove,cArm,cSkin,cPant;','uniform vec3 cTrim,cBoot,cGlove;\n#define cTop kT\n#define cLeg kL\n#define cArm kT\n#define cSkin kS\n');
   if(cols==='skin')f=f.replace('uniform vec3 cSkin,cHair,cLip,cEye;','\n#define cSkin kS\n#define cHair kH\n#define cLip mix(kS,vec3(.35,.045,.042),.5)\n');
   if(cols==='hair')f=f.replace('uniform vec3 cHair;','\n#define cHair kH\n')}
  s.vertexShader=v;s.fragmentShader=f};mat.customProgramCacheKey=()=>k0+'crowd'+cols;return mat}
const depthMat=u=>{const d=new THREE.MeshDepthMaterial();d.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+PARS).replace('#include <begin_vertex>','#include <begin_vertex>\ncB=crowdB();'+HEAD+'transformed=(cB*vec4(transformed,1.)).xyz;')};d.customProgramCacheKey=()=>'crowdD';return d};
// ------------------------------------------------------------------ one kind of person, in three sizes
const HOFF={short:.016,crop:.008,curls:.034,afro:.06,bob:.022,long:.022,tail:.013,bun:.013,braids:.013,bald:0};
function rigid(g,j,J){const n=g.attributes.position.count,o=g.clone(),a=new Uint8Array(n*4),w=new Uint8Array(n*4);for(let i=0;i<n;i++){a[i*4]=j;w[i*4]=255}o.translate(J.x,J.y,J.z);o.setAttribute('skinIndex',new THREE.BufferAttribute(a,4));o.setAttribute('skinWeight',new THREE.BufferAttribute(w,4,true));return o}
function straw(J3,HY,HZ,hh){const g=new THREE.LatheGeometry([[0,.090],[.05,.088],[.083,.076],[.094,.04],[.098,.012],[.112,.004],[.15,.0],[.186,-.012],[.186,-.016],[.15,-.004],[.10,.0]].map(p=>new THREE.Vector2(...p)),30);g.scale(1,1,1.14);g.translate(0,HY+hh-.066,HZ);const n=g.attributes.position.count,c=new Float32Array(n*3),q=new THREE.Color('#d9bd84'),k=new THREE.Color('#8f2f28');for(let i=0;i<n;i++){const y=g.attributes.position.getY(i)-(HY+hh-.066),r=Math.hypot(g.attributes.position.getX(i),g.attributes.position.getZ(i)-HZ);(y>.008&&y<.045&&r>.085?k:q).toArray(c,i*3)}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g}
const kinds=new Map();
function* kindOf(a){let K=kinds.get(a);if(K)return K;const s=a.look.shape==='curved'?'f':'m',p=new Pilot({id:'heron',like:'heron',look:{}},{lod:.55,civil:{...a.look,slv:a.slv,leg:a.leg,skirt:a.skirt}});yield;const J=p.J,nk={value:J[2].clone()},u={tBn:{value:bank.t},uNkP:nk};
 // a friendly face
 const fg=p.face.geometry,sm=fg.morphAttributes.position?.[1];if(sm){const P=fg.attributes.position.array;for(let i=0;i<P.length;i++)P[i]+=sm.array[i]*.55}fg.morphAttributes={};
 const L0=[[p.body.geometry,crowdify(p.body.material,u,{cols:'cloth'})],[fg,crowdify(p.face.material,u,{cols:'skin'})]],gear=[];
 for(const [g,j] of[[p.parts.torso,1],[p.parts.head,3]])for(const c of g.children){if(!c.isMesh||p.tails.includes(c))continue;c.updateMatrix();const q=rigid(c.geometry.clone().applyMatrix4(c.matrix),j,J[j]),k=c.material.customProgramCacheKey?.()||'';if(q.attributes.aTg)L0.push([q,crowdify(c.material,u,{cols:'hair'})]);else if(k.startsWith('peye'))L0.push([q,crowdify(c.material,u)]);else gear.push(q)}
 const hd=p.head;if(a.straw)gear.push(rigid(straw(J[3],hd.HY,hd.HZ,hd.hh),3,J[3]));
 for(const g of gear){for(const k of Object.keys(g.attributes))if(!['position','normal','color','skinIndex','skinWeight'].includes(k))g.deleteAttribute(k);L0.push([g,crowdify(stdMat({vertexColors:true,side:THREE.DoubleSide,roughness:.78},{key:'cgear'}),u)])}yield;
 // lighter copies: points close together become one, clothes and skin keep their kind
 const cat=[];const bd=p.body.geometry,bl=bd.attributes.aL,tone=(i)=>{const z=Math.round(bl.getZ(i)),t=bl.getX(i);return z===0?(t>(a.slv||9)?2:0):z===1?(t>(a.leg||9)?2:1):z===6?1:z===3?5:z===5?6:3};const Bp=bd.attributes.position,cu=p.cu,nkx=cu.uNk.value,uY=cu.uY.value,uK=cu.uK.value,btop=cu.uX.value.z,gone=i=>{const z=Math.round(bl.getZ(i)),y=Bp.getY(i);return z===2&&bl.getX(i)>btop+.012||(z===0||z===5)&&y>nkx.y&&Math.hypot(Bp.getX(i),Bp.getZ(i)-uY.x)<nkx.x-.018||z===1&&y<uK.w-.012},fp=fg.attributes.position,low=i=>{if(fg.attributes.aL.getZ(i)<.5&&fp.getY(i)<nkx.y+.022)return true;return false};cat.push([bd,tone,0]);cat.push([fg,()=>2,1]);for(const g of gear)cat.push([g,i=>-1,2]);
 const reduce=function*(cell,hc){const key=new Map(),A=[],I=[],seen=new Set();const eye=M.eyesOf(s);
  for(const [g,tn,kind] of cat){const P=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,ix=g.index,id=new Int32Array(P.count).fill(-1),v=new V3();
   const get=i=>{if(id[i]>=0)return id[i];v.fromBufferAttribute(P,i);let c=tn(i);const hair=kind===1&&v.y>J[2].y;if(hair){const y=v.y-J[3].y-hd.HY;if(Math.abs(v.x)<.052&&y>-.10&&y<.024&&v.z-J[3].z<hd.HZ-.02)v.z=Math.min(v.z,J[3].z+hd.front(v.x,y))}if(hair){const y=v.y-J[3].y-hd.HY,z=v.z-J[3].z-hd.HZ,ax=Math.abs(v.x),st=a.look.hair,long=st==='long'||st==='bob',o=HOFF[st];if(st!=='bald'&&(y>.066&&z<0||z>-.02&&y>.012||z>.03&&y>(long?-.16:-.055))){c=4;const l=Math.hypot(v.x,y,z)||1;v.x+=v.x/l*o;v.y+=y/l*o*(y>0?1:0);v.z+=z/l*o}else for(const e of eye)if(Math.hypot(v.x-e.c[0],v.y-e.c[1])<.0125&&z<-.05)c=5}
     const q=hair||kind===2&&v.y>J[2].y?hc:cell,sd=Math.abs(v.x)>.006?Math.sign(v.x):0,far=kind===0&&bl.getZ(i)<.5&&bl.getX(i)>.35?1:0,k=[kind===2?'g':far,sd,c===4,Math.round(v.x/q),Math.round(v.y/q),Math.round(v.z/q)].join();let n=key.get(k);if(n===undefined){key.set(k,n=A.length);A.push({n:0,p:new V3(),i,g,c,d:9,col:[0,0,0]})}const e=A[n];e.n++;if(kind===2&&v.y<J[2].y-.02){const z=J[1].z*.5+J[2].z*.5,l=Math.hypot(v.x,v.z-z)||1;v.x+=v.x/l*.007;v.z+=(v.z-z)/l*.007}e.p.add(v);if(kind===2)for(let q=0;q<3;q++)e.col[q]+=g.attributes.color.array[i*g.attributes.color.itemSize+q];if(c>=2&&c<6)e.c=c;return id[i]=n};
   for(let t=0;t<ix?.count;t+=3){if(t%3000===2997)yield;const cut=kind===0?gone:kind===1?low:null;if(cut&&(+cut(ix.getX(t))+ +cut(ix.getX(t+1))+ +cut(ix.getX(t+2)))>(kind===1?1:2))continue;const a=get(ix.getX(t)),b=get(ix.getX(t+1)),c=get(ix.getX(t+2));if(a===b||b===c||a===c)continue;const k=[a,b,c].sort((x,y)=>x-y).join();if(seen.has(k))continue;seen.add(k);I.push(a,b,c)}yield}yield;
  const n=A.length,P=new Float32Array(n*3),T=new Float32Array(n*4),X=new Uint8Array(n*4),W=new Uint8Array(n*4);A.forEach((e,i)=>{e.p.multiplyScalar(1/e.n).toArray(P,i*3);T[i*4]=e.c;for(let q=0;q<3;q++)T[i*4+1+q]=e.col[q]/e.n;for(let q=0;q<4;q++){X[i*4+q]=e.g.attributes.skinIndex.array[e.i*4+q];W[i*4+q]=e.g.attributes.skinWeight.array[e.i*4+q]}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aT',new THREE.BufferAttribute(T,4));g.setAttribute('skinIndex',new THREE.BufferAttribute(X,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4,true));g.setIndex(I);yield;g.computeVertexNormals();return g};
 const boot=new THREE.Color(a.look.bootC),lm=()=>crowdify(stdMat({roughness:.84,side:a.straw?THREE.DoubleSide:THREE.FrontSide},{key:'cfar',vpars:'attribute vec4 aT;varying vec3 vK;uniform vec3 uBt;',vert:'{int c=int(floor(aT.x+.5));vK=c<0?aT.yzw:c==0?upk(iK.x):c==1?upk(iK.y):c==2?upk(iK.z):c==3?uBt:c==4?upk(iK.w)*.8:c==5?upk(iK.z)*.42:upk(iK.x);}',fpars:'varying vec3 vK;',frag:'diffuseColor.rgb=vK;'}),{...u,uBt:{value:boot}});
 const L1=yield*reduce(.026,.017);yield;const L2=yield*reduce(.062,.042);yield;K={s,L0,L1:[L1,lm()],L2:[L2,lm()],dm:depthMat(u),tris:[L0.reduce((q,[g])=>q+(g.index?.count||0)/3,0),L1.index.count/3,L2.index.count/3]};kinds.set(a,K);return K}
const pack=c=>{const q=c.map(v=>Math.round(Math.sqrt(clamp(v))*255));return q[0]*65536+q[1]*256+q[2]};
export class Crowd{
 // everything needed to draw one island's people; list: who may appear, n: how many there are
 *make(root,list,n){if(!bank){bank=yield* bake();for(const a of[...WARM,...COLD])yield* kindOf(a)}this.T=bank.T;this.F=bank.n;this.K=[];this.list=list;
  const cap=[HUMAN.lod>1?10:3,Math.min(n,60),n];for(const a of list){const K=yield* kindOf(a);const e={s:K.s,L:[]};const inst=(cp)=>({M:new THREE.InstancedBufferAttribute(new Float32Array(cp*4),4).setUsage(THREE.DynamicDrawUsage),K:new THREE.InstancedBufferAttribute(new Float32Array(cp*4),4).setUsage(THREE.DynamicDrawUsage),X:new THREE.InstancedBufferAttribute(new Float32Array(cp*16),16).setUsage(THREE.DynamicDrawUsage)});
   const mesh=(g0,mat,I,cp,cast)=>{const g=g0.clone();g.setAttribute('iM',I.M);g.setAttribute('iK',I.K);const o=new THREE.InstancedMesh(g,mat,0);o.instanceMatrix=I.X;o.count=0;o.visible=false;o.frustumCulled=false;o.castShadow=!!cast;o.receiveShadow=true;if(cast)o.customDepthMaterial=K.dm;root.add(o);return o};
   const I=cap.map(inst);e.L=[{I:I[0],m:K.L0.map(([g,mt])=>mesh(g,mt,I[0],cap[0],0))},{I:I[1],m:[mesh(...K.L1,I[1],cap[1],1)]},{I:I[2],m:[mesh(...K.L2,I[2],cap[2],1)]}];
   // the shadow of somebody drawn in full comes from the lighter copy
   const sh=mesh(K.L1[0],new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}),I[0],cap[0],1);sh.receiveShadow=false;sh.material.onBeforeCompile=()=>{};sh.shadowOnly=1;e.L[0].m.push(sh);e.L.forEach((l,i)=>{l.cap=cap[i];l.n=0});this.K.push(e);yield}}
 begin(){for(const k of this.K)for(const l of k.L)l.n=0;this.near=0;this.Q=this.Q||[];this.nq=0}
 // nearest first, so that whoever is close gets the full figure
 put(k,d,X,...r){const q=this.Q[this.nq]||(this.Q[this.nq]={X:X.clone()});this.nq++;q.k=k;q.d=d;q.X.copy(X);q.r=r}
 row(k,clip,t){const c=this.T[clip];return (this.K[k].s==='f'?this.F:0)+c.o+Math.floor(((t%1)+1)%1*c.n)%c.n}
 // p: matrix elements, a/b: rows, w: how much of b, hd: size of the head
 place({k,d,X,r:[a,b,w,hd,col]}){const L=this.K[k].L,hi=HUMAN.lod>1;let l=d<(hi?24:11)&&this.near<(hi?14:4)&&L[0].n<L[0].cap?0:d<(hi?85:50)&&L[1].n<L[1].cap?1:2;const e=L[l];if(e.n>=e.cap)return;if(!l)this.near++;const i=e.n++;X.toArray(e.I.X.array,i*16);const m=e.I.M.array,q=i*4;m[q]=a;m[q+1]=b;m[q+2]=w;m[q+3]=hd;e.I.K.array.set(col,q)}
 end(){const A=this.Q.slice(0,this.nq).sort((a,b)=>a.d-b.d);for(const q of A)this.place(q);for(const k of this.K)for(const e of k.L){for(const m of e.m){m.count=e.n;m.visible=e.n>0}if(e.n)for(const a of Object.values(e.I))a.needsUpdate=true}}
}
export {pack};
