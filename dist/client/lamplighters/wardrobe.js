// Shared equipment presentation. Drawn from the current hero and job every
// time, including older saves. The armory never writes to the journey.
const Wardrobe=(()=>{
'use strict';
const TAU=Math.PI*2;
function carry(g,id,hero,h,t,still,back=false){
 const j=hero.job,bow=j===4,harp=j===5,staff=j===2||j===3;
 g.save();
 const scale=h/100;
 g.scale(scale,scale);
 if(back){
  // Across the pack, with the head of the weapon clear of the hair.
  g.translate(bow?8:harp?0:staff?6:11,bow?-46:harp?-35:-33);
  g.rotate(bow?-.86:harp?-.5:-.91)
 }else{
  g.translate(bow?-18:harp?-23:staff?-13:-10,bow?-51:harp?-46:-41);
  g.rotate((bow?-.49:harp?-.89:j===1?-.94:-.68)+(still?0:.016*Math.sin(t*3+id)))
 }
 if(harp||bow)g.scale(-1,1);
 g.scale(.89,.89);
 drawGear(g,j,hero.weapon,id,t,still);
 g.restore()
}
function weapon(g,id,job,n){
 const off=[[0,-24],[6,-24],[0,-19],[0,-19],[-8,0],[6,-15]][job];
 const size=[1.37,1.37,1.18,1.16,1.32,1.91][job];
 g.translate(60,60);g.rotate([.75,.44,.51,.56,.64,.3][job]);g.scale(size,size);
 g.translate(-off[0],-off[1]);
 drawGear(g,job,n,id,0,true)
}
// Tiny heraldic portraits for the equipment slots. The collar, sleeves and
// hem vary by trade, while the metal and the stone identify the material.
function coat(g,id,job,n){
 const metal=Armor.palette(id,n),tint=metal.mid,relic=n===-1,hard=job<2,long=job===2||job===3||job===5;
 const gold=metal.edge,ink='#080c21',edge=metal.hi;
 function face(points,c,outline=0){
  g.beginPath();for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.closePath();if(outline){g.lineWidth=outline*2;g.strokeStyle=ink;g.stroke()}
  g.fillStyle=c;g.fill()
 }
 g.save();g.translate(60,58);g.lineJoin='round';
 const hem=long?45:job===4?31:35;
 for(const sign of [-1,1]){
  g.save();g.scale(sign,1);
  const fall=long?36:hard?26:30;
  face([0,-31,13,-38,33,-30,29,-2,21,11,fall,hem,12,hem-3,0,hem+4],tint,3);
  face([0,-29,11,-33,22,-25,17,3,4,13,8,hem-6,0,hem],sign===1?'#03143a65':'#13103388');
  face([19,-31,36,-32,49,-14,40,-4,29,-9],gold,3);
  face([21,-29,hard?40:35,-36,48,-17,31,-12],tint,2);
  face([23,-29,36,-32,43,-22,34,-28],edge);
  face([0,-12,13,-34,20,-39,14,-18,0,-4],gold,2);
  if(hard)face([6,2,25,-7,20,5,8,10],edge);
  if(long)face([14,16,30,hem-4,17,hem-5],gold);
  face([0,14,21,7,24,13,0,22],gold,2);
  if(relic)face([29,-25,48,-45,46,-30,38,-23,47,-25,40,-18],gold,2);
  g.restore()
 }
 face([0,-13,9,-4,0,8,-9,-4],gold,3);
 face([0,-9,5,-4,0,2,-5,-4],metal.accent);face([0,-9,0,-6,-4,-4],edge);
 g.restore()
}
function badge(canvas){
 const g=canvas.getContext('2d'),{piece,id,job,n}=canvas.dataset;
 g.save();g.clearRect(0,0,120,120);
 if(piece==='weapon')weapon(g,+id,+job,+n);else coat(g,+id,+job,+n);
 g.restore()
}
function paint(canvas,id,kit,promoted,t,still){
 const g=canvas.getContext('2d');
 const edge=drawGear.color(kit.weapon,id),trim=Armor.accent(id,kit.armor);
 g.clearRect(0,0,480,444);g.save();g.scale(3,3);g.translate(65,129);
 const halo=g.createRadialGradient(0,-56,6,0,-56,68);
 halo.addColorStop(0,trim+'80');halo.addColorStop(1,trim+'00');
 g.fillStyle=halo;g.fillRect(-65,-129,146,144);
 g.save();g.scale(1,.26);g.translate(2,-1);
 g.fillStyle='#050a208c';g.beginPath();g.arc(0,0,44,0,TAU);g.fill();
 for(const r of [37,41,44]){
  g.strokeStyle=r===41?edge:trim+'9a';g.lineWidth=r===41?1.3:.6;
  g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()
 }
 g.rotate(t*.16);
 for(let i=0;i<12;i++){g.rotate(TAU/12);g.fillStyle='#fff5d3';g.fillRect(39,-1.2,4,2.4)}
 g.restore();
 for(let i=0;i<18;i++){
  const u=(i*.192+t*.14)%1,x=5+Math.sin(i*74.3+t*.47)*(43+i%15),y=-5-u*108;
  g.fillStyle=i%3?edge:'#fff9cb';g.globalAlpha=.92*Math.sin(Math.PI*u);
  g.fillRect(x-1.3,y,3,.58);g.fillRect(x,y-1.3,.56,3)
 }
 g.globalAlpha=1;
 if(!still)g.scale(1,1+.008*Math.sin(t*2.7));
 const ready=BattleStage.fitting(g,id,kit,promoted,t,still);
 g.restore();return ready
}
function mount(root){
 for(const c of root.querySelectorAll('[data-piece]'))badge(c);
 for(const canvas of root.querySelectorAll('[data-figure]'))show(root,canvas)
}
function show(root,canvas){
 const {id,job,weapon,armor,promoted}=canvas.dataset;
 const original={job:+job,weapon:+weapon,armor:+armor};
 const label=root.querySelector('[data-preview-label]'),home=label?.textContent;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 let kit=original,stamp=-100,dirty=true,complete=false;
 function preview(node){
  const button=node?.closest('[data-fitting]');
  kit=button?{...original,[button.dataset.fitting]:+button.dataset.n}:original;
  if(label)label.textContent=button?'Preview · '+button.dataset.item:home;
  dirty=true
 }
 const list=root.querySelector('.gearList');
 if(list){
  list.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')preview(e.target)});
  list.addEventListener('pointerleave',()=>preview());
  list.addEventListener('focusin',e=>preview(e.target));
  list.addEventListener('focusout',()=>preview());
  list.addEventListener('gear-focus',e=>preview(e.target))
 }
 // Lifecycle belongs to the panel. Replacing its markup or hiding it
 // invalidates the old canvas, including on Escape and on entering a duel.
 function draw(ms){
  if(root.hidden||!canvas.isConnected)return;
  const still=reduced.matches;
  if(dirty||(!complete||!still)&&ms-stamp>=33) {
   complete=paint(canvas,+id,kit,promoted==='1',still?0:ms/1000,still);
   stamp=ms;dirty=false
  }
  requestAnimationFrame(draw)
 }
 draw(performance.now())
}
return {carry,mount}
})();
