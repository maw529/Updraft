// Air races: a closed course on every island, five rival pilots, and the rules. No rendering here; src/raceview.js draws it.
import {clamp,lerp,damp,ss,hyp,rng,wrapPi,TAU} from './util.js';
const G=9.81;
// Points on each course: [x, z, height above ground] or [x, z, height, 1] for a height above the sea. 'c' follows the cave, 'g' marks a gate.
const cave=(a,b,st=1)=>w=>{const T=w.def.tunnel.pts,o=[];for(let i=a;st>0?i<=b:i>=b;i+=st)o.push([T[i][0],T[i][2],T[i][1]+1,2]);return o};
export const COURSES={
 marisol:{name:'Castle Run',say:'Through the old aqueduct, round the castle towers, down the river valley and home around the bay.',tod:'golden',laps:2,
  pts:()=>[[625,640,24,'g'],[592,480,20],[577.5,300,20,'g',{y:41,r:13}],[580,150,24],[590,20,28,'g'],[550,-100,36],[462,-215,34,'g'],[340,-190,30],[220,-80,26,'g'],[80,10,24],[-25,120,20,'g'],[-85,320,20],[-230,430,18,'g'],[-310,600,18],[-317,800,16,'g'],[-300,1010,14],[-190,1240,16,'g'],[40,1390,18],[250,1400,16,'g'],[470,1230,20],[590,960,22,'g'],[630,800,24]]},
 frost:{name:'Gorge Dash',say:'Up the frozen gorge between walls four hundred metres high, then over the ridge and down through the village.',tod:'day',laps:2,
  pts:()=>[[-330,1080,30,'g'],[-110,1230,26],[70,1150,30],[72,1010,26,'g'],[15,800,24],[0,690,22,'g'],[-110,590,22],[-205,450,22,'g'],[-185,340,22],[-80,240,22],[30,140,20,'g'],[30,10,20],[-50,-120,22,'g'],[-130,-190,24],[-250,-235,28,'g'],[-395,-170,36],[-510,-60,34,'g'],[-640,110,28],[-740,320,26,'g'],[-720,560,24],[-600,780,30,'g'],[-520,900,34],[-440,1010,32]]},
 mikazuki:{name:'Dragon’s Throat',say:'Skim the lagoon, thread the great gate, and dive into the glowing cave. Lights on.',tod:'morning',laps:2,
  pts:w=>[[-220,40,14,'g'],[-60,20,12],[45,-90,12,'g'],[60,-260,11,'g',{y:10,r:10}],[40,-420,14],[-80,-560,20,'g'],[-230,-520,22],[-335,-405,18],[-405,-330,14],[-470,-335,10],[-505,-385,9,2],...cave(0,w.def.tunnel.pts.length-1)(w),[-830,-1530,14,'g'],[-960,-1570,20],[-1230,-1420,24,'g'],[-1330,-1130,30],[-1290,-760,26,'g'],[-1240,-420,26],[-1180,-180,34,'g'],[-1060,60,30],[-860,200,30,'g'],[-640,220,28],[-430,130,24,'g']]},
 nation:{name:'Canyon Classic',say:'Under the great red bridge, along the coast, and flat out down the canyon with the river for a road.',tod:'golden',laps:2,
  pts:()=>[[-1700,560,26,'g'],[-1625,400,24],[-1590,290,22,'g'],[-1535,176,18],[-1478,155,18,'g'],[-1405,190,18],[-1360,166,18,'g'],[-1318,100,18],[-1282,10,18,'g'],[-1238,-60,20],[-1150,-170,28,'g'],[-1170,-330,32],[-1300,-440,36,'g'],[-1520,-430,34],[-1720,-330,34,'g'],[-1880,-250,30],[-2030,-228,40],[-2150,-228,18,'g',{y:19}],[-2289,-230,17,'g',{y:17}],[-2420,-200,16],[-2480,-60,16,'g'],[-2440,170,16],[-2300,400,18,'g'],[-2080,590,20],[-1840,650,24]]},
 ixkaan:{name:'The Sunken River',say:'Low over the plaza, down into the great cenote, along the river under the jungle and out through the stone jaws.',tod:'day',laps:2,
  pts:w=>[[560,700,28,'g'],[440,480,26],[290,300,24,'g'],[130,110,24],[10,-60,26,'g'],[-20,-250,28],[40,-400,28,'g'],[180,-470,24],[285,-520,16],[338,-578,8,'g',{y:49}],...cave(0,w.def.tunnel.pts.length-1)(w),[690,-1190,10,2],[738,-1290,14,'g'],[860,-1450,20],[1080,-1440,22,'g'],[1290,-1240,20],[1420,-960,20,'g'],[1450,-650,22],[1370,-370,26,'g'],[1290,-150,26],[1225,130,24,'g'],[1170,410,32],[1030,640,26,'g'],[830,790,26],[670,790,26]]}};
export const ROUNDS=['marisol','mikazuki','frost','nation','ixkaan'];
// closed centripetal curve through the points, sampled evenly
function curve(P,ds){const n=P.length,o=[];const at=(a,b,c,d,t)=>{const k=(p,q)=>Math.pow(Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]),.5)||1e-3,t0=0,t1=t0+k(a,b),t2=t1+k(b,c),t3=t2+k(c,d),T=lerp(t1,t2,t),L=(p,q,u,v)=>p.map((x,i)=>x*(v-T)/(v-u)+q[i]*(T-u)/(v-u));const A=L(a,b,t0,t1),B=L(b,c,t1,t2),C=L(c,d,t2,t3);return L(L(A,B,t0,t2),L(B,C,t1,t3),t1,t2)};
 const raw=[];for(let i=0;i<n;i++)for(let k=0;k<24;k++)raw.push([...at(P[(i+n-1)%n],P[i],P[(i+1)%n],P[(i+2)%n],k/24),i+k/24]);
 let L=0;const S=[0];for(let i=1;i<=raw.length;i++){const a=raw[i-1],b=raw[i%raw.length];L+=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);S.push(L)}
 const m=Math.round(L/ds);let j=0;for(let i=0;i<m;i++){const s=i*L/m;while(S[j+1]<s)j++;const f=(s-S[j])/(S[j+1]-S[j]||1),a=raw[j],b=raw[(j+1)%raw.length],ub=j+1===raw.length?n:b[3];o.push([lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f),lerp(a[3],ub,f)])}return {o,L}}
export class Course{
 constructor(w,id=w.id){const C=this.c=COURSES[id];this.id=id;this.w=w;const g=(x,z)=>Math.max(0,w.hf.at(x,z)),raw=C.pts(w),P=[],fix=[],mark=[];
  for(const p of raw){const abs=p[3]===2,o=p[4]||{};P.push([p[0],abs?p[2]:o.y??g(p[0],p[1])+p[2],p[1]]);fix.push(abs?2:o.y!==undefined?1:0);mark.push(p[3]==='g'?o:null)}
  const {o,L}=curve(P,6),n=this.n=o.length;this.L=L;this.ds=L/n;
  // lift the line clear of the ground, keep climbs gentle enough to fly, then smooth out the joins
  const free=o.map(q=>{const a=fix[Math.floor(q[3])%fix.length],b=fix[Math.ceil(q[3])%fix.length];return a!==2&&b!==2&&!w.inTunnel({x:q[0],y:q[1],z:q[2]})}),pin=o.map(q=>{const k=Math.round(q[3])%fix.length;return fix[k]===1&&Math.abs(q[3]-Math.round(q[3]))<.35}),low=o.map(q=>{let m=0;for(let a=0;a<8;a++)m=Math.max(m,g(q[0]+Math.cos(a*TAU/8)*13,q[2]+Math.sin(a*TAU/8)*13));return m+14});
  const y=o.map((q,i)=>free[i]&&!pin[i]?Math.max(q[1],low[i]):q[1]),K=.35*this.ds;for(let r=0;r<3;r++)for(let i=0;i<n*2;i++){const a=i%n,b=(i+1)%n;if(free[b]&&!pin[b])y[b]=Math.max(y[b],y[a]-K);const c=(2*n-i)%n,d=(2*n-i-1+n)%n;if(free[d]&&!pin[d])y[d]=Math.max(y[d],y[c]-K)}
  for(let r=0;r<10;r++){const z=y.slice();for(let i=0;i<n;i++)if(free[i]){const m=(z[(i+n-2)%n]+z[(i+n-1)%n]+z[i]+z[(i+1)%n]+z[(i+2)%n])/5;y[i]=pin[i]?lerp(z[i],m,.3):Math.max(m,low[i]-4)}}
  this.p=o.map((q,i)=>[q[0],y[i],q[2]]);this.cave=o.map((q,i)=>!!w.inTunnel({x:q[0],y:y[i],z:q[2]}));
  {const hot=this.p.map(q=>!!w.solids.hit(q[0],q[1],q[2],17));this.tight=hot.map((_,i)=>{for(let k=-9;k<=5;k++)if(hot[(i-k+n)%n])return true;return false})}
  // direction, how hard it bends (1/radius) and the speed that bend allows, looking ahead for braking
  this.d=this.p.map((_,i)=>{const a=this.p[(i+n-1)%n],b=this.p[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);return [(b[0]-a[0])/l,(b[1]-a[1])/l,(b[2]-a[2])/l]});
  this.k=this.d.map((_,i)=>{const a=this.d[(i+n-3)%n],b=this.d[(i+3)%n];return wrapPi(Math.atan2(b[0],-b[2])-Math.atan2(a[0],-a[2]))/(6*this.ds)});
  this.vm=this.k.map((k,i)=>Math.min(90,Math.sqrt(G*4.3/Math.max(Math.abs(k),1e-4)))*(this.cave[i]?.96:1));for(let r=0;r<2;r++)for(let i=n-1;i>=0;i--)this.vm[i]=Math.min(this.vm[i],Math.sqrt(this.vm[(i+1)%n]**2+2*9*this.ds));
  // gates sit on the line, square to it
  this.gates=[];o.forEach((q,i)=>{const k=Math.round(q[3])%fix.length;if(mark[k]&&!this.gates.some(a=>a.k===k)){let b=i;for(let j=i;j<i+30&&j<n;j++)if(Math.abs(o[j][3]-k)<Math.abs(o[b][3]-k))b=j;if(k===0)b=0;this.gates.push({k,i:b,s:b*this.ds,r:mark[k].r||15})}});
  for(let i=0;i<n;i++)if(this.cave[i]&&!this.gates.some(a=>Math.abs(a.i-i)*this.ds<130||a.k>1e3&&Math.abs(a.i-i)*this.ds<170))this.gates.push({k:1e4+i,i,s:i*this.ds,r:12,cave:true});
  this.gates.sort((a,b)=>a.i-b.i);this.gates.forEach((a,j)=>{a.j=j;a.p=this.p[a.i];const d=this.d[a.i];a.d=d;a.h=Math.atan2(d[0],-d[2])})}
 at(s){const f=(((s%this.L)+this.L)%this.L)/this.ds,i=f|0,t=f-i,a=this.p[i%this.n],b=this.p[(i+1)%this.n],c=this.d[i%this.n],d=this.d[(i+1)%this.n],q=(A,B)=>[lerp(A[0],B[0],t),lerp(A[1],B[1],t),lerp(A[2],B[2],t)];return {p:q(a,b),d:q(c,d),k:lerp(this.k[i%this.n],this.k[(i+1)%this.n],t),vm:this.vm[i%this.n],cave:this.cave[i%this.n],tight:this.tight[i%this.n]}}
 // where along the course a place is, looking near the last answer first
 find(p,s0,wide){let b=1e18,bi=0;const n=this.n,c=Math.round(s0/this.ds),R=wide?n>>1:22;for(let k=-R;k<=R;k++){const i=((c+k)%n+n)%n,q=this.p[i],d=(p.x-q[0])**2+(p.y-q[1])**2+(p.z-q[2])**2;if(d<b){b=d;bi=i}}const q=this.p[bi],d=this.d[bi];return {s:((bi*this.ds+(p.x-q[0])*d[0]+(p.y-q[1])*d[1]+(p.z-q[2])*d[2])%this.L+this.L)%this.L,off:Math.sqrt(b)}}}
// The other five. v: top speed, turn: nerve in the bends, cave: nerve underground, and how the race usually goes for them.
export const RIVALS=[
 {id:'osprey',name:'Osprey',like:'kestrel',bio:'Five-time champion. Fast everywhere, but hates the dark.',v:1.02,turn:1.0,cave:.86,early:1,late:1.01,wob:2,liv:['#1c2340','#e8e4d8','#c9a227'],
  say:{pass:['Mind your wing tips.','You left the door open.'],passed:['Enjoy it while it lasts.','Not bad. Not over, either.'],win:'As expected.',lose:'I\'ll want to see that on film.'},look:{skin:'#c08457',face:'square',hair:'short',hairC:'#d9d6cf',beard:'none',head:'leather',headC:'#20222a',headT:'#c9a227',wear:'on',lens:'#31414d',scarf:'long',scarfP:'plain',scarfC:'#e8e4d8',scarfT:'#c9a227',outfit:'bomber',top:'#2b3350',legs:'#20222a',trim:'#c9a227'}},
 {id:'magpie',name:'Magpie',like:'finch',bio:'Off the line like a cork. Tends to run out of patience by the last lap.',v:1.0,turn:1.02,cave:1,early:1.05,late:.955,wob:4,liv:['#17181c','#f4f1ea','#2f9e8f'],
  say:{pass:['Shiny! Coming through!','Ha! Too slow!'],passed:['Hey! That was mine!','Oh, now I\'m cross.'],win:'Mine, mine, mine!',lose:'I was winning for AGES. Everyone saw.'},look:{skin:'#e8b48c',face:'heart',hair:'bob',hairC:'#1d1517',head:'open',headC:'#17181c',headT:'#f4f1ea',wear:'up',lens:'#4e9a63',scarf:'short',scarfP:'checks',scarfC:'#f4f1ea',scarfT:'#17181c',outfit:'race',top:'#17181c',legs:'#f4f1ea',trim:'#2f9e8f'}},
 {id:'drake',name:'Colonel Drake',like:'pelican',bio:'Never hurried, never wrong. Every lap the same to the tenth of a second.',v:.985,turn:1.0,cave:1,early:.99,late:1.0,wob:.6,liv:['#3e5a3a','#d8c9a0','#8a2f22'],
  say:{pass:['After me, if you please.','Steady does it.'],passed:['Good show. Carry on.','Well flown. Too fast, but well flown.'],win:'Precisely as planned.',lose:'A fair result. Tea?'},look:{skin:'#f6d5bd',face:'long',hair:'short',hairC:'#8a8d91',beard:'full',head:'leather',headC:'#5c3a25',headT:'#d8c9a0',wear:'on',lens:'#8a6a2a',scarf:'long',scarfP:'plain',scarfC:'#8a2f22',scarfT:'#d8c9a0',outfit:'shearling',top:'#5c3a25',legs:'#3e5a3a',trim:'#efe3c8'}},
 {id:'lark',name:'Lark',like:'wren',bio:'Barrel rolls on every straight. Loses a little time. Doesn\'t mind a bit.',v:.99,turn:1.05,cave:1.02,early:.99,late:1,wob:5,roll:true,liv:['#e85a8a','#fff1d6','#58b7c9'],
  say:{pass:['Watch this!','Whee! Hello and goodbye!'],passed:['Ooh, nice line!','Do a roll! Go on!'],win:'Did you see the rolls?',lose:'Best fun I\'ve had all week!'},look:{skin:'#8d5a3b',face:'round',hair:'curls',hairC:'#543420',head:'leather',headC:'#8a5a34',headT:'#58b7c9',wear:'up',lens:'#b0466a',scarf:'long',scarfP:'stripes',scarfC:'#e85a8a',scarfT:'#fff1d6',outfit:'suit',top:'#e85a8a',legs:'#e85a8a',trim:'#fff1d6'}},
 {id:'rook',name:'Rook',like:'puffin',bio:'Sits quietly in your slipstream and waits for the last lap.',v:.975,turn:.99,cave:1.05,early:.97,late:1.045,wob:1.5,liv:['#5b5f66','#b9402c','#22252a'],
  say:{pass:['Hello.','Behind you. Now ahead.'],passed:['Noted.','I can wait.'],win:'Patience.',lose:'Next time.'},look:{skin:'#6f4630',face:'oval',hair:'crop',hairC:'#1d1517',beard:'stubble',head:'full',headC:'#5b5f66',headT:'#b9402c',wear:'none',lens:'#1c2230',scarf:'snood',scarfP:'plain',scarfC:'#b9402c',scarfT:'#22252a',outfit:'puffer',top:'#3c4152',legs:'#22252a',trim:'#b9402c'}}];
export const CUPS=[{id:'club',n:'Club Cup',h:'Friendly rivals. Open to everyone.',v:57.5},{id:'isle',n:'Island Cup',h:'They mean it now.',v:60.5},{id:'grand',n:'Grand Prix',h:'Nobody lifts.',v:63.5}];
export const PTS=[10,8,6,5,4,3],MISS=3;
export class Race{
 constructor(w,m,o={}){this.w=w;this.m=m;this.v=m.v;this.c=new Course(w);this.cup=o.cup||0;this.laps=o.laps||this.c.c.laps;this.pace=o.pace||1;this.ev=[];this.r=rng(o.seed||7);this.phase='count';this.t=-4.2;this.gi=1;this.pen=0;this.miss=0;this.lapT=[];this.lapS=0;this.done=false;this.lost=0;const L=this.c.L;
  // rolling start: everyone holds formation on the way to the line, the player at the back
  this.back=190;this.riv=RIVALS.map((q,i)=>({q,i,s:-this.back+18+(4-i)*17,side:(i%2?1:-1)*6,lat:(i%2?1:-1)*6,up:0,va:45,gate:0,p:{x:0,y:0,z:0},v:{x:0,y:0,z:0},h:0,pitch:0,bank:0,roll:0,fin:0,form:.985+this.r()*.03,slip:0,off:1.3,kind:'stunt',thr:.9,grounded:false,crashed:false,get speed(){return this.va}}));
  this.ps=-this.back;this.dist=-this.back;this.put(this.ps,45);this.pos=6;this.riv.forEach(a=>this.pose(a,0))}
 emit(t,d={}){this.ev.push({t,...d})}
 put(s,spd){const q=this.c.at(s),h=Math.atan2(q.d[0],-q.d[2]);this.v.place({x:q.p[0],y:q.p[1],z:q.p[2]},h,spd)}
 // is there ground beside the course that a plane out to one side would touch, here or a second ahead?
 walls(a){const D=4,L=this.c.L,n=Math.ceil(L/D);let W=this.wl;if(!W){W=this.wl=[new Uint8Array(n),new Uint8Array(n)];for(let i=0;i<n;i++){const q=this.c.at(i*D),l=hyp(q.d[0],q.d[2])||1;for(const e of[0,1]){let hit=q.cave;for(let k=5;k<=18&&!hit;k+=2){const u=k*(e?1:-1);hit=this.w.hf.at(q.p[0]-q.d[2]/l*u,q.p[2]+q.d[0]/l*u)>q.p[1]-4}if(hit)for(let b=-3;b<32;b++)W[e][((i-b)%n+n)%n]=1}}}
  return W[a.lat>0?1:0][Math.floor(((a.s%L)+L)%L/D)%n]}
 pose(a,dt){const q=this.c.at(a.s),nx=-q.d[2],nz=q.d[0],l=hyp(nx,nz)||1,lim=a.lim=damp(a.lim??14,q.cave?4:q.tight||this.walls(a)?1.5:14,2.5,dt),la=clamp(a.lat,-lim,lim),x=q.p[0]+nx/l*la,z=q.p[2]+nz/l*la;let y=q.p[1]+a.up*(q.cave||q.tight?.3:1);if(!q.cave){y=Math.max(y,this.w.hf.at(x,z)+5);let up=0;const b=a.bank||0,c=Math.cos(b)*4.7,k=Math.sin(b)*4.7;for(const e of[-1,1])up=Math.max(up,this.w.hf.at(x+nx/l*c*e,z+nz/l*c*e)+3-(y-k*e));a.lift=up>(a.lift||0)?damp(a.lift||0,up,9,dt||1):damp(a.lift||0,up,1.5,dt);y+=Math.min(9,a.lift)}
  if(dt>0){a.v.x=(x-a.p.x)/dt;a.v.y=(y-a.p.y)/dt;a.v.z=(z-a.p.z)/dt}a.p.x=x;a.p.y=y;a.p.z=z;a.h=Math.atan2(q.d[0],-q.d[2]);a.pitch=Math.asin(clamp(q.d[1],-1,1));const b=clamp(Math.atan(a.va*a.va*q.k/G)*.92,-1.35,1.35);a.bk=dt?damp(a.bk||0,b,4,dt):b;a.bank=a.bk+a.roll}
 dirNow(){const q=this.c.at(this.dist);return q}
 // the player is steered during the countdown so nobody has to find the line first
 hold(dt){const q=this.c.at(this.dist),v=this.v;v.aim(Math.atan2(q.d[0],-q.d[2]),Math.asin(clamp(q.d[1],-1,1)));v.va=45;v.thr=.85;v.camH=v.h;v.p.x=q.p[0];v.p.y=q.p[1];v.p.z=q.p[2];v.v.x=q.d[0]*45;v.v.y=q.d[1]*45;v.v.z=q.d[2]*45;v.dR=v.dP=0;v.t+=dt}
 step(dt){const v=this.v,C=this.c,L=C.L,total=this.laps*L;const t0=this.t;this.t+=dt;
  if(this.phase==='count'){for(const n of[3,2,1])if(t0<-n&&this.t>=-n)this.emit('count',{n});this.dist=-this.back+45*(this.t+4.2);this.hold(dt);if(this.t>=0){this.phase='race';this.emit('go');this.prev={x:v.p.x,y:v.p.y,z:v.p.z}}}
  else if(v.crashed){this.lost+=dt;if(this.lost>1.5){this.lost=0;this.m.state='play';this.put(this.dist+4,46);this.prev={...v.p};this.emit('back')}}
  else if(this.phase==='race'){const f=C.find(v.p,((this.dist%L)+L)%L,false);let d=f.s-((this.dist%L)+L)%L;if(d>L/2)d-=L;if(d<-L/2)d+=L;if(Math.abs(d)<140)this.dist+=d;this.offL=f.off;
   const n=C.gates.length,g=C.gates[this.gi%n],gs=Math.floor(this.gi/n)*L+g.s;const a=(this.prev.x-g.p[0])*g.d[0]+(this.prev.y-g.p[1])*g.d[1]+(this.prev.z-g.p[2])*g.d[2],b=(v.p.x-g.p[0])*g.d[0]+(v.p.y-g.p[1])*g.d[1]+(v.p.z-g.p[2])*g.d[2];let hit=0;
   if(a<=0&&b>0){const u=a/(a-b||1),x=lerp(this.prev.x,v.p.x,u)-g.p[0],y=lerp(this.prev.y,v.p.y,u)-g.p[1],z=lerp(this.prev.z,v.p.z,u)-g.p[2],r=Math.hypot(x,y,z);if(r<g.r+2.2)hit=1;else if(r<160)hit=2}else if(this.dist>gs+70)hit=2;
   if(hit){this.gi++;if(hit===1)this.emit('gate',{g,n:this.gi});else{this.miss++;this.pen+=MISS;this.emit('miss',{g})}
    if(g.j===0){const lt=this.t-this.lapS;this.lapS=this.t;this.lapT.push(lt);const k=Math.floor((this.gi-1)/n);if(k>=this.laps){this.phase='done';this.time=this.t+this.pen;this.emit('finish')}else this.emit('lap',{n:k+1,lt,last:k+1===this.laps})}}
   if(f.off>260){this.far=(this.far||0)+dt;if(this.far>4){this.far=0;this.put(this.dist,50);this.emit('back')}}else this.far=0;
   this.prev.x=v.p.x;this.prev.y=v.p.y;this.prev.z=v.p.z}
  else if(this.phase==='done')this.dist+=v.va*dt;
  this.stepRivals(dt,total);
  // slipstream and nudges
  v.draft=0;v.boost=0;if(this.phase==='race'&&!v.crashed)for(const a of this.riv){const dx=a.p.x-v.p.x,dy=a.p.y-v.p.y,dz=a.p.z-v.p.z,d=Math.hypot(dx,dy,dz),al=dx*v.f.x+dy*v.f.y+dz*v.f.z;if(al>7&&al<70&&d*d-al*al<52){v.draft=1;v.boost=2.6*(1-ss(35,70,al))}if(d<5.2&&d>.1&&!(a.nud>0)){a.nud=1;const k=(5.4-d)/d;v.p.x-=dx*k*.6;v.p.y-=dy*k*.6;v.p.z-=dz*k*.6;v.va=Math.max(20,v.va-2.5);a.lat+=Math.sign(dx*-Math.cos(v.h)*-1+dz*Math.sin(v.h)||1)*2.5;a.va-=3;this.emit('nudge',{a})}}
  if(v.draft&&!this.wasD)this.emit('draft');this.wasD=v.draft;
  const o=1+this.riv.filter(a=>a.fin?!(this.phase==='done')||a.fin<this.time:a.s>this.dist).length;if(o!==this.pos&&this.phase==='race'&&this.t>2){const up=o<this.pos;if((this.pT=(this.pT||0)+dt)>.5){this.pT=0;const near=this.riv.filter(a=>!a.fin).sort((x,y)=>Math.abs(x.s-this.dist)-Math.abs(y.s-this.dist))[0];this.emit('pos',{o,up,a:near});this.pos=o}}else{this.pT=0;if(this.phase!=='race')this.pos=o}}
 stepRivals(dt,total){const base=CUPS[this.cup].v*this.pace,C=this.c,done=this.phase==='done';
  for(const a of this.riv){const q=a.q,c=C.at(a.s);a.nud=Math.max(0,(a.nud||0)-dt);
   if(this.phase==='count')a.va=45;else{const pr=clamp(a.s/total),gap=a.s-this.dist;let v=base*q.v*a.form*lerp(q.early,q.late,ss(.15,.85,pr));v*=1+clamp(-gap/900,-.075,.075);if(gap<0&&gap>-60&&!done)v+=1.4;v*=1+.09*(1-ss(4,16,this.t));if(a.fin)v=50;
    a.slip-=dt;if(a.slip<-12-q.wob*2&&this.r()<dt*.05*q.wob){a.slip=1.6}if(a.slip>0)v*=.9;
    // the same engine, drag and hills as the player's plane, tuned so that level flight settles at v
    const top=c.vm*(base/58)**.5*q.turn*(c.cave?q.cave:1);a.va=Math.max(24,a.va+(.0031*(v*v-a.va*a.va)-8.2*c.d[1])*dt);if(a.va>top)a.va=damp(a.va,top,2.2,dt)}
   a.s+=a.va*dt;a.tl=(a.tl||0)-dt;if(a.tl<0){a.tl=2+this.r()*3;a.want=this.phase==='count'?a.side:(this.r()-.5)*(q.wob+3)*1.8;a.wu=(this.r()-.3)*q.wob}
   // go round whoever is just ahead
   if(this.phase!=='count')for(const e of[...this.riv,{s:this.dist,lat:0,me:1}])if(e!==a){const d=e.s-a.s;if(d>0&&d<26&&Math.abs((e.lat||0)-a.lat)<6)a.want=clamp((e.lat||0)+(a.lat>=(e.lat||0)?8:-8),-12,12)}
   a.lat=damp(a.lat,a.want??a.lat,.8,dt);a.up=damp(a.up,a.wu||0,.6,dt);
   if(q.roll&&this.phase==='race'&&!a.rolling&&!c.cave&&Math.abs(c.k)<.0016&&this.r()<dt*.16)a.rolling=.001;if(a.rolling){a.rolling+=dt/1.7;if(a.rolling>=1){a.rolling=0;a.roll=0}else a.roll=TAU*ss(0,1,a.rolling)}
   this.pose(a,dt);if(!a.fin&&a.s>=total){a.fin=Math.max(.1,this.t);this.emit('rfin',{a})}}}
 // finishing order; anyone still flying is timed from where they are
 table(){const T=this.laps*this.c.L,o=this.riv.map(a=>({id:a.q.id,name:a.q.name,t:a.fin||this.t+(T-a.s)/Math.max(40,CUPS[this.cup].v*a.q.v)}));o.push({id:'you',name:'You',t:this.time||this.t+(T-this.dist)/50+this.pen,you:true});o.sort((x,y)=>x.t-y.t);o.forEach((q,i)=>{q.pos=i+1;q.pts=PTS[i]});return o}
 get gapA(){const a=this.riv.filter(a=>a.s>this.dist).sort((x,y)=>x.s-y.s)[0];return a?{n:a.q.name,t:(a.s-this.dist)/Math.max(30,this.v.va)}:null}
 get gapB(){const a=this.riv.filter(a=>a.s<=this.dist).sort((x,y)=>y.s-x.s)[0];return a?{n:a.q.name,t:(this.dist-a.s)/Math.max(30,a.va)}:null}
}
// Steers like a decent pilot along the course. Used by the tests, and to fly the lap of honour after the finish.
export function autopilot(R,o={}){const v=R.v,C=R.c,V=Math.max(v.va,20),s=((R.dist%C.L)+C.L)%C.L,q=C.at(s),a=C.at(s+V*.42),x=(v.p.x-q.p[0])*-q.d[2]+(v.p.z-q.p[2])*q.d[0],y=v.p.y-q.p[1],eh=wrapPi(v.h-Math.atan2(q.d[0],-q.d[2])),bank=clamp(v.bank,-1.35,1.35);
 // follow the bend ahead, and ease back onto the line from wherever she is
 const w=V*C.at(s+V*.38).k-clamp(x*.62/V,-.45,.45)-1.25*eh,b=clamp(Math.atan(w*V/(G*1.25)),-1.29,1.29),tight=clamp((Math.abs(w)*V/42-.9)*2,0,.7),slope=Math.asin(clamp(a.d[1],-1,1)),want=clamp(slope-clamp(y*.022,-.4,.4),-1,.6),pull=clamp(want/1.05+(want-v.pitch)*.9,-1,.68);
 const vm=C.at(s+V*.9).vm*(o.nerve||1);return {x:clamp(b/(74*Math.PI/180)+clamp(b-bank,-.3,.3)*.15,-1,1),y:-clamp(Math.max(pull,want>-.1?tight*.5:-1),-1,1),a:V<vm,b:V>vm+4,z:false}}
