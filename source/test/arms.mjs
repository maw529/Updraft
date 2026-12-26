// Arms: going from any pose to any other, nothing jumps, elbows bend like elbows, and no turn is lost.
import {chromium} from '/opt/node-tools/node_modules/playwright/index.mjs';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:320,height:180},reducedMotion:'reduce'}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('file://'+(process.env.F||process.cwd()+'/dist/Updraft.html'));await p.waitForFunction(()=>window.GAME?.mode==='title',null,{timeout:60000});
const r=await p.evaluate(()=>{const G=GAME;G.halt=true;const P=G.testPilot('finch',null,.5),N=Object.keys(G.testPose),out={poses:N.length,clips:0,jump:0,where:'',bent:0,wrong:[],nan:[]};const J=()=>P.tw.flatMap(t=>[...t.j,...t.arm]).concat(P.half.map(h=>h.o)),V=P.g.position.constructor;
 // the forearm must fold towards the front of the upper arm, never backwards or sideways: seen from the upper arm, up to the turn of the wrist
 const elbow=k=>{for(const t of P.tw){const f=new V(0,-1,0).applyQuaternion(t.arm[1].quaternion),a=Math.acos(Math.min(1,Math.max(-1,-f.y)));if(a>.25&&(f.z>-.1||Math.abs(f.x)>.45*Math.sin(a)+.02))out.wrong.push(k+' '+f.toArray().map(v=>v.toFixed(2)));out.bent=Math.max(out.bent,a*57.3)}};
 const run=(k,o,n)=>{let L=J().map(j=>j.quaternion.clone());for(let i=0;i<n;i++){P.set(o,1/60,10);const Q=J();Q.forEach((j,q)=>{const d=j.quaternion.angleTo(L[q])*57.3;if(!Number.isFinite(d))out.nan.push(k);if(d>out.jump){out.jump=d;out.where=k+' joint '+q+' frame '+i}});L=Q.map(j=>j.quaternion.clone())}};
 for(const a of N)for(const c of N)if(a!==c){P.set(G.testPose[a],1,1e6);run(a+' to '+c,G.testPose[c],24)}
 for(const a of N){P.set(G.testPose[a],1,1e6);if(G.testPose[a].A||G.testPose[a].AL)elbow(a)}
 for(const [k,[s,f]] of Object.entries(G.testClips)){out.clips++;for(let i=0;i<=24;i++){const o=f(i/24);P.set(o,1,1e6);if(!o.hold&&o.AR)elbow(k)}}
 return out});
console.log(JSON.stringify(r));const bad=r.nan.length||r.wrong.length||r.jump>32||errs.length;console.log(bad?'FAIL':'ok',errs.slice(0,3));await b.close();process.exit(bad?1:0);
