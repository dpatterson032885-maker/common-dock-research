'use strict'
const Paint=(()=>{
const c=$('world').getContext('2d',{alpha:false}),g=Game,R=Realm,sin=Math.sin,cos=Math.cos,abs=Math.abs,pi=Math.PI,tau=pi*2
const pictures={},colors=['#78cbf6','#79d59a','#fbaa77','#fd8253','#ffd77a','#da9cff','#b8eeff','#f3baff','#59dcd3','#f47163','#bacfff','#ffdf96']
const ready=Promise.all(['icons','0','1','2','3','ader'].map(key=>new Promise((ok,bad)=>{
 const im=pictures[key]=new Image();im.onload=ok;im.onerror=bad;im.src='land/'+key+'.webp'
})))
let time=0,unit=3,W=0,H=0
function resize(){
 const el=$('world'),w=el.clientWidth,h=el.clientHeight
 if(w===W&&h===H)return
 W=w;H=h;unit=clamp(Math.round(w*devicePixelRatio/480),2,4)
 el.width=480*unit;el.height=270*unit;c.imageSmoothingEnabled=false
}
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function stroke(x,y,w,h,color,l=1){c.lineWidth=l;c.strokeStyle=color;c.strokeRect(x,y,w,h)}
function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function line(x,y,X,Y,color,w=1){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
function poly(list,color){c.fillStyle=color;c.beginPath();for(let j=0;j<list.length;j+=2)c.lineTo(list[j],list[j+1]);c.closePath();c.fill()}
function diamond(x,y,r,color){poly([x,y-r,x+r*.76,y,x,y+r,x-r*.76,y],color)}
function glow(x,y,r,color,alpha=1){
 const grad=c.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color);grad.addColorStop(1,color+'00')
 c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='lighter';rect(x-r,y-r,2*r,2*r,grad);c.restore()
}
function sprite(i,x,y,h,w=h){
 const step=pictures.icons.width/4
 c.drawImage(pictures.icons,Math.round((i%4)*step),Math.round((i>>2)*step),Math.floor(step),Math.floor(step),x-w/2,y-h,w,h)
}
function text(content,x,y,size=7,color='#ffefcf',align='center',font='ui',max=460){
 c.save();c.font=(font==='mono'?'':'bold ')+size+'px '+font+',sans-serif';c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';c.lineWidth=1.45;c.strokeStyle='#050818';c.strokeText(content,x,y,max);c.fillStyle=color;c.fillText(content,x,y,max);c.restore()
}
function plate(x,y,w,h){
 const right=x+w,bottom=y+h,cut=Math.min(5,h*.24)
 const dark=c.createLinearGradient(x,y,x,bottom)
 dark.addColorStop(0,'#202343f7');dark.addColorStop(.42,'#090c1ded');dark.addColorStop(1,'#130f20f7')
 const gold=c.createLinearGradient(x,y,x,bottom)
 gold.addColorStop(0,'#f5d697');gold.addColorStop(.3,'#78533e');gold.addColorStop(.8,'#bc8a56');gold.addColorStop(1,'#e7bc73')
 poly([x+cut,y,right-cut,y,right,y+cut,right,bottom-cut,right-cut,bottom,x+cut,bottom,x,bottom-cut,x,y+cut],dark)
 c.strokeStyle='#0a0818';c.lineWidth=1.85;c.stroke();c.strokeStyle=gold;c.lineWidth=.63;c.stroke()
 line(x+5,y+1.5,right-5,y+1.5,'#ebd59c50',.48)
 for(const a of [x,right]){
  diamond(a,y+h*.5,2.75,'#693f31');diamond(a,y+h*.5,1.85,'#ffe09e')
 }
}
function jewel(x,y,r,fill){
 diamond(x,y,r+.34,'#180a16')
 diamond(x,y,r,'#e1af70');diamond(x,y,r-.7,fill)
 poly([x-r*.54,y,x,y-r*.79,x,y], '#fff3bd66')
 poly([x+r*.54,y,x,y+r*.79,x,y], '#21053776')
 diamond(x-.45,y-r*.29,r*.26,'#fffbc4')
}
function status(p,s){
 const max=R.maxHP(s),step=Math.min(9.25,76/max),w=Math.max(59,max*step),end=41+w
 plate(17,7,w+62,27)
 const cx=22,cy=21
 dot(cx,cy,17.8,'#070618');dot(cx,cy,16.8,'#d3a568');dot(cx,cy,16.25,'#4c302c')
 for(let k=0;k<24;k++){
  let a=k*pi/12,x=cos(a),y=sin(a)
  line(cx+x*14.5,cy+y*14.5,cx+x*16.4,cy+y*16.4,k%3?'#ab774b':'#fff9bd',.85)
 }
 c.save();dot(cx,cy,15.05,'#ffe8ad');dot(cx,cy,14.35,'#040a1a');dot(cx,cy,13.6,'#241729');c.clip()
 c.imageSmoothingEnabled=true;c.drawImage(pictures.ader,cx-14.5,cy-14.5,29,29)
 if(p.stun>0)rect(7,6,31,31,'#e2283366')
 c.restore()
 for(let k=0;k<4;k++)jewel(cx+cos(k*pi*.5)*16.6,cy+sin(k*pi*.5)*16.6,2.8,k%2?'#c52646':'#3c608e')
 let size=Math.min(5,step*.59)
 for(let i=0;i<max;i++){
  const x=41+step*(i+.5)
  if(i<p.hp){
   if(p.hp<=2)glow(x,14,9,'#ee1443',.47+.28*sin(time*5))
   jewel(x,14,size,'#f4284b')
  }else{diamond(x,14,size,'#91664a');diamond(x,14,size-.61,'#1c1629')}
 }
 function bar(y,h,val,ink,hi){
  const amount=clamp(val,0,1)*w
  rect(41,y,w,h,'#26203d');stroke(40.7,y-.3,w+.6,h+.6,'#8b7258',.45)
  if(amount>0){
   rect(41,y,amount,h,ink);rect(41,y,amount,.7,hi)
   rect(41+amount-.65,y,.65,h,'#fff8dc')
  }
 }
 bar(21.2,3.7,p.focus*.01,'#168ccb','#b9ffff');bar(28,1.85,1-p.cool/.86,'#da9243','#ffea93')
 line(end+4,11,end+4,30,'#ad866a8a',.51)
 const x=end+11
 dot(x,16,3.65,'#d6b78c');dot(x,16,3.1,'#1a101f');rect(x-1.4,11,2.8,4,'#e7d7b9');rect(x-2.1,10.55,4.2,1.3,'#a37649')
 if(p.bottles){dot(x,16.5,2.5,'#ea2946');dot(x-.7,15.3,.9,'#fff4de')}
 text(p.bottles,x+6,15.6,8.4,'#fff4d6','left')
 dot(x,26,3.4,'#90704c');dot(x,26,2.8,'#ffdf80');diamond(x,26,2,'#9b612f')
 text(s.silver,x+6,26,7.7,'#ffda85','left','ui',17)
 if(s.rune>=0){
  const gem=R.runes[s.rune]
  glow(15,45,10,gem[2],.6);jewel(15,45,4.45,gem[2])
  text(gem[0],22,45,7.4,'#fff5de','left')
 }
}
function ribbon(label,y,col='#fff2d1',size=7.4,max=356){
 c.font='bold '+size+'px ui';let w=Math.min(max,c.measureText(label).width+23)
 plate(240-w/2,y-8,w,16);text(label,240,y,size,col,'center','ui',w-11)
}
function flame(x,y,blue=false){
 const q=sin(time*10+x),col=blue?'#25caff':'#ff9235',h=9+1.15*q+sin(17*time)
 glow(x,y-4,21+q*2,col,.56)
 for(let k=0;k<3;k++){
  let u=(time*.84+k/3)%1
  rect(x+sin(time*5+k)*u*4,y-5-u*14,1-u*.5,1.65-u,blue?'#6bdfffb0':'#ffe3a6c4')
 }
 c.beginPath();c.moveTo(x,y)
 c.bezierCurveTo(x-6,y-2,x+2*q-1,y-7,x+2*q,y-h)
 c.bezierCurveTo(x+2*q,y-6,x+6,y-2,x,y)
 c.fillStyle=col;c.fill();diamond(x,y-3,3.15,'#fff59d');dot(x,y-2,1.32,'#fff')
}
function item(o){
 const {x,y,type:k}=o,f=sin(time*3+x),b=y-14+f*2
 if(o.taken&&k!=='bell'&&k!=='cache')return
 if(k==='road'){
  if(o.route===-1){if(g.t+g.n>0||g.s.returns[g.id]){sprite(0,x,y,47);diamond(x,y-31,4,'#ffc76c')}return}
  const big=o.route===2,unlocked=!big||g.sealCount()===g.needed
  const h=big?80:54
  sprite(unlocked?1:0,x,y+2,h)
  if(unlocked)glow(x,y-h*.38,24,'#ffc363',.4+.1*f)
  if(R.rifts.some(r=>r[0]===g.t&&r[1]===g.n&&r[2]===o.route))diamond(x,y-h+f*2-5,5.4,'#8fffe8')
  if(!big){
   const vault=R.vaults[g.t]
   if(vault[0]===g.n&&vault[1]===o.route){
    glow(x,y-h*.59,32,'#b337ff',.82)
    text('✧',x,y-h*.78,16,'#fce2ff')
   }else text('✦',x,y-h*.81,10,'#fff09e')
  }
  return
 }
 if(k==='save'){
  const lit=g.m.beacons[g.shrines.indexOf(o)+1]
  if(lit){
   glow(x,y-24,46,'#49eedc',.35)
   for(let i=1;i<=8;i++){
    const u=(time*.32+.61*i)%1
    diamond(x+sin(i*4+u*5)*18,y-u*55,1.32*sin(u*pi),'#a5faff')
   }
  }
  sprite(2,x,y+1,51);flame(x+14,y-24,true);glow(x+8,y-13,30,'#3abdc7',.34)
 }
 if(k==='torch'){sprite(7,x,y+1,29);flame(x,y-23)}
 if(k==='urn')sprite(5,x,y+1,22)
 if(k==='spirit'){
  c.save();c.globalAlpha=.81;glow(x,y-19,27,'#66ffe9',.5)
  sprite(15,x,y+f*1.4,37);c.restore()
  const quest=g.n===R.vow[g.t]&&g.s.quest[g.t]!==3
  text(quest?'!':'•••',x,y-43+f,9,quest?'#ffdf8a':'#a3f8f9')
 }
 if(k==='cache'){
  c.save();if(o.taken)c.globalAlpha=.38;else glow(x,b,19,'#ffad22',.67)
  sprite(3,x,y+4,28);c.restore();if(!o.taken)text('✦',x,b-11+f*2,10,'#ffe3aa')
 }
 if(k==='heart'){
  glow(x,b,13,'#e32142',.65)
  dot(x-2,b-1,2.8,'#ff4659');dot(x+2,b-1,2.8,'#ff4659');poly([x-4.6,b,x,b+5,x+4.6,b],'#fc354d');dot(x-2,b-2,1,'#fff1ad')
 }
 if(k==='gem'){
  glow(x,b,9,'#f69b17',.56)
  c.save();c.translate(x,b);c.scale(.38+.62*abs(cos(time*3+x*.021)),1)
  dot(0,0,4.02,'#5a3313');dot(0,0,3.51,'#ffdc69');dot(0,0,2.73,'#b25e23')
  diamond(0,0,2.4,'#ffed9f');line(-1.8,-2.5,.5,-3,'#ffffdb',.98);c.restore()
 }
 if(k==='prize'){
  const color=R.runes[g.t][2]
  glow(x,b-12,41,color,.88)
  c.save();c.translate(x,b-12);c.rotate(time)
  for(let k=0;k<8;k++){c.rotate(pi/4);diamond(0,-22,3,color)}
  c.restore()
  diamond(x,b-12,15,'#ffd497');diamond(x,b-12,13,'#110f31');diamond(x,b-12,9,color);diamond(x,b-12,5,'#fff')
 }
 if(k==='seal'){
  glow(x,b,19,'#71f7f1',.67);diamond(x,b,10,'#fdf6c2');diamond(x,b,8.8,'#18324d');diamond(x,b,5.8,'#5bfff6');diamond(x,b,3,'#f7fffe')
 }
 if(k==='spring'){
  for(let j=0;j<3;j++){
   const v=y-(time*22+j*6)%18
   line(x-8,v,x,v-4,'#6dfff3',1.5);line(x,v-4,x+8,v,'#6dfff3',1.5)
  }
  rect(x-13,y-3,26,3,'#55bda3');glow(x,y-2,16,'#4bdfff',.55)
 }
 if(k==='bell'){
  sprite(6,x,y,48);glow(x,y-20,18,o.taken?'#3ff9cd':'#ff8c29',.69);if(!o.taken)text('✧',x,y-51+f,12)
 }
}
function runeRing(x,y,r,rotation,col,opacity){
 c.save();c.translate(x,y);c.rotate(rotation);c.globalAlpha*=opacity
 for(let k=0;k<2;k++){
  c.beginPath();c.arc(0,0,r-k*2.5,0,tau);c.strokeStyle=col;c.lineWidth=k?.42:.85;c.stroke()
 }
 for(let j=0;j<8;j++){
  c.rotate(pi/4);diamond(0,-r,2.3,col)
  if(j%2===0)line(0,-r+3,r-3,0,col,.7)
 }
 c.restore()
}
function hero(lag){
 const {p,echoes}=g
 const drift=lag*120
 const xx=Math.abs(p.x-g.lastX)<6?(g.lastX-p.x)*drift:0
 const yy=Math.abs(p.y-g.lastY)<8?(g.lastY-p.y)*drift:0
 for(const b of echoes){c.save();c.globalAlpha=b.ttl*2.4;Actors.hero(c,b.x,b.y,b.face,'dash',0,38);c.restore()}
 c.save();c.translate(xx,yy)
 const x=p.x,y=p.y,d=p.face,age=g.time-(p.land??-1)
 if(p.base){
  c.fillStyle='#060916b8';c.beginPath();c.ellipse(x,y-.6,13,1.6,0,0,tau);c.fill()
  if(age>0&&age<.16)for(let j of [-1,1]){
   const v=age/.16
   line(x+j*(4+v*13),y-1,x+j*(18+v*6),y-1-v*2,'#ffe7b481',1-v)
  }
 }
 if(p.cast>.12){
  const u=(.38-p.cast)/.26
  glow(x+d*14,y-20,23,'#68baff',(1-u)*.92)
  runeRing(x+d*15,y-21,10+11*u,u*2,'#90edff',.85*(1-u))
 }
 if(p.dash>0){
  const hue=R.lash(g.s).color
  for(let i=0;i<8;i++){
   const t=(g.time*5+i*.137)%1,X=x-d*(7+t*31),Y=y-3.5-i*3.15
   line(X,Y,X-d*(7+14*sin(pi*t)),Y+sin(i)*1.2,i%2?hue+'aa':'#fffbddb3',.35+sin(pi*t)*.52)
  }
  glow(x-14*d,y-12,21,hue,.24)
 }
 if(p.inv>0&&p.stun<=0&&g.time>.85)c.globalAlpha=.79+.21*cos(time*35)
 if(p.hp===0)c.globalAlpha=1-clamp(g.out*1.5,0,1)
 if(p.lash>0&&p.hp)Lash.hero(c,p,g.s,settings.shake)
 else Actors.hero(c,x,y,d,p.hp?p.pose:'hurt',p.frame,38)
 if(g.s.rune>=0&&p.lash<=0){
  const color=R.runes[g.s.rune][2]
  for(let j=0;j<3;j++)diamond(x+sin(time*3+j*2.1)*12,y-17+cos(time*3+j*2.1)*4,1.1,color)
 }
 c.restore()
 for(const z of g.shots){
  const X=z.x-lag*z.dx,Y=z.y-lag*z.dy
  c.save();c.translate(X,Y);c.rotate(Math.atan2(z.dy,z.dx));glow(0,0,24,'#236fff',.74)
  for(const j of [-1,1]){
   c.beginPath();c.moveTo(0,0)
   for(let i=0;i<13;i++)c.lineTo(-i*2.7,j*sin(.65*i+time*29)*4.2)
   c.strokeStyle=j===1?'#6affffad':'#7a9bffb3';c.lineWidth=1.21;c.stroke()
  }
  poly([-31,0,-4,-3.8,8,0,-4,3.8],'#53cfff');poly([-25,0,0,-1.95,8,0,0,1.95],'#fff')
  diamond(-2,0,8,'#aefbff');diamond(-2,0,5,'#fff');c.restore()
 }
}
function hud(){
 const {p,s,needed,near,toast,boss,t,n}=g
 status(p,s)
 if(boss){
  const x=125,y=244,w=230
  plate(x,y,w,19);text(Wardens.names[boss.i],240,y+6.6,8.1,'#ffebbe')
  const span=w-16,health=span*boss.hp/boss.max
  rect(x+8,y+12,span,3.9,'#4d1a28');rect(x+8,y+12,health,3.9,boss.color)
  rect(x+8,y+12,health,.83,boss.flash>0?'#fff':'#fff4d594')
  for(let d=1;d<4;d++)rect(x+8+d*span/4,y+11.6,.74,4.7,'#260e2a')
  for(let edge of [x,x+w]){
   jewel(edge,y+9.5,7.5,boss.color)
   const sign=edge===x?-1:1
   for(let i=0;i<3;i++)line(edge+sign*6,y+8+i*2,edge+sign*(19-i*4),y+4+i*3,'#e9c07c',.89)
  }
 }else{
  plate(173,7,134,19);text(g.a.name,240,13.6,7.9,'#fff3d2','center','ui',128)
  let d=clamp(g.p.x/g.a.width,0,1)
  rect(178,20,124,1,'#555469');rect(178,20,124*d,1,'#ffd699')
  for(const o of g.shrines)diamond(178+o.x/g.a.width*124,20,2.2,'#70fbe7')
  diamond(178+d*124,20,2.6,'#fff5db')
  if(g.annex){plate(314,7,36,19);text('Trial',332,16,7,'#f8bcff')}else{
  plate(314,7,36,19);text(g.sealCount()+' / '+needed,335,16,7.8,'#e9fbff');jewel(321,16.5,5.2,'#3bfaff')}
 }
 if(near){
  const str=near.type==='road'?near.route<0?'Return':near.route===2?'Far gate':'Crossing':near.type==='save'?'Shrine':'Speak'
  const x=clamp(near.x-g.cx,50,430),y=clamp(near.y-g.cy-64,59,225)
  plate(x-29,y-7,58,14);text((settings.touch?'': '↑ ')+str,x,y,7.4,'#ffecbd')
  $('use').textContent=str
 }
 $('use').hidden=!near
 if(toast){c.save();c.globalAlpha*=clamp((toast.duration-toast.age)*4.7,0,1);ribbon(toast.text,42,'#ffe4a9',8);c.restore()}
 else if(g.annex&&p.x<244)ribbon(['Hold Jump for a full leap','Hold Jump to drift between trees','Dash twice in the air','Dash twice over the coals','Jump again near the top','Jump again before you fall','Strike through the bars','Leap to strike the high bells','Jump again after the spring','Use both air dashes','Keep moving on amber stones','Spring, jump, then dash'][t],45,'#efc5ff')
 else if(!boss&&g.n===0&&!g.t&&g.cx>670&&!g.cp&&g.cx<1200)ribbon(settings.touch?'Dash through danger    ·    Rite casts a spell':'C  Dash through danger      V  Cast      H  Heal',settings.touch?45:249)
 else if(!boss&&!t&&!n&&!s.done[0]&&!g.cp&&p.x<687){
  let h=settings.touch?'Whip the urn   ·   Hold Jump to leap higher':'← →  Move      Z  Whip      Space  Jump      ↑  Enter'
  if(p.x>420)h=settings.touch?'Tap Speak beside the pilgrim':'↑  Speak to the pilgrim       M  Atlas       Esc  Pause'
  ribbon(h,settings.touch?45:249,'#ffedc4',7.2,295)
 }
}
function draw(now,lag=0){
 time=now;resize()
 c.setTransform(unit,0,0,unit,0,0);c.globalAlpha=1
 Theatre.sky(c,g,time,pictures,colors)
 c.save()
 const shake=settings.shake?g.shake:0
 // Keep camera movement smooth between fixed simulation steps. Skip interpolation at warps.
 const cx=g.cx+(g.lastCX!=null&&abs(g.lastCX-g.cx)<5?(g.lastCX-g.cx)*120*lag:0)
 const cy=g.cy+(g.lastCY!=null&&abs(g.lastCY-g.cy)<5?(g.lastCY-g.cy)*120*lag:0)
 c.translate(Math.round((-cx+sin(now*122)*shake*.56)*unit)/unit,Math.round((-cy+sin(now*156)*shake*.37)*unit)/unit)
 const visible=o=>o.x+(o.w||0)>g.cx-102&&o.x<g.cx+566
 const local=g.a.plats.filter(visible)
 if(!g.boss)for(const o of local)Masonry.dressing(o,c,g,time,pictures,colors)
 for(const o of local)Masonry.surface(o,c,g,time,pictures,colors)
 for(const o of g.a.things){
  if(visible(o))item(o)
  if(o.type==='bell'&&!o.taken&&abs(o.gate-g.cx-240)<260)Masonry.barrier(o.gate,c,g,time,pictures,colors)
 }
 for(const o of g.a.hazards)if(visible(o))Masonry.danger(o,c,g,time,pictures,colors)
 if(g.boss){c.save();c.globalAlpha=g.win?Math.min(1,g.win*.94):1;Wardens.draw(c,g.boss,g.win);c.restore()}
 else Hostiles.draw(c,g.host,g.cx,g.cy)
 hero(lag)
 for(const b of g.bits)rect(b.x,b.y,b.size,b.size,b.color)
 for(const b of g.floaters)text(b.amount,b.x,b.y-(.46-b.ttl)*40,11,'#fff3a3')
 c.restore();Theatre.weather(c,g,time,pictures,colors)
 if(g.flash>0&&settings.shake)rect(0,0,480,270,'rgba(228,22,55,'+g.flash+')')
 hud()
 if(g.win>0||g.out>0)rect(0,0,480,270,'rgba(1,4,14,'+(g.win?Math.max(0,1-g.win):g.out)+')')
}
return {ready,draw}
})()
