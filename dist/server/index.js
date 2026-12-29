'use strict';
const Way=(()=>{
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t;
 const seed=n=>()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
 const models=[
  {name:"Rosso V12",type:"All-rounder",mph:163,accel:12.7,grip:1.03,color:"#ff556a",bars:[8,8,8],desc:"Quick off the line. Steady in the bends."},
  {name:"Kite RS",type:"Corner specialist",mph:159,accel:14.9,grip:1.2,color:"#62edff",bars:[6,10,10],desc:"Light steering and tenacious grip on ice."},
  {name:"Brass GT",type:"Speed king",mph:171,accel:11.6,grip:.91,color:"#ffcb42",bars:[10,7,6],desc:"A heavy V8 with a huge top end."}
 ]
 const rivals=['Vega','Juno','Sol','Lark','Ace','Echo','Nova','You']
 const points=[12,9,7,5,4,3,2,1]
 // Each road has its own curvature plan, hill frequencies, sector names and surface.
 const rows=[
 ['Sunset Key',0,4.2,'Golden hour','Palm Beach|Marina Mile|West Pier','5565475567365643756465',.45,'palm palm lamp palm','e67585 526178 ffe5a6 ff5561',1,'coast','Ride the seafront past the palms. Watch for cyan boost strips.'],
 ['Sunwheel Downs',12,4.8,'Midday','Seed Market|Turbine Fields|Mill Hollow','5543755674357462856637445',.83,'sunflower windmill pine sunflower','90bd48 656776 fff4d6 f26f4d',1,'hills','Crest the green hills and cut through the wind farms.'],
 ['Red Rock Dash',2,5.2,'High noon','Sunstroke|Needle Pass|Dry Wells','55746635428557562375842655',.87,'cactus rock mesa cactus','ec9856 705d61 fff0bb ff7934',.965,'dust','Desert straights give way to tight mesa switchbacks.'],
 ['Petal Express',3,4.9,'Spring dawn','Lantern Road|Blossom Bend|Shrine Gate','5467237573456835357265473645',.68,'sakura bamboo lamp sakura','c385a4 554f6a fff5da f5578a',1,'petal','Follow a river of petals under the cherry trees.'],
 ['High Divide',1,5.6,'Daylight','Timberline|Cloudbreak|Summit Pass','55627437352583727624372836545',1.28,'pine rock pine snowpine','588b6b 4d596a ffedcd fd6057',.98,'alpine','Climb through the pines. Ease off before the high passes.'],
 ['Aurora Iceway',6,5.1,'Black ice','Blue Glacier|Mirror Strait|North Station','5546755376445756463756428655',.46,'snowpine rock crystal snowpine','9ccccf 647ea0 ddffff 43d4fb',.68,'snow','Cold tires take longer to bite. Start steering early on the ice.'],
 ['Neon Narrows',4,5.5,'Midnight rain','After Hours|Electric Row|Pulse Tower','555682573264558362574657284655',.41,'building lamp building lamp','352753 302747 7ff9ff ff349e',.9,'rain','Wet asphalt, electric pink towers and fast expressway traffic.'],
 ['Signal 51',5,5.8,'Meteor shower','Radio Peak|The Array|Visitor Center','555376524657725583546282755345',.64,'cactus alien lamp mesa','42345d 363651 c5fcf6 aaff66',1,'alien','Chase the meteor shower. A flying saucer is following the race.'],
 ['Prism Fault',7,5.7,'Glowstone','Blue Fault|Geode Gorge|Amethyst Gate','5542738275624673536825457372855',.94,'crystal rock crystal crystal','604790 3f3766 dbfbff d546ff',.95,'gem','Take the bends between towers of glowing quartz.'],
 ['Lantern Wilds',9,5.4,'Firefly season','Moss Garden|Spore Hollow|Ghost Orchard','5562374627835567327372816542755',.88,'shroom bamboo shroom crystal','164652 26334f 6cffe4 ab65ff',.99,'wild','Catch the light trails beyond a forest of giant mushrooms.'],
 ['Deep Current',8,6.0,'Ocean floor','Pearl Shelf|Whale Song|Blue Trench','55478273572663558352646372945365',.77,'coral crystal coral rock','148799 215273 ddfdfc 4ebeff',.915,'sea','Dive beneath the waves on a glass causeway.'],
 ['Ember Ridge',10,5.9,'Eruption','Cinder Flats|Magma Fall|Caldera','557253861736457246823758384572635',1.05,'rock lava lava mesa','692d36 453743 ffb755 ff4e19',.945,'fire','Dodge traffic as the volcano rains sparks over the ridge.'],
 ['Sky Harbor',11,6.3,'Liftoff','The Acropolis|Launch Bay|Escape Ramp','55487256537428353657268436455725355',1.24,'ruin ruin lamp rocket','eed9bc 606384 fffde1 ffb34d',1,'sky','Race through floating ruins to the launch pads at the edge of the sky.'],
 ['Event Horizon',14,7.0,'Deep space','Orbital Road|Saturn Run|Last Light','5558273564738295264357524836718275655',.98,'crystal rocket rock lamp','201639 292342 f3edff f956b7',.98,'orbit','Fly past the rings and cross the last line at the heart of a galaxy.']
 ]
 const roads=rows.map(([name,art,km,sky,zones,plan,hills,props,colors,grip,fx,info],i)=>{
  const [ground,road,line,edge]=colors.split(' ').map(h=>'#'+h)
  return {i,name,art,length:Math.round(km*1000),sky,zones:zones.split('|'),plan,hills,props:props.split(' '),ground,road,line,edge,grip,fx,info,night:i>=5&&i!==12}
 })
 const step=3,half=6.65;
 function build(course){
  const c=roads[course],r=seed(963+201*course),L=c.length,seg=[],pads=[],arches=[],signs=[]
  const zone=[0,Math.round(L*.34/step)*step,Math.round(L*.68/step)*step,L];
  const events=[...zone.slice(1,3),L]
  const bends=c.plan.length
  const rates=[0,0,0].map((_,i)=>[720,425,272][i]*(.84+.33*r())),phases=rates.map(()=>r()*6)
  function shape(m){
   const pos=clamp(m/L*bends,0,bends-.0001),f=pos%1,b=(+c.plan[Math.floor(pos)]-5)/4
   const ease=Math.sin(1.570796*clamp(Math.min(f,1-f)*3.9,0,1))
   return b*ease*ease
  }
  let angle=0
  for(let j=0;j<=Math.ceil((L+1050)/step);j++){
   const d=j*step,bend=shape(d)
   const h=c.hills*(Math.sin(d*6.283/rates[0]+phases[0])*7.5+Math.sin(d*6.283/rates[1]+phases[1])*3.8+Math.sin(d*6.283/rates[2]+phases[2])*1.35)
   angle+=bend*.00445*step
   const s={d,bend,h,angle,things:[]}
   seg.push(s)
   if(j>0)seg[j-1].slope=(h-seg[j-1].h)/step
   for(let side of [-1,1]){
    const skyport=course===12&&d>L*.51
    if((j+(side>0?5:0))%9===0&&r()>.08){
      let prop=c.props[Math.floor(r()*c.props.length)]
      if(course===0&&side<0&&r()<.77)continue
      if(course===1&&d<L*.32&&prop==='windmill')prop='sunflower'
      if(course===4&&d>L*.6&&prop==='pine')prop='snowpine'
      if(course===12)prop=skyport?(r()<.52?'rocket':'lamp'):'ruin'
      if(course===13&&d>L*.51&&prop==='rocket')prop='crystal'
      if(course===6&&j%2===0)prop='lamp'
      const far=['mesa','windmill','rocket','building'].includes(prop)
      const height=({palm:9,cactus:4,building:26,rocket:20,windmill:24,mesa:13,rock:2.6,lamp:7,sunflower:2.3,crystal:8,alien:3.7,ruin:10,coral:5})[prop]||7.2
      s.things.push({type:'prop',prop,x:side*(far?2.75+r()*1.5:1.52+r()*.92),k:Math.floor(r()*3),size:height*(.76+r()*.59)})
    }
    if((j+(side>0?2:0))%5===0 && Math.abs(bend)>.51 && side*bend<0)s.things.push({type:'turn',x:side*1.17,dir:-side})
   }
  }
  for(let i=0;i<bends;i++){
    const v=Number(c.plan[i])-5
    if(Math.abs(v)>=2) signs.push({d:L*i/bends,dir:Math.sign(v),force:Math.abs(v)})
  }
  function put(d,o){seg[Math.round(d/step)].things.push(o)}
  for(const [i,d] of events.entries()){put(d,{type:'gate',x:0,title:c.zones[i+1]||'FINISH',end:i===2})}
  for(let d=276;d<L-160;d+=305+Math.round(r()*180)){
   if(events.some(e=>Math.abs(e-d)<48))continue
   const x=[-.59,0,.59][Math.floor(r()*3)]
   const p={type:'pad',x,d:Math.round(d/step)*step,index:pads.length}
   put(d,p);pads.push(p)
  }
  for(let j=0;j<3;j++){
   const a=zone[j]+(zone[j+1]-zone[j])*.54
   put(a,{type:'sign',x:(j%2?1:-1)*1.55,label:c.zones[j],n:course+1})
  }
  return {c,seg,pads,signs,events,zone}
 }
 return {roads,models,rivals,points,step,half,build,seed,clamp,lerp}
})();
;
'use strict';
const Drive=(()=>{
 const {models,clamp,lerp,seed,step}=Way
 const approach=(a,b,dt)=>a+clamp(b-a,-dt,dt)
 function grid(road,car,mode,difficulty=1,notify=()=>{}){
  let {c}=road,rnd=seed((c.i+4)*301),traffic=[],pack=[]
  if(mode!=='trial'){
   for(let i=0;i<7;i++){
    // Shuffle the grid so the championship has a changing cast of leaders.
    let id=(i+3*c.i)%7
    pack.push({id,car:2+id%7,d:12+(6-i)*9,x:(i%3-1)*.61,speed:0,
     start:(i%3-1)*.61,cruise:(69-i*1.28+c.i*.38+4*rnd())*[.94,1.035,1.10][difficulty],
     seed:rnd()*100,cool:0,done:false,turn:0,lane:1,delta:0})
   }
   for(let d=172;d<c.length*.77;d+=128+rnd()*161){
    traffic.push({car:3+Math.floor(rnd()*6),d,x:(Math.floor(rnd()*3)-1)*.62,speed:23+16*rnd(),cool:0,turn:0,passed:false})
   }
  }
  return {road,car,mode,difficulty,notify,pack,traffic,vehicles:[...pack,...traffic],x:0,d:0,vx:0,speed:0,turn:0,time:0,
   tank:65,boost:false,strip:0,stun:0,bump:0,place:mode==="trial"?1:8,off:false,draft:0,peak:0,passed:0,close:0,boosts:0,sector:0,
   done:false,finish:0,record:[],splits:[],spark:0,slip:false,notice:'',noticeT:0,trail:0,brake:false}
 }
 function note(g,txt,ev='tick'){g.notice=txt;g.noticeT=1.28;g.notify(ev)}
 function update(g,u,t){
  const {road,pack,traffic}=g,{c,seg}=road,L=c.length
  if(g.done){g.finish+=t;return}
  const model=models[g.car],limit=model.mph*.44704,d0=g.d,speed=g.speed/limit
  const b=seg[Math.floor(d0/step)].bend
  const throttle=u.gas&&!u.brake
  g.time+=t;g.noticeT-=t;g.strip-=t;g.stun-=t;g.bump-=t;g.spark-=t
  g.off=Math.abs(g.x)>.995
  g.brake=u.brake
  const release=u.boost&&g.tank>(g.boost?.01:10)&&!g.off&&!u.brake&&g.stun<0
  if(release&&!g.boost)g.notify('boost')
  g.boost=release;g.tank=clamp(g.tank+t*(release?-27:g.off?0:1.15),0,100)
  const jet=(release||g.strip>0)&&!g.off&&!u.brake
  const acc=model.accel*(1-.56*clamp(speed,0,1)**2)
  const target=jet?limit+19:g.off?limit*.54:limit
  g.speed=clamp(approach(g.speed,u.brake?0:throttle||jet?target:0,t*(
   u.brake?27:g.off&&g.speed>target?22:jet?19:!throttle?6:g.speed>target?9:acc)),0,limit+20)
  const grip=model.grip*c.grip
  const steering=clamp(u.steer||0,-1,1)
  const k=clamp(g.speed/16,0,1)
  const push=b*1.39*(g.speed/73)**2/grip
  // The slide persists after the wheel is centered, especially on the glacier.
  const wish=(steering*(1.72+.23*(1-speed))*Math.sqrt(grip)-push)*k
  g.vx=lerp(g.vx,wish,1-Math.exp(-t*(c.fx==='snow'?4.8:10.5)*grip))
  g.turn=lerp(g.turn,(steering*.88+b*.21)*k,1-Math.exp(-t*10))
  g.slip=(Math.abs(g.vx)>1.48&&speed>.64||g.brake&&speed>.62||g.off)&&g.speed>8
  g.x+=g.vx*t
  if(Math.abs(g.x)>1.27){
   g.x=Math.sign(g.x)*1.26
   g.vx=-Math.sign(g.x)*.55
   if(g.stun<=0&&g.speed>16){g.stun=.82;g.bump=.18;g.speed*=.83;g.notify('bump')}
  }
  g.d+=t*g.speed;g.peak=Math.max(g.peak,g.speed)
  let drafting=false
  for(const a of g.vehicles){
   const prev=a.d
   if(a.id!=null){
    const corner=seg[Math.min(seg.length-1,Math.floor((prev+36)/step))].bend
    const prefer=Math.sin(a.seed+prev*.012)*.73
    let lane=Math.round(prefer/.62)*.62
    let coast=0
    for(const q of g.vehicles){
     if(q===a||q.d<=a.d||q.d>a.d+26)continue
     if(Math.abs(q.x-lane)<.37)lane=q.x>0?-.62:.62
     if(q.d-a.d<10&&Math.abs(q.x-a.x)<.32)coast=13
    }
    const base=a.cruise*(1-.18*Math.abs(corner)) + Math.sin(a.seed+g.time*.83)*2.9
    const boost=Math.sin(g.time*.44+a.seed)>.87?5:0
    const pace=base+boost-coast
    a.speed=approach(a.speed,pace,t*(a.speed>pace?14:10))
    a.turn=lerp(a.turn,clamp((lane-a.x)*3+corner*.22,-1,1),t*6)
    a.x=approach(a.x,lane,t*.42*clamp((prev-70)/65,0,1))
   }
   a.d+=t*a.speed;a.cool-=t
   if(a.d>=L&&a.id!=null&&!a.done){a.done=true;a.time=g.time-(a.d-L)/Math.max(a.speed,1)}
   const delta=a.d-g.d,dx=g.x-a.x
   if(delta>4&&delta<32&&Math.abs(dx)<.245&&g.speed>28)drafting=true
   if(Math.abs(delta)<3.9&&Math.abs(dx)<.292&&!a.done&&a.cool<=0&&g.stun<=0&&g.d<L){
    const side=Math.sign(dx)||1
    g.bump=.22;g.stun=.66;a.cool=1.22;g.vx=side*.84;g.x=clamp(a.x+side*.312,-1.26,1.26)
    if(delta>0)g.speed=Math.max(0,g.speed-Math.min(25,Math.max(7,(g.speed-a.speed)*.62)))
    else g.speed*=.98
    a.passed=true;g.notify('bump')
   }
   if(prev>d0&&delta<=0){
    g.passed++
    if(Math.abs(dx)<.47&&!a.passed&&a.cool<=0&&g.stun<=0){
     g.close++;g.tank=Math.min(100,g.tank+15);g.spark=.28;note(g,'Close pass   +15','zip')
    }
    a.passed=true
   }
  }
  g.draft=clamp(g.draft+t*(drafting?2:-3),0,1)
  if(g.draft>.45&&!release)g.tank=Math.min(100,g.tank+t*13)
  for(const p of road.pads)if(d0<p.d&&g.d>=p.d&&Math.abs(g.x-p.x)<.29){
   g.strip=1.19;g.tank=Math.min(100,g.tank+18);g.boosts++;note(g,'Boost strip   +18','boost')
  }
  if(g.d>=road.events[g.sector]){
   g.splits.push(g.time)
   if(++g.sector<3)note(g,c.zones[g.sector],'gate')
  }
  if(g.mode==='trial'&&g.record.length<=g.time*10&&g.record.length<9000)g.record.push([Math.round(Math.min(g.d,L)*10),Math.round(g.x*1000),Math.round(g.turn*9)])
  if(g.d>=L){
   g.time-=(g.d-L)/Math.max(g.speed,.001)
   g.done=true;g.splits[2]=g.time;g.d=L;g.notify('finish')
   if(g.mode==='trial')g.record.push([L*10,Math.round(g.x*1000),0])
  }
  g.place=1+pack.filter(v=>g.done?v.done&&v.time<g.time:v.d>g.d).length
 }
 function order(g){
  const arr=g.pack.map(a=>({id:a.id,time:a.done?a.time:g.time+(g.road.c.length-a.d)/a.cruise}))
  arr.push({id:7,time:g.time});return arr.sort((a,b)=>a.time-b.time)
 }
 return {grid,update,order}
})()
;
'use strict';
// Race inputs are sampled on fixed 60 Hz ticks. Both the server and player
// drive the time-trial simulation from these same quantized controls.
const Replay=(()=>{
 const bits='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
 function encode(u){
  return bits[(Math.round(Way.clamp(u.steer||0,-1,1)*2)+2)|(u.gas?8:0)|(u.brake?16:0)|(u.boost?32:0)]
 }
 function decode(ch){
  const n=bits.indexOf(ch)
  if(n<0||(n&7)>4)return null
  return {steer:((n&7)-2)*.5,gas:!!(n&8),brake:!!(n&16),boost:!!(n&32)}
 }
 function run(course,car,tape){
  if(typeof tape!=='string'||tape.length>18000||tape.length<Way.roads[course].length*.6)return null
  const g=Drive.grid(Way.build(course),car,'trial')
  for(let i=0;i<tape.length;i++){
   const u=decode(tape[i])
   if(!u||g.done)return null
   Drive.update(g,u,1/60)
  }
  return g.done&&Number.isFinite(g.time)?g:null
 }
 return {encode,decode,run}
})();
;
// A ghost is a sequence of player controls. The shared trial simulator supplies
// the finish time. This verifies a possible run, not whether a human drove it.
async function hyperGhost(req,env){
 const url=new URL(req.url),bad=field=>out({error:field},400)
 const offline=()=>out({error:'offline'},503)
 if(req.method!=='GET'&&req.method!=='POST')return out({error:'method'},405)
 if(!env.DB)return offline()
 const table='SELECT course,car,ms,initials,tape FROM hyperway_champions WHERE course=?1'
 if(req.method==='GET'){
  const q=url.searchParams,course=q.get('course')
  if(q.size&&(!/^(?:[0-9]|1[0-3])$/.test(course)||q.size!==1))return bad('course')
  try{
   if(course===null){
    const {results:records}=await env.DB.prepare(
     'SELECT course,car,ms,initials FROM hyperway_champions ORDER BY course').all()
    return out({records})
   }
   const row=await env.DB.prepare(table).bind(Number(course)).first()
   return out({best:row??null})
  }catch{return offline()}
 }
 if(req.headers.get('Origin')!==url.origin||req.headers.get('X-Archive')!=='963')
  return out({error:'origin'},403)
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))
  return out({error:'content'},415)
 // Read a bounded number of bytes even if the request omits its length.
 const limit=18432,tooLarge=()=>out({error:'size'},413)
 if(Number(req.headers.get('content-length'))>limit)return tooLarge()
 let body
 try{
  const reader=req.body?.getReader()
  if(!reader)return bad('body')
  const data=new Uint8Array(limit);let n=0
  for(;;){
   const {value,done}=await reader.read()
   if(done)break
   if(n+value.length>limit){await reader.cancel();return tooLarge()}
   data.set(value,n);n+=value.length
  }
  body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,n)))
 }catch{return bad('body')}
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==4)return bad('body')
 const {course,car,initials,tape}=body
 if(!Number.isInteger(course)||course<0||course>13)return bad('course')
 if(!Number.isInteger(car)||car<0||car>2)return bad('car')
 if(typeof initials!=='string'||!/^[A-Z0-9]{3}$/.test(initials))return bad('initials')
 if(typeof tape!=='string'||!/^[0-9A-Za-z_-]{1,18000}$/.test(tape))return bad('tape')
 const trial=Replay.run(course,car,tape)
 if(!trial)return bad('tape')
 const ms=Math.round(trial.time*1000)
 try{
  // D1 batches are transactional. The strict comparison keeps the earliest
  // equal time, and the read sees the champion from this exact transaction.
  const [,readback]=await env.DB.batch([
   env.DB.prepare(`INSERT INTO hyperway_champions(course,car,ms,initials,tape)
    VALUES(?1,?2,?3,?4,?5)
    ON CONFLICT(course) DO UPDATE SET
     car=excluded.car,ms=excluded.ms,initials=excluded.initials,tape=excluded.tape
    WHERE excluded.ms<hyperway_champions.ms`).bind(course,car,ms,initials,tape),
   env.DB.prepare(table).bind(course)
  ])
  const best=readback.results[0]
  // The same winning request gets the same acknowledgement on retry while
  // that run is still champion. Different inputs tied to the millisecond lose.
  const improved=best.ms===ms&&best.car===car&&best.initials===initials&&best.tape===tape
  return out({improved,best})
 }catch{return offline()}
}
;
const bytes = s => new TextEncoder().encode(s);
const out = (data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function read(req,limit=6400){
 const reader=req.body?.getReader(); if(!reader)return null;
 const data=new Uint8Array(limit);let n=0;
 for(;;){const {value,done}=await reader.read();if(done)break;
  if(n+value.length>data.length){await reader.cancel();return null}
  data.set(value,n);n+=value.length;
 }
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,n)));
}
const eastern=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
function calendarDay(now){
 const d=Object.fromEntries(eastern.formatToParts(now).map(p=>[p.type,p.value]));
 return d.year+'-'+d.month+'-'+d.day;
}
// Friendly arcade competition. The browser simulates the game, so the server can
// bound the result and prevent ticket reuse but cannot verify every collision.
async function astralScores(req,env){
 const url=new URL(req.url);
 if(req.method!=='GET'&&req.method!=='POST')return out({error:'method'},405);
 if(!env.DB)return out({error:'offline'},503);
 const statement=(sql,...params)=>env.DB.prepare(sql).bind(...params);
 try{
  if(req.method==='GET'){
   const period=url.searchParams.get('period')??'all';
   if(!['all','today','classic'].includes(period))return out({error:'period'},400);
   const day=calendarDay(Date.now());
   // Classic is read-only. Old tickets never enter the three-puck tables.
   const fields=period==='classic'?'NULL AS orbit FROM astral_best':'orbit FROM astral_three_best';
   const {results:rows}=await statement(`SELECT initials,score,${fields}
    WHERE period=?1 ORDER BY score DESC,achieved,initials LIMIT 10`,period==='today'?day:'all').all();
   return out({rows,day});
  }
  if(req.headers.get('Origin')!==url.origin||req.headers.get('X-Archive')!=='963')return out({error:'origin'},403);
  if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return out({error:'content'},415);
  if(Number(req.headers.get('content-length'))>512)return out({error:'size'},413);
  let body;
  try{body=await read(req)}catch{return out({error:'body'},400)}
  if(!body||typeof body!=='object'||Array.isArray(body))return out({error:'body'},400);
  const {action,initials,score,orbit,seconds}=body;
  const start=action==='start',keep=action==='keep';
  if(!start&&!keep&&action!=='submit')return out({error:'action'},400);
  if(start&&body.rules!=='three')return out({error:'rules'},400);
  if(Object.keys(body).length!==(start||keep?2:6))return out({error:'body'},400);
  const token=start?crypto.randomUUID():body.token;
  if(typeof token!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(token))
   return out({error:'token'},400);
  if(action==='submit'){
   if(typeof initials!=='string'||!/^[A-Z0-9]{3}$/.test(initials))return out({error:'initials'},400);
   if(!Number.isSafeInteger(seconds)||seconds<0)return out({error:'seconds'},400);
   if(!Number.isSafeInteger(score)||score<0||score>seconds*250000+300000)return out({error:'score'},400);
   if(!Number.isSafeInteger(orbit)||orbit<1)return out({error:'orbit'},400);
  }
  const ticket=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(token)))).map(n=>n.toString(16).padStart(2,'0')).join('');
  const now=Date.now(),day=calendarDay(now),expiry=now-86400000;
  if(start){
   // A site-wide rolling limit bounds temporary storage without tracking players.
   // Keep all-time entries and discard completed calendar days on the next start.
   const batch=await env.DB.batch([
    statement(`DELETE FROM astral_three_runs WHERE ticket IN (
     SELECT ticket FROM astral_three_runs WHERE touched<=?1 ORDER BY touched LIMIT 512)`,expiry),
    statement("DELETE FROM astral_three_best WHERE period<>'all' AND period<?1",day),
    statement(`INSERT INTO astral_three_runs(ticket,started,touched)
     SELECT ?1,?2,?2 WHERE (SELECT COUNT(*) FROM astral_three_runs WHERE started>?3)<120
      AND (SELECT COUNT(*) FROM astral_three_runs)<200000
     RETURNING started`,ticket,now,now-60000)
   ]);
   return batch[2].results.length?out({token}):out({error:'busy'},429);
  }

  // No gameplay deadline. Refresh unused tickets while playing or paused.
  // Coalesce repeated heartbeats and never resurrect a used or idle ticket.
  if(keep){
   const batch=await env.DB.batch([
    statement(`UPDATE astral_three_runs SET touched=?1
     WHERE ticket=?2 AND initials IS NULL AND touched>?3 AND touched<=?4`,
     now,ticket,expiry,now-300000),
    statement('SELECT initials FROM astral_three_runs WHERE ticket=?1 AND touched>?2',ticket,expiry)
   ]);
   const row=batch[1].results[0];
   if(!row)return out({error:'expired'},410);
   if(row.initials!==null)return out({error:'used'},409);
   return out({ok:true});
  }

  // One transaction claims an unused ticket, updates both boards and stores a
  // stable receipt. A retry can only read that receipt, even across midnight.
  const save=period=>statement(`INSERT INTO astral_three_best(period,initials,score,orbit,achieved)
   SELECT ?1,initials,score,orbit,?2 FROM astral_three_runs
   WHERE ticket=?3 AND initials IS NOT NULL AND rank IS NULL
   ON CONFLICT(period,initials) DO UPDATE SET
    score=excluded.score,orbit=excluded.orbit,achieved=excluded.achieved
   WHERE excluded.score>astral_three_best.score`,period,now,ticket);
  const batch=await env.DB.batch([
   statement(`UPDATE astral_three_runs SET initials=?1,score=?2,orbit=?3,seconds=?4,touched=?8,
    improved=?2>COALESCE((SELECT score FROM astral_three_best WHERE period='all' AND initials=?1),-1)
    WHERE ticket=?5 AND initials IS NULL AND touched>?6 AND started<=?7`,
    initials,score,orbit,seconds,ticket,expiry,now-seconds*1000+2000,now),
   save('all'),save(day),
   statement(`UPDATE astral_three_runs SET (rank,best)=(
     SELECT COUNT(*),me.score FROM astral_three_best me JOIN astral_three_best ahead
      ON ahead.period=me.period AND ahead.score>=me.score
      AND (ahead.score>me.score OR (ahead.achieved,ahead.initials)<=(me.achieved,me.initials))
     WHERE me.period='all' AND me.initials=astral_three_runs.initials GROUP BY me.score
    ) WHERE ticket=?1 AND initials IS NOT NULL AND rank IS NULL`,ticket),
   statement('SELECT initials,score,orbit,seconds,rank,best,improved FROM astral_three_runs WHERE ticket=?1 AND touched>?2',ticket,expiry)
  ]);
  const row=batch.at(-1).results[0];
  if(!row)return out({error:'expired'},410);
  if(row.initials===null)return out({error:'early'},409);
  if(row.initials!==initials||row.score!==score||row.orbit!==orbit||row.seconds!==seconds)
   return out({error:'used'},409);
  return out({rank:row.rank,best:row.best,improved:!!row.improved});
 }catch{return out({error:'offline'},503)}
}
// Invitation-only, host-simulated table. One current frame and up to three
// current inputs per room. Never log the invitation, credentials or SDP.
async function convergence(req,env){
 if(req.method!=='POST')return out({error:'method'},405);
 if(req.headers.get('Origin')!==new URL(req.url).origin||req.headers.get('X-Archive')!=='963')
  return out({error:'origin'},403);
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return out({error:'content'},415);
 if(!env.DB)return out({error:'offline'},503);
 // Escaped snapshots and WebRTC session descriptions can exceed the archive
 // question limit. Bound the actual bytes even without a Content-Length.
 const limit=36864,large=()=>out({error:'size'},413),invalid=field=>out({error:field},400);
 if(Number(req.headers.get('content-length'))>limit)return large();
 let body;
 try{
  const reader=req.body?.getReader();
  if(!reader)return invalid('body');
  const chunks=[];let size=0;
  for(;;){
   const {value,done}=await reader.read();if(done)break;
   if((size+=value.length)>limit){await reader.cancel();return large()}
   chunks.push(value);
  }
  const data=new Uint8Array(size);let offset=0;
  for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.length}
  body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));
 }catch{return invalid('body')}
 if(!body||typeof body!=='object'||Array.isArray(body))return invalid('body');
 const {action,slots=[1,2,3],id,input,snapshot,offer,answer}=body;
 const fields={
  create:['slots'],join:[],sync:['snapshot','input'],offer:['id','offer'],
  answer:['answer'],kick:['id'],leave:[],close:[]
 };
 if(typeof action!=='string'||!Object.hasOwn(fields,action))return invalid('action');
 const create=action==='create',join=action==='join';
 const keys=['action',...fields[action]];
 if(!create)keys.push('code');
 if(!create&&!join)keys.push('token');
 if(Object.keys(body).some(k=>!keys.includes(k)))return invalid('body');
 // 32 symbols give 60 random bits with no modulo bias.
 const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 const code=create?Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>alphabet[n&31]).join(''):body.code;
 if(typeof code!=='string'||!/^[A-HJ-NP-Z2-9]{12}$/.test(code))return invalid('code');
 const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(s);
 const token=create||join?crypto.randomUUID():body.token;
 if(!uuid(token))return invalid('token');
 if(create&&(!Array.isArray(slots)||!slots.length||slots.length>3||new Set(slots).size!==slots.length||
    slots.some(s=>![1,2,3].includes(s))))return invalid('slots');
 if((action==='offer'||action==='kick')&&!uuid(id))return invalid('id');
 const fits=(s,n)=>typeof s==='string'&&!s.includes('\0')&&bytes(s).length<=n;
 if(action==='offer'&&(!offer||!fits(offer,16384)))return invalid('offer');
 if(action==='answer'&&(!answer||!fits(answer,16384)))return invalid('answer');
 if(input!==undefined&&!fits(input,512))return invalid('input');
 if(snapshot!==undefined&&!fits(snapshot,16384))return invalid('snapshot');
 if(input!==undefined&&snapshot!==undefined)return invalid('body');
 const expired=()=>out({error:'expired'},410);
 const sql=(query,...params)=>env.DB.prepare(query).bind(...params);
 const run=async(...queries)=>(await env.DB.batch(queries)).map(r=>r.results);
 const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(s))),
  n=>n.toString(16).padStart(2,'0')).join('');
 try{
  const [room,key]=await Promise.all([hash((new URL(req.url).pathname==='/api/prism-siege'?'siege/':'')+code),hash(token)]);
  // Coalescing an unchanged heartbeat saves writes and leaves >=25s to renew.
  const now=Date.now(),expiry=now-30000,refresh=now-5000;
  if(create){
   const mask=slots.reduce((m,s)=>m|(1<<(s-1)),0);
   // A bounded sweep cascades to abandoned seats. Never store an event log.
   const [,created]=await run(
    sql(`DELETE FROM convergence_rooms WHERE room IN (
     SELECT room FROM convergence_rooms WHERE touched<=?1 LIMIT 64)`,expiry),
    sql(`INSERT INTO convergence_rooms(room,owner,slots,started,touched)
     SELECT ?1,?2,?3,?4,?4 WHERE (SELECT COUNT(*) FROM convergence_rooms WHERE started>?5)<120
      AND (SELECT COUNT(*) FROM convergence_rooms)<512
     ON CONFLICT(room) DO NOTHING RETURNING started`,room,key,mask,now,now-60000)
   );
   return created.length?out({code,token,seat:0,slots:[...slots].sort()}):out({error:'busy'},429);
  }
  const sweep=()=>sql('DELETE FROM convergence_rooms WHERE room=?1 AND touched<=?2',room,expiry);
  if(join){
   const guestId=crypto.randomUUID();
   // Select the lowest open seat and replace its entire prior generation
   // atomically, including signals. A local seat never enters the candidate set.
   const [,,rows]=await run(sweep(),
    sql(`INSERT INTO convergence_guests(room,seat,id,guest,touched)
     SELECT r.room,s.seat,?2,?3,?4 FROM convergence_rooms r
     CROSS JOIN (SELECT 1 AS seat UNION ALL SELECT 2 UNION ALL SELECT 3) s
     LEFT JOIN convergence_guests g ON g.room=r.room AND g.seat=s.seat
     WHERE r.room=?1 AND r.touched>?5 AND (r.slots & (1 << (s.seat-1)))<>0
      AND (g.touched IS NULL OR g.touched<=?5)
     ORDER BY s.seat LIMIT 1
     ON CONFLICT(room,seat) DO UPDATE SET id=excluded.id,guest=excluded.guest,
      touched=excluded.touched,input='',offer='',answer=''
     WHERE convergence_guests.touched<=?5`,room,guestId,key,now,expiry),
    sql(`SELECT g.seat,CASE WHEN g.id IS NOT NULL THEN r.snapshot END AS snapshot
     FROM convergence_rooms r LEFT JOIN convergence_guests g ON g.room=r.room AND g.id=?2
     WHERE r.room=?1 AND r.touched>?3`,room,guestId,expiry)
   );
   if(!rows.length)return expired();
   const {seat,snapshot}=rows[0];
   return seat?out({code,token,seat,id:guestId,snapshot}):out({error:'full'},409);
  }
  if(action==='sync'){
   const writes=[],reads=[];
   // The read also authenticates the caller when the heartbeat was a no-op.
   // Empty rooms return one owner row with a null guest. Guests never read
   // the other seats, inputs or answers.
   if(input===undefined){
    writes.push(sql(`UPDATE convergence_rooms SET touched=MAX(touched,?3),snapshot=COALESCE(?4,snapshot)
     WHERE room=?1 AND owner=?2 AND touched>?5
      AND (touched<=?6 OR (?4 IS NOT NULL AND ?4<>snapshot))`,room,key,now,snapshot??null,expiry,refresh));
    reads.push(`SELECT 1 AS host,g.seat,g.id,g.input,g.answer,g.touched,NULL AS snapshot,NULL AS offer
     FROM convergence_rooms r LEFT JOIN convergence_guests g ON r.room=g.room AND g.touched>?3
     WHERE r.room=?1 AND r.owner=?2 AND r.touched>?3`);
   }
   if(snapshot===undefined){
    writes.push(sql(`UPDATE convergence_guests SET touched=MAX(touched,?3),input=COALESCE(?4,input)
     WHERE room=?1 AND guest=?2 AND touched>?5
      AND (touched<=?6 OR (?4 IS NOT NULL AND ?4<>input))
      AND EXISTS (SELECT 1 FROM convergence_rooms WHERE room=?1 AND touched>?5)`,room,key,now,input??null,expiry,refresh));
    reads.push(`SELECT 0 AS host,NULL AS seat,NULL AS id,NULL AS input,NULL AS answer,NULL AS touched,r.snapshot,g.offer
     FROM convergence_rooms r JOIN convergence_guests g ON r.room=g.room
     WHERE r.room=?1 AND g.guest=?2 AND r.touched>?3 AND g.touched>?3`);
   }
   const rows=(await run(...writes,sql(reads.join(' UNION ALL '),room,key,expiry))).at(-1);
   if(!rows.length)return expired();
   if(!rows[0].host)return out({snapshot:rows[0].snapshot,offer:rows[0].offer});
   const guests=rows.filter(g=>g.seat).map(({seat,id,input,answer,touched})=>
    ({seat,id,input,answer,age:Math.max(0,now-touched)})).sort((a,b)=>a.seat-b.seat);
   return out({guests});
  }
  if(action==='leave'||action==='close'){
   const remove=sql('DELETE FROM convergence_guests WHERE room=?1 AND guest=?2 RETURNING seat',room,key);
   // "close" is safe for either side on pagehide. Only the host token can
   // remove the room. A guest can only vacate its own seat.
   const results=await run(remove,action==='close'?
    sql('DELETE FROM convergence_rooms WHERE room=?1 AND (owner=?2 OR touched<=?3) RETURNING started',room,key,expiry):sweep());
   return results.some(rows=>rows.length)?out({ok:true}):expired();
  }
  let query;
  if(action==='answer'){
   // Stop retransmitting an offer once answered. Repeating an identical
   // answer is harmless if the original response was lost.
   query=sql(`UPDATE convergence_guests SET answer=?3,offer='',touched=MAX(touched,?4)
    WHERE room=?1 AND guest=?2 AND touched>?5 AND (offer<>'' OR answer=?3)
     AND EXISTS (SELECT 1 FROM convergence_rooms WHERE room=?1 AND touched>?5)
    RETURNING seat`,room,key,answer,now,expiry);
  }else{
   const where=`WHERE room=?1 AND id=?3 AND touched>?4
    AND EXISTS (SELECT 1 FROM convergence_rooms WHERE room=?1 AND owner=?2 AND touched>?4)
    RETURNING seat`;
   query=action==='kick'?sql('DELETE FROM convergence_guests '+where,room,key,id,expiry)
    :sql("UPDATE convergence_guests SET offer=?5,answer='' "+where,room,key,id,expiry,offer);
  }
  const [changed]=await run(query);
  return changed.length?out({ok:true}):expired();
 }catch{return out({error:'offline'},503)}
}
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

export default {
 async fetch(req,env){
  const {pathname}=new URL(req.url);
  if(pathname==='/api/planet')return pixelPlanet(req,env);
  if(pathname==='/api/hyperway')return hyperGhost(req,env);
  if(pathname==='/api/astral-scores')return astralScores(req,env);
  if(pathname==='/api/convergence'||pathname==='/api/prism-siege')return convergence(req,env);
  if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405});
  if(env.ASSETS)return env.ASSETS.fetch(req);
  return new Response('Page not found',{status:404});
 }
};
