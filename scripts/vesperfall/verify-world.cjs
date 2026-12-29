#!/usr/bin/env node
/* Vesperfall • independent road and trophy dependency audit.
 * Usage: node verify-world.cjs path/to/vesperfall/
 * Verifies the topology. The level audit checks individual room traversals.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const context=vm.createContext({}); context.window=context;
for(const file of ['realm/levels.js','world.js'])vm.runInContext(fs.readFileSync(path.join(dir,file),'utf8'),context);
const world=vm.runInContext('Realm',context),areas=world.lands.length;
assert.equal(areas,12);
const edges=(t,n)=>[0,1,2].map(k=>world.roads(t,n,k));
const locations=new Set();
let states=0,doors=0;
for(let t=0;t<areas;t++){
 const s=new Set([0]),paths=new Map();
 for(let n=0;n<15;n++){
  const id=world.id(t,n);
  assert(world.roomName(t,n));
  assert(!locations.has(id));locations.add(id);
  if(n!==14)for(const group of edges(t,n)){
   for(const dst of group){
    assert(dst!==n&&dst>=0&&dst<=14);doors++
   }
  }
 }
 // A state is (room, four acquired sigil bits). The first two exits can be
 // taken at the save alcoves. Only the far end awards the road's sigil.
 for(const state of s){
  const n=state%16,mask=state>>4,targets=[];
  paths.set(state,targets);
  if(n===14){assert.equal(mask,15,'bypassed a sigil');continue}
  for(const [index,group] of edges(t,n).entries()){
   const bit=world.stars.indexOf(n);
   const after=(index===2&&bit>=0)?mask|(1<<bit):mask;
   const save=world.newSave();
   for(const [k,road] of world.stars.entries())if(after&(1<<k))save.done[world.id(t,road)]=true;
   for(const dst of group){
    if(!world.open(save,t,dst))continue;
    const d=(after<<4)+dst;
    s.add(d);targets.push(d)
   }
  }
 }
 const altar=15*16+14;
 assert(s.has(altar),'No route to '+world.lands[t]+' altar');
 assert.equal(new Set([...s].map(i=>i%16)).size,15);
 const finishable=new Set([altar]);
 for(const target of finishable)for(const [state,targets] of paths)if(targets.includes(target))finishable.add(state);
 assert.equal(finishable.size,s.size,'One-way trap in '+world.lands[t]);
 states+=s.size
}
const destinations=new Set([0]),starts=new Set();
for(const [t,n,index,destination,req] of world.rifts){
 const room=context.Paths.build(t,n);
 assert(!starts.has([t,n,index].join()));starts.add([t,n,index].join());
 assert(index<2?room.things.filter(o=>o.type==='save')[index]:index===2&&room.exit);
 assert(!destinations.has(destination));destinations.add(destination);
 assert(destination>=0&&destination<areas&&req.every(v=>v>=0&&v<areas))
}
assert.equal(destinations.size,areas);
// Winning an available march may unlock a path at any visited shrine.
// Solve every branching trophy order and check there is no soft lock.
const all=(1<<areas)-1,orders=new Map([[0,1]]);
for(const [mask,ways] of orders){
 const save=world.newSave();
 for(let i=0;i<areas;i++)if(mask&(1<<i))save.won[i]=true;
 const available=new Set([0]);
 for(const region of available)for(const rift of world.rifts){
  if(rift[0]===region&&!world.gateReq(save,rift).length)available.add(rift[3])
 }
 let any=false;
 for(const t of available)if(!(mask&(1<<t))){
  if(t===areas-1)assert.equal(mask,(1<<t)-1,'Final region available prematurely');
  const next=mask|1<<t;
  orders.set(next,(orders.get(next)||0)+ways);any=true
 }
 assert(any||mask===all,'No unlock after trophy combination '+mask)
}
assert(orders.has(all));
console.log('PASS all roads, reachable sigil states, trophy orders and world crossings.',{locations:locations.size,doors,states,riftCount:world.rifts.length,orders:orders.get(all)});

