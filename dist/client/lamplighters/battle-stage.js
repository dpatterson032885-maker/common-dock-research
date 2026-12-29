// The Last Lamplighters · side-view staging. All positions are in stage units.
// Turn resolution belongs to Vale. Rendering never chooses a target or rolls RNG.
const BattleStage=(()=>{
'use strict';
function sheet(file){const img=new Image();img.src=Art.file(file);return img}
let ready,reactions,extras;
const bestiary={},cache=new Map();
const poses={
 guard:[[13,18,221,303],[266,32,216,289],[519,18,217,303],[781,31,215,290],[1013,18,238,303],[1266,30,248,291]],
 gather:[[15,349,218,324],[250,355,233,319],[518,345,220,329],[778,359,217,315],[1022,349,215,324],[1266,361,245,313]],
 release:[[9,709,237,289],[250,714,252,284],[494,704,254,293],[758,715,246,283],[993,704,266,294],[1262,714,266,283]],
 ready:[[5,13,229,309],[266,19,212,303],[522,13,217,309],[767,18,221,304],[1019,14,241,308],[1280,18,229,303]],
 strike:[[8,352,246,292],[258,355,258,289],[515,351,254,293],[770,355,240,289],[1010,352,271,292],[1281,355,251,289]],
 cast:[[5,682,245,310],[251,691,252,301],[504,682,250,310],[765,689,239,303],[1004,682,255,310],[1259,685,265,307]],
 wind:[[6,27,224,297],[264,38,212,286],[515,27,211,297],[771,38,214,286],[1019,29,239,295],[1290,38,220,286]],
 hurt:[[7,361,235,306],[265,368,232,299],[509,361,239,306],[758,372,239,296],[1010,366,252,301],[1277,374,247,293]],
 down:[[5,765,251,227],[256,770,249,222],[510,764,250,228],[760,772,243,220],[1003,764,263,228],[1269,771,257,222]]
};
const clamp=x=>Math.max(0,Math.min(x,1)),ramp=(x,a,b)=>clamp((x-a)/(b-a));
const ease=(x,a,b)=>{const t=ramp(x,a,b);return t*t*(3-2*t)};
const PI=Math.PI,TAU=PI*2;
// The existing monster art uses black for negative space. Key only connected
// background texels into the canvas sprite cache, retaining interior ink.
function monster(e,chapter){
 const name=e.chief?'bosses':'foes'+Math.floor(e.idx/9),n=e.chief?chapter:e.idx,key=name+n;
 if(cache.has(key))return cache.get(key);
 const im=bestiary[name]??=sheet(name);
 // Image dimensions are available before the last byte is received.
 // A draw from that intermediate state may be blank, which must never be cached.
 if(!im.complete||!im.naturalWidth)return null;
 const [x,y,w,h]=Art.window(name,n),c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d');g.drawImage(im,-x,-y);
 const pixels=g.getImageData(0,0,w,h),p=pixels.data,npx=w*h,queue=new Int32Array(npx),seen=new Uint8Array(npx);
 let end=0;
 function visit(i){
  if(i<0||i>=npx||seen[i])return;
  seen[i]=1;const j=i*4,m=Math.max(p[j],p[j+1],p[j+2]);
  if(m>46)return;
  p[j+3]=Math.min(p[j+3],Math.max(0,(m-19)*9));queue[end++]=i
 }
 for(let i=0;i<w;i++){visit(i);visit(npx-1-i)}
 for(let i=0;i<h;i++){visit(i*w);visit(i*w+w-1)}
 for(let j=0;j<end;j++){const i=queue[j];visit(i-1);visit(i+1);visit(i-w);visit(i+w)}
 if(end===npx)return null;
 g.putImageData(pixels,0,0);
 if(!e.chief&&(n===6||n===7)){
  g.globalCompositeOperation='destination-out';
  if(n===6)g.fillRect(.95*w,.47*h,w*.05,h*.53);else g.fillRect(0,0,w*.04,h*.35)
 }
 if(cache.size>9)cache.delete(cache.keys().next().value);
 cache.set(key,c);return c
}
function people(b,w,h,compact){
 // Stage size sets the scale. Formation only moves the actors, so the same
 // companion or monster keeps its size regardless of slot and party count.
 const unit=compact?Math.min(w*.19,h*.25):Math.min(w*.113,h*.35);
 const result={},L=compact?[[.35,.91],[.35,.573],[.125,.82],[.125,.492]]:[[.391,.89],[.302,.70],[.173,.917],[.084,.715]];
 const count=b.foes.length;
 const R=compact?(count===3?[[.634,.774],[.826,.49],[.85,.916]]:count===2?[[.688,.622],[.829,.911]]:[[.727,.793]]):
  (count===3?[[.602,.91],[.738,.70],[.876,.912]]:count===2?[[.647,.819],[.844,.904]]:[[.703,.837]]);
 for(let j=0;j<4;j++){
  const f=b.fighters[j],id='h'+f.id;
  result[id]={id,f,x:w*L[j][0],y:h*L[j][1],s:unit,slot:j}
 }
 for(const e of b.foes){
  const id='e'+e.id,j=e.id;
  // Keepers stand a little taller and Wickmice remain small, even alone.
  const s=unit*(e.chief?1.25:e.idx===0?.81:1);
  result[id]={id,e,x:w*R[j][0],y:h*R[j][1],s,slot:j}
 }
 return result
}
function ring(g,x,y,r,color,t){
 g.save();g.translate(x,y);g.scale(1,.25);g.lineWidth=2;
 g.strokeStyle=color;g.fillStyle=color+'28';g.shadowColor=color;g.shadowBlur=7;
 g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.stroke();
 g.rotate(t);g.lineWidth=3;
 for(let i=0;i<4;i++){g.rotate(PI/2);g.beginPath();g.arc(0,0,r+6,-.36,.36);g.stroke()}
 g.restore()
}
const regalia={
 ready:['strike',0],strike:['strike',1],cast:['strike',2],
 guard:['guard',0],gather:['guard',1],release:['guard',2],
 wind:['hit',0],hurt:['hit',1],down:['hit',2]
};
function hero(g,o,time,rank,still=false){
 const {x,y,s,pose,f}=o,id=f.id;
 g.save();g.translate(x,y);g.scale((o.flip?-1:1)*s/100,s/100);
 const moving=pose==='step',fallback=Atlas.gaitFrame(id,1,moving?o.phase:-1);
 const sheet=['gather','guard','release'].includes(pose)?extras:['wind','hurt','down'].includes(pose)?reactions:ready;
 const advanced=rank>=0&&(moving?Art.dawnGait(id,1,o.phase,rank):Art.dawn(...regalia[pose],id,rank));
 const useAtlas=!moving&&(advanced||sheet.complete&&sheet.naturalWidth);
 const img=advanced?advanced.img:useAtlas?sheet:fallback.img;
 const src=advanced?advanced.src:useAtlas?poses[pose][id]:fallback.src;
 const h=pose==='down'?73:pose==='strike'?96:pose==='wind'?98:pose==='guard'?91:pose==='release'?94:100;
 const w=h*src[2]/src[3],left=-w/2-(useAtlas?pose==='ready'?3:0:fallback.dx*2.75);
 if(pose==='down')g.globalAlpha=.68;
 if(o.flash)g.filter='brightness('+o.flash+')';
 const held=useAtlas&&['ready','strike','wind'].includes(pose);
 if(!held&&pose!=='down')Wardrobe.carry(g,id,f.hero,100,time,still);
 if(advanced||img?.complete&&img.naturalWidth){
  const cell=Armor.dress(img,src,id,f.hero,useAtlas?pose:'side',!!advanced,moving?o.phase:-1);
  // Staggered arms and cape corners overlap in X in the release sheet.
  if(!advanced&&useAtlas&&pose==='release'&&id>0&&id<5){
   const [sx,sy,sw,sh]=cell.src,split=860-src[1],dh=h*split/sh,trim=id<3?7:11;
   const a=id%2?0:trim,z=trim-a;
   g.drawImage(cell.img,sx+a,sy,sw-a,split,left+w*a/sw,-h,w*(1-a/sw),dh);
   g.drawImage(cell.img,sx,sy+split,sw-z,sh-split,left,-h+dh,w*(1-z/sw),h-dh)
  }else g.drawImage(cell.img,...cell.src,left,-h,w,h);
  if(held){
  const job=f.hero.job;
  const palm=pose==='ready'?[[.91,.49],[.89,.46],[.91,.48],[.88,.46],[.91,.47],[.92,.47]][id]:
    pose==='wind'?[[.33,.12],[.32,.08],[.34,.12],[.32,.10],[.34,.12],[.34,.10]][id]:
    [[.916,.48],[.925,.47],[.92,.47],[.935,.48],[.93,.48],[.935,.47]][id];
  const gripX=left+palm[0]*w+(pose==='ready'?1.8:0),gripY=(palm[1]-1)*h;
  g.save();g.translate(gripX,gripY);
  const angle=pose==='strike'?(job===4?0:1.53):pose==='wind'?-.99:[.51,.42,.18,.22,.21,.36][job]+(still?0:.024*Math.sin(time*2.7+id));
  g.rotate(angle);
  drawGear(g,job,f.hero.weapon,id,time,still);
  g.restore();
  // Restore the knuckles over the haft to keep the grip closed.
  g.save();g.beginPath();g.ellipse(gripX,gripY,4.2,4.6,angle,0,TAU);g.clip();
  g.drawImage(cell.img,...cell.src,left,-h,w,h);g.restore()
  }
 }
 g.restore()
}
// Render the same sprite and weapon grip in the armory as on the stage.
function fitting(g,id,gear,promoted,t,still){
 ready??=sheet('strike');
 if(promoted)Art.prime('strike');
 hero(g,{x:0,y:0,s:100,pose:'ready',f:{id,hero:gear}},t,promoted?gear.job:-1,still);
 return ready.complete&&ready.naturalWidth&&(!promoted||!!Art.dawn('strike',0,id,gear.job))
}
function mount(root,b){
 const ranks=b.s.heroes.map((_,id)=>Vale.rank(b.s,id));
 if(ranks.some(r=>r>=0))Art.prime('strike','guard','hit','walkers','cheer');
 ready??=sheet('strike');reactions??=sheet('hit');extras??=sheet('guard');
 Panorama.prepare(b.c);
 for(const e of b.foes){
  Creatures.prepare(e,b.c);
  const name=e.chief?'bosses':'foes'+Math.floor(e.idx/9);
  bestiary[name]??=sheet(name)
 }
 const canvas=root.querySelector('.d-scene'),g=canvas.getContext('2d'),hot=root.querySelector('.d-spots');
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const born=performance.now();
 let layout={},w=0,h=0,small=false,target='',clip=null,frame=0,disposed=false,previous=born,shown=0;
 function resize(){
  const width=canvas.clientWidth||960,height=canvas.clientHeight||360;
  small=root.clientHeight*1.2>root.clientWidth;h=small?440:360;w=h*width/height;
  const factor=Math.min(2,window.devicePixelRatio||1,2048/width);
  canvas.width=Math.round(width*factor);canvas.height=Math.round(height*factor);
  layout=people(b,w,h,small);
  hot.innerHTML=Object.values(layout).map(a=>{
   const width=a.s*(a.f?.76:.88);
   return '<span aria-hidden="true" data-duel="'+(a.f?'ally':'foe')+'" data-i="'+a.id.slice(1)+'" style="left:'+(a.x-width*.5)*100/w+'%;top:'+(a.y-a.s)*100/h+'%;width:'+width*100/w+'%;height:'+a.s*100/h+'%"></span>'
  }).join('');
 }
 const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
 function aim(mode,value){target=(mode==='ally'?'h':mode==='foe'?'e':'')+(mode==='ally'||mode==='foe'?value:'')}
 function play(fx,speed,ms,impact,then){
  target='';clip={...fx,impact,then,done:false,speed,ms,u:0};
  previous=performance.now();
  const melee=fx.kind==='fight'&&fx.job!==4||fx.job<=1&&fx.job>=0&&['crush','doom','drain','air','fire','sun'].includes(fx.kind)&&fx.targets.length===1;
  clip.close=melee||['claw','crush'].includes(fx.kind)&&fx.actor?.startsWith('e')&&fx.targets.length===1;
  clip.bow=fx.job===4&&!fx.item&&fx.targets.every(id=>id.startsWith('e'))&&fx.targets.length>0;
  clip.origin=fx.actor?.startsWith('e')?'foe':'hero'
 }

 function place(a,t,fx,u,still){
  const id=a.id,player=!!a.f,base=layout[id],s=a.s,living=(a.f?.hero||a.e).hp;
  const speaking=fx?.actor===id;
  const first=fx&&layout[fx.targets[0]];
  const was=fx?fx.before[id].hp:living,active=fx?speaking:b.fighters[b.active]===a.f&&player;
  a.lit=active&&!!living;a.aim=target===id;a.alpha=1;a.pose='ready';a.z=a.y;
  let step=0,airborne=0;
  if(!player&&!was){a.alpha=0;return}
  if(player&&a.f.guard&&living)a.pose='guard';
  if(player&&(!was&&u<.5||!living&&u>.65||!fx&&!living))a.pose='down';
  if(!still&&player&&a.pose!=='down')a.y-=1.3+Math.sin(t*3.1+a.slot*1.37)*1.3;
  if(fx){
   if(fx.kind==='run'&&player&&was){a.flip=true;a.pose='step';a.phase=u*4;if(!still)a.x-=ease(u,.04,1)*w*.61}
   else if(speaking&&first&&fx.kind!=='tick'){
    if(fx.close){
     step=ease(u,player?.055:.145,player?.39:.423)-ease(u,.69,.985);
     const stop=first.x+(player?-1:1)*(first.s*.31+s*.58);
     if(!still){
      a.x+=(stop-base.x)*step;
      a.y+=(first.y-base.y)*step;
      airborne=Math.sin(step*PI)*s*(player?.105:.16);
     }
     a.z=h+1;
     if(!player)airborne*=.72;
     if(player){
      a.phase=u<.56?u*5.5:(1-u)*5.5;
      a.pose=u<.045||u>.976?'ready':u<.315||u>.704?'step':u<.452?'wind':u<.647?'strike':'ready';
     }else if(!still)a.angle=-.17*Math.sin(step*2.7)
    }else{
     const wave=ease(u,0,.25)-ease(u,.73,.99);
     if(!still){a.x+=(player?1:-1)*.105*s*wave;airborne=(fx.heavy||fx.kind==='burst'?.12:.04)*s*wave}
     if(player&&u>.028&&u<.84){
      if(['defend','counter','cover'].includes(fx.kind))a.pose='guard';
      else if(fx.bow)a.pose=u<.22?'ready':'strike';
      else a.pose=u<.182?'gather':u<.359?'cast':u<.689?'release':'gather'
     }
    }
   }
   const hit=fx.labels.some(l=>l.id===id&&l.text.includes('−')&&!l.text.startsWith('Riposte'));
   const beat=ramp(u,.5,.73);
   if(hit&&beat>0&&beat<1){
    if(!still){
     a.x+=(player?-1:1)*s*.095*Math.sin(beat*PI);
     a.flash=1+1.5*Math.pow(1-beat,2)
    }
    if(player&&a.pose!=='down')a.pose=a.f.guard?'guard':'hurt'
   }
   if(fx.parity.includes(id)&&u>.71&&u<.9&&living)a.pose='strike'
  }
  if(!player)Creatures.move(a,b.c,t,fx,u,still);
  else a.foot=a.y;
  a.y-=airborne;
 }
 function draw(t,fx,u,still){
  g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);g.clearRect(0,0,w,h);
  g.imageSmoothingQuality='medium';g.imageSmoothingEnabled=true;
  const lens=Panorama.lens(w,h,t,fx,u,layout,still);
  Panorama.back(g,w,h,b.c,t,lens,small,b.big);
  const focus=fx&&fx.kind!=='tick'?Math.sin(PI*u)*(fx.close?.09:fx.heavy||fx.kind==='burst'?.47:.25):0;
  if(focus&&!still){g.fillStyle='rgba(1,4,23,'+focus+')';g.fillRect(0,0,w,h)}
  BattleFX.air(g,w,h,t,b.c);
  g.save();Panorama.plane(g,w,h,lens,1);
  const units={};
  for(const [id,base] of Object.entries(layout)){
   const a=units[id]={...base};
   // All highlights use the interpolated body position.
   place(a,t,fx,u,still);
   if(!a.alpha)continue;
   g.save();g.globalAlpha=a.alpha;
   const shadow=(a.shadow||.87)*Math.max(.3,1-Math.abs(a.y-a.foot)/a.s);
   Panorama.glow(g,a.x,a.foot,a.s*(a.f?.56:.718),'#010216',shadow,.206);
   g.globalAlpha*=shadow*.66;g.fillStyle='#06051b';
   g.beginPath();g.ellipse(a.x,a.foot,a.s*(a.f?.31:.36),a.s*.051,0,0,TAU);g.fill();
   g.restore();
   if(!fx&&(a.aim||!target&&a.lit))ring(g,a.x,base.y,a.s*.41,a.aim?'#85faff':'#ffd37c',t)
  }
  for(const a of Object.values(units).sort((a,b)=>a.z-b.z)){
   if(!a.alpha)continue;
   g.save();g.globalAlpha=a.alpha;
   if(a.pose==='gather')Panorama.glow(g,a.x+a.s*.21,a.y-a.s*.42,a.s*.47,'#93e9ff',.47);
   if(a.f)hero(g,a,t,ranks[a.f.id],still);else Creatures.paint(g,a,b.c,monster(a.e,b.c),t,still);
   if(a.pose==='gather')Panorama.glow(g,a.x+a.s*.21,a.y-a.s*.42,a.s*.16,'#fff6af',.95);
   g.restore()
  }
  for(const a of Object.values(units)){
   if(!a.alpha)continue;
   if(a.f&&a.f.hero.hp&&(a.f.guard||b.wall)&&(!fx||u>=.5))BattleFX.shield(g,a,t,a.f.guard===2);
   if(!fx&&(a.aim||!target&&a.lit)){
    const y=Math.max(h*.175,a.y-a.s-16-3*Math.cos(t*4)),k=small?1.04:.9;
    g.save();g.translate(a.x,y);g.scale(k,k);g.fillStyle=a.aim?'#66ecff':'#ffcc59';g.strokeStyle='#3e2240';g.lineWidth=4;
    g.beginPath();g.moveTo(0,9);g.lineTo(-9,-4);g.lineTo(0,-10);g.lineTo(9,-4);g.closePath();g.stroke();g.fill();
    g.fillStyle='#fffadd';g.fillRect(-3,-6,6,6);g.restore()
   }
  }
  if(fx)BattleFX.draw(g,w,h,layout,units,fx,u,small,still);
  g.restore();
  Panorama.front(g,w,h,b.c,t,lens,small)
 }
 function tick(now){
  if(disposed)return;
  const dt=Math.min(65,Math.max(0,now-previous));previous=now;
  const fx=clip,still=reduced.matches;
  if(fx){
   fx.u=Math.min(1,fx.u+dt*fx.speed()/(still?Math.min(fx.ms,550):fx.ms));
   if(fx.u>=.5&&!fx.done){fx.done=true;fx.impact()}
  }
  if(fx||now-shown>=(still?150:15)){draw(still?0:(now-born)/1000,fx,fx?.u||0,still);shown=now}
  if(fx&&fx.u>=1){clip=null;fx.then()}
  if(!disposed)frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick);
 return {aim,play,destroy(){disposed=true;observer.disconnect();cancelAnimationFrame(frame);clip=null}}
}
return {mount,monster,fitting}
})();
