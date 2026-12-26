// One gust pattern, written twice: the shaders bend grass and trees and darken water with it, and in Free flight
// the wind model pushes with it. Because both read the same bands, a gust can be seen coming.
import {ss} from './util.js';
export const GUST_L=340,GUST_V=17; // metres between fronts, metres a second they travel
export const GUST_GLSL=`
uniform vec4 uGust;
float gustAt(vec2 p){float o=0.;if(uGust.w>=.002){float c=dot(p,vec2(-uGust.y,uGust.x)),s=dot(p,uGust.xy)/${GUST_L}.-uGust.z+.16*sin(c*.0061)+.07*sin(c*.017+1.3);
 float f=fract(s),m=smoothstep(.12,.66,.5+.5*sin(floor(s)*2.4+c*.0043));o=(1.-smoothstep(.93,1.,f))*smoothstep(.25,.9,f)*m*uGust.w;}return o;}
`;
// g: {dx,dz,ph,amp}
export function gustAt(g,x,z){if(!g||g.amp<.002)return 0;const c=-g.dz*x+g.dx*z,s=(x*g.dx+z*g.dz)/GUST_L-g.ph+.16*Math.sin(c*.0061)+.07*Math.sin(c*.017+1.3),n=Math.floor(s),f=s-n;
 return (1-ss(.93,1,f))*ss(.25,.9,f)*ss(.12,.66,.5+.5*Math.sin(n*2.4+c*.0043))*g.amp}
// seconds until the next gust reaches a point, or 9 if none within that time
export function gustIn(g,x,z){for(let t=0;t<9;t+=.5){const q={...g,ph:g.ph+t*GUST_V/GUST_L};if(gustAt(q,x,z)>.35*g.amp)return t}return 9}
// light from the jet pack's two flames: uJet the point between them and how strong, uJetX from there to one of them
export const JET_GLSL='uniform vec4 uJet;uniform vec3 uJetX,uJetC;vec3 jetL(vec3 w,vec3 n){vec3 a=uJet.xyz+uJetX-w,b=uJet.xyz-uJetX-w;float p=dot(a,a),q=dot(b,b);vec3 l=uJetC*uJet.w*((.25+.75*max(0.,dot(n,a)/sqrt(p+.001)))/(.22+p*(.8+.06*p))+(.25+.75*max(0.,dot(n,b)/sqrt(q+.001)))/(.22+q*(.8+.06*q)))*.5;return l/(1.+1.1*max(l.r,l.b));}\n';
