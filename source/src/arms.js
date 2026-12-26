// Arms that can only bend the way arms do. A pose says where the upper arm points, where the forearm points and which
// way the palm faces; the elbow, the turn of the shoulder and the turn of the wrist follow from that.
import * as THREE from 'three';
import {clamp,ss} from './util.js';
const V=THREE.Vector3,Q=THREE.Quaternion,DOWN=new V(0,-1,0),I=new Q(),M=new THREE.Matrix4(),a=new V(),b=new V(),c=new V(),d=new V(),q=new Q(),r=new Q(),LAT=[-1,1].map(s=>({v:new V(s,0,0),q:new Q().setFromAxisAngle(new V(0,0,1),s*Math.PI/2)}));
// the upper arm along u, turned so that its hinge faces the forearm f
export function hinge(u,f,out){const y=a.copy(u).negate(),z=b.copy(f).addScaledVector(u,-f.dot(u));if(z.lengthSq()<1e-6)z.set(0,0,-1).addScaledVector(u,u.z);z.normalize().negate();return out.setFromRotationMatrix(M.makeBasis(c.crossVectors(y,z),y,z))}
// the part of a turn that goes round the length of the bone
export function roll(q,out){const l=Math.hypot(q.y,q.w)*(q.w<0?-1:1);return Math.abs(l)<1e-6?out.identity():out.set(0,q.y/l,0,q.w/l)}
// how the shoulder carries the arm in direction u without turning it round its own length
export function carry(u,side,out){const k=ss(0,.85,u.y);out.setFromUnitVectors(DOWN,u);if(k>0){const L=LAT[side];out.slerp(q.setFromUnitVectors(L.v,u).multiply(L.q),k)}return out}
const U=new V(),F=new V(),P=new V();
// side 0 left, 1 right; A: {u,f,p?,w?} with x counted outwards; palm: which way the palm of the resting hand faces, seen from the forearm.
// out: turns of the upper arm, the forearm and the hand, each seen from the joint above
export function solveArm(side,A,palm,out){const s=side?1:-1,[q1,q2,q3]=out;U.set(A.u[0]*s,A.u[1],A.u[2]).normalize();F.set(A.f[0]*s,A.f[1],A.f[2]).normalize();hinge(U,F,q1);q2.setFromUnitVectors(U,F).multiply(q1);
 // pronation: turn the palm towards p, as far as a forearm goes
 let t=0;if(A.p){P.set(A.p[0]*s,A.p[1],A.p[2]).applyQuaternion(r.copy(q2).invert());const l=Math.hypot(P.x,P.z);if(l>.05){t=Math.atan2(P.x,P.z)-Math.atan2(palm.x,palm.z);t=Math.atan2(Math.sin(t),Math.cos(t))}}t=clamp(t,-1.5,1.5);
 q2.multiply(r.setFromAxisAngle(d.set(0,1,0),t));q3.identity();
 // the wrist gives a little to let the fingers point along h
 if(A.h){P.set(A.h[0]*s,A.h[1],A.h[2]).normalize().applyQuaternion(r.copy(q2).invert());q3.setFromUnitVectors(DOWN,P);const w=2*Math.acos(clamp(Math.abs(q3.w)));if(w>.9)q3.slerp(I,1-.9/w)}
 q2.premultiply(r.copy(q1).invert());return out}
// Cloth and skin turn little by little along the arm: at the shoulder they only follow its direction, at the elbow and at the
// wrist they have turned all the way. Four extra joints per arm carry the steps in between.
const T=new Q(),S=new Q();
export class Twist{
 constructor(arm,side,IB){this.arm=arm;this.side=side;const [u,l]=arm,mk=(p,o)=>{const g=new THREE.Group();g.position.copy(o.position);p.add(g);return g};this.j=[mk(u.parent,u),mk(u.parent,u),mk(u,l),mk(u,l)];this.IB=[IB[0],IB[0],IB[1],IB[1]]}
 step(){const [u,l]=this.arm,[u0,u1,f0,f1]=this.j;d.set(0,-1,0).applyQuaternion(u.quaternion);carry(d,this.side,S);roll(T.copy(S).invert().multiply(u.quaternion),T);u0.quaternion.copy(u.quaternion).multiply(r.copy(T).invert());u1.quaternion.copy(u0.quaternion).multiply(r.slerpQuaternions(I,T,.5));u0.position.copy(u.position);u1.position.copy(u.position);
  roll(l.quaternion,T);f0.quaternion.copy(l.quaternion).multiply(r.copy(T).invert());f1.quaternion.copy(f0.quaternion).multiply(r.slerpQuaternions(I,T,.5))}}
// shares the weights of the upper arm (4, 7) and the forearm (5, 8) with those joints, by how far along the bone a point lies
export function spread(geo,J,first){const P=geo.attributes.position.array,si=geo.attributes.skinIndex.array,sw=geo.attributes.skinWeight.array,n=P.length/3,w=new Float32Array(first+8),used=[];
 for(let i=0;i<n;i++){let hit=0;for(let k=0;k<4;k++){const j=si[i*4+k];if(sw[i*4+k]&&(j===4||j===5||j===7||j===8))hit=1}if(!hit)continue;used.length=0;const add=(j,v)=>{if(v<=0)return;if(!w[j])used.push(j);w[j]+=v};
  for(let k=0;k<4;k++){const j=si[i*4+k],v=sw[i*4+k];if(!v)continue;if(!(j===4||j===5||j===7||j===8)){add(j,v);continue}const A=J[j],B=J[j+1],dx=B.x-A.x,dy=B.y-A.y,dz=B.z-A.z,t=((P[i*3]-A.x)*dx+(P[i*3+1]-A.y)*dy+(P[i*3+2]-A.z)*dz)/(dx*dx+dy*dy+dz*dz),fore=j===5||j===8,x=clamp(fore?t:(t-.12)/.80)*2,o=first+(j>5?4:0)+(fore?2:0);
   add(o,v*Math.max(0,1-x));add(o+1,v*(1-Math.abs(x-1)));add(j,v*Math.max(0,x-1))}
  used.sort((p,q)=>w[q]-w[p]);let sum=0;for(let k=0;k<4&&k<used.length;k++)sum+=w[used[k]];let left=255;for(let k=3;k>=0;k--){const j=used[k],v=j===undefined?0:k?Math.round(w[j]/sum*255):left;left-=v;si[i*4+k]=j??0;sw[i*4+k]=v}for(const j of used)w[j]=0}}
