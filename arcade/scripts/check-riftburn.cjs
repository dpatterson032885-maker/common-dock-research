'use strict';
// Run from the project root with Node. Isolated input, storage and gameplay checks.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const folder=path.resolve(process.argv[2]||'dist/client/riftburn')
const data=k=>fs.readFileSync(path.join(folder,k),'utf8')
const code=data('barrage.js')+';\n'+data('flight.js')
const F=new Function(code+';return Flight')(),u={x:0,y:0}
for(let i=0;i<F.gear.length;i++){
 const s=F.newSave()
 assert(!F.buy(s,i));s.cash=5000
 for(const price of F.gear[i][2]){let old=s.cash;assert(F.buy(s,i));assert.equal(s.cash,old-price)}
 assert(!F.buy(s,i))
}
{
 const s=F.newSave();s.run=F.fresh(s);let g=F.launch(s,88)
 for(const k of ['A','L','F','P'])F.pickup(g,k)
 assert.deepEqual(g.run.weapons,[0,3,2,1]);assert.equal(g.run.power,5)
 F.tick(g,{...u,swap:true});assert.equal(g.run.gun,0)
 F.pickup(g,'S');assert.equal(g.run.shield,2)
 g.grace=0;g.bullet(g.p.x,g.p.y,0,1);g.bullet(g.p.x+60,g.p.y,0,1);F.tick(g,u)
 assert.equal(g.run.shield,1);assert.equal(g.red.length,0)
 g.grace=0;g.run.shield=0;g.run.hp=1;g.run.mods.push(11)
 g.beam(1220,g.p.y,Math.PI,10,.04,.5)
 F.tick(g,u);assert.equal(g.run.hp,1);F.tick(g,u);F.tick(g,u);assert.equal(g.run.hp,2);assert.equal(g.rays.length,0)
 g.grace=0;g.bullet(g.p.x+120,g.p.y,0,1);g.beam(1200,g.p.y,Math.PI,10,.01,2);F.tick(g,{...u,nova:true})
 assert.equal(g.bombs,1);assert(!g.rays.length&&!g.red.length)
 g.grace=0;g.bullet(g.p.x,g.p.y+15,0,2);F.tick(g,u);assert.equal(g.run.near,1);assert(g.charge>0)
 g.run.kills=5;g.run.hp=1;g.credits=19;g.bullet(g.p.x,g.p.y,0,1);F.tick(g,u);assert.equal(g.end,'lost')
 F.bank(s,g,false);assert.equal(s.cash,50);assert(!s.run)
 assert(F.buy(s,1));assert.equal(s.cash,0);s.run=F.fresh(s)
 assert.equal(s.run.hp,5);assert.equal(s.run.power,1)
 g=F.launch(s,2026);g.run.kills=6;g.credits=10;F.bank(s,g,false);assert.equal(s.cash,10)
}
{
 let s=F.newSave();s.run=F.fresh(s)
 for(let i=0;i<9;i++){
  const g=F.launch(s,963*(1+i));g.credits=70;g.run.hp=2;F.bank(s,g,true)
  s=JSON.parse(JSON.stringify(s))
  if(i>=8)break
  assert.equal(s.run.hp,3);assert.equal(s.run.i,i+1);assert.equal(s.run.offer.length,3)
  assert(!F.choose(s,99));assert(F.choose(s,s.run.offer[0]));assert.equal(new Set(s.run.mods).size,i+1)
 }
 assert(s.run===null);assert.equal(s.wins,1)
}
const mem=new Map()
function mock(){
 const nop=()=>{},q={},ev={},frame=()=>({classList:{add:nop,remove:nop,toggle:nop},dataset:{},getContext:()=>({}),getBoundingClientRect:()=>({width:1280}),closest(){return this},querySelector:()=>null,querySelectorAll:()=>[]})
 const addEventListener=(k,v)=>ev[k]=v
 const doc={querySelector:k=>q[k]??=frame(),addEventListener,querySelectorAll:()=>[]},win={addEventListener}
 const save={setItem:(k,v)=>mem.set(k,v),getItem:k=>mem.get(k)}
 const runner=new Function('document','window','navigator','localStorage','performance','matchMedia','Sound','Screen','setInterval','requestAnimationFrame','setTimeout','clearTimeout',code+';\n'+data('game.js').replace('(()=>{','return (()=>{').replace('home();requestAnimationFrame(loop)','home();return {get g(){return g},get s(){return s},advance,act}'))
 const noop=new Proxy({},{get:()=>nop})
 const api=runner(doc,win,{maxTouchPoints:1,getGamepads(){throw Error('embedded')}},save,{now:()=>0},()=>({matches:false}),noop,noop,nop,nop,nop,nop)
 let stamp=0
 return {api,ev,act:api.act,step(n=1){while(n--)api.advance(stamp+=50)},page:()=>q['#app'].dataset.view,html:()=>q['#panel'].innerHTML}
}
let b=mock()
b.act('start');assert.equal(b.page(),'flight');b.step(3)
const down=(id,x,y,match)=>b.ev.pointerdown({pointerType:'touch',pointerId:id,clientX:x,clientY:y,target:{closest:k=>k===match}})
down(1,80,410);down(2,0,0,'#bomb');b.ev.pointermove({pointerId:1,clientX:240,clientY:270,pointerType:'touch'});b.step(3)
assert(b.api.g.p.x>230&&b.api.g.p.y<340&&b.api.g.bombs===1)
b.ev.blur();assert.equal(b.page(),'paused');b.act('exit');assert.equal(b.page(),'home')
b=mock();assert.match(b.html(),/Continue run/);b.act('start');b.step()
assert.equal(b.api.g.bombs,2);assert.equal(b.api.g.p.x,195)
b.api.g.credits=50;b.api.g.end='won';b.step(48);assert.equal(b.page(),'report');b.act('hangar');b.act('buy-1');b.act('start');assert.equal(b.page(),'offer')
let id=b.api.s.run.offer[0];b.act('mod-'+id);assert.equal(b.api.g.i,1);assert(b.api.g.has(id))
b=mock();b.act('start');assert(b.api.g.has(id));b.api.g.end='lost';b.step(41);assert.equal(b.page(),'report');b.act('home');b.act('start')
assert.equal(b.api.g.i,0);assert(!b.api.g.has(id));assert.equal(b.api.g.maxHP,5)
console.log('PASS Riftburn upgrades, weapons, shield, grace, beam warning, Nova, grazing, recovery, new runs, nine sector checkpoints, touch, pause, blocked controller, local reload and victory.')
