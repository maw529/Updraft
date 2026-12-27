// The caves: a limestone passage dissolved out of the mountain, with halls, domes, side passages and everything water leaves behind.
// One formula describes the hollow. The rock wall is meshed from it, the hillside is cut open by it on the graphics card, and flying into rock is measured with it.
import * as THREE from 'three';
import {U,stdMat} from './gfx.js';
import {TAU,clamp,lerp,rng,hyp,ss,fbm,noise} from './util.js';
const K=3.5;
// slow waves in the rock, written once for here and once for the shader below. At most 2.3 m either way
const wave=(x,y,z)=>1.1*Math.sin(x*.21+1.7*Math.sin(y*.17))*Math.sin(z*.23+y*.11)+.7*Math.sin(x*.53+z*.41)*Math.sin(y*.47+z*.3)+.5*Math.sin(x*.9-z*.7+y*.6)*Math.sin(y*.8+x*.5);
export class Cavern{
 constructor(w){this.hf=w.hf;const T=w.def.tunnel.pts,hf=w.hf,o=this.o=w.def.tunnel.cave||{},r=rng(w.def.seed*13+5),n=T.length-1;
  // the way through, every 6 m
  const P=[];let acc=0;for(let i=0;i<n;i++){const a=T[i],b=T[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);for(;acc<l;acc+=6){const t=acc/l;P.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t),i+t])}acc-=l}P.push([...T[n],n]);
  // the mouths are where the mountain first stands over it
  const over=p=>hf.at(p[0],p[2])>p[1]+15;let A=P.findIndex(over),B=P.findLastIndex(over);A=Math.max(0,A-1);B=Math.min(P.length-1,B+1);this.P=P;this.A=A;this.B=B;this.len=(B-A)*6;
  const S=this.S=[],cap=(x,z,y,q)=>Math.min(q,(hf.at(x,z)-y-6)*.92),dir=i=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=hyp(b[0]-a[0],b[2]-a[2])||1;return [(b[0]-a[0])/l,(b[2]-a[2])/l]};
  const wide=i=>{const f=(i-A)/(B-A);let q=14.2+3.4*noise(i*.17+3,w.def.seed)+1.8*noise(i*.43,9);for(const [c,s,h] of o.halls||[])q+=h*Math.exp(-(((f-c)/s)**2));return q};
  for(let i=A;i<=B;i++){const p=P[i],e=Math.min(i-A,B-i),q=e<5?lerp(14.5,wide(i),e/5):cap(p[0],p[2],p[1],wide(i));const rr=Math.max(12.6,q-1.6);S.push([p[0],p[1]+(rr-13)*.35,p[2],rr]);
   const [dx,dz]=dir(i),nx=-dz,nz=dx;
   // the openings follow the cracks in the cliff: broad at the water, one side undercut, a cleft running up from the arch
   if(e<5){if(o.plain&&B-i<5)continue;const s=i-A<5?1:-1,k=1-e*.13;if(e>0)S.push([p[0]+nx*s*(9.5+e*.5),p[1]-6.5,p[2]+nz*s*(9.5+e*.5),9.6*k+1],[p[0]-nx*s*8,p[1]-4.5+e,p[2]-nz*s*8,8.4*k+1]);if(e<4)S.push([p[0]-nx*s*(4.5+e*.7),p[1]+12.5+e*.6,p[2]-nz*s*(4.5+e*.7),6.4*k]);if(e<3)S.push([p[0]-nx*s*(7.5+e),p[1]+19-e,p[2]-nz*s*(7.5+e),3.6*k]);continue}
   // cross-sections are never round: alcoves low down, and domes dissolved into the roof
   if(r()<.42){const s=r()<.5?-1:1,a=5+r()*5.5,d=rr*.72+a*.45;S.push([p[0]+nx*s*d,p[1]-3+r()*7,p[2]+nz*s*d,a])}
   if(r()<.26){const a=4+r()*4.5,x=p[0]+nx*(r()-.5)*rr,z=p[2]+nz*(r()-.5)*rr,y=p[1]+rr*.75+r()*4;if(hf.at(x,z)>y+a+6)S.push([x,y,z,a])}}
  // side passages that lead off into the dark
  this.side=[];const ns=Math.round(this.len/130);for(let k=0;k<ns;k++){const i=Math.round(lerp(A+9,B-9,(k+.3+r()*.4)/ns)),p=P[i],[dx,dz]=dir(i);let s=k%2?-1:1,x=p[0],y=p[1]-2,z=p[2],h=Math.atan2(-dz*s,dx*s)+(r()-.5)*.7,q=[];for(let j=0;j<15;j++){x+=Math.cos(h)*5;z+=Math.sin(h)*5;y+=(r()-.35)*1.3;h+=(r()-.5)*.55;const a=Math.max(3.4,8.4-j*.28+(r()-.5)*2);if(hf.at(x,z)<y+a+7)break;if(j>1)S.push([x,y,z,a]);q.push([x,y,z,a])}if(q.length>6)this.side.push(q)}
  // where the roof has fallen in, daylight comes down a shaft
  this.sky=[];for(const f of o.sky||[]){const i=Math.round(lerp(A,B,f)),p=P[i],top=hf.at(p[0],p[2]);for(let y=p[1]+10;y<top+8;y+=7)S.push([p[0]+Math.sin(y*.13)*1.5,y,p[2]+Math.cos(y*.11)*1.5,6.2+2.2*ss(p[1]+30,p[1]+8,y)]);this.sky.push([p[0],top,p[2]])}
  // spheres that open the hillside, for the shader: ten for each mouth, four for a shaft
  const pick=a=>a.map(q=>S[q]).filter(Boolean);const ord=(p,m)=>S.map((s,i)=>[Math.hypot(s[0]-p[0],s[1]-p[1],s[2]-p[2]),i]).sort((a,b)=>a[0]-b[0]).slice(0,m).map(a=>S[a[1]]);
  this.mouths=[P[A],P[B]];this.holes=[...ord(P[A],10),...ord(P[B],10),...(this.sky[0]?ord([this.sky[0][0],this.sky[0][1]-2,this.sky[0][2]],4):[])];
  // a grid to find the few spheres that matter near a point
  this.G=new Map();const C=this.C=12;for(const s of S){const e=s[3]+15;for(let x=Math.floor((s[0]-e)/C);x<=(s[0]+e)/C;x++)for(let y=Math.floor((s[1]-e)/C);y<=(s[1]+e)/C;y++)for(let z=Math.floor((s[2]-e)/C);z<=(s[2]+e)/C;z++){const k=x*4e6+y*2e3+z;let a=this.G.get(k);if(!a)this.G.set(k,a=[]);a.push(s)}}
  // the path in a grid as well
  this.H=new Map();P.forEach((p,i)=>{for(let x=-6;x<=6;x++)for(let z=-6;z<=6;z++){const k=(Math.floor(p[0]/16)+x)*4e3+Math.floor(p[2]/16)+z;let a=this.H.get(k);if(!a)this.H.set(k,a=[]);a.push(i)}});this.rocks=[]}
 // nearest point of the way through: index
 near(x,y,z){const a=this.H.get(Math.floor(x/16)*4e3+Math.floor(z/16));if(!a)return -1;let b=-1,bd=1e9;for(const i of a){const p=this.P[i],d=(p[0]-x)**2+(p[1]-y)**2*.5+(p[2]-z)**2;if(d<bd){bd=d;b=i}}return b}
 // sand and silt: how high the dry floor lies. Under -3 there is only water
 floorY(x,z,i){const c=this.P[i][1],e=Math.min(i-this.A,this.B-i);return lerp(-20,c-12.8+.5*fbm(x*.05,z*.05,2),ss(13.2,15.2,c)*ss(6,12,e))}
 // under 0 is air, over 0 is rock; roughly in metres
 f(x,y,z){const C=this.C,a=this.G.get(Math.floor(x/C)*4e6+Math.floor(y/C)*2e3+Math.floor(z/C));if(!a)return 14;let s=0;for(const q of a){const dx=x-q[0],dy=y-q[1],dz=z-q[2];s+=Math.exp((q[3]-Math.sqrt(dx*dx+dy*dy+dz*dz))/K)}let d=-K*Math.log(s+1e-12)+wave(x,y,z);const i=y<12?this.near(x,y,z):-1;if(i>=0){const c=this.P[i][1];if(c>13.2){const g=this.floorY(x,z,i)-y,h=clamp(.5+.5*(g-d)/2.2);d=lerp(d,g,h)+2.2*h*(1-h)}}return d}
 n(x,y,z,o=[0,0,0],e=.6){const a=this.f(x+e,y,z)-this.f(x-e,y,z),b=this.f(x,y+e,z)-this.f(x,y-e,z),c=this.f(x,y,z+e)-this.f(x,y,z-e),l=Math.hypot(a,b,c)||1;o[0]=a/l;o[1]=b/l;o[2]=c/l;return o}
 // from a point in the air along a direction to the rock
 cast(x,y,z,dx,dy,dz,m=80){let t=0;for(let k=0;k<60&&t<m;k++){const d=this.f(x+dx*t,y+dy*t,z+dz*t);if(d>-.06)return t;t+=Math.max(.12,-d*.7)}return t}
 down(x,y,z){return y-this.cast(x,y,z,0,-1,0,60)}
 // something with radius r at a point: is it touching rock, or one of the big dripstones?
 hit(x,y,z,r){const d=this.f(x,y,z);const n=d+r>0&&d<9?this.n(x,y,z):null;if(n&&this.hf.at(x+n[0]*r,z+n[2]*r)>y+n[1]*r-.5){return {nx:-n[0],ny:-n[1],nz:-n[2],d:d+r}}
  for(const q of this.rocks){const dx=x-q[0],dz=z-q[2];if(dx*dx+dz*dz>64)continue;const t=clamp((y-q[1])/(q[3]-q[1])),R=lerp(q[4],q[5],t),cy=lerp(q[1],q[3],t),dy=y-cy,l=Math.hypot(dx,dy,dz);if(l<R+r)return {nx:dx/(l||1),ny:dy/(l||1),nz:dz/(l||1),d:R+r-l}}return null}
 // how far a camera can move away from a point before it meets rock
 free(x,y,z,dx,dy,dz,m,e=.8){const hf=this.hf,g=(a,b,c)=>Math.min(this.f(a,b,c),hf.at(a,c)-b+1.5);e=Math.min(e,-g(x,y,z)*.7);let t=0;for(let k=0;k<50&&t<m;k++){const d=g(x+dx*t,y+dy*t,z+dz*t);if(d>-e)return t;t+=Math.max(.1,(-d-e)*.7)}return Math.min(t,m)}
 // how much daylight reaches a point
 day(x,y,z){let m=1e9;for(const q of this.mouths)m=Math.min(m,Math.hypot(x-q[0],(y-q[1])*1.4,z-q[2]));let d=Math.exp(-Math.max(0,m-12)/26);for(const s of this.sky)d=Math.max(d,Math.exp(-hyp(x-s[0],z-s[2])/9)*.9);return d}
}
// ------------------------------------------------------------------ the look of the rock
const FP=`precision highp sampler2DArray;varying vec3 vWp,vNo;varying vec4 vQ;uniform sampler2D uDetail,uHt;uniform float uHalf;uniform sampler2DArray uAlb,uNor;uniform vec3 uMean[16];uniform vec4 uLamp;uniform vec3 uLampD,uCvA,uCvB;vec3 gB=vec3(0.);float gR=.8,gH2=0.;
// painted from three sides
vec3 t3(float l,vec3 p,float k,vec3 w){p*=k;return texture(uAlb,vec3(p.zy,l)).rgb*w.x+texture(uAlb,vec3(p.xz,l)).rgb*w.y+texture(uAlb,vec3(p.xy,l)).rgb*w.z;}
vec3 b3(float l,vec3 p,float k,vec3 w){p*=k;vec3 a=texture(uNor,vec3(p.zy,l)).rgb*2.-1.,b=texture(uNor,vec3(p.xz,l)).rgb*2.-1.,c=texture(uNor,vec3(p.xy,l)).rgb*2.-1.;return vec3(0.,a.g,a.r)*w.x+vec3(b.r,0.,-b.g)*w.y+vec3(c.r,c.g,0.)*w.z;}
vec4 s3(vec3 p,vec2 k,vec3 w){return texture2D(uDetail,p.zy*k+.37)*w.x+texture2D(uDetail,p.xz*k.x)*w.y+texture2D(uDetail,p.xy*k)*w.z;}`;
// vQ: daylight, how much dripstone covers the rock, damp hollows, kind (0 wall, 1 dripstone, 2 loose rock, 3 plants)
// the wall ends where it leaves the hill. On a cliff the drawn land can lie a step further back than the measured heights say, so the rock
// keeps a lip of about two metres in front of it: no gap shows between the two
const FR=`{vec2 hu=vWp.xz/(uHalf*2.)+.5;float h0=textureLod(uHt,hu,0.).r;if(vQ.x>.3&&vQ.w<.5&&vWp.y>h0+.5){vec2 e=vec2(2.4/(uHalf*2.),0.);float h1=max(max(textureLod(uHt,hu+e,0.).r,textureLod(uHt,hu-e,0.).r),max(textureLod(uHt,hu+e.yx,0.).r,textureLod(uHt,hu-e.yx,0.).r));if(vWp.y>h1+.5)discard;}
 vec3 N=vNo/max(length(vNo),1e-3),w=pow(abs(N)+1e-3,vec3(4.));w/=w.x+w.y+w.z;w=max(w-.05,0.);w/=w.x+w.y+w.z;vec3 p=vWp;vec4 d1=texture2D(uDetail,p.xz*.031+p.y*.023),d2=s3(p,vec2(.09,.0144),w);float big=texture2D(uDetail,p.zx*.0071+p.y*.004).r;
 float drip=clamp(vQ.y+(d1.r-.5)*.5,0.,1.);drip=smoothstep(.38,.72,drip);if(vQ.w>.5&&vQ.w<1.5)drip=1.;if(vQ.w>1.5)drip=0.;
 
#ifdef LOWC
 vec3 rk=t3(5.,p,.13,w)/uMean[5],bm=b3(5.,p,.13,w)*1.4;
#else
 vec3 rk=mix(t3(5.,p,.071,w)/uMean[5],t3(5.,p,.27,w)/uMean[5],.45),bm=b3(5.,p,.071,w)+.8*b3(5.,p,.27,w);
#endif

 // beds of limestone, each a little different, and the dark line of old floods
 float bed=p.y*.34+(d1.g-.5)*1.1+.5*sin(p.x*.013)*sin(p.z*.017),bi=floor(bed),bf=fract(bed),br=fract(sin(bi*91.7)*4375.5);vec3 c=mix(uCvA,uCvB,.25+.75*br*big*1.4)*(.82+.3*br);c*=1.-.45*smoothstep(.10,.0,bf)*(1.-abs(N.y));c*=mix(vec3(1.),rk,.85);
 float wet=1.-smoothstep(1.2,3.6,p.y+(d1.b-.5)*1.6);c=mix(c,c*vec3(.42,.40,.36),wet);c=mix(c,vec3(.035,.032,.03),smoothstep(.62,.86,d1.r+.25*big)*.55*(1.-drip));
 // smooth calcite that ran down as water: cream, honey and rust in streaks
 vec3 fl=mix(vec3(.72,.62,.46),vec3(.52,.31,.15),smoothstep(.35,.75,d2.r));fl=mix(fl,vec3(.84,.79,.68),smoothstep(.45,.7,d2.g)*.7);fl*=.80+.35*s3(p,vec2(.42,.021),w).r;c=mix(c,fl*(.85+.3*rk.g),drip);gB=mix(bm*.95,bm*.16+vec3(0.,.35*(texture2D(uDetail,vec2(p.y*1.7,p.x+p.z)*.10).r-.5),0.),drip);
 // silt and gravel on the floor
 float fl2=smoothstep(.72,.93,N.y)*(1.-drip*.8)*step(vQ.w,.5);c=mix(c,vec3(.30,.235,.155)*(.7+.6*d1.g)*mix(vec3(1.),t3(2.,p,.16,w)/uMean[2],.7),fl2);
 // moss and algae as far in as the light goes
 float mo=smoothstep(.16,.55,vQ.x)*smoothstep(.42,.70,d1.g+.25*N.y+.2*big)*(1.-smoothstep(.93,1.,vQ.x)*.4);c=mix(c,vec3(.075,.13,.028)*(.6+.9*rk.g),mo*(vQ.w>1.5?.35:.8));if(vQ.w>1.5)c*=.72;
 if(vQ.w>2.5)c=vec3(.10,.17,.05)*(.6+.8*d1.r);
 diffuseColor.rgb=c;gR=mix(mix(.88,.42,smoothstep(.35,.8,d1.b)*(1.-vQ.x)),.30,drip*.85);gR=mix(gR,.25,wet*.7);}`;
const LT=`{float dl=vQ.x*vQ.x;vec3 V=normalize(cameraPosition-vWp),N=vNo/max(length(vNo),1e-3);if(dot(N,V)<0.&&vQ.w>.5)N=-N;vec3 gn=gB-N*dot(N,gB);vec3 n=normalize(N+gn*.55);
 reflectedLight.directDiffuse*=smoothstep(.86,.99,vQ.x);reflectedLight.directSpecular*=smoothstep(.86,.99,vQ.x);reflectedLight.indirectSpecular*=dl*.6;reflectedLight.indirectDiffuse*=dl*1.25;
 float lum=dot(uHor,vec3(.33));vec3 a=diffuseColor.rgb;vec3 sky=(uHor*.55+uSunCol*.05)*dl*(.45+.55*max(0.,n.y))*(1.-.4*vQ.z);
 // glow-worms overhead, and the faint light of the water below
 float dk=1.-smoothstep(.02,.30+.6*uNight,vQ.x);vec3 gw=vec3(.045,.26,.34)*dk*(.26+.5*max(0.,n.y))*(1.-.5*vQ.z);float wl=(vQ.w<.5?1.:.25)*exp(-max(vWp.y,0.)*.30)*(.6+.4*sin(uTime*.9+vWp.x*.21)*sin(uTime*.7+vWp.z*.19));gw+=vec3(.02,.30,.34)*wl*dk*(1.-.4*n.y);gw*=mix(mix(.22,1.,uNight),1.,uInCave)*(1.05+.4*uNight);
 // the flyer's lamp: a soft cone ahead and a little spill all round
 vec3 L=uLamp.xyz-vWp;float q=length(L);L/=max(q,.01);float cone=smoothstep(.55,.95,dot(-L,uLampD));float at=uLamp.w/(1.+q*q*.0022)*exp(-q*.008)*mix(.10,1.,q*q/(q*q+200.));/* a lamp close to pale flowstone must not burn it out */float nl=max(0.,dot(n,L))*.85+.15;vec3 lc=vec3(1.,.86,.66)*(1.6+2.6*uNight)*at*(.34+2.3*cone);lc/=1.+.12*lc.r;vec3 H=normalize(L+V);float sp=pow(max(0.,dot(n,H)),mix(90.,14.,gR))*(1.-gR)*1.6;
 totalEmissiveRadiance+=a*(sky+gw+lc*nl)+lc*sp*.55+vec3(.3,.8,.9)*dk*pow(max(0.,1.-dot(n,V)),4.)*(1.-gR)*.045;}`;
export function caveMat(o){const M={cvA:{value:new THREE.Color(...o.a)},cvB:{value:new THREE.Color(...o.b)}};const m=stdMat({roughness:.8,side:o.side||THREE.FrontSide,defines:o.low?{STANDARD:'',LOWC:1}:{STANDARD:''}},{key:'cavern'+(o.side||0)+(o.low?'l':''),vpars:'attribute vec4 aQ;attribute vec4 iQ;varying vec3 vWp,vNo;varying vec4 vQ;',vert:`#ifdef USE_INSTANCING
 vWp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vNo=mat3(instanceMatrix)*(normal/max(vec3(1e-4),vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));vQ=iQ;
#else
 vWp=(modelMatrix*vec4(transformed,1.)).xyz;vNo=normal;vQ=aQ;
#endif`,fpars:FP,frag:FR,light:LT,emis:'roughnessFactor=gR;'});const h=m.onBeforeCompile;m.onBeforeCompile=s=>{h(s);s.fragmentShader=s.fragmentShader.replace('gl_FragColor.rgb=fogApply(gl_FragColor.rgb,wv);','gl_FragColor.rgb=mix(gl_FragColor.rgb*exp(-length(wv)*.004),fogApply(gl_FragColor.rgb,wv),smoothstep(.55,1.,vQ.x));');s.uniforms.uCvA=M.cvA;s.uniforms.uCvB=M.cvB};return m}
// ------------------------------------------------------------------ the rock wall, as a mesh
// the same as computeVertexNormals, a part at a time
function* vertexNormals(g){const P=g.attributes.position.array,I=g.index.array,N=new Float32Array(P.length);for(let i=0;i<I.length;i+=3){if(i%24000===23997)yield;const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,x=P[c]-P[b],y=P[c+1]-P[b+1],z=P[c+2]-P[b+2],u=P[a]-P[b],v=P[a+1]-P[b+1],w=P[a+2]-P[b+2],p=y*w-z*v,q=z*u-x*w,r=x*v-y*u;N[a]+=p;N[a+1]+=q;N[a+2]+=r;N[b]+=p;N[b+1]+=q;N[b+2]+=r;N[c]+=p;N[c+1]+=q;N[c+2]+=r}
 yield;for(let i=0;i<N.length;i+=3){if(i%60000===59997)yield;const l=1/(Math.sqrt(N[i]*N[i]+N[i+1]*N[i+1]+N[i+2]*N[i+2])||1);N[i]*=l;N[i+1]*=l;N[i+2]*=l}g.setAttribute('normal',new THREE.BufferAttribute(N,3))}
export function* wallMesh(cv,cell){const {S}=cv,B8=cell*4,blk=new Set(),kk=(x,y,z)=>x*4194304+y*2048+z,O=600;// block numbers are shifted so that they are never negative
 for(const s of S){const e=s[3]+5;for(let x=Math.floor((s[0]-e)/B8);x<=(s[0]+e)/B8;x++)for(let y=Math.floor((s[1]-e)/B8);y<=(s[1]+e)/B8;y++)for(let z=Math.floor((s[2]-e)/B8);z<=(s[2]+e)/B8;z++)blk.add(kk(x+O,y+O,z+O))}yield;
 // what is worked out is kept in small boxes: one great table would stop everything each time it grows
 const box=(T,fill)=>{const m=new Map();let q0=-1,b0=null;return (i,j,k)=>{const q=((i>>3)*2048+(j>>3))*2048+(k>>3);if(q!==q0){b0=m.get(q);if(!b0)m.set(q,b0=new T(512).fill(fill));q0=q}return b0}},cellOf=(i,j,k)=>(i&7)<<6|(j&7)<<3|k&7,vals=box(Float64Array,NaN),ids=box(Int32Array,-1);
 const pos=[],ix=[],off=2400,at=(i,j,k)=>{const b=vals(i+off,j+off,k+off),q=cellOf(i,j,k);let v=b[q];if(v!==v)v=b[q]=cv.f(i*cell,j*cell,k*cell);return v};let cnt=0;
 const E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]],cs=new Float32Array(8);
 const vert=(i,j,k)=>{const ib=ids(i+off,j+off,k+off),q=cellOf(i,j,k);let v=ib[q];if(v>=0)return v;let n=0,x=0,y=0,z=0;for(let c=0;c<8;c++)cs[c]=at(i+(c&1),j+(c>>1&1),k+(c>>2));for(const [a,b] of E){const p=cs[a],r=cs[b];if(p<0===r<0)continue;const t=p/(p-r);x+=(a&1)+((b&1)-(a&1))*t;y+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;z+=(a>>2)+((b>>2)-(a>>2))*t;n++}n=n||1;v=pos.length/3;pos.push((i+x/n)*cell,(j+y/n)*cell,(k+z/n)*cell);ib[q]=v;return v};
 for(const b of blk){const bx=Math.floor(b/4194304)-O,by=Math.floor(b%4194304/2048)-O,bz=b%2048-O;const c0=cv.f((bx+.5)*B8,(by+.5)*B8,(bz+.5)*B8);if(Math.abs(c0)>B8*2.1)continue;
  for(let i=bx*4;i<bx*4+4;i++)for(let j=by*4;j<by*4+4;j++)for(let k=bz*4;k<bz*4+4;k++){const a=at(i,j,k)<0;
   if(a!==at(i+1,j,k)<0){const q=[vert(i,j-1,k-1),vert(i,j,k-1),vert(i,j,k),vert(i,j-1,k)];a?ix.push(q[0],q[2],q[1],q[0],q[3],q[2]):ix.push(q[0],q[1],q[2],q[0],q[2],q[3])}
   if(a!==at(i,j+1,k)<0){const q=[vert(i-1,j,k-1),vert(i-1,j,k),vert(i,j,k),vert(i,j,k-1)];a?ix.push(q[0],q[2],q[1],q[0],q[3],q[2]):ix.push(q[0],q[1],q[2],q[0],q[2],q[3])}
   if(a!==at(i,j,k+1)<0){const q=[vert(i-1,j-1,k),vert(i,j-1,k),vert(i,j,k),vert(i-1,j,k)];a?ix.push(q[0],q[2],q[1],q[0],q[3],q[2]):ix.push(q[0],q[1],q[2],q[0],q[2],q[3])}}
  if((++cnt&15)===0)yield}yield;
 const n=pos.length/3,N=new Float32Array(n*3),Q=new Float32Array(n*4),t=[0,0,0];
 for(let i=0;i<n;i++){let x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];cv.n(x,y,z,t);const dl=cv.day(x,y,z),deep=1-ss(.30,.62,dl);
  // ledges between the beds and rough hollows, only ever cut away from the passage
  if(deep>0){const a=fbm(x*.11+y*.07,z*.11-y*.09,3),side=1-Math.abs(t[1]),bd=y*.34+.5*Math.sin(x*.013)*Math.sin(z*.017),led=Math.abs(((bd%1)+1)%1-.5)*2,o=deep*(Math.max(0,a+.25)*1.5+side*led*.7);x+=t[0]*o;y+=t[1]*o;z+=t[2]*o;pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z}
  N[i*3]=-t[0];N[i*3+1]=-t[1];N[i*3+2]=-t[2];const occ=clamp(1+cv.f(x-t[0]*5,y-t[1]*5,z-t[2]*5)/5);Q[i*4]=dl;Q[i*4+1]=.5+.62*noise(x*.034+7,z*.034+y*.012)+(t[1]>.5?.10:-.04);Q[i*4+2]=occ;Q[i*4+3]=0;if((i&511)===511)yield}
 yield;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);yield;yield*vertexNormals(g);
 // which way is in: the normals of the formula decide
 const G=g.attributes.normal.array;let s=0;for(let i=0;i<n*3;i+=3)s+=G[i]*N[i]+G[i+1]*N[i+1]+G[i+2]*N[i+2];if(s<0){const I=g.index.array;for(let i=0;i<I.length;i+=3){const q=I[i+1];I[i+1]=I[i+2];I[i+2]=q}yield*vertexNormals(g)}yield;
 g.setAttribute('aQ',new THREE.BufferAttribute(Q,4));return g}
// ------------------------------------------------------------------ what water built
const lathe=(f,h,seg=11,ring=16,sq=0)=>{const g=new THREE.CylinderGeometry(1,1,1,seg,ring,false),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),t=P.getY(i)+.5,z=P.getZ(i),a=Math.atan2(z,x),k=hyp(x,z)>1e-4?f(t,a):0;P.setXYZ(i,Math.cos(a)*k,t*h,Math.sin(a)*k*(1-sq))}g.computeVertexNormals();return g};
const rib=(a,t,s)=>1+.10*Math.sin(a*3+s)+.07*Math.sin(a*7+t*3+s*2)+.05*Math.sin(t*41+s)+.05*Math.sin(t*17+a*2);
const SHAPES={
 // t runs from the tip (0) to the roof (1), one unit long and one unit wide at the root
 tite:[0,1,2].map(s=>()=>lathe((t,a)=>Math.max(.012,(.10*Math.pow(t,.35)+.9*Math.pow(t,[2.2,1.4,3.4][s]))*rib(a,t,s*2.1)),1,11,18)),
 mite:[0,1,2].map(s=>()=>lathe((t,a)=>{const q=1-t;return Math.max(0,(Math.pow(q,[.55,.75,.4][s])*.72+.28*Math.pow(q,4))*rib(a,t*.7,s*1.7+4))},1,11,16)),
 col:[0,1].map(s=>()=>lathe((t,a)=>(.42+.58*Math.pow(Math.abs(t*2-1),3)+.06*Math.sin(t*23+s))*rib(a,t,s*3+1),1,14,26)),
 // a curtain: a thin folded sheet hanging along a crack
 veil:[0,1].map(s=>()=>{const nu=26,nv=9,P=[],I=[];for(const b of[1,-1])for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,len=(.45+.55*Math.sin(u*Math.PI)**.6)*(.8+.2*Math.sin(u*13+s));P.push((u-.5),1-v*len,(.075*Math.sin(u*17+s*2)*v+.035*Math.sin(u*31+v*2)*v)+b*.012*(1-v*.6))}for(const b of[0,1])for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const o=b*(nu+1)*(nv+1),a=o+j*(nu+1)+i,c=a+nu+1;b?I.push(a,a+1,c,a+1,c+1,c):I.push(a,c,a+1,a+1,c,c+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}),
 // a handful of soda straws
 straw:[()=>{const P=[],I=[],r=rng(9);for(let k=0;k<17;k++){const x=(r()-.5)*2,z=(r()-.5)*2,l=.35+.65*r(),o=P.length/3;for(const y of[1,1-l])for(let i=0;i<5;i++){const a=i/5*TAU;P.push(x+Math.cos(a)*.018,y,z+Math.sin(a)*.018)}for(let i=0;i<5;i++){const j=(i+1)%5;I.push(o+i,o+j,o+5+i,o+j,o+5+j,o+5+i)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}],
 // flowstone: a frozen waterfall against a wall, with a fringe under each lip
 flow:[0,1].map(s=>()=>{const g=new THREE.SphereGeometry(1,34,26,0,TAU,0,Math.PI*.5),P=g.attributes.position;for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);const a=Math.atan2(z,x),st=y*5.2+.3*Math.sin(a*2+s),lip=Math.pow(1-(((st%1)+1)%1),1.7),k=(.80+.20*lip)*(1+.06*Math.sin(a*13+s)+.05*Math.sin(a*23))*(1.15-.35*y);P.setXYZ(i,x*k,y-.05*lip*Math.sin(a*17),z*k)}g.computeVertexNormals();return g}),
 // low walls of calcite that hold pools
 gour:[0,1].map(s=>()=>{const n=44,P=[],I=[],pr=[[-.10,0],[-.045,.75],[-.01,1],[.03,.96],[.05,.6],[.13,0]];for(let i=0;i<=n;i++){const u=i/n,a=(u-.5)*2.7,r=1+.10*Math.sin(u*15+s*2)+.05*Math.sin(u*37),h=Math.pow(Math.sin(u*Math.PI),.35)*(.9+.1*Math.sin(u*29));for(const [d,y] of pr)P.push(Math.sin(a)*(r+d),y*h,Math.cos(a)*(r+d));if(i<n)for(let j=0;j<pr.length-1;j++){const q=i*pr.length+j,e=q+pr.length;I.push(q,e,q+1,q+1,e,e+1)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}),
 rock:[0,1,2].map(s=>()=>{const g=new THREE.IcosahedronGeometry(1,2),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=.82+.34*fbm(x*1.3+s*9+y,z*1.3-y*.8,2);const f=v=>Math.sign(v)*Math.pow(Math.abs(v),.72);P.setXYZ(i,f(x)*k*[1,1.3,.9][s],f(y)*k*[.62,.45,.85][s],f(z)*k)}g.computeVertexNormals();return g}),
 root:[()=>{const P=[],I=[],r=rng(4);for(let k=0;k<9;k++){let x=(r()-.5)*1.4,z=(r()-.5)*1.4;const o=P.length/3,l=.4+.6*r();for(let j=0;j<=6;j++){const y=1-l*j/6,w=.05*(1-j/7);for(let i=0;i<3;i++){const a=i/3*TAU;P.push(x+Math.cos(a)*w,y,z+Math.sin(a)*w)}x+=(r()-.5)*.14;z+=(r()-.5)*.14;if(j<6)for(let i=0;i<3;i++){const a=o+j*3+i,b=o+j*3+(i+1)%3;I.push(a,b,a+3,b,b+3,a+3)}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}],
};
export function* buildCave(w){const cv=w.cav,hi=w.gfx.Q.tex>0,q=clamp(w.gfx.Q.veg||.6,.3,1),o=cv.o,look={a:o.a||[.46,.41,.33],b:o.b||[.33,.27,.20]},low=!hi,mat=caveMat({...look,low}),two=caveMat({...look,low,side:THREE.DoubleSide});yield;
 const g=yield* wallMesh(cv,hi?1.7:2.4);const parts=[];
 // cut into lengths, so that only what is in sight is drawn. The rock goes first: it hides everything beyond it
 {const X=g.index.array,Y=g.attributes.position.array,L=[];for(let i=0;i<X.length;i+=3){const a=X[i]*3;let s=cv.near(Y[a],Y[a+1],Y[a+2]);if(s<0)s=cv.B;(L[s/10|0]||(L[s/10|0]=[])).push(X[i],X[i+1],X[i+2]);if(i%6000===5997)yield}yield;
  for(const l of L){if(!l)continue;const q=new THREE.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(l);const b=new THREE.Box3(),v=new THREE.Vector3();yield;for(const i of l)b.expandByPoint(v.fromArray(Y,i*3));yield;q.boundingSphere=b.getBoundingSphere(new THREE.Sphere());q.boundingBox=b;const m=new THREE.Mesh(q,mat);m.renderOrder=-2;w.add(m);parts.push([m,q.boundingSphere,420]);yield;}yield;}yield;
 const I={},put=(k,s,M,dl,cover,occ,kind)=>{const c=Math.max(0,cv.near(M.elements[12],M.elements[13],M.elements[14]))/8|0,a=I[k+s+'_'+c]||(I[k+s+'_'+c]={k,s,m:[],q:[]});a.m.push(M);a.q.push(dl,cover,occ,kind)};const r=rng(w.def.seed*7+1),V=(...a)=>new THREE.Vector3(...a),up=V(0,1,0),E=new THREE.Euler(),Q=new THREE.Quaternion(),mat4=(p,qt,s)=>new THREE.Matrix4().compose(p,qt,s),n=[0,0,0];yield;
 const {P,A,B}=cv,clear=(x,y,z)=>{const i=cv.near(x,y,z);if(i<0)return 99;let b=1e9;for(let k=Math.max(0,i-2);k<=Math.min(P.length-1,i+2);k++)b=Math.min(b,Math.hypot(P[k][0]-x,P[k][1]-y,P[k][2]-z));return b};
 const spread=(i,m)=>{const p=P[i];return [p[0]+(r()-.5)*m,p[1],p[2]+(r()-.5)*m]};let made=0;
 // dripstone, in groups below the cracks where water comes through
 for(let i=A+3;i<=B-3;i++){const e=Math.min(i-A,B-i),many=.5+.5*noise(i*.21+11,3),c0=P[i],N=Math.round((6+30*Math.max(0,many-.25))*q*ss(2,9,e));yield;
  const cr=noise(i*.13,71)*Math.PI*2,cx=Math.cos(cr),cz=Math.sin(cr),mx=(r()-.5)*18,mz=(r()-.5)*18;yield;
  for(let k=0;k<N;k++){const t=(r()-.5)*26,s=(r()+r()-1)*3.2,x=c0[0]+mx+cx*t-cz*s,z=c0[2]+mz+cz*t+cx*s;yield;let y=c0[1];if(cv.f(x,y,z)>-1.5)continue;const u=cv.cast(x,y,z,0,1,0,50),top=y+u;cv.n(x,top-.1,z,n);if(n[1]<.45)continue;const bot=cv.down(x,y,z),gap=top-Math.max(0,bot),dl=cv.day(x,top,z);if(top>w.hf.at(x,z)-4||dl>.72)continue;
   let L=Math.min(gap*.8,(.8+5.5*Math.pow(r(),2.2))*(1+.9*Math.max(0,many)));yield;const dry=bot>.4;
   // nothing hangs into the space people fly through
   while(L>.6&&clear(x,top-L,z)<11.4)L*=.8;let R=Math.min(L*.24,.16+L*.11+r()*.25);
   if(dry&&gap<17&&clear(x,(top+bot)/2,z)>11.8&&r()<.45){const cR=.5+r()*.9;put('col',r()*2|0,mat4(V(x,bot-.7,z),Q.setFromEuler(E.set(0,r()*7,0)).clone(),V(cR,top-bot+1.6,cR)),dl,.9,.3,1);cv.rocks.push([x,bot,z,top,cR*.8,cR*.8]);continue}yield;
   put('tite',r()*3|0,mat4(V(x,top-L+.5,z),Q.setFromEuler(E.set((r()-.5)*.08,r()*7,(r()-.5)*.08)).clone(),V(R,L+.3,R)),dl,.9,.25,1);yield;if(L>3.5)cv.rocks.push([x,top-L,z,top,.15,R*.9]);made++;
   if(r()<.30)put('straw',0,mat4(V(x+(r()-.5)*3,top-1.1,z+(r()-.5)*3),Q.setFromEuler(E.set(0,r()*7,0)).clone(),V(1.1,1.5+r(),1.1)),dl,.9,.2,1);yield;
   if(dry&&r()<.62){let h=Math.min(gap-L-.5,L*(.35+.5*r()));while(h>.4&&clear(x,bot+h,z)<11.6)h*=.75;if(h>.35){const R2=Math.max(.22,R*(.95+r()*.6));put('mite',r()*3|0,mat4(V(x,bot-.35,z),Q.setFromEuler(E.set(0,r()*7,0)).clone(),V(R2,h+.4,R2)),dl,.9,.3,1);if(h>2.5)cv.rocks.push([x,bot,z,bot+h,R2*.8,.2])}yield;}yield;}yield;
  // curtains along the crack
  if(r()<.5*q&&e>5){const t=(r()-.5)*20,x=c0[0]+mx+cx*t,z=c0[2]+mz+cz*t;if(cv.f(x,c0[1],z)<-2){const top=c0[1]+cv.cast(x,c0[1],z,0,1,0,50);let H=2+r()*3.5;while(H>.8&&clear(x,top-H,z)<11.8)H*=.8;if(H>1&&cv.day(x,top,z)<.6)put('veil',r()*2|0,mat4(V(x,top-H+.5,z),Q.setFromEuler(E.set(0,-cr,0)).clone(),V(3+r()*4,H,3)),cv.day(x,top,z),.9,.25,1);yield;}yield;}yield;
  // flowstone on the walls
  if(r()<.42&&e>4){const a=r()*TAU,dx=Math.cos(a),dz=Math.sin(a),y=c0[1]-3+r()*9,t=cv.cast(c0[0],y,c0[2],dx,0,dz,60);yield;if(t>13&&t<40){const x=c0[0]+dx*t,z=c0[2]+dz*t,b=Math.max(-1.5,cv.down(x-dx*1.2,y,z-dz*1.2)),h=y+3+r()*5-b,s=2.2+r()*2.8;yield;if(b<2.5&&clear(x-dx*s*.8,y,z-dz*s*.8)>11.6)put('flow',r()*2|0,mat4(V(x+dx*s*.25,b-.9,z+dz*s*.25),Q.setFromEuler(E.set(0,r()*7,0)).clone(),V(s,h,s)),cv.day(x,y,z),.95,.25,1);yield;}yield;}yield;
  // pools behind low rims where the floor is dry
  if(c0[1]>14.6&&r()<.55){const [x,,z]=spread(i,22),b=cv.down(x,c0[1],z);if(b>.8&&cv.f(x,b+1,z)<-.5){const a=r()*7,s0=2.4+r()*2;for(let k=0;k<4;k++){const X=x+Math.sin(a)*k*1.7,Z=z+Math.cos(a)*k*1.7,y=cv.down(X,c0[1],Z);put('gour',k&1,mat4(V(X,y-.12-k*.02,Z),Q.setFromEuler(E.set(0,a+(r()-.5)*.5,0)).clone(),V(s0*(1+k*.13),.62+r()*.25,s0*(1+k*.13))),cv.day(X,y,Z),.95,.3,1);yield;}yield;}yield;}yield;
  // blocks that fell from the roof
  const nb=(noise(i*.31,40)>.25?5:1);for(let k=0;k<nb;k++){const [x,,z]=spread(i,30);if(cv.f(x,c0[1],z)>-1)continue;const b=cv.down(x,c0[1],z);if(b<-4)continue;const s=.5+2.1*Math.pow(r(),2.5);if(clear(x,b+s,z)<11)continue;put('rock',r()*3|0,mat4(V(x,b+s*.15,z),Q.setFromEuler(E.set(r()*.5,r()*7,r()*.5)).clone(),V(s,s,s)),cv.day(x,b,z),.2,.35,2);yield;}yield;
  if((i&3)===0)yield;yield;}yield;
 // the mouths: broken rock along the lip and at the foot, roots and creepers hanging over the edge
 for(const [mi,p] of cv.mouths.entries()){const a=P[mi?B-3:A+3],dx=p[0]-a[0],dz=p[2]-a[2],l=hyp(dx,dz)||1,ox=dx/l,oz=dz/l,nx=-oz,nz=ox;yield;
  for(let k=0;k<150;k++){const an=r()*Math.PI*1.16-.25,ca=Math.cos(an),sa=Math.sin(an);// outwards from the middle of the opening to where the cave meets the hillside
   let hitp=null;for(let s=-14;s<34;s+=1.1){const bx=a[0]+ox*s,bz=a[2]+oz*s,t=cv.cast(bx,p[1],bz,nx*ca,sa,nz*ca,40);const x=bx+nx*ca*t,y=p[1]+sa*t,z=bz+nz*ca*t;if(w.hf.at(x,z)<y+.8){hitp=[x,y,z];break}yield;}yield;if(!hitp)continue;const [x,y,z]=hitp;
   const low=sa<.12,s=.5+2.0*Math.pow(r(),2.6);if(low&&r()<.6)put('rock',k%3,mat4(V(x-nx*ca*r()*3+ox*r()*9,(r()-.75)*s,z-nz*ca*r()*3+oz*r()*9),Q.setFromEuler(E.set(r()*3,r()*7,r()*3)).clone(),V(s,s,s)),1,.1,.2,2);yield;
   if(sa>.5&&noise(an*2.6+mi*9,4)>.02)for(let j=0;j<2;j++){const L=1.5+r()*r()*11;put('root',0,mat4(V(x+(r()-.5)*2.5,y-L+1.8,z+(r()-.5)*2.5),Q.setFromEuler(E.set(0,r()*7,0)).clone(),V(.9+r(),L,.9+r())),1,.1,.2,3)}yield;}
  yield}yield;
 for(const s of cv.sky)for(let k=0;k<46;k++){const a=k/46*TAU,y=s[1]-3-r()*3;const t=cv.cast(s[0],y,s[2],Math.cos(a),0,Math.sin(a),20),L=4+r()*13;put('root',0,mat4(V(s[0]+Math.cos(a)*(t-.5),y-L+1,s[2]+Math.sin(a)*(t-.5)),Q.setFromEuler(E.set(0,r()*7,0)).clone(),V(1.4,L,1.4)),1,.1,.2,3)}
 yield;const forms={};for(const k in I){const a=I[k],ge=(forms[a.k+a.s]||(forms[a.k+a.s]=SHAPES[a.k][a.s]())).clone(),m=new THREE.InstancedMesh(ge,a.k==='veil'||a.k==='root'||a.k==='straw'||a.k==='gour'?two:mat,a.m.length);yield;ge.setAttribute('iQ',new THREE.InstancedBufferAttribute(new Float32Array(a.q),4));yield;a.m.forEach((M,i)=>m.setMatrixAt(i,M));m.computeBoundingSphere();m.renderOrder=-1;w.add(m);parts.push([m,m.boundingSphere,{straw:55,gour:80,mite:110,rock:130}[a.k]||190]);yield;}yield;
 w.caveParts=parts;w.anim(()=>{const c=w.cam?.position;if(c)for(const [m,s,d] of parts)m.visible=c.distanceTo(s.center)-s.radius<d});
 yield* worms(w,cv,r,q);yield;
 // a shaft of daylight, with dust in it
 for(const s of cv.sky){const b=cv.down(s[0],P[A][1]+6,s[2]),H=s[1]-Math.max(0,b),ge=new THREE.CylinderGeometry(6.5,9.5,H,28,1,true);yield;const m=new THREE.Mesh(ge,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{...U},vertexShader:'varying vec3 w,n;varying float h;void main(){h=uv.y;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'varying vec3 w,n;varying float h;uniform vec3 uSunCol,uHor;uniform float uTime;uniform sampler2D uDetail;void main(){vec3 v=normalize(cameraPosition-w);float f=pow(abs(dot(normalize(vec3(v.x,0.,v.z)+1e-4),n)),2.2);float d=texture2D(uDetail,vec2(atan(n.x,n.z)*.7,w.y*.004-uTime*.004)).r;f*=smoothstep(2.,22.,distance(cameraPosition,w));gl_FragColor=vec4((uSunCol*.05+uHor*.10)*f*(.35+.9*d)*smoothstep(0.,.12,h)*(.35+.65*h),1.);}'}));yield;m.position.set(s[0],Math.max(0,b)+H/2,s[2]);m.renderOrder=5;w.add(m);yield;}yield;}
// Glow-worms: thousands of steady blue-green points on the dark parts of the roof, their sticky threads, and all of it again in the still water
function* worms(w,cv,r,q){const P=[],C=[],T=[],TC=[];const {A,B}=cv;for(let i=A+7;i<=B-7;i++){const c=cv.P[i],m=.5+.5*noise(i*.11+5,21);const N=Math.round(120*q*ss(.2,.8,m));for(let k=0;k<N;k++){const a=r()*TAU,e=.15+r()*1.4,dx=Math.cos(a)*Math.cos(e),dy=Math.sin(e),dz=Math.sin(a)*Math.cos(e),t=cv.cast(c[0],c[1],c[2],dx,dy,dz,60),x=c[0]+dx*t,y=c[1]+dy*t,z=c[2]+dz*t;yield;if(t>58||cv.day(x,y,z)>.10||noise(x*.09,z*.09+y*.05)<-.12)continue;const b=.35+.65*Math.pow(r(),2);P.push(x-dx*.3,y-dy*.3-.1,z-dz*.3);C.push(b);if(k%3===0){const L=.4+r()*1.1;T.push(x-dx*.3,y-dy*.3,z-dz*.3,x-dx*.3,y-dy*.3-L,z-dz*.3);TC.push(b,.1)}yield;}yield;if((i&3)===0)yield;yield;}yield;
 if(!P.length)return;const mk=mir=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('b',new THREE.Float32BufferAttribute(C,1));const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...U,uPx:w.gfx.pxU||(w.gfx.pxU={value:1})},vertexShader:'attribute float b;varying float k;uniform float uTime,uPx,uInCave,uNight;void main(){vec3 p=position;'+(mir?'p.y=-p.y;if(cameraPosition.y>.2){float t=(cameraPosition.y-.12)/(cameraPosition.y-p.y);p=mix(cameraPosition,p,t);}p.x+=.05*sin(uTime*1.3+p.z*3.);':'')+'vec4 v=viewMatrix*vec4(p,1.);float d=distance(cameraPosition,position);k=mix(mix(.3,1.,uNight),1.,uInCave)*b*(1.25+.5*uNight)*(.86+.14*sin(uTime*.7+position.x*3.+position.z))*'+(mir?'.42':'1.')+'*exp(-d*.0045);gl_PointSize=clamp(b*uPx*'+(mir?'.42':'.46')+'/d,1.8,30.);gl_Position=projectionMatrix*v;}',fragmentShader:'varying float k;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float c=exp(-r*9.)*1.5+exp(-r*2.6)*.30;gl_FragColor=vec4(vec3(.16,.80,1.)*c*k,1.);}'}));m.frustumCulled=false;m.renderOrder=mir?4:3;w.add(m)};mk(0);mk(1);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(T,3));g.setAttribute('b',new THREE.Float32BufferAttribute(TC,1));const l=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute float b;varying float k;void main(){vec4 v=viewMatrix*vec4(position,1.);k=b*smoothstep(46.,8.,-v.z);gl_Position=projectionMatrix*v;}',fragmentShader:'varying float k;void main(){gl_FragColor=vec4(vec3(.12,.45,.55)*k*.5,1.);}'}));yield;l.frustumCulled=false;l.renderOrder=3;w.add(l)}
