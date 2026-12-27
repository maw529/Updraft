// The Aerie: a table of rock inside a storm that stands still, pillars all round it, and islands that hang in the air above.
// Everything here was built by the people who never came back from looking for it, because they liked it too much.
import * as THREE from 'three';
import {B} from './build.js';
import {propMat,propMatDS} from './gfx.js';
import {TAU,lerp,rng,hyp} from './util.js';
import {house,flag,whale,balloon,windmill} from './props.js';
import {skyIsle,plunge} from './ixkaan.js';
import {plant,tent} from './bits.js';
import {glass} from './machines.js';
import {gangway,flyingBoat} from './ships.js';
import {whaleShape} from './whale.js';
const DOM=typeof document!=='undefined',V=(x,y,z)=>new THREE.Vector3(x,y,z),pick=(r,a)=>a[r()*a.length|0],BR='#b98a3c',WD='#7a5a3c';
const person=(w,x,z,up,o={})=>(w.folk||(w.folk=[])).push([x,z,{up,stay:1,...o}]);
// islands in the air: x, height, z, radius
// a glasshouse on a brick base: painted frame in b, panes in gl, tomatoes and seedlings on staging inside
function glasshouse(b,gl,pl,x,y,z,ry,r){const W=3.9,D=6.5,H=2.7,T=4.7,F='#f4f1ea',n=9;b.push(x,y,z,ry);b.cbox(0,0,0,W*2,T-.6,D*2);const S=b.solid;b.solid=false;gl.push(x,y,z,ry);pl.push(x,y,z,ry);
 for(const s of[-1,1]){b.box(s*W,-.4,0,.26,1.1,D*2+.26,'#a5583f');b.box(0,-.4,s*D,W*2,1.1,.26,'#a5583f');b.box(s*W,.7,0,.34,.07,D*2+.34,F);b.box(0,.7,s*D,W*2,.07,.34,F);b.box(s*W,H,0,.14,.12,D*2+.1,F);b.box(0,H,s*D,W*2,.1,.12,F);
  for(let k=0;k<=n;k++){const Z=-D+k*D*2/n;b.box(s*W,.7,Z,.07,H-.7,.07,F);b.beam([s*W,H,Z],[0,T,Z],.04,F,{seg:4})}b.beam([s*W*.5,(H+T)/2,-D],[s*W*.5,(H+T)/2,D],.03,F,{seg:4});for(let k=1;k<6;k++){const X=-W+k*W/3;b.box(X,.7,s*D,.07,H-.7+(T-H)*(1-Math.abs(X)/W),.07,F)}
  const q=(...p)=>{gl.tri([p[0],p[1],p[2]],'#ffffff');gl.tri([p[0],p[2],p[3]],'#ffffff')};q([s*W,.75,-D],[s*W,.75,D],[s*W,H,D],[s*W,H,-D]);q([s*W,H,-D],[s*W,H,D],[0,T,D],[0,T,-D]);q([-W,.75,s*D],[W,.75,s*D],[W,H,s*D],[-W,H,s*D]);gl.tri([[-W,H,s*D],[W,H,s*D],[0,T,s*D]],'#ffffff');
  // staging with pots, and a row of tall plants on canes
  b.box(s*2.7,.85,0,1.5,.07,D*2-1.2,'#9a7a55');for(let k=0;k<4;k++)b.box(s*2.7,0,-D+1.2+k*3.5,1.3,.85,.1,'#8a6a4a');for(let k=0;k<11;k++){const X=s*(2.35+r()*.7),Z=-D+1.1+k*1.08;b.cyl(X,.92,Z,.13,.18,.26,'#b8623f',{seg:8});plant(pl,X,1.16,Z,.45+r()*.5,r()<.35?['#d8412c','#f2c12e','#e0568f'][r()*3|0]:null,r)}}
 for(let k=0;k<8;k++){const Z=-D+1.3+k*1.55;b.cyl(0,0,Z,.02,.02,2.3,'#b99a68',{seg:4});for(let j=0;j<4;j++)plant(pl,r()*.16-.08,.15+j*.5,Z+r()*.2-.1,.62,null,r);for(let j=0;j<4;j++)b.sph((r()-.5)*.5,.7+r()*1.3,Z+(r()-.5)*.4,.075,r()<.7?'#d8412c':'#e0a02c',{seg:6})}
 b.beam([0,T+.03,-D-.1],[0,T+.03,D+.1],.07,F,{seg:5});b.box(.55,.1,D+.12,.95,2.2,.07,F);b.solid=S;b.pop();gl.pop();pl.pop()}
function flowerBed(b,pl,x,y,z,ry,fl,r){b.push(x,y,z,ry);pl.push(x,y,z,ry);for(const s of[-1,1]){b.box(s*3.1,-.3,0,.14,.62,2,'#8a6a4a');b.box(0,-.3,s*.93,6.2,.62,.14,'#8a6a4a')}b.box(0,-.3,0,6.1,.54,1.8,'#4a3527');for(let i=0;i<12;i++)for(let j=0;j<4;j++)plant(pl,-2.75+i*.5+r()*.2-.1,.22,-.66+j*.44+r()*.16-.08,.42+r()*.24,fl[(r()*2)|0],r);b.pop();pl.pop()}
export const SKY=[[-60,470,-620,72],[-210,412,-430,30],[70,430,-440,24],[330,560,-840,44],[170,520,-760,20],[-330,540,-800,26],[620,405,-160,34],[480,352,-60,20],[-620,430,-260,46],[-470,366,-110,22],[-760,500,-470,24],[700,520,-470,22],[430,470,300,18],[-430,460,420,20]];
// the great dial: rings within rings, always turning
function dial(w,x,y,z){const b=new B(w);b.mt=17;b.cyl(x,y-.5,z,25,24,1.3,'#d8cdb4',{seg:44});b.cyl(x,y+.6,z,16,15.4,1,'#c4b796',{seg:36});b.mt=-2;b.solid=false;for(let i=0;i<24;i++){const a=i/24*TAU;b.box(x+Math.cos(a)*21.5,y+.8,z+Math.sin(a)*21.5,i%6?1.4:3.4,.12,.5,BR,{ry:-a})}for(let i=0;i<4;i++){const a=i*Math.PI/2+.785,X=x+Math.cos(a)*13,Z=z+Math.sin(a)*13;b.solid=true;b.cyl(X,y+1.2,Z,1.1,.8,11,'#8d6b30',{seg:12});b.solid=false;b.sph(X,y+12.6,Z,1.2,BR,{seg:12})}b.mt=undefined;b.solid=true;w.add(b.mesh(propMat));
 const c=y+22,G=[];for(const [R,q,col] of[[19,.55,BR],[16,.42,'#c9a254'],[13,.36,'#a97a34'],[10,.3,'#d8b46a']]){const o=new B();o.solid=false;o.mt=-2;o.tor(0,0,0,R,q,col,{seg:72,tseg:10});o.tor(0,0,0,R-.9,.12,'#f0dca4',{seg:60,tseg:5});for(let i=0;i<36;i++){const a=i/36*TAU;o.box(Math.cos(a)*R,Math.sin(a)*R-.4,0,.16,.8,q*2.5,'#5d4520',{rz:a})}for(let i=0;i<3;i++){const a=i/3*TAU+R;o.em=1.6;o.sph(Math.cos(a)*R,Math.sin(a)*R,0,q*1.9,['#8fe0ff','#ffd98a','#ffb0c8'][i],{seg:12});o.em=0}const m=o.mesh(propMat);m.position.set(x,c,z);w.add(m);G.push(m)}
 const s=new B();s.solid=false;s.em=2.2;s.sph(0,0,0,3.1,'#ffdc8a',{seg:22});s.em=0;s.mt=-2;s.tor(0,0,0,4.4,.14,BR,{seg:36,tseg:6});const m=s.mesh(propMat);m.position.set(x,c,z);w.add(m);w.dial={x,y:c,z,k:1,parts:G};
 w.anim(t=>{const k=w.dial.k;G.forEach((o,i)=>{o.rotation.set(t*(.10+.05*i)*(i%2?-1:1)*k+i,t*(.07+.04*i)*k,i*.7+t*.03*k)});m.rotation.y=t*.2;m.position.y=c+Math.sin(t*.7)*.5});w.subject('dial',V(x,c,z),26,12)}
// the Meridian: the founder's airship, moored since the day it arrived
function airship(w,x,y,z,ry){const b=new B();b.solid=false;const L=96,R=11.5,seg=24,prof=[];for(let i=0;i<=26;i++){const t=i/26;prof.push([Math.max(.01,R*Math.pow(Math.sin(Math.PI*Math.pow(t,.82)),.62)),(t-.5)*L])}b.mt=0;for(let s=0;s<seg;s++)for(let i=0;i<26;i++){const a0=s/seg*TAU,a1=(s+1)/seg*TAU,p=(q,a)=>[Math.sin(a)*q[0],Math.cos(a)*q[0],q[1]];const c=i===9||i===10?'#c0522f':s%4===0?'#d9c9a4':'#e8dcc0';b.tri([p(prof[i],a0),p(prof[i],a1),p(prof[i+1],a1)],c);b.tri([p(prof[i],a0),p(prof[i+1],a1),p(prof[i+1],a0)],c)}
 for(const i of[4,8,13,18,22])b.tor(0,0,prof[i][1],prof[i][0]+.03,.09,'#8a7452',{seg:48,tseg:5});for(let i=0;i<4;i++){const a=i*Math.PI/2+.785,s=Math.sin(a),c=Math.cos(a);b.tri([[s*4,c*4,46],[s*8,c*8,33],[s*15,c*15,46]],'#c0522f');b.tri([[s*4,c*4,46],[s*15,c*15,46],[s*8,c*8,33]],'#c0522f')}
 b.mt=undefined;b.box(0,-R-5.4,-6,4.6,3.6,22,WD,{win:1});b.box(0,-R-1.8,-6,5.2,.4,23,'#4d3a28');b.sph(0,-R-3.6,-17.4,2.3,WD,{sy:.8,sz:1.3,seg:12});b.em=-2.6;for(let i=0;i<7;i++)for(const s of[-1,1])b.box(s*2.34,-R-4.2,-14+i*2.7,.06,1.3,1.4,'#ffd98a');b.em=0;for(const s of[-1,1])for(const Z of[-13,2]){b.beam([s*2,-R-1.4,Z],[s*3.4,-R+2,Z],.12,'#4d3a28',{seg:5})}
 for(const s of[-1,1]){b.beam([s*2.3,-R-3.6,5],[s*7.5,-R-2,5],.16,'#4d3a28',{seg:6});b.mt=-2;b.cyl(s*7.5,-R-2,5,1.05,.85,3.6,BR,{rx:Math.PI/2,seg:14});b.mt=undefined}
 const g=new THREE.Group();g.add(b.mesh(propMatDS));const P=[];for(const s of[-1,1]){const o=new B();o.solid=false;for(let i=0;i<3;i++){const a=i/3*TAU;o.beam([0,0,0],[Math.sin(a)*2.9,Math.cos(a)*2.9,0],.2,WD,{seg:5,r1:.08})}const m=o.mesh(propMat);m.position.set(s*7.5,-R-2,7.2);g.add(m);P.push(m)}g.position.set(x,y,z);g.rotation.order='YXZ';w.add(g);
 for(const q of[-26,0,26]){const c=Math.cos(ry),s=Math.sin(ry);w.addCollider({t:1,x:x+s*q,z:z+c*q,y0:y-R-5,y1:y+R*.8,r:R*.9})}
 w.airship={g,x,y,z,ry};w.anim(t=>{g.rotation.y=ry+Math.sin(t*.09)*.05;g.rotation.z=Math.sin(t*.3)*.014;g.position.y=y+Math.sin(t*.24)*.7;for(const p of P)p.rotation.z=t*(w.airship.run?14:.7)});w.subject('meridian',V(x,y,z),48,11)}
function bell(b,x,y,z,s,ry){b.push(x,y,z,ry,0,0,s);for(const q of[-1,1]){b.box(q*3,-1,0,.9,9.4,1,'#8a4b38');b.solid=false;b.box(q*3,7.6,0,1.3,.5,1.5,'#4d3a28');b.solid=true}b.solid=false;b.box(0,8,0,9.6,.8,1.5,'#8a4b38');b.roof(0,8.8,0,11,1.7,3.4,'#3f5f6a');b.mt=-2;b.lathe(0,1.8,0,[[0,5.2],[.6,5.1],[1.15,4.4],[1.4,2.4],[1.75,.6],[2.05,.1],[2,0]],BR,{seg:24});b.mt=undefined;b.solid=true;b.pop()}
export function* aerie(w){const r=rng(907),S=w.def.spots,y=(x,z)=>w.hf.at(x,z);w.yards=[];w.trees=[];
 const top=(x,z)=>y(x,z);
 for(let i=0;i<SKY.length;i++){const [x,h,z,R]=SKY[i];skyIsle(w,x,h,z,R,i+31,{lit:R>28});yield}yield;
 {// ways between them, strung long ago
  const b=new B(w),E=(a,c)=>{const p=SKY[a],q=SKY[c],l=hyp(q[0]-p[0],q[2]-p[2]),u=[(q[0]-p[0])/l,(q[2]-p[2])/l];return [[p[0]+u[0]*p[3]*.9,p[1]+.1,p[2]+u[1]*p[3]*.9],[q[0]-u[0]*q[3]*.9,q[1]+.1,q[2]-u[1]*q[3]*.9]]};yield;for(const [a,c] of[[0,1],[0,2],[0,4],[4,3],[0,5],[6,7],[8,9],[8,10],[3,11]]){const q=E(a,c);gangway(b,q[0],q[1],{sag:7,w:1.7});yield}yield;w.add(b.mesh(propMat))}
 yield;dial(w,-60,470,-620);yield;airship(w,S.mooring[0]+66,352,S.mooring[1]-20,.45);yield;
 {// the camp that became a clubhouse
  const [x,z]=S.camp,b=new B(w),h=top(x,z);b.box(x,h-3,z,30,8.4,14,'#e6d9bd',{win:1,ry:.3});b.roof(x,h+5.4,z,33,7,16.5,'#3f5f6a',{ry:.3});b.push(x,h,z,.3);b.solid=false;for(let i=0;i<6;i++)b.cyl(-13+i*5.2,0,9.4,.34,.3,4.4,WD,{seg:8});b.box(0,4.3,9,31,.35,4.4,'#5a7f88',{rx:.14});b.solid=true;b.cyl(11,5,-2,1.3,1.1,9,'#9a8f7c',{seg:8});b.pop();
  // a mooring mast, tents, maps on a table, a stove that is still warm
  const mx=S.mooring[0]-6,mz=S.mooring[1]+14,mh=top(mx,mz);b.solid=false;for(const [p,q] of[[-1,-1],[1,-1],[1,1],[-1,1]])b.beam([mx+p*3.6,mh-1,mz+q*3.6],[mx+p*.5,mh+48,mz+q*.5],.24,WD,{seg:5});yield;for(let i=1;i<10;i++){const k=lerp(3.6,.5,i/10),Y=mh+i*4.7;for(let j=0;j<4;j++){const a=j*Math.PI/2+.785,e=a+Math.PI/2,R=k*1.414;b.beam([mx+Math.cos(a)*R,Y,mz+Math.sin(a)*R],[mx+Math.cos(e)*R,Y+(j%2?2:0),mz+Math.sin(e)*R],.09,WD,{seg:4})}yield;}yield;b.cone(mx,mh+48,mz,1.1,2.6,BR,{seg:10});b.beam([mx,mh+49,mz],[S.mooring[0]+45,352,S.mooring[1]-61],.06,'#d8cdb4',{seg:3});yield;b.solid=true;w.addCollider({t:1,x:mx,z:mz,y0:mh,y1:mh+48,r:1.6});
  for(let i=0;i<7;i++){const a=2.4+i*.42,X=x+Math.cos(a)*34,Z=z+Math.sin(a)*30,H=top(X,Z);if(w.solids.hit(X,H+1,Z,3)||hyp(X-S.runway[0],Z-S.runway[1])<30)continue;tent(b,X,H,Z,Math.atan2(x-X,z-Z),1.35,['#e2d3ae','#b8583a','#5f8791'][i%3]);person(w,X+3.6,Z+1,H+2);yield;}yield;
  b.box(x+4,h,z+17,3.4,1,1.8,WD);b.solid=false;b.box(x+4,h+1,z+17,2.8,.03,1.4,'#f1e6c8');b.em=1;for(const q of[-1.3,1.3])b.sph(x+4+q,h+1.3,z+17,.16,'#ffcf7a',{seg:6});yield;b.em=0;b.solid=true;w.add(b.mesh(propMat));for(let i=0;i<5;i++)person(w,x+4+Math.cos(i*1.25)*2.6,z+17+Math.sin(i*1.25)*2.2,h+2,{face:[x+4,z+17]});yield;flag(w,x-15,h+13,z-5,'#c0522f',2);w.subject('clubhouse',V(x,h+5,z),24,8)}
 yield;{// bells on one island, a garden with glasshouses on another, a lookout on the crown, small shrines and lamps elsewhere
  const b=new B(w);{const [x,h,z]=SKY[6];bell(b,x,h,z,1.6,.6);bell(b,x-15,h,z+13,.9,.1);bell(b,x+14,h,z-13,.9,1.1);w.subject('bells',V(x,h+8,z),16,8);w.bells=[x,h+7,z]}yield;
  {const [x,h,z]=SKY[8];const gl=new B(),pl=new B(),g=rng(8108);gl.solid=pl.solid=false;b.solid=true;for(let i=0;i<3;i++){glasshouse(b,gl,pl,x-16+i*15,h,z-10+i*7,.4,g);yield}{const m=gl.mesh(glass(),{cast:false});m.renderOrder=3;w.add(m)}
   // beds in rings round them, each planted with one kind of flower, and clipped shrubs between
   const FL=[['#e0568f','#f2a3c4'],['#f2c12e','#ffe9a0'],['#f4f1ea','#ffffff'],['#7f63c4','#b7a4e6'],['#d8412c','#f08a5a'],['#4f79c9','#a9c4ee']];for(let i=0;i<13;i++){const a=i/13*TAU+.2,q=i%2?31:25,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;if(w.solids.hit(X,h+3.4,Z,3)||hyp(X-x-24,Z-z+22)<7)continue;b.solid=false,flowerBed(b,pl,X,h,Z,-a+Math.PI/2,FL[i%6],g);yield;}yield;b.solid=true;w.add(pl.mesh(propMatDS));
   for(let i=0;i<26;i++){const a=(i+.5)/26*TAU,q=i%2?38:21,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;if(!w.solids.hit(X,h+2,Z,1.6))w.trees.push([X,h-.05,Z,.42+r()*.2,r()*TAU,'bush']);yield;}yield;w.subject('skygarden',V(x,h+4,z),30,9);person(w,x+6,z+14,h+2);person(w,x-10,z+10,h+2);windmill(w,x+24,h,z-22,.7,{h:13,r:7,modern:false})}yield;
  {const [x,h,z]=SKY[3];b.cyl(x,h-1,z,8,6.8,24,'#d8cdb4',{seg:18});b.cyl(x,h+23,z,9,9,.8,'#8a6a4a',{seg:20});b.mt=-2;b.sph(x,h+24,z,6.4,'#4e7f86',{seg:22});b.mt=undefined;b.solid=false;b.beam([x,h+28,z],[x+5,h+38,z-7],1,BR,{seg:12,r1:.8});b.solid=true;person(w,x+7.6,z,h+25);person(w,x+12,z+9,h+2);house(b,x-20,h,z+16,.8,r,{w:9,d:7,h:4});w.subject('crown',V(x,h+18,z),30,9)}yield;
  b.solid=false;for(let i=0;i<SKY.length;i++){const [x,h,z,R]=SKY[i];for(let k=0;k<4;k++){const a=k*1.57+i,X=x+Math.cos(a)*R*.72,Z=z+Math.sin(a)*R*.72;b.cyl(X,h,Z,.16,.12,3,WD,{seg:6});b.em=1.2;b.sph(X,h+3.3,Z,.42,'#ffcf7a',{seg:8});b.em=0}yield;}yield;b.solid=true;yield;
  // a spare flying boat of the same make as the Wayfarer, on trestles
  b.push(-178,top(-178,190)+1.9,190,1.1);flyingBoat(b,{c:'#e9e2d2',c2:'#c0522f'});b.pop();b.solid=false;for(const q of[-4,4])b.box(-178+Math.sin(1.1)*q,top(-178,190)-1,190+Math.cos(1.1)*q,3.4,3,.6,WD,{ry:1.1});yield;b.solid=true;w.addCollider({t:1,x:-178,z:190,y0:295,y1:307,r:5});w.subject('sister',V(-178,305,190),16,6);w.add(b.mesh(propMat))}
 yield;// water that runs off the table and off the islands, and is mist before it reaches the sea
 for(const [a,wd] of[[2.95,17],[3.35,8],[.35,12],[4.9,10]]){let q=200;while(q<480&&y(Math.cos(a)*q,110+Math.sin(a)*q)>288)q+=3;plunge(w,Math.cos(a)*(q-2),y(Math.cos(a)*(q-6),110+Math.sin(a)*(q-6))+.3,110+Math.sin(a)*(q-2),Math.PI/2-a,wd,210);yield;}yield;
 plunge(w,-60+52,469.6,-620+48,.8,9,130);plunge(w,-620-32,429.6,-260+30,-.8,7,110);plunge(w,330+38,559.6,-840+14,1.2,6,110);
 yield;for(const [i,n,k] of[[0,7,'sakura'],[1,5,'pine'],[2,4,'sakura'],[3,5,'pine'],[5,4,'pine'],[6,5,'sakura'],[8,8,'broad'],[9,3,'pine'],[10,4,'sakura'],[11,4,'pine'],[12,3,'sakura'],[13,4,'pine']]){const [x,h,z,R]=SKY[i];for(let c=0,t=0;c<n&&t<50;t++){const a=r()*TAU,q=R*(.4+.48*r()),X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;if(w.solids.hit(X,h+3,Z,2.6)||i===0&&q<38)continue;w.trees.push([X,h,Z,.6+r()*.45,r()*TAU,k==='pine'?'pineG':k]);c++}yield;}yield;
 yield*whaleShape(w);whale(w,...S.whale,'whale');balloon(w,300,440,340,'#c0522f','#e8dcc0',1);balloon(w,-380,520,140,'#5a7f88','#ffd23f',5);
 w.skyPad=[-60+34,470.1,-620+36];
}
