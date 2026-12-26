// The flying club: how far it has grown, what has been earned and what is on the shelf. Everything is worked out from the save,
// so whatever a player did before the club existed counts too.
import {LIVERIES} from './actors.js';
import {FINDS,HOME_FINDS} from './finds.js';
import {MISSIONS} from './missions.js';
import {ISLANDS} from './islands.js';import {MORE} from './isles.js';
export const STAGES=[
 {b:0,n:'A tent and a windsock',d:'Every club starts somewhere.'},
 {b:1,n:'The hut',d:'A door that locks, a stove and a kettle.'},
 {b:3,n:'The workshop',d:'Somewhere dry to patch a wing.'},
 {b:5,n:'The clubhouse',d:'Two floors, a veranda and a proper sign.'},
 {b:7,n:'Tower and café',d:'Visitors have started turning up for the cake.'},
 {b:9,n:'The big hangar',d:'Lights along the path, flags on the poles.'},
 {b:12,n:'Headquarters',d:'A fountain, a golden wing, and your name on the plaque.'},
];
const PL=(n,a,b=a+'s')=>`${n} ${n===1?a:b}`;
const COUNT={b:n=>PL(n,'badge'),g:n=>PL(n,'gold badge'),f:n=>PL(n,'golden feather'),d:n=>PL(n,'discovery','discoveries'),p:n=>PL(n,'photo'),h:n=>PL(n,'good turn'),s:n=>n>19?'Finish the story':`Fly ${PL(n,'story flight')}`};
// u: b badges, g gold badges, f feathers, d discoveries, p photos, id one discovery, i every discovery on an island
export const needText=u=>u.id?`Find “${FINDS.find(f=>f.id===u.id).n}”`:u.i?`All discoveries on ${ISLANDS[u.i].name}`:Object.keys(u).map(k=>COUNT[k](u[k])).join(' and ');
export const WEAR=[
 {k:'outfit',v:'varsity',n:'Club jacket',t:'Outfit',u:{b:1}},{k:'scarfP',v:'chevrons',n:'Chevron scarf',t:'Scarf pattern',u:{b:2}},{k:'outfit',v:'aero',n:'Display team suit',t:'Outfit',u:{b:4}},{k:'scarfP',v:'tartan',n:'Tartan scarf',t:'Scarf pattern',u:{b:5}},{k:'head',v:'captain',n:'Captain’s cap',t:'Headwear',u:{b:6}},{k:'outfit',v:'captain',n:'Captain’s uniform',t:'Outfit',u:{b:8}},{k:'head',v:'laurel',n:'Gold laurel',t:'Headwear',u:{g:6}},
 {k:'head',v:'prop',n:'Propeller cap',t:'Headwear',u:{d:3}},{k:'outfit',v:'explorer',n:'Explorer outfit',t:'Outfit',u:{d:6}},{k:'head',v:'ears',n:'Cat ears',t:'Headwear',u:{id:'cats'}},{k:'scarfP',v:'stars',n:'Star scarf',t:'Scarf pattern',u:{f:10}},
];
const best=(g,...ids)=>Math.min(...ids.map(i=>g.save.best[i]||0)),gold=(g,v)=>[0,1,2,3].filter(c=>g.cls(v,c).b===3).length;
// each trophy: how far along (now, goal)
export const TROPHIES=[
 {id:'first',n:'First wings',h:'Earn any badge',i:'wing',f:g=>[g.badges(),1]},
 {id:'glider',n:'Glider cup',h:'Gold in all four glider classes',i:'glider',f:g=>[gold(g,'glider'),4]},
 {id:'belt',n:'Jet Pack cup',h:'Gold in all four Jet Pack classes',i:'belt',f:g=>[gold(g,'belt'),4]},
 {id:'gyro',n:'Gyrocopter cup',h:'Gold in all four gyrocopter classes',i:'gyro',f:g=>[gold(g,'gyro'),4]},
 {id:'plane',n:'Seaplane cup',h:'Gold in all four seaplane classes',i:'plane',f:g=>[gold(g,'plane'),4]},
 {id:'shell',n:'Human cannonball',h:'80 or more in all three cannonball games',i:'star',f:g=>[['c0','c1','c2'].filter(i=>best(g,i)>=80).length,3]},
 {id:'diver',n:'Skydiving cup',h:'80 or more in all three skydives',i:'chute',f:g=>[['d0','d1','d2'].filter(i=>best(g,i)>=80).length,3]},
 {id:'hopper',n:'Golden spring',h:'80 or more in all three spring boots games',i:'spring',f:g=>[['h0','h1','h2'].filter(i=>best(g,i)>=80).length,3]},
 {id:'racer',n:'Air race cup',h:'Win any air race championship',i:'plane',f:g=>[Object.values(g.save.race?.trophy||{}).filter(p=>p===1).length?1:0,1]},
 {id:'grand',n:'Grand Prix cup',h:'Win the Grand Prix championship',i:'crown',f:g=>[g.save.race?.trophy?.grand===1?1:0,1]},
 {id:'stunts',n:'Barnstormer',h:'Gold at all five stunt shows',i:'star',f:g=>[Object.keys(ISLANDS).filter(i=>g.showDone(i)===3).length,5]},
 {id:'combo',n:'Smoke signal',h:'A gold combo in Free flight, on any island',i:'wing',f:g=>[Object.values(g.save.combo||{}).some(s=>s>=25000)?1:0,1]},
 {id:'flawless',n:'Flawless',h:'Score 100 on any test',i:'100',f:g=>[g.save.stamps.hundred?1:0,1]},
 ...Object.values(ISLANDS).map(i=>({id:'f_'+i.id,n:i.name+' feathers',h:`All ten golden feathers on ${i.name}`,i:'feather',f:g=>[(g.save.feathers[i.id]||[]).length,10]})),
 {id:'compass',n:'Brass compass',h:'Make eight discoveries',i:'compass',f:g=>[g.findsN(),8]},
 {id:'globe',n:'Golden globe',h:'Make every discovery on the five islands, and one in the air',i:'globe',f:g=>[FINDS.slice(0,HOME_FINDS).filter(f=>g.save.finds[f.id]).length,HOME_FINDS]},
 ...Object.values(MORE).map(i=>({id:'f_'+i.id,n:i.name+' feathers',h:`All ten golden feathers on ${i.name}`,i:'feather',f:g=>[(g.save.feathers[i.id]||[]).length,10],far:i.id})),
 {id:'sextant',n:'Old sextant',h:'Make every discovery on Lantern Shoals, Cinder and the Aerie',i:'compass',f:g=>[FINDS.slice(HOME_FINDS).filter(f=>g.save.finds[f.id]).length,FINDS.length-HOME_FINDS]},
 {id:'neighbour',n:'Good neighbour',h:'Do ten good turns in Free flight',i:'sun',f:g=>[g.goodN(),10]},
 {id:'dash',n:'First to the post',h:'Win five races that a rival offers in Free flight',i:'plane',f:g=>[g.save.good?.race||0,5]},
 {id:'lantern',n:'The Lantern Road',h:'Finish the story',i:'sun',f:g=>[Object.keys(g.save.story?.done||{}).length,20]},
 {id:'camera',n:'Silver camera',h:'Take ten pictures in photo mode',i:'camera',f:g=>[g.save.shots||0,10]},
 {id:'daily',n:'Early bird',h:'Finish today’s flight on seven different days',i:'sun',f:g=>[g.save.daily.count||0,7]},
 {id:'tests',n:'Full logbook',h:'Finish every test and bonus game',i:'book',f:g=>[MISSIONS.filter(m=>g.save.best[m.id]!==undefined).length,MISSIONS.length]},
 {id:'master',n:'Master of the club',h:'Gold in twelve classes',i:'crown',f:g=>[g.golds(),12]},
];
const ICON={wing:'<path d="M3 13c5-7 13-8 18-7-2 2-3 3-6 4 1 0 2 0 3-.3-2 2.300-4 3-7 3.300-3 .300-5 0-8 0z"/>',glider:'<path d="M12 5l10 9-10-3L2 14z"/><path d="M12 11l-3 6h6z"/>',belt:'<rect x="6" y="5" width="4.500" height="10" rx="2.200"/><rect x="13.500" y="5" width="4.500" height="10" rx="2.200"/><path d="M7 16h2.500l-1.200 4zM14.500 16H17l-1.200 4z"/>',gyro:'<rect x="2" y="4.500" width="20" height="1.800" rx=".900"/><path d="M11.200 6h1.600v5h-1.600zM6 11h9c3 0 4 2 4 4H9c-2 0-3-2-3-4z"/><circle cx="9" cy="18" r="1.600"/><circle cx="16" cy="18" r="1.600"/>',plane:'<path d="M11 3h2l.6 4H22v2.600l-8.200.8-.6 6.600 3 1.400V20H7.800v-1.600l3-1.400-.6-6.600L2 9.600V7h8.400z"/><rect x="6.500" y="4.500" width="1.500" height="9" rx=".7"/><rect x="16" y="4.500" width="1.500" height="9" rx=".7"/>',star:'<path d="M12 3l2.700 5.900 6.300.700-4.700 4.300 1.300 6.300L12 17l-5.600 3.200 1.300-6.300L3 9.600l6.300-.700z"/>',chute:'<path d="M3 11a9 7 0 0118 0c-2-1.500-4-1.500-6 0-2-1.500-4-1.500-6 0-2-1.500-4-1.500-6 0z"/><path d="M4 12l7.500 7M20 12l-7.500 7M12 12v7" fill="none" stroke="currentColor" stroke-width="1.200"/>',spring:'<path d="M7 5h10M7 9l10 2M7 13l10 2M7 17l10 2" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',feather:'<path d="M20 3C10 4 5 10 6 18l-2 3 1 .500 2-3C15 18 20 12 20 3z"/>',compass:'<path fill-rule="evenodd" d="M12 3a9 9 0 100 18 9 9 0 000-18zm4 5l-2.500 5.500L8 16l2.500-5.500z"/>',globe:'<path fill-rule="evenodd" d="M12 3a9 9 0 100 18 9 9 0 000-18zM5 9.500h14v1H5zm0 4.500h14v1H5zM11.500 4h1v16h-1z"/>',camera:'<path fill-rule="evenodd" d="M9 5h6l1.500 2.500H20a1.500 1.500 0 011.500 1.500v9a1.500 1.500 0 01-1.500 1.500H4A1.500 1.500 0 012.500 18V9A1.500 1.500 0 014 7.500h3.500zM12 9.500a4 4 0 100 8 4 4 0 000-8z"/>',sun:'<circle cx="12" cy="12" r="4.500"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2 2M16.700 16.700l2 2M18.700 5.300l-2 2M7.300 16.700l-2 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',book:'<path d="M3 5c3-1 6-1 8.500.500v14C9 18 6 18 3 19zM21 5c-3-1-6-1-8.500.500v14C15 18 18 18 21 19z"/>',crown:'<path d="M3 7l5 4 4-7 4 7 5-4-2 11H5z"/>','100':'<text x="12" y="16.500" text-anchor="middle" font-size="11" font-weight="900">100</text>'};
export const cup=(i,on)=>`<svg viewBox="0 0 60 66" class="cup ${on?'on':''}" aria-hidden="true"><path class="h" d="M14 12H5c0 13 5 19 13 20M46 12h9c0 13-5 19-13 20" fill="none"/><path class="a" d="M12 6h36c0 22-6 34-14 36v7h8v5H18v-5h8v-7C18 40 12 28 12 6z"/><rect class="p" x="14" y="55" width="32" height="8" rx="1.500"/><g class="i" transform="translate(18 9)">${ICON[i]}</g></svg>`;
export const met=(g,u)=>!u||!!g.save.opts.all||Object.keys(u).every(k=>k==='id'?!!g.save.finds[u.id]:k==='i'?FINDS.filter(f=>f.i===u.i).every(f=>g.save.finds[f.id]):({b:g.badges(),g:g.golds(),f:g.feathersN(),d:g.findsN(),p:g.save.shots||0,h:g.goodN(),s:Object.keys(g.save.story?.done||{}).length})[k]>=u[k]);
export const stageOf=b=>{let s=0;STAGES.forEach((q,i)=>{if(b>=q.b)s=i});return s};
const W=Object.fromEntries(WEAR.map(w=>[w.k+':'+w.v,w]));
export const careerPart={
 findsN(){return Object.keys(this.save.finds).length},
 wearNeed(k,v){const w=W[k+':'+v];return w&&!met(this,w.u)?needText(w.u):null},
 // everything earned so far, as id > line of news
 earned(){const o=new Map(),s=stageOf(this.badges());for(let i=1;i<=s;i++)o.set('club'+i,'The club has grown: '+STAGES[i].n);for(const t of TROPHIES){const [a,b]=t.f(this);if(a>=b)o.set('t_'+t.id,'Trophy: '+t.n)}for(const w of WEAR)if(met(this,w.u))o.set('w_'+w.k+w.v,`New in the wardrobe: ${w.n}`);LIVERIES.forEach((l,i)=>{if(l.u&&met(this,l.u))o.set('l_'+i,'New paint: '+l.n)});return o},
 // what is new since the last look; the first look of a session only takes note
 careerNews(){const now=this.earned(),old=this.crOld;this.crOld=now;return old&&!this.save.opts.all?[...now].filter(([k])=>!old.has(k)).map(q=>q[1]):[]},
 careerToast(){this.careerNews().forEach((n,i)=>setTimeout(()=>{if(this.mode==='fly'||this.mode==='photo')this.toast(n,{c:'#ffd23f',l:3.5});if(!i)this.au.fx('stamp')},2600+i*1500))},
 unseen(){if(this.save.opts.all)return 0;let n=0;for(const k of this.earned().keys())if(!this.save.shelf[k])n++;return n},
 clubLine(){const n=this.unseen(),b=this.badges(),q=STAGES[stageOf(b)+1];return n?`${n} new ${n===1?'thing':'things'} to see`:q?`Next: ${q.n}, at ${PL(q.b,'badge')}`:'Headquarters, trophies and wardrobe'},
 async club(){if(this.busy)return;this.busy=1;const tod=this.w.id==='marisol'?this.gfx.todName:'morning';this.clearFlight();this.hud.clear();this.back=null;if(this.w.id!=='marisol')await this.loadWorld('marisol',tod);this.busy=0;this.mode='club';this.au.play('menu');this.clT=0;
  const b=this.badges(),s=stageOf(b),S=this.save,E=this.earned(),nw=k=>E.has(k)&&!S.shelf[k]&&!S.opts.all?'<u class="nw">New</u>':'',T=TROPHIES.map(t=>{const [a,g]=t.f(this),on=a>=g;return {t,on,h:`<div class="tr ${on?'on':''}">${cup(t.i,on)}<div><b>${t.n}${nw('t_'+t.id)}</b>${t.h}${on||g===1?'':`<span class="pg"><i style="width:${Math.min(1,a/g)*100}%"></i></span><em>${Math.min(a,g)} of ${g}</em>`}</div></div>`}}),q=STAGES[s+1];
  const item=(id,n,t,u,x='')=>{const on=met(this,u);return `<div class="un ${on?'on':''}">${x}<b>${n}${nw(id)}</b>${on?t:'Needs '+lc(needText(u))}</div>`};
  this.show(`<div class="sheet club fade"><header><h2>Flying club</h2><p></p><button class="bk" data-a="clubview">Look around</button><button class="bk" data-a="home" data-f>Back</button></header><div class="body" tabindex="0"><div class="stg">${STAGES.map((g,i)=>`<div class="${i<=s?'on':''} ${i===s?'now':''}"><i>${g.b||'•'}</i><span>${g.n}${nw('club'+i)}</span></div>`).join('')}</div><p class="nx"><b>${STAGES[s].n}.</b> ${STAGES[s].d}<br>${q?`${PL(b,'badge')} so far. ${q.n} opens at ${q.b}.`:'Twelve badges and more. There is nothing left to build.'}</p>
  <h3 class="sec">Trophies<small>${T.filter(t=>t.on).length} of ${T.length}</small></h3><div class="trs">${T.map(t=>t.h).join('')}</div>
  <h3 class="sec">Wardrobe<small>${WEAR.filter(w=>met(this,w.u)).length} of ${WEAR.length}</small></h3><div class="uns">${WEAR.map(w=>item('w_'+w.k+w.v,w.n,w.t,w.u)).join('')}</div><div class="row" style="margin-top:.9em"><button class="btn" data-a="look:clothes">Get changed</button></div>
  <h3 class="sec">Paint<small>${LIVERIES.filter(l=>met(this,l.u)).length} of ${LIVERIES.length}</small></h3><div class="uns">${LIVERIES.map((l,i)=>l.u?item('l_'+i,l.n,'For every vehicle',l.u,`<span class="sw">${l.c.map(c=>`<i style="background:${c}"></i>`).join('')}</span>`):'').join('')}</div><div class="row" style="margin-top:.9em"><button class="btn" data-a="hangar">Choose paint in the hangar</button></div></div></div>`);
  if(!S.opts.all){for(const k of E.keys())S.shelf[k]=1}this.saveNow();this.back=()=>this.home()},
 clubView(){this.clY=0;this.show(`<div class="cv"><p><b>${STAGES[stageOf(this.badges())].n}</b>${STAGES[stageOf(this.badges())].d}</p><button class="btn pri" data-a="club" data-f>Back to the club</button></div>`);this.mode='club';this.clFree=1;this.back=()=>this.club()},
};
const lc=s=>/^(All|Find)/.test(s)?s[0].toLowerCase()+s.slice(1):s;
