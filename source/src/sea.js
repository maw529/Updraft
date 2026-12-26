// The sea. One set of waves drives everything: the mesh, the light on it, and how boats ride it.
//  - swell: six long waves travelling with the trade wind, lower in shallow or sheltered water
//  - breakers: follow the distance to the shore, stand up over a shelving beach, throw their lip forward and run out as foam
//  - a map per island says how far the shore is, where the water is sheltered, and where rocks and piers stand in it
// Looks only: the water level that flight, landing and scoring use stays at 0.
import * as THREE from 'three';
import {U} from './gfx.js';
import {TAU,clamp,rng,ss} from './util.js';
const G=9.81,WIND=.46;
// wavelength, height, bearing off the wind, sharpness of the crest
const W=[[83,.36,0,.55],[52,.25,.55,.6],[33,.16,-.62,.7],[20.5,.095,.95,.7],[12.6,.052,-.28,.7],[7.6,.028,1.35,.6]].map(([l,a,b,q],i)=>{const k=TAU/l,d=WIND+b;return {l,a,q,k,w:Math.sqrt(G*k),x:Math.cos(d),z:Math.sin(d),p:i*2.4}});
const f=v=>{const s=(+v).toFixed(5);return s.includes('.')?s:s+'.'};
export const PERIOD=6.6,LEN=27;
// needs uTime, uHalf, uHt and uDetail
export const SEA_GLSL=`
uniform sampler2D uSea;uniform vec3 uCalm;uniform float uSwell;
vec4 seaMap(vec2 p){vec4 m=textureLod(uSea,p/(uHalf*2.)+.5,0.);m.g*=1.-uCalm.z*(1.-smoothstep(16.,52.,distance(p,uCalm.xy)));return m;}
// height in x, slope in yz, how pinched the crests are in w; fp is the size of the detail that can still be seen, lost collects what cannot
vec4 swell(vec2 p,float A,float fp,out vec2 off,out float lost){vec4 o=vec4(0.);off=vec2(0.);lost=0.;A*=uSwell*(.8+.34*sin(p.x*.0061+uTime*.05)*sin(p.y*.0047));if(A>=.004){float h=0.,s=0.,c=0.,a=0.,g=0.;
${W.map(w=>` g=1.-smoothstep(.12,.34,fp*${f(1/w.l)});a=${f(w.a)}*A;lost+=(1.-g)*a*a*${f(w.k*w.k)};a*=g;if(a>.0005){h=dot(p,vec2(${f(w.x)},${f(w.z)}))*${f(w.k)}-uTime*${f(w.w)}+${f(w.p)};s=sin(h);c=cos(h);o+=a*vec4(s,vec2(${f(w.x*w.k)},${f(w.z*w.k)})*c,${f(w.k)}*s);off+=vec2(${f(w.x*w.q)},${f(w.z*w.q)})*(a*c*2.);}`).join('\n')}
 }return o;}
// waves that break on beaches. h height, sl slope away from the shore, lip how far the crest is thrown forward, fm foam, fc the steep front
struct Brk{float h,sl,lip,fm,fc,beach;};
Brk breakers(vec2 p,vec4 m,float depth){Brk b=Brk(0.,0.,0.,0.,0.,0.);float d=m.r;if(d>125.||d<-24.||m.b<.04)return b;
 b.beach=(1.-smoothstep(.13,.30,depth*d/(d*d+40.)))*m.b;if(b.beach<.02)return b;
 float n1=textureLod(uDetail,p*.0019,3.).r+(textureLod(uDetail,p*.031,1.).r-.5)*.045,ph=d*${f(1/LEN)}+uTime*${f(1/PERIOD)}+(n1-.5)*1.5,id=floor(ph),u=ph-id;
 float q=smoothstep(.34,.58,textureLod(uDetail,vec2(id*.137,id*.271)+p*.0023,0.).g),st=1.-smoothstep(16.,95.,d);
 float H0=(.35+.75*q)*b.beach*(1.-smoothstep(45.,120.,d))*(.55+.55*uSwell)*(1.-uCalm.z*(1.-smoothstep(16.,52.,distance(p,uCalm.xy)))),lim=.56*max(depth,0.)+.07,H=min(H0,lim),br=smoothstep(.0,.5,H0-lim)*smoothstep(.12,.4,H0);
 float wf=mix(.36,.085,st),wb=.52,k=u<.42?(u-.42+wf)/wf:1.-(u-.42)/wb;k=clamp(k,0.,1.);float s=k*k*(3.-2.*k);if(u>.42)s=mix(s,k*k,.5);
 b.h=H*s;b.sl=H*(u<.42?6.*k*(1.-k)/wf:-(3.*k*(1.-k)+k)/wb)*${f(1/LEN)};
 float curl=smoothstep(.02,.35,br)*(1.-smoothstep(.55,1.,br));b.lip=s*s*H*(.7*st+2.3*curl);
 b.fc=(u<.42?s*(1.-s)*4.:0.)*smoothstep(.15,.5,H)*st;
 b.fm=br*(u<.42?smoothstep(.25,.8,s):exp(-(u-.42)*7.5))+smoothstep(.35,.8,H)*st*smoothstep(.9,1.,s)*.7;return b;}
// the sheet of water that runs up the sand and drains back
float swash(vec2 p,vec4 m,float beach){float n1=textureLod(uDetail,p*.0019,3.).r;float t=fract(m.r*${f(.4/LEN)}+uTime*${f(1/PERIOD)}+(n1-.5)*1.5+.2);return beach*(.05+.21*sin(3.14159*pow(t,.6)))*(1.-smoothstep(4.,26.,abs(m.r)))*(.5+.6*uSwell);}
`;
// ---- the disc of water round the camera: fine near you, coarse at the horizon
export function seaGeometry(q){const [g,S,m]={lowest:[.09,72,3],low:[.075,96,2.4],medium:[.042,144,1.35],high:[.032,184,1],ultra:[.024,240,.75]}[q]||[.04,144,1.3];
 const R=[0];for(let r=m;r<23000;r+=Math.max(m,r*g*(r>500?2.2:1)))R.push(r);const P=[0,0,0],I=[];for(let i=1;i<R.length;i++)for(let s=0;s<S;s++){const a=(s+(i%2)*.5)/S*TAU;P.push(Math.cos(a)*R[i],0,Math.sin(a)*R[i])}
 const at=(i,s)=>1+(i-1)*S+(s+S)%S;for(let s=0;s<S;s++)I.push(0,at(1,s+1),at(1,s));for(let i=1;i<R.length-1;i++)for(let s=0;s<S;s++){const o=i%2,a=at(i,s),b=at(i,s+1),c=at(i+1,s+o),d=at(i+1,s+o+(o?-1:1));if(o){I.push(a,b,c,a,c,d)}else I.push(a,b,c,b,d,c)}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setIndex(I);G.userData.step=g;return G}
// foam: a lace of cells at two sizes, and fine bubbles
export function foamTexture(S=256){const mk=(n,sd)=>{const r=rng(sd),P=[];for(let i=0;i<n*n;i++)P.push([r(),r()]);return (x,y)=>{x*=n;y*=n;const X=Math.floor(x),Y=Math.floor(y);let a=9,b=9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const q=P[((Y+j+n)%n)*n+(X+i+n)%n],u=X+i+q[0]-x,v=Y+j+q[1]-y,d=Math.sqrt(u*u+v*v);if(d<a){b=a;a=d}else if(d<b)b=d}return [a,b-a]}};
 const A=mk(9,3),B=mk(21,8),C=mk(46,5),d=new Uint8Array(S*S*4);for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=i/S,y=j/S,w=.018*Math.sin(TAU*(x*3+y*2))+.014*Math.sin(TAU*(y*5-x*2)),v=.018*Math.sin(TAU*(y*3-x*2)+1)+.012*Math.sin(TAU*(x*6+y)),X=(x+w+1)%1,Y=(y+v+1)%1,a=A(X,Y)[1],b=B(X,Y)[1],c=C(X,Y);
  const l1=1-ss(0,.30,a),l2=1-ss(0,.34,b),k=(j*S+i)*4;d[k]=clamp(l1*.62+l2*.42)*255;d[k+1]=clamp(l2*.5+(1-c[0])*.55)*255;d[k+2]=clamp(1-c[0]*1.3)*255;d[k+3]=255}
 const t=new THREE.DataTexture(d,S,S);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
// ---- what the sea needs to know about an island
const N=512,HALF=THREE.DataUtils.toHalfFloat;
export class Sea{
 constructor(w){this.w=w;const hf=w.hf,c=hf.size/N,o=hf.half,H=new Float32Array(N*N),D=this.D=new Float32Array(N*N),px=new Float32Array(N*N).fill(1e6),pz=new Float32Array(N*N).fill(1e6);this.c=c;const X=i=>(i+.5)*c-o;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++)H[j*N+i]=hf.at(X(i),X(j));
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const k=j*N+i,h=H[k],s=h<0;if((H[k-1]<0)===s&&(H[k+1]<0)===s&&(H[k-N]<0)===s&&(H[k+N]<0)===s)continue;const gx=(H[k+1]-H[k-1])/(2*c),gz=(H[k+N]-H[k-N])/(2*c),g2=gx*gx+gz*gz+1e-6;let t=h/g2,l=Math.abs(t)*Math.sqrt(g2);if(l>c)t*=c/l;px[k]=X(i)-gx*t;pz[k]=X(j)-gz*t}
  const near=(k,x,z,n)=>{if(px[n]>9e5)return;const a=px[n]-x,b=pz[n]-z,q=px[k]-x,r=pz[k]-z;if(a*a+b*b<q*q+r*r){px[k]=px[n];pz[k]=pz[n]}};
  for(let pass=0;pass<2;pass++){for(let j=1;j<N;j++){for(let i=1;i<N-1;i++){const k=j*N+i,x=X(i),z=X(j);near(k,x,z,k-1);near(k,x,z,k-N);near(k,x,z,k-N-1);near(k,x,z,k-N+1)}for(let i=N-2;i>=0;i--)near(j*N+i,X(i),X(j),j*N+i+1)}
   for(let j=N-2;j>=0;j--){for(let i=N-2;i>0;i--){const k=j*N+i,x=X(i),z=X(j);near(k,x,z,k+1);near(k,x,z,k+N);near(k,x,z,k+N+1);near(k,x,z,k+N-1)}for(let i=1;i<N;i++)near(j*N+i,X(i),X(j),j*N+i-1)}}
  // open water within a quarter of a kilometre: bays and lagoons are calmer
  const B=new Float32Array(N*N),r=Math.round(230/c),T=new Float32Array(N*N);for(let j=0;j<N;j++){let s=0;const at=i=>i<0||i>=N||H[j*N+i]<0?1:0;for(let i=-r;i<=r;i++)s+=at(i);for(let i=0;i<N;i++){T[j*N+i]=s/(2*r+1);s+=at(i+r+1)-at(i-r)}}for(let i=0;i<N;i++){let s=0;const at=j=>j<0||j>=N?1:T[j*N+i];for(let j=-r;j<=r;j++)s+=at(j);for(let j=0;j<N;j++){B[j*N+i]=s/(2*r+1);s+=at(j+r+1)-at(j-r)}}
  this.base=new Float32Array(N*N);this.open=new Float32Array(N*N);const A=new Uint16Array(N*N*4);this.A=A;
  for(let k=0;k<N*N;k++){const i=k%N,j=k/N|0,d=Math.min(900,Math.hypot(px[k]-X(i),pz[k]-X(j)))*(H[k]<0?1:-1);D[k]=d;this.open[k]=ss(.24,.45,B[k]);this.base[k]=ss(.8,13,-H[k])*ss(.26,.6,B[k])}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;A[k*4]=HALF(D[k]);A[k*4+2]=HALF(this.open[k])}
  const t=this.t=new THREE.DataTexture(A,N,N,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;
  // which way the shore lies
  const g=new Uint8Array(N*N*4);for(let k=0;k<N*N;k++){const a=Math.atan2(D[Math.min(N-1,(k/N|0)+1)*N+k%N]-D[Math.max(0,(k/N|0)-1)*N+k%N],D[(k/N|0)*N+Math.min(N-1,k%N+1)]-D[(k/N|0)*N+Math.max(0,k%N-1)]);g[k*4]=(Math.cos(a)*.5+.5)*255;g[k*4+1]=(Math.sin(a)*.5+.5)*255;g[k*4+2]=255}
  // things standing in the water, as metres to the nearest one
  const O=[];for(const q of w.solids.all){if(q.y0>.4||q.y1<.8||q.dead)continue;const R=q.t?q.r:Math.max(q.hx,q.hz);if(R<.2||hf.at(q.x,q.z)>-.4)continue;O.push([q.x,q.z,(q.t?R:Math.min(q.hx,q.hz)*1.1)*(R>5?1.18:1),R*1.2])}
  this.objs=O;const M=N;for(let k=0;k<N*N;k++)g[k*4+2]=255;for(const [x,z,r,R] of O){const m=R+22,i0=Math.max(0,((x-m+o)/c)|0),i1=Math.min(M-1,((x+m+o)/c)|0),j0=Math.max(0,((z-m+o)/c)|0),j1=Math.min(M-1,((z+m+o)/c)|0);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(X(i)-x,X(j)-z)-r,k=(j*M+i)*4+2,v=clamp((d+5)/25)*255;if(v<g[k])g[k]=v}}
  const s=this.s=new THREE.DataTexture(g,N,N);s.minFilter=s.magFilter=THREE.LinearFilter;s.needsUpdate=true;this.calm([])}
 // flatten the swell round things that float at a fixed height
 calm(P){const c=this.c,o=this.w.hf.half,a=this.amp=this.base.slice();for(const [x,z,r] of P){const m=r+55,i0=Math.max(0,((x-m+o)/c)|0),i1=Math.min(N-1,((x+m+o)/c)|0),j0=Math.max(0,((z-m+o)/c)|0),j1=Math.min(N-1,((z+m+o)/c)|0);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot((i+.5)*c-o-x,(j+.5)*c-o-z);a[j*N+i]*=.10+.90*ss(r+6,r+50,d)}}
  for(let k=0;k<N*N;k++)this.A[k*4+1]=HALF(a[k]);this.t.needsUpdate=true}
 use(){U.uSea.value=this.t;U.uSeaO.value=this.s;if(!U.uFoamT.value)U.uFoamT.value=foamTexture()}
 // height of the swell, for boats. The same sum as the shader
 at(x,z){const c=this.c,o=this.w.hf.half,i=clamp(((x+o)/c)|0,0,N-1),j=clamp(((z+o)/c)|0,0,N-1),t=U.uTime.value,k=U.uCalm.value;let A=this.amp[j*N+i]*U.uSwell.value*(.8+.34*Math.sin(x*.0061+t*.05)*Math.sin(z*.0047)),h=0;A*=1-k.z*(1-ss(16,52,Math.hypot(x-k.x,z-k.y)));for(let i=0;i<5;i++){const w=W[i];h+=w.a*A*Math.sin((x*w.x+z*w.z)*w.k-t*w.w+w.p)}return h}
 // lift something floating and lean it with the slope of the water under it
 ride(o,out,k=.85){const p=o.position,a=o.rotation.y,s=Math.sin(a),c=Math.cos(a);let H=o.userData.hull;if(!H){const g=o.geometry;if(g&&!g.boundingBox)g.computeBoundingBox();const b=g?.boundingBox;H=o.userData.hull=b?[clamp((b.max.z-b.min.z)*.35,2,40),clamp((b.max.x-b.min.x)*.35,1.5,8)]:[4,4]}
  // a long hull lies across several waves, so it is held up by its bow, middle and stern together
  const [e,q]=H,K=k*(1-ss(.8,1.2,Math.abs(p.y))),F=this.at(p.x-s*e,p.z-c*e),B=this.at(p.x+s*e,p.z+c*e),R=this.at(p.x+c*q,p.z-s*q),L=this.at(p.x-c*q,p.z+s*q);out.y=(this.at(p.x,p.z)*2+F+B)/4*K;out.x=clamp((F-B)/(2*e),-.3,.3)*K;out.z=clamp((R-L)/(2*q),-.3,.3)*K}
 dispose(){this.t.dispose();this.s.dispose()}
}
// ---- how high the shadow of the hills reaches, everywhere: one sweep away from the sun
export function shadowHeights(hf,sun,tex){const n=385,c=hf.size/(n-1),S=new Float32Array(n*n),l=Math.hypot(sun.x,sun.z)||1e-3,dx=sun.x/l,dz=sun.z/l,ax=Math.abs(dx)>Math.abs(dz),m=ax?dx:dz,o=ax?dz/Math.abs(dx):dx/Math.abs(dz),s=Math.sign(m),st=c*Math.hypot(1,o),drop=Math.min(sun.y/l,9)*st,A=tex?.image.data||new Uint16Array(n*n);
 for(let a=0;a<n;a++){const p=s>0?n-1-a:a;for(let q=0;q<n;q++){const k=ax?q*n+p:p*n+q,h=hf.at((ax?p:q)*c-hf.half,(ax?q:p)*c-hf.half);let v=-300;const P=p+s;if(P>=0&&P<n){const f=q+o,i=Math.floor(f),t=f-i,g=j=>j<0||j>=n?-300:S[ax?j*n+P:P*n+j];v=g(i)*(1-t)+g(i+1)*t-drop}S[k]=Math.max(h,v,-300);A[k]=HALF(v)}}
 const t=tex||new THREE.DataTexture(A,n,n,THREE.RedFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t}
