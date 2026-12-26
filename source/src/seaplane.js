// The seaplane: a small open-cockpit floatplane with a wing on struts, wheels under its floats and a water tank.
// Also what belongs to it out in the world: the dock on each island, rings of buoys, and the fires it puts out.
import * as THREE from 'three';
import {B} from './build.js';
import {U,propMat,propMatDS,stdMat} from './gfx.js';
import {TAU,D2R,clamp,hyp} from './util.js';
import {paints,shell,blade,strut,pipe,wheelMesh,glass} from './machines.js';
const DOM=typeof document!=='undefined';
// a smooth body through oval cross sections [z, middle height, half width, half height, how square 0..1]
export function loft(b,c,secs,seg=20){const P=[],I=[],n=secs.length;for(const [z,y,w,h,q=0] of secs)for(let i=0;i<=seg;i++){const a=i/seg*TAU,k=1-.45*q,X=Math.cos(a),Y=Math.sin(a);P.push(Math.sign(X)*Math.pow(Math.abs(X),k)*w,y+Math.sign(Y)*Math.pow(Math.abs(Y),k)*h,z)}
 for(let j=0;j<n-1;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,d=a+seg+1;I.push(a,a+1,d,a+1,d+1,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const N=g.attributes.normal;for(let j=0;j<n;j++){const a=j*(seg+1),e=a+seg,x=N.getX(a)+N.getX(e),y=N.getY(a)+N.getY(e),z=N.getZ(a)+N.getZ(e),l=Math.hypot(x,y,z)||1;for(const k of[a,e])N.setXYZ(k,x/l,y/l,z/l)}
 b.add(g,c,0,0,0,1,1,1,0,0,0,0,(k=>()=>{const j=Math.floor(k/(seg+1)),i=k%(seg+1);k++;return [i/seg*Math.max(...secs.map(q=>q[2]))*5.2,secs[j][0]]})(0))}
// parts the seaplane shares with the stunt plane: body and cockpit, bare engine, tail, windscreen, propeller
export function hullOf(b,c){const d='#1b1d20',m='#aeb4b8',tb='#4a5056',P=-9,GL=-1,ME=-2,RU=-3,LE=-6;
 b.mt=P;shell(b,c[0],'#2a2622',[[-1.72,.02,.56,.56,0,1],[-1.2,.02,.56,.60,.2,1],[-.4,.0,.54,.62,.45,1],[-.02,.0,.53,.61,.45,1],[.10,.0,.525,.605,.45,.86],[.24,.0,.52,.60,.45,.80],[.62,.0,.50,.58,.45,.80],[.86,.01,.475,.555,.44,.86],[.98,.02,.46,.54,.42,1],[1.5,.05,.36,.44,.3,1],[2.6,.14,.19,.27,0,1],[3.5,.22,.05,.12,0,1],[3.62,.23,.005,.02,0,1]],{seg:40,sub:4,th:.03,rim:'#2d1f17'});
 // stripe along the side
 b.mt=P;const F=[[-1.60,.02,.56,.565,0],[-1.2,.02,.56,.60,.2],[-.4,.0,.54,.62,.45],[.5,.0,.50,.58,.45],[1.5,.05,.36,.44,.3],[2.6,.14,.19,.27,0]];for(const s of[-1,1])for(const [w,o,k] of[[.075,.004,c[1]],[.10,.0025,c[2]]]){const Q=[],I=[];const n=48;for(let i=0;i<=n;i++){const z=-1.60+4.0*i/n;let j=0;while(j<4&&z>F[j+1][0])j++;const a=F[j],e=F[j+1],u=(z-a[0])/(e[0]-a[0]),y0=a[1]+(e[1]-a[1])*u,hw=a[2]+(e[2]-a[2])*u,hh=a[3]+(e[3]-a[3])*u,q=1-.42*(a[4]+(e[4]-a[4])*u);const h=w*(1-.55*i/n);for(let k2=0;k2<=4;k2++){const dy=(k2/2-1)*h,Y=Math.min(1,Math.abs(dy)/hh),sn=Y**(1/q),X=(1-sn*sn)**(q/2);Q.push(s*(X*hw+o),y0+dy,z)}}for(let i=0;i<n;i++)for(let k2=0;k2<4;k2++){const a=i*5+k2,e=a+5;s<0?I.push(a,e,a+1,a+1,e,e+1):I.push(a,a+1,e,a+1,e+1,e)}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(Q,3));G.setIndex(I);G.computeVertexNormals();b.add(G,k,0,0,0)}
 // inside: seat, dash with dials, stick, throttle
 b.mt=LE;b.push(0,.38,.80,0,.10);b.box(0,-.30,0,.40,.62,.07,'#5a3826');b.box(0,-.27,-.04,.32,.54,.03,'#6b4530');b.pop();b.mt=GL;b.push(0,.40,.13,0,.05);b.box(0,-.17,0,.74,.26,.03,'#23262a');for(const [x,r] of[[-.21,.055],[-.07,.055],[.07,.055],[.21,.055]]){b.mt=ME;b.tor(x,-.03,.016,r,.005,'#8b9094',{seg:22,tseg:6});b.mt=0;b.cyl(x,-.03,.016,r,r,.004,'#0b0d0e',{rx:Math.PI/2,seg:20});b.mt=GL;b.box(x+.01,-.045,.020,.003,.05,.001,'#f0ede2',{rz:x*7+.6})}b.pop();
 b.mt=ME;b.beam([0,-.40,.24],[0,.20,.17],.012,tb,{seg:10});b.mt=RU;b.beam([0,.13,.178],[0,.25,.164],.019,d,{seg:14});b.mt=ME;b.beam([-.36,-.05,.30],[-.36,.16,.17],.009,tb,{seg:8});b.mt=GL;b.sph(-.36,.175,.16,.024,'#8a2019',{seg:14});}
export function engine(b){const d='#1b1d20',m='#aeb4b8',tb='#4a5056',P=-9,GL=-1,ME=-2,RU=-3,LE=-6;
 for(let r=0;r<2;r++)for(let i=0;i<7;i++){const a=(i+r*.5)/7*TAU+.2,z=r?-2.10:-2.24,q=r?.29:.31;b.mt=ME;b.push(Math.sin(a)*q,.02+Math.cos(a)*q,z,0,0,-a);for(let k=0;k<11;k++)b.cyl(0,-.125+k*.021,0,.098-Math.abs(k-6)*.0028,.098-Math.abs(k-6)*.0028,.009,k%2?'#8a8f92':'#565b5f',{seg:18});b.cyl(0,.105,0,.06,.045,.045,'#6d7276',{seg:14});for(const s of[-1,1])b.beam([s*.032,.12,-.055],[s*.022,-.17,-.075],.0075,'#c0c4c6',{seg:8});b.mt=RU;pipe(b,'#7c2a22',[[.05,.09,-.03],[.075,.0,-.09],[.03,-.16,-.10]],.0045,{seg:5,n:10});b.pop()}
 b.mt=ME;b.push(0,.02,-2.24,0,-Math.PI/2);b.lathe(0,0,0,[[.17,-.06],[.172,.03],[.15,.07],[.10,.10],[.07,.17],[.045,.19]],'#6f7579',{seg:30});for(let i=0;i<14;i++){const a=i/14*TAU;b.cyl(Math.sin(a)*.155,.05,Math.cos(a)*.155,.008,.008,.02,'#c0c4c6',{seg:6})}b.pop();}
export function tailOf(b,c){const d='#1b1d20',m='#aeb4b8',tb='#4a5056',P=-9,GL=-1,ME=-2,RU=-3,LE=-6;
 // tail
 b.mt=P;const T=[[-1.95,2.99,.42,.32,.025],[-1.85,2.84,.68,.32,.05],[-1.6,2.70,.90,.32,.07],[0,2.52,1.18,.32,.09],[1.6,2.70,.90,.32,.07],[1.85,2.84,.68,.32,.05],[1.95,2.99,.42,.32,.025]];blade(b,c[1],T);
 b.push(0,.12,0,0,0,Math.PI/2);blade(b,c[0],[[0,1.95,1.62,0,.09],[.30,2.22,1.36,0,.09],[.75,2.58,1.02,0,.08],[1.10,2.83,.78,0,.065],[1.28,3.0,.54,0,.04],[1.33,3.1,.35,0,.02]]);blade(b,c[2],[[.02,3.50,.40,0,.05],[.62,3.52,.44,0,.05],[1.10,3.58,.34,0,.04],[1.27,3.64,.18,0,.02]]);b.pop();b.mt=ME;for(const s of[-1,1]){b.beam([s*.10,.95,3.15],[s*1.25,.34,3.1],.005,m,{seg:6});b.beam([s*.12,.06,3.0],[s*1.25,.30,3.1],.010,m,{seg:8});b.beam([s*.40,.10,1.10],[s*.12,.35,3.0],.0035,m,{seg:5})}}
export function screenOf(g){const d='#1b1d20',m='#aeb4b8',tb='#4a5056',P=-9,GL=-1,ME=-2,RU=-3,LE=-6;
 // curved windscreen with a bound edge
 const Ws=(u,v)=>{const a=(u*2-1)*(1.05-.12*v),r=.36-.05*v;return [Math.sin(a)*r,.53+.05*Math.cos(a)+.30*v,.16-Math.cos(a)*.22+.13*v]},wp=[],wi=[],nu=20,nv=6;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)wp.push(...Ws(i/nu,j/nv));for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,e=a+nu+1;wi.push(a,a+1,e,a+1,e+1,e)}const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wp,3));wg.setIndex(wi);wg.computeVertexNormals();g.add(new THREE.Mesh(wg,glass()));const fb=new B();fb.solid=false;fb.mt=ME;const ed=[];for(let i=0;i<=6;i++)ed.push(Ws(0,i/6));for(let i=1;i<=20;i++)ed.push(Ws(i/20,1));for(let i=5;i>=0;i--)ed.push(Ws(1,i/6));pipe(fb,m,ed,.007,{seg:6,n:60});pipe(fb,m,Array.from({length:21},(_,i)=>Ws(i/20,0)),.009,{seg:6,n:36});g.add(fb.mesh(propMat));}
export function propOf(g,c){const d='#1b1d20',m='#aeb4b8',tb='#4a5056',P=-9,GL=-1,ME=-2,RU=-3,LE=-6;
 // varnished wooden propeller with brass edges and a spinner
 const pr=new THREE.Group();pr.position.set(0,.02,-2.58);const pb=new B();pb.solid=false;for(const s of[0,1]){pb.push(0,0,0,0,0,Math.PI/2+s*Math.PI);pb.mt=11;blade(pb,'#5a3820',[[.02,-.06,.12,0,.07,.85],[.18,-.075,.15,0,.05,.72],[.45,-.095,.185,0,.034,.5],[.80,-.085,.165,0,.022,.36],[1.02,-.06,.12,0,.014,.30],[1.13,-.03,.06,0,.008,.28]]);pb.mt=ME;blade(pb,'#a8843e',[[.72,-.0875,.045,.001,.017,.38],[1.02,-.0625,.036,.001,.012,.30],[1.12,-.033,.022,.001,.008,.28]]);pb.pop()}pb.mt=GL;pb.push(0,0,.06,0,-Math.PI/2);pb.lathe(0,0,0,[[.165,-.02],[.17,.02],[.155,.10],[.115,.19],[.06,.255],[.0001,.28]],c[0],{seg:32});pb.pop();pr.add(pb.mesh(propMat));g.add(pr);
 const pd=new THREE.Mesh(new THREE.CircleGeometry(1.2,40),new THREE.MeshBasicMaterial({color:'#dfe8ee',transparent:true,opacity:.1,depthWrite:false,side:THREE.DoubleSide}));pr.add(pd);
 return [pr,pd]}
export function planeModel(pilot,L){const g=new THREE.Group(),c=paints(L),d='#1b1d20',m='#aeb4b8',tb='#4a5056',b=new B();b.solid=false;const P=-9,GL=-1,ME=-2,RU=-3,LE=-6;
 // body with an open cockpit, engine cowl, and the engine behind its ring
 loft(b,c[1],[[-1.62,.02,.60,.60],[-1.72,.02,.645,.645],[-1.95,.02,.662,.662],[-2.2,.02,.66,.66],[-2.38,.02,.635,.635],[-2.46,.02,.595,.595],[-2.47,.02,.57,.57],[-2.44,.02,.545,.545],[-2.3,.02,.52,.52],[-2.1,.02,.5,.5]].reverse(),40);
 b.mt=ME;for(let i=0;i<14;i++){const a=(i+.5)/14*TAU;b.push(Math.sin(a)*.635,.02+Math.cos(a)*.635,-1.63,0,0,-a);b.box(0,-.01,0,.20,.012,.10,'#8b9094',{rx:.30});b.pop()}
 b.cyl(0,-.12,-2.12,.52,.52,.06,'#25282b',{rx:Math.PI/2,seg:32});
engine(b);
 for(const s of[-1,1]){pipe(b,'#7d6552',[[s*.40,-.38,-1.92],[s*.50,-.50,-1.60],[s*.55,-.57,-1.10],[s*.56,-.58,-.62]],.052,{seg:16,n:24});b.mt=RU;b.cyl(s*.56,-.58-.02,-.60,.042,.042,.04,'#0c0c0d',{rx:Math.PI/2,seg:16});b.mt=ME}
 hullOf(b,c);
 // the wing on its struts: fabric over ribs, metal front edge
 b.mt=P;const W=[[-5.5,-1.02,.55,1.62,.035],[-5.42,-1.17,.92,1.615,.07],[-5.2,-1.31,1.24,1.60,.12],[-4.5,-1.42,1.52,1.55,.17],[-1.2,-1.45,1.62,1.42,.2],[0,-1.40,1.45,1.42,.2],[1.2,-1.45,1.62,1.42,.2],[4.5,-1.42,1.52,1.55,.17],[5.2,-1.31,1.24,1.60,.12],[5.42,-1.17,.92,1.615,.07],[5.5,-1.02,.55,1.62,.035]];
 blade(b,c[1],W.slice(0,4));blade(b,c[0],W.slice(3,8),{sub:6});blade(b,c[1],W.slice(7));
 for(const s of[-1,1]){b.mt=ME;for(let i=0;i<4;i++){const x=s*(2.0+i*.95),y=1.42+(Math.abs(x)-1.2)*.0394;b.box(x,y-.045,.12,.02,.05,.14,tb)}
  b.mt=GL;for(const [z,q] of[[-1.05,-1.0],[.0,-.15]]){strut(b,[s*.52,-.32,z],[s*3.1,1.40,q],.020,.042,c[2]);strut(b,[s*.36,.50,z*.9],[s*.72,1.36,q],.014,.030,c[2])}strut(b,[s*1.9,.57,-1.02],[s*1.9,1.38,-.98],.010,.020,c[2]);strut(b,[s*1.9,.58,-.08],[s*1.9,1.38,-.15],.010,.020,c[2]);b.mt=ME;b.beam([s*.36,.5,-.95],[s*.72,1.31,-.15],.006,m,{seg:6})}
 b.beam([1.35,1.36,-1.45],[1.35,1.22,-1.50],.008,tb,{seg:8});b.beam([1.35,1.22,-1.44],[1.35,1.22,-1.86],.009,m,{seg:8});
 b.em=1.4;b.sph(-5.5,1.62,-.7,.045,'#ff3b30',{seg:12,sx:.6});b.sph(5.5,1.62,-.7,.045,'#39e06a',{seg:12,sx:.6});b.sph(0,.42,3.68,.03,'#ffffff',{seg:10});b.em=0;
 tailOf(b,c);
 // floats: pointed bows, a step under the middle, a keel, cleats, and the rig that holds them
 for(const s of[-1,1]){b.push(s*1.28,0,0);b.mt=P;loft(b,c[2],[[-3.05,-.98,.02,.03],[-2.99,-1.0,.08,.08],[-2.85,-1.05,.15,.15,.1],[-2.5,-1.12,.25,.24,.3],[-2.05,-1.17,.31,.295,.42],[-1.6,-1.19,.34,.32,.5],[-.7,-1.2,.35,.325,.52],[.25,-1.2,.35,.32,.5],[.32,-1.15,.34,.27,.5],[1.0,-1.10,.29,.24,.45],[1.7,-1.04,.215,.19,.35],[2.3,-.98,.12,.12,.1],[2.62,-.95,.01,.02]],30);
  loft(b,c[0],[[-2.55,-.93,.02,.05],[-2.2,-.905,.10,.055],[-1.6,-.895,.155,.05],[.3,-.895,.155,.05],[1.2,-.90,.12,.05],[1.9,-.90,.02,.03]],16);b.mt=RU;b.box(0,-.862,-.45,.24,.012,1.9,'#26282a');b.mt=ME;b.box(0,-1.535,-1.1,.02,.04,2.6,m);for(const z of[-2.3,1.2]){b.beam([-.05,-.84,z],[.05,-.84,z],.010,m,{seg:8});b.cyl(0,-.90,z,.012,.012,.06,m,{seg:8})}b.mt=RU;b.sph(0,-.98,-3.04,.055,d,{seg:14});b.mt=ME;b.box(0,-1.3,2.62,.018,.42,.24,tb);b.pop();
  b.mt=GL;for(const z of[-1.15,.35]){strut(b,[s*.42,-.42,z*.85],[s*1.28,-.90,z],.018,.040,tb);b.beam([s*.42,-.42,z*.85],[-s*1.28*.96,-.93,z],.006,m,{seg:6})}strut(b,[s*.44,-.4,.3],[s*1.28,-.92,-1.1],.012,.026,tb)}
 for(const z of[-1.15,.35])strut(b,[-1.28,-.96,z],[1.28,-.96,z],.018,.036,tb);
 g.add(b.mesh(propMat));
 screenOf(g);
 const wheel=(x,y,z,r)=>{const o=wheelMesh(r,.28);o.position.set(x,y,z);g.add(o);return o};
 const wh=[];for(const s of[-1,1]){wh.push(wheel(s*1.72,-1.4,.2,.2),wheel(s*1.28,-1.42,-2.35,.18))}{const w=new B();w.solid=false;w.mt=ME;for(const s of[-1,1])w.beam([s*1.55,-1.1,.2],[s*1.70,-1.4,.2],.022,m,{seg:10});g.add(w.mesh(propMat))}
 const [pr,pd]=propOf(g,c);
 pilot.g.position.set(0,.06,.56);pilot.g.scale.setScalar(1.0);g.add(pilot.g);
 g.userData={kind:'plane',pilot,prop:pr,disc:pd,wheels:wh,off:1.6,grips:[{p:[-.36,.165,.165],d:[0,.85,-.5]},{p:[0,.19,.171],d:[0,1,0]}]};return g}

// ------------------------------------------------------------------ the dock
// def.dock: where the plane waits, which way the open water lies, and where the shore is (bearing, metres)
export const dockAt=def=>{const D=def.dock,a=D.shore[0]*D2R;return {x:D.p[0],z:D.p[1],h:D.hdg*D2R,sx:Math.sin(a),sz:-Math.cos(a),R:D.shore[1],a}};
export function buildDock(w){const q=dockAt(w.def),c={marisol:['#b98652','#e8452f'],frost:['#7d6a58','#2f7fb8'],mikazuki:['#8a4b38','#d8453a'],nation:['#a98a63','#1d6fd1'],ixkaan:['#a9855a','#17a398']}[w.id]||['#b98652','#e8452f'];
 const b=new B(w),L=q.R+7-5.2,top=1.36;b.push(q.x+q.sx*5.2,0,q.z+q.sz*5.2,-q.a);// local -z runs to the shore
 b.mt=9;const n=Math.ceil(L/4);for(let i=0;i<n;i++)b.box(0,top-.22,-(i+.5)*L/n,2.8,.22,L/n+.02,c[0]);b.box(0,top-.22,1.1,8.4,.22,2.2,c[0]);
 for(let i=0;i<=n;i+=2)for(const s of[-1,1])b.cyl(s*1.5,-5,-i*L/n*.98,.17,.15,5+top+.7,'#6f5236',{seg:8,col:false});for(const s of[-1,1]){b.cyl(s*4,-5,2,.2,.18,5+top+.9,'#6f5236',{seg:8,col:false});b.mt=10;b.cyl(s*4,top+.55,2,.23,.23,.2,c[1],{seg:8,col:false});b.mt=9}
 // hut, fuel drums, lamp, spare float
 b.mt=9;{const Z=-L+6;b.box(3.1,top-.22,Z,3.6,.22,3.2,c[0]);for(const x of[1.6,4.6])for(const z of[-1.3,1.3])b.cyl(x,-5,Z+z,.15,.14,5+top-.1,'#6f5236',{seg:8,col:false});b.box(3.3,top,Z,2.2,2.1,2,'#f1e6d0');b.mt=undefined;b.roof(3.3,top+2.1,Z,2.8,.9,2.6,c[1]);b.solid=false;b.mt=0;b.box(2.18,top+.05,Z,.05,1.6,.75,c[1]);b.box(3.3,top+1,Z+1.02,.7,.6,.05,'#9fd4e6')}b.mt=-2;for(const [x,z] of[[2.5,.4],[3.1,.5],[2.8,1]])b.cyl(x,top,z,.27,.27,.8,x>3?'#d8453a':'#2f7fb8',{seg:12});
 b.mt=9;b.cyl(1.35,top,-2.5,.07,.06,2.9,'#5b4634',{seg:6});b.mt=0;b.em=-3;b.sph(1.35,top+3.0,-2.5,.18,'#ffd98a',{seg:10});b.em=0;b.mt=undefined;b.tor(3.9,top+.05,1.7,.32,.09,'#ffffff',{rx:Math.PI/2,seg:16});b.pop();
 // buoys along the lane of open water, green to one side and red to the other
 b.mt=-1;for(let i=0;i<7;i++)for(const s of[-1,1]){const d=40+i*62,x=q.x+Math.sin(q.h)*d+Math.cos(q.h)*s*21,z=q.z-Math.cos(q.h)*d+Math.sin(q.h)*s*21;b.sph(x,.18,z,.62,s>0?'#2faa5a':'#e8452f',{seg:12,sy:.8});b.cyl(x,.6,z,.07,.05,.9,'#f4f1ea',{seg:6,col:false});b.em=-3;b.sph(x,1.6,z,.13,s>0?'#8affb0':'#ff8a7a',{seg:6});b.em=0}b.mt=undefined;w.add(b.mesh(propMat));w.dock=q}

// ------------------------------------------------------------------ on the water and in the woods
export function buoyRing(L,main){const b=new B(),n=Math.max(12,Math.round(TAU*L.r/4.6)),g=new THREE.Group();b.solid=false;b.mt=-1;for(let i=0;i<n;i++){const a=i/n*TAU;b.sph(Math.cos(a)*L.r,.2,Math.sin(a)*L.r,.72,i%2?(main?'#e8452f':'#ffd23f'):'#fffaf0',{seg:10,sy:.85})}
 b.mt=10;for(let i=0;i<4;i++){const a=i/4*TAU+.4,x=Math.cos(a)*L.r,z=Math.sin(a)*L.r;b.mt=-1;b.cyl(x,.3,z,.09,.07,4.6,'#fffaf0',{seg:6});b.mt=10;for(const o of[[0,1,2],[0,2,1]]){const T=[[x,4.9,z],[x,3.3,z],[x+2.4,4.1,z]];b.tri(o.map(k=>T[k]),main?'#e8452f':'#ffd23f')}}
 g.add(b.mesh(propMat));g.position.set(L.x,0,L.z);return g}
// flat ring that shows where a load of water would come down
export function aimRing(){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{uTime:U.uTime,hot:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float uTime,hot;void main(){float r=length(v);float k=smoothstep(.06,.02,abs(r-.9))+smoothstep(.05,.015,abs(r-.45))*.6+smoothstep(.09,.05,r);gl_FragColor=vec4(mix(vec3(.55,.9,1.),vec3(1.,.82,.25),hot),k*.85);}'}));m.renderOrder=8;m.scale.set(26,1,26);return m}
export function fireMesh(f,w){const b=new B();b.solid=false;b.mt=11;for(let i=0;i<9;i++){const a=i/9*TAU+(i%3),R=2+(i*37%50)/50*6,x=Math.cos(a)*R,z=Math.sin(a)*R,y=w.hf.at(f.x+x,f.z+z)-f.y;b.push(x,y,z,a,0,(i%2?.5:-.35));b.cyl(0,-.4,0,.34,.16,3+(i%4)*1.2,'#1f1a17',{seg:7});b.pop()}b.mt=3;// scorched ground, laid over the slope
 const S=[],n=22,rr=[0,3,6,8.6];for(let i=0;i<rr.length;i++)for(let k=0;k<n;k++){const a=k/n*TAU,R=rr[i]*(1+(i===3?.22*Math.sin(k*2.7+f.x)+.1*Math.sin(k*5.1):0)),x=Math.cos(a)*R,z=Math.sin(a)*R;S.push([x,w.hf.at(f.x+x,f.z+z)-f.y+(i===3?-.05:.22),z])}
 for(let i=0;i<3;i++)for(let k=0;k<n;k++){const p=S[i*n+k],q=S[i*n+(k+1)%n],u=S[i*n+n+k],v=S[i*n+n+(k+1)%n],c=i===2?'#3a2f27':'#1d1815';if(i)b.tri([p,q,v],c);b.tri([p,v,u],c)}
 const g=new THREE.Group();g.add(b.mesh(propMat));g.position.set(f.x,f.y,f.z);
 return g}
