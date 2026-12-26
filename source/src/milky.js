// The Milky Way, painted once per visit into a map of the upper sky (a round one: straight up is the middle, the horizon the rim).
import {Vector3 as V3} from 'three';
// the band runs over the northern sky, away from the moon, with its bright heart low in the east
export const POLE=new V3(-.30,.44,.846).normalize(),HEART=new V3(.93,.22,.215);HEART.addScaledVector(POLE,-HEART.dot(POLE)).normalize();export const SIDE=new V3().crossVectors(POLE,HEART);
const v3=v=>`vec3(${v.toArray().map(q=>q.toFixed(5)).join()})`;
export const WAY=`varying vec2 v;
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p,int n){float a=.5,s=0.;for(int i=0;i<7;i++){if(i>=n)break;s+=a*n3(p);p=p*2.03+vec3(3.1,1.7,5.3);a*=.5;}return s;}
float rg(vec3 p,int n){float a=.5,s=0.;for(int i=0;i<7;i++){if(i>=n)break;float k=1.-abs(n3(p)*2.-1.);s+=a*k*k;p=p.yzx*2.07+vec3(3.1,1.7,5.3);a*=.5;}return s;}
void main(){vec2 q=v*2.-1.;float r2=dot(q,q);vec3 d=vec3(2.*q.x,1.-r2,2.*q.y)/(1.+r2);
 vec3 P=${v3(POLE)},X=${v3(HEART)},Y=${v3(SIDE)};float b=asin(clamp(dot(d,P),-1.,1.)),l=atan(dot(d,Y),dot(d,X));
 // along the band everything is drawn out lengthwise
 vec3 u=vec3(cos(l),sin(l),b*2.4),wp=vec3(fb(u*3.+3.,5),fb(u*3.+13.,5),fb(u*3.+23.,5))-.5;
 float n1=fb(u*2.6+wp*1.3,7),n2=fb(u*8.+wp*3.+4.,7),n3a=fb(u*19.+wp*5.+9.,6);
 float near=exp(-pow(l/1.15,2.)),b1=b+wp.z*.07;
 float band=exp(-pow(b1/(.085+.055*near),2.)),wide=exp(-pow(b/.27,2.)),bulge=exp(-pow(l/.33,2.)-pow(b1/.17,2.));
 float cl=.45*n1+.35*n2+.20*n3a;float g=band*(.26+.50*near)*(.25+1.7*smoothstep(.36,.66,cl))+wide*.075*(.5+1.*n1)+bulge*.44*(.55+.9*cl);
 // dust: a rift that wanders along the middle and forks near the heart, and threads that fray away from it. It dims and reddens
 float fork=.045*near*smoothstep(-.1,.5,l),rf=wp.x*.13+.018*sin(l*2.6+.7),m1=b-rf-fork,m2=b-rf*.6+fork*1.3;
 float rough=smoothstep(.30,.62,.5*n2+.5*n3a),core=(exp(-pow(m1/(.020+.022*near),2.))+.8*exp(-pow(m2/(.016+.012*near),2.)))*(.35+1.5*rough);
 float th=rg(u*4.6+wp*2.6+31.,7),th2=rg(u*11.+wp*4.+51.,6);float tau=core*1.55+exp(-pow(b1/.12,2.))*(2.6*smoothstep(.44,.72,th)+1.2*smoothstep(.46,.72,th2)*rough);tau*=.35+.65*smoothstep(1.9,.5,abs(l));
 vec3 c=mix(vec3(.58,.71,1.),vec3(1.,.78,.55),clamp(bulge*1.25+near*band*.30,0.,1.));c=mix(c,vec3(1.,.95,.93),band*smoothstep(.45,.7,cl)*.4);
 c*=g*exp(-tau*vec3(.80,1.,1.22));
 // glowing gas along the lanes, and two small companion clouds
 float em=smoothstep(.60,.80,fb(u*9.+40.,6))*exp(-pow(b/.07,2.))*(.25+near);c+=vec3(.95,.22,.34)*em*.30*exp(-tau*.35)+vec3(.22,.55,.9)*smoothstep(.62,.8,fb(u*12.+70.,6))*band*.07;
 {float n4=fb(d*31.,5);vec3 m=normalize(vec3(-.52,.62,-.12));float k=acos(clamp(dot(d,m),-1.,1.))+(n4-.5)*.03;c+=vec3(.72,.82,1.)*(exp(-pow(k/.045,2.))*.16+exp(-pow(k/.016,2.))*.10)*(.3+1.4*n4);m=normalize(vec3(-.62,.47,-.36));k=acos(clamp(dot(d,m),-1.,1.))+(n4-.5)*.03;c+=vec3(.72,.82,1.)*exp(-pow(k/.024,2.))*.16*(.3+1.4*n4);}
 // countless stars too small to part
 float gr=h3(floor(d*900.));c*=.90+.22*gr*gr;float sp=h3(floor(d*640.)+5.);c+=vec3(.86,.92,1.)*smoothstep(.985,1.,sp)*(.02+.42*g)*exp(-tau*.8);
 gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),1.);}`;
