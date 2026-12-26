// Stunts: recognises what the pilot just did, strings it into a combo and keeps the score. No rendering here.
import {clamp,hyp,TAU} from './util.js';
import {AQ} from './aqueduct.js';
const arches=AQ.x.slice(0,-1).map((x,i)=>({n:'Aqueduct arch',x:x+AQ.w/2,y:40,z:AQ.z,h:0,w:15,t:19,b:30}));
// openings worth threading: centre, heading of the way through, half width, room above and below the centre
export const GATES={
 marisol:w=>[...arches,{n:'Sea arch',x:-1560,y:17,z:-60,h:w.archH??0,w:17,t:16,b:15,big:1}],
 frost:()=>[[1640,560],[1500,1420]].map(([x,z])=>({n:'Under the oil rig',x,y:12,z,h:0,w:14,t:12,b:11,big:1})),mikazuki:()=>[{n:'The great gate',x:60,y:10,z:-260,h:0,w:10.5,t:8,b:9,big:1}],
 nation:w=>{const s=w.def.spots,y=w.hf.at(s.stl[0]+48,s.stl[1]);return [{n:'Under the red bridge',x:s.sf[0]-62,y:14,z:s.sf[1]-212,h:90,w:92,t:14,b:13,big:1},{n:'The great steel arch',x:s.stl[0]+48,y:y+24,z:s.stl[1],h:90,w:18,t:20,b:22,big:1}]},
 ixkaan:w=>[{n:'The stone ring',x:w.hoop[0],y:w.hoop[1],z:w.hoop[2],h:-w.hoop[3]*180/Math.PI,w:6.4,t:6.4,b:6.4,big:2}]};
const TUN={mikazuki:'Through the glowing cave',ixkaan:'The whole sunken river'};
export const GOALS=[4000,12000,25000],SHOW=[6000,18000,40000],MAXX=12;
export const medal=(s,G=GOALS)=>G.filter(g=>s>=g).length;
export class Tricks{
 constructor(w,v,o={}){this.w=w;this.v=v;this.ev=[];this.total=0;this.best=0;this.move(w);this.n=0;this.reset();this.hold=o.hold||5}
 move(w){this.w=w;this.q=null;this.gates=(GATES[w.id]?.(w)||[]).map(g=>({...g,s:Math.sin(g.h*Math.PI/180),c:-Math.cos(g.h*Math.PI/180)}))}
 reset(){this.pts=0;this.x=0;this.n=0;this.left=0;this.seen={};this.rl=this.lp=0;this.lpU=this.lpD=0;this.inv=this.kn=this.low=this.skim=this.cany=0;this.rT=this.lT=0;this.tun=null;this.nm=null;this.cool=0}
 emit(t,d={}){this.ev.push({t,...d})}
 add(k,n,p,step=1){const s=this.seen[k]=(this.seen[k]||0)+1,q=Math.max(10,Math.round(p*[1,.7,.5,.35][Math.min(3,s-1)]/10)*10);this.pts+=q;this.x=Math.min(MAXX,this.x+step);this.n++;this.left=this.hold;this.last={n,p:q,t:0};this.emit('trick',{k,n,p:q,x:this.mult})}
 get mult(){return Math.max(1,Math.floor(this.x))} get score(){return Math.round(this.pts*this.mult)}
 bank(){if(!this.n)return;const s=this.score,n=this.n;this.total+=s;const rec=s>this.best;if(rec)this.best=s;this.emit('bank',{s,n,x:this.mult,rec});this.reset()}
 lose(){if(this.n)this.emit('lost',{s:this.score,n:this.n});this.reset()}
 step(dt){const v=this.v,w=this.w,p=v.p,q=this.q||{x:p.x,y:p.y,z:p.z};
  if(v.crashed){if(!this.dead)this.lose();this.dead=1;this.q=null;return}this.dead=0;if(this.last)this.last.t+=dt;
  if(v.grounded){this.gT=(this.gT||0)+dt;if(this.gT>.6)this.bank();this.q=null;return}this.gT=0;
  const up=v.u?.y??Math.cos(v.bank||0),fy=v.f?.y??0,sp=v.speed,slow=v.kind==='stunt'?26:v.kind==='gyro'||v.kind==='plane'?20:9;
  if(v.kind==='stunt'){
   // rolls and loops are added up from the turning itself, so any entry and any exit counts
   const r=v.dR/dt,l=v.dP/dt;if(Math.abs(r)>1.1&&(r>0)===(this.rl>=0||Math.abs(this.rl)<.2)){this.rl+=v.dR;this.rT=0}else if((this.rT+=dt)>.35)this.rl=0;
   if(Math.abs(this.rl)>=TAU*.95){this.rl-=Math.sign(this.rl)*TAU;this.add('roll','Barrel roll',150)}
   if(Math.abs(l)>.32&&(l>0)===(this.lp>=0||Math.abs(this.lp)<.2)){if(Math.abs(this.lp)<.05)this.lpU=this.lpD=0;this.lp+=v.dP;this.lT=0;this.lpU=Math.max(this.lpU,fy);this.lpD=Math.min(this.lpD,fy)}else if((this.lT+=dt)>.4)this.lp=0;
   if(Math.abs(this.lp)>=TAU*.94){const out=this.lp<0,ok=this.lpU>.8&&this.lpD<-.6;this.lp=0;if(ok)out?this.add('oloop','Outside loop',600):this.add('loop','Loop',300)}
   if(up<-.8&&Math.abs(fy)<.4){if((this.inv+=dt)>1.4){this.inv-=1.4;this.add('inv','Upside down',150,.5)}}else this.inv=0;
   if(Math.abs(up)<.2&&Math.abs(fy)<.4&&Math.abs(r)<.9){if((this.kn+=dt)>1.2){this.kn-=1.2;this.add('knife','Knife edge',200,.5)}}else this.kn=0}
  // low flying, over land and over water
  const G=w.ground(p.x,p.z,p.y),a=p.y-(v.off||0)-G.y,inT=!!G.tunnel;if(sp>slow&&!inT&&a<(G.water?3.6:6)&&!G.runway&&a>-1){if(G.water){this.low=0;if((this.skim+=dt)>1.2){this.skim-=1.2;this.add('skim','Wave skimming',120,.5)}}else{this.skim=0;if((this.low+=dt)>1.2){this.low-=1.2;this.add('low','Hedge hopping',120,.5)}}}else{this.low=Math.max(0,this.low-dt*2);this.skim=Math.max(0,this.skim-dt*2)}
  // walls of rock on both sides
  if(!inT&&sp>slow&&(this.cT=(this.cT||0)+dt)>.1){this.cT=0;const h=v.h,cx=Math.cos(h),cz=Math.sin(h),wall=s=>{for(const d of[16,28,42])if(w.hf.at(p.x+cx*d*s,p.z+cz*d*s)>p.y+4)return true;return false};if(wall(1)&&wall(-1)){if((this.cany+=.1)>1.6){this.cany-=1.6;this.add('can','Canyon run',150,.5)}}else this.cany=Math.max(0,this.cany-.2)}
  // a whisker away from something solid; counted once it is behind you
  this.cool-=dt;if(sp>slow){const h=inT?null:w.solids.hit(p.x,p.y,p.z,5.2);if(h){this.nm=Math.max(this.nm||0,h.d);this.nT=0}else if(this.nm!==null&&(this.nT=(this.nT||0)+dt)>.12){if(this.cool<0){this.add('near',this.nm>2.6?'Paint scraper':'Near miss',this.nm>2.6?300:180);this.cool=1.2}this.nm=null}}else this.nm=null;
  for(const g of this.gates){const A=(q.x-g.x)*g.s+(q.z-g.z)*g.c,B=(p.x-g.x)*g.s+(p.z-g.z)*g.c;if(A*B<=0&&A!==B&&Math.abs(A)<12){const t=A/(A-B),x=q.x+(p.x-q.x)*t-g.x,y=q.y+(p.y-q.y)*t-g.y,z=q.z+(p.z-q.z)*t-g.z,s=x*-g.c+z*g.s;if(Math.abs(s)<g.w&&y<g.t&&y>-g.b){this.nm=null;this.cool=1;this.add('g:'+g.n,up<-.3?g.n+', upside down':g.n,(g.big===2?900:g.big?500:350)*(up<-.3?2:1))}}}
  if(TUN[w.id]){const T=w.tunInfo?.(p),n=w.def.tunnel.pts.length-1;if(T){const f=T.c[3]/n;if(!this.tun)this.tun={a:f};this.tun.b=f}else if(this.tun){if(Math.abs(this.tun.b-this.tun.a)>.68)this.add('tun',TUN[w.id],1200,2);this.tun=null}}
  this.q={x:p.x,y:p.y,z:p.z};
  if(this.n){const keep=this.low>.2||this.skim>.2||this.inv>.2||this.cany>.3||this.tun||Math.abs(this.lp)>1;this.left-=dt*(keep?.25:1);if(this.left<=0)this.bank()}}
}
