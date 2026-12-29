#!/usr/bin/env node
/* Static traversal audit. Usage: node verify-levels.cjs [path-to-levels.js]
 * Jumps use conservative air speed with 12px margins. Assumes the player
 * can wait for a lift at mid-cycle, vents to close and enemies to clear.
 * Sweep leaps against overhead landings and permanently dangerous spots.
 * Ignore combat and moving-platform timing. No dash or second jump.
 */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const window={};
vm.runInNewContext(fs.readFileSync(process.argv[2]||path.join(__dirname,'levels.js'),'utf8'),{window});
const {build,name}=window.Paths;
const gravity=710, speed=114, jump=334, spring=485, margin=12;
function flight(a,b,v){
 const d=v*v+2*gravity*(b-a);
 return d<0?NaN:(v+Math.sqrt(d))/gravity
}
function graph(map){
 const nodes=[],holes=map.hazards.filter(h=>h.type!=='jet');
 const springs=map.things.filter(o=>o.type==='spring');
 const cuts=map.things.filter(o=>o.type==='bell').map(o=>o.gate);
 for(const p of map.plats){
  let ranges=[[p.x,p.x+p.w]];
  for(const h of holes.concat(cuts.map(x=>({x,w:0,y:p.y,type:'gate'})))){
   if(h.y<p.y-48||h.y>p.y+10)continue;
   const l=h.type==='blade'?h.x-h.w/2:h.x,r=l+h.w;
   ranges=ranges.flatMap(([a,b])=>l>=b||r<=a?[[a,b]]:[[a,l],[r,b]]);
  }
  for(const [a,b] of ranges) if(b-a>=2*margin){
   const l=a+margin,r=b-margin;
   const points=[l,r,(l+r)*.5];
   for(let s=l+8;s<r;s+=8)points.push(s);
   const springX=springs.filter(o=>o.y===p.y&&o.x>=l&&o.x<=r).map(o=>o.x);
   nodes.push({a,b,l,r,y:p.y,points,springX,p,to:[]});
  }
 }
 function clear(a,b,ox,tx,v,duration,over){
  const vx=(tx-ox)/duration;
  for(const p of over){
   const t=flight(a.y,p.y,v);
   if(t>=duration||!(t>=0))continue;
   const x=ox+vx*t;
   if(x>p.x-6&&x<p.x+p.w+6)return false
  }
  for(const h of holes){
   const l=h.type==='blade'?h.x-h.w/2:h.x,r=l+h.w;
   if(Math.max(ox,tx)<l-11||Math.min(ox,tx)>r+11)continue;
   for(let k=0;k<=30;k++){
    const t=duration*k/30,x=ox+vx*t;
    if(x<l-10||x>r+10)continue;
    const y=a.y-v*t+gravity*t*t*.5;
    const top=h.type==='blade'?h.y-h.w/2:h.y-12;
    const bottom=h.type==='blade'?h.y+h.w/2:h.y;
    if(y>=top-2&&y-38<bottom+2)return false
   }
  }
  return true
 }
 function edge(a,b){
  const gap=Math.max(a.l-b.r,b.l-a.r,0);
  if(gap>204||b.y-a.y>216)return false;
  if(a.y===b.y&&(a.b===b.a||a.a===b.b))return true;
  if(a.p.type==='ledge'&&a.y<b.y&&gap===0){
   // Useful vertical drop through thin platforms in the sunken chapel.
   const x=(Math.max(a.l,b.l)+Math.min(a.r,b.r))/2;
   if(!map.plats.some(p=>p.y>a.y&&p.y<b.y&&x>=p.x-7&&x<=p.x+p.w+7))return true
  }
  for(const v of a.springX.length?[spring,jump]:[jump]){
   const dt=flight(a.y,b.y,v);
   if(!dt||gap>speed*dt)continue;
   const over=map.plats.filter(p=>p!==b.p&&p.y<b.y&&p.y>=a.y-v*v/(2*gravity)&&p.x<=Math.max(a.r,b.r)+8&&p.x+p.w>=Math.min(a.l,b.l)-8);
   for(const ox of v===jump?a.points:a.springX)for(const tx of b.points){
    if(Math.abs(tx-ox)>dt*speed)continue;
    if(clear(a,b,ox,tx,v,dt,over))return true
   }
  }
  return false
 }
 for(const a of nodes)for(const b of nodes)if(a!==b&&edge(a,b))a.to.push(b);
 return nodes
}
function reach(nodes,start,gate=Infinity){
 const found=new Set(nodes.filter(node=>contains(node,start)));
 for(const node of found)for(const next of node.to)if(next.a<gate)found.add(next);
 return [...found]
}
function contains(node,p){return p.y===node.y&&p.x>=node.a&&p.x<=node.b}
const stats={enemies:0,roads:0,platforms:0,pixels:0,bells:0,saves:0,treasures:0,seals:0};
const titles=new Set(),failures=[];
for(let t=0;t<12;t++)for(let n=0;n<14;n++){
 const m=build(t,n),title=t+'.'+n+' '+m.name;
 assert.equal(m.name,name(t,n));
 assert(!titles.has(m.name));titles.add(m.name);
 assert.deepEqual(m,build(t,n),'nondeterministic reload');
 const count=k=>m.things.filter(o=>o.type===k);
 const saves=count('save'),seals=count('seal'),bells=count('bell');
 assert(saves.length>=2&&saves.length<=3);
 assert(seals.length>=1&&seals.length<=3);
 assert.equal(count('cache').length,1);
 assert.equal(count('spirit').length,1);
 assert(bells.length<=2);
 stats.roads++;stats.platforms+=m.plats.length;stats.pixels+=m.width;
 stats.bells+=bells.length;stats.saves+=saves.length;stats.treasures++;stats.seals+=seals.length;
 for(const o of [m.start,m.exit,...m.things,...m.hazards,...m.mobs,...m.plats]){
  assert(o.x>=0&&o.x+(o.w||0)<=m.width&&o.y>=0&&o.y<=m.height,title+' out of bounds '+JSON.stringify(o))
 }
 for(const mob of m.mobs){
  stats.enemies++;
  assert(mob.x>=mob.lo&&mob.x<=mob.hi);
  if(mob.kind!=='fly')assert(m.plats.some(p=>p.y===mob.y&&p.x<=mob.lo&&p.x+p.w>=mob.hi),title+' patrol over void');
  for(const wp of [...saves,m.start,m.exit,...count('spirit')]){
   const right=wp.type==='save'?wp.x+72:wp.x;
   assert(mob.hi<wp.x-38||mob.lo>right+38||Math.abs(wp.y-mob.y)>44,title+' obstructed door');
  }
 }
 const nodes=graph(m);
 function goal(p,available,source){
  if(available.some(node=>contains(node,p)))return true;
  failures.push({title,source,target:p,last:Math.max(...available.map(x=>x.b)),first:Math.min(...available.map(x=>x.a))});
  return false
 }
 for(const b of bells){
  assert(b.x<b.gate);
  goal(b,reach(nodes,m.start,b.gate),'bell')
 }
 const forward=reach(nodes,m.start),reverse=reach(nodes,m.exit);
 const endable=new Set(nodes.filter(n=>contains(n,m.exit)));
 for(const node of endable)for(const from of nodes)if(from.to.includes(node))endable.add(from);
 for(const node of nodes)if(!endable.has(node)||!forward.includes(node))failures.push({title,node:node.p,unreachable:!forward.includes(node),trapped:!endable.has(node)})
 goal(m.exit,forward,'exit');goal(m.start,reverse,'entrance');
 for(const s of saves){
  const door={x:s.x+72,y:s.y};
  for(const list of [forward,reverse])goal(door,list,'portal');
  assert(m.plats.some(p=>p.type==='floor'&&p.y===s.y&&p.x<=s.x-32&&p.x+p.w>=door.x+32))
 }
 for(const p of m.things.filter(o=>['seal','cache','spirit','save','bell','spring','heart','urn'].includes(o.type))){
  goal(p,forward,'forward');goal(p,reverse,'reverse')
 }
 // Check recovery routes for optional treasures away from the critical path.
 for(const p of [...count('cache'),...saves]){
  const from=reach(nodes,p);
  goal(m.exit,from,'escape '+p.type);goal(m.start,from,'retreat '+p.type)
 }
}
if(failures.length){
 console.error(failures.length,'failed checks');console.error(failures.slice(0,12));
 if(process.env.DEBUG_ROAD)console.log(JSON.stringify(failures));
 process.exitCode=1
}else console.log('PASS forward and reverse paths, bell gates, waygates, seals, cache detours, return routes, deterministic reload.',stats)

