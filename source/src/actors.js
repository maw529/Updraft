// Pilots and vehicle models. Every model is a THREE.Group with .userData parts for animation.
import * as THREE from 'three';
import {B} from './build.js';
import {propMat,propMatDS,sailMat} from './gfx.js';
import {TAU} from './util.js';
export {Pilot} from './body.js';export {PILOTS} from './look.js';export {beltModel,gyroModel,chuteModel,cannonModel} from './machines.js';
// Arms are given by direction: u where the upper arm points, f where the forearm points, p which way the palm faces, h where
// the fingers point; or `at`, the place of the wrist. x counts outwards from the body, y up, z back. A is for both arms.
const HANG={u:[.13,-1,.03],f:[.06,-1,-.24],p:[-1,0,.28]},LAP={u:[.12,-.86,-.50],f:[-.16,-.42,-.90],p:[-.45,-.9,0]};
export const cheerArms=k=>({u:[.95-.20*k,.08+.58*k,-.32+.14*k],f:[.10+.20*k,1,-.28+.17*k],p:[-.35,0,-1]});
export const waveArm=s=>({u:[.80,-.10,-.42],f:[.24+.36*s,1,-.30],p:[-.06,.1,-1],h:[.24+.50*s,1,-.22]});
export const browArm=k=>({at:[.150+.030*k,.585,-.235],pole:[1,-.75,-.25],p:[-.2,-.35,.9],h:[-1,.42,.10]});
export const POSES={
 stand:{hips:[0,0,.025],torso:[-.015,0,-.045],head:[.02,0,.02],AL:HANG,AR:{u:[.15,-1,-.02],f:[.05,-1,-.30],p:[-1,0,.35]},lL:[.03,0,-.10],lR:[.10,0,.05],lL2:[-.02,0,0],lR2:[-.16,0,0]},
 cheer:{torso:[.07,0,0],A:cheerArms(.6),lL:[.02,0,-.12],lR:[.02,0,.12],head:[.2,0,0],xL:.95,xR:.95,oL:0,oR:0},
 wave:{hips:[0,0,-.02],torso:[0,0,.05],AL:HANG,AR:waveArm(.3),oR:1,oL:.1,lL:[.02,0,-.06],lR:[.06,0,.06],lR2:[-.10,0,0],head:[.05,-.2,-.05]},
 sad:{head:[-.6,0,0],torso:[-.30,0,0],A:{u:[.10,-1,-.24],f:[-.03,-1,-.42],p:[-.75,0,.65]}},
 prone:{hips:[-1.35,0,0],A:{u:[.45,-.42,-.80],f:[-.30,-.25,-.95],p:[0,-1,0]},head:[1.22,0,0],lL:[-.12,0,0],lR:[-.02,0,0],lL2:[-.1,0,0],lR2:[-.18,0,0]},
 hang:{hips:[0,0,0],A:{u:[.42,-.45,-.80],f:[-.10,.20,-1],p:[-1,0,0]},lL:[.35,0,-.05],lR:[.15,0,.05],lL2:[-.5,0,0],lR2:[-.3,0,0]},
 sit:{lL:[1.45,0,-.14],lR:[1.45,0,.14],lL2:[-1.25,0,0],lR2:[-1.25,0,0],A:LAP},
 recline:{lL:[1.50,0,-.10],lR:[1.50,0,.10],lL2:[-.55,0,0],lR2:[-.55,0,0],A:LAP},
 belt:{A:{u:[.34,-.90,-.26],f:[-.12,-.22,-1],p:[-1,0,0]},lL:[.12,0,-.08],lR:[-.05,0,.08],lL2:[-.35,0,0],lR2:[-.2,0,0]},
 spread:{hips:[-1.45,0,0],A:{u:[.96,.10,.12],f:[.30,.92,-.26],p:[0,-.25,-1]},head:[.85,0,0],lL:[-.25,0,-.35],lR:[-.25,0,.35],lL2:[-.85,0,0],lR2:[-.85,0,0]},
 bullet:{hips:[-1.45,0,0],A:{u:[.10,-1,.06],f:[.02,-1,-.04],p:[-1,0,0]},head:[.5,0,0]},
 tuck:{lL:[1.3,0,-.1],lR:[1.3,0,.1],lL2:[-1.7,0,0],lR2:[-1.7,0,0],A:{u:[.42,-.42,-.80],f:[-.38,-.45,-.80],p:[-.7,-.2,.6]}},
 // hand to the brow after a landing that was closer than planned
 phew:{AR:browArm(0),AL:HANG,oR:.55,head:[-.12,0,.06],torso:[-.08,0,0]},
 stretch:{A:{u:[.95,-.10,.36],f:[.90,.10,.10],p:[0,-.3,-1]},lL:[-.1,0,-.06],lR:[.06,0,.06],head:[.1,0,0]},
};
// just the arms and hands of a pose, for somebody sitting down
export const armsOf=n=>{const o={},p=POSES[n];for(const k of['A','AL','AR','oL','oR','xL','xR'])if(p[k]!==undefined)o[k]=p[k];return o};
// ------------------------------------------------------------------ vehicles
// c: three colours, p: how they are laid out across the sail, u: what earns it (checked in career.js)
export const LIVERIES=[
 {n:'Club red',c:['#ff5a3c','#ffd23f','#fff7e8']},
 {n:'Lagoon',c:['#1f7a8c','#f4f1de','#ff8a5b'],u:{g:3}},
 {n:'Orchard',c:['#6a4c93','#8ac926','#ffffff'],u:{g:5}},
 {n:'Night shift',c:['#111827','#f2b705','#e8452f'],u:{g:8}},
 {n:'Flamingo',c:['#e85d9e','#ffe8f2','#5bc0eb'],u:{f:10}},
 {n:'Solid gold',c:['#ffd700','#fff3b0','#ffffff'],u:{g:12}},
 {n:'Student stripes',c:['#2f7fb8','#fff8ea','#ffd23f'],p:'bands',u:{b:1}},
 {n:'Chequered flag',c:['#1b1d22','#f6f4ee','#e8452f'],p:'check',u:{b:4}},
 {n:'Sunrise',c:['#ff7a2f','#ffc94a','#c2417c'],p:'rays',u:{b:6}},
 {n:'Regatta',c:['#1d4e89','#f6f4ee','#e8452f'],p:'halves',u:{i:'marisol'}},
 {n:'Ice fern',c:['#9fd8ea','#ffffff','#1d4e89'],p:'chevron',u:{i:'frost'}},
 {n:'Paper crane',c:['#fbf6ea','#d8432f','#d8432f'],p:'tips',u:{i:'mikazuki'}},
 {n:'Barnstormer',c:['#b8322c','#f4ead8','#22303a'],p:'rays',u:{i:'nation'}},
 {n:'Founder',c:['#14213d','#e2b13c','#fff8ea'],p:'chevron',u:{b:12}},
 {n:'Coastguard',c:['#fffaf0','#ff6a1e','#1f4f7a'],p:'bands',u:{h:10}},
 {n:'Wayfarer',c:['#f2e8d0','#8a2f22','#24606e'],p:'halves',u:{s:20}},
];
// the colour of one sail panel: t along the wing, u from front to back, s the side
const sailCol=(L,t,u,s)=>{const c=L.c;switch(L.p){case 'bands':return u<.34?c[0]:u<.67?c[1]:t<.12?c[2]:c[0];case 'check':return t<.1?c[2]:(Math.floor(t*10)+Math.floor(u*3))%2?c[0]:c[1];case 'rays':return t<.1?c[2]:Math.floor(t*10)%2?c[0]:c[1];case 'halves':return t<.08?c[2]:s>0?(u<.5?c[0]:c[1]):(u<.5?c[1]:c[0]);case 'chevron':return t>.9?c[2]:Math.floor(t*5)%2?c[1]:c[0];case 'tips':return t>.72||u>.84?c[1]:c[0]}return null};
// ---- hang glider: a cambered, battened wing with a double surface over the front half, on a tube frame braced with thin wire
const SP=5.1,BAT=11,smooth=x=>x*x*(3-2*x);
const wing=(t,u,s,low)=>{const zl=-1.9+2.75*t+.25*t*t,zt=1.0+.35*t+.22*Math.sin(t*Math.PI),c=zt-zl,yl=.32-.34*t+.12*Math.sin(t*3),yt=.22-.18*t+.165*Math.sin(t*Math.PI)+.10*t*t;
 // a taut sail bows up a little between its ribs, more towards the back
 const b=Math.abs(Math.sin(t*BAT*Math.PI)),cam=.30*u*(1-u)*(1.25-.5*u)*(1-.35*t),th=c*.10*(1.4845*Math.sqrt(u)-.63*u-1.758*u*u+1.4215*u*u*u-.518*u*u*u*u)*(1-.3*t);
 const k=low?-.62*th*(1-smooth(Math.max(0,(u-.42)/.2)))-.006:th+.020*b*Math.sqrt(u)*(1-t*.5);
 return [s*SP*t,yl+(yt-yl)*u+cam*c*.42+k,zl+c*u]};
export function sailMesh(L){const c=L.c,P=[],N=[],C=[],F=[],T=[],Uv=[],I=[],NT=66,NU=22,sl={rays:-1.5,chevron:1.5}[L.p]||0,col={};const K=h=>col[h]||(col[h]=(q=>[q.r,q.g,q.b])(new THREE.Color(h)));
 for(const s of[-1,1])for(const low of[0,1]){const nu=low?12:NU,um=low?.62:1;const f=(t,u)=>wing(Math.min(1,Math.max(0,t)),Math.min(1,Math.max(0,u)),s,low),nor=(t,u)=>{const e=.004,a=f(t-e,u),b=f(t+e,u),g=f(t,u+e*(u<.02?.3:1)),h=f(t,Math.max(0,u-e)),x=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],y=[g[0]-h[0],g[1]-h[1],g[2]-h[2]];let n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];const l=Math.hypot(...n)||1,q=(n[1]<0?-1:1)*(low?-1:1)/l;return n.map(v=>v*q)};
  const pt=(i,j)=>{const t=i/NT*.997+.0015,w=j/nu;return [t,w*w*(1.55-.55*w)*um]};
  for(let i=0;i<NT;i++)for(let j=0;j<nu;j++){const q=[pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)],tm=(q[0][0]+q[1][0])/2,u0=(q[0][1]+q[2][1])/2,ts=tm-sl*(u0-.5)*tm*(1-tm),jj=(tm*10)|0,hex=low?(u0<.10?c[0]:c[1]):sailCol(L,Math.min(.999,Math.max(0,ts)),u0,s)||(tm<.12?c[2]:jj%3===2?c[1]:c[0]),k=K(hex),b=P.length/3;for(const [t,u] of q){P.push(...f(t,u));N.push(...nor(t,u));C.push(...k);F.push(0,0,0);T.push(10);Uv.push(s*t*SP,u)}const flip=(s>0)!==!!low;flip?I.push(b,b+2,b+1,b,b+3,b+2):I.push(b,b+1,b+2,b,b+2,b+3)}}
 const g=new THREE.BufferGeometry(),A=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));A('position',P,3);A('normal',N,3);A('color',C,3);A('aFx',F,3);A('aMt',T,1);A('uv',Uv,2);g.setIndex(P.length/3>65535?new THREE.Uint32BufferAttribute(I,1):I);g.computeBoundingSphere();const m=new THREE.Mesh(g,sailMat);m.castShadow=m.receiveShadow=true;return m}
// a tube with a streamlined section, long side along z
const foil=(b,p,q,w,d,c)=>{const n=14,ax=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=Math.hypot(...ax),a=new THREE.Vector3(...ax).multiplyScalar(1/l),z=new THREE.Vector3(0,0,1).addScaledVector(a,-a.z).normalize(),x=new THREE.Vector3().crossVectors(a,z),P=[],N=[],I=[];for(let e=0;e<2;e++)for(let i=0;i<=n;i++){const t=i/n*TAU,cz=Math.cos(t),sx=Math.sin(t),r=d*(cz>0?1.5:1),o=e?q:p,w2=w*(cz>0?1-.35*cz*cz:1);P.push(o[0]+x.x*sx*w2+z.x*cz*r,o[1]+x.y*sx*w2+z.y*cz*r,o[2]+x.z*sx*w2+z.z*cz*r);const nn=new THREE.Vector3().addScaledVector(x,sx/w).addScaledVector(z,cz/r).normalize();N.push(nn.x,nn.y,nn.z)}for(let i=0;i<n;i++){const k=n+1;I.push(i,i+1,k+i,i+1,k+i+1,k+i)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));{const v=(i,j)=>P[i*3+j],A=[0,1,2].map(j=>v(1,j)-v(0,j)),B2=[0,1,2].map(j=>v(n+1,j)-v(0,j)),cr=[A[1]*B2[2]-A[2]*B2[1],A[2]*B2[0]-A[0]*B2[2],A[0]*B2[1]-A[1]*B2[0]];if(cr[0]*N[0]+cr[1]*N[1]+cr[2]*N[2]<0)for(let i=0;i<I.length;i+=3){const q=I[i];I[i]=I[i+1];I[i+1]=q}}g.setIndex(I);b.add(g,c,0,0,0)};
export const FRAME={apex:[0,.23,-.5],corner:[.62,-1.22,-.62]};
export function gliderModel(pilot,L){const g=new THREE.Group(),c=L.c,sp=SP,sail=sailMesh(L);g.add(sail);
 const f=new B(),al='#c3c8cc',wire='#6d7378',blk='#1b1d20',ap=FRAME.apex,w=(a,b,r=.0032)=>f.beam(a,b,r,wire,{seg:5});f.mt=c=>c===blk?-3:-2;
 // keel, king post, control frame
 f.beam([0,.235,-1.86],[0,.20,1.46],.021,al,{seg:14});f.cyl(0,.185,1.44,.024,.024,.05,blk,{rx:Math.PI/2,seg:12});f.beam([0,.26,-.42],[0,1.03,-.36],.014,al,{seg:10});f.sph(0,1.035,-.36,.020,al,{seg:10});
 for(const s of[-1,1]){const k=[s*.62,-1.22,-.62];foil(f,ap,k,.0125,.026,al);f.sph(...k,.024,blk,{seg:12});f.cyl(k[0]-s*.02,k[1]-.018,k[2],.019,.019,.036,al,{rz:Math.PI/2,seg:12});f.beam([s*.07,.235,-.5],ap,.016,blk,{seg:10});
  // rigging: to the nose, the back of the keel, and out to the leading edge. Above, down from the king post
  const out=wing(.50,.34,s,1);w(k,[s*.02,.225,-1.80]);w(k,[s*.02,.19,1.36]);w(k,out);w([k[0],k[1]+.02,k[2]],[out[0]+s*.01,out[1],out[2]+.03]);w([0,1.03,-.36],[out[0],wing(.50,.34,s,0)[1],out[2]],.0026);f.sph(out[0],out[1]-.005,out[2],.014,blk,{seg:8});
  for(const q of[.30,.52,.72])w([0,1.03,-.36],wing(q,.965,s,0),.0018);const tp=wing(.985,.3,s,0);f.cyl(tp[0],tp[1]-.02,tp[2]-.03,.016,.016,.10,blk,{rx:Math.PI/2,seg:8})}
 w([0,1.03,-.36],[0,.33,-1.80],.0026);w([0,1.03,-.36],[0,.23,1.40],.0026);
 f.beam([-.62,-1.22,-.62],[.62,-1.22,-.62],.0135,al,{seg:14});for(const s of[-1,1])f.beam([s*.16,-1.22,-.62],[s*.40,-1.22,-.62],.0168,blk,{seg:14});
 // nose cone, hang loop
 f.mt=0;f.sph(0,.285,-1.865,.092,c[0],{seg:24,sy:.50,sz:1.25,rx:.10});f.mt=-3;f.beam([0,.26,-.20],[0,.10,-.20],.013,blk,{seg:6});g.add(f.mesh(propMat));
 const h=new THREE.Group();h.position.set(0,-.75,-.12);h.add(pilot.g);g.add(h);
 // harness lines run from the carabiner to the pilot and are laid out again every frame
 const lb=new B();lb.mt=-3;lb.cyl(0,-.5,0,1,1,1,'#26282c',{seg:6});const lines=new THREE.InstancedMesh(lb.geom(),propMat,9);lines.frustumCulled=false;lines.castShadow=true;g.add(lines);const cb=new B();cb.mt=-2;cb.tor(0,0,0,.030,.0055,'#b9bec3',{seg:20,tseg:8});const biner=cb.mesh(propMat);biner.scale.set(.75,1.35,1);g.add(biner);
 const V=()=>new THREE.Vector3(),a=V(),b=V(),d=V(),m=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),sc=V(),inv=new THREE.Matrix4(),pts=pilot.hangPoints?.()||[];
 const rig=()=>{g.updateMatrixWorld(true);inv.copy(g.matrixWorld).invert();const top=a.set(0,.10,-.20),hook=V();pilot.parts.torso.localToWorld(hook.set(0,.20,.42)).applyMatrix4(inv);hook.lerp(top,.35);const put=(i,p,r,s)=>{d.copy(r).sub(p);const l=d.length();q.setFromUnitVectors(up,d.normalize());m.compose(sc.copy(p).add(r).multiplyScalar(.5),q,new THREE.Vector3(s,l,s));lines.setMatrixAt(i,m)};put(0,top,hook,.011);biner.position.copy(hook);pts.forEach(([o,p],i)=>{b.set(...p);o.localToWorld(b).applyMatrix4(inv);put(i+1,hook,b,.0042)});lines.count=pts.length+1;lines.instanceMatrix.needsUpdate=true};
 g.userData={kind:'glider',pilot,harness:h,off:1.62,sail,rig,tips:[[-sp,.02,1.1],[sp,.02,1.1]]};return g}
