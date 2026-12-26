// Surface textures: photographed ones from assets/, plus a few drawn here, packed into two texture arrays
// (colour, and normal.xy + height) that every material samples by layer number.
import * as THREE from 'three';
import {clamp,rng} from './util.js';
import grass from '../assets/grass.webp';import grassN from '../assets/grass_n.webp';import moss from '../assets/moss.webp';import mossN from '../assets/moss_n.webp';
import soil from '../assets/soil.webp';import soilN from '../assets/soil_n.webp';import sand from '../assets/sand.webp';import sandN from '../assets/sand_n.webp';
import rock from '../assets/rock.webp';import rockN from '../assets/rock_n.webp';import cliff from '../assets/cliff.webp';import cliffN from '../assets/cliff_n.webp';
import stone from '../assets/stone.webp';import stoneN from '../assets/stone_n.webp';import snow from '../assets/snow.webp';import snowN from '../assets/snow_n.webp';
import planks from '../assets/planks.webp';import planksN from '../assets/planks_n.webp';import fabric from '../assets/fabric.webp';import fabricN from '../assets/fabric_n.webp';
import barkO from '../assets/bark_oak.webp';import barkON from '../assets/bark_oak_n.webp';import barkP from '../assets/bark_pine.webp';import barkPN from '../assets/bark_pine_n.webp';
import leafOak from '../assets/leaf_oak.webp';import leafAsh from '../assets/leaf_ash.webp';import leafAspen from '../assets/leaf_aspen.webp';import leafPine from '../assets/leaf_pine.webp';
export const LAYER={grass:0,moss:1,soil:2,sand:3,rock:4,cliff:5,stone:6,snow:7,planks:8,fabric:9,barkOak:10,barkPine:11,brick:12,tile:13,plaster:14,asphalt:15};
const SRC=[[grass,grassN],[moss,mossN],[soil,soilN],[sand,sandN],[rock,rockN],[cliff,cliffN],[stone,stoneN],[snow,snowN],[planks,planksN],[fabric,fabricN],[barkO,barkON],[barkP,barkPN]];
const img=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('A texture could not be read'));i.src=u});
const cv=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// ---- drawn surfaces: each returns {h:height 0..1, c:[r,g,b] 0..1} for u,v in 0..1, tiling
const hash=(i,j,k=0)=>{let n=Math.imul(i*374761393+j*668265263+k*974711,1274126177);n=(n^(n>>>13));n=Math.imul(n,1103515245);return((n^(n>>>16))>>>0)/4294967296};
const vn=(x,y,p,k)=>{const X=Math.floor(x),Y=Math.floor(y),f=x-X,g=y-Y,u=f*f*(3-2*f),v=g*g*(3-2*g),h=(i,j)=>hash(((i%p)+p)%p,((j%p)+p)%p,k);return (h(X,Y)*(1-u)+h(X+1,Y)*u)*(1-v)+(h(X,Y+1)*(1-u)+h(X+1,Y+1)*u)*v};
const fb=(u,v,p,o,k)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*vn(u*p,v*p,p,k+i);p*=2;a*=.5}return s/(1-Math.pow(.5,o))};
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const DRAW=[
 (u,v)=>{const R=16,C=6,y=v*R,r=Math.floor(y),x=u*C+(r%2)*.5,c=Math.floor(x),fx=x-c,fy=y-r,w=fb(u,v,24,3,3)*.05;const e=Math.min(fx,1-fx)*2.6,g=Math.min(fy,1-fy);const m=sm(.05,.11,Math.min(e,g)-w+.02);const t=hash((c%C+C)%C,r,1),n=fb(u,v,48,3,9);const b=.62+.42*t+.35*(n-.5);const k=[.62*b,.34*b*(1-.12*t),.26*b];const mo=.66+.2*(n-.5);return {h:m*(.75+.25*n),c:k.map((q,i)=>q*m+[mo,mo*.97,mo*.9][i]*(1-m))}},
 (u,v)=>{const R=12,C=12,y=v*R,r=Math.floor(y),fy=y-r,x=u*C,c=Math.floor(x),fx=x-c;const t=hash(c%C,r%R,5),n=fb(u,v,40,3,11);const arch=Math.sqrt(Math.max(0,1-Math.pow(fx*2-1,2)));const lip=sm(0,.1,fy)*(1-.35*fy);const h=clamp((.25+.75*arch)*(.55+.45*lip));const b=(.7+.4*t+.3*(n-.5))*(.45+.55*sm(0,.16,fy))*(.6+.4*arch);return {h,c:[.72*b,.4*b*(1-.1*t),.29*b]}},
 (u,v)=>{const n=fb(u,v,12,5,21),m=fb(u,v,90,2,31),s=fb(u,v,4,3,41);const b=.86+.16*(n-.5)+.14*(m-.5)+.1*(s-.5);return {h:.5+.5*(n-.5)+.5*(m-.5),c:[b,b*.985,b*.95]}},
 (u,v)=>{const g=vn(u*256,v*256,256,51),n=fb(u,v,64,3,61),s=fb(u,v,5,4,71);let b=.33+.24*(g-.5)*g+.16*(n-.5)+.1*(s-.5);const cr=Math.abs(fb(u,v,6,4,81)-.5);b*=.72+.28*sm(.0,.012,cr);return {h:clamp(.5+.5*(g-.5)+.25*(n-.5)),c:[b,b,b*1.02]}}];
function drawn(fn,S){const c=new Uint8ClampedArray(S*S*4),n=new Uint8Array(S*S*4),H=new Float32Array(S*S);for(let j=0;j<S;j++)for(let i=0;i<S;i++){const k=j*S+i,o=fn((i+.5)/S,(j+.5)/S);H[k]=o.h;for(let q=0;q<3;q++)c[k*4+q]=o.c[q]*255;c[k*4+3]=255}
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){const k=(j*S+i)*4,a=(y,x)=>H[((y+S)%S)*S+(x+S)%S];const dx=(a(j,i-1)-a(j,i+1))*2.2,dy=(a(j+1,i)-a(j-1,i))*2.2,l=1/Math.sqrt(dx*dx+dy*dy+1);n[k]=(dx*l*.5+.5)*255;n[k+1]=(dy*l*.5+.5)*255;n[k+2]=H[j*S+i]*255;n[k+3]=255}return {c,n}}
const rs=(src,s,S)=>{const a=cv(s);a.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(src.buffer||src),s,s),0,0);const b=cv(S),g=b.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(a,0,0,S,S);return g.getImageData(0,0,S,S).data};
let IM=null;
export async function loadImages(){if(IM)return IM;const a=await Promise.all([...SRC.flat(),leafOak,leafAsh,leafAspen,leafPine].map(img));const D=DRAW.map(f=>drawn(f,512));return IM={pairs:SRC.map((_,i)=>[a[i*2],a[i*2+1]]),leaves:a.slice(SRC.length*2),D}}
const arr=(data,S,n,srgb,aniso)=>{const t=new THREE.DataArrayTexture(data,S,S,n);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;t.onUpdate=()=>{t.image={data:null,width:S,height:S,depth:n}};return t};
// colour array, normal array and the mean linear colour of each layer
export function buildArrays(S,NS,aniso=8){const n=SRC.length+DRAW.length,A=new Uint8Array(S*S*4*n),N=new Uint8Array(NS*NS*4*n),mean=[];const rd=(im,s)=>{const c=cv(s),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(im,0,0,s,s);return g.getImageData(0,0,s,s).data};
 const lin=x=>Math.pow(x/255,2.2);for(let l=0;l<n;l++){const d=l-SRC.length;const a=d<0?rd(IM.pairs[l][0],S):rs(IM.D[d].c,512,S),m=d<0?rd(IM.pairs[l][1],NS):rs(IM.D[d].n,512,NS);A.set(a,l*S*S*4);N.set(m,l*NS*NS*4);const s=[0,0,0];let c=0;for(let i=0;i<a.length;i+=404){for(let q=0;q<3;q++)s[q]+=lin(a[i+q]);c++}mean.push(new THREE.Vector3(...s.map(q=>q/c)))}
 return {alb:arr(A,S,n,true,aniso),nor:arr(N,NS,n,false,4),mean}}
// ---- leaf atlas, 3 x 2 cells: oak, ash, aspen / pine, palm frond, blossom. A small opaque corner serves the bark.
export function leafAtlas(C=512){const c=cv(C*3,C*2),g=c.getContext('2d');IM.leaves.forEach((im,i)=>g.drawImage(im,(i%3)*C,(i/3|0)*C,C,C));const r=rng(5);
 {g.save();g.translate(C*1.5,C*2);const s=C/512;g.scale(s,s);// palm frond: stem up the middle, long folded leaflets
  for(let pass=0;pass<2;pass++)for(let i=0;i<64;i++){const t=i/64,y=-14-t*486,L=(Math.sin(Math.PI*Math.min(1,.16+t*.86))*.9+.08)*208;for(const sd of[-1,1]){const a=(.92-.62*t)*(.94+.12*r()),dr=(1-t)*30*r(),x2=sd*Math.sin(a+.35)*L,y2=y-Math.cos(a+.2)*L*.62+dr,w=7.2-2.8*t;const v=.72+.38*r(),dk=pass?1:.72;g.fillStyle=`rgb(${62*v*dk+20*t|0},${108*v*dk|0},${38*v*dk|0})`;g.beginPath();g.moveTo(0,y+w*.7);g.quadraticCurveTo(x2*.5,y+(y2-y)*.36+w*.7,x2,y2);g.quadraticCurveTo(x2*.52,y+(y2-y)*.5-w*.5,0,y-w*.7);g.fill();g.strokeStyle=`rgba(190,205,120,.28)`;g.lineWidth=1;g.beginPath();g.moveTo(0,y);g.quadraticCurveTo(x2*.5,y+(y2-y)*.43,x2,y2);g.stroke()}}
  g.strokeStyle='#8f9a4e';g.lineWidth=6;g.beginPath();g.moveTo(0,0);g.lineTo(0,-470);g.stroke();g.restore()}
 {g.save();g.translate(C*2,C);const s=C/512;g.scale(s,s);g.lineCap='round';g.strokeStyle='#4a342c';const tw=(x,y,a,L,w)=>{const x2=x+Math.sin(a)*L,y2=y-Math.cos(a)*L;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();return [x2,y2]};const tips=[];let p=[256,506],a=0;for(let i=0;i<7;i++){a+=(r()-.5)*.35;const q=tw(p[0],p[1],a,62,9-i);for(const sd of[-1,1]){const b=tw(q[0],q[1],a+sd*(.7+r()*.4),60+r()*70,4);tips.push(b,[(b[0]+q[0])/2,(b[1]+q[1])/2])}p=q;tips.push(p)}
  for(const [x,y] of tips)for(let k=0;k<17;k++){const X=x+(r()-.5)*84,Y=y+(r()-.5)*78;if(X<16||X>496||Y<16||Y>470)continue;const R=9+r()*6,v=r();for(let q=0;q<5;q++){const an=q/5*6.283+v*6;g.fillStyle=`rgb(${250-14*v|0},${196+36*r()|0},${210+28*r()|0})`;g.beginPath();g.ellipse(X+Math.cos(an)*R*.55,Y+Math.sin(an)*R*.55,R*.62,R*.42,an,0,6.3);g.fill()}g.fillStyle='#d8708f';g.beginPath();g.arc(X,Y,R*.2,0,6.3);g.fill()}g.restore()}
 g.fillStyle='#808080';g.fillRect(C*3-20,C*2-20,20,20);
 // colour under transparent texels: average of the cell, so distant leaves keep their colour
 const im=g.getImageData(0,0,c.width,c.height),d=im.data,W=c.width;for(let cy=0;cy<2;cy++)for(let cx=0;cx<3;cx++){const s=[0,0,0];let n=0;for(let y=cy*C;y<(cy+1)*C;y+=3)for(let x=cx*C;x<(cx+1)*C;x+=3){const k=(y*W+x)*4;if(d[k+3]>200){s[0]+=d[k];s[1]+=d[k+1];s[2]+=d[k+2];n++}}for(let y=cy*C;y<(cy+1)*C;y++)for(let x=cx*C;x<(cx+1)*C;x++){const k=(y*W+x)*4,al=d[k+3]/255;if(al<.6){const f=al/.6;for(let q=0;q<3;q++)d[k+q]=d[k+q]*f+s[q]/n*(1-f)}}}
 const t=new THREE.DataTexture(new Uint8Array(d.buffer),W,c.height);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
// where a leaf card's uv (0..1, v up) lands in the atlas
export const leafUV=(cell,u,v)=>[(cell%3+u*.99+.005)/3,((cell/3|0)+(1-v)*.99+.005)/2];

// ---- grass cards, 4 cells side by side: short, tall with seed heads, daisies, clover-like leaves
export function grassAtlas(C=256){const c=cv(C*4,C),g=c.getContext('2d');const r=rng(12),s=C/256;g.scale(s,s);
 // fine curved blades, dark at the root and pale at the tip; only their brightness matters, colour comes from the ground
 const N=[150,95,105,120];for(let k=0;k<4;k++)for(let i=0;i<N[k];i++){const pass=i/N[k],x=k*256+128+(r()+r()-1)*112,H=(k===3?50+r()*95:[150,225,165][k]*(.35+.65*Math.sqrt(r())))*(1-.2*pass),lean=(r()-.5)*(k===1?80:120)*(.4+r()),w=1.1+r()*1.7,v=(.42+.42*pass)*(.75+.5*r());const X=clamp(x+lean,k*256+5,k*256+251),dry=r()<.22;
  const q=g.createLinearGradient(0,256,0,256-H),C3=(b)=>`rgb(${(dry?225:176)*b|0},${(dry?205:192)*b|0},${(dry?150:128)*b|0})`;q.addColorStop(0,C3(v*.5));q.addColorStop(.45,C3(v));q.addColorStop(1,C3(Math.min(1.12,v*1.35)));g.fillStyle=q;g.beginPath();g.moveTo(x-w,257);g.quadraticCurveTo(x-w*.7+lean*.12,256-H*.62,X,256-H);g.quadraticCurveTo(x+w*.9+lean*.18,256-H*.56,x+w,257);g.fill();
  if(k===1&&i%5===0){g.fillStyle=`rgb(${214*v+30|0},${196*v+26|0},${146*v+16|0})`;for(let q=0;q<9;q++){g.beginPath();g.ellipse(X-lean*.02*q+(q%2?1.8:-1.8),256-H+q*4.4,1.5,3.6,q%2?.4:-.4,0,7);g.fill()}}
  if(k===2&&i>70&&i%7===0){for(let q=0;q<9;q++){const a=q/9*6.28;g.fillStyle='#f6f3e8';g.beginPath();g.ellipse(X+Math.cos(a)*4.6,250-H+8+Math.sin(a)*3.2,3.3,1.9,a,0,7);g.fill()}g.fillStyle='#e8b32e';g.beginPath();g.arc(X,250-H+8,2.5,0,7);g.fill()}
  if(k===3&&i%2){for(let q=0;q<3;q++){const a=q*2.1+r()*2;g.fillStyle=`rgb(${160*v|0},${192*v|0},${128*v|0})`;g.beginPath();g.ellipse(X+Math.cos(a)*5,256-H+Math.sin(a)*4,5.4,3.2,a,0,7);g.fill()}}}
 const im=g.getImageData(0,0,c.width,c.height),d=im.data;for(let i=0;i<d.length;i+=4)if(d[i+3]<130){const f=d[i+3]/130;d[i]=d[i]*f+130*(1-f);d[i+1]=d[i+1]*f+140*(1-f);d[i+2]=d[i+2]*f+100*(1-f)}
 const t=new THREE.DataTexture(new Uint8Array(d.buffer),c.width,c.height);t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
