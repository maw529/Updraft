// list flat dry points, and open water, on an island: node flat isle x z R
import {World} from '../src/world.js';
const [id,...q]=process.argv.slice(2);const w=new World(id);await w.build();
for(const s of q){const [x,z,R,k]=s.split(',');const X=+x,Z=+z,r=+R;const o=[];for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){const a=X+i*r/6,b=Z+j*r/6;let lo=1e9,hi=-1e9;for(let c=0;c<8;c++)for(const d of[0,k==='w'?45:9]){const h=w.hf.at(a+Math.sin(c*.785)*d,b+Math.cos(c*.785)*d);lo=Math.min(lo,h);hi=Math.max(hi,h)}const hit=w.solids.hit(a,Math.max(0,w.hf.at(a,b))+2,b,4);if(k==='w'?hi<-2:lo>1&&hi-lo<2.2&&!hit)o.push([hi-lo,a|0,b|0,w.hf.at(a,b)|0])}o.sort((a,b)=>a[0]-b[0]);console.log(id,s,o.slice(0,7).map(q=>`[${q[1]},${q[2]}]y${q[3]}`).join(' '))}
