// Effects layer (the music lives in audio.js and is not touched here): long rendered loops for air, engines,
// jets, sea, forest and falls, plus recorded one-shots (CC0, see assets/CREDITS.md) under the drawn ones.
import {clamp,rng} from './util.js';
import splash from '../assets/sfx/splash.mp3';import shutter from '../assets/sfx/shutter.mp3';import boom from '../assets/sfx/boom.mp3';import thunder from '../assets/sfx/thunder.mp3';import hit from '../assets/sfx/hit.mp3';import deep from '../assets/sfx/deep.mp3';import touch from '../assets/sfx/touch.mp3';import cloth from '../assets/sfx/cloth.mp3';import whoosh from '../assets/sfx/whoosh.mp3';import pass from '../assets/sfx/pass.mp3';import pop from '../assets/sfx/pop.mp3';import latch from '../assets/sfx/latch.mp3';import metal from '../assets/sfx/metal.mp3';import drip from '../assets/sfx/drip.mp3';import ratchet from '../assets/sfx/ratchet.mp3';
const FILES={splash,shutter,boom,thunder,hit,deep,touch,cloth,whoosh,pass,pop,latch,metal,drip,ratchet};
// which recordings sit under which event: [clip, volume, rate, delay]
const LAY={splash:[['splash',.9,.8,0],['splash',.5,.55,.06]],shutter:[['shutter',.7,1,0]],boom:[['boom',.62,.9,0],['thunder',.4,1.1,.02]],cannon:[['boom',.7,.75,0],['thunder',.4,.9,.01],['metal',.18,1.4,0]],crash:[['hit',.8,.9,0],['metal',.3,1.2,.03],['deep',.5,.9,.02]],bump:[['hit',.55,1.1,0]],thud:[['deep',.7,1,0]],land:[['touch',.8,.9,0]],chute:[['cloth',1,.6,0],['whoosh',.6,.7,.08],['cloth',.8,.8,.34]],pop:[['pop',.8,1,0]],missile:[['whoosh',.8,1.2,0]],boing:[['ratchet',.25,1.5,0]],ball:[['touch',.6,.8,0]],drip:[['drip',.5,1,0]],stamp:[['latch',.8,.8,0]],ring:[['pass',.42,1.35,0]],bonus:[['pass',.42,1.5,0]],roar:[['thunder',.25,1.6,0]]};
const THIN={splash:.45,shutter:.4,boom:.6,cannon:.6,crash:.6,bump:.6,thud:.6,land:.6,chute:.5,pop:.7,missile:.7};
// render a seamless stereo loop: fn(channel random, n, rate) -> Float32Array longer by the crossfade
function loop(c,sec,fn,peak=.9){const sr=c.sampleRate,n=Math.floor(sec*sr),x=Math.floor(.35*sr),b=c.createBuffer(2,n,sr);let m=0;for(let ch=0;ch<2;ch++){const s=fn(rng(31+ch*17),n+x,sr,ch),d=b.getChannelData(ch);for(let i=0;i<n;i++){let v=s[i];if(i<x){const t=i/x;v=v*Math.sqrt(t)+s[n+i]*Math.sqrt(1-t)}d[i]=v;m=Math.max(m,Math.abs(v))}}for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<n;i++)d[i]*=peak/m}return b}
const pink=(r,n)=>{const o=new Float32Array(n);let a=0,b=0,c=0;for(let i=0;i<n;i++){const w=r()*2-1;a=.99765*a+w*.099046;b=.963*b+w*.2965164;c=.57*c+w*1.0526913;o[i]=(a+b+c+w*.1848)*.2}return o};
// slow random curve 0..1 with about `hz` turns a second
const slow=(r,n,sr,hz)=>{const st=Math.floor(sr/hz),P=[];for(let i=0;i<n/st+3;i++)P.push(r());return i=>{const q=i/st,k=q|0,f=q-k,u=f*f*(3-2*f);return P[k]*(1-u)+P[k+1]*u}};
const LOOPS={
 air:c=>loop(c,7,(r,n,sr)=>{const p=pink(r,n),g=slow(r,n,sr,1.3),h=slow(r,n,sr,7);for(let i=0;i<n;i++)p[i]*=.55+.45*g(i)+.12*h(i);return p}),
 buffet:c=>loop(c,5,(r,n,sr)=>{const o=new Float32Array(n);let l=0,m=0;const g=slow(r,n,sr,9),h=slow(r,n,sr,2);for(let i=0;i<n;i++){l+=((r()*2-1)-l)*.012;m+=(l-m)*.05;o[i]=m*Math.pow(g(i),2)*(.4+.6*h(i))}return o}),
 sail:c=>loop(c,4,(r,n,sr)=>{const o=new Float32Array(n);let t=0;while(t<n){const L=(.018+.03*r())*sr,a=.3+.7*r();let l=0;for(let i=0;i<L*3&&t+i<n;i++){l+=((r()*2-1)-l)*.28;o[t+i|0]+=l*a*Math.exp(-i/L)*Math.min(1,i/40)}t+=L*(1.1+2.2*r())}return o}),
 // two-stroke flat twin: uneven firing pulses through an exhaust and a rattling case; 24 firings a second at rate 1
 engine:c=>loop(c,2.5,(r,n,sr,ch)=>{const o=new Float32Array(n),R=rng(5);let y1=0,y2=0,z1=0,z2=0,w1=0,w2=0,l=0;const ex=new Float32Array(n);const T=sr/24;for(let k=0;k*T<n;k++){const a=(k%2?.82:1)*(.88+.24*R()),t0=Math.floor(k*T+(k%2?.04:0)*T+(R()-.5)*T*.03);for(let i=0;i<T*.5&&t0+i<n;i++)ex[t0+i]+=a*Math.exp(-i/(sr*.0022))*(1-.6*Math.exp(-i/14))-a*.3*Math.exp(-i/(sr*.008))}
  const res=(f,q)=>{const w=6.28318*f/sr,rr=Math.exp(-w/(2*q));return [2*rr*Math.cos(w),-rr*rr]};const A=res(118,3),B=res(262,4),C=res(690,5);for(let i=0;i<n;i++){const nz=(r()*2-1);l+=(nz-l)*.35;const e=ex[i]+Math.abs(ex[i])*l*.55;const a=e+A[0]*y1+A[1]*y2;y2=y1;y1=a;const b=e+B[0]*z1+B[1]*z2;z2=z1;z1=b;const d=e+C[0]*w1+C[1]*w2;w2=w1;w1=d;o[i]=Math.tanh(a*.045+b*.035+d*.022*(ch?1.15:.9)+e*.35)}return o}),
 // rotor blades slapping past, 6 a second at rate 1
 rotor:c=>loop(c,2,(r,n,sr)=>{const o=new Float32Array(n),T=sr/6;let l=0,m=0;for(let i=0;i<n;i++){const f=(i%T)/T,g=Math.exp(-Math.pow((f-.4)/.13,2))+.35*Math.exp(-Math.pow((f-.52)/.05,2));l+=((r()*2-1)-l)*.09;m+=(l-m)*.4;o[i]=m*g}return o}),
 jet:c=>loop(c,5,(r,n,sr)=>{const o=pink(r,n);let l=0,cr=0;const g=slow(r,n,sr,14);for(let i=0;i<n;i++){l+=((r()*2-1)-l)*.035;if(r()<.004)cr=(r()-.35)*1.6;cr*=.965;o[i]=Math.tanh(o[i]*.8+l*1.5*(.7+.5*g(i))+cr*.55)}return o}),
 whine:c=>loop(c,3,(r,n,sr)=>{const o=new Float32Array(n);let p=0,q=0;const g=slow(r,n,sr,3);for(let i=0;i<n;i++){const f=1480*(1+.006*g(i));p+=f/sr;q+=f*1.503/sr;o[i]=Math.sin(p*6.28318)*.6+Math.sin(q*6.28318)*.3+(r()*2-1)*.12}return o}),
 // breakers: hiss swelling and drawing back over a low rumble
 surf:c=>loop(c,16,(r,n,sr,ch)=>{const o=pink(r,n),T=n/3;let l=0,h=0;for(let i=0;i<n;i++){const f=((i/T+ch*.13)%1),e=f<.22?Math.pow(f/.22,2.2):Math.exp(-(f-.22)*4.2);const w=r()*2-1;h+=(w-h)*(.18+.5*e);l+=(w-l)*.02;o[i]=h*e*.6+l*(.35+.7*e)+o[i]*.09}return o}),
 leaves:c=>loop(c,9,(r,n,sr)=>{const o=new Float32Array(n),g=slow(r,n,sr,.6),k=slow(r,n,sr,11);let a=0,b=0;for(let i=0;i<n;i++){const w=r()*2-1;a+=(w-a)*.5;b+=(a-b)*.08;o[i]=(a-b)*(.2+.8*g(i)*g(i))*(.6+.6*k(i))}return o}),
 // steady rain: a soft hiss under thousands of small ticks
 rain:c=>loop(c,6,(r,n,sr)=>{const o=pink(r,n);let a=0,h=0;const g=slow(r,n,sr,1.1);for(let i=0;i<n;i++){const w=r()*2-1;a+=(w-a)*.6;h+=(a-h)*.12;if(r()<.0032){const A=(.25+.75*r())*(r()<.5?-1:1),f=.25+r()*.5,L=50+r()*110;for(let j=0;j<L*4&&i+j<n;j++)o[i+j]+=A*.5*Math.sin(j*f)*Math.exp(-j/L)}o[i]=o[i]*.35+(a-h)*.42*(.8+.3*g(i))}return o}),
 // wind in the wires: noise through two wandering whistles
 howl:c=>loop(c,11,(r,n,sr,ch)=>{const o=new Float32Array(n),g=slow(r,n,sr,.45),k=slow(r,n,sr,.8),q=slow(r,n,sr,2.2);let a1=0,a2=0,b1=0,b2=0,l=0;for(let i=0;i<n;i++){const w=r()*2-1,e=.15+.85*g(i)*g(i),f1=6.28318*(230+260*g(i)+30*ch)/sr,f2=6.28318*(520+420*k(i))/sr,R1=.9965,R2=.9955;const a=w*.03+2*R1*Math.cos(f1)*a1-R1*R1*a2;a2=a1;a1=a;const b=w*.03+2*R2*Math.cos(f2)*b1-R2*R2*b2;b2=b1;b1=b;l+=(w-l)*.03;o[i]=(a*.8+b*.3*k(i))*e+l*(.5+.7*e)*(.8+.3*q(i))}return o}),
 falls:c=>loop(c,6,(r,n,sr)=>{const o=pink(r,n);let l=0;const g=slow(r,n,sr,22);for(let i=0;i<n;i++){l+=((r()*2-1)-l)*.05;o[i]=o[i]*(.8+.35*g(i))+l*.9}return o}),
};
export function sfxInit(A){const c=A.c,L=A.loop;A.smp={};for(const k in FILES){const u=FILES[k];try{const p=c.decodeAudioData(u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength),b=>{A.smp[k]=b},()=>{});p?.catch?.(()=>{})}catch{}}
 // rendered a piece at a time so starting the game never stalls
 const todo=Object.keys(LOOPS);const mk=(k,type='lowpass',f=18000,q=.5)=>{const s=c.createBufferSource();s.buffer=LOOPS[k](c);s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(A.sfx);s.start(0,Math.random()*1.5);L[k]={s,b,g}};
 const step=()=>{const k=todo.shift();if(!k)return;mk(k);if(typeof c.startRendering==='function')step();else setTimeout(step,25)};step()}
export function sfxFlight(A,s){const c=A.c,t=c.currentTime,L=A.loop,set=(k,v,f,r)=>{const o=L[k];if(!o)return;o.g.gain.setTargetAtTime(v,t,.09);if(f)o.b.frequency.setTargetAtTime(f,t,.09);if(r)o.s.playbackRate.setTargetAtTime(r,t,.12)};
 const on=s.on?1:0,w=clamp((s.speed||0)/45),e=s.eng,j=s.jet||0,amb=on*(1-.6*w);
 set('air',on*(.03+w*w*.75),350+w*w*7500,.75+w*.6);set('buffet',on*w*w*.8,900,.8+w*.7);set('sail',s.kind==='glider'||s.kind==='diver'||s.kind==='bird'?on*clamp(w*1.3-.12)*.3:0,500+w*3800,.7+w*.8);
 set('engine',e!==undefined&&on?.075+.12*e:0,500+e*5200,(.62+.95*(e||0)));set('rotor',e!==undefined&&on?clamp((s.rpm??1))*.26:0,420+w*500,.7+.7*(s.rpm??1));
 set('jet',on*Math.pow(j,.7)*.62,500+j*6500,.8+j*.35);set('whine',on*j*.045,9000,.7+j*.5);
 set('rain',on*Math.pow(s.rainS||0,.7)*.6,2200+(s.rainS||0)*9000);set('howl',on*(s.windS||0)*.72,700+(s.windS||0)*3600,.85+(s.windS||0)*.3);
 set('surf',on*(s.surf||0)*.36*(1-.4*w),1200+(s.surf||0)*7000);set('leaves',amb*(s.trees||0)*.3,6500);set('falls',on*(s.falls||0)*.45,500+(s.falls||0)*6000)}
// play the recordings for an event; returns how loud the drawn version should still be
export function sfxLayer(A,k,a){const l=LAY[k];if(!l)return 1;let n=0;for(const [f,v,r,d] of l){const b=A.smp?.[f];if(!b)continue;n++;const c=A.c,s=c.createBufferSource();s.buffer=b;s.playbackRate.value=r*(.94+.12*Math.random());const g=c.createGain();g.gain.value=v*(k==='land'?clamp(.35+a/8):k==='drip'?a:1);s.connect(g);g.connect(A.sfx);g.connect(A.sfxRev);s.start(c.currentTime+.005+d)}return n?THIN[k]||1:1}
// thunder that arrives late and duller the further off the strike was
export function sfxThunder(A,d){const c=A.c,t=c.currentTime,k=clamp(1.25-d/3200,.18,1),b=A.smp?.thunder,far=clamp(d/2800);const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=420+(1-far)*(1-far)*7000;f.connect(A.sfx);const w=c.createGain();w.gain.value=.5;f.connect(w);w.connect(A.sfxRev);
 if(b)for(const [r,v,o] of d<1200?[[1,.95,0],[.62,.8,.12],[.45,.6,.9]]:[[.6,.7,0],[.42,.75,.5],[.34,.5,1.6]]){const s=c.createBufferSource();s.buffer=b;s.playbackRate.value=r*(.93+.14*Math.random());const g=c.createGain();g.gain.value=v*k*.72;s.connect(g);g.connect(f);s.start(t+.01+o)}}
