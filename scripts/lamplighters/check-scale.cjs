// BattleStage builds its touch regions directly from the sprite layout, before
// the first render. Check that geometry at real CSS stage aspect ratios.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../../dist/client/lamplighters'));
const stage=vm.runInNewContext(fs.readFileSync(path.join(dir,'battle-stage.js'),'utf8')+'\nBattleStage',{
 Image:class{},Art:{file:x=>x},Vale:{rank:()=>-1},Panorama:{prepare(){}},Creatures:{prepare(){}},
 window:{matchMedia:()=>({matches:false})},performance:{now:()=>0},
 requestAnimationFrame:()=>1,cancelAnimationFrame(){},ResizeObserver:class{observe(){}disconnect(){}}
});
let tested=0;
for(const [clientWidth,clientHeight,stageHeight] of [
 [320,568,239],[390,844,355],[768,1024,430],[1024,768,492],[844,390,226],[1366,768,492],[2560,1080,659]
]){
 const canvas={clientWidth,clientHeight:stageHeight,getContext:()=>({})},hot={};
 const root={clientWidth,clientHeight,querySelector:q=>q==='.d-scene'?canvas:hot};
 const heights=new Map();
 function run(c,count,idx,keeper=false){
  const fighters=Array.from({length:4},(_,j)=>({id:(idx+j)%6}));
  const foes=Array.from({length:count},(_,id)=>({id,idx,chief:keeper&&id===0}));
  const scene=stage.mount(root,{c,s:{heroes:Array.from({length:6},()=>({}))},fighters,foes});
  scene.destroy();
  const targets=[...hot.innerHTML.matchAll(/data-duel="(ally|foe)" data-i="(\d+)" style="left:([\d.]+)%;top:([\d.]+)%;width:([\d.]+)%;height:([\d.]+)%/g)];
  assert.equal(targets.length,4+count);
  const boxes=[];
  for(const [,role,id,...dims] of targets){
   const [x,y,w,h]=dims.map(Number),hero=role==='ally',chief=!hero&&foes[id].chief;
   const key=hero?'hero':chief?'keeper'+c:'foe'+idx;
   if(!heights.has(key))heights.set(key,h);
   assert.equal(h,heights.get(key),key+' changed size with formation');
   assert(h>0&&h<=44&&x+w<=100&&y+h<=100,'Offstage '+key);
   assert(w*clientWidth/100>=40,'Narrow target '+key);
   assert(hero?x+w<50:x>50,'Wrong side '+key);
   for(const b of boxes)assert(x+w<=b.x||x>=b.x+b.w||y+h<=b.y||y>=b.y+b.h,'Overlapping targets');
   boxes.push({x,y,w,h})
  }
  tested++
 }
 for(let idx=0;idx<27;idx++)for(let n=1;n<=3;n++)run(Math.floor(idx/3),n,idx);
 for(let c=0;c<9;c++)for(let n=1;n<=2;n++)run(c,n,3*c,true);
 assert(heights.get('foe0')<heights.get('hero'),'Oversized Wickmouse');
 assert.equal(heights.get('foe1'),heights.get('hero'));
}
console.log('PASS',tested,'battle formations, stable hero and enemy scales, distinct touch targets.');
