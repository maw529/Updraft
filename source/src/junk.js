// The junks of Mikazuki: planked hulls with a square bow and a high poop, three raked masts and tanned sails on bamboo battens.
// Built from the lines of southern fishing junks. The bow points to -z, the waterline is y 0, starboard is +x.
import * as THREE from 'three';
import {B} from './build.js';
import {stdMat,U,SKY_GLSL} from './gfx.js';
import {SEA_GLSL} from './sea.js';
import {TAU,clamp,lerp,rng,ss,damp} from './util.js';
const lin=h=>{const c=new THREE.Color(h);return [c.r,c.g,c.b]},V=(x,y,z)=>new THREE.Vector3(x,y,z);
// what a surface is made of, for the shader below
const K={hull:0,deck:1,wood:2,mat:3,rope:4,iron:5,paint:6,lamp:7,cane:8,clay:9,net:10,rudder:11,flag:12,dark:13,leaf:14};
const C=Object.fromEntries(Object.entries({plank:'#94704f',wale:'#6e4e37',deck:'#b39a76',spar:'#a5835b',dark:'#4c372a',rail:'#80593d',green:'#6c8678',red:'#96493a',ochre:'#b98f52',mat:'#a08e6a',rope:'#a08d6c',iron:'#4d4540',cane:'#a8946c',clay:'#6d4a36',jar:'#59625a',white:'#d8d0be',black:'#14110f',lamp:'#ffc37a',leaf:'#4f6b33',basket:'#9a7a48',net:'#5c5140',fish:'#9aa6a8',fruit:'#c97a2a',flag:'#c4953f'}).map(([k,v])=>[k,lin(v)]));
// ---------------------------------------------------------------- pieces
const box=new THREE.BoxGeometry(1,1,1);
// a squared timber: the grain runs along its longest side
function bar(b,x,y,z,w,h,d,c,o={}){const m=Math.max(w,h,d);b.mt=o.k??K.wood;return b.add(box,c,x,y,z,w,h,d,o.rx||0,o.ry||0,o.rz||0,0,(v,n)=>{const p=[v.x*w,v.y*h,v.z*d],e=w===m?0:h===m?1:2,s=Math.abs(n.x)>.5?(e===2?1:2):Math.abs(n.y)>.5?(e===2?0:2):(e===1?0:1);return [p[s===e?0:s]+x*3.1+z,p[e]+y+z*.7]})}
const rod=(b,a,e,r,c,o={})=>{b.mt=o.k??K.wood;return b.beam(a,e,r,c,{seg:o.seg||7,r1:o.r1??r})};
// a curved sheet from two numbers 0..1; f gives the point, g its place in the texture (metres)
function sheet(b,nu,nv,f,g,c,k,flip=false){const p=[],u=[],ix=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){p.push(...f(i/nu,j/nv));u.push(g(i/nu,j/nv))}const m=nv+1;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*m+j,e=a+m;flip?ix.push(a,a+1,e,e,a+1,e+1):ix.push(a,e,a+1,e,e+1,a+1)}
 const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.setIndex(ix);q.computeVertexNormals();let n=0;b.mt=k;return b.add(q,c,0,0,0,1,1,1,0,0,0,0,()=>u[n++])}
// a moulding that follows a line. prof: points [out, up]; flat keeps its edges sharp
function run(b,P,prof,c,k,{flat=false,side=1}={}){const n=P.length-1,L=[0];for(let i=1;i<=n;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]));const O=P.map((_,i)=>{const a=P[Math.max(0,i-1)],e=P[Math.min(n,i+1)],dx=e[0]-a[0],dz=e[2]-a[2],l=Math.hypot(dx,dz)||1;return [-dz/l*side,dx/l*side]});
 const at=(i,q)=>[P[i][0]+O[i][0]*q[0],P[i][1]+q[1],P[i][2]+O[i][1]*q[0]],w=[0];for(let j=1;j<prof.length;j++)w.push(w[j-1]+Math.hypot(prof[j][0]-prof[j-1][0],prof[j][1]-prof[j-1][1]));const one=(a,e)=>sheet(b,n,e-a,(s,t)=>at(Math.round(s*n),prof[a+Math.round(t*(e-a))]),(s,t)=>[w[a+Math.round(t*(e-a))]+a*.37,L[Math.round(s*n)]],c,k,side<0);
 if(flat)for(let j=0;j<prof.length-1;j++)one(j,j+1);else one(0,prof.length-1)}
const turned=(b,x,y,z,prof,c,k,seg=10)=>{b.mt=k;return b.lathe(x,y,z,prof,c,{seg})};
// ---------------------------------------------------------------- the lines of the hull. t: 0 bow, 1 stern. v: 0 keel, 1 rail
const TYPES={
 // three-masted fishing junk, 20 m on deck
 A:{zb:-9.9,zs:9.5,rb:3.3,rs:1.5,bow:1.42,beam:2.85,stern:2.1,sb:2.95,sm:1.42,se:2.75,dr:1.3,tp:.675,yp:3.02,tf:.17,house:[-.2,2.6],
  masts:[{x:-.35,z:-7.7,y:2.1,h:10.4,r:.17,rake:.17,n:6,foot:1.25,luff:4.7,chord:4.1,peak:3.2,fwd:.85,sheet:[-.2,-.2,-2.2]},{x:0,z:-1.5,y:.7,h:16.2,r:.27,rake:.035,n:8,foot:2.15,luff:8.0,chord:8.1,peak:5.6,fwd:1.65,sheet:[0,2.7,4.9]},{x:-1.25,z:6.7,y:3.1,h:8.3,r:.14,rake:-.09,n:5,foot:1.55,luff:3.5,chord:3.9,peak:2.8,fwd:.7,sheet:[1.0,.9,4.3]}],lamps:[[1.55,5.05,9.6],[0,2.55,3.25]]},
 // two-masted coaster, 15 m, with a long shelter of matting
 B:{zb:-7.5,zs:7.1,rb:2.5,rs:1.1,bow:1.15,beam:2.3,stern:1.7,sb:2.35,sm:1.15,se:2.1,dr:1.05,tp:.75,yp:2.45,tf:.2,house:[-.9,3.1],
  masts:[{x:.25,z:-5.4,y:1.6,h:8.4,r:.14,rake:.15,n:5,foot:1.05,luff:3.8,chord:3.3,peak:2.6,fwd:.65,sheet:[-.1,-.1,-2]},{x:0,z:-.9,y:.5,h:12.6,r:.21,rake:.03,n:7,foot:2.25,luff:6.0,chord:6.3,peak:4.5,fwd:1.25,sheet:[0,2.2,3.9]}],lamps:[[1.2,4.3,7.3],[0,2.2,3.55]]}};
const W=(o,t)=>t<.5?lerp(o.bow,o.beam,Math.pow(Math.sin(t*Math.PI),.8)):lerp(o.beam,o.stern,Math.pow((t-.5)*2,2.2));
const S=(o,t)=>t<.46?lerp(o.sm,o.sb,Math.pow((.46-t)/.46,1.9)):lerp(o.sm,o.se,Math.pow((t-.46)/.54,1.7));
const KL=(o,t)=>t<.42?lerp(-o.dr,-.55,Math.pow((.42-t)/.42,2.6)):lerp(-o.dr,-.85,Math.pow((t-.42)/.58,2.4));
const full=t=>t<.45?lerp(.60,1.0,Math.pow((.45-t)/.45,1.4)):lerp(.60,.80,(t-.45)/.55);
function P(o,t,v,out=0){const a=v*Math.PI/2,k=KL(o,t),s=S(o,t),q=Math.min(1,1-Math.cos(a)),y=k+(s-k)*q,x=W(o,t)*Math.pow(Math.sin(a),full(t))+out;return [x,y,lerp(o.zb+o.rb*Math.pow(1-q,1.35),o.zs-o.rs*Math.pow(1-q,1.2),t)]}
const vAt=(o,t,y)=>Math.acos(clamp(1-(y-KL(o,t))/(S(o,t)-KL(o,t)),0,1))*2/Math.PI;
const tAt=(o,z)=>clamp((z-o.zb)/(o.zs-o.zb));
const floorY=(o,t)=>t<o.tf?S(o,o.tf)-.18+(o.tf-t)*1.2:S(o,t)-.74;
// a turned rail along a line of points
function balustrade(b,L,h,lo){run(b,L.map(p=>[p[0],p[1]+h,p[2]]),[[-.07,0],[-.07,.08],[.07,.08],[.07,0],[-.07,0]],C.rail,K.wood,{flat:true});run(b,L.map(p=>[p[0],p[1]+.1,p[2]]),[[-.045,0],[-.045,.06],[.045,.06],[.045,0]],C.rail,K.wood,{flat:true});let d=0;for(let i=1;i<L.length;i++){const a=L[i-1],e=L[i],l=Math.hypot(e[0]-a[0],e[2]-a[2]);for(;d<l;d+=lo?1.2:.27){const f=d/l,x=lerp(a[0],e[0],f),y=lerp(a[1],e[1],f),z=lerp(a[2],e[2],f);if(lo)rod(b,[x,y,z],[x,y+h,z],.05,C.red,{k:K.paint,seg:4});else turned(b,x,y+.14,z,[[.035,0],[.028,.08],[.052,.22],[.03,.38],[.045,h-.2],[.03,h-.14]],C.red,K.paint,6)}d-=l}}
// ---------------------------------------------------------------- everything but the sails
function* body(id,lo){const o=TYPES[id],b=new B(),r=rng(id==='A'?5:9),nt=lo?16:44,nv=lo?7:15,N=id==='A'?17:14;yield;b.solid=false;const T=(a,e,n)=>Array.from({length:n+1},(_,i)=>lerp(a,e,i/n));
 // planking
 for(const s of[-1,1])sheet(b,nt,nv,(t,v)=>{const p=P(o,t,v);return [p[0]*s,p[1],p[2]]},(t,v)=>[lerp(o.zb,o.zs,t)+40+s*7,v*N],C.plank,K.hull,s>0);yield;
 for(const e of[0,1]){const k=e?1:-1;sheet(b,lo?2:8,nv,(u,v)=>{const p=P(o,e,v),x=(u*2-1)*p[0];return [x,p[1],p[2]+k*(e?.10:.16)*(1-(u*2-1)*(u*2-1))]},(u,v)=>[(u*2-1)*2+e*9+20,v*N+.5],C.plank,K.hull,!e);yield;}yield;
 // rubbing strakes: half logs that take the knocks
 const half=q=>[[-.02,-q],[q*.75,-q*.7],[q*1.05,0],[q*.75,q*.7],[-.02,q]];
 for(const s of[-1,1])for(const [v,q] of lo?[[.78,.11],[.955,.1]]:[[.70,.075],[.785,.10],[.87,.085],[.955,.10]])run(b,T(0,1,nt).map(t=>{const p=P(o,t,v);return [p[0]*s,p[1],p[2]]}),half(q),C.wale,K.wood,{side:-s});yield;
 // rail, inner side of the bulwark, and its ribs
 for(const s of[-1,1]){run(b,T(-.012,1.0,nt).map(t=>{const p=P(o,Math.max(t,0),1);return [p[0]*s,p[1],p[2]+Math.min(0,t)*20]}),[[-.16,0],[-.16,.10],[.13,.10],[.13,-.02]],C.rail,K.wood,{flat:true,side:-s});yield;
  sheet(b,nt,2,(u,v)=>{const t=u*o.tp,y=lerp(floorY(o,t)-.05,S(o,t),v),p=P(o,t,vAt(o,t,y));return [(p[0]-.09)*s,y,p[2]]},(u,v)=>[u*13+50,v*4],C.plank,K.deck,s<0);yield;
  if(!lo)for(let z=P(o,o.tf,1)[2]+.5;z<P(o,o.tp,1)[2]-.2;z+=.92){const t=tAt(o,z),y=floorY(o,t),p=P(o,t,vAt(o,t,(y+S(o,t))/2));bar(b,(p[0]-.16)*s,(y+S(o,t))/2,z,.13,S(o,t)-y,.11,C.rail)}yield;}yield;
 // decks
 const deck=(t0,t1,y,n,m)=>sheet(b,n,lo?2:8,(u,v)=>{const t=lerp(t0,t1,u),p=P(o,t,vAt(o,t,y(t)));return [(v*2-1)*(p[0]-.05),y(t)+.06*(1-(v*2-1)*(v*2-1)),lerp(o.zb,o.zs,t)]},(u,v)=>{const t=lerp(t0,t1,u);return [(v*2-1)*W(o,t),lerp(o.zb,o.zs,t)+m]},C.deck,K.deck,false);
 deck(o.tf,o.tp,t=>floorY(o,t),lo?6:18,30);deck(.0,o.tf,t=>floorY(o,t),lo?3:8,60);{const y0=floorY(o,o.tf+.001),y1=floorY(o,o.tf-.001),z=lerp(o.zb,o.zs,o.tf),w=P(o,o.tf,.95)[0];yield;bar(b,0,(y0+y1)/2,z,w*1.9,y1-y0+.1,.1,C.rail,{k:K.paint});bar(b,0,y1+.02,z,w*1.94,.12,.2,C.wale)}yield;
 // the bow: a heavy beam across the top, cheeks, eyes to see the way
 const bw=o.bow,sb=o.sb,zb=o.zb;bar(b,0,sb-.12,zb-.2,bw*2+1.15,.36,.42,C.wale);{const y=sb-.95,p=P(o,0,vAt(o,0,y));bar(b,0,y,p[2]-.14,p[0]*2+.14,.2,.24,C.wale)}yield;;for(const s of[-1,1]){bar(b,s*(bw+.02),sb+.10,zb+.02,.12,.34,1.0,C.rail,{rx:.16});bar(b,s*(bw+.45),sb-.12,zb-.2,.08,.44,.5,C.red,{k:K.paint});
  const t=.075,v=.79,p=P(o,t,v),a=P(o,t+.03,v),e=P(o,t,v+.06),n=V(a[0]-p[0],a[1]-p[1],a[2]-p[2]).cross(V(e[0]-p[0],e[1]-p[1],e[2]-p[2])).normalize();yield;if(n.x<0)n.negate();b.push(p[0]*s,p[1],p[2],s*Math.atan2(n.x,n.z)-0,-Math.asin(n.y));const R=id==='A'?.46:.37;b.mt=K.paint;b.cyl(0,0,.05,R,R*.96,.16,C.white,{rx:Math.PI/2,seg:lo?10:22});b.cyl(s*-.05,-.03,.15,R*.46,R*.42,.1,C.black,{rx:Math.PI/2,seg:lo?8:18});yield;b.cyl(0,0,.02,R*1.14,R*1.14,.1,C.red,{rx:Math.PI/2,seg:lo?10:22});b.pop();yield;}yield;
 // poop: cabin walls, a door, lattice windows
 const zp=lerp(o.zb,o.zs,o.tp),ze=o.zs+.75,yp=o.yp,Yp=z=>yp+.055*(z-zp),wp=z=>{const t=tAt(o,z);return (W(o,t)-.05)*(z>o.zs?1.02:1)},zs=T(zp,ze,lo?5:14);yield;
 for(const s of[-1,1]){sheet(b,zs.length-1,lo?1:4,(u,v)=>{const z=lerp(zp,ze,u),t=tAt(o,z),a=S(o,t)-.05,y=lerp(a,Yp(z),v);return [s*(wp(z)+.04*v),y,z]},(u,v)=>[lerp(zp,ze,u)*1,v*1.4+3],C.green,K.paint,s>0);yield;
  if(!lo)for(let i=0;i<(id==='A'?3:2);i++){const z=zp+.95+i*1.55,t=tAt(o,z),y=(S(o,t)+Yp(z))/2+.05,h=clamp((Yp(z)-S(o,t))*.62,.3,.72);b.push(s*(wp(z)+.05),y,z,s*(W(o,t+.02)-W(o,t-.02))*-.6);b.mt=K.lamp;b.em=-.55;b.box(0,-h/2,0,.03,h,.78,C.lamp);b.em=0;bar(b,s*.03,h/2,0,.09,.07,.92,C.red,{k:K.paint});bar(b,s*.03,-h/2,0,.09,.07,.92,C.red,{k:K.paint});for(const q of[-1,1])bar(b,s*.03,0,q*.43,.09,h,.07,C.red,{k:K.paint});for(let k=1;k<6;k++)bar(b,s*.03,0,-.43+k*.143,.03,h,.025,C.dark);for(const q of[-.17,.17])bar(b,s*.03,h*q,0,.03,.025,.84,C.dark);b.pop()}yield;}yield;
 {const w=wp(zp),y0=floorY(o,o.tp),h=Yp(zp)-y0;sheet(b,2,2,(u,v)=>[(u*2-1)*w,y0+v*h,zp],(u,v)=>[(u*2-1)*w,v*h],C.red,K.paint,false);yield;bar(b,0,Yp(zp)-.06,zp-.10,w*2.06,.17,.24,C.wale);if(!lo){b.mt=K.dark;b.box(0,y0+.12,zp-.02,1.05,1.62,.06,C.black);for(const s of[-1,1]){bar(b,s*.58,y0+.95,zp-.05,.11,1.8,.13,C.rail);bar(b,s*.88,y0+.92,zp-.13,.55,1.55,.05,C.green,{k:K.paint,ry:s*-.5});for(const q of[1.55,2.05])if(q<w-.1)bar(b,s*q,y0+h/2,zp-.03,.09,h,.08,C.rail);yield;}yield;bar(b,0,y0+1.87,zp-.05,1.4,.13,.15,C.ochre,{k:K.paint})}yield;}yield;
 // stern: panel above the transom with a roundel, mouldings
 {const w=wp(ze),y0=o.se-.18,y1=Yp(ze);sheet(b,6,2,(u,v)=>[(u*2-1)*w*(1+.03*v),lerp(y0,y1,v),ze+.05*(1-Math.pow(u*2-1,2))],(u,v)=>[(u*2-1)*w,v*1.3+7],C.green,K.paint,false);yield;sheet(b,2,1,(u,v)=>[(u*2-1)*w,y0-.02,lerp(o.zs-.1,ze,v)],(u,v)=>[(u*2-1)*w,v],C.wale,K.wood,false);yield;bar(b,0,y0+.02,ze+.05,w*2.08,.16,.2,C.wale);bar(b,0,y1-.05,ze+.05,w*2.1,.14,.2,C.ochre,{k:K.paint});
  if(!lo){const y=(y0+y1)/2-.01,R=(y1-y0)*.36;b.mt=K.paint;b.cyl(0,y-.03,ze+.09,R,R,.06,C.ochre,{rx:Math.PI/2,seg:22});b.cyl(0,y-.03,ze+.12,R*.80,R*.80,.06,C.red,{rx:Math.PI/2,seg:22});for(let i=0;i<8;i++){const a=i/8*TAU;b.sph(Math.cos(a)*R*.48,y+Math.sin(a)*R*.48,ze+.15,R*.19,C.white,{sz:.35,seg:8})}yield;b.sph(0,y,ze+.15,R*.22,C.ochre,{sz:.4,seg:9});for(const s of[-1,1])for(const q of[.42,.78])bar(b,s*w*q,(y0+y1)/2,ze+.05,.08,y1-y0,.09,C.rail);yield;}yield;}yield;
 // poop deck and the rail round it
 {const e=lo?4:12;sheet(b,e,4,(u,v)=>{const z=lerp(zp-.12,ze+.3,u);return [(v*2-1)*(wp(Math.max(z,zp))+.12),Yp(z)+.05+.05*(1-Math.pow(v*2-1,2)),z]},(u,v)=>[(v*2-1)*2.1,lerp(zp,ze,u)+90],C.deck,K.deck,false);yield;const L=[];for(const z of T(zp+.05,ze+.22,7))L.push([wp(z)+.02,Yp(z)+.06,z]);const R=L.map(p=>[-p[0],p[1],p[2]]).reverse();balustrade(b,[...L,...R],id==='A'?.86:.74,lo);for(const s of[-1,1])run(b,L.map(p=>[p[0]*s*1.02,p[1]-.1,p[2]]),[[0,0],[.08,.02],[.08,.10],[0,.12]],C.wale,K.wood,{flat:true,side:-s});yield;}yield;
 // rudder: a big bored blade in the well under the stern, its post coming up through the poop to the tiller
 {const z=o.zs+.05,yt=Yp(o.zs-.6)+1.02,q=id==='A'?1:.78;rod(b,[0,-o.dr*.9,z+.12],[0,yt+.12,o.zs-.62],.14*q,C.spar,{seg:9});sheet(b,1,1,(u,v)=>{const y=lerp(-o.dr*1.35,1.05*q,v);return [0,y,z+.10-(y+o.dr*.9)*.17+u*lerp(2.1,1.35,v)*q]},(u,v)=>[u*2*q,v*3.4*q],C.plank,K.rudder);yield;for(const y of[-.3,.5])bar(b,0,y*q,z+.9*q,.12,.13,1.7*q,C.iron,{k:K.iron});yield;rod(b,[0,yt,o.zs-.45],[.18,yt+.02,o.zs-3.2*q],.075,C.spar,{r1:.055});if(!lo)for(const s of[-1,1])rod(b,[.18,yt,o.zs-3*q],[s*wp(o.zs-3*q)*.95,Yp(o.zs-3)+.35,o.zs-2.6*q],.018,C.rope,{k:K.rope,seg:4});yield;}yield;
 // masts with iron bands, a truck and a vane
 for(const m of o.masts){const c=Math.cos(m.rake),s=Math.sin(m.rake),at=h=>[m.x,m.y+h*c,m.z-h*s];yield;rod(b,at(-.9),at(m.h),m.r,C.spar,{r1:m.r*.55,seg:lo?6:14});if(lo)continue;b.mt=K.iron;for(let i=0;i<4;i++){const h=.9+i*m.h*.2,a=at(h),q=m.r*lerp(1,.55,h/m.h)*1.04+.008;rod(b,a,at(h+.09),q,C.iron,{k:K.iron,seg:14})}yield;b.mt=K.wood;const e=at(m.h);b.sph(e[0],e[1],e[2],m.r*.8,C.dark,{sy:.7,seg:9});const f=at(m.h-.35);bar(b,f[0],f[1],f[2],m.r*1.7,.16,m.r*1.25,C.dark);
  const y=at(.02);turned(b,y[0],y[1]-.16,y[2],[[m.r*2.3,0],[m.r*2.2,.18],[m.r*1.25,.32],[m.r,.34]],C.rail,K.wood,14);yield;}yield;
 // pennant and ensign
 {const m=o.masts[1],y=m.y+m.h*Math.cos(m.rake),z=m.z-m.h*Math.sin(m.rake);yield;rod(b,[0,y,z],[0,y+1.1,z],.022,C.iron,{k:K.iron,seg:5});for(const [x,Y,Z,l,h,c] of[[0,y+1.0,z,1.9,.34,C.flag],[0,Yp(ze)+2.35,ze+.25,1.25,.8,C.flag]]){sheet(b,lo?3:9,1,(u,v)=>[x,Y+(v-.5)*h*(l>1.5?1-u*.9:1),Z+u*l],(u,v)=>[u*l,v],c,K.flag);const n=(lo?4:10)*2;for(let i=b.F.length/3-n,k=0;k<n;i++,k++)b.F[i*3+2]=(k>>1)/(lo?3:9);yield;}yield;rod(b,[0,Yp(ze),ze+.22],[0,Yp(ze)+2.85,ze+.25],.03,C.spar,{seg:6})}yield;
 // shelter of matting on hoops
 {const [z0,z1]=o.house,yd=floorY(o,tAt(o,(z0+z1)/2)),w=id==='A'?1.45:1.35,h=id==='A'?1.62:1.5,at=(a,q,z)=>[Math.cos(a)*w*q,yd+.35+Math.sin(a)*h*q-.35*0,z];yield;sheet(b,lo?2:8,lo?6:14,(u,v)=>{const z=lerp(z0,z1,u),a=v*Math.PI,q=1+.012*Math.sin(u*31)+.01*Math.sin(v*19+u*9);return at(a,q,z)},(u,v)=>[v*(w+h)*1.55,lerp(z0,z1,u)],C.mat,K.mat,true);yield;for(const s of[-1,1])bar(b,s*w,yd+.2,(z0+z1)/2,.09,.5,z1-z0,C.rail,{k:K.paint});yield;
  for(let i=0;i<(lo?2:5);i++){const z=lerp(z0+.03,z1-.03,i/(lo?1:4)),n=lo?6:12;for(let k=0;k<n;k++)rod(b,at(k/n*Math.PI,1.025,z),at((k+1)/n*Math.PI,1.025,z),.032,C.cane,{k:K.cane,seg:5});yield;}yield;for(const a of lo?[]:[.35,.62,1.12,Math.PI/2,Math.PI-1.12,Math.PI-.62,Math.PI-.35])rod(b,at(a,1.03,z0-.12),at(a,1.03,z1+.12),.024,C.cane,{k:K.cane,seg:5});yield;
  b.mt=K.dark;for(const z of[lerp(z0,z1,.36),lerp(z0,z1,.64)]){sheet(b,1,8,(u,v)=>{const p=at(v*Math.PI,.96*u,z);return [p[0],Math.max(p[1],yd+.05),z]},()=>[0,0],C.black,K.dark);yield;}yield;}yield;
 // lamps: a storm lantern over the stern, another at the shelter
 {const [p,q]=o.lamps;rod(b,[p[0],Yp(p[2])+.1,p[2]-.02],[p[0],p[1]+.42,p[2]-.02],.03,C.iron,{k:K.iron,seg:5});yield;for(const l of[p,q]){b.em=-3.2;b.mt=K.lamp;b.sph(l[0],l[1],l[2],.13,C.lamp,{sy:1.35,seg:lo?6:10});b.em=0;b.mt=K.iron;b.cone(l[0],l[1]+.15,l[2],.17,.15,C.iron,{seg:lo?5:10});b.cyl(l[0],l[1]-.23,l[2],.13,.13,.06,C.iron,{seg:lo?5:10});if(!lo)for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;rod(b,[l[0]+Math.cos(a)*.14,l[1]-.18,l[2]+Math.sin(a)*.14],[l[0]+Math.cos(a)*.14,l[1]+.17,l[2]+Math.sin(a)*.14],.009,C.iron,{k:K.iron,seg:4})}yield;}yield;}yield;
 if(lo)return b.geom();
 // ---- gear on deck
 const D=(x,z)=>floorY(o,tAt(o,z))+.05,zf=lerp(o.zb,o.zs,o.tf);
 // hatch with boards, before the main mast
 {const z=lerp(zf,o.masts[1].z,.52),y=D(0,z),l=id==='A'?2.1:1.5;for(const s of[-1,1]){bar(b,s*.95,y+.14,z,.1,.34,l+.1,C.rail);bar(b,0,y+.14,z+s*l/2,1.9,.34,.1,C.rail)}yield;for(let i=0;i<7;i++)bar(b,-.81+i*.27,y+.33+(i%3)*.012,z+(i%2)*.03,.255,.05,l+.06,C.deck,{k:K.wood});yield;rod(b,[-.9,y+.38,z-.4],[.9,y+.38,z-.4],.022,C.rope,{k:K.rope,seg:5});rod(b,[-.9,y+.38,z+.45],[.9,y+.38,z+.45],.022,C.rope,{k:K.rope,seg:5})}yield;
 // windlass and its cable, the wooden anchor over the bow beam
 {const z=zf-.75,y=floorY(o,tAt(o,z))+.05,w=P(o,tAt(o,z),.9)[0]*.72;for(const s of[-1,1])bar(b,s*w,y+.42,z,.17,.92,.24,C.rail);rod(b,[-w,y+.62,z],[w,y+.62,z],.15,C.spar,{seg:10});for(let i=0;i<9;i++){b.mt=K.rope;b.tor(-.42+i*.085,y+.62,z,.185,.042,C.rope,{ry:Math.PI/2,seg:12,tseg:5})}yield;for(const s of[-1,1])for(let k=0;k<2;k++){const a=.6+k*Math.PI/2;rod(b,[s*w*.72,y+.62-Math.cos(a)*.62,z-Math.sin(a)*.62],[s*w*.72,y+.62+Math.cos(a)*.62,z+Math.sin(a)*.62],.035,C.spar,{seg:6})}yield;
  const A=[.62,sb+.14,zb+2.0],E=[.72,sb+.06,zb-1.15];rod(b,A,E,.10,C.dark,{seg:8,r1:.13});for(const s of[-1,1]){rod(b,[E[0],E[1],E[2]],[E[0]+s*.62,E[1]-.34,E[2]+.95],.085,C.dark,{seg:7,r1:.05});rod(b,[E[0]+s*.60,E[1]-.33,E[2]+.92],[E[0]+s*.70,E[1]-.40,E[2]+1.12],.06,C.iron,{k:K.iron,seg:6,r1:.01});yield;}yield;rod(b,[E[0]-.72,A[1]+.02,A[2]-.6],[E[0]+.62,A[1]+.02,A[2]-.6],.06,C.dark,{seg:7});yield;rod(b,[-.1,y+.76,z],[E[0]-.02,sb+.22,zb+.4],.04,C.rope,{k:K.rope,seg:6});yield;for(let i=0;i<4;i++){b.mt=K.rope;b.tor(-.65,floorY(o,.06)+.10+i*.075,zb+1.75,.33-.02*(i%2),.045,C.rope,{rx:Math.PI/2,seg:20,tseg:6});yield;}yield;}yield;
 // jars, baskets of the catch, crates, a water butt
 const jar=(x,y,z,s,c=C.clay)=>turned(b,x,y,z,[[.001,0],[.15*s,0],[.25*s,.16*s],[.27*s,.34*s],[.18*s,.52*s],[.13*s,.56*s],[.16*s,.61*s],[.12*s,.61*s],[.11*s,.52*s]],c,K.clay,14);
 const basket=(x,y,z,s,f)=>{turned(b,x,y,z,[[.001,.01],[.24*s,.01],[.34*s,.36*s],[.36*s,.38*s],[.32*s,.38*s],[.3*s,.30*s]],C.basket,K.mat,14);b.mt=f?K.clay:K.iron;for(let i=0;i<9;i++){const a=r()*TAU,q=Math.sqrt(r())*.22*s;b.sph(x+Math.cos(a)*q,y+.33*s+r()*.05,z+Math.sin(a)*q,f?.075:.05,f?C.fruit:C.fish,f?{seg:7}:{sx:2.4,sy:.7,ry:r()*3,seg:6})}};
 {const zm=o.masts[1].z,[z0,z1]=o.house,e=x=>P(o,tAt(o,x),.8)[0]-.62;for(let i=0;i<4;i++){const z=zm+.2-i*.55;jar(-e(z)+.1*(i%2),D(0,z),z,1.05+.25*(i%2),i%3===1?C.jar:C.clay)}yield;basket(e(zm-.9),D(0,zm-.9),zm-.9,1.05,0);basket(e(zm-1.75)-.1,D(0,zm-1.75),zm-1.75,.95,1);basket(e(zm-1.3)-.72,D(0,zm-1.3),zm-1.3,.8,0);
  {const z=z1+.35,y=D(0,z);for(let i=0;i<3;i++){const X=e(z)-.05-(i%2)*.1,Y=y+(i===2?.5:.25),Zc=z+(i===2?.15:i*.62-.1);bar(b,X,Y,Zc,.56,.46,.52,C.deck,{k:K.wood,ry:.1*i});bar(b,X,Y+.15,Zc,.58,.05,.54,C.rail,{ry:.1*i});bar(b,X,Y-.15,Zc,.58,.05,.54,C.rail,{ry:.1*i});if(i===1)break;yield;}yield;turned(b,-e(z)+.05,y,z+.1,[[.001,.8],[.27,.8],[.29,.78],[.33,.5],[.33,.3],[.28,0]],C.spar,K.wood,16);yield;b.mt=K.iron;for(const h of[.14,.62])b.tor(-e(z)+.05,y+h,z+.1,h<.3?.315:.32,.014,C.iron,{rx:Math.PI/2,seg:20,tseg:5});yield;}yield;}yield;
 // oars and spare bamboo lashed along the shelter, coils on the pins
 for(let i=0;i<4;i++){const y=D(0,0)+.72+i*.09;rod(b,[-(1.78-.03*i)*(id==='A'?1:.93),y,o.house[0]-1.1+i*.2],[-(1.74-.03*i)*(id==='A'?1:.93),y+.05,o.house[1]+.7-i*.15],.045,C.cane,{k:K.cane,seg:7,r1:.032});yield;}yield;
 for(const s of[-1,1])for(let i=0;i<3;i++){const z=lerp(o.masts[1].z-2.4,zp-.8,i/2),t=tAt(o,z),p=P(o,t,.97);b.mt=K.rope;for(let k=0;k<3;k++)b.tor((p[0]-.24-.03*k)*s,p[1]-.22,z,.15-.012*k,.02,C.rope,{ry:Math.PI/2+.1*k,seg:14,tseg:4})}yield;
 // rope fenders, a net hung over the starboard rail to dry with its floats
 for(const s of[-1,1])for(const t of[.3,.52,.74,.9]){const p=P(o,t,.80);rod(b,[(p[0]+.16)*s,p[1]+.32,p[2]],[(p[0]+.16)*s,p[1]-.30,p[2]],.10,C.rope,{k:K.rope,seg:8,r1:.085});const q=P(o,t,1);rod(b,[(p[0]+.16)*s,p[1]+.3,p[2]],[q[0]*s,q[1]+.1,q[2]],.014,C.rope,{k:K.rope,seg:4})}yield;
 {const t0=.27,t1=.47,H=.95;sheet(b,16,9,(u,v)=>{const t=lerp(t0,t1,u),g=v*H*(1+.25*Math.sin(u*9)),s=S(o,t),y=s+.13-Math.max(0,g-.3),q=P(o,t,vAt(o,t,Math.min(y,s)))[0];return [g<.3?q-.17+g:q+.17+.03*Math.sin(u*23+v*4),y,lerp(o.zb,o.zs,t)]},(u,v)=>[u*4,v*H],C.net,K.net);yield;b.mt=K.wood;for(let i=0;i<8;i++){const t=lerp(t0,t1,(i+.5)/8),p=P(o,t,vAt(o,t,S(o,t)-.62-.1*Math.sin(i*2)));b.sph(p[0]+.2,p[1],p[2],.065,C.ochre,{seg:7});yield;}yield;}yield;
 // on the poop: a bench, tea things, a plant in a pot, washing on a line
 {const z=ze-1.0,y=Yp(z)+.12,x=wp(z)-.45;bar(b,-x+.05,y+.36,z-.2,.42,.07,1.5,C.spar);for(const q of[-.6,.6])bar(b,-x+.05,y+.17,z-.2+q,.36,.34,.07,C.rail);jar(-x+.05,y+.40,z-.55,.42,C.jar);jar(x,y-.02,z,.85,C.jar);b.mt=K.leaf;for(let i=0;i<9;i++){const a=i*2.4,q=.05+.022*i;b.sph(x+Math.cos(a)*q,y+.62+.055*(i%5),z+Math.sin(a)*q,.12,C.leaf,{sy:.6,seg:6})}yield;}yield;
 return b.geom()}
// ---------------------------------------------------------------- a sail in its own frame: the mast stands at 0, the boom runs aft along +z.
// up: how many panels are set, the others lie folded on the boom. aS: kind, panel, belly, how far a point is made fast to the ship. aG: slope of the belly
function* sail(m,up,lo){const n=m.n,p=[],nm=[],uv=[],aS=[],aG=[],co=[],ix=[],col={0:C.white,1:C.cane,2:C.spar,3:C.rope};const put=(q,N,u,s,g,c)=>{p.push(...q);nm.push(...N);uv.push(...u);aS.push(...s);aG.push(...g);co.push(...c);return p.length/3-1};
 const low=n-up,yk=[0],th=[],ln=[];for(let k=1;k<=n;k++)yk.push(yk[k-1]+(k<=low?.15:m.luff/n));for(let k=0;k<=n;k++){const q=k/n,f=up?1:0;th.push(k<=low&&up<n?(.05+.012*k):lerp(.07,.86*(m.peak/m.chord>.65?1.02:1),Math.pow(q,1.75))*(f||.16));ln.push(k===n?m.peak*(up?1:1.1):m.chord*(1+.10*Math.sin(q*Math.PI*.8)-.10*q*q));yield;}yield;
 if(!up)th[n]=.12;const at=(k,s)=>{const l=ln[k]*s,z=-m.fwd+l*Math.cos(th[k]),y=m.foot+yk[k]+l*Math.sin(th[k]);return [y,z]};
 const arch=s=>Math.pow(clamp(4*s*(1-s)),.8),A=s=>.034*m.chord*arch(s);
 // cloth
 const ns=lo?6:16,nw=lo?3:6;for(let k=0;k<n;k++){const fold=k<low,h=yk[k+1]-yk[k],bel=(s,w)=>A(s)+(fold?0:.115*Math.min(1.2,h+.25)*Math.sin(w*Math.PI)*Math.pow(clamp(4*s*(1-s)),.45)),b0=p.length/3;for(let i=0;i<=ns;i++)for(let j=0;j<=nw;j++){const w=j/nw,s0=i/ns,c=Math.sin(w*Math.PI),s=lerp(.018*c,1-.030*c,s0),a=at(k,s),e=at(k+1,s*(k===n-1?1:1)),y=lerp(a[0],e[0],w),z=lerp(a[1],e[1],w),fx=fold?(k%2?1:-1)*c*(.20+.05*Math.sin(s*31+k)):0,H=Math.max(.1,e[0]-a[0]),q=.02;
   put([.035+fx,y-(fold?c*.10:0),z],[1,0,0],[s*ln[k],y-m.foot],[0,k+Math.min(w,.999),bel(s,w),fold?-1:0],[(bel(s,Math.min(1,w+q))-bel(s,Math.max(0,w-q)))/(2*q*H)+(fold?fx*3:0),(bel(Math.min(1,s+q),w)-bel(Math.max(0,s-q),w))/(2*q*ln[k])],C.white)}yield;
  const M=nw+1;for(let i=0;i<ns;i++)for(let j=0;j<nw;j++){const a=b0+i*M+j,e=a+M;ix.push(a,a+1,e,e,a+1,e+1)}yield;}yield;
 // round spars and lines; ends may be made fast to the ship
 const tube=(Q,r,kind,sg,fast,c=col[kind])=>{const b0=p.length/3,N=Q.length;let L=0;for(let i=0;i<N;i++){const a=Q[Math.max(0,i-1)],e=Q[Math.min(N-1,i+1)],d=V(e[0]-a[0],e[1]-a[1],e[2]-a[2]).normalize(),x=Math.abs(d.x)<.9?V(1,0,0):V(0,1,0),u=x.clone().cross(d).normalize(),w=d.clone().cross(u);if(i)L+=Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1],Q[i][2]-Q[i-1][2]);for(let j=0;j<=sg;j++){const g=j/sg*TAU,R=typeof r==='function'?r(i/(N-1)):r,o=u.clone().multiplyScalar(Math.cos(g)).addScaledVector(w,Math.sin(g));put(kind===3?Q[i].slice(0,3):[Q[i][0]+o.x*R,Q[i][1]+o.y*R,Q[i][2]+o.z*R],[o.x,o.y,o.z],[j/sg*TAU*(kind===3?.02:R),L],[kind,kind===3?r:0,Q[i][3]||0,fast?fast[i]:0],[0,0],c)}}
  for(let i=0;i<N-1;i++)for(let j=0;j<sg;j++){const a=b0+i*(sg+1)+j,e=a+sg+1;ix.push(a,e,a+1,e,e+1,a+1)}};
 const spar=(k,r0,r1,kind,x)=>tube(Array.from({length:lo?4:9},(_,i)=>{const s=lerp(-.02,1.025,i/(lo?3:8)),a=at(k,s);return [x,a[0],a[1],A(clamp(s))]}),s=>lerp(r0,r1,s),kind,lo?4:7);
 spar(0,.085*(m.chord/8+.4),.06,2,-.03);spar(n,.07+.012*m.chord*.6,.055,2,-.05);for(let k=1;k<n;k++){spar(k,.042,.030,1,-.02);if(!lo)spar(k,.030,.022,1,.085)}yield;
 if(lo)return fin();
 const line=(a,e,ka=0,ke=0,ba=0,be=0)=>tube([[...a,ba],[...e,be]],.013,3,4,[ka,ke]),top=m.h-(m.foot*0)-.4;
 // the mast in this frame starts at y 0
 for(const s of[-1,1])for(const q of[.52,.93]){const a=at(0,q);line([s*.06,top,0],[s*.34,a[0]-.05,a[1]],0,0,0,A(q))}yield;
 {const q=clamp(m.fwd/(ln[n]*Math.cos(th[n]))+.08),a=at(n,q);line([.04,top,.1],[-.05,a[0],a[1]],0,0,0,A(q));line([.10,top,-.1],[m.r*1.4,.8,-.25]);line([-.10,top,-.1],[-m.r*1.4,.8,-.2]);for(let k=0;k<=n;k++){const q0=clamp((m.fwd-.55)/ln[k],.02,.4),q1=(m.fwd+.55)/ln[k],c=at(k,q0),e=at(k,q1),R=m.r+.09;tube([[-.02,c[0],c[1],A(q0)],[-R,c[0]+.03,-.28,0],[-R*1.25,(c[0]+e[0])/2,0,0],[-R,e[0],.28,0],[-.02,e[0],e[1],A(q1)]],.016,3,4);yield;}yield;}yield;
 // a sheetlet from the end of every batten, gathered on two blocks and led to the deck
 {const F=m.sheet,g=[[],[]];for(let k=0;k<n;k++)if(k>=low)g[k-low<up/2?0:1].push(k);if(!up)g[0].push(0);g.forEach((G,i)=>{if(!G.length)return;const a=at(G[0],1),y=lerp(F[1],a[0],.52)+i*.25,z=lerp(F[2],a[1],.5)+.55+i*.3,Q=[F[0]*.4,y,z];for(const k of G){const e=at(k,1.0);line([0,e[0],e[1]],Q,0,.45)}tube([[Q[0],Q[1]+.22,Q[2],0],[Q[0],Q[1]-.22,Q[2]-.03,0]],.045,2,6,[.45,.45]);line([Q[0],Q[1]-.2,Q[2]],[F[0]+i*.2,F[1],F[2]],.45,1);line([Q[0],Q[1]-.2,Q[2]],[F[0]+i*.2-.12,F[1],F[2]+.2],.45,1)});yield;}yield;
 return fin();
 function fin(){const g=new THREE.BufferGeometry(),F=(k,a,s)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,s));F('position',p,3);F('normal',nm,3);F('uv',uv,2);F('aS',aS,4);F('aG',aG,2);F('color',co,3);g.setIndex(p.length/3>65535?new THREE.Uint32BufferAttribute(ix,1):ix);g.computeBoundingSphere();g.boundingSphere.radius+=1.5;return g}}
// ---------------------------------------------------------------- timber, matting, iron and paint
const LAMP_L='float jLamp(vec3 p){vec3 a=p-uLA.xyz,b=p-uLB.xyz;return 1.1/(.5+dot(a,a))+.8/(.5+dot(b,b));}';
const NOISE='float jh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}';
const BUMP='{vec3 sx=-dFdx(vViewPosition),sy=-dFdy(vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec2 dh=vec2(dFdx(jH),dFdy(jH));float lim=length(sx)+length(sy);dh=clamp(dh,-lim*.45,lim*.45);normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2));}';
const WOOD=own=>{const m=stdMat({vertexColors:true,roughness:.85,side:THREE.DoubleSide},{key:'junk',vpars:'attribute vec3 aFx;attribute float aMt;varying float vK,vE;varying vec2 vC;varying vec3 vL,vW;uniform float uVane;',
 vert:'vK=aMt;vE=aFx.x;vC=uv;vL=position;if(aFx.z>0.){float f=uTime*5.2-uv.x*4.2+position.y*1.3,sw=aFx.z*(.16*sin(f)+.06*sin(f*2.3+1.)),c=cos(uVane),s=sin(uVane);transformed.xz=vec2(position.x,position.z-uv.x)+mat2(c,-s,s,c)*vec2(sw,uv.x*.97);transformed.y-=aFx.z*aFx.z*.20;}vW=(modelMatrix*vec4(transformed,1.)).xyz;',
 fpars:`varying float vK,vE;varying vec2 vC;varying vec3 vL,vW;uniform sampler2D uDetail,uFoamT;uniform vec4 uLA,uLB;uniform vec3 uPnt;uniform float uWet;float jH=0.,jR=.85,jM=0.;${NOISE}${LAMP_L}`,
 frag:`{float k=floor(vK+.5),d=length(vViewPosition),fine=1.-smoothstep(14.,60.,d),mid=1.-smoothstep(60.,260.,d);vec3 c=vColor.rgb;vec2 q=vC;float n1=texture2D(uDetail,vL.xz*.09+vL.y*.13).r,n2=texture2D(uDetail,q*.31).g;
  if(k<.5||k>10.5&&k<11.5){// planking: every strake its own board, butted, caulked and pinned with iron
   bool rd=k>5.;float v=rd?q.x*4.3:q.y,u=rd?q.y:q.x,id=floor(v),f=fract(v),a=fwidth(v),e=min(f,1.-f),h=jh(vec2(id,3.)),bu=(u+h*5.3)/4.6,bf=fract(bu)*4.6,bi=floor(bu);h=jh(vec2(id,bi));
   float g=texture2D(uDetail,vec2(u*.16+h*7.,v*.33+h*3.)).r,g2=texture2D(uDetail,vec2(u*.55+h*3.,v*1.7+h)).g,sm=(1.-smoothstep(.02,.05+a,e))*(1.-smoothstep(.25,.9,a)),bt=(1.-smoothstep(.012,.03+fwidth(u),bf))*mid;
   c*=(.62+.42*h)*(.66+.68*g);c=mix(c,c*(.55+.9*g2),fine);c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.55,1.48,1.36),.34*smoothstep(.42,.72,n1));
   // years of tar and oil run down from the rail, rust weeps from the nails
   float st=texture2D(uDetail,vec2(vL.z*.42+vL.x*.2,vL.y*.045)).g;c*=1.-.34*smoothstep(.48,.72,st);vec2 nl=vec2(fract(u/.46)-.5,f-.5);float nd=length(vec2(nl.x*.46,(abs(nl.y)-.28)*.24));c=mix(c,vec3(.10,.035,.014),(1.-smoothstep(.006,.022,nd))*fine*.8);c=mix(c,c*vec3(1.05,.62,.42),.55*smoothstep(.10,.0,abs(nl.x)*.46)*smoothstep(.45,.0,f)*step(.55,jh(vec2(id,floor(u/.46))))*mid);
   c*=1.-.72*max(sm,bt);jH=-.012*max(sm,bt)+.006*g2*fine+.004*h;
   if(rd){vec2 z=abs(fract(vec2(q.x*2.3+floor(q.y*1.9)*.5,q.y*1.9))-.5);if(z.x*.8+z.y<.20&&q.x>.25&&q.y>.4)discard;}
   // the bottom is limed white against worm; weed and wet at the waterline
   float yl=vL.y+(n1-.5)*.16,lm=1.-smoothstep(.30,.36,yl+(g2-.5)*.10);c=mix(c,vec3(.50,.47,.39)*(.62+.6*g)*(1.-.35*max(sm,bt)),lm*.80);float wd=1.-smoothstep(.02,.26,vL.y+(st-.5)*.35);c=mix(c,mix(vec3(.030,.044,.020),vec3(.070,.085,.034),g2),wd*.78);
   float wl=1.-smoothstep(.12,.42,vW.y+(n1-.5)*.3);c*=1.-.40*wl;jR=mix(.80,.30,wl);
   float fo=texture2D(uFoamT,vec2(vL.z+vL.x,vW.y*1.6)*.23+vec2(uTime*.02,0.)).r;c=mix(c,vec3(.62,.66,.66),smoothstep(.10,.0,abs(vW.y-.03+(fo-.5)*.12))*smoothstep(.35,.62,fo)*.75);}
  else if(k<1.5){// deck boards, scrubbed pale, caulked with dark putty
   float v=q.x/.17,id=floor(v),f=fract(v),a=fwidth(v),e=min(f,1.-f),h=jh(vec2(id,1.)),u=q.y+h*4.,bf=fract(u/3.4)*3.4;h=jh(vec2(id,floor(u/3.4)));float g=texture2D(uDetail,vec2(v*.21+h,u*.09)).r,g2=texture2D(uDetail,vec2(v*1.3+h,u*.4)).g,sm=(1.-smoothstep(.03,.07+a,e))*(1.-smoothstep(.3,1.,a)),bt=(1.-smoothstep(.01,.024+fwidth(u),bf))*mid;c*=(.74+.32*h)*(.70+.55*g);c=mix(c,c*(.7+.6*g2),fine);c*=1.-.72*max(sm,bt);c*=1.-.30*smoothstep(.50,.72,n1);jH=-.008*max(sm,bt)+.003*g2*fine;jR=.88;}
  else if(k<2.5){float g=texture2D(uDetail,vec2(q.x*2.6,q.y*.17)).r,g2=texture2D(uDetail,vec2(q.x*9.,q.y*.6)).g,cr=smoothstep(.60,.70,texture2D(uDetail,vec2(q.x*5.5,q.y*.11+.3)).r);c*=.70+.58*g;c=mix(c,c*(.75+.5*g2),fine);c*=1.-.34*cr*mid;c=mix(c,vec3(dot(c,vec3(.33)))*1.35,.25*n1);jH=(-.003*cr+.0015*g2)*fine;}
  else if(k<3.5){// matting: strips woven two over, two under
   vec2 p=q/.055,i=floor(p),f=fract(p);float a=max(fwidth(p.x),fwidth(p.y)),w=1.-smoothstep(.25,.8,a),o=step(.5,fract((i.x+i.y)*.25)),s=o>.5?f.y:f.x,r=1.-pow(abs(s*2.-1.),2.5);float h=jh(i.yx*vec2(o,1.-o)+o*7.);c*=mix(.86,(.45+.62*r)*(.74+.5*h),w)*(.72+.55*n1);c*=1.-.30*smoothstep(.45,.70,texture2D(uDetail,q*vec2(.05,.4)).g);jH=r*.010*w;jR=.8;}
  else if(k<4.5){float s=fract(q.x*9.+q.y*7.),a=fwidth(q.y*7.);c*=mix(.8,.5+.75*(1.-pow(abs(s*2.-1.),2.)),1.-smoothstep(.25,.8,a));c*=.75+.5*n2;jR=.95;}
  else if(k<5.5){float r=smoothstep(.36,.66,texture2D(uDetail,vL.xz*.9+vL.y*1.1).r);c=mix(c*.5,vec3(.19,.075,.032)*(.6+.8*n2),r);jR=mix(.45,.9,r);jM=.6*(1.-r);}
  else if(k<6.5){// old paint: boards underneath, chalky, chipped along the edges
   c*=uPnt;float v=vC.y/.24,f=fract(v),a=fwidth(v),sm=(1.-smoothstep(.02,.06+a,min(f,1.-f)))*(1.-smoothstep(.25,.9,a)),w=texture2D(uDetail,vL.zy*.23+vL.x*.17).r*.55+texture2D(uDetail,vL.zy*.9+vL.x*.7).g*.45,ch=smoothstep(.56,.60,w+.10*sm);vec3 wd=vec3(.105,.070,.045)*(.6+.8*texture2D(uDetail,vec2(vC.x*.2,vC.y*3.)).r);c*=.72+.5*n1;c=mix(c,vec3(dot(c,vec3(.33)))*1.2,.22);c=mix(c,wd,ch*.85);c*=1.-.55*sm;c*=1.-.25*smoothstep(.45,.7,texture2D(uDetail,vec2(vL.z*.5+vL.x*.5,vL.y*.07)).g);jH=-.010*sm-.003*ch;jR=.72;}
  else if(k<7.5){c=mix(c*.38,c,uNight);jR=.35;}
  else if(k<8.5){float s=q.y/.42,f=fract(s),nd=1.-smoothstep(.02,.05+fwidth(s),min(f,1.-f));c*=(.72+.5*texture2D(uDetail,vec2(q.x*3.,q.y*.2)).r)*(1.-.45*nd);jR=.5;jH=nd*.004;}
  else if(k<9.5){c*=.7+.6*n2;jR=.42;}
  else if(k<10.5){vec2 p=vec2(q.x+q.y,q.x-q.y)/.075,f=abs(fract(p)-.5);float a=max(fwidth(p.x),fwidth(p.y)),l=max(smoothstep(.40,.46,f.x),smoothstep(.40,.46,f.y));if(a<.5?l<.4:jh(floor(gl_FragCoord.xy))>.42)discard;c*=.6+.7*n2;}
  else if(k<12.5){c*=.78+.4*n1;c*=1.-.25*smoothstep(.40,.50,abs(fract(q.x*.8)-.5))*fine;}
  else if(k<13.5)c*=.6;
  else c*=.55+.9*n2;
  diffuseColor.rgb=c;}`,
 normal:BUMP,emis:'roughnessFactor=jR;metalnessFactor=jM;if(uWet>.01)roughnessFactor=mix(roughnessFactor,.32,uWet*.6);{float em=vE<0.?-vE*uNight:0.;totalEmissiveRadiance+=vColor.rgb*em*2.2+diffuseColor.rgb*vec3(1.,.56,.24)*min(jLamp(vW),2.2)*uNight*uLA.w*.75;}',
 light:'{vec3 wn=inverseTransformDirection(normal,viewMatrix);if(vW.y<-.15){vec3 k=exp(vW.y*vec3(.26,.055,.04));reflectedLight.directDiffuse*=k*1.2;reflectedLight.indirectDiffuse*=k*1.2;reflectedLight.directSpecular*=.1;reflectedLight.indirectSpecular*=.1;}else reflectedLight.indirectDiffuse+=diffuseColor.rgb*(uHor*.13+uSunCol*.028*max(uSun.y,0.))*max(0.,.4-.6*wn.y);}'}),f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);Object.assign(s.uniforms,own);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','')};return m};
// ---------------------------------------------------------------- cloth: strips sewn side by side, tanned in bark, patched for years
const CLOTH=own=>{const m=stdMat({vertexColors:true,roughness:.92,side:THREE.DoubleSide},{key:'junksail',vpars:'attribute vec4 aS;attribute vec2 aG;varying vec4 vS;varying vec2 vC;varying vec3 vW;uniform vec4 uSet;',
 // uSet: angle of the boom, side and depth of the belly, how much it shakes, seed
 vert:`vS=aS;vC=uv;{float sd=uSet.y;vec3 N=normal;if(aS.x<.5){float e=smoothstep(.55,1.,uv.x*.12+.2),fl=sin(uTime*7.-uv.x*2.1+aS.y*1.7)*(.02+.10*uSet.z)*e+sin(uTime*2.3+aS.y*2.+uv.x*.6)*.03*uSet.z;transformed.x+=fl*(1.-pow(abs(fract(aS.y)*2.-1.),3.));N=normalize(vec3(1.,-aG.x*sd,-aG.y*sd+fl*1.4));}
  transformed.x+=aS.z*sd;if(aS.w>0.){float c=cos(uSet.x),s=sin(uSet.x);vec2 f=vec2(c*position.x-s*position.z,s*position.x+c*position.z);transformed.xz=mix(transformed.xz,f,aS.w);}
  if(aS.x>2.5){vec3 w=(modelMatrix*vec4(transformed,1.)).xyz;transformed+=normal*max(aS.y,distance(w,cameraPosition)*.00042);}vNormal=normalize(normalMatrix*N);}vW=(modelMatrix*vec4(transformed,1.)).xyz;`,
 fpars:`varying vec4 vS;varying vec2 vC;varying vec3 vW;uniform vec4 uSet,uLA,uLB;uniform sampler2D uDetail;uniform vec3 uDye;uniform float uWet;float jH=0.;${NOISE}${LAMP_L}`,
 frag:`{vec3 c=vColor.rgb;float d=length(vViewPosition),fine=1.-smoothstep(12.,45.,d),mid=1.-smoothstep(70.,280.,d);
  if(vS.x<.5){float set=step(-.5,vS.w),s=vC.x,y=vC.y,pn=floor(vS.y)*set,w=fract(vS.y),sd=uSet.w,st=s/.64,id=floor(st),f=fract(st),a=fwidth(st),e=min(f,1.-f),h=jh(vec2(id,sd)),h2=jh(vec2(id+3.,pn+sd));
   float n1=texture2D(uDetail,vec2(s,y)*.045+sd*.37).r,n2=texture2D(uDetail,vec2(s,y)*.19+sd*.11).g,n3=texture2D(uDetail,vec2(s,y)*.83).r,run=texture2D(uDetail,vec2(s*.55+pn*.31,y*.06+sd)).g;
   c=uDye*(.74+.5*n1)*(.86+.24*h)*(.90+.18*n2);
   // bleached by the sun, darker where water stands along the battens
   c=mix(c,(dot(c,vec3(.33))*vec3(1.25,1.08,.86)+.02),.46*smoothstep(.46,.74,n2*.5+n1*.5));float ed=min(w,1.-w);c*=1.-.32*mix(1.4*ed,smoothstep(.26,.0,w),set)*(.5+n2);c*=1.-.15*smoothstep(.50,.74,run)*smoothstep(.0,.5,1.-w);
   // patches
   vec2 pc=vec2(f,w);float px=set*step(.80,h2)*step(abs(pc.x-.5),.28+.18*h)*step(abs(pc.y-.5),.17+.16*jh(vec2(pn,id+sd)));vec3 pcol=mix(uDye*1.55+.035,uDye*.55,step(.5,jh(vec2(id*3.,pn+9.))));vec2 pe=vec2(.28+.18*h,.17+.16*jh(vec2(pn,id+sd)))-abs(pc-.5);float pb=min(pe.x*.64,pe.y*.9);c=mix(c,pcol*(.72+.5*n1)*(.85+.3*n3),px*.72);c*=1.-px*.35*(1.-smoothstep(.0,.018+fwidth(s),pb))*mid;
   // seams, stitching, the doubled strip that holds the batten
   float sm=(1.-smoothstep(.012,.03+a,e))*(1.-smoothstep(.2,.8,a));c*=1.-.34*sm;float tk=(1.-smoothstep(.004,.010+a,abs(e-.055)))*step(.45,fract(y*22.))*fine;c=mix(c,c*1.5+.03,tk*.6);float bw=1.-smoothstep(.055,.065+fwidth(w),ed);c*=1.-.20*bw*set;c*=1.-.45*set*(1.-smoothstep(.0,.012+fwidth(w),abs(ed-.062)))*mid;
   c*=.90+.20*n3*fine;float wr=texture2D(uDetail,vec2(s*.30+n1*.4,y*.16+sd)).r;jH=(wr-.5)*.045*(1.-smoothstep(60.,200.,d))-.006*sm+.010*px*step(.0,pb)+.004*n3*fine+.012*bw*set;}
  else if(vS.x<1.5){float n=fract(vC.y/.45),nd=1.-smoothstep(.02,.06+fwidth(vC.y/.45),min(n,1.-n));c*=(.66+.5*texture2D(uDetail,vec2(vC.x*2.,vC.y*.2)).r)*(1.-.4*nd);}
  else if(vS.x<2.5)c*=.6+.75*texture2D(uDetail,vec2(vC.x*2.6,vC.y*.17)).r;
  else c*=.75;
  diffuseColor.rgb=c;}`,
 normal:BUMP,emis:'if(vS.x>.5&&vS.x<1.5)roughnessFactor=.55;if(uWet>.01)roughnessFactor=mix(roughnessFactor,.55,uWet*.5);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.56,.24)*min(jLamp(vW),1.6)*uNight*uLA.w*.75;',
 // the sun shines through the cloth
 light:'if(vS.x<.5){vec3 sn=normalize((viewMatrix*vec4(uSun,0.)).xyz);float nl=dot(normal,sn);reflectedLight.directDiffuse+=diffuseColor.rgb*(.30+1.5*diffuseColor.rgb)*uSunCol*max(0.,-nl)*.14*gCl;reflectedLight.indirectDiffuse*=1.12;}'}),f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);Object.assign(s.uniforms,own);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','')};return m};
// ---------------------------------------------------------------- water that laps along the planks and is pushed aside
let FM=null;const foamMat=()=>FM||(FM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,uniforms:U,vertexShader:'attribute vec3 aL;varying vec3 v,w;uniform vec2 uOrg;uniform float uTime,uHalf;uniform sampler2D uDetail;'+SEA_GLSL+'void main(){v=aL;vec4 q=modelMatrix*vec4(position,1.);vec2 of;float ls;q.y=swell(q.xz,seaMap(q.xz).g,1.,of,ls).x+.05;w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
 fragmentShader:'#include <common>\nvarying vec3 v,w;uniform sampler2D uDetail,uFoamT;'+SKY_GLSL+'void main(){float a=texture2D(uFoamT,vec2(v.x*.13-uTime*.22*v.z,v.y*.16+v.x*.02)).r,b=texture2D(uFoamT,vec2(v.x*.31-uTime*.36*v.z,v.y*.35+.3)).g,n=texture2D(uDetail,vec2(v.x*.05-uTime*.07,v.y*.1)).r,e=smoothstep(1.,.15,v.y)*smoothstep(-.05,.06,v.y);float k=smoothstep(.40,.74,a*.6+b*.3+n*.35-.30*v.y+.10*v.z)*e*(.35+.65*v.z);vec3 c=uSunCol*.24+uHor*.42;gl_FragColor=vec4(fogApply(c,w-cameraPosition),k*.85);}'}));
function* collar(o){const p=[],l=[],ix=[],Q=[];let L=0;const half=t=>P(o,t,vAt(o,t,LOW)),n=26;for(let i=0;i<=n;i++){const q=half(1-i/n);Q.push([q[0],q[2],1-i/n])}Q.push([0,Q[n][1]-.05,0]);const R=Q.slice(0,-1).reverse().map(q=>[-q[0],q[1],q[2]]);Q.push(...R);Q.forEach((q,i)=>{const a=Q[Math.max(0,i-1)],e=Q[Math.min(Q.length-1,i+1)],dx=e[0]-a[0],dz=e[1]-a[1],h=Math.hypot(dx,dz)||1,nx=-dz/h,nz=dx/h;if(i)L+=Math.hypot(q[0]-Q[i-1][0],q[1]-Q[i-1][1]);const wd=lerp(.75,1.7,1-Math.abs(q[2]-.12)),al=L;for(const s of[-.12,1]){p.push(q[0]+nx*wd*s,0,q[1]+nz*wd*s);l.push(al,s<0?0:1,lerp(.55,1,1-q[2]))}});/* the pattern runs aft from the middle of the bow on both sides */const L0=l[(n+1)*6];for(let i=0;i<l.length;i+=3)l[i]=Math.abs(l[i]-L0);for(let i=0;i<Q.length-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aL',new THREE.Float32BufferAttribute(l,3));g.setIndex(ix);g.computeBoundingSphere();return g}
// ---------------------------------------------------------------- one junk under way or at anchor
const G={},all=J=>{let s;do s=J.next();while(!s.done);return s.value},geo=(k,f)=>G[k]||(G[k]=all(f()));
const hoist=(m,set)=>set>=1?m.n:set<=0?0:Math.max(2,Math.round(m.n*set));
// the shapes of one junk, a piece at a time, for an island that is made while another is flown over
export function* junkShapes({type='A',set=1}={}){const o=TYPES[type],mk=function*(k,f){if(!G[k]){const g=yield*f();G[k]||(G[k]=g);yield}};for(const l of[0,1]){yield*mk(type+l,()=>body(type,!!l));for(const [k,m] of o.masts.entries())yield*mk(`${type}${k}_${hoist(m,set)}_${l}`,()=>sail(m,hoist(m,set),!!l))}yield*mk(type+'foam',()=>collar(o))}
const DYE=['#9c5a3f','#b88c58','#8c654b','#c9b48e','#a86c4c','#93503f','#b59668'].map(lin),PAINT=[[1,1,1],[1.5,.8,.7],[.75,.95,1.35],[1.3,1.1,.75],[.9,1.15,.9],[1.1,.8,1],[1.2,1.2,1.1]];
const FAR={lowest:60,low:130,medium:260,high:420,ultra:620,ultraplus:800};
export class Junk{
 constructor(w,i,{type='A',set=1}={}){this.w=w;this.o=TYPES[type];this.set=set;const g=this.g=new THREE.Group(),o=this.o;g.name='junk';g.rotation.order='YXZ';this.lamp=[new THREE.Vector4(0,-99,0,1),new THREE.Vector4(0,-99,0,1)];
  const own={uLA:{value:this.lamp[0]},uLB:{value:this.lamp[1]},uPnt:{value:V(...PAINT[i%PAINT.length])},uVane:this.vane={value:0},uDye:{value:V(...DYE[i%DYE.length])}},wood=WOOD(own);
  const two=(p,k,f,m)=>[0,1].map(l=>{const q=new THREE.Mesh(geo(k+l,()=>f(!!l)),m);q.castShadow=q.receiveShadow=true;q.visible=!!l;p.add(q);return q});this.L=[two(g,type,l=>body(type,l),wood)];
  this.S=o.masts.map((m,k)=>{const up=hoist(m,set),a=new THREE.Group(),s=new THREE.Group(),u=new THREE.Vector4(0,1,0,i*1.7+k*.9);a.position.set(m.x,m.y,m.z);a.rotation.x=-m.rake;a.add(s);g.add(a);this.L.push(two(s,`${type}${k}_${up}_`,l=>sail(m,up,l),CLOTH({...own,uSet:{value:u}})));return {s,u,a:0,m}});
  {const f=new THREE.Mesh(geo(type+'foam',()=>collar(o)),foamMat());f.renderOrder=1.04;g.add(f)}
  this.side=1;this.b={k:'junk',x:0,z:0,y:0,h:0,sp:set>0?3:.01,go:1,rx:0,rz:0,tilt:1,lamp:o.lamps[0][1],bow:o.zb+o.rb*.6,wide:o.beam};g.userData.hull=[(o.zs-o.zb)*.33,o.beam*.7]}
 // trim for the wind and choose how finely it is drawn
 step(t,dt){const g=this.g,h=-g.rotation.y,b=this.b,k=U.uSwell.value,wx=.896,wz=.444,f=wx*Math.sin(h)-wz*Math.cos(h),r=wx*Math.cos(h)+wz*Math.sin(h),off=Math.acos(clamp(-f,-1,1));if(Math.abs(r)>.16)this.side=Math.sign(r);const sd=this.side,want=this.set>0?clamp((off-.32)*.47,.05,1.15):.03,gu=Math.sin(t*.37+b.x*.01)*.5+Math.sin(t*.9+b.z*.01)*.3;
  this.S.forEach((s,i)=>{const w=sd*want*(1+.05*(1-i))+Math.sin(t*.6+i*2)*.012;s.a=damp(s.a,w,.55,dt);s.s.rotation.y=s.a;s.u.x=s.a;s.u.y=damp(s.u.y,sd*(this.set>0?clamp(off*1.4-.25,.25,1)*(1+.18*gu):.2),.8,dt);s.u.z=this.set>0?ss(.75,.25,off):0});
  this.vane.value=this.set>0?damp(this.vane.value,sd*Math.min(off*.9,Math.PI),.8,dt):sd*.1;this.heel=damp(this.heel??0,this.set>0?-r*(.045+.018*gu)*(.6+.6*k):0,.7,dt);
  const c=this.w.cam?.position,d=c?Math.hypot(c.x-g.position.x,c.y-g.position.y,c.z-g.position.z):1e9,lo=d>(FAR[this.w.gfx?.q]||260)?1:0;if(lo!==this.lo){this.lo=lo;for(const [a,e] of this.L){a.visible=!lo;e.visible=!!lo}}
  b.x=g.position.x;b.z=g.position.z;b.y=g.position.y;b.h=h;b.rx=g.rotation.x;b.rz=g.rotation.z;this.o.lamps.forEach((l,i)=>{const v=V(...l).applyEuler(g.rotation).add(g.position);this.lamp[i].set(v.x,v.y,v.z,1)})}
}
// people on board: where they stand, seen from the waterline amidships
export const LOW=.17;
export const CREW={A:[{bx:.45,bz:6.3,by:3.36,cast:3,top:'#5d6b70'},{bx:-.9,bz:-3.4,by:.86,cast:0,top:'#8a7a5e'},{bx:.6,bz:-7.2,by:2.62,sit:1,cast:7,top:'#7a4a3c'}],B:[{bx:.35,bz:4.6,by:2.72,cast:3,top:'#6b6a5c'},{bx:.7,bz:-3.0,by:.60,cast:1,top:'#3f4f5e'}]};
export {TYPES,body,sail,floorY,tAt};
