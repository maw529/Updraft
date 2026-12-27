// The stunt plane: a small vintage biplane. Unlike the other rides it can point anywhere, so it keeps its nose and its roof
// as two directions instead of angles. The stick banks and pitches her like an ordinary aeroplane; with the roll button held,
// sideways means roll and nothing pulls her level.
import {clamp,lerp,damp,ss,D2R,TAU,hyp} from './util.js';
import {Base} from './vehicles.js';
const G=9.81,dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z,X=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const unit=a=>{const l=Math.hypot(a.x,a.y,a.z)||1;a.x/=l;a.y/=l;a.z/=l;return a};
// turn a about the unit axis k
const spin=(a,k,t)=>{const c=Math.cos(t),s=Math.sin(t),q=dot(k,a)*(1-c),x=X(k,a);a.x=a.x*c+x.x*s+k.x*q;a.y=a.y*c+x.y*s+k.y*q;a.z=a.z*c+x.z*s+k.z*q;return a};
const UP={x:0,y:1,z:0};
export class Stunt extends Base{
 constructor(w,o){super(w,o);this.kind='stunt';this.off=1.3;this.thr=o.air?.85:0;this.va=o.air?(o.spd||48):0;this.gam=0;this.rpm=1;this.sink=0;this.inf=true;this.dR=this.dP=0;this.free=false;this.camH=this.h;this.ovr=0;this.boost=0;this.draft=0;if(!o.air){this.grounded=true;this.started=true}this.aim(this.h,0);this.v={x:this.f.x*this.va,y:0,z:this.f.z*this.va}}
 // point the nose along a heading, wings level
 aim(h,p){const c=Math.cos(p);this.f={x:Math.sin(h)*c,y:Math.sin(p),z:-Math.cos(h)*c};this.u={x:-Math.sin(h)*Math.sin(p),y:c,z:Math.cos(h)*Math.sin(p)};this.read()}
 // take the attitude from heading, pitch and bank
 level(){const b=this.bank;this.aim(this.h,this.pitch);spin(this.u,this.f,b);this.read();this.camH=this.h}
 // put back in the air after a knock
 place(p,h,spd=48){this.p={x:p.x,y:p.y,z:p.z};this.h=h;this.crashed=this.grounded=false;this.spin=0;this.wet=false;this.sx=this.sy=0;this.va=spd;this.thr=.85;this.sink=0;this.aim(h,0);this.camH=h;this.ovr=0;this.v={x:this.f.x*spd,y:0,z:this.f.z*spd}}
 // heading, pitch and bank, the way the picture, the dials and the recorder want them
 read(){const f=this.f,u=this.u;this.pitch=Math.asin(clamp(f.y,-1,1));if(hyp(f.x,f.z)>.06)this.h=Math.atan2(f.x,-f.z);const r0={x:Math.cos(this.h),y:0,z:Math.sin(this.h)},u0=X(r0,f);this.bank=Math.atan2(dot(u,r0),dot(u,u0));this.gam=this.pitch}
 step(dt,i){this.t+=dt;this.smooth(i,dt,9);const W=this.pilot.w||1;
  if(i.a)this.thr=Math.min(1,this.thr+dt*.9);if(i.b)this.thr=Math.max(0,this.thr-dt*.9);
  const V=Math.max(this.va,.1),T=this.thr*13.4/Math.pow(W,.35);this.dR=this.dP=0;
  if(this.grounded)return this.roll(dt,i,V,T);
  const f=this.f,u=this.u,r=X(f,u),grip=ss(9,26,V),up=u.y,sx=this.sx,sy=this.sy;this.free=!!i.z;
  // nose up and down: gentler pushing than pulling, as in the real thing
  const pull=-sy,agl=this.p.y-this.off-this.ground().y,rate=pull*(pull>0?1.42:.95);let q=rate*grip,p,lift=0;
  if(this.free)p=sx*3.5*grip;
  else{const P=this.pitch,B=this.bank,right=ss(0,.12,up),steep=ss(.95,1.25,Math.abs(P));
   // bank with the stick, and come level when it is let go; a loop under way is left alone
   const keep=1-Math.max(steep,1-right)*ss(.25,.6,Math.abs(sy)),want=sx*74*D2R*lerp(.45,1,ss(0,9,agl));let e=want-B;if(e>Math.PI)e-=TAU;if(e<-Math.PI)e+=TAU;p=clamp(e*3.4,-2.6,2.6)*grip*keep+sx*(1-keep)*1.6;
   // part of the stick holds a climb or a dive; all of it, pulled, carries on over the top. Pushing stops at a steep dive
   const hold=clamp((pull*(pull>0?1.05*(1-.62*Math.abs(Math.sin(B))):1.12)-P)*2.3,-1.1,1.25),side=ss(.25,.55,Math.abs(sx)),full=pull>0?ss(.72,.92,pull)*(1-side):0,own=lerp(1,full,right*(1-steep*full));
   // that part works up and down whatever the bank, so a steep turn can still climb or descend
   q=rate*own*grip;lift=hold*(1-own)*grip}
  // a tired wing drops its nose
  const lack=1-ss(13,24,V);if(lack>0)q-=lack*1.4*Math.max(0,this.pitch+.5)*(up>0?1:-1);
  spin(u,f,p*dt);spin(f,r,q*dt);spin(u,r,q*dt);if(lift){const h={x:Math.cos(this.h),y:0,z:Math.sin(this.h)};spin(f,h,lift*dt);spin(u,h,lift*dt)}this.dR=p*dt;this.dP=(q+lift)*dt;
  // banked wings turn her, more so the steeper they are; not while rolling freely
  if(!this.free&&up>.12){const pull=-sy,w=G*Math.tan(clamp(this.bank,-1.28,1.28))/Math.max(V,22)*1.25*(1+.45*Math.max(0,pull))*clamp(Math.cos(this.pitch)*1.2);spin(f,UP,-w*dt);spin(u,UP,-w*dt)}
  unit(f);const d=dot(u,f);u.x-=f.x*d;u.y-=f.y*d;u.z-=f.z*d;unit(u);this.read();
  // the camera keeps looking the way she went in while she is over on her back, unless she stays there
  this.ovr=this.u.y>.15?0:Math.abs(q)>.5?Math.min(this.ovr+dt*.15,1):this.ovr+dt;if(this.u.y>.15&&Math.abs(this.pitch)<1.15||this.ovr>1.4)this.camH=this.h;
  const drag=(.0031*(1-.3*this.draft)*V*V+.7)*(1)+.9*Math.abs(q)*(V/50)+(i.b&&this.thr<=.02?3:0);
  this.va=clamp(V+(T+this.boost-drag-8.2*f.y)*dt,3,104);this.sink=damp(this.sink,-lack*11,1.8,dt);
  const wd=this.w.wind(this.p.x,this.p.y,this.p.z),k=.32/W;this.v.x=f.x*this.va+wd.x*k;this.v.y=f.y*this.va+this.sink+wd.y*.25;this.v.z=f.z*this.va+wd.z*k;
  this.p.x+=this.v.x*dt;this.p.y+=this.v.y*dt;this.p.z+=this.v.z*dt;
  const s=this.w.hit(this.p.x,this.p.y,this.p.z,1.15);if(s&&s.ny<.5){this.crash('wall',V);return}
  const g=this.ground();if(this.p.y-this.off<=g.y){const vn=-(this.v.x*g.n.x+this.v.y*g.n.y+this.v.z*g.n.z);this.p.y=g.y+this.off;if(g.water){this.crash('water',V);return}if(vn>8*this.soft||g.n.y<.8||this.u.y<(this.lean>1?.6:.78)){this.crash('hard',vn);return}this.aim(this.h,0);this.sink=0;this.touch(g.runway?'runway':'ground',vn);if(vn>3)this.emit('bump',{s:vn})}
 }
 roll(dt,i,V,T){this.camH=this.h;this.ovr=0;const br=i.b&&this.thr<.02;this.va=Math.max(0,this.va+(T-.0032*V*V-.8*(V>.2?1:0)-(br?8:0))*dt);this.h+=this.sx*clamp(V/4)*clamp(26/(V+6),.25,1)*dt;
  const x=Math.sin(this.h),z=-Math.cos(this.h);this.v={x:x*this.va,y:0,z:z*this.va};this.p.x+=x*this.va*dt;this.p.z+=z*this.va*dt;const g=this.ground();if(g.water){this.crash('water',V);return}
  const dy=g.y+this.off-this.p.y;if(dy<-.8){this.grounded=false;this.aim(this.h,0);return}if(dy>1.6*Math.max(1,V*dt*4)){this.crash('wall',V);return}this.p.y=g.y+this.off;
  // sits on her tail wheel until the tail lifts
  this.bank=damp(this.bank,0,6,dt);this.pitch=damp(this.pitch,-Math.asin(clamp(x*g.n.x+z*g.n.z,-1,1))+.17*(1-ss(9,19,V)),5,dt);
  if(V>22&&this.sy<-.15||V>36){this.grounded=false;this.p.y+=.1;this.sink=0;this.aim(this.h,.06);this.emit('takeoff');return}
  const s=this.w.hit(this.p.x,this.p.y+.4,this.p.z,.9);if(s&&s.ny<.5){if(V>6)this.crash('wall',V);else{this.p.x+=s.nx*s.d;this.p.z+=s.nz*s.d;this.va=0}}}
}
