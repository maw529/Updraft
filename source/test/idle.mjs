// Nobody may win a story flight by doing nothing: flies each one straight ahead for 25 s, and reports any that finish or get far
import {World} from '../src/world.js';import {Mission} from '../src/mission.js';import {PILOTS} from '../src/actors.js';import {STORY,LEGS} from '../src/story.js';
const W={};let bad=0;for(const d of [...STORY.filter(d=>!d.free&&!d.legs),...LEGS]){const w=W[d.isle]||(W[d.isle]=new World(d.isle));if(!w._b){await w.build();w._b=1}
 for(const [n,i] of [['still',{x:0,y:0}],['throttle',{x:0,y:0,a:true}]]){w.t=0;w.ev=[];const m=new Mission(d,w,PILOTS[2]);if(d.goalRing)console.log(d.id,d.name,'rings',m.rings.length,'last open at start',m.rings.at(-1).on);for(let k=0;k<1500&&m.state==='play';k++)m.step(1/60,{...i});if(m.state==='done'&&m.t<20){bad++;console.log('EASY',d.id,d.name,n,m.state,m.t.toFixed(1),JSON.stringify(m.objList()))}}}
console.log('too easy:',bad);process.exit(bad?1:0);
