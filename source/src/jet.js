// The jet pack's flame and exhaust. Each nozzle has a small volume that the shader looks through step by step: a hot core
// with shock diamonds, a blue sheath and orange tongues at the tip. Its light falls on the pilot and the ground (uJet in
// gfx.js), the air shimmers around it, and near the ground the blast spreads out and carries dust, snow, grass or spray.
import * as THREE from 'three';
import {U} from './gfx.js';
import {TAU,clamp,lerp,damp,ss} from './util.js';
const V=THREE.Vector3,C=(h,k=1)=>new THREE.Color(h).multiplyScalar(k),R_=.24,DN=new V(0,-1,0),q=new THREE.Quaternion(),a=new V(),b=new V(),c=new V();
// where the hot air is, for the shimmer in the final picture: two lines from nozzle to tip, and how strong
export const HEAT={k:0,p:[0,1,2,3].map(()=>new V())};
const VOL_V=`uniform float uL;uniform vec2 uBend;varying vec3 vO,vP;void main(){vec3 p=position;p.y*=uL;vP=p;vec3 w=p;w.xz+=uBend*(-p.y);vec3 o=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;o.xz-=uBend*(-o.y);vO=o;gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);}`;
// uK thrust 0..1, uH how much of the tail burns orange, uD day (1) or night (0). Straight lines stay straight when the plume leans, so the march can run upright
const VOL_F=`uniform sampler2D uDetail;uniform float uTime,uL,uK,uH,uD,uS,uCut;varying vec3 vO,vP;
void main(){vec3 rd=normalize(vP-vO),iv=1./(rd+vec3(1e-5)*(1.-step(1e-5,abs(rd)))),lo=vec3(-${R_},-uL,-${R_}),hi=vec3(${R_},0.,${R_}),t0=(lo-vO)*iv,t1=(hi-vO)*iv,mn=min(t0,t1),mx=max(t0,t1);
 float A=max(max(mn.x,mn.y),max(mn.z,0.)),B=min(mx.x,min(mx.y,mx.z)),dt=max(B-A,0.)/float(STEPS),t=A+dt*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec3 col=vec3(0.);float th=0.,W=6.2831853/(.085+.06*uK);
 for(int i=0;i<STEPS;i++){vec3 p=vO+rd*t;t+=dt;float d=-p.y,s=clamp(d/uL,0.,1.),r=length(p.xz);
  float n1=textureLod(uDetail,vec2((p.x+p.z*.6)*2.3+uS,d*.55-uTime*3.6),0.).r,n2=textureLod(uDetail,vec2((p.z-p.x*.6)*4.7+uS*3.,d*1.5-uTime*7.3),0.).g,n=n1*.58+n2*.42;
  float rc=.031*(1.-.62*s)*(1.+.26*cos(d*W)),core=smoothstep(rc*1.35,rc*.15,r)*exp(-d*(3.4-1.5*uK));
  float dia=pow(max(0.,cos((d-.045)*W)),5.)*exp(-d*(2.9-1.1*uK))*smoothstep(rc*1.1,0.,r);
  float rs=.044+.050*s,sh=smoothstep(rs,rs*.20,r+(n-.5)*.16*(.15+s))*pow(1.-s,1.35);
  float rt=.040+.125*s,tl=smoothstep(.40,.92,n*1.15+(1.-r/rt)*.62-s*.50)*smoothstep(rt,rt*.45,r)*smoothstep(.04,.34,s)*smoothstep(1.,.62,s)*uH;
  col+=(vec3(.86,.90,1.)*core*(1.3+1.5*uK)+vec3(1.,.66,.34)*dia*(5.+7.*uK)+vec3(.10,.34,1.)*sh*(1.7+.7*uK)*(.45+1.1*n)+mix(vec3(1.,.27,.045),vec3(1.,.60,.20),tl)*tl*2.6)*dt;
  th+=(core*1.1+tl*2.4+sh*1.5)*dt;}
 col*=mix(4.2,6.8,uD)*uCut;gl_FragColor=vec4(col,(1.-exp(-th*9.))*uD*.92*uCut);}`;
// on the ground: hot gas fanning out from below each nozzle, and over water a ring of driven foam
const FAN_V='varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FAN_F=`uniform sampler2D uDetail;uniform float uTime,uK,uH,uW,uLg;uniform vec4 uC;varying vec2 v;
float fan(vec2 p,float sd){float r=length(p),an=atan(p.y,p.x)/6.2831853;return texture2D(uDetail,vec2(an*3.+sd,r*.50-uTime*1.7)).r*.6+texture2D(uDetail,vec2(an*7.+sd,r*1.1-uTime*3.1)).g*.4;}
void main(){vec2 A=v-uC.xy,B=v-uC.zw;float ra=length(A),rb=length(B),r=min(ra,rb),n=ra<rb?fan(A,.13):fan(B,.57),e=1.-smoothstep(1.15,1.85,length(v));
 float hot=smoothstep(.62,.0,r+(n-.5)*.9)*uH,va=smoothstep(.36,.78,n+.34-r*.36)*smoothstep(.02,.30,r)*(1.-smoothstep(.7,1.7,r))*e;
 vec3 f=mix(vec3(.10,.26,1.),vec3(1.,.44,.12),smoothstep(.05,.5,r+(n-.5)*.4))*hot*hot*2.4;
 float foam=smoothstep(.40,.86,n+.12-abs(r-.62)*.46)*smoothstep(.06,.34,r)*e*uW;gl_FragColor=vec4(f*uK+vec3(uLg)*(va*.20*(1.-uW)+foam*.62)*uK,(va*.20*(1.-uW)+foam*.62)*uK);}`;
const ADD={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor};
// n: how many steps through the flame
let steps=14;export const jetDetail=n=>{steps=n};
export class Jet{
 // torso: what the nozzles are fixed to; at: their mouths
 constructor(torso,at){this.torso=torso;this.at=at.map(p=>new V(...p));this.k=0;this.L=0;this.vL=0;this.heat=0;this.t=Math.random()*50;this.em=0;this.wash=0;this.last=0;
  const box=new THREE.BoxGeometry(R_*2,1,R_*2).translate(0,-.5,0),halo=this.haloMat();this.N=this.at.map((p,i)=>{const u={uDetail:U.uDetail,uTime:U.uTime,uL:{value:.1},uK:{value:0},uH:{value:0},uD:{value:1},uS:{value:i*.37},uCut:{value:0},uBend:{value:new THREE.Vector2()}};
    const m=new THREE.Mesh(box,new THREE.ShaderMaterial({...ADD,uniforms:u,defines:{STEPS:steps},vertexShader:VOL_V,fragmentShader:VOL_F}));m.position.copy(p);m.frustumCulled=false;m.renderOrder=5;m.visible=false;torso.add(m);
    // the mouth of the nozzle, which heats up and takes a while to cool
    const pts=[[.0508,.036],[.0522,.020],[.0545,.004],[.0545,-.002],[.047,.004],[.040,.030]].map(q=>new THREE.Vector2(...q)),g=new THREE.LatheGeometry(pts,22),y=g.attributes.position,col=[];for(let j=0;j<y.count;j++){const f=Math.pow(clamp(1-(y.getY(j)+.002)/.040),1.6);col.push(f,f*.30,f*.06)}g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    const h=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));h.position.copy(p);h.visible=false;torso.add(h);
    const s=new THREE.Sprite(halo.clone());s.position.copy(p).y-=.05;s.renderOrder=5;s.visible=false;torso.add(s);return {m,u,h,s}})}
 haloMat(){return new THREE.SpriteMaterial({map:halo(),color:'#fff',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})}
 hide(){for(const n of this.N)n.m.visible=n.s.visible=false;if(this.fan)this.fan.visible=false}
 // v: the craft, g: its group, G: the ground below, thr 0..1 and hover 0..1
 step(dt,{thr,hover,v,g,w,fx,scene,alive=true}){this.t+=dt;const t=this.t,want=alive?Math.max(thr,hover*.40):0,strong=ss(.60,.95,thr);
  this.k=damp(this.k,want,22,dt);const k=this.k;this.heat=damp(this.heat,k,k>this.heat?1.5:.45,dt);
  // the flame springs out past its length when lit and settles; flicker is a wander, not a jump
  const wob=Math.sin(t*31.7)*.5+Math.sin(t*47.3+1.3)*.32+Math.sin(t*19.1+.4)*.4,puls=1+wob*(.026+.02*hover),full=k<.02?0:(.16+k*1.36)*puls;const h=Math.min(dt,.033);this.vL+=((full-this.L)*320-this.vL*21)*h;this.L=Math.max(0,this.L+this.vL*h);if(!(dt>0)&&this.L===0)this.L=full;
  const lit=clamp(U.uSunCol.value.r*.3+.1,.12,1),day=ss(.10,.75,lit),on=k>.015&&this.L>.04;
  // exhaust falls behind a moving craft
  g.getWorldQuaternion(q).invert();a.set(v.v?.x||0,v.v?.y||0,v.v?.z||0).applyQuaternion(q);const bx=clamp(-a.x*.013,-.22,.22),bz=clamp(-a.z*.013,-.22,.22);
  let gy=-1e9,G=null;if(w&&scene&&on&&!this.still){G=w.ground(v.p.x,v.p.z,v.p.y-(v.off||0)*.5);gy=G.y}
  this.torso.updateWorldMatrix(true,false);let wash=0;const at=[];
  this.N.forEach((n,i)=>{const u=n.u;n.m.visible=on;n.s.visible=on;n.h.visible=this.heat>.02;n.h.material.color.setScalar(this.heat*this.heat*(2.6+wob*.12));if(!on)return;
   const P=a.copy(this.at[i]).applyMatrix4(this.torso.matrixWorld).clone(),D=b.set(bx,-1,bz).transformDirection(this.torso.matrixWorld).clone();let L=this.L;const gd=D.y<-.2?(P.y-gy)/-D.y:1e9;const cut=gd<L?gd:L;if(gd<L+2.4)wash=Math.max(wash,ss(L+2.4,L*.5,gd));
   u.uL.value=Math.max(.05,Math.min(L,cut+.03));u.uK.value=k;u.uH.value=.18+.82*strong;u.uD.value=day;u.uCut.value=ss(.015,.10,k);u.uBend.value.set(bx,bz);
   n.s.scale.setScalar((.20+.30*k)*(1+wob*.03));n.s.material.color.setRGB(.55+.45*strong,.62,.95-.45*strong).multiplyScalar((.08+.16*k)*lerp(1,.6,day));at.push([P,D,Math.min(L,cut)])});
  if(!on||!at.length){if(this.fan)this.fan.visible=false;this.wash=damp(this.wash,0,8,dt);return}
  // its light: between the two flames, blue when throttled back and orange at full power
  const mid=c.copy(at[0][0]).add(at[1][0]).multiplyScalar(.5).addScaledVector(at[0][1],Math.min(.42,at[0][2]*.45)),J=U.uJet.value,W=k*(1+wob*.07);if(!this.still||J.w<.05){J.set(mid.x,mid.y,mid.z,W);U.uJetX.value.copy(at[1][0]).sub(at[0][0]).multiplyScalar(.5);U.uJetC.value.setRGB(lerp(.42,1,strong),lerp(.60,.60,strong),lerp(1,.30,strong)).multiplyScalar(.55)}
  if(!this.still){HEAT.k=k;at.forEach(([P,D,L],i)=>{HEAT.p[i*2].copy(P);HEAT.p[i*2+1].copy(P).addScaledVector(D,L*1.5+.25)})}
  this.wash=damp(this.wash,wash*k,12,dt);if(!fx||!(dt>0))return;
  // vapor leaves the tip of the flame: thin, so the view down stays open
  const lc=C('#eef3f8',clamp(U.uSunCol.value.r*.27+.1,.13,1)),rnd=Math.random,X=s=>(rnd()-.5)*2*s;if(U.uNight.value>.2)lc.add(C(strong>.5?'#ff9a4a':'#6f9cff',.10*U.uNight.value));
  this.em+=dt*(16+44*thr+10*hover);while(this.em>1){this.em--;for(const [P,D,L] of at){const o=L*(.72+.3*rnd()),sp=8+9*thr,p=fx.add(P.x+D.x*o+X(.03),P.y+D.y*o,P.z+D.z*o+X(.03),D.x*sp+v.v.x*.75+X(.5),D.y*sp+v.v.y*.6,D.z*sp+v.v.z*.75+X(.5),.5+.3*rnd(),.14,1.0+.4*thr,lc,.055+.03*thr,4,-.8,2.4);p.f=gy}}
  if(G)this.ground(dt,G,gy,at,v,w,fx,scene,lit,k,strong)}
 // what the blast does to whatever is below
 ground(dt,G,gy,at,v,w,fx,scene,lit,k,strong){const s=this.wash;if(s<.02){if(this.fan)this.fan.visible=false;return}
  if(!this.fan){const g=new THREE.PlaneGeometry(4,4,10,10).rotateX(-Math.PI/2);this.fu={uDetail:U.uDetail,uTime:U.uTime,uK:{value:0},uH:{value:0},uW:{value:0},uLg:{value:1},uC:{value:new THREE.Vector4()}};this.fan=new THREE.Mesh(g,new THREE.ShaderMaterial({...ADD,uniforms:this.fu,vertexShader:FAN_V,fragmentShader:FAN_F,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,side:THREE.DoubleSide}));this.fan.renderOrder=4;scene.add(this.fan)}
  // land under the fan follows the slope; the kind of ground is looked up a few times a second
  const F=this.fan,f=this.fu,N=a.set(G.n.x,G.n.y,G.n.z),hit=at.map(([P,D])=>{const d=(P.y-gy)/Math.max(.2,-D.y);return [P.x+D.x*d,P.z+D.z*d]}),mx=(hit[0][0]+hit[1][0])/2,mz=(hit[0][1]+hit[1][1])/2,wet=!!G.water,flat=G.pad||G.runway||G.roof||G.road||G.tunnel;
  F.visible=true;F.position.set(mx,gy+(wet?.10+(w.sea&&!G.tunnel?w.sea.at(mx,mz):0):.045)-((mx-v.p.x)*N.x+(mz-v.p.z)*N.z)/Math.max(.4,N.y),mz);F.quaternion.setFromUnitVectors(b.set(0,1,0),N);f.uC.value.set(hit[0][0]-mx,hit[0][1]-mz,hit[1][0]-mx,hit[1][1]-mz);f.uK.value=s;f.uW.value=wet?1:0;f.uLg.value=lit;f.uH.value=ss(this.L*1.05,this.L*.45,at[0][0].y-gy)*(.35+.65*strong);
  if((this.gt=(this.gt||0)-dt)<0||!this.gk){this.gt=.25;const def=w.def;let col=[.72,.66,.54],kind='dust';if(wet)kind='spray';else if(flat){kind='haze';col=[.80,.80,.78]}else if(def.color){try{col=def.color(gy,w.hf.slope(v.p.x,v.p.z),v.p.x,v.p.z,0).slice(0,3)}catch{}const [r,g1,bl]=col;kind=U.uSnow.value>.5&&bl>.62?'snow':g1>r*1.03?'grass':'dust'}this.gk=kind;this.gc=col}
  const K=this.gk,rnd=Math.random,out=(sp,up,life,s0,s1,col,al,kind,grav,drag)=>{const h=hit[rnd()<.5?0:1],q=rnd()*TAU,x=Math.cos(q),z=Math.sin(q),r=.25+rnd()*.35,o=sp*(.65+.7*rnd()),p=fx.add(h[0]+x*r,gy+.08,h[1]+z*r,x*o,up*(.5+rnd()),z*o,life*(.75+.5*rnd()),s0,s1,col,al,kind,grav,drag);p.f=gy;return p};
  const n=dt*s;const every=(rate,fn)=>{let e=n*rate+rnd();while(e>=1){e--;fn()}};
  const tint=(m,k2=1)=>new THREE.Color(lerp(this.gc[0],1,m),lerp(this.gc[1],1,m),lerp(this.gc[2],1,m)).multiplyScalar(lit*k2);
  if(K==='haze')every(34,()=>out(8,.5,.8,.35,1.9,tint(.55),.10*s,4,-.3,2.6));
  if(K==='dust'){every(46,()=>out(8.5,.8,1.15,.35,2.4,tint(.05,.66),.34*s,4,-.2,2.5));every(26,()=>out(7,3.2,.55,.035,.03,tint(.05,.8),.9,2,9,.6))}
  if(K==='snow'){every(58,()=>out(8,1.5,1.3,.35,2.5,C('#b4c4dc',lit*.9),.42*s,4,.4,2.3));every(40,()=>out(6,3.4,.9,.04,.03,C('#ffffff',lit*1.1),.9,2,5,1.2))}
  if(K==='grass'){every(18,()=>out(7.5,.5,.8,.3,1.7,tint(.45),.06*s,4,-.2,2.6));every(24,()=>out(5.5,3.6,.9,.055,.045,C(rnd()<.6?'#6f8f35':rnd()<.5?'#a09a4a':'#4d6b2a',lit),1,2,6.5,1.1))}
  if(K==='spray'){every(48,()=>out(8,1.2,.9,.3,2.1,C('#ffffff',lit),.20*s,4,.6,2.4));every(80,()=>out(6.5,4.2,.6,.05,.035,C('#f4fbff',lit*1.1),.85,2,11,.5))}}
 dispose(){this.fan?.parent?.remove(this.fan);this.fan?.geometry.dispose();this.fan?.material.dispose();HEAT.k=0;U.uJet.value.w=0}
}
let hal=null;function halo(){if(hal)return hal;const n=64,d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot(x-31.5,y-31.5)/32,f=Math.pow(clamp(1-r),2.4)*255,i=(y*n+x)*4;d[i]=d[i+1]=d[i+2]=d[i+3]=f}hal=new THREE.DataTexture(d,n,n);hal.magFilter=THREE.LinearFilter;hal.needsUpdate=true;return hal}
