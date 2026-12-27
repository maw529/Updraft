// The humpback: its body, how it swims, blows, dives and breaches. The water it throws about is in src/breach.js.
// Shape and proportions follow adult animals: flippers a third of the body, knobs on the head and along the flippers, about 26 throat
// pleats, a small fin on a hump, flukes with a ragged edge. The breach follows measured ones: out at some 60 degrees and 8 m/s, a roll
// of about 160 degrees, more than four fifths of the body clear of the sea, landing on the back.
import * as THREE from 'three';
import {stdMat} from './gfx.js';
import {TAU,D2R,clamp,lerp,rng,ss} from './util.js';
import {Breach} from './breach.js';
const LEN=18,CM=.42,PI=Math.PI;
// a smooth curve through points [[x,y]...]
export const curve=P=>{const n=P.length,M=P.map((p,i)=>i===0?(P[1][1]-p[1])/(P[1][0]-p[0]):i===n-1?(p[1]-P[n-2][1])/(p[0]-P[n-2][0]):(P[i+1][1]-P[i-1][1])/(P[i+1][0]-P[i-1][0]));return x=>{if(x<=P[0][0])return P[0][1];if(x>=P[n-1][0])return P[n-1][1];let i=0;while(P[i+1][0]<x)i++;const h=P[i+1][0]-P[i][0],t=(x-P[i][0])/h,a=t*t,b=a*t;return P[i][1]*(2*b-3*a+1)+M[i]*h*(b-2*a+t)+P[i+1][1]*(3*a-2*b)+M[i+1]*h*(b-a)}};
const gs=(x,m,s)=>Math.exp(-Math.pow((x-m)/s,2));
// ---------------------------------------------------------------- the body, in metres: x right, y up, nose towards -z
const T_=[0,.02,.05,.10,.16,.22,.28,.34,.42,.50,.58,.64,.70,.78,.85,.91,.955,1],zip=a=>curve(T_.map((t,i)=>[t,a[i]]));
const top=zip([-.004,.010,.017,.025,.036,.052,.068,.080,.087,.085,.079,.073,.060,.045,.035,.028,.020,.004]),bot=zip([-.012,-.034,-.053,-.075,-.095,-.110,-.120,-.124,-.119,-.104,-.085,-.070,-.056,-.042,-.034,-.028,-.020,-.004]),wid=zip([.010,.034,.050,.066,.082,.095,.104,.109,.108,.099,.085,.071,.055,.037,.025,.018,.014,.008]);
// where the mouth runs, as an angle down from the top of the head: along the side, then down behind the corner
const lip=curve([[0,1.30],[.05,1.38],[.12,1.50],[.18,1.66],[.215,1.92],[.24,2.2]]);
const jaw=t=>1-ss(.20,.24,t);
export function hull(t,a){const T=top(t),D=bot(t),W=wid(t),C=lerp(D,T,.47),s=Math.sin(a),c=Math.cos(a),A=Math.abs(a),head=1-ss(.14,.26,t),keel=ss(.66,.86,t);
 let x=W*Math.sign(s)*Math.pow(Math.abs(s),lerp(.90,1.28,keel)),y=c>0?C+(T-C)*Math.pow(c,lerp(.92,.62,head)):C-(C-D)*Math.pow(-c,lerp(.86,.92,keel));
 if(t<.25){const m=lip(t),J=jaw(t);x*=1-.17*J*ss(m+.02,m-.16,A)*ss(0,.03,t);x*=1+.05*J*gs(A,m+.17,.15);y-=.004*J*gs(A,m+.05,.07)*ss(0,.02,t);y+=.0036*gs(a,0,.20)*head*ss(.005,.03,t)}
 // splash guard ahead of the blowholes, the hump, and the knuckles along the tail stock
 y+=.0085*gs(t,.182,.016)*gs(a,0,.42)+.0125*gs(t,.612,.032)*gs(a,0,.42);if(t>.67&&t<.92&&c>0)y+=.0028*gs(a,0,.35)*Math.max(0,Math.sin((t-.67)/.25*PI*7))*ss(.67,.70,t)*ss(.92,.88,t);
 return [x*LEN,y*LEN,(t-CM)*LEN]}
const JT=[.42,.34,.24,.50,.58,.66,.74,.81,.875,.935];
// which joints move a point at t along the body: always two neighbours
const FW=[0,1,2],BK=[0,3,4,5,6,7,8,9];
function joints(t){const L=t<CM?FW:BK,q=t<CM?CM-t:t-CM;let a=0,k=0;for(let i=1;i<L.length;i++){const d=Math.abs(JT[L[i]]-CM),h=Math.min(.045,Math.abs(JT[L[i]]-JT[L[i-1]])*.48),f=clamp((q-d+h)/(2*h));if(f<=0)break;a=i;k=f*f*(3-2*f);if(k<1)break}return k>=1||!a?[L[a],0,1,0]:[L[a],L[a-1],k,1-k]}
// a shape under construction. q: part, then two places on it, then underside
class Skin{constructor(){this.P=[];this.N=[];this.Q=[];this.S=[];this.J=[];this.W=[];this.I=[]}
 v(p,n,q,s,j){this.P.push(p[0],p[1],p[2]);this.N.push(n[0],n[1],n[2]);this.Q.push(...q);this.S.push(...s);this.J.push(j[0],j[1],0,0);this.W.push(j[2],j[3],0,0);return this.P.length/3-1}
 // a surface f(u,v) with v running round it; info(u,v,p) gives [q,s,joints]
 *loft(nu,nv,f,info,U=u=>u,VV=v=>v,flip=false){const o=this.P.length/3,e=1e-3;for(let i=0;i<=nu;i++){if(i%4===3)yield;for(let j=0;j<=nv;j++){const u=U(i/nu),v=VV(j/nv),p=f(u,v),a=f(Math.max(0,u-e),v),b=f(Math.min(1,u+e),v),c=f(u,v-e),d=f(u,v+e);let x=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],y=[d[0]-c[0],d[1]-c[1],d[2]-c[2]],n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...n)||1;if(flip)l=-l;this.v(p,l*l<1e-14?[0,0,u<.5?-1:1]:n.map(q=>q/l),...info(u,v,p))}}yield;
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=o+i*(nv+1)+j,b=a+nv+1;flip?this.I.push(a,a+1,b,a+1,b+1,b):this.I.push(a,b,a+1,a+1,b,b+1)}}
 knob(p,n,r,h,q,s,j,seg=7){const N=new THREE.Vector3(...n).normalize(),A=new THREE.Vector3(N.y,-N.x,.3).cross(N).normalize(),B=new THREE.Vector3().crossVectors(N,A),R=[];for(const [f,g,m] of[[1.5,-.06,.98],[1.02,.30,.62],[.56,.82,.80]]){const row=[];for(let i=0;i<seg;i++){const a=i/seg*TAU,c=Math.cos(a),d=Math.sin(a),o=[0,1,2].map(k=>A.getComponent(k)*c+B.getComponent(k)*d),nn=[0,1,2].map(k=>N.getComponent(k)*m+o[k]*(1-m*.5)),l=Math.hypot(...nn);row.push(this.v([0,1,2].map(k=>p[k]+o[k]*r*f+N.getComponent(k)*h*g),nn.map(x=>x/l),q,[s[0]+c*r,s[1]+d*r],j))}R.push(row)}
  const t=this.v([0,1,2].map(k=>p[k]+N.getComponent(k)*h),n,q,s,j);for(let i=0;i<seg;i++){const k=(i+1)%seg;for(let l=0;l<2;l++)this.I.push(R[l][i],R[l][k],R[l+1][i],R[l][k],R[l+1][k],R[l+1][i]);this.I.push(R[2][i],R[2][k],t)}}
 geo(){const g=new THREE.BufferGeometry(),F=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));F('position',this.P,3);F('normal',this.N,3);F('aQ',this.Q,4);F('aS',this.S,2);F('skinWeight',this.W,4);g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(this.J,4));g.setIndex(this.I);return g}}
// a flat blade seen in section: round in front, thin behind. a: 0 front edge, PI back edge
const foil=(a,c,th)=>[c*(1-Math.cos(a))/2,c*th*Math.sin(a)*(Math.pow((1+Math.cos(a))/2,.6)+.10)];
const FL=5.7,SH=.315,fChord=curve([[0,.92],[.12,1.12],[.28,1.26],[.5,1.14],[.7,.92],[.86,.68],[.95,.42],[1,.10]]),fLead=curve([[0,-.50],[.15,-.66],[.33,-.74],[.55,-.62],[.75,-.36],[.9,.02],[1,.42]]);
// the bumps on the leading edge; two are bigger than the rest
const BUMP=[[.10,.05],[.17,.06],[.24,.07],[.325,.12],[.41,.075],[.49,.085],[.575,.075],[.66,.115],[.74,.075],[.81,.065],[.875,.055],[.93,.04]];
const flipAt=side=>(u,a)=>{const c=fChord(u),q=foil(a,c,.115);let z=fLead(u)+q[0];const A=Math.abs(a>PI?a-TAU:a);let b=0;for(const [m,h] of BUMP)b+=h*gs(u,m,.017);z-=b*gs(A,0,.9);z+=.03*Math.sin(u*47)*ss(.8,PI,A)*ss(.1,.3,u);return [side*u*FL,q[1]*(1+b*1.6*gs(A,.25,.7))-.30*u*u,z]};
const kSpan=2.95,kLead=curve([[0,-.62],[.10,-.42],[.2,-.12],[.35,.26],[.55,.74],[.75,1.24],[.9,1.62],[1,1.94]]),kTrail=curve([[0,1.02],[.05,1.22],[.14,1.52],[.3,1.68],[.5,1.64],[.7,1.68],[.85,1.82],[1,2.06]]),rag=(()=>{const r=rng(41),R=[...Array(60)].map(()=>r());return s=>{const x=Math.abs(s)*34+(s<0?20:0),i=x|0,f=x-i;return lerp(R[i],R[i+1],f*f*(3-2*f))-.5}})();
const flukeAt=(u,a)=>{const s=u*2-1,A=Math.abs(s),z0=kLead(A),c=Math.max(.05,kTrail(A)+rag(s)*.13*ss(.06,.16,A)*ss(1,.9,A)-z0),q=foil(a,c,lerp(.13,.075,ss(0,.5,A)));return [s*kSpan,q[1]+.20*A*A-.02,q[0]+z0+(.94-CM)*LEN]};
function* build(lite){const G=new Skin(),r=rng(77),nu=lite?72:132,nv=lite?48:96;
 // more rows where the head and the tail curve the most
 yield*G.loft(nu,nv,(t,a)=>hull(t,a),(t,a,p)=>[[0,a/PI,t,0],[a/PI*5.6*(.35+wid(t)*6),t*LEN],joints(t)],u=>lerp(u,u*u*(3-2*u),.45),v=>(v*2-1)*PI);
 const at=(t,a,rr,h,q=0)=>{const p=hull(t,a),e=.004,A=hull(t-e,a),B=hull(t+e,a),C=hull(t,a-.02),D=hull(t,a+.02),x=[0,1,2].map(i=>B[i]-A[i]),y=[0,1,2].map(i=>D[i]-C[i]),n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...n);G.knob(p,n.map(v=>v/l),rr,h,[q,a/PI,t,0],[a*1.8+t*3,t*LEN],joints(t),q?14:lite?8:12)};
 // knobs: one row along the middle of the snout, one along each edge of the upper jaw, one along the lower jaw and a cluster on the chin
 yield;const K=()=>[.095+.04*r(),.055+.03*r()];for(let i=0;i<7;i++)at(.022+i*.019,(r()-.5)*.04,...K());
 for(const s of[-1,1]){for(let i=0;i<11;i++){const t=.018+i*.0155;at(t,s*(lip(t)-.30-.05*r()),...K())}for(let i=0;i<5;i++)at(.045+i*.026+.006*r(),s*(.52+.08*r()),...K());for(let i=0;i<9;i++){const t=.014+i*.0175;at(t,s*(lip(t)+.34+.10*(i&1)),...K())}for(let i=0;i<4;i++)at(.010+.006*i,s*(2.05+.28*i),...K());
  // the eye, just above the corner of the mouth, under a heavy lid
  const e=s*(lip(.214)-.36);at(.214,e,.100,.028,4);at(.2145,e+s*.008,.044,.044,3)}
 // the fin: small, hooked, on its hump
 yield*G.loft(8,lite?10:16,(u,a)=>{const c=1.30*Math.pow(1-u,.75)+.06,q=foil(a,c,.10);return [q[1],top(.622)*LEN+.16+.46*u-.10*(q[0]/c)*(1-u),(.592-CM)*LEN+q[0]+.86*Math.pow(u,1.15)]},(u,a,p)=>[[0,.02,.63,0],[p[1]*1.3,p[2]],joints(.625)],u=>u,v=>v*TAU);
 for(const s of[1,-1]){const f=flipAt(s),o=hull(SH,s*2.02),B=s>0?10:13;yield*G.loft(lite?30:64,lite?12:20,(u,a)=>{const p=f(u,a);return [p[0]+o[0]-s*.42,p[1]+o[1]+.10,p[2]+o[2]]},(u,a)=>{let j;const b=(m,h)=>clamp((u-m+h)/(2*h));if(u<.51){const k=b(.36,.14);j=[B,B+1,1-k,k]}else{const k=b(.68,.15);j=[B+1,B+2,1-k,k]}return [[1,(1-Math.cos(a))/2,u,a<PI?1:-1],[u*FL,(a<PI?1:-1)*(1-Math.cos(a))*.6],j]},u=>u,v=>v*TAU,s>0)}
 yield*G.loft(lite?40:92,lite?10:16,flukeAt,(u,a,p)=>{const k=clamp(((p[2]/LEN+CM)-.905)/.05);return [[2,(1-Math.cos(a))/2,u*2-1,a<PI?1:-1],[p[0],p[2]],[9,8,k,1-k]]},u=>u,v=>v*TAU,true);
 yield;return G.geo()}
const GEO={};const isLite=w=>!w.gfx||w.gfx.q==='lowest'||w.gfx.q==='low',shape=lite=>{if(!GEO[lite]){const J=build(lite);let s;do s=J.next();while(!s.done);GEO[lite]=s.value}return GEO[lite]};
// its shape a few rows at a time, for an island that is made while another is flown over
export function* whaleShape(w){const k=isLite(w);if(!GEO[k]){const g=yield*build(k);GEO[k]||(GEO[k]=g)}}
// ---------------------------------------------------------------- the skin
const F_PARS=`varying vec4 vQ;varying vec2 vS;uniform sampler2D uDetail,uFoamT;uniform vec3 uCen;uniform float uDrp,uAx;float wH=0.,wR=0.,wB=0.;vec3 wP=vec3(0.);
float wh2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// barnacles: little cones with a dark mouth, in patches. x cover, y height, z mouth
vec3 wBarn(vec2 p){vec2 i=floor(p),f=fract(p);vec3 o=vec3(0.);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 g=vec2(float(a),float(b)),c=i+g;float h=wh2(c),R=.24+.26*wh2(c+7.);vec2 d=g+vec2(wh2(c+3.),wh2(c+5.))-f;float l=length(d)/R;if(h>.35&&l<1.)o=max(o,vec3(1.,1.-l*l*.8,1.-smoothstep(.22,.42,l)));}return o;}`;
const F_FRAG=`{float part=vQ.x,n1=texture2D(uDetail,vS*.060+.13).r,n2=texture2D(uDetail,vS*.21+.4).g,n3=texture2D(uDetail,vS*.93).r,n4=texture2D(uDetail,vS*2.7).g,wt=0.,gv=0.,bn=0.,dist=length(vViewPosition),fine=1.-smoothstep(25.,90.,dist);
 if(part<.5){float ph=abs(vQ.y),f=1.-ph,t=vQ.z,ed=mix(mix(.45,.34,smoothstep(.20,.32,t)),mix(.15,-.12,smoothstep(.56,.70,t)),smoothstep(.40,.58,t));
  wt=smoothstep(.07,-.05,f-ed+(n1-.5)*.62+(n2-.5)*.22);wt*=mix(1.,smoothstep(.30,.46,n1*.55+n2*.45),.75);wt=max(wt,smoothstep(.76,.90,n1*.5+n2*.6)*smoothstep(.54,.40,f)*.6);
  // throat pleats run from the chin to the navel and close up towards both ends
  float ps=vQ.y>0.?1.-vQ.y:-1.-vQ.y;ps*=mix(1.06,1.,smoothstep(.0,.3,t));float c=ps*25.+.18*sin(t*31.+ps*9.),w=fwidth(c),d=abs(fract(c)-.5)*2.,pm=(1.-smoothstep(.44,.52,f))*smoothstep(.006,.02,t)*(1.-smoothstep(.50,.565,t+.05*abs(ps)));if(t<.235)pm*=smoothstep(.0,.045,f*-1.+.50);
  gv=smoothstep(.60,.98,d)*pm*(1.-smoothstep(.30,.85,w));wH-=gv*.045*(1.-smoothstep(.10,.34,w));
  // the mouth
  float ml=1.30+t*1.2;if(t<.12)ml=mix(1.30,1.50,smoothstep(0.,.12,t));else ml=t<.18?mix(1.50,1.66,(t-.12)/.06):mix(1.66,1.98,clamp((t-.18)/.04,0.,1.));float md=abs(ph*3.14159-ml-.015),mo=(1.-smoothstep(.012,.045+fwidth(ph)*3.,md))*(1.-smoothstep(.205,.222,t))*smoothstep(.0,.012,t);gv=max(gv,mo);wH-=mo*.03;
  // blowholes: two slits that open towards the tail
  vec2 bh=vec2(abs(vQ.y)*3.14159*1.05-(t-.186)*6.,t-.197);float bo=smoothstep(.030,.012,abs(bh.x-.035))*smoothstep(.013,.006,abs(bh.y));gv=max(gv,bo);wH-=bo*.04;
  bn=smoothstep(.055,.02,t)*smoothstep(.35,.62,ph)*.9+smoothstep(.60,.75,n1)*.22*smoothstep(.45,.6,ph)*smoothstep(.3,.1,t);}
 else if(part<1.5){float up=vQ.w;wt=smoothstep(.30,.42,n1*.6+n2*.4+.18*vQ.z+(up<0.?.35:-.02)-.10*smoothstep(.12,.0,vQ.z));wt*=1.-.55*smoothstep(.62,.78,n2*.5+n3*.5)*(up>0.?1.:.3);bn=smoothstep(.20,.03,vQ.y)*smoothstep(.42,.58,n2)*.85+smoothstep(.93,.99,vQ.z)*.5;}
 else if(part<2.5){float s=abs(vQ.z),up=vQ.w,e=smoothstep(.06,.26,vQ.y)*smoothstep(1.,.80,vQ.y+(n2-.5)*.3)*smoothstep(1.0,.80,s+(n1-.5)*.3);wt=up<0.?e*smoothstep(.24,.40,n1*.6+n2*.4)*smoothstep(.02,.10,s+(n2-.5)*.1):0.;bn=(smoothstep(.12,.0,vQ.y)*.5+smoothstep(.88,.97,s)*.8)*smoothstep(.40,.56,n2);}
 vec3 blk=mix(vec3(.013,.016,.021),vec3(.032,.036,.042),n1*.6+n3*.5),wh=vec3(.60,.625,.62)*(.80+.28*n2)*(1.-.18*n4*fine),c=mix(blk,wh,wt);
 // old scars: thin pale lines and rings where barnacles have been
 {vec2 q=vS*.85,i=floor(q),f=fract(q)-.5;float h=wh2(i+11.),l=length(f+vec2(wh2(i+2.)-.5,wh2(i+4.)-.5)*.35),R=.05+.13*wh2(i+6.)*wh2(i+8.);float rg=smoothstep(.024,.006,abs(l-R))*step(.72,h)*(.35+.65*wh2(i+3.));vec2 q2=mat2(.86,.5,-.5,.86)*vS*vec2(.42,2.4);float ln=smoothstep(.055,.015,abs(texture2D(uDetail,q2*.06+vec2(n1*.03,0.)).r-.5))*smoothstep(.52,.62,texture2D(uDetail,vS*.035+.7).g);c=mix(c,vec3(.24,.25,.26),clamp(rg*.38+ln*.34,0.,.6)*(1.-wt*.8)*(part>2.5?0.:1.));}
 c=mix(c,mix(vec3(.010,.009,.010),vec3(.22,.13,.12),wt*.8),gv*.82);
 if(bn>.02&&part<2.5){vec3 b=wBarn(vS*8.5);b.xz*=smoothstep(.30,.55,bn+(n2-.5)*.5);c=mix(c,mix(vec3(.46,.45,.40),vec3(.10,.09,.08),b.z)*(.7+.5*n4),b.x*.92);wH+=b.x*b.y*.035;wR=b.x;}
 if(part>3.5){c=blk*.9+vec3(.012,.010,.009);gv=0.;}else if(part>2.5){c=vec3(.012,.008,.006);wB=1.;}
 wH+=(n3-.5)*.007*fine+(n4-.5)*.0025*fine;diffuseColor.rgb=c;}`;
const F_NORMAL=`{wP=cameraPosition+transpose(mat3(viewMatrix))*(-vViewPosition);vec3 sx=-dFdx(vViewPosition),sy=-dFdy(vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec2 dh=vec2(dFdx(wH),dFdy(wH));float lim=length(sx)+length(sy);dh=clamp(dh,-lim*.5,lim*.5);normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2));
 roughnessFactor=mix(.24,.85,wR);if(wB>.5)roughnessFactor=.06;
 // water running off: sheets and strings of white that slide down it
 vec3 lw=wP-uCen;float u=vS.y*sqrt(1.-uAx*uAx)+vS.x*1.3*uAx,a=texture2D(uDetail,vec2(u*.085,lw.y*.022+uTime*.17)).r,b=texture2D(uFoamT,vec2(u*.21,lw.y*.055+uTime*.42)).r,c1=texture2D(uDetail,vec2(u*.33,lw.y*.05+uTime*.60)).g,line=smoothstep(mix(.55,1.5,uDrp),.05,wP.y+(a-.5)*mix(.5,1.6,uDrp))*step(-.6,wP.y);
 float c2=texture2D(uFoamT,vec2(u*.62,lw.y*.10+uTime*.8)).g,fl=clamp(smoothstep(.62,1.05,a*.42+b*.30+c1*.32+c2*.30+uDrp*.34-.18)*uDrp*.8+line*(.30+.35*uDrp)*smoothstep(.45,.80,b*.6+c1*.5),0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.81),fl*.88);roughnessFactor=mix(roughnessFactor,.62,fl);}`;
const F_LIGHT=`{if(wP.y<-.15){vec3 k=exp(wP.y*vec3(.26,.055,.04));reflectedLight.directDiffuse*=k*1.35;reflectedLight.indirectDiffuse*=k*1.35;reflectedLight.directSpecular*=.1;reflectedLight.indirectSpecular*=.1;}else{vec3 wn=inverseTransformDirection(normal,viewMatrix);/* light sent back up by the sea */reflectedLight.indirectDiffuse+=diffuseColor.rgb*(uHor*.16+uSunCol*.030*max(uSun.y,0.))*max(0.,.4-.6*wn.y);}}`;
function skinMat(own){const m=stdMat({roughness:.24},{key:'whale',vpars:'attribute vec4 aQ;attribute vec2 aS;varying vec4 vQ;varying vec2 vS;',vert:'vQ=aQ;vS=aS;',fpars:F_PARS,frag:F_FRAG,normal:F_NORMAL,light:F_LIGHT}),o=m.onBeforeCompile;m.onBeforeCompile=s=>{o(s);Object.assign(s.uniforms,own)};return m}
// ---------------------------------------------------------------- what it does, second by second. One round takes 26 s
export const ROUND=26,BLOWS=[1,4.6,8.2],OUT=14.57,SLAM=17.42;
const Y=curve([[-1.4,-2.5],[0,-2.1],[1,-1.05],[2.2,-1.35],[3.4,-2.4],[4.6,-1.05],[5.8,-1.4],[7,-2.4],[8.2,-1.05],[9.2,-1.5],[10.2,-3.1],[11.2,-6.9],[12.2,-12.6],[13,-15.8],[13.6,-15.9],[14.1,-14.6]]),Y2=curve([[17.7,.41],[18.05,-2.3],[18.6,-4.6],[19.4,-5.2],[20.6,-4.6],[22,-3.4],[23.4,-2.7],[24.6,-2.5],[26,-2.1],[27,-1.05]]);
const PT=curve([[-1.4,2],[0,5],[1,3],[2.2,-6],[3.4,0],[4,5],[4.6,3],[5.8,-6],[7,0],[7.6,5],[8.2,1],[9.2,-15],[10.2,-46],[11.2,-68],[12.2,-50],[13,-4],[13.7,46],[14.2,60],[15.2,63],[16,56],[16.5,47],[17,29],[17.45,11],[17.9,0],[19,-7],[20.5,4],[22,3],[24.6,2],[26,5]]);
const RL=curve([[14.3,0],[14.7,8],[15.4,32],[16.2,84],[16.8,124],[17.45,160],[18,180],[19,238],[20.2,318],[21.3,356],[22,360]]);
const BD=curve([[0,0],[1,3],[2.2,-9],[3.4,0],[4.6,3],[5.8,-9],[7,0],[8.2,1],[9.2,-26],[10.2,-46],[11.2,-20],[12.2,14],[13.6,24],[14.6,8],[15.6,14],[16.6,32],[17.3,24],[18,6],[19,-10],[21,0],[26,0]]);
const SW=curve([[0,50],[12.4,50],[13.4,62],[14.6,68],[15.3,52],[16.1,20],[16.9,2],[17.6,6],[18.5,34],[21,50],[26,50]]),DH=curve([[0,-24],[12.4,-24],[14.6,-14],[15.6,2],[16.4,20],[17.1,30],[17.7,6],[19,-14],[21,-24],[26,-24]]);
export function pose(c,t){const y=c>14.1&&c<=17.7?5.6-3.6*(c-16.5)*(c-16.5):c>17.7?Y2(c):Y(c),up=ss(12.4,13.4,c)*ss(14.9,14.3,c),air=ss(14.8,15.4,c)*ss(18,17.5,c),amp=lerp(lerp(9,27,up),3,air),w=lerp(1.45,2.8,up),ph=c<12.4?c*1.45:12.4*1.45+(c-12.4)*2.8;return {y,pitch:PT(c)*D2R,roll:c>14.3&&c<22?RL(c)*D2R:0,bend:BD(c)*D2R,sweep:SW(c)*D2R,dih:DH(c)*D2R,amp:amp*D2R,ph:c>18?t*1.45:ph,air}}
const E1=new THREE.Euler(0,0,0,'YXZ');
export class Whale{
 constructor(w,x,z,name){this.w=w;this.x=x;this.z=z;const lite=isLite(w),g=this.g=new THREE.Group();this.own={uCen:{value:new THREE.Vector3()},uDrp:{value:0},uAx:{value:0}};
  const B=this.B=JT.map(t=>{const b=new THREE.Bone();b.userData.z=(t-CM)*LEN;return b}),par=[-1,0,1,0,3,4,5,6,7,8];B.forEach((b,i)=>{b.position.set(0,0,b.userData.z-(i?B[par[i]].userData.z:0));if(i)B[par[i]].add(b)});
  this.F=[1,-1].map(s=>{const o=hull(SH,s*2.02),q=[0,.36,.68].map(u=>{const p=flipAt(s)(u,0);return [o[0]-s*.42+p[0],o[1]+.10-.30*u*u,o[2]]}),L=q.map(()=>new THREE.Bone());L[0].position.set(q[0][0],q[0][1],q[0][2]-B[1].userData.z);B[1].add(L[0]);for(let i=1;i<3;i++){L[i].position.set(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1],0);L[i-1].add(L[i])}L.forEach(b=>B.push(b));return L});
  const m=this.m=new THREE.SkinnedMesh(shape(lite),skinMat(this.own));m.name='humpback';g.rotation.order='YXZ';g.add(B[0]);g.add(m);g.updateMatrixWorld(true);m.bind(new THREE.Skeleton(B));m.boundingSphere=new THREE.Sphere(new THREE.Vector3(),13);m.boundingBox=new THREE.Box3(new THREE.Vector3(-13,-13,-13),new THREE.Vector3(13,13,13));m.castShadow=m.receiveShadow=true;g.userData.moves=1;w.add(g);
  this.fx=new Breach(w,this);this.c=null;w.anim((t,dt)=>this.step(t,dt));w.subject(name,g.position,16,4);this.step(0,0)}
 // a point of the resting body, moved along with it. i: a bone, x y z from that bone
 at(i,x,y,z,o){return this.B[i].localToWorld(o.set(x,y,z))}
 // where the tail tips, flippers and so on are, for the sea to draw them under water: [ax,ay,az,ar, bx,by,bz,br, white]
 step(t,dt){const a=t*.055,c=t%ROUND,P=pose(c,t),g=this.g,B=this.B,s0=t*.045;g.position.set(this.x+Math.cos(a)*90,P.y,this.z+Math.sin(a)*70);g.rotation.set(P.pitch,PI-Math.atan2(Math.sin(a)*90,Math.cos(a)*70),P.roll);
  const cam=this.w.cam?.position,d=cam?Math.hypot(cam.x-g.position.x-(this.w.root?.position.x||0),cam.y-P.y,cam.z-g.position.z-(this.w.root?.position.z||0)):0;this.d=d;this.m.visible=d<4200;if(d<4200||!cam){
  // the back bends as one curve, and the stroke of the tail runs down it
  const b=P.bend,lag=[0,0,0,.35,.7,1.1,1.6,2.1,2.7,3.3],q=[0,0,0,.05,.10,.16,.22,.26,.32,.55];B[1].rotation.x=b*.22;B[2].rotation.x=b*.26;for(let i=3;i<10;i++)B[i].rotation.x=-b*(i<9?.105:.05)-P.amp*q[i]*Math.sin(P.ph-lag[i]);
  this.F.forEach((L,i)=>{const s=i?-1:1,k=Math.sin(t*.9+i*.7)*.05+P.air*.10*Math.sin(t*4.1+i*1.9),sw=P.sweep+(i?-.06:.05)*P.air;/* sweep back, raise or lower, twist */E1.set(0,-s*sw,s*(P.dih+k+(i?.12:-.06)*P.air));L[0].rotation.order='YZX';L[0].rotation.set(-.18-.2*P.air,E1.y,E1.z);L[1].rotation.set(0,-s*.10,s*(k*1.4+P.air*.12));L[2].rotation.set(0,-s*.14,s*(k*2.2+P.air*.22))})}
  this.own.uCen.value.copy(g.position).add(this.w.root.position);const o=this.c;this.c=c;const j=o===null||dt<=0||dt>.5||c<o&&o-c<20;this.fx.step(t,dt,c,j?null:o,P,d)}
}
export function whale(w,x,z,name='whale'){return new Whale(w,x,z,name).g}
