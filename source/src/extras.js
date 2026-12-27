// Collectibles, stamps (achievements) and save data.
import {hyp,D2R} from './util.js';
const at=(w,x,z,a)=>[x,Math.max(0,w.hf.at(x,z))+a,z];
export const FEATHERS={
 marisol:w=>{const s=w.def.spots;return [at(w,s.castle[0]+7,s.castle[1]-19,96),at(w,-300,-520,40),at(w,s.light[0],s.light[1],46),at(w,s.fair[0],s.fair[1],40),[180,16,1452],at(w,s.church[0],s.church[1]+15,46),at(w,1180,1330,10),at(w,...s.town,30),[-60,14,60],at(w,-1640,-420,14)]},
 frost:w=>{const s=w.def.spots;return [at(w,-420,-620,60),at(w,s.obs[0],s.obs[1],36),at(w,s.village[0],s.village[1],42),at(w,1310,84,40),[1640,80,560],at(w,-1130,160,64),[-900,12,-420],at(w,260,430,14),[1500,70,1420],at(w,-300,860,34)]},
 mikazuki:w=>{const s=w.def.spots;return [at(w,...s.pagoda,76),[60,38,-260],at(w,...s.shrine,20),at(w,...s.light,36),at(w,...s.onsen,16),at(w,-420,120,14),at(w,560,-120,14),at(w,...s.teahouse,20),at(w,620,-950,40),[-690,14,-830]]},
 nation:w=>{const s=w.def.spots;return [at(w,s.liberty[0]+3,s.liberty[1],56),at(w,s.nyc[0]+8,s.nyc[1]+10,150),[s.sf[0]-62,14,s.sf[1]-212],at(w,s.stl[0]+48,s.stl[1],28),at(w,s.rushmore[0],s.rushmore[1]+30,96),at(w,s.seattle[0]-30,s.seattle[1]+20,88),at(w,...s.tower,16),[s.canyon[0],18,s.canyon[1]],at(w,...s.geyser,46),at(w,s.vegas[0],s.vegas[1],30)]},
 ixkaan:w=>{const s=w.def.spots,T=w.def.tunnel.pts,m=T[T.length>>1];return [[w.hoop[0],w.hoop[1],w.hoop[2]],at(w,...s.pyramid,74),[s.cenote2[0],4,s.cenote2[1]],[m[0],m[1]+3,m[2]],[s.sky[0]+94,340,s.sky[1]-46],at(w,s.lost[0]+15,s.lost[1]+9,24),[s.pier[0],5.4,s.pier[1]+190],at(w,s.church[0],s.church[1]+14,38),at(w,...s.moon,66),at(w,1560,-560,16)]}, 
 shoals:w=>{const s=w.def.spots,r=w.radio;return [at(w,...s.light,54),[r.x,r.y+24,r.z],[-300,20,948],at(w,...s.village,24),[s.carrier[0],64,s.carrier[1]],[s.galleon[0],16,s.galleon[1]],[s.wayfarer[0],14,s.wayfarer[1]],at(w,60,-930,14),[80,9,-815],at(w,420,-1000,12)]},
 cinder:w=>{const s=w.def.spots;return [[0,352,-150],at(w,...s.village,24),at(w,...s.obs,30),at(w,...s.springs,26),at(w,...s.mine,34),[s.columns[0],16,s.columns[1]-60],at(w,262,320,34),at(w,-1300,-820,14),[s.pier[0]-124,22,s.pier[1]-8],at(w,820,520,36)]},
 aerie:w=>{const s=w.def.spots,d=w.dial,a=w.airship,b=w.bells;return [[d.x,d.y+30,d.z],[a.x,a.y+22,a.z],[b[0],b[1]+16,b[2]],[330,612,-840],at(w,...s.camp,26),[-620,446,-260],[-430,472,420],[700,532,-470],at(w,60,590,12),[-210,424,-430]]},
};
export const STARS={shoals:w=>[180,12,-660],cinder:w=>[-200,9,-1180],aerie:w=>[-60,372,-620],marisol:w=>[-1560,16,-60],frost:w=>w.falls?[w.falls[0],9,w.falls[1]]:[-400,9,-180],mikazuki:w=>{const T=w.def.tunnel.pts;return [T[28][0],T[28][1]+4,T[28][2]]},nation:w=>[w.nycPark[0],Math.max(0,w.hf.at(...w.nycPark))+7,w.nycPark[1]],ixkaan:w=>[w.def.spots.sky[0]+4,214,w.def.spots.sky[1]-6]};
const near=(g,x,y,z,r)=>{const p=g.m.v.p;return Math.hypot(p.x-x,p.y-y,p.z-z)<r};
const S=(g,k)=>g.w.def.spots[k];
export const STAMPS=[
 {id:'arch',n:'Needle eye',h:'Fly through the sea arch',i:'marisol',t:g=>near(g,-1560,16,-60,20)},
 {id:'wheel',n:'Hub cap',h:'Pass between the spokes of the big wheel',i:'marisol',t:g=>{const p=g.w.subjects.wheel.pos;return near(g,p.x,p.y,p.z,26)&&Math.abs(g.m.v.p.z-p.z)<3}},
 {id:'crater',n:'Warm feet',h:'Drop into the volcano crater',i:'marisol',t:g=>hyp(g.m.v.p.x+300,g.m.v.p.z+520)<75&&g.m.v.p.y<g.w.hf.at(-300,-520)+32},
 {id:'castle',n:'Storming in',h:'Land inside the castle walls',i:'marisol',t:g=>g.m.v.grounded&&hyp(g.m.v.p.x-560,g.m.v.p.z+240)<34},
 {id:'flare',n:'Medium rare',h:'Pass close to the refinery flare and live',i:'frost',t:g=>{const h=g.w.hot;return near(g,h.x,h.y,h.z,24)&&!near(g,h.x,h.y,h.z,h.r+1)}},
 {id:'aurora',n:'Night owl',h:'Fly above 500 m under the northern lights',i:'frost',t:g=>g.gfx.todName==='night'&&g.m.v.p.y>500},
 {id:'rig',n:'Offshore visit',h:'Land on an oil rig helipad',i:'frost',t:g=>g.m.v.grounded&&g.m.v.p.y>28&&(hyp(g.m.v.p.x-1640,g.m.v.p.z-560)<34||hyp(g.m.v.p.x-1500,g.m.v.p.z-1420)<34)},
 {id:'torii',n:'Good manners',h:'Enter the lagoon through the great gate',i:'mikazuki',t:g=>near(g,60,11,-260,11)},
 {id:'cave',n:'Spelunker',h:'Reach the heart of the glowing cave',i:'mikazuki',t:g=>{const q=g.w.tunInfo(g.m.v.p);return q&&q.c[3]>24&&q.c[3]<34}},
 {id:'pagoda',n:'Top floor',h:'Circle the pagoda spire within arm\'s reach',i:'mikazuki',t:g=>near(g,-330,g.w.hf.at(-330,-1120)+62,-1120,14)},
 {id:'bridge',n:'Toll dodger',h:'Fly under the big red bridge',i:'nation',t:g=>{const [x,z]=S(g,'sf');return Math.abs(g.m.v.p.x-(x-62))<8&&g.m.v.p.y<25&&g.m.v.p.z>z-320&&g.m.v.p.z<z-105&&!g.m.v.grounded}},
 {id:'garch',n:'Gateway',h:'Pass under the great steel arch',i:'nation',t:g=>{const [x,z]=S(g,'stl');return Math.abs(g.m.v.p.x-x-48)<4&&Math.abs(g.m.v.p.z-z)<24&&g.m.v.p.y<g.w.hf.at(x,z)+50&&!g.m.v.grounded}},
 {id:'rocket',n:'Lift-off',h:'Be there when the rocket goes up',i:'nation',t:g=>g.flags.rocket},
 {id:'nose',n:'Sculptor',h:'Give the granite faces a new nose with a soft dart',i:'nation',t:g=>g.flags.nose},
 {id:'canyon',n:'River level',h:'Stay deep in the canyon for ten seconds',i:'nation',t:(g,dt)=>{const c=S(g,'canyon');const p=g.m.v.p;const inn=p.y<45&&hyp(p.x-c[0],p.z-c[1])<330&&g.w.hf.at(p.x,p.z)<30&&!g.m.v.grounded;g.cT=inn?(g.cT||0)+dt:0;return g.cT>10}},
 {id:'geyser',n:'Free lift',h:'Fly through the geyser while it erupts',i:'nation',t:g=>{const q=g.w.geyser;return q&&g.w.t%22<9&&hyp(g.m.v.p.x-q.x,g.m.v.p.z-q.z)<6&&g.m.v.p.y<q.h+34}},
 {id:'train',n:'Express service',h:'Keep up with the prairie train for five seconds',i:'nation',t:(g,dt)=>{const q=g.w.train,p=g.m.v.p;g.tT=q&&!g.m.v.grounded&&hyp(p.x-q.x,p.z-q.z)<45&&p.y-q.y<45?(g.tT||0)+dt:0;return g.tT>5}},
 {id:'hoop',n:'Match point',h:'Fly through the great stone ring in the ball court',i:'ixkaan',t:g=>{const q=g.w.hoop,p=g.m.v.p;return Math.abs((p.x-q[0])*Math.sin(q[3])+(p.z-q[2])*Math.cos(q[3]))<2.2&&Math.hypot(p.x-q[0],p.y-q[1],p.z-q[2])<7.4}},
 {id:'quetzal',n:'Pen pals',h:'Fly beside the feathered serpent for four seconds',i:'ixkaan',t:(g,dt)=>{const q=g.w.subjects.quetzal.pos;g.qT=near(g,q.x,q.y,q.z,46)&&!g.m.v.grounded?(g.qT||0)+dt:0;return g.qT>4}},
 {id:'sunken',n:'The way out',h:'Follow the sunken river from the great cenote to the sea',i:'ixkaan',t:g=>{const q=g.w.tunInfo(g.m.v.p),n=g.w.def.tunnel.pts.length;if(!q){g.rS=0;return false}if(q.c[3]<7)g.rS=1;return g.rS&&q.c[3]>n-6}},
 {id:'skyland',n:'Upper floor',h:'Land on one of the islands in the sky',i:'ixkaan',t:g=>g.m.v.grounded&&g.m.v.p.y>240&&hyp(g.m.v.p.x+250,g.m.v.p.z+900)<190},
 {id:'skim',n:'Skimmer',h:'Fly five seconds within three metres of the water',t:(g,dt)=>{const v=g.m.v,G=g.w.ground(v.p.x,v.p.z,v.p.y);const o=G.water&&v.p.y-v.off<3&&!v.grounded&&v.speed>9;g.sT=o?(g.sT||0)+dt:0;return g.sT>5}},
 {id:'feather',n:'Butter',h:'Touch down softer than 0.8 m/s',t:g=>g.flags.soft},
 {id:'high',n:'Thin air',h:'Climb above 1,200 metres',t:g=>g.m.v.kind!=='diver'&&g.m.v.p.y>1200},
 {id:'whale',n:'Whale of a time',h:'Take a best shot of a whale',t:g=>g.flags.photo==='whale'},
 {id:'serpent',n:'Nobody will believe you',h:'Photograph the lagoon serpent',i:'mikazuki',t:g=>g.flags.anyphoto==='serpent'},
 {id:'spring',n:'Five alive',h:'Chain five perfect springs',t:g=>g.flags.chain>=5},
 {id:'daily',n:'Regular',h:'Finish today\'s flight on three different days',t:g=>g.save.daily.count>=3},
 {id:'streak',n:'Early riser',h:'Finish today\'s flight five days in a row',t:g=>g.save.daily.best>=5},
 {id:'ghost',n:'Beside yourself',h:'Beat your own best score while your ghost watches',t:g=>g.flags.beat},
 {id:'hundred',n:'Flawless',h:'Score 100 on any test',t:g=>g.flags.hundred},
 {id:'star',n:'Bird of a feather',h:'Find a hidden warp star',t:g=>g.flags.star},
];
const KEY='updraft.v1';
export const Save={d:null,load(){const base={best:{},times:{},feathers:{},stamps:{},album:[],opts:{shake:true,rumble:true,flash:true,calls:true,music:.7,sfx:.85,quality:'auto',invert:false,hints:true,ghost:true,all:false,skill:'normal'},pilot:'heron',looks:{},own:null,livery:0,stars:{},ghosts:{},daily:{last:'',streak:0,best:0,count:0},flown:0,seen:{},films:{},finds:{},shelf:{},shots:0,race:null,story:null,combo:{},shows:{},places:{}};try{const s=JSON.parse(localStorage.getItem(KEY)||'null');this.d=s?{...base,...s,opts:{...base.opts,...s.opts}}:base;if(!this.d.looks||typeof this.d.looks!=='object')this.d.looks={}}catch(e){this.d=base}return this.d},save(){try{localStorage.setItem(KEY,JSON.stringify(this.d));return true}catch(e){if(Object.keys(this.d.ghosts).length){delete this.d.ghosts[Object.keys(this.d.ghosts)[0]];return this.save()}if(this.d.album.length>3){this.d.album.splice(0,3);return this.save()}return false}},wipe(){try{localStorage.removeItem(KEY)}catch(e){}return this.load()}};
