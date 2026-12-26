// The camera while people talk: a few slow moves, one per thought, as in a film. A cut comes only with a new line.
// Every move circles the craft (az from its nose, r distance, y height), so all of them can be checked the same way before they are used.
import * as THREE from 'three';
import {U} from './gfx.js';
import {clamp,lerp,hyp,damp,wrapPi,TAU} from './util.js';
const SIZE={glider:4.4,belt:2.1,gyro:3.7,plane:5.6,stunt:4.6,shell:9,diver:2.4,bird:2.6,hopper:3},V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
// az, how far it drifts, distance, height, height of what it looks at, field of view; n: metres, not craft sizes
const MOVES={
 place:{az:2.5,d:.16,r:[120,96],y:[30,22],t:7,f:[36,34],n:1,cut:.5},
 crane:{az:.7,d:.42,r:[7.5,3.9],y:[4.6,.75],t:.2,f:[44,40]},
 face:{az:.42,d:.30,r:[4.1,3.3],y:[.35,.1],t:0,f:[27,24],n:1,head:1,soft:1},
 low:{az:-.75,d:.62,r:[3.1,2.7],y:[-9,-9],t:.25,f:[36,34],soft:1},
 long:{az:-1.35,d:.05,r:[74,68],y:[6,5],t:.6,f:[10,8.6],n:1,soft:1},
 over:{az:2.72,d:.34,r:[3.3,2.5],y:[.75,1.35],t:.5,f:[46,42],ahead:26},
 round:{az:1.75,d:-.5,r:[4.3,3.7],y:[1.0,1.6],t:.15,f:[40,38]}},
 PARKED=['place','face','low','over','long','crane','round'],AIR=['round','crane','face','over'];
export const cinema={
 // looks after itself: starts with the first word and lets go after the last
 cine(dt,c){const on=!!this.saying&&!!this.m?.v&&(this.mode==='brief'||this.mode==='result')&&!this.m.v.crashed;let K=this.cin;if(!on){if(K)this.cineEnd();return null}
  const v=this.m.v,p=v.p,fly=hyp(v.v?.x||0,v.v?.z||0)>3;if(!K||K.v!==v||K.fly!==fly){if(!K){const b=this.cinBars=document.createElement('div');b.className='cine';b.innerHTML='<i></i><i></i>';this.ui.before(b);requestAnimationFrame(()=>b.classList.add('on'))}K=this.cin={v,fly,n:0,t:0,line:this.saying.i,h:v.h||0,S:null}}
  K.t+=dt;K.h+=wrapPi((v.h||0)-K.h)*(1-Math.exp(-1.5*dt));const say=this.saying.i;if(!K.S||say!==K.line&&K.t>6.5||K.t>17&&!this.calm){K.S=this.cineShot(K);K.t=0;K.line=say}
  const S=K.S,q=this.calm?.5:clamp(K.t/18),P=this.cineAt(S,q,K),f=P.look;c.position.copy(P.p);c.up.set(0,1,0);c.lookAt(f);
  // the words stand along the bottom, so what matters sits a little above the middle and to one side
  const vf=lerp(S.m.f[0],S.m.f[1],q),k=vf*Math.PI/180;c.rotateX(-k*(S.m.n&&!S.m.head?.12:.19));if(c.aspect>1.2)c.rotateY(k*.16*S.side);this.setFov(vf);
  // by night a face is given a little more light
  this.gfx.fxLook(0,1+(S.m.soft&&!S.m.ahead?.55:.2)*U.uNight.value);
  const hi=!this.gfx.lo&&this.gfx.q!=='medium';this.gfx.lens=S.m.soft&&hi?{f:Math.max(.8,P.p.distanceTo(S.m.head?f:V(p.x,p.y,p.z))),k:S.m.head?.20:.30,n:26}:null;return [V(p.x,p.y,p.z),S.m.n&&!S.m.head?60:26]},
 cineEnd(){this.cin=null;this.gfx.lens=null;this.gfx.fxLook(0,1);this.camSnap=true;const b=this.cinBars;this.cinBars=null;if(b){b.classList.remove('on');setTimeout(()=>b.remove(),700)}},
 cineAt(S,q,K){const m=S.m,v=K.v,s=m.n?1:SIZE[v.kind]||4,w=this.w,e=q,t=V(v.p.x,v.p.y,v.p.z);if(m.head){const h=this.pv?.pilot?.parts?.head;if(h){h.updateWorldMatrix(true,false);h.getWorldPosition(t)}}
  const a=(K.fly?K.h:K.v.h||0)+S.az+m.d*S.dir*(e-.5),r=lerp(m.r[0],m.r[1],e)*s,g=(x,z)=>Math.max(w.sea?0:-9,0,w.hf.at(x,z)),x=t.x+Math.sin(a)*r,z=t.z-Math.cos(a)*r;let y=m.y[0]<-5?Math.max(t.y-.2*s,g(x,z)+.55):t.y+lerp(m.y[0],m.y[1],e)*s;y=Math.max(y,g(x,z)+(m.y[0]<-5?.5:1.1));
  const look=t.clone();look.y+=m.t*s;if(m.ahead){look.x+=Math.sin(K.h)*m.ahead;look.z-=Math.cos(K.h)*m.ahead}return {p:V(x,y,z),look,t}},
 // the next move that has a clear view from start to end; the sun a little to one side looks best
 cineShot(K){const L=(K.fly?AIR:PARKED).filter(k=>k!=='face'||K.v.kind!=='shell'&&this.pv?.pilot?.g.visible!==false),w=this.w,sun=Math.atan2(U.uSun.value.x,-U.uSun.value.z);
  for(let i=0;i<L.length;i++){const m=MOVES[L[K.n++%L.length]];let best=null;for(let j=0;j<14;j++){const dir=j&1?-1:1,az=(j&1?-1:1)*m.az+[0,.3,-.3,.6,-.6,1,-1][j>>1]*(m.head?.7:1),S={m,az,dir,side:dir};let bad=0;
    for(const q of[0,.5,1]){const {p,t}=this.cineAt(S,q,K),d=p.distanceTo(t);if(w.solids.hit(p.x,p.y,p.z,.7))bad+=3;for(let k=1;k<16;k++){const f=k/16;if(d*(1-f)<(m.head?.6:(SIZE[K.v.kind]||4)*.9))break;const x=lerp(p.x,t.x,f),y=lerp(p.y,t.y,f),z=lerp(p.z,t.z,f);if(w.hf.at(x,z)>y-.12||w.solids.hit(x,y,z,.12)){bad+=1;break}}if(w.flora?.blocks(p,t))bad+=1}
    if(bad>=(m.cut?1.5:1))continue;const g=Math.cos((K.v.h||0)+az-sun),s=Math.abs(g-(m.head?.55:.35)-.35*U.uNight.value)*.6+Math.abs(wrapPi(az-m.az*dir))*.35+(j>>1)*.02;if(!best||s<best.s)best={...S,s}}
   if(best)return best}
  return {m:MOVES.round,az:1.75,dir:1,side:1}}};
