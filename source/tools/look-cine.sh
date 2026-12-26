# cine.sh out story [n] : the first n moves of a story scene
O=$1;I=$2;N=${3:-6};A=("G.save.opts.all=true;G.gxT=true;G.story.done={s1:90,s2:90,s3:90,s4:90,s5:90,s6:90,s7:90};await G.taleOpen('$I');G.halt=true;G.clk=1000;window.sf=n=>{for(let i=0;i<n;i++){G.clk+=33;G.pt=G.clk-33;G.frame(G.clk)}};sf(3);G.cin.t=6;return G.cin.S.m.n?Object.keys(G.cin.S):0")
for i in $(seq 2 $N); do A+=("G.sayNext();G.sayNext();if(!G.saying)return 'end';G.saying.n=999;G.cin.t=99;sf(1);G.cin.t=7;return [G.cin.n,G.cin.S.az]");done
S=${S:-960x540} F=/tmp/dev/dist/Updraft.html Q=${Q:-high} timeout 110 node /tmp/air.mjs /tmp/$O "${A[@]}" | cut -c1-200
python3 /tmp/grid.py /tmp/$O.jpg ${C:-2} ${GW:-800} ${GH:-450} $(for i in $(seq 0 $((N-1))); do echo /tmp/${O}_$i.jpg; done)
