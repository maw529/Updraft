// Picks the picture quality for this machine and keeps the game smooth: it steps down when frames come late,
// remembers what worked, and stops if stepping down does not help (a screen or battery saver that caps the rate).
// Whatever level is chosen, more than two seconds below 20 frames a second makes the picture less sharp at once (relieve);
// it sharpens again, step by step, when there is room to spare.
export const LEVELS=['lowest','low','medium','high','ultra','ultraplus'];
export const levelName=q=>q==='ultraplus'?'Ultra+':q[0].toUpperCase()+q.slice(1);
export function gpuName(){try{const g=document.createElement('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info'),n=e?String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)):'';g.getExtension('WEBGL_lose_context')?.loseContext();return n}catch{return ''}}
export function guess(n,{cores=8,mem=8,touch=false}={}){
 if(/swiftshader|basic render|llvmpipe|softpipe/i.test(n))return 'lowest';
 if(touch||/mali|adreno|powervr|videocore/i.test(n))return 'low';
 if(/intel/i.test(n)&&!/arc/i.test(n)){if(/iris|xe/i.test(n))return 'medium';return /uhd (graphics )?(6[3-9]|7)/i.test(n)&&cores>4?'medium':'low'}
 if(/(geforce )?(gt|mx) ?\d{2,4}\b|gtx (4|5|6|7[0-5])\d\d?\b|quadro (k|m)\d|radeon (hd|r[457])\b|radeon\(tm\) (r\d )?graphics|vega \d\b/i.test(n))return mem<=4||cores<=2?'low':'medium';
 return mem<=4&&cores<=4?'medium':'high'}
// a chosen frame rate limit moves what counts as late or smooth
const part=(o,most,k)=>o.gx?.cap?Math.min(most,o.gx.cap*k):most;
const WEEK=6048e5,SLOW=20,FLOOR=.5;
export class Tuner{
 constructor(opts,save){this.o=opts;this.save=save;this.n=this.s=0;this.bad=this.good=0;this.gpu=gpuName();this.hold=false;this.prev=null}
 start(){if(this.o.quality!=='auto')return this.o.quality;const m=this.o.autoQ;if(m&&m.g===this.gpu&&Date.now()-m.t<WEEK&&LEVELS.includes(m.q))return m.q;let t=false;try{t=navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches}catch{}return guess(this.gpu,{cores:navigator.hardwareConcurrency||8,mem:navigator.deviceMemory||8,touch:t})}
 reset(){this.wn=this.ws=this.low=this.fine=this.since=this.wait=0;this.rose=false;this.n=this.s=this.bad=this.good=0;this.hold=false;this.prev=null}
 keep(g){this.o.autoQ={q:g.q,g:this.gpu,t:Date.now()};this.save()}
 // the emergency brake, for every level. true when it has just changed something
 relieve(dt,g){if(this.o.gx?.brake===0||dt>2){this.wn=this.ws=this.low=this.fine=0;return false}
  this.wn=(this.wn||0)+1;this.ws=(this.ws||0)+dt;if(this.ws<.5)return false;const fps=this.wn/this.ws,w=this.ws;this.wn=this.ws=0;this.since=(this.since||0)+w;
  if(fps<SLOW){this.fine=0;this.low=(this.low||0)+w;if(this.low<=2)return false;this.low=0;
   if(g.scale>FLOOR+.01){if(this.rose&&this.since<12)this.wait=Math.min(120,(this.wait||8)*2);this.rose=false;this.prev=null;this.n=this.s=this.bad=this.good=0;this.since=0;this.size(g,Math.max(FLOOR,g.scale*.75));return true}
   const i=LEVELS.indexOf(g.q);if(this.o.quality==='auto'&&i>0){this.prev=null;this.n=this.s=this.bad=this.good=0;this.skip=1;this.since=0;g.scale=.7;g.setQuality(LEVELS[i-1]);this.keep(g);return true}return false}
  this.low=0;if(this.o.quality!=='auto'&&g.scale<1&&fps>part(this.o,45,.9)){this.fine=(this.fine||0)+w;if(this.fine>(this.wait||8)){this.fine=0;this.since=0;this.rose=true;this.size(g,Math.min(1,g.scale+.1))}}else this.fine=0;return false}
 // dt is the real time since the last frame
 step(dt,g){if(this.relieve(dt,g))return;if(this.o.quality!=='auto'||dt<=0||dt>.5)return;this.n++;this.s+=dt;if(this.s<1.5)return;const fps=this.n/this.s;this.n=this.s=0;
  if(this.skip){this.skip--;return}
  if(this.prev){const p=this.prev;this.prev=null;if(fps<p.fps*1.07&&fps>24){this.hold=true;g.setQuality(p.q);this.size(g,p.k);this.keep(g);return}this.keep(g)}
  const own=this.o.gx?.brake===0;if(fps<part(this.o,45,.75)){this.good=0;if(this.hold&&fps>24||++this.bad<2)return;this.bad=0;const i=LEVELS.indexOf(g.q),min=own?1:i?.8:.55;if(g.scale>min+.01)this.size(g,Math.max(min,g.scale-(i?.1:.15)));else if(g.scale<min-.01&&fps>=SLOW)this.good=0;else if(i>0){this.prev={fps,q:g.q,k:g.scale};g.scale=1;g.setQuality(LEVELS[i-1]);this.skip=1}}
  else{this.bad=0;if(fps>part(this.o,57,.95)&&g.scale<1){if(++this.good>5){this.good=0;this.size(g,Math.min(1,g.scale+.05))}}}}
 size(g,k){g.scale=k;g.resize()}
}
// the little read-out in the corner: frames a second, the slowest moment of the last second, and what the picture is set to
// a short name for the card that really draws the game: "ANGLE (NVIDIA, NVIDIA GeForce RTX ... Direct3D11 ...)" says it in the middle
export function cardName(r){try{const g=r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info'),n=String(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)),m=/^ANGLE \((?:[^,]*, )?(.*?)(?: \(0x[0-9a-f]+\))?(?: Direct3D.*|,.*)?\)$/i.exec(n);return (m?m[1]:n).replace(/\((R|TM)\)|[<>&]/gi,'').replace(/\s+/g,' ').trim().slice(0,60)}catch{return ''}}
// graphics built into the processor, which is what a browser on a laptop with two graphics cards often uses
export const builtIn=n=>/intel.*(hd|uhd|iris|xe|intel graphics)|^intel graphics|arc \d+[tv]\b|arc graphics|radeon \d{3}m\b|radeon graphics|vega \d+ graphics/i.test(n);
export class Meter{
 constructor(opts){this.o=opts;this.f=[];this.t=0;const e=this.e=document.createElement('div');e.className='fps';e.setAttribute('aria-live','off');e.hidden=true;document.body.appendChild(e)}
 // now in milliseconds, once per frame drawn
 tick(now,g){const f=this.f;f.push(now);while(f.length>2&&now-f[0]>1000)f.shift();const on=!!this.o.fps,live=document.querySelector('.gxl');if(this.e.hidden===on)this.e.hidden=!on;if(!on&&!live||now-this.t<250||f.length<2)return;this.t=now;
  let w=0;for(let i=1;i<f.length;i++)w=Math.max(w,f[i]-f[i-1]);const fps=(f.length-1)*1000/(now-f[0]);this.fps=fps;this.e.className='fps'+(fps<20?' bad':fps<45?' mid':'');
  const c=g.canvas;if(live)live.textContent=`${Math.round(fps)} frames a second at ${c.width} × ${c.height}`;if(!on)return;this.e.innerHTML=`<b>${Math.round(fps)}</b> fps<small>slowest ${Math.round(w)} ms · ${this.o.quality==='auto'?'Auto, ':''}${levelName(g.q)}${Object.keys(this.o.gx||{}).length?' with your changes':''} · sharpness ${Math.round(g.scale*100)}% · ${c.width} × ${c.height}</small><small>${this.card??=cardName(g.r)}</small>`}}
