// The stunt plane's looks: a two-winged open-cockpit machine with a bare radial engine, spatted wheels and barred wing tips.
import * as THREE from 'three';
import {B} from './build.js';
import {propMat} from './gfx.js';
import {TAU} from './util.js';
import {paints,blade,strut,pipe,wheelMesh} from './machines.js';
import {hullOf,engine,tailOf,screenOf,propOf,loft} from './seaplane.js';
export function biplaneModel(pilot,L){const g=new THREE.Group(),c=paints(L),m='#aeb4b8',tb='#4a5056',P=-9,GL=-1,ME=-2,RU=-3,b=new B();b.solid=false;
 hullOf(b,c);tailOf(b,c);
 // nose: a dished plate, then the engine out in the wind with its exhaust ring
 b.mt=ME;loft(b,'#9aa0a3',[[-1.70,.02,.575,.575],[-1.80,.02,.55,.55],[-1.88,.02,.44,.44],[-1.92,.02,.26,.26],[-1.93,.02,.01,.01]].reverse(),36);b.push(0,-.012,1.30,0,0,0,1.52);engine(b);b.pop();
 b.mt=ME;b.tor(0,.02,-1.78,.60,.045,'#7d6552',{seg:44,tseg:12});for(const s of[-1,1]){pipe(b,'#7d6552',[[s*.42,-.42,-1.78],[s*.50,-.56,-1.5],[s*.52,-.62,-1.05],[s*.53,-.63,-.7]],.05,{seg:14,n:20});b.mt=RU;b.cyl(s*.53,-.65,-.68,.04,.04,.04,'#0c0c0d',{rx:Math.PI/2,seg:14});b.mt=ME}
 // two wings: the upper one longer and set forward, both with bars of colour at the tips
 b.mt=P;const wing=(half,y,z,ch,di)=>{const at=x=>{const u=Math.abs(x)/half,e=u>.86?(u-.86)/.14:0;return [x,z+(1-Math.sqrt(1-e*e*.94))*ch*.42,ch*(.12+.88*Math.sqrt(1-e*e*.94)),y+Math.abs(x)*di,e>.7?.05:.15]},bars=[.50,.57,.64,.71,.78,1];
   blade(b,c[0],[-1,-.6,-.2,0,.2,.6,1].map(k=>at(k*half*.5)),{sub:4});bars.slice(0,-1).forEach((u,i)=>{for(const s of[-1,1]){const st=[0,.25,.5,.75,.9,1].map(k=>at(s*half*(u+(bars[i+1]-u)*k)));if(s<0)st.reverse();blade(b,i%2?c[0]:i===4?c[1]:c[2],st,{sub:i===4?4:1})}})};
 wing(4.05,1.36,-1.52,1.38,.012);wing(3.75,-.46,-1.02,1.28,.042);
 // struts and wires between them
 for(const s of[-1,1]){b.mt=GL;const lo=x=>-.46+x*.042+.02,hi=x=>1.36+x*.012-.02;for(const [z0,z1] of[[-.82,-1.30],[-.02,-.42]]){strut(b,[s*2.75,lo(2.75),z0],[s*2.95,hi(2.95),z1],.020,.045,c[1]);strut(b,[s*.40,.46,z0-.22],[s*.78,hi(.8),z1],.015,.032,c[1])}strut(b,[s*2.75,lo(2.75),-.02],[s*2.95,hi(2.95),-1.30],.012,.024,c[1]);
  b.mt=ME;for(const z of[-.95,-.25]){b.beam([s*.50,-.36,z],[s*2.92,hi(2.9),z-.38],.0055,m,{seg:5});b.beam([s*.80,hi(.8),z-.38],[s*2.72,lo(2.7),z],.0055,m,{seg:5})}
  // wheels in teardrop covers on two sprung legs
  b.mt=GL;strut(b,[s*.40,-.44,-1.15],[s*.92,-1.02,-.98],.022,.05,c[1]);strut(b,[s*.42,-.44,-.35],[s*.92,-1.02,-.92],.016,.034,c[1]);
  b.mt=P;b.push(s*.95,0,0);loft(b,c[1],[[-1.34,-1.00,.01,.01],[-1.32,-1.0,.06,.09],[-1.24,-.99,.10,.17],[-1.08,-.97,.125,.215],[-.9,-.96,.125,.21],[-.7,-.94,.10,.16],[-.45,-.90,.055,.09],[-.26,-.87,.01,.015]],22);b.pop()}
 b.mt=GL;strut(b,[-.88,-1.02,-.96],[.88,-1.02,-.96],.016,.034,tb);b.mt=ME;b.beam([0,-.10,3.0],[0,-.30,3.34],.014,m,{seg:8});b.beam([-.30,-.44,-1.0],[.88,-1.0,-.95],.005,m,{seg:5});b.beam([.30,-.44,-1.0],[-.88,-1.0,-.95],.005,m,{seg:5});
 b.em=1.4;b.sph(-4.0,1.41,-1.05,.035,'#ff3b30',{seg:10});b.sph(4.0,1.41,-1.05,.035,'#39e06a',{seg:10});b.em=0;
 g.add(b.mesh(propMat));screenOf(g);
 const wh=[];for(const [x,y,z,r] of[[-.95,-1.06,-.96,.24],[.95,-1.06,-.96,.24],[0,-.33,3.38,.09]]){const o=wheelMesh(r,.3);o.position.set(x,y,z);g.add(o);wh.push(o)}
 const [pr,pd]=propOf(g,c);pilot.g.position.set(0,.06,.56);g.add(pilot.g);
 g.userData={kind:'stunt',pilot,prop:pr,disc:pd,wheels:wh,off:1.3,grips:[{p:[-.36,.165,.165],d:[0,.85,-.5]},{p:[0,.19,.171],d:[0,1,0]}]};return g}

// the same plane drawn simply, for rivals further off: right shape and colours, about a fiftieth of the work
export function biplaneLite(liv,look){const c=paints(liv),b=new B(),g=new THREE.Group();b.solid=false;b.mt=-9;
 loft(b,c[0],[[-1.72,.02,.56,.56],[-.4,0,.54,.62],[.6,0,.50,.58],[1.5,.05,.36,.44],[2.6,.14,.19,.27],[3.6,.23,.02,.03]],12);b.mt=-2;b.cyl(0,-.18,-2.0,.42,.60,.36,'#6d7276',{rx:Math.PI/2,seg:12});b.mt=-9;
 const wing=(h,y,z,ch,di)=>{for(const [a,e,k] of[[-1,-.78,1],[-.78,-.71,0],[-.71,-.64,2],[-.64,-.57,0],[-.57,-.50,2],[-.50,.50,0],[.50,.57,2],[.57,.64,0],[.64,.71,2],[.71,.78,0],[.78,1,1]]){const s=u=>{const t=Math.abs(u)===1?.45:1;return [u*h,z+(1-t)*ch*.4,ch*t,y+Math.abs(u)*h*di,.13]};blade(b,c[k],a<0&&e>0?[s(a),s(0),s(e)]:[s(a),s(e)],{sub:1})}};
 wing(4.05,1.36,-1.52,1.38,.012);wing(3.75,-.46,-1.02,1.28,.042);blade(b,c[1],[[-1.95,2.95,.5,.32,.05],[0,2.52,1.18,.32,.09],[1.95,2.95,.5,.32,.05]],{sub:1});b.push(0,.12,0,0,0,Math.PI/2);blade(b,c[0],[[0,1.95,1.9,0,.08],[.75,2.6,1.3,0,.07],[1.33,3.1,.6,0,.03]],{sub:1});b.pop();
 for(const s of[-1,1]){for(const [z0,z1] of[[-.82,-1.3],[-.02,-.42]]){b.beam([s*2.75,-.34,z0],[s*2.95,1.38,z1],.03,c[1],{seg:4});b.beam([s*.4,.46,z0-.2],[s*.78,1.35,z1],.025,c[1],{seg:4})}b.beam([s*.4,-.44,-.7],[s*.92,-1.02,-.95],.035,c[1],{seg:4});b.sph(s*.95,-.98,-.92,.22,c[1],{seg:8,sx:.6,sz:1.9})}
 // the pilot: shoulders, helmet and the end of a scarf
 b.mt=-6;b.sph(0,.55,.58,.24,look.top,{seg:8,sy:1.2});b.sph(0,.92,.56,.145,look.headC,{seg:10});b.sph(0,.90,.50,.115,look.skin,{seg:8});if(look.scarf!=='none')b.box(.05,.72,1.0,.12,.05,.75,look.scarfC);
 const m=b.mesh(propMat);g.add(m);const d=new THREE.Mesh(new THREE.CircleGeometry(1.15,16),new THREE.MeshBasicMaterial({color:'#8a8f93',transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide}));d.position.z=-2.55;g.add(d);return g}
