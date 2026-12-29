// Deterministic, synthetic RIFTBURN pilots. An aim-only player and a pilot
// reading the next half second of hazards. Useful for relative tuning rather
// than a measure of human difficulty. No persistence or network access.
'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const dir=path.resolve(process.argv[2]||process.cwd());
const {Flight,Barrage}=new Function(['barrage.js','flight.js'].map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n')+'\nreturn {Flight,Barrage};')();
const {max,min,abs,round,sin,cos}=Math;
const clip=(x,a,b)=>max(a,min(x,b));
const sets={fresh:[0,0,0,0,0,0],mid:[2,1,1,1,1,1],max:Flight.gear.map(row=>row[2].length)};
function fly(g,level,frame,u){
 if(frame%(level?6:12)!==0)return u;
 const p=g.p;
 let target=370,best=Infinity;
 for(const e of g.enemies){
  if(e.x<p.x||e.hp<=0)continue;
  const score=e.x+1.25*abs(e.y-p.y);
  if(score<best){target=e.y;best=score}
 }
 for(const d of g.loot){
  if(!d.seek&&d.x>p.x-25&&d.x<p.x+338){target=d.y;break}
 }
 let move=clip((target-p.y)/93,-1,1);
 u.swap=g.boss&&g.run.weapons.includes(1)&&g.run.gun!==1;
 u.nova=!!(g.boss&&g.boss.t>2&&g.boss.hp<250&&g.bombs);
 if(level&&g.grace<.36){
  // Sample threats near the flight column, then evaluate steering choices
  // against those threats. Ignoring movement in X deliberately limits skill.
  const threats=[];
  for(const b of g.red){
   if(abs(b.x-p.x)>max(32,b.v*.68))continue;
   const vx=cos(b.a)*b.v;
   const t=abs(vx)>10?(p.x-b.x)/vx:0;
   if(t<-.03||t>.65||abs(p.x-b.x-vx*t)>25)continue;
   const y=b.y+sin(b.a+.5*b.turn*t)*t*(b.v+.5*t*b.accel);
   if(abs(y-p.y)<300)threats.push([max(0,t)+max(0,b.delay),y,b.r+9]);
  }
  for(const b of g.rays){
   let when=b.warn-b.t;
   if(when>.68)continue;
   const y=b.y+(p.x-b.x)*Math.tan(b.a);
   if(abs(y-p.y)<300)for(let t=max(.06,when);t<min(when+b.active,.68);t+=.14)threats.push([t,y,b.width*.5+10]);
  }
  for(const e of g.enemies){
   const t=(e.x-p.x)/260;
   if(t>.7||t<-.1)continue;
   threats.push([max(0,t),e.y,e.r+11]);
  }
  let minPenalty=Infinity;
  for(let j=-8;j<=8;j++){
   const step=j/8;
   let penalty=0;
   for(const [t,y,r] of threats){
    const d=abs(clip(p.y+t*step*422,76,678)-y)-r;
    if(d<0)penalty+=(1-t)*300;
    else if(d<17)penalty+=(17-d)*(1-t)*.98;
   }
   const dest=clip(p.y+step*110,76,678);
   penalty+=.158*abs(target-dest)+.014*abs(dest-374)+.45*abs(u.y-step);
   if(penalty<minPenalty){minPenalty=penalty;move=step}
  }
  if(g.grace<.12&&minPenalty>126&&g.red.length>6)u.nova=true;
 }
 u.focus=!!(g.boss&&g.run.gun===1&&abs(move)<.3);
 u.y=move;
 return u;
}
function stage(s,seed,pilot){
 let hits=0,grab=0,pop=0,nova=0,peak=0,boss=0,volley=0,lastShots=0,spawn=0,firstDrop=0;
 const g=Flight.launch(s,seed,(name,...a)=>{
  if(name==='hit')hits++;
  if(name==='get'){grab++;if(!firstDrop)firstDrop=g.time}
  if(name==='nova')nova++;
  if(name==='pop')pop++;
 });
 const shot=g.bullet,entry=g.spawn;
 g.bullet=function(...args){volley++;return shot(...args)};
 g.spawn=function(...args){spawn++;return entry(...args)};
 let u={x:0,y:0,nova:false,swap:false,focus:false};
 for(let f=0;f<60*360&&!g.end;f++){
  u=fly(g,pilot,f,u);Flight.tick(g,u);u.nova=u.swap=false;
  if(g.mode!=='boss')lastShots=volley;
  peak=max(peak,g.red.length);
  if(f%60===0)assert(Number.isFinite(g.p.y+g.p.x+g.credits+g.run.hp));
 }
 assert(g.end,'No outcome by six minutes');
 if(g.boss)boss=+g.boss.t.toFixed(1);
 const old=s.cash;Flight.bank(s,g,g.end==='won');
 assert(s.cash>=old);
 const nextCash=s.cash;Flight.bank(s,g,g.end==='won');assert.equal(s.cash,nextCash);
 return {sector:g.i+1,won:g.end==='won'?1:0,firstDrop:+firstDrop.toFixed(1),spawn,kills:g.series,hp:g.run.hp,shield:g.run.shield,hits,grab,nova,boss,cash:s.cash-old,peak,shots:volley-lastShots};
}
function testSet(set,pilot,seed,hard){
 const s=Flight.newSave();
 s.up=[...sets[set]];s.run=Flight.fresh(s,hard);
 const stages=[];
 for(let i=0;i<9;i++){
  s.run.i=i;
  const out=stage(s,seed+i,pilot);stages.push(out);
  if(i===8)break;
  if(!out.won)break;
  const order=[2,11,1,6,0,10,7,4,3,9,5,8];
  assert(Flight.choose(s,order.find(id=>s.run.offer.includes(id))));
 }
 assert(!s.run);
 return stages;
}
function isolated(set,pilot,seed,hard){
 const out=[];
 for(let i=0;i<9;i++){
  const s=Flight.newSave();s.up=[...sets[set]];s.run=Flight.fresh(s,hard);s.run.i=i;
  out.push(stage(s,seed+i,pilot));
 }
 return out;
}
const count=Number(process.argv[3]||2),mode=process.argv[4]||'tour',hard=process.argv.includes('--hard');
// Run both full attack phases even when a high-damage pilot would skip some.
// This measures attack load, not a claim that every path is humanly dodgeable.
function pressure(i,hard,seed){
 const s=Flight.newSave();s.run=Flight.fresh(s,hard);s.run.i=i;
 const g=Flight.launch(s,seed),dt=1/60;
 const kinds=new Set(),colors=new Set();
 const enemy=g.spawn,shot=g.bullet,beam=g.beam;
 let waves=0,shots=0,rays=0,peak=0;
 g.spawn=(k,...args)=>{kinds.add(k);waves++;return enemy(k,...args)};
 g.bullet=(x,y,a,v,r,c,opts)=>{
  assert([x,y,a,v,r,c].every(Number.isFinite)&&v>0&&r>0&&Number.isInteger(c)&&c>=0&&c<4);
  colors.add(c);shots++;shot(x,y,a,v,r,c,opts);
 };
 g.beam=(x,y,a,w,warn,active,c)=>{
  assert([x,y,a,w,warn,active,c].every(Number.isFinite)&&warn>=.9&&active>0);
  rays++;beam(x,y,a,w,warn,active,c);
 };
 function step(){
  peak=max(g.red.length,peak);
  g.red=g.red.filter(b=>{
   if(b.delay>0){b.delay-=dt;return true}
   b.a+=b.turn*dt;b.v+=b.accel*dt;b.x+=cos(b.a)*b.v*dt;b.y+=sin(b.a)*b.v*dt;b.life-=dt;
   assert(Number.isFinite(b.x+b.y+b.life));
   return b.x>=-80&&b.x<=1400&&b.y>=-80&&b.y<=800&&b.life>0;
  });
 }
 for(let f=1;f<=g.duration*60;f++){
  g.time=f*dt;g.p.y=365+170*sin(g.time*1.34);Barrage.wave(g,dt);
  for(const e of g.enemies){
   e.t+=dt;Barrage.move(g,e,dt);
   assert(Number.isFinite(e.x+e.y+e.r+e.hp));
  }
  g.enemies=g.enemies.filter(e=>e.x>=-80);step();
 }
 const waveShots=shots;assert(waves>0&&waveShots>0);
 const boss={x:1420,y:360,hp:100,max:100,r:96,phase:0,t:0};g.red=[];
 let first=0;
 for(let f=1;f<=44*60;f++){
  if(f===22*60){boss.hp=49;first=shots-waveShots;g.red=[]}
  g.time+=dt;g.p.y=boss.y;boss.t=f*dt;Barrage.boss(g,boss,dt);
  assert(Number.isFinite(boss.x+boss.y));step();
 }
 const rage=shots-waveShots-first;assert(first>0&&rage>0);
 return {sector:i+1,kinds:[...kinds],waves,waveShots,first,rage,rays,peak,colors:colors.size};
}
if(mode==='patterns'){
 const data=Flight.map.map((_,i)=>pressure(i,hard,963));
 assert.equal(new Set(data.flatMap(r=>r.kinds)).size,16);
 console.table(data.map(r=>({...r,kinds:r.kinds.length})));
 process.exitCode=0;
}else
for(let pilot=0;pilot<=1;pilot++){
 for(let set of Object.keys(sets)){
  const results=[];
  for(let j=0;j<count;j++)results.push((mode==='isolated'?isolated:testSet)(set,pilot,963+j*1963,hard));
  console.log(pilot?'dodge':'aim',set,'stages cleared',results.map(r=>r.reduce((a,b)=>a+b.won,0)).join(' '));
  if(process.argv.includes('--verbose'))console.table(results[0]);
 }
}
