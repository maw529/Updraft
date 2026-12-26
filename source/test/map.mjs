import {ISLANDS,HeightField} from '../src/islands.js';import fs from 'fs';import {noise,fbm,clamp} from '../src/util.js';
for(const id of Object.keys(ISLANDS)){const d=ISLANDS[id];const t=performance.now();const hf=new HeightField(d);const t1=performance.now()-t;const S=700,b=Buffer.alloc(S*S*3);let mx=0;
for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=(i/S-.5)*d.size,z=(j/S-.5)*d.size,h=hf.at(x,z);mx=Math.max(mx,h);const s=hf.slope(x,z),n=fbm(x*.008,z*.008,3)*1.6;let c;if(h<0)c=[.1+clamp(1+h/20)*.2,.45+clamp(1+h/20)*.4,.7+.1*clamp(1+h/20)];else{c=d.color(h,s,x,z,n);const o={};hf.normal(x,z,o);const l=.45+.75*Math.max(0,-.5*o.x+.6*o.y-.5*o.z);c=c.map(v=>v*l)}
for(let k=0;k<3;k++)b[(j*S+i)*3+k]=clamp(c[k])*255}
for(const [k,p] of Object.entries(d.spots)){const i=((p[0]/d.size+.5)*S)|0,j=((p[1]/d.size+.5)*S)|0;for(let a=-3;a<=3;a++)for(let q=-3;q<=3;q++){const o=((j+a)*S+i+q)*3;if(o>=0&&o<b.length-3){b[o]=255;b[o+1]=0;b[o+2]=80}}}
fs.writeFileSync(`/tmp/${id}.ppm`,Buffer.concat([Buffer.from(`P6 ${S} ${S} 255\n`),b]));console.log(id,t1|0,'ms max',mx|0,Object.entries(d.spots).map(([k,p])=>k+':'+(hf.at(p[0],p[1])|0)).join(' '))}
