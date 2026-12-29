'use strict'
const Game=(()=>{
const R=Realm,I=Input,sound=Music.sound,abs=Math.abs
const g={s:null,p:null,time:0,flash:0,shake:0,wait:0}
function save(){
 if(!g.s)return
 g.saved=store('file'+g.slot,g.s)
 if(!g.saved)notify('Storage unavailable • this run is temporary',5)
}
function notify(text,duration=2.15){
 g.toast={text,age:0,duration}
 $('live').textContent=text
}
function burst(x,y,color='#fedd8e',n=12){
 for(let i=0;i<n;i++){
  let a=Math.random()*Math.PI*2,r=20+Math.random()*91
  g.bits.push({x,y,color,dx:Math.cos(a)*r,dy:Math.sin(a)*r-40,life:.21+Math.random()*.39,size:Math.random()*1.8+.6})
 }
}
function hit(x,amount=1){
 const p=g.p
 if(p.inv>0||p.hp<=0||g.win>0)return
 p.hp=Math.max(0,p.hp-amount);p.inv=(R.has(g.s,10)?1.25:.95)+(settings.assist?.64:0)
 p.stun=.17;p.vx=(p.x<x?-1:1)*(g.s.charm===8?14:86);p.vy=-92;p.base=null;p.lash=0
 p.buffer=0;g.flash=.21;g.shake=2.7;g.stop=.05;burst(p.x,p.y-21,'#ff624a',14);sound('hurt')
}
const api={hit,fx:burst,shake:a=>g.shake=Math.max(g.shake,a),sound}
function arrive(slot,s){
 g.slot=slot;g.s=s;s.returns??={};s.runes??={};s.rune??=-1;const [t,n,c]=s.where;enter(t,n,c,!!(s.threshold&&t===11&&n===14))
}
function enter(t,n,cp=0,extra=false){
 const s=g.s,battle=n===14,id=R.id(t,n)
 if(battle&&t===11&&s.threshold)extra=true
 if(battle&&s.where[1]!==14)s.last=s.where.slice()
 const annex=n===15
 if(annex&&s.where[1]!==15)s.returnDoor=s.where.slice()
 const m=s.memo[id]??={items:{},beacons:{0:true}}
 const a=battle?{width:480,height:270,plats:[{x:0,y:226,w:480,type:'floor'}],start:{x:77,y:226},things:[],mobs:[],hazards:[],name:Wardens.names[extra?12:t]}:annex?Annex.build(t):Paths.build(t,n)
 const shrines=a.things.filter(o=>o.type==='save')
 const steps=[a.start,...shrines,a.exit]
 if(!m.beacons[cp]||!steps[cp])cp=0
 const start=steps[cp]
 let needed=0
 a.things.forEach((o,i)=>{
  o.i=i;o.taken=!!m.items[i]
  if(o.type==='seal')needed++
  if(o.type==='bell'&&o.gate<start.x)o.taken=m.items[i]=true
 })
 a.plats.forEach(o=>{o.home=o.x;o.delay=0;o.gone=0})
 if(!battle&&!annex){
  a.things.push({...a.start,x:42,type:'road',i:-9,route:-1})
  for(let i=0;i<2;i++)a.things.push({x:shrines[i].x+72,y:shrines[i].y,type:'road',route:i,i:-i-1})
  a.things.push({...a.exit,type:'road',route:2,i:-3})
 }
 const p={x:start.x,y:start.y,face:cp===steps.length-1?-1:1,vx:0,vy:0,hp:R.maxHP(s),focus:100,bottles:R.flasks(s),base:null,anchor:start.y,pose:'idle',frame:0,crouch:false,
  inv:1,stun:0,jump:0,coyote:.11,drop:0,air:false,second:false,dash:0,cool:0,lash:0,rate:0,cast:0}
 Object.assign(g,{t,n,id,a,m,p,annex,hits:0,steps,shrines,needed,cp,battle,extra,boss:battle?Wardens.make(extra?12:t):null,host:Hostiles.make(a,t,n,R.lash(s).power),
  time:0,lastX:start.x,lastY:start.y,lastCX:null,lastCY:null,toast:null,shake:0,flash:0,stop:0,out:0,win:0,near:null,bits:[],shots:[],floaters:[],echoes:[],dir:1,saveClock:0,delay:0,shadow:extra})
 s.where=[t,n,cp]
 camera(1)
 Music.theme(battle?'iron':t)
 save();UI.off()
 if(battle){
  if(s.reveal&&t===11&&!extra){UI.twilight();return}
  if(settings.assist)g.boss.hp=g.boss.max=Math.ceil(g.boss.hp*.7)
  if(!extra&&!s.memo[id].challenged){s.memo[id].challenged=true;UI.challenge()}
 }else if(t===0&&n===0&&!s.intro){
  s.intro=true;save();UI.intro()
 }else if(!battle&&!annex)notify(R.lands[t],1.65)
}
function camera(dt){
 const {p,a}=g
 const tx=clamp(p.x-202+38*(g.dir-1),0,a.width-480)
 // Absorb small hops while still revealing distant ledges on a full jump.
 const follow=p.y+clamp(p.anchor-p.y,-5,13)
 const ty=clamp(Math.min(follow,p.anchor+70)+(p.crouch?52:0)-198+clamp(p.vy*.045,-10,8),0,a.height-270)
 g.cx=dt===1?tx:g.cx+(tx-g.cx)*Math.min(1,dt*6)
 g.cy=dt===1?ty:g.cy+(ty-g.cy)*Math.min(1,dt*6.7)
}
function coins(v){g.s.silver+=v*(1+Number(g.s.charm===4))+Number(R.has(g.s,4))}
function sealCount(){return g.a.things.filter(o=>o.type==='seal'&&o.taken).length}
function take(o){
 if(o.taken)return
 const {p,s,m}=g
 o.taken=m.items[o.i]=true;burst(o.x,o.y-14,o.type==='heart'?'#fd485d':'#ffdd96',9)
 if(o.type==='urn'||o.type==='gem'){
  coins(o.type==='gem'?1:4);sound('coin');if(o.type==='urn'&&s.charm===0)p.hp=Math.min(p.hp+1,R.maxHP(s))
 }else if(o.type==='seal'){
  sound('chime');notify('Gate seal   '+sealCount()+' / '+g.needed+(sealCount()===g.needed?'    ·    Far gate unsealed':''));save()
 }else if(o.type==='bell'){sound('bell');g.shake=1.7;notify('The iron bars have lifted');save()}
 else if(o.type==='heart'){sound('heal');p.hp=Math.min(p.hp+2,R.maxHP(s))}
 else if(o.type==='cache'){
  m.cache=true;coins(24);sound('chime');p.hp=R.maxHP(s)
  if(g.n===R.lost[g.t]&&s.quest[g.t]!==3){
   s.quest[g.t]=2
   UI.dialog('Lost property',R.tuples[g.t][0],'You found '+R.tuples[g.t][1]+'. Take it to '+R.tuples[g.t][0]+' on '+R.roomName(g.t,R.vow[g.t])+'.')
  }else notify('Hidden cache    ·    Silver and full health')
  save()
 }
}
function restore(){const {p,s}=g;p.hp=R.maxHP(s);p.focus=100;p.bottles=R.flasks(s)}
function beacon(i){
 const {m,s,p,steps}=g
 if(g.cp===i&&m.beacons[i])return
 const first=!m.beacons[i]
 g.cp=s.where[2]=i;m.beacons[i]=true
 if(first){restore();sound('chime');burst(steps[i].x,steps[i].y-20,'#70fee3',18)}
 save()
 if(g.saved)notify(first?'Shrine kindled   ·   Saved and restored':'Checkpoint saved',1.8)
}
function doors(){
 const {t,n,s,m,near}=g,i=near.route
 if(i<0)return UI.crossback()
 if(i===2){
  if(sealCount()<g.needed){const o=g.a.things.find(o=>o.type==='seal'&&!o.taken);notify('Missing seal   ·   '+Math.round(abs(g.p.x-o.x)/24)+' paces '+(o.x<g.p.x?'left':'right'));return}
  const fresh=!s.done[g.id];s.done[g.id]=true;m.beacons[g.steps.length-1]=true;g.cp=s.where[2]=g.steps.length-1
  if(fresh){coins(18);sound('bell');save()}
  return UI.gates(i,fresh)
 }
 UI.gates(i,false)
}
function collide(dt){
 const {p,a,s,t,n}=g
 let close=null,dist=25
 for(const o of a.things){
  if(o.taken||o.route===-1&&!s.returns[g.id]&&g.id===0)continue
  const dx=abs(o.x-p.x),dy=p.y-o.y
  if(dx>27)continue
  if(o.type==='prize'&&dx<17&&dy>=-25&&dy<=22){
   s.runes[t]=true;s.rune=t;s.where=s.returnDoor.slice();save();sound('bell');UI.prize();return
  }
  if(o.type==='spring'&&dx<15&&p.vy>=0&&dy>=-6&&dy<=4){
   p.vy=-485;p.base=null;p.coyote=0;p.anchor=o.y;p.boost=true;burst(p.x,p.y,'#5afbd7');sound('jump')
  }
  if(o.type==='save'&&dx<25&&abs(dy)<26)beacon(g.shrines.indexOf(o)+1)
  if(['road','spirit','save'].includes(o.type)&&abs(dy)<28&&dx<dist){close=o;dist=dx}
  if(['heart','cache','gem','seal'].includes(o.type)&&dx<18&&dy>=-24&&dy<24){
   if(o.type!=='heart'||p.hp<R.maxHP(s))take(o)
  }
 }
 g.near=close
 if(close&&I.press('up')){
  if(close.type==='road')doors()
  else if(close.type==='save'){restore();save();UI.shrine()}
  else UI.talk()
 }
 for(const h of a.hazards){
  if(h.type==='blade'){
   if(Math.hypot(Math.max(0,abs(p.x-h.x)-6),Math.max(0,abs(p.y-14-h.y)-11))<h.w/2-1)hit(h.x)
  }else if(p.x>h.x-5&&p.x<h.x+h.w+5&&p.y<=h.y+25){
   if(h.type==='jet'?jet(h)>.76&&p.y>h.y-57:p.y>h.y-9)hit(h.x+h.w/2)
  }
 }
}
function jet(h){const v=(g.time+h.x*.01)%2.9;return v<1.36?0:v<1.99?.26:v<2.73?1:.35}
function physics(dt){
 const {p,a,s}=g
 const left=I.is('left'),right=I.is('right'),dx=Number(right)-Number(left)
 for(const o of a.plats){
  if(o.type==='lift'){
   const nx=o.home+36*Math.sin(g.time*1.11+o.y)
   if(p.base===o)p.x+=nx-o.x;o.x=nx
  }
  if(o.gone>0)o.gone-=dt
  if(o.delay>0&&(o.delay-=dt)<=0){
   o.gone=2;burst(o.x+o.w/2,o.y,'#bf8355');if(p.base===o)p.base=null
  }
 }
 if(p.queuedJump){p.jump=.135;p.queuedJump=false}
 if(p.base){p.coyote=.105;p.air=false;p.second=false;p.boost=false}
 p.crouch=!!(p.base&&I.is('down')&&p.dash<=0)
 if(p.stun<=0){
  if(dx&&p.lash<=0&&p.dash<=0){p.face=dx;g.dir+=clamp(dx-g.dir,-dt*4,dt*4)}
  if(p.bufferDash>0&&(p.cool<=0||(!p.base&&R.has(s,2)&&!p.second&&p.dash<=0))){
   if(p.cool>0)p.second=true
   p.bufferDash=0;p.dash=s.charm===2?.285:.226;p.cool=.86;p.inv=Math.max(p.inv,p.dash+.035);p.lash=0;p.vy=0
   p.face=dx||p.face;sound('dash')
   if(s.rune===2)g.shots.push({x:p.x,y:p.y-18,dx:p.face*356,dy:0,hit:new Set(),life:.7})
  }
  if(p.jump>0&&p.dash<=0){
   if(p.crouch&&p.base?.type==='ledge'){
    p.drop=.2;p.jump=0;p.y+=3;p.base=null;p.coyote=0;p.vy=40
   }else if(p.coyote>0||(!p.air&&R.has(s,5))){
    if(p.coyote<=0){p.air=true;burst(p.x,p.y,'#82ebff')}
    p.base=null;p.coyote=0;p.jump=0;p.vy=-334;p.crouch=false;p.boost=false;sound('jump')
   }
  }
  const target=p.dash>0?p.face*296:dx*(p.crouch?42:118)
  p.vx=p.dash>0?target:p.vx+clamp(target-p.vx,-dt*1380,dt*1380)
 }
 const x0=p.x,y0=p.y
 p.x=clamp(p.x+p.vx*dt,10,a.width-10)
 for(const o of a.things)if(o.type==='bell'&&!o.taken&&o.gate){
  if(x0<=o.gate&&p.x>o.gate-10){p.x=o.gate-10;if(I.press('up')||!g.toast)notify('Strike the hanging bell to lift the bars',1.6)}
  else if(x0>o.gate&&p.x<o.gate+10)p.x=o.gate+10
 }
 if(p.dash>0){
  p.vy=0
  if(!g.echoes.length||g.echoes.at(-1).ttl<.11)g.echoes.push({x:p.x,y:p.y,face:p.face,ttl:.145})
 }else{
  if(!p.boost&&!I.is('jump')&&p.vy<-185)p.vy=-185
  p.vy=Math.min(p.vy+710*dt,R.has(s,1)&&I.is('jump')?116:425)
 }
 p.y+=p.vy*dt
 const old=p.base
 p.base=null
 if(p.vy>=0)for(const o of a.plats){
  if(o.gone>0||p.drop>0&&o.type==='ledge'||p.x<o.x-6||p.x>o.x+o.w+6||y0>o.y+.01||p.y<o.y)continue
  p.y=o.y;p.base=o;p.anchor=p.y;p.vy=0
 }
 if(p.base&&p.base!==old){
  if(y0<p.y-1.2&&g.time>.1)p.land=g.time
  if(p.base.type==='fall'&&p.base.delay<=0)p.base.delay=.65
  if(p.vy===0&&y0<p.y-2)burst(p.x,p.y,'#c4a881',4)
 }
 if(p.y>a.height+5||p.y>p.anchor+310){
  p.inv=0;hit(p.x);const rest=g.steps[g.cp]
  Object.assign(p,{x:rest.x,y:rest.y,vx:0,vy:0,stun:0,dash:0,anchor:rest.y,inv:1.3});camera(1)
 }
}
function damaged(m,amount){
 const {p,s}=g
 m.hp=Math.max(0,m.hp-amount);m.flash=.11
 burst(m.x,m.y-m.h/2,'#ffb873',7);g.shake=1.15;g.stop=.029;sound('hit')
 g.floaters.push({x:m.x,y:m.y-m.h,amount,ttl:.45})
 if(!m.hp){
  g.shake=2.5;burst(m.x,m.y-m.h/2,m.color||'#fcc775',21);sound('boom')
  if(m===g.boss){g.win=1.6;g.shake=5;g.stop=.15;return}
  s.kills++;coins(2);if(s.rune===4)p.focus=Math.min(100,p.focus+25);if((s.charm===9&&s.kills%5===0||settings.assist&&s.kills%3===0))p.hp=Math.min(R.maxHP(s),p.hp+1)
 }
}
function attacks(dt){
 const {p,s,a,boss,host}=g,r=R.lash(s),mobs=boss?[boss]:host.mobs
 if(p.stun<=0&&p.dash<=0){
  if(p.healNext){
   p.healNext=false
   if(p.bottles>0&&p.hp<R.maxHP(s)){
    p.hp=Math.min(p.hp+4,R.maxHP(s));p.bottles--;burst(p.x,p.y-14,'#ed434a');sound('heal')
    if(R.has(s,8))p.focus=100
   }else notify(p.bottles?'Health full':'Empty flask',1)
  }
  if(p.bufferCast>0&&p.cast<=0){
   p.bufferCast=0
   if(p.focus>=R.cost(s)){
    p.focus-=R.cost(s);p.cast=.38;p.lash=0;sound('fire')
    const hit=new Set();if(s.rune===5)g.shots.push({x:p.x-p.face*48,y:p.y-16,dx:p.face*280,dy:0,hit:new Set(),life:1.65})
    for(const v of R.has(s,7)||s.rune===7?[-75,0,75]:[0])g.shots.push({x:p.x,y:p.y-19,dx:p.face*280,dy:v,hit,life:1.6})
   }else notify('Whip enemies to recover focus',1.2)
  }
  if((I.is('lash')||p.buffer>0)&&p.rate<=0&&p.cast<=.1){
   p.buffer=0;p.rate=s.rune===6?.275:.337;p.span=Math.min(.313,p.rate-.012)
   p.phase=0;p.lash=p.span;p.hit=new Set();p.duck=p.crouch;p.crack=false;sound('swing')
  }
 }
 p.phase=p.lash>0?1-p.lash/p.span:1
 if(p.lash>0&&p.phase>=R.whip.contact&&p.phase<R.whip.release){
  if(!p.crack){sound('whip');p.crack=true}
  const y=p.y-R.whip.height(p.duck)
  // Keep small ground targets hittable as the higher cast skims their heads.
  const inWhip=(o,w,h)=>{
   const d=(o.x-p.x)*p.face
   return d>-7-w/2&&d<r.reach+w/2&&y>=o.y-h-(p.duck?13:13.5)&&y<o.y+14
  }
  for(const m of mobs){
   if(!m.hp||p.hit.has(m)||!inWhip(m,m.w,m.h))continue
   p.hit.add(m)
   if(m.guard&&(p.x-m.x)*m.face>0&&!(s.rune===3&&p.duck)){sound('tap');burst(m.x,m.y-18,'#b0c7ff');continue}
   let bonus=0
   g.hits++
   if(s.rune===0&&p.hp===R.maxHP(s)||s.rune===3&&p.duck||s.rune===10&&!p.base)bonus=2
   if(s.rune===1&&g.hits%8===0)p.hp=Math.min(p.hp+1,R.maxHP(s))
   if(s.rune===8&&g.hits%6===0)p.bottles=Math.min(R.flasks(s),p.bottles+1)
   if(s.rune===9&&p.hp*2<R.maxHP(s))bonus=r.power
   damaged(m,r.power+bonus);p.focus=Math.min(100,p.focus+(s.charm===1?21:12))
  }
  for(const o of a.things)if(!o.taken&&['urn','bell','cache'].includes(o.type)&&inWhip(o,16,o.type==='bell'?40:22))take(o)
  host.bolts=host.bolts.filter(o=>{if(!inWhip(o,10,8))return true;burst(o.x,o.y,'#8fdcf9',6);sound('coin');return false})
 }
 for(const o of g.shots){
  o.x+=o.dx*dt;o.y+=o.dy*dt;o.life-=dt
  for(const m of mobs)if(m.hp&&!o.hit.has(m)&&abs(m.x-o.x)<m.w*.5+10&&o.y>m.y-m.h-9&&o.y<m.y+10){
   o.hit.add(m);damaged(m,2*r.power+s.magic+2*Number(s.rune===7)+3*Number(s.charm===7))
  }
 }
 g.shots=g.shots.filter(o=>o.life>0)
}
function step(dt){
 const {s,p,boss}=g
 g.lastX=p.x;g.lastY=p.y;g.lastCX=g.cx;g.lastCY=g.cy
 // Latch short presses during impact pauses. Every buffer is consumed once.
 if(I.press('heal')&&p.stun<=0&&p.dash<=0)p.healNext=true
 if(I.press('lash'))p.buffer=.16
 if(I.press('jump'))p.queuedJump=true
 if(I.press('dash'))p.bufferDash=.096
 if(I.press('cast'))p.bufferCast=.105
 if(g.stop>0){g.stop-=dt;return}
 p.buffer=Math.max(0,(p.buffer||0)-dt)
 p.bufferDash=Math.max(0,(p.bufferDash||0)-dt)
 p.bufferCast=Math.max(0,(p.bufferCast||0)-dt)
 g.time+=dt;s.secs+=dt;g.flash-=dt;g.shake=Math.max(0,g.shake-dt*10)
 if(g.toast&&(g.toast.age+=dt)>g.toast.duration)g.toast=null
 for(const b of g.bits){b.x+=b.dx*dt;b.y+=b.dy*dt;b.dy+=230*dt;b.life-=dt}
 g.bits=g.bits.filter(b=>b.life>0);g.floaters=g.floaters.filter(b=>(b.ttl-=dt)>0);g.echoes=g.echoes.filter(b=>(b.ttl-=dt)>0)
 if(g.win>0){
  if((g.win-=dt)<=0){
   if(g.t===11&&!g.extra){s.reveal=true;save();UI.twilight()}
   else{const fresh=!s.won[g.t];s.won[g.t]=true;if(fresh)coins(55)
    if(g.extra){s.cleared=true;s.threshold=false;s.reveal=false}
    s.where=s.last.slice();save();if(g.extra)UI.ending();else UI.won(fresh)
   }
  }
  return
 }
 if(p.hp<=0){
  if((g.out+=dt)>.74){s.deaths++;save();UI.lost()}
  return
 }
 if((g.saveClock+=dt)>12){save();g.saveClock=0}
 for(const k of ['inv','stun','dash','cool','lash','jump','cast','rate','coyote','drop'])p[k]-=dt
 physics(dt);camera(dt)
 if(!boss){collide(dt);if(UI.on())return}
 if(!p.hp)return
 attacks(dt)
 if(!g.win){if(boss)Wardens.step(boss,dt,p,api);else Hostiles.step(g.host,dt,p,api)}
 const pose=p.stun>0?'hurt':p.dash>0?'dash':p.lash>0&&p.phase<R.whip.contact?'wind':p.lash>0||p.cast>.14?p.duck&&p.lash>0?'crouchlash':'lash':!p.base?p.vy<0?'rise':'fall':p.crouch?'crouch':abs(p.vx)>12?'run':'idle'
 p.frame=p.pose===pose?p.frame+dt:0;p.pose=pose
}
return Object.assign(g,{arrive,enter,step,save,sealCount,restore,notify,jet})
})()
