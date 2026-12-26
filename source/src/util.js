export const TAU=Math.PI*2, D2R=Math.PI/180;
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt);
export const ss=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
export const wrapPi=a=>{a=(a+Math.PI)%TAU;if(a<0)a+=TAU;return a-Math.PI};
export const hyp=(x,z)=>Math.sqrt(x*x+z*z);
export function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
// ---- gradient noise
const P=new Uint8Array(512),GX=new Float32Array(256),GZ=new Float32Array(256);
{const r=rng(1996);const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=(r()*(i+1))|0;[p[i],p[j]]=[p[j],p[i]]}
for(let i=0;i<512;i++)P[i]=p[i&255];for(let i=0;i<256;i++){const a=i/256*TAU;GX[i]=Math.cos(a);GZ[i]=Math.sin(a)}}
export function noise(x,z){const X=Math.floor(x),Z=Math.floor(z),fx=x-X,fz=z-Z,xi=X&255,zi=Z&255;
const u=fx*fx*fx*(fx*(fx*6-15)+10),v=fz*fz*fz*(fz*(fz*6-15)+10);
const a=P[P[xi]+zi],b=P[P[xi+1]+zi],c=P[P[xi]+zi+1],d=P[P[xi+1]+zi+1];
const n0=GX[a]*fx+GZ[a]*fz,n1=GX[b]*(fx-1)+GZ[b]*fz,n2=GX[c]*fx+GZ[c]*(fz-1),n3=GX[d]*(fx-1)+GZ[d]*(fz-1);
const k=n0+(n1-n0)*u,l=n2+(n3-n2)*u;return (k+(l-k)*v)*1.5}
export function fbm(x,z,o=5){let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*noise(x*f+i*17.3,z*f-i*9.1);a*=.5;f*=2.03}return s}
export function ridge(x,z,o=5){let s=0,a=.5,f=1,w=1;for(let i=0;i<o;i++){let n=1-Math.abs(noise(x*f+i*7.7,z*f+i*3.1));n*=n;s+=a*n*w;w=clamp(n*1.6);a*=.5;f*=2.1}return s}
export function segDist(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az;let t=((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1);t=clamp(t);return hyp(px-ax-dx*t,pz-az-dz*t)}
export function polyDist(px,pz,pts){let m=1e9;for(let i=0;i<pts.length-1;i++){const d=segDist(px,pz,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1]);if(d<m)m=d}return m}
// smooth a polyline (catmull-rom)
export function smoothLine(pts,n=8){const o=[];for(let i=0;i<pts.length-1;i++){const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];
for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;o.push(p1.map((_,c)=>.5*(2*p1[c]+(p2[c]-p0[c])*t+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t2+(3*p1[c]-p0[c]-3*p2[c]+p3[c])*t3)))}}o.push(pts[pts.length-1]);return o}
export const fmtTime=t=>{t=Math.max(0,t);const m=Math.floor(t/60),s=Math.floor(t%60),c=Math.floor(t*100%100);return `${m}:${String(s).padStart(2,'0')}.${String(c).padStart(2,'0')}`};
export const hdgVec=(h)=>[Math.sin(h*D2R),-Math.cos(h*D2R)];
// level ground for something to stand on; blends into the land around it
export const flatTo=(h,x,z,f)=>{ // f:[x,z,r,h,blend, (hx,hz,len) optional capsule]
  const d=f.to?segDist(x,z,f.p[0],f.p[1],f.to[0],f.to[1]):hyp(x-f.p[0],z-f.p[1]);
  if(d>f.r+f.b)return h; return lerp(f.h,h,ss(f.r,f.r+f.b,d));};
export function mix3(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
