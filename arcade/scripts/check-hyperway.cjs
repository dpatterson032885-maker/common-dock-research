'use strict';
// node scripts/check-hyperway.cjs [path/to/hyperway]
// Set HYPERWAY_REPORT=1 to print course-by-course results.
// Runs the actual simulation with digital controls. These are deterministic
// benchmarks for tuning, not measured win rates from human playtests.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '../dist/client/hyperway'));
const read = name => fs.readFileSync(path.join(dir, name + '.js'), 'utf8');
const { Way, Drive } = new Function(read('tour')+';\n'+read('drive')+';\nreturn {Way, Drive}')();
const { abs, min, max } = Math, { clamp, models, roads, step } = Way;
const hz = 60, dt = 1 / hz, tick = (g, u, n = 1) => {
  for(let i = 0; i < n; ++i) Drive.update(g, u, dt);
};

assert.equal(models.length, 3);
assert.equal(roads.length, 14);
assert.equal(Way.rivals.length, 8);
assert.equal(Way.points.length, 8);
for(const key of ['name','art','plan','fx'])
  assert.equal(new Set(roads.map(r => r[key])).size, roads.length, 'Duplicate '+key);
assert.equal(new Set(models.map(m => m.mph)).size, 3);
assert.equal(new Set(models.map(m => m.grip)).size, 3);
const courses = roads.map((c, i) => {
  const r = Way.build(i);
  assert.ok(JSON.stringify(r)===JSON.stringify(Way.build(i)), c.name+' changes between replays');
  assert.equal(r.c.i,i);
  assert.equal(c.zones.length,3);
  assert.equal(r.events.length,3);
  assert.ok(0<r.events[0] && r.events[0]<r.events[1] && r.events[1]<c.length);
  assert.equal(r.events[2], c.length);
  assert.ok(r.seg.at(-1).d >= c.length + 1e3, c.name+' missing finish scenery');
  const gates=[];
  for(let j=0;j<r.seg.length;j++) {
    const s=r.seg[j];
    assert.ok(s.d===j*step && abs(s.bend)<=1 && Number.isFinite(s.h+s.angle));
    if(j<r.seg.length-1) assert.ok(Number.isFinite(s.slope));
    for(const item of s.things) {
      if(item.type==='gate') gates.push(s.d);
      if(item.type==='pad') assert.equal(s.d,item.d);
    }
  }
  assert.equal(gates.length,3);
  r.events.forEach((d,j)=>assert.ok(abs(gates[j]-d)<=step/2));
  assert.ok(r.pads.length>4 && r.signs.length>1);
  for(const p of r.pads){
    assert.ok(p.d>0 && p.d<c.length && abs(p.x)<1 && r.seg[p.d/step].things.includes(p));
  }
  return r;
});

// Test individual interactions with controlled starting states.
function mechanics(){
  const trial = (i=0) => Drive.grid(courses[i],0,'trial');
  const launch = trial(), coast = trial(), stop = trial();
  tick(launch,{gas:true},90);
  assert.ok(launch.d>0 && launch.speed>10);
  coast.speed = stop.speed = launch.speed;
  tick(coast,{},30);
  tick(stop,{gas:true,brake:true,boost:true},30);
  assert.ok(stop.speed<coast.speed && coast.speed<launch.speed && !stop.boost);
  tick(stop,{brake:true},120);
  assert.equal(stop.speed,0);
  const ice = trial(roads.findIndex(c=>c.fx==='snow'));
  const a = trial();
  for(const g of [a,ice]){
    g.speed=30;
    tick(g,{steer:1,gas:true},10);
  }
  assert.ok(a.x>ice.x && ice.x>0,'ice handling lost');
  const hit=trial(), miss=trial(), p=hit.road.pads[0];
  for(const g of [hit,miss]){
    g.speed=50;g.d=p.d-.1;g.tank=20;
    g.x=g===hit?p.x:(p.x<0?.7:-.7);
    tick(g,{gas:true});
  }
  assert.ok(hit.strip>0 && hit.boosts===1 && hit.tank>miss.tank && miss.boosts===0);
  tick(hit,{gas:true},10);
  assert.ok(hit.speed>miss.speed && hit.boosts===1);
  const low=trial();
  low.tank=0;
  tick(low,{gas:true,boost:true});
  assert.ok(!low.boost);
  low.tank=80;
  tick(low,{gas:true,boost:true});
  assert.ok(low.boost && low.tank<80);
  low.x=1.1; low.speed=75;
  tick(low,{gas:true,boost:true});
  assert.ok(low.off && !low.boost && low.speed<75);
  low.x=1.268;low.vx=1.3;
  tick(low,{gas:true,steer:1});
  assert.ok(low.bump>0 && low.vx<0 && low.x<1.27);
  const traffic = (dx, gap) => {
    const g=Drive.grid(courses[0],0,'race');
    const t=g.traffic[0];
    g.pack=[];g.vehicles=g.traffic=[t];g.speed=52;g.tank=0;
    t.speed=35;t.x=dx;t.d=gap;
    return g;
  };
  const bump=traffic(0,2), pass=traffic(.38,.1), tow=traffic(0,25);
  tick(bump,{gas:true});
  assert.ok(bump.speed<52 && bump.stun>0 && bump.bump>0);
  tick(pass,{gas:true});
  assert.ok(pass.close===1 && pass.tank>10 && pass.stun<=0);
  tick(tow,{gas:true},30);
  assert.ok(tow.draft>.5 && tow.tank>1);
  console.log('PASS route geometry, pads, traction, braking, boost, guard rails, drafting and overtakes.');
}
mechanics();

// Ordinary profile reads the road four times a second and pursues every
// other strip. Expert looks through corners, considers more lanes and
// corrects 15 times a second. Both use only full left, center or full right.
function controls(g,profile,prev){
  if(profile==='gas'||profile==='boost')return {gas:true,steer:0,boost:profile==='boost'};
  if(profile==='center')return {gas:true,steer:g.x>.35?-1:g.x<-.35?1:0};
  const expert=profile==='expert', road=g.road, model=models[g.car];
  const limit=model.mph*.44704, grip=model.grip*road.c.grip;
  const curve=t=>road.seg[Math.floor((g.d+t*g.speed)/step)].bend;
  const lag=1/((road.c.fx==='snow'?4.8:10.5)*grip);
  const b=curve(.55*lag+.09), predicted=g.x+lag*g.vx;
  const strength=(1.72+.23*(1-g.speed/limit))*Math.sqrt(grip);
  const drift=b*1.39*(g.speed/73)**2/grip;
  const pad=road.pads.find(p=>(expert||p.index%2)&&p.d>g.d&&p.d-g.d<max(1,g.speed)*(expert?1.55:1.1));
  const cars=g.vehicles.filter(v=>!v.done && v.d>=g.d-3 &&
    v.d-g.d<(expert?16:9)+max(0,g.speed-v.speed)*(expert?1.18:.67));
  const bend=curve(.57);
  const lanes=expert?[-.89,-.64,-.46,-.32,-.2,0,.2,.32,.46,.64,.89]:[-.7,-.35,0,.35,.7];
  let cost=Infinity, goal=0;
  for(const x of lanes){
    let t=1.25*abs(x-.32*bend)+.72*abs(x-predicted)+.22*abs(x-(prev.goal||0));
    for(const v of cars){
      const dx=abs(x-v.x), rel=clamp((v.d-g.d)/max(g.speed-v.speed,1),0,1);
      if(dx<(expert?.36:.38)) t+=(.42-dx)*11+(1-rel)*2;
    }
    if(pad)t+=abs(x-pad.x)*(expert?2.95:1.8);
    if(t<cost){goal=x;cost=t}
  }
  const interval=expert?1/15:1/4;
  const err=expert?goal-predicted+interval*drift:goal-g.x-.145*g.vx+.27*curve(.12);
  const steer=abs(err)>interval*.5*strength?Math.sign(err):0;
  const risky=[0,.35,.7].some(s=>abs(curve(s))*1.39*((g.speed+6)/73)**2/grip>strength*.92);
  const brake=expert&&risky&&abs(g.x)>.68&&g.x*b<0;
  const boost=!brake&&(expert?(!risky&&g.speed<limit+15&&g.strip<0):g.tank>=40||g.boost);
  return {gas:true,brake,steer,boost,goal};
}
function race(road,car,difficulty,profile,mode='tour'){
  const label=[road.c.name,models[car].name,difficulty,profile,mode].join('/');
  const events={};
  const g=Drive.grid(road,car,mode,difficulty,e=>events[e]=(events[e]||0)+1);
  const solo=mode==='trial';
  assert.equal(g.pack.length,solo?0:7);
  assert.equal(g.place,solo?1:8);
  assert.equal(g.vehicles.length,g.pack.length+g.traffic.length);
  if(solo) assert.equal(g.traffic.length,0);
  const every=profile==='expert'?hz/15:hz/4;
  let u={},off=0,n=0;
  for(;!g.done && n<240*hz;n++) {
    if(n%every===0)u=controls(g,profile,u);
    const before=g.d;
    Drive.update(g,u,dt);
    if(g.off)off++;
    if(!(g.d>=before && g.d<=road.c.length && abs(g.x)<=1.28 && g.tank>=0 && g.tank<=100 &&
          g.speed>=0 && g.speed<130 && g.place>=1 && g.place<=(solo?1:8) && Number.isFinite(g.vx+g.turn)))
      throw Error(label+' invalid state at '+g.time);
  }
  assert.ok(g.done && g.d===road.c.length && g.time>25 && g.time<240,label);
  assert.equal(g.splits.length,3,label);
  assert.ok(0<g.splits[0] && g.splits[0]<g.splits[1] && g.splits[1]<g.time,label);
  assert.equal(g.splits[2],g.time,label);
  assert.equal(events.finish,1,label);
  assert.equal(events.gate,2,label);
  const order=Drive.order(g);
  assert.equal(order.length,solo?1:8,label);
  assert.equal(new Set(order.map(p=>p.id)).size,order.length,label);
  assert.ok(order.every((v,i)=>Number.isFinite(v.time)&&(!i||v.time>=order[i-1].time)),label);
  assert.equal(order[g.place-1].id,7,label);
  assert.equal(order[g.place-1].time,g.time,label);
  const time=g.time;
  tick(g,{},20);
  assert.ok(g.time===time && g.finish>0 && events.finish===1,label+' finish not latched');
  if(solo){
    assert.ok(abs(g.record.length-g.time*10)<=2+dt*10,label+' ghost timing');
    assert.equal(g.record.at(-1)[0],road.c.length*10,label);
    for(let j=0;j<g.record.length;j++){
      const [d,x,yaw]=g.record[j];
      assert.ok(Number.isInteger(d)&&Number.isInteger(x)&&Number.isInteger(yaw)&&
          d>=0 && abs(x)<=1271 && abs(yaw)<=11 && (!j||d>=g.record[j-1][0]),label+' bad ghost frame '+j);
    }
  }else assert.equal(g.record.length,0,label);
  return {name:road.c.name,car,difficulty,profile,time:g.time,place:g.place,
    lead:solo?null:order.find(v=>v.id!==7).time-g.time,bumps:events.bump||0,
    pads:g.boosts,off:100*off/n,passes:g.close};
}

const sweep=[];
for(const profile of ['ordinary','expert','center','gas','boost']){
  for(const difficulty of [0,1,2]){
    const results=[];
    for(let car=0;car<3;car++)for(const r of courses)results.push(race(r,car,difficulty,profile));
    const avg=key=>(results.reduce((a,x)=>a+x[key],0)/results.length).toFixed(2);
    const wins=results.filter(r=>r.place===1);
    const perCar=[0,1,2].map(i=>wins.filter(r=>r.car===i).length);
    console.log(profile.padEnd(8),difficulty,wins.length+'/42 wins',perCar.join('/'),'place',avg('place'),
      'lead',avg('lead')+'s','bumps',avg('bumps'),'strips',avg('pads'),'off road',avg('off')+'%');
    if(process.env.HYPERWAY_REPORT)console.table(results);
    sweep.push(...results);
  }
}
for(const r of courses)for(let car=0;car<3;car++)race(r,car,1,'ordinary','trial');
for(const i of [0,5,13]) {
  const reference=sweep.find(r=>r.profile==='ordinary' && r.difficulty===1 && r.car===1 && r.name===courses[i].c.name);
  assert.deepEqual(race(courses[i],1,1,'ordinary'),reference,'Replay drift at '+i);
}
console.log('PASS all '+sweep.length+' pack races finished, 42 solo ghosts, 3 deterministic replays.');
const losses=sweep.filter(r=>r.profile==='expert'&&r.place>1);
if(losses.length)console.table(losses);
const straightWins=sweep.filter(r=>['gas','boost'].includes(r.profile)&&r.place===1);
if(straightWins.length)console.log('REVIEW no steering won',straightWins);
assert.equal(straightWins.filter(r=>r.difficulty>0).length,0,'No steering should lose on normal and hard');
assert.equal(losses.length,0,'Check whether expert keyboard benchmark can win on every course');
