// How long the title screen's background work holds up a single frame: real time, no waiting on the picture.
import {chromium} from '/opt/node-tools/node_modules/playwright/index.mjs';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:160,height:90}});p.on('pageerror',e=>console.log('PAGEERR',e.message));
await p.goto('file://'+(process.env.F||process.cwd()+'/dist/Updraft.html'));await p.waitForFunction(()=>window.GAME?.mode==='title',null,{timeout:80000});
const r=await p.evaluate(async q=>{const G=GAME,T=G.tour;G.halt=true;G.save.opts.quality=q;G.gfx.setQuality(q);let clk=G.pt||0;G.gfx.frame=()=>{};const R=[],by={};const st=T.step.bind(T);T.step=d=>{const was=T.R.next&&!T.R.next.ready,ph=T.phase,t=performance.now();st(d);const e=performance.now()-t;if(was)R.push(e);if(ph)(by[ph]||(by[ph]=[])).push(e)};const t0=performance.now(),trips=[];let frames=0;
 while(performance.now()-t0<55000&&trips.length<4){clk+=16.7;const id=G.w.id;G.frame(clk);frames++;if(G.w.id!==id)trips.push(G.w.id);if(T.R.next?.ready&&T.t<30)T.t=30;if(frames%10===0)await new Promise(r=>setTimeout(r))}
 R.sort((a,b)=>a-b);const m={};for(const k in by)m[k]=Math.round(Math.max(...by[k]))+' ms';return {trips,buildFrames:R.length,total:Math.round(R.reduce((a,b)=>a+b,0)),mid:+R[R.length>>1].toFixed(1),p95:+R[R.length*.95|0].toFixed(1),top:R.slice(-8).map(x=>Math.round(x)),covered:m}},process.argv[2]||'medium');
console.log(JSON.stringify(r));await b.close();
