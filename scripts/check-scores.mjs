// Node 24+. Test the bundled worker with
// separate requests and one shared disposable database. No network or real D1.
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import app from '../dist/server/index.js';

const db=new DatabaseSync(':memory:');
const DB={
 prepare(sql){
  const stmt=db.prepare(sql);
  return {bind(...args){
   const params=Object.fromEntries(args.map((arg,i)=>['?'+(i+1),arg]));
   return {all:()=>({results:stmt.all(params)})};
  }};
 },
 async batch(items){
  await Promise.resolve();
  db.exec('BEGIN');
  try{
   const results=items.map(item=>item.all());
   db.exec('COMMIT');
   return results;
  }catch(e){db.exec('ROLLBACK');throw e}
 }
};
const base='https://archive.example',url=base+'/api/astral-scores';
const headers={'X-Archive':'963','Content-Type':'application/json','Origin':base};
const post=(body,extra={})=>app.fetch(new Request(url,{method:'POST',headers:{...headers,...extra},
 body:typeof body==='string'?body:JSON.stringify(body)}),{DB});
const get=(period='all')=>app.fetch(new Request(url+'?period='+period),{DB});
const now=Date.now,network=globalThis.fetch;
let clock=Date.parse('2026-10-14T15:00:00Z'),calls=0,checked=0;
Date.now=()=>clock;
globalThis.fetch=async()=>{calls++;throw Error('Offline test')};
const tick=seconds=>{clock+=seconds*1000};
const scalar=sql=>Object.values(db.prepare(sql).get())[0];
async function response(request,status=200,error){
 const r=await request;
 const body=await r.json();
 assert.equal(r.status,status,JSON.stringify(body));
 assert.match(r.headers.get('cache-control'),/no-store/);
 if(error)assert.deepEqual(body,{error});
 checked++;
 return body;
}
const start={action:'start',rules:'three'};
const keep=token=>post({action:'keep',token});
async function ticket(){
 const result=await response(post(start));
 assert.deepEqual(Object.keys(result),['token']);
 assert.match(result.token,/^[0-9a-f-]{36}$/);
 return result.token;
}
const run=(token,initials='963',score=10000,orbit=1,seconds=5)=>({action:'submit',token,initials,score,orbit,seconds});
const board=async period=>(await response(get(period))).rows;
try{
 await response(app.fetch(new Request(url),{}),503,'offline');
 await response(get(),503,'offline');
 // Simulate the update on a site with existing timed-game scores and an open ticket.
 const legacyToken=crypto.randomUUID();
 const classic=[{initials:'963',score:730000,orbit:null},{initials:'OLD',score:22000,orbit:null}];
 for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()){
  if(file==='0005_three_pucks.sql'){
   db.exec(`INSERT INTO astral_best VALUES
    ('all','963',730000,3,100),('all','OLD',22000,2,110),('2026-10-14','963',55000,1,120)`);
   db.prepare('INSERT INTO astral_runs(ticket,started) VALUES(?,?)').run(
    createHash('sha256').update(legacyToken).digest('hex'),clock-10000);
  }
  db.exec(fs.readFileSync('drizzle/'+file,'utf8'));
 }
 assert.deepEqual(await board('classic'),classic);
 assert.deepEqual(await board('today'),[]);
 await response(post({action:'start'}),400,'rules');
 await response(post({action:'start',rules:'timed'}),400,'rules');
 await response(post({action:'submit',token:legacyToken,initials:'963',score:100,tier:1,seconds:5}),400,'orbit');
 await response(post(run(legacyToken)),410,'expired');
 await response(keep(legacyToken),410,'expired');
 const empty={rows:[],day:'2026-10-14'};
 assert.deepEqual(await response(get()),empty);
 assert.deepEqual(await response(app.fetch(new Request(url),{DB})),empty);
 await response(get('week'),400,'period');
 await response(app.fetch(new Request(url,{method:'PUT'}),{DB}),405,'method');
 await response(post(start,{Origin:'https://elsewhere.example'}),403,'origin');
 await response(post(start,{'X-Archive':''}),403,'origin');
 await response(post(start,{'Content-Type':'text/plain'}),415,'content');
 await response(post(start,{'Content-Length':513}),413,'size');
 for(const body of ['{',null,[],{...start,extra:true},' '.repeat(7000)+JSON.stringify(start)])
  await response(post(body),400,'body');
 await response(post({action:'reset'}),400,'action');
 assert.equal(scalar('SELECT COUNT(*) FROM astral_three_runs'),0);

 const a=await ticket(),b=await ticket();
 assert.notEqual(a,b);
 assert(!JSON.stringify(db.prepare('SELECT * FROM astral_three_runs').all()).includes(a));
 const first=run(a);
 assert.deepEqual(await response(keep(a)),{ok:true});
 await response(post({action:'keep',token:a,extra:true}),400,'body');
 await response(post({action:'keep',token:123}),400,'token');
 for(const [field,values] of Object.entries({
  initials:['abc','DD','MEIS','ÅBC','🔥Z','1\'2',123,['963'],null],
  token:['bad',null,[a]],score:[-1,1.5,'1234',null,1550001],
  orbit:[0,-1,'1',1.5,1e17],seconds:[-1,1e17,5.1,'5']
 }))for(const value of values)await response(post({...first,[field]:value}),400,field);
 await response(post(run(crypto.randomUUID())),410,'expired');
 await response(post(first),409,'early');
 tick(5);
 const receipt={rank:1,best:10000,improved:true};
 for(const r of await Promise.all(Array.from({length:10},()=>response(post(first)))))assert.deepEqual(r,receipt);
 await response(keep(a),409,'used');
 const rowA={initials:'963',score:10000,orbit:1};
 assert.deepEqual(await board('today'),[rowA]);
 tick(1);
 const rowB={initials:'MEI',score:11000,orbit:3};
 assert.deepEqual(await response(post(run(b,'MEI',11000,3))),{rank:1,best:11000,improved:true});
 assert.deepEqual(await board(),[rowB,rowA]);
 assert.deepEqual(await response(post(first)),receipt);
 for(const other of [run(a,'GOD'),run(a,'963',15000),{...first,orbit:2},{...first,seconds:6}])
  await response(post(other),409,'used');

 const [c,d,e]=await Promise.all([ticket(),ticket(),ticket()]);
 tick(5);
 assert.deepEqual(await response(post(run(c,'963',10000,2))),{rank:2,best:10000,improved:false});
 assert.deepEqual(await response(post(run(d,'AAA',10000,2))),{rank:3,best:10000,improved:true});
 assert.deepEqual(await response(post(run(e,'000',10000,2))),{rank:3,best:10000,improved:true});
 assert.deepEqual((await board()).map(x=>x.initials),['MEI','963','000','AAA']);
 assert.deepEqual((await board())[1],rowA);
 const [f,g]=await Promise.all([ticket(),ticket()]);
 tick(5);
 await Promise.all([response(post(run(f,'963',14000,2))),response(post(run(g,'963',13000,1)))]);
 assert.deepEqual((await board())[0],{initials:'963',score:14000,orbit:2});
 const h=await ticket();
 tick(5);
 const race=await Promise.all([post(run(h,'ABC',8000)),post(run(h,'DEF',7000))]);
 assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
 assert.equal((await board()).length,5);

 // Even when the board displays only ten rows, return a player's true all-time rank.
 const extras=await Promise.all(Array.from({length:8},ticket));
 tick(5);
 for(const [i,token] of extras.entries())
  assert.deepEqual(await response(post(run(token,'XY'+i,900-i))),{rank:i+6,best:900-i,improved:true});
 assert.equal((await board()).length,10);
 assert.equal((await board()).at(-1).initials,'XY4');
 assert.deepEqual(await board(),await board('today'));

 // Losing a transaction halfway through cannot consume its ticket.
 const fail=run(await ticket(),'WIN',1550000,3);
 tick(5);
 db.exec(`CREATE TEMP TRIGGER fail_daily BEFORE INSERT ON astral_three_best
  WHEN NEW.period<>'all' BEGIN SELECT RAISE(ABORT,'fixture'); END`);
 await response(post(fail),503,'offline');
 assert.equal(scalar("SELECT COUNT(*) FROM astral_three_best WHERE initials='WIN'"),0);
 db.exec('DROP TRIGGER fail_daily');
 assert.deepEqual(await response(post(fail)),{rank:1,best:1550000,improved:true});
 const stale=await ticket();
 tick(86400);
 await response(keep(stale),410,'expired');
 await response(post(run(stale)),410,'expired');
 await response(post(first),410,'expired');

 // Reset the daily board at Eastern midnight. Retrying yesterday's receipt never
 // awards a daily score. A new run can win today without beating a personal best.
 clock=Date.parse('2026-10-16T03:59:54Z');
 const prev=run(await ticket(),'963',15000,2),next=run(await ticket(),'963',8000);
 tick(5);
 const prevReceipt=await response(post(prev));
 assert.equal((await response(get('today'))).day,'2026-10-15');
 tick(1);
 assert.deepEqual(await response(get('today')),{rows:[],day:'2026-10-16'});
 assert.deepEqual(await response(post(prev)),prevReceipt);
 assert.deepEqual(await board('today'),[]);
 assert.deepEqual(await response(post(next)),{rank:2,best:15000,improved:false});
 assert.deepEqual(await board('today'),[{initials:'963',score:8000,orbit:1}]);
 const long=run(await ticket(),'MAX',45300000,5,181);
 assert.equal(scalar("SELECT COUNT(*) FROM astral_three_best WHERE period='2026-10-15'"),0);
 tick(178.9);
 await response(post(long),409,'early');
 tick(0.1);
 assert.deepEqual(await response(post(long)),{rank:1,best:45300000,improved:true});
 db.exec('PRAGMA query_only=ON');
 assert.deepEqual((await board())[0],{initials:'MAX',score:45300000,orbit:5});
 db.exec('PRAGMA query_only=OFF');

 // Neither a sub-five-second finish nor a multi-day game has a timer limit.
 const short=run(await ticket(),'MEI',0,1,0);
 assert.equal((await response(post(short))).improved,false);
 const marathon=run(await ticket(),'963',50000000,61,180000);
 for(let i=0;i<5;i++){
  tick(36000);
  assert.deepEqual(await response(keep(marathon.token)),{ok:true});
  await ticket(); // Run idle-ticket cleanup without losing this game.
 }
 const winner={rank:1,best:50000000,improved:true};
 assert.deepEqual(await response(post(marathon)),winner);
 tick(86399);
 assert.deepEqual(await response(post(marathon)),winner);
 await response(keep(marathon.token),409,'used');
 tick(1);
 await response(post(marathon),410,'expired');
 assert.deepEqual((await board())[0],{initials:'963',score:50000000,orbit:61});
 assert.deepEqual(await board('classic'),classic);
 clock=Date.parse('2026-12-31T04:59:59Z');
 assert.equal((await response(get())).day,'2026-12-30');
 tick(1);
 assert.equal((await response(get())).day,'2026-12-31');
 const burst=await Promise.all(Array.from({length:125},()=>post(start)));
 assert.equal(burst.filter(r=>r.status===200).length,120);
 for(const r of burst.filter(r=>r.status!==200))await response(r,429,'busy');
 assert.equal(scalar('SELECT COUNT(*) FROM astral_three_runs'),120);
 tick(60);await ticket();
 tick(86400);await ticket();
 assert.equal(scalar('SELECT COUNT(*) FROM astral_three_runs'),1);
 assert.equal(scalar('SELECT COUNT(*) FROM astral_three_best'),15);
 assert.deepEqual(await board('classic'),classic);
 assert.equal(scalar('SELECT COUNT(*) FROM astral_best'),3);
 assert.equal(scalar('SELECT COUNT(*) FROM astral_runs'),1);
 assert.equal(calls,0);
 console.log('PASS · '+checked+' responses plus 120 simultaneous starts. Classic migration, three-puck ranks, 50-hour play, stable retries, heartbeat expiry, rolling limits, NY midnight, rollback and isolated storage. In-memory only.');
}finally{
 db.close();Date.now=now;globalThis.fetch=network;
}
