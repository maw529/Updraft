#!/bin/bash
# plans the roads of every island: bash tools/roads.sh [isle...]
cd "$(dirname "$0")/.."; npx esbuild tools/roads.mjs --bundle --platform=node --format=esm --loader:.webp=empty --loader:.mp3=empty --loader:.bin=empty --outfile=/tmp/roads_b.mjs --log-level=warning || exit 1
for i in ${@:-marisol frost mikazuki nation ixkaan}; do timeout 100 node /tmp/roads_b.mjs $i & done; wait
node -e "
const fs=require('fs');let o='// Written by tools/roads.sh. For each road: x, height, z of every point, and where it is a bridge (1 ours, 2 a bridge that stands there already).\nexport const ROADS={\n';
for(const id of ['marisol','frost','mikazuki','nation','ixkaan'])o+=id+':['+JSON.parse(fs.readFileSync('/tmp/roads/'+id+'.json')).map(r=>'{p:['+r.pts.flat().map(v=>+v.toFixed(1)).join()+'],b:\\''+r.br.join('')+'\\'}').join(',\n')+'],\n';
fs.writeFileSync('src/roaddata.js',o+'};\n')"
