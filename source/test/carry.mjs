// story flights: difficulty button, lost screen, carrying on from the last thing done: node test/carry.mjs [ids…]
import {chromium} from '/opt/node-tools/node_modules/playwright/index.mjs';const ids=process.argv.slice(2);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:480,height:270},reducedMotion:'reduce'});let err=0,bad=0;p.on('pageerror',e=>{err++;console.log(e.stack.slice(0,500))});p.on('console',m=>{if(m.type()==='error'){err++;console.log(m.text().slice(0,400))}});
const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,x)},E=(f,a)=>p.evaluate(f,a),wait=(f,t=40000)=>p.waitForFunction(f,null,{timeout:t});
await p.goto('file:///home/user/game/dist/Updraft.html');await wait(()=>window.GAME?.mode==='title');await E(()=>{GAME.save.opts.quality='lowest';GAME.gfx.setQuality('lowest')});
for(const id of ids){const t0=Date.now();
 await E(id=>GAME.taleOpen(id,true),id);await wait(()=>GAME.mode==='brief'&&GAME.ui.querySelector('.brief'));
 const sk=await E(()=>GAME.ui.querySelector('.skl')?.innerText.replace(/\n/g,' '));await E(()=>GAME.ui.querySelector('.skl button:last-of-type,[data-a^="skill"]')?.click());const sk2=await E(()=>GAME.ui.querySelector('.skl')?.innerText.replace(/\n/g,' ')+' / '+GAME.save.opts.skill+' '+GAME.m.k.id);
 await E(()=>{GAME.save.opts.skill='normal'});await E(()=>GAME.act('tstart'));await wait(()=>GAME.mode==='fly');await p.waitForTimeout(600);
 const n=await E(()=>{const m=GAME.m,v=m.v;const go=(x,y,z)=>{v.p.x=x;v.p.y=y;v.p.z=z};
  if(m.visits.length>1){const q=m.visits[0];q.done=true;q.on?.(m.w);m.visI=1;go(q.x,q.y+6,q.z)}else if(m.rings.length>2){m.rings[0].done=m.rings[1].done=true;const r=m.rings[1].p;go(r[0]??r.x,(r[1]??r.y)+4,r[2]??r.z)}else if(m.dips.length){m.dips[0].done=true}else if(m.fires.length){m.fires[0].out=true;m.fires[0].acc=.5}else if(m.boss&&!m.boss.lure){m.boss.hp--}else if(m.lead){m.t=80;m.lead.s=1500;m.lead.pose(0);const q=m.lead.p;go(q.x+20,q.y+20,q.z);m.lead.d=30}else if(m.d.reach){m.reached=true}
  m.keep();return m.cp&&JSON.stringify({say:m.cp.say,p:m.cp.start.p.map(q=>q|0),air:m.cp.start.air,t:+m.cp.t.toFixed(1)})});
 if(!n){ok(id+' checkpoint kept',false);continue}
 await E(()=>{GAME.m.v.crash('hard',20)});await wait(()=>GAME.mode==='result'&&GAME.ui.querySelector('[data-a="tcarry"]'),30000).catch(()=>{});const txt=await E(()=>GAME.ui.innerText.replace(/\n+/g,' | '));
 if(!/Carry on/.test(txt)){ok(id+' lost screen',false,txt);continue}
 await E(()=>GAME.act('tcarry'));await wait(()=>GAME.mode==='fly');await p.waitForTimeout(1500);
 const s=await E(()=>{const m=GAME.m,v=m.v;return {st:m.state,n:m.objList()[0]?.n,of:m.objList()[0]?.of,t:+m.t.toFixed(1),p:[v.p.x|0,v.p.y|0,v.p.z|0],cr:v.crashed,fresh:m.fresh,air:!v.grounded,lit:m.w.lit?.filter(q=>q).length,lead:m.lead&&m.lead.s|0,boss:m.boss?.hp,mk:!!GAME.stMark?.(),sc:m.score().lines.map(l=>l.k+':'+l.v).join()}});
 ok(id,s.st==='play'&&!s.cr&&s.fresh===1&&(s.n>0||s.lead>0),`${((Date.now()-t0)/1000)|0}s\n   ${sk} -> ${sk2}\n   ${n}\n   ${txt}\n   ${JSON.stringify(s)}`);
 await E(()=>{GAME.m.v.crash('hard',20)});await wait(()=>GAME.mode==='result'&&GAME.ui.querySelector('[data-a="teasy"]'),30000).catch(()=>{});const e=await E(()=>!!GAME.ui.querySelector('[data-a="teasy"]'));
 if(e){await E(()=>GAME.act('teasy'));await wait(()=>GAME.mode==='fly');await p.waitForTimeout(500);ok(id+' easier',await E(()=>GAME.m.k.id==='easy'&&GAME.m.fresh===2&&GAME.save.opts.skill==='normal'),await E(()=>GAME.m.v.soft+' '+GAME.m.v.burn))}else ok(id+' easier offered',false,await E(()=>GAME.ui.innerText));
}
console.log('errors',err,'failed',bad);await b.close();process.exit(err||bad?1:0)
