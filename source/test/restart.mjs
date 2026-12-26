import {chromium} from '/opt/node-tools/node_modules/playwright/index.mjs';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await Promise.all([['new','/tmp/new.html']].map(async([n,f])=>{const p=await b.newPage({viewport:{width:320,height:180}});p.on('pageerror',e=>console.log('ERR',n,e.message));
await p.goto('file://'+f);await p.waitForFunction(()=>window.GAME?.mode==='title',null,{timeout:60000});
console.log(n,JSON.stringify(await p.evaluate(async()=>{const G=GAME,out=[];G.gfx.setQuality('lowest');G.save.opts.quality='lowest';G.save.opts.all=true;G.halt=true;G.clk=1000;G.gfx.frame=()=>{};const st=n=>{for(let i=0;i<n;i++){G.clk+=33;G.frame(G.clk)}};
 for(const id of ['p4','g8']){await G.brief(id);G.act('start');st(3);const w=G.w,R=w.subjects.rocket.pos,y0=R.y,say=k=>out.push(id+' '+k+' rocket '+Math.round(R.y-y0)+' m up, clock '+w.t.toFixed(1));say('start');
  const near=(n)=>{for(let i=0;i<n;i++){const v=G.m.v;v.p.x=R.x-250;v.p.z=w.focus?R.z:R.z;v.p.y=R0+60;v.grounded=false;v.crashed=false;G.m.state='play';st(1)}},R0=y0;
  near(90);say('3 s near it');near(180);say('9 s near it');G.act('restart');if(G.mode!=='fly'||G.m.t>1)G.start();st(3);say('restart');st(150);say('5 s later, far away');near(30);say('1 s near it');near(200);say('8 s near it')}
 return out}),null,1))}));await b.close();
