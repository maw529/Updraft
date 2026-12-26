// Ultra+: the island, boats, trees and rides drawn a second time from below the water line, so the sea and lakes at sea level
// carry a true reflection. The water shader bends it with the waves; where nothing stands it keeps its own sky.
import * as THREE from 'three';
import {U} from './gfx.js';import {MIR_TREES} from './flora.js';
const V=THREE.Vector3;
export class Mirror{
 constructor(g,k=.5){this.g=g;this.k=k;this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,generateMipmaps:false});this.cam=new THREE.PerspectiveCamera();this.size=new THREE.Vector2();this.pl=new THREE.Plane();this.q=new THREE.Vector4();this.c4=new THREE.Vector4()}
 render(R){const g=this.g,c=g.cam,m=this.cam,on=c.position.y>.3&&c.position.y<900&&U.uInCave.value<.3;U.uMirK.value=0;if(!on)return;R.getDrawingBufferSize(this.size);const w=Math.max(2,Math.round(this.size.x*this.k)),h=Math.max(2,Math.round(this.size.y*this.k));if(this.rt.width!==w||this.rt.height!==h)this.rt.setSize(w,h);
  const p=c.position,d=c.getWorldDirection(new V()),up=new V(0,1,0).applyQuaternion(c.quaternion);m.position.set(p.x,-p.y,p.z);m.up.set(-up.x,up.y,-up.z);m.lookAt(p.x+d.x,-p.y-d.y,p.z+d.z);m.near=c.near;m.far=c.far;m.updateMatrixWorld();m.projectionMatrix.copy(c.projectionMatrix);
  U.uMirM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
  // nothing below the surface may show: tilt the near plane onto the water
  this.pl.set(new V(0,1,0),.15).applyMatrix4(m.matrixWorldInverse);const n=this.pl.normal,k=this.c4.set(n.x,n.y,n.z,this.pl.constant),e=m.projectionMatrix.elements,q=this.q;q.x=(Math.sign(k.x)+e[8])/e[0];q.y=(Math.sign(k.y)+e[9])/e[5];q.z=-1;q.w=(1+e[10])/e[14];k.multiplyScalar(2/k.dot(q));e[2]=k.x;e[6]=k.y;e[10]=k.z+1;e[14]=k.w;m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
  const S=g.scene,hide=[g.water,g.sky,g.night?.stars,g.night?.met,g.sky3.mesh,g.wisps?.m,g.wx?.fall?.m,...(g.noMirror||[])].filter(o=>o?.visible);hide.forEach(o=>o.visible=false);
  const old=R.getRenderTarget(),cc=R.getClearColor(new THREE.Color()),ca=R.getClearAlpha(),su=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setClearColor(0,0);const L=U.uLod.value,l0=L.x,l1=L.y,fl=g.flora;L.set(...MIR_TREES);fl?.few(true);R.setRenderTarget(this.rt);R.clear();R.render(S,m);fl?.few(false);L.set(l0,l1);R.setRenderTarget(old);R.setClearColor(cc,ca);R.shadowMap.autoUpdate=su;hide.forEach(o=>o.visible=true);U.uMir.value=this.rt.texture;U.uMirK.value=1}
 dispose(){this.rt.dispose();U.uMirK.value=0;U.uMir.value=null}
}
