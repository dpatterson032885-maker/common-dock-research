'use strict';
const Flight=(()=>{
 const tau=2*Math.PI,{sin,cos,min,max,hypot,abs}=Math,limit=(n,l,h)=>max(l,min(h,n));
 const map=[
 ['Blue Meridian','Breakwater','The outer stations have gone silent. Follow the last beacon.','Cut inside the claws. The center of each fan follows your last position.'],
 ['Cinder Belt','Vespa Regina','Something in the rocks is answering our signal.','A short move slips an aimed volley. Save your speed for the next gap.'],
 ['Pelagic Veil','The Argonaut','The currents carry a song from the other side of the rift.','Read one ring at a time. Drift with a gap instead of crossing the current.'],
 ['Crucible IX','Iron Choir','The furnaces are still building ships. Who is giving the orders?','Faint laser lines mark a threat. Leave their path before they turn solid.'],
 ['Prism Gardens','Glass Orchid','A thousand reflections. Only one way through.','Focus tightens the spread of your fan. Break formation when the petals close.'],
 ['Frostwake','Rimewyrm','The first beacon is trapped in the ice. Something is curled around it.','Do not get pinned against the left edge. Leave yourself a way out.'],
 ['Hollow Shrine','Idol of Eyes','The voices on the radio are your own, a second too soon.','Look just ahead of your core. Distant patterns can wait.'],
 ['The Orrery','Second Sun','The stars stop moving. The last hour begins.','A Nova cuts even the beams. Graze the next wave to rebuild your charge.'],
 ['Dawn Cathedral','Seraph Zero','One final signal, at the heart of the storm. Bring the fleet home.','Thread the white core through the seams. A Nova gives you time to reposition.']
 ];
 const gear=[
 ['Reactor','+17% damage on all guns',[50,115,220,360,480,640],'bolt'],
 ['Plating','+1 maximum hull',[50,140,300,520],'shield'],
 ['Aegis','+1 shield at launch and capacity',[70,190,390],'hex'],
 ['Wingmen','+1 seeker drone on every flight',[135,410],'wing'],
 ['Capacitor','+1 Nova and capacity each sector',[100,260,500],'nova'],
 ['Tractor','+55 pickup reach and 10% more salvage',[65,160,320],'loot']
 ];
 const mods=[
 ['Quickdraw','Fire your main weapon 17% faster.','bolt'],
 ['Afterglow','Stay invulnerable 0.55 s longer after each hit.','shield'],
 ['Field medic','Repair 1 hull every 16 kills.','plus'],
 ['Feedback','Graze bullets to charge Nova twice as fast.','nova'],
 ['Supernova','Nova deals double damage.','nova'],
 ['Redline','Deal 40% more damage at 2 hull or less.','heart'],
 ['Heavy rounds','Deal 22% more damage to bosses.','aim'],
 ['Relay','Start each sector with 2 extra shield points, up to capacity.','hex'],
 ['Bounty','Gain 30% more salvage.','loot'],
 ['Overdrive','Weapon pickups trigger 7 s of rapid fire.','wing'],
 ['Slipstream','Focus slows hostile shots by 22%.','focus'],
 ['Second wind','Survive one fatal hit with 2 hull. Once per run.','heart']
 ];
 const guns=['pulse','fan','lance','arc'],names=['Pulse','Fan','Lance','Arc'];
 const drops={P:['Power','#a1fc55'],S:['Shield','#45d5ff'],F:['Fan','#a1fc55'],L:['Lance','#a1fc55'],A:['Arc','#a1fc55'],N:['Nova','#fff2b6'],'+':['Repair','#70ffb8']};
 const newSave=()=>({v:1,cash:0,up:[0,0,0,0,0,0],runs:0,best:0,reached:0,wins:0,muted:false,calm:false,run:null});
 const fresh=(s,hard=false)=>({i:0,score:0,kills:0,earned:0,near:0,gun:0,weapons:[0],power:1,hp:4+s.up[1],shield:1+s.up[2],mods:[],hard});
 function costs(s,k){return gear[k][2][s.up[k]]}
 function buy(s,k){
  const cost=costs(s,k);if(cost==null||s.cash<cost)return false;
  s.up[k]++;s.cash-=cost;
  if(s.run&&!s.run.finished){if(k===1)s.run.hp++;if(k===2)s.run.shield++}
  return true
 }
 function choose(s,k){
  const run=s.run;if(!run?.offer?.includes(k))return false;
  run.mods.push(k);delete run.offer;return true
 }
 function bank(s,g,won){
  if(g.banked)return;
  g.banked=true;
  const run=g.run;
  if(won)g.credits+=Math.round((44+g.i*10)*g.mult)
  if(!won&&!s.rescue&&run.kills>=5&&s.cash+Math.floor(g.credits)<50){
   g.rescue=50-s.cash-Math.floor(g.credits);g.credits+=g.rescue;s.rescue=true
  }
  const pay=Math.floor(g.credits)
  s.cash+=pay;run.earned+=pay;s.best=max(run.score,s.best);s.reached=max(s.reached,g.i+1)
  if(!won||g.i===8){s.run=null;if(won)s.wins++;return}
  run.i++;run.hp=min(g.maxHP,run.hp+1);run.shield=min(g.maxShield,run.shield+1)
  const bag=mods.map((m,i)=>i).filter(i=>!run.mods.includes(i));run.offer=[]
  while(run.offer.length<3&&bag.length)run.offer.push(bag.splice(Math.floor(g.rng()*bag.length),1)[0])
  s.run=JSON.parse(JSON.stringify(run));s.reached=max(s.reached,run.i+1)
 }
 function launch(s,seed=Date.now(),signal=()=>{}){
  const run=JSON.parse(JSON.stringify(s.run)),i=run.i,up=s.up.slice(),has=k=>run.mods.includes(k)
  const g={i,up,run,has,time:0,signal,duration:48+i*5,p:{x:195,y:375,bank:0,focus:false},maxHP:4+up[1],maxShield:2+up[2],bombs:2+up[4],charge:0,grace:1.7,
    mult:(1+up[5]*.1+(has(8)?.3:0))*(run.hard?1.4:1),credits:0,chain:0,chainTime:0,rapid:0,fire:0,drones:0,
    enemies:[],red:[],blue:[],rays:[],loot:[],boss:null,mode:'wave',series:0,tag:'',tagTime:0,
    rng:()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),
    say(text){g.tag=text;g.tagTime=1.65},
    spawn(kind,x,y,opts={}){
      const hp=Barrage.hp[kind]*(1+i*.07)*(run.hard?1.3:1)
      const e={x,y,kind,hp,max:hp,r:Barrage.r[kind],t:0,phase:0,flash:0,...opts};g.enemies.push(e);return e
    },
    bullet(x,y,a,v,r=7,c=0,o={}){
      g.red.push({x,y,a,v:v*(run.hard?1.24:1),r,c,turn:0,accel:0,life:12,delay:0,...o})
    },
    beam(x,y,a,width,warn,active,c=1){g.rays.push({x,y,a,width,warn,active,c,t:0});signal('warn',x,y)}
  };
  if(has(7))run.shield=min(g.maxShield,run.shield+2)
  return g
 }
 function clear(g){
  for(let j=0;j<g.red.length;j+=max(1,Math.ceil(g.red.length/56))){
   const b=g.red[j];g.signal('erase',b.x,b.y)
  }
  g.red.length=g.rays.length=0
 }
 function hurt(g){
  if(g.grace>0||g.end)return
  const a=g.run;g.chain=0;g.grace=1.72+(g.has(1)?.55:0)
  if(a.shield>0)a.shield--;else a.hp--;
  g.red=g.red.filter(b=>hypot(b.x-g.p.x,b.y-g.p.y)>154)
  g.signal('hit',g.p.x,g.p.y)
  if(a.hp<=0){
   if(g.has(11)&&!a.revived){a.revived=true;a.hp=2;clear(g);g.say('Second wind');g.signal('nova',g.p.x,g.p.y);return}
   g.end='lost';g.signal('lost',g.p.x,g.p.y)
  }
 }
 function fill(g,n){
  if(g.bombs>=2+g.up[4])return
  g.charge+=n
  if(g.charge>=1){g.charge-=1;g.bombs++;g.signal('full',g.p.x,g.p.y)}
 }
 function pickup(g,k){
  const a=g.run,weapon='FLA'.indexOf(k)+1
  let extra=false,tag=drops[k][0]
  if(k==='P'||weapon){
   if(weapon){if(!a.weapons.includes(weapon))a.weapons.push(weapon);a.gun=weapon}
   if(a.power<5)a.power++;else g.rapid=max(g.rapid,4);
   if(g.has(9))g.rapid=7;
   tag=names[a.gun]+' '+a.power+(g.rapid?' • Rapid':'')
  }else if(k==='S'){
   if(a.shield<g.maxShield)a.shield++;else extra=true
  }else if(k==='+'){
   if(a.hp<g.maxHP)a.hp++;else extra=true
  }else if(g.bombs<2+g.up[4])g.bombs++;else extra=true
  if(extra){g.credits+=5*g.mult;tag='+5 salvage'}
  g.signal('get',g.p.x,g.p.y,tag)
 }
 function damage(g,e,n){
  if(e.hp<=0||e.boss&&e.t<1.7)return
  const a=g.run;e.hp-=n*(e.boss&&g.has(6)?1.22:1);e.flash=.08
  if(e.hp>0)return
  if(e.boss){
   clear(g);a.score+=(g.i+1)*5000;g.end='won';g.signal('won',e.x,e.y);return
  }
  g.signal('pop',e.x,e.y,e.r)
  g.series++;a.kills++;g.chain=min(20,g.chain+1);g.chainTime=2.6
  a.score+=Math.round((80+e.kind*10)*(1+.05*g.chain))
  g.credits+=(e.r>=30?2:1)*g.mult
  if(g.has(2)&&a.kills%16===0)a.hp=min(g.maxHP,a.hp+1)
  let k=''
  if(g.series===2)k=a.power<5?'P':'S'
  else if(g.series===5)k='FLA'[g.i%3]
  else if(g.series===8)k='S'
  else if(g.series>8&&(g.series%6===2||e.kind===15||g.rng()<.049)){
   const pool=a.hp<g.maxHP?'SSSPP+N+FLA':'SSSPPNFLA'
   k=pool[Math.floor(g.rng()*pool.length)]
  }
  if(k)g.loot.push({x:min(1220,e.x),y:e.y,k,t:0,seek:false})
 }
 function shoot(g,dt){
  const {p,run:a}=g,l=a.power,gun=a.gun;
  const mult=(1+.17*g.up[0])*(1+(l-1)*.16)*(a.hp<=2&&g.has(5)?1.4:1)
  function shot(x,y,angle,v,n,type){
   g.blue.push({x,y,a:angle,v,dmg:n*mult,type,t:0,hit:type===2?[]:null})
  }
  g.fire-=dt;g.drones-=dt
  if(g.fire<=0){
   const speed=(g.rapid>0?1.5:1)*(g.has(0)?1.17:1)
   g.fire+=[.112,.172,.245,.133][gun]/speed
   g.signal('fire',p.x,p.y,gun)
   const x=p.x+30,y=p.y
   if(!gun)for(let d of [-1,1])shot(x,y+d*8,0,1240,3.65,0)
   if(gun===1){
    const count=l>=4?3:2
    for(let j=-count;j<=count;j++)shot(x,y,j*(p.focus?.043:.123),1010,j===0?8:2.8,1)
   }
   if(gun===2)shot(x,y,0,1560,18.8,2)
   if(gun===3)shot(x,y,0,860,7.6,3)
  }
  if(g.drones<=0){
   g.drones+=.395
   for(let j=0;j<g.up[3];j++)shot(p.x-18,p.y+(j?1:-1)*38,0,760,5,4)
  }
 }
 function friendly(g,dt){
  g.blue=g.blue.filter(b=>{
   b.t+=dt
   if(b.type>=3){
    let target=null,best=Infinity
    for(const e of g.enemies){
     if(e.hp<=0||e.x<b.x-20||e.x>1320)continue
     let d=hypot(e.x-b.x,e.y-b.y)
     if(d<best){target=e;best=d}
    }
    if(target){const a=Math.atan2(target.y-b.y,target.x-b.x);b.a+=limit(a-b.a,-dt*6.8,dt*6.8)}
   }
   b.x+=dt*cos(b.a)*b.v;b.y+=dt*sin(b.a)*b.v
   for(const e of g.enemies){
    if(e.hp<=0||e.x-e.r>1280||abs(e.x-b.x)>e.r+12||b.hit?.includes(e))continue
    if(hypot(e.x-b.x,e.y-b.y)>e.r+(b.hit?12:5))continue
    damage(g,e,b.dmg);g.signal('spark',b.x,b.y)
    if(!b.hit)return false;b.hit.push(e)
   }
   return b.x<1390&&b.y>=10&&b.y<755&&b.t<2.5
  })
 }
 function hostile(g,dt){
  const p=g.p,step=p.focus&&g.has(10)?dt*.78:dt
  let struck=false
  g.red=g.red.filter(b=>{
   if(b.delay>0){b.delay-=dt;return true}
   b.a+=b.turn*step;b.v=max(0,b.v+b.accel*step);b.x+=cos(b.a)*b.v*step;b.y+=sin(b.a)*b.v*step;b.life-=step
   if(b.x< -80||b.x>1400||b.y< -80||b.y>800||b.life<=0)return false
   const d=(b.x-p.x)**2+(b.y-p.y)**2
   if(d<(b.r+5)**2){struck=true;return false}
   if(!b.close&&g.grace<=0&&d<(b.r+24)**2){
    b.close=true;g.run.score+=25;g.run.near++;fill(g,g.has(3)?.046:.023);g.signal('graze',p.x,p.y)
   }
   return true
  })
  g.rays=g.rays.filter(b=>{
   b.t+=dt
   if(b.t>b.warn+b.active)return false
   if(b.t>=b.warn){
    let x=p.x-b.x,y=p.y-b.y
    if(x*cos(b.a)+y*sin(b.a)>-3&&abs(y*cos(b.a)-x*sin(b.a))<5+b.width/2)struck=true
   }
   return true
  })
  if(struck)hurt(g)
 }
 function tick(g,u,dt=1/60){
  if(g.end)return
  const {run:a,p}=g
  g.time+=dt;g.grace-=dt;g.tagTime-=dt;g.rapid-=dt;g.chainTime-=dt;if(g.chainTime<=0)g.chain=0
  p.focus=u.focus
  let speed=dt*(u.focus?178:422)/max(1,hypot(u.x,u.y))
  p.x=limit(p.x+speed*u.x,35,1240);p.y=limit(p.y+speed*u.y,76,678)
  p.bank+=((u.y||0)-p.bank)*.2
  if(u.swap&&a.weapons.length>1){
   a.gun=a.weapons[(a.weapons.indexOf(a.gun)+1)%a.weapons.length];g.signal('get',p.x,p.y,names[a.gun]+' '+a.power)
  }
  if(g.mode==='wave'){
   Barrage.wave(g,dt)
   if(g.time>=g.duration){
    g.mode='alarm';g.signal('alarm')
    for(const e of g.enemies)g.signal('pop',e.x,e.y,10)
    g.enemies=[];clear(g)
   }
  }else if(g.mode==='alarm'&&g.time>=g.duration+2.4){
   const hp=[1720,2370,3090,4230,5100,6160,7640,9250,12400][g.i]*(a.hard?1.35:1)
   g.mode='boss';g.boss={x:1420,y:360,t:0,r:[92,86,96,100,94,97,103,111,116][g.i],phase:0,hp,max:hp,boss:true,flash:0}
   g.enemies.push(g.boss)
  }
  for(let e of g.enemies){
   e.t+=dt;e.flash=max(0,e.flash-dt)
   if(e.boss){
    if(e.hp<=e.max*.5&&!e.rage){clear(g);e.rage=true;g.signal('rage',e.x,e.y)}
    Barrage.boss(g,e,dt)
   }else Barrage.move(g,e,dt)
  }
  if(u.nova&&g.bombs&&!(g.pulse>0)){
   g.bombs--;g.pulse=.68;g.grace=max(g.grace,1.3);clear(g);g.signal('nova',p.x,p.y)
   for(const e of g.enemies)damage(g,e,(85+9*g.i)*(g.has(4)?2:1))
  }
  if(g.pulse>0)g.pulse-=dt
  shoot(g,dt);friendly(g,dt)
  if(g.end)return
  g.enemies=g.enemies.filter(e=>{
   if(e.hp<=0||e.x< -80||e.x>1530)return false
   if(hypot(e.x-p.x,e.y-p.y)<e.r+5)hurt(g)
   return true
  })
  if(g.end)return
  hostile(g,dt)
  if(g.end)return
  g.loot=g.loot.filter(d=>{
   d.t+=dt
   let dx=p.x-d.x,dy=p.y-d.y,r=hypot(dx,dy)
   if(r<36){pickup(g,d.k);return false}
   if(r<135+g.up[5]*55||g.mode==='alarm')d.seek=true
   if(d.seek){d.x+=dt*dx/r*720;d.y+=dt*dy/r*720}
   else {d.x-=155*dt;d.y=limit(d.y+27*sin(4*d.t)*dt,84,668)}
   return d.x> -40&&d.t<11
  })
 }
 return {launch,tick,pickup,damage,newSave,fresh,bank,buy,choose,costs,map,gear,mods,guns,names,drops}
})();
