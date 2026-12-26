// Hulls, wrecks and sea forts: the ironwork and timber of the open sea.
import * as THREE from 'three';
import {B} from './build.js';
import {TAU,clamp,lerp,ss} from './util.js';
// two triangles, turned so that they face away from the point o
export function quad(b,p,c,o){const [a,e,f,g]=p,n=[(e[1]-a[1])*(f[2]-a[2])-(e[2]-a[2])*(f[1]-a[1]),(e[2]-a[2])*(f[0]-a[0])-(e[0]-a[0])*(f[2]-a[2]),(e[0]-a[0])*(f[1]-a[1])-(e[1]-a[1])*(f[0]-a[0])];const s=n[0]*(a[0]-o[0])+n[1]*(a[1]-o[1])+n[2]*(a[2]-o[2]);if(s>=0){b.tri([a,e,f],c);b.tri([a,f,g],c)}else{b.tri([a,f,e],c);b.tri([a,g,f],c)}return b}
// a ship's side, bow towards -z. L long, W wide, H deck above the waterline, T draught. from/to: which part of it is there (0 stern, 1 bow)
export function hull(b,{L,W,H,T=5,c='#7d868c',boot='#7a2f28',deck='#6d5a44',from=0,to=1,flare=.12,sheer=0,both=false,n=26,open=false,cut}){
 const half=t=>W/2*(t<.12?lerp(.74,1,ss(0,.12,t)):t<.6?1:Math.pow(Math.max(0,1-Math.pow((t-.6)/.4,2.1)),.78)),Z=t=>L*(.5-t),top=t=>H+sheer*Math.pow(Math.abs(t-.45)*2,2.4),lv=[[-T,.62],[-T*.35,.9],[.6,.97],[1,1]];
 const P=(t,k,s)=>{const [y,w]=lv[k],h=half(t),bow=ss(.72,1,t);const Y=k===3?top(t):y;return [s*(h*w*(k<2?1-.35*bow:1)+(k===3?flare*H*bow*.6:0)),Y,Z(t)-(k===3?bow*H*.35:k<1?-bow*3:0)]};
 for(let i=0;i<n;i++){const t0=lerp(from,to,i/n),t1=lerp(from,to,(i+1)/n);for(const s of[-1,1])for(let k=0;k<3;k++){const q=[P(t0,k,s),P(t1,k,s),P(t1,k+1,s),P(t0,k+1,s)],o=[0,q[0][1],(q[0][2]+q[1][2])/2],cl=k<2?boot:c;quad(b,q,cl,o);if(both)quad(b,q,'#4a2f26',[o[0]+s*W*4,o[1],o[2]])}
  if(!open&&deck)quad(b,[P(t0,3,-1),P(t1,3,-1),P(t1,3,1),P(t0,3,1)],deck,[0,-99,0])}
 for(const [t,z] of[[from,1],[to,-1]])if(!open||t===0)for(let k=0;k<3;k++)quad(b,[P(t,k,-1),P(t,k,1),P(t,k+1,1),P(t,k+1,-1)],cut&&t>0&&t<1?cut:k<2?boot:c,[0,0,Z(t)-z*9]);
 if(b.solid&&b.w)for(let i=0;i<8;i++){const a=lerp(from,to,i/8),e=lerp(from,to,(i+1)/8),m=(a+e)/2;b.cbox(0,-T,(Z(a)+Z(e))/2,half(m)*2,T+top(m),Math.abs(Z(a)-Z(e)))}return {half,Z,top}}
// one tower of a sea fort: four raking legs with a two-storey iron house on top
export function fort(b,x,y0,z,ry,{c='#8a4a34',c2='#6e3a2b',h=17,win=true}={}){b.push(x,0,z,ry);b.mt=-2;b.solid=false;for(const sx of[-1,1])for(const sz of[-1,1])b.beam([sx*9.5,y0-1,sz*9.5],[sx*4.4,h,sz*4.4],.95,'#8d8578',{seg:8,r1:.75});for(const k of[.35,.72]){const q=lerp(9.5,4.4,k),Y=lerp(y0,h,k);for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,e=a+Math.PI/2,R=q*1.414;b.beam([Math.cos(a)*R,Y,Math.sin(a)*R],[Math.cos(e)*R,Y,Math.sin(e)*R],.3,c2,{seg:5})}}
 b.solid=true;b.mt=6;b.cyl(0,h,0,7.8,7.8,8.6,c,{seg:8,ry:Math.PI/8});b.solid=false;b.cyl(0,h+4.1,0,8.05,8.05,.35,c2,{seg:8,ry:Math.PI/8});b.cyl(0,h-.5,0,9.2,9.2,.5,'#5d564e',{seg:8,ry:Math.PI/8});b.cyl(0,h+8.6,0,8.2,8.2,.4,'#6b625a',{seg:8,ry:Math.PI/8});
 for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8,e=a+Math.PI/4,p=(a,R,y)=>[Math.cos(a)*R,y,Math.sin(a)*R];b.beam(p(a,9,h+1.1),p(e,9,h+1.1),.05,'#c7bfae',{seg:4});b.beam(p(a,9,h),p(a,9,h+1.1),.05,'#c7bfae',{seg:4});b.beam(p(a,8,h+10),p(e,8,h+10),.05,'#c7bfae',{seg:4});b.beam(p(a,8,h+9),p(a,8,h+10),.05,'#c7bfae',{seg:4});if(win){const m=a+Math.PI/8;b.mt=-7;b.em=-2.4;for(const Y of[h+1.8,h+5.8])for(const q of[-1.5,1.5])b.box(Math.cos(m)*7.24-Math.sin(m)*q,Y,Math.sin(m)*7.24+Math.cos(m)*q,.12,1.3,1.1,'#ffd98a',{ry:-m});b.em=0;b.mt=6}}
 b.mt=undefined;b.solid=true;b.pop();return h+9}
// walkway between two points with handrails and a gentle sag
export function gangway(b,a,e,{w=1.8,c='#7a5e42',sag=1.2,solid=true,rope='#c7bfae'}={}){const L=Math.hypot(e[0]-a[0],e[2]-a[2]),n=Math.max(6,Math.round(L/1.1)),ry=Math.atan2(-(e[2]-a[2]),e[0]-a[0]),nx=-(e[2]-a[2])/L,nz=(e[0]-a[0])/L,Y=t=>lerp(a[1],e[1],t)-Math.sin(t*Math.PI)*sag;b.solid=false;for(let i=0;i<n;i++){const t=(i+.5)/n;b.box(lerp(a[0],e[0],t),Y(t)-.12,lerp(a[2],e[2],t),L/n*.86,.12,w,c,{ry})}for(const s of[-1,1])for(let i=0;i<n/3;i++){const t=i/(n/3),q=Math.min(1,(i+1)/(n/3)),p=(t,u)=>[lerp(a[0],e[0],t)+nx*s*w/2,Y(t)+u,lerp(a[2],e[2],t)+nz*s*w/2];b.beam(p(t,1),p(q,1),.035,rope,{seg:3});b.beam(p(t,0),p(t,1),.03,rope,{seg:3})}b.solid=true;
 if(solid&&b.w)for(let i=0;i<n;i+=3){const t=(i+1.5)/n;b.cbox(lerp(a[0],e[0],t),Y(t)-.6,lerp(a[2],e[2],t),L/n*3,.6,w,ry)}}
// a big flying boat, nose towards -z, keel at y 0. The Wayfarer had one like this
export function flyingBoat(b,{c='#e9e2d2',c2='#2d5f8a',old=0,props=true,tail=true}={}){const g=old?'#8f8a78':c,m=old?'#7a5a44':'#9aa1a6';b.solid=false;b.mt=old?0:-1;
 const st=[[-11.6,1.5,.15,.2],[-10.6,1.45,1.0,1.0],[-8,1.5,1.5,1.55],[-4,1.75,1.65,1.75],[1,1.8,1.6,1.7],[6,2.35,1.15,1.15],[11,3.1,.62,.62],[14.4,3.6,.2,.3]],m1=14;const P=(i,j)=>{const [z,y,w,h]=st[i],a=j/m1*TAU,s=Math.sin(a),k=Math.cos(a);return [s*w,y-k*h*(k>0?1.05:.95),z]};
 for(let i=0;i<st.length-1;i++)for(let j=0;j<m1;j++){const q=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)],low=j<3||j>=m1-3;quad(b,q,low?(old?'#5f6a5a':c2):g,[0,(st[i][1]+st[i+1][1])/2,q[0][2]])}
 // wing on struts, two engines, tail
 b.box(0,4.9,-3.2,30,.42,3.7,g);b.box(0,5.0,-1.2,28,.2,.9,old?'#6d6a58':c2);for(const s of[-1,1]){b.sph(s*15,5.1,-3.2,.6,g,{sy:.36,sz:3,seg:10});b.beam([s*1.4,2.7,-3.6],[s*6.5,4.9,-3.6],.12,m,{seg:6});b.beam([s*1.4,2.7,-2.2],[s*6.5,4.9,-2.2],.12,m,{seg:6});b.beam([s*.8,3.1,-3],[s*.8,4.9,-3],.12,m,{seg:6});
  b.mt=-2;b.cyl(s*4.6,5.3,-3.6,.82,.72,3.2,old?'#6e4636':'#c9ced2',{rx:Math.PI/2,seg:14});b.sph(s*4.6,5.3,-5.4,.34,'#30363c',{sz:1.5,seg:8});if(props&&!(old&&s>0))for(let i=0;i<3;i++){const a=i/3*TAU+s;b.beam([s*4.6,5.3,-5.5],[s*4.6+Math.sin(a)*1.75,5.3+Math.cos(a)*1.75,-5.5],.1,old?'#5a4638':'#30363c',{seg:4,r1:.05})}b.mt=old?0:-1;
  b.sph(s*12.2,1.5,-3.1,.55,old?'#5f6a5a':c2,{sz:2.9,seg:10});b.beam([s*12.2,1.9,-3.6],[s*12.2,4.9,-3.5],.08,m,{seg:5});b.beam([s*12.2,1.9,-2.6],[s*12.2,4.9,-2.6],.08,m,{seg:5})}
 if(tail){b.box(0,3.7,12.8,.3,4.2,2.6,g);b.box(0,3.9,14.2,.24,3.9,.9,old?'#8d5a3c':'#e8452f');b.box(0,5.2,13,9.6,.24,2.2,g)}
 b.mt=-1;b.box(0,2.95,-7.4,1.7,.75,2.1,'#22313c');for(let i=0;i<6;i++)for(const s of[-1,1])b.sph(s*1.62,2.15,-5+i*1.7,.27,'#1d2a33',{sx:.3,seg:8});b.mt=undefined;b.solid=true}
