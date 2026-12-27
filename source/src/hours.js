// The moving hour of Free flight: the sun crosses the sky, sets, the moon takes over, and it all comes round again.
// One day takes 23 minutes. Everything here is a blend of the six fixed hours in gfx.js, so each of those still looks as it always did.
import * as THREE from 'three';
import {TOD,U,deriveTOD} from './gfx.js';
import {D2R,clamp,lerp} from './util.js';
// clock hour, seconds until the next key, light, height and bearing of the sun or moon, how much of its light is left
const K=[
 [6.2,85,'dusk',4,74,1,'dawn'],[7.6,230,'morning',20,85,1],[12.5,220,'day',44,140,1],[15.6,190,'day',37,214,1],[18,150,'golden',14,262,1],[19.4,58,'dusk',4.5,280,1],[20.1,0,'eve',-2.2,285,0],
 [20.1,72,'eve',10,128,0],[21.3,105,'night',28,160,1],[0.8,120,'night',38,205,1],[3.8,75,'night',22,244,1],[5.2,0,'late',9,257,0],[5.2,75,'late',-2.2,68,0]];
const LEN=K.reduce((s,k)=>s+k[1],0),AT=[];K.reduce((s,k,i)=>(AT[i]=s,s+k[1]),0);
const mixC=(a,b,k)=>a.clone().lerp(b,k);
export function mixTOD(a,b,k){const o={};for(const q in a)o[q]=a[q]?.isColor?mixC(a[q],b[q],k):typeof a[q]==='number'?lerp(a[q],b[q],k):k<.5?a[q]:b[q];return o}
let R=null;// the lights at each key
function lights(){if(R)return R;const D=Object.fromEntries(Object.keys(TOD).map(k=>[k,deriveTOD(k)])),C=(h)=>new THREE.Color(h);
 // dawn is dusk turned cooler and pinker; eve and late lie between dusk or dawn and the night
 D.dawn={...D.dusk,sun:C('#ffb091'),hor:C('#d9aeb4'),zen:C('#34508a'),cloud:C('#ffc6bc'),cshade:C('#6d6c98'),night:.42};
 // a moon to fly by: a touch brighter than the fixed night
 D.night={...D.night,amb:.6,si:1.15,exp:1.42};
 D.eve=mixTOD(D.dusk,D.night,.62);D.late=mixTOD(D.dawn,D.night,.66);
 return R=K.map(k=>{const q={...D[k[6]||k[2]]};q.si*=k[5];if(!k[5]){q.glow=C('#000');q.up=C('#000')}return q})}
export class Hours{
 constructor(gfx){this.gfx=gfx;this.on=false;this.t=0;this.f=0;this.envT=0;this.bakeT=0;this.shadeAt=new THREE.Vector3();this.job=null}
 // seconds into the day for an hour of the clock, and back
 seek(h){let b=0,bd=1e9;for(let s=0;s<LEN;s+=2){this.t=s;const d=Math.abs(((this.clock-h+36)%24)-12);if(d<bd)bd=d,b=s}this.t=b}
 at(){let i=K.length-1;while(i&&AT[i]>this.t)i--;while(!K[i][1])i++;return [i,(i+1)%K.length,(this.t-AT[i])/K[i][1]]}
 get clock(){const [i,j,k]=this.at(),d=(K[j][0]-K[i][0]+24)%24;return (K[i][0]+d*k)%24}
 get name(){const h=this.clock;return h<5.4||h>=20.6?'night':h<6.8||h>=19?'dusk':h<10?'morning':h<17?'day':'golden'}
 get label(){const h=this.clock,m=Math.floor(h*4)*15;return `${(Math.floor(m/60)+11)%12+1}:${String(m%60).padStart(2,'0')} ${m>=720?'pm':'am'}`}
 start(h,w){this.on=true;this.seek(h);this.apply();this.gfx.sunOn(w.env);this.gfx.glare();w.shade();this.shadeAt.copy(U.uSun.value);this.job=this.slow=null;this.envT=this.bakeT=0}
 stop(){this.on=false;this.job=this.slow=null}
 go(w,J){this.slow={w,J}}
 apply(){const [i,j,k]=this.at(),L=lights(),a=K[i],b=K[j],o=mixTOD(L[i],L[j],k);o.el=lerp(a[3],b[3],k);let d=b[4]-a[4];if(d>180)d-=360;if(d<-180)d+=360;o.az=a[4]+d*k;this.gfx.light(o,this.name)}
 // near: the region being built or drawn beside this one
 step(dt,w,near){if(!this.on)return;this.t=(this.t+dt)%LEN;const low=!this.gfx.Q.tex;if(++this.f%3===0)this.apply();
  this.bakeT+=dt;this.envT+=dt;const S=U.uSun.value,off=v=>v?Math.acos(clamp(v.dot(S)/v.length(),-1,1))/D2R:99,lit=this.gfx.tod.si>.05;
  // each of them is spread over some pictures
  if(this.slow){const q=this.slow;if(q.w&&q.w!==w&&q.w!==near||q.J.next().done)this.slow=null;return}
  // hillside light and mountain shadows, then the glow of the sky, then the shadows of trees and houses: never two in one frame
  if(this.bakeT>(low?16:7)&&off(w.env.sunAt)>(low?5:1.8)&&lit){this.bakeT=0;this.go(w,this.gfx.sunSlow(w.env));return}
  if(near?.env&&near.root.visible&&this.bakeT>3&&off(near.env.sunAt)>(low?9:4)&&lit){this.bakeT=0;this.go(near,this.gfx.sunSlow(near.env));return}
  if(this.envT>(low?24:9)){this.envT=0;this.go(null,this.gfx.glareSlow());return}
  if(this.job){if(this.f%2===0&&this.job.next().done)this.job=null}else if(this.jobW!==w||off(this.shadeAt)>(low?12:6)&&lit){this.jobW=w;this.shadeAt.copy(S);this.job=w.shadeJob()}}
}
