// The hollow of a cave as the graphics card sees it, near its openings: used to cut the hillside open. The same formula as in cavern.js
export const CAVE_GLSL=`uniform vec4 uHoles[24];
float cavF(vec3 p){float s=0.;for(int i=0;i<24;i++)if(uHoles[i].w>0.)s+=exp(-(distance(p,uHoles[i].xyz)-uHoles[i].w)/3.5);
 return -3.5*log(max(s,1e-12))+1.1*sin(p.x*.21+1.7*sin(p.y*.17))*sin(p.z*.23+p.y*.11)+.7*sin(p.x*.53+p.z*.41)*sin(p.y*.47+p.z*.3)+.5*sin(p.x*.9-p.z*.7+p.y*.6)*sin(p.y*.8+p.x*.5);}
bool cavNear(vec3 p){return uHoles[0].w>0.&&(distance(p,uHoles[0].xyz)<64.||distance(p,uHoles[10].xyz)<64.||distance(p,uHoles[20].xyz)<60.);}`;
