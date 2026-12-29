const assert = require('node:assert/strict');
const Arena = new Function(require('node:fs').readFileSync(require('node:path').join(__dirname,'../dist/client/astral-echo/convergence/engine.js'),'utf8')+';return Arena')();
function simulate(seed,mode,max=240){
  const events={};let first=0,human=0;
  const g=Arena.create({seed,endless:mode==='endless',bots:[mode==='ai',true,true,true],onEvent:e=>{
      events[e.type]=(events[e.type]||0)+1;
      if(e.type==='drain'&&e.seat===0&&!first)first=g.t;
      if(e.type==='out'&&e.seat===0&&!human)human=g.t;
    }});
  let stuck=0,maxspeed=0,anchor=[],largest=0;
  for(let n=0;n<max*120&&g.winner===null;n++){
    const mask=mode==='smash'?(n%36<14?3:0):mode==='hold'?3:0;
    g.step([mask]);
    g.balls.forEach(b=>{
      const x=Math.abs(b.x),y=Math.abs(b.y);
      if(!(x<615&&y<615&&Math.min(x,y)<251))throw Error(JSON.stringify({seed,n,b}));
      if(!anchor[b.id]||Math.hypot(b.x-anchor[b.id].x,b.y-anchor[b.id].y)>48||b.delay>0)anchor[b.id]={x:b.x,y:b.y,t:g.t};
      const still=g.t-anchor[b.id].t;
      if(still>largest)largest=still;
      if(still>4){if(!stuck)console.log('STUCK',mode,seed,n,Math.round(b.x),Math.round(b.y));stuck++}
      maxspeed=Math.max(maxspeed,Math.hypot(b.vx,b.vy));
    });
  }
  if(mode==='endless')assert.equal(g.winner,null);
  if(g.winner!==null)assert.equal(g.players.filter(p=>p.lives>0).length,1);
  return {seed,t:g.t,w:g.winner,first,human,stuck,largest,maxspeed,...events};
}
for(const mode of ['ai','idle','smash','hold','endless']){
  const result=Array.from({length:mode==='endless'?10:35},(_,i)=>simulate(i+1,mode));
  const mean=k=>Math.round(result.reduce((sum,item)=>sum+(item[k]||0),0)/result.length);
  const max=k=>Math.max(...result.map(r=>r[k]||0));
  console.log({mode,games:result.length,avgT:mean('t'),maxT:max('t'),wins:result.filter(r=>r.w===0).length,unfinished:result.filter(r=>r.w===null).length,
               life:mean('first'),human:mean('human'),hit:mean('hit'),flip:mean('flip'),maxspeed:max('maxspeed'),stuck:max('stuck'),still:max('largest')});
}
// Same seed and control sequence should emit the same game and event stream.
function replay() {
  const events=[];
  const g=Arena.create({seed:37,onEvent:e=>events.push(e)});
  for(let n=0;n<2000;n++)g.step([(n>>4)&3]);
  return {events,balls:g.balls,players:g.players};
}
assert.deepEqual(replay(),replay());
for(let i=0;i<4;i++){
  const events=[];
  const g=Arena.create({seed:654,bots:[false,false,false,false],onEvent:e=>events.push(e)});
  const b=g.balls[0];
  function shoot(v) {
    const vel=Arena.world(i,0,240);
    Object.assign(b,Arena.world(i,0,v),{vx:vel.x,vy:vel.y,delay:0,owner:(i+1)%4});
    g.step();
  }
  shoot(585);
  assert.equal(g.players[i].lives,2);
  assert.equal(g.players[(i+1)%4].score,500);
  assert(g.players[i].guard>0 && b.delay>0);
  shoot(550);
  assert(events.some(e=>e.type==='save'&&e.seat===i));
  assert(Arena.local(i,b.vx,b.vy).y<0);
  g.players[i].guard=0;
  g.players[i].lives=1;
  shoot(585);
  assert.equal(g.players[i].lives,0);
  shoot(550);
  assert(Arena.local(i,b.vx,b.vy).y<0);
  assert.equal(g.players[i].lives,0);
}
console.log('Stable replays and all four drain, guard, elimination and closed gate checks passed.');
