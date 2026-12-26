// The graphics page: every part of the picture that can be set apart from the overall level.
// A choice the player makes is kept in save.opts.gx under its key; a key that is missing follows the level.
import {LEVELS} from './tune.js';
// per: which entry of `o` each level uses (lowest to ultra+). load: seen once an island is built again
export const PARTS_GX=[
 {k:'res',h:'Picture',n:'Resolution',s:'How many of your screen’s pixels are drawn',o:[[.5,'Half'],[.75,'Three quarters'],[1,'Full'],[1.5,'Extra sharp, 150%']],auto:'Limited to suit the level'},
 {k:'ms',n:'Smooth edges',s:'Takes the jagged steps off outlines',o:[[0,'Off'],[2,'2×'],[4,'4×'],[8,'8×']],per:[0,0,1,2,2,3]},
 {k:'fin',n:'Fine edges',s:'Smooths what is left of the steps, then sharpens the picture',o:[[0,'Off'],[1,'On']],per:[0,1,1,1,1,1]},
 {k:'sh',h:'Light',n:'Shadows',s:'Off leaves only soft shade under trees and buildings',o:[[0,'Off'],[1024,'Low'],[2048,'Medium'],[4096,'High'],[6144,'Very high']],per:[1,1,2,2,3,4]},
 {k:'ao',n:'Contact shadows',s:'Darkens corners and where things meet the ground',o:[[0,'Off'],[1,'On']],per:[0,0,0,1,1,1]},
 {k:'ray',n:'Sunbeams',s:'Light through clouds, trees and haze',o:[[0,'Off'],[1,'Low'],[2,'Medium'],[3,'High'],[4,'Very high']],per:[0,0,1,2,3,4]},
 {k:'bloom',n:'Glow',s:'Bright light spills over a little',o:[[0,'Off'],[1,'On']],per:[0,0,1,1,1,1]},
 {k:'sea',h:'World',n:'Water',s:'Fineness of the waves, and reflections from Medium up',o:[['lowest','Lowest'],['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra']],per:[0,1,2,3,4,4]},
 {k:'mir',n:'True reflections',s:'Boats, trees and your own ride mirrored in the water',o:[[0,'Off'],[.5,'On'],[1,'Full detail']],per:[0,0,0,0,0,1]},
 {k:'cloud',n:'Clouds',s:'3D clouds have real depth but cost the most',o:[[0,'Simple'],[.36,'3D'],[.5,'3D, finer'],[.6,'3D, finest']],per:[0,0,0,1,2,3]},
 {k:'dist',n:'Detail distance',s:'How far off trees, rocks and hills stay detailed',o:[[0,'Very near'],[1,'Near'],[2,'Medium'],[3,'Far'],[4,'Very far'],[5,'Farthest']],per:[0,1,2,3,4,5]},
 {k:'veg',n:'Trees, grass and crowds',o:[[0,'Sparse'],[1,'Light'],[2,'Medium'],[3,'Full'],[4,'Extra'],[5,'Lush']],per:[0,1,2,3,4,5],load:1},
 {k:'tex',n:'Surfaces and people',o:[[0,'Low'],[1,'Medium'],[2,'High']],per:[0,0,1,2,2,2],load:1},
];
// these have nothing to do with the level
export const VIEW_GX=[
 {k:'bri',h:'Your view',n:'Brightness',o:[[.7,'70%'],[.8,'80%'],[.9,'90%'],[1,'Normal'],[1.1,'110%'],[1.2,'120%'],[1.3,'130%']],d:1},
 {k:'mood',n:'Island colors',s:'Each island has its own color mood, as in a film',o:[[0,'Off'],[1,'On']],d:1},
 {k:'fov',n:'Field of view',s:'While flying. Wider shows more to the sides',o:[[1.15,'Narrow'],[1,'Normal'],[.87,'Wide'],[.76,'Very wide']],d:1},
 {k:'blur',n:'Speed blur',s:'Softens the edges of the picture when you fly fast',o:[[0,'Off'],[1,'On']],d:0},
 {k:'cap',h:'Smoothness',n:'Frame rate limit',s:'A lower limit keeps a laptop cooler and quieter',o:[[0,'None'],[120,'120'],[60,'60'],[30,'30']],d:0},
 {k:'brake',n:'Automatic sharpness',s:'Draws fewer pixels while the game runs below 20 frames a second',o:[[0,'Off'],[1,'On']],d:1},
];
const has=(p,gx)=>p.o.some(q=>q[0]===gx?.[p.k]);
export const chosen=gx=>PARTS_GX.filter(p=>has(p,gx)).length;
// the value of one part: the player's choice, or what the level says
export function pick(k,gx,q){const p=PARTS_GX.find(p=>p.k===k);return has(p,gx)?gx[k]:p.per?p.o[p.per[LEVELS.indexOf(q)]][0]:null}
export function view(k,gx){const p=VIEW_GX.find(p=>p.k===k);return has(p,gx)?gx[k]:p.d}
// everything the renderer needs for a level with the player's choices laid over it
export function recipe(q,gx){const i=LEVELS.indexOf(q),g=k=>pick(k,gx,q),v=g('veg'),d=g('dist'),r=g('ray');
 return {mp:[.5,.95,2.1,3.8,8.4,14][i],res:g('res'),sh:g('sh'),ms:g('ms'),fin:g('fin'),ao:g('ao'),bloom:g('bloom'),ray:[null,[10,.25],[16,.5],[24,.5],[36,.6]][r],haze:i>1,jet:[6,8,11,14,18,22][i],vol:g('cloud'),steps:g('cloud')>.5?128:g('cloud')>.4?112:96,mir:g('mir'),shr:i===5?1.25:1,sea:g('sea'),tex:g('tex'),
  lod:[.5,.7,1,1.35,2,2.8][d],near:[[18,70],[34,110],[52,170],[72,240],[95,290],[125,370]][d],veg:[.25,.45,.75,1,1.4,2][v],flat:v===0,far:v>2}}
// the next choice along, or back to the level after the last one
export function turn(k,gx,by,skip){const p=PARTS_GX.find(p=>p.k===k),V=VIEW_GX.find(p=>p.k===k),L=(p?[undefined]:[]).concat((p||V).o.map(q=>q[0]).filter(v=>!skip?.(k,v))),at=p?(has(p,gx)?gx[k]:undefined):view(k,gx),v=L[(Math.max(0,L.indexOf(at))+by+L.length)%L.length];
 if(v===undefined||V&&v===V.d)delete gx[k];else gx[k]=v}
