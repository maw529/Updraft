// Nights: the Milky Way and its stars, a moon with a face, shooting stars, water that glows where it is stirred,
// and lamps that light the ground round them and lie in long broken streaks on the sea.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {U} from './gfx.js';
import {hides} from './clouds.js';
import {WAY,POLE,HEART,SIDE} from './milky.js';
import {clamp,rng,ss,TAU} from './util.js';
const V3=THREE.Vector3,QV='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const HUE=[[.62,.74,1],[.78,.86,1],[1,.98,.95],[1,.90,.72],[1,.74,.50]];
function starField(){const r=rng(4711),n=6400,p=new Float32Array(n*3),c=new Float32Array(n*4),q=new V3();for(let i=0;i<n;i++){
  if(i%5<2){const l=(r()-.5)*TAU*.9*Math.pow(r(),.4),b=(r()+r()+r()-1.5)*.26;q.copy(HEART).multiplyScalar(Math.cos(l)).addScaledVector(SIDE,Math.sin(l)).multiplyScalar(Math.cos(b)).addScaledVector(POLE,Math.sin(b))}else{const y=r()*1.02-.02,a=r()*TAU,s=Math.sqrt(1-y*y);q.set(Math.cos(a)*s,y,Math.sin(a)*s)}
  if(q.y<-.02)q.y*=-1;p.set([q.x,q.y,q.z],i*3);const m=6.5+Math.log10(Math.max(1e-4,r()))*2,f=Math.pow(10,-.4*(m-2)),h=HUE[Math.min(4,(r()*r()*5+(r()<.25?1.4:0))|0)];c.set([h[0],h[1],h[2],Math.pow(f,.52)],i*4)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aC',new THREE.BufferAttribute(c,4));return g}
export class Night{
 constructor(g){Night.now=this;this.g=g;this.t=0;this.nextM=7;this.on=false;this.S=640;this.list=[];
  this.stars=new THREE.Points(starField(),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...U,uPx:{value:1}},
   vertexShader:`attribute vec4 aC;uniform float uTime,uPx,uNight,uOver;uniform vec3 uSun;varying vec4 c;void main(){vec3 d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(d*1000.,1.);gl_Position=p.xyww;float h=fract(aC.w*917.3+d.x*77.);
    float low=1.-smoothstep(.0,.5,d.y),tw=1.+(.16+.5*low)*sin(uTime*(2.2+6.*h)+h*90.)*(.5+.5*sin(uTime*(1.1+2.*h)+h*31.));float a=aC.w*tw*smoothstep(.0,.20,d.y)*uNight*uNight*(1.-uOver)*(1.-.85*smoothstep(.93,1.,dot(d,uSun)))*(1.-smoothstep(.9988,.9993,dot(d,uSun)));
    float s=clamp(1.35+1.5*(aC.w-.35),1.3,5.4);c=vec4(aC.rgb,min(a*1.1,2.6));gl_PointSize=max(s*uPx,1.6)*step(.004,a);}`,
   fragmentShader:'varying vec4 c;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q),a=exp(-r*3.4)-.033;if(a<=0.)discard;gl_FragColor=vec4(mix(c.rgb,vec3(1.),.35)*a*c.a,1.);}'}));
  this.stars.frustumCulled=false;this.stars.renderOrder=.82;
  // one shooting star at a time
  const q=new THREE.PlaneGeometry(1,2,14,1).translate(.5,0,0);this.mu={uA:{value:new V3(0,1,0)},uB:{value:new V3(1,0,0)},uK:{value:new THREE.Vector4(0,0,0,0)}};
  this.met=new THREE.Mesh(q,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:this.mu,vertexShader:'uniform vec3 uA,uB;uniform vec4 uK;varying vec2 v;void main(){v=position.xy;float a=max(uK.x-position.x*uK.y,0.);vec3 d=uA*cos(a)+uB*sin(a),s=cross(d,uB*cos(a)-uA*sin(a));vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4((d+s*position.y*uK.w*(1.-position.x*.8))*1000.,1.);gl_Position=p.xyww;}',
   fragmentShader:'uniform vec4 uK;varying vec2 v;void main(){float a=(1.-abs(v.y));a*=a*pow(1.-v.x,2.2);gl_FragColor=vec4(mix(vec3(.55,.95,.85),vec3(1.,.97,.9),smoothstep(.5,0.,v.x))*a*uK.z*3.2,1.);}'}));this.met.frustumCulled=false;this.met.renderOrder=.83;this.met.visible=false;
  g.scene.add(this.stars,this.met)}
 // the Milky Way is painted once, a tile a frame, the first time a night comes round
 *paint(){const n=this.g.Q.tex?2048:1024,k=this.g.Q.tex?8:4,rt=this.way=new THREE.WebGLRenderTarget(n,n,{depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter}),q=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:QV,fragmentShader:WAY})),R=this.g.r;rt.scissorTest=true;
  for(let j=0;j<k;j++)for(let i=0;i<k;i++){const o=R.getRenderTarget(),a=R.autoClear;R.autoClear=false;rt.scissor.set(i*n/k,j*n/k,n/k,n/k);R.setRenderTarget(rt);q.render(R);R.setRenderTarget(o);R.autoClear=a;yield}
  rt.scissorTest=false;q.material.dispose();q.dispose();U.uMW.value=rt.texture;U.uMWk.value=0}
 // ---- the glowing wake: a map that wraps round the camera and fades
 trail(){const n=this.g.lo?512:1024,o={depthBuffer:false,format:THREE.RedFormat,type:THREE.HalfFloatType,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};this.a=new THREE.WebGLRenderTarget(n,n,o);this.b=new THREE.WebGLRenderTarget(n,n,o);
  this.fu={t:{value:null},uO:{value:new THREE.Vector4()},uD:{value:new V3(1,0,1/n)}};this.fade=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:this.fu,vertexShader:QV,fragmentShader:`varying vec2 v;uniform sampler2D t;uniform vec4 uO;uniform vec3 uD;
   // where this texel lies in the world now and where it lay a frame ago: if the two differ, its trail has been left behind
   void main(){vec2 a=floor(uO.xy-v+.5)+v,b=floor(uO.zw-v+.5)+v;float c=texture2D(t,v).r,s=(texture2D(t,v+vec2(uD.z,0.)).r+texture2D(t,v-vec2(uD.z,0.)).r+texture2D(t,v+vec2(0.,uD.z)).r+texture2D(t,v-vec2(0.,uD.z)).r)*.25;gl_FragColor=vec4(max(mix(c,s,uD.y)*uD.x-.0004,0.)*step(distance(a,b),.01),0.,0.,1.);}`}));
  const g=new THREE.InstancedBufferGeometry(),p=new THREE.PlaneGeometry(2,2);g.index=p.index;g.setAttribute('position',p.attributes.position);this.N=160;this.sa=new THREE.InstancedBufferAttribute(new Float32Array(this.N*4),4);this.sb=new THREE.InstancedBufferAttribute(new Float32Array(this.N*2),2);this.sa.setUsage(THREE.DynamicDrawUsage);this.sb.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aA',this.sa);g.setAttribute('aB',this.sb);g.instanceCount=0;
  this.sm=new THREE.Mesh(g,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{uS:{value:this.S}},vertexShader:'attribute vec4 aA;attribute vec2 aB;uniform float uS;varying vec2 v;varying float L,k;void main(){vec2 d=aA.zw-aA.xy;L=length(d);d=L>.001?d/L:vec2(1.,0.);float w=aB.x;v=vec2(position.x*(L*.5+w),position.y*w)/w;L=L*.5/w;k=aB.y;vec2 q=(aA.xy+aA.zw)*.5+d*v.x*w+vec2(-d.y,d.x)*v.y*w;gl_Position=vec4(q/uS*2.-1.,0.,1.);}',fragmentShader:'varying vec2 v;varying float L,k;void main(){vec2 q=vec2(max(abs(v.x)-L,0.),v.y);float a=max(0.,1.-dot(q,q));gl_FragColor=vec4(a*a*k,0.,0.,1.);}'}));this.sm.frustumCulled=false;this.sc=new THREE.Scene();this.sc.add(this.sm);this.oc=new THREE.Camera();this.pc=null}
 // stir the water from one point to another: width in metres, strength 0 to 1
 stir(x0,z0,x1,z1,w,k){if(this.list.length<120&&U.uPlk.value>.01)this.list.push([x0,z0,x1,z1,w,k])}
 // boats, floats, props and wingtips close over the water, and whatever dives or jumps
 wakes(dt,w,v){const wet=(x,z)=>w.hf.at(x,z)<-.05;
  if(v&&!v.crashed&&!U.uInCave.value){const p=v.p,l=this.lp;if(l&&l.v===v){const dx=p.x-l.x,dz=p.z-l.z,d=Math.hypot(dx,dz),V=dt>0?d/dt:0,h=p.y-(v.off||0);if(d<40&&d>.004&&wet(p.x,p.z)){const nx=-dz/d,nz=dx/d;
     if(h<.7){this.stir(l.x,l.z,p.x,p.z,2.6,clamp(.35+V*.06));(this.ws||(this.ws=[])).push({x:p.x,z:p.z,nx,nz,t:0,s:clamp(V/9)});if(this.ws.length>70)this.ws.shift()}
     else if(h<11){const k=(1-h/11)*(['belt','diver'].includes(v.kind)?.85:clamp(V/26,.25,1));this.stir(l.x,l.z,p.x,p.z,2.2+h*.55,k*k*.95)}}}
   this.lp={v,x:p.x,z:p.z}}else this.lp=null;
  if(this.ws){for(let i=this.ws.length-1;i>0;i-=3){const q=this.ws[i],e=this.ws[Math.max(0,i-3)],o=q.t*3.1+.7,o2=e.t*3.1+.7;if(q.t<3.2&&q.s>.12)for(const s of[-1,1])this.stir(q.x+q.nx*o*s,q.z+q.nz*o*s,e.x+e.nx*o2*s,e.z+e.nz*o2*s,.75+q.t*.2,q.s*.85*(1-q.t/3.2))}for(const q of this.ws)q.t+=dt;while(this.ws.length&&this.ws[0].t>3.2)this.ws.shift()}
  const B=w.life?.boats;if(B?.mv){const c=this.g.cam.position;for(const b of B.mv){if(Math.abs(b.x-c.x)>300||Math.abs(b.z-c.z)>300)continue;const s=Math.sin(b.h),k=Math.cos(b.h),q=Math.abs(b.sp)*(b.go||1),K=clamp(q/7,.0,1);if(K<.1)continue;const x=b.x-s*3,z=b.z+k*3;this.stir(b.x,b.z,x,z,1.7,.55+.4*K);for(const e of[-1,1])this.stir(b.x+k*e*1.2,b.z+s*e*1.2,x-s*7+k*e*4.4,z+k*7+s*e*4.4,.8,.75*K)}}}
 splash(x,z,s){if(U.uPlk.value<.01)return;for(let i=0;i<5;i++){const a=i*1.26,r=s*1.6;this.stir(x,z,x+Math.cos(a)*r,z+Math.sin(a)*r,s*.9,1)}}
 step(dt,w,v){this.t+=dt;const n=U.uNight.value,c=this.g.cam,R=this.g.r;this.on=n>.03&&U.uInCave.value<.6;this.stars.visible=this.on&&U.uOver.value<.99;
  if(n>.01&&!this.way){this.way=true;this.job=this.paint()}if(this.job){for(let i=0;i<(dt===0||this.fast?99:1);i++)if(this.job.next().done){this.job=null;break}}
  U.uMWk.value=this.way&&!this.job?Math.min(1,U.uMWk.value+(this.fast?1:dt*.6)):0;
  this.stars.material.uniforms.uPx.value=Math.max(.75,R.domElement.height/1080);
  // shooting stars, now and then, somewhere ahead
  const k=this.mu.uK.value;if(this.met.visible){this.mt+=dt;const q=this.mt/this.ml;k.x=q*this.mr;k.z=Math.sin(Math.PI*Math.min(1,q))*n*n*(1-U.uOver.value);if(q>=1)this.met.visible=false}
  else if(this.on&&n>.8&&U.uOver.value<.5&&(this.nextM-=dt)<0){this.nextM=9+Math.random()*22;const d=c.getWorldDirection(new V3()),az=Math.atan2(d.x,-d.z)+(Math.random()-.5)*1.1,el=.35+Math.random()*.6,A=this.mu.uA.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)),t=new V3((Math.random()-.5)*2,-.25-Math.random()*.6,(Math.random()-.5)*2).addScaledVector(A,0);t.addScaledVector(A,-t.dot(A)).normalize();this.mu.uB.value.copy(t);this.mt=0;this.ml=.45+Math.random()*.7;this.mr=.25+Math.random()*.4;k.set(0,.10+Math.random()*.16,0,.0013+Math.random()*.0012);this.met.visible=true}
  // how strongly the water answers
  const g=this.g.q==='lowest'||!w?0:ss(.35,.9,n)*(w.def.snow?.55:1)*(1-U.uInCave.value);U.uPlk.value=g;if(g<.01){this.list.length=0;this.ws=null;this.lp=null;if(this.a)this.clear();return}
  if(!this.a||this.a.width!==(this.g.lo?512:1024)){this.freeTrail();this.trail()}this.dirty=true;if(dt<=0)return;this.wakes(dt,w,v);
  const S=this.S,x=c.position.x/S,z=c.position.z/S,o=this.fu.uO.value;if(!this.pc)o.set(x,z,x+9,z+9);else o.set(x,z,this.pc[0],this.pc[1]);this.pc=[x,z];U.uWkO.value.set(c.position.x,c.position.z,S,1);
  this.fu.uD.value.x=Math.exp(-dt/4.2);this.fu.uD.value.y=Math.min(.5,dt*2.6);this.fu.t.value=this.a.texture;
  let m=0;const A=this.sa.array,B=this.sb.array,wr=v=>v-Math.floor(v/S)*S;for(const [x0,z0,x1,z1,wd,k] of this.list){const X=wr(x0),Z=wr(z0),dx=x1-x0,dz=z1-z0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const px=X+i*S,pz=Z+j*S,e=wd+1;if(m>=this.N||Math.max(px,px+dx)<-e||Math.min(px,px+dx)>S+e||Math.max(pz,pz+dz)<-e||Math.min(pz,pz+dz)>S+e)continue;A.set([px,pz,px+dx,pz+dz],m*4);B.set([wd,k],m*2);m++}}this.list.length=0;this.sm.geometry.instanceCount=m;this.sa.needsUpdate=this.sb.needsUpdate=true;
  const old=R.getRenderTarget(),ac=R.autoClear,su=R.shadowMap.autoUpdate;R.autoClear=false;R.shadowMap.autoUpdate=false;R.setRenderTarget(this.b);this.fade.render(R);if(m)R.render(this.sc,this.oc);R.setRenderTarget(old);R.autoClear=ac;R.shadowMap.autoUpdate=su;[this.a,this.b]=[this.b,this.a];U.uWk.value=this.a.texture}
 clear(){if(!this.dirty)return;this.dirty=false;this.pc=null}
 // the pilot has crossed to the next island and the origin moved with them
 moved(){this.pc=null;this.lp=null;this.ws=null;this.list.length=0}
 freeTrail(){if(!this.a)return;this.a.dispose();this.b.dispose();this.fade.material.dispose();this.sm.geometry.dispose();this.sm.material.dispose();this.a=this.b=null}
}
// ------------------------------------------------------------------ lamps
// every lamp and lit window that stands still on an island, found from what was built
const col=new THREE.Color();
function* findLamps(w){const M=new Map(),W=new Map(),I=new THREE.Matrix4();let n=0;const L=[];w.root.updateMatrixWorld(true);w.root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.aFx&&o.matrixWorld.equals(I))L.push(o.geometry)});
 for(const g of L){const F=g.attributes.aFx.array,P=g.attributes.position.array,C=g.attributes.color.array,N=g.attributes.normal.array,m=F.length/3;for(let i=0;i<m;i++){if(++n%60000===0)yield;const e=F[i*3],q=F[i*3+1];if(e<-.4||e>.8){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],k=Math.round(x/3)+','+Math.round(y/3)+','+Math.round(z/3);let a=M.get(k);if(!a)M.set(k,a=[0,0,0,0,0,0,0,0,1e9,-1e9]);a[0]+=x;a[1]+=y;a[2]+=z;a[3]+=C[i*3];a[4]+=C[i*3+1];a[5]+=C[i*3+2];a[6]++;a[7]=Math.max(a[7],Math.abs(e));a[8]=Math.min(a[8],y);a[9]=Math.max(a[9],y)}
   else if(q>.5&&q!==3&&Math.abs(N[i*3+1])<.5){const x=P[i*3]+N[i*3]*2.2,y=P[i*3+1],z=P[i*3+2]+N[i*3+2]*2.2,k=Math.round(x/7)+','+Math.round(z/7);let a=W.get(k);if(!a)W.set(k,a=[0,0,0,1e9,-1e9]);a[0]+=x;a[1]+=z;a[2]++;a[3]=Math.min(a[3],y);a[4]=Math.max(a[4],y)}}}
 const R=[];for(const a of M.values()){const c=a[6],m=Math.max(a[3],a[4],a[5],1e-3)/c;R.push({x:a[0]/c,y:a[1]/c,z:a[2]/c,c:[a[3]/c/m,a[4]/c/m,a[5]/c/m],k:clamp(a[7]/3.2,.25,1.3)*clamp(m*1.1,.3,1)})}
 for(const a of W.values()){const h=w.hf.at(a[0]/a[2],a[1]/a[2]);R.push({x:a[0]/a[2],y:Math.max(h,a[3])+2.2,z:a[1]/a[2],c:[1,.66,.36],k:.30,win:1});
  // the upper floors of a tall building are only seen in the water
  for(let y=Math.max(h,a[3])+13;y<a[4]-3;y+=13)R.push({x:a[0]/a[2],y,z:a[1]/a[2],c:[1,.74,.48],k:.42,win:1,up:1})}return R}
// called once an island is built. Leaves the light map in w.env.uLit and the glows and streaks on w.root
export function* townLights(w,g){const L=yield*findLamps(w),hf=w.hf,E=w.env,n=g.Q.tex?2048:1024,half=w.def.size/2;yield;
 // pools of light on the ground and the water
 const P=L.filter(q=>!q.up).map(q=>{const h=Math.max(0,hf.at(q.x,q.z)),u=Math.max(.5,q.y-h),r=q.win?6.5:6+Math.min(u,9)*1.35;return [q.x,q.z,r,q.k*(q.win?.42:1)/(1+Math.pow(u/7.5,2)),q.c]}).filter(p=>p[3]>.02);
 {const geo=new THREE.InstancedBufferGeometry(),p=new THREE.PlaneGeometry(2,2),a=new Float32Array(P.length*3),c=new Float32Array(P.length*3);P.forEach((q,i)=>{a.set([q[0]/half,q[1]/half,q[2]/half],i*3);c.set([q[4][0]*q[3],q[4][1]*q[3],q[4][2]*q[3]],i*3)});geo.index=p.index;geo.setAttribute('position',p.attributes.position);geo.setAttribute('aA',new THREE.InstancedBufferAttribute(a,3));geo.setAttribute('aC',new THREE.InstancedBufferAttribute(c,3));geo.instanceCount=P.length;
  const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,vertexShader:'attribute vec3 aA,aC;varying vec2 v;varying vec3 c;void main(){v=position.xy;c=aC;gl_Position=vec4(aA.xy+position.xy*aA.z*2.2,0.,1.);}',fragmentShader:'varying vec2 v;varying vec3 c;void main(){float r=dot(v,v);gl_FragColor=vec4(c*max(0.,(exp(-r*7.)*.75+.25/(1.+r*14.)-.0167)*(1.-r))*.62,1.);}'}));m.frustumCulled=false;const S=new THREE.Scene();S.add(m);
  const rt=E.lit=new THREE.WebGLRenderTarget(n,n,{depthBuffer:false}),R=g.r,o=R.getRenderTarget(),cc=R.getClearColor(col.clone()),ca=R.getClearAlpha();R.setRenderTarget(rt);R.setClearColor(0,1);R.clear();R.render(S,new THREE.Camera());R.setRenderTarget(o);R.setClearColor(cc,ca);geo.dispose();m.material.dispose();E.uLit=rt.texture}yield;
 // a soft glow round every lamp, seen from far off as a point of light
 const A=L.filter(q=>!q.win).sort((a,b)=>b.k-a.k).slice(0,g.Q.tex?1800:900);
 if(A.length){const geo=new THREE.InstancedBufferGeometry(),p=new THREE.PlaneGeometry(2,2),a=new Float32Array(A.length*4),c=new Float32Array(A.length*3);A.forEach((q,i)=>{a.set([q.x,q.y,q.z,q.k],i*4);c.set(q.c,i*3)});geo.index=p.index;geo.setAttribute('position',p.attributes.position);geo.setAttribute('aA',new THREE.InstancedBufferAttribute(a,4));geo.setAttribute('aC',new THREE.InstancedBufferAttribute(c,3));geo.instanceCount=A.length;
  const m=w.glows=new THREE.Mesh(geo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:U,vertexShader:`attribute vec4 aA;attribute vec3 aC;uniform float uNight,uTime,uFogD,uInCave;uniform vec4 uMist,uStW;varying vec2 v;varying vec3 c;${hides()}void main(){v=position.xy;vec3 r=aA.xyz-cameraPosition;float d=length(r),f=exp(-pow(d*uFogD,1.2)*1.3-uMist.x*d*.0016),h=fract(sin(dot(aA.xz,vec2(12.98,78.23)))*43758.5);float R=.85+.55*aA.w+d*.0042;R*=1.+uMist.x*.8;float k=aA.w*uNight*f*smoothstep(1.5,7.,d)*(1.-uInCave)*(1.-stormHides(r))*(.92+.08*sin(uTime*(3.+5.*h)+h*40.));
   c=mix(aC,vec3(1.,.9,.75),.22)*k*mix(.34,.75,smoothstep(120.,900.,d));vec4 p=viewMatrix*vec4(aA.xyz,1.);p.xyz*=1.-min(.4,.9/max(d,1.));p.xy+=position.xy*R*step(.01,k);gl_Position=projectionMatrix*p;}`,fragmentShader:'varying vec2 v;varying vec3 c;void main(){float r=dot(v,v);if(r>1.)discard;float a=exp(-r*5.)*.55+exp(-r*38.)*1.1;gl_FragColor=vec4(c*a*(1.-r),1.);}'}));m.frustumCulled=false;m.renderOrder=3.2;m.visible=false;w.root.add(m)}
 // streaks on the sea: for each lamp near the shore, the strip of water that can throw its light back to the eye
 const seaAt=(x,z)=>{if(hf.at(x,z)<-.4)return 0;for(const r of[14,30,60,100,150,210,270])for(let i=0;i<16;i++){const a=(i+(r%4)/4)/16*TAU;if(hf.at(x+Math.cos(a)*r,z+Math.sin(a)*r)<-.6)return r}return 999};yield;
 const cell=new Map();for(const q of L){const k=Math.round(q.x/(q.win?13:7))+','+Math.round(q.z/(q.win?13:7))+','+Math.round(q.y/9)+(q.win||0),a=cell.get(k);if(!a)cell.set(k,{...q,c:[...q.c]});else a.k=Math.min(1.8,a.k+q.k*.35)}
 const s=[];{let i=0;for(const q of cell.values()){if(++i%60===0)yield;const d=seaAt(q.x,q.z);if(d<300){q.o=q.k*(q.win?.6:1)/(1+d/70);s.push(q)}}}{const D=new Map(),f=q=>Math.round(q.x/30)+','+Math.round(q.z/30);for(const q of s)D.set(f(q),(D.get(f(q))||0)+q.k*(q.win?.5:1));for(const q of s)q.k*=Math.min(1,1.7/D.get(f(q)))}s.sort((a,b)=>b.o-a.o);s.length=Math.min(s.length,620);const B=w.life?.boats?.mv||[],nb=B.length;
 {const geo=new THREE.InstancedBufferGeometry(),p=new THREE.PlaneGeometry(1,2,10,1).translate(.5,0,0),T=s.length+nb;if(!T)return;const a=new THREE.InstancedBufferAttribute(new Float32Array(T*4),4),c=new THREE.InstancedBufferAttribute(new Float32Array(T*3),3);for(let i=0;i<nb;i++){a.setXYZW(i,0,8,0,0);c.setXYZ(i,1,.75,.42)}s.forEach((q,i)=>{a.setXYZW(nb+i,q.x,q.y,q.z,q.k*(q.win?.30:1));c.setXYZ(nb+i,...q.c)});geo.index=p.index;geo.setAttribute('position',p.attributes.position);geo.setAttribute('aA',a);geo.setAttribute('aC',c);geo.instanceCount=T;
  const m=w.streaks=new THREE.Mesh(geo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:U,vertexShader:`attribute vec4 aA;attribute vec3 aC;uniform float uNight,uHalf,uFogD,uChop,uInCave,uRain;uniform vec4 uMist,uStW;uniform sampler2D uHt;varying vec3 w,c;varying vec4 q;varying float x;${hides()}
   float land(vec2 p){vec2 u=p/(uHalf*2.)+.5;return any(greaterThan(abs(u-.5),vec2(.499)))?-20.:textureLod(uHt,u,0.).r;}
   void main(){x=position.x;gl_Position=vec4(2.,2.,2.,1.);w=vec3(0.);c=aC;q=vec4(0.);vec3 e=cameraPosition;float H=max(e.y,.6),h=max(aA.y,.5);vec2 to=aA.xz-e.xz;float D=length(to),dl=length(aA.xyz-e);if(uNight*aA.w<.02||D<6.||dl>2600.||uInCave>.5||H>900.)return;vec2 u=to/D;float M=D*H/(H+h),a=H/M,t=.34+.22*uChop;
    // hills between the lamp and the water keep its light off
    float vis=1.;for(int i=1;i<6;i++){float f=float(i)/6.;vec2 p=mix(aA.xz,e.xz+u*M,f);vis*=1.-smoothstep(1.,4.,land(p)-h*(1.-f));}if(vis<.05)return;
    float d0=H/(a+t),d1=D-h/(a+t);float s=mix(d0,max(d1,d0+1.),position.x),v=max(D-s,.5),wd=(.18+.09*uChop)*(H/s+h/v)/(1./s+1./v)+.35+dl*.0009;vec2 p=e.xz+u*s+vec2(-u.y,u.x)*position.y*wd;w=vec3(p.x,.08,p.y);q=vec4(aA.xyz,position.y);c=mix(aC,vec3(1.,.9,.75),.18)*aA.w*vis*uNight*sqrt(uNight)*exp(-pow(dl*uFogD,1.2)*1.4-uMist.x*dl*.0018)*(1.-.35*uRain)*mix(1.,.55,smoothstep(150.,900.,dl))*(1.-stormHides(aA.xyz-e));
    vec4 k=projectionMatrix*viewMatrix*vec4(w,1.),b=projectionMatrix*viewMatrix*vec4(w+normalize(e-w)*min(5.,.4+.02*dl)+vec3(0.,1.1,0.),1.);k.z=b.z/b.w*k.w;gl_Position=k;}`,
   fragmentShader:`varying vec3 w,c;varying vec4 q;varying float x;uniform sampler2D uWaterN,uHt;uniform float uTime,uHalf,uChop;
   vec2 wn(vec2 p,float s,vec2 v){return texture2D(uWaterN,p*s+v*uTime).rg*2.-1.;}
   void main(){vec2 u=w.xz/(uHalf*2.)+.5;float dp=all(lessThan(abs(u-.5),vec2(.499)))?-texture2D(uHt,u).r:20.;if(dp<.02)discard;vec3 V=cameraPosition-w;float d=length(V);V/=d;vec3 L=normalize(q.xyz-w),N=normalize(V+L);vec2 s=N.xz/max(N.y,.05);
    // the waves in between break the streak into dancing pieces; far off they blur into one long glow
    float far=smoothstep(60.,700.,d);vec2 n=(wn(w.xz,.045,vec2(.018,.011))*.5+wn(w.zx,.021,vec2(-.012,.009))*.6+wn(w.xz,.16,vec2(-.03,.05))*.7+wn(w.zx,.43,vec2(.05,.07))*.5*(1.-far))*(.075+.05*uChop);vec2 e=s+n*(1.-.45*far);float sg=mix(.024,.050,far)+.02*uChop,I=exp(-dot(e,e)/(2.*sg*sg))*mix(1.5,.8,far)+exp(-dot(s,s)/.018)*.03;
    float F=.02+.98*pow(1.-max(dot(V,N),0.),5.);/* never brighter than the lamp it comes from */gl_FragColor=vec4(c*I/(1.+dot(c,vec3(.333))*I*1.5)*(F*.62+.012)*(1.-q.w*q.w)*(1.-q.w*q.w)*smoothstep(0.,.16,x)*smoothstep(.02,.35,dp),1.);}`}));m.frustumCulled=false;m.renderOrder=1.6;m.visible=false;m.userData={a,n:s.length,B,g};w.root.add(m)}
}
// once a frame: lamps show from dusk on, and boats carry their light along
export function lampsStep(w){const n=U.uNight.value,on=n>.04;if(w.glows)w.glows.visible=on;const m=w.streaks;if(!m)return;const {a,n:k,B,g}=m.userData,q=g.Q.sea;m.visible=on&&U.uInCave.value<.5&&q!=='lowest';if(!m.visible)return;m.geometry.instanceCount=B.length+Math.min(k,q==='low'?160:q==='medium'?360:620);if(!B.length)return;for(let i=0;i<B.length;i++){const b=B[i];a.setXYZW(i,b.x,(b.y||0)+(b.lamp||(b.k==='fish'?8:2)),b.z,b.k==='fish'?.9:b.k==='junk'?.7:.3)}a.needsUpdate=true}
