// The graphics page: node test/graphics.mjs options|keys|touch <picture prefix>
import {chromium} from '/opt/node-tools/node_modules/playwright/index.mjs';
const [what='keys',out='/tmp/gx']=process.argv.slice(2),touch=what==='touch';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let bad=0;const errs=[],ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'BAD ',n,x)};
const c=await b.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:960,height:540}}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'||/THREE|WebGLProgram/.test(m.text()))errs.push(m.text().slice(0,500))});
const open=async()=>{await p.goto('file://'+process.cwd()+'/dist/Updraft.html');await p.waitForFunction(()=>window.GAME?.mode==='title',null,{timeout:60000});await p.evaluate(()=>{GAME.halt=true})};await open();
const draw=()=>p.evaluate(()=>{const G=GAME;G.clock=(G.clock||G.pt||0)+33;G.frame(G.clock)});
const val=k=>p.evaluate(k=>GAME.save.opts.gx?.[k],k);
if(what==='options'){ // every value of every part, drawn while paused in flight
 await p.evaluate(async()=>{const G=GAME;G.save.opts.quality='low';G.gfx.setQuality('low');await G.brief('g0');G.start();G.clock=G.pt||0;for(let i=0;i<3;i++){G.clock+=33;G.frame(G.clock)}G.pause();G.options('pause');G.graphics()});
 for(const k of['res','ms','sh','ao','ray','bloom','sea','mir','cloud','dist','veg','tex','bri','fin','mood','fov','blur','cap','brake']){const seen=[];for(let i=0;i<9;i++){await p.evaluate(k=>GAME.act('gx:'+k+':1'),k);await draw();const v=await p.evaluate(k=>[GAME.save.opts.gx[k]??'level',GAME.gfx.canvas.width,GAME.gfx.r.getContext().getError()],k);seen.push(v[0]+(k==='res'?'/'+v[1]:''));if(v[2])errs.push(k+' GL '+v[2]);if(v[0]==='level')break}ok(k,seen.at(-1).startsWith('level'),seen.join(' '))}
}else if(what==='keys'){
 const press=async k=>{await p.keyboard.press(k);await p.waitForTimeout(40);await draw()};
 await p.evaluate(()=>{const G=GAME;G.save.opts.quality='medium';G.gfx.setQuality('medium');G.home();G.options('home','gfx')});await draw();await press('Enter');ok('page opens',await p.evaluate(()=>!!document.querySelector('.gx')));
 for(let i=0;i<30&&!(await p.evaluate(()=>GAME.sel?.dataset.a==='gx:sh'));i++)await press('ArrowDown');ok('arrow keys reach Shadows',await p.evaluate(()=>GAME.sel?.dataset.a==='gx:sh'));
 await press('ArrowRight');ok('right changes it',await val('sh')===0);await press('ArrowLeft');ok('left goes back to the level',await val('sh')===undefined);await press('ArrowLeft');ok('and round to the last',await val('sh')===6144);
 await p.evaluate(()=>{GAME.act('gx:veg:-1');GAME.act('gx:fov:-1')});ok('extra trees wanted',await val('veg')===5);await draw();await p.screenshot({path:out+'_menu.png'});
 await p.evaluate(()=>GAME.act('gx:q:1'));ok('level moves, choices stay',await p.evaluate(()=>GAME.gfx.q==='high'&&GAME.gfx.Q.sh===6144&&GAME.gfx.Q.ao===1));
 const n=await p.evaluate(async()=>{const G=GAME,a=G.w,t=a.flora.T.length;await G.brief('g0');const w=G.w;await G.brief('g1');return [w!==a,G.w===w||G.w.id!==w.id,t,w.flora.T.length]});ok('island rebuilt once with more trees',n[0]&&n[1]&&n[3]>=n[2],n.join(' '));
 await open();ok('kept after a restart',await p.evaluate(()=>GAME.gfx.Q.sh===6144&&GAME.gfx.Q.veg===2&&GAME.save.opts.quality==='high'));
 await p.evaluate(()=>{GAME.home();GAME.options('home');GAME.act('gfx');GAME.act('gx:none')});ok('undo clears all',await p.evaluate(()=>GAME.gfx.Q.sh===2048&&!Object.keys(GAME.save.opts.gx).length));await press('Escape');ok('back goes to Settings',await p.evaluate(()=>GAME.sel?.dataset.a==='gfx'));
 // Auto and the sharpness brake with a limit and with the brake off
 const r=await p.evaluate(()=>{const G=GAME,T=G.tune,g=G.gfx,o=T.o,run=(fps,s)=>{for(let t=0;t<s;t+=1/fps)T.step(1/fps,g)},set=(q,gx)=>{o.quality=q;o.gx=gx;g.scale=1;T.reset();T.skip=0;g.setQuality(q==='auto'?'medium':q)},R={};set('auto',{cap:30});run(30,30);R.cap=[g.q,g.scale];set('auto',{cap:30});run(14,40);R.slow=[g.q,g.scale];set('high',{brake:0});run(10,20);R.off=[g.q,g.scale];set('auto',{brake:0});run(18,20);R.autoOff=[g.q,g.scale];set('high',{sh:0});run(10,4);R.on=[g.q,g.scale];set('high',{gx:'x',sh:'junk'});R.junk=g.Q.sh;return R});
 ok('a 30 limit is not mistaken for a slow machine',r.cap+''==='medium,1',r.cap);ok('really slow still steps down',r.slow[1]<1||r.slow[0]!=='medium',r.slow);ok('brake off keeps sharpness',r.off[1]===1,r.off);ok('Auto then lowers the level instead',r.autoOff[1]===1&&r.autoOff[0]!=='medium',r.autoOff);ok('brake on works with choices',r.on[1]<1,r.on);ok('damaged saves fall back',r.junk===2048);
}else{
 await p.evaluate(()=>{const G=GAME;G.touch.on=true;document.body.classList.add('touch');G.home();G.options('home');G.act('gfx')});await draw();await p.screenshot({path:out+'_wide.png'});
 await p.evaluate(()=>document.querySelector('[data-a="gx:sh"]').scrollIntoView({block:'center'}));const q=await p.locator('[data-a="gx:sh"]').boundingBox(),v0=await val('sh');await p.touchscreen.tap(q.x+q.width/2,q.y+q.height/2);await p.waitForTimeout(60);ok('a tap changes it',await val('sh')!==v0);
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(60);await draw();await p.screenshot({path:out+'_tall.png'});
}
ok('no errors',!errs.length,errs.slice(0,4).join('\n'));await b.close();process.exit(bad?1:0);
