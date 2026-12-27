// How smoothly the game has run since it was opened: kept in memory only, shown in Settings, and copied by hand when somebody
// asks for it. Nothing is sent anywhere.
import {cardName,levelName} from './tune.js';
import {REGIONS} from './islands.js';
const BIN=.5,BINS=400,clock=s=>`${s/60|0}:${String(Math.floor(s%60)).padStart(2,'0')}`,pad=(s,n)=>String(s).padEnd(n),lead=(s,n)=>String(s).padStart(n);
const place=id=>REGIONS[id]?.name||id;
export function browserName(u=navigator.userAgent){const b=[['Edge',/Edg\/(\d+)/],['Opera',/OPR\/(\d+)/],['Firefox',/Firefox\/(\d+)/],['Chrome',/Chrome\/(\d+)/],['Safari',/Version\/(\d+).*Safari/]].find(q=>q[1].test(u)),o=[['iPhone or iPad',/iPhone|iPad/],['Android',/Android/],['Windows',/Windows/],['Mac',/Mac OS/],['Linux',/Linux/]].find(q=>q[1].test(u));return `${b?`${b[0]} ${b[1].exec(u)[1]}`:'unknown browser'}${o?` on ${o[0]}`:''}`}
export class Report{
 constructor(gfx,opts){this.g=gfx;this.o=opts;this.wipe();const gl=gfx.r.getContext();try{this.x=gl.getExtension('EXT_disjoint_timer_query_webgl2')}catch{}}
 wipe(){this.P=new Map();this.W=[];this.C=[];this.T=0;this.n=0;this.avg=0;this.last=0;this.q=null;this.was=null}
 // before a frame is worked out; t: when the screen asked for it
 open(t){const p=this.g.r.info;this.dt=this.last?t-this.last:0;this.last=t;this.t0=performance.now();this.pn=p.programs.length;
  const gl=this.g.r.getContext();if(this.x&&!this.q&&this.live&&++this.n%30===0){this.q=gl.createQuery();gl.beginQuery(this.x.TIME_ELAPSED_EXT,this.q);this.qo=true}}
 // after it. G: the game
 close(G){const own=performance.now()-this.t0,g=this.g,gl=g.r.getContext(),fly=G.mode==='fly'&&!!G.w&&!document.hidden,id=G.w?.id;
  if(this.q){if(this.qo){gl.endQuery(this.x.TIME_ELAPSED_EXT);this.qo=false;this.qa=0}else if(gl.getQueryParameter(this.q,gl.QUERY_RESULT_AVAILABLE)||++this.qa>200){const ok=this.qa<=200&&!gl.getParameter(this.x.GPU_DISJOINT_EXT),v=ok?gl.getQueryParameter(this.q,gl.QUERY_RESULT)/1e6:0;gl.deleteQuery(this.q);this.q=null;if(v>0&&v<2e3&&this.S){this.S.gn++;this.S.gs+=v}}}
  // the frame that has just been shown took as long as the pause before this one, and its work was measured last time
  const dt=this.dt,w=this.prev;this.prev={own,bg:G.realm?.ms||0,sh:g.r.info.programs.length-this.pn,id,to:G.realm?.next&&!G.realm.next.ready?G.realm.next.id:null};const live=this.live;this.live=fly;
  if(!fly||!live||!w||dt<=0||dt>1500){if(!fly)this.avg=0;return}
  this.T+=dt/1e3;const k=`${id}|${g.q}|${Math.round(g.scale*20)*5}|${g.canvas.width} × ${g.canvas.height}`;let s=this.P.get(k);if(!s)this.P.set(k,s={n:0,t:0,own:0,max:0,st:0,gn:0,gs:0,h:new Uint32Array(BINS+1)});this.S=s;
  s.n++;s.t+=dt;s.own+=w.own;s.max=Math.max(s.max,dt);s.h[Math.min(BINS,dt/BIN|0)]++;
  if(w.id!==id||this.was&&this.was!==id)this.C.push([this.T,this.was||w.id,id,dt]);this.was=id;
  if(this.avg&&dt>25&&dt>this.avg*2.2){s.st++;this.W.push([dt,this.T,id,w]);if(this.W.length>60)this.W=this.W.sort((a,b)=>b[0]-a[0]).slice(0,30)}
  this.avg=this.avg?this.avg+(Math.min(dt,this.avg*3)-this.avg)*.05:dt}
 text(){const g=this.g,o=this.o(),c=g.canvas,gx=Object.entries(o.gx||{}),L=[],fps=ms=>ms>0?Math.round(1e3/ms):0;
  L.push('Updraft performance report',`Card: ${cardName(g.r)||'unknown'}`,`Browser: ${browserName()}, screen ${Math.round(screen.width*devicePixelRatio)} × ${Math.round(screen.height*devicePixelRatio)}`,`Graphics: ${o.quality==='auto'?`Auto, now ${levelName(g.q)}`:levelName(g.q)}, sharpness ${Math.round(g.scale*100)}%, picture ${c.width} × ${c.height}${gx.length?`, own choices ${gx.map(q=>q.join(' ')).join(', ')}`:''}`,`Measured: ${clock(this.T)} in the air since the game was opened`);
  if(this.T<1){L.push('','Nothing measured yet. Fly for a minute or two, then come back here.');return L.join('\n')}
  L.push('',pad('Where',30)+lead('time',7)+lead('average',10)+lead('slow 1%',10)+lead('slowest',10)+lead('stutters',10)+lead('game',9)+lead('card',9));
  for(const [k,s] of[...this.P].sort((a,b)=>b[1].t-a[1].t).slice(0,14)){const [id,q,sc]=k.split('|');let n=0,i=BINS;for(;i>0&&(n+=s.h[i])<s.n*.01;i--);const a=s.t/s.n;L.push(pad(`${place(id)}, ${levelName(q)}${+sc<100?` ${sc}%`:''}`,30)+lead(clock(s.t/1e3),7)+lead(fps(a)+' fps',10)+lead(fps(Math.max(a,i*BIN))+' fps',10)+lead(Math.round(s.max)+' ms',10)+lead(s.st,10)+lead((s.own/s.n).toFixed(1)+' ms',9)+lead(s.gn?(s.gs/s.gn).toFixed(1)+' ms':'-',9))}
  if(this.C.length)L.push('','Crossings: '+this.C.slice(-8).map(q=>`${place(q[1])} to ${place(q[2])} (${Math.round(q[3])} ms)`).join(', '));
  const W=this.W.sort((a,b)=>b[0]-a[0]).slice(0,12).sort((a,b)=>a[1]-b[1]);L.push('',W.length?'Largest stutters':'No stutters.');
  for(const [dt,t,id,w] of W)L.push(`${lead(clock(t),6)}  ${lead(Math.round(dt),4)} ms  ${place(id)}, game ${w.own.toFixed(0)} ms${w.bg>.5?` (${w.bg.toFixed(0)} for the next island)`:''}${w.to?`, ${place(w.to)} being made ready`:''}${w.sh>0?`, ${w.sh} new shaders`:''}${w.id!==id?', crossing':''}`);
  return L.join('\n')}
}
// true when the text is on the clipboard
export async function copyText(s){try{await navigator.clipboard.writeText(s);return true}catch{}try{const t=document.createElement('textarea');t.value=s;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();const ok=document.execCommand('copy');t.remove();return ok}catch{return false}}
