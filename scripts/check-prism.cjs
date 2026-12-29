'use strict';
const assert=require('node:assert/strict');
const Arena=new Function(require('node:fs').readFileSync(require.resolve('../dist/client/prism-siege/engine.js'),'utf8')+'\nreturn Arena;')();
const NONE=[false,false,false,false];
function testSeat(i,teams=false){
  const events=[];
  const g=Arena.create({seed:7721,teams,bots:NONE,onEvent:e=>events.push(e)});
  const b=g.balls[0],k=Arena.corners[i],p=g.players[i];
  function aim(d,a=k.a+Math.PI/4,owner=(i+1)%4,pierce=0){
    Object.assign(b,{x:k.x+d*Math.cos(a),y:k.y+d*Math.sin(a),
      vx:-660*Math.cos(a),vy:-660*Math.sin(a),owner,pierce,safe:-1,push:0,passed:0});
  }
  function step(mask,ticks=1){
    const inputs=[0,0,0,0];inputs[i]=mask;
    for(let n=0;n<ticks;n++)g.step(inputs);
  }
  const center=p.a;
  step(1,40);assert(p.a<center);
  step(2,80);assert(p.a>center);
  assert(p.a+p.half<=k.a+Math.PI/2);
  p.a=center;p.v=0;
  step(3);step(0,18);assert(p.half>.27&&p.charged&&p.boost>0);
  for(const player of g.players)player.score=0;for(const cell of g.bricks)cell.alive=true;
  aim(390);step(0);
  assert.equal(b.pierce,2);assert.equal(b.owner,i);
  assert.equal(p.charged,false);assert.equal(p.score,10);
  aim(390);step(0);
  assert.equal(b.pierce,0);assert.equal(p.score,20);
  step(3,210);assert.equal(p.boost,0);assert(p.cool>0);
  assert.equal(events.filter(e=>e.type==='boost').length,1);
  const incoming=(i+1)%4;
  const tile=g.bricks.find(h=>h.alive&&h.seat===i&&h.row===0);
  const t=(tile.a0+tile.a1)/2;
  aim(320,t);step(0);
  assert.equal(tile.alive,false);assert.equal(g.players[incoming].score,50);
  assert(b.vx*Math.cos(t)+b.vy*Math.sin(t)>0);
  if(teams){
    const ally=(i+2)%4;
    const intact=g.bricks.find(h=>h.alive&&h.seat===i&&h.row===0);
    aim(320,(intact.a0+intact.a1)/2,ally);step(0);
    assert.equal(intact.alive,true);
    aim(146,center,ally);step(0);assert.equal(p.lives,3);
  }
  // Fire into a fresh pair of layers, checking rotation, piercing and core damage.
  const before=g.bricks.filter(h=>h.alive).length;
  aim(320,center+.057,incoming,2);
  step(0,37);
  assert.equal(before-g.bricks.filter(h=>h.alive).length,2);
  assert.equal(b.pierce,0);assert.equal(p.lives,2);
  assert(p.guard>0);
  aim(146);step(0);assert.equal(p.lives,2);
  p.guard=0;aim(146);step(0);assert.equal(p.lives,1);
  p.guard=0;aim(146);step(0);assert.equal(p.lives,0);
  assert.equal(g.bricks.filter(h=>h.seat===i&&h.alive).length,0);
  const hits=events.filter(e=>e.type==='hit').length;
  aim(390);step(0,70);
  assert.equal(events.filter(e=>e.type==='hit').length,hits);
  assert.equal(events.filter(e=>e.type==='core').length,3);
  assert.equal(events.filter(e=>e.type==='out').length,1);
}
for(let i=0;i<4;i++)for(const teams of [false,true])testSeat(i,teams);
// Recharge requires a fresh button press. Holding both buttons is safe.
{
  const g=Arena.create({bots:NONE});
  const p=g.players[0];
  g.step([3]);
  for(let n=1;n<=960;n++){
    g.step([3]);
    if(n===180)assert.equal(p.boost,0);
  }
  assert.equal(p.cool,0);assert(!p.charged);
  g.step([0]);g.step([3]);
  assert(p.charged&&p.cool===8);
}
// A teammate's shot must leave even when enclosed by intact armor.
{
  const g=Arena.create({teams:true,bots:NONE}),b=g.balls[0];
  Object.assign(b,{x:-490,y:490,vx:-430,vy:430,owner:2});
  for(let n=0;n<80;n++)g.step();
  assert.equal(g.bricks.filter(h=>!h.alive).length,0);
  assert.equal(g.players[0].lives,3);
  assert(Math.hypot(b.x+Arena.B,b.y-Arena.B)>Arena.ORBIT);
}
function replay(){
  const events=[];
  const g=Arena.create({seed:943517,onEvent:e=>events.push(e)});
  for(let n=0;n<4800;n++)g.step([(n>>5)&3]);
  assert.equal(g.balls.length,3);
  assert.equal(events.filter(e=>e.type==='launch').length,2);
  const snap=JSON.parse(JSON.stringify(g.snapshot()));
  const guest=Arena.create({seed:55,teams:true});
  const start=guest.balls[0].x;
  guest.apply(snap,.5);
  assert(Math.abs(guest.balls[0].x-(start+g.balls[0].x)*.5)<1e-10);
  guest.apply(snap);assert.deepEqual(guest.snapshot(),g.snapshot());
  for(let n=0;n<1300;n++){
    g.step([n%4]);guest.step([n%4]);
  }
  assert.deepEqual(guest.snapshot(),g.snapshot());
  return {snap:g.snapshot(),events};
}
assert.deepEqual(replay(),replay());
function simulate(seed,mode){
  const bots=[true,true,true,true];
  if(mode==='idle'||mode==='switch')bots[0]=false;
  const events={};
  const g=Arena.create({seed,teams:mode==='team',bots:mode==='hold'?NONE:bots,
    onEvent:e=>{events[e.type]=(events[e.type]||0)+1}});
  const anchors=[];
  let still=0,top=0;
  for(let n=0;g.winner===null&&n<120*360;n++){
    if(mode==='switch'&&n%756===0)g.bots[0]=!g.bots[0];
    g.step(mode==='switch'?[(n>>4)&3]:mode==='hold'?[1,2,3,1]:NONE);
    if(n%120===0||g.winner!==null){ const frame={...g.snapshot(),wins:[0,0,0,0]};assert(Arena.valid(frame));assert(JSON.stringify(frame).length<4096) }
    for(const b of g.balls){
      if(!(Math.abs(b.x)<=Arena.B-Arena.R&&Math.abs(b.y)<=Arena.B-Arena.R))throw Error('Out of bounds '+JSON.stringify({seed,n,b}));
      const speed=Math.hypot(b.vx,b.vy);top=Math.max(top,speed);
      if(!(speed>599&&speed<=1100.001))throw Error('Velocity '+JSON.stringify({seed,n,b}));
      const a=anchors[b.id];
      if(!a||(b.x-a.x)**2+(b.y-a.y)**2>60**2)anchors[b.id]={x:b.x,y:b.y,t:g.t};
      still=Math.max(still,g.t-anchors[b.id].t);
    }
  }
  assert(still<1.5,JSON.stringify({seed,mode,still}));
  assert(g.winner!==null,JSON.stringify({seed,mode,events}));
  assert.equal(events.win,1);
  const survivors=g.players.filter(p=>p.lives>0);
  assert(survivors.some(p=>p.seat===g.winner));
  if(g.teams)assert(survivors.every(p=>(p.seat&1)===(g.winner&1)));
  else assert.equal(survivors.length,1);
  const snap=g.snapshot();
  g.step([3,3,3,3]);assert.deepEqual(g.snapshot(),snap);
  return {t:g.t,winner:g.winner,still,top,...events};
}
for(const mode of ['bots','idle','team','switch','hold']){
  const data=Array.from({length:Number(process.argv[2])||25},(_,i)=>simulate(i+1,mode));
  const max=k=>Math.max(...data.map(r=>r[k]));
  const mean=k=>Math.round(data.reduce((t,r)=>t+r[k],0)/data.length);
  console.log({mode,matches:data.length,mean:mean('t'),longest:Math.round(max('t')),still:max('still').toFixed(2),
    speed:Math.round(max('top')),bricks:mean('brick'),hits:mean('hit'),wins:data.filter(r=>r.winner===0).length});
}
console.log('Rotations, boosts, breaches, friendly protection, eliminations, replay and snapshot tests passed.');
