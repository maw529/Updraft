// Flight models. Pure simulation: no rendering. World supplies ground(), wind(), solids.
import {clamp,lerp,damp,ss,wrapPi,D2R,TAU,hyp} from './util.js';
const G=9.81;
const V3=(x=0,y=0,z=0)=>({x,y,z});
export class Base{
 constructor(w,o){this.w=w;this.pilot=o.pilot||{w:1,st:[3,3,3]};this.p=V3(...o.p);this.v=V3();this.h=(o.hdg||0)*D2R;this.pitch=0;this.bank=0;this.t=0;this.grounded=false;this.crashed=false;this.ev=[];this.fuel=1;this.fuelCap=o.fuel||1;this.air=0;this.mode='';this.sx=0;this.sy=0;this.impact=0;this.soft=this.lean=this.burn=1}
 emit(t,d={}){this.ev.push({t,...d})}
 get speed(){return Math.hypot(this.v.x,this.v.y,this.v.z)}
 get alt(){return this.p.y-this.off}
 ground(){return this.w.ground(this.p.x,this.p.z,this.p.y-this.off)}
 fwd(){const c=Math.cos(this.pitch);return V3(Math.sin(this.h)*c,Math.sin(this.pitch),-Math.cos(this.h)*c)}
 solids(r,bounce=.3){const h=this.w.hit(this.p.x,this.p.y,this.p.z,r);if(h){this.p.x+=h.nx*h.d;this.p.y+=h.ny*h.d;this.p.z+=h.nz*h.d;const vn=this.v.x*h.nx+this.v.y*h.ny+this.v.z*h.nz;if(vn<0){this.v.x-=h.nx*vn*(1+bounce);this.v.y-=h.ny*vn*(1+bounce);this.v.z-=h.nz*vn*(1+bounce);return {...h,vn:-vn}}}return null}
 touch(kind,impact){this.grounded=true;this.impact=impact;this.emit('land',{impact,surf:kind})}
 crash(why,s=0){if(this.crashed)return;this.crashed=true;this.emit('crash',{why,s})}
 smooth(i,dt,k=9){this.sx=damp(this.sx,i.x,k,dt);this.sy=damp(this.sy,i.y,k,dt)}
}
export class Glider extends Base{
 constructor(w,o){super(w,o);this.kind='glider';this.off=1.62;this.va=o.spd??15;this.gam=-.08;const f=this.fwd();this.v=V3(f.x*this.va,-1,f.z*this.va);this.flare=0;this.vario=0;
  const W=this.pilot.w||1;this.V0=13.6*Math.sqrt(W);this.sinkK=1.0;this.rollK=1.25/Math.pow(W,.8)}
 step(dt,i){if(this.grounded){this.rest(dt);return}this.smooth(i,dt);this.t+=dt;
  const V0=this.V0,v=Math.max(this.va,2);this.flare=damp(this.flare,i.a?1:0,5,dt);
  const tb=this.sx*50*D2R;this.bank=damp(this.bank,tb,2.6*this.rollK,dt);
  const stall=ss(8.6,5.8,v);
  // stick up = nose down (sy>0)
  const load=1/Math.max(.55,Math.cos(this.bank));
  let trim=-this.sy;const want=trim>0?trim*30*D2R:trim*32*D2R;const aoa=clamp(.075*(V0/v)*(V0/v),.02,.5);
  let gT=want-.108-.052*(load*load-1)*(1-Math.max(0,trim)*.7)+this.flare*.12;if(trim<.35)gT-=clamp((V0*.86-v)*.03,0,.3);if(v<9)gT-=ss(9,6,v)*.6;
  this.gam=damp(this.gam,gT,1.75,dt); this.gam-=stall*dt*1.4;
  const drag=G*(.052*(v/V0)*(v/V0)+.050*(V0/v)*(V0/v)*load*load)+this.flare*(1.2+v*v*.012);
  this.va=Math.max(3,v+(-G*Math.sin(this.gam)-drag)*dt);
  this.h+=G*Math.tan(this.bank)/Math.max(v,7)*dt*.92;
  this.pitch=damp(this.pitch,this.gam+aoa*.8+this.flare*.22-stall*.3,5,dt);
  const W=this.w.wind(this.p.x,this.p.y,this.p.z);const k=1.12-.12*(this.pilot.w||1);
  const cg=Math.cos(this.gam);this.v.x=Math.sin(this.h)*cg*this.va+W.x*k;this.v.z=-Math.cos(this.h)*cg*this.va+W.z*k;this.v.y=Math.sin(this.gam)*this.va+W.y/(.6+.4*(this.pilot.w||1));this.up=W.y;
  this.p.x+=this.v.x*dt;this.p.y+=this.v.y*dt;this.p.z+=this.v.z*dt;this.vario=damp(this.vario,this.v.y,4,dt);
  if(stall>.4&&!this._st){this._st=1;this.emit('stall')}if(stall<.1)this._st=0;
  const s=this.w.hit(this.p.x,this.p.y,this.p.z,1.1);if(s&&s.ny<.5){this.crash('wall',this.va);return}
  const g=this.ground();if(this.p.y-this.off<=g.y){this.p.y=g.y+this.off;const slopeV=-(this.v.x*g.n.x+this.v.y*g.n.y+this.v.z*g.n.z);if(g.water){this.crash('water',this.va);return}if(slopeV>7.5*this.soft||(this.va>25&&slopeV>4*this.soft)||Math.abs(this.bank)>.95*this.lean){this.crash('hard',slopeV);return}this.touch('ground',slopeV)}
 }
 rest(dt){const k=Math.exp(-2.6*dt);this.v.x*=k;this.v.z*=k;this.v.y=0;this.va*=k;this.p.x+=this.v.x*dt;this.p.z+=this.v.z*dt;const g=this.ground();this.p.y=g.y+this.off;this.bank=damp(this.bank,0,4,dt);this.pitch=damp(this.pitch,.06,4,dt)}
}
export class Belt extends Base{
 constructor(w,o){super(w,o);this.kind='belt';this.off=.92;this.tilt=0;this.thr=0;this.grounded=false;this.hover=0;this.hp=0;this.inf=o.inf;this.yr=0}
 step(dt,i){this.t+=dt;this.smooth(i,dt,10);const W=this.pilot.w||1;
  const g=this.ground();this.agl=this.p.y-this.off-g.y;
  this.yr=damp(this.yr,this.sx*(1.75+.12*(this.pilot.st?.[2]||3)),7,dt);this.h+=this.yr*dt;
  const tT=this.sy>0?this.sy*46*D2R:this.sy*34*D2R;this.tilt=damp(this.tilt,this.grounded?0:tT,4.2,dt);this.bank=damp(this.bank,this.sx*clamp(hyp(this.v.x,this.v.z)/18)*.42,4,dt);this.pitch=-this.tilt;
  const has=this.fuel>0||this.inf;let T=0;if(has){if(i.a)T=16.2;else if(i.b)T=9.4;if(i.a&&i.b)T=17.4}
  // either jet wins over the hover: it breaks it at once, and the hover comes back when the jet is let go
  const jet=i.a||i.b,hov=has&&i.z&&!jet;this.hover=damp(this.hover,hov?1:0,jet?16:8,dt);
  this.thr=damp(this.thr,T,12,dt);const g0=7.6; // softened gravity for that floaty feel
  const th=this.thr/Math.pow(W,.75);const ux=Math.sin(this.h)*Math.sin(this.tilt),uz=-Math.cos(this.h)*Math.sin(this.tilt),uy=Math.cos(this.tilt);
  const side=Math.sin(this.bank)*.55;let ax=(ux+Math.cos(this.h)*side)*th*1.12,az=(uz+Math.sin(this.h)*side)*th*1.12,ay=uy*th-g0;
  const wd=this.w.wind(this.p.x,this.p.y,this.p.z);const wk=.55/W;const rx=this.v.x-wd.x*wk,ry=this.v.y-wd.y*.5,rz=this.v.z-wd.z*wk;const sp=Math.hypot(rx,ry,rz);const cd=.0105*sp+.055;ax-=rx*cd;ay-=ry*cd;az-=rz*cd;
  if(this.hover>.02){const h=this.hover;ax+=(-this.v.x*2.3-ax)*h*.8;az+=(-this.v.z*2.3-az)*h*.8;ay+=(clamp(-this.v.y*2.6,-9,15)-ay)*h}
  this.v.x+=ax*dt;this.v.y+=ay*dt;this.v.z+=az*dt;
  if(!this.inf){const u=(this.thr/16.2)*(1/95)*(i.a?1.15:.8)+this.hover*(1/120);this.fuel=Math.max(0,this.fuel-u*this.burn*dt/this.fuelCap);if(this.fuel===0&&!this._e){this._e=1;this.emit('empty')}if(this.fuel>0)this._e=0}
  this.p.x+=this.v.x*dt;this.p.y+=this.v.y*dt;this.p.z+=this.v.z*dt;
  const s=this.solids(.55,.35);if(s&&s.ny<.5&&s.vn>2){this.emit('bump',{s:s.vn});if(s.vn>19*this.soft)this.crash('wall',s.vn)}
  const g2=this.ground();if(this.p.y-this.off<=g2.y+.02){const vn=-(this.v.x*g2.n.x+this.v.y*g2.n.y+this.v.z*g2.n.z);if(g2.water&&!this.w.inTunnel?.(this.p)){this.p.y=g2.y+this.off;this.crash('water',vn);return}
   this.p.y=Math.max(this.p.y,g2.y+this.off);
   if(!this.grounded){if(vn>13.5*this.soft){this.crash('hard',vn);return}if(g2.n.y>.6){this.grounded=true;this.impact=vn;this.emit('land',{impact:vn,surf:g2.pad?'pad':'ground',pad:g2.pad})}}
   if(this.v.y<0)this.v.y=0;if(g2.n.y<.72){this.v.x+=g2.n.x*7*dt;this.v.z+=g2.n.z*7*dt}
   const k=Math.exp(-5*dt);this.v.x*=k;this.v.z*=k;
   if(this.grounded&&!i.a&&!i.b){const f=this.sy*3.4;this.v.x+=Math.sin(this.h)*f*dt*5;this.v.z-=Math.cos(this.h)*f*dt*5;this.walk=f}
  }else if(this.p.y-this.off>g2.y+.25){if(this.grounded)this.emit('lift');this.grounded=false}
 }
}
export class Gyro extends Base{
 constructor(w,o){super(w,o);this.kind='gyro';this.off=1.05;this.thr=o.air?.62:0;this.va=o.air?(o.spd||34):0;this.gam=0;this.rpm=o.air?1:.25;this.vyy=0;this.cool=0;if(!o.air){this.grounded=true;this.started=true}const f=this.fwd();this.v=V3(f.x*this.va,0,f.z*this.va);this.boost=0;this.inf=o.inf;this.slip=0}
 step(dt,i){this.t+=dt;this.smooth(i,dt,8);this.cool-=dt;const W=this.pilot.w||1;
  if(i.a)this.thr=Math.min(1,this.thr+dt*.75);if(i.b)this.thr=Math.max(0,this.thr-dt*.75);
  if(this.fuel<=0&&!this.inf)this.thr=Math.min(this.thr,0);if(!this.inf)this.fuel=Math.max(0,this.fuel-this.thr*this.burn*dt/300/this.fuelCap);
  this.rpm=damp(this.rpm,.35+.65*clamp(this.va/16),.9,dt);
  const V=Math.max(this.va,.1);const T=this.thr*11.5/Math.pow(W,.4);
  if(this.grounded){this.gam=0;const brake=i.b&&this.thr<.02?7:0;const dr=.0032*V*V+.9*(V>.2?1:0)+brake;this.va=Math.max(0,this.va+(T-dr)*dt);
   this.h+=this.sx*clamp(V/5)*clamp(26/(V+6),.25,1)*.95*dt;this.bank=damp(this.bank,0,6,dt);
   const f=V3(Math.sin(this.h),0,-Math.cos(this.h));this.v=V3(f.x*this.va,0,f.z*this.va);this.p.x+=f.x*this.va*dt;this.p.z+=f.z*this.va*dt;const g=this.ground();
   if(g.water){this.crash('water',V);return}const dy=g.y+this.off-this.p.y;if(dy<-.8){this.grounded=false;return}if(dy>1.6*Math.max(1,V*dt*4)){this.crash('wall',V);return}this.p.y=g.y+this.off;
   const fs=Math.asin(clamp(f.x*g.n.x+f.z*g.n.z,-1,1));this.pitch=damp(this.pitch,-fs+(this.sy<0?-this.sy*.12*clamp(V/12):0),6,dt);
   if(V>17&&this.sy<-.15||V>27){this.grounded=false;this.gam=.05;this.p.y+=.1;this.emit('takeoff')}
   const s=this.w.hit(this.p.x,this.p.y+.4,this.p.z,.9);if(s&&s.ny<.5){if(V>5)this.crash('wall',V);else{this.p.x+=s.nx*s.d;this.p.z+=s.nz*s.d;this.va=0}}
   return}
  const lift=ss(6,19,V);const tb=this.sx*(58)*D2R;this.bank=damp(this.bank,tb,3.1,dt);
  const want=(-this.sy)*(this.sy<0?33:42)*D2R;this.gam=damp(this.gam,want*lerp(.25,1,lift),2.5,dt);
  const drag=.00315*V*V+1.15*(1+.9*Math.abs(Math.sin(this.bank)))+(i.b&&this.thr<=.02?1.6:0);
  this.va=Math.max(2,V+(T-drag-8.6*Math.sin(this.gam))*dt);
  this.h+=G*Math.tan(this.bank)/Math.max(V,14)*dt*1.18;
  const sink=(1-lift)*8.5;this.vyy=damp(this.vyy,-sink,1.6,dt);
  this.pitch=damp(this.pitch,this.gam+(1-lift)*.16,7,dt);
  const wd=this.w.wind(this.p.x,this.p.y,this.p.z),k=.5/W;const cg=Math.cos(this.gam);
  this.v.x=Math.sin(this.h)*cg*this.va+wd.x*k;this.v.z=-Math.cos(this.h)*cg*this.va+wd.z*k;this.v.y=Math.sin(this.gam)*this.va+this.vyy+wd.y*.35;
  this.p.x+=this.v.x*dt;this.p.y+=this.v.y*dt;this.p.z+=this.v.z*dt;
  const s=this.w.hit(this.p.x,this.p.y,this.p.z,1.1);if(s&&s.ny<.5){this.crash('wall',V);return}
  const g=this.ground();if(this.p.y-this.off<=g.y){const vn=-(this.v.x*g.n.x+this.v.y*g.n.y+this.v.z*g.n.z);this.p.y=g.y+this.off;if(g.water){this.crash('water',V);return}if(vn>8.5*this.soft||g.n.y<.8||Math.abs(this.bank)>.75*this.lean){this.crash('hard',vn);return}this.vyy=0;this.touch(g.runway?'runway':'ground',vn);if(vn>3){this.emit('bump',{s:vn})}}
 }
}
// The seaplane: flies like a small, willing aeroplane and treats open water as one long runway. Skimming fills its tank.
export class Plane extends Base{
 constructor(w,o){super(w,o);this.kind='plane';this.off=1.6;this.thr=o.air?.7:0;this.va=o.air?(o.spd||38):0;this.gam=0;this.rpm=1;this.vyy=0;this.tank=o.tank||0;this.wet=false;if(!o.air){this.grounded=true;this.started=true}const f=this.fwd();this.v=V3(f.x*this.va,0,f.z*this.va);this.inf=o.inf}
 step(dt,i){this.t+=dt;this.smooth(i,dt,7);const W=this.pilot.w||1;
  if(i.a)this.thr=Math.min(1,this.thr+dt*.8);if(i.b)this.thr=Math.max(0,this.thr-dt*.8);
  if(this.fuel<=0&&!this.inf)this.thr=0;if(!this.inf)this.fuel=Math.max(0,this.fuel-this.thr*this.burn*dt/360/this.fuelCap);
  const V=Math.max(this.va,.1),T=this.thr*10.8/Math.pow(W,.4);
  if(this.grounded){this.gam=0;const g0=this.ground(),wet=this.wet=!!g0.water,br=i.b&&this.thr<.02;
   // floats push a wave until they climb onto it, then run light
   const dr=wet?(V<8?.075*V*V+.2*V:lerp(6.4,2.1,ss(8,15,V))+.0032*V*V)+(br?2.4:0):.0032*V*V+.9*(V>.2?1:0)+(br?7:0);
   this.va=Math.max(0,this.va+(T-dr)*dt);if(wet&&V>12)this.fill(dt,V);
   this.h+=this.sx*clamp(V/3.5)*clamp(24/(V+6),.25,1)*(wet?.85:.95)*dt;this.bank=damp(this.bank,wet?this.sx*.05*clamp(V/10):0,4,dt);
   const f=V3(Math.sin(this.h),0,-Math.cos(this.h));this.v=V3(f.x*this.va,0,f.z*this.va);this.p.x+=f.x*this.va*dt;this.p.z+=f.z*this.va*dt;const g=this.ground();
   const dy=g.y+this.off-this.p.y;if(dy<-.8){this.grounded=false;return}if(dy>1.6*Math.max(1,V*dt*4)){this.crash('wall',V);return}this.p.y=g.y+this.off;
   const fs=Math.asin(clamp(f.x*g.n.x+f.z*g.n.z,-1,1));this.pitch=damp(this.pitch,-fs+(this.sy<0?-this.sy*.11*clamp(V/12):0)+(wet?.1*ss(2,7,V)*(1-ss(10,17,V)):0),5,dt);
   if(V>19&&this.sy<-.15||V>38&&this.sy<.15){this.grounded=false;this.gam=.05;this.p.y+=.1;this.emit('takeoff')}
   const s=this.w.hit(this.p.x,this.p.y+.4,this.p.z,.9);if(s&&s.ny<.5){if(V>6)this.crash('wall',V);else{this.p.x+=s.nx*s.d;this.p.z+=s.nz*s.d;this.va=0}}
   return}
  this.wet=false;const lift=ss(8,20,V);{const g=this.ground(),a=this.p.y-this.off-g.y;this.bank=damp(this.bank,this.sx*54*D2R*lerp(.42,1,ss(0,9,a)),2.8+2*ss(6,0,a),dt)}
  const want=(-this.sy)*(this.sy<0?31:40)*D2R;this.gam=damp(this.gam,want*lerp(.25,1,lift),2.3,dt);
  const drag=.0028*V*V+.95*(1+.8*Math.abs(Math.sin(this.bank)))+(i.b&&this.thr<=.02?1.7:0);
  this.va=Math.max(2,V+(T-drag-8.8*Math.sin(this.gam))*dt);
  this.h+=G*Math.tan(this.bank)/Math.max(V,15)*dt*1.15;
  this.vyy=damp(this.vyy,-(1-lift)*8,1.6,dt);this.pitch=damp(this.pitch,this.gam+(1-lift)*.15,6.5,dt);
  const wd=this.w.wind(this.p.x,this.p.y,this.p.z),k=.5/W,cg=Math.cos(this.gam);
  this.v.x=Math.sin(this.h)*cg*this.va+wd.x*k;this.v.z=-Math.cos(this.h)*cg*this.va+wd.z*k;this.v.y=Math.sin(this.gam)*this.va+this.vyy+wd.y*.35;
  this.p.x+=this.v.x*dt;this.p.y+=this.v.y*dt;this.p.z+=this.v.z*dt;
  const s=this.w.hit(this.p.x,this.p.y,this.p.z,1.2);if(s&&s.ny<.5){this.crash('wall',V);return}
  const g=this.ground();if(this.p.y-this.off<=g.y){const vn=-(this.v.x*g.n.x+this.v.y*g.n.y+this.v.z*g.n.z);this.p.y=g.y+this.off;if(vn>8*this.soft||g.n.y<.8||Math.abs(this.bank)>.72*this.lean){this.crash(g.water?'dug':'hard',vn);return}this.vyy=0;this.wet=!!g.water;this.touch(g.water?'water':g.runway?'runway':'ground',vn);if(vn>3.2)this.emit('bump',{s:vn})}
 }
 fill(dt,V){const a=this.tank;this.tank=Math.min(1,a+dt*clamp(V/20,.6,1.2)/2.4);if(a<1&&this.tank>=1)this.emit('full')}
}
export class Bird extends Base{
 constructor(w,o){super(w,o);this.kind='bird';this.off=.95;this.va=o.spd??14;this.gam=0;this.flap=0;this.phase=0;this.vyy=0;this.cd=0;this.grounded=false}
 step(dt,i){this.t+=dt;this.smooth(i,dt,8);this.cd-=dt;const wd=this.w.wind(this.p.x,this.p.y,this.p.z);
  this.flap=damp(this.flap,i.a?1:0,8,dt);this.phase+=dt*(i.a?9.5:0);
  if(this.grounded){this.h+=this.sx*2.4*dt;const f=Math.max(0,this.sy)*4.2-Math.max(0,-this.sy)*2;this.v.x=damp(this.v.x,Math.sin(this.h)*f,8,dt);this.v.z=damp(this.v.z,-Math.cos(this.h)*f,8,dt);this.walk=f;this.pitch=damp(this.pitch,0,8,dt);this.bank=damp(this.bank,0,8,dt);
   this.p.x+=this.v.x*dt;this.p.z+=this.v.z*dt;this.solids(.5,0);const g=this.ground();if(g.y+this.off<this.p.y-1.5){this.grounded=false;this.va=8;this.vyy=0}else this.p.y=g.y+this.off;if(i.aP){this.grounded=false;this.vyy=7.5;this.va=Math.max(9,f*2);this.gam=.2;this.p.y+=.2;this.emit('lift')}return}
  const v=Math.max(this.va,2);this.bank=damp(this.bank,this.sx*56*D2R,3.4,dt);const lift=ss(4,10,v);
  this.gam=damp(this.gam,-this.sy*(this.sy>0?62:36)*D2R,2.4,dt);const drag=.0075*v*v+.35+(i.b?v*.9:0);
  this.va=clamp(v+(-G*.8*Math.sin(this.gam)-drag+this.flap*3.4)*dt,2.5,58);
  this.h+=G*Math.tan(this.bank)/Math.max(v,9)*dt*1.15;this.vyy=damp(this.vyy,-1.1-(1-lift)*4.5+this.flap*6.2+(i.b?-1.2:0),2.4,dt);
  this.pitch=damp(this.pitch,this.gam+(i.b?.5:0)+(1-lift)*.35,6,dt);const cg=Math.cos(this.gam);
  this.v.x=Math.sin(this.h)*cg*this.va+wd.x*.4;this.v.z=-Math.cos(this.h)*cg*this.va+wd.z*.4;this.v.y=Math.sin(this.gam)*this.va+this.vyy+wd.y;
  this.p.x+=this.v.x*dt;this.p.y+=this.v.y*dt;this.p.z+=this.v.z*dt;
  const s=this.solids(.6,.2);if(s&&s.ny<.5){this.va*=.5;this.h+=Math.PI*.35*Math.sign(Math.sin(this.h)*s.nz+Math.cos(this.h)*s.nx||1);this.emit('bump',{s:s.vn})}
  const g=this.ground();if(this.p.y-this.off<=g.y){this.p.y=g.y+this.off;if(g.water){this.gam=.25;this.vyy=5;this.va=Math.max(this.va*.8,10);this.emit('splash')}else if(this.va<19||i.b){this.touch('ground',-this.v.y)}else{this.gam=Math.max(this.gam,.12);this.vyy=2.5;this.va*=.94;this.emit('bump',{s:4})}}
 }
}
export class Diver extends Base{ // skydiving
 constructor(w,o){super(w,o);this.kind='diver';this.off=.95;this.phaseN='free';this.v=V3(0,-18,0);this.chute=0;this.openAlt=o.openAlt||420;this.minOpen=o.minOpen||900}
 step(dt,i){this.t+=dt;this.smooth(i,dt,8);if(this.grounded)return;const wd=this.w.wind(this.p.x,this.p.y,this.p.z);
  if(this.phaseN==='free'){const f=i.a?1:0;this.flare=damp(this.flare||0,f,5,dt);const vt=lerp(56,41,this.flare);this.v.y=damp(this.v.y,-vt,.9,dt);const M=15.5;
   this.v.x=damp(this.v.x,this.sx*M,2.1,dt);this.v.z=damp(this.v.z,-this.sy*M,2.1,dt);this.pitch=damp(this.pitch,-this.sy*.5,5,dt);this.bank=damp(this.bank,this.sx*.5,5,dt);this.h=damp(this.h,0,3,dt);
   const g=this.ground();if(i.bP&&this.p.y-g.y<this.minOpen){this.phaseN='chute';this.emit('chute')}if(this.p.y-this.off<=g.y){this.crash('hard',60);return}
   if(this.p.y-g.y<230&&this.p.y<1e4){this.phaseN='chute';this.emit('chute',{auto:true})}}
  else{this.chute=damp(this.chute,1,1.6,dt);const fl=i.a?1:0;this.flare=damp(this.flare,fl,4,dt);const sink=lerp(6.2,2.6,this.flare),fw=lerp(11,5.5,this.flare)*(1+this.sy*.25);this.yr=damp(this.yr||0,this.sx*1.25,3,dt);this.h+=this.yr*dt;this.bank=damp(this.bank,this.sx*.42,3,dt);this.pitch=damp(this.pitch,0,3,dt);
   this.stam=this.stam??1;if(fl)this.stam=Math.max(0,this.stam-dt/4);else this.stam=Math.min(1,this.stam+dt/8);const sk=this.stam>0?sink:7.5;
   this.v.y=damp(this.v.y,-sk+wd.y*.6,1.7,dt);this.v.x=damp(this.v.x,Math.sin(this.h)*fw+wd.x*.8,1.5,dt);this.v.z=damp(this.v.z,-Math.cos(this.h)*fw+wd.z*.8,1.5,dt)}
  this.p.x+=this.v.x*dt;this.p.y+=this.v.y*dt;this.p.z+=this.v.z*dt;const g=this.ground();if(this.p.y-this.off<=g.y){this.p.y=g.y+this.off;const vn=-this.v.y;if(g.water){this.crash('water',vn);return}if(vn>16*this.soft){this.crash('hard',vn);return}this.touch('ground',vn);this.v=V3()}
 }
}
export class Hopper extends Base{ // spring boots
 constructor(w,o){super(w,o);this.kind='hopper';this.off=1.55;this.v=V3(0,-1,0);this.sq=0;this.hold=0;this.bounces=0;this.combo=0}
 step(dt,i){this.t+=dt;this.smooth(i,dt,11);const W=this.pilot.w||1;this.h+=this.sx*2.3*dt;this.hold=i.a?this.hold+dt:0;if(i.aP)this.tap=this.t;
  const acc=11.5;const fx=Math.sin(this.h),fz=-Math.cos(this.h);const sp=this.sy*(this.sy>0?21:11);this.v.x=damp(this.v.x,fx*sp,acc/9,dt);this.v.z=damp(this.v.z,fz*sp,acc/9,dt);this.v.y-=18.5*dt;if(this.v.y<-46)this.v.y=-46;
  this.p.x+=this.v.x*dt;this.p.y+=this.v.y*dt;this.p.z+=this.v.z*dt;this.sq=damp(this.sq,0,7,dt);this.pitch=damp(this.pitch,-this.sy*.22,6,dt);this.bank=damp(this.bank,this.sx*.2,6,dt);
  const s=this.solids(.5,.35);if(s&&s.ny<.5)this.emit('bump',{s:s.vn});
  const g=this.ground();if(this.v.y<0&&this.p.y-this.off<=g.y){this.p.y=g.y+this.off;const perfect=this.tap!==undefined&&this.t-this.tap<.2;if(g.water){this.combo=0;this.v.y=12;this.emit('splash');this.penal=(this.penal||0)+1;this.bounces++;return}
   this.combo=perfect?Math.min(4,this.combo+1):0;const big=perfect?25+this.combo*1.8:i.a?22.5:14.5;this.v.y=big/Math.pow(W,.25);this.v.x+=g.n.x*5;this.v.z+=g.n.z*5;this.sq=1;this.bounces++;this.emit('bounce',{big:i.a||perfect,perfect,combo:this.combo})}
 }
}
export class Shell extends Base{ // human cannonball
 constructor(w,o){super(w,o);this.kind='shell';this.off=.35;this.aim={yaw:0,el:38*D2R,pow:.6};this.base=o.p;this.h0=(o.hdg||0)*D2R;this.state='aim'}
 step(dt,i){this.t+=dt;if(this.state==='aim'){const f=i.z?.25:1;this.aim.yaw=clamp(this.aim.yaw+i.x*.32*dt*f,-.9,.9);this.aim.el=clamp(this.aim.el+i.y*.32*dt*f,.05,1.35);if(i.pw)this.aim.pow=clamp(this.aim.pow+i.pw*.34*dt*f,0,1);if(i.aP)this.fire();const m=this.muzzle();this.p=m.p;this.h=m.h;this.pitch=this.aim.el;return}
  if(this.state==='fly'){const wd=this.w.wind(this.p.x,this.p.y,this.p.z);const k=.10/(this.pilot.w||1);this.v.x+=wd.x*k*dt;this.v.z+=wd.z*k*dt;this.v.y-=G*dt;this.p.x+=this.v.x*dt;this.p.y+=this.v.y*dt;this.p.z+=this.v.z*dt;this.pitch=Math.atan2(this.v.y,hyp(this.v.x,this.v.z));this.h=Math.atan2(this.v.x,-this.v.z);this.bank+=dt*2.2;
   const g=this.ground();const s=this.w.hit(this.p.x,this.p.y,this.p.z,.4);if(this.p.y-this.off<=g.y||s){if(this.p.y-this.off<g.y)this.p.y=g.y+this.off;this.state='done';this.emit(g.water&&!s?'splash':'thud',{s:this.speed});this.emit('missed');this.v=V3()}}}
 muzzle(){const h=this.h0+this.aim.yaw,e=this.aim.el,L=3.9;return {h,p:V3(this.base[0]+Math.sin(h)*Math.cos(e)*L,this.base[1]+2.2+Math.sin(e)*L,this.base[2]-Math.cos(h)*Math.cos(e)*L)}}
 get v0(){return 34+this.aim.pow*46}
 fire(){const m=this.muzzle(),e=this.aim.el,s=this.v0;this.p=m.p;this.v=V3(Math.sin(m.h)*Math.cos(e)*s,Math.sin(e)*s,-Math.cos(m.h)*Math.cos(e)*s);this.state='fly';this.t=0;this.emit('fire')}
}
export const VEH={glider:Glider,belt:Belt,gyro:Gyro,bird:Bird,diver:Diver,hopper:Hopper,shell:Shell,plane:Plane};
// the stunt plane lives in its own file and builds on Base, so it signs itself in
export const addRide=(k,c)=>{VEH[k]=c};
