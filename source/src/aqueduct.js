// The old aqueduct below the castle on Isla Marisol: five tall arches across the valley, wide enough for a biplane.
import * as THREE from 'three';
import {propMat} from './gfx.js';
export const AQ={x:[475,516,557,598,639,680],z:300,w:41,pier:9,deep:8,spring:44,top:66};
export function buildAqueduct(w,B){const b=new B(w),{x:X,z,w:W,pier:P,deep:D,spring:S,top:T}=AQ,st='#cdbfa2',st2='#bfae8e',R=(W-P)/2;b.mt=17;
 const low=x=>{let m=1e9;for(const a of[-6,0,6])for(const c of[-6,0,6])m=Math.min(m,w.hf.at(x+a,z+c));return m-3};
 X.forEach((x,i)=>{const y=low(x);b.box(x,y,z,P,S-y,D,st);b.solid=false;b.box(x,y,z,P+2.4,Math.max(4,w.hf.at(x,z)-y+2.2),D+2.4,st2);b.box(x,S-1.4,z,P+1.2,1.4,D+1.2,st2);
  // cutwater ribs up the faces
  for(const s of[-1,1])b.box(x,y,z+s*(D/2+.5),3.2,S-y+R*.7,1,st2);b.solid=true});
 for(let i=0;i<X.length-1;i++){const cx=(X[i]+X[i+1])/2,sh=new THREE.Shape();sh.moveTo(-W/2,0);sh.lineTo(-R,0);for(let k=1;k<=28;k++){const a=Math.PI-k/28*Math.PI;sh.lineTo(Math.cos(a)*R,Math.sin(a)*R)}sh.lineTo(W/2,0);sh.lineTo(W/2,T-S);sh.lineTo(-W/2,T-S);sh.closePath();
  b.add(new THREE.ExtrudeGeometry(sh,{depth:D,bevelEnabled:false}).translate(0,0,-D/2),st,cx,S,z);
  // a ring of cut stones round each arch, on both faces
  for(const s of[-1,1])for(let k=0;k<17;k++){const a=(k+.5)/17*Math.PI;b.box(cx+Math.cos(a)*(R+.9),S+Math.sin(a)*(R+.9)-1.0,z+s*(D/2+.12),2.55,2.0,.5,k%2?st2:'#d8cbb0',{rz:a-Math.PI/2,col:false})}
  // what the plane can run into: the crown in steps
  for(let k=0;k<6;k++){const h0=k/6*R,h1=(k+1)/6*R,half=Math.sqrt(Math.max(0,R*R-h1*h1)),ww=W/2-half;if(ww>.2)for(const s of[-1,1])b.cbox(cx+s*(W/2-ww/2),S+h0,z,ww,h1-h0,D)}b.cbox(cx,S+R,z,W,T-S-R,D)}
 // cornice, water channel and parapet
 const x0=X[0]-P/2,x1=X[5]+P/2,L=x1-x0,c=(x0+x1)/2;b.solid=false;b.box(c,T,z,L+1,1.1,D+1.6,st2);b.solid=true;for(const s of[-1,1])b.box(c,T+1.1,z+s*(D/2-.9),L,1.9,1.5,st);
 // the western end runs into the hill; the eastern end broke off long ago
 b.box(X[0]-P/2-9,low(X[0]-16),z,20,T-low(X[0]-16),D,st);b.solid=false;for(let i=0;i<9;i++){const x=X[5]+7+i*2.3+(i%3),zz=z+((i*7)%5-2)*2.4;b.box(x,w.hf.at(x,zz)-.6,zz,2+i%3,1.6+(i%4)*.4,1.8+(i*3%4)*.5,i%2?st:st2,{ry:i*1.3,rx:i*.4})}
 w.add(b.mesh(propMat))}
