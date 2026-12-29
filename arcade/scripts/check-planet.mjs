// Run after node scripts/build-archive.mjs. Uses no network or live data.
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'

const here=p=>new URL(p,import.meta.url)
const local=fs.existsSync(here('./planet.mjs'))
const app=local?new Function('out','bytes','read',fs.readFileSync(here('./planet.mjs'),'utf8')+'\nreturn {fetch:pixelPlanet}')(
 (data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}}),
 s=>new TextEncoder().encode(s),r=>r.json()
):(await import('../dist/server/index.js')).default
const db=new DatabaseSync(':memory:')
const DB={
 prepare(query){
  const s=db.prepare(query)
  const wrap=(...args)=>({
   all:()=>({results:s.all(...args)}),
   first:()=>s.get(...args)??null
  })
  return {...wrap(),bind(...values){
   if(values.length>100)throw Error('D1 bind limit')
   return wrap(Object.fromEntries(values.map((v,i)=>['?'+(i+1),v])))
  }}
 },
 async batch(statements){
  await Promise.resolve()
  db.exec('BEGIN')
  try{
   const rows=statements.map(s=>s.all())
   db.exec('COMMIT')
   return rows
  }catch(e){db.exec('ROLLBACK');throw e}
 }
}
db.exec(fs.readFileSync(here(local?'./0008_planet.sql':'../drizzle/0008_planet.sql'),'utf8'))
db.exec(fs.readFileSync(here(local?'./0009_planet_links.sql':'../drizzle/0009_planet_links.sql'),'utf8'))
const origin='https://archive.example',url=origin+'/api/planet'
const headers={Origin:origin,'X-Archive':'963','Content-Type':'application/json'}
const get=(query='')=>app.fetch(new Request(url+query),{DB})
const post=(body,h={})=>app.fetch(new Request(url,{method:'POST',headers:{...headers,...h},
 body:typeof body==='string'?body:JSON.stringify(body)}),{DB})
const id=()=>crypto.randomUUID()
const alice={action:'sync',id:id(),name:'963',team:'  Star   crew ',x:45,y:23,map:true,blocks:[0,1,1249]}
const bob={action:'sync',id:id(),name:'Meistro',team:'',x:1999,y:999}
let checks=0,now=Date.now()
const clock=Date.now
Date.now=()=>now
async function reply(request,status=200,error){
 const r=await request
 assert.match(r.headers.get('cache-control'),/no-store/)
 const data=await r.json()
 assert.equal(r.status,status,'unexpected response '+JSON.stringify(data).slice(0,256))
 if(error)assert.deepEqual(data,{error})
 assert.doesNotMatch(JSON.stringify(data),new RegExp(alice.id+'|'+bob.id+'|"(uid|ticket|nonce|ready|joined|id)":'))
 checks++
 return data
}
const send=(p,extras={},...args)=>reply(post({...p,...extras}),...args)
const dig=(p,taps,...args)=>send(p,{action:'mine',taps},...args)
const chat=(p,text,nonce=id(),...args)=>send(p,{action:'chat',text,nonce},...args)
const series=(x,y,d,n)=>Array.from({length:n},(_,i)=>[x,y,d+i])
const count=(table)=>db.prepare('SELECT COUNT(*) AS n FROM planet_'+table).get().n
const total=1_000_000_000_000
const initial=await reply(get('?blocks=0,1249&map=1'))
assert.deepEqual(initial,{now,mined:0,remaining:total,me:null,online:0,crew:[],messages:[],teams:[],blocks:{0:[],1249:[]},map:[]})
assert.equal(count('miners'),0)
for(const q of ['?map=2','?blocks=1250','?blocks=-1','?blocks=0,1,2,3,4,5,6,7,8,9','?blocks=3&blocks=4','?id=test']){
 await reply(get(q),400)
}
await reply(post(alice,{Origin:'https://other.example'}),403,'origin')
await reply(post(alice,{'X-Archive':''}),403,'origin')
await reply(post(alice,{'Content-Type':'text/plain'}),415,'content')
await reply(post('{'),400,'body')
for(const sample of [{action:'set'},{id:'abcdef'},{name:'<b>'},{name:'  '},{name:'--'},{x:2000},{y:-1},{x:0.5},{map:1},{blocks:[1250]},{blocks:['0']},{team:'Everybody!'},{team:'everyOne'},{team:'solo'},{team:'team   everyone'},{team:'---'}]){
 await send(alice,sample,400)
}
for(const t of [[],null,[[0,0]],[[0,0,1,1]],[[0,0,0],[0,0,0]],[[0,0,0],[0,0,2]],[[0,0,-1]],[[0,0,500000]],[[0,0,0.1]],[[2000,0,0]],[[0,1000,0]],series(0,0,0,13)]){
 await dig(alice,t,400,'taps')
}
assert.equal(count('miners'),0)
const joined=await send(alice)
assert.equal(joined.me.team,'STAR CREW')
assert.equal(joined.me.tag.length,12)
assert.equal(joined.teams.length,0)
assert.equal(joined.online,1)
const taps=[[45,23,0],[1999,999,0],[45,23,1],[0,0,0],[45,23,2]]
const a=await dig(alice,taps)
assert.deepEqual(a.taps,[[45,23,3,1],[1999,999,1,1],[45,23,3,1],[0,0,1,1],[45,23,3,1]])
assert.equal(a.me.total,5)
assert.equal(a.mined,5)
assert.equal(a.remaining,total-5)
assert.equal(count('cells'),3)
const retry=await dig(alice,taps)
assert.equal(retry.me.total,5)
assert.ok(retry.taps.every(t=>t[3]===0))
const b=await dig(bob,[[45,23,2],[45,23,3],[1999,999,8]])
assert.deepEqual(b.taps,[[45,23,4,0],[45,23,4,1],[1999,999,1,0]])
assert.equal(b.me.total,1)
const view=await reply(get('?map=1&blocks=0,1,1249'))
assert.deepEqual(view.blocks,{0:[[0,0,1]],1:[[45,23,4]],1249:[[1999,999,1]]})
assert.deepEqual(view.map,[[0,1],[1,4],[1249,1]])
assert.deepEqual(view.teams,[{team:'STAR CREW',x:45,y:23,n:5}])
assert.deepEqual(view.crew.find(c=>c.tag===b.me.tag),{tag:b.me.tag,name:bob.name,team:'',x:bob.x,y:bob.y,total:1,seen:now,dig:now,dx:45,dy:23,depth:1})
assert.equal(view.crew.find(c=>c.tag===a.me.tag).depth,4)

// Races on a fresh stack award exactly one pixel. Credit follows the request.
const rivals=[alice,{...bob,team:'Orbit'}]
const races=await Promise.all(rivals.map(player=>dig(player,[[39,39,0]])))
assert.equal(races.reduce((n,r)=>n+r.taps[0][3],0),1)
assert.equal((await reply(get())).mined,7)
const before=(await send(bob)).me.total
const switched=await dig({...bob,team:'orbit'},[[39,39,0],[40,40,0],[40,40,1]])
assert.equal(switched.me.total,before+2)
assert.equal(switched.me.team,'ORBIT')
await dig({...alice,team:'orbit'},[[45,23,4]])
const state=await send(alice,{team:'',map:true})
assert.equal(state.me.team,'')
assert.equal(state.mined,10)
assert.equal(state.teams.reduce((sum,t)=>sum+t.n,0),9)
assert.equal(state.map.reduce((sum,[,n])=>sum+n,0),10)
assert.equal(state.teams.find(t=>t.team==='ORBIT').n,3+races[1].taps[0][3])
assert.deepEqual(state.teams.find(t=>t.team==='ORBIT').x,races[1].taps[0][3]?39:40)
assert.equal((await dig({...bob,team:'unearned'},[[1999,999,0]])).taps[0][3],0)
assert.ok(!(await reply(get())).teams.some(t=>t.team==='UNEARNED'))

// Limit test. Simulate time instead of waiting.
now+=3000
const session={...bob,team:'Orbit'}
await dig(session,series(1723,123,0,12))
await dig(session,series(1723,123,12,12))
await dig(session,series(1723,123,24,8))
await dig(session,series(1723,123,32,1),429,'rate')
assert.equal((await send(session)).mined,42)
now+=750
assert.equal((await dig(session,series(1723,123,32,12))).mined,54)
now+=3000

// Write failure in the final statement must roll back every earlier credit.
const baseline=await reply(get('?blocks=1,2&map=1'))
db.exec('CREATE UNIQUE INDEX reject_new_cells ON planet_cells((1)) WHERE sid BETWEEN 3200 AND 4799')
await dig({...alice,team:'never'},[[80,0,0],[81,0,0]],503,'offline')
db.exec('DROP INDEX reject_new_cells')
assert.deepEqual(await reply(get('?blocks=1,2&map=1')),baseline)

// Chat location & team are snapshots. Idempotent retries do not add messages.
for(const text of ['  ','<em>','x\nnew','\u202eabcd','a'.repeat(181)])await chat(alice,text,id(),400,'text')
await chat(alice,'hello','xxx',400,'nonce')
const token=id(),words='🌟'.repeat(180)
const msg=(await chat(alice,words,token)).messages[0]
assert.deepEqual(msg,{mid:1,name:alice.name,tag:a.me.tag,team:'STAR CREW',x:alice.x,y:alice.y,text:words,at:now})
assert.deepEqual((await chat(alice,'retry',token)).messages,[msg])
await chat(alice,'again',id(),429,'rate')
await send(bob,{action:'delete',mid:msg.mid},404,'missing')
assert.deepEqual((await send(alice,{x:0,y:0,team:'Orbit'})).messages,[msg])
assert.deepEqual((await send(alice,{action:'delete',mid:msg.mid})).messages,[])
for(let i=0;i<52;i++){
 now+=1500
 await chat(bob,'Message '+i)
}
const last=await reply(get())
assert.equal(last.messages.length,50)
assert.equal(last.messages[0].text,'Message 2')
assert.equal(last.messages.at(-1).text,'Message 51')
const spectator={...bob,id:id(),name:'Just Looking'}
await send(spectator)
assert.equal(count('miners'),3)
now+=90001
assert.equal((await reply(get())).online,0)
now+=86400000
await send(bob)
assert.equal(count('miners'),2)
assert.equal((await send(bob)).online,1)

// Active teams beyond the top 24 remain visible during presence.
for(let i=0;i<30;i++)await dig({...bob,id:id(),team:'Team '+i},[[700+i,700,0]])
assert.equal((await reply(get())).teams.length,32)
now+=90001
assert.equal((await reply(get())).teams.length,24)
const own=await send(alice,{team:'Team 9'})
assert.equal(own.teams.length,25)
assert.ok(own.teams.some(t=>t.team==='TEAM 9'&&t.n===1))
assert.equal(own.mined,84)
assert.equal(db.prepare('SELECT SUM(depth) AS n FROM planet_cells').get().n,84)
assert.equal(db.prepare('SELECT SUM(total) AS n FROM planet_miners').get().n,84)

// Independent boundary fixture. The last pixel advances the trillionth count
// without losing integer precision. Completed stacks stay visible on reload.
db.exec(`
 DELETE FROM planet_counts;
 DELETE FROM planet_cells;
 INSERT INTO planet_counts VALUES(-1,999999999999),(1249,799999999);
 INSERT INTO planet_cells VALUES(1999999,499999);
`)
const lastPixel=await dig(alice,[[1999,999,499999]])
assert.equal(lastPixel.mined,total)
assert.equal(lastPixel.remaining,0)
assert.deepEqual(lastPixel.taps,[[1999,999,500000,1]])
const done=await dig(bob,[[1999,999,499999]])
assert.deepEqual(done.taps,[[1999,999,500000,0]])
const final=await reply(get('?blocks=1249&map=1'))
assert.deepEqual(final.blocks[1249],[[1999,999,500000]])
assert.deepEqual(final.map,[[1249,800000000]])
assert.equal(final.mined,total)

// Device handoff. The preceding boundary fixture has no pixels left.
{
 db.exec('DELETE FROM planet_counts; DELETE FROM planet_cells;')
 now+=90001
 const owner={action:'sync',id:id(),name:'Nova Ember',team:'LANTERNS',x:912,y:331}
 const spare={action:'sync',id:id(),name:'Vesper Blue',team:'SEASTARS',x:112,y:711}
 const home={x:370,y:230}
 const flags=[{title:'Private hollow',x:433,y:717},{title:'Ice shelf',x:120,y:481}]
 const profile=async p=>(await send(p,{action:'profile'})).me
 const issue=(p,marks=flags,base=home)=>send(p,{action:'issue',flags:marks,home:base})
 const redeem=code=>post({...spare,action:'redeem',code})
 const badCode=async code=>assert.equal((await reply(redeem(code),400)).error,'code')
 const hidden=[owner.id,spare.id,...flags.map(f=>f.title)]
 const publicView=async()=>{
  const state=await reply(get('?map=1'))
  assert.equal(state.me,null)
  const raw=JSON.stringify(state)
  assert.doesNotMatch(raw,/"(device|linked|flags|home|rev|code|expires|last)":/)
  for(const secret of hidden)assert.ok(!raw.includes(secret),'private handoff data in GET')
  return state
 }
 const n=count('miners')
 assert.equal(await profile(owner),null)
 assert.equal((await publicView()).online,0)
 assert.equal(count('miners'),n)
 const first=(await dig(owner,series(owner.x,owner.y,0,3))).me
 const other=(await dig(spare,[[spare.x,spare.y,0]])).me
 assert.equal(first.total,3)
 assert.equal(other.total,1)
 assert.notEqual(first.tag,other.tag)
 const spareBefore=await profile(spare)
 const link=await issue(owner)
 assert.match(link.code,/^[A-Z0-9]{16}$/)
 assert.equal(link.expires,now+300000)
 assert.equal(link.me.rev,1)
 assert.equal(link.me.tag,first.tag)
 assert.equal(link.me.total,3)
 assert.equal(link.me.name,owner.name)
 assert.equal(link.me.team,owner.team)
 assert.deepEqual(link.me.flags,flags)
 assert.deepEqual(link.me.home,home)
 hidden.push(link.code)
 await publicView()

 // Only one device can claim a code, even if both requests arrive together.
 const pair=await Promise.all([redeem(link.code),redeem(link.code)])
 pair.sort((a,b)=>a.status-b.status)
 const grant=await reply(pair[0])
 assert.equal((await reply(pair[1],400)).error,'code')
 assert.match(grant.device,/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/)
 assert.ok(grant.device!==owner.id&&grant.device!==spare.id)
 assert.equal(grant.me.tag,first.tag)
 assert.deepEqual(grant.me.flags,flags)
 assert.deepEqual(grant.me.home,home)
 hidden.push(grant.device)
 const tablet={...spare,id:grant.device,linked:true,x:922,y:338}
 assert.deepEqual(await profile(tablet),await profile(owner))
 assert.deepEqual(await profile(spare),spareBefore)
 assert.equal(count('miners'),n+2)
 await badCode(link.code)
 const stranger={...tablet,id:id()}
 assert.equal((await send(stranger,{action:'profile'},403)).error,'device')
 assert.equal((await send(stranger,{},403)).error,'device')
 assert.equal(count('miners'),n+2)

 // Stored identity wins over a stale client. Both devices use one wallet.
 const tapped=await dig(tablet,[[tablet.x,tablet.y,0]])
 assert.equal(tapped.me.tag,first.tag)
 assert.equal(tapped.me.total,4)
 assert.equal(tapped.me.team,owner.team)
 const current=await profile(owner)
 assert.equal(current.total,4)
 assert.deepEqual(current.last,{x:tablet.x,y:tablet.y})
 assert.equal(current.rev,1)
 const marks=[{title:'Quiet window',x:222,y:611}]
 const edit={action:'update',rev:current.rev,flags:marks,name:'Aster Ray',team:'MOONBEAMS'}
 const next=(await send(tablet,edit)).me
 assert.equal(next.rev,current.rev+1)
 assert.equal(next.name,edit.name)
 assert.equal(next.team,edit.team)
 assert.deepEqual(next.flags,marks)
 assert.deepEqual(next.home,home)
 hidden.push(marks[0].title)
 const conflict=await send(owner,{action:'update',rev:current.rev,flags},409)
 assert.equal(conflict.error,'conflict')
 assert.deepEqual(await profile(owner),next)
 const synced=await send(owner)
 assert.equal(synced.me.name,edit.name)
 assert.equal(synced.me.team,edit.team)
 assert.deepEqual(synced.me.flags,marks)
 const hit=await dig(owner,[[owner.x,owner.y,3]])
 assert.equal(hit.me.team,edit.team)
 assert.equal(hit.me.total,5)
 const note=(await chat(tablet,'Following the northern seam')).messages.at(-1)
 assert.equal(note.name,edit.name)
 assert.equal(note.team,edit.team)
 assert.equal(note.tag,first.tag)
 const shared=await publicView()
 assert.equal(shared.online,2)
 assert.equal(shared.mined,6)
 assert.equal(shared.crew.filter(c=>c.tag===first.tag).length,1)
 assert.equal(shared.crew.find(c=>c.tag===first.tag).name,edit.name)
 const teamTotal=t=>db.prepare('SELECT n FROM planet_teams WHERE team=?').get(t).n
 assert.equal(teamTotal(owner.team),4)
 assert.equal(teamTotal(edit.team),1)
 assert.equal(teamTotal(spare.team),1)
 assert.equal((await profile(tablet)).total,5)
 assert.deepEqual(await profile(spare),spareBefore)

 // Replacement, cancellation and expiration invalidate pending codes only.
 const main={...owner,name:edit.name,team:edit.team}
 const again=async()=>{
  const fresh=await issue(main,marks)
  assert.match(fresh.code,/^[A-Z0-9]{16}$/)
  assert.ok(!hidden.includes(fresh.code))
  hidden.push(fresh.code)
  return fresh
 }
 const replaced=await again(),cancelled=await again()
 await badCode(replaced.code)
 await send(main,{action:'cancel'})
 await badCode(cancelled.code)
 assert.equal((await profile(tablet)).tag,first.tag)
 const timed=await again()
 now=timed.expires+1
 await badCode(timed.code)
 assert.equal((await profile(owner)).total,5)
 assert.equal((await profile(tablet)).total,5)
 assert.equal((await publicView()).online,0,'private reads must not register presence')

 // The original can revoke all devices and pending codes in one action.
 const second=await reply(redeem((await again()).code))
 assert.notEqual(second.device,grant.device)
 hidden.push(second.device)
 const phone={...tablet,id:second.device}
 const refusal=await post({...phone,action:'revoke'})
 assert.ok(refusal.status>=400&&refusal.status<500)
 assert.equal((await profile(tablet)).tag,first.tag)
 assert.equal((await profile(phone)).tag,first.tag)
 const pending=await again()
 await publicView()
 await send(main,{action:'revoke'})
 await badCode(pending.code)
 for(const p of [tablet,phone]){
  assert.equal((await send(p,{action:'profile'},403)).error,'device')
  assert.equal((await dig(p,[[942,347,0]],403)).error,'device')
 }
 const kept=await profile(owner)
 assert.equal(kept.tag,first.tag)
 assert.equal(kept.total,5)
 assert.equal(kept.team,edit.team)
 assert.equal(kept.name,edit.name)
 assert.deepEqual(kept.flags,marks)
 assert.deepEqual(kept.home,home)
 const lastHit=await dig(owner,[[942,347,0]])
 assert.deepEqual(lastHit.taps,[[942,347,1,1]])
 assert.equal(lastHit.me.total,6)
 assert.equal(lastHit.mined,7)
 assert.deepEqual(await profile(spare),spareBefore)
 assert.equal(count('miners'),n+2)
 await publicView()
}

// Link before the first dig, use every flag slot, then play concurrently.
{
 now+=120000
 const guest={...alice,id:id(),team:'Sunburst',name:'Dove'}
 const full=Array.from({length:64},(_,i)=>({title:'海'.repeat(24),x:i,y:999}))
 const request={...guest,action:'issue',flags:full,home:null}
 const grant=await reply(post(request,{'X-Planet-Profile':'1'}))
 assert.deepEqual(grant.me.flags,full)
 assert.equal(grant.me.total,0)
 assert.equal(grant.me.home,null)
 assert.equal(grant.me.last,null)
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM planet_profiles WHERE proof=?').get(grant.code).n,0)
 const other={...guest,id:id(),team:'',name:'Other'}
 await send(other,{action:'issue',flags:[...full,{x:0,y:0,title:'Too many'}]},400)
 await send(other,{action:'issue',flags:[{x:-1,y:1,title:'Bad'}]},400,'flags')
 await send(other,{action:'issue',flags:[],home:{x:0,y:1000}},400,'home')
 await chat(other,grant.code.match(/.{4}/g).join('-'),id(),400,'private')
 await chat(other,grant.code,id(),400,'private')
 const paired=await send(other,{action:'redeem',code:grant.code})
 const second={...other,id:paired.device,linked:true}
 const simultaneous=await Promise.all([guest,second].map(p=>dig(p,series(27,80,0,4))))
 assert.equal(simultaneous.flatMap(s=>s.taps).reduce((n,t)=>n+t[3],0),4)
 for(const p of [guest,second]){
  const me=(await send(p,{action:'profile'})).me
  assert.equal(me.total,4)
  assert.equal(me.team,'SUNBURST')
  assert.deepEqual(me.home,{x:27,y:80})
  assert.deepEqual(me.last,me.home)
  assert.equal(me.devices,1)
 }
 const v=await send(second,{action:'update',rev:1,flags:[],team:'',name:'Ori'})
 assert.equal(v.me.name,'Ori')
 const third=await send(second,{action:'issue',flags:[]})
 const added=await send(other,{action:'redeem',code:third.code})
 assert.equal(added.me.devices,2)
 await send(second,{action:'unlink'})
 await send(second,{action:'profile'},403,'device')
 await send(second,{action:'issue',flags:[]},403,'device')
 assert.equal((await send(guest,{action:'profile'})).me.devices,1)
 assert.equal((await send({...other,id:added.device,linked:true},{action:'profile'})).me.name,'Ori')
 await send(guest,{action:'revoke'})
 assert.equal((await send(guest,{action:'profile'})).me.devices,0)
}
Date.now=clock
db.close()
console.log('Planet passed',checks,'API checks in local SQLite')
