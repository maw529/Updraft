// Watches everything afloat for minutes of game time, in calm and stormy seas, and reports how far it ever leans or lifts. A breaching whale is meant to lean, so it is left out.
// node test/tilt.mjs [html] isle...
import {chromium} from '/opt/node-tools/node_modules/playwright/index.mjs';
const A=process.argv.slice(2),F=A[0]?.endsWith('.html')?A.shift():process.cwd()+'/dist/Updraft.html';const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let bad=0;
const p=await b.newPage({reducedMotion:'reduce',viewport:{width:320,height:180}});p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});await p.goto('file://'+F);await p.waitForFunction(()=>window.GAME?.mode==='title',null,{timeout:90000});
for(const isle of A){const r=await p.evaluate(async isle=>{const G=GAME;G.halt=true;await G.loadWorld(isle,'day');G.mode='menu';const w=G.w,V=G.tmpV.constructor,u=G.gfx.water.material.uniforms,c=new V(0,400,0),up=new V(),M=G.gfx.cam.matrix.clone(),R=new Map(),dt=1/20;w.cam=G.gfx.cam;
  const see=(k,cos,y)=>{const e=R.get(k)||{t:0,y:0};R.set(k,e);e.t=Math.max(e.t,Math.acos(Math.min(1,cos))*57.3);e.y=Math.max(e.y,Math.abs(y))},T=performance.now();let n=0;
  for(;n<20*240&&performance.now()-T<22000;n++){u.uTime.value+=dt;u.uSwell.value=(w.sea.swell||.8)*(n%1200<600?1:2.25);w.update(dt,c,c);if(n%5)continue;
   for(const o of w.root.children)if(o.position!==w.subjects.whale?.pos&&o.isMesh&&!o.isInstancedMesh&&Math.abs(o.position.y)<4&&o.position.lengthSq()>1&&w.hf.at(o.position.x,o.position.z)<-1.5&&(o.moved||(o.p0?o.moved=o.p0.distanceTo(o.position)>1.5:(o.p0=o.position.clone(),0)))){up.set(0,1,0).applyQuaternion(o.quaternion);see((Object.keys(w.subjects).find(k=>w.subjects[k].pos===o.position)||'boat')+o.id,up.y,o.position.y)}
   for(const k in w.life.boats?.M||{}){const {m,l}=w.life.boats.M[k];l.forEach((q,i)=>{m.getMatrixAt(i,M);const e=M.elements;see(k+i,e[5]/Math.hypot(e[4],e[5],e[6]),e[13])})}}
  const L=[...R].sort((a,b)=>b[1].t-a[1].t);return {isle,minutes:+(n*dt/60).toFixed(1),afloat:L.length,over25:L.filter(q=>q[1].t>25).length,worst:L.slice(0,4).map(q=>`${q[0]}: ${q[1].t.toFixed(0)}° ${q[1].y.toFixed(1)}m`)}},isle);if(r.over25||!r.afloat)bad++;console.log(JSON.stringify(r))}
await b.close();process.exit(bad?1:0);
