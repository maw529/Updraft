// Pilots and vehicle models. Every model is a THREE.Group with .userData parts for animation.
import * as THREE from 'three';
import {B} from './build.js';
import {propMat,propMatDS,sailMat} from './gfx.js';
import {TAU} from './util.js';
export {Pilot} from './body.js';export {PILOTS} from './look.js';
export const POSES={
 stand:{aL:[0,0,-.12],aR:[0,0,.12],aL2:[.15,0,0],aR2:[.15,0,0]},
 cheer:{aL:[0,0,-2.6],aR:[0,0,2.6],aL2:[.2,0,-.2],aR2:[.2,0,.2],lL:[0,0,-.12],lR:[0,0,.12],head:[.2,0,0]},
 wave:{aL:[0,0,-.2],aR:[0,0,2.4],aR2:[0,0,.5],head:[0,-.2,0]},
 sad:{head:[-.6,0,0],torso:[-.35,0,0],aL:[-.25,0,-.05],aR:[-.25,0,.05]},
 prone:{hips:[-1.35,0,0],aL:[1.12,0,-.34],aR:[1.12,0,.34],aL2:[.42,0,.1],aR2:[.42,0,-.1],head:[1.0,0,0],lL:[-.12,0,0],lR:[-.02,0,0],lL2:[-.1,0,0],lR2:[-.18,0,0]},
 hang:{hips:[0,0,0],aL:[1.5,0,-.35],aR:[1.5,0,.35],aL2:[.5,0,0],aR2:[.5,0,0],lL:[.35,0,-.05],lR:[.15,0,.05],lL2:[-.5,0,0],lR2:[-.3,0,0]},
 sit:{lL:[1.45,0,-.14],lR:[1.45,0,.14],lL2:[-1.25,0,0],lR2:[-1.25,0,0],aL:[.75,0,-.1],aR:[.75,0,.1],aL2:[.8,0,.2],aR2:[.8,0,-.2]},
 belt:{aL:[.45,0,-.35],aR:[.45,0,.35],aL2:[1.15,0,.1],aR2:[1.15,0,-.1],lL:[.12,0,-.08],lR:[-.05,0,.08],lL2:[-.35,0,0],lR2:[-.2,0,0]},
 spread:{hips:[-1.45,0,0],aL:[.25,0,-1.35],aR:[.25,0,1.35],aL2:[.9,0,0],aR2:[.9,0,0],head:[.85,0,0],lL:[-.25,0,-.35],lR:[-.25,0,.35],lL2:[-.85,0,0],lR2:[-.85,0,0]},
 bullet:{hips:[-1.45,0,0],aL:[-.1,0,-.06],aR:[-.1,0,.06],head:[.5,0,0]},
 tuck:{lL:[1.3,0,-.1],lR:[1.3,0,.1],lL2:[-1.7,0,0],lR2:[-1.7,0,0],aL:[.7,0,-.9],aR:[.7,0,.9],aL2:[.6,0,0],aR2:[.6,0,0]},
 // hand to the brow after a landing that was closer than planned
 phew:{aR:[2.35,0,-.55],aR2:[1.55,0,-.35],aL:[.1,0,-.3],aL2:[.5,0,0],head:[-.12,0,.06],torso:[-.08,0,0]},
 stretch:{aL:[-.4,0,-1.1],aR:[-.4,0,1.1],lL:[-.1,0,-.06],lR:[.06,0,.06],head:[.1,0,0]},
};
// ------------------------------------------------------------------ vehicles
// c: three colours, p: how they are laid out across the sail, u: what earns it (checked in career.js)
export const LIVERIES=[
 {n:'Club red',c:['#ff5a3c','#ffd23f','#fff7e8']},
 {n:'Lagoon',c:['#1f7a8c','#f4f1de','#ff8a5b'],u:{g:3}},
 {n:'Orchard',c:['#6a4c93','#8ac926','#ffffff'],u:{g:5}},
 {n:'Night shift',c:['#111827','#f2b705','#e8452f'],u:{g:8}},
 {n:'Flamingo',c:['#e85d9e','#ffe8f2','#5bc0eb'],u:{f:10}},
 {n:'Solid gold',c:['#ffd700','#fff3b0','#ffffff'],u:{g:12}},
 {n:'Student stripes',c:['#2f7fb8','#fff8ea','#ffd23f'],p:'bands',u:{b:1}},
 {n:'Chequered flag',c:['#1b1d22','#f6f4ee','#e8452f'],p:'check',u:{b:4}},
 {n:'Sunrise',c:['#ff7a2f','#ffc94a','#c2417c'],p:'rays',u:{b:6}},
 {n:'Regatta',c:['#1d4e89','#f6f4ee','#e8452f'],p:'halves',u:{i:'marisol'}},
 {n:'Ice fern',c:['#9fd8ea','#ffffff','#1d4e89'],p:'chevron',u:{i:'frost'}},
 {n:'Paper crane',c:['#fbf6ea','#d8432f','#d8432f'],p:'tips',u:{i:'mikazuki'}},
 {n:'Barnstormer',c:['#b8322c','#f4ead8','#22303a'],p:'rays',u:{i:'nation'}},
 {n:'Founder',c:['#14213d','#e2b13c','#fff8ea'],p:'chevron',u:{b:12}},
];
// the colour of one sail panel: t along the wing, u from front to back, s the side
const sailCol=(L,t,u,s)=>{const c=L.c;switch(L.p){case 'bands':return u<.34?c[0]:u<.67?c[1]:t<.12?c[2]:c[0];case 'check':return t<.1?c[2]:(Math.floor(t*10)+Math.floor(u*3))%2?c[0]:c[1];case 'rays':return t<.1?c[2]:Math.floor(t*10)%2?c[0]:c[1];case 'halves':return t<.08?c[2]:s>0?(u<.5?c[0]:c[1]):(u<.5?c[1]:c[0]);case 'chevron':return t>.9?c[2]:Math.floor(t*5)%2?c[1]:c[0];case 'tips':return t>.72||u>.84?c[1]:c[0]}return null};
export function gliderModel(pilot,L){const g=new THREE.Group();const b=new B(),c=L.c;b.mt=10;const sp=5.1;
 // sail panels
 const sl={rays:-1.5,chevron:1.5}[L.p]||0,rows=20,ch=sl?10:6;const nose=[0,.35,-1.9];for(const s of[-1,1])for(let i=0;i<rows;i++){const t0=i/rows,t1=(i+1)/rows,j=(i/rows*10)|0;const le=t=>[s*sp*t,.35-.34*t+.12*Math.sin(t*3)-.03,-1.9+2.75*t+.25*t*t],te=t=>[s*sp*t,.22-.18*t+.3*Math.sin(t*Math.PI)*.55,1.0+.35*t+.22*Math.sin(t*Math.PI)-.12*(i%2)*0];const at=(t,u)=>{t+=sl*(u-.5)*t*(1-t);const a=le(t),e=te(t),l=.8*(1-t*.8)*u*(1-u);return [a[0]+(e[0]-a[0])*u,a[1]+(e[1]-a[1])*u+l,a[2]+(e[2]-a[2])*u]};const k=j<2?c[2]:j%3===2?c[1]:c[0];const f=(a,b2,c2,d,q)=>b.tri(s>0?[a,d,c2,b2]:[a,b2,c2,d],sailCol(L,(t0+t1)/2,(q+.5)/ch,s)||k);for(let q=0;q<ch;q++)f(at(t0,q/ch),at(t1,q/ch),at(t1,(q+1)/ch),at(t0,(q+1)/ch),q)}
 const sail=b.mesh(sailMat);sail.geometry.computeVertexNormals();g.add(sail);
 const f=new B(),m='#d9dee3';f.mt=c=>c===m?-2:-3;f.beam(nose,[-sp,.02,1.12],.03,m);f.beam(nose,[sp,.02,1.12],.03,m);f.beam(nose,[0,.28,1.3],.03,m);f.beam([-2.4,.13,-.45],[2.4,.13,-.45],.026,m);f.beam([0,.3,-.4],[0,1.0,-.4],.02,m);
 f.beam([0,.25,-.5],[-.62,-1.22,-.62],.022,m);f.beam([0,.25,-.5],[.62,-1.22,-.62],.022,m);f.beam([-.62,-1.22,-.62],[.62,-1.22,-.62],.024,'#30343b');
 for(const s of[-1,1]){f.beam([s*.62,-1.22,-.62],[s*2.4,.1,-.45],.006,'#444');f.beam([s*.62,-1.22,-.62],nose,.006,'#444');f.beam([s*.62,-1.22,-.62],[0,.28,1.3],.006,'#444');f.beam([0,1,-.4],[s*2.4,.13,-.45],.005,'#444')}
 g.add(f.mesh(propMat));const h=new THREE.Group();h.position.set(0,-.75,-.12);h.add(pilot.g);g.add(h);const st=new B();st.beam([0,.95,-.1],[0,.1,.05],.012,c[0]);const sm=st.mesh(propMat);h.add(sm);
 g.userData={kind:'glider',pilot,harness:h,off:1.62,sail,tips:[[-sp,.02,1.1],[sp,.02,1.1]]};return g}
export function beltModel(pilot,L){const g=new THREE.Group(),c=L.c;pilot.g.position.y=.05;g.add(pilot.g);const b=new B();const t=pilot.parts.torso;
 for(const s of[-1,1]){b.cyl(s*.12,.02,.24,.095,.095,.42,c[0],{seg:16});b.sph(s*.12,.44,.24,.095,c[1],{seg:14});b.cyl(s*.12,-.05,.24,.06,.095,.07,'#8c949c',{seg:14});b.beam([s*.1,.42,.24],[s*.42,.46,.2],.032,'#aab2ba');b.cyl(s*.44,.2,.2,.07,.045,.24,'#c7ced4',{seg:12});b.beam([s*.12,.1,.12],[s*.3,.1,-.34],.018,'#3a3f45');b.cyl(s*.3,.06,-.36,.022,.022,.12,'#20242a',{seg:8})}
 b.box(0,.05,.19,.3,.3,.08,'#3a3f45');b.box(0,.14,.345,.1,.1,.02,c[1]);t.add(b.mesh(propMat));
 const flames=[-1,1].map(s=>{const f=new THREE.Mesh(new THREE.ConeGeometry(.055,1,10,1,true).rotateX(Math.PI).translate(0,-.5,0),new THREE.MeshBasicMaterial({color:new THREE.Color(1.2,2.6,5.5),transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));f.position.set(s*.44,.2,.2);t.add(f);return f});
 g.userData={kind:'belt',pilot,flames,off:.92};return g}
export function gyroModel(pilot,L){const g=new THREE.Group(),c=L.c;const b=new B(),m='#c8d0d8',d='#2b2f36';
 b.lathe(0,0,0,[[0,-1.05],[.16,-1],[.34,-.75],[.46,-.3],[.46,.1],[.4,.45],[.3,.6]],c[0],{seg:20});const pod=b; // rotate pod so axis is z
 g.userData={};const hull=new B();hull.push(0,-.32,-.55,0,Math.PI/2,0);hull.lathe(0,0,0,[[0,1.35],[.12,1.3],[.3,1.02],[.43,.5],[.46,0],[.42,-.42],[.32,-.62]],c[0],{seg:22});hull.lathe(0,0,0,[[.468,.12],[.47,.0],[.465,-.12]],c[1],{seg:22});hull.pop();
 hull.sph(0,-.32,-1.88,.09,c[1],{seg:12});hull.beam([0,-.45,0],[0,-.35,2.3],.05,m);hull.beam([0,-.4,.1],[0,1.28,.22],.045,m);hull.beam([0,.2,.12],[0,-.4,.9],.03,m);
 hull.box(0,-.12,.75,.55,.42,.5,d);for(let i=0;i<4;i++)hull.cyl(i%2?.33:-.33,-.02,.62+.24*(i>1),.07,.07,.24,'#8c949c',{rz:Math.PI/2,seg:10});hull.beam([.2,-.1,.95],[.24,.05,1.3],.03,'#7a828a');
 hull.box(0,-.4,2.35,.05,1.05,.62,c[0]);hull.box(0,.45,2.42,.055,.22,.5,c[1]);hull.box(0,-.34,2.2,1.35,.045,.46,c[2]);for(const s of[-1,1])hull.box(s*.66,-.5,2.24,.04,.46,.42,c[0]);
 // gear, windscreen, tubes
 for(const s of[-1,1]){hull.beam([0,-.45,.35],[s*.92,-.86,.45],.035,m);hull.beam([0,-.1,.4],[s*.92,-.86,.45],.02,m);hull.beam([s*.42,-.35,-.3],[s*1.02,-.32,-.15],.03,m);hull.cyl(s*1.02,-.36,-.15-.35,.075,.075,.7,'#4a5158',{rx:Math.PI/2,seg:10});hull.cone(s*1.02,-.4,-.62,.07,.16,c[1],{rx:-Math.PI/2,seg:10})}
 hull.beam([0,-.55,-1.25],[0,-.86,-1.3],.03,m);g.add(hull.mesh(propMat));
 const ws=new THREE.Mesh(new THREE.SphereGeometry(.42,18,10,0,TAU,0,Math.PI*.42).rotateX(-.95),new THREE.MeshPhysicalMaterial({color:'#bfe6f2',transparent:true,opacity:.32,roughness:.05,side:THREE.DoubleSide}));ws.position.set(0,-.08,-.85);g.add(ws);
 const wheel=(x,y,z,r)=>{const w=new B();w.tor(0,0,0,r*.72,r*.28,'#1b1d21',{ry:Math.PI/2,seg:20,tseg:8});w.cyl(-.04,-.0,0,r*.5,r*.5,.08,'#dfe4e8',{rz:Math.PI/2,seg:12});const o=w.mesh(propMat);o.position.set(x,y,z);g.add(o);return o};
 const wh=[wheel(-.95,-.86,.45,.19),wheel(.95,-.86,.45,.19),wheel(0,-.88,-1.3,.17)];
 const pr=new THREE.Group();pr.position.set(0,.05,1.12);const pb=new B();pb.box(0,-.85,0,.13,1.7,.03,d);pb.box(0,.7,0,.135,.12,.032,'#ffd23f');pb.box(0,-.82,0,.135,.12,.032,'#ffd23f');pb.sph(0,0,.02,.09,c[1]);pr.add(pb.mesh(propMat));g.add(pr);
 const disc=(r,y,o)=>{const M=new THREE.Mesh(new THREE.CircleGeometry(r,40),new THREE.MeshBasicMaterial({color:'#dfe8ee',transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide}));return M};const pd=disc(.86,0,.12);pr.add(pd);
 const ro=new THREE.Group();ro.position.set(0,1.32,.22);ro.rotation.x=.08;const sp=new THREE.Group();ro.add(sp);const rb=new B();rb.box(0,0,0,.2,.035,7.6,c[2]);rb.box(0,.001,3.55,.205,.036,.5,c[0]);rb.box(0,.001,-3.55,.205,.036,.5,c[0]);rb.cyl(0,-.08,0,.09,.07,.18,d);sp.add(rb.mesh(propMat));const rd=disc(3.8,0,.07);rd.rotation.x=-Math.PI/2;ro.add(rd);g.add(ro);
 pilot.g.position.set(0,-.2,-.28);pilot.g.scale.setScalar(.92);g.add(pilot.g);
 g.userData={kind:'gyro',pilot,prop:pr,rotor:sp,rotorDisc:rd,wheels:wh,off:1.05};return g}
export function chuteModel(L){const g=new THREE.Group(),c=L.c;const b=new B();b.mt=10;const n=11;for(let i=0;i<n;i++){const a0=(i/n-.5)*1.9,a1=((i+1)/n-.5)*1.9,R=4.2;const p=(a,z,o=0)=>[Math.sin(a)*(R+o),Math.cos(a)*(R+o)-R+5.2,z];const k=i%2?c[1]:c[0];b.tri([p(a0,-1.1,.28),p(a0,1.2),p(a1,1.2),p(a1,-1.1,.28)],k);b.tri([p(a0,-1.1,-.12),p(a1,-1.1,-.12),p(a1,1.2),p(a0,1.2)],c[2]);if(i%2==0||i==n-1)for(const z of[-1,.9])b.beam(p(a0,z),[a0>0?.22:-.22,.55,0],.008,'#eee')}g.add(b.mesh(propMatDS));return g}
export function cannonModel(L){const g=new THREE.Group(),c=L.c;const b=new B();b.cyl(0,0,0,2.6,2.3,.6,'#8a5a34',{seg:20});b.box(-1.15,.5,0,.35,2.2,2.6,c[0]);b.box(1.15,.5,0,.35,2.2,2.6,c[0]);for(const s of[-1,1])b.cyl(s*1.42,1.0,0,1.15,1.15,.22,c[1],{rz:Math.PI/2,seg:18});g.add(b.mesh(propMat));const br=new THREE.Group();br.position.set(0,2.2,0);const d=new B();d.push(0,0,0,0,-Math.PI/2,0);d.lathe(0,0,0,[[0,-1.6],[.6,-1.5],[.95,-1.0],[1.0,-.2],[.86,1.4],[.78,3.4],[.95,3.5],[.95,3.9],[.7,3.9],[.66,1]],c[0],{seg:24});d.tor(0,.2,0,.99,.09,c[1],{rx:Math.PI/2});d.tor(0,1.9,0,.86,.08,c[1],{rx:Math.PI/2});for(let i=0;i<5;i++){d.add(star(),'#fff3c0',0,.75+i*.0,-.96,0,0,0)}d.pop();const m=d.mesh(propMat);br.add(m);g.add(br);g.userData={barrel:br};return g}
let _star;function star(){return _star||(_star=new THREE.BoxGeometry(.1,.1,.1))}
