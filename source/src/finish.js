// The last step of the picture: edges that still show steps are smoothed (FXAA, after Timothy Lottes), everything else is sharpened a little.
// And the mood of each island: a tint for the shade, one for the light, colour strength, contrast, and how far black is lifted.
import * as THREE from 'three';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
export const MOODS={
 marisol:{lo:[.93,1.0,1.08],hi:[1.045,1.005,.93],k:[1.06,.12,0]},
 frost:{lo:[.88,.98,1.13],hi:[.985,1.0,1.035],k:[.86,.20,0]},
 mikazuki:{lo:[.92,1.01,1.05],hi:[1.05,.985,.975],k:[.97,.04,.022]},
 nation:{lo:[1.03,.975,.98],hi:[1.055,1.01,.89],k:[1.13,.20,0]},
 ixkaan:{lo:[.90,1.04,.97],hi:[1.06,1.02,.88],k:[1.08,.14,0]},
 shoals:{lo:[.92,1.02,1.07],hi:[1.02,1.01,.965],k:[1.03,0,.034]},
 cinder:{lo:[1.0,.94,1.05],hi:[1.075,.99,.89],k:[.84,.24,0]},
 aerie:{lo:[.99,.965,1.10],hi:[1.05,1.01,.93],k:[.93,.02,.040]}};
export const MOOD_U=()=>({uMoL:{value:new THREE.Vector3(1,1,1)},uMoH:{value:new THREE.Vector3(1,1,1)},uMoK:{value:new THREE.Vector4(1,0,0,0)}});
export const MOOD_GLSL=`uniform vec3 uMoL,uMoH;uniform vec4 uMoK;
   vec3 mood(vec3 c){float l=dot(c,vec3(.3,.59,.11));vec3 d=max(mix(vec3(l),c,uMoK.x),0.)*mix(uMoL,mix(uMoH,vec3(1.),.65*smoothstep(.04,.24,c.b-c.r)),smoothstep(.10,.80,l));d=mix(d,d*d*(3.-2.*d),uMoK.y);d=d*(1.-uMoK.z)+uMoL*uMoK.z;return clamp(mix(c,d,uMoK.w),0.,1.);}`;
const _a=new THREE.Vector3(),_b=new THREE.Vector4();
// k: how strongly it applies now; dt<0 jumps there
export function moodStep(u,id,k,dt){const m=MOODS[id]||MOODS.marisol,f=dt<0?1:1-Math.exp(-dt*.45);u.uMoL.value.lerp(_a.set(...m.lo),f);u.uMoH.value.lerp(_a.set(...m.hi),f);u.uMoK.value.lerp(_b.set(...m.k,k),f)}
export const finishPass=()=>new ShaderPass({uniforms:{tDiffuse:{value:null},uPx:{value:new THREE.Vector2()},uShp:{value:.5}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform vec2 uPx;uniform float uShp;
  vec3 T(vec2 p){return textureLod(tDiffuse,p,0.).rgb;}float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
  void main(){vec3 m=T(v),n=T(v+vec2(0.,uPx.y)),s=T(v-vec2(0.,uPx.y)),e=T(v+vec2(uPx.x,0.)),w=T(v-vec2(uPx.x,0.)),c=m;float M=L(m),N=L(n),S=L(s),E=L(e),W=L(w),hi=max(M,max(max(N,S),max(E,W))),lo=min(M,min(min(N,S),min(E,W))),r=hi-lo;
   // sharpen by how much room there is, so nothing rings
   float am=sqrt(clamp(min(lo,1.-hi)/max(hi,.001),0.,1.))*-mix(.09,.17,uShp);vec3 sh=clamp((m+(n+s+e+w)*am)/(1.+4.*am),0.,1.);
   float edge=smoothstep(max(.030,hi*.09),max(.055,hi*.16),r);
   if(edge>0.){float NW=L(T(v+vec2(-uPx.x,uPx.y))),NE=L(T(v+uPx)),SW=L(T(v-uPx)),SE=L(T(v+vec2(uPx.x,-uPx.y)));
    float eh=abs(NW+SW-2.*W)+2.*abs(N+S-2.*M)+abs(NE+SE-2.*E),ev=abs(NW+NE-2.*N)+2.*abs(W+E-2.*M)+abs(SW+SE-2.*S);bool H=eh>=ev;
    float l1=H?S:W,l2=H?N:E,g1=abs(l1-M),g2=abs(l2-M),g=.25*max(g1,g2),st=H?uPx.y:uPx.x,la;if(g1>=g2){st=-st;la=.5*(l1+M);}else la=.5*(l2+M);
    vec2 q=v+(H?vec2(0.,st*.5):vec2(st*.5,0.)),d=H?vec2(uPx.x,0.):vec2(0.,uPx.y),a=q-d,b=q+d;float da=L(T(a))-la,db=L(T(b))-la;bool ea=abs(da)>=g,eb=abs(db)>=g;
    for(int i=0;i<7;i++){if(ea&&eb)break;float k=i<3?1.:i<5?2.:i<6?4.:8.;if(!ea){a-=d*k;da=L(T(a))-la;ea=abs(da)>=g;}if(!eb){b+=d*k;db=L(T(b))-la;eb=abs(db)>=g;}}
    float xa=H?v.x-a.x:v.y-a.y,xb=H?b.x-v.x:b.y-v.y,x=min(xa,xb),o=.5-x/(xa+xb);bool ok=((xa<xb?da:db)<0.)!=(M-la<0.);o=ok?o:0.;
    float av=(2.*(N+S+E+W)+NW+NE+SW+SE)/12.,f=clamp(abs(av-M)/r,0.,1.);f=f*f*(3.-2.*f);o=max(o,f*f*.60);vec3 sm=T(v+(H?vec2(0.,st*o):vec2(st*o,0.)));sh=mix(sh,sm,edge);}
   gl_FragColor=vec4(sh,1.);}`});
