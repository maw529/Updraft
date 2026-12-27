// What makes a village look lived in: worn ground, a path to the door, walls and fences, hedges and a tree or two.
// Looks only: nothing here can be bumped into, so no flight changes.
import {B} from './build.js';
import {propMat} from './gfx.js';
import {TAU,hyp,rng} from './util.js';
const KIND={marisol:{fence:'stone',c:'#b7aa92',trees:['broad','palm','broad'],ground:'rgba(176,152,110,',path:'rgba(204,188,154,.95)'},frost:{fence:'rail',c:'#5d4a3a',trees:['pine'],ground:'rgba(206,212,220,',path:'rgba(168,166,164,.9)'},mikazuki:{fence:'screen',c:'#6b5138',trees:['maple','sakura','broad'],ground:'rgba(158,140,108,',path:'rgba(186,178,160,.95)'},ixkaan:{fence:null,trees:['jungle'],ground:'rgba(196,176,134,',path:null}};
export function* yards(w){const Y=w.yards,K=KIND[w.id];if(!Y?.length||!K)return;const b=new B();b.solid=false;const T=w.trees||(w.trees=[]),at=(x,z)=>w.hf.at(x,z);
 for(const [i,q] of Y.entries()){const r=rng(((q.x*13+q.z*7)|0)*31+i),c=Math.cos(q.ry),s=Math.sin(q.ry),P=(x,z)=>[q.x+x*c+z*s,q.z-x*s+z*c],hx=q.w/2+3+r()*2.5,f=q.d/2+4+r()*2,k=q.d/2+4+r()*4.5;
  const clear=(x,z,m=1.5)=>w.roadDist(x,z)>5.4+m&&Y.every(o=>o===q||hyp(o.x-x,o.z-z)>Math.max(o.w,o.d)*.62+m)&&at(x,z)>2.6&&!w.pads.some(p=>hyp(p.x-x,p.z-z)<(p.r||10)+8);
  // corners of the plot, with a gate in front of the door
  const side=[[[-hx,f],[-1.3,f]],[[1.3,f],[hx,f]],[[hx,f],[hx,-k]],[[hx,-k],[-hx,-k]],[[-hx,-k],[-hx,f]]],style=r();
  for(const [a,e] of side){const L=hyp(e[0]-a[0],e[1]-a[1]),n=Math.max(1,Math.round(L/2.2));const hedge=K.fence&&style<.45;for(let j=0;j<n;j++){const t0=j/n,t1=(j+1)/n,A=P(a[0]+(e[0]-a[0])*t0,a[1]+(e[1]-a[1])*t0),E=P(a[0]+(e[0]-a[0])*t1,a[1]+(e[1]-a[1])*t1),mx=(A[0]+E[0])/2,mz=(A[1]+E[1])/2;if(!clear(mx,mz))continue;const ya=at(...A),ye=at(...E),l=L/n,ry=Math.atan2(-(E[1]-A[1]),E[0]-A[0]);
    if(Math.abs(ya-ye)>1.4)continue;if(hedge){T.push([mx+(r()-.5)*.4,(ya+ye)/2-.15,mz+(r()-.5)*.4,.62+r()*.3,r()*TAU,w.def.snow?'pine':'bush']);if(w.def.snow)T[T.length-1][3]=.16+r()*.05;continue}
    if(!K.fence||style>.86)continue;const lean=Math.atan2(ye-ya,l),m=(ya+ye)/2;b.push(mx,m,mz,ry,0,lean);
    if(K.fence==='stone'){b.mt=7;b.box(0,-.7,0,l+.12,1.45+r()*.10,.38,K.c);b.box(0,.74,0,l+.14,.12,.48,'#a3967f')}
    else if(K.fence==='rail'){b.mt=9;for(const h of[.42,.86])b.box(0,h,0,l,.12,.06,K.c);b.box(-l/2,-.5,0,.14,1.65,.14,'#4c3b2d')}
    else{b.mt=9;b.box(0,-.2,0,l,1.5,.05,K.c);b.box(-l/2,-.5,0,.16,2,.16,'#3b2b20');b.mt=14;b.box(0,1.32,0,l+.1,.10,.34,'#3b4a52')}
    b.pop()}}
  // trees and shrubs, away from walls and roads
  const nT=r()<.8?1+(r()<.35):0;for(let j=0;j<nT;j++){const sx=r()<.5?-1:1,p=P(sx*(hx-.6-r()*.8),-k+1.2+r()*(k+f-3)*.6);if(clear(...p,2.4))T.push([p[0],at(...p),p[1],(K.trees[0]==='jungle'?.34:.42)+r()*.22,r()*TAU,K.trees[(r()*K.trees.length)|0]])}
  if(!w.def.snow)for(let j=0;j<5;j++){const sx=r()<.5?-1:1,p=P(sx*(q.w/2+.9),(r()-.5)*q.d);if(clear(...p,0))T.push([p[0],at(...p)-.1,p[1],.30+r()*.22,r()*TAU,'bush'])}
  // a few things left outside
  if(K.fence){const p=P(-q.w/2-.8,-q.d*.1),y=at(...p);b.push(p[0],y,p[1],q.ry);b.mt=9;const v=r();if(v<.3)for(let a=0;a<3;a++)for(let e=0;e<5-a;e++)b.cyl(-.0,.02+a*.24,-1+e*.27+a*.135,.13,.13,1.0,'#7a5a3c',{rz:Math.PI/2,seg:8});else if(v<.5){b.cyl(0,-.1,.4,.34,.34,1.05,'#5f4a36',{seg:14});b.mt=-2;for(const h of[.2,.7])b.tor(0,h,.4,.35,.025,'#3b3f43',{rx:Math.PI/2,seg:18,tseg:5})}else if(v<.65){b.box(0,.42,0,.42,.07,1.7,'#7a5a3c');for(const e of[-.7,.7])b.box(0,-.2,e,.36,.62,.08,'#5f4a36')}b.pop()}yield}yield;
 if(b.P.length)w.add(b.mesh(propMat))}
// bare earth around each house and the path to its door, painted into the ground
export function paintYards(w,g){const Y=w.yards,K=KIND[w.id];if(!Y?.length||!K)return;Y.forEach((q,i)=>{const R=Math.max(q.w,q.d)*.5+5.5+(i%3);g.save();g.translate(q.x,q.z);g.rotate(-q.ry);const v=g.createRadialGradient(0,1.5,R*.35,0,1.5,R);v.addColorStop(0,K.ground+'.62)');v.addColorStop(.6,K.ground+'.34)');v.addColorStop(1,K.ground+'0)');g.fillStyle=v;g.scale(1.1,1);g.beginPath();g.arc(0,1.5,R,0,TAU);g.fill();if(K.path){g.strokeStyle=K.path;g.lineWidth=1.9;g.beginPath();g.moveTo(0,q.d/2);g.quadraticCurveTo((i%3-1)*2,q.d/2+4,(i%3-1)*1.2,q.d/2+8.5);g.stroke()}g.restore()})}
