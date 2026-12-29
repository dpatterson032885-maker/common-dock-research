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
