// How hard the flying is. Relaxed and Ace only change what is around the pilot (ring sizes, wind, rivals, how hard a knock counts as a crash):
// the machines handle the same, and points and medals work the same, on all three.
import {clamp,hyp,lerp,ss} from './util.js';
export const SKILLS=['easy','normal','hard'];
export const SKILL={
 easy:{id:'easy',n:'Relaxed',s:'Wider rings, forgiving landings, calmer air, slower rivals, and a nudge away from the ground',ring:1.35,soft:1.75,lean:1.35,wind:.5,fuel:.62,rival:.92,cup:.95,par:1.3,foe:.6,guard:1},
 normal:{id:'normal',n:'Standard',s:'The game as it was designed',ring:1,soft:1,lean:1,wind:1,fuel:1,rival:1,cup:1,par:1,foe:1,guard:0},
 hard:{id:'hard',n:'Ace',s:'Smaller rings, firmer landings, livelier air, faster rivals and tighter times',ring:.8,soft:.85,lean:.9,wind:1.5,fuel:1.12,rival:1.045,cup:1.03,par:.9,foe:1.3,guard:0}};
export const skillOf=k=>SKILL[k]||SKILL.normal;
const WINGS={glider:1,gyro:1,plane:1,stunt:1,bird:1};
// The nudge: when the ground ahead comes up faster than the pilot does, the nose is lifted for them. It keeps out of the way near anywhere they may want to touch down.
export function nudge(m,i,dt){const v=m.v,w=m.w,p=v.p;if(!WINGS[v.kind]||v.grounded||v.crashed||m.race||m.airT<2)return i;
 const near=(x,z,r)=>hyp(p.x-x,p.z-z)<r,L=m.land,R=w.def?.runway;
 // down low over water a seaplane is about to touch it, and anybody may land on a strip or a pad
 if(L&&near(L.x,L.z,v.kind==='glider'?230:L.r+430)||R&&['gyro','plane','stunt'].includes(v.kind)&&near(R.p[0],R.p[1],R.len/2+520)||v.kind==='glider'&&p.y-v.off-w.ground(p.x,p.z,p.y).y<16&&v.va<13)return i;
 if(w.inTunnel?.(p))return i;
 let up=0;const V=Math.max(v.va||v.speed,10);for(const t of[.5,1,1.7,2.6,3.6]){const x=p.x+v.v.x*t,z=p.z+v.v.z*t,g=w.hf.at(x,z);if(g<0&&v.kind==='plane')continue;const need=Math.max(g,0)+v.off+(v.kind==='glider'||v.kind==='bird'?6:11),y=p.y+Math.max(v.v.y,-V*.5)*t;if(y<need)up=Math.max(up,clamp((need-y)/(V*t*.30)))}
 m.ng=(m.ng||0)+(up-(m.ng||0))*(1-Math.exp(-(up>(m.ng||0)?9:2.5)*dt));if(m.ng<.03)return i;
 // a wing that is standing on its edge has to come level before it can lift
 const k=m.ng,b=v.bank||0,o={...i};o.y=lerp(i.y,-1,k);if(Math.abs(b)>.5)o.x=lerp(i.x,clamp(-b*1.4,-1,1),k*ss(.5,1,Math.abs(b)));if(v.kind!=='glider'&&k>.4){o.a=true;o.b=false}return o}
