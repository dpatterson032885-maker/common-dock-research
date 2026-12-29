// Run after node scripts/build-archive.mjs. Disposable SQLite, no live records.
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import app from '../dist/server/index.js'

const db=new DatabaseSync(':memory:')
const DB={
 prepare(sql){
  const stmt=db.prepare(sql)
  const wrap=(...args)=>({
   all:()=>({results:stmt.all(...args)}),
   first:()=>stmt.get(...args)??null
  })
  return {...wrap(),bind(...values){
   return wrap(Object.fromEntries(values.map((v,i)=>['?'+(i+1),v])))
  }}
 },
 async batch(statements){
  await Promise.resolve()
  db.exec('BEGIN')
  try{
   const rows=statements.map(s=>s.all())
   db.exec('COMMIT');return rows
  }catch(e){db.exec('ROLLBACK');throw e}
 }
}
const origin='https://archive.example',url=origin+'/api/hyperway'
const headers={Origin:origin,'X-Archive':'963','Content-Type':'application/json'}
const get=(query='')=>app.fetch(new Request(url+query),{DB})
const post=(body,h={})=>app.fetch(new Request(url,{method:'POST',headers:{...headers,...h},
 body:typeof body==='string'?body:JSON.stringify(body)}),{DB})
let checks=0
async function response(request,status=200,error){
 const r=await request
 assert.equal(r.status,status)
 assert.match(r.headers.get('cache-control'),/no-store/)
 const result=await r.json()
 if(error)assert.deepEqual(result,{error})
 checks++
 return result
}
// Drive a real client-side trial independent of the worker's replay run.
const source=['tour','drive','replay'].map(name=>fs.readFileSync('dist/client/hyperway/'+name+'.js','utf8'))
const {Way,Drive,Replay}=new Function(source.join('\n')+'\nreturn {Way,Drive,Replay}')()
const idle=Replay.encode({steer:0})
function trial(course,car,initials,wait=0){
 const g=Drive.grid(Way.build(course),car,'trial')
 let tape=''
 while(!g.done&&tape.length<18000){
  const gas=tape.length>=wait
  const u={gas,brake:false,boost:gas,steer:-Math.sign(g.x+.22*g.vx)}
  tape+=Replay.encode(u)
  Drive.update(g,u,1/60)
 }
 assert(g.done)
 const run={course,car,initials,tape},ms=Math.round(g.time*1000)
 return {run,best:{...run,ms},summary:{course,car,initials,ms}}
}
const network=globalThis.fetch
globalThis.fetch=async()=>{throw Error('Unexpected network request')}
try{
 await response(app.fetch(new Request(url),{}),503,'offline')
 await response(get(),503,'offline')
 for(const f of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())
  db.exec(fs.readFileSync('drizzle/'+f,'utf8'))
 assert.deepEqual(await response(get()),{records:[]})
 assert.deepEqual(await response(get('?course=0')),{best:null})
 for(const q of ['?course=-1','?course=14','?course=','?course=00','?course=2.0','?course=0&course=2','?car=0'])
  await response(get(q),400,'course')
 await response(app.fetch(new Request(url,{method:'DELETE'}),{DB}),405,'method')
 const fast=trial(0,0,'963',1),slow=trial(0,0,'MEI',90)
 const {run}=fast
 await response(post(run,{Origin:'https://other.example'}),403,'origin')
 await response(post(run,{'X-Archive':''}),403,'origin')
 await response(post(run,{'Content-Type':'text/plain'}),415,'content')
 await response(post(run,{'Content-Length':'30000'}),413,'size')
 await response(post(' '.repeat(18433)+JSON.stringify(run)),413,'size')
 for(const data of ['{',[],null,{},false,{...run,ms:1}])await response(post(data),400,'body')
 for(const [key,values] of Object.entries({
  course:[-1,14,1.1,'1',null],car:[-1,3,2.3,true,'0',null],
  initials:['abc','ME','A1BC','ÅBC','1-2',963,['963'],null],
  tape:[null,[],1,'',idle.repeat(18000),idle.repeat(18001),run.tape.slice(0,1),
    run.tape.slice(0,-1),run.tape+idle,'!'+run.tape.slice(1),'_'+run.tape.slice(1)]
 }))for(const value of values)await response(post({...run,[key]:value}),400,key)
 assert.deepEqual(await response(get()),{records:[]})
 const champion={improved:true,best:fast.best}
 const beaten={improved:false,best:fast.best}
 assert.deepEqual(await response(post(slow.run)),{improved:true,best:slow.best})
 assert.deepEqual(await response(post(run)),champion)
 // Retrying an identical request must not execute another update.
 db.exec("CREATE TEMP TRIGGER freeze BEFORE UPDATE ON hyperway_champions BEGIN SELECT RAISE(ABORT,'unexpected update'); END")
 assert.deepEqual(await response(post(run)),champion)
 assert.deepEqual(await response(post(slow.run)),beaten)
 assert.deepEqual(await response(post({...run,initials:'WIN'})),beaten)
 const tie={...run,tape:Replay.encode({steer:1})+run.tape.slice(1)}
 assert.equal(Math.round(Replay.run(0,0,tie.tape).time*1000),fast.best.ms)
 assert.deepEqual(await response(post(tie)),beaten)
 const fastest=trial(0,0,'ACE')
 await response(post(fastest.run),503,'offline')
 db.exec('DROP TRIGGER freeze')
 assert.deepEqual(await response(get('?course=0')),{best:fast.best})
 assert.deepEqual(await response(get()),{records:[fast.summary]})
 assert.deepEqual(await response(get('?course=1')),{best:null})
 const rival=trial(1,1,'P1X')
 const late=trial(1,1,'L8R',60).run
 await Promise.all([late,rival.run,late].map(row=>response(post(row))))
 assert.deepEqual(await response(get('?course=1')),{best:rival.best})
 const summaries=[fast.summary,rival.summary]
 // Exercise the longest permitted tape, then replace it with a normal one.
 const long=trial(13,2,'MAX',3600)
 const tape=idle.repeat(18000-long.run.tape.length)+long.run.tape
 assert.equal((await response(post({...long.run,tape}))).best.tape,tape)
 for(let course=2;course<14;course++){
  const t=trial(course,course%3,'L'+String(course).padStart(2,'0'))
  assert.deepEqual(await response(post(t.run)),{improved:true,best:t.best})
  summaries.push(t.summary)
 }
 db.exec('PRAGMA query_only=ON')
 assert.deepEqual(await response(get()),{records:summaries})
 for(const info of summaries){
  const {best}=await response(get('?course='+info.course))
  const g=Replay.run(best.course,best.car,best.tape)
  assert(g?.done);assert.equal(Math.round(g.time*1000),info.ms)
 }
 assert.equal(db.prepare('SELECT count(*) AS n FROM hyperway_champions').get().n,14)
 console.log('PASS · Hyperway champion ghosts, '+checks+' responses. All 14 roads, 3 cars, replay verification, tie retention, faster replacement, transaction failure and concurrent writes. In-memory only.')
}finally{
 globalThis.fetch=network
 db.close()
}
