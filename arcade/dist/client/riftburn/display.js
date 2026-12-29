'use strict';
const Screen=(()=>{
 const {sin,cos,PI,random,min,max,round,floor}=Math,tau=2*PI
 const colors=['#ff2271','#ff9926','#bc48ff','#ff3525'],white='#f7fbff',cyan='#48ecff',orange='#ff6534',dark='#040919',gold='#ffd77d'
 let c,fx=[],rumble=0,flash=0,tint=white,callout=null,cache=[],sky,lastSky=-1,scene=-1
 const sprite=(w,h,f)=>{let el=document.createElement('canvas');el.width=w;el.height=h;f(el.getContext('2d'));return el}
 function ball(i){
  if(!cache[i])cache[i]=sprite(48,48,q=>{
   q.translate(24,24)
   const halo=q.createRadialGradient(0,0,4,0,0,24),color=colors[i]
   halo.addColorStop(0,color);halo.addColorStop(.55,color+'70');halo.addColorStop(1,color+'00')
   for(const [r,k] of [[24,halo],[10,'#140621'],[8.3,color],[5.1,white],[3,i===1?'#fffcc8':'#ffe6fb']]){
    q.beginPath();q.arc(0,0,r,0,tau);q.fillStyle=k;q.fill()
   }
  });return cache[i]
 }
 function dot(x,y,r,color,w=0){
  c.beginPath();c.arc(x,y,r,0,tau)
  if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}else{c.fillStyle=color;c.fill()}
 }
 function bar(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function label(s,x,y,size,col=white,align='left',mono=false){
  c.textAlign=align;c.textBaseline='middle';c.font=mono?size+'px Mono,monospace':'700 '+size+'px Dash,Arial,sans-serif'
  c.fillStyle=col;c.fillText(s,x,y)
 }
 function burst(x,y,n,speed,color){
  for(let j=0;j<n;j++){
   let a=random()*tau,v=(.16+.84*random())*speed,life=.18+random()*.58
   fx.push({x,y,vx:v*cos(a),vy:v*sin(a),life,total:life,size:1+random()*3,col:j%4?color:white})
  }
 }
 function wave(x,y,r,col,len){fx.push({x,y,r,col,life:len,total:len})}
 function signal(k,x,y,value){
  if(k==='spark')burst(x,y,3,170,cyan)
  if(k==='erase')burst(x,y,3,100,'#ff8bf4')
  if(k==='graze')burst(x,y,4,100,gold)
  if(k==='get'||k==='full'){burst(x,y,16,260,cyan);callout={x,y,t:1.25,s:value||'Nova ready'}}
  if(k==='pop'){
   burst(x,y,10+floor(value*.45),230+value*4,'#ff8a34');wave(x,y,value*2.25,gold,.35);wave(x,y,value*1.45,white,.16)
  }
  if(['hit','lost','won','nova','rage'].includes(k)){
   tint=k==='nova'?cyan:k==='hit'||k==='lost'?'#ff3053':gold
   rumble=k==='rage'?3:k==='lost'||k==='won'?12:6;flash=.26
   wave(x,y,k==='nova'?1280:340,tint,.7);burst(x,y,k==='hit'?22:95,480,tint)
   if(k==='lost'||k==='won')for(let j=0;j<9;j++)wave(x+random()*130-65,y+random()*130-65,100+random()*180,j%2?white:orange,.25+random()*.84)
  }
  if(fx.length>560)fx.splice(0,fx.length-560)
 }
 function reset(){fx=[];rumble=flash=0;callout=null;lastSky=-1}
 function paintFX(dt){
  fx=fx.filter(f=>{
   f.life-=dt;if(f.life<=0)return false
   const a=f.life/f.total;c.globalAlpha=min(1,a*1.7)
   if(f.r){
    const r=f.r*(1-a*a)
    dot(f.x,f.y,r,f.col,1+6*a)
    c.globalAlpha=a*(f.r>500?.08:.35);dot(f.x,f.y,r,f.col)
   }else{
    f.x+=dt*f.vx;f.y+=dt*f.vy
    c.beginPath();c.moveTo(f.x,f.y);c.lineTo(f.x+f.vx*.032*a,f.y+f.vy*.032*a)
    c.lineWidth=f.size*a+.5;c.strokeStyle=f.col;c.stroke()
   }
   return true
  })
  c.globalAlpha=1
  if(callout){
   const m=callout;m.t-=dt
   const x=min(1170,max(103,m.x)),y=m.y>150?m.y-65-22*(1-m.t):m.y+60
   c.globalAlpha=min(1,max(0,m.t*3));bar(x-94,y-16,188,31,'#03111eea')
   label(m.s.toUpperCase(),x,y,20,cyan,'center');c.globalAlpha=1;if(m.t<=0)callout=null
  }
 }
 function ray(b){
  const pre=b.t<b.warn,k=colors[b.c],w=b.width
  c.save();c.translate(b.x,b.y);c.rotate(b.a)
  if(pre){
   const pulse=b.t/b.warn
   bar(0,-w/2,1700,w,k+'36')
   c.setLineDash([14,12]);c.lineDashOffset=-b.t*70;c.strokeStyle=k;c.lineWidth=2.5
   c.beginPath();c.moveTo(0,0);c.lineTo(1700,0);c.stroke()
   c.globalAlpha=pulse;bar(0,-1,1700,2,white)
   dot(0,0,4+14*pulse,k)
  }else{
   bar(0,-w,1700,w*2,k+'4a');bar(0,-w/2-2,1700,w+4,'#250f2b');bar(0,-w/2,1700,w,k)
   bar(0,-w*.27,1700,w*.54,white);dot(0,0,18,white)
  }
  c.restore()
 }
 function shot(b){
  let k=['#4eeaff','#33ffc2','#47beff','#72faff',gold][b.type],w=[23,18,86,26,15][b.type],h=[4,4,9,6,4][b.type]
  c.save();c.translate(b.x,b.y);if(b.a)c.rotate(b.a)
  bar(-w,-h,w,h*2,k+'48');bar(-w*.84,-h*.65,w*.84,h*1.3,k)
  bar(-w*.65,-h*.28,w*.65,h*.56,white)
  dot(0,0,h*.61,white)
  c.restore()
 }
 function token(d){
  const col=Flight.drops[d.k][1]
  c.save();c.translate(d.x,d.y);c.rotate(PI/4)
  bar(-22,-22,44,44,col+'31');bar(-17,-17,34,34,dark);bar(-15,-15,30,30,col);bar(-12,-12,24,24,dark)
  c.rotate(-PI/4);label(d.k,0,1,22,col,'center')
  c.restore()
 }
 function pips(n,maxP,x,y,w,color){
  const width=Math.min(23,w/maxP)
  c.save();c.translate(x,y);c.transform(1,0,-.25,1,0,0)
  for(let i=0;i<maxP;i++)bar(i*width,0,width-3,12,i<n?color:'#31405b')
  c.restore()
 }
 function hud(g,touch){
  const b=g.boss,a=g.run,map=Flight.map[g.i],p=g.mode==='alarm'
  bar(0,0,1280,61,'#040b1de6')
  bar(0,60,1280,1,'#adc3fe50')
  label('HULL',22,19,18,white);label('SHIELD',22,42,18,cyan)
  pips(a.hp,g.maxHP,93,13,191,white);pips(a.shield,g.maxShield,93,36,191,cyan)
  const name=b||p?map[1]:map[0],col=b||p?(b?.rage?'#ff5488':'#ff9467'):white
  label((b||p?'BOSS   /   ':'0'+(g.i+1)+'   /   ')+name.toUpperCase()+(b?.rage?'    II':''),640,22,24,col,'center')
  bar(435,42,410,5,'#394961')
  bar(435,42,410*(b?max(0,b.hp/b.max):min(1,g.time/g.duration)),5,b?col:cyan)
  if(b)bar(639,42,2,5,dark)
  label(String(a.score).padStart(8,'0'),1178,24,25,white,'right',true)
  label('SALVAGE  +'+floor(g.credits),1178,46,15,gold,'right',true)
  const weapon=Flight.names[a.gun].toUpperCase()+'   '+a.power+'/5'
  bar(0,680,485,40,'#040a1ddc')
  label(weapon,21,700,22,g.rapid>0?gold:cyan)
  label('NOVA',166,700,19,white)
  pips(g.bombs,2+g.up[4],226,693,112,gold)
  bar(352,695,105,8,'#405068');bar(352,695,105*(g.bombs>=2+g.up[4]?1:g.charge),8,gold)
  if(g.rapid>0)label('RAPID',502,700,20,gold)
  if(g.chain>2)label('×'+g.chain,1000,32,28,gold,'right')
  if(p){
   c.save();c.globalAlpha=max(0,min(1,(g.time-g.duration)*5,(g.duration+2.4-g.time)*4))
   bar(0,285,1280,150,'#13081ede')
   for(let x=-50;x<1310;x+=36){
    bar(x+floor(g.time*105)%36,282,25,4,orange);bar(x+36-floor(g.time*105)%36,434,25,4,orange)
   }
   label('W A R N I N G     /     S I G N A L   0'+(g.i+1),640,320,20,'#ff825d','center',true)
   label(map[1].toUpperCase(),640,378,72,white,'center');c.restore()
  }else if(g.tagTime>0||g.time<3){
   const title=g.tagTime>0?g.tag:'0'+(g.i+1)+'    /    '+map[0].toUpperCase()
   c.globalAlpha=g.tagTime>0?1:min(1,(3-g.time)*2);bar(409,122,462,54,'#030b20cc')
   label(title,640,149,33,white,'center');c.globalAlpha=1
  }
  if(!g.i&&g.time<15&&!g.end){
   const hints=touch?['DRAG TO MOVE    /    AUTO FIRE','COLLECT THE GREEN AND BLUE DIAMONDS','TAP NOVA TO CLEAR SHOTS']:
     ['ARROWS OR WASD TO MOVE    /    AUTO FIRE','HOLD SHIFT TO WEAVE    /    PROTECT THE WHITE DOT','SPACE CLEARS SHOTS    /    X SWAPS WEAPONS']
   bar(320,622,640,37,'#061329cc');label(hints[floor(g.time/5)],640,641,19,white,'center')
  }
 }
 function render(ctx,g,dt,time,calm,touch){
  c=ctx;const a=g.run,p=g.p
  if(!sky)sky=sprite(1280,720,()=>{})
  if(time-lastSky>=1/32||scene!==g.i||lastSky>time||lastSky<0){
   Space.paint(sky.getContext('2d'),g.i,time);lastSky=time;scene=g.i
  }
  c.drawImage(sky,0,0)
  c.save()
  if(!calm&&rumble>.1)c.translate((random()-.5)*rumble,(random()-.5)*rumble)
  flash=max(0,flash-dt);rumble*=Math.exp(-dt*9)
  for(let b of g.rays)ray(b)
  for(let e of g.enemies){
   if(e.hp<=0)continue
   if(e.boss)Forge.boss(c,g.i,e.x,e.y,e.r,time,e.flash*12,e.rage)
   else Forge.enemy(c,e.kind,e.x,e.y,e.r,e.t,e.flash*12,e.phase)
  }
  for(let b of g.blue)shot(b)
  for(let d of g.loot)token(d)
  if(g.end!=='lost'){
   if(a.shield){
    dot(p.x,p.y,45+sin(time*5)*1.4,'#20eeff18');dot(p.x,p.y,45+sin(time*5)*1.4,'#7bedff8f',1.6)
   }
   if(g.grace>0)c.globalAlpha=calm?.72:.69+.26*cos(23*time)
   Forge.player(c,p.x,p.y,time,p.bank,Flight.guns[a.gun],a.power,p.focus);c.globalAlpha=1
   for(let j=0;j<g.up[3];j++){
    const y=p.y+(j?1:-1)*38+sin(5*time)*3
    dot(p.x-18,y,10,dark);dot(p.x-18,y,7,gold,3);dot(p.x-18,y,3,white)
   }
  }
  paintFX(dt)
  if(!calm&&flash>0){c.globalAlpha=flash*.67;bar(-10,-10,1300,740,tint);c.globalAlpha=1}
  for(let b of g.red){
   if(b.delay>0){dot(b.x,b.y,b.r+1,colors[b.c],1.8);continue}
   const w=b.r*6;c.drawImage(ball(b.c),round(b.x-w/2),round(b.y-w/2),w,w)
  }
  if(g.end!=='lost'){
   dot(p.x,p.y,8,dark);dot(p.x,p.y,5,white)
   if(p.focus){dot(p.x,p.y,10,cyan,2);dot(p.x,p.y,24,'#a6ffffa0',1.2)}
  }
  c.restore()
  hud(g,touch)
 }
 return {render,reset,signal}
})();
