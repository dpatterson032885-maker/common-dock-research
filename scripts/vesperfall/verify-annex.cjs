#!/usr/bin/env node
// Record one controller-only, no-damage solution for each return chamber.
// Run from source or with an explicit path to the game root.
'use strict'
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'))
const held=new Set(),events=new Set(),nothing=()=>{}
const ctx=vm.createContext({
 settings:{assist:false},Input:{is:k=>held.has(k),press:k=>events.has(k)},
 store:()=>true,Music:{theme:nothing,sound:nothing},$:()=>({}),
 clamp:(n,a,b)=>Math.max(a,Math.min(n,b)),
 UI:new Proxy({on:()=>false},{get:(o,k)=>o[k]||nothing})
})
ctx.window=ctx
const file=f=>fs.readFileSync(path.join(root,f),'utf8')
for(const f of ['realm/levels.js','realm/annex.js','world.js','sprites/host.js','play.js'])vm.runInContext(file(f),ctx)
const [G,R,A]=vm.runInContext('[Game,Realm,Annex]',ctx)
const dt=1/120
let frames=0,bells=0
const timing=[[51,81,16],[47,98,26],[50,94,12]]
for(const [first,second,leave] of timing)for(let t=0;t<12;t++){
 const s=R.newSave()
 const unlock=k=>{
  if(s.won[k])return;
  s.won[k]=true;
  for(const r of R.rifts)if(r[3]===k){unlock(r[0]);r[4].forEach(unlock)}
 }
 for(const r of R.rifts)if(r[3]===t){unlock(r[0]);r[4].forEach(unlock)}
 R.vaults[t].slice(2).forEach(unlock)
 assert.equal(R.trial(s,t).length,0);
 s.where=[t,R.vaults[t][0],R.vaults[t][1]+1]
 G.s=s;G.slot=1;s.intro=true
 G.enter(t,15)
 const a=G.a,p=G.p,prize=a.things.find(o=>o.type==='prize')
 assert.equal(a.name,A.names[t]);assert(prize)
 assert(a.width>=960&&a.width<1920)
 assert(!a.things.some(o=>['spirit','save','cache','seal'].includes(o.type)))
 const trace=()=>[a.name,'x',Math.round(p.x),'y',Math.round(p.y),'platform',a.plats.indexOf(p.base),'tick',frames].join(' ')
 function tick(actions=[],taps=[]){
  for(const k of taps)assert(!held.has(k),trace()+' duplicate '+k)
  held.clear();events.clear()
  actions.forEach(k=>held.add(k));taps.forEach(k=>{held.add(k);events.add(k)})
  G.step(dt);frames++
  assert.equal(p.hp,R.maxHP(s),trace()+' damage')
 }
 function run(x){
  for(let k=0;p.x<x;k++){
   assert(k<800,trace()+' blocked on approach to '+x)
   tick(['right'])
  }
 }
 tick()
 let passed=false
 for(let j=0;j<a.plats.length;j++){
  const cur=a.plats[j],next=a.plats[j+1]
  assert.equal(p.base,cur,trace()+' expected platform '+j)
  const bell=a.things.find(o=>o.type==='bell'&&o.gate>=cur.x&&o.gate<cur.x+cur.w)
  if(bell){
   bells++
   run(bell.gate-11)
   for(let f=0;f<260;f++){
    const high=bell.y<cur.y
    tick(['right',...(high?['jump']:[]),...(high&&f<22?[]:['lash'])],high&&!f?['jump']:[])
    if(bell.taken&&p.base)break
   }
   assert(bell.taken,trace()+' missed bell')
  }
  if(prize.x<=cur.x+cur.w+104){
   for(let f=0;f<650;f++){
    if(s.runes[t]&&s.rune===t){
     passed=true;break
    }
    tick(['right'])
   }
   break
  }
  const delta=cur.y-next.y,gap=next.x-cur.x-cur.w
  if(gap===0&&delta===0){run(next.x+10);continue}
  const boost=a.things.find(o=>o.type==='spring'&&o.x>=cur.x&&o.x<cur.x+cur.w&&o.y===cur.y)
  const needsDash=gap>150&&delta>-80
  run(boost?boost.x-15:cur.x+cur.w-leave)
  if(boost){for(let k=0;k<100&&!p.boost;k++)tick(['right']);assert(p.boost,trace()+' missed spring')}
  for(let f=0;f<400;f++){
   const tap=[]
   if(!f&&!boost)tap.push('jump')
   if(delta>70&&f===(boost?78:51))tap.push('jump')
   if(needsDash&&(f===first||f===second))tap.push('dash')
   const xGoal=next.x+next.w/2
   const f2=boost?78:51
   const hold=(!boost||f>=f2)&&(delta<=70||f<f2-10||f>=f2)
   tick([...(hold?['jump']:[]),...(p.x<xGoal-4?['right']:[])],tap)
   if(p.base)break
  }
 }
 assert(passed,trace()+' missed prize');assert.deepEqual(s.where,s.returnDoor)
}
console.log('PASS controller traversal without damage',A.names.length,'wings,',timing.length,'timing profiles,',bells,'bells,',frames,'physics steps.')

