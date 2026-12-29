// Vesperfall • stage depth. All movement uses logical world coordinates. The
// masks and masonry live for one region at a time, independent of display DPI.
const Theatre=(()=>{
'use strict'
const {PI:pi,sin,cos,floor,abs,min,max}=Math, tau=pi*2
const cycle=(v,n)=>v-Math.floor(v/n)*n
const random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const color=['#ffd993','#c9f78d','#ffae5d','#ff5b16','#ffce68','#ff9be6','#59ffd6','#efcaff','#34dffb','#ff390f','#b0d7ff','#ffcf67']
const veil=['#6fe4f1','#83e8ac','#699cb8','#d6471e','#ebb673','#b383db','#98dafe','#e4c2fa','#117fa2','#c82621','#a0beff','#ffa293']
// Focal lights in the original panorama. Keep these in register across crops.
const light=[[.728,.199],[.661,.046],[.29,.411],[.751,.351],[.635,.087],[.742,.199],[.475,.046],[.638,.372],[.604,.036],[.345,.194],[.726,.011],[.673,.31]]
const glyph=[10,10,11,8,11,13,10,14,14,15,11,15]
let stage
function buffer(w,h,s=1){
 const el=document.createElement('canvas');el.width=w*s;el.height=h*s
 const c=el.getContext('2d');c.save();c.scale(s,s)
 return {c,end(){c.restore();return el}}
}
function box(c,k,x,y,w,h){c.fillStyle=k;c.fillRect(x,y,w,h)}
function shape(c,k,...pts){
 c.fillStyle=k;c.beginPath()
 for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
 c.closePath();c.fill()
}
function line(c,k,w,x,y,x1,y1){
 c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke()
}
function lamp(c,k,x,y,r,a){
 const q=c.createRadialGradient(x,y,0,x,y,r)
 q.addColorStop(0,k);q.addColorStop(.36,k+'6b');q.addColorStop(1,k+'00')
 c.save();c.globalAlpha*=a;box(c,q,x-r,y-r,r*2,r*2);c.restore()
}
function flare(c,x,y,r,k){
 shape(c,k,x-r,y,x-r*.12,y-r*.16,x,y-r*1.34,x+r*.12,y-r*.16,x+r,y,x+r*.12,y+r*.16,x,y+r*1.34,x-r*.12,y+r*.16)
}
function halo(t){
 const {c,end}=buffer(320,320)
 const rng=random(t+4365),k=color[t]
 c.translate(160,160)
 if(t!==9){lamp(c,k,0,0,135,.47);lamp(c,k,0,0,70,.39)}
 // A translucent corona over the focal light.
 const a=c.createRadialGradient(0,0,18,0,0,158)
 a.addColorStop(0,k+(t===9?'00':'5f'));a.addColorStop(.35,k+'1f');a.addColorStop(1,k+'00')
 for(let i=0;i<46;i++){
  c.rotate(tau/46+(rng()-.5)*.16)
  shape(c,a,0,0,158,0,158,rng()*16+1)
 }
 return end()
}
function rays(t){
 const {c,end}=buffer(360,240)
 const rng=random(4326+t),k=color[t]
 const grad=c.createLinearGradient(0,0,0,214)
 grad.addColorStop(0,k+'00');grad.addColorStop(.17,k+'43');grad.addColorStop(.42,k+'28');grad.addColorStop(1,k+'00')
 for(let i=0;i<12;i++){
  const x=rng()*200+155,w=i%4===0?14+rng()*22:2+rng()*10,d=110+rng()*36
  shape(c,grad,x,0,x+w,0,x-d+w*1.7,227,x-d,227)
 }
 return end()
}
function mist(t){
 const {c,end}=buffer(512,85)
 // Seamless strips of vapour moving at different rates.
 for(let x=0;x<512;x++){
  const u=tau*x/512, center=40+sin(2*u)*6+cos(5*u)*4+sin(8*u)*2
  const h=16+4*cos(u)+5*sin(3*u)
  const grad=c.createLinearGradient(0,center-h,0,center+h)
  const k=veil[t]
  grad.addColorStop(0,k+'00');grad.addColorStop(.43,k+'a0');grad.addColorStop(.52,k+'c6');grad.addColorStop(.8,k+'68');grad.addColorStop(1,k+'00')
  box(c,grad,x,0,1,85)
 }
 return end()
}
const dark='#090e20',deep='#111831',edge='#4e4b60',rim='#957359'
function branch(c,r,x,y,len,angle,depth,t){
 const X=x+cos(angle)*len,Y=y+sin(angle)*len
 const w=depth*depth*.62+.5
 shape(c,dark,x,y-w,X,Y-w*.42,X,Y+w*.42,x,y+w)
 line(c,t===6?'#b0d9fa':'#49434c',t===6?1.2:.6,x,y-w,X,Y-w*.42)
 if(depth){
  branch(c,r,X,Y,len*(.68+r()*.13),angle-.36+r()*.45,depth-1,t)
  branch(c,r,X,Y,len*(.44+r()*.36),angle+.13+r()*.68,depth-1,t)
  if(depth>2)branch(c,r,X,Y,len*.68,angle-.77,depth-1,t)
 }else if(t===1){
  for(let j=0;j<11;j++){
   const u=X+r()*18-9,v=Y+r()*13-7
   shape(c,j>8?'#426659':'#113233',u-3,v+1,u,v-2,u+4,v-2,u,v+2)
  }
  if(r()<.4){box(c,'#b53f54',X,Y,3,2);box(c,'#ffc48f',X+1,Y,1,1)}
 }
}
function rope(c,x,y,X,Y,fall,chain=false){
 let a=x,b=y
 const num=Math.ceil((abs(X-x)+abs(Y-y)+fall)/4)
 for(let i=1;i<=num;i++){
  const u=i/num,p=x+(X-x)*u,q=y+(Y-y)*u+4*u*(1-u)*fall
  line(c,dark,chain?2.9:1.15,a,b,p,q)
  if(chain&&i%2)box(c,rim,p-1,q-1,1.75,.75)
  a=p;b=q
 }
}
function gothic(c,k){
 for(let i=0;i<3;i++){
  c.beginPath();c.moveTo(0,156);c.lineTo(0,-45);c.lineTo(148,-45)
  c.bezierCurveTo(116,-10,10+i*5,7,10+i*5,143)
  c.lineTo(0,156);c.fillStyle=dark;c.fill()
  c.strokeStyle=i===2?k:edge;c.lineWidth=1;c.stroke()
 }
 for(let i=0;i<12;i++){
  const x=23+i*6,y=110-34*Math.sqrt(i*.74+.2)
  line(c,edge,.7,x-6,y-4,x,y)
 }
}
function pillar(c,t){
 const k=[5,7,10].includes(t)?'#938598':'#af8459'
 box(c,dark,-14,68,28,292)
 for(let i=-11;i<14;i+=5){
  box(c,deep,i,68,3,283);box(c,edge,i,69,.8,286)
 }
 for(const y of [75,82,200,290]){
  box(c,dark,-17,y,34,8);box(c,edge,-16,y+1,33,1)
  box(c,k,-17,y+4,34,1);box(c,'#2e2e43',-15,y+5,30,2)
 }
 shape(c,dark,-23,50,-12,79,12,79,23,50)
 for(let i=-2;i<=2;i++)shape(c,k,i*7,52,i*7-2,62,i*6,72,i*7+1,61)
 shape(c,deep,0,43,-9,58,0,82,9,58)
 shape(c,k,0,49,-4,58,0,70,4,58)
 shape(c,dark,0,53,-2,58,0,64,2,58)
}
function framing(t,variant){
 const {c,end}=buffer(318,348,2),r=random(31521+t*3571+variant)
 c.translate(159,16)
 if(t===6){
  // Windward ledges of snow on overlapping fir branches.
  shape(c,dark,-9,336,-2,-18,2,-18,12,336)
  for(let y=242;y>-40;y-=11+r()*18){
   for(const sign of [1,-1]){
    c.save();c.scale(sign,1)
    let len=y*.19+9+r()*30,start=y+(r()-.5)*21,slope=.07+r()*.51
    for(let x=len;x>=0;x-=3){
     const h=start+slope*x+sin(x*.05)*7+r()*3,q=h+r()*4
     shape(c,dark,x-1,h-3,x+11,q+2,x+6,q+2,x+13,q+13,x+6,q+7,x+7,q+14,x-4,q+2)
     if(r()<.8)box(c,'#9ab6c8',x-1,h-3,5,1.35);box(c,'#54708e',x-1,h-1,5,1)
    }
    c.restore()
   }
  }
 }else if(t===0||t===1||t===8){
  // Knotted silhouettes, with ice or blossom depending on the march.
  shape(c,dark,-16,-20,12,-20,6,47,1,87,11,141,7,212,25,336,-23,336,-13,207,-21,125,-14,73)
  for(let i=0;i<17;i++)box(c,'#5e536055',r()*12-10,r()*110+9,2,7+r()*25)
  for(const d of [-1,1]){
   c.save();c.scale(d,1)
   branch(c,r,-3,33+r()*30,38+r()*10,d<0?-.52:.27,4,t)
   branch(c,r,-2,126+r()*61,27,-.64,3,t)
   for(let j=0;j<4;j++){
    const x=r()*74,y=25+r()*7,h=r()*41+59
    for(let z=y;z<h;z+=2){
     const X=x+sin(z/10+j)*3
     box(c,dark,X,z,.9,2.4)
     if(t!==0&&r()<.36)shape(c,'#123034',X,z,X+4,z+2,X+6,z+7)
    }
   }
   c.restore()
  }
 }else if(t===2){
  box(c,dark,-6,-20,12,360);box(c,rim,4,0,1,325)
  box(c,dark,-68,22,141,5)
  for(const d of [-1,1]){
   c.save();c.scale(d,1)
   rope(c,0,-3,95,334,12);rope(c,0,52,125,-17,15);rope(c,0,-12,138,-12,52)
   for(let j=0;j<26;j++){
    const x=12+j*3.5,y=j*12
    line(c,dark,1,-1,y,x,y)
   }
   c.restore()
  }
  shape(c,'#31182e',7,27,67,27,47,51,52,76,24,64,32,83,8,62)
 }else if(t===3){
  rope(c,0,82,125,-19,2,true);rope(c,0,82,-115,-20,5,true)
  rope(c,2,-20,0,92,0,true)
  for(let i=0;i<2;i++){
   box(c,dark,i*25-18,0,11,340);box(c,'#68333a',i*25-18,0,1.6,340)
  }
  for(let i=0;i<15;i++){
   const y=18+i*21
   line(c,dark,3,-11,y,11,y+21);line(c,dark,3,11,y,-11,y+21)
   box(c,rim,8,y+1,2,2)
  }
 }else{
  for(let d of [-1,1]){
   c.save();c.scale(d,1);gothic(c,t===10?'#8686af':rim);c.restore()
  }
  pillar(c,t)
 }
 return end()
}
function scene(t){
 const {c,end}=buffer(480,270)
 const shade=c.createLinearGradient(0,0,0,270)
 shade.addColorStop(0,'#060b1d7a');shade.addColorStop(.29,'#040a1900')
 shade.addColorStop(.68,'#03071830');shade.addColorStop(1,'#05071bbe')
 box(c,shade,0,0,480,270)
 const vignette=c.createRadialGradient(240,137,109,240,137,274)
 vignette.addColorStop(0,'#0d142400');vignette.addColorStop(1,'#0b0d2478')
 box(c,vignette,0,0,480,270)
 return {t,shade:end(),wisp:mist(t),sun:halo(t),ray:rays(t),frame:framing(t,0)}
}

function flock(c,time,x,y,fish,gulls){
 c.save();c.translate(x,y)
 for(let i=0;i<7;i++){
  const u=sin(time*.76+i),k=i%3
  c.save();c.translate(i*16+5*u,(i%2?1:-1)*(4+i*2)+u*4)
  const scale=.54+k*.22;c.scale(scale,scale)
  if(fish){
   const w=4+2*sin(time*6+i)
   shape(c,dark,-6,0,-1,-3,5,-.5,5+w,-3,5+w,3,5,.7,-1,3)
  }else{
   const dy=5*sin(time*8+2*i+sin(time+i))-.7
   shape(c,gulls?'#fff3c5':dark,-1,-.3,-4,dy*.6,-8,dy,-3,dy*.6+1.4,0,1,3,dy*.6+1,7,dy,3,dy*.6)
   box(c,gulls?'#fff3c5':dark,-2,-.7,4,1.4)
  }
  c.restore()
 }
 c.restore()
}
function sparkle(c,t,time,u,x,y){
 const salt=u*13.73,bright=sin(time*2+salt)
 c.globalAlpha=.16+bright*.12
 const X=cycle(x+salt*51.3,492)-6,Y=cycle(y+salt*93.3,109)
 if(bright>.82&&u%5===0)flare(c,X,Y,1+2*bright,'#fff5e1')
 else box(c,'#efffff',X,Y,u%3?.73:1.35,1)
}
function detail(c,g,time,x,y,flip){
 const t=g.t,space=t===10||t===0||t===6||t===9
 c.save();c.globalCompositeOperation='lighter'
 c.translate(x,y)
 if(t===0||t===6||t===9||t===10||t===11){
  c.save();c.globalAlpha=(g.extra?.23:.72)+.07*sin(time*1.5)
  c.rotate(time*.037);c.drawImage(stage.sun,-160,-160);c.restore()
 }else lamp(c,color[t],0,0,93,.32+sin(time*2)*.05)
 if(t===1||t===4||t===5||t===7||t===8||t===11||t===0||t===10){
  c.save();c.scale(flip?-1:1,1);c.globalAlpha=(t===0?.37:.68)+.12*sin(time*.65)
  c.rotate(sin(.27*time)*.04)
  c.drawImage(stage.ray,-261,-8);c.restore()
 }
 if(t===3||t===9){
  for(let i=0;i<8;i++){
   c.globalAlpha=.18+.09*sin(i*2+time*4)+.06*cos(i+time*9)
   lamp(c,'#ff4909',i*38-94,t===3?53:94,52,1)
  }
 }
 if(t===2){
  for(let i=0;i<31;i++){
   c.globalAlpha=.24+.22*sin(i+time*3)
   const dx=(i%7-3)*7+7*cos(i*1.71+time*.6)
   box(c,'#ffe094',dx,103+i*2.2,4+4*sin(i*4-time),.78)
  }
 }
 if(t===5||t===7){
  c.strokeStyle='#fff0c250';c.lineWidth=.56
  for(let i=0;i<3;i++){
   c.save();c.rotate(time*(.23-i*.09)+i*2)
   c.beginPath();c.ellipse(0,0,47,19,0,0,tau);c.stroke()
   const a=time*(1+i*.17),X=47*cos(a),Y=19*sin(a)
   flare(c,X,Y,3,'#fff4de');lamp(c,'#ffbd92',X,Y,6,.75)
   c.restore()
  }
 }
 c.translate(-x,-y)
 if(space){
  for(let i=0;i<38;i++)sparkle(c,t,time,i+1,-g.cx*.059,-g.cy*.024)
  const phase=cycle(time+g.n*3,13)
  if(phase<1.2){
   const X=383-158*phase,Y=8+60*phase
   c.globalAlpha=sin(phase/1.2*pi)*.82
   for(let j=0;j<10;j++){
    line(c,'#c7d9ff',.94-j*.09,X+6*j,Y-2.28*j,X+6*j+6,Y-2.28*j-2.28)
   }
   flare(c,X,Y,2.3,'#ffefff')
  }
 }
 c.restore()
 if((t<=2||t===8||t===9)&&!g.battle){
  c.save();c.globalAlpha=t===8?.41:.82
  flock(c,time,cycle(467+g.n*63-time*24-g.cx*.128,766)-125,58+g.n%3*10+14*sin(time*.25),t===8,t===2)
  c.restore()
 }
}
function fog(c,g,time,near){
 const speed=near?13:6,phase=cycle(g.cx*(near?.345:.15)-time*speed+g.n*129,512)
 const y=(near?157:110)+sin(time*.45)*4-(g.cy-100)*.067
 c.save();c.globalAlpha=near?.17:.25
 c.drawImage(stage.wisp,-phase,y,512,near?94:68)
 if(phase>=31)c.drawImage(stage.wisp,512-phase,y,512,near?94:68)
 c.restore()
}
function distant(c,g,time,pictures){
 const t=g.t,n=g.n,span=224,q=g.cx*.235+102+n*21,step=pictures.icons.width*.25
 c.save();c.globalAlpha=.42
 for(let j=floor(q/span);j<=floor(q/span)+3;j++){
  const v=(j+n+t)%3
  const x=j*span-q,y=290-g.cy*.06+7*sin(j+t),k=v===1&&t===0?4:glyph[t]
  const h=(!v?157:v===1?103:129)+(t===1?30:0)
  const w=[11,13].includes(k)?h*.5:h
  if(x+w*.5<0||x-w*.5>480)continue
  c.drawImage(pictures.icons,Math.round((k%4)*step),Math.round((k>>2)*step),floor(step),floor(step),x-w*.5,y-h,w,h)
 }
 c.restore()
}
function pendant(c,x,y,t,time,index){
 const k=t===8?'#73fefe':t===9?'#ff646d':t===6||t===10?'#aee7ff':t===7?'#ffc6ff':'#ffac48'
 c.save();c.translate(x,y-53);c.rotate(.07*sin(time*1.46+index*4))
 line(c,dark,1,0,-28,0,51)
 c.translate(0,53)
 if(t===7||t===8){
  shape(c,dark,-4,-2,0,-14,4,-2,0,14)
  shape(c,k,-3,-2,0,-12,3,-2,0,11)
  shape(c,'#9f7eaf',0,-12,3,-2,0,8)
  flare(c,-2,-2,3,'#fffdea')
 }else{
  shape(c,dark,0,-12,6,-6,4,6,0,10,-4,6,-6,-6)
  box(c,rim,-6,-6,12,1);box(c,rim,-4,5,8,1)
  box(c,k,-3,-4,6,8);box(c,deep,-.4,-4,.85,8)
  box(c,'#ffe8a5',-2,-2,2,5);box(c,dark,-.55,8,1,4)
 }
 c.globalCompositeOperation='lighter'
 lamp(c,k,0,0,22,.41+.12*sin(time*5+index)+.058*cos(time*14+index))
 c.restore()
}
function middle(c,g,time){
 const t=g.t,n=g.n
 c.save()
 const span=g.battle?505:471,s=(g.battle?12:g.cx*.552+cycle(n*131+429+53*t,span)),y=-(g.cy*.093)
 for(let i=floor(s/span);i<=floor(s/span)+2;i++){
  const x=i*span-s
  if(x<-160||x>640)continue
  c.save();c.translate(x,y);if(!(i%2))c.scale(-1,1)
  c.globalAlpha=g.battle?.46:t===8||t===6?.59:.79
  c.drawImage(stage.frame,-159,-6,318,348)
  if(t!==1&&t!==6){
   const dx=t===2?67:t===3?49:t===0?49:60
   pendant(c,dx,t===0?91:t===3?121:80,t,time,i)
  }
  c.restore()
 }
 c.restore()
}
function sky(c,g,time,pictures,colors){
 const t=g.t,n=g.n,img=pictures[t/3|0],step=img.height/3
 if(!stage||stage.t!==t)stage=scene(t)
 const h=(step-8)*.95,w=h*480/270
 const p=g.battle?.5:g.cx/max(1,g.a.width-480),v=g.battle?.48:g.cy/max(1,g.a.height-270)
 const flip=n%3===1
 // The nearest layer passes nineteen times faster than the horizon.
 const motion=min(t===0&&n===0?.23:.34,(g.a.width-480)*.032/(img.width-w))
 const off=g.battle?.5:(n===0?[.974,.66,.2,.87,.47,.83,.54,.47,.58,.32,.83,.89][t]:cycle(.31*n+.8+t*.21,1))*(1-motion)+(flip?1-p:p)*motion
 const X=(img.width-w)*off,Y=(step-h-9)*v+4
 const fx=(light[t][0]*img.width-X)*480/w,fy=(light[t][1]*step-Y)*270/h
 c.save()
 c.imageSmoothingEnabled=true
 c.save()
 if(flip){c.translate(480,0);c.scale(-1,1)}
 c.drawImage(img,X,Y+(t%3)*step,w,h,0,0,480,270)
 c.restore()
 box(c,g.extra?'#24032bc9':['#03102c26','#1815303d','#10183443','#4226233a','#0a19304d'][n%5],0,0,480,270)
 if(t===11||t===7)box(c,'#1d0b273a',0,0,480,270)
 detail(c,g,time,flip?480-fx:fx,fy,flip)
 if(!g.battle)distant(c,g,time,pictures)
 fog(c,g,time,false)
 middle(c,g,time)
 fog(c,g,time,true)
 c.drawImage(stage.shade,0,0)
 if(g.extra)lamp(c,'#c9197b',240,130,147,.26)
 c.restore()
}
function weather(c,g,time,pictures,colors){
 const t=g.t,snow=t===6,rain=[0,1,2,10].includes(t)&&(g.n===4||g.n===11||g.n===2&&t===2)
 const drift=t===1||t===5||t===7||t===11
 c.save()
 for(let i=0;i<(rain?87:53);i++){
  const depth=.21+(i%7)*.128,angle=time*(.61+depth)+i
  const x=cycle(i*373.63-g.cx*depth+(rain?-38*time:sin(angle)*11-time*(t===8?-3:7)*depth),512)-16
  const y=cycle(i*139.5-g.cy*depth*.42+depth*time*(rain?268:snow?23:drift?13:t===8?-23:t===3||t===9?-36:-11),290)-10
  if(abs(x-(g.p.x-g.cx))<18&&abs(y-(g.p.y-g.cy-20))<25)continue
  c.globalAlpha=(.37+.21*sin(angle*1.8))*depth
  if(rain)line(c,'#cbecfa',.54,x,y,x-2,y+12*depth)
  else if(snow)box(c,'#fff',x,y,2*depth,1.6*depth)
  else if(t===8&&i%3===1){
   c.strokeStyle='#8be9ff';c.lineWidth=.45;c.beginPath();c.arc(x,y,2.2*depth,0,tau);c.stroke()
   box(c,'#dafbff',x-depth,y-depth,.8,.8)
  }else if(drift&&i%4===0){
   c.save();c.translate(x,y);c.rotate(angle)
   const a=cos(1.92*angle)*1.62
   shape(c,t===1?'#ffb1cf':t===7?'#ffcdff':'#ffe6bc',-3,0,.3,-a,3,0,-1,a);c.restore()
  }else{
   const k=t===8?'#6cecf6':t===0||t===1||t===10?'#f8dc94':color[t]
   if(i%9===3)flare(c,x,y,2*depth,k)
   else box(c,k,x,y,1.5*depth,1.55*depth)
  }
 }
 c.restore()
}
return {sky,weather}
})()

