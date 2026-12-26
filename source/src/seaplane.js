// The seaplane: a small open-cockpit floatplane with a wing on struts, wheels under its floats and a water tank.
// Also what belongs to it out in the world: the dock on each island, rings of buoys, and the fires it puts out.
import * as THREE from 'three';
import {B} from './build.js';
import {U,propMat,propMatDS,stdMat} from './gfx.js';
import {TAU,D2R,clamp,hyp} from './util.js';
const DOM=typeof document!=='undefined';
// a smooth body through oval cross sections [z, middle height, half width, half height, how square 0..1]
function loft(b,c,secs,seg=20){const P=[],I=[],n=secs.length;for(const [z,y,w,h,q=0] of secs)for(let i=0;i<=seg;i++){const a=i/seg*TAU,k=1-.45*q,X=Math.cos(a),Y=Math.sin(a);P.push(Math.sign(X)*Math.pow(Math.abs(X),k)*w,y+Math.sign(Y)*Math.pow(Math.abs(Y),k)*h,z)}
 for(let j=0;j<n-1;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,d=a+seg+1;I.push(a,a+1,d,a+1,d+1,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const N=g.attributes.normal;for(let j=0;j<n;j++){const a=j*(seg+1),e=a+seg,x=N.getX(a)+N.getX(e),y=N.getY(a)+N.getY(e),z=N.getZ(a)+N.getZ(e),l=Math.hypot(x,y,z)||1;for(const k of[a,e])N.setXYZ(k,x/l,y/l,z/l)}
 b.add(g,c,0,0,0)}
// a wing through stations [x, leading edge z, chord, height, thickness]; upright ones are built lying down and turned
const FOIL=[[1,0],[.7,.42],[.35,.62],[.1,.42],[0,0],[.1,-.25],[.35,-.32],[.7,-.2]];
function wing(b,c,st){const P=[],I=[],m=FOIL.length;for(const [x,z,ch,y,t] of st)for(let i=0;i<=m;i++){const [u,v]=FOIL[i%m];P.push(x,y+v*t,z+u*ch)}
 for(let j=0;j<st.length-1;j++)for(let i=0;i<m;i++){const a=j*(m+1)+i,d=a+m+1;I.push(a,a+1,d,a+1,d+1,d)}
 for(const [j,s] of[[0,1],[st.length-1,-1]])for(let i=1;i<m-1;i++){const o=j*(m+1);s>0?I.push(o,o+i+1,o+i):I.push(o,o+i,o+i+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();b.add(g,c,0,0,0)}
export function planeModel(pilot,L){const g=new THREE.Group(),c=L.c,d='#23272e',m='#c8d0d8',b=new B();b.solid=false;
 // body, engine cowl and the engine behind its ring
 b.mt=-1;loft(b,c[0],[[-1.72,.02,.56,.56],[-1.2,.02,.56,.60,.2],[-.4,.0,.54,.62,.45],[.5,.0,.50,.58,.45],[1.5,.05,.36,.44,.3],[2.6,.14,.19,.27],[3.5,.22,.05,.12],[3.62,.23,.005,.02]],24);
 loft(b,c[1],[[-1.62,.02,.60,.60],[-1.72,.02,.65,.65],[-2.2,.02,.66,.66],[-2.42,.02,.62,.62],[-2.47,.02,.57,.57],[-2.42,.02,.53,.53],[-2.1,.02,.5,.5]].reverse(),24);
 b.mt=-2;b.cyl(0,-.12,-2.12,.52,.52,.06,d,{rx:Math.PI/2,seg:22});for(let i=0;i<7;i++){const a=i/7*TAU+.2;b.push(Math.sin(a)*.31,.02+Math.cos(a)*.31,-2.2,0,0,-a);for(let k=0;k<3;k++)b.cyl(0,-.13+k*.09,0,.115-k*.008,.115-k*.008,.055,k%2?'#8d949b':'#6d747b',{seg:10});b.pop()}b.sph(0,.02,-2.28,.17,'#79828a',{seg:12});
 for(const s of[-1,1]){b.beam([s*.42,-.42,-1.8],[s*.5,-.56,-.8],.055,'#6b5f55',{seg:8});b.beam([s*.5,-.56,-.8],[s*.5,-.55,-.55],.062,'#3a3431',{seg:8})}
 // stripe along the side, cockpit rim, seat back and screen
 b.mt=-1;for(const s of[-1,1])for(const [z0,z1,x0,x1,y0,y1] of[[-1.5,-.4,.572,.553,.02,.0],[-.4,.5,.553,.512,.0,.0],[.5,1.5,.512,.366,.0,.05],[1.5,2.6,.366,.196,.05,.14]])b.beam([s*x0,y0,z0],[s*x1,y1,z1],.028,c[1],{seg:6});
 b.mt=-3;b.tor(0,.60,.5,.36,.06,'#4a2f22',{rx:Math.PI/2,seg:26,tseg:8});b.cyl(0,.555,.5,.35,.35,.045,'#14171b',{seg:22});b.box(0,.45,.84,.44,.34,.09,'#5a3826',{rx:.12});
 // the wing on its struts
 b.mt=10;const W=[[-5.5,-1.06,.7,1.62,.05],[-5.25,-1.3,1.2,1.60,.12],[-4.5,-1.42,1.52,1.55,.17],[-1.2,-1.45,1.62,1.42,.2],[0,-1.40,1.45,1.42,.2],[1.2,-1.45,1.62,1.42,.2],[4.5,-1.42,1.52,1.55,.17],[5.25,-1.3,1.2,1.60,.12],[5.5,-1.06,.7,1.62,.05]];
 wing(b,c[1],W.slice(0,3));wing(b,c[0],W.slice(2,7));wing(b,c[1],W.slice(6));
 b.mt=-1;for(const s of[-1,1]){for(const [z,q] of[[-1.05,-1.0],[.0,-.15]]){b.beam([s*.52,-.32,z],[s*3.1,1.37,q],.036,c[2],{seg:8});b.beam([s*.36,.52,z*.9],[s*.72,1.31,q],.028,c[2],{seg:8})}b.beam([s*.36,.5,-.95],[s*.72,1.31,-.15],.012,m,{seg:5})}
 b.em=1.4;b.sph(-5.5,1.62,-.7,.055,'#ff3b30',{seg:8});b.sph(5.5,1.62,-.7,.055,'#39e06a',{seg:8});b.sph(0,.42,3.68,.045,'#ffffff',{seg:8});b.em=0;
 // tail
 b.mt=10;wing(b,c[1],[[-1.95,2.95,.55,.32,.03],[-1.7,2.72,.85,.32,.07],[0,2.55,1.15,.32,.09],[1.7,2.72,.85,.32,.07],[1.95,2.95,.55,.32,.03]]);
 b.push(0,.12,0,0,0,Math.PI/2);wing(b,c[0],[[0,2.05,1.55,0,.09],[.55,2.45,1.18,0,.09],[1.05,2.8,.86,0,.07],[1.32,3.0,.5,0,.03]]);wing(b,c[2],[[.02,3.52,.36,0,.05],[.62,3.52,.42,0,.05],[1.12,3.6,.3,0,.04],[1.3,3.62,.14,0,.02]]);b.pop();
 // floats: pointed bows, a step under the middle, and the rig that holds them
 for(const s of[-1,1]){b.push(s*1.28,0,0);b.mt=-1;loft(b,c[2],[[-3.05,-.98,.02,.03],[-2.95,-1.03,.12,.12],[-2.5,-1.13,.26,.25,.3],[-1.6,-1.19,.34,.32,.5],[.25,-1.2,.35,.32,.5],[.32,-1.15,.34,.27,.5],[1.5,-1.06,.24,.21,.4],[2.5,-.96,.09,.1],[2.62,-.95,.01,.02]],18);
  loft(b,c[0],[[-2.6,-.96,.10,.06],[-1.6,-.9,.2,.05],[.3,-.9,.2,.05],[1.6,-.89,.12,.05],[2.3,-.88,.03,.03]],12);b.box(0,-1.3,2.62,.035,.42,.24,c[1]);b.pop();
  for(const z of[-1.15,.35]){b.beam([s*.42,-.42,z*.85],[s*1.28,-.93,z],.038,m,{seg:8});b.beam([s*.42,-.42,z*.85],[-s*1.28*.96,-.93,z],.014,m,{seg:5})}b.beam([s*.44,-.4,.3],[s*1.28,-.93,-1.1],.022,m,{seg:6})}
 for(const z of[-1.15,.35])b.beam([-1.28,-.96,z],[1.28,-.96,z],.034,m,{seg:8});
 g.add(b.mesh(propMat));
 const ws=new THREE.Mesh(new THREE.CylinderGeometry(.40,.46,.3,18,1,true,Math.PI*.62,Math.PI*.76),new THREE.MeshPhysicalMaterial({color:'#bfe6f2',transparent:true,opacity:.3,roughness:.05,side:THREE.DoubleSide}));ws.position.set(0,.74,.42);ws.rotation.x=-.12;g.add(ws);
 const wheel=(x,y,z,r)=>{const w=new B();w.solid=false;w.tor(0,0,0,r*.72,r*.28,'#1b1d21',{ry:Math.PI/2,seg:20,tseg:8});w.cyl(-.04,0,0,r*.5,r*.5,.08,'#dfe4e8',{rz:Math.PI/2,seg:12});const o=w.mesh(propMat);o.position.set(x,y,z);g.add(o);return o};
 const wh=[];for(const s of[-1,1]){wh.push(wheel(s*1.68,-1.4,.2,.2),wheel(s*1.28,-1.42,-2.35,.18))}{const w=new B();w.solid=false;for(const s of[-1,1])w.beam([s*1.55,-1.1,.2],[s*1.68,-1.4,.2],.03,m);g.add(w.mesh(propMat))}
 const pr=new THREE.Group();pr.position.set(0,.02,-2.58);const pb=new B();pb.solid=false;pb.mt=11;for(const s of[-1,1]){pb.push(0,0,0,0,0,s>0?0:Math.PI);pb.box(0,.05,0,.15,1.02,.035,'#6b4427',{ry:.35});pb.mt=-1;pb.box(0,1.07,0,.13,.13,.034,'#ffd23f',{ry:.35});pb.mt=11;pb.pop()}pb.mt=-1;pb.sph(0,0,-.02,.17,c[0],{sz:1.5,seg:16});pr.add(pb.mesh(propMat));g.add(pr);
 const pd=new THREE.Mesh(new THREE.CircleGeometry(1.2,40),new THREE.MeshBasicMaterial({color:'#dfe8ee',transparent:true,opacity:.1,depthWrite:false,side:THREE.DoubleSide}));pr.add(pd);
 pilot.g.position.set(0,.12,.54);pilot.g.scale.setScalar(1.12);g.add(pilot.g);
 g.userData={kind:'plane',pilot,prop:pr,disc:pd,wheels:wh,off:1.6};return g}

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
export function fireMesh(f,w){const b=new B();b.solid=false;b.mt=11;for(let i=0;i<9;i++){const a=i/9*TAU+(i%3),R=2+(i*37%50)/50*6,x=Math.cos(a)*R,z=Math.sin(a)*R,y=w.hf.at(f.x+x,f.z+z)-f.y;b.push(x,y,z,a,0,(i%2?.5:-.35));b.cyl(0,-.4,0,.34,.16,3+(i%4)*1.2,'#1f1a17',{seg:7});b.pop()}b.mt=3;b.sph(0,-.7,0,1,'#241d19',{sx:9,sy:.9,sz:9,seg:18});const g=new THREE.Group();g.add(b.mesh(propMat));g.position.set(f.x,f.y,f.z);
 return g}
