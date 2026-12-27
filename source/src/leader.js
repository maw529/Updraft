// Somebody to fly with: a rival's plane that follows a line through the sky, either showing the way or racing you to the end of it.
import {clamp,lerp,damp,hyp,wrapPi} from './util.js';
const G=9.81;
const cr=(a,b,c,d,t)=>{const u=t*t,v=u*t;return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*u+(3*b-a-3*c+d)*v)};
export class Leader{
 constructor(w,m,o){this.w=w;this.m=m;this.o=o;this.who=o.who;this.mode=o.mode||'follow';this.near=o.near||130;this.v0=o.v||46;const P=o.path,L=this.line=[],n=14;
  for(let i=0;i<P.length-1;i++)for(let k=0;k<n;k++){const t=k/n,a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)];L.push([0,1,2].map(q=>cr(a[q],b[q],c[q],d[q],t)))}
  L.push(P[P.length-1].slice());
  // never through a hillside, whatever the line says; inside a cave the line is right as it is
  for(const p of L)if(!w.inTunnel?.({x:p[0],y:p[1],z:p[2]}))p[1]=Math.max(p[1],Math.max(0,w.hf.at(p[0],p[2]))+(o.agl||16));
  for(let k=0;k<3;k++)for(let i=1;i<L.length-1;i++)L[i][1]=Math.max(L[i][1],(L[i-1][1]+L[i+1][1])/2);
  // somebody who shows the way climbs early and gently, so that a pilot who only watches them clears the hill too
  if(this.mode==='follow'){const K=.27,D=(a,b)=>Math.hypot(L[a][0]-L[b][0],L[a][2]-L[b][2])*K;for(let i=1;i<L.length;i++)L[i][1]=Math.max(L[i][1],L[i-1][1]-D(i,i-1));for(let i=L.length-2;i>=0;i--)L[i][1]=Math.max(L[i][1],L[i+1][1]-D(i,i+1))}
  this.S=[0];for(let i=1;i<L.length;i++)this.S.push(this.S[i-1]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1],L[i][2]-L[i-1][2]));this.len=this.S[this.S.length-1];
  this.s=o.ahead??60;this.va=this.v0;this.t=0;this.with=0;this.all=0;this.d=0;this.side=1;this.done=false;this.lead=0;this.kind='stunt';this.p={x:0,y:0,z:0};this.v={x:0,y:0,z:0};this.h=0;this.pitch=0;this.bank=0;this.thr=.9;this.grounded=false;this.crashed=false;this.rolling=0;this.pose(0)}
 get speed(){return this.va}
 at(s){const S=this.S,L=this.line;s=clamp(s,0,this.len-.01);let a=0,b=S.length-1;while(b-a>1){const c=(a+b)>>1;if(S[c]<=s)a=c;else b=c}const t=(s-S[a])/(S[b]-S[a]||1);return [0,1,2].map(q=>lerp(L[a][q],L[b][q],t))}
 pose(dt){const a=this.at(this.s),b=this.at(this.s+9),c=this.at(this.s+30),dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],h=hyp(dx,dz)>.2?Math.atan2(dx,-dz):this.h,h2=hyp(c[0]-b[0],c[2]-b[2])>.2?Math.atan2(c[0]-b[0],-(c[2]-b[2])):h;
  if(dt>0){this.v.x=(a[0]-this.p.x)/dt;this.v.y=(a[1]-this.p.y)/dt;this.v.z=(a[2]-this.p.z)/dt;const w=wrapPi(h2-h)/(24/this.va);this.bank=damp(this.bank,clamp(Math.atan(this.va*w/G),-1.2,1.2),2.6,dt);this.h+=wrapPi(h-this.h)*(1-Math.exp(-7*dt));this.pitch=damp(this.pitch,Math.atan2(dy,hyp(dx,dz)),5,dt)}else{this.h=h;this.pitch=Math.atan2(dy,hyp(dx,dz))}
  this.p.x=a[0];this.p.y=a[1];this.p.z=a[2]}
 // how far along the line the player is
 along(p){let b=1e9,q=this.ps||0;const a=Math.max(0,q-160),e=q+320;for(let i=0;i<this.S.length;i++){if(this.S[i]<a||this.S[i]>e)continue;const l=this.line[i],d=Math.hypot(l[0]-p.x,l[1]-p.y,l[2]-p.z);if(d<b){b=d;q=this.S[i]}}return this.ps=q}
 step(dt){const v=this.m.v,m=this.m;this.t+=dt;this.d=Math.hypot(v.p.x-this.p.x,v.p.y-this.p.y,v.p.z-this.p.z);const a=this.along(v.p),gap=this.s-a;let t=this.v0;
  if(this.done){this.va=damp(this.va,this.v0,1,dt);return}
  if(this.mode==='follow'){t*=gap>this.near*1.6?.62:gap<25?1.18:1;if(this.t>4){this.all+=dt;if(this.d<this.near)this.with+=dt}}
  else t*=clamp(1-gap/2600,.93,1.07);
  this.va=damp(this.va,t,.8,dt);this.s+=this.va*dt;this.pose(dt);
  const now=gap>0?1:-1;if(this.mode==='beat'&&Math.abs(gap)>14&&now!==this.lead){if(this.lead)m.emit('leadswap',{up:now<0});this.lead=now}
  if(this.s>=this.len-1){this.done=true;m.emit('leadend');if(this.mode==='follow'&&!m.land&&m.state==='play')m.finish();else if(this.mode==='beat'&&m.state==='play'){this.won=true;m.emit('leadwon')}}}
 get share(){return this.all?clamp(this.with/this.all):0}
}
