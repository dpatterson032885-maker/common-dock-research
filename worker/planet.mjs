// Planet Trillion. Every count comes from successful compare-and-advance
// operations. No public request accepts an amount or edits existing depths.

// Profile operations use the existing anonymous miner key. A linked browser gets
// a different revocable key. Neither key nor a pairing code ever goes in a URL.
async function planetDigest(scope,value){
 const d=await crypto.subtle.digest('SHA-256',bytes(scope+'/'+value))
 return Array.from(new Uint8Array(d),v=>v.toString(16).padStart(2,'0')).join('')
}
const planetPrivateFields=`p.uid,p.name,p.team,p.rev,p.flags,p.home,m.total,m.dx,m.dy,
 (SELECT COUNT(*) FROM planet_devices d WHERE d.uid=p.uid) AS devices,
 p.expires`
function planetIdentity(row){
 if(!row)return null
 return {tag:row.uid.slice(0,12),name:row.name,team:row.team,rev:row.rev,
  total:row.total||0,flags:JSON.parse(row.flags),home:JSON.parse(row.home),
  last:row.dx==null?null:{x:row.dx,y:row.dy},devices:row.devices,expires:row.expires}
}
async function planetProfile(DB,b,root,token,name,team,point,bad){
 const {action,linked}=b, now=Date.now(),batch=[]
 const stmt=(sql,...args)=>batch.push(DB.prepare(sql).bind(...args))-1
 // Authorization is checked in the same transaction as every protected write.
 const lookup=linked?'(SELECT uid FROM planet_devices WHERE token=?1)':'?1'
 let secret=linked?token:root, target=lookup, op, code, device
 if(action==='redeem'){
  if(linked||typeof b.code!=='string'||!/^[A-Z0-9]{16}$/.test(b.code))return bad('code')
  const proof=await planetDigest('planet-link-v1',b.code)
  device=crypto.randomUUID()
  secret=await planetDigest('planet-device-v1',device)
  target='(SELECT uid FROM planet_devices WHERE token=?1)'
  // D1 batches are atomic. Only the first claimant can insert a device.
  op=stmt(`INSERT INTO planet_devices(token,uid,added)
    SELECT ?1,p.uid,?2 FROM planet_profiles p WHERE proof=?3 AND expires>?2
    AND (SELECT COUNT(*) FROM planet_devices d WHERE d.uid=p.uid)<12
    RETURNING added`,secret,now,proof)
  stmt(`UPDATE planet_profiles SET proof=NULL,expires=0 WHERE uid=${target} AND proof=?2`,secret,proof)
 }else if(action==='issue'||action==='update'){
  if(!Array.isArray(b.flags)||b.flags.length>64||b.flags.some(f=>!f||!point(f.x,f.y)||
    typeof f.title!=='string'||!f.title.trim()||f.title.length>24||/[\p{Cc}\p{Cs}]/u.test(f.title)))return bad('flags')
  const flags=JSON.stringify(b.flags.map(({title,x,y})=>({title,x,y})))
  if(action==='issue'){
   if(b.home!=null&&!point(b.home.x,b.home.y))return bad('home')
   const home=b.home?JSON.stringify({x:b.home.x,y:b.home.y}):null
   // 80 independent random bits, grouped by the UI for typing.
   const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
   code=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>alphabet[n&31]).join('')
   const proof=await planetDigest('planet-link-v1',code)
   op=stmt(`INSERT INTO planet_profiles(uid,name,team,flags,home,created,proof,expires)
      SELECT ${lookup},?2,?3,?4,?5,?6,?7,?8
      WHERE ${lookup} IS NOT NULL
      AND (EXISTS(SELECT 1 FROM planet_profiles WHERE uid=${lookup}) OR
       (SELECT COUNT(*) FROM planet_profiles WHERE created>?6-60000)<180)
      AND (SELECT COUNT(*) FROM planet_devices WHERE uid=${lookup})<12
      ON CONFLICT(uid) DO UPDATE SET proof=excluded.proof,expires=excluded.expires
      RETURNING rev`,secret,name,team,flags,home,now,proof,now+300000)
  }else{
   if(!Number.isSafeInteger(b.rev)||b.rev<1)return bad('revision')
   op=stmt(`UPDATE planet_profiles SET name=?2,team=?3,flags=?4,rev=rev+1
     WHERE uid=${lookup} AND rev=?5 RETURNING rev`,secret,name,team,flags,b.rev)
   stmt(`UPDATE planet_miners SET name=?2,team=?3 WHERE uid=${lookup} AND EXISTS
    (SELECT 1 FROM planet_profiles WHERE uid=${lookup} AND name=?2 AND team=?3 AND rev=?4)`,secret,name,team,b.rev+1)
  }
 }else if(action==='cancel'||action==='revoke'){
  if(action==='revoke'&&linked)return bad('owner',403)
  stmt(`UPDATE planet_profiles SET proof=NULL,expires=0 WHERE uid=${lookup}`,secret)
  if(action==='revoke')stmt('DELETE FROM planet_devices WHERE uid=?1',root)
 }else if(action==='unlink'){
  if(!linked)return bad('owner',403)
  stmt(`UPDATE planet_profiles SET proof=NULL,expires=0 WHERE uid=${lookup}`,secret)
  stmt('DELETE FROM planet_devices WHERE token=?1',secret)
  await DB.batch(batch)
  return out({ok:true})
 }
 const view=stmt(`SELECT ${planetPrivateFields} FROM planet_profiles p
   LEFT JOIN planet_miners m ON m.uid=p.uid WHERE p.uid=${target}`,secret)
 const rows=await DB.batch(batch)
 const me=planetIdentity(rows[view].results[0])
 if(action==='redeem'&&(!me||!rows[op].results.length))return bad('code')
 if(linked&&!me)return bad('device',403)
 if(action==='issue'&&!rows[op].results.length)return bad(me?'limit':'rate',429)
 if(action==='update'&&!rows[op].results.length)return bad('conflict',409)
 return out({me,now,...(code?{code,expires:me.expires}:{}),...(device?{device}:{})})
}

async function pixelPlanet(req,env){
 const {searchParams:q,origin}=new URL(req.url)
 const post=req.method==='POST'
 const bad=(error,status=400)=>out({error},status)
 if(!post&&req.method!=='GET')return bad('method',405)
 if(!env.DB)return bad('offline',503)
 const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v)
 const index=(v,end)=>Number.isInteger(v)&&v>=0&&v<end
 const point=(x,y)=>index(x,2000)&&index(y,1000)
 const slot=(x,y)=>(Math.floor(y/40)*50+Math.floor(x/40))*1600+(y%40)*40+x%40
 const key=v=>typeof v==='string'?v.trim().replace(/ +/g,' '):''
 let body={},blocks=[],map=false,uid='',team='',name='',message='',deviceKey='',shared=null
 if(post){
  if(req.headers.get('Origin')!==origin||req.headers.get('X-Archive')!=='963')return bad('origin',403)
  if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return bad('content',415)
  const limit=req.headers.get('X-Planet-Profile')==='1'?16384:6400
  if(Number(req.headers.get('content-length'))>limit)return bad('size',413)
  try{body=await read(req,limit)}catch{return bad('body')}
  if(!body||typeof body!=='object'||Array.isArray(body))return bad('body')
  const {id,x,y,action}=body
  const privateOp=['profile','issue','update','redeem','cancel','revoke','unlink'].includes(action)
  if(body.linked!==undefined&&typeof body.linked!=='boolean')return bad('device',403)
  if(!privateOp&&!['sync','mine','chat','delete'].includes(action))return bad('action')
  if(!uuid(id))return bad('id')
  if(!point(x,y))return bad('position')
  name=key(body.name)
  if(!/^[A-Za-z0-9_ -]{1,16}$/.test(name)||!/[A-Za-z0-9]/.test(name))return bad('name')
  if(body.team!==undefined){
   if(typeof body.team!=='string'||!/^[A-Za-z0-9_ -]*$/.test(body.team))return bad('team')
   team=key(body.team).toUpperCase()
   if(team&&(team.length>20||!/[A-Z0-9]/.test(team)||['EVERYONE','TEAM EVERYONE','SOLO'].includes(team)))return bad('team')
  }
  if(action==='mine'){
   const seq=new Map()
   if(!Array.isArray(body.taps)||!index(body.taps.length-1,12))return bad('taps')
   for(const t of body.taps){
    if(!Array.isArray(t)||t.length!==3||!point(t[0],t[1])||!index(t[2],500000))return bad('taps')
    const s=slot(t[0],t[1])
    if(seq.has(s)&&seq.get(s)!==t[2])return bad('taps')
    seq.set(s,t[2]+1)
   }
  }
  if(action==='chat'){
   if(!uuid(body.nonce))return bad('nonce')
   if(typeof body.text!=='string'||/[<>\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(body.text))return bad('text')
   message=body.text.trim()
   if(/\b[2-9A-HJ-NP-Z]{4}(?:-[2-9A-HJ-NP-Z]{4}){3}\b/i.test(message)||
      /\b[2-9A-HJ-NP-Z]{16}\b/.test(message))return bad('private')
   if(!message||Array.from(message).length>180)return bad('text')
  }
  if(action==='delete'&&(!Number.isSafeInteger(body.mid)||body.mid<=0))return bad('mid')
  if(body.blocks!==undefined)blocks=body.blocks
  if(body.map!==undefined&&typeof body.map!=='boolean')return bad('map')
  map=!!body.map
  try{
   if(body.linked)deviceKey=await planetDigest('planet-device-v1',id)
   else uid=(await planetDigest('planet-v1',id)).slice(0,32)
   if(privateOp)return await planetProfile(env.DB,body,uid,deviceKey,name,team,point,bad)
   const target=deviceKey?'(SELECT uid FROM planet_devices WHERE token=?1)':'?1'
   shared=await env.DB.prepare('SELECT uid,name,team,rev FROM planet_profiles WHERE uid='+target).bind(deviceKey||uid).first()
   if(deviceKey&&!shared)return bad('device',403)
   if(shared){uid=shared.uid;name=shared.name;team=shared.team}
  }catch{return bad('offline',503)}
 }else{
  if([...q.keys()].some(k=>k!=='blocks'&&k!=='map')||q.getAll('blocks').length>1||q.getAll('map').length>1)return bad('query')
  if(q.has('map')&&!['1','0'].includes(q.get('map')))return bad('map')
  map=q.get('map')==='1'
  if(q.has('blocks')&&q.get('blocks')!==''){
   if(!/^\d{1,4}(?:,\d{1,4}){0,8}$/.test(q.get('blocks')))return bad('blocks')
   blocks=q.get('blocks').split(',').map(Number)
  }
 }
 if(!Array.isArray(blocks)||blocks.length>9||blocks.some(b=>!index(b,1250)))return bad('blocks')
 blocks=[...new Set(blocks)]
 const now=Date.now(),recent=now-90000,{action,x,y,taps,nonce,mid}=body
 const mining=action==='mine',chat=action==='chat'
 const sql=[],ix={}
 const add=(k,query,...args)=>{
  const p=env.DB.prepare(query)
  ix[k]=sql.length
  sql.push(args.length?p.bind(...args):p)
 }
 const ticket=post?crypto.randomUUID():''
 try{
  if(post){
   // A bounded allowance for new devices and groups, without network identifiers.
   // "ready" is the next available millisecond at 16 taps/s with two seconds
   // of burst room. A rejected batch never receives this request's ticket.
   const cost=mining?Math.ceil(taps.length*62.5):0
   if(!mining)add('idle',`DELETE FROM planet_miners WHERE uid IN (
    SELECT uid FROM planet_miners WHERE total=0 AND seen<?1 ORDER BY seen LIMIT 32)`,now-86400000)
   const allowTeam=mining&&team?` AND (EXISTS(SELECT 1 FROM planet_teams WHERE team=?3)
    OR (SELECT COUNT(*) FROM planet_teams WHERE founded>?6-60000)<180)`:''
   const allowChat=chat?` AND (EXISTS(SELECT 1 FROM planet_messages WHERE uid=?1 AND nonce=?10)
    OR ((SELECT COUNT(*) FROM planet_messages WHERE at>?6-10000)<42 AND
     NOT EXISTS(SELECT 1 FROM planet_miners WHERE uid=?1 AND posted>?6-1500)))`:''
   // Recheck device membership and the profile revision inside the write
   // transaction. A rename or revocation between lookup and batch fails closed.
   const params=chat?[nonce]:[]
   const param=v=>'?'+(9+params.push(v))
   const access=(deviceKey?' AND EXISTS(SELECT 1 FROM planet_devices WHERE uid=?1 AND token='+param(deviceKey)+')':'')+
    (shared?' AND EXISTS(SELECT 1 FROM planet_profiles WHERE uid=?1 AND rev='+param(shared.rev)+')':
      ' AND NOT EXISTS(SELECT 1 FROM planet_profiles WHERE uid=?1)')
   add('gate',`INSERT INTO planet_miners(uid,name,team,x,y,joined,seen,ready,ticket,posted)
    SELECT ?1,?2,?3,?4,?5,?6,?6,?6+?7,?8,?9
    WHERE (EXISTS(SELECT 1 FROM planet_miners WHERE uid=?1) OR
     (SELECT COUNT(*) FROM planet_miners WHERE joined>?6-60000)<360)
     ${allowTeam} ${allowChat} ${access}
    ON CONFLICT(uid) DO UPDATE SET
     name=excluded.name,team=excluded.team,x=excluded.x,y=excluded.y,
     seen=MAX(planet_miners.seen,?6),ticket=excluded.ticket,
     ready=MAX(planet_miners.ready,?6)+?7,posted=MAX(planet_miners.posted,?9)
    WHERE ?7=0 OR MAX(planet_miners.ready,?6)+?7<=?6+2000
    RETURNING total`,uid,name,team,x,y,now,cost,ticket,chat?now:0,...params)
  }
  if(mining){
   // The ordered taps on one stack must be consecutive. If another player
   // has already taken its first pixels, only the still exposed suffix wins.
   // All statements use the same pre-write depths within one D1 transaction.
   const first=new Map(),bind=[uid,ticket]
   const values=taps.map(([a,b,depth],j)=>{
    const sid=slot(a,b)
    if(!first.has(sid))first.set(sid,depth)
    const n=bind.length
    bind.push(sid,first.get(sid),depth,a,b)
    return '('+j+',?'+(n+1)+',?'+(n+2)+',?'+(n+3)+',?'+(n+4)+',?'+(n+5)+')'
   })
   const cte=`WITH wanted(pos,sid,base,d,px,py) AS (VALUES ${values.join(',')}),
    hits AS (
     SELECT w.* FROM wanted w LEFT JOIN planet_cells c ON c.sid=w.sid
     WHERE COALESCE(c.depth,0) BETWEEN w.base AND w.d
     AND EXISTS(SELECT 1 FROM planet_miners WHERE uid=?1 AND ticket=?2)
    ) `
   // Use "WHERE 1" or a GROUP BY between SELECT and ON CONFLICT for
   // SQLite's INSERT...SELECT parser. Always update cells last.
   add('accepted',cte+'SELECT pos FROM hits',...bind)
   add('counts',cte+`INSERT INTO planet_counts(bid,n)
    SELECT CAST(sid AS INTEGER)/1600,COUNT(*) FROM hits GROUP BY CAST(sid AS INTEGER)/1600
    UNION ALL SELECT -1,COUNT(*) FROM hits HAVING COUNT(*)>0
    ON CONFLICT(bid) DO UPDATE SET n=planet_counts.n+excluded.n`,...bind)
   const time='?'+(bind.length+1)
   if(team)add('team',cte+`INSERT INTO planet_teams(team,x,y,n,founded)
    SELECT ?${bind.length+2},px,py,(SELECT COUNT(*) FROM hits),${time}
    FROM hits WHERE 1 ORDER BY pos LIMIT 1
    ON CONFLICT(team) DO UPDATE SET n=planet_teams.n+excluded.n`,...bind,now,team)
   if(shared)add('firstHome',cte+`UPDATE planet_profiles SET home=(
    SELECT json_object('x',px,'y',py) FROM hits ORDER BY pos LIMIT 1)
    WHERE uid=?1 AND home IS NULL AND EXISTS(SELECT 1 FROM hits)`,...bind)
   add('credit',cte+`UPDATE planet_miners SET total=total+(SELECT COUNT(*) FROM hits),
    dx=(SELECT px FROM hits ORDER BY pos DESC LIMIT 1),
    dy=(SELECT py FROM hits ORDER BY pos DESC LIMIT 1),dig=MAX(dig,${time})
    WHERE uid=?1 AND ticket=?2 AND EXISTS(SELECT 1 FROM hits)
    RETURNING total`,...bind,now)
   add('cells',cte+`INSERT INTO planet_cells(sid,depth)
    SELECT sid,MAX(d)+1 FROM hits GROUP BY sid
    ON CONFLICT(sid) DO UPDATE SET depth=excluded.depth`,...bind)
   const slots=[...first.keys()]
   add('depths','SELECT sid,depth FROM planet_cells WHERE sid IN ('+slots.map((_,i)=>'?'+(i+1)).join(',')+')',...slots)
  }else if(chat){
   add('chat',`INSERT INTO planet_messages(uid,name,team,x,y,text,at,nonce)
    SELECT uid,name,team,x,y,?3,?4,?5 FROM planet_miners WHERE uid=?1 AND ticket=?2
    ON CONFLICT(uid,nonce) DO NOTHING`,uid,ticket,message,now,nonce)
   add('prune',`DELETE FROM planet_messages WHERE mid IN (
    SELECT mid FROM planet_messages ORDER BY mid DESC LIMIT -1 OFFSET 50)`)
  }else if(action==='delete'){
   add('del',`DELETE FROM planet_messages WHERE uid=?1 AND mid=?2
    AND EXISTS(SELECT 1 FROM planet_miners WHERE uid=?1 AND ticket=?3) RETURNING mid`,uid,mid,ticket)
  }
  if(shared)add('shared',`SELECT ${planetPrivateFields} FROM planet_profiles p
   JOIN planet_miners m ON m.uid=p.uid WHERE p.uid=?1 AND m.ticket=?2`,uid,ticket)
  add('total','SELECT n FROM planet_counts WHERE bid=-1')
  if(!mining){
   add('online','SELECT COUNT(*) AS n FROM planet_miners WHERE seen>=?1',recent)
   const here='SELECT * FROM planet_miners WHERE seen>=?1 ORDER BY seen DESC, rowid DESC LIMIT 40'
   add('crew',`SELECT substr(m.uid,1,12) AS tag,m.name,m.team,m.x,m.y,m.total,m.seen,m.dig,m.dx,m.dy,COALESCE(c.depth,0) AS depth
    FROM (${here}) m LEFT JOIN planet_cells c
    ON c.sid=(m.y/40*50+m.x/40)*1600+(m.y%40)*40+m.x%40
    ORDER BY m.seen DESC`,recent)
   add('teams',`WITH live AS (${here}),
    leaders AS (SELECT team FROM planet_teams ORDER BY n DESC,team LIMIT 24)
    SELECT team,x,y,n FROM planet_teams WHERE team IN
     (SELECT team FROM leaders UNION SELECT team FROM live UNION SELECT ?2) ORDER BY n DESC,team`,recent,team)
   add('messages',`SELECT mid,substr(uid,1,12) AS tag,name,team,x,y,text,at FROM planet_messages ORDER BY mid`)
   if(map)add('map','SELECT bid,n FROM planet_counts WHERE bid>=0 ORDER BY bid')
   if(blocks.length)add('blocks','SELECT sid,depth FROM planet_cells WHERE '+blocks.map((_,i)=>'(sid BETWEEN ?'+(2*i+1)+' AND ?'+(2*i+2)+')').join(' OR '),...blocks.flatMap(b=>[b*1600,b*1600+1599]))
  }
  const rows=await env.DB.batch(sql),list=k=>rows[ix[k]]?.results||[]
  if(post&&!list('gate').length)return bad('rate',429)
  if(action==='delete'&&!list('del').length)return bad('missing',404)
  const mined=list('total')[0]?.n||0
  const me=shared?planetIdentity(list('shared')[0]):post?{tag:uid.slice(0,12),team,total:(list('credit')[0]||list('gate')[0]).total}:null
  const data={now,mined,remaining:1000000000000-mined,me}
  if(mining){
   const wins=new Set(list('accepted').map(t=>t.pos)),depths=new Map(list('depths').map(t=>[t.sid,t.depth]))
   data.taps=taps.map(([a,b],j)=>[a,b,depths.get(slot(a,b))||0,wins.has(j)?1:0])
  }else{
   data.online=list('online')[0].n
   data.crew=list('crew');data.messages=list('messages');data.teams=list('teams')
   data.blocks=Object.fromEntries(blocks.map(k=>[k,[]]))
   for(const {sid,depth} of list('blocks')){
    const id=Math.floor(sid/1600),cell=sid%1600
    data.blocks[id].push([id%50*40+cell%40,Math.floor(id/50)*40+Math.floor(cell/40),depth])
   }
   if(map)data.map=list('map').map(r=>[r.bid,r.n])
  }
  return out(data)
 }catch{return bad('offline',503)}
}
