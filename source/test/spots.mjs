import {World} from '../src/world.js';import {MISSIONS} from '../src/missions.js';import {Mission} from '../src/mission.js';import {PILOTS} from '../src/look.js';
for(const id of['mikazuki','ixkaan']){const w=new World(id);await w.build();console.log(id,JSON.stringify(w.def.tunnel.pts.filter((_,i)=>i%4==0||i==w.def.tunnel.pts.length-1).map(p=>p.map(Math.round))),w.def.tunnel.r)}
const w=new World('marisol');await w.build();const P=[];for(const m of MISSIONS.filter(m=>m.isle==='marisol'))try{const q=new Mission(m,w,PILOTS[2]);for(const r of q.rings)P.push([m.id,r.p.map(Math.round)]);if(q.land)P.push([m.id+'L',[q.land.x|0,0,q.land.z|0]]);P.push([m.id+'S',[q.v.p.x|0,q.v.p.y|0,q.v.p.z|0]])}catch(e){}
console.log(P.filter(p=>p[1][0]>200&&p[1][0]<1000&&p[1][2]>-500&&p[1][2]<500).map(p=>p.join(' ')).join(' | '));
for(let z=-260;z<500;z+=30){let o=z+':';for(let x=380;x<920;x+=30)o+=' '+(w.hf.at(x,z)|0);console.log(o)}
