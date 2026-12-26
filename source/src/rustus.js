// Rustus Rex, a wind-up tin toy as tall as a barn: pressed plates, painted scales, rolled edges, and a big brass key.
import * as THREE from 'three';
import {B} from './build.js';
import {propMat} from './gfx.js';
import {surf,put,table,vno} from './body.js';
import {TAU,clamp,lerp,ss} from './util.js';
const DEG=Math.PI/180,TIN=-1,METAL=-2,DULL=-3,lin=h=>new THREE.Color(h).toArray(),mul=(c,k)=>c.map(v=>v*k),mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const GREEN=lin('#2f8f57'),DARK=lin('#1d5c3b'),CREAM=lin('#e6d6a2'),BARE=lin('#8c8f8a'),ORANGE='#e2662f',BRASS='#d9a93c',STEEL='#b9c0c6',BONE='#f4ecd8';
// paint that has seen some weather: a mottled print, rubbed through to the tin where plates meet
const worn=(c,x,y,edge)=>{const n=vno(x*1.7,y*1.7)*.6+vno(x*5.1,y*5.1)*.4;return mix(mul(c,.92+.12*n),BARE,clamp(edge)*ss(-.6,.35,n)*.85)};
const near=(v,list,w)=>list.reduce((m,q)=>Math.max(m,1-Math.min(1,Math.abs(v-q)/w)),0);
// a shell round a bent spine in the plane x=0; rows are [t, y, z, half width, half depth, lean of the ring in degrees]
function trunk(b,rows,seams,col,{nu=56,nv=72,n=2.2}={}){const T=table(rows);put(b,TIN,'#ffffff',surf((u,v)=>{const [y,z,w,d,th=0]=T(v),tz=Math.sin(th*DEG),ty=-Math.cos(th*DEG),a=u*TAU,c=Math.cos(a),s=Math.sin(a),k=1/Math.pow(Math.pow(Math.abs(c),n)+Math.pow(Math.abs(s),n),1/n),g=1-.022*near(v,seams,.006);return [c*k*w*g,y-tz*s*k*d*g,z+ty*s*k*d*g]},nu,nv,{col:(u,v,p)=>col(Math.sin(u*TAU),v,p)}))}
const rivets=(b,pts,r=.2)=>{b.mt=METAL;for(const p of pts)b.sph(...p,r,STEEL,{seg:8});b.mt=undefined};
export function rexModel(sea){
 const g=new THREE.Group(),b=new B();b.solid=false;
 // neck, barrel of a body and tail in one sweep
 const rows=[[0,20.0,-2.0,2.7,2.9,8],[.12,17.4,-1.4,3.7,3.9,8],[.28,13.8,-.2,5.7,5.7,10],[.44,10.3,1.0,6.5,6.3,26],[.58,8.1,4.0,5.6,5.3,47],[.70,6.6,8.4,3.7,3.7,68],[.82,5.7,13.6,2.2,2.2,84],[.92,6.0,18.2,1.15,1.2,96],[1,7.6,22.6,.02,.02,108]],S=[.14,.33,.52,.66,.77,.87];
 // the pale belly is a printed panel with a rubbed edge; the back carries darker bands
 trunk(b,rows,S,(s,v,p)=>{const q=ss(.52,.60,s)*(1-ss(.50,.58,v)),band=ss(-.2,-.5,s)*(.5+.5*Math.sin(v*46))*.55,line=Math.exp(-(((s-.56)/.035)**2))*(1-ss(.50,.58,v));let c=mix(mix(GREEN,DARK,band),mul(CREAM,1-.13*ss(.6,1,Math.sin(v*90))),q);c=mix(c,mul(DARK,.7),line*.8);return worn(c,p[0]+p[2]*.6,p[1],Math.max(near(v,S,.012),line*.4))});
 const T=table(rows),at=(v,a,o=.05)=>{const [y,z,w,d,th]=T(v),c=Math.cos(a),s=Math.sin(a);return [c*(w+o),y-Math.sin(th*DEG)*s*(d+o),z-Math.cos(th*DEG)*s*(d+o)]};
 for(const v of S)rivets(b,Array.from({length:v>.7?10:18},(_,i,A)=>at(v+.016,(i+.5)/(v>.7?10:18)*TAU)),v>.7?.13:.2);
 // tin fins down the back, tallest between the shoulders
 for(let i=0;i<11;i++){const v=.07+i*.078,p=at(v,-Math.PI/2,-.2),q=at(v+.03,-Math.PI/2,-.2),h=lerp(1.2,3.0,Math.sin(Math.min(1,(i+1)/6)*Math.PI/2))*(1-.72*ss(4,10,i)),w=h*.62,ang=Math.atan2(q[1]-p[1],q[2]-p[2]);b.push(0,p[1],p[2],0,-ang,0);put(b,TIN,ORANGE,surf((u,t)=>{const a=u*TAU,k=Math.pow(1-t,.75),x=Math.sin(a)*.16*(1-t*.6),z=Math.cos(a)*w*k;return [x,t*h,z+t*h*.35]},14,10,{}));b.pop()}
 // the bush the key turns in, and a hip screw on each side
 b.mt=METAL;b.push(0,12.6,7.0,0,Math.PI/2-.18);b.lathe(0,-.6,0,[[2.1,0],[2.1,.55],[1.7,.9],[1.1,1.0],[1.1,1.5],[0,1.5]],STEEL,{seg:28});b.pop();b.mt=undefined;
 // a winding meter on the chest, like the dial of an old clock
 b.push(0,14.6,-6.02,0,-Math.PI/2+.20);b.mt=METAL;b.lathe(0,0,0,[[1.55,-.2],[1.6,.12],[1.42,.22],[1.34,.10]],BRASS,{seg:34});b.mt=DULL;b.lathe(0,0,0,[[1.36,.08],[0,.1]],BONE,{seg:30});for(let i=0;i<12;i++){const a=i/12*TAU;b.box(Math.sin(a)*1.1,.1,Math.cos(a)*1.1,.09,.03,i%3?.18:.34,'#2a2622',{ry:a})}b.mt=TIN;b.box(.28,.13,-.36,.13,.04,1.0,'#b3261e',{ry:-.66});b.mt=METAL;b.sph(0,.14,0,.16,BRASS,{seg:10});b.pop();b.mt=undefined;
 g.add(b.mesh(propMat));
 // ---- head
 const hd=new THREE.Group();hd.position.set(0,18.5,-2.6);const h=new B();h.solid=false;
 const loft=(q,rows,n,col,{flat=null}={})=>{const L=table(rows);put(q,TIN,'#ffffff',surf((u,v)=>{const [z,y,w,up,lo]=L(v),a=u*TAU,c=Math.cos(a),s=Math.sin(a),k=1/Math.pow(Math.pow(Math.abs(c),n)+Math.pow(Math.abs(s),n),1/n);let Y=y+s*k*(s>0?up:lo);if(flat)Y=flat(Y,z);return [c*k*w,Y,z]},44,44,{col}))};
 loft(h,[[0,3.0,1.6,.01,.01,.01],[.06,2.6,1.7,2.2,1.9,1.9],[.2,1.2,2.1,3.7,3.0,2.8],[.38,-1.4,2.4,4.1,3.3,2.7],[.55,-3.9,2.1,3.6,2.7,2.1],[.70,-6.1,1.6,3.05,1.9,1.55],[.85,-8.3,1.45,2.85,1.75,1.4],[.95,-9.8,1.45,2.35,1.45,1.3],[.985,-10.4,1.45,1.3,.85,.9],[1,-10.55,1.45,.01,.01,.01]],2.5,(u,v,p)=>{const top=ss(.5,3.4,p[1]),e=Math.max(near(v,[.46,.78],.014),p[2]<-2.6?ss(.42,.22,p[1]):0);return worn(mix(GREEN,DARK,.45*top*(.5+.5*Math.sin(p[2]*2.6))*ss(-7.5,-5,p[2])),p[0]*1.4,p[2],e)},{flat:(Y,z)=>z<-2.4?Math.max(Y,lerp(-.6,.18,ss(-2.4,-4,z))):Y});
 rivets(h,[.46].flatMap(()=>Array.from({length:9},(_,i)=>{const a=(i/8)*Math.PI;return [Math.cos(a)*4.02,2.2+Math.sin(a)*3.0,-2.55]})),.16);
 // teeth: blunt and a bit crooked, he could not hurt a loaf of bread
 h.mt=TIN;const lip=table([[0,3.45],[.5,2.86],[.85,2.5],[1,1.6]]);for(let i=0;i<7;i++)for(const s of[-1,1]){const t=i/6,z=-4.2-t*5.4;h.sph(s*(lip(t)[0]-.32),.02-.10*(i%2),z,.36,BONE,{sy:1.55,sx:.7,sz:.95,seg:10,rz:s*.12*(i%3-1)})}for(const x of[-.55,.55])h.sph(x,.0,-9.75,.36,BONE,{sy:1.5,sz:.7,seg:10});
 // eyes: big, painted, with tin lids that hang low at the outside, so that he always looks a little sorry
 for(const s of[-1,1]){h.push(s*2.25,4.55,-3.1,-s*.30,.05);h.mt=TIN;h.sph(0,0,0,1.62,'#fbf7ea',{seg:26});h.sph(0,-.22,-.92,.92,'#c9781a',{sz:.84,seg:22});h.sph(0,-.24,-1.20,.62,'#0d0c0c',{sz:.86,seg:20});h.sph(-.22,.04,-1.66,.14,'#ffffff',{seg:8});h.push(0,0,0,0,.34,-s*.34);put(h,TIN,'#ffffff',surf((u,v)=>{const a=u*TAU,t=v*1.30,r=1.76;return [Math.sin(t)*Math.cos(a)*r,Math.cos(t)*r,Math.sin(t)*Math.sin(a)*r]},28,12,{out:[0,-1,0],col:(u,v)=>v>.93?mul(BARE,.8):mul(GREEN,.88)}));h.pop();h.pop();
  h.mt=DULL;h.sph(s*1.05,2.95,-9.35,.42,'#14100d',{sy:.6,sz:.7,seg:12,rz:-s*.3});h.mt=METAL;h.push(s*3.85,1.5,.6,0,0,-s*Math.PI/2);h.lathe(0,0,0,[[.9,0],[.9,.28],[.6,.42],[0,.42]],STEEL,{seg:20});h.pop();h.mt=undefined}
 // the crown is a paper-thin brass band with five points, worn at a slant
 h.push(.35,5.35,-.35,0,-.10,-.16);const CR=2.35;put(h,METAL,BRASS,surf((u,v)=>{const a=u*TAU,k=v<.5?v*2:2-v*2,o=v<.5?.07:-.07,pt=Math.pow(Math.abs(Math.cos(a*2.5)),1.6),r=CR+o+k*.35;return [Math.sin(a)*r,-.5+k*(1.35+1.75*pt),-Math.cos(a)*r]},100,14,{out:[0,0,0]}));h.mt=METAL;h.tor(0,-.42,0,CR+.05,.17,BRASS,{rx:Math.PI/2,seg:44,tseg:10});for(let i=0;i<5;i++){const a=i/5*TAU,r=CR+.36;h.mt=METAL;h.sph(Math.sin(a)*r,2.72,-Math.cos(a)*r,.30,BRASS,{seg:12});h.mt=TIN;h.sph(Math.sin(a)*(CR+.18),.42,-Math.cos(a)*(CR+.18),.34,i%2?'#2d63c8':'#c9302c',{seg:12})}h.pop();h.mt=undefined;hd.add(h.mesh(propMat));
 // ---- lower jaw, on a pin
 const jw=new THREE.Group();jw.position.set(0,1,-2.6);const j=new B();j.solid=false;
 loft(j,[[0,.9,-1.2,.01,.01,.01],[.08,.5,-1.25,2.5,.75,.8],[.4,-2.6,-1.35,2.75,.65,1.05],[.8,-5.8,-1.3,2.45,.60,.95],[.95,-7.0,-1.25,1.9,.5,.8],[.985,-7.45,-1.2,1.1,.3,.5],[1,-7.6,-1.2,.01,.01,.01]],2.6,(u,v,p)=>worn(p[1]>-.98?lin('#7d2018'):mix(GREEN,CREAM,ss(-1.5,-2.2,p[1])*.85),p[0],p[2],near(p[1],[-.95],.10)));
 put(j,DULL,'#c4584a',surf((u,v)=>{const a=u*TAU,z=-.5-v*5.4,w=1.35*Math.sqrt(Math.max(0,1-Math.pow(v,6)));return [Math.cos(a)*w,-.62+Math.sin(a)*.16+.22*Math.sin(v*3)-.10*Math.exp(-((Math.cos(a)*w/.3)**2))*(Math.sin(a)>0?1:0),z]},22,14,{}));
 j.mt=TIN;for(let i=0;i<6;i++)for(const s of[-1,1]){const t=i/5;j.sph(s*(2.42-.75*t*t),-.55-.08*(i%2),-1.9-t*4.9,.31,BONE,{sy:1.5,sx:.7,seg:10})}j.mt=undefined;jw.add(j.mesh(propMat));hd.add(jw);g.add(hd);
 // ---- legs: a pressed thigh, a shin with a pin through the ankle, a flat foot that keeps him upright
 const legs=[-1,1].map(s=>{const o=new THREE.Group();o.position.set(s*4.4,8.5,2);const l=new B();l.solid=false;
  trunk(l,[[0,3.6,.4,.01,.01],[.06,3.2,.2,1.5,2.2],[.25,1.2,0,2.35,3.4],[.5,-1.8,-.1,2.05,2.7],[.72,-4.4,.3,1.35,1.65],[.88,-6.4,.35,1.15,1.35],[1,-7.6,0,1.4,1.6]],[.60],(q,v,p)=>worn(mix(GREEN,DARK,.35*(.5+.5*Math.sin(v*34))*ss(.3,-.5,q)),p[1]+s*7,p[2],near(v,[.6],.016)),{nu:30,nv:36});
  put(l,TIN,'#ffffff',surf((u,v)=>{const a=u*TAU,q=v*Math.PI/2,k=1/Math.pow(Math.pow(Math.abs(Math.cos(a)),3)+Math.pow(Math.abs(Math.sin(a)),3),1/3),r=Math.pow(Math.sin(q),.45);return [Math.cos(a)*k*2.0*r,-8.6+1.75*Math.pow(Math.max(0,Math.cos(q)),.55),-1.5+Math.sin(a)*k*3.1*r]},34,14,{col:(u,v,p)=>worn(mul(DARK,1.05),p[0]+s*4,p[2],ss(-8.2,-8.55,p[1]))}));
  l.mt=TIN;for(let i=-1;i<=1;i++)l.sph(i*1.18,-8.05,-4.45,.50,BONE,{sz:1.5,sy:.85,seg:12});l.mt=METAL;l.push(s*2.15,.6,0,0,0,-s*Math.PI/2);l.lathe(0,0,0,[[1.1,-.2],[1.1,.35],[.8,.55],[0,.6]],STEEL,{seg:24});l.box(0,.55,0,1.5,.10,.24,'#4a4e52');l.pop();l.cyl(0,-7.25-1.65,.05,.34,.34,3.3,STEEL,{rz:Math.PI/2,seg:12});l.mt=undefined;o.add(l.mesh(propMat));g.add(o);return o});
 // ---- the famous little arms
 const arms=[-1,1].map(s=>{const o=new THREE.Group();o.position.set(s*4.75,14,-3.9);const l=new B();l.solid=false;const seg=(p,q,r0,r1)=>{l.mt=TIN;l.beam(p,q,r0,'#2f8f57',{r1,seg:14})};seg([0,0,0],[s*.25,-1.5,-1.0],.82,.60);seg([s*.25,-1.5,-1.0],[0,-1.3,-2.7],.56,.46);l.sph(s*.25,-1.5,-1.0,.62,'#2f8f57',{seg:14});l.sph(0,-1.3,-2.8,.66,'#1d5c3b',{seg:14});for(const x of[-.3,.3])l.sph(x,-1.45,-3.4,.20,BONE,{sz:1.9,seg:9});l.mt=METAL;l.push(s*.72,0,0,0,0,-s*Math.PI/2);l.lathe(0,0,0,[[.62,-.1],[.62,.16],[.4,.3],[0,.32]],STEEL,{seg:18});l.pop();l.mt=undefined;o.add(l.mesh(propMat));g.add(o);return o});
 // ---- the key
 const key=new THREE.Group();key.position.set(0,12.9,8.4);key.rotation.order='YXZ';const k=new B();k.solid=false;k.mt=METAL;k.cyl(0,-1.7,1.6,.52,.52,3.6,BRASS,{rx:Math.PI/2,seg:16});k.tor(0,.1,.5,.62,.16,BRASS,{seg:20});k.tor(0,.1,1.1,.62,.16,BRASS,{seg:20});for(const s of[-1,1]){k.tor(s*2.05,.1,4.2,1.55,.42,BRASS,{seg:34,tseg:12})}k.sph(0,.1,4.0,.95,BRASS,{sz:.75,seg:16});key.add(k.mesh(propMat));g.add(key);
 // at sea he wears a swimming ring
 if(sea){const t=new B();t.solid=false;t.mt=TIN;const N=12;for(let i=0;i<N;i++)t.tor(0,9,1,8.6,2.1,i%2?'#d8452e':'#f1ead8',{rx:Math.PI/2,rz:i/N*TAU,arc:TAU/N+.002,seg:8,tseg:18});g.add(t.mesh(propMat));g.position.y=-6}
 g.userData={hd,jw,legs,arms,key};g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
