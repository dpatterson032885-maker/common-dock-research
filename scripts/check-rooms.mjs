// Node 24+, offline. Exercise the isolated arcade server.
// Standalone mode also works alongside rooms.mjs and its SQL migration.
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const local=path=>new URL(path,import.meta.url);
const standalone=fs.existsSync(local('rooms.mjs'));
async function load(){
 if(!standalone)return (await import('../dist/server/index.js')).default;
 const source=`const bytes=s=>new TextEncoder().encode(s);
 const out=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 `+fs.readFileSync(local('rooms.mjs'),'utf8')+'\nexport {convergence};';
 return {fetch:(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).convergence};
}
const app=await load();
const db=new DatabaseSync(':memory:');
let batches=0,checked=0,network=0,dbError;
const DB={
 prepare(sql){
  assert(!sql.includes(';'),'one statement per prepare');
  const stmt=db.prepare(sql);
  return {bind(...args){
   const params=Object.fromEntries(args.map((arg,i)=>['?'+(i+1),arg]));
   return {all:()=>({results:stmt.all(params)})};
  }};
 },
 async batch(items){
  await Promise.resolve();batches++;
  db.exec('BEGIN');
  try{
   const results=items.map(item=>item.all());db.exec('COMMIT');
   return results;
  }catch(error){db.exec('ROLLBACK');dbError=error;throw error}
 }
};
const base='https://archive.example',url=base+'/api/convergence';
const headers={'X-Archive':'963','Content-Type':'application/json','Origin':base};
const post=(body,extra={})=>app.fetch(new Request(url,{method:'POST',headers:{...headers,...extra},
 body:typeof body==='string'?body:JSON.stringify(body)}),{DB});
const now=Date.now,fetch=globalThis.fetch;
let clock=Date.parse('2026-10-14T15:00:00Z');
Date.now=()=>clock;
globalThis.fetch=async()=>{network++;throw Error('Offline test')};
const tick=ms=>{clock+=ms};
const scalar=sql=>Object.values(db.prepare(sql).get())[0];
const count=table=>scalar('SELECT COUNT(*) FROM convergence_'+table);
async function response(request,status=200,error){
 const r=await request;
 const body=await r.json();
 if(r.status!==status&&dbError)throw dbError;
 assert.equal(r.status,status,JSON.stringify(body));
 assert.match(r.headers.get('cache-control'),/no-store/);
 if(error)assert.deepEqual(body,{error});
 checked++;
 return body;
}
const create={action:'create'};
const send=({code,token},action,params={})=>post({code,token,action,...params});
const sync=(player,params)=>send(player,'sync',params);
const join=({code})=>post({action:'join',code});
const expired=request=>response(request,410,'expired');
const ok=async request=>assert.deepEqual(await response(request),{ok:true});
const guests=async host=>(await response(sync(host))).guests;
try{
 await response(app.fetch(new Request(url),{DB}),405,'method');
 await response(post(create),503,'offline');
 const schema=fs.readFileSync(local((standalone?'':'../drizzle/')+'0006_convergence.sql'),'utf8');
 for(const statement of schema.split('--> statement-breakpoint')){
  assert.equal(statement.split(';').length,2);db.exec(statement);
 }
 dbError=null;
 assert.equal(scalar('PRAGMA foreign_keys'),1);
 await response(post(create,{Origin:'https://outside.example'}),403,'origin');
 await response(post(create,{'X-Archive':''}),403,'origin');
 await response(post(create,{'Content-Type':'text/plain'}),415,'content');
 await response(post(create,{'Content-Length':'36900'}),413,'size');
 await response(post(' '.repeat(36865)),413,'size');
 for(const bad of ['{',null,[],{...create,token:'bad'}])await response(post(bad),400,'body');
 for(const action of ['constructor','__proto__',null,1,[]])await response(post({action}),400,'action');
 for(const slots of [[],[1,1],[0],[4],[3.1],['2'],null,{},1])
  await response(post({...create,slots}),400,'slots');
 for(const code of [null,1,'BAD','000000000000','IOIOIOIOIOIO'])await response(post({action:'join',code}),400,'code');
 assert.equal(count('rooms'),0);
 // The same relay can serve different games without mixing invite codes.
 const siege=body=>app.fetch(new Request(base+'/api/prism-siege',{method:'POST',headers,body:JSON.stringify(body)}),{DB});
 const siegeRoom=await response(siege(create));
 await expired(join(siegeRoom));
 const visitor=await response(siege({action:'join',code:siegeRoom.code}));
 assert.equal(visitor.seat,1);
 await ok(siege({action:'close',code:siegeRoom.code,token:siegeRoom.token}));
 const host=await response(post({...create,slots:[3,1]}));
 await expired(siege({action:'join',code:host.code}));
 assert.deepEqual(Object.keys(host).sort(),['code','seat','slots','token']);
 assert.match(host.code,/^[A-HJ-NP-Z2-9]{12}$/);assert.equal(host.seat,0);
 assert.deepEqual(host.slots,[1,3]);assert.deepEqual(await guests(host),[]);
 await response(sync({...host,token:null}),400,'token');
 await expired(sync({...host,token:crypto.randomUUID()}));
 await response(sync(host,{snapshot:'a'.repeat(16385)}),400,'snapshot');
 await response(sync(host,{snapshot:'',input:''}),400,'body');
 await response(sync(host,{snapshot:'\0'}),400,'snapshot');
 const snapshot='{"frame":11,"score":963}';
 await response(sync(host,{snapshot}));
 // Reserved local seat 2 is never claimed. Eight simultaneous join attempts
 // must produce exactly two credentials and no frame in a full-room error.
 const race=await Promise.all(Array.from({length:8},()=>join(host)));
 const joined=[];
 for(const r of race){
  if(r.status===200)joined.push(await response(r));
  else await response(r,409,'full');
 }
 joined.sort((a,b)=>a.seat-b.seat);
 assert.deepEqual(joined.map(g=>g.seat),[1,3]);
 for(const g of joined){
  assert.deepEqual(Object.keys(g).sort(),['code','id','seat','snapshot','token']);
  assert.equal(g.snapshot,snapshot);assert.equal(g.code,host.code);
 }
 const [a,b]=joined;
 assert.equal(new Set([host.token,a.id,a.token,b.id,b.token]).size,5);
 const stored=JSON.stringify(['rooms','guests'].map(t=>db.prepare('SELECT * FROM convergence_'+t).all()));
 for(const secret of [host.code,host.token,a.token,b.token])assert(!stored.includes(secret));
 await response(sync(a,{input:'é'.repeat(257)}),400,'input');
 await response(send(host,'offer',{id:a.id,offer:'s'.repeat(16385)}),400,'offer');
 await response(send(host,'kick',{id:'abc'}),400,'id');
 await expired(sync(a,{snapshot:'forged'}));await expired(sync(host,{input:'forged'}));
 await expired(sync({...host,token:a.id}));
 await expired(send(a,'kick',{id:b.id}));await expired(send(a,'offer',{id:b.id,offer:'forged'}));
 await expired(send(host,'answer',{answer:'forged'}));
 await expired(send(b,'answer',{answer:'no pending offer'}));
 await expired(send(host,'leave'));
 const other=await response(post(create));
 await expired(sync({...other,code:host.code}));
 await expired(send(other,'kick',{id:a.id}));await expired(sync({...a,code:other.code}));
 const input='{"rtc":false,"buttons":3}';
 const firstBatch=batches;
 assert.deepEqual(await response(sync(a,{input})),{snapshot,offer:''});
 assert.deepEqual(await response(sync(host,{snapshot})),{guests:[
  {id:a.id,seat:1,input,answer:'',age:0},{id:b.id,seat:3,input:'',answer:'',age:0}
 ]});
 assert.equal(batches-firstBatch,2);
 const writes=scalar('SELECT total_changes()');
 tick(4999);await response(sync(a,{input}));await response(sync(host,{snapshot}));
 assert.equal(scalar('SELECT total_changes()'),writes);
 tick(1);await response(sync(a));await response(sync(host));
 assert.equal(scalar('SELECT total_changes()'),writes+2);
 await ok(send(host,'offer',{id:a.id,offer:'private A'}));
 await ok(send(host,'offer',{id:b.id,offer:'private B'}));
 assert.deepEqual(await response(sync(a)),{snapshot,offer:'private A'});
 assert.deepEqual(await response(sync(b)),{snapshot,offer:'private B'});
 for(let i=0;i<2;i++)await ok(send(a,'answer',{answer:'answer A'}));
 assert.deepEqual(await response(sync(a)),{snapshot,offer:''});
 assert.deepEqual(await response(sync(b)),{snapshot,offer:'private B'});
 assert.deepEqual((await guests(host)).map(g=>g.answer),['answer A','']);
 await ok(send(host,'offer',{id:a.id,offer:'renegotiate'}));
 assert.equal((await guests(host))[0].answer,'');
 await ok(send(host,'kick',{id:a.id}));
 await expired(sync(a));const c=await response(join(host));
 assert.equal(c.seat,a.seat);assert.notEqual(c.id,a.id);assert.notEqual(c.token,a.token);
 await expired(send(host,'offer',{id:a.id,offer:'late'}));
 await expired(send(host,'kick',{id:a.id}));await expired(send(a,'close'));
 assert.deepEqual(await response(sync(c)),{snapshot,offer:''});
 await ok(send(b,'leave'));await ok(send(c,'close'));
 assert.deepEqual(await guests(host),[]);
 // A quiet guest is renewed by sync. At thirty seconds the old generation
 // cannot renew or receive messages meant for a replacement.
 const old=await response(join(host));
 await response(sync(old,{input:'stale'}));
 await ok(send(host,'offer',{id:old.id,offer:'stale'}));
 await ok(send(old,'answer',{answer:'stale'}));
 tick(24999);await response(sync(host));tick(5000);
 assert.equal((await guests(host))[0].age,29999);
 tick(1);assert.deepEqual(await guests(host),[]);
 const [gone,fresh]=await Promise.all([expired(sync(old,{input:'late'})),response(join(host))]);
 assert.equal(gone.error,'expired');assert.equal(fresh.seat,old.seat);
 assert.deepEqual(await guests(host),[{id:fresh.id,seat:fresh.seat,input:'',answer:'',age:0}]);
 await expired(send(old,'leave'));
 await ok(send(host,'close'));await expired(sync(fresh));await expired(join(host));
 assert.equal(count('guests'),0);
 const waiting=await response(post(create));
 const waitingGuest=await response(join(waiting));
 tick(25000);await response(sync(waitingGuest));tick(5000);
 await expired(sync(waitingGuest));await expired(sync(waiting));await expired(join(waiting));
 assert.equal(count('guests'),0);
 tick(60000);const all=await response(post(create));
 assert.equal(count('rooms'),1);
 const trio=await Promise.all([response(join(all)),response(join(all)),response(join(all))]);
 assert.deepEqual(trio.map(g=>g.seat).sort(),[1,2,3]);
 await response(join(all),409,'full');
 tick(60000);
 const burst=await Promise.all(Array.from({length:125},()=>post(create)));
 assert.equal(burst.filter(r=>r.status===200).length,120);
 for(const r of burst.filter(r=>r.status!==200))await response(r,429,'busy');
 assert.equal(count('rooms'),120);assert.equal(count('guests'),0);
 assert.equal(network,0);
 console.log('PASS · '+checked+' checked responses plus 120 simultaneous creates. Invitation privacy, reserved seats, signaling, role isolation, lease races, heartbeat coalescing and cleanup. In-memory only.');
}finally{
 db.close();Date.now=now;globalThis.fetch=fetch;
}
