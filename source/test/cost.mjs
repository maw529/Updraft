// where a frame's time goes: hides one thing at a time.  node cost.mjs <html> <quality>
import {chromium} from '/opt/node-tools/node_modules/playwright/index.mjs';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log(e.message));
await p.goto('file://'+process.argv[2]);await p.waitForFunction(()=>window.GAME&&GAME.mode==='title',null,{timeout:60000});
console.log(process.argv[3],await p.evaluate(async ([q,process_wx])=>{GAME.halt=true;const G=GAME,X=G.gfx;X.setQuality(q);await G.loadWorld('marisol','day');G.mode='menu';if(X.wx&&process_wx){X.wx.start(process_wx,G.w,true,[1.6,.8])}const k=X.cam;k.position.set(420,120,560);k.lookAt(300,60,300);k.updateMatrixWorld();const gl=X.r.getContext(),px=new Uint8Array(4),W=G.w;
 const t=(n=4)=>{const T=[];for(let i=0;i<n;i++){const a=performance.now();X.wx?.update(.03,k);X.frame(.03,k.position,90);gl.readPixels(0,0,1,1,6408,5121,px);T.push(performance.now()-a)}return Math.min(...T)|0};W.update(.03,k.position,k.position);const o=['all '+t(8)];const h=(n,ob)=>{const v=ob.visible;ob.visible=false;o.push('no '+n+' '+t());ob.visible=v};
 return o.join(' | ')},[process.argv[3],process.argv[4]||'']));await b.close();
