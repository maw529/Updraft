// Grows the tree meshes once with ez-tree (MIT, Daniel Greenheck) and packs them small. Output: assets/trees.bin
import * as THREE from 'three';import fs from 'fs';import {Tree} from '/tmp/ezlib/tree.js';import TreeOptions from '/tmp/ezlib/options.js';

const P=n=>JSON.parse(fs.readFileSync(`/tmp/ezlib/presets/${n}.json`));
// name, preset, seeds, height in metres, leaf cell, bark layer, tweaks for near and mid meshes
const SP=[['oak','oak_medium',[35729,911],10.5,0,10,{ch:[7,3,3],lc:9,ls:4.6},{ch:[6,3,0],lv:2,lc:6,ls:8.4}],['ash','ash_medium',[29919,77],11,1,10,{ch:[7,3,2],lc:9,ls:2.3},{ch:[6,3],lv:2,lc:6,ls:4.4}],['aspen','aspen_medium',[4242,3],10.5,2,10,{lc:13,ls:1.9},{lv:2,lc:6,ls:3.1}],['pine','pine_medium',[123,9],12.5,3,11,{lc:9,ls:2.3,ch:[96]},{lc:5,ls:3,ch:[66]}],['bush','bush_1',[5],1.9,0,10,{ch:[6,3,2],lc:6,ls:2},{ch:[6,3],lv:2,lc:4,ls:3.8}]];
const out=[],meta=[];let off=0;const push=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);out.push(b);const o=off;off+=b.length;const pad=(4-off%4)%4;if(pad){out.push(Buffer.alloc(pad));off+=pad}return o};
for(const [name,pre,seeds,H,cell,bark,near,mid] of SP)for(const seed of seeds){const lods=[];let K=0,cx=0,cz=0;for(const [li,tw] of [near,mid].entries()){const j=P(pre);j.seed=seed;const b=j.branch,L=j.leaves;const full=L.count;
  const cap=(o,m)=>{for(const k in o)o[k]=Math.max(k==='0'||o!==b.segments?1:3,Math.min(o[k],m[+k]))};cap(b.sections,li?[4,2,1,1]:[7,4,2,1]);cap(b.segments,li?[4,3,3,3]:[7,4,3,3]);
  if(tw.ch)tw.ch.forEach((c,i)=>b.children[i]=c);if(tw.lv)b.levels=Math.min(b.levels,tw.lv);if(tw.lc)L.count=tw.lc;if(tw.lk)L.count=Math.max(1,Math.round(full*tw.lk));if(tw.ls)L.size=tw.ls>=3&&name==='oak'?tw.ls:L.size*tw.ls;
  const o=new TreeOptions(),t=new Tree(o);const gi=t.generateBranchIndices.bind(t);t.generateBranchIndices=(q,br)=>{if(br.level===o.branch.levels&&br.level>0&&(li||br.level>1||name==='pine'))return;gi(q,br)};t.loadFromJson(j);const B=t.branches,Q=t.leaves;const all=[...Q.verts];if(!li){let y=0;for(let i=1;i<all.length;i+=3)y=Math.max(y,all[i]);K=H/y}
  {const used=new Map(),nv=[],nn=[],nu=[];B.indices=B.indices.map(i=>{if(!used.has(i)){used.set(i,nv.length/3);nv.push(...B.verts.slice(i*3,i*3+3));nn.push(...B.normals.slice(i*3,i*3+3));nu.push(...B.uvs.slice(i*2,i*2+2))}return used.get(i)});B.verts=nv;B.normals=nn;B.uvs=nu}
  const nb=B.verts.length/3,nl=Q.verts.length/3,n=nb+nl;const pos=new Int16Array(n*3),nor=new Int8Array(n*4),uv=new Uint8Array(n*2),bk=new Uint16Array(n*2);let R=0;
  let my=0;for(let i=0;i<nl;i++)my+=Q.verts[i*3+1];my=my/nl*K;
  for(let i=0;i<n;i++){const l=i>=nb,s=l?Q:B,k=l?i-nb:i;const x=s.verts[k*3]*K,y=s.verts[k*3+1]*K,z=s.verts[k*3+2]*K;pos.set([x*1000,y*1000,z*1000].map(Math.round),i*3);R=Math.max(R,Math.hypot(x,z));
   let nx=s.normals[k*3],ny=s.normals[k*3+1],nz=s.normals[k*3+2];if(l){const dx=x,dy=(y-my*.75)*1.1+.6,dz=z,q=Math.hypot(dx,dy,dz)||1;nx=dx/q;ny=dy/q;nz=dz/q}const q=Math.hypot(nx,ny,nz)||1;nor.set([nx/q*127,ny/q*127,nz/q*127,l?Math.round(Math.min(1,Math.hypot(x,(y-my),z)/(H*.42))*127):-1].map(Math.round),i*4);
   if(l){uv.set([Q.uvs[k*2]*255,Q.uvs[k*2+1]*255],i*2)}else bk.set([B.uvs[k*2]*2000,Math.min(65535,Math.abs(y/K*0+B.uvs[k*2+1])*0+y*1500)].map(Math.round),i*2)}
  const idx=new Uint16Array(B.indices.length+Q.indices.length);idx.set(B.indices);Q.indices.forEach((v,i)=>idx[B.indices.length+i]=v+nb);if(n>65535)throw n;
  lods.push({n,ni:idx.length,p:push(pos),q:push(nor),u:push(uv),b:push(bk),i:push(idx)});console.log(name,seed,'lod',li,'tris',idx.length/3,'leaves',nl/4,'R',R.toFixed(1))}
 meta.push({name,H,cell,bark,lods})}
const h=Buffer.from(JSON.stringify(meta));const l=Buffer.alloc(4);const pad=Buffer.alloc((4-h.length%4)%4,32);l.writeUInt32LE(h.length+pad.length);fs.writeFileSync('assets/trees.bin',Buffer.concat([l,h,pad,...out]));console.log('bytes',fs.statSync('assets/trees.bin').size);
