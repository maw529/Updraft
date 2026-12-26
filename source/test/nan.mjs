// Broken numbers in shapes, and every message in the console: node test/nan.mjs <level> <what>...   F=<html file>
// what: isle:<isle>[:tod[:ride]] | test:<id> | tale:<story id> | leg:<n> | club
import {chromium} from '/opt/node-tools/node_modules/playwright/index.mjs';
const [,,q,...jobs]=process.argv;let bad=0,cur='start';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:320,height:180}});
const tell=m=>{bad++;console.log('BAD',cur,m.slice(0,500))};p.on('pageerror',e=>tell(e.message));p.on('console',m=>{if(m.type()==='error'||(m.type()==='warning'&&!/GPU stall|GL Driver Message/.test(m.text())))tell(m.text())});
await p.goto('file://'+(process.env.F||'/home/user/game/dist/Updraft.html'));await p.waitForFunction(()=>window.GAME?.mode==='title',null,{timeout:60000});
await p.evaluate(q=>{const G=window.G=GAME;G.gfx.setQuality(q);G.save.opts.quality=q;G.save.opts.all=true;G.halt=true;G.clk=1000;
 window.st=n=>{for(let i=0;i<n;i++){G.clk+=33;G.frame(G.clk)}};
 window.scan=()=>{const r=[];G.gfx.scene.traverse(o=>{for(const [k,a] of Object.entries(o.geometry?.attributes||{})){const t=a.array||a.data?.array;if(t instanceof Float32Array)for(let i=0;i<t.length;i++)if(!Number.isFinite(t[i])){r.push(`${o.name||o.type} ${o.geometry.type} ${k} ${i} of ${t.length}`);break}}for(const v of[...o.position,o.rotation.x,o.rotation.y,o.rotation.z,...o.scale])if(!Number.isFinite(v)){r.push(`${o.name||o.type} place`);break}});return r};
 window.run=async j=>{const [k,a,t,v]=j.split(':');if(k==='isle'){Object.assign(G.fr,{isle:a,v:v||'gyro',tod:t||'day',wx:'clear'});await G.startFree()}
  else if(k==='test'){await G.brief(a);G.act('start')}else if(k==='tale'){await G.taleOpen(a,true);G.taleStart()}else if(k==='leg'){await G.taleOpen('s20',true);await G.nextLeg(+a)}
  else if(k==='club'){Object.assign(G.fr,{isle:'marisol',v:'gyro',tod:'day'});await G.startFree();for(let n=0;n<7;n++){G.w.life.club.set(n);st(1);const r=scan();if(r.length)return r}}
  st(3);return [G.mode,...scan()]}},q);
for(const j of jobs){cur=j;try{const [m,...r]=await p.evaluate(j=>run(j),j);if(r.length)tell(r.join(' | '));if(j!=='club'&&m!=='fly')console.log('note',j,'mode',m)}catch(e){tell(e.message)}}
console.log(`checked ${jobs.length} bad ${bad}`);await b.close();
