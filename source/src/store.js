// Bigger things than the save file can hold: recorded flights and full-size pictures. They live in the
// browser's own database; where that is blocked they last until the page is closed.
const mem={flights:new Map(),pics:new Map()};let db=null,opening=null;
const open=()=>opening||(opening=new Promise(ok=>{let q;const no=()=>ok(null);try{q=indexedDB.open('updraft',1)}catch{return no()}q.onupgradeneeded=()=>{for(const s in mem)q.result.createObjectStore(s)};q.onsuccess=()=>{db=q.result;db.onversionchange=()=>db.close();ok(db)};q.onerror=q.onblocked=no;setTimeout(no,3000)}));
const run=async(store,mode,f)=>{const d=await open();if(!d)return null;return new Promise(ok=>{try{const t=d.transaction(store,mode),r=f(t.objectStore(store));t.oncomplete=()=>ok({v:r?.result});t.onerror=t.onabort=()=>ok(null)}catch{ok(null)}})};
export const Store={
 async put(s,k,v){const r=await run(s,'readwrite',o=>o.put(v,k));if(!r)mem[s].set(k,v);return !!r},
 async get(s,k){if(mem[s].has(k))return mem[s].get(k);return (await run(s,'readonly',o=>o.get(k)))?.v},
 async del(s,k){mem[s].delete(k);await run(s,'readwrite',o=>o.delete(k))},
 async keys(s){return [...mem[s].keys(),...((await run(s,'readonly',o=>o.getAllKeys()))?.v||[])]},
 async wipe(){for(const s in mem){mem[s].clear();await run(s,'readwrite',o=>o.clear())}}};
