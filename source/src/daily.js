// Today's flight: one fresh course a day, the same for everyone, grown from the date.
import {rng,TAU,D2R,hyp,wrapPi} from './util.js';
import {ISLANDS} from './islands.js';
import {course} from './missions.js';
const HOP={glider:190,belt:115,gyro:230,bird:140,plane:250},CRUISE={glider:15.5,belt:15,gyro:42,bird:15,plane:43},RAD={glider:14,belt:9,gyro:15,bird:10,plane:15};
const ALT={marisol:[-260,560,320],frost:[-150,560,620],mikazuki:[60,430,700],nation:[1300,460,300],ixkaan:[330,440,820]};
const A=['Lantern','Pelican','Postcard','Marmalade','Paper','Saturday','Thimble','Driftwood','Clockwork','Tangerine','Harbour','Wicker','Copper','Sleepy','Skylark','Barefoot'],N=['Run','Ramble','Loop','Waltz','Errand','Parade','Detour','Relay','Holiday','Shuffle','Promenade','Round'];
export const dayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export function dailyDef(key=dayKey()){let s=7;for(const c of key)s=(s*131+c.charCodeAt(0))>>>0;const r=rng(s);for(let i=0;i<5;i++)r();const pick=a=>a[(r()*a.length)|0];
 // the seaplane and Isla Ixkaan join from the day after they were built, so days already flown keep their course
 const late=key>'2026-12-25',v=pick(['glider','belt','gyro','bird','glider','gyro','belt',...(late?['plane','plane']:[])]),isle=pick(['marisol','frost','mikazuki','nation',...(late?['ixkaan']:[])]),tod=pick(['day','day','morning','golden','dusk','night','overcast']);const name=pick(A)+' '+pick(N),seed=(r()*1e9)|0;const wa=r()*TAU,ws=v==='gyro'||v==='plane'?2:1+r()*2;
 const a=ALT[isle],D={id:'daily-'+key,daily:key,bonus:1,c:1,v,isle,tod,wx:tod==='overcast'?'shower':tod==='morning'?'haze':s%6===0?'shower':'clear',name,brief:'',tip:v==='glider'?'You start high and never need to climb. Keep it smooth and save your height.':'The last ring ends the flight, so go back for any you miss before you take it.',goalRing:true,pts:{obj:70,time:30,acc:0,imp:0},wind:[Math.cos(wa)*ws,Math.sin(wa)*ws,.2],start:{p:[...a],hdg:0,spd:v==='gyro'||v==='plane'?36:15,air:true}};
 let made=null;const plan=w=>{if(made&&made.w===w)return made;let best=null;for(let t=0;t<14;t++){const m=grow(w,D,rng(seed+t*977));if(!best||m.pts.length>best.pts.length)best=m;if(best.pts.length>=12)break}best.w=w;return made=best};
 D.prep=w=>{const m=plan(w);D.start.p=m.from;D.start.hdg=m.hdg;D.par=[m.len/CRUISE[v]*1.02,m.len/CRUISE[v]*1.75];D.brief=`${m.pts.length} rings, fresh today and gone tomorrow. The last one ends the flight.`};
 D.rings=w=>course(w,plan(w).pts,{r:RAD[v],min:4});return D}
function grow(w,D,r){const v=D.v,hop=HOP[v],lim=w.def.size*.34,H=(x,z)=>Math.max(0,w.hf.at(x,z));let [x,y,z]=ALT[D.isle];const hi=v==='glider';
 const top=(x0,z0,x1,z1)=>{let m=0;for(let i=0;i<=8;i++){const X=x0+(x1-x0)*i/8,Z=z0+(z1-z0)*i/8;m=Math.max(m,H(X,Z),w.solids.floor(X,Z,2000)||0)}return m};
 if(!hi){const a=r()*TAU,q=r()*lim*.5;x+=Math.cos(a)*q;z+=Math.sin(a)*q;y=top(x,z,x,z)+45}
 const from=[x,y,z];let h=r()*TAU,len=0,hdg=null;const pts=[];const want=v==='gyro'||v==='plane'?14:12;
 for(let n=0;n<want;n++){let ok=null;for(let k=0;k<26&&!ok;k++){const wide=n?(.5+.04*k):Math.PI;const nh=h+(r()-.5)*2*wide,d=hop*(.85+r()*.35),X=x+Math.sin(nh)*d,Z=z-Math.cos(nh)*d;if(Math.abs(X)>lim||Math.abs(Z)>lim)continue;const t=top(x,z,X,Z);let Y;if(hi){Y=y-d*(.125+r()*.03);if(Y<t+32)continue}else{Y=t+18+r()*42;const g=(Y-y)/d;if(g>.3)continue;if(g<-.35)Y=y-d*.35}if(w.solids.hit(X,Y,Z,RAD[v]+4))continue;ok=[X,Y,Z,nh,d]}
  if(!ok)break;if(hdg===null)hdg=ok[3]/D2R;[x,y,z,h]=ok;len+=ok[4];const p=[x,y,z];if(n%5===3)p.push({k:'b'});pts.push(p)}
 return {pts,from,hdg:hdg||0,len}}
