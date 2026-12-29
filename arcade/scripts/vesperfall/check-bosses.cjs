#!/usr/bin/env node
/* Vesperfall arena tests. Run with node check-bosses.cjs <vesperfall-directory>
 * Part A exercises each attack in isolation. Probe one clear position at
 * lash distance with the walking, jumping, crouching and dash parameters
 * of the game. Part B runs the actual game loop with simulated controls.
 * These are regression tests. They do not measure the time a player takes.
 */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const project=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const commands=new Set(),pressed=new Set();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let transition='';
class Image{
 set src(file){
  const bytes=fs.readFileSync(path.join(project,file));
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  this.naturalWidth=1024;this.onload?.()
 }
}
const stage={
 console,Image,Music:{theme(){},sound(){}},
 Input:{is:k=>commands.has(k),press:k=>pressed.delete(k)},settings:{assist:false},store:()=>true,$:()=>({}),clamp,
 UI:{off(){},challenge(){},won(){transition='reward'},lost(){transition='lost'},twilight(){transition='interlude'},ending(){transition='ending'}}
};
stage.window=stage;vm.createContext(stage);
for(const f of ['realm/levels','sprites/actors','sprites/host','foes/ai','world','play']){
 vm.runInContext(fs.readFileSync(path.join(project,f+'.js'),'utf8'),stage)
}
const [G,R,W]=vm.runInContext('[Game,Realm,Wardens]',stage);
const list=[...Array(13).keys()];
const quiet={fx(){},hit(){},sound(){},shake(){}};
const fps=60,dt=1/fps;
function evade(seed,p0,wait,dir,action){
 const b=structuredClone(seed),p={...p0};
 b.bolts.length=0; // Test one attack in isolation, without lingering fire.
 let dash=0,vy=0,vx=0,struck=false;
 const api={...quiet,hit(){if(dash<-.035)struck=true}};
 for(let tick=0;!struck&&b.seq===seed.seq&&tick<270;tick++){
  dash-=dt;
  if(tick===wait&&action==='jump')vy=-334;
  if(tick===wait&&action==='dash')dash=.226;
  const dx=tick>=wait&&(action!=='step'||tick<wait+23)?dir:0;
  p.crouch=action==='duck'&&tick>=wait;
  const target=dx*(p.crouch?42:118);
  vx=dash>0?dx*296:vx+clamp(target-vx,-dt*1380,dt*1380);
  p.x=clamp(p.x+dt*vx,10,470);
  vy=dash>0?0:Math.min(vy+710*dt,425);
  p.y=Math.min(226,p.y+dt*vy);
  W.step(b,dt,p,api);
 }
 return !struck
}
function probe(b,p){
 for(const delay of [13,20,30,38,45,54,65]){
  for(const act of ['stand','step','jump','duck','dash']){
   for(const dir of [0,-1,1]){
    if(!dir&&act==='dash')continue;
    if(evade(b,p,delay,dir,act))return true
   }
  }
 }
 return false
}
const moves=new Set(),covered=new Set(),bad=[];
assert.equal(W.names.length,13);
for(const i of list){
 const b=W.make(i),p={x:260,y:226,hp:6,crouch:false};
 for(let n=0;n<70*fps;n++){
  if(n===35*fps)b.hp=Math.ceil(b.max*.4);
  if(b.i===12&&n<4*fps)p.x=64;
  else if(b.stage==='rest'||!b.key)p.x=b.x+(b.x>240?-1:1)*96;
  const prev=b.seq;
  W.step(b,dt,p,quiet);
  for(const value of [b.x,b.y,b.h,b.w,b.hp,b.max,b.clock,b.flash])assert(Number.isFinite(value));
  assert(b.x>=0&&b.x<=480&&b.y<=226&&b.y>0);
  assert(b.bolts.length<42);
  if(b.seq===prev)continue;
  const k=[i,b.key,b.phase].join('/');
  moves.add(b.key);if(covered.has(k))continue;
  covered.add(k);assert(b.wind>=.5);assert(b.active>0);
  assert.equal(b.stage,'wind');
  if(!probe(b,p))bad.push(k)
 }
}
assert.equal(moves.size,48);
assert.deepEqual(bad,[],'No successful evasion found against '+bad.join(', '));
console.log('PASS',moves.size,'attacks,',covered.size,'boss and phase variations with an evasion from the tested position.');

// Full encounters use the same movement, timers, hurtboxes, focus and hit
// processing as the page. UI, audio, storage and browser key events are stubbed.
function fight(i,skill){
 const t=Math.min(i,11),s=R.newSave();G.s=s;
 for(let j=0;j<t;j++)s.won[j]=true;
 if(skill==='normal'){
  s.magic=Math.floor(t*.26);s.glass=Math.floor(t*.2);s.vitality=Math.floor(t*.46)
 }
 stage.settings.assist=skill==='story';
 G.enter(t,14,0,i===12);transition='';commands.clear();
 const p=G.p,b=G.boss,cap=R.maxHP(s),reach=R.lash(s).reach+b.w*.5;
 let time=0;
 while(time<180&&p.hp>0&&b.hp>0){
  const dx=b.x-p.x,dir=Math.sign(dx),dist=Math.abs(dx);
  const prev=new Set(commands);commands.clear();pressed.clear();
  let go=dist>reach-16||p.face!==dir?dir:0;
  const add=k=>commands.add(k);
  if(p.bottles>0&&p.hp<=cap-4&&p.stun<=0)add('heal');
  if(p.stun<=0){
   const z=b.zones.find(z=>z.kind!=='beam'&&p.x+13>z.x&&p.x-13<z.x+z.w&&b.clock-z.delay<z.duration);
   const beam=b.zones.find(z=>z.kind==='beam');
   const near=b.bolts.find(q=>Math.abs(q.x-p.x)<45&&Math.abs(q.y-p.y+15)<35);
   if(z){
    const center=z.x+z.w*.5;
    go=p.x<center?-1:1;
    if(center<z.w*.5+23)go=1;
    if(center>480-z.w*.5-23)go=-1;
    if(go===dir&&dist<55)go=-dir;
   }
   if(p.base&&beam&&b.clock>-.29&&b.clock<.34)add(beam.y>200?'jump':'down');
   if(p.base&&near&&near.y>192&&near.r<7)add('jump');
   if(p.vy<0)add('jump');
   if(p.cool<=0&&p.inv<=0&&((b.move==='run'&&b.stage==='act'&&dist<62)||(near&&Math.abs(near.x-p.x)<30))){
    go=near?Math.sign(near.x-p.x):dir;add('dash')
   }
  }
  if(go!==0)add(go>0?'right':'left');
  if(p.focus>=R.cost(s)&&p.face===dir&&p.lash<=.067&&p.dash<=0&&p.stun<=0&&p.cast<=0)add('cast');
  add('lash');
  for(const k of commands)if(!prev.has(k))pressed.add(k);
  G.step(dt);time+=dt;
  assert(p.hp>=0&&p.hp<=cap&&p.bottles>=0&&b.hp>=0&&b.hp<=b.max)
 }
 assert.equal(b.hp,0,'Encounter '+i+' ('+skill+')');
 assert(p.hp>0);assert(b.seq>0);
 for(let tick=0;tick<180&&!transition;tick++)G.step(dt);
 assert.equal(transition,i===12?'ending':i===11?'interlude':'reward');
 if(i<11)assert.equal(s.won[i],true);
 if(i===12)assert(s.cleared&&!s.threshold);
 return Math.round(time)
}
for(const skill of ['base','normal','story']){
 const results=list.map(i=>fight(i,skill));
 console.log('PASS',results.length,'victories with simulated controls ('+skill+'), correct post-battle transitions.')
}
