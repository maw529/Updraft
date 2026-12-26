// The title and the first menu on each island: look-title.mjs file level out WxH isle:hour:title|menu:seconds ...
import {chromium} from '/opt/node-tools/node_modules/playwright/index.mjs';
const [f,q,out,wh,...js]=process.argv.slice(2),[w,h]=wh.split('x').map(Number);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:w,height:h},...(process.env.TOUCH?{hasTouch:true,isMobile:true}:{})});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+f);await p.waitForFunction(()=>window.GAME?.mode==='title',null,{timeout:80000});
await p.evaluate(async q=>{const G=window.G=GAME;G.halt=true;G.tour.hold=true;G.gfx.setQuality(q);G.save.opts.quality=q;await new Promise(r=>setTimeout(r,2100));window.TT=G.ui.innerHTML;G.clk=1000;window.NR=true;const F=G.gfx.frame.bind(G.gfx);G.gfx.frame=(...a)=>NR?0:F(...a);window.st=(n,ms=50)=>{for(let k=0;k<n;k++){NR=k<n-2;G.clk+=ms;G.frame(G.clk)}}},q);
let n=0;for(const j of js){const [isle,tod,m,t]=j.split(':');await p.evaluate(async([i,t,m,s])=>{G.mode='loading';await G.loadWorld(i,t);if(m==='menu')G.home();else{G.mode='title';G.ui.innerHTML=TT}G.tt=+s;st(80)},[isle,tod,m,t]);await p.waitForTimeout(350);await p.screenshot({path:`/tmp/${out}_${String(++n).padStart(2,'0')}.jpg`,type:'jpeg',quality:86})}
await b.close();
