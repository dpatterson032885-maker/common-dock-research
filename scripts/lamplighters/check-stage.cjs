// Run with node check-stage.cjs <directory containing index.html, duel.js and art>.
// Exercise the actual keyboard handler, combat engine, stage and canvas drawing
// with a virtual clock. This checks logic and geometry, not rendered appearance.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../../dist/client/lamplighters'));
const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
let now=0,serial=0,seed=963,draws=0,completed=0,battle,endings,reduced=false;
let delayedSheet=null, prepared=0,victories=0,skipped,prize,celebrations=0;
const cheerRows=new Set(),portraits=new Set();
const frames=new Map(),timers=new Map(),observing=new Set(),poses=new Set(),kinds=new Set(),skills=new Set(),species=new Set(),bosses=new Set(),sounds=new Set(),clips=[];
const random=Object.create(Math);
random.random=()=>((seed=seed*16807%2147483647)/2147483647);
function checkNumbers(...args){
 for(const a of args)if(typeof a==='number'&&!Number.isFinite(a))assert.fail('Non-finite canvas coordinate');
}
function context(){
 const stack=[];
 const g={
  globalAlpha:1,
  save(){stack.push(this.globalAlpha)},
  restore(){assert(stack.length);this.globalAlpha=stack.pop()},
  setTransform(...args){assert.equal(stack.length,0,'Unbalanced canvas save/restore');checkNumbers(...args)},
  arc(x,y,r,...rest){assert(r>=0);checkNumbers(x,y,r,...rest)},
  createLinearGradient(...args){checkNumbers(...args);return {addColorStop:checkNumbers}},
  createRadialGradient(...args){checkNumbers(...args);assert(args[2]>=0&&args[5]>=0);return {addColorStop:checkNumbers}},
  measureText(t){return {width:String(t).length*10}},
  getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4).fill(255)}},
  drawImage(im,...args){
   checkNumbers(...args);assert(im);
   if(im===delayedSheet){assert(im.complete,'Incomplete monster sheet cannot be cached');prepared++}
   if(im.url?.includes('cheer.'))cheerRows.add(args[0]+","+args[1]);
   if(im.url?.match(/art\/(?:idle|wind|attack)-/))portraits.add(im.url.split('?')[0]+':'+args.slice(0,2).join('/'));
   draws++
  }
 };
 for(const k of ['clearRect','fillRect','fill','putImageData','translate','rotate','scale','beginPath','closePath','moveTo','lineTo','ellipse','stroke','strokeText','fillText','quadraticCurveTo','bezierCurveTo','rect','clip','strokeRect','setLineDash'])g[k]=checkNumbers;
 return g
}
function element(){
 const g=context();
 return {innerHTML:'',dataset:{},style:{setProperty(k,v){this[k]=v}},classList:{toggle(){},add(){},remove(){}},getContext:()=>g,setAttribute(k,v){this[k]=v}}
}
const root=element(),nodes=new Map();
root.querySelector=q=>{
 if(q==='[data-duel=auto]'&&!root.innerHTML.includes('data-duel="auto"'))return null;
 if(!nodes.has(q))nodes.set(q,element());
 return nodes.get(q)
};
root.querySelectorAll=()=>[];
function resize(small){
 root.clientWidth=small?390:1366;root.clientHeight=small?844:768;
 const canvas=root.querySelector('.d-scene');
 canvas.clientWidth=root.clientWidth;canvas.clientHeight=small?355:460;
 for(const observer of observing)observer.fn();
}
const env=vm.createContext({
 console,Math:random,performance:{now:()=>now},
 window:{matchMedia:()=>({get matches(){return reduced}}),devicePixelRatio:2},
 document:{createElement:element,getElementById:()=>root},
 Image:class{set src(s){assert(fs.existsSync(path.join(dir,s.split('?')[0])),s);this.naturalWidth=1536;this.complete=true;this.url=s;
  if(s.includes('art/foes0.')&&!delayedSheet){delayedSheet=this;this.complete=false}}},
 ResizeObserver:class{constructor(fn){this.fn=fn}observe(){observing.add(this)}disconnect(){observing.delete(this)}},
 requestAnimationFrame(fn){frames.set(++serial,fn);return serial},
 cancelAnimationFrame(id){frames.delete(id)},
 setTimeout(fn,ms){timers.set(++serial,{fn,at:now+ms});return serial},
 clearTimeout(id){timers.delete(id)}
});
for(const m of read('index.html').matchAll(/<script src="([a-z-]+\.js)[^"]*"/g)){
 if(m[1]==='game.js')break;
 vm.runInContext(read(m[1]),env,{filename:m[1]})
}
const {V,D,FX,Stage}=vm.runInContext('({V:Vale,D:Duel,FX:BattleFX,Stage:BattleStage})',env);
// Instrument the public animation hooks while running their real implementations.
const mount=Stage.mount,draw=FX.draw;
let running=null;
Stage.mount=(...args)=>{
 const stage=mount(...args),play=stage.play;
 stage.play=(fx,speed,ms,impact,then)=>{
  assert.equal(running,null,'Two actions in flight');
  const clip={fx,impact:0,done:0,start:now,ms,speed:speed(),frames:0};
  running=clip;clips.push(clip);kinds.add(fx.kind);
  if(fx.spell)skills.add(fx.spell);
  assert(fx.kind);
  const ids=[...fx.targets,...fx.hits,...fx.parity,...fx.labels.map(l=>l.id)];
  if(fx.actor)ids.push(fx.actor);
  for(const id of ids)assert(fx.before[id]&&fx.after[id],'Missing target '+id);
  return play(fx,speed,ms,()=>{
   assert.equal(++clip.impact,1);assert.equal(clip.done,0);impact()
  },()=>{
   assert.equal(clip.impact,1);assert.equal(++clip.done,1);
   assert(clip.frames>1);assert.equal(clip.u,1);clip.elapsed=now-clip.start;
   running=null;completed++;then()
  })
 };
 return stage
};
FX.draw=(g,w,h,layout,units,fx,u,...args)=>{
 assert(running);assert(u>=(running.u||0)&&u<=1);running.u=u;running.frames++;
 assert.equal(running.impact,Number(u>=.5),'Impact should occur only halfway through the action');
 for(const [id,a] of Object.entries(units)){
  if(a.f){poses.add(a.pose);assert(layout[id].x<w*.5)}
  else{assert(layout[id].x>w*.5);if(a.e.chief)bosses.add(battle.c);else species.add(a.e.idx)}
 }
 return draw(g,w,h,layout,units,fx,u,...args)
};
function frame(ms=42){
 now+=ms;
 for(const [id,t] of [...timers])if(now>=t.at){timers.delete(id);t.fn()}
 for(const [id,fn] of [...frames]){frames.delete(id);fn(now)}
 assert(frames.size<=1,'Render loop leaked')
}
function drain(){
 for(let i=0;running||timers.size;i++){assert(i<950,'Stuck turn');frame()}
 frame()
}
function key(k){assert.equal(D.key({key:String(k),preventDefault(){}}),true)}
function click(type,i){root.onclick({target:{closest:()=>({dataset:{duel:type,i:String(i)}})}})}
function start({promoted=false,job=1,c=8,pack=[24,25,26],boss=false,small=false,practice=false,zone='main',level=50,lead=5}={}){
 assert(!running);resize(small);
 const party=[lead,...[0,4,1,3].filter(i=>i!==lead).slice(0,3)];
 const jobs=[0,2,4,1,3,5];jobs[lead]=job;
 const s=V.create(party,jobs,1);Object.assign(s,{chapter:c,zone,level,light:100,floor:5});
 if(promoted)s.choices.fill(0,0,6);
 s.heroes[lead].weapon=c%2?-1:c;
 s.heroes[lead].armor=c%2?-1:c;
 V.recover(s);endings=[];victories=0;skipped=prize=undefined;cheerRows.clear();
 battle=D.begin(s,boss?{type:'boss',n:0}:{type:'enemy',pack},{
  practice,sound:k=>sounds.add(k),
  onVictory:out=>{
   assert(!running,'The last impact must finish before the celebration');
   assert.equal(out.result,'won');assert.equal(++victories,1);celebrations++;
   if(!practice)return prize=V.victory(out)
  },
  onEnd:(out,skip)=>{skipped=skip;endings.push(out.result);assert.equal(endings.length,1)}
 });
 frame();assert.equal(frames.size,1);
 assert(root.querySelector('.d-controls').innerHTML.includes('Fight'));
 return battle
}
function finished(result){
 assert.equal(victories,Number(result==='won'),'Unexpected number of victory callbacks');
 assert.deepEqual(endings,[result]);assert.equal(observing.size,0);assert.equal(frames.size,0);assert.equal(timers.size,0);
 assert(!root.innerHTML);assert(!root.onclick);assert(!running)
}
// Simulate a cold load with dimensions available while bytes are still in flight.
start({pack:[1,2,0],c:0,practice:true});frame();assert(delayedSheet);assert.equal(prepared,0);
delayedSheet.complete=true;frame();assert.equal(prepared,3);frame();assert.equal(prepared,3);
key(5);drain();finished('run');
for(let j=0;j<6;j++){
 for(let i=-1;i<8;i++){
  const b=start({job:j,small:i%2,lead:j,c:i<0?6:i+1,practice:true,promoted:i<0||i===7}),spell=i<0?V.arts[j]:V.skills[j][i];
  const target=b.fighters[2];target.hero.hp=spell.target==='dead'||spell.kind==='rebirth'?0:1;
  const hero=b.fighters[0],mp=hero.hero.mp;
  key(2);key(i<0?1:i===7?9:i+1);
  if(spell.target==='one')click('foe',2);
  if(['ally','dead'].includes(spell.target))click('ally',target.id);
  assert(running,spell.name);const {fx}=running;
  assert.equal(fx.actor,'h'+hero.id);assert.equal(fx.kind,spell.kind);assert.equal(fx.job,j);
  assert.equal(hero.hero.mp,mp-V.cost(hero,spell));
  if(spell.target==='one')assert.deepEqual([...fx.targets],['e2']);
  if(spell.target==='foes')assert.equal(fx.targets.length,3);
  if(spell.target==='all')assert.equal(fx.targets.length,4);
  if(['ally','dead'].includes(spell.target)){assert.equal(fx.targets[0],'h'+target.id);assert(target.hero.hp>1)}
  key(1);key('Enter');click('action',0);
  drain();assert.equal(b.active,1,spell.name+' advanced twice');
 }
}
assert.equal(skills.size,54);
for(let i=0;i<6;i++){
 const b=start({practice:true}),target=b.fighters[2];
 target.hero.hp=i===2?0:1;target.hero.mp=1;
 const count=b.s.items[i];
 key(3);key(i+1);if(i<4)key(3);
 assert(running.fx.item);assert.equal(b.s.items[i],count-1);
 assert.equal(running.fx.targets.length,[1,1,1,1,4,3][i]);
 drain()
}
for(let i=0;i<6;i++){
 const b=start({job:i,lead:i,small:i%2,pack:[24,24,24]});
 key('i');key('ArrowRight');key('Escape');key(1);key('ArrowRight');frame();key('Enter');
 assert.equal(running.fx.targets[0],'e1');frame();resize(!(i%2));drain();
 assert.equal(b.active,1)
}
start({practice:true});key(6);assert.equal(running.fx.targets.length,7);drain();
const defend=()=>{key(4);drain()};
for(let c=0;c<9;c++){
 for(const boss of [true,false]){
  const b=start({boss,pack:[c*3,c*3+1,c*3+2],c,small:c%2});
  if(boss){key(5);key('q');assert(!running);assert(!b.result)}
  b.foes[0].hp-=20;
  const pos=clips.length;
  for(let i=0;i<12;i++)defend();
  assert.equal(b.round,4);assert(!b.result);
  const attacks=clips.slice(pos).filter(k=>k.fx.actor?.startsWith('e'));
  assert.equal(attacks.length,b.foes.length*3);
  if(boss)assert(attacks.some(k=>k.fx.heavy&&k.fx.hits.length===4))
 }
}
assert.equal(species.size,27);assert.equal(bosses.size,9);
for(const mode of ['venom','riposte','stagger','poisonKO','cover','loss','double']){
 const b=start({job:mode==='cover'?0:1,c:0,pack:[0],practice:true});
 const e=b.foes[0];e.target=0;
 if(mode==='riposte')e.target=5;
 if(mode==='venom')b.fighters[0].poison=3;
 if(mode==='stagger')e.stun=1;
 if(mode==='poisonKO'){e.hp=1;e.venom=2}
 if(mode==='loss'||mode==='double'){for(const f of b.fighters.slice(1))f.hero.hp=0;if(mode==='loss')b.fighters[0].hero.hp=1}
 const pos=clips.length;
 if(mode==='riposte'||mode==='cover'){key(2);key(mode==='riposte'?1:2);drain()}
 while(b.round===1&&!b.result)defend();
 const responses=clips.slice(pos).map(c=>c.fx),reply=responses.find(f=>f.actor==='e0');
 if(mode==='venom')assert(responses.some(f=>!f.actor&&f.kind==='tick'));
 if(mode==='riposte')assert(reply.parity.includes('h5'));
 if(mode==='cover')assert.equal(reply.hits[0],'h5');
 if(mode==='double')assert.deepEqual([...reply.hits],['h5','h5']);
 if(mode==='stagger'||mode==='poisonKO')assert.equal(reply.kind,'tick');
 if(mode==='poisonKO')finished('won');
 if(mode==='loss')finished('lost')
}
for(const pose of ['ready','step','wind','strike','cast','hurt','down','guard','gather','release'])assert(poses.has(pose),pose);
for(const mode of ['plain','fast','reduced','auto']){
 const b=start({pack:[0],c:0,level:1});b.foes[0].hp=1;
 if(mode==='fast')key('Shift');
 if(mode==='reduced')reduced=true;
 key(mode==='auto'?'q':1);const turn=running;drain();finished('won');
 assert.equal(turn.speed,mode==='auto'?2.85:mode==='fast'?2:1);
 const expected=(reduced?Math.min(turn.ms,550):turn.ms)/turn.speed;
 assert(Math.abs(turn.elapsed-expected)<43);
 if(mode==='fast'){start();key('Shift');key(5);drain();finished('run')}
 reduced=false
}
start({pack:[24],practice:true});key('q');frame();key('q');key('Shift');drain();
assert.equal(battle.active,1);key(5);drain();finished('run');
// Reset the persistent speed set during auto cancellation.
start();key("Shift");key(5);drain();finished("run");
// Finish via the actual fight or auto command. Pause after the last strike to
// check the curtain call before the same timers and input handlers dismiss it.
function winning({fast=false,auto=false,practice=false,boss=false,zone='main',lead=5}={}){
 const b=start({pack:[0],c:0,level:1,practice,boss,zone,lead});
 b.foes[0].hp=1;
 const {kills,coins}=b.s,items=[...b.s.items];
 if(fast)key('Shift');
 key(auto?'q':1);
 assert(running);assert.equal(victories,0);assert(!root.innerHTML.includes('v-scene'));
 for(let i=0;running;i++){assert(i<50);frame()}
 assert.equal(victories,1);assert.equal(endings.length,0);assert.equal(timers.size,1);
 assert.equal(observing.size,0);assert.equal(frames.size,1);
 const html=root.innerHTML;assert.match(html,/v-scene/);assert.match(html,/Victory/);assert.match(html,/Continue/);
 if(practice){
  assert.match(html,/Guild practice/);assert.match(html,/1 round/);assert.doesNotMatch(html,/ XP| gold/);
  assert.equal(b.s.coins,coins);assert.equal(b.s.kills,kills);assert.deepEqual([...b.s.items],items)
 }else{
  assert.equal(b.s.coins,coins+prize.coins);assert.equal(b.s.kills,kills+1);
  assert(html.includes('+'+prize.coins+' gold'));assert(html.includes('+'+prize.xp+' XP'));
  if(boss)assert(html.includes(zone==='main'?'Keeper defeated':'Guardian defeated'));
  if(prize.drop>=0){assert(html.includes(V.items[prize.drop][0]));items[prize.drop]++}
  assert.deepEqual([...b.s.items],items)
 }
 return {at:now,click:root.onclick,expire:[...timers.values()][0].fn,saved:JSON.stringify(b.s)}
}
function verifyExit(call,skip){
 finished('won');assert.equal(skipped,skip);
 // Late events from the previous scene must never award loot or finish twice.
 call.click();call.expire();frame(5000);finished('won');
 assert.equal(JSON.stringify(battle.s),call.saved)
}
for(const opts of [{},{practice:true},{boss:true},{boss:true,zone:'b'},{fast:true},{auto:true},{reduced:true}]){
 reduced=!!opts.reduced;
 const call=winning(opts);
 const length=opts.boss?5100:opts.fast||opts.auto?4500:4650;
 assert.equal([...timers.values()][0].at-call.at,length);
 frame(120);resize(true);frame(250);frame(400);frame(465);frame(770);frame(150);
 assert(cheerRows.size>=4);
 if(reduced)assert.equal(cheerRows.size,4);else assert(cheerRows.size>4);
 frame(length-2156);assert.equal(endings.length,0);frame(1);verifyExit(call,false);
 if(opts.fast){start();key('Shift');key(5);drain();finished('run')}
 reduced=false
}
for(const [i,input] of ['click','Enter',' ','z','e','Escape','x','Backspace'].entries()){
 const call=winning({lead:i%6,practice:i===2,auto:i===1});
 assert(D.key({key:'Enter',repeat:true,preventDefault(){}}));
 key('ArrowRight');key('q');key('1');assert.equal(endings.length,0);
 frame(250);if(input==='click')click('continue',0);else key(input);
 verifyExit(call,true)
}
// Replacing the scene while celebrating must clear its loop and expiry.
const replaced=winning();
start();replaced.click();replaced.expire();frame(5000);
assert.equal(endings.length,0);assert.equal(timers.size,0);assert.equal(frames.size,1);
key(5);drain();finished('run');
// Check every requested cel independently of the random turn sequence.
const C=vm.runInContext('Creatures',env);
portraits.clear();
for(let n=0;n<36;n++){
 const e={id:0,idx:n%27,chief:n>=27,hp:50},c=n<27?Math.floor(n/3):n-27;
 C.prepare(e,c);
 for(const phase of ['idle','wind','attack'])
  C.paint(context(),{x:200,y:220,s:160,foot:220,angle:0,pulse:.5,e,phase},c,null,0,false)
}
assert.equal(portraits.size,108);
// Cache hits must be safe across a hero, job, rank or stage change.
const armor=vm.runInContext('Armor',env),sheet={complete:true,naturalWidth:320};
const h={job:0,weapon:-2,armor:0},src=[0,0,18,24];
const cell=(i,pose,promoted=false)=>armor.dress(sheet,src,i,h,pose,promoted).img;
assert.equal(cell(0,'ready'),sheet);
h.armor=-1;
const relic=cell(0,'ready');
assert.notEqual(relic,sheet);assert.equal(cell(0,'ready'),relic);
for(const changed of [cell(1,'ready'),cell(0,'strike'),cell(0,'ready',true)])assert.notEqual(changed,relic);
h.job=1;assert.notEqual(cell(0,'ready'),relic);
h.job=0;h.armor=5;assert.notEqual(cell(0,'ready'),relic);
for(const pose of ['side','front','back','cheer0','cheer1','cheer2'])assert.notEqual(cell(0,pose),sheet);
console.log('PASS',portraits.size,'distinct monster and Keeper animation frames.');
assert.equal(completed,clips.length);assert(draws>1000);
console.log('PASS',celebrations,'celebrations, loot, practice, skippable exits, normal and fast timing, single cleanup.');
console.log('PASS',completed,'animated turns, 54 skills, six advanced jobs and items, 27 foes, nine Keepers, ten poses, speed, auto, reduced motion, resize, retry-safe cleanup.');
