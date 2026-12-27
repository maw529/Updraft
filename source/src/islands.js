import {carveRoads} from './roads.js';
// Island definitions: pure height functions, layout and palettes. No rendering code here.
import {clamp,lerp,ss,hyp,noise,fbm,ridge,polyDist,smoothLine,segDist,D2R,flatTo,mix3} from './util.js';
import {MORE} from './isles.js';

const carve=(h,d,w,bed,bank)=>{ // river valley: bed width w, rising over bank
  if(d>w+bank)return h; const t=ss(w,w+bank,d); return Math.min(h,lerp(bed,Math.max(h,bed),t));};

// a sea cliff for a cave to open in: m = [x, z, direction into the land (x, z), height]. Deep water stands right in front of it
const cliff=(h,x,z,m)=>{const a=x-m[0],b=z-m[1],u=a*m[2]+b*m[3],v=Math.abs(a*m[3]-b*m[2]);if(u<-150||u>150||v>150)return h;const n=noise(x*.031+4,z*.031)*7+noise(x*.09,z*.09+8)*2.5,q=u+n-v*v*.0035;
  h=Math.min(h,lerp(h,-9,ss(3,-5,q)*ss(74,36,v+n)*ss(-150,-90,u)));
  return Math.max(h,lerp(h,(m[4]+n*1.3+Math.max(0,u)*.25)*ss(-1,11,q),ss(96,44,v+n)*ss(150,80,u)*ss(-3,1,q)));};
// ------------------------------------------------------------------ ISLA MARISOL
const M={id:'marisol',name:'Isla Marisol',tag:'Resort island',size:4096,seed:11,
 blurb:'White beaches, a sleepy volcano, a castle on the hill and a funfair that never quite closes.',
 spots:{runway:[620,760],castle:[560,-240],fair:[-640,640],light:[1330,-180],hotel:[-60,1090],volcano:[-300,-520],town:[260,560],arch:[-1560,-60],pier:[180,1300],whale:[-1440,800],church:[-880,-60],pad:[180,180],cove:[930,-820]},
 runway:{p:[620,760],hdg:90,len:460,w:34,h:16},dock:{p:[919,967],hdg:80,shore:[300,36]},
 flats:[{p:[390,760],to:[860,760],r:48,h:16,b:130},{p:[560,-240],r:92,h:132,b:150},{p:[-640,640],r:170,h:9,b:120},{p:[-60,1090],r:110,h:7,b:90},{p:[250,540],r:150,h:22,b:140},{p:[1330,-180],r:34,h:38,b:80},{p:[-880,-60],r:60,h:74,b:110},{p:[180,180],r:34,h:48,b:90},{p:[930,-820],r:30,h:20,b:70},{p:[-1010,-700],r:28,h:60,b:80}],
 roads:[[[850,700],[620,690],[420,640],[260,560],[60,640],[-120,840],[-60,1060]],[[60,640],[-240,640],[-520,640]],[[260,560],[300,340],[180,240],[320,40],[470,-90],[555,-160]],[[180,240],[-200,140],[-560,60],[-860,-40]],[[620,690],[900,460],[1120,120],[1290,-130]]],
 height(x,z){
  const w=fbm(x*.0011+3,z*.0011-5,4);
  const a=Math.atan2(z,x),r=hyp(x*.96,z*1.08), R=1390+720*w+70*Math.sin(a*3+1)+60*Math.sin(a*5-1);
  let d=R-r; let h;
  for(const q of M._isl)d=Math.max(d,q[2]-hyp(x-q[0],z-q[1])+w*120);
  if(d<0)h=Math.max(-46,d*.14-1.2); else h=Math.min(d*.045,9)-1.2;
  const inl=ss(90,520,d);
  h+=inl*(14+95*Math.max(0,fbm(x*.0022,z*.0022,5)+.18)+10*fbm(x*.01,z*.01,3));
  const vx=x+300,vz=z+520,vd=hyp(vx,vz)*(1+.12*fbm(x*.004,z*.004,3));
  const cone=510*Math.exp(-Math.pow(vd/430,1.45));
  h+=cone*(.86+.3*(ridge(x*.0045,z*.0045,4)-.5));
  if(vd<128)h-=(1-ss(40,128,vd))*150;
  h=carve(h,polyDist(x,z,M._riv),15,-4,95);
  h+=190*Math.exp(-Math.pow(hyp(x+1080,z+600)/250,2))*(.8+.4*ridge(x*.006,z*.006,3))*ss(0,200,d+60);
  for(const f of M.flats)h=flatTo(h,x,z,f);
  return h;},
 _isl:[[-1640,-420,110],[-1720,240,70],[-1500,-60,95],[1540,560,120],[1680,330,60],[1180,1330,120],[-1180,1290,90],[1420,-860,100]],
 _riv:smoothLine([[-60,-240],[60,-60],[-60,60],[-30,300],[-250,430],[-330,820],[-260,1200],[-300,1700]],6),
 color(h,s,x,z,n){ // returns [r,g,b] linear-ish sRGB 0..1
  let c; if(h<2.6)c=[.93,.85,.66]; else {const g=.5+.5*n; c=mix3([.36,.47,.2],[.58,.62,.32],g); if(h<6.5)c=mix3([.93,.85,.66],c,ss(2.6,6.5,h));
   const dv=hyp(x+300,z+520); if(dv<520)c=mix3(c,[.42,.33,.27],ss(480,230,dv)*.75); c=mix3(c,[.3,.42,.19],ss(.1,.5,fbm(x*.004+9,z*.004,3))*.6);}
  return mix3(c,[.55,.47,.4],ss(.75,1.2,s));},
 trees(h,s,x,z,n){ if(h<3.2||s>.8)return null; if(h<16)return ['palm',.5*ss(-.25,.35,n)]; if(h<300)return [n>.12?'broad':'palm',ss(-.05,.45,n)*.95]; return null;},
 rock:[.5,.42,.36],
};
// ------------------------------------------------------------------ FROSTHOLLOW
const F={id:'frost',name:'Frosthollow',tag:'Arctic island',size:4096,seed:23,snow:true,
 blurb:'A glacier river, a village of lit windows, an oil refinery and northern lights after dark.',
 spots:{runway:[700,900],refinery:[1150,120],village:[-520,900],peak:[-420,-560],obs:[620,-560],lake:[-1000,280],falls:[-60,-180],pad:[-1010,-160],whale:[1500,900],camp:[260,430],summit:[-300,-700],bergs:[1450,-700]},
 runway:{p:[700,900],hdg:60,len:440,w:34,h:20},dock:{p:[1183,895],hdg:110,shore:[0,32]},
 flats:[{p:[430,1056],to:[140,1223],r:44,h:21,b:120},{p:[509,1010],to:[891,790],r:50,h:20,b:140},{p:[1150,120],r:190,h:8,b:110},{p:[-520,900],r:170,h:26,b:140},{p:[620,-560],r:46,h:330,b:140},{p:[-1000,280],r:190,h:60,b:120},{p:[-1010,-160],r:40,h:130,b:110},{p:[260,430],r:50,h:58,b:90}],
 roads:[[[720,850],[560,760],[380,560],[260,440],[-60,640],[-330,860],[-520,900]],[[560,760],[820,560],[960,330],[1040,180]]],
 height(x,z){
  const w=fbm(x*.0012+31,z*.0012+7,4);
  const r=Math.pow(Math.pow(Math.abs(x)*.95,2.4)+Math.pow(Math.abs(z),2.4),1/2.4),R=1420+520*w;
  let d=R-r,h; if(d<0)h=Math.max(-50,d*.2-1); else h=Math.min(d*.12,16)-1;
  const inl=ss(40,480,d);
  const rg=ridge(x*.00145+4,z*.00145+2,6);
  const spine=Math.exp(-Math.pow((z+520+.25*x)/620,2));
  h+=inl*(26+spine*rg*rg*780+130*Math.max(0,fbm(x*.002,z*.002,5)+.12)+10*fbm(x*.012,z*.012,3));
  h+=inl*420*Math.exp(-Math.pow(hyp(x+420,z+620)/260,2))*(.8+.35*rg);
  const rv=polyDist(x,z,F._riv); h=carve(h,rv,24,-6,170);
  for(const f of F.flats)h=flatTo(h,x,z,f);
  return h;},
 _riv:smoothLine([[-1700,-1150],[-1150,-820],[-900,-420],[-520,-140],[-260,-240],[-40,-120],[60,160],[-190,330],[-160,560],[120,760],[60,1080],[260,1360],[200,1900]],7),
 color(h,s,x,z,n){let c; if(h<1.6)c=[.42,.44,.47]; else c=mix3([.86,.91,.98],[.97,.98,1],.5+.5*n);
  if(h>1.6&&h<70)c=mix3(c,[.55,.6,.5],ss(.05,.4,fbm(x*.006,z*.006,4))*.55);
  return mix3(c,[.4,.42,.49],ss(.85,1.35,s+.2*n));},
 trees(h,s,x,z,n){ if(h<5||h>260||s>.85)return null; return ['pine',ss(-.12,.4,n)*(1-ss(180,260,h))];},
 rock:[.36,.38,.44],
};
// ------------------------------------------------------------------ MIKAZUKI (crescent)
const K={id:'mikazuki',name:'Mikazuki',tag:'Crescent island',size:4096,seed:37,
 blurb:'A broken caldera shaped like the moon. Red maples, stone gates and a glowing cave beneath the ridge.',
 spots:{runway:[-1080,560],pagoda:[-330,-1120],torii:[60,-260],village:[620,-950],shrine:[1130,120],onsen:[-1180,-260],islet:[80,240],light:[760,1130],pad:[-930,-800],lagoon:[150,60],bridge:[1000,640],teahouse:[260,-1010]},
 runway:{p:[-1080,560],hdg:10,len:440,w:34,h:14},dock:{p:[-40,295],hdg:170,shore:[60,20]},
 flats:[{p:[-1118,777],to:[-1042,343],r:50,h:14,b:150},{p:[-330,-1120],r:80,h:150,b:120},{p:[620,-950],r:130,h:52,b:130},{p:[1130,120],r:60,h:110,b:110},{p:[1110,56],r:20,h:110,b:38},{p:[-1180,-260],r:60,h:46,b:90},{p:[80,240],r:55,h:12,b:60},{p:[760,1130],r:30,h:24,b:60},{p:[-930,-800],r:36,h:120,b:100},{p:[260,-1010],r:36,h:95,b:80}],
 roads:[[[-1040,340],[-1090,60],[-1160,-200],[-1100,-520],[-940,-760],[-640,-1000],[-360,-1080]],[[-360,-1080],[-40,-1090],[260,-1040],[600,-960],[900,-640],[1060,-260],[1120,80]],[[1120,140],[1100,420],[960,720],[800,1080]]],
 // cave: spline through the northern ridge, sea level floor
 tunnel:{r:19,cave:{halls:[[.36,.05,7],[.62,.07,10]],sky:[]},pts:smoothLine([[-520,9,-420],[-600,9,-560],[-700,11,-680],[-690,16,-830],[-560,20,-900],[-470,14,-1010],[-560,10,-1130],[-700,9,-1230],[-790,9,-1400]],7)},
 _mouth:[[-594,-551,-.56,-.83,44],[-716,-1253,.6,.8,42]],
 height(x,z){
  const w=fbm(x*.0013+51,z*.0013+17,4);
  const r=hyp(x,z+60)+w*190, a=Math.atan2(x,z+60); // a=0 toward +z (south)
  const gap=ss(.75,.2,Math.abs(a-.05)); // opening south
  const ring=1040, wd=430*(1-gap*.96);
  let d=wd-Math.abs(r-ring); let h=d<0?Math.max(-44,d*.16-1.5):Math.min(d*.07,10)-1.5;
  const inl=ss(50,330,d), rg=ridge(x*.0021+8,z*.0021,5);
  h+=inl*(24+rg*rg*330+70*Math.max(0,fbm(x*.003,z*.003,4)+.1));
  // steep inner wall north
  h+=inl*150*Math.exp(-Math.pow((r-930)/170,2))*ss(.9,2.2,Math.abs(a));
  const it=130-hyp(x-80,z-240)+w*60; if(it>-160)h=Math.max(h,Math.min(it<-70?it*.4+15.4:it*.18,14)+ss(10,90,it)*6);
  const t2=70-hyp(x+420,z-120)+w*40; if(t2>-80)h=Math.max(h,t2*.5);
  const t3=60-hyp(x-560,z+120)+w*40; if(t3>-80)h=Math.max(h,t3*.6);
  // cave mouths open to the water
  h=carve(h,segDist(x,z,-430,-260,-520,-420),30,-8,60);
  h=carve(h,segDist(x,z,-740,-1300,-860,-1700),32,-8,60);
  for(const m of K._mouth)h=cliff(h,x,z,m);
  for(const f of K.flats)h=flatTo(h,x,z,f);
  return h;},
 color(h,s,x,z,n){let c; if(h<2.4)c=[.82,.74,.62]; else{c=mix3([.4,.52,.24],[.62,.62,.28],.5+.5*n); if(h<6)c=mix3([.82,.74,.62],c,ss(2.4,6,h));
   c=mix3(c,[.7,.42,.2],ss(.12,.5,fbm(x*.004+2,z*.004+6,3))*.5);} return mix3(c,[.46,.38,.38],ss(.8,1.3,s+.15*n));},
 trees(h,s,x,z,n){ if(h<4||s>.85||h>330)return null; const k=fbm(x*.003+70,z*.003,3); return [k>.1?'maple':k<-.12?'sakura':'broad',ss(-.15,.4,n)];},
 rock:[.37,.34,.33],
};
// ------------------------------------------------------------------ LITTLE NATION
const LL=(lon,lat)=>[(lon+96)*86,-(lat-37.6)*124];
const US=[[-124.7,48.4],[-122.8,48.2],[-122.7,49],[-95.2,49],[-94.4,48.6],[-90,48],[-92,46.8],[-90.4,47],[-88.2,47.4],[-87.3,46.6],[-84.6,46.6],[-84,45.6],[-83.3,45.1],[-83.5,44],[-82.4,43],[-83.2,42],[-81.5,41.6],[-79,42.7],[-79.1,43.3],[-76.3,43.6],[-75,45],[-71.5,45],[-70.3,46.2],[-69.2,47.4],[-67.8,47],[-67,44.8],[-70,43.7],[-70.8,42.7],[-70,41.7],[-71.5,41.3],[-73.9,40.9],[-74.1,39.5],[-75.5,38.4],[-76.2,37],[-75.6,35.3],[-77.8,33.9],[-79.3,33],[-81.3,31.5],[-81.3,30],[-80,27],[-80.2,25.2],[-81.3,25.2],[-82.8,27.8],[-82.9,29.2],[-84,30],[-85.5,29.7],[-88,30.4],[-89.2,29.1],[-91,29.2],[-94,29.7],[-97.2,27.6],[-97.2,25.9],[-99.2,26.6],[-101,29.6],[-103,29],[-104.7,30],[-106.5,31.8],[-111,31.4],[-114.8,32.5],[-117.1,32.5],[-118.4,33.8],[-120.6,34.5],[-122,36.7],[-122.5,37.7],[-124.2,40.3],[-124.4,43],[-124,46]].map(p=>LL(...p));
export function polySD(x,z,P){let m=1e18,ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const ax=P[j][0],az=P[j][1],bx=P[i][0],bz=P[i][1];const dx=bx-ax,dz=bz-az;let t=((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz);t=t<0?0:t>1?1:t;const ex=x-ax-dx*t,ez=z-az-dz*t,q=ex*ex+ez*ez;if(q<m)m=q;if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)ins=!ins}m=Math.sqrt(m);return ins?m:-m}
const nyc=LL(-74.4,41),lib=[nyc[0]+190,nyc[1]+110],sf=LL(-121.9,37.75),rush=LL(-103.5,44),cape=LL(-81.1,28.5),chi=LL(-88.5,41.6),la=LL(-117.6,34.4),lv=LL(-114.8,36.3),sea=LL(-122,47.4),stl=LL(-92.9,38.5),dc=LL(-77.6,38.9),mv=LL(-110.2,37.2),yel=LL(-110.6,44.6),mia=LL(-80.75,26.2),wind=LL(-100.4,33.6),dt=LL(-105.6,46.2),rwy=LL(-97.5,38.2),niag=LL(-79.8,43),nola=LL(-88.9,31);
const N={id:'nation',name:'Little Nation',tag:'A continent in miniature',size:6144,seed:51,
 blurb:'Coast to coast in five minutes: skyscrapers, canyons, a rocket on the pad and a mountain with faces.',
 spots:{runway:rwy,nyc,liberty:lib,sf,rushmore:rush,cape,chicago:chi,la,vegas:lv,seattle:sea,stl,dc,monument:mv,geyser:yel,miami:mia,windfarm:wind,tower:dt,niagara:niag,nola,canyon:LL(-112.5,36)},
 runway:{p:rwy,hdg:90,len:480,w:36,h:22},dock:{p:[-420,1019],hdg:180,shore:[15,16]},
 flats:[{p:[rwy[0]-230,rwy[1]],to:[rwy[0]+230,rwy[1]],r:55,h:22,b:170},{p:nyc,r:135,h:9,b:60},{p:lib,r:34,h:5,b:26},{p:sf,r:105,h:18,b:70},{p:cape,r:110,h:6,b:60},{p:chi,r:120,h:10,b:80},{p:la,r:130,h:14,b:90},{p:lv,r:80,h:60,b:120},{p:sea,r:80,h:14,b:80},{p:stl,r:85,h:14,b:90},{p:dc,r:100,h:9,b:70},{p:mv,r:120,h:110,b:140},{p:yel,r:60,h:210,b:130},{p:mia,r:70,h:5,b:40},{p:wind,r:120,h:40,b:150},{p:[rush[0],rush[1]+92],r:70,h:86,b:90},{p:nola,r:50,h:6,b:60},{p:[1232,1282],r:28,h:6,b:36}],
 roads:[[sf,LL(-119.5,37),la,LL(-116,35),lv,LL(-112,35),LL(-106.5,35.2),LL(-101.5,35.2),LL(-97.4,36.4),rwy],[rwy,LL(-94.5,39),stl,LL(-86,39.8),LL(-82,40.2),nyc],[sea,LL(-117.5,47.5),LL(-112,46),LL(-106,45),LL(-103.6,43.3),LL(-97,43.5),LL(-91,43.2),chi],[chi,LL(-89.5,40),stl,LL(-90,35),nola],[nyc,dc,LL(-79,35.8),LL(-82,33),LL(-82,30.3),cape,mia],[rwy,LL(-97.3,35),LL(-97,32.6),LL(-95.5,30.3),nola,LL(-85,31),LL(-82,30.3)],[sea,LL(-122,45),LL(-121.8,41),[sf[0]-62,sf[1]-385],[sf[0]-62,sf[1]-95],sf]],
 height(x,z){
  const w=noise(x*.006,z*.006)*14+noise(x*.018,z*.018)*7;
  let d=polySD(x,z,US)+w,h; if(d<0)h=Math.max(-42,d*.2-1.2); else h=Math.min(d*.09,7)-1.2;
  const lon=x/86-96,lat=-z/124+37.6,inl=ss(20,220,d);
  h+=inl*(8+14*(fbm(x*.003,z*.003,4)+.3));
  const rg=ridge(x*.0032,z*.0032,5);
  // rockies, sierra/cascades, appalachians
  const rk=Math.exp(-Math.pow((lon+108.5+(lat-40)*.55)/4.6,2));
  h+=inl*rk*(70+rg*rg*430);
  const cs=Math.exp(-Math.pow((lon+120+ss(39,43,lat)*1-ss(41,34,lat)*2.4)/1.35,2)); h+=ss(10,120,d)*cs*(20+rg*250);
  const ap=Math.exp(-Math.pow((lon+81-(lat-37.5)*1.05)/1.5,2))*ss(33,35,lat)*ss(46,43,lat); h+=inl*ap*(18+rg*130);
  h+=inl*30*ss(-97,-104,lon);
  // lakes and rivers (sea level)
  const lk=(cx,cz,rx,rz)=>{const p=LL(cx,cz),q=hyp((x-p[0])/(rx*86),(z-p[1])/(rz*124))+w*.006;if(q<1.7)h=Math.min(h,lerp(-9,Math.max(h,-9),ss(.8,1.5,q)))};
  lk(-87,43.7,.85,1.9); lk(-112.5,41.2,.55,.6);
  // rushmore granite face
  const rx=x-rush[0],rz=z-rush[1]; const rd=hyp(rx*.62,rz+30); if(rd<250)h=Math.max(h,86*ss(250,150,rd)+ss(150,40,rd)*120*(rz<18?1:ss(34,18,rz)));
  const td=hyp(x-dt[0],z-dt[1]); if(td<110)h=Math.max(h,60+150*ss(74,34,td)+40*ss(110,60,td));
  for(const f of N.flats)h=flatTo(h,x,z,f);
  h=carve(h,polyDist(x,z,N._mis),13,-4,70);
  h=carve(h,segDist(x,z,sf[0]-420,sf[1]-205,sf[0]+150,sf[1]-215),48,-14,58); // the strait under the red bridge
  const cd=polyDist(x,z,N._can); if(cd<150){const top=h; const t=ss(14,125,cd); const terr=Math.round(t*5)/5*.6+t*.4; h=Math.min(top,lerp(-5,Math.max(top,150),cd<14?0:terr));}
  return h;},
 _mis:smoothLine([LL(-94.5,46.5),LL(-92.6,44.5),LL(-91,42),LL(-91.4,39.6),LL(-89.6,37),LL(-90.6,34.5),LL(-91.3,32),LL(-91,30.6),LL(-89.4,29.2),LL(-89,28)],6),
 _can:smoothLine([LL(-114.7,35),LL(-114,36.1),LL(-113,36.35),LL(-112.2,36.05),LL(-111.4,36.7),LL(-110.6,37.9),LL(-109.4,38.7)],7),
 color(h,s,x,z,n){const lon=x/86-96,lat=-z/124+37.6;
  let c=mix3([.36,.47,.23],[.56,.61,.33],.5+.5*n);
  const dry=ss(-98,-107,lon+n*2)*ss(43,37,lat+n*1.5)*(1-.75*ss(170,300,h)); c=mix3(c,[.83,.6,.38],dry*.92);
  const plain=ss(-105,-101,lon)*ss(-88,-92,lon)*ss(34,36,lat); c=mix3(c,[.72,.69,.34],plain*.55);
  if(h<3)c=[.9,.82,.64]; if(h>200)c=mix3(c,[.95,.97,1],ss(200+60*ss(42,36,lat),270+60*ss(42,36,lat),h+n*22));
  const cd=polyDist(x,z,N._can); if(cd<150){const b=.5+.5*Math.sin(h*.33);c=mix3([.74,.36,.2],[.9,.6,.38],b)}
  return mix3(c,dry>.4?[.72,.4,.26]:[.52,.49,.46],ss(.7,1.15,s));},
 trees(h,s,x,z,n){const lon=x/86-96,lat=-z/124+37.6; if(h<4||s>.8||h>270)return null;
  if(lon<-102&&lat<40&&h<190)return ['cactus',.12+.1*n]; if(lat<30.5)return ['palm',.55*ss(-.2,.3,n)];
  if(lon>-101&&lon<-92&&lat>33)return ['broad',.12*ss(.1,.4,n)]; if(lon<-102||lat>45)return ['pine',ss(-.15,.35,n)*.9]; return [lon>-85&&lat>39&&n>.1?'maple':'broad',ss(-.1,.4,n)*.8];},
 rock:[.6,.44,.34],
};
// ------------------------------------------------------------------ ISLA IXKAAN (jungle, ruins and a few impossible things)
const X={id:'ixkaan',name:'Isla Ixkaan',tag:'Lost jungle island',size:4096,seed:73,jungle:true,
 blurb:'Pyramids above the treetops, blue cenotes, stone islands in the sky and a feathered serpent who keeps his own hours.',
 spots:{runway:[560,860],pyramid:[60,-250],plaza:[60,-150],court:[-96,-120],obs:[222,-30],warriors:[196,-205],jaguar:[-262,296],moon:[-150,392],lost:[-880,190],village:[1120,470],church:[1120,392],pier:[1180,690],lagoon:[-280,830],cenote:[360,-620],cenote2:[480,210],cenote3:[-640,560],mirador:[1236,-330],cove:[1210,-110],pad:[330,120],sky:[-250,-900],jaws:[736,-1262],whale:[1660,-1330]},
 runway:{p:[560,860],hdg:78,len:460,w:34,h:14},dock:{p:[559,1159],hdg:100,shore:[330,36]},
 flats:[{p:[340,907],to:[780,813],r:50,h:14,b:130},{p:[60,-150],r:205,h:33,b:110},{p:[-262,296],r:44,h:45,b:60},{p:[-150,392],r:40,h:45,b:60},{p:[-880,190],r:92,h:28,b:80},{p:[1120,470],r:122,h:11,b:90},{p:[1236,-330],r:52,h:29,b:30},{p:[330,120],r:32,h:38,b:70},{p:[1210,-110],r:34,h:3.4,b:40}],
 roads:[[[780,780],[930,640],[1080,540]],[[560,800],[430,520],[420,330],[250,120],[120,20]],[[1120,370],[1140,60],[1180,-230]],[[120,20],[-150,180],[-210,330]]],
 // the sunken river: from the wall of the great cenote to the sea
 tunnel:{r:19,glyph:true,cave:{halls:[[.34,.07,7],[.74,.06,5]],sky:[.52],plain:1,a:[.55,.50,.39],b:[.42,.35,.25]},pts:smoothLine([[338,9,-588],[402,9,-690],[474,10,-790],[440,13,-900],[500,13,-1000],[606,10,-1078],[690,9,-1180],[756,9,-1310]],7)},
 _isl:[[1620,120,60],[1560,-560,46],[-1640,700,80],[930,1560,70]],
 _riv:smoothLine([[-640,-705],[-540,-540],[-455,-350],[-530,-130],[-450,80],[-600,300],[-520,520],[-340,700],[-240,860],[-190,1060],[-130,1300],[-40,1800]],7),
 _cen:[[360,-620,50],[480,210,30],[-640,560,34]],
 // round limestone towers, close together in the mountains and here and there along the river
 _kar:(()=>{const o=[],f=(x,z)=>hyp(x+880,z+700);for(let i=0;i<9;i++)for(let j=0;j<9;j++){const a=noise(i*3.1+.5,j*2.7+.3),b=noise(i*2.3+9.4,j*3.3+4.6),x=-1330+i*118+a*110,z=-1290+j*128+b*110,q=f(x,z);if(q>640||hyp(x+640,z+705)<95)continue;const e=1-q/700;o.push([x,z,62+46*Math.abs(b)+e*26,70+190*e*(.65+.6*Math.abs(a+b))])}o.push([-1010,470,70,92],[-1130,330,82,120],[-1000,-110,66,84],[-770,-60,52,70],[-300,560,46,52],[-700,800,64,86],[-860,700,56,66],[820,-700,62,64],[900,-560,50,48]);return o})(),
 height(x,z){
  const w=fbm(x*.0012+91,z*.0012-33,4),a=Math.atan2(z,x),r=hyp(x*.97,z*1.05),R=1400+560*w+60*Math.sin(a*2+.6)+46*Math.sin(a*5);
  let d=R-r;for(const q of X._isl)d=Math.max(d,q[2]-hyp(x-q[0],z-q[1])+w*110);
  // a wide, bright shelf with a reef along its edge on the east side; deep water comes closer on the west
  const e=ss(-.35,.6,Math.cos(a));let h;if(d<0){const k=-d;h=lerp(-k*.13,-k*.016-ss(250,560,k)*(k-250)*.16+ss(190,250,k)*ss(330,270,k)*2.7*(.55+.9*noise(x*.02,z*.02)),e)-1.15;h=Math.min(-1.0,Math.max(-44,h))}else h=Math.min(d*.06,6.5)-1.15;
  const inl=ss(50,380,d);
  h+=inl*(15+30*Math.max(0,fbm(x*.0024+4,z*.0024,4)+.12)+4*fbm(x*.012,z*.012,3));
  const m=Math.exp(-Math.pow(hyp(x+880,z+700)/560,2.2));h+=inl*m*(46+120*ridge(x*.003+3,z*.003,4));
  const n=noise(x*.021,z*.021)*9;let kt=0;for(const q of X._kar){const t=1-(hyp(x-q[0],z-q[1])+n)/q[2];if(t>0)kt=Math.max(kt,q[3]*(ss(0,.5,t)*.82+.18*ss(.3,1,t)))}h+=inl*kt;
  for(const f of X.flats)h=flatTo(h,x,z,f);
  const tn=polyDist(x,z,X._tun);if(tn<120&&d>40)h=Math.max(h,lerp(h,43+5*fbm(x*.02,z*.02,2),ss(118,40,tn)*ss(40,110,d)));
  h=carve(h,polyDist(x,z,X._riv),17,-5,64);
  const lg=hyp((x+280)*.82,z-830)+w*70+noise(x*.012,z*.012)*26;if(lg<330){const y=Math.max(-5.5,-2.2-(210-lg)*.05);h=Math.min(h,lerp(y,Math.max(h,y),ss(196,322,lg)))}
  h=carve(h,Math.min(segDist(x,z,722,-1240,800,-1560),segDist(x,z,681,-1168,722,-1240)),27,-9,40);
  h=cliff(h,x,z,[650,-1126,-.65,.76,40]);
  for(const c of X._cen){const q=hyp(x-c[0],z-c[1])+noise(x*.06,z*.06)*4;if(q<c[2]+9)h=Math.min(h,lerp(-15,h,ss(c[2]-3,c[2]+8,q)))}
  return h;},
 color(h,s,x,z,n){let c;if(h<2.6)c=[.965,.93,.83];else{c=mix3([.2,.36,.13],[.36,.49,.18],.5+.5*n);if(h<5.5)c=mix3([.95,.91,.78],c,ss(2.6,5.5,h));
   c=mix3(c,[.3,.27,.16],ss(.1,.45,fbm(x*.007+12,z*.007+3,3))*.4)}
  // the court of the great pyramid, swept and paler, with worn paths leading out
  const p=hyp(x-60,z+150)+noise(x*.03,z*.03)*18;c=mix3(c,[.62,.6,.38],ss(204,150,p)*.75);
  const L=hyp((x+280)*.82,z-830);if(h<1.4&&L<380)c=mix3([.93,.91,.8],[.55,.72,.66],ss(1.4,-3,h)*.6);
  return mix3(c,[.55,.53,.46],ss(.72,1.2,s+.15*n));},
 trees(h,s,x,z,n){if(h<2.8||s>1.15)return null;const k=noise(x*.013+7,z*.013),sh=ss(9,3,h);if(sh>.3)return ['palm',.55*ss(-.35,.3,n)];if(hyp(x-60,z+150)<222)return null;
  const q=.62+.3*ss(-.5,.3,n);if(k>.34)return ['ceiba',q*.5];if(k<-.42)return ['palm',q*.5];return ['jungle',q*(s>.8?.55:1)]},
 rock:[.56,.54,.47],
};
X._tun=X.tunnel.pts.map(p=>[p[0],p[2]]);
 {const P=X.tunnel.pts,in_=p=>X.height(p[0],p[2])>p[1]+X.tunnel.r+4;X.tunnel.pts=P.slice(Math.max(0,P.findIndex(in_)-1),P.findLastIndex(in_)+2)}
// what the shaders need to know about each: rock colour and layers, sea colours, height of the swell
const LOOKS={marisol:{rockC:[.26,.205,.15,.5],rockL:[4,5],swell:.8,sea:['#0a3f60','#35aaa6'],cars:28},frost:{rockC:[.15,.16,.18,.4],rockL:[5,6],swell:1.1,sea:['#0e4054','#4a9c9a'],aurora:1,cloud:820,cars:22},mikazuki:{rockC:[.19,.17,.145,.55],rockL:[6,5],swell:.72,sea:['#0b3a50','#3f9f90'],cars:26},nation:{rockC:[.42,.2,.12,.75],rockL:[5,4],swell:.95,sea:['#0d3850','#3a948c'],cars:64},ixkaan:{rockC:[.2,.19,.14,.5],rockL:[5,4],swell:.62,sea:['#06506e','#37c2b8'],cars:20}};
export const ISLANDS={marisol:M,frost:F,mikazuki:K,nation:N,ixkaan:X};
for(const k in LOOKS)Object.assign(ISLANDS[k],LOOKS[k]);
// every part of the sea that can be flown over, the five islands of the flight school first
export const REGIONS={...ISLANDS,...MORE};

export const GRID=768;
// runways are levelled last, so no neighbouring slope or plateau can spread over the tarmac
function* levelRunway(hf){const R=hf.def.runway,a=R.hdg*D2R,s=Math.sin(a),c=-Math.cos(a),n=GRID+1,m=hf.cell*1.5+6;for(let j=0;j<n;j++){if(j%128===127)yield;for(let i=0;i<n;i++){const x=i*hf.cell-hf.half-R.p[0],z=j*hf.cell-hf.half-R.p[1];if(x*x+z*z>16e4)continue;const u=Math.max(0,Math.abs(x*s+z*c)-R.len/2-m),v=Math.max(0,Math.abs(-x*c+z*s)-R.w/2-m),d=hyp(u,v);if(d<44){const k=j*n+i;hf.H[k]=lerp(R.h,hf.H[k],ss(0,44,d))}}}}
export class HeightField{
 constructor(def,later){this.def=def;this.size=def.size;this.half=def.size/2;this.n=GRID;this.cell=def.size/GRID;const n=GRID+1;this.H=new Float32Array(n*n);if(!later)for(const _ of this.grow());}
 // worked out a few rows at a time, so an island can take shape while another is being flown over
 *grow(){const def=this.def,n=GRID+1,H=this.H;for(let j=0;j<n;j++){if(j%3===2)yield;for(let i=0;i<n;i++){const x=i*this.cell-this.half,z=j*this.cell-this.half;let h=def.height(x,z);const e=Math.max(Math.abs(x),Math.abs(z))/this.half;if(e>.9)h=lerp(h,-46,ss(.9,.99,e));H[j*n+i]=h}}yield;yield*carveRoads(this);yield;yield*levelRunway(this)}
 at(x,z){const n=GRID+1,u=(x+this.half)/this.cell,v=(z+this.half)/this.cell;if(u<0||v<0||u>=GRID||v>=GRID)return -46;const i=u|0,j=v|0,a=u-i,b=v-j,H=this.H,k=j*n+i;
  const h00=H[k],h10=H[k+1],h01=H[k+n],h11=H[k+n+1];return a+b<=1?h00+(h10-h00)*a+(h01-h00)*b:h11+(h01-h11)*(1-a)+(h10-h11)*(1-b)}
 normal(x,z,o){const e=this.cell*.6,a=this.at(x-e,z),b=this.at(x+e,z),c=this.at(x,z-e),d=this.at(x,z+e);const nx=a-b,ny=2*e,nz=c-d,l=1/Math.sqrt(nx*nx+ny*ny+nz*nz);o.x=nx*l;o.y=ny*l;o.z=nz*l;return o}
 slope(x,z){const e=this.cell;return hyp(this.at(x+e,z)-this.at(x-e,z),this.at(x,z+e)-this.at(x,z-e))/(2*e)}
}
