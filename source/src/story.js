// The Lantern Road: the story, its people and its twenty flights. Only words and numbers live here; storyview.js puts them on screen.
import {hyp} from './util.js';
import {course} from './missions.js';
import {LANTERNS} from './shoals.js';
import {SKY} from './aerie.js';
import {WORDS,LEG_WORDS} from './script.js';
export {FINALE} from './script.js';
const gy=(w,x,z)=>Math.max(0,w.hf.at(x,z)),P4=(obj,time,acc,imp)=>({obj,time,acc,imp});
// who is who. Rivals keep the faces they race with (race.js); `like` is the build they borrow
export const CAST={
 pip:{name:'Pip',role:'Radio Shoals',c:'#2f9e8f',like:'wren',look:{skin:'#8d5a3b',face:'round',eyes:'#2f1c10',brows:'medium',nose:'button',mouth:'full',marks:'none',hair:'afro',hairC:'#1d1517',head:'headset',headC:'#20222a',headT:'#e3a90a',wear:'none',scarf:'short',scarfP:'dots',scarfC:'#e3a90a',scarfT:'#24606e',outfit:'explorer',top:'#24606e',legs:'#2b3350',trim:'#e3a90a'}},
 marlow:{name:'Marlow',role:'Gliders',c:'#c9852f',like:'heron',look:{shape:'straight',skin:'#f6d5bd',face:'long',eyes:'#5c6f80',brows:'thick',nose:'long',mouth:'thin',marks:'lines',beard:'tache',hair:'crop',hairC:'#8a8d91',head:'cap',headC:'#6a4027',headT:'#e3a90a',wear:'none',scarf:'long',scarfP:'tartan',scarfC:'#3d7a44',scarfT:'#c93a28',outfit:'shirt',top:'#efe9d8',legs:'#6a4027',trim:'#3d7a44'}},
 juno:{name:'Juno',role:'Jet packs',c:'#c2417c',like:'finch',look:{shape:'curved',skin:'#d99f73',face:'heart',eyes:'#4a2f1c',brows:'thick',nose:'straight',mouth:'full',marks:'scar',beard:'none',hair:'crop',hairC:'#c2417c',head:'none',wear:'up',lens:'#e8a13a',scarf:'none',outfit:'race',top:'#c2417c',legs:'#20222a',trim:'#efe9d8'}},
 baxter:{name:'Baxter',role:'Gyrocopters',c:'#8f8a7e',like:'pelican',look:{shape:'straight',skin:'#54331f',face:'square',eyes:'#2f1c10',brows:'thick',nose:'broad',mouth:'soft',marks:'lines',beard:'full',hair:'bald',hairC:'#8a8d91',head:'beanie',headC:'#c93a28',headT:'#efe9d8',wear:'none',scarf:'none',outfit:'shirt',top:'#24606e',legs:'#2b3350',trim:'#6a4027'}},
 odile:{name:'Odile',role:'Seaplanes',c:'#1d6fd1',like:'heron',look:{shape:'curved',skin:'#e8b48c',face:'oval',eyes:'#3f6f96',brows:'thin',nose:'long',mouth:'soft',marks:'lines',beard:'none',hair:'long',hairC:'#d9d6cf',head:'none',wear:'round',lens:'#c9d3d8',scarf:'long',scarfP:'stripes',scarfC:'#1d4e89',scarfT:'#efe9d8',outfit:'bomber',top:'#1d4e89',legs:'#efe9d8',trim:'#efe9d8'}},
 vane:{name:'Captain Vane',role:'Founder',c:'#d9a521',like:'wren',look:{height:'short',shape:'curved',skin:'#a36b45',face:'heart',eyes:'#7a5a2c',brows:'medium',nose:'straight',mouth:'thin',marks:'lines',beard:'none',hair:'curls',hairC:'#d9d6cf',head:'none',wear:'up',lens:'#e8a13a',scarf:'long',scarfP:'stars',scarfC:'#5a1f1c',scarfT:'#e3a90a',outfit:'captain',top:'#2b3350',legs:'#8f8a7e',trim:'#e3a90a'}},
 osprey:{name:'Osprey',role:'Five-time champion',c:'#c9a227',riv:1},magpie:{name:'Magpie',role:'Racer',c:'#2f9e8f',riv:1},drake:{name:'Colonel Drake',role:'Racer, retired twice',c:'#8a2f22',riv:1},lark:{name:'Lark',role:'Racer and show pilot',c:'#e85a8a',riv:1},rook:{name:'Rook',role:'Racer',c:'#b9402c',riv:1},
 rustus:{name:'Rustus Rex',role:'Clockwork king',c:'#3fae6a',rex:1},
};
export const CHAPTERS=[
 {n:'New Wings',h:'Something is blinking, out past the last lighthouse.'},
 {n:'The Wayfarer',h:'A flying boat with no crew, and a logbook with no pages.'},
 {n:'The Bell That Answers',h:'Port Ember rings one bell. Something rings back.'},
 {n:'The Storm That Never Moves',h:'It has been on every chart for forty years. Nobody asked why.'},
 {n:'The Great Dial',h:'Every wind in these islands comes from somewhere.'},
];
// the first nine lamps make a road from the cay to the wreck
const ROAD=LANTERNS.slice(0,9),lampAt=([x,z])=>[x+1.6,13,z];
export const CARRIER_RUN=[[640,90,-820],[250,104,-850],[40,112,-790],[-330,105,-610],[-660,122,-500],[-960,80,-160],[-1000,70,170],[-800,50,560],[-420,46,860],[-60,46,960],[420,46,780],[860,50,400],[1110,60,20],[1010,72,-420],[836,72,-705]];
export const SKY_RUN=[[-60,410,640],[200,420,520],[440,430,460],[640,440,180],[760,455,-60],[840,470,-330],[600,510,-640],[330,505,-660],[90,520,-740],[-160,500,-700],[-380,470,-600],[-560,465,-420],[-480,440,-190],[-330,420,60],[-200,410,330]];
const S=[];const add=(...a)=>S.push(...a);
/* The words are in script.js. talk: [when, ...lines]; when = {t:s} | {n:objectives done} | {ev:'event'} | {isle:id} | {d:metres to go} | {alt:m} | {storm:0..1} | {eye:1} */

// ================================================================= 1. NEW WINGS
add({id:'s1',ch:0,v:'glider',c:0,isle:'marisol',tod:'morning',name:'The Long Way Down',
 start:{p:[-1180,335,-60],hdg:80},rings:w=>course(w,[[-860,280,20],[-560,225,190],[-290,165,250],[-70,118,215]],{r:14}),land:{p:[180,180],r:28},soft:1.4,pts:P4(45,15,20,20),par:[95,190]},
{id:'s2',ch:0,v:'plane',c:0,isle:'marisol',tod:'dusk',name:'Something Blinking',
 free:true,trek:{to:'shoals',p:[95,660],r:75,wet:true,par:[165,330]}},
{id:'s3',ch:0,v:'stunt',c:1,isle:'shoals',tod:'day',name:'Magpie Calling',
 start:{p:[1010,95,-560],hdg:318,air:true,spd:50},rings:w=>course(w,CARRIER_RUN,{r:18,min:6}),needAll:true,goalRing:true,lead:{who:'magpie',mode:'beat',v:56,ahead:36,path:[[980,95,-640],...CARRIER_RUN.map(p=>[p[0]+9,p[1]+5,p[2]+9])]},pts:{obj:45,time:25,first:30,acc:0,imp:0},par:[98,165]},
{id:'s4',ch:0,v:'belt',c:1,isle:'shoals',tod:'night',name:'Nine Lanterns',
 start:{p:[-120,null,372],hdg:310},prep:w=>{w.lit=w.lit.map((_,i)=>i===0?1:0)},visitN:'Lanterns',visitFuel:.25,visits:w=>ROAD.map((q,i)=>({p:lampAt(q),r:13,lamp:1,on:w=>{w.lit[i+1]=i<8?1:w.lit[i+1]}})),land:{p:[-1080,-655],r:15},pts:P4(55,20,13,12),par:[125,260]});

// ================================================================= 2. THE WAYFARER
add({id:'s5',ch:1,v:'belt',c:1,isle:'shoals',tod:'morning',name:'Nobody Home',
 start:{p:[-1080,null,-655],hdg:150},visitN:'Searched',visitFuel:.4,visits:()=>[{p:[-990,14,-782],r:9,hover:1.4},{p:[-1034,16,-742],r:9,hover:1.4},{p:[-1010,15,-760],r:9,hover:1.8},{p:[-620,101,-420],r:11,hover:1.4}],land:{p:[-520,-330],r:15},pts:P4(55,20,13,12),par:[95,210]},
{id:'s6',ch:1,v:'plane',c:1,isle:'frost',tod:'overcast',name:'Page One: By Post',
 start:{p:[1183,null,895],hdg:110},dips:()=>[[1690,1040,46],[1930,840,46],[1960,520,46],[1780,1140,46]],land:{p:[1500,960],r:48},soft:1.3,pts:P4(55,15,15,15),par:[115,280]},
{id:'s7',ch:1,v:'stunt',c:1,isle:'mikazuki',tod:'golden',name:'Page Two: Keep Up With Lark',
 start:{p:[660,150,1500],hdg:20,air:true,spd:48},lead:{who:'lark',mode:'follow',v:43,near:135,ahead:0,agl:48,path:[[720,140,1330],[900,100,980],[1160,105,640],[1380,125,170],[1420,115,-330],[1230,110,-720],[900,120,-960],[630,130,-990],[500,150,-1260],[180,130,-1420],[-170,170,-1400],[-350,230,-1180],[-640,190,-1070],[-900,175,-880],[-1140,150,-560],[-1290,135,-120],[-1210,170,150],[-1000,205,215],[-790,150,200],[-560,85,170],[-300,58,120],[-60,50,20],[60,62,-260],[210,90,-520]]},pts:{obj:100,time:0,acc:0,imp:0},par:[1,2]},
{id:'s8',ch:1,v:'gyro',c:2,isle:'nation',tod:'day',name:'Page Three: The King Ate It',
 start:{p:[430,110,330],hdg:272,air:true,spd:38},boss:{path:[[-40,250],[60,200],[170,330],[90,480],[-50,420]],sea:false,hp:5},landRw:true,pts:P4(60,20,10,10),par:[120,280]});

// ================================================================= 3. THE BELL THAT ANSWERS
add({id:'s9',ch:2,v:'stunt',c:1,isle:'shoals',tod:'morning',name:'Two Islands South',
 free:true,trek:{to:'cinder',p:[-500,850],r:190,strip:true,par:[150,320]}},
{id:'s10',ch:2,v:'plane',c:2,isle:'cinder',tod:'dusk',name:'Ember Harbour',
 start:{p:[-1500,95,900],hdg:40,air:true,spd:40},tank:1,fires:()=>[[-700,470,24],[-800,180,24],[-560,330,24]],land:{p:[-1400,700],r:50},pts:P4(60,20,10,10),par:[150,360]},
{id:'s11',ch:2,v:'belt',c:2,isle:'cinder',tod:'overcast',name:'Down the Mine',
 start:{p:[-370,null,-600],hdg:110},fuel:1.5,visitN:'Miners',visitFuel:.6,visits:()=>[{p:[-40,null,-1053],r:12,land:1,man:1},{p:[330,null,-866],r:12,land:1,man:1},{p:[656,null,-290],r:12,land:1,man:1},{p:[360,null,680],r:12,land:1,man:1}],land:{p:[-640,640],r:16},pts:P4(55,25,10,10),par:[210,420]},
{id:'s12',ch:2,v:'glider',c:2,isle:'cinder',tod:'night',name:'The Listeners',
 start:{p:[-760,560,-420],hdg:78},thermals:[[0,-150,135,7.6,1050],[-330,-420,85,5.4,900],[-560,300,85,4.6,700]],reach:850,land:{p:[-640,640],r:28},pts:P4(45,20,20,15),par:[150,330]});

// ================================================================= 4. THE STORM THAT NEVER MOVES
add({id:'s13',ch:3,v:'belt',c:2,isle:'ixkaan',tod:'golden',name:'The Sky, Written Down',
 start:{p:[330,null,120],hdg:320},fuel:1.6,visitN:'Temples',visitFuel:.4,visits:()=>[{p:[222,80,-30],r:13,hover:1.2},{p:[60,112,-250],r:13,hover:1.2},{p:[-96,62,-120],r:13,hover:1.2},{p:[-262,134,296],r:14,hover:1.2},{p:[-150,130,392],r:14,hover:1.2}],land:{p:[330,120],r:15},pts:P4(55,20,13,12),par:[125,270]},
{id:'s14',ch:3,v:'stunt',c:2,isle:'marisol',tod:'day',name:'Six Pilots, One Lead',
 race:true,free:true,cup:0,seed:1996,start:{p:[0,600,0],hdg:0,air:true,spd:45},wind:[.4,.2,.1],pts:{obj:100,time:0,acc:0,imp:0},par:[1,2]},
{id:'s15',ch:3,v:'stunt',c:3,isle:'marisol',tod:'golden',name:'Into the Wall',
 free:true,trek:{to:'aerie',p:[0,110],r:175,strip:true,par:[190,400]}},
{id:'s16',ch:3,v:'belt',c:2,isle:'aerie',tod:'morning',name:'Tea With the Founder',
 start:{p:[-150,null,150],hdg:60},fuel:2.4,visitN:'Errands',visitFuel:.8,visits:w=>[{p:[SKY[6][0],SKY[6][1]+20,SKY[6][2]],r:16,hover:1.2},{p:[SKY[8][0],SKY[8][1],SKY[8][2]+22],r:16,land:1,y:SKY[8][1]},{p:[w.skyPad[0],w.skyPad[1],w.skyPad[2]],r:12,land:1}],land:{p:[-150,150],r:15},pts:P4(55,20,13,12),par:[170,360]});

// ================================================================= 5. THE GREAT DIAL
add({id:'s17',ch:4,v:'bird',c:2,isle:'aerie',tod:'golden',name:'Loose Change',
 start:{p:[-26,560,-520],hdg:150,spd:16},thermals:[[-330,460,90,6,900],[420,330,90,6,900],[250,-420,95,6.4,1000],[-560,-600,85,6,960]],rings:w=>course(w,[[60,520,-330],[300,490,-250],[540,455,-40],[520,430,190],[290,410,350],[-20,392,400],[-300,378,360],[-420,366,140]],{r:15,min:0}),needAll:true,goalRing:true,pts:{obj:60,time:40,acc:0,imp:0},par:[125,270]},
{id:'s18',ch:4,v:'gyro',c:2,isle:'marisol',tod:'dusk',name:'The King Goes Home',
 start:{p:[-250,85,1500],hdg:215,air:true,spd:34},boss:{path:[[-560,1740],[-500,1700]],sea:true,hp:5,lure:[640,1640,60]},pts:P4(60,40,0,0),par:[80,220]},
{id:'s19',ch:4,v:'stunt',c:3,isle:'aerie',tod:'overcast',name:'Osprey\'s Terms',
 start:{p:[-150,400,980],hdg:20,air:true,spd:50},rings:w=>course(w,SKY_RUN,{r:21,min:6}),needAll:true,goalRing:true,lead:{who:'osprey',mode:'beat',v:61,ahead:34,path:[[-120,402,900],...SKY_RUN.map(p=>[p[0]+10,p[1]+6,p[2]+6])]},pts:{obj:45,time:25,first:30,acc:0,imp:0},par:[78,135]},
{id:'s20',ch:4,v:'glider',c:3,isle:'aerie',tod:'overcast',name:'All Together Now',legs:true,
 start:{p:[0,470,0],hdg:0},pts:P4(100,0,0,0),par:[1,2]});
// what the finale is made of: one leg for every vehicle
export const LEGS=[
 {v:'glider',isle:'aerie',tod:'overcast',name:'The Lever',start:{p:[470,455,330],hdg:285},rings:w=>course(w,[[270,408,330],[60,365,290]],{r:15,min:0}),land:{p:[-150,150],r:26}},
 {v:'belt',isle:'aerie',tod:'overcast',name:'The Key',start:{p:[-210,440,-430],hdg:20,air:true},fuel:2,visitN:'Locks',visits:()=>[{p:[-100,505,-585],r:11,hover:.8},{p:[-20,520,-630],r:11,hover:.8}],landSky:1},
 {v:'gyro',isle:'aerie',tod:'overcast',name:'The Rusty Bolts',start:{p:[430,520,-420],hdg:262,air:true,spd:38},targets:()=>[[150,505,-480],[-190,500,-520],[-330,480,-330],[-90,455,-180]],goalObj:true},
 {v:'plane',isle:'aerie',tod:'overcast',name:'The Hot Bearing',start:{p:[760,420,520],hdg:246,air:true,spd:38},tank:1,fires:()=>[[-20,185,34]],goalObj:true},
 {v:'hopper',isle:'aerie',tod:'overcast',name:'The Pedal',start:{p:[-130,null,212],hdg:122},goalPad:{p:[16,110],r:14},par:[16,60]},
 {v:'shell',isle:'aerie',tod:'overcast',name:'The Release',cannon:{p:[-150,150],hdg:325},shots:9,boards:()=>[[-236,336,28]],abs:true,wind:[0,0,0]},
 {v:'stunt',isle:'aerie',tod:'overcast',name:'Open the Storm',start:{p:[-520,430,700],hdg:60,air:true,spd:50},rings:w=>course(w,[[-260,440,560],[120,455,540],[520,470,360],[760,490,40],[700,520,-420],[420,560,-520],[80,600,-300]],{r:20,min:0}),needAll:true,goalRing:true,wing:['osprey','drake','lark','magpie','rook']},
 {v:'bird',isle:'aerie',tod:'golden',name:'The Last Bell',start:{p:[330,570,-600],hdg:150,spd:17},thermals:[[420,330,90,6,900]],rings:w=>course(w,[[440,520,-450],[540,475,-310],[620,432,-190]],{r:14,min:0}),needAll:true,goalRing:true},
 {v:'diver',isle:'marisol',tod:'morning',name:'Going Home',start:{p:[300,3300,60]},forms:[4,6],land:{p:[180,180],r:30},wind:[1,1,.2],c:0},
];
S.forEach((d,i)=>{const {hint,...w}=WORDS[d.id];Object.assign(d,w);if(hint)d.trek.hint=hint;d.story=true;d.no=i+1;d.id=d.id;if(d.free&&!d.race){d.start=null}});
LEGS.forEach((d,i)=>{Object.assign(d,LEG_WORDS[i]);d.story=true;d.leg=i;d.id='leg'+i;d.c??=1;d.tip='';d.pts??=P4(100,0,0,0);d.par??=[1,2]});
export const STORY=S,storyById=Object.fromEntries([...S,...LEGS].map(d=>[d.id,d]));
