// Lava only runs downhill: walks both streams on Cinder from the lake to the sea and reports every climb.
// npx esbuild test/lava.mjs --bundle --platform=node --format=esm --outfile=/tmp/lava.mjs && node /tmp/lava.mjs
import {REGIONS,HeightField} from '../src/islands.js';
const D=REGIONS.cinder,hf=new HeightField(D),LAKE=319;let bad=0;
for(const [n,L] of [['main',D._lava.filter(p=>Math.hypot(p[0],p[1]+150)>138)],['branch',D._lav2]]){let lo=n==='main'?LAKE:hf.at(...L[0])+.5,worst=0,at=null,end=0;for(const p of L){const h=hf.at(...p);if(h<0)break;end=Math.hypot(p[0],p[1]+150)|0;if(h-lo>worst){worst=h-lo;at=p.map(v=>v|0)}lo=Math.min(lo,h)}if(worst>.6)bad++;console.log(n,'largest climb',worst.toFixed(2),'m',at||'','reaches the sea at',end)}
process.exit(bad?1:0);
