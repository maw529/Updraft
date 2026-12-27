// Rising air you can see. Ribbons of haze gather along the ground, wind up through the column and spread out under a small
// cloud, carrying leaves, petals or snow with them. The ribbons follow the same radius and top as the lift in World.wind.
import * as THREE from 'three';
import {U} from './gfx.js';
import {CLEAR_GLSL,hides} from './clouds.js';
import {TAU,clamp,damp,rng,hyp,lerp} from './util.js';
const LOOKS={marisol:{gold:'#ffd890',leaf:['#7f9c34','#c98b2c','#e8c45a'],kind:0},frost:{gold:'#ffc489',leaf:['#ffffff','#e6f2ff','#ffe9cf'],kind:1},mikazuki:{gold:'#ffd3b0',leaf:['#ffb3c7','#ff93b1','#ffe1ea'],kind:2},nation:{gold:'#ffd890',leaf:['#d9b25a','#b98a3a','#f0e0ae'],kind:0},ixkaan:{gold:'#ffe08a',leaf:['#ff8a1f','#ffb52e','#4fb36a'],kind:0}};
const BLEND={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor};
const PATH=`uniform float uTime,uR,uY,uT,uSeed;
 // where the air is at height y (0 ground, 1 top) for a strand that started at angle a0, at a share q of the radius
 vec3 path(float y,float a0,float q,float w){float Y=y*uT,g=exp(-max(Y,0.)/24.),t=smoothstep(.8,1.04,y);
  float r=uR*(.2+.74*q)*(.8+.2*y+1.25*g+.75*t*t)*(1.+.08*sin(Y*.04+w*40.+uTime*.45));
  float a=a0+Y*(.0052+.0045*w)+g*1.1+uTime*.12;vec2 l=vec2(sin(Y*.007+uTime*.13+uSeed),cos(Y*.006+uTime*.1+uSeed*2.))*7.*min(1.,Y/90.);
  return vec3(cos(a)*r+l.x,uY+Y+1.2,sin(a)*r+l.y);}`;
const LIGHT='uniform vec4 uStW;uniform vec3 uSunCol,uHor,uZen,uSun;uniform sampler2D uDetail;uniform float uO;';
// strips of n pieces: position.x runs along the ribbon 0..1, position.y is the side -1..1
function strip(n){const g=new THREE.InstancedBufferGeometry(),p=[],ix=[];for(let i=0;i<=n;i++)p.push(i/n,-1,0,i/n,1,0);for(let i=0;i<n;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);return g}
function many(g,n,f){const a=new Float32Array(n*4),b=new Float32Array(n*4);for(let i=0;i<n;i++){const [x,y]=f(i);a.set(x,i*4);b.set(y,i*4)}g.setAttribute('aA',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('aB',new THREE.InstancedBufferAttribute(b,4));g.instanceCount=n;return g}
export class ThermalView{
 constructor(w,t,q='high'){this.t=t;const k=LOOKS[w.id]||LOOKS.marisol,lod={lowest:.35,low:.45,medium:.72,high:1,ultra:1.25,ultraplus:1.4}[q]||1,r=rng((t.x*7+t.z)|0),gy=Math.max(0,w.hf.at(t.x,t.z)),T=Math.max(120,t.top+30-gy);this.g=new THREE.Group();this.g.position.set(t.x,0,t.z);
  const gold=new THREE.Color(k.gold);this.u={...U,uR:{value:t.r},uY:{value:gy},uT:{value:T},uO:{value:1},uSeed:{value:r()*9},uGold:{value:gold},uS:{value:t.s*3.1/T},...(w.gfx?.sky3?.seen||{uCl0:{value:null},uCl1:{value:null},uScr:{value:new THREE.Vector3()}})};
  const add=(geo,o,order)=>{const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({...BLEND,side:THREE.DoubleSide,uniforms:this.u,...o}));geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,gy+T/2,0),T/2+t.r*2.4);m.renderOrder=order;this.g.add(m);return m};
  // 1. the wisps
  const n=Math.round(66*lod);add(many(strip(q==='low'?14:24),n,i=>{const f=r();return [[r()*TAU,Math.sqrt(r()),i/n+r()*.02,r()],[lerp(80,230,f*f+.1),lerp(1.6,7.5,Math.pow(r(),1.4)),.8+r()*.5,r()]]}),{
   vertexShader:`attribute vec4 aA,aB;uniform float uS;${PATH}varying vec4 v;varying vec3 vW;varying float vA;
    void main(){float L=aB.x/uT,h=fract(aA.z+uTime*uS*aB.z)*(1.+L),y=h-L*(1.-position.x);vec3 c=path(max(y,0.),aA.x,aA.y,aA.w),e=path(max(y,0.)+.006,aA.x,aA.y,aA.w);
     vec4 mc=modelMatrix*vec4(c,1.);vec3 V=mc.xyz-cameraPosition;float d=length(V);vec3 s=normalize(cross(e-c,V)+1e-4);float fat=sin(3.1416*pow(position.x,.75));float wd=max(aB.y,d*.0024)*(.25+.75*fat);mc.xyz+=s*position.y*wd;
     v=vec4(position.x,position.y,aB.w,aB.x);vW=mc.xyz-cameraPosition;
     vA=fat*step(0.,y+.004)*smoothstep(-.004,.03,y)*(1.-smoothstep(.86,1.02,y))*smoothstep(8.,60.,d)*mix(.42*mix(1.,.6,smoothstep(2.,6.,aB.y)),1.,smoothstep(80.,520.,d))*(1.-smoothstep(1500.,2500.,d))*(.55+.45*aA.w)*min(1.,.45+aB.y/max(aB.y,d*.0024)*.55);/* the far side of the column shows less */vec2 ax=vec2(modelMatrix[3][0],modelMatrix[3][2]);vA*=mix(1.,.45,smoothstep(-.3,.6,dot(normalize(mc.xz-ax+1e-3),normalize(ax-cameraPosition.xz+1e-3))));gl_Position=projectionMatrix*viewMatrix*mc;}`,
   fragmentShader:`varying vec4 v;varying vec3 vW;varying float vA;uniform vec3 uGold;uniform float uTime;${LIGHT}${CLEAR_GLSL}${hides()}
    void main(){float x=max(0.,1.-v.y*v.y);if(vA*x<.004)discard;float l=v.x*v.w;float bend=(texture2D(uDetail,vec2(l*.0035+v.z*5.,v.z)).r-.5)*.9;float c=v.y+bend*x;
     // fine threads running along the ribbon, parting and joining as they go
     float n=texture2D(uDetail,vec2(c*.19+v.z*7.,l*.0021-uTime*.012+v.z*3.)).r,f=texture2D(uDetail,vec2(c*.46+v.z*3.,l*.0032-uTime*.02)).g,m=texture2D(uDetail,vec2(c*.05+v.z,l*.0062-uTime*.03)).r;
     float th=smoothstep(.42,.78,n*.55+f*.45)+.55*smoothstep(.52,.8,f);float a=x*x*(.30+.70*th)*(.40+.60*smoothstep(.28,.62,m))*vA*uO*.44*clearOf(length(vW))*(1.-stormHides(vW));float back=pow(max(dot(normalize(vW),uSun),0.),6.);
     vec3 lit=uSunCol*(.24+.3*back)+uHor*.42+uZen*.12+.16;a=min(a,1.);/* one edge in the light, the other a little in shade, so a strand reads against a bright cloud as well as a blue sky */float sd=mix(.66,1.06,smoothstep(-.7,.6,v.y+bend));gl_FragColor=vec4(mix(vec3(1.),uGold,.25+.40*v.x*v.z)*lit*sd*a*.94,a*.72);
    }`},5);
  // 2. a breath of light through the whole column, so that it can be found from across the island
  const cg=new THREE.CylinderGeometry(1,1,1,28,10,true).translate(0,.5,0);this.col=add(cg,{side:THREE.BackSide,vertexShader:`${PATH}varying vec2 v;varying vec3 vN,vW;varying float vD;void main(){float y=position.y,Y=y*uT,g=exp(-Y/24.);float r=uR*(.86+.16*y+.5*g+.35*smoothstep(.8,1.,y));vec3 p=vec3(position.x*r,uY+Y,position.z*r);v=vec2(atan(position.z,position.x),Y);vec4 m=modelMatrix*vec4(p,1.);vN=vec3(position.x,0.,position.z);vW=m.xyz-cameraPosition;vD=length(cameraPosition.xz-vec2(modelMatrix[3][0],modelMatrix[3][2]))/uR;gl_Position=projectionMatrix*viewMatrix*m;}`,
   fragmentShader:`varying vec2 v;varying vec3 vN,vW;varying float vD;uniform float uTime,uT,uSeed;uniform vec3 uGold;${LIGHT}${CLEAR_GLSL}${hides()}void main(){float d=length(vW);float e=abs(dot(normalize(vN),normalize(vec3(vW.x,0.,vW.z))));float h=v.y/uT;float s=v.x*.16+v.y*.0022;float n=texture2D(uDetail,vec2(s+uSeed,v.y*.0011-uTime*.028)).r*.6+texture2D(uDetail,vec2(s*2.3,v.y*.0031-uTime*.06)).g*.4;
    float a=e*e*smoothstep(.0,.06,h)*(1.-smoothstep(.72,1.,h))*smoothstep(.25,.75,n)*smoothstep(1.,1.9,vD)*(1.-smoothstep(1800.,3000.,d))*.13*uO*clearOf(d)*(1.-stormHides(vW));vec3 lit=uSunCol*.3+uHor*.45+.14;gl_FragColor=vec4(mix(vec3(1.),uGold,.45)*lit*a,a*.62);
   }`},4.85);
  // 3. what the air has picked up
  const lg=new THREE.InstancedBufferGeometry(),pq=new THREE.PlaneGeometry(1,1);lg.index=pq.index;lg.setAttribute('position',pq.attributes.position);const cs=k.leaf.map(c=>new THREE.Color(c)),ln=Math.round(230*lod);many(lg,ln,()=>[[r()*TAU,Math.sqrt(r()),r(),r()],[r(),r(),r(),(r()*3|0)+.5]]);
  add(lg,{uniforms:Object.assign(this.u,{uC:{value:cs},uKind:{value:k.kind}}),vertexShader:`attribute vec4 aA,aB;uniform float uS,uKind;uniform vec3 uC[3];${PATH}varying vec2 v;varying vec3 vC;varying float vA;void main(){float h=fract(aA.z*aA.z+uTime*uS*(1.05+.6*aB.x));vec3 c=path(h,aA.x-uTime*(.12+.2*aB.y),aA.y,aA.w);c+=vec3(sin(uTime*1.7+aB.x*30.),sin(uTime*2.3+aB.y*30.),cos(uTime*1.4+aB.z*30.))*1.1;
    vec4 mc=modelMatrix*vec4(c,1.);float d=distance(mc.xyz,cameraPosition),z=max(uKind==1.?.2+.2*aB.x:.5+.5*aB.x,d*.0027);float a=uTime*(1.5+2.5*aB.z)+aB.y*20.,b=uTime*(1.+2.*aB.x)+aB.z*20.;vec3 X=vec3(cos(a),0.,sin(a)),Y=vec3(-sin(a)*sin(b),cos(b),cos(a)*sin(b));mc.xyz+=(X*position.x*(uKind==0.?.62:.85)+Y*position.y)*z;v=position.xy*2.;vC=(aB.w<1.?uC[0]:aB.w<2.?uC[1]:uC[2])*(.75+.5*abs(sin(b)));
    vA=smoothstep(0.,.02,h)*(1.-smoothstep(.8,.97,h))*(1.-smoothstep(260.,620.,d))*smoothstep(1.5,5.,d);gl_Position=projectionMatrix*viewMatrix*mc;}`,
   fragmentShader:`varying vec2 v;varying vec3 vC;varying float vA;uniform float uKind;${LIGHT}void main(){float w=uKind==1.?length(v):abs(v.x)/max(.02,1.-v.y*v.y*(uKind==2.?.8:1.));float a=(1.-smoothstep(uKind==1.?.3:.82,1.,w))*vA*uO;if(a<.01)discard;gl_FragColor=vec4(vC*(uSunCol*.26+uHor*.3+uZen*.2+.05)*a,a);
   }`},5.1);
  // 4. the little cloud it feeds
  const pg=new THREE.InstancedBufferGeometry();pg.index=pq.index;pg.setAttribute('position',pq.attributes.position);many(pg,q==='low'?9:18,i=>[[r()*TAU,Math.sqrt(r()),r(),r()],[r(),r(),r(),i]]);
  add(pg,{vertexShader:`attribute vec4 aA,aB;${PATH}varying vec2 v,vS;varying float vA,vH;varying vec3 vD;void main(){float a=aA.x+uTime*(.02+.03*aA.w),q=aA.y;vec3 c=vec3(cos(a)*uR*1.15*q,uY+uT+38.+16.*(1.-q)*aB.x+4.*sin(uTime*.2+aB.y*9.),sin(a)*uR*1.15*q);vec4 mc=modelMatrix*vec4(c,1.);float d=distance(mc.xyz,cameraPosition),s=mix(58.,92.,aB.z)*(1.15-.45*q);vec4 mv=viewMatrix*mc;mv.xy+=position.xy*vec2(s*1.5,s*.8);v=position.xy*2.;vS=vec2(aB.x*5.+uTime*.004,aB.y*5.);vH=position.y+.5;vD=mc.xyz-cameraPosition;vA=smoothstep(40.,190.,d)*(1.-smoothstep(1900.,3000.,d));gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`varying vec2 v,vS;varying float vA,vH;varying vec3 vD;${LIGHT}${CLEAR_GLSL}${hides()}void main(){float r=length(v);if(r>1.)discard;float n=texture2D(uDetail,v*.05+vS).r*.62+texture2D(uDetail,v*.16+vS*1.7).g*.38;float a=smoothstep(.28,.8,n*.8+.62*(1.-r)-.16)*(1.-smoothstep(.45,1.,r))*vA*uO*.20*clearOf(length(vD))*(1.-stormHides(vD));vec3 c=mix(uHor*.62+uZen*.16,uSunCol*.17+uHor*.42+uZen*.12,smoothstep(.1,.9,vH+n*.4-.2))+.03;gl_FragColor=vec4(c*a,a);
   }`},4.9)}
 update(dt,cam){if(cam){const d=hyp(cam.x-this.t.x,cam.z-this.t.z)/this.t.r;this.col.visible=d>1.02}this.u.uO.value=damp(this.u.uO.value,this.t.off?0:1,1,dt);this.g.visible=this.u.uO.value>.01}
}
// fine streaks that rush up past the pilot while the air is lifting them
export class LiftStreaks{
 constructor(q='high'){const r=rng(3),n={lowest:12,low:18,medium:30,high:44,ultra:54,ultraplus:60}[q]||44;this.v=0;const g=many(strip(14),n,()=>[[r(),r(),r(),r()],[r(),r(),r(),r()]]);this.u={...U,uP:{value:new THREE.Vector3()},uL:{value:0},uRise:{value:0}};this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({...BLEND,side:THREE.DoubleSide,uniforms:this.u,vertexShader:`attribute vec4 aA,aB;uniform vec3 uP;uniform float uRise,uL,uTime;varying vec2 v;varying float vA;
   void main(){vec3 S=vec3(44.,34.,44.);vec3 c=(fract(aA.xyz+vec3(0.,uRise*(.8+.4*aB.x),0.)/S-uP/S)-.5)*S;float len=5.+8.*aB.y,s=position.x;vec3 k=c;k.y+=(s-.5)*len;float a=aB.z*6.28+(s-.5)*len*(.22+.2*aB.x)+uTime*.8;k.xz+=vec2(cos(a),sin(a))*(1.1+1.7*aB.w);vec3 w=uP+k;vec3 V=w-cameraPosition;float d=length(V);vec3 sd=normalize(cross(vec3(0.,1.,0.),V)+1e-4);w+=sd*position.y*max(.10+.26*aB.x*aB.x,d*.0014)*(.3+.7*sin(3.1416*s));v=vec2(s,position.y);
    vA=uL*s*sin(3.1416*s)*1.3*smoothstep(3.,9.,d)*(1.-smoothstep(.36,.5,abs(c.y)/S.y))*(1.-smoothstep(.36,.5,max(abs(c.x),abs(c.z))/S.x))*smoothstep(2.,5.,length(k.xz));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:`varying vec2 v;varying float vA;uniform vec3 uSunCol,uHor;void main(){float a=max(0.,1.-v.y*v.y)*vA*.38;gl_FragColor=vec4(vec3(1.,.95,.82)*(uSunCol*.28+uHor*.4+.16)*a,a*.5);
   }`}));this.m.frustumCulled=false;this.m.renderOrder=7;this.m.visible=false}
 update(dt,w,p,air){let l=0;if(air)for(const t of w.thermals){if(t.off)continue;const d=hyp(p.x-t.x,p.z-t.z)/t.r;if(d<1.6&&p.y<t.top+50)l+=t.s*1.4*Math.exp(-d*d*d*1.5)*clamp((t.top+50-p.y)/110)}this.v=damp(this.v,clamp(l/4.5),2.2,dt);this.u.uL.value=this.v;this.u.uP.value.copy(p);this.u.uRise.value+=dt*(9+l*1.6);this.m.visible=this.v>.02}
}
