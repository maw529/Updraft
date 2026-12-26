// The smaller places out at sea, between the five islands of the flight school. Same idea as islands.js: land, layout, colours, no rendering.
import {lerp,ss,hyp,noise,fbm,ridge,polyDist,smoothLine,flatTo,mix3} from './util.js';

// ------------------------------------------------------------------ LANTERN SHOALS (sandbanks, sea forts, wrecks, a carrier that became a town)
const S={id:'shoals',name:'Lantern Shoals',tag:'Sandbanks, wrecks and a floating town',size:3072,seed:311,small:true,
 blurb:'A bank of sand where charts go wrong. Old sea forts, older wrecks, and an aircraft carrier with washing on the line.',
 spots:{runway:[60,330],light:[-620,-420],village:[470,430],carrier:[840,-700],forts:[-980,260],freighter:[-300,960],galleon:[980,380],wayfarer:[-1010,-760],stacks:[60,-930],pad:[-120,372],whale:[1180,-1150],arch:[250,-880]},
 runway:{p:[60,330],hdg:80,len:320,w:28,h:5},dock:{p:[-15,520],hdg:100,shore:[350,44]},
 flats:[{p:[-90,356],to:[210,304],r:46,h:5,b:44},{p:[-620,-420],r:20,h:44,b:16}],
 free:{pad:[-120,372],hi:[-260,430,900],th:[[330,60,85,4.4,460],[-560,120,85,4.6,520],[820,-420,90,4.8,560]]},
 places:[['village',70,26],['light',14,4],['pad',60,12]],
 ground:[['village',60,'#e2d3a8'],['pad',50,'#e2d3a8']],
 rockC:[.24,.2,.155,.5],rockL:[5,4],swell:.7,sea:['#0a4762','#3cbcae'],rock:[.52,.45,.38],
 // islets: x, z, radius, height
 _isl:[[60,330,235,5],[-150,390,150,5],[470,430,150,5],[700,560,70,4],[-620,-420,72,46],[-520,-330,90,5],[-1090,-650,95,6],[-880,-860,70,5],[1040,470,110,5],[-420,1010,90,4],[-330,-820,60,58],[60,-930,72,82],[250,-880,40,44],[-90,-1040,46,64],[420,-1000,34,50],[-180,-700,44,5],[330,-560,70,5],[-1180,600,60,5],[640,1000,80,5]],
 height(x,z){
  const w=fbm(x*.0021+17,z*.0021-9,4),r=hyp(x*.92,z);
  // the bank: ripples of sand just under the surface, with deeper channels winding through
  const e=ss(1420,980,r+w*300),bars=ridge(x*.0032+2,z*.0032+5,3),ch=Math.abs(fbm(x*.0017-4,z*.0017+8,3));
  let h=lerp(-34,-3.4+3.3*ss(.5,.82,bars)-5.5*ss(.1,.015,ch)+.7*noise(x*.05,z*.013),e);
  h=lerp(h,-24,ss(330,190,hyp((x-840)*.8+(z+700)*.35,(z+700)*1.25-(x-840)*.2)));
  const n=noise(x*.03,z*.03)*.16+noise(x*.08+3,z*.08)*.06;
  for(const q of S._isl){const d=hyp(x-q[0],z-q[1]);if(d>q[2]*1.9)continue;const t=1-d/q[2]+n;
   if(q[3]>20){const k=q[3]*(.72*ss(.02,.2,t)+.28*ss(.12,.8,t))+4*noise(x*.05,z*.05)*ss(.1,.3,t);if(t>-.35)h=Math.max(h,t>0?k-1.5:-1.5+t*14)}
   else h=Math.max(h,t>0?Math.min(q[3]+1.2*noise(x*.02,z*.02),t*q[3]*2.6)-.3:Math.max(-6,t*7)-.3)}
  for(const f of S.flats)h=flatTo(h,x,z,f);
  return h},
 color(h,s,x,z,n){const k=ss(4,9,h);let c=h<2.2?[.95,.9,.77]:mix3([.95,.9,.77],mix3([.42,.5,.24],[.62,.62,.34],.5+.5*n),ss(2.4,4.4,h+n*.8));if(h<.6)c=mix3(c,[.78,.86,.72],ss(.6,-2.5,h)*.5);c=mix3(c,[.36,.46,.22],k*.6);return mix3(c,[.52,.46,.38],ss(.7,1.15,s))},
 trees(h,s,x,z,n){if(h<2.9||s>.75)return null;return h<14?['palm',.42*ss(-.3,.3,n)]:[n>.1?'broad':'palm',.3]},
};
// ------------------------------------------------------------------ CINDER (a volcano that is awake)
const C={id:'cinder',name:'Cinder',tag:'The mountain that is awake',size:3584,seed:523,small:true,
 blurb:'Black sand, blue springs and a lake of fire. The people of Port Ember say it only grumbles.',
 spots:{runway:[-500,850],village:[-860,330],crater:[0,-150],obs:[-390,-610],springs:[690,-330],mine:[330,-900],columns:[-200,-1085],lava:[575,925],pad:[-640,640],whale:[-1420,900],pier:[-1080,360]},
 runway:{p:[-500,850],hdg:115,len:400,w:32,h:12},dock:{p:[-1168,552],hdg:200,shore:[70,58]},
 flats:[{p:[-690,762],to:[-310,938],r:46,h:12,b:120},{p:[-860,330],r:96,h:16,b:110},{p:[-390,-610],r:30,h:190,b:60},{p:[330,-900],r:56,h:40,b:90},{p:[-640,640],r:26,h:20,b:60}],
 free:{pad:[-640,640],hi:[-900,520,1150],th:[[0,-150,130,7.5,900],[430,500,80,5.4,620],[-560,300,85,4.6,560],[690,-330,75,4.8,560]]},
 places:[['village',88,40],['springs',60,14],['obs',24,8],['mine',40,8],['pad',30,6]],
 ground:[['village',84,'#6d655b'],['obs',30,'#7d746a'],['mine',58,'#a8986a'],['springs',70,'#d9c9a0']],
 bird:['#f3f1ec','#3b3f45','#e8832a'],
 rockC:[.20,.178,.165,.5],rockL:[4,6],swell:1,sea:['#0b3148','#3a8d92'],rock:[.33,.295,.275],cloud:760,
 // the way the lava takes to the sea, and where it is seen as a glowing stream
 _lava:smoothLine([[62,-92],[150,10],[230,150],[262,320],[360,470],[430,640],[520,800],[590,960],[640,1130],[676,1300]],5),
 _lav2:smoothLine([[230,150],[330,190],[450,200],[560,290],[640,420],[770,500],[900,560],[1040,640],[1200,690]],5),
 height(x,z){
  const w=fbm(x*.0013+51,z*.0013+12,4),a=Math.atan2(z,x),r=hyp(x,z*1.03),R=1180+430*w+60*Math.sin(a*3+.4)+36*Math.sin(a*7);let d=R-r;
  for(const q of [[-1300,-820,70],[1330,-640,60],[1180,1180,50],[-1480,-60,40]])d=Math.max(d,q[2]-hyp(x-q[0],z-q[1])+w*80);
  let h=d<0?Math.max(-46,d*.17-1.3):Math.min(d*.06,7)-1.3;const inl=ss(70,420,d);
  h+=inl*(12+34*Math.max(0,fbm(x*.0028+7,z*.0028,4)+.15)+6*fbm(x*.013,z*.013,3));
  // the cone, cut by gullies that run downhill, and the crater with its lake
  const vx=x,vz=z+150,vd=hyp(vx,vz),va=Math.atan2(vz,vx),g=noise(va*5.1+3,vd*.0022)*.6+noise(va*11.7,vd*.003+9)*.4,cone=560*Math.exp(-Math.pow(vd*(1+.07*w)/470,1.35));
  h+=cone*ss(-50,150,d)*(1+g*.13*ss(120,330,vd)*ss(1000,500,vd)+.09*(ridge(x*.007,z*.007,3)-.5));
  const rim=vd+noise(va*3.2,4)*16;if(rim<172)h=lerp(306,h,Math.pow(ss(84,172,rim),1.5));
  h+=150*Math.exp(-Math.pow(hyp(x+560,z+470)/210,2))*(.9+.3*ridge(x*.006,z*.006,3))*inl;
  const l1=polyDist(x,z,C._lava),l2=polyDist(x,z,C._lav2),l=Math.min(l1,l2);if(l<70&&d>-30&&vd>92)h-=13*ss(46,8,l)*ss(92,190,vd);
  // the crater wall is broken where the lake spills over: the floor of the gap only ever falls, from the lake's edge to the open slope
  if(l1<130&&vd>60&&vd<360){const f=317.6-Math.max(0,vd-150)*.12+Math.max(0,l1-15+noise(va*14,vd*.021)*9)*(1.45+.35*noise(vd*.03,va*6)),k=Math.max(9-Math.abs(h-f),0);h=Math.min(h,f)-k*k/36}
  // pools in steps below the springs
  const sx=(x-690)*.8+(z+330)*.35,sd=hyp(x-690,z+330);if(sd<150){const base=66-sx*.17,q=Math.floor(base/5)*5+ss(.55,1,base/5-Math.floor(base/5))*5;h=lerp(q,h,ss(90,150,sd))}
  for(const f of C.flats)h=flatTo(h,x,z,f);
  // a palisade of cliffs on the north shore
  if(z<-900&&Math.abs(x+200)<460){const k=ss(460,330,Math.abs(x+200)),q=d+noise(x*.03,z*.03)*9;h=lerp(h,q>38?Math.max(h,46+6*noise(x*.02,z*.02)):Math.min(h,-7+q*.05),k*ss(-60,0,q))}
  return h},
 color(h,s,x,z,n){let c=h<3?[.25,.24,.245]:mix3([.41,.385,.365],[.53,.48,.445],.5+.5*n);const vd=hyp(x,z+150);
  // moss and grass keep to the lower slopes, away from the young lava
  const l=Math.min(polyDist(x,z,C._lava),polyDist(x,z,C._lav2)),gr=ss(3.5,9,h)*ss(250,90,h+n*60)*ss(40,170,l+n*60)*ss(-.55,.1,n+fbm(x*.005+3,z*.005,3));c=mix3(c,mix3([.35,.44,.16],[.52,.55,.22],.5+.5*n),gr*.92);
  c=mix3(c,[.42,.2,.13],ss(330,170,vd)*(.35+.4*Math.max(0,n)));c=mix3(c,[.76,.68,.24],ss(210,150,vd)*ss(.15,.5,noise(x*.02,z*.02)+.2*n)*.75);c=mix3(c,[.1,.09,.09],ss(30,12,l)*.9);
  const sd=hyp(x-690,z+330);if(sd<130)c=mix3(c,[.86,.8,.66],ss(130,70,sd+n*20));
  return mix3(c,[.31,.28,.265],ss(.8,1.25,s)*.8)},
 trees(h,s,x,z,n){if(h<5||h>210||s>.7||hyp(x,z+150)<380)return null;const l=Math.min(polyDist(x,z,C._lava),polyDist(x,z,C._lav2));if(l<150||hyp(x-690,z+330)<140)return null;const k=fbm(x*.005+3,z*.005,3)+n;return k>-.05?[h<14?'palm':n>.25?'maple':'pine',.5*ss(-.05,.6,k)]:null},
};
C._hole=[0,-150];
// ------------------------------------------------------------------ THE AERIE (pillars in a storm, islands in the air, and what the club's founder found)
const A={id:'aerie',name:'The Aerie',tag:'Not on any chart',size:3072,seed:907,small:true,hidden:true,
 blurb:'Pillars of rock inside a storm that never moves, and above them islands that never fall.',
 spots:{runway:[0,110],dial:[-60,-620],camp:[150,210],crown:[330,-840],pad:[-150,150],bells:[620,-160],garden:[-620,-260],mooring:[290,40],whale:[-1180,900],falls:[-250,40]},
 runway:{p:[0,110],hdg:62,len:360,w:30,h:300},dock:{p:[60,640],hdg:90,shore:[0,40]},
 flats:[{p:[-160,195],to:[160,25],r:44,h:300,b:26}],
 free:{pad:[-150,150],hi:[-520,560,900],th:[[-330,460,90,6,900],[420,330,90,6,900],[250,-420,95,6.4,1000],[-560,-600,85,6,960]]},
 places:[['camp',56,9],['pad',44,5]],ground:[['camp',44,'#b9a988'],['pad',34,'#b9a988']],bird:['#fbfaf5','#cfd6dd','#e8b23a'],
 rockC:[.215,.19,.155,.6],rockL:[5,6],swell:1.35,sea:['#0c2c40','#3f8f95'],rock:[.5,.45,.38],cloud:900,
 // pillars: x, z, radius, height
 _pil:(()=>{const o=[];for(let i=0;i<46&&o.length<26;i++){const a=i*2.39996+.4,q=430+((i*137)%700),x=Math.cos(a)*q,z=100+Math.sin(a)*q*.95,r=30+((i*53)%37),h=90+((i*97)%290)*(1-q/2600);if(o.some(p=>hyp(p[0]-x,p[1]-z)<p[2]+r+50)||hyp(x-60,z-640)<190||hyp(x+60,z+620)<120)continue;o.push([x,z,r,h])}return o})(),
 height(x,z){
  const n=noise(x*.017,z*.017)*.5+noise(x*.05+5,z*.05)*.22,f=fbm(x*.003+8,z*.003,3);let h=lerp(-40,-15+9*f,ss(1420,1050,hyp(x,z)));
  const q=hyp(x*.86+z*.18,(z-110)*1.12)+n*46-315;// the great table in the middle
  if(q<90){const k=ss(26,-22,q),ledge=.62*ss(26,8,q)+.38*ss(-2,-22,q);h=Math.max(h,q>26?lerp(5,-9,ss(26,84,q)):lerp(5,299+9*fbm(x*.012,z*.012,3)*ss(-20,-90,q),k*.35+ledge*.65))}
  for(const p of A._pil){const d=hyp(x-p[0],z-p[1]);if(d>p[2]*2.2)continue;const t=1-d/p[2]+n*.42;h=Math.max(h,t>0?3+p[3]*(.7*ss(0,.24,t)+.3*ss(.2,.6,t))+9*noise(x*.04,z*.04)*ss(.3,.7,t):Math.max(-12,3+t*26))}
  {const d=hyp(x-60,z-590);if(d<150)h=Math.max(h,5-ss(30,140,d+n*40)*16)}
  for(const g of A.flats)h=flatTo(h,x,z,g);
  return h},
 color(h,s,x,z,n){let c=h<4?[.8,.76,.66]:mix3([.27,.4,.15],[.46,.54,.2],.5+.5*n);if(h>200)c=mix3(c,[.62,.6,.3],.35*ss(-.2,.6,n));return mix3(c,[.55,.5,.42],ss(.75,1.3,s))},
 trees(h,s,x,z,n){if(h<6||s>.95)return null;if(h>270&&hyp(x,z-110)<260&&n<.2)return null;return [h>200?(n>.15?'sakura':'pine'):'broad',.55*ss(-.3,.4,n)]},
};
export const MORE={shoals:S,cinder:C,aerie:A};
