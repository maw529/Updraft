import {World} from '../src/world.js';import {REGIONS} from '../src/islands.js';
for(const id of (process.argv[2]||'').split(',').filter(Boolean)){const w=new World(id);await w.build();const d=REGIONS[id];console.log('##',id,'size',d.size,'rw',JSON.stringify(d.runway),'dock',JSON.stringify(d.dock));
console.log(' spots',Object.entries(d.spots).map(([k,p])=>`${k}[${p.map(q=>q|0)}]y${w.ground(p[0],p[1],999).y.toFixed(0)}`).join(' '));
console.log(' subj',Object.entries(w.subjects).map(([k,s])=>`${k}[${s.pos.x|0},${s.pos.y|0},${s.pos.z|0}]r${s.r|0}`).join(' '));
if(w.skyPad)console.log('skypad',w.skyPad);if(w.decks)console.log('decks',JSON.stringify(w.decks).slice(0,600));if(w.def._sky)console.log(JSON.stringify(w.def._sky));if(d._mis)console.log('mis',JSON.stringify(d._mis.map(p=>p.map(Math.round))).slice(0,700));}
