// A short curtain call in the arena, after the last combat animation.
const Victory=(()=>{
 'use strict';
 const cheer=new Image();cheer.fetchPriority="low";cheer.src=Art.file('cheer');
 const poses=[[[17,23,223,302],[280,23,224,302],[541,20,199,305],[793,31,201,294],[1032,20,226,305],[1286,30,228,295]],[[17,340,217,328],[269,344,223,324],[538,340,201,328],[779,351,215,317],[1018,345,241,324],[1276,351,240,316]],[[17,684,220,325],[288,686,203,323],[540,683,191,326],[788,693,203,316],[1033,684,222,325],[1282,691,230,318]]];
 const TAU=Math.PI*2;
 const bound=x=>Math.max(0,Math.min(1,x));
 const shine=(g,x,y,s,c)=>{
  g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=c;
  g.beginPath();g.moveTo(0,-1.4);
  for(const [a,b] of [[.19,-.2],[1,0],[.19,.2],[0,1.4],[-.19,.2],[-1,0],[-.19,-.2]])g.lineTo(a,b);
  g.closePath();g.fill();g.restore()
 };
 function draw(g,w,h,party,u,still,time,ranks){
  const small=w<h*.93,unit=Math.min(w*.221,h*.304),gap=Math.min(w*.231,h*.328);
  const floor=h*(small?.623:.712),cx=w/2;
  g.clearRect(0,0,w,h);
  // The eight-point sparks use their own deterministic paths so a celebration
  // never consumes random numbers from a future encounter.
  // The four calls in the tune arrive at 0.14, 0.53, 0.95 and 1.36s.
  // All boots land before the brass chord, independent of the end hold.
  const resolve=still?0:Math.sin(Math.PI*bound((time-1.76)/.95));
  const flare=still?0:Math.sin(Math.PI*bound(time/1.4))+.93*resolve;
  const burstY=floor-unit*.47;
  g.save();
  g.translate(cx,burstY);
  const shaft=g.createRadialGradient(0,0,0,0,0,unit*2.8);shaft.addColorStop(0,'#ffe89e');shaft.addColorStop(.61,'#ffe89e70');shaft.addColorStop(1,'#ffe89e00');
  g.rotate(.08*u);g.fillStyle=shaft;g.globalAlpha=.033+.075*flare;
  for(let i=0;i<36;i++){
   const len=unit*(i%2?1.89:2.87);
   g.rotate(TAU/36);g.beginPath();g.moveTo(0,0);g.lineTo(len,-len*.034);g.lineTo(len,len*.034);g.closePath();g.fill()
  }
  g.restore();
  for(let i=0;i<80;i++){
   const k=i*137.508*Math.PI/180,arc=(time*.4+(i*31%83)/83)%1;
   const x=cx+Math.cos(k)*w*(.18+.37*arc),y=h*(.77-.73*arc)+Math.sin(k*2.1)*unit*.25;
   const r=unit*(.005+.021*Math.pow(.5+.5*Math.sin(k+u*18),3));
   g.globalAlpha=Math.sin(Math.PI*arc)*.85;
   const col=i%4?'#ffd576':'#a7fff1';
   if(i%3===0)shine(g,x,y,r*1.6,col);
   else{g.fillStyle=col;g.fillRect(x,y,r,r)}
  }
  g.globalAlpha=1;
  for(let i=0;i<party.length;i++){
   const id=party[i].id,x=cx+(i-1.5)*gap;
   const foot=floor-(i===0||i===3?.043:0)*unit;
   const start=[0,.344,.764,1.171][i],beat=bound((time-start)/.39);
   const jump=still?0:4*beat*(1-beat);
   const phase=still||beat===1?2:beat>0?1:0;
   const settle=still?0:Math.sin(bound((time-start-.39)/.137)*Math.PI)*.032;
   const y=foot-unit*(.235*jump-settle);
   g.fillStyle='#050720ba';g.beginPath();g.ellipse(x,foot,unit*(.34-.10*jump),unit*.059,0,0,TAU);g.fill();
   g.strokeStyle='#ffdc87';g.globalAlpha=.45+.38*jump;g.lineWidth=1.25;
   g.beginPath();g.ellipse(x,foot,unit*(.364+.075*jump),unit*.073,0,0,TAU);g.stroke();g.globalAlpha=1;
   const advanced=ranks[i]>=0&&Art.dawn('cheer',phase,id,ranks[i]);
   const frame=advanced?advanced.src:cheer.complete&&cheer.naturalWidth&&poses[phase]?.[id];
   const fallback=frame?null:Atlas.gaitFrame(id,0,-1);
   const img=advanced?advanced.img:frame?cheer:fallback.img,src=frame||fallback.src;
   const sh=unit*(frame?src[3]/325:.93),sw=sh*src[2]/src[3];
   if(advanced||img?.complete&&img.naturalWidth){
    const gear=party[i].hero,cell=Armor.dress(img,src,id,gear,frame?'cheer'+phase:'front',!!advanced);
    g.save();g.translate(x,y);g.scale(-1,1);
    Wardrobe.carry(g,id,gear,sh*.86,time,still);g.restore();
    g.drawImage(cell.img,...cell.src,x-sw/2,y-sh,sw,sh)
   }
   if(phase===2){
    const p=still?.8:bound((time-start-.39)/.19)*(1+.79*resolve);
    const glow=.72+.24*Math.sin(19*u+i);
    shine(g,x+unit*.33,y-unit*.83,unit*.067*glow*p,'#fff8b6');
    shine(g,x-unit*.36,y-unit*.57,unit*.04*(1.54-glow)*p,'#92fdeb')
   }
  }
  if(!still&&time>1.76&&time<3.39){
   for(let i=0;i<44;i++){
    const t=bound((time-1.76-(i%7)*.041)/1.34),k=i*2.39996;
    const x=cx+Math.cos(k)*t*unit*2.5,y=burstY+unit*(t*Math.sin(k)*1.14-.6*t+.9*t*t);
    const r=Math.sin(Math.PI*t)*unit*.031;
    if(r>0)shine(g,x,y,r,i%2?'#fff9be':'#ffab48')
   }
  }
 }
 const icons={
  xp:'<path fill="#85efe2" stroke="#dfffff" d="M12 1l3 8 7 3-7 3-3 8-3-8-7-3 7-3Z"/><path fill="#205989" d="m12 6 1 5 4 1-4 1-1 5-1-5-4-1 4-1Z"/>',
  gold:'<path fill="#ed902d" stroke="#ffe39b" stroke-width="1.5" d="M8 2h8l6 6v8l-6 6H8l-6-6V8Z"/><path fill="#fcd469" stroke="#bb6124" d="M9 5h6l4 4v6l-4 4H9l-4-4V9Z"/><path fill="#ae591a" d="m12 7 3 5-3 5-3-5Z"/>',
  drop:'<path fill="#aa86ff" stroke="#efdcff" stroke-width="1.5" d="M4 8h16v13H4zM2 6h20v6H2zM12 7C1 9 4-3 12 6c8-9 11 3 0 1Z"/><path stroke="#fff0a6" stroke-width="3" d="M12 7v14"/>'
 };
 const reward=(key,label)=>'<span><svg aria-hidden="true" viewBox="0 0 24 24">'+icons[key]+'</svg>'+label+'</span>';
 function show(root,b,prize,fast,finish){
  const ranks=b.fighters.map(({id})=>Vale.rank(b.s,id));
  const still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Auto and ×2 still let the complete cadence play. Continue always skips.
  const length=b.boss?5100:fast?4500:4650;
  const pos=b.c%3*50+'% '+Math.floor(b.c/3)*50+'%';
  const smallArt='<canvas class="v-field" aria-hidden="true"></canvas>';
  const site=b.z==='main'?Book.chapters[b.c].dungeon:Book.chapters[b.c].quests['abc'.indexOf(b.z)]?.dungeon;
  const label=prize?(b.big?'Keeper defeated':b.boss?'Guardian defeated':prize.grew?'Level '+b.s.level:site||Book.chapters[b.c].hub):'Guild practice';
  const recap=prize?reward('xp','+'+prize.xp+' XP')+reward('gold','+'+prize.coins+' gold')+(prize.drop>=0?reward('drop',Vale.items[prize.drop][0]):''):
    '<span>'+b.foes.length+' foes</span><span>'+b.round+(b.round===1?' round':' rounds')+'</span>';
  root.innerHTML='<div class="v-scene" style="--length:'+length+'ms">'+
    '<div class="d-vista" style="background-position:'+pos+'"></div>'+smallArt+'<div class="v-light"></div>'+
    '<canvas class="v-party" aria-hidden="true"></canvas>'+
    '<div role="status" class="v-copy"><div class="v-seal"><img src="lamp.svg" alt=""></div>'+
    '<div class="v-word"><i></i><strong>Victory</strong><i></i></div><div class="v-line">'+label+'</div>'+
    '<div class="v-recap">'+recap+'</div></div>'+
    '<button class="v-skip" type="button" aria-label="Continue"><span>Continue <i></i></span></button></div>';
  const canvas=root.querySelector('.v-party'),g=canvas.getContext('2d');
  const terrain=root.querySelector('.v-field'),stage=terrain.getContext('2d');
  const begin=performance.now();
  let ended=false,job,expiry;
  function paint(now){
   if(ended)return;
   const w=root.clientWidth||960,h=root.clientHeight||540,k=Math.min(2,window.devicePixelRatio||1,2048/w);
   if(canvas.width!==Math.round(w*k)||canvas.height!==Math.round(h*k)){
    canvas.width=Math.round(w*k);canvas.height=Math.round(h*k)
   }
   if(terrain.width!==canvas.width||terrain.height!==canvas.height){
    terrain.width=canvas.width;terrain.height=canvas.height
   }
   const u=still?.68:bound((now-begin)/length);
   stage.setTransform(k,0,0,k,0,0);
   const height=h*(w<h*.93?.816:.9),lens=Panorama.lens(w,height,2.5+1.72*u,null,0,{},still);
   lens.zoom=still?0:.052*(1-u)**2;
   Panorama.back(stage,w,height,b.c,u*1.9,lens,false,b.boss);
   g.setTransform(k,0,0,k,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
   draw(g,w,h,b.fighters,u,still,still?2.83:(now-begin)/1000,ranks);
   job=requestAnimationFrame(paint)
  }
  const destroy=()=>{ended=true;clearTimeout(expiry);cancelAnimationFrame(job)};
  function leave(skip){
   if(ended)return;
   destroy();
   if(!still&&!skip)document.getElementById('afterglow')?.animate?.([{opacity:1},{opacity:0}],{duration:230,easing:'ease-out'});
   finish(skip)
  }
  expiry=setTimeout(()=>leave(false),length);
  paint(begin);
  return {destroy,skip:()=>leave(true)}
 }
 return {show}
})();
