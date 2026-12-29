// Run from any directory with "node verify-menu.cjs /path/to/vesperfall".
// Loads game scripts in actual HTML order. The DOM, canvas sink, time and
// local storage are simulated. Travel fixtures position the player at an
// actual interactable. All pickups, unlocks and callbacks use shipped logic.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const dir=path.resolve(process.argv[2]||path.join(__dirname,'..'))
const source=f=>fs.readFileSync(path.join(dir,f),'utf8')
const html=source('index.html'),scripts=[...html.matchAll(/<script src="([^"?]+)/g)].map(m=>[m[1],source(m[1])])
const counts={boots:0,events:0,frames:0,pictures:0,saves:0,roads:0}
async function boot(storage=new Map(),deny=false){
 const handlers={},elements={},pads={}
 let now=0,raf,depth=0,controller
 const check=(...xs)=>{for(const x of xs)if(typeof x==='number'&&!Number.isFinite(x))throw Error('Invalid drawing coordinate '+x)}
 const ctx=new Proxy({measureText(s){return {width:s.length*3.8}},drawImage(...a){counts.pictures++;check(...a)},
 save(){depth++},restore(){depth--;assert(depth>=0)},createLinearGradient(){return {addColorStop:check}},createRadialGradient(){return {addColorStop:check}}},{get:(o,key)=>key in o?o[key]:check})
 const listen=(event,fn)=>{(handlers[event]??=[]).push(fn)}
 const emit=(event,props={})=>{counts.events++;for(const f of handlers[event]||[])f({target:{closest:()=>null},preventDefault(){},...props})}
 const el=()=>({clientWidth:960,clientHeight:540,getContext:()=>ctx,dataset:{},classList:{add(){},remove(){}},setPointerCapture(){},addEventListener:listen,
   querySelector(s){const id=s.match(/data-act="(\d+)"/)?.[1];return {focus(){emit('focusin',{target:{dataset:{act:id}}})},scrollIntoView(){}}}})
 for(const m of html.matchAll(/id="([^"]+)"/g))elements[m[1]]=el()
 for(const m of html.matchAll(/data-pad="([^"]+)"/g)){const p=pads[m[1]]=el();p.dataset.pad=m[1]}
 const panel=elements.panel,pad=elements.pad
 const document={hidden:false,addEventListener:listen,createElement:el,documentElement:{},getElementById:i=>elements[i],querySelectorAll:()=>Object.values(pads)}
 const state={document,performance:{now:()=>now},navigator:{getGamepads:()=>[controller]},devicePixelRatio:1,
 matchMedia:()=>({matches:false}),addEventListener:listen,requestAnimationFrame(fn){raf=fn},console,
 Image:class{set src(v){this.width=this.naturalWidth=1536;this.height=this.naturalHeight=1024;this.complete=true;this.onload?.()}},
 Audio:class{play(){return Promise.resolve()}pause(){}},
 localStorage:{getItem(k){return storage.get(k)??null},setItem(k,v){if(deny)throw Error('Denied');counts.saves++;storage.set(k,v)}}}
 state.window=state
 vm.createContext(state)
 for(const [file,code] of scripts)vm.runInContext(code,state,{filename:file})
 await new Promise(resolve=>setImmediate(resolve))
 counts.boots++
 const {g,R,UI,I,options,Lash}=vm.runInContext('({g:Game,R:Realm,UI,I:Input,options:settings,Lash})',state)
 function tick(n=1){for(let i=0;i<n;i++){counts.frames++;now+=1000/60;raf(now);assert.equal(depth,0)}}
 function keys(code,n=0){emit('keydown',{code});if(n)tick(n);emit('keyup',{code})}
 function has(pattern){assert.match(panel.innerHTML,pattern)}
 function buttons(){
  return [...panel.innerHTML.matchAll(/<button\s+data-act="(\d+)"([^>]*)>(.*?)<\/button>/gs)].map(m=>({id:m[1],title:m[3].replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim(),disabled:m[2].includes('disabled')}))
 }
 function click(pattern){
  const opts=buttons(),b=opts.find(o=>(typeof pattern==='string'?pattern===o.title:pattern.test(o.title))&&!o.disabled)
  assert(b,'Missing '+pattern+' among '+opts.map(o=>o.title).join(', '))
  panel.onclick({target:{closest:()=>({dataset:{act:b.id}})}})
 }
 function place(o){
  assert(o);Object.assign(g.p,{x:o.x,y:o.y,vx:0,vy:0,anchor:o.y,base:null,inv:1,stun:0,cool:0,dash:0,lash:0,cast:0,rate:0})
 }
 const use=o=>{place(o);keys('KeyE',1)}
 const thing=type=>g.a.things.find(o=>o.type===type)
 const enter=(t,n)=>{g.enter(t,n);if(UI.on())keys('Enter');tick()}
 function gamepad(buttons){controller={axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:buttons.includes(i)}))};tick()}
 return {g,R,UI,I,options,Lash,ctx,storage,click,tick,keys,emit,has,buttons,pads,pad,enter,place,use,thing,gamepad,document}
}
const read=(h,i)=>JSON.parse(h.storage.get('vesperfall.1.file'+i))
async function fresh(){
 const h=await boot()
 h.has(/New journey/);h.click('How to play');h.keys('Escape')
 h.click('Settings');h.click(/^Touch controls/);h.click('Back')
 h.keys('Enter');h.has(/Choose a journey/)
 h.keys('ArrowDown');h.keys('Enter')
 h.has(/Take up the chain/);h.keys('Enter');h.tick(2);assert(!h.UI.on());assert.equal(h.g.slot,1)
 assert(h.g.saved&&read(h,1).intro);return h
}
async function overhead(){
 const {g,R,Lash,ctx,keys,tick,enter,emit,thing}=await fresh()
 const {contact,release,height}=R.whip
 assert(0<contact&&contact<release&&release<1)
 // The cast rolls forward from a trailing tip. During the damage window
 // every segment stays close to the horizontal line used for hit tests.
 function checkCord(reach,low,air){
  const axis=-height(low),point=t=>Lash.point(t,reach,low,air)
  const lift=Lash.cord(contact*.4,reach,low,air)
  assert(lift.hx>0&&lift.path.at(-1)[0]<0&&lift.path.at(-1)[1]<axis-12)
  assert.equal(Lash.frame(contact,low,air),low?26:air?18:6)
  let last=-Infinity
  for(let j=0;j<=40;j++){
   const t=j/40,{path}=Lash.cord(t,reach,low,air)
   for(const [x,y] of path)assert(Number.isFinite(x)&&y<0&&y>axis-40&&x<=reach+.01,'Floor or arc excursion')
   if(t>=contact*.55&&t<=contact){
    const [x,y]=path.at(-1)
    assert(x>last&&x<reach&&y<=axis,'Forward cast must not circle underfoot')
    last=x
   }
  }
  for(const t of [contact,(contact+release)/2,release]){
   const [x,y]=point(t),{path}=Lash.cord(t,reach,low,air)
   assert(Math.abs(x-reach)<.001&&Math.abs(y-axis)<.001)
   assert(path.every(([x,y],i)=>Math.abs(y-axis)<3&&(!i||x>path[i-1][0])))
  }
  assert(point(.99)[0]<0)
 }
 const lengths=new Set()
 for(const rank of [0,2,5]){
  g.s.won=Object.fromEntries([0,3,6,9].slice(0,rank).map(i=>[i,true]))
  g.s.master=rank===5;g.s.charm=rank===5?10:-1
  const {reach,power}=R.lash(g.s)
  lengths.add(reach)
  for(const [low,air] of [[false,false],[true,false],[false,true]]){
   checkCord(reach,low,air)
   for(const face of [-1,1]){
    enter(0,0);g.s.rune=face<0?6:-1
    const urn=thing('urn'),p=g.p
    p.x=240;p.face=face
    if(air){p.y-=58;p.base=null}
    urn.taken=false;urn.x=p.x+face*reach;urn.y=p.y
    // Use stationary recovery poses to avoid drifting across the boundary.
    const target=dx=>({...g.host.mobs[0],x:p.x+face*dx,y:p.y,home:p.y,w:20,h:26,
     hp:20,max:20,state:'recover',time:0,kind:'walk'})
    const edge=target(reach+9),far=target(reach+11),behind=target(-40)
    g.host.mobs=[edge,far,behind]
    if(low)emit('keydown',{code:'ArrowDown'})
    g.stop=.04;keys('KeyZ');tick(4)
    assert(p.lash>0&&p.duck===low)
    for(let i=0;i<16&&!p.crack;i++){
     assert(!urn.taken&&p.phase<contact&&edge.hp===20);tick()
    }
    assert(p.crack&&p.phase>=contact&&p.phase<=contact+1/(60*p.span)&&urn.taken)
    assert.equal(!p.base,air)
    assert.equal(edge.hp,20-power)
    // A left strike mirrors the drawing, without rotating the chain or body.
    let mirrored=0
    const probe=new Proxy(ctx,{get:(c,k)=>k==='rotate'?()=>assert.fail('Spinning cast'):
     k==='scale'?(x,y)=>{assert.equal(x,face);assert.equal(y,1);mirrored++}:c[k]})
    for(const phase of [contact*.4,contact,release])Lash.hero(probe,{...p,phase},g.s,true)
    assert.equal(mirrored,3)
    tick(12)
    assert(p.phase>=release&&p.face===face)
    assert.deepEqual([edge.hp,far.hp,behind.hp],[20-power,20,20])
    if(low)emit('keyup',{code:'ArrowDown'})
   }
  }
 }
 assert.equal(lengths.size,3)
 enter(0,0)
 g.stop=.04;keys('Space');tick(5);assert(g.p.vy<0)
 g.stop=.04;keys('KeyC');tick(5);assert(g.p.dash>0)
 enter(0,0);g.stop=.04;keys('KeyV');tick(5);assert(g.shots.length)
}
async function controls(){
 const h=await fresh(),{g,keys,tick,click,has,UI,emit,place,use,gamepad,pad,pads,thing}=h
 assert(!pad.hidden);const x=g.p.x
 keys('ArrowRight',15);assert(g.p.x>x+14)
 keys('KeyZ',15);assert(thing('urn').taken)
 const y=g.p.y;keys('Space',16);assert(g.p.y<y-40)
 keys('ShiftLeft',4);assert(g.p.dash>0);tick(70)
 keys('KeyV',1);assert(g.shots.length&&g.p.focus<100)
 g.p.hp=1;keys('KeyH',1);assert(g.p.hp>1&&g.p.bottles===0)
 gamepad([9]);assert(UI.on());gamepad([]);gamepad([0]);gamepad([]);assert(!UI.on())
 pad.onpointerdown({target:pads.left,pointerId:2,preventDefault(){}});assert(h.I.is('left'));pad.onpointercancel({pointerId:2});assert(!h.I.is('left'))
 emit('blur');has(/Resume/);keys('Escape')
 use(thing('spirit'));has(/Roadside/);keys('Enter')
 use(g.a.exit);assert(!UI.on()&&!g.s.done[g.id]);assert.match(g.toast.text,/seal/i)
 for(const o of g.a.things.filter(o=>o.type==='seal')){place(o);tick()}
 assert.equal(g.sealCount(),g.needed)
 use(g.a.exit);assert(g.s.done[g.id]);click('Stay here');const before=g.s.silver
 use(g.a.exit);click('Stay here');assert.equal(before,g.s.silver)
 g.s.silver=500;place(g.shrines[0]);tick();assert.equal(g.cp,1)
 use(g.shrines[0]);click('Forge');click(/^Tempered heart/);assert.equal(g.s.silver,455);assert.equal(g.p.hp,7)
 click('Back');click('Travel on')
 const h2=await boot(h.storage);h2.click('Continue');h2.tick()
 assert.equal(h2.g.cp,1);assert.equal(h2.g.p.hp,7);assert.equal(h2.g.s.silver,455);assert(h2.options.touch)
 h2.g.p.hp=1;h2.g.p.y=h2.g.a.height+90;h2.tick(66);h2.has(/Retry/)
 assert.equal(h2.g.s.deaths,1);h2.click('Retry');h2.tick();assert.equal(h2.g.cp,1)
 h2.keys('KeyM');h2.click('Entrance');assert.equal(h2.g.cp,0)
 h2.keys('KeyM');h2.click('Shrine 1');assert.equal(h2.g.cp,1)
 h2.keys('Escape');h2.click('Title screen');h2.click('Journeys');h2.click('Restart');h2.has(/Replace save/);h2.click('Keep save');h2.click(/^3 · New/)
 h2.keys('Enter');assert.equal(h2.g.slot,2);assert.equal(read(h2,1).silver,455);assert.equal(read(h2,2).silver,0)
}
async function quest(){
 const h=await fresh(),{g,enter,use,thing,tick,has,click,place,keys}=h
 enter(0,3);use(thing('spirit'));has(/Brother Lio/);keys('Enter');assert.equal(g.s.quest[0],1)
 enter(0,9);place(thing('cache'));tick();assert.equal(g.s.quest[0],2);keys('Enter')
 enter(0,3);use(thing('spirit'));has(/Candlewick/);keys('Enter');assert.equal(g.s.quest[0],3)
 keys('Escape');click(/Relics/);click(/^Candlewick/);assert.equal(read(h,1).charm,0)
 click('Back');click('Resume');enter(0,9);assert(thing('cache').taken)
}
async function maps(){
 const {g,enter,click,keys,has}=await fresh()
 keys('KeyM');click('World map');click(/^5(?: |$)/);click('Find crossing');click(/^1(?: |$)/)
 has(/World map/)
}
async function roads(){
 const h=await fresh(),{g,R,enter,click,keys,use,place,tick,UI}=h
 for(let t=0;t<12;t++){
  assert(!R.open(g.s,t,7)&&!R.open(g.s,t,13))
  for(let n=0;n<14;n++){
   enter(t,n)
   for(const o of g.a.things.filter(o=>o.type==='seal')){place(o);tick()}
   use(g.a.exit);assert(UI.on());assert(g.s.done[g.id]);click('Stay here');keys('KeyM');assert(UI.on());click('Resume');counts.roads++
  }
  assert(R.open(g.s,t,7)&&R.open(g.s,t,13))
 }
}
async function arena(){
 const h=await fresh();h.enter(0,13);h.enter(0,14)
 const k=await boot(h.storage);k.click('Continue');if(k.UI.on())k.keys('Enter');k.tick();assert(k.g.battle)
 k.keys('Escape');k.click('Leave arena');assert(!k.g.battle,'reload should preserve the previous road on arena exit');assert.equal(k.g.n,13)
 k.enter(0,14);k.g.boss.hp=1;k.g.boss.x=k.g.p.x+64;k.keys('KeyZ',20);k.tick(120);assert(k.g.s.won[0])
 k.click('Return');assert(!k.g.battle);assert.equal(k.R.lash(k.g.s).power,2)
}
async function vows(){
 const h=await fresh(),{g,R,enter,use,thing,tick,keys,place,UI}=h
 assert(R.vow)
 for(let t=0;t<12;t++){
  if(t%2===0){enter(t,R.vow[t]);use(thing('spirit'));assert.equal(g.s.quest[t],1,'vow '+t);keys('Enter')}
  enter(t,R.lost[t]);place(thing('cache'));tick()
  assert.equal(g.s.quest[t],2,'cache '+t);if(UI.on())keys('Enter')
  enter(t,R.vow[t]);use(thing('spirit'));assert.equal(g.s.quest[t],3,'turn-in '+t);keys('Enter')
  enter(t,R.lost[t]);assert(thing('cache').taken)
 }
 const k=await boot(h.storage);k.click('Continue')
 assert.equal(Object.values(k.g.s.quest).filter(q=>q===3).length,12)
}
async function wings(){
 const h=await fresh(),{g,R,enter,place,tick,keys}=h
 assert(R.vaults);assert(h.UI.prize,'Missing trial reward UI')
 for(let t=0;t<12;t++)g.s.won[t]=true
 for(let t=0;t<12;t++){
  enter(t,R.vaults[t][0]);const route=R.vaults[t][1]
  place(g.shrines[route]);tick()
  const door=JSON.stringify(g.s.where)
  h.use(g.a.things.find(o=>o.type==='road'&&o.route===route))
  const trial=h.buttons().find(b=>b.title.includes(R.roomName(t,15))&&!b.disabled)
  assert(trial,'Missing entrance to '+R.roomName(t,15))
  h.click(trial.title);tick();assert(g.annex)
  h.keys('KeyM');h.click('Resume')
  if(!t){
   const reloaded=await boot(h.storage);reloaded.click('Continue');reloaded.tick()
   assert(reloaded.g.annex);assert.equal(door,JSON.stringify(reloaded.g.s.returnDoor))
   reloaded.keys('Escape');reloaded.click('Leave the trial');assert.equal(door,JSON.stringify(reloaded.g.s.where))
  }
  assert.equal(door,JSON.stringify(g.s.returnDoor))
  place(h.thing('prize'));tick();assert(h.UI.on());assert(g.s.runes[t]&&g.s.rune===t)
  assert.equal(door,JSON.stringify(read(h,1).where))
  keys('Enter')
 }
}
async function collapse(){
 const h=await fresh()
 h.g.p.hp=1;h.g.p.y=h.g.a.height+90;h.tick(66);h.has(/Retry/)
 if(h.buttons().some(b=>b.title==='Atlas')){
  h.click('Atlas');h.keys('Escape');h.tick(6)
  assert.equal(h.g.s.deaths,1,'Leaving map counted death twice')
 }
}
async function ending(){
 const h=await fresh()
 for(let t=0;t<11;t++)h.g.s.won[t]=true
 const lastBlow=({g,keys,tick})=>{g.boss.hp=1;g.boss.x=g.p.x+64;keys('KeyZ',18);tick(119)}
 h.enter(11,13);h.enter(11,14);lastBlow(h);assert(h.UI.on())
 let k=await boot(h.storage);k.click('Continue')
 for(let i=0;i<6&&k.UI.on();i++)k.keys('Enter')
 assert(k.g.extra&&k.g.boss.i===12,'first transition')
 k=await boot(k.storage);k.click('Continue')
 for(let i=0;i<5&&k.UI.on();i++)k.keys('Enter')
 assert(k.g.extra&&k.g.boss.i===12,'second transition')
 lastBlow(k)
 assert(k.g.s.cleared);assert.equal(k.R.count(k.g.s),12)
 for(let i=0;i<6&&k.UI.on();i++)k.keys('Enter')
 assert(!k.g.battle&&k.g.n===13,'end must return to road')
 k=await boot(k.storage);k.click('Continue');assert(!k.g.battle&&k.g.n===13&&k.g.s.cleared)
}
async function crossings(){
 const h=await fresh(),{g,R,enter,use,place,tick,buttons,click}=h
 for(const [t,n,k,to,requirements] of R.rifts){
  for(const q of requirements)g.s.won[q]=true
  enter(t,n)
  if(k===2)for(const o of g.a.things.filter(o=>o.type==='seal')){place(o);tick()}
  const door=g.a.things.find(o=>o.type==='road'&&o.route===k)
  use(door)
  const b=buttons().find(o=>o.title.includes(R.lands[to])&&!o.disabled)
  assert(b,'Missing crossing to '+R.lands[to])
  click(b.title);assert.equal(g.t,to);assert.equal(g.n,0)
  use(g.a.things.find(o=>o.type==='road'&&o.route===-1));h.keys('Enter')
  assert.equal(g.t,t);assert.equal(g.n,n)
 }
}
async function preferences(){
 const h=await fresh(),{g,keys,click,enter}=h
 keys('Escape');click('Settings');click(/^Wayfarer/);assert(h.options.assist)
 click(/^Sound/);assert(!h.options.sound)
 click('Back');click('Resume');enter(0,14)
 const first=g.boss.max
 keys('Escape');click('Settings');click(/^Wayfarer/);click('Back');click('Leave arena')
 enter(0,14);assert(first<g.boss.max);const k=await boot(h.storage);assert(!k.options.assist&&!k.options.sound)
}
async function denied(){
 const h=await boot(new Map(),true);h.keys('Enter');h.keys('Enter');h.keys('Enter');h.tick()
 assert(h.g.s&&!h.g.saved);h.keys('Escape');h.has(/unavailable/i)
}
;(async()=>{for(const fn of [overhead,controls,preferences,quest,vows,maps,crossings,roads,wings,arena,ending,collapse,denied])try{await fn();console.log('PASS',fn.name)}catch(err){console.error('FAIL',fn.name,String(err.stack).slice(0,580));process.exitCode=1}
console.log(counts)})()
