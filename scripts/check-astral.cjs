// Node-only Astral Echo tests. Run with [trials per mode] [seconds per trial].
// Only the game simulation is loaded. No browser, site service or network required.
const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
function code(){
 if(fs.existsSync(path.join(__dirname,'core.js')))
  return ['math','core','vault','tiers','tracks'].map(n=>read(n+'.js')).join('\n');
 const game=read('../dist/client/astral-echo/table.js');
 function section(from,to){
  const a=game.indexOf(from),b=game.indexOf(to,a);
  if(a<0||b<a)throw Error('Missing game section '+from);
  return game.slice(a,b)
 }
 return section('// Five simultaneous','// Playfield rendering')+'\n'+
        section('// Starfall.','// Only explicit player submissions')
}
const environment=`
'use strict';
const initialized=false,beginRanked=()=>{},audioCtx=null,
 document={getElementById:()=>({classList:{remove(){},add(){},toggle(){}},style:{}})};
const localStorage={getItem:()=>null,setItem(){}},matchMedia=()=>({matches:false});
`;
const trials=Number(process.argv[2]||6),seconds=Number(process.argv[3]||180);
if(!Number.isInteger(trials)||trials<1||!Number.isFinite(seconds)||seconds<=0)throw Error('Expected positive trial count and duration');
new Function('trials','seconds',environment+code()+'\n('+checks.toString()+')()')(trials,seconds);

function checks(){
 const dt=1/180;
 let test='defaults',tick=0,errors=0,stats=null;
 function expect(ok,msg,b){
  if(!ok&&++errors<=8)console.error(test,'t='+tick/180,msg,b&&[b.x,b.y,b.vx,b.vy,b.rail,b.z])
 }
 function seed(n){
  return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
 }
 function start(name,infinite,watch,n=120){
  test=name;tick=0;zen=infinite;pilot=watch;found=[];sfxOn=false;
  Math.random=rand=seed(n);reset();launch()
 }
 expect(zen&&!pilot&&!ranked(),'Default must be endless Journey');
 start('arcade',false,false);
 expect(ranked()&&sim.lives===3&&sim.orbit===1,'Arcade initial state');
 sim.mode='paused';const frozen=JSON.stringify(sim);step(dt);
 expect(JSON.stringify(sim)===frozen,'Pause mutated the game');sim.mode='live';
 const drain=()=>{sim.save=sim.extra=0;sim.balls=[seedBall(360,H+40,0,1)];step(dt)};
 for(let left=2;left>=0;left--){
  drain();
  expect(sim.lives===left&&sim.mode===(left?'ready':'over'),'Lost puck accounting');
  if(left)launch()
 }
 launch();expect(sim.mode==='live'&&sim.score===0&&sim.lives===3,'Arcade restart');
 sim.elapsed=180*180-1;
 for(let i=0;i<180;i++)step(dt);
 expect(sim.mode==='live'&&ranked()&&sim.lives===3,'Arcade stopped at three minutes');
 for(const watch of [true,false]){
  start(watch?'watch':'journey',!watch,watch);
  sim.elapsed=180*180-1;
  for(let i=0;i<200;i++)step(dt);
  expect(!ranked()&&sim.mode==='live','Unexpected ranking or timeout')
 }
 const lives=sim.lives;
 for(let i=0;i<9;i++){
  drain();expect(sim.mode==='live'&&sim.balls.length&&sim.lives===lives,'Endless feed failed')
 }
 for(const [mouth,y,track] of [[-161,277,1],[-132,535,2]]){
  for(const side of [-1,1]){
   start('route '+track+' side '+side,true,false);
   const x=side>0?mouth:720-mouth,b=seedBall(x,y,0,-500);sim.balls=[b];
   const caught=tryTrack(b);
   expect(caught&&b.rail===side*track,'Intake missed',b);
   expect(!tryTrack(b),'Rider was captured twice',b);
   let peak=0;
   for(tick=0;tick<4*180&&b.rail;tick++){
    const prev=[b.x,b.y,b.z];
    step(dt);peak=Math.max(peak,(track===1?1:-1)*(b.z||0));
    expect(Math.hypot(b.x-prev[0],b.y-prev[1],b.z-prev[2])<10,'Discontinuous track',b);
    expect(sim.balls.includes(b)&&Number.isFinite(b.x+b.y+b.z),'Lost rider',b)
   }
   expect(peak>R,'Incorrect travel depth',b);
   expect(!b.rail&&Math.abs(b.z||0)<.01&&b.gate>0&&(b.x-360)*side>0&&Math.hypot(b.vx,b.vy)>0,'Bad route exit',b);
   expect(!tryTrack(b),'Exit loops back into its own intake',b);
   expect(sim.score>0,'Route missing its reward')
  }
 }
 start('skyway jackpot',false,false);
 for(const x of [-161,881]){
  const b=seedBall(x,277,0,-500);sim.balls=[b];tryTrack(b);
  for(let j=0;j<4*180&&b.rail;j++)step(dt)
 }
 expect(sim.lives===3,'Skyway restored a life in Arcade');
 for(const side of [-1,1]){
  start('starfall fork',true,false);
  beginRain();sim.starTime=9;
  const b=seedBall(360,439,-side*400,55);sim.balls=[b];
  expect(takeHatch(b),'Open hatch missed');
  down[side<0?0:1].add('test');
  for(tick=0;tick<3*180&&b.rail;tick++)step(dt);
  expect(!b.rail&&(b.x-360)*side>0&&b.z===0,'Incorrect chosen tunnel exit',b)
 }
 start('supernova',true,false);
 for(let i=0;i<7;i++)milestone();
 expect(sim.level===7,'Final stage missing');
 const before=sim.score;
 for(tick=0;tick<180*60&&sim.orbit===1;tick++)step(dt);
 expect(sim.orbit===2&&sim.level===0&&sim.score>=before&&sim.mode==='live','Journey failed to repeat without a reset');
 if(errors)throw Error(errors+' directed test failures');
 console.log('PASS · Endless feed, three-puck Arcade without a clock, pause, both tracks in both directions, and second orbit.');

 // Instrument before drain filtering to catch accidental losses at the old table bounds.
 const advance=moveBall,hit=touch,lost=lose;
 touch=(kind,...args)=>{
  stats.hits[kind]=(stats.hits[kind]||0)+1;
  return hit(kind,...args)
 };
 lose=()=>{stats.drains++;return lost()};
 const tracked=new WeakMap();
 moveBall=(b,h)=>{
  advance(b,h);
  expect(Number.isFinite(b.x+b.y+b.vx+b.vy),'Non-finite movement',b);
  if(!b.rail&&b.y<945)expect(b.x>=-305&&b.x<=1025&&b.y>=1,'Wall breach before filtering',b);
  if(b.y<945)stats.survivors.push(b)
 };
 for(const style of ['idle','arcade','journey','watch']){
  let full=0,repeat=0,ended=0,highest=0,longest=0,peakSpeed=0,drains=0;
  const hits={},stages=chapters.map(()=>0);
  for(let n=1;n<=trials;n++){
   const k=98307*n,r=seed(k+128),until=[0,0],seen=new Set([0]);
   stats={hits,drains:0,survivors:[]};
   start(style+' seed '+k,style==='journey',style==='watch',k);
   let count=1;
   for(tick=0;tick<seconds*180&&sim.mode!=='over';tick++){
    if(sim.mode==='ready')launch();
    if(style==='arcade'||style==='journey'){
     for(let j=0;j<2;j++)if(tick>=until[j]){
      down[j].delete(1);
      if(r()<.013){down[j].add(1);until[j]=tick+8+Math.floor(38*r())}
     }
     if(r()<.002&&sim.charge>=100)pulse()
    }
    const points=sim.score,orbit=sim.orbit,reserve=sim.lives;
    stats.survivors.length=0;step(dt);
    expect(sim.orbit===orbit||sim.orbit===orbit+1,'Bad circuit counter');
    expect(Number.isSafeInteger(sim.score)&&sim.score>=points,'Invalid score');
    seen.add(sim.level);
    for(const b of stats.survivors)expect(sim.balls.includes(b),'Unexpected puck removal',b);
    if(zen)expect(sim.mode==='live','Journey interrupted');
    if(ranked())expect(sim.lives>=0&&sim.lives<=reserve,'Ineligible extra puck');
    if(sim.mode!=='live')continue;
    count=Math.max(count,sim.balls.length);
    expect(sim.balls.length>=1&&sim.balls.length<=3,'Unexpected puck count');
    for(const b of sim.balls){
     expect(b.x>=-340&&b.x<=1060&&b.y>0&&b.y<=H+R,'Outside field',b);
     const v=Math.hypot(b.vx,b.vy);
     const last=tracked.get(b)||{x:b.x,y:b.y,hold:0,fast:0};
     if(!tracked.has(b))tracked.set(b,last);
     // A collision can exchange energy between pucks just after the speed cap.
     // Permit one such step, never unchecked acceleration or a persistent overspeed.
     if(!b.rail&&!(b.aim>0)){
      peakSpeed=Math.max(peakSpeed,v);
      last.fast=v>1700?last.fast+1:0;
      expect(v<2800&&last.fast<3,'Runaway speed',b)
     }else last.fast=0;
     if(Math.hypot(last.x-b.x,last.y-b.y)>38){last.x=b.x;last.y=b.y;last.hold=0}
     else last.hold+=dt;
     longest=Math.max(longest,last.hold);
     if(last.hold>3.5){expect(false,'Puck stuck for 3.5 s',b);last.hold=0}
    }
   }
   if(ranked())expect((sim.mode==='over')===(sim.lives===0),'Arcade should end only at zero pucks');
   for(const i of seen)stages[i]++;
   repeat+=+(sim.orbit>1);full+=+(count>=3);ended+=+(sim.mode==='over');
   highest=Math.max(highest,sim.orbit);drains+=stats.drains;
  }
  console.log(style,JSON.stringify({trials,seconds,ended,drains,stages,repeat,highest,full,longest:+longest.toFixed(2),peakSpeed:Math.round(peakSpeed),hits}))
 }
 if(errors)throw Error(errors+' playtest failures');
 console.log('PASS · '+trials*4+' seeded physics trials.');
}
