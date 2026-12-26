// how the stunt plane behaves: node via test/run.sh stunt
import {Stunt} from '../src/stunt.js';
const w={wind:()=>({x:0,y:0,z:0}),hit:()=>null,ground:()=>({y:0,n:{x:0,y:1,z:0}})},D=57.2958;
const fly=(n,s,f)=>{const v=new Stunt(w,{p:[0,300,0],air:true,spd:55});for(let t=0;t<s;t+=1/60)v.step(1/60,{x:0,y:0,...f(t,v)});console.log(n.padEnd(14),`h ${(v.h*D).toFixed(0)} pitch ${(v.pitch*D).toFixed(0)} bank ${(v.bank*D).toFixed(0)} V ${v.va.toFixed(0)} y ${v.p.y.toFixed(0)}`);return v};
fly('level',20,()=>({a:true}));fly('hold right 5s',5,()=>({x:1,a:true}));fly('half right 5s',5,()=>({x:.5}));fly('right and let go',6,t=>({x:t<2?1:0}));for(const T of[1,2,3])fly('right+pull '+T,T,()=>({x:1,y:-1}));
let a=0,done=0;fly('loop',8,(t,v)=>{if(!done){a+=v.dP;if(a>6.28)done=t}return {y:done?0:-1,a:true}});console.log('loop takes',done.toFixed(2));
a=done=0;fly('roll',4,(t,v)=>{if(!done){a+=v.dR;if(a>6.28)done=t}return {x:done?0:1,z:!done}});console.log('roll takes',done.toFixed(2));
fly('half loop, go',6,(t,v)=>({y:t<2.3?-1:0}));fly('climb',12,()=>({y:-.4,a:true}));fly('dive',4,()=>({y:1}));
const v=new Stunt(w,{p:[0,1.3,0]});let t=0;for(;v.grounded&&t<20;t+=1/60)v.step(1/60,{x:0,y:-.5,a:true});console.log('take-off after',t.toFixed(1),'s',v.p.z.toFixed(0),'m');
