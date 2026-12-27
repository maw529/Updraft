// Are the islands of two builds the same? Compares every shape that was made and where it stands.
// node test/same.mjs old.html new.html quality island…
import {chromium} from '/opt/node-tools/node_modules/playwright/index.mjs';
const [A,B,q='medium',...ids]=process.argv.slice(2);
const one=async f=>{const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--js-flags=--max-old-space-size=3000']}),p=await br.newPage({viewport:{width:320,height:180},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,400)));
 await p.addInitScript(()=>{let s=1;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};const G=WebGL2RenderingContext.prototype;for(const k of['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements'])G[k]=()=>{}});
 await p.goto('file://'+f);await p.waitForFunction(()=>window.GAME?.mode==='title',null,{timeout:60000});
 const o=await p.evaluate(async([q,ids])=>{const G=GAME,R=G.realm,out={};G.halt=true;G.gfx.setQuality(q);await G.gfx.textures();const h=(a,k)=>{let x=2166136261;for(let i=0;i<a.length;i++){x=Math.imul(x^Math.round(a[i]*k),16777619)}return (x>>>0).toString(36)};
  for(const id of ids){R.next={id};const g=R.build(id);let n=0;for(;;){const s=g.next();if(s.done)break;if(++n%400===0||s.value==='rest')await new Promise(r=>setTimeout(r))}
   const w=R.next.world,L=[];w.root.updateMatrixWorld(true);w.root.traverse(m=>{if(!m.geometry)return;const P=m.geometry.attributes.position;L.push([m.name||m.type,P?.count||0,P?h(P.array,50):'-',m.geometry.index?.count||0,m.isInstancedMesh?m.count+':'+h(m.instanceMatrix.array,20):'',[...m.matrixWorld.elements.slice(12,15)].map(v=>v.toFixed(0)).join()].join(' '))});
   out[id]={L,H:h(w.hf.H,100),solids:w.solids.all.length+':'+h(w.solids.all.flatMap(b=>[b.x,b.z,b.y0,b.y1]),20),cars:h((w.loops||[]).flatMap(l=>[l.len||0,l.L||0]),10),yards:h(w.yards?.flatMap(y=>[y.x,y.z])||[],10)};w.dispose();R.next=null}return out},[q,ids]);await br.close();return o};
const [a,b]=await Promise.all([one(A),one(B)]);
for(const id of ids){const x=a[id],y=b[id],c=l=>{const m=new Map();for(const s of l)m.set(s,(m.get(s)||0)+1);return m},X=c(x.L),Y=c(y.L),gone=[...X].filter(([k,n])=>(Y.get(k)||0)<n).map(e=>e[0]),add=[...Y].filter(([k,n])=>(X.get(k)||0)<n).map(e=>e[0]);
 console.log(id,'shapes',x.L.length,y.L.length,'only old',gone.length,'only new',add.length,'| land',x.H===y.H,'solids',x.solids===y.solids,'yards',x.yards===y.yards);for(const g of gone.slice(0,8))console.log('   -',g);for(const g of add.slice(0,8))console.log('   +',g)}
