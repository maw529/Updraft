// Picks the picture quality for this machine and keeps the game smooth: it steps down when frames come late,
// remembers what worked, and stops if stepping down does not help (a screen or battery saver that caps the rate).
export const LEVELS=['lowest','low','medium','high','ultra'];
export function gpuName(){try{const g=document.createElement('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info'),n=e?String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)):'';g.getExtension('WEBGL_lose_context')?.loseContext();return n}catch{return ''}}
export function guess(n,{cores=8,mem=8,touch=false}={}){
 if(/swiftshader|basic render|llvmpipe|softpipe/i.test(n))return 'lowest';
 if(touch||/mali|adreno|powervr|videocore/i.test(n))return 'low';
 if(/intel/i.test(n)&&!/arc/i.test(n)){if(/iris|xe/i.test(n))return 'medium';return /uhd (graphics )?(6[3-9]|7)/i.test(n)&&cores>4?'medium':'low'}
 if(/(geforce )?(gt|mx) ?\d{2,4}\b|gtx (4|5|6|7[0-5])\d\d?\b|quadro (k|m)\d|radeon (hd|r[457])\b|radeon\(tm\) (r\d )?graphics|vega \d\b/i.test(n))return mem<=4||cores<=2?'low':'medium';
 return mem<=4&&cores<=4?'medium':'high'}
const WEEK=6048e5;
export class Tuner{
 constructor(opts,save){this.o=opts;this.save=save;this.n=this.s=0;this.bad=this.good=0;this.gpu=gpuName();this.hold=false;this.prev=null}
 start(){if(this.o.quality!=='auto')return this.o.quality;const m=this.o.autoQ;if(m&&m.g===this.gpu&&Date.now()-m.t<WEEK&&LEVELS.includes(m.q))return m.q;let t=false;try{t=navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches}catch{}return guess(this.gpu,{cores:navigator.hardwareConcurrency||8,mem:navigator.deviceMemory||8,touch:t})}
 reset(){this.n=this.s=this.bad=this.good=0;this.hold=false;this.prev=null}
 keep(g){this.o.autoQ={q:g.q,g:this.gpu,t:Date.now()};this.save()}
 // dt is the real time since the last frame
 step(dt,g){if(this.o.quality!=='auto'||dt<=0||dt>.5)return;this.n++;this.s+=dt;if(this.s<1.5)return;const fps=this.n/this.s;this.n=this.s=0;
  if(this.skip){this.skip--;return}
  if(this.prev){const p=this.prev;this.prev=null;if(fps<p.fps*1.07&&fps>24){this.hold=true;g.setQuality(p.q);this.size(g,p.k);this.keep(g);return}this.keep(g)}
  if(fps<45){this.good=0;if(this.hold&&fps>24||++this.bad<2)return;this.bad=0;const i=LEVELS.indexOf(g.q),min=i?.8:.55;if(g.scale>min+.01)this.size(g,Math.max(min,g.scale-(i?.1:.15)));else if(i>0){this.prev={fps,q:g.q,k:g.scale};g.scale=1;g.setQuality(LEVELS[i-1]);this.skip=1}}
  else{this.bad=0;if(fps>57&&g.scale<1){if(++this.good>5){this.good=0;this.size(g,Math.min(1,g.scale+.05))}}}}
 size(g,k){g.scale=k;g.resize()}
}
