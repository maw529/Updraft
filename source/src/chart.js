// The sea between the islands: the chart you can unfold, names on the horizon, the trade wind that carries you across, and the edge of the known world.
import {REGIONS} from './islands.js';
import {AT,org,outside} from './realm.js';
import {Save} from './extras.js';
import {TAU,clamp,ss,hyp,damp} from './util.js';
const F='"Bricolage Grotesque Variable",sans-serif',DF='"Dela Gothic One",sans-serif';
const known=(G,id)=>!REGIONS[id].hidden||G.save.places?.[id]||G.save.opts.all;
export const BOX={x0:-10600,x1:13600,z0:-9800,z1:9400};
// how far outside every island a point of the sea is
export const offshore=(X,Z)=>{let m=1e9;for(const id in AT)m=Math.min(m,outside(id,X,Z));return m};
const freeAir=G=>G.m?.free&&!G.m.race&&!G.m.show&&G.realm.free;
export const chartPart={
 // paper chart; from: where to go back to
 chart(){if(!this.m)return;this.mode='pause';this.au.silence();this.au.setDuck(.45);const L=Object.keys(AT).filter(id=>known(this,id));
  this.show(`<div class="chart fade"><div class="pg"><canvas></canvas>${L.map(id=>{const [x,z]=this.chXY(AT[id][0],AT[id][1]+REGIONS[id].size*.3);return `<button class="pin ${this.course===id?'on':''} ${REGIONS[id].small?'sm':''}" style="left:${x*100}%;top:${z*100}%" data-a="course:${id}"><b>${REGIONS[id].name}</b><small>${id===this.w.id?'You are here':this.kmTo(id)}</small></button>`}).join('')}</div><footer><p>${this.course?`Course set for ${REGIONS[this.course].name}. Follow the marker.`:'Pick an island to set a course for it.'}</p><button class="btn pri" data-a="resume" data-f>Keep flying</button></footer></div>`);this.back=()=>this.resume();this.chartDraw(this.ui.querySelector('canvas'))},
 kmTo(id){const a=org(this.w.id),p=this.m.v.p,d=hyp(p.x+a[0]-AT[id][0],p.z+a[1]-AT[id][1]);return `${(d/1000).toFixed(1)} km`},
 chXY(X,Z){return [(X-BOX.x0)/(BOX.x1-BOX.x0),(Z-BOX.z0)/(BOX.z1-BOX.z0)]},
 setCourse(id){const same=this.course===id||id===this.w.id;this.course=same?null:id;this.au.fx('ui');this.mode='fly';this.chart();const b=this.ui.querySelector('[data-a="resume"]');if(b)this.focus(b)},
 chartDraw(c){const W=c.width=1500,H=c.height=Math.round(W*(BOX.z1-BOX.z0)/(BOX.x1-BOX.x0)),g=c.getContext('2d'),k=W/(BOX.x1-BOX.x0),P=(X,Z)=>[(X-BOX.x0)*k,(Z-BOX.z0)*k];const s=g.createRadialGradient(W*.5,H*.45,80,W*.5,H*.5,W*.7);s.addColorStop(0,'#2a86ad');s.addColorStop(1,'#175a80');g.fillStyle=s;g.fillRect(0,0,W,H);
  g.strokeStyle='rgba(255,250,240,.11)';g.lineWidth=1;for(let x=Math.ceil(BOX.x0/2000)*2000;x<BOX.x1;x+=2000){g.beginPath();g.moveTo(P(x,0)[0],0);g.lineTo(P(x,0)[0],H);g.stroke()}for(let z=Math.ceil(BOX.z0/2000)*2000;z<BOX.z1;z+=2000){g.beginPath();g.moveTo(0,P(0,z)[1]);g.lineTo(W,P(0,z)[1]);g.stroke()}
  // the trade winds, as sailors draw them
  g.lineCap='round';const ids=Object.keys(AT).filter(id=>known(this,id));for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const a=AT[ids[i]],b=AT[ids[j]],l=hyp(b[0]-a[0],b[1]-a[1]);if(l>8200)continue;const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,r0=REGIONS[ids[i]].size*.42,r1=REGIONS[ids[j]].size*.42;g.strokeStyle='rgba(255,250,240,.3)';g.lineWidth=3;g.setLineDash([2,12]);g.beginPath();g.moveTo(...P(a[0]+ux*r0,a[1]+uz*r0));g.lineTo(...P(b[0]-ux*r1,b[1]-uz*r1));g.stroke();g.setLineDash([])}
  for(const id of ids){const im=this.far.map?.[id],D=REGIONS[id].size,[x,y]=P(AT[id][0]-D/2,AT[id][1]-D/2);if(im)g.drawImage(im,x,y,D*k,D*k)}
  // where it rains just now
  for(const q of this.skies.marks()){const [x,y]=P(...q.p),R=q.R*k*.8,dk={storm:'52,62,84',rain:'96,112,132',shower:'150,166,182',mist:'225,232,238',breezy:'240,246,250'}[q.k],al=q.k==='breezy'?.16:q.k==='mist'?.34:.5;for(let i=0;i<9;i++){const a=i*2.4,d=Math.sqrt(i/9)*R*.62,X=x+Math.cos(a)*d*1.3,Y=y+Math.sin(a)*d*.75,r=R*(.34+.1*(i%3)),e=g.createRadialGradient(X,Y,0,X,Y,r);e.addColorStop(0,`rgba(${dk},${al})`);e.addColorStop(1,`rgba(${dk},0)`);g.fillStyle=e;g.beginPath();g.arc(X,Y,r,0,TAU);g.fill()}if(q.k!=='mist'&&q.k!=='breezy'){g.strokeStyle='rgba(225,238,250,.55)';g.lineWidth=3;g.beginPath();for(let i=0;i<9;i++){const X=x+(i%3-1)*26+(i/3|0)*8,Y=y+((i/3|0)-1)*24;g.moveTo(X,Y);g.lineTo(X-6,Y+14)}g.stroke()}if(q.k==='storm'){g.fillStyle='#ffd23f';g.beginPath();g.moveTo(x+4,y-26);g.lineTo(x-14,y+8);g.lineTo(x-1,y+8);g.lineTo(x-8,y+32);g.lineTo(x+16,y-6);g.lineTo(x+3,y-6);g.closePath();g.fill()}}
  // compass rose
  g.save();g.translate(W-118,H-122);for(let i=0;i<16;i++){const a=i/16*TAU,R=i%4===0?86:i%2===0?58:38;g.save();g.rotate(a);g.fillStyle='#fffaf0';g.beginPath();g.moveTo(0,-R);g.lineTo(9,-14);g.lineTo(0,0);g.closePath();g.fill();g.fillStyle='rgba(20,46,70,.75)';g.beginPath();g.moveTo(0,-R);g.lineTo(-9,-14);g.lineTo(0,0);g.closePath();g.fill();g.restore()}g.fillStyle='#fffaf0';g.font=`400 26px ${DF}`;g.textAlign='center';g.fillText('N',0,-92);g.restore();
  // the way flown, and the flyer
  const T=this.wake||[];if(T.length>1){g.strokeStyle='#ffd23f';g.lineWidth=4;g.lineJoin='round';g.beginPath();T.forEach((q,i)=>i?g.lineTo(...P(...q)):g.moveTo(...P(...q)));g.stroke()}
  const a=org(this.w.id),v=this.m.v,q=P(v.p.x+a[0],v.p.z+a[1]);if(this.course){const t=P(...AT[this.course]);g.strokeStyle='#ff7a4d';g.setLineDash([14,10]);g.lineWidth=5;g.beginPath();g.moveTo(...q);g.lineTo(...t);g.stroke();g.setLineDash([])}
  g.translate(...q);g.rotate(v.h||0);g.fillStyle='#ff5a3c';g.strokeStyle='#fffaf0';g.lineWidth=5;g.beginPath();g.moveTo(0,-26);g.lineTo(17,20);g.lineTo(0,9);g.lineTo(-17,20);g.closePath();g.stroke();g.fill()},
 // each step of a free flight: wind over open water, the edge, and the wake on the chart
 seaStep(dt){const v=this.m.v,p=v.p,a=org(this.w.id),X=p.x+a[0],Z=p.z+a[1],off=offshore(X,Z);if(this.course===this.w.id&&outside(this.w.id,X,Z)<-400){this.toast(`Course done: ${this.w.def.name}`,{l:2.4});this.course=null}
  // the trade wind runs with you, whichever way you point: crossings stay short even for slow rides
  const on=v.grounded||v.crashed?0:ss(-150,650,off)*ss(6,30,p.y);this.trade=damp(this.trade||0,on,.8,dt);const sp=hyp(v.v.x,v.v.z);if(this.trade>.01&&sp>3){const k=this.trade*Math.max(1.15*sp,34)/sp*dt;p.x+=v.v.x*k;p.z+=v.v.z*k;if(v.kind==='glider'||v.kind==='bird'){if(p.y<240)p.y+=this.trade*2.4*dt}}
  if(this.trade>.6&&!this.tradeSaid){this.tradeSaid=true;this.toast('You\'re in the trade wind. It blows whichever way you point.',{l:4})}else if(this.trade<.05)this.tradeSaid=false;
  // the edge of the chart
  const ex=Math.max(BOX.x0-X,X-BOX.x1,BOX.z0-Z,Z-BOX.z1);if(ex>-700){const k=clamp((ex+700)/900),cx=clamp(X,BOX.x0+1500,BOX.x1-1500)-X,cz=clamp(Z,BOX.z0+1500,BOX.z1-1500)-Z,l=hyp(cx,cz)||1;p.x+=cx/l*k*170*dt;p.z+=cz/l*k*170*dt;if(!this.edgeSaid){this.edgeSaid=true;this.toast('That\'s the edge of the chart. The wind turns you round.',{l:4})}}else if(ex<-1500)this.edgeSaid=false;
  this.wkT=(this.wkT||0)+dt;if(this.wkT>2){this.wkT=0;const T=this.wake||(this.wake=[]),e=T[T.length-1];if(!e||hyp(e[0]-X,e[1]-Z)>60){T.push([X,Z]);if(T.length>900)T.splice(0,300)}}
  const id=this.w.id;if(outside(id,X,Z)<-REGIONS[id].size*.12&&!this.save.places?.[id]){(this.save.places||(this.save.places={}))[id]=1;Save.save()}},
 // names over the islands on the horizon and the course marker
 seaMarks(H_,W,H){if(!freeAir(this)||this.m.v.crashed)return;const v=this.m.v,a=org(this.w.id),X=v.p.x+a[0],Z=v.p.z+a[1],out=ss(-900,100,offshore(X,Z)),g=H_.g;for(const id in AT){if(id===this.w.id&&!(out>.9)||!known(this,id))continue;const on=this.course===id;const k=on?1:out*.85;if(k<.05)continue;const x=AT[id][0]-a[0],z=AT[id][1]-a[1],d=hyp(x-v.p.x,z-v.p.z);if(d<REGIONS[id].size*.45)continue;const top=(this.far.top?.[id]||200)*.8+40,s=H_.proj(this,x,top,z,W,H);
   if(!s.b&&s.x>40&&s.x<W-40){g.globalAlpha=k;const y=clamp(s.y-26,64,H-150);H_.text(REGIONS[id].name,s.x,y,16,on?'#ffd23f':'#fffaf0','center',F,700);H_.text(`${(d/1000).toFixed(1)} km`,s.x,y+17,13,on?'#ffd23f':'#e8eef2','center',F,600);if(on){g.fillStyle='#ffd23f';g.strokeStyle='rgba(12,32,54,.75)';g.lineWidth=3;g.beginPath();g.moveTo(s.x-8,y+24);g.lineTo(s.x+8,y+24);g.lineTo(s.x,y+35);g.closePath();g.stroke();g.fill()}g.globalAlpha=1}
   else if(on){let t=Math.atan2(x-v.p.x,-(z-v.p.z))-this.ch;t=Math.atan2(Math.sin(t),Math.cos(t));const r=t>0,xx=r?W-46:46,y=H*.5;g.save();g.translate(xx,y);g.scale(r?1:-1,1);g.fillStyle='#ffd23f';g.strokeStyle='rgba(12,32,54,.75)';g.lineWidth=4;g.beginPath();g.moveTo(20,0);g.lineTo(-10,14);g.lineTo(-3,0);g.lineTo(-10,-14);g.closePath();g.stroke();g.fill();g.restore();H_.text(REGIONS[id].name,r?W-20:20,y+34,14,'#fffaf0',r?'right':'left',F,700)}}}
};
