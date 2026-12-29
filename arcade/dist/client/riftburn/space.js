'use strict';
// The distant panoramas drift very slowly. Everything in front of them is
// painted separately, so station rims, debris and lights travel at their own depth.
const Space=(()=>{
 const atlas=typeof Image==='undefined'?null:new Image()
 if(atlas)atlas.src='skies.webp'
 const {sin,cos,PI,abs,min,max}=Math,TAU=2*PI
 const palette=[
  '060d21 101f3b 203c64 448cc2 9feaff f2be76',
  '120e1f 29182b 542e31 a45840 ffc67b fff0bb',
  '041120 072438 154858 238696 87ffdf 8aafff',
  '100b1e 291324 502333 9b3541 ff8752 ffc87c',
  '0d0a27 251743 45296d a071da fad4ff 8accff',
  '090f26 10294a 23577f 4f9dce ccedff 78ffdf',
  '04131b 092b2b 18483f 508e69 bcffc2 e3e18a',
  '100b1d 271931 563339 aa6b40 ffca6b fff6ae',
  '130a23 301733 663353 bf6389 ffd6dc fff1b5'
 ].map(s=>s.split(' ').map(c=>'#'+c))
 const rng=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 const wrap=(x,w)=>(x%w+w)%w
 let sector=-1,sky=null,assets
 let ink,body,steel,rim,lamp,sun
 function poly(c,col,...p){
  c.fillStyle=col;c.beginPath();c.moveTo(p[0],p[1])
  for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1])
  c.closePath();c.fill()
 }
 function line(c,col,w,...p){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(p[0],p[1])
  for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1])
  c.stroke()
 }
 function box(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function disc(c,col,x,y,r,w=0,a=0,b=TAU){
  c.beginPath();c.arc(x,y,r,a,b)
  if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}else{c.fillStyle=col;c.fill()}
 }
 function glow(c,col,x,y,r){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col+'b0');g.addColorStop(.32,col+'45');g.addColorStop(1,col+'00')
  box(c,g,x-r,y-r,r*2,r*2)
 }
 // Bilaterally lit salvage, including the cutaway sides of broken asteroids.
 function stone(c,k){
  const rnd=rng(87+9*k),p=[]
  for(let j=0;j<13;j++){let a=j/13*TAU,r=35+rnd()*28;p.push([cos(a)*r,sin(a)*r*.79])}
  for(let j=0;j<p.length;j++){
   const [x,y]=p[j],[u,v]=p[(j+1)%p.length]
   const a=x*.68+3,b=y*.75-2,d=u*.68+3,e=v*.75-2
   poly(c,(y<0&&x>0?rim:y<0?steel:body),x,y,u,v,d,e,a,b)
   poly(c,x>0&&y<0?steel:rnd()<.55?ink:body,a,b,d,e,-7,6)
   if(y<0)line(c,(x>0?lamp:rim)+'99',1.6,x,y,u,v)
  }
  for(let n=0;n<29;n++){const x=rnd()*46-22,y=rnd()*31-15;poly(c,rnd()<.82?ink:steel,x,y,x+2,y-2,x+6,y+2)}
 }
 function shard(c,k){
  const rnd=rng(k*17+819)
  for(let j=0;j<4;j++){
   c.save();c.translate((j-1.5)*17,18);c.rotate(.55*(j-1.5)+rnd()*.42)
   const h=(j===1?89:30+32*rnd()),w=9+rnd()*13,facet=h*.61
   poly(c,body,-w,33,-w,-facet,4,-h,w,-facet,w,33)
   poly(c,steel,4,-h,3,6,w,25,w,-facet)
   poly(c,rim,-w,-facet,4,-h,1,-facet*.76)
   poly(c,lamp+'a0',4,-h,w,-facet,1,-facet*.76)
   poly(c,rim+'bb',2,-facet*.76,w,-facet,w,10)
   line(c,lamp+'b0',1.4,-w,-facet,4,-h,w,-facet,w,17)
   line(c,sun+'75',1,2,-facet*.76,2,8)
   c.restore()
  }
 }
 function portholes(c,x,y,num,rows,col=lamp){
  for(let j=0;j<rows;j++)for(let i=0;i<num;i++)if(((i*41+j*17)*7)%11>3)
   box(c,((i+j)%5?col:sun)+(j%3?'9b':'5f'),x+7*i,y+5*j,3.5,1.7)
 }
 function spindle(c,k){
  // Angular elevator, cooling fins and launch gantries.
  const furnace=sector===3,rnd=rng(113+k)
  for(const d of [-1,1]){
   c.save();c.scale(d,1)
   const h=66+35*rnd()
   line(c,steel,3,12,-78,85,22,20,61)
   line(c,ink,6,22,16,127,16,104,54,25,54)
   for(let j=0;j<6;j++)line(c,body,3,36+j*14,18,50+j*14,51)
   for(let j=0;j<7;j++){
    const x=j*16+29,y=17+(furnace?-rnd()*h:rnd()*18)
    box(c,ink,x,y+1,14,140)
    box(c,steel,x,y+1,5,126)
    box(c,rim,x,y,12,2)
    if(j%3===0||furnace){box(c,body,x+4,y-26,6,26);box(c,lamp,x+4,y-26,5,2)}
    if(furnace){
     glow(c,lamp,x+5,y-26,26)
     box(c,rim,x+4,y+16,2,42);box(c,lamp,x+4,y+17,1,28)
    }else portholes(c,x+2,y+9,2,4)
   }
   c.restore()
  }
  box(c,body,-2,-173,4,78);box(c,rim,-1,-178,2,34);box(c,lamp,-2,-179,4,3)
  box(c,ink,-12,-137,23,139);box(c,steel,-11,-137,5,79)
  box(c,body,-30,-89,61,192)
  for(let j=0;j<10;j++){
   const y=j*17-97,w=j%4===2?50:24+j*2
   box(c,ink,-w,y,w*2,10);box(c,steel,-w,y,w*.76,10)
   box(c,rim,-w,y,w*1.4,1.8);portholes(c,-w*.65,y+3,6,1)
  }
  if(furnace)glow(c,lamp,0,-79,55)
 }
 function relic(c,k){
  // A hewn monolith, cut halfway across by luminous script.
  const rnd=rng(k*42+71),w=20+k*6
  poly(c,ink,-w,125,-w,-90,0,-156,w,-90,w,125)
  poly(c,steel,0,-156,-w,-90,1,-72)
  poly(c,rim,0,-156,w,-90,1,-72)
  poly(c,body,1,-72,w,-90,w,125,1,125)
  line(c,lamp+'70',1.3,-w,70,-w,-90,0,-156,w,-90,w,72)
  for(let j=0;j<11;j++){
   const y=-58+13*j
   line(c,lamp+'a5',1.5,1,y,6,y+4,-3,y+7,-7,y+rnd()*5)
   if(rnd()<.55)line(c,lamp+'66',1.3,3,y+5,9,y+1)
  }
  for(let j=0;j<6;j++){const n=w+3+7*j;box(c,ink,-n,44+j*11,n*2,12);box(c,steel,-n,44+j*11,n*2,2)}
  glow(c,lamp,0,-87,30)
 }
 function spire(c,k){
  for(let j=-2;j<=2;j++){
   c.save();c.translate(j*35,abs(j)*47+(j+k)%3*8)
   const dark=j%2?body:ink
   poly(c,dark,-21,100,-21,-81,-15,-97,0,-201,16,-97,21,-81,21,100)
   poly(c,steel,0,-201,16,-98,2,-76)
   line(c,rim,1.4,-15,-97,0,-201,16,-97)
   box(c,steel,-23,-90,46,4);box(c,steel,-21,-18,42,3)
   for(let x=-11;x<=11;x+=11){
    poly(c,(j===0?sun:lamp)+'9d',x-3,-30,x-3,-64,x,-75,x+3,-64,x+3,-30)
    box(c,rim,x-2,-14,4,69)
   }
   c.restore()
  }
  for(let d of [-1,1]){c.beginPath();c.moveTo(0,-65);c.bezierCurveTo(d*10,-10,d*89,-11,d*110,57);c.lineWidth=8;c.strokeStyle=body;c.stroke()}
 }
 // Reused rotational parts. Each band has separate linework so the hubs
 // can counter-rotate without rebuilding hundreds of marks every frame.
 function dial(c,k){
  const teeth=sector===7,petals=sector===8,sigils=sector===6
  const n=teeth?48:sigils?18:petals?16:24
  const col=petals?lamp:sun
  if(teeth||sector===0||sector===3)disc(c,ink,0,0,146,20)
  disc(c,steel,0,0,145,teeth?12:4);disc(c,rim,0,0,157,2)
  disc(c,col+'96',0,0,135,1.5)
  c.save()
  for(let j=0;j<n;j++){
   c.rotate(TAU/n)
   if(teeth){box(c,body,-7,-167,14,16);box(c,rim,-7,-168,14,2)}
   if(sector===4){line(c,rim,1.6,0,148,105,1,0,-148);if(j%4===0)poly(c,col+'65',0,155,7,126,0,103,-7,126)}
   else if(petals){
    c.beginPath();c.moveTo(0,-20);c.quadraticCurveTo(-35,-106,0,-135);c.quadraticCurveTo(35,-106,0,-20)
    c.fillStyle=lamp+'24';c.fill();c.lineWidth=2;c.strokeStyle=rim;c.stroke()
    disc(c,col+'88',0,-120,6,2)
   }else if(sigils){
    line(c,col+'8f',2,-7,-115,6,-128,10,-110,-5,-118)
    if(j%3===0)line(c,rim,2,0,-135,0,-80,20,-68)
   }else if(j%4===0){
    line(c,ink,13,0,-144,0,-25);line(c,steel,4,-4,-145,-4,-29)
    line(c,steel,4,-27,-139,0,-88,27,-139);line(c,rim,2,0,-66,0,-25)
   }
   for(let h=0;h<3;h++)box(c,h?rim:lamp,-8+h*6,-151,2,h?4:9)
  }
  c.restore()
  disc(c,rim,0,0,18,3);disc(c,body,0,0,29,8)
  if(!teeth)disc(c,col,0,0,34,1.4)
  if(k===1)disc(c,lamp+'8f',0,0,173,1)
 }
 function wing(c){
  // The support convoy never has collision markers. Its paired afterburners
  // and hanging radiator panels face away from the incoming fleet.
  poly(c,body,-152,-13,-56,-20,-22,-34,22,-34,31,-19,157,-8,134,12,36,12,13,24,-85,21,-152,10)
  poly(c,steel,-150,-13,-40,-19,21,-22,157,-8,56,-5,-130,-5)
  box(c,rim,-120,-6,203,2);portholes(c,-118,0,28,2)
  for(let j=0;j<7;j++)poly(c,ink,-133+j*13,9,-124+j*13,9,-115+j*13,29,-123+j*13,26)
  box(c,steel,-28,-43,40,9);box(c,lamp,-18,-42,9,2);box(c,rim,-20,-54,2,18)
  for(let j=0;j<2;j++){
   const y=j*15-8
   glow(c,lamp,-152,y,21)
   poly(c,lamp+'66',-147,y-2,-219,y,-147,y+3);box(c,lamp,-153,y-3,6,6)
  }
 }
 function canopy(c){
  for(let j=0;j<11;j++){
   c.save();c.translate((j-5)*11,45+abs(j-5)*4);c.rotate(sin(j*41)*.54)
   c.beginPath();c.moveTo(0,55);c.bezierCurveTo(57,-35,-38,-51,6,-128);c.bezierCurveTo(-75,-34,30,-8,0,55)
   c.fillStyle=j%3===0?steel:j%3===1?body:ink;c.fill();c.strokeStyle=rim+'79';c.stroke()
   disc(c,lamp+'66',6,-115,1.8);c.restore()
  }
 }
 function gantry(c,k){
  // Passing the overhanging hulls at the edges of the flight corridor.
  const furnace=sector===3
  const R=rng(k*139+57)
  for(let j=0;j<16;j++){
   const x=j*15-118,h=12+R()*40
   box(c,ink,x,-h,14,83)
   box(c,steel,x+5,-h,8,h)
   box(c,rim,x+5,-h,8,1.2)
   if(j%5===1){
    box(c,ink,x+4,-h-27,2,28)
    box(c,lamp,x+4,-h-28,2,2)
    if(furnace){
     box(c,rim,x-1,-h-17,14,33)
     box(c,ink,x,-h-16,11,35)
     glow(c,lamp,x+6,-h-16,25)
     box(c,sun,x,-h-17,11,3)
    }
   }
  }
  poly(c,ink,-130,12,-100,-18,72,-18,117,-3,103,15,80,24,70,68,-90,70,-109,27)
  poly(c,body,-130,12,-100,-18,72,-18,117,-3,45,-6,21,7)
  line(c,steel,2,-130,12,-100,-18,72,-18,117,-3)
  line(c,rim,1.5,-101,-16,-61,-16)
  box(c,steel,-37,-34,72,20)
  box(c,ink,-40,-27,75,8)
  portholes(c,-34,-24,9,1)
  for(let j=0;j<5;j++){
   box(c,steel,39+j*8,2,6,10)
   box(c,lamp,40+j*8,2,3,4)
  }
  for(let j=0;j<4;j++){
   let x=-100+j*29
   line(c,steel,3,x,11,x+12,28,x+24,11)
  }
  line(c,rim,1,-14,4,21,4,35,-3,72,-3)
  for(let j=0;j<6;j++)box(c,lamp,-27+j*8,-33,5,1)
 }
 function image(w,h,fn,k=0){
  const cv=document.createElement('canvas')
  cv.width=w;cv.height=h
  const c=cv.getContext('2d')
  c.translate(w/2,h/2);fn(c,k)
  return cv
 }

 function manta(c,x,y,size,p){
  c.save();c.translate(x,y);c.rotate(sin(p*.73)*.15);c.scale(-size,size)
  for(let side of [-1,1]){
   c.save();c.scale(1,side)
   const h=90+45*sin(p),s=35*cos(p)
   c.fillStyle=body;c.beginPath();c.moveTo(70,0)
   c.bezierCurveTo(44,16,-49,h+s*.42,-111,h)
   c.bezierCurveTo(-61,h-33,-81,40,-44,0)
   c.fill();c.strokeStyle=rim;c.lineWidth=1.8;c.stroke()
   c.fillStyle=steel;c.beginPath();c.moveTo(42,10)
   c.quadraticCurveTo(-51,h-25,-87,h-4);c.quadraticCurveTo(-48,h-29,-20,9);c.fill()
   for(let j=0;j<10;j++)disc(c,j%3?rim:lamp,-12-j*8,6+(h-16)*j/10,1+j*.16)
   c.restore()
  }
  for(let j=-1;j<=1;j++){
   c.beginPath();c.moveTo(-35,j*8)
   c.bezierCurveTo(-111,j*26,-125,j*35+25*sin(p*2),-212+abs(j)*37,j*15+21*sin(p*2-1))
   c.strokeStyle=j?rim:steel;c.lineWidth=j?1.3:6;c.stroke()
  }
  poly(c,body,-86,0,-16,-15,61,-10,92,0,42,16,-17,15)
  line(c,rim,2,-70,-3,32,-11,73,-6)
  for(let j=0;j<6;j++)disc(c,lamp,39-j*12,1,2-j*.18)
  c.restore()
 }
 function veil(c){
  // A two-pass aurora ribbon with a ragged lower edge.
  const r=rng(963)
  const fade=c.createLinearGradient(0,160,0,-120)
  fade.addColorStop(0,'#bbedff');fade.addColorStop(.32,'#6bffdc80');fade.addColorStop(.8,'#997aff20');fade.addColorStop(1,'#8054fa00')
  c.fillStyle=fade
  for(let j=-680;j<680;j+=2){
   let y=73+sin(j*.008)*26+sin(j*.014)*28+cos(j*.005)*30
   c.globalAlpha=.32+r()*.68;c.fillRect(j,-150,2.2,150+y+r()*9)
  }
 }
 function rays(c){
  const rnd=rng(997)
  for(let j=0;j<15;j++){
   const x=rnd()*1270-635,w=8+rnd()*127
   const gr=c.createLinearGradient(x,-332,x-319,335)
   gr.addColorStop(0,lamp);gr.addColorStop(.55,lamp+'66');gr.addColorStop(1,lamp+'00')
   c.globalAlpha=.17+rnd()*.44
   poly(c,gr,x,-350,x+w*.39,-350,x+w-323,344,x-323,344)
  }
 }
 function init(i){
  sector=i;[ink,body,steel,rim,lamp,sun]=palette[i]
  const R=rng(963+i),dots=[]
  for(let j=0;j<150;j++){
   const z=R()**2
   dots.push({x:R()*1316,y:R()*746,speed:13+z*211,w:.7+z*2.35,phase:R()*TAU})
  }
  const layer=new Map()
  const draw=(name,w,h,fn,k)=>{
   const id=name+k
   if(!layer.has(id))layer.set(id,image(w,h,fn,k))
   return layer.get(id)
  }
  // Limit memory usage on phones. Release the old sector's backing stores
  // when moving forward, including any foreground scenery splashes.
  if(assets)for(const c of assets.layer.values())c.width=c.height=1
  assets={dots,layer,draw}
  if(typeof document==='undefined')return
  const cv=document.createElement('canvas')
  cv.width=640;cv.height=360;const c=cv.getContext('2d')
  c.fillStyle=body;c.fillRect(0,0,640,360)
  glow(c,rim,460,168,280);glow(c,steel,160,20,196);glow(c,lamp,528,82,45)
  disc(c,ink,468,149,83);disc(c,rim,468,149,83,2)
  sky=cv
 }
 function sprite(c,img,x,y,scale=1,rot=0,ys=scale){
  if(rot===0&&ys===scale){c.drawImage(img,x-img.width*scale/2,y-img.height*scale/2,img.width*scale,img.height*scale);return}
  c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(scale,ys)
  c.drawImage(img,-img.width*.5,-img.height*.5);c.restore()
 }
 function background(c,i,t){
  const w=atlas?.naturalWidth/3,h=atlas?.naturalHeight/3
  if(w&&h){
   const z=.84+.017*sin(t*.073+.5),u=.5+.45*sin(t*.061-1.1),v=.5+.32*cos(t*.079+i)
   c.drawImage(atlas,w*((i%3)+(1-z)*u),h*(Math.floor(i/3)+(1-z)*v),w*z,h*z,0,0,1280,720)
  }else if(sky)c.drawImage(sky,0,0,1280,720)
  else box(c,body,0,0,1280,720)
 }
 function lights(c,i,t){
  const d=assets.draw
  if(i===5){
   const a=d('veil',1360,320,veil)
   c.globalAlpha=.74
   sprite(c,a,650+sin(t*.25)*140,85+22*cos(t*.3),1.39,.05,.95)
   c.globalAlpha=.48
   sprite(c,a,627-cos(t*.24)*150,110-sin(t*.23)*24,-1.38,-.11,1.1)
  }else if(i===2||i===4||i===6||i===8){
   c.globalAlpha=(i===8?.48:.28)+.095*sin(t*.4)
   sprite(c,d('rays',1360,688,rays),700+sin(t*.17)*70,300,1.18,.048*sin(t*.27))
  }
 }
 function motes(c,i,t){
  const dots=assets.dots
  const swaying=i===2||i===3||i===5||i===8,down=i===5||i===8
  c.fillStyle=lamp
  for(let j=0;j<dots.length;j++){
   const {x,y,speed,w,phase}=dots[j]
   const sx=wrap(x-t*speed,1316)-12,sy=swaying?wrap(y+(down?1:-1)*t*speed*.31+12*sin(t*.95+phase),746)-14:y
   c.globalAlpha=.38+.21*sin(t*1.6+phase)
   if(j%17===0){
    c.fillRect(sx-w*2,sy,w*4,.85);c.fillRect(sx,sy-w*1.9,.9,w*3.8)
   }else if(i===8&&j%4===0){
    c.fillRect(sx,sy,w*2,w*sin(t*4+phase))
   }else if(i===3){
    c.fillRect(sx,sy,w*1.3,1.1);c.fillRect(sx+w,sy-1,w,.75)
   }else c.fillRect(sx,sy,w*(swaying?1:1.75),min(w,1.6))
  }
  if(![2,6,7,8].includes(i)){
   for(let j=0;j<3;j++){
    const u=wrap(t+2.8*i+1.43*j,11.7)
    if(u>1.7)continue
    const x=1410-j*206-u*804,y=25+j*45+u*226
    c.globalAlpha=.56*sin(u/1.7*PI)
    for(let m=0;m<5;m++)line(c,lamp,1.9-m*.39,x+m*28,y-m*7.9,x+(m+1)*28,y-(m+1)*7.9)
   }
  }
 }
 function settlement(c,i,t){
  const d=assets.draw,rad=d('dial',352,352,dial,1)
  let x=wrap(1390-t*44,2220)-356,y=159+25*sin(.18*t)
  c.globalAlpha=.61
  if(i===0||i===3){
   // The hub is mounted vertically. A distant convoy crosses behind it.
   for(let j=0;j<3;j++){
    let a=wrap(370+t*97-j*174,2190)-290
    c.globalAlpha=.56-j*.072
    sprite(c,d('sled',448,116,wing),a,436+j*51-.12*a,.67-j*.13,-.115)
   }
   c.globalAlpha=.87
   c.save();c.translate(x,i===0?y:620-y*.4);c.rotate(i===0?.36:-.24)
   c.save();c.scale(.87,1);sprite(c,rad,0,0,.94,t*.09);c.restore()
   sprite(c,d('pylon',288,380,spindle,1),0,-43,.61)
   c.globalAlpha=.45+.24*sin(t*2.2)
   glow(c,lamp,0,-151,18)
   c.restore()
  }else if(i===1){
   sprite(c,rad,x,620,1.54,t*.057)
   sprite(c,d('pylon',288,380,spindle,2),x,580,1.15,.21)
  }else if(i===4||i===6||i===8){
   const y0=i===4?178:500
   c.globalAlpha=i===6?.57:.76
   sprite(c,rad,x,y0,1.22,t*.045)
   sprite(c,rad,x,y0,.66,-t*.096)
   if(i===6)sprite(c,d('monolith',200,336,relic,1),x,y0+180,1.23)
   if(i===4)sprite(c,d('rock',168,168,shard,1),x,y0,.92,0)
   if(i===8)sprite(c,d('spire',238,416,spire,2),x,y0+300,1.28)
  }else if(i===7){
   c.globalAlpha=.68
   for(let j=0;j<5;j++){
    const x0=wrap(1620-t*47+j*420,2100)-390
    const y0=712+cos(j*3)*123,scale=1.48+.43*cos(j*7)
    sprite(c,rad,x0,y0,scale,(j%2?-1:1)*t*.095)
    sprite(c,rad,x0,y0,scale*.71,(j%2?1:-1)*t*.096)
   }
  }
 }
 function bank(c,i,t){
  // Each silhouette has a fixed seed, including orientation when the
  // horizontal track wraps outside the camera.
  const d=assets.draw,isGem=i===4||i===5
  for(let j=0;j<14;j++){
   const x=wrap(j*175-t*64,2450)-265
   if(x<-188||x>1468)continue
   let y=663+sin(j*232)*46,scale=.55+.27*cos(j*71)
   c.globalAlpha=.48
   if(isGem)sprite(c,d('rock',168,168,shard,j%3),x,y+37,scale*2.1,sin(j*87)*.4)
   if(i===6||i===8){
    const art=i===6?d('monolith',200,336,relic,j%3):d('spire',238,416,spire,j%3)
    sprite(c,art,x,y+15,scale*1.47,i===6?.17*sin(j):0)
   }
   if(i===3||i===0&&j%2===0)sprite(c,d('pylon',288,380,spindle,j%3),x,y+24,scale,i===0?.17:0)
  }
 }
 function ocean(c,t){
  const x=wrap(1150-t*92,2540)-360
  c.globalAlpha=.69;manta(c,x,433+sin(t*.43)*78,1.36,t*1.8)
  for(let j=0;j<8;j++){
   c.globalAlpha=.38+j*.028
   const a=wrap(520-t*81+j*101,1940)-116
   manta(c,a,144+37*sin(.013*a+j*3+t*.3),.175+j*.022,t*2.4-j)
  }
 }
 function fragments(c,i,t){
  const d=assets.draw,count=i===1?34:i===4?18:9
  const isGem=i===4||i===5
  for(let j=0;j<count;j++){
   const z=(1+sin(41*j))*.5,x=wrap(j*619-t*(68+z*46),1620)-170
   if(x<-92||x>1372)continue
   const y=386+sin(j*121)*272+sin(j*811+t*.28)*37
   c.globalAlpha=.34+.2*z
   const a=d('rock',168,168,isGem?shard:stone,j%4)
   sprite(c,a,x,y,(.1+.38*z*z)*(i===1?1.44:.84),j+t*.14)
  }
 }

 function foreground(c,i,t){
  const d=assets.draw
  const isDark=i===0||i===1||i===3||i===7
  const topH=69
  for(let j=0;j<9;j++){
   const x=wrap(362*j+373-t*232,3258)-320
   if(x<-318||x>1598)continue
   const flip=j%3===0
   const y=flip?topH-19:719,side=flip?-1:1
   let a,rot=0,scale,y0
   if(i===1||isDark&&j%4===2){
    a=d('near',154,154,stone,j%3);scale=1.43+.4*cos(j)
    y0=y+11*side;rot=j+t*.22
   }else if(i===0||i===3){
    a=d('hull',268,164,gantry,j%3);scale=.86+.44*sin(j)
    y0=y-11*side;rot=.1*sin(j*62)
   }else if(isDark){
    a=d('dial',352,352,dial,1);scale=.7+.6*(.5+.5*sin(j))
    y0=y+(149*scale-51)*side;rot=.1*t*side
   }else if(i===4||i===5){
    a=d('rock',168,168,shard,j%3);scale=1.55+.45*sin(j);rot=.22*sin(j)
    y0=y+37*side
   }else if(i===2){
    a=d('kelp',200,220,canopy);scale=1.5+.55*sin(j)
    y0=y+87*side;rot=.17*sin(j+t*1.5)
   }else if(i===6){
    a=d('monolith',200,336,relic,j%3);scale=1+.5*sin(j);rot=.32*sin(j)
    y0=y+(151*scale-60)*side
   }else{
    a=d('spire',238,416,spire,j%3);scale=.96+.47*sin(j)
    y0=y+(197*scale-74)*side
   }
   c.globalAlpha=.86
   sprite(c,a,x,y0,scale,rot,scale*side)
  }
 }
 function paint(c,i,t){
  if(i!==sector)init(i)
  c.save()
  c.globalAlpha=1
  background(c,i,t)
  if(typeof document!=='undefined'){
   lights(c,i,t)
   if(i===2)ocean(c,t)
   else if(i!==5)settlement(c,i,t)
   bank(c,i,t)
   if(i!==2&&i!==7&&i!==8)fragments(c,i,t)
   motes(c,i,t)
   foreground(c,i,t)
  }
  // Keep the scrolling environment below the brightness of bullets,
  // especially through high-contrast nebulae and directly beneath the HUD.
  c.globalAlpha=1
  box(c,'#040720'+['70','79','73','76','7e','82','66','7a','87'][i],0,0,1280,720)
  const fade=c.createLinearGradient(0,0,0,132)
  fade.addColorStop(0,'#020618b0');fade.addColorStop(.48,'#02061869');fade.addColorStop(1,'#02061800')
  box(c,fade,0,0,1280,132)
  c.restore()
 }
 return {paint}
})();
