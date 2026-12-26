// Mission catalogue. Course points are [x, alt, z]; alt is above ground/sea when agl is set.
import {hyp,ss,lerp,TAU,D2R} from './util.js';
export const CLASSES=['Beginner','Class A','Class B','Pilot'];
export const VNAME={glider:'Hang glider',belt:'Jet Pack',gyro:'Gyrocopter',diver:'Skydiving',hopper:'Spring boots',shell:'Cannonball',bird:'Bird suit',plane:'Seaplane',stunt:'Stunt plane'};
// the vehicles with classes and badges of their own
export const SCHOOL=['glider','belt','gyro','plane'],BADGES=SCHOOL.length*4;
const gy=(w,x,z)=>Math.max(0,w.hf.at(x,z));
// build ring list with headings along the path
export function course(w,pts,o={}){const L=pts.map(p=>{const q=[p[0],p[1]+(o.agl?gy(w,p[0],p[2]):0),p[2]];if(o.min!==0){const R=(p[3]?.r||o.r||9);let g=0;for(let a=0;a<8;a++)g=Math.max(g,gy(w,p[0]+Math.sin(a*.785)*R*1.5,p[2]+Math.cos(a*.785)*R*1.5));q[1]=Math.max(q[1],g+R+(o.min||8))}q.o=p[3]||{};return q});return L.map((p,i)=>{const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)];let dx=b[0]-a[0],dz=b[2]-a[2],dy=b[1]-a[1];const h=p.o.h!==undefined?p.o.h*D2R:Math.atan2(dx,-dz);return {p:[p[0],p[1],p[2]],h,tilt:p.o.flat?0:Math.atan2(dy,hyp(dx,dz))*.6,r:p.o.r||o.r||9,kind:p.o.k||'n',pts:p.o.pts,next:p.o.next,hidden:!!p.o.hid,time:p.o.time}})}
const riverRings=(w,line,idx,alt,o={})=>course(w,idx.map((i,k)=>[line[i][0],typeof alt==='function'?alt(k/(idx.length-1)):alt,line[i][1],(o.o&&o.o[k])||{}]),o);
const S=(w,k)=>w.def.spots[k];
const M=[];const add=(...a)=>M.push(...a);
const P4=(obj,time,acc,imp)=>({obj,time,acc,imp});

// ================================================================= HANG GLIDER
add({id:'g0',v:'glider',c:0,isle:'marisol',tod:'day',name:'First Breeze',brief:'Drift through three rings on your way down, then set the glider on the target.',tip:'Hold the flare just before you touch down. Your knees will thank you.',
 start:{p:[620,300,-760],hdg:203},rings:w=>course(w,[[500,262,-470],[388,222,-195],[288,178,30]],{r:12}),land:{p:[180,180],r:26},pts:P4(45,15,20,20),par:[75,150]},
{id:'g1',wx:'haze',v:'glider',c:1,isle:'frost',tod:'morning',name:'Flare for Drama',brief:'Photograph the gas flare on the refinery tower, then land beside the runway.',tip:'Get close enough to fill the frame, but that flame is hotter than it looks.',
 start:{p:[620,330,-420],hdg:140},photos:['flare'],land:{p:[700,900],r:24},pts:P4(45,15,20,20),par:[95,180],film:6},
{id:'g2',v:'glider',c:1,isle:'frost',tod:'golden',name:'Gorge Dive',brief:'Drop off the summit and thread the glacier gorge. Every ring counts.',tip:'Dive for speed, then spend it in the turns.',
 start:{p:[-1330,440,-1010],hdg:125},rings:w=>riverRings(w,w.def._riv,[7,11,14,18,22,25,29,33,37,41,45,49],t=>lerp(395,124,t),{r:13,o:{3:{k:'b'},7:{k:'b'},10:{k:'b'}}}),land:{p:[-400,965],r:26},pts:P4(60,10,15,15),par:[135,200]},
{id:'g3',v:'glider',c:2,isle:'mikazuki',tod:'day',name:'Top of the Column',brief:'Ride the thermals up to 400 metres, then land on the mountain pad.',tip:'Circle where the leaves are rising. Bank gently and stay inside.',
 start:{p:[-1200,170,500],hdg:330},thermals:[[-1340,250,80,5.6,560],[-1330,-60,75,5.2,560],[-1330,-420,75,5.4,560],[-1180,-760,70,5,560]],reach:400,land:{p:[-930,-800],r:26},pts:P4(40,25,20,15),par:[150,300]},
{id:'g4',v:'glider',c:2,isle:'marisol',tod:'golden',name:'Postcards Home',brief:'The gift shop needs three pictures: the funfair wheel, the whale and the hotel fountain.',tip:'The whale breaches every half minute or so. Wait for the jump.',
 start:{p:[-820,360,120],hdg:190},thermals:[[-900,560,75,4.6,420],[-1190,660,75,4.8,420],[-420,900,65,4.4,420]],photos:['wheel','whale','fountain'],land:{p:[-20,1166],r:22},pts:P4(60,10,15,15),par:[170,320],film:9},
{id:'g5',v:'glider',c:2,isle:'nation',tod:'day',name:'Exactly Three Minutes',brief:'Stay up for three minutes. Not less, not more. Then land on the strip.',tip:'Touch down as the clock reads 3:00. Extra height is easier to lose than to find.',
 start:{p:[-520,250,-520],hdg:120},thermals:[[-300,-330,75,4.6,460],[-40,-420,75,4.8,460],[190,-240,70,4.6,460],[-330,60,70,4.4,460]],hold:180,land:{p:[-129,-74],r:26,strip:true},pts:P4(50,0,25,25)},
{id:'g6',wx:'shower',v:'glider',c:3,isle:'frost',tod:'overcast',name:'As High As You Dare',brief:'Climb as high as you can before the lift dies at four minutes. Then get home.',tip:'The strongest air is hugging the cliffs behind the lake.',
 start:{p:[-1220,230,480],hdg:60},wind:[1.5,-2.5,.3],thermals:[[-1010,240,90,5.4,900],[-900,480,80,5.6,900],[-1080,440,75,5.4,900],[-700,330,70,6.2,900]],climb:[320,800],dieAt:240,land:{p:[-1000,280],r:30},pts:P4(65,0,20,15)},
{id:'g7',v:'glider',c:3,isle:'mikazuki',tod:'dusk',name:'Lantern Lagoon',brief:'Fifteen rings around the lagoon at dusk. Eight is a pass. All fifteen is a story.',tip:'Three thermals sit under the course. Take the lift when the rings offer it.',
 start:{p:[-430,300,-560],hdg:120},thermals:[[330,-250,70,5,330],[430,230,65,5,320],[60,470,65,4.4,320]],rings:w=>course(w,[[-300,276,-470],[-120,255,-440],[60,235,-390],[230,220,-300],[360,212,-170],[440,202,-10],[450,196,150],[390,188,300],[260,176,400],[90,164,440],[-80,150,400],[-220,134,300],[-280,116,150],[-220,96,20],[-90,74,-10]],{r:14}),need:8,land:{p:[80,240],r:24},pts:P4(60,10,15,15),par:[135,215]},
{id:'g8',v:'glider',c:3,isle:'nation',tod:'golden',name:'East Coast Exposure',brief:'Photograph the obelisk, the rocket as it launches and a cruise ship at sea. Land in the south.',tip:'The rocket goes the moment you get near, so have the camera ready.',
 start:{p:[1960,520,-760],hdg:212},thermals:[[1450,300,85,5.4,620],[1330,700,85,5.4,620],[1400,1000,80,4.6,500]],photos:['obelisk','rocket','cruise'],land:{p:[1232,1282],r:24},pts:P4(65,5,15,15),par:[240,420],film:12});

// ================================================================= JET PACK
add({id:'b0',v:'belt',c:0,isle:'marisol',tod:'day',name:'Pop Quiz',brief:'Pop the orange balloon above the castle, then come back to the pad.',tip:'Strong jet to climb, weak jet to float down, hover to stop dead.',
 start:{p:[180,null,180],hdg:35},balloons:w=>[{p:[560,gy(w,560,-240)+92,-240],r:7,c:'#ff8a1f'}],land:{p:[180,180],r:14},pts:P4(40,20,20,20),par:[55,120]},
{id:'b1',v:'belt',c:1,isle:'nation',tod:'golden',name:'Metropolis Waltz',brief:'Nine rings between the skyscrapers. Collect them all, then land in the park.',tip:'Hover before the tight ones. Nobody\'s timing you. Actually, somebody is.',
 start:{p:[1722,null,-372],hdg:200},rings:w=>{const [x,z]=S(w,'nyc');return course(w,[[x-60,40,z+30],[x-40,62,z+86],[x+30,70,z+92],[x+84,50,z+50,{k:'b'}],[x+96,64,z-12],[x+40,96,z-20,{k:'b'}],[x+8,150,z+10,{flat:1,h:270}],[x-40,96,z-20,{k:'b'}],[x-84,46,z-66]],{r:7})},needAll:true,land:{p:'nycPark',r:13},pts:P4(50,20,15,15),par:[85,170]},
{id:'b2',wx:'haze',v:'belt',c:1,isle:'mikazuki',tod:'morning',name:'Stepping Stones',brief:'Land on six floating pads in order. Each one sinks once you leave it.',tip:'Come in a little high and let the weak jet lower you.',
 start:{p:[80,null,240],hdg:0},pads:[[80,20,120],[10,34,20],[-90,50,-60],[-60,66,-180],[60,82,-200],[170,64,-90]],land:{p:[80,240],r:14},pts:P4(48,22,15,15),par:[95,190]},
{id:'b3',v:'belt',c:2,isle:'frost',tod:'day',name:'Balloon Brood',brief:'Two big balloons, each with five excitable children. Pop every last one.',tip:'The little ones bounce. Aim for where they will be.',
 start:{p:[560,null,800],hdg:300},balloons:w=>[{p:[430,gy(w,430,760)+26,760],r:9,c:'#4aa8ff',split:5},{p:[640,gy(w,640,650)+34,650],r:9,c:'#4aa8ff',split:5}],fuel:2,land:{p:[700,900],r:16},pts:P4(55,20,13,12),par:[130,280]},
{id:'b4',v:'belt',c:2,isle:'marisol',tod:'morning',name:'Ring Rally',brief:'A grand tour of the island. Red rings start a timed bonus ring, so be quick.',tip:'Lean hard and keep the strong jet on. There\'s plenty of fuel. There isn\'t plenty of time.',
 start:{p:[620,null,700],hdg:310},fuel:1.6,rings:w=>course(w,[[520,34,600],[400,40,480],[260,44,430,{k:'r',next:12}],[180,40,250],[60,44,90],[-90,64,-20,{k:'r',next:13}],[-260,60,120],[-420,60,300],[-560,50,470],[-640,86,600,{k:'r',next:14}],[-560,46,800],[-380,40,960],[330,72,330,{k:'t',hid:1,time:9}],[-190,96,60,{k:'t',hid:1,time:9}],[-690,118,700,{k:'t',hid:1,time:9}]],{agl:true,r:9}),land:{p:[-20,1166],r:15},pts:P4(60,20,10,10),par:[165,290]},
{id:'b5',v:'belt',c:2,isle:'frost',tod:'golden',name:'Puck Drop',brief:'Shoulder the giant ball across the frozen lake and into the ring.',tip:'Hit it low to lift it, hit it square to send it straight.',
 start:{p:[-1000,null,370],hdg:0},ball:{p:[-1000,330],r:6},goal:{p:[-1060,190],r:15},pts:{obj:50,time:50,acc:0,imp:0},par:[32,130]},
{id:'b6',v:'belt',c:3,isle:'mikazuki',tod:'night',name:'The Glowing Cave',brief:'A sea cave runs right under the ridge. Fly in one side and out the other.',tip:'Steady weak jet, small corrections. Follow the glow-worms: they only live on the roof.',
 start:{p:[-430,14,-250],hdg:328,air:true},rings:w=>{const T=w.def.tunnel.pts;return [...course(w,[10,18,26,34,42,50].map(i=>[T[i][0],T[i][1],T[i][2]]),{r:9,min:0}),...course(w,[[-790,14,-1400],[-840,16,-1560]],{r:14,min:0}).slice(1)]},goalRing:true,needAll:true,pts:{obj:30,time:70,acc:0,imp:0},par:[62,135]},
{id:'b7',v:'belt',c:3,isle:'marisol',tod:'golden',name:'King of the Castle',brief:'The ball starts by the castle gate. The goal is down the hill. Gravity\'s on your side, mostly.',tip:'It bounces. Stay ahead of it and nudge it back in line.',
 start:{p:[600,null,-120],hdg:180},ball:{p:[606,-96],r:6},goal:{p:[684,24],r:26},pts:{obj:50,time:50,acc:0,imp:0},par:[25,130]},
{id:'b8',wx:'shower',v:'belt',c:3,isle:'frost',tod:'overcast',name:'Leap of Faith',brief:'Twelve pads up the glacier with almost no fuel. Every landing buys you a sip.',tip:'Don\'t hold the strong jet a moment longer than you have to. Coast.',
 start:{p:[260,null,430],hdg:320},fuelStart:.2,sip:.17,pads:w=>[[170,22,350],[60,26,270],[0,38,170],[-60,52,60],[-130,66,-40],[-240,80,-110],[-360,92,-130],[-480,104,-60],[-600,112,20],[-720,116,100],[-830,112,170],[-920,96,220]].map(p=>[p[0],Math.max(p[1]+20,Math.max(...[0,1,2,3,4,5,6,7].map(a=>gy(w,p[0]+Math.cos(a*.8)*11,p[2]+Math.sin(a*.8)*11)))+9),p[2]]),land:{p:[-1000,280],r:16},pts:P4(60,20,10,10),par:[205,340]});

// ================================================================= GYROCOPTER
add({id:'y0',v:'gyro',c:0,isle:'marisol',tod:'day',name:'Solo Circuit',brief:'Take off, fly three rings, bring it round and land on the runway.',tip:'Full throttle, then ease the stick back at 60 km/h.',tipT:'Hold Faster for full throttle, then slide your left thumb down a little at 60 km/h.',
 start:{p:[430,null,760],hdg:90},rings:w=>course(w,[[1000,75,740],[1240,110,520],[1120,110,250]],{r:14}),landRw:true,pts:P4(40,20,20,20),par:[85,170]},
{id:'y1',v:'gyro',c:1,isle:'mikazuki',tod:'morning',name:'Outer Moon',brief:'Fourteen rings trace the outside of the crescent. Follow them all the way around.',tip:'Trade height for speed on the long straights.',
 start:{p:[-1050,null,390],hdg:10},rings:w=>course(w,Array.from({length:14},(_,i)=>{const a=(262+i*17.5)*D2R,R=1330-(i>10?(i-10)*70:0);return [Math.sin(a)*R,60+30*Math.sin(i*1.3)+20,-Math.cos(a)*R-60,{k:i%4==3?'b':'n'}]}),{r:14}),landRw:true,pts:P4(55,15,15,15),par:[180,290]},
{id:'y2',v:'gyro',c:1,isle:'nation',tod:'day',name:'Bullseye Prairie',brief:'Three targets are waiting out on the prairie. Hit them all and head home.',tip:'Line up early. The darts lean towards whatever\'s in your sights.',
 start:{p:[-330,null,-74],hdg:90},targets:w=>[[180,14,-200],[-40,14,-470],[-430,14,-420]].map(p=>[p[0],gy(w,p[0],p[2])+p[1],p[2]]),landRw:true,pts:P4(45,25,15,15),par:[90,190]},
{id:'y3',wx:'haze',v:'gyro',c:2,isle:'nation',tod:'morning',name:'Old Man River',brief:'Twelve rings down the big river, through the great arch and home again.',tip:'Miss one and you lose the time bonus. Patience.',
 start:{p:[-330,null,-74],hdg:90},rings:w=>{const r=w.def._mis;const q=[r[5],r[9],r[13],r[16]];return course(w,[[60,60,-420],[r[4][0]-30,50,r[4][1]-40],[r[7][0],20,r[7][1]],[r[11][0],16,r[11][1]],[r[15][0],18,r[15][1]],[r[19][0],18,r[19][1],{r:11}],[r[24][0],16,r[24][1]],[r[28][0],16,r[28][1]],[r[32][0],22,r[32][1]],[250,60,560],[60,80,420],[-160,90,260]],{r:13})},needAll:true,landRw:true,pts:P4(60,20,10,10),par:[150,250]},
{id:'y4',v:'gyro',c:2,isle:'frost',tod:'golden',name:'Metal Horizon',brief:'Ten targets, some of them airborne. Clear the sky and the snow.',tip:'Lead the ones that drift, and mind the oil rig cranes.',
 start:{p:[540,null,992],hdg:60},targets:w=>[[1080,14,620],[1290,40,470],[1420,60,120],[1320,20,-180],[1040,30,-300],[780,16,-60],[520,20,120],[300,24,560],[-60,60,900],[230,16,1180]].map((p,i)=>[p[0],gy(w,p[0],p[2])+p[1],p[2],i%3==1?1:0]),landRw:true,pts:P4(60,20,10,10),par:[165,310]},
{id:'y5',v:'gyro',c:2,isle:'nation',tod:'golden',name:'Clockwork King',brief:'Rustus Rex, the wind-up tyrant, is stomping through the wheat. Five hits will run down his spring.',tip:'He throws gears. Break left or right when he winds up.',
 start:{p:[190,130,-430],hdg:272,air:true,spd:40},boss:{path:[[-420,-420],[-250,-480],[-120,-380],[-260,-300],[-440,-300]],sea:false,hp:5},landRw:true,pts:P4(60,20,10,10),par:[100,230]},
{id:'y6',v:'gyro',c:3,isle:'frost',tod:'dusk',name:'Ice Hornet',brief:'Each ring you pass lights the next. Weave through the peaks and bring it home.',tip:'Watch the radar. The next ring shows up there first.',
 start:{p:[540,null,992],hdg:60},rings:w=>course(w,[[1060,80,640,{next:1}],[1310,110,300,{hid:1,next:2}],[1330,140,-140,{hid:1,next:3}],[1060,190,-560,{hid:1,next:4}],[700,300,-900,{hid:1,next:5,k:'b'}],[260,330,-1060,{hid:1,next:6}],[-260,290,-1130,{hid:1,next:7}],[-800,190,-1010,{hid:1,next:8}],[-1040,120,-690,{hid:1,next:9,k:'b'}],[-820,90,-350,{hid:1,next:10}],[-420,80,-190,{hid:1,next:11}],[-30,60,-80,{hid:1,next:12,k:'b'}],[-120,50,330,{hid:1,next:13}],[-20,50,680,{hid:1,next:14}],[60,60,1080,{hid:1}]].map(p=>[p[0],Math.max(p[1],gy(w,p[0],p[2])+40),p[2],p[3]]),{r:15}),landRw:true,pts:P4(65,15,10,10),par:[215,330]},
{id:'y7',v:'gyro',c:3,isle:'marisol',tod:'day',name:'Balloon Blitz',brief:'Thirty balloons have escaped from the funfair. Shoot down at least twenty.',tip:'Fly into them if you must. The propeller doesn\'t mind.',
 start:{p:[-200,150,900],hdg:285,air:true,spd:34},balloons:w=>Array.from({length:30},(_,i)=>{const a=i*2.399,R=60+Math.sqrt(i/30)*330;const x=-640+Math.cos(a)*R,z=560+Math.sin(a)*R;return {p:[x,gy(w,x,z)+50+((i*53)%90),z],r:6,c:['#ff5a3c','#ffd23f','#5bc0eb','#8ac926','#e85d9e'][i%5],bob:1}}),need:20,landRw:true,pts:P4(60,20,10,10),par:[130,260]},
{id:'y8',v:'gyro',c:3,isle:'marisol',tod:'dusk',name:'The King Swims',brief:'Rustus is back, and he\'s learned to float. Send him home before the last ferry.',tip:'He dives. Watch for the bubbles.',
 start:{p:[700,140,1300],hdg:215,air:true,spd:40},boss:{path:[[100,1680],[-180,1760],[-420,1700],[-260,1560],[60,1560]],sea:true,hp:5},landRw:true,pts:P4(60,20,10,10),par:[130,260]});

// ================================================================= SEAPLANE
add({id:'p0',v:'plane',c:0,isle:'marisol',tod:'day',name:'Wet Feet',brief:'Take off from the dock, fly four rings around the bay, and land inside the ring of buoys.',tip:'Open the throttle and wait. She climbs onto her own wave at 60 km/h and wants to fly at 80.',tipT:'Hold Faster and wait. She climbs onto her own wave at 60 km/h. Slide your left thumb down at 80.',
 start:{p:[919,null,967],hdg:80},rings:w=>course(w,[[1500,45,870],[1640,72,1180],[1330,72,1590],[930,48,1590]],{r:15}),land:{p:[520,1500],r:46},pts:P4(40,15,25,20),par:[75,160]},
{id:'p1',v:'plane',c:1,isle:'mikazuki',tod:'morning',name:'Skipping Stones',brief:'Five rings of buoys are floating in the lagoon. Touch the water inside each one, then stop in the last.',tip:'Keep the throttle half open and stay low. A light touch counts as much as a landing.',
 start:{p:[-40,null,295],hdg:170},dips:w=>[[-20,700,38],[330,420,38],[430,-60,38],[120,-560,38],[-300,-330,38]],land:{p:[-310,190],r:42},pts:P4(55,15,15,15),par:[125,260]},
{id:'p2',wx:'haze',v:'plane',c:1,isle:'frost',tod:'golden',name:'Both Feet',brief:'Leave from the water, follow eight rings past the oil rigs and the icebergs, and come home to the runway. Her wheels are under the floats.',tip:'Land on the runway the way you land on water: shallow, level and slow.',
 start:{p:[1183,null,895],hdg:110},rings:w=>course(w,[[1620,45,1030],[1830,60,780],[1800,40,330],[1790,60,-120,{k:'b'}],[1660,80,-480],[1420,150,-300],[1180,140,60],[1110,110,480,{k:'b'}]],{r:14}),landRw:true,pts:P4(50,15,15,20),par:[115,220]},
{id:'p3',v:'plane',c:2,isle:'ixkaan',tod:'day',name:'Smoke over the Canopy',brief:'Three fires have started in the jungle. Skim the sea to fill the tank, drop the water where the ring turns yellow, and save the ruins.',tip:'The tank fills while you run fast across water. One load puts out one fire.',
 start:{p:[559,null,1159],hdg:100},fires:w=>[[800,640],[210,1010],[-620,900]],land:{p:[330,1560],r:46},pts:P4(60,20,10,10),par:[130,330]},
{id:'p4',v:'plane',c:2,isle:'nation',tod:'morning',name:'Delta Postcards',brief:'Photograph the rocket, the white obelisk and the green lady of the harbour, then land off the east coast.',tip:'Throttle back before each picture. {photo} opens the camera.',
 start:{p:[-420,null,1019],hdg:180},photos:['rocket','obelisk','liberty'],film:9,land:{p:[2180,260],r:46},pts:P4(50,15,20,15),par:[165,330]},
{id:'p5',v:'plane',c:3,isle:'marisol',tod:'dusk',name:'Lighthouse Express',brief:'The evening mail goes all the way around the island. Each ring lights the next, and the sea arch is on the route.',tip:'Watch the radar for the next ring, and cut the corners low over the water.',
 start:{p:[919,null,967],hdg:80},rings:w=>course(w,[[1500,40,760,{next:1}],[1620,30,260,{hid:1,next:2}],[1500,60,-180,{hid:1,next:3,k:'b'}],[1440,40,-640,{hid:1,next:4}],[1130,50,-1130,{hid:1,next:5}],[640,60,-1540,{hid:1,next:6}],[60,40,-1740,{hid:1,next:7}],[-620,40,-1500,{hid:1,next:8,k:'b'}],[-1150,40,-1060,{hid:1,next:9}],[-1500,34,-560,{hid:1,next:10}],[-1560,17,-60,{hid:1,next:11,k:'b',r:12,h:180}],[-1500,40,480,{hid:1}]],{r:15}),land:{p:[-1360,980],r:44},pts:P4(65,15,10,10),par:[185,300]},
{id:'p6',v:'plane',c:3,isle:'ixkaan',tod:'golden',name:'The Serpent’s Road',brief:'Follow the jungle river from the sea to the foot of the falls, climb past the temple in the sky, and come down in the lagoon.',tip:'The river bends more than it looks. Bank early and keep the power on for the climb at the end.',
 start:{p:[559,null,1159],hdg:100},rings:w=>{const r=[...w.def._riv].reverse(),n=r.length-1,at=(k,y,o)=>[r[Math.round(n*k)][0],y,r[Math.round(n*k)][1],o||{}];return course(w,[[330,60,1560],at(.13,40),at(.27,32),at(.40,32),at(.50,34,{k:'b'}),at(.60,40),at(.70,62),at(.80,110,{k:'b'}),at(.89,172),[-560,235,-860],[-250,300,-1010,{k:'b'}],[60,230,-700],[40,130,90],[-60,70,560]],{r:14})},land:{p:[-280,850],r:40},pts:P4(65,15,10,10),par:[165,290]});

// ================================================================= EXPEDITIONS: Isla Ixkaan for the older vehicles
add({id:'x0',v:'glider',c:1,bonus:1,exp:1,isle:'ixkaan',tod:'golden',name:'Above the Treetops',brief:'Photograph the world tree, the great pyramid and the observatory from the air, then land on the clearing east of the plaza.',tip:'There\'s lift above the lost city and beside the plaza. Take height before you take pictures.',
 start:{p:[-1560,330,420],hdg:72},photos:['worldtree','pyramid','observatory'],film:8,thermals:[[-40,60,85,4.8,520],[-700,420,80,4.8,600]],land:{p:[330,120],r:30},pts:P4(50,10,20,20),par:[130,260]},
{id:'x1',v:'gyro',c:1,bonus:1,exp:1,isle:'ixkaan',tod:'morning',name:'Temple Run',brief:'Ten rings over the observatory, past the top of the great pyramid and through the stone ring of the ball court, then back to the runway.',tip:'Line up with the stone ring early and fly it level. It\'s wider than your rotor. Just.',
 start:{p:[430,110,640],hdg:345,air:true,spd:36},rings:w=>{const q=w.hoop,s=Math.sin(q[3]),c=Math.cos(q[3]);return course(w,[[380,96,330],[250,72,-10],[150,86,-190],[40,112,-300,{k:'b'}],[-70,84,-420],[q[0]-s*120,q[1]+14,q[2]-c*120,{h:180-q[3]/D2R}],[q[0],q[1],q[2],{r:6.4,k:'b',h:180-q[3]/D2R,flat:1}],[-110,72,70],[-150,124,380],[60,80,690]],{r:13,min:0})},landRw:true,pts:P4(55,15,15,15),par:[85,170]},
{id:'x2',v:'belt',c:2,bonus:1,exp:1,isle:'ixkaan',tod:'day',name:'The Sunken River',brief:'Drop into the great cenote, follow the river under the jungle, and come out through the jaws of stone.',tip:'Let yourself sink to the middle of the passage, then hold that height with the weak jet.',
 start:{p:[352,30,-600],hdg:150,air:true},rings:w=>{const T=w.def.tunnel.pts,n=T.length-1;return [...course(w,[.04,.24,.42,.6,.78,.95].map(k=>T[Math.round(n*k)]),{r:9,min:0}),...course(w,[[722,14,-1240],[770,18,-1400],[800,20,-1540]],{r:12,min:0}).slice(1)]},goalRing:true,needAll:true,pts:{obj:40,time:60,acc:0,imp:0},par:[70,150]});

// ================================================================= BONUS GAMES
add({id:'c0',v:'shell',c:1,bonus:1,isle:'marisol',tod:'day',name:'Beach Artillery',brief:'You are the cannonball. Four targets, twenty-five points each, three shots at each.',tip:'Left and right to turn, up and down to raise the barrel, Q and E (or the bumpers) for powder.',tipT:'Slide sideways to turn, up and down to raise the barrel. Less and More set the powder.',
 cannon:{p:[60,1135],hdg:350},shots:3,boards:w=>[[30,8,980],[-120,10,820],[250,14,760],[-200,26,660]],wind:[0,0,0]},
{id:'c1',v:'shell',c:2,bonus:1,isle:'nation',tod:'golden',name:'Human Monument',brief:'You\'re being fired at the mountain with the faces. They\'ve asked you to mind their noses.',tip:'The wind is steady from the west. Aim left of where you want to be.',
 cannon:{p:'rushFoot',hdg:0},shots:3,wind:[3,1,.1],boards:w=>{const [x,z]=S(w,'rushmore');return [[x-46,176,z+12],[x+48,176,z+12],[x+17,196,z+16],[x-110,150,z+20]]},abs:true},
{id:'c2',v:'shell',c:3,bonus:1,isle:'frost',tod:'dusk',name:'Moving Day',brief:'Two of the targets won\'t hold still, and the wind has opinions.',tip:'Lead the movers. Lighter pilots drift further.',
 cannon:{p:[664,806],hdg:320},shots:3,wind:[-4,2,.35],boards:w=>[[560,18,680],[470,24,800,40],[620,60,600],[380,34,650,60]]},
{id:'d0',v:'diver',c:1,bonus:1,isle:'marisol',tod:'day',name:'Swan Lake',brief:'Join three formations on the way down, then land on the beach target.',tip:'Hold the flare to rise beside the others, let go to sink.',tipT:'Hold Slow down to rise beside the others, let go to sink.',
 start:{p:[140,3900,900]},forms:[3,4,5],land:{p:[-20,1166],r:30},wind:[1,1,.2]},
{id:'d1',v:'diver',c:2,bonus:1,isle:'mikazuki',tod:'golden',name:'Paper Cranes',brief:'Four formations over the crescent, then a pinpoint landing on the islet.',tip:'There\'s nothing but sea around the islet. If in doubt, open early.',
 start:{p:[200,4300,100]},forms:[4,5,6,5],land:{p:[80,240],r:28},wind:[-1.5,1,.3]},
{id:'d2',v:'diver',c:3,bonus:1,isle:'frost',tod:'night',name:'Northern Lights',brief:'Five formations under the aurora. Hold each one longer than feels reasonable.',tip:'The lake\'s lit up. Trust it.',
 start:{p:[-900,5000,400]},forms:[4,5,6,7,8],land:{p:[-1000,280],r:26},wind:[2,-1.5,.4]},
{id:'h0',v:'hopper',c:1,bonus:1,isle:'marisol',tod:'day',name:'Boing Voyage',brief:'Bounce from the airfield through town to the hotel beach.',tip:'Press {a} as you touch down for a perfect spring.',
 start:{p:[470,null,700],hdg:240},goalPad:{p:[-20,1166],r:16},par:[38,95]},
{id:'h1',wx:'haze',v:'hopper',c:2,bonus:1,isle:'frost',tod:'morning',name:'Snow Springs',brief:'Over the ridge, over the river, and try not to get wet.',tip:'Chain perfect bounces. Each one goes higher than the last.',
 start:{p:[620,null,860],hdg:290},goalPad:{p:[-520,870],r:15},par:[60,130]},
{id:'h2',v:'hopper',c:3,bonus:1,isle:'nation',tod:'dusk',name:'Rooftop Express',brief:'Through the lakeside city, roof to roof, and into the prairie.',tip:'Rooftops are faster than streets, if you can get up there.',
 start:{p:[770,null,-520],hdg:250},goalPad:{p:[330,-560],r:15},par:[45,110]});
export const MISSIONS=M;
export const byId=Object.fromEntries(M.map(m=>[m.id,m]));
export const testsFor=(v,c)=>M.filter(m=>m.v===v&&m.c===c&&!m.bonus);
export const BADGE=['none','bronze','silver','gold'];
export const BADGE_AT=[0,70,80,90]; // percent of the class total
export function badgeOf(sum,max){const f=sum*100;return f>=90*max?3:f>=80*max?2:f>=70*max?1:0}
