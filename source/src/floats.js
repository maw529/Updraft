// Landing targets on the water: a floating bullseye that rides the swell, big buoys with lamps, four striped
// inflatable towers and, over the middle, arrows that sink down to the spot. Looks only: no colliders, no scoring.
import * as THREE from 'three';
import {B} from './build.js';
import {stdMat,propMat,U} from './gfx.js';
import {TAU,clamp,lerp,hyp,ss} from './util.js';
import {glowTex} from './view.js';
const RED=[.80,.055,.028],WHITE=[.93,.91,.86],GOLD=[1,.60,.03],INK=[.02,.10,.22];
// from the edge to the middle: [from, to, colour], as shares of the radius
const FULL=[[1,.985,INK],[.985,.82,WHITE],[.82,.60,RED],[.60,.40,WHITE],[.40,.18,RED],[.18,0,GOLD]],TOUCH=[[1,.985,INK],[.985,.86,GOLD],[.86,.80,WHITE],[.13,0,GOLD]];
// cloth on the water: seams between the panels, wet sheen, small ripples from the sea's own texture, a glow of its own at night
const cloth=()=>stdMat({vertexColors:true,roughness:.34,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-40},{key:'floats',
 vpars:'attribute vec2 aP;varying vec2 vF;varying vec3 vW9;\n',vert:'vF=aP;vW9=(modelMatrix*vec4(transformed,1.)).xyz;\n',fpars:'uniform sampler2D uWaterN;varying vec2 vF;varying vec3 vW9;\n',
 frag:'float fd=length(vViewPosition),fk=1.-smoothstep(60.,260.,fd);float sx=abs(fract(vF.x)-.5)*2.,seam=smoothstep(.955,.975,sx)*fk;vec2 wn=texture2D(uWaterN,vW9.xz*.045+uTime*.012).xy+texture2D(uWaterN,vW9.zx*.11-uTime*.02).xy-1.;diffuseColor.rgb*=1.-.35*seam;diffuseColor.rgb*=.93+.9*wn.x*fk;diffuseColor.a=mix(.93,.80,fk)*(1.-.75*seam);\n',
 normal:'normal=normalize(normal+(viewMatrix*vec4(wn.x,0.,wn.y,0.)).xyz*.95*fk);\n',emis:'totalEmissiveRadiance+=diffuseColor.rgb*(.05+.30*uNight);\n'});
// the arrows over the middle: always turned to the viewer, thinning out upward
const COL_V='uniform vec2 uS;varying vec2 v;varying vec3 vR;void main(){vec4 o=modelMatrix*vec4(0.,0.,0.,1.);vec3 d=cameraPosition-o.xyz;vec2 r=normalize(vec2(d.z,-d.x)+1e-5);v=vec2(position.x*2.,uv.y);vec3 p=o.xyz+vec3(r.x,0.,r.y)*position.x*uS.x;p.y+=(position.y+.5)*uS.y;vR=p-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}';
const COL_F=`uniform float uTime,uO,uN;uniform vec2 uS;uniform vec3 uCol;varying vec2 v;varying vec3 vR;
void main(){float x=abs(v.x),y=v.y*uS.y/uS.x,top=1.-smoothstep(.55,1.,v.y),q=y+uTime*.55-x*.42,f=fract(q),w=max(fwidth(q),.012);
 float ch=smoothstep(.30-w,.30+w,f)*(1.-smoothstep(.62-w,.62+w,f))*(1.-smoothstep(.80-w*2.,.80+w,x))*smoothstep(.0,.05,v.y);
 float ed=smoothstep(.22-w,.22+w,f)*(1.-smoothstep(.70-w,.70+w,f))*(1.-smoothstep(.90-w*2.,.90+w,x))*smoothstep(.0,.05,v.y);
 float gl=exp(-x*x*5.)*(.16+.34*pow(1.-v.y,3.));float a=(ed*.42+ch*.5)*top*uO,g=gl*top*uO;
 vec3 c=mix(vec3(.03,.09,.17),uCol*(1.15+.5*uN),ch);gl_FragColor=vec4(c*a+uCol*g*.7,min(1.,a+g*.25));}`;
export class Arrows{
 constructor(c='#ffc21a'){this.k=0;this.u={uTime:U.uTime,uO:{value:0},uN:U.uNight,uS:{value:new THREE.Vector2(20,110)},uCol:{value:new THREE.Color(c)}};
  this.g=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:this.u,vertexShader:COL_V,fragmentShader:COL_F}));this.g.renderOrder=5.1;this.g.frustumCulled=false;this.g.position.y=2.5}
 // they fade as the craft (d away) comes down onto a spot of radius r; cd: how far off the viewer is
 update(dt,on,d,r,cd){const want=on?ss(r*.55,r*2.2,d):0;this.k+=(want-this.k)*Math.min(1,dt*4+(dt?0:1));this.u.uO.value=this.k;this.g.visible=this.k>.01;this.u.uS.value.set(clamp(cd*.07,11,44),clamp(cd*.36,62,240))}
}
export class FloatTarget{
 // L: {x,z,r}; full: the last landing (bullseye), otherwise a ring to touch
 constructor(w,L,full=true){this.w=w;this.L=L;this.full=full;this.g=new THREE.Group();this.g.position.set(L.x,0,L.z);const r=L.r,seg=Math.max(40,Math.round(r*1.3)),P=[],C=[],A=[],I=[];const wet=(x,z)=>w.hf.at(L.x+x,L.z+z)<-.45;
  for(const [a,b,c] of full?FULL:TOUCH){const n=Math.max(1,Math.ceil((a-b)*r/2.6));for(let k=0;k<=n;k++)for(let s=0;s<=seg;s++){const q=lerp(a,b,k/n)*r,t=s/seg*TAU;P.push(Math.cos(t)*q,0,Math.sin(t)*q);C.push(...c);A.push(s/seg*Math.max(6,Math.round(TAU*a*r/9)),k/n)}const o=P.length/3-(n+1)*(seg+1);for(let k=0;k<n;k++)for(let s=0;s<seg;s++){const i=o+k*(seg+1)+s,q=[i,i+1,i+seg+1,i+seg+2];if(q.every(j=>wet(P[j*3],P[j*3+2])))I.push(q[0],q[3],q[1],q[0],q[2],q[3])}}
  const G=this.geo=new THREE.BufferGeometry();this.P=new THREE.Float32BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage);G.setAttribute('position',this.P);this.N=new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3).setUsage(THREE.DynamicDrawUsage);G.setAttribute('normal',this.N);G.setAttribute('color',new THREE.Float32BufferAttribute(C,3));G.setAttribute('aP',new THREE.Float32BufferAttribute(A,2));G.setIndex(I);
  this.mat=new THREE.Mesh(G,cloth());this.mat.renderOrder=1.2;this.mat.receiveShadow=true;this.mat.frustumCulled=false;this.g.add(this.mat);
  // buoys round the edge, each with a lamp; every one floats by itself
  this.fl=[];const n=Math.max(12,Math.round(TAU*r/9)/2|0)*2,mk=c=>{const b=new B();b.solid=false;b.mt=-1;b.sph(0,.25,0,full?1.15:.95,c,{seg:14,sy:.82});b.cyl(0,.9,0,.42,.30,.35,'#23303c',{seg:10});b.em=-3;b.sph(0,1.4,0,.24,full?'#ffb0a0':'#ffe39a',{seg:8});b.em=0;return b.mesh(propMat)},M=[mk(full?'#e2331f':'#ffc21a'),mk('#fff8ea')];
  for(let i=0;i<n;i++){const a=(i+.5)/n*TAU,x=Math.cos(a)*r*1.025,z=Math.sin(a)*r*1.025;if(!wet(x,z))continue;const m=i<2?M[i]:new THREE.Mesh(M[i%2].geometry,M[i%2].material);m.castShadow=true;m.position.set(x,0,z);this.fl.push(m);this.g.add(m)}
  // four towers, tall enough to be seen from far out and wide enough apart to fly between
  if(full){const b=new B();b.solid=false;b.mt=-1;const H=11,k=6;for(let i=0;i<k;i++){const y0=H*i/k,y1=H*(i+1)/k,q=y=>1.5*(1-y/H*.62);b.cyl(0,y0,0,q(y1),q(y0),y1-y0,i%2?'#fff8ea':'#e2331f',{seg:18})}b.tor(0,.15,0,1.75,.5,'#23303c',{rx:Math.PI/2,seg:20});b.em=-3;b.sph(0,H+.25,0,.55,'#ffcf5a',{seg:12});b.em=0;const t=b.mesh(propMat);
   for(let i=0;i<4;i++){const a=(i+.5)/4*TAU,x=Math.cos(a)*r*1.12,z=Math.sin(a)*r*1.12;if(!wet(x,z))continue;const m=i?new THREE.Mesh(t.geometry,t.material):t;m.castShadow=true;m.position.set(x,0,z);m.userData.tall=1;this.fl.push(m);this.g.add(m)}}
  // lamps glow at night: one sprite each is plenty
  this.lamps=this.fl.filter((_,i)=>i%2===0||this.fl[i].userData.tall).map(m=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:full?'#ff9a6a':'#ffd76a',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));s.position.y=m.userData.tall?11.25:1.4;s.scale.setScalar(m.userData.tall?9:4.5);m.add(s);return s});
  this.arrows=new Arrows(full?'#ffc21a':'#ffd76a');this.g.add(this.arrows.g);this.sink=0;this.t=9}
 // next: this is where to go now; p: the craft; gone: it has been used and drops out of sight
 update(dt,cam,{next=true,p,gone=false,play=true}){const {w,L}=this,S=w.sea,d=p?hyp(p.x-L.x,p.z-L.z):999,cd=cam?hyp(cam.x-L.x,cam.z-L.z):0;if(gone){this.sink+=dt;if(this.sink>1.8){this.g.visible=false;return}}else{this.sink=0;this.g.visible=true}
  const far=clamp((cd-60)/900),lift=.10+far*.5,sk=this.sink*this.sink*1.5,A=this.P.array,N=this.N.array;
  // the cloth follows the waves; far away every few frames is enough
  if((this.t+=1)>(cd>700?8:cd>260?3:1)||!this.done){this.t=0;this.done=1;const H=S?(x,z)=>S.at(L.x+x,L.z+z):()=>0,e=2.2;for(let i=0;i<A.length;i+=3){const x=A[i],z=A[i+2],h=H(x,z);A[i+1]=h+lift-sk;if(cd<400){N[i]=(h-H(x+e,z))/e;N[i+2]=(h-H(x,z+e))/e}}this.P.needsUpdate=true;if(cd<400)this.N.needsUpdate=true;
   for(const m of this.fl){const x=m.position.x,z=m.position.z,h=H(x,z);m.position.y=h-sk;m.rotation.z=clamp((h-H(x+2,z))/2,-.3,.3)*(m.userData.tall?.5:1);m.rotation.x=-clamp((h-H(x,z+2))/2,-.3,.3)*(m.userData.tall?.5:1)}}
  const nk=U.uNight.value;for(const s of this.lamps){s.visible=nk>.05||s.parent.userData.tall;s.material.opacity=lerp(.18,.85,nk)}
  this.arrows.update(dt,play&&!gone&&next,d,L.r,cd)}
 dispose(){this.g.traverse(o=>{o.geometry?.dispose();if(o.material&&o.material!==propMat)o.material.dispose()})}
}
