// Shader pieces for bad weather, shared by the sky, the clouds, the ground and everything built on it.
// lightning inside the clouds: up to three places that glow, x y z in metres and how bright
export const FLASH_GLSL=`
uniform vec4 uBolt[3];uniform float uFlk;
vec3 flashAt(vec3 p,float R){float s=0.;for(int i=0;i<3;i++){vec3 q=p-uBolt[i].xyz;float d=dot(q,q)/(R*R);s+=uBolt[i].w*(exp(-d)*.55+exp(-d*7.)*1.5);}return vec3(.62,.72,1.)*s;}
`;
// rain that has gathered in hollows: what standing water at w shows of the sky, seen along -V. Needs uDetail, uOver, uRain, uCloudT, uCloudS
export const POOL_GLSL=`
vec2 ring(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float h=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453),t=fract(uTime*1.25+h*7.),q=floor(uTime*1.25+h*7.);vec2 o=(fract(vec2(h*37.+q*.37,h*91.+q*.61))-.5)*.5,d=f-o;float l=length(d)+1e-4,w=l-t*.42;return d/l*sin(w*42.)*(1.-smoothstep(.02,.075,abs(w)))*(1.-t);}
vec4 pool(vec3 w,vec3 V,float dist){vec2 n=(texture2D(uDetail,w.xz*.35+uTime*.05).rg-.5)*.03;if(uRain>.01&&dist<70.)n+=(ring(w.xz*1.3)+ring(w.xz*2.3+3.7)*.8)*.11*uRain*(1.-smoothstep(25.,70.,dist));vec3 N=normalize(vec3(n.x,1.,n.y));float F=.05+.95*pow(1.-max(dot(V,N),0.),4.);vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 c=skyBase(R);
 vec2 q=R.xz/(R.y+.2);float o=texture2D(uDetail,q*.045+uTime*.0011).r*.6+texture2D(uDetail,q*.13).g*.4;c*=mix(1.,.55+.9*o,uOver);if(R.y>.03){float k=cloudAt(w.xz+R.xz/R.y*700.);c=mix(c,mix(uCloudS,uCloudT,.55)*.95,k*.75*smoothstep(.03,.2,R.y));}
 c+=uSunCol*(pow(max(dot(R,uSun),0.),500.)*4.+pow(max(dot(R,uSun),0.),40.)*.10)*(1.-uOver);return vec4(c,F);}
`;
