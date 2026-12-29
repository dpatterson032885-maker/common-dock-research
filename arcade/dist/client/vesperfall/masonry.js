// Vesperfall • The twelve stonecutters. All masonry is drawn at two pixels
// per world unit and cached. Object origins stay at the collision plane.
const Masonry=(()=>{
'use strict'
const {sin,cos,floor,round,PI}=Math, tau=PI*2
// dark cut, face, lip, highlight, stained glass, stained glass light, frond
const palette=[
 ['#171531','#363352','#766f94','#dfd4d2','#382784','#56c6ff','#288375'],
 ['#112829','#365151','#779788','#f0e2b0','#13483b','#9fff81','#6eba54'],
 ['#1e1c32','#503b46','#ae7c5f','#f6d79a','#18395b','#50ebd7','#4faab2'],
 ['#251428','#533043','#a3665b','#ffe29f','#9d1f19','#ff9934','#ff5634'],
 ['#2a1c30','#554049','#b78b57','#fff0ba','#92521f','#ffce61','#e9a735'],
 ['#1a152c','#3f3053','#975369','#edc7a9','#69328e','#ec9dff','#b35287'],
 ['#15223d','#364e70','#639ac3','#f0fdff','#274d94','#a2eeff','#72d0f3'],
 ['#261637','#4d3a68','#9f84c9','#f9e8ff','#82369e','#fa8dff','#ffbcf4'],
 ['#0d1a31','#1d3950','#507e95','#aedddd','#105364','#37ffda','#39b8ad'],
 ['#23122d','#452336','#95606a','#ffca88','#931035','#ff5260','#f26d40'],
 ['#181737','#31325f','#696aba','#e6e1ff','#423098','#72d8ff','#9277ff'],
 ['#2b1b34','#514059','#b08772','#ffebc7','#923f53','#ffdc86','#fa9055']
]
const shadow='#060718',bronze='#87503b',gold='#e7ad64',ivory='#ffebae'
function brush(c){
 function box(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function wire(points,f,w=1,fill=false){
  c.beginPath();c.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  if(fill){c.closePath();c.fillStyle=f;c.fill()}
  else{c.strokeStyle=f;c.lineWidth=w;c.stroke()}
 }
 const shape=(p,f)=>wire(p,f,0,true)
 const gem=(x,y,w,h,f)=>shape([x-w,y,x,y-h,x+w,y,x,y+h],f)
 const circle=(x,y,r,f)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=f;c.fill()}
 function fade(x,y,w,h,...stops){
  let z=c.createLinearGradient(x,y,x+w,y+h)
  stops.forEach((f,i)=>z.addColorStop(i/(stops.length-1),f));return z
 }
 function halo(x,y,r,col,a=.6){
  const m=c.createRadialGradient(x,y,0,x,y,r);m.addColorStop(0,col);m.addColorStop(1,col+'00')
  c.save();c.globalAlpha*=a;c.globalCompositeOperation='lighter';box(x-r,y-r,r*2,r*2,m);c.restore()
 }
 return {box,wire,shape,gem,circle,fade,halo}
}
const cache=new Map()
let bytes=0
function stone(o,t){
 const home=o.home??o.x,w=o.w,base=o.type==='floor',lift=o.type==='lift',fall=o.type==='fall'
 const variant=floor(home/21)%4,key=[t,o.type,w,variant].join('.')
 let hit=cache.get(key)
 if(hit)return hit
 const h=base?142:34,el=document.createElement('canvas')
 el.width=2*w;el.height=2*h
 const c=el.getContext('2d'),{box,wire,shape,gem,circle,fade,halo}=brush(c)
 c.scale(2,2)
 let seed=variant*1721+w*17+t*763+9
 function roll(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return floor(seed*n/4294967296)}
 const [dark,face,edge,rim,glass,light,leaf]=palette[t]
 // A pointed arch. Its two sides are circular ribs approximated by quadratic splines.
 function vault(x,y,r,d,f,b=0){
  c.beginPath();c.moveTo(x-r,y+d);c.lineTo(x-r,y+r*.92)
  c.quadraticCurveTo(x-r,y+.46*r,x,y)
  c.quadraticCurveTo(x+r,y+.46*r,x+r,y+r*.92)
  c.lineTo(x+r,y+d)
  if(!b){c.closePath();c.fillStyle=f;c.fill()}
  else{c.strokeStyle=f;c.lineWidth=b;c.stroke()}
 }
 function rose(x,y,r){
  circle(x,y,r+1,shadow);circle(x,y,r+.25,edge);circle(x,y,r-.6,dark)
  for(let i=0;i<8;i++){
   c.save();c.translate(x,y);c.rotate(i*PI/4)
   gem(0,r*.54,r*.16,r*.35,i%2?glass:light)
   c.restore()
  }
  circle(x,y,r*.25,bronze);circle(x,y,r*.15,ivory)
 }
 function pier(x){
  const silk=t===9||t===11
  box(x-7,14,15,94,shadow);box(x-6,13,12,91,dark)
  for(const i of [-4,0,4]){
   box(x+i-1.5,20,3.5,96,face);box(x+i-1,20,1,96,edge)
   box(x+i+.5,20,1.5,96,dark);box(x+i-1.5,21,.5,39,rim+'58')
  }
  shape([x-10,18,x+10,18,x+6,26,x,31,x-6,26],shadow)
  for(let i=0;i<3;i++){
   const l=11-i*1.5,y=14+i*3
   box(x-l,y,2*l,3,shadow);box(x-l,y,2*l,2,face)
   box(x-l,y,2*l,.5,i===1?gold:edge);box(x-l,y,1,2,rim)
   for(let u=2;u<l*2;u+=3)box(x-l+u,y+.5,1,1.5,bronze)
  }
  if(silk||t===2||t===4){
   shape([x-5,20,x+5,20,x+5,52,x,61,x-5,52],silk?'#83162f':glass)
   wire([x-4,22,x-4,51,x,57,x+4,51,x+4,22],gold,.8)
   gem(x,43,2,6,gold)
  }
  gem(x,22,5,9,shadow);gem(x,22,4,7.5,bronze);gem(x,22,3.5,6.5,gold)
  gem(x,22,2.5,5,dark);gem(x,22,1.25,3,light);box(x-.5,20,1,1,ivory)
  box(x-5,66,10,2,edge);box(x-5,69,10,1,gold)
 }
 function chapel(x,r,j){
  const a=17,lit=(j+variant)%3!==1||w<124
  vault(x,a,r,90,shadow)
  // Recesses vary by land. Some hold a portcullis or an orrery,
  // others a rose window with twin lights.
  const opening=r*.63,top=a+6
  if(lit){
   vault(x,top,opening,78,fade(0,top,0,72,glass,shadow,dark))
   c.save();c.clip()
   const center=top+opening*.78
   if(t===3||t===9||t===2){
    box(x-opening,top,opening*2,50,fade(0,top,0,48,shadow,glass,light))
    for(let k=-opening;k<opening;k+=4.5){
     box(x+k,top,2,58,shadow);box(x+k+.2,top,.6,49,face)
     for(let z=0;z<6;z++)box(x+k+1.8,top+roll(42),1,1,ivory)
    }
    for(let z=0;z<3;z++)box(x-opening,top+12+14*z,opening*2,2,dark)
    rose(x,center+1,opening*.35)
   }else if(t===4||t===10){
    halo(x,center,opening*1.5,light,.26)
    for(const radius of [.45,.62,.88]){
     c.strokeStyle=gold;c.lineWidth=.6;c.beginPath();c.arc(x,center,opening*radius,0,tau);c.stroke()
    }
    for(let i=0;i<12;i++)gem(x+opening*.78*cos(i*PI/6),center+opening*.78*sin(i*PI/6),1.6,1.6,light)
    gem(x,center,3,opening*.7,gold);gem(x,center,opening*.6,2,ivory);gem(x,center,2,4,glass)
   }else{
    const v=opening*.4
    for(const sign of [-1,1]){
     const start=x+sign*opening*.47
     vault(start,center+4,v,65,glass)
     c.save();c.clip()
     for(let z=0;z<7;z++)for(let k=-2;k<3;k++){
      const u=start+k*v/1.55+(z%2?v*.32:0)
      gem(u,center+9+z*5,v*.31,4.6,roll(5)===0?gold:roll(3)?light:glass)
     }
     c.restore();vault(start,center+4,v,65,dark,1.2)
     box(start-.5,center+6,1,48,shadow);box(start-v,center+17,v*2,2,shadow)
    }
    rose(x,center,opening*.34)
   }
   c.restore()
   vault(x,top,opening,70,face,1.3)
   halo(x,center+7,opening*1.5,light,.16)
  }else{
   vault(x,top,opening,80,dark,2)
   for(let i=-1;i<2;i++)vault(x+i*opening*.55,top+12+Math.abs(i)*6,opening*.22,65,face,1)
   rose(x,top+7,4)
  }
  // Deep cut stone, with individual voussoirs and a gold keystone.
  vault(x,a,r,88,shadow,7);vault(x,a,r,88,edge,5);vault(x,a,r-.5,88,face,4);vault(x,a+2,r-2,88,dark,1.6)
  for(const s of [-1,1])for(let i=1;i<=6;i++){
   let z=i/7,dx=s*r*(2*z-z*z),dy=r*z*.92
   wire([x+dx-s*2*z,a+dy+2*(1-z),x+dx+s*3*z,a+dy-3*(1-z)],dark,1)
  }
  gem(x,a+1,3.5,6,bronze);gem(x,a,2.6,5,gold);gem(x,a+.5,1.4,3,dark)
 }
 if(base){
  box(0,4,w,h,shadow)
  for(let i=0;i<12;i++)for(let x=-(i%2)*10;x<w;x+=20){
   const y=10+i*9
   box(x,y,19.5,8.5,roll(4)===0?face:dark);box(x,y,19,.5,edge);box(x,y,.5,8,edge)
   for(let p=0;p<5;p++)box(x+roll(14),y+1+roll(7),roll(4)+1,.5,roll(3)?'#07081877':'#aaaaff2b')
  }
  const bays=Math.max(1,round((w-14)/74)),d=(w-14)/bays
  for(let i=0;i<bays;i++)chapel(7+(i+.5)*d,d/2-6,i)
  for(let i=0;i<=bays;i++)pier(7+i*d)
  // Regional tracery around the recessed windows.
  for(let i=0;i<=bays;i++){
   const x=7+i*d
   if(t===1||t===8){
    for(const s of [-1,1]){
     let u=x+s*8,end=34+roll(32)
     for(let y=12;y<end;y++){
      u+=roll(3)-1
      box(u-1,y,3,1.5,dark);box(u,y,1,1,face)
      if(!roll(3)){
       const dir=roll(2)?1:-1
       shape([u,y,u+4*dir,y,u+3*dir,y+4],leaf)
       box(u+dir,y,1,1,rim)
      }
      if(!roll(10))gem(u+1,y,1,2,t===1?'#c9607b':light)
     }
    }
   }else if(t===2||t===3||t===9){
    if(i===bays)break
    const span=round(d/3),sag=10+roll(12)
    for(let n=0;n<=span;n++){
     let y=15+sag*sin(n*PI/span),u=x+d*n/span
     box(u-2,y-1,4,3,shadow);box(u-1,y-1,3,.6,edge);box(u-1,y+1,2,.6,bronze)
    }
   }else if(t===6||t===7){
    for(let u=0;u<5;u++){
     const k=x+7+roll(10),h=3+roll(16)
     shape([k-3,12,k,13+h,k+3,12],face)
     shape([k-1,12,k,13+h,k+2,12],edge)
     wire([k-1,12,k,12+h],light,.5)
    }
   }else if(t===5||t===10){
    for(let k=0;k<17;k++){
     let u=x+roll(round(d)),v=16+roll(39)
     gem(u,v,.6,1,light)
     if(k%7===0)gem(u,v,2,.45,rim)
    }
   }else if(t===11){
    for(let k=0;k<4;k++)for(const s of [-1,1]){
     let u=x+s*(5+3*k),h=5+(4-k)*3
     shape([u,13,u+s*3,13,u,13+h,u-s,12+h],gold)
     wire([u,13,u,12+h],ivory,.6)
    }
   }
  }
  box(0,11,w,100,fade(0,11,0,100,'#03051a08','#0407175f','#040718e6',shadow))
  box(0,106,w,h-106,shadow)
  for(const x of [0,w-1])box(x,7,1,116,shadow)
 }else{
  // Suspended corbels and hanging pendants.
  for(let i=0;i<2;i++){
   const x=i?w-9:9
   gem(x,11,8,10,shadow);gem(x,12,6,7,edge);gem(x,13,5,5,face)
   gem(x,15,2,3,lift?'#8effff':fall?'#ff913b':gold)
   box(x-1,20,2,2,bronze)
  }
  if(!fall){
   const q=w*.5
   for(const i of [-1,1])wire([q+19*i,11,q+11*i,14,q+4*i,14,q,20],bronze,1.5)
   gem(q,13,6,10,shadow);gem(q,14,4.5,7,gold);gem(q,14,3.5,6,face)
   gem(q,14,2,4,lift?'#43feff':light)
   if(lift){
    for(const i of [-1,1])for(let k=0;k<2;k++){
     const x=q+(13+k*5)*i
     wire([x,15,x+i*3,17,x,19],'#63ffff',1)
    }
   }
  }
 }
 // Bevelled sill, inset band of dentils, bright uninterrupted walkable edge.
 box(0,0,w,14,shadow)
 box(0,9,w,4,face);box(0,9,w,1,edge)
 for(let i=0;i<w;i+=6){box(i,10,3.5,3,dark);box(i,10,1,2,bronze);box(i,10,2,.5,gold)}
 box(0,12,w,.6,edge)
 box(0,6,w,2,bronze);box(0,6,w,.5,gold)
 const tiles=Math.max(1,round(w/19))
 for(let i=0;i<tiles;i++){
  const x=round(i*w/tiles),bw=round((i+1)*w/tiles)-x
  box(x,0,bw-.5,5.5,face);box(x,1,bw-1,2,edge);box(x,2,1,3,rim)
  box(x+bw-2,2,1.5,3,dark);box(x+1,5,bw-1,.5,dark)
  for(let z=0;z<5;z++)box(x+2+roll(bw-5),1.5+roll(4),roll(3)+.5,.5,roll(2)?face:dark)
  if(roll(2))box(x+roll(bw-6),1,5,.6,rim)
  if(fall){
   const z=x+bw*.45
   wire([z,0,z+2,3,z-1,4.5,z+2,8,z,13],shadow,2)
   wire([z+1,1,z+3,3,z,5,z+3,8,z+1,13],'#fb6d26',.8)
  }else if(t===6||t===7){
   const z=x+roll(bw),k=6+roll(15)
   shape([z-2,2,z,2+k,z+2,2],edge);shape([z,2,z,2+k,z+2,2],light)
   box(z-1,1,1,5,rim)
  }else if([0,1,2,8].includes(t)&&roll(4)<(t===1?4:2)){
   let u=x+roll(bw),n=4+roll(t===1?26:14)
   for(let j=2;j<n;j++){
    u+=roll(3)-1
    box(u,j,2,2,dark)
    if(roll(2)){box(u-1,j,3,1.5,leaf);box(u,j,.8,1,rim)}
   }
  }
 }
 box(0,0,w,1.35,lift?'#5fffff':fall?'#ff9d46':base?rim:'#ddeeff')
 box(0,0,w,.55,lift||fall?ivory:'#fff8e6')
 for(const x of [0,w-4]){
  box(x,1,4,6,bronze);box(x+1,1,1,5,gold);box(x+1,2,2,1.5,ivory)
 }
 const size=el.width*el.height*4
 while(cache.size&&bytes+size>12*1024*1024){
  const first=cache.keys().next().value,v=cache.get(first)
  bytes-=v.width*v.height*4;cache.delete(first)
 }
 bytes+=size;cache.set(key,el)
 return el
}
function surface(o,c,g,time){
 const {x,y,w,type}=o
 c.save()
 const {wire,box,halo,gem}=brush(c)
 if(o.gone>0){
  wire([x,y,x+w,y],'#ff985968',.8)
  const u=Math.max(0,1-o.gone*2.5)
  if(u>0)for(let i=0;i<w;i+=8)box(x+i,y+8*(1-u),4,1,'#ffce83')
 }else{
  const el=stone(o,g.t),jitter=o.delay>0?sin(time*81)*1.25:0
  c.imageSmoothingEnabled=false
  c.drawImage(el,x+jitter,y,w,el.height/2)
  if(type==='lift'){
   halo(x+w/2,y+13,18,'#17e7fe',.48+.25*sin(time*4))
   for(let i=0;i<7;i++){
    const v=(i*.43+time*.91)%1
    gem(x+w*.5+18*sin(i*9),y+14+v*15,.8*(1-v),2*(1-v),'#79ffff')
   }
  }else if(o.delay>0){
   halo(x+w*.5,y+4,w*.62,'#ff5306',.5)
   box(x+jitter,y,Math.min(w,w*o.delay/.65),2,'#fff4c3')
   for(let i=0;i<6;i++){
    const v=(time*2+i*.39)%1
    box(x+i*13%w,y+9+v*v*37,2,2,i%2?'#ffac58':'#854433')
   }
  }else if(type==='floor'){
   const k=Math.max(1,round((w-14)/74)),d=(w-14)/k
   for(let i=0;i<k;i++){
    let u=x+7+d*(i+.5)
    if(u<g.cx-35||u>g.cx+515||((i+floor(x/21))%3===1&&w>=124))continue
    halo(u,y+40,d*.39,palette[g.t][5],.10+.05*sin(u+time*2))
   }
  }
 }
 c.restore()
}
function dressing(o,c,g,time,pictures){
 if(o.type!=='floor'||o.w<72)return
 const {x,y,w}=o,t=g.t,[dark,face,edge,rim,glass,light,leaf]=palette[t]
 const {box,wire,shape,gem,halo}=brush(c)
 const icons=pictures.icons,step=icons.width/4
 function prop(i,x,h,b=h){
  c.drawImage(icons,round(i%4*step),round((i>>2)*step),floor(step),floor(step),x-b/2,y-h+1,b,h)
 }
 c.save();c.globalAlpha=.82
 // Half-submerged railings and the ornaments of each road stay behind play.
 const q=(g.n*103+floor(x/41)+t*13)%11
 if(w>135&&q%3!==2){
  const fence=t===1||t===6||t===8?0:t===2||t===9?1:2
  const bays=Math.max(1,round((w-20)/53)),size=(w-20)/bays
  for(let i=0;i<=bays;i++){
   let u=x+10+i*size
   if(u<g.cx-60||u>g.cx+490)continue
   let top=13+(q+i*3)%4
   if(i<bays){
    if(fence){
     for(let k=0;k<10;k++){
      const a=u+size*k/10,b=a+size/10,drop=k=>y-11+4*sin(k*PI/10)
      wire([a,drop(k),b,drop(k+1)],dark,1.65)
      box(a,drop(k)-.7,2,.6,edge)
      if(fence===2&&k){
       box(a-.5,y-9,1.5,11,dark);gem(a,y-10,1.45,2.7,dark);box(a-.4,y-12,.6,1.7,edge)
      }
     }
    }else{
     for(let k=0;k<22;k++){
      const a=u+k*size/22,b=y-2.5+2*sin(k*3.1+u)
      box(a,b,4,6,dark);box(a,b+.5,2,2,face);box(a+1,b,1,.6,leaf)
     }
    }
   }
   box(u-2,y-top,4,top,dark);box(u-2,y-top,.65,top,edge)
   box(u-3,y-top,6,2,face);box(u-3,y-top,6,.8,edge)
   gem(u,y-top-2,2,3,dark);box(u-1,y-top-4,.65,2,rim)
  }
 }
 const opening=g.n===0&&t===0&&x===0
 if(opening){
  prop(10,7,98,85);prop(4,31,30);prop(8,231,56);prop(4,259,24)
 }else if(w>132){
  for(let i=0;i<floor(w/135);i++){
   const u=x+67+i*135
   if(u<g.cx-65||u>g.cx+546)continue
   const obj=[[4,8,10,4],[10,10,9,4],[9,11,12,4],[8,11,9,15],[11,12,9,8],[13,11,12,9],[14,10,9,4],[14,13,11,9],[14,9,15,4],[15,8,12,4],[9,11,14,12],[11,13,9,15]][t][(i+q)%4]
   const h=[0,0,0,0,34,0,0,0,51,27,81,76,57,73,39,60][obj]
   if(u>140&&(i+q)%3&&!g.a?.things?.some(v=>Math.abs(v.x-u)<36&&Math.abs(v.y-y)<20&&['save','road','spirit','urn','cache','torch'].includes(v.type)))prop(obj,u,h,obj===9?51:obj===11?40:h)
  }
 }
 // Moving ground cover and fireflies. Their small scale differentiates
 // them from pickups, spikes and the hanging bell.
 const groups=1+floor(w/64)
 for(let i=0;i<groups;i++){
  let u=x+12+((i*71+q*13)%(w-22)),f=sin(time*1.6+u)
  if(u<g.cx-24||u>g.cx+504)continue
  if(t===0||t===1||t===6||t===8){
   for(let k=0;k<9;k++){
    let sx=u+k*2-9,ny=y-3-(i*11+k*17)%6
    shape([sx-1,y,sx+(k-4)*.68+f,ny,sx+2,y],k%2?face:dark)
    box(sx+f+(k-4)*.68,ny,1,1.6,k%2?leaf:edge)
    if((i+k)%7===1&&t<2){
     box(sx,ny-2,2,2,'#aa2644');box(sx,ny-2,1,.8,'#ff9285')
    }
   }
  }else if(t===3||t===9){
   for(let k=0;k<4;k++){
    let v=(time*.7+k*.625+u)%1
    box(u+5*sin(k+v),y-2-v*16,1,1.4,light)
   }
   halo(u,y-1,9,glass,.8+.15*f)
  }else if(t===7||t===10){
   for(let k=0;k<3;k++){
    let a=u+k*3,ny=y-(i+k*5)%9-4
    shape([a-2,y,a,ny,a+2,y],glass);wire([a-1,y,a,ny],light,.7)
   }
  }
 }
 c.restore()
}
function danger(o,c,g,time){
 const {x,y,w,type}=o,{wire,shape,box,circle,gem,halo,fade}=brush(c)
 c.save();c.translate(x,y)
 if(type==='spikes'){
  box(0,-2,w,3,shadow);box(0,-1,w,1,'#f63930')
  const count=round(w/7),d=w/count
  halo(w/2,-3,w*.6,'#ff2136',.24+.09*sin(time*6))
  for(let j=0;j<count;j++){
   const u=j*d,v=u+d/2
   shape([u,0,v,-12,u+d,0],shadow)
   shape([u+1,-1,v,-11,v,-1],fade(0,-11,0,11,'#fff9c7','#f8988a','#962545'))
   shape([v,-11,v,-1,u+d-1,-1],'#9b1d39')
   wire([u+.8,-1,v,-12],'#ffd6bd',.7)
   box(v-.6,-12,1.3,2,'#fff6d2')
  }
 }else if(type==='jet'){
  const a=g.jet(o)
  box(0,-4,w,7,shadow);box(0,-4,w,1.3,bronze);box(0,-2,w,1.5,'#ff5423')
  for(let i=0;i<w;i+=5){
   box(i,-3,2.2,5,'#553449');box(i,-3,.7,4,gold)
  }
  if(a){
   halo(w/2,-11*a,w*1.2,'#fb4305',.7*a)
   for(let j=0;j<7;j++){
    const u=w*(j+.5)/7,h=a*(56+sin(time*17+j)*4)
    const curve=sin(time*13+j*1.5)*3
    shape([u-4,-2,u+curve-2,-h*.65,u-curve,-h,u+curve+3,-h*.52,u+4,-2],fade(0,-h,0,h,'#ff4610','#ff8523','#ffe8a1'))
    shape([u-3,-2,u+curve,-h*.74,u+2,-2],'#fff7a4')
    const v=(j*.42+time*1.5)%1
    box(u+curve,-3-a*65*v,1,1.6,ivory)
   }
  }
 }else{
  const r=w*.5
  halo(0,0,r*1.63,'#e2183c',.47)
  c.rotate(time*3.5)
  for(let i=0;i<12;i++){
   c.rotate(tau/12)
   shape([-2,-r*.5,-.38*r,-r,.14*r,-r*.75,.15*r,-.55*r],'#631e3a')
   shape([0,-r*.6,-.38*r,-r,.12*r,-r*.74],'#ffb5a1')
   wire([-.38*r,-r,.12*r,-.74*r],'#fffdd1',1)
  }
  circle(0,0,r*.76,shadow);circle(0,0,r*.68,'#b74840');circle(0,0,r*.58,'#491f36')
  for(let i=0;i<8;i++)gem(cos(i*PI/4)*r*.47,sin(i*PI/4)*r*.47,1.3,1.3,gold)
  circle(0,0,r*.34,shadow);circle(0,0,r*.27,'#ff3423');gem(0,0,2,3,ivory)
 }
 c.restore()
}
function barrier(x,c,g,time){
 const {wire,box,gem,halo}=brush(c),top=Math.floor(g.cy/36)*36
 c.save();c.translate(x,top)
 box(-5,0,10,324,shadow)
 for(let i=0;i<9;i++){
  let y=36*i
  for(let d of [-1,1]){
   box(3*d-1,y,2,36,'#875777');box(3*d-1,y,.7,36,'#e9ba8d')
   wire([d*2,y,d*6,y+9,0,y+18,d*6,y+27,d*2,y+36],bronze,1.5)
  }
  box(-1,y,2,36,'#cf451d')
  box(-.5,y+(time*18)%36,1,5,ivory)
  gem(0,y+18,7,11,shadow);gem(0,y+18,5,9,gold)
  gem(0,y+18,4,7,'#6c253e');gem(0,y+18,2,4,'#ff8a41')
  if(y+top>g.cy-18&&y+top<g.cy+270)halo(0,y+18,12,'#fa6c25',.47+.13*sin(i-time*5))
 }
 c.restore()
}
return {surface,dressing,danger,barrier}
})()
