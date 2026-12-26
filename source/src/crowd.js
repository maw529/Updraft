// The islanders: the same scanned-in figures as the pilots, brought down to a few thousand triangles, standing relaxed.
// Both builds share one mesh; aF holds the way from one to the other, so a single draw call shows both.
import * as THREE from 'three';
import * as M from './human.js';
const V=(...a)=>new THREE.Vector3(...a);
const PAR=[[0,1],[1,4],[1,7],[4,5],[7,8],[0,10],[0,13],[10,11],[13,14]];
// where every bone sits and points when somebody just stands there
function relax(s){const J=M.joints(s).map(q=>V(...q)),I=()=>new THREE.Quaternion(),Q=J.map(I),T=J.map(p=>p.clone());const turn=(a,b,to)=>I().setFromUnitVectors(J[b].clone().sub(J[a]).normalize(),V(...to).normalize());
 for(const [a,x] of[[4,-1],[7,1]]){Q[a]=turn(a,a+1,[x*.13,-1,.02]);T[a+1]=T[a].clone().add(J[a+1].clone().sub(J[a]).applyQuaternion(Q[a]));Q[a+1]=turn(a+1,a+2,[x*.05,-1,-.20]);T[a+2]=T[a+1].clone().add(J[a+2].clone().sub(J[a+1]).applyQuaternion(Q[a+1]));Q[a+2]=Q[a+1]}
 for(const [a,x] of[[10,-1],[13,1]]){Q[a]=turn(a,a+1,[x*.035,-1,-.02]);T[a+1]=T[a].clone().add(J[a+1].clone().sub(J[a]).applyQuaternion(Q[a]));Q[a+1]=turn(a+1,a+2,[x*.02,-1,.04]);T[a+2]=T[a+1].clone().add(J[a+2].clone().sub(J[a+1]).applyQuaternion(Q[a+1]))}
 for(const [p,c] of PAR){Q.push(Q[p].clone().slerp(Q[c],.5));T.push(T[c].clone());J.push(J[c].clone())}return {J,Q,T}}
export function crowdGeom(){const R={m:relax('m'),f:relax('f')},parts=[['top','top.q1',0,.056],['leg','leg.q1',1,.060],['head','head.q',2,.027],['hand_relax','hand_relax.q',2,.036],['boot','boot.q',3,.055]],P=[],F=[],A=[],W=[],C=[],I=[],v=V(),o=V();
 for(const [n,qn,mat,cell] of parts){const Qd=M.quads(qn),[si,sw]=M.skinOf(n),pose=s=>{const B=M.shape(n,s),O=new Float32Array(B.length),r=R[s];for(let i=0;i<B.length/3;i++){o.set(0,0,0);let t=0;for(let k=0;k<4;k++){const w=sw[i*4+k],j=si[i*4+k];if(!w)continue;t+=w;v.set(B[i*3],B[i*3+1],B[i*3+2]).sub(r.J[j]).applyQuaternion(r.Q[j]).add(r.T[j]);o.addScaledVector(v,w)}o.multiplyScalar(1/(t||1));O[i*3]=o.x;O[i*3+1]=o.y;O[i*3+2]=o.z}return O},pm=pose('m'),pf=pose('f');
  const key=new Map(),id=new Int32Array(pm.length/3).fill(-1),acc=[];const limb=i=>{let a=0,k=0,bw=0;for(let q=0;q<4;q++){const j=si[i*4+q],w=sw[i*4+q]/255;const e=j>15?PAR[j-16][1]:j,h=j>15&&PAR[j-16][0]<2?.5:1;if(e>=4){a+=w*h;if(w>bw){bw=w;k=e<7?1:e<10?2:e<13?3:4}}else if(e>=2&&!k)k=5}return [k===5?5:k,k===5?1:a]};
  const used=new Set(Qd);for(const i of used){const [part,w]=limb(i),k=[part,...[0,1,2].map(c=>Math.round(pm[i*3+c]/cell))].join();let g=key.get(k);if(g===undefined){key.set(k,g=acc.length);acc.push({n:0,m:[0,0,0],f:[0,0,0],part,w:0})}const q=acc[g];q.n++;q.w+=w;for(let c=0;c<3;c++){q.m[c]+=pm[i*3+c];q.f[c]+=pf[i*3+c]}id[i]=g}
  const base=P.length/3,hj=R.m.T[3];for(const q of acc){const m=q.m.map(a=>a/q.n),f=q.f.map(a=>a/q.n);let mt=mat;if(n==='head'){const y=m[1]-hj.y,z=m[2]-hj.z;
     // hair: the top, back and sides of the head, standing a little proud of the skin
     if(y>.135||y>.03&&z>.005&&!(Math.abs(m[0])>.066&&y<.10)||y>.095&&z>-.075){mt=4;const l=Math.hypot(m[0],y-.10,z)||1,g=.013;m[0]+=m[0]/l*g;m[1]+=(y-.10)/l*g;m[2]+=z/l*g;const fz=y<.10?.020:.008;f[0]*=1.10;f[1]+=y<.06?-.035:.010;f[2]+=fz}}
   P.push(...m);F.push(f[0]-m[0],f[1]-m[1],f[2]-m[2]);A.push(q.part);W.push(q.w/q.n);C.push(mt)}
  const seen=new Set(),tri=(a,b,c)=>{if(a===b||b===c||a===c)return;const s=[a,b,c].sort((x,y)=>x-y).join();if(seen.has(s))return;seen.add(s);I.push(base+a,base+b,base+c)};for(let i=0;i<Qd.length;i+=4){const top=Math.max(...[0,1,2,3].map(k=>pm[Qd[i+k]*3+1])),low=Math.min(...[0,1,2,3].map(k=>pm[Qd[i+k]*3+1]));if(n==='head'&&low<R.m.T[2].y-.035||n==='boot'&&top>R.m.T[12].y+.035)continue;const [a,b,c,d]=[0,1,2,3].map(k=>id[Qd[i+k]]);tri(a,b,c);tri(a,c,d)}}
 // feet on the ground
 let lo=9,lf=9;for(let i=1;i<P.length;i+=3){lo=Math.min(lo,P[i]);lf=Math.min(lf,P[i]+F[i])}for(let i=1;i<P.length;i+=3){P[i]-=lo;F[i]+=lo-lf}
 const g=new THREE.BufferGeometry(),S=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));S('position',P,3);S('aF',F,3);S('aPart',A,1);S('aW',W,1);S('aC',C,1);g.setIndex(I);g.computeVertexNormals();
 const T=R.m.T;return {g,sh:[T[7].x,T[7].y-lo,T[7].z],el:T[8].y-lo,hip:T[13].y-lo,neck:T[2].y-lo}}
const f=x=>x.toFixed(4);
// iS: how much they wave, walk, their own rhythm, how much they cheer
export const crowdVert=q=>`{int cc=int(aC+.5);float ph=iS.z,fem=step(.5,fract(ph*1.7)),slv=step(.45,fract(ph*2.3)),len=step(.72,fract(ph*3.1));
 bool arm=aPart>.5&&aPart<2.5,leg=aPart>2.5&&aPart<4.5;vec3 k=cc==0?(arm&&aW>.80&&slv>.5&&position.y<${f(q.el+.05)}?iC:iA):cc==1?(len>.5&&position.y<${f(q.hip*.52)}?iC:iB):cc==2?iC:cc==4?iD:mix(vec3(.02,.016,.012),vec3(.30,.27,.23),step(.6,fract(ph*4.7)));
 vColor.rgb=k*(cc==2||cc==4?1.:.86+.20*fract(sin(dot(floor(position*34.),vec3(12.9,78.2,37.7)))*43758.5));
 float wk=sin(uTime*7.+ph)*iS.y,wv=max(iS.x,iS.w),qq=sin(uTime*(8.+fract(ph)*2.)+ph*3.);vec3 p=transformed+aF*fem;vec3 nn=objectNormal;
 if(arm){float sd=aPart<1.5?-1.:1.;vec3 o=vec3(sd*${f(q.sh[0])},${f(q.sh[1])},${f(q.sh[2])});p-=o;float up=sd>0.?wv:iS.w;mat2 a=rt(-wk*.6*sd*aW),b=rt(sd*(.02+up*(2.45+qq*.42))*aW);p.yz=a*p.yz;p.xy=b*p.xy;nn.yz=a*nn.yz;nn.xy=b*nn.xy;p+=o;}
 else if(leg){float sd=aPart<3.5?-1.:1.;p.y-=${f(q.hip)};mat2 a=rt(wk*.55*sd*aW);p.yz=a*p.yz;nn.yz=a*nn.yz;p.y+=${f(q.hip)};}
 else if(aPart>4.5){mat2 a=rt(.30*wv);vec2 o=vec2(${f(q.neck)},0.);p.yz=a*(p.yz-o)+o;nn.yz=a*nn.yz;}
 p.y+=abs(sin(uTime*6.+ph))*.24*iS.w+abs(wk)*.03;transformed=p*.94;}`;
