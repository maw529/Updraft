// One remark from the vehicle's instructor after each test, about whatever cost the most points.
import {COACH,COACH_ANY as ANY} from './script.js';
const WHO={glider:'Marlow',belt:'Juno',gyro:'Baxter',plane:'Odile',stunt:'Lark',shell:'The gun crew',diver:'The jump crew',hopper:'The spring crew'};
export function coach(def,s,n=0){const who=WHO[def.v];if(!who||!s.lines.length)return null;const pick=a=>a[n%a.length],of=t=>t[who]||t.any;
 const b=s.lines.find(l=>l.k==='Bumps');if(b&&b.v<=-10)return {who,say:of(ANY.bumps)};
 if(s.total>=95)return {who,say:pick(of(ANY.top))};
 let w=null;for(const l of s.lines)if(l.m&&(!w||l.m-l.v>w.m-w.v))w=l;if(!w||w.m-w.v<4)return {who,say:of(ANY.near)};
 const T=COACH[def.v];return {who,say:(a=>def.c?pick(a):a[0])(T[w.k]||T.obj||T.Accuracy)}}
