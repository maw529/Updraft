// The clouds themselves: heaps of round heads on flat feet, modelled one by one and stored as a small 3D map that repeats across the sky.
// Every kind of cloud drawing reads this one map: the ray-march, the simple puffs of the lower levels, shadows, reflections and "am I inside one".
import {clamp,rng,TAU} from './util.js';
export const TILE=9600,SPAN=900,FOOT=70,DN=160,DR=510; // metres across, metres high, room below the feet, and how distance is packed into a byte
// two skies in one map: the clouds of a fair day, and those with all the rest that a grey day brings. In between, one grows into the other
export const FAIR=.46;
const S=192,H=40,CX=TILE/S,CY=SPAN/H,FAR=DR-DN;
let F=null;
// one cloud: a few big heads side by side, highest in the middle, with smaller ones budding from their tops and shoulders
function heap(r,x,z,W,rank){const a=r()*TAU,ca=Math.cos(a),sa=Math.sin(a),long=1.15+r()*.75,n=W>600?7+(r()*4|0):W>300?5+(r()*3|0):2+(r()*3|0),L=[],big=[],y0=r()*46;
 for(let i=0;i<n;i++){const t=n<2?0:(i/(n-1)*2-1)*.92+(r()-.5)*.25,u=(r()-.5)*.95*(1-t*t*.6),k=1-.52*Math.abs(t)-.18*Math.abs(u),R=W*(.19+.08*r())*(.60+.66*k),X=t*W*.5*long,Z=u*W*.5;
  const h=R*(.34+.26*r())+W*.13*k*r();big.push([X*ca-Z*sa,h,X*sa+Z*ca,R]);}
 for(const b of big){L.push([...b,1]);const m=W>300?5+(r()*4|0):3;for(let j=0;j<m;j++){const e=.12+1.15*r(),g=r()*TAU,R=b[3]*(.34+.26*r()),q=b[3]*.86;L.push([b[0]+Math.cos(g)*Math.cos(e)*q,b[1]+Math.sin(e)*q*.92,b[2]+Math.sin(g)*Math.cos(e)*q,R,0])}}
 return {x,z,y0,W,rank,L}}
// the sky over one tile: a few great heaps, many middling ones, and crumbs around them
function plan(){const r=rng(2207),C=[],put=(n,w0,w1,gap,k0,k1)=>{for(let i=0;i<n;i++){const W=w0+(w1-w0)*r();let x,z,ok=false;for(let t=0;t<40&&!ok;t++){x=r()*TILE;z=r()*TILE;ok=C.every(c=>{let a=Math.abs(c.x-x),b=Math.abs(c.z-z);a=Math.min(a,TILE-a);b=Math.min(b,TILE-b);return Math.hypot(a,b)>(c.W+W)*gap})}if(ok)C.push(heap(r,x,z,W,k0+(k1-k0)*(i+.5)/n))}};
 put(5,1150,1500,.85,.05,.75);put(17,620,980,.72,.02,1);put(34,320,560,.66,0,1);put(46,120,250,.62,0,1);return C}
export function cloudField(){if(F)return F;const C=plan(),N=S*S*H,A=new Float32Array(N).fill(FAR),B=new Float32Array(N).fill(FAR);const mod=(i,n)=>((i%n)+n)%n;
 for(const c of C){let R=0,top=0;for(const l of c.L){R=Math.max(R,Math.hypot(l[0],l[2])+l[3]);top=Math.max(top,l[1]+l[3])}const E=230,k=clamp(c.W*.05,10,42),i0=Math.floor((c.x-R-E)/CX),i1=Math.ceil((c.x+R+E)/CX),j0=Math.floor((c.z-R-E)/CX),j1=Math.ceil((c.z+R+E)/CX);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=(i+.5)*CX-c.x,z=(j+.5)*CX-c.z,h2=Math.hypot(x,z)-R;if(h2>E)continue;const at=mod(j,S)*S+mod(i,S),V=c.L.filter(l=>Math.hypot(x-l[0],z-l[2])<l[3]+E),n=V.length;if(!n)continue;
   for(let q=0;q<H;q++){const y=(q+.5)*CY-FOOT-c.y0;if(y-top>E)continue;let s=0,m=1e9;
    for(let o=0;o<n;o++){const l=V[o],a=x-l[0],b=(y-l[1])*1.12,g=z-l[2],d=Math.sqrt(a*a+b*b+g*g)-l[3];if(d<m)m=d;if(d<m+k*5)s+=Math.exp(-d/k)}
    let d=s>0?Math.max(-k*Math.log(s),m-k*1.6):m;const f=-y+6;d=d>f+36?d:f>d+36?f:Math.max(d,f)+(36-Math.abs(d-f))**2/144;/* flat feet */
    const e=q*S*S+at;if(c.rank<=FAIR&&d<A[e])A[e]=d;if(d<B[e])B[e]=d}}}
 const d3=new Uint8Array(N*2),d2=new Uint8Array(S*S*4),pack=d=>Math.round(clamp((d+DN)/DR)*255);for(let i=0;i<N;i++){d3[i*2]=pack(A[i]);d3[i*2+1]=pack(B[i])}
 for(let i=0;i<S*S;i++){let m=255,k=255;for(let q=0;q<H;q++){const e=(q*S*S+i)*2;m=Math.min(m,d3[e]);k=Math.min(k,d3[e+1])}d2[i*4]=m;d2[i*4+1]=k;d2[i*4+3]=255}
 // the big heads alone, for the levels that draw clouds as soft discs
 const P=[];for(const c of C)for(const l of c.L)if(l[4]||l[3]>95)P.push([c.x+l[0],l[1]+c.y0,c.z+l[2],l[3],c.rank,r01(P.length),c.W]);
 return F={d3,d2,S,H,P,C}}
const r01=i=>{const s=Math.sin(i*127.1+3.7)*43758.5453;return s-Math.floor(s)};
// how many clouds are out: x = 0 the fair-weather set, 1 all of them; y = how far each swells. cov is the old measure: .53 fair, .37 closed
export function cover(cov,o){const a=clamp((.53-cov)/.16);o.set(clamp(a*1.2),115*a*a)}
// signed distance to the nearest cloud, metres; x and z on the tile, h above the feet
export function cloudDist(x,z,h,K){const {d3}=cloudField(),X=x/CX-.5,Z=z/CX-.5,Y=clamp((h+FOOT)/CY-.5,0,H-1.001),i=Math.floor(X),j=Math.floor(Z),q=Math.floor(Y),u=X-i,v=Z-j,w=Y-q,m=n=>((n%S)+S)%S;let d=0,k=0;
 for(let a=0;a<8;a++){const g=(a&1?u:1-u)*(a&2?v:1-v)*(a&4?w:1-w);if(!g)continue;const e=((q+(a>>2))*S*S+m(j+(a>>1&1))*S+m(i+(a&1)))*2;d+=d3[e]*g;k+=d3[e+1]*g}
 d+=(k-d)*K.x;return d/255*DR-DN-K.y*clamp(h/120)+Math.max(0,-h-FOOT,h+FOOT-SPAN)}
