// The record moment: only when an earlier score is beaten, once, and still shown after a replay.
import {chromium} from '/opt/node-tools/node_modules/playwright/index.mjs';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});const p=await b.newPage({viewport:{width:1120,height:630}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/game/dist/Updraft.html');await p.waitForFunction(()=>window.GAME&&GAME.mode==='title',null,{timeout:60000});await p.mouse.click(5,5);
await p.evaluate(()=>{const G=GAME;G.halt=true;G.save.opts.quality='high';G.clock=G.pt||0;G.snd=[];const f=G.au.fx.bind(G.au);G.au.fx=(k,a)=>{G.snd.push(k);f(k,a)};
 window.go=(sec,draw=true)=>{const F=G.gfx.frame;const n=Math.round(sec*30);for(let i=0;i<n;i++){G.gfx.frame=draw&&i===n-1?F:()=>{};G.clock+=1000/30;G.frame(G.clock)}G.gfx.frame=F};
 // a finished flight with a chosen score
 window.fly=(old,now,fail)=>{const S=G.save;if(old===null)delete S.best.b0;else S.best.b0=old;G.setup(G.def);G.start();go(.3,false);const m=G.m,sc=m.score.bind(m);m.score=()=>{const s=sc();s.total=now;s.fail=fail;s.why=fail?'hard':undefined;return s};G.snd.length=0;m.finish();G.ended=true;G.results();go(5);const n=document.querySelector('.nr');return [old,now,!!n&&n.classList.contains('on'),G.snd.filter(x=>x==='record').length,document.querySelector('.tot em small')?.textContent,G.save.best.b0].join(' | ')}});
await p.evaluate(()=>GAME.brief('b0'));
for(const a of [[null,70],[84,84],[84,60],[84,91,true],[84,91],[90,91]])console.log(await p.evaluate(a=>fly(...a),a));
console.log('replay',await p.evaluate(()=>{GAME.replay();GAME.endReplay();go(5,false);return [document.querySelector('.nr').className,GAME.snd.filter(x=>x==='record').length].join(' ')}));
await p.evaluate(()=>{fly(84,91);GAME.recd.done=false;GAME.recd.up=0;GAME.results();const el=document.querySelector('.nr');});
await p.evaluate(()=>{GAME.save.best.b0=84;GAME.setup(GAME.def);GAME.start();go(.3,false);const m=GAME.m,sc=m.score.bind(m);m.score=()=>({...sc(),total:91,fail:false});m.finish();GAME.ended=true;GAME.results();go(3.5,false);let n=0;while(!GAME.recd.done&&n++<90)go(.034,false);go(.9)});await p.waitForTimeout(900);await p.screenshot({path:'/tmp/rec.jpg',type:'jpeg',quality:88});
await p.setViewportSize({width:1920,height:900});await p.evaluate(()=>go(.1));await p.waitForTimeout(200);await p.screenshot({path:'/tmp/rec2.jpg',type:'jpeg',quality:80});
console.log(await p.evaluate(async()=>{const a=GAME.au;a.stop?.();a.silence();await new Promise(r=>setTimeout(r,2500));const an=a.c.createAnalyser();an.fftSize=32768;a.sfx.connect(an);const B=new Float32Array(32768),o=[];for(const [k,x] of[['fan',3],['swell'],['record']]){a.fx(k,x);await new Promise(r=>setTimeout(r,900));an.getFloatTimeDomainData(B);let m=0,s=0;for(const v of B){m=Math.max(m,Math.abs(v));s+=v*v}o.push(k+' peak '+m.toFixed(2)+' rms '+Math.sqrt(s/B.length).toFixed(3));await new Promise(r=>setTimeout(r,2500))}return o.join(', ')}));
console.log('errors',errs);await b.close();
