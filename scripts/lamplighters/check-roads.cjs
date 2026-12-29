// Run with node check-roads.cjs <directory containing game.js>.
// Real movement, saves, XP, route finding, and party setup. Only display and duel outcomes are simulated.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||__dirname);
const source=file=>fs.readFileSync(path.join(root,file+'.js'),'utf8');
const nodes=new Map(),store=new Map();
function el(id){
 if(!nodes.has(id))nodes.set(id,{style:{},dataset:{},children:[],append(n){this.children.push(n)},setAttribute(){},getContext(){return {}},addEventListener(k,f){this['on'+k]=f},querySelectorAll(){return []},classList:{remove(){},add(){},toggle(){}}});
 return nodes.get(id)
}
const pane=el('pane'),cover=el('cover');
let now=1,seed=963,duel=null;
const rng=Object.create(Math);rng.random=()=>((seed=seed*16807%2147483647)/2147483647);
const env=vm.createContext({
 console,Math:rng,window:{addEventListener(){}},document:{getElementById:el,createElement:()=>el(Symbol()),addEventListener(){},querySelectorAll:()=>[]},
 performance:{now:()=>now},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},
 requestAnimationFrame(){},clearTimeout(){},setTimeout(){},Audio:class{play(){return Promise.resolve()}pause(){}},Art:{sprite(){return ''}},
 Duel:{begin(s,o,api){
   assert(!duel,'Overlapping encounters');assert.equal(o.type,'enemy');assert(Array.isArray(o.pack)&&o.pack.length>0,'An encounter needs monsters');
   const battle=env.api.Vale.start(s,o);
   duel={finish:api.onEnd,battle,ids:JSON.stringify(battle.foes.map(e=>e.idx)),pack:JSON.stringify(o.pack)};
   return battle
 }}
});
for(const js of ['book','rules','atlas','locks','neighbors','hearth']) vm.runInContext(source(js),env,{filename:js+'.js'});
const game=source('game'),tail=game.lastIndexOf('})();');
assert(tail>0);
vm.runInContext(game.slice(0,tail)+`
 globalThis.api={get town(){return town},Hearth,Neighbors,neighborState,menu,leave,get ignition(){return ignition},get s(){return s},get level(){return level},get onRoute(){return !!(moving||route.length||walkTo)},get pending(){return moving},
  enter,interact,target,move,goDir,release,loadSave,checkSave,persist,title,read,objectAt,dist,dirs,Vale};
`+game.slice(tail),env,{filename:'game.js'});
const a=env.api;
function press(label){
 const area=pane.hidden?cover:pane;
 const buttons=Array.from(area.innerHTML.matchAll(/<button [^>]*?data-action="(\d+)"([^>]*)>([\s\S]*?)<\/button>/g)).filter(m=>!m[2].includes('disabled'));
 const match=buttons.find(m=>m[3].includes(label));
 assert(match,'Missing '+label+' among '+buttons.map(m=>m[3].replace(/<[^>]*>/g,'')).join(', '));
 area.onclick({target:{closest:()=>({dataset:{action:match[1]}})}})
}
function talk(){for(let n=0;!pane.hidden&&pane.className==='story';n++){assert(n<100);press('class="advance"')}}
function finish(result){
 assert(duel);const d=duel;duel=null;d.battle.result=result;d.finish(d.battle);
 if(result==='won'&&!pane.hidden)press('Continue')
}
function tick(ms=200){
 assert(!duel&&pane.hidden,'Expected free exploration');
 now+=ms;a.move(now)
}
const pos=()=>[a.s.x,a.s.y];
const done=()=>JSON.stringify(a.s.done);
function walk(dir){
 assert(!duel&&pane.hidden&&!a.onRoute);
 const p=pos();a.goDir(dir);a.release(dir);assert(a.pending,'Expected to start a step');assert.deepEqual(pos(),p);
 tick();assert.notDeepEqual(pos(),p)
}
function verifyCounter(){assert(a.s.roam&&a.s.roam.pace===1&&Number.isInteger(a.s.roam.left)&&a.s.roam.left>0,'Missing valid encounter countdown')}
press('New journey');press('Begin journey');talk();press('Explore Brindle');
for(let i=0;i<80;i++)walk(i%2?'left':'right');
assert(!duel,'Town walking must remain safe');
a.interact(a.level.objects.find(o=>o.type==='entry'&&!o.n));press('Enter floor 1');talk();
verifyCounter();assert.equal(a.s.zone,'main');assert(!a.level.objects.some(o=>o.type==='enemy'),'A staged monster remains on floor 1');
assert(a.persist());const old=a.read(0);delete old.roam;old.done['0_main_0_enemy_0']=1;
assert(a.checkSave(old));a.title();a.loadSave(old);assert.equal(a.s.zone,'main');assert.deepEqual(pos(),[old.x,old.y]);verifyCounter();
assert(a.persist());const upgraded=a.read(0);assert(a.checkSave(upgraded));assert(upgraded.roam);
const lamp=a.level.objects.find(o=>o.type==='switch');
function startRoute(){
 a.loadSave(JSON.parse(JSON.stringify(upgraded)));
 a.s.roam.left=7;
 const before=pos();for(let i=0;i<30;i++)tick();
 assert.equal(a.s.roam.left,7,'Waiting should not consume steps');
 a.target(a.level.objects.find(o=>o.id===lamp.id));tick();tick(1);assert.deepEqual(pos(),before);
 assert.equal(a.s.roam.left,7,'Partial steps should not consume the countdown');
 for(let n=0;!duel;n++){assert(n<25,'Walk-to did not trigger an encounter');tick()}
 assert(a.dist(a.s,a.level.start)>2&&a.dist(a.s,a.level.end)>2,'Encounter too close to an entrance or exit');
 assert(a.dist(a.s,lamp)>2,'Need enough path left to verify automatic resumption')
}
for(const levelUp of [false,true]){
 startRoute();
 const baseline=done(),level=a.s.level;
 a.s.xp=levelUp?a.Vale.nextXP(level)-1:0;
 finish('won');assert.equal(a.s.level,level+Number(levelUp));assert.equal(done(),baseline);
 for(let i=0;!a.s.done[lamp.id];i++){
  assert(i<300,'The original route stopped before the lantern');
  if(duel){finish('won');assert.equal(done(),baseline)}else tick()
 }
 assert.equal(a.dist(a.s,lamp),1);
 assert.equal(a.ignition?.id,lamp.id);
 const effect=a.ignition;
 a.interact(lamp);assert.equal(a.ignition,effect,'A burning lantern must not reignite');
 assert(!Object.hasOwn(a.s,'ignition'),'Animation timing must stay out of saves');
}
startRoute();
const retryPack=duel.pack,retryIDs=duel.ids,stop=pos(),beforeFlee=done();
finish('lost');press('Retry');assert(duel);assert.equal(duel.pack,retryPack);assert.equal(duel.ids,retryIDs);
finish('run');verifyCounter();
assert(a.s.roam.left>=3,'Flee granted no breathing room');
for(let i=0;i<15;i++)tick();
assert(!a.onRoute);assert.deepEqual(pos(),stop);assert.equal(done(),beforeFlee);
// Walk back and forth on ordinary safe ground between repeated genuine random encounters.
const options=Object.entries(a.dirs);
const pair=options.find(([d,[dx,dy]])=>{
 const p={x:a.s.x+dx,y:a.s.y+dy};
 return a.level.walk(p.x,p.y)&&!a.objectAt(p.x,p.y)&&a.dist(p,a.level.start)>3&&a.dist(p,a.level.end)>3
});
assert(pair,'No usable neighboring tile');
const reverse=options.find(([d,[dx,dy]])=>dx===-pair[1][0]&&dy===-pair[1][1])[0];
const packs=new Set(),times=new Set();
let wins=0,steps=0,last=0;
while(wins<15){
 assert(steps<3000,'No sustained random encounters on foot');
 walk(steps++%2?reverse:pair[0]);
 if(!duel)continue;
 assert(steps-last>=3,'Consecutive battles without grace');times.add(steps-last);last=steps;
 packs.add(duel.pack);finish('won');wins++;assert.equal(done(),beforeFlee,'Roaming wins filled permanent flags');
 assert(a.persist());assert(a.checkSave(a.read(0)));
}
assert(packs.size>1,'Party faced only one pack');assert(times.size>1,'Every interval was identical');
a.enter(0,'main',2);talk();assert.equal(a.ignition,null);
const locked=a.level.objects.find(o=>o.type==='switch'&&!o.n);
assert(locked);a.interact(locked);assert.equal(a.ignition,null);
press('Let the guild open it');assert.equal(a.ignition.id,locked.id);
assert(a.s.done[locked.id]);assert(a.persist());
a.loadSave(a.read(0));assert.equal(a.ignition,null);assert(a.s.done[locked.id]);
console.log('PASS lantern ignition, lock, duplicate interaction and persistent flame state.');
console.log('PASS fresh and legacy saves, safe towns, walk-to resumed after both victories, retry, flee, '+wins+' further wins over '+steps+' steps, '+packs.size+' distinct packs, no extra flags.');

assert.equal(a.town,null);
for(let c=0;c<9;c++){
 a.enter(c,'hub',0);talk();
 const residents=a.level.objects.filter(o=>o.type==='npc'),homes=residents.map(({x,y})=>({x,y}));
 const seen=residents.map(()=>new Set()),prior=seed;
 for(let i=0;i<1250;i++){
  a.town.advance(.06);
  for(const o of residents){
   const h=homes[residents.indexOf(o)];
   assert(a.level.walk(o.x,o.y)&&a.dist(o,h)<=3);
   assert(a.dist(o,a.s)>0&&a.objectAt(o.x,o.y)===o);
   if(o.stride){
    const b=o.stride;
    assert(a.dist(o,b.from)===1&&a.town.crossing(b.from.x,b.from.y));
    assert(b.u>=0&&b.u<1&&a.dist(o,b)<=1.00001);
    assert.equal(a.town.hit(b.x*24+12,b.y*24+10),o)
   }
   seen[residents.indexOf(o)].add(o.x+','+o.y)
  }
 }
 assert.equal(seed,prior,'Town wandering changed the encounter RNG');
 assert.deepEqual(Array.from(seen,v=>v.size>1),[true,true,true,true],'Roaming in town '+c);
 let quest;
 for(let i=0;i<130&&!quest;i++){
  a.town.advance(.04);quest=residents.find(o=>o.n>=3&&o.stride)
 }
 assert(quest);
 const destination={x:quest.x,y:quest.y};
 a.target(quest);
 for(let i=0;pane.hidden&&i<140;i++){
  a.town.advance(.06);tick(60);
  assert.equal(a.dist(quest,destination),0,'Tapped NPC wandered away')
 }
 assert(!pane.hidden&&!quest.stride&&a.dist(quest,a.s)===1,'Could not speak to moving villager');
 a.leave();for(let i=0;i<150;i++)a.town.advance(.06);
 assert.equal(a.dist(quest,destination),0,'Adjacent NPC wandered away');
 for(const [n,h] of homes.entries()){
  const save=a.read(0);Object.assign(save,h);a.loadSave(save);
  assert(!a.objectAt(h.x,h.y)&&!a.dist(a.s,h),'Reload overlapped a resident in town '+c+' slot '+n)
 }
}
console.log('PASS all nine towns, walking hit targets, conversations, separate RNG and 36 doorstep reloads.');

function approach(type,n){
 const loc=a.level,object=loc.objects.find(o=>o.type===type&&o.n===n);
 assert(object,'Missing '+type+' '+n+' in '+loc.chapter+' / '+loc.room);
 assert(pane.hidden);a.target(object);
 for(let i=0;i<220&&a.onRoute&&pane.hidden;i++){a.town.advance(.06);tick(60)}
 assert(!a.onRoute,'Stuck walking to '+object.id);
 if(type==='door')assert.equal(a.s.room,n);
 if(type==='exit')assert.equal(a.s.room,undefined);
 if(type!=='door'&&type!=='exit')assert(!pane.hidden,'No response from '+object.id);
}
function resumeRoom(){
 const before=pos(),k=a.s.room;
 assert(a.persist());const save=a.read(0);assert(a.checkSave(save));a.loadSave(save);
 assert.equal(a.s.room,k);assert.deepEqual(pos(),before);assert(!a.objectAt(...before))
}
let houses=0,checks=0;
for(let c=0;c<9;c++){
 a.enter(c,'hub',0);talk();
 const q=a.Neighbors[c],here=a.Hearth.ownerRoom(c);
 const homes=Array.from(a.level.houses,h=>h.kind);
 for(const k of homes){
  approach('door',k);houses++;assert.equal(a.level.indoor,true);
  const occupants=a.level.objects.filter(o=>o.type==='host');
  const at=occupants.map(o=>({x:o.x,y:o.y})),seen=occupants.map(()=>new Set());
  for(let i=0;i<600;i++){
   a.town.advance(.06);
   occupants.forEach((o,j)=>{
    assert(a.level.walk(o.x,o.y));assert(a.dist(o,a.s)>0);
    if(o.n===2)assert(!o.stride&&!a.dist(o,at[j]),'Outfitter moved');
    if(o.n===1)assert(o.y===at[j].y&&a.dist(o,at[j])<=1,'Inn unattended');
    seen[j].add(o.x+','+o.y)
   })
  }
  occupants.forEach((o,j)=>assert.equal(seen[j].size>1,o.n!==2,'Indoor movement '+c+' '+k+' '+o.name));
  for(const [j,o] of occupants.entries())if(o.n!==2){
   const save=a.read(0);Object.assign(save,at[j]);a.loadSave(save);
   assert(!a.objectAt(...pos()),'Reload overlap at '+o.name)
  }
  for(const npc of occupants){
   approach('host',npc.n);
   if(npc.n===2){assert(pane.innerHTML.includes('Outfitter'));press('‹ Back')}
   else if(npc.n===1){assert(pane.innerHTML.includes('Free'));press('Rest · Free')}
   else{talk();if(npc.n===0)press('Later')}
  }
  resumeRoom();
  const before=a.s.coins+a.s.items.reduce((a,b)=>a+b,0);
  for(let i=0;i<3;i++){approach('search',i);talk();checks++}
  const after=a.s.coins+a.s.items.reduce((a,b)=>a+b,0);
  assert(after>before);resumeRoom();
  for(let i=0;i<3;i++){approach('search',i);talk()}
  assert.equal(a.s.coins+a.s.items.reduce((a,b)=>a+b,0),after);
  approach('exit',0);
  const door=a.level.objects.find(o=>o.type==='door'&&o.n===k);
  assert.equal(a.s.x,door.x);assert.equal(a.s.y,door.y+1);
  a.goDir('up');a.release('up');assert.equal(a.s.room,k);
  approach('exit',0)
 }
 approach('door',here);approach('host',0);talk();press('Accept quest');talk();
 assert.equal(a.neighborState(c),1);resumeRoom();approach('exit',0);
 approach('door',q.place);approach('search',q.spot);talk();
 assert.equal(a.neighborState(c),2);resumeRoom();
 approach('exit',0);approach('door',here);
 const fork=a.read(0);
 for(const j of [0,1]){
  a.loadSave(JSON.parse(JSON.stringify(fork)));
  approach('host',0);press(q.answers[j].label);talk();assert.equal(a.neighborState(c),3+j);resumeRoom();
  const pay=a.Hearth.prize(c);assert.equal(a.s.coins,fork.coins+pay.coins);
  assert.equal(a.s.items[pay.item],fork.items[pay.item]+1);
  approach('host',0);assert(pane.innerHTML.includes(q.after[j]));talk();
  assert.equal(a.s.coins,fork.coins+pay.coins)
 }
 a.menu();press('Journal');press('Neighbors');assert(pane.innerHTML.includes(q.title)&&pane.innerHTML.includes(q.after[1]));a.leave();
 approach('exit',0)
}
assert.equal(houses,30);assert.equal(checks,90);
console.log('PASS 30 doorways, 90 inspections, indoor movement and services, 30 one-time caches, 18 neighbor outcomes and indoor reloads.');
const v=a.Vale,priorSave=a.read(0);priorSave.choices.fill(null);priorSave.choices.fill(1,0,5);
const before=priorSave.heroes.map((_,id)=>v.stats(priorSave,id));
assert(!v.advanced(priorSave));priorSave.choices[5]=0;a.loadSave(priorSave);
assert(pane.innerHTML.includes('Job advancement'));press('Carry the light');
a.loadSave(a.read(0));assert(pane.hidden);
for(let i=0;i<6;i++){
 const h=a.s.heroes[i],cap=v.stats(a.s,i);
 assert.equal(v.rank(a.s,i),h.job);assert(cap.hp>before[i].hp&&cap.atk>before[i].atk&&cap.def<before[i].def);
 assert.equal(v.learned(a.s,h.job)[0],v.arts[h.job])
}
console.log('PASS legacy save promotion, reserves, bonuses and one-time ceremony.');
