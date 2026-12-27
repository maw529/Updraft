// The next island may be dropped at any moment while it is being made, when the pilot turns away: stops the work at many points.
// node test/drop.mjs quality cuts island…
import {chromium} from '/opt/node-tools/node_modules/playwright/index.mjs';
const [q='medium',cuts='6',...ids]=process.argv.slice(2);
const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--js-flags=--max-old-space-size=3000']}),p=await br.newPage({viewport:{width:320,height:180},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));
await p.addInitScript(()=>{const G=WebGL2RenderingContext.prototype;for(const k of['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements'])G[k]=()=>{}});
await p.goto('file://'+(process.env.F||process.cwd()+'/dist/Updraft.html'));await p.waitForFunction(()=>window.GAME?.mode==='title',null,{timeout:60000});
await p.evaluate(async q=>{GAME.halt=true;GAME.gfx.setQuality(q);await GAME.gfx.textures()},q);let bad=0,n=0;const seen=new Set();
for(const id of ids){const total=await p.evaluate(async id=>{const R=GAME.realm;R.next={id};const g=R.build(id);let n=0;for(;;){const s=g.next();n++;if(s.done)break;if(n%500===0||s.value==='rest')await new Promise(r=>setTimeout(r))}try{R.drop()}catch(e){return e.stack.slice(0,300)}return n},id);if(typeof total==='string'){console.log(id,'whole',total);bad++;continue}
 for(let c=0;c<+cuts;c++){const at=Math.max(2,Math.floor(total*Math.pow((c+Math.random())/cuts,2.2)));n++;const e=await p.evaluate(async([id,at])=>{const R=GAME.realm;R.next={id};const g=R.build(id);let n=0;for(;n<at;){const s=g.next();n++;if(s.done)break;if(n%500===0||s.value==='rest')await new Promise(r=>setTimeout(r))}try{R.drop()}catch(e){R.next=null;return e.stack.split('\n').slice(0,3).map(l=>l.trim().replace(/\(file.*/,'')).join(' < ')}return ''},[id,at]);if(e){bad++;if(!seen.has(e)){seen.add(e);console.log(id,at,'of',total,e)}}}}
console.log('dropped',n,'bad',bad);await br.close();
