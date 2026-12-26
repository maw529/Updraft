import {World} from '../src/world.js';import {hyp} from '../src/util.js';
for(const id of process.argv.slice(2)){const w=new World(id);await w.build();const d=w.def;console.log('##',id,JSON.stringify(d.spots),'loops',Object.keys(d).filter(k=>k[0]==='_').map(k=>k+':'+(Array.isArray(d[k])?d[k].length:'')).join(' '),'hoop',w.hoop,'jaws',w.jaws,'solids',w.solids.all.length);
 for(const k of['_riv','_mis','_col','_can','_tun'])if(d[k])console.log(k,JSON.stringify(d[k].filter((_,i)=>i%4==0).map(p=>[p[0]|0,p[1]|0,w.hf.at(p[0],p[1])|0])));
 // relief map: heights every 256 m
 const S=d.size/2;let o='';for(let z=-S+128;z<S;z+=256){o+=String(z).padStart(6)+':';for(let x=-S+128;x<S;x+=256){let m=-99;for(const a of[-80,0,80])for(const b of[-80,0,80])m=Math.max(m,w.hf.at(x+a,z+b));o+=String(m<0?'.':m|0).padStart(5)}o+='\n'}console.log('x from',-S+128,'\n'+o)}
