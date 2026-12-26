import {chromium} from '/opt/node-tools/node_modules/playwright/index.mjs';import {build} from '/home/user/game/node_modules/esbuild/lib/main.js';import fs from 'fs';
const b=await chromium.launch();
await Promise.all([['old','/tmp/oldg/src'],['new','/home/user/game/src']].map(async([n,d])=>{const r=await build({stdin:{contents:`import {sfxInit,sfxFlight} from '${d}/sfx.js';window.S={sfxInit,sfxFlight}`,resolveDir:'/tmp'},bundle:true,preserveSymlinks:true,write:false,format:'iife',loader:{'.mp3':'binary'}});
const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.setContent('<p>');await p.addScriptTag({content:r.outputFiles[0].text});
const o=await p.evaluate(async()=>{const sr=44100,c=new OfflineAudioContext(2,sr*20,sr);const A={c,loop:{},sfx:c.createGain(),sfxRev:c.createGain()};A.sfx.connect(c.destination);S.sfxInit(A);
 // hover 0-3, off, weak 4-7, off, strong 8-14, off, taps of strong from 15
 const at=t=>t<3?.45:t<4?0:t<7?9.4/17:t<8?0:t<14?16.2/17:t<15?0:t<18.5?((t*1.6)%1<.55?16.2/17:0):0;
 for(let i=1;i<20*30;i++){const t=i/30;c.suspend(t).then(()=>{S.sfxFlight(A,{on:true,kind:'belt',speed:0,jet:at(t)});c.resume()})}
 const B=await c.startRendering();const L=B.getChannelData(0),R=B.getChannelData(1),o=new Int16Array(L.length*2);let pk=0;for(let i=0;i<L.length;i++){pk=Math.max(pk,Math.abs(L[i]));o[i*2]=Math.max(-1,Math.min(1,L[i]))*32767;o[i*2+1]=Math.max(-1,Math.min(1,R[i]))*32767}const u=new Uint8Array(o.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return [pk,btoa(s)]});
console.log(n,'peak',o[0].toFixed(3));fs.writeFileSync('/tmp/jet_'+n+'.raw',Buffer.from(o[1],'base64'))}));await b.close();
