// Fine relief for the land: water-worn gullies and ridges worked out from the height map on the graphics card once per island.
// The result is a picture of slopes (xz of the normal), hollows and run-off that the ground shader lights and colours by.
// Only the look changes; the ground a pilot lands on is still the height map.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {strips} from './sunbake.js';
const V='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const COMMON=`varying vec2 v;uniform sampler2D uH;uniform float uSize,uN;
 // smooth (bicubic) reading of the height map, so no triangle edges show in the light
 float hb(vec2 p){vec2 q=p*uN-.5,i=floor(q),f=q-i;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3;vec2 g0=w0+w1,g1=w2+w3,a=(i-.5+w1/g0+.0)/uN+.0/uN,b=(i+1.5+w3/g1)/uN;
  return g0.y*(g0.x*texture2D(uH,a).r+g1.x*texture2D(uH,vec2(b.x,a.y)).r)+g1.y*(g0.x*texture2D(uH,vec2(a.x,b.y)).r+g1.x*texture2D(uH,b).r);}
 vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i).x,h2(i+vec2(1.,0.)).x,f.x),mix(h2(i+vec2(0.,1.)).x,h2(i+vec2(1.,1.)).x,f.x),f.y);}`;
const HEIGHT=COMMON+`
 // stripes that run down the slope, blended from cell to cell: x height, yz how it leans
 vec3 gully(vec2 p,vec2 dir){vec2 ip=floor(p),fp=p-ip;vec3 a=vec3(0.);float wt=0.;for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++){vec2 o=vec2(float(i),float(j)),h=h2(ip+o)-.5;vec2 pp=fp-o-h;float w=exp(-dot(pp,pp)*2.2),m=dot(pp,dir)*6.2832;a+=vec3(cos(m),-sin(m)*dir)*w;wt+=w;}return a/wt;}
 void main(){vec2 P=(v-.5)*uSize;float e=6./uSize;float h=hb(v);vec2 s=vec2(hb(v+vec2(e,0.))-hb(v-vec2(e,0.)),hb(v+vec2(0.,e))-hb(v-vec2(0.,e)))/12.;
  vec2 warp=(vec2(vn(P*.021),vn(P*.021+7.3))-.5)*16.+(vec2(vn(P*.07),vn(P*.07+3.1))-.5)*5.;vec2 Q=P+warp;float st=length(s);
  float land=smoothstep(1.5,9.,h),k=land*smoothstep(.05,.55,st);float steep=1.-.45*smoothstep(.8,1.9,st),big=vn(P*.0058+3.),big2=vn(P*.013+9.);float amp=15.*k*steep*(.45+.9*big),fr=1./(104.+60.*big2),H=0.,run=0.;vec2 g=s;
  for(int i=0;i<5;i++){vec2 d=vec2(-g.y,g.x);float L=length(d);d*=(i==0?1.05:.86)/max(.4,L);vec3 r=gully(Q*fr+float(i)*13.7,d);float cr=vn(Q*fr*2.3+float(i)*5.1)-.5;float part=.55+.9*vn(P*fr*.37+float(i)*2.7);float hh=mix(r.x,cr*2.1,i==0?.3:.45)*part;H+=hh*amp;if(i<3)run+=-hh*(i==0?.6:.3);g+=r.yz*amp*fr*1.9;amp*=.47;fr*=2.07;}
  // crags and ledges on the steep faces
  {float c1=1.-abs(vn(Q*vec2(.031,.027)+h*.011)*2.-1.),c2=1.-abs(vn(Q*.083+h*.03+4.)*2.-1.);H+=(c1*c1*5.+c2*c2*2.2-2.6)*k*smoothstep(.35,1.,st);}
  // gentle lumps where the ground is flatter
  float lump=(vn(P*.045)+vn(P*.11)*.5+vn(P*.27)*.22-.86);H+=lump*2.1*land*(1.-k*.7);
  gl_FragColor=vec4(H,run*k,st,h);}`;
const NORMAL=COMMON+`uniform sampler2D uD;uniform float uM;
 void main(){vec2 t=vec2(1./uM,0.);float w=2.*uSize/uM;float a=texture2D(uD,v-t.xy).r,b=texture2D(uD,v+t.xy).r,c=texture2D(uD,v-t.yx).r,d=texture2D(uD,v+t.yx).r;vec4 q=texture2D(uD,v);float e=3./uSize;
  vec2 s=vec2(hb(v+vec2(e,0.))-hb(v-vec2(e,0.)),hb(v+vec2(0.,e))-hb(v-vec2(0.,e)))/6.;vec2 g=s+vec2(b-a,d-c)/w;vec3 N=normalize(vec3(-g.x,1.,-g.y));
  float r1=0.,r2=0.;for(int i=0;i<8;i++){float A=float(i)*.7854;vec2 o=vec2(cos(A),sin(A));r1+=texture2D(uD,v+o*5./uSize).r;r2+=texture2D(uD,v+o*17./uSize).r;}float cav=clamp(.5+(q.r-r1/8.)*.16+(q.r-r2/8.)*.055,0.,1.);
  gl_FragColor=vec4(N.x*.5+.5,N.z*.5+.5,cav,clamp(.5+q.g*.5,0.,1.));}`;
// n strips, one at a time, so that no single picture has to wait for the whole map
export function* reliefJob(R,ht,hf,M=2048,n=1){const mk=(type,mip)=>{const t=new THREE.WebGLRenderTarget(M,M,{type,depthBuffer:false,generateMipmaps:mip,minFilter:mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,anisotropy:mip?8:1});return t};
 const A=mk(THREE.HalfFloatType,false),B=mk(THREE.UnsignedByteType,true);const u={uH:{value:ht},uSize:{value:hf.def.size},uN:{value:ht.image.width},uD:{value:A.texture},uM:{value:M}};
 for(const [f,t] of[[HEIGHT,A],[NORMAL,B]]){const m=new THREE.ShaderMaterial({uniforms:u,vertexShader:V,fragmentShader:f,depthTest:false,depthWrite:false}),q=new FullScreenQuad(m);yield*strips(R,q,t,n);m.dispose();q.dispose()}A.dispose();return B}
export const bakeRelief=(...a)=>{for(const J=reliefJob(...a);;){const q=J.next();if(q.done)return q.value}}
