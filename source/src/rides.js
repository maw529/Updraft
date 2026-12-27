// Free flight: changing to another ride without leaving the air. The island, the hour, the weather, the feathers and anybody who has
// called for help all stay as they are; only the machine changes, on the spot where the old one was.
import {hyp,D2R} from './util.js';
import {MISSIONS,VNAME} from './missions.js';
export const FREE_V=['glider','belt','gyro','plane','stunt','bird','hopper'];
const SPD={glider:16,gyro:34,plane:38,stunt:50,bird:15},OFF={glider:1.62,belt:.92,gyro:1.05,bird:.95,hopper:1.55,plane:1.6,stunt:1.3},WHEELS=['gyro','plane','stunt'],TURNS=[0,.4,-.4,.8,-.8,1.3,-1.3,1.9,-1.9,2.5,-2.5,3.14];
// Where the new ride starts: {p, hdg, air, spd}, and v when it keeps some of the old speed. o: the old ride. No drawing here, so tests can call it.
export function changeOver(w,o,v,at=o.p,h=o.h){
 const x=at.x,z=at.z,feet=at.y-(o.off||1),sea=w.hf.at(x,z)<=0,hdg=h/D2R,cave=!!w.inTunnel?.(at),slow=v==='belt'||v==='hopper',down=o.grounded&&!o.crashed,g=w.ground(x,z,feet+.6),gy=g.y,wet=!!g.water&&!cave;
 if(slow){
  if(down&&!wet)return {p:[x,gy+OFF[v],z],hdg};
  const k=Math.min(1,13/(hyp(o.v.x,o.v.z)||1));let y=Math.max(at.y,gy+(cave?2:v==='belt'?14:6));for(let k=0;k<70&&!cave&&w.solids.hit(x,y,z,.9);k++)y+=3;return {p:[x,y,z],hdg,air:true,v:o.crashed?null:{x:o.v.x*k,y:v==='belt'?3:0,z:o.v.z*k}}}
 // standing still: the seaplane may stay on the water, and anything with wheels on the runway, facing the longer way out
 if(down&&!cave){if(wet&&v==='plane')return {p:[x,OFF[v],z],hdg};
  const R=w.rw,dx=x-R.x,dz=z-R.z,a=dx*R.s+dz*R.c,b=-dx*R.c+dz*R.s;if(!wet&&WHEELS.includes(v)&&Math.abs(a)<R.L&&Math.abs(b)<R.W+3&&Math.abs(gy-w.ground(R.x,R.z,1e4).y)<3){const s=a>0?-1:1,X=x+R.c*b,Z=z-R.s*b;return {p:[X,w.ground(X,Z,gy+2).y+OFF[v],Z],hdg:Math.atan2(R.s*s,-R.c*s)/D2R}}}
 const spd=SPD[v],fast=!down&&hyp(o.v.x,o.v.z)>9;
 if(cave&&fast)return {p:[x,at.y,z],hdg,air:true,spd};
 // in the air: clear of the ground and of anything built, here and for the next few seconds. Straight on if that will do, else round the hill
 const sail=v==='glider'||v==='bird',base=down||cave?(sail?110:70):sail?(fast?25:60):fast?9:35,far=spd*4,y0=Math.max(at.y,(cave?Math.max(0,w.hf.at(x,z)):Math.max(0,w.hf.at(x,z),gy))+base);let best=null;
 for(const t of TURNS){const H=h+t,sx=Math.sin(H),sz=-Math.cos(H);let y=y0;for(let d=4;d<=far;d+=4)y=Math.max(y,Math.max(0,w.hf.at(x+sx*d,z+sz*d))+18);
  for(let k=0;k<70;k++){let hit=false;for(let d=0;d<=far&&!hit;d+=4)hit=!!w.solids.hit(x+sx*d,y,z+sz*d,9);if(!hit)break;y+=8}
  const c=y-y0+Math.abs(t)*(fast?60:25);if(!best||c<best.c)best={c,y,H};if(!t&&y===y0)break}
 return {p:[x,best.y,z],hdg:best.H/D2R,air:true,spd}}
export const ridePart={
 rideOpen(v){return v==='bird'?this.birdOpen():v!=='hopper'||!!this.save.opts.all||MISSIONS.some(m=>m.v==='hopper'&&this.bonusOpen(m))},
 rideWhy(v){return v==='bird'?'Bronze in all three Beginner classes, or a warp star':'Silver in a Jet Pack class'},
 // on a crossing in the story the ride belongs to the story
 get canRide(){return !!this.m&&this.def.free&&!this.def.race&&!this.def.show&&!this.tale&&!this.trek},
 rideMenu(){const c=this.m.v.kind;this.show(`<div class="pause fade"><h2>Change ride</h2>${FREE_V.map(v=>{const o=this.rideOpen(v);return `<button class="mi" data-a="${o?'ride:'+v:'lock'}" ${o?'':'style="opacity:.55"'} ${v===c?'data-f':''}>${VNAME[v]}${o?v===c?'<small>What you\'re flying now</small>':'':`<small>${this.rideWhy(v)}</small>`}</button>`}).join('')}<button class="mi" data-a="rideback">Back</button></div>`);this.back=()=>this.pause(true,'rides')},
 rideTo(v){if(!this.canRide||!this.rideOpen(v))return;const o=this.m.v,s=this.safe;if(v===o.kind&&!o.crashed)return this.resume();
  const hurt=o.crashed&&s,at=hurt?{x:s.x,y:s.y,z:s.z}:o.p,w=this.w,{v:keep,...start}=changeOver(w,o,v,at,hurt?s.h:o.h),view=this.view,fl=this.flags,star=this.star?.got;
  this.fr.v=v;const def=this.freeDef(v,w.id);this.lifeRide(v);this.setup({...def,start},true);this.def=def;this.flags=fl;this.view=view;this.rsT=0;if(star){this.star.got=true;this.star.o.visible=false}
  const n=this.m.v;if(keep)n.v={...keep};this.safe={x:n.p.x,y:n.p.y,z:n.p.z,h:n.h,g:start.air?Math.max(0,w.hf.at(n.p.x,n.p.z)):n.p.y-n.off};
  this.resume();this.au.play(v);this.hintT=this.save.seen[v]?9:28;this.save.seen[v]=1;this.toast(VNAME[v],{big:true,l:2.2})}
};
