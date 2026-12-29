// Run this offline with node. Pass the relative path to atlas.js if the script is outside the game directory.
const strict=require('node:assert/strict');
const Atlas=new Function(require('node:fs').readFileSync(process.argv[2]||'atlas.js','utf8')+';return Atlas;')();
let objects=0,maps=0,enemy=0,levers=0,chests=0,stories=0,visited=0,failures=0,walkNodes=0;
for(let ch=0;ch<9;ch++)for(const z of ['hub','main','a','b','c'])for(let f=0;f<Atlas.floors(z);f++){
 const l=Atlas.build(ch,z,f),copy=Atlas.build(ch,z,f),n=t=>l.objects.filter(o=>o.type===t).length;
 strict.deepEqual(l.grid,copy.grid);strict.deepEqual(l.objects,copy.objects);
 strict.equal(n('entry'),z==='hub'?4:0);strict.equal(n('travel'),z==='hub'?1:0);
 if(z==='hub'){
  strict.equal(n('npc'),4);strict.equal(n('door'),l.houses.length);
  for(const d of l.objects.filter(o=>o.type==='door'))strict(l.walk(d.x,d.y+1))
 }
 else{
  strict.equal(n('lore'),1);strict.equal(n('enemy'),0);
  strict(n('switch')>=1&&n('switch')<=3);strict(n('chest')>=2);
  strict.equal(n('boss'),Number(f+1===Atlas.floors(z)));
  strict.equal(n('next')+n('boss'),1);strict.equal(n('back'),1)
 }
 const key=xy=>xy.x+xy.y*l.w;
 const obstacles=new Set(l.objects.map(key));
 strict(!obstacles.has(key(l.start)));strict.equal(obstacles.size,l.objects.length);strict(l.walk(l.start.x,l.start.y));
 const q=[key(l.start)],reachable=new Set(q);
 for(const i of q)for(const delta of [-1,1,l.w,-l.w]){
  const j=i+delta;
  if(reachable.has(j)||!l.walk(j%l.w,Math.floor(j/l.w)))continue;
  reachable.add(j);if(!obstacles.has(j))q.push(j)
 }
 for(const obj of l.objects){
  strict(reachable.has(key(obj)),'No reachable tile adjacent to '+obj.id);objects++;
  strict(l.walk(obj.x,obj.y));
 }
 const chart=Atlas.chart(l,{map:'full'});
 for(let y=0;y<l.h;y++)for(let x=0;x<l.w;x++){
  const tile=Atlas.pick(l,{map:'full'},chart.x+(x+.5)*chart.s,chart.y+(y+.5)*chart.s);
  strict.equal(tile.x,x);strict.equal(tile.y,y);
  if(!l.walk(x,y))continue;
  walkNodes++;
  if(!reachable.has(key({x,y})))failures++;
  for(const [width,height] of [[512,288],[280,288],[154,288],[512,216],[512,144]]){
   const view={x,y,width,height},cut=(288-height)/2;
   const mini=Atlas.chart(l,view);strict(mini.y>=cut&&mini.y+mini.height<=288-cut);
   const extra=Math.round((512-width)/2);
   const u=Math.min(l.w*24-512+extra,Math.max(-extra,x*24+12-256));
   const v=Math.min(l.h*24-288+cut,Math.max(-cut,y*24+12-144-(z==='hub'?32:0)));
   const px=x*24+12-u,py=y*24+12-v;
   strict(px>=extra&&px<=512-extra);strict(py>=cut&&py<=288-cut);
   const a=Atlas.pick(l,view,px,py);
   strict.equal(a.x,x);strict.equal(a.y,y)
  }
 }
 maps++;enemy+=n('enemy');levers+=n('switch');chests+=n('chest');stories+=n('lore');visited+=reachable.size;
}
strict.equal(failures,0,"There are unreachable tiles behind solid objects");
console.log({objects,maps,enemy,levers,chests,stories,visited,walkNodes,behindObstacles:failures})
