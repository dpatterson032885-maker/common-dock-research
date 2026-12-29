// Node-only seeded roaming regression. Run as node pace-check.cjs <game-directory>.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(process.argv[2]||__dirname);
let seed=963,draws=0;
const rng=Object.create(Math);
rng.random=()=>{draws++;return (seed=seed*16807%2147483647)/2147483647};
const {Book,Atlas,V}=new Function('Math',['book','atlas','rules'].map(n=>fs.readFileSync(path.join(dir,n+'.js'),'utf8')).join('\n')+';return {Book,Atlas,V:Vale}')(rng);
const fresh=()=>V.create([0,1,3,5],[1,0,4,2,5,3],1);
const pace=[[40,70,100],[24,42,60],[14,26,38]];
assert.deepEqual(V.travelPace,['Occasional','Classic','Frequent']);
const floors=[],rooms=['main','a','b','c'];
let bosses=0;
for(let chapter=0;chapter<9;chapter++){
 const s=fresh();s.chapter=chapter;
 const road=V.prepareRoad(s);assert.equal(road.pace,1);assert(road.left>=16&&road.left<=36);
 const town=JSON.stringify(road),before=draws;
 for(let i=0;i<300;i++)assert.equal(V.roadStep(s),null);
 assert.equal(draws,before);assert.equal(JSON.stringify(road),town);
 for(const zone of rooms){
  s.zone=zone;road.left=1;V.prepareRoad(s,true);assert.equal(road.left,8);
  for(let steps=0;steps<50;steps++)assert.equal(V.roadStep(s,true),null);
  assert.equal(road.left,1);assert.equal(V.roadStep(s,false).type,'enemy');
  for(let floor=0;floor<Atlas.floors(zone);floor++){
   floors.push({chapter,zone,floor});
   const l=Atlas.build(chapter,zone,floor),guardian=l.objects.filter(o=>o.type==='boss');
   assert(!l.objects.some(o=>o.type==='enemy'),'A staged enemy remains');
   assert.equal(guardian.length,+(floor===Atlas.floors(zone)-1));
   if(!guardian.length)continue;
   s.floor=floor;
   const original=JSON.stringify(road);
   const b=V.start(s,guardian[0]);bosses++;
   assert(b.boss);assert.equal(b.big,zone==='main');assert(b.foes[0].master);assert.equal(b.foes.length,1+Number(b.big&&chapter>=2));
   assert.equal(V.act(b,'run'),false);assert.equal(JSON.stringify(road),original);
   const idx=rooms.indexOf(zone)-1;
   if(b.big){
    assert.equal(b.foes[0].name,Book.chapters[chapter].boss);assert(b.foes[0].chief);
    if(b.foes[1])assert.equal(Math.floor(b.foes[1].idx/3),chapter);
   }else{
    assert.equal(b.foes[0].idx,3*chapter+idx);
    assert.equal(b.foes[0].name,['Elder ','Ivory ','Dread '][idx]+V.foes[3*chapter+idx]);
   }
  }
 }
}
assert.equal(floors.length,135);assert.equal(bosses,36);
let encounters=0;
for(const [p,[min,mean,max]] of pace.entries()){
 let count=0,total=0,observed=new Set();
 const s=fresh(),r=V.prepareRoad(s);
 V.setPace(s,p);assert.equal(r.pace,p);r.left=1;
 for(const field of floors){
  Object.assign(s,field);
  const limit=s.chapter===0?(s.zone==='main'&&s.floor===0?1:s.floor<2?2:3):3;
  const species=new Set(),sizes=new Set();
  for(let k=0;k<300;k++){
   const left=r.left,last=r.last;
   for(let n=1;n<left;n++)assert.equal(V.roadStep(s),null);
   assert.equal(r.left,1);
   const o=V.roadStep(s);assert.equal(o.type,'enemy');
   assert(o.pack.length>0&&o.pack.length<=limit);sizes.add(o.pack.length);
   for(const idx of o.pack){
    assert(Number.isInteger(idx)&&Math.floor(idx/3)===s.chapter);
    species.add(idx);
   }
   assert.equal(r.last,[...o.pack].sort((a,b)=>a-b).join('-'));assert.notEqual(r.last,last,'Repeated the same group');
   if(k===0){
    const b=V.start(s,o);assert(!b.boss);
    assert.deepEqual(b.foes.map(e=>e.idx),o.pack);
    assert.deepEqual(b.foes.map(e=>e.name),o.pack.map(i=>V.foes[i]));
   }
   assert(Number.isSafeInteger(r.left)&&r.left>=min&&r.left<=max);
   observed.add(r.left);total+=r.left;count++;
  }
  assert.equal(species.size,3);assert.equal(sizes.size,limit);
 }
 assert.equal(observed.size,max-min+1);
 assert(Math.abs(total/count-mean)<0.25,'Wrong mean for '+V.travelPace[p]);
 encounters+=count;
 console.log(V.travelPace[p],count,'intervals',Math.min(...observed),Math.max(...observed),'mean',(total/count).toFixed(3));
}
// A constant source forces the fifth-reroll escape, even in the starter dungeon.
rng.random=()=>0;
for(let chapter=0;chapter<9;chapter++){
 const s=fresh();Object.assign(s,{chapter,zone:'main'});
 const r=V.prepareRoad(s);
 for(let i=0;i<20;i++){
  const previous=r.last;r.left=1;
  const o=V.roadStep(s);assert.notEqual(r.last,previous);
  assert(o.pack.every(n=>Math.floor(n/3)===chapter))
 }
}
console.log('PASS',encounters,'random packs, all 135 floors, 36 fixed guardians, safe towns, sanctuary holds and forced rerolls.');
