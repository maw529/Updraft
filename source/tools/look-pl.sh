# pl.sh out isle "x,y,z,tx,ty,tz[,fov]" ...
O=$1;I=$2;shift 2
A=("G.gfx.setQuality('${Q:-high}');await G.loadWorld('$I','${TOD:-day}');G.mode='menu';G.ui.style.display='none';G.hud.clear();window.vw=(x,y,z,a,b,d,f=60)=>{const c=G.gfx.cam,V=c.position.constructor;G.frame=()=>{c.position.set(x,y,z);c.up.set(0,1,0);c.zoom=1;c.fov=f;c.updateProjectionMatrix();c.lookAt(a,b,d);c.updateMatrixWorld();for(let i=0;i<60;i++){G.w.update(1/20,c.position,null);G.fx.update(1/20)}G.fx.m.material.uniforms.uPx.value=G.gfx.r.domElement.height/(2*Math.tan(f*Math.PI/360));G.gfx.frame(.03,new V(a,b,d).lerp(c.position,.6),110)};G.frame();return G.gfx.r.info.render.triangles}")
for v in "$@"; do A+=("return vw($v)"); done
F=${F:-/tmp/dev/dist/Updraft.html} S=${S:-800x450} timeout 500 node /tmp/air.mjs /tmp/$O "${A[@]}"
python3 /tmp/grid.py /tmp/$O.jpg ${COLS:-3} 640 360 $(for i in $(seq 1 $(( $# ))); do echo /tmp/${O}_$i.jpg; done)
