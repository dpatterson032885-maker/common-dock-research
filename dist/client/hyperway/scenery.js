'use strict';
const Art=(()=>{
 const {clamp,lerp,step,half}=Way
 const skies=['day','night','odd','space'].map(s=>{let i=new Image();i.src=s+'.webp';return i})
 function panorama(ctx,id,x,y,w,h,pan=0,menu=false){
  const pic=skies[id>>2]
  if(!pic.naturalWidth)return
  const hh=pic.naturalHeight/4-8,y0=(id%4)*(hh+8)+4
  const ww=Math.min(pic.naturalWidth,hh*(menu?w/h:Math.max(w/h*.8,2.66)))
  const dx=clamp(.5+pan,.005,.995)*(pic.naturalWidth-ww)
  ctx.drawImage(pic,dx,y0,ww,hh,x,y,w,h)
 }
 function blend(hex,bright){
  const cols=[1,3,5].map(i=>Math.round(clamp(parseInt(hex.slice(i,i+2),16)*bright,0,255)))
  return 'rgb('+cols.join(',')+')'
 }
 const signs={}
 function sign(obj){
  const key=obj.title||obj.label||obj.dir
  if(signs[key])return signs[key]
  const c=document.createElement('canvas'),isTurn=obj.type==='turn',gate=obj.type==='gate'
  c.width=isTurn?128:gate?1080:420;c.height=isTurn?186:gate?440:230
  const a=c.getContext('2d'),w=c.width,h=c.height
  const fill=(col,x,y,w,h)=>{a.fillStyle=col;a.fillRect(x,y,w,h)}
  function pole(x,width){
   fill('#120f28',x-width/2,18,width,h-18);fill('#b5bdd6',x-width*.3,22,width*.54,h-22)
   fill('#374055',x,18,width*.24,h-18)
  }
  if(isTurn){
   pole(64,12);fill('#141325',3,2,122,101);fill('#ffca3a',6,5,116,95)
   if(obj.dir<0){a.translate(128,0);a.scale(-1,1)}
   a.fillStyle='#190e30';a.beginPath();a.moveTo(17,9);a.lineTo(62,9);a.lineTo(111,52);a.lineTo(62,95);a.lineTo(17,95);a.lineTo(65,52);a.closePath();a.fill()
  }else if(gate){
   for(let x of [38,1042]){
    pole(x,60);fill('#0d1333',x-23,74,46,h-74);fill('#ff3f8a',x-17,99,34,h-99)
    for(let j=0;j<10;j++)fill('#421c54',x-17,130+j*33,34,8)
   }
   fill('#10102d',0,0,w,106);fill('#58ffff',0,2,w,5);fill('#ff528b',0,95,w,7)
   for(let i=0;i<12;i++)for(let j=0;j<4;j++)if((i+j)%2===0)for(let end of [0,1])
    fill('#fff',(end?825:11)+i*20,10+j*20,20,20)
   a.font='italic bold 64px sans-serif';a.fillStyle='#fff';a.textAlign='center';a.fillText(obj.title.toUpperCase(),540,76,520)
  }else{
   pole(62,16);pole(358,16)
   fill('#232347',0,0,w,137);fill('#e7ffff',5,5,w-10,119);fill('#106959',10,10,w-20,109)
   a.textAlign='center';a.font='bold 45px sans-serif';a.fillStyle='#fff';a.fillText(obj.label,w/2,90,w-50)
   a.fillStyle='#9ffffe';a.font='bold 21px sans-serif';a.fillText('H Y P E R W A Y    /    '+String(obj.n).padStart(2,'0'),w/2,42)
  }
  return signs[key]=c
 }
 function make(canvas){
  const ctx=canvas.getContext('2d',{alpha:false})
  const {sin,cos,abs,max,min}=Math,pts=Array.from({length:165},()=>({})),deck=[]
  let palette,course=-1
  function quad(c,x0,y0,x1,y1,x2,y2,x3,y3){
   ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x3,y3);ctx.closePath();ctx.fill()
  }
  function stripe(c,p,q,l,r,f=0){
   quad(c,p.x+p.w*l,p.y-f*p.k,p.x+p.w*r,p.y-f*p.k,q.x+q.w*r,q.y-f*q.k,q.x+q.w*l,q.y-f*q.k)
  }
  function glow(x,y,rx,ry,color){
   ctx.save();ctx.translate(x,y);ctx.scale(rx,ry)
   const rad=ctx.createRadialGradient(0,0,0,0,0,1);rad.addColorStop(0,color);rad.addColorStop(1,'transparent')
   ctx.fillStyle=rad;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  function vehicle(x,y,w,a,player,g,t){
   const k=clamp(a.turn,-1,1),air=g.boost||g.strip>0,night=g.road.c.night
   const sprite=Cars.get(a.car,k,!!a.brake)
   const h=w*.5
   ctx.save();ctx.translate(x,y)
   if(a.ghost!==true){
    ctx.fillStyle='#0805209c';ctx.beginPath();ctx.ellipse(0,-w*.015,w*.5,h*.134,0,0,Math.PI*2);ctx.fill()
    if((player||night)&&w>70)glow(0,0,w*.56,w*.105,player&&air?'#32eaffce':'#ff264573')
    if(night&&w>38){
     for(let i of [-1,1])glow(i*w*.262,0,w*.15,w*.38,'#ff365352')
    }
   }else{ctx.globalAlpha=.41;glow(0,-h*.25,w*.8,h*.75,'#42faff')}
   if(player){
    if(g.slip)for(let j=0;j<25;j++){
     const v=(j*.618+t*2.4)%1,dir=j%2?1:-1
     ctx.fillStyle=g.off?'#ffcea7':'#ecf3ff';ctx.globalAlpha=(1-v)*.48
     ctx.beginPath();ctx.arc((dir*(.389+v*.12)+v*.13*sin(j*1.4)-a.turn*v*.3)*w,v*h*.14,w*(.014+.104*v),0,6.3);ctx.fill()
    }
    ctx.globalAlpha=1;ctx.rotate(k*.022+g.vx*.006)
    ctx.translate(0,sin(t*27)*w*.00195*(g.speed/72))
   }
   ctx.drawImage(sprite,-w*.5,-h,w,h)
   if(a.ghost===true){
    ctx.globalAlpha=.7;ctx.fillStyle='#7affff'
    for(let i=1;i<14;i++)ctx.fillRect(-w*.39,-h*i/15,w*.78,1)
   }
   if(player&&air&&!g.off)for(let i of [-1,1]){
    const ex=(i*95-37.2*k)*(1-.104*abs(k))*w/448,ey=-h*.155
    glow(ex,ey,w*.2,w*.22,'#48f7ffff')
    const bottom=ey+w*(.17+.065*sin(t*52+i))
    for(let r of [1,.62]){
     ctx.fillStyle=r===1?'#11dfffbe':'#fff';ctx.beginPath();ctx.moveTo(ex-w*.049*r,ey)
     ctx.lineTo(ex-w*.067*r,bottom*r*.64);ctx.lineTo(ex+(i*.043-k*.04)*w,bottom*r)
     ctx.lineTo(ex+w*.04*r,ey);ctx.fill()
    }
   }
   ctx.restore()
  }
  function draw(g,t,reduced=false){
   const {road}=g,{c,seg}=road
   const W=canvas.width,H=canvas.height,U=min(H,W*.98)
   if(course!==c.i){
    course=c.i
    palette=[.96,1,1.04,.99].map(f=>[blend(c.ground,f),blend(c.road,f*.98),blend(c.road,f*.84)])
   }
   const shake=(!reduced&&g.bump>0?sin(t*113)*g.bump*.029:0)
   const zoom=(!reduced&&g.speed>70?min(1,(g.speed-70)*.04):0)
   const f=U*(1.28-zoom*.073), zcam=12.2,cam=4.5
   const center=W*(.5+shake),xc=g.x*half*(.7-.04*zoom)
   const start=Math.floor(g.d/step),offset=g.d%step,at=seg[start]
   const pitch=lerp((seg[start+16].h-at.h)/48,(seg[start+17].h-seg[start+1].h)/48,offset/step)
   const ybase=H*(W/H<.85?.435:.393)+shake*H*.48
   const baseHeight=lerp(at.h,seg[start+1].h,offset/step)
   const skyAim=lerp(at.angle,seg[start+1].angle,offset/step)
   let x=0,dx=0,top=H
   deck.length=0
   // Project one strip for each three metres. Save the nearest crest so distant
   // scenery can be partially obscured as the player climbs over a hill.
   for(let j=-3;j<pts.length-3;j++){
    const p=pts[j+3],s=seg[start+j]||seg[0],d=j*step-offset,k=f/(d+zcam)
    p.x=center+(x-xc)*k;
    p.y=ybase+(cam+(d<0?0:baseHeight-s.h+pitch*d))*k
    p.k=k;p.w=half*k;p.top=top;p.seg=s;p.d=d
    if(j>=0){
     const dz=j===0?step-offset:step,inc=s.bend*.00445*dz
     x+=(dx+inc*.5)*dz;dx+=inc
    }
    top=min(top,p.y)
   }
   const hy=Math.ceil(top)+1
   ctx.globalAlpha=1;ctx.fillStyle=c.ground;ctx.fillRect(0,0,W,H)
   const fh=Math.max(hy,H*.42),pan=-.47*sin(skyAim*1.28)-g.x*.035
   panorama(ctx,c.art,0,hy-fh,W,fh+1,pan)
   if(course>=12&&g.d>c.length*.44){
    ctx.globalAlpha=clamp((g.d/c.length-.44)*8,0,1)
    panorama(ctx,c.art+(course===12?2:1),0,hy-fh,W,fh+1,pan);ctx.globalAlpha=1
   }
   Weather.sky(ctx,g,W,H,hy,t)
   const special=c.fx==='rain'||c.fx==='snow'||c.fx==='gem'||c.fx==='orbit'
   const rail=c.night||c.i===2||c.i===0||c.i===12||c.i===4
   for(let j=0;j<pts.length-1;j++){
    const p=pts[j],q=pts[j+1],num=start+j-3
    const visible=q.y<p.top&&q.y<H&&q.y<p.y
    if(visible){
     const pattern=(num%4+4)%4
     const [ground,asphalt,shade]=palette[pattern]
     const y=min(H,p.top,p.y),clip=p.top<p.y-.001
     if(clip){ctx.save();ctx.beginPath();ctx.rect(0,0,W,p.top);ctx.clip()}
     ctx.fillStyle=ground;ctx.fillRect(0,Math.floor(q.y),W,Math.ceil(y)-Math.floor(q.y)+.3)
     if(c.fx==='coast'){
      ctx.fillStyle=pattern%2?'#3b97b1':'#4ba5b7';ctx.fillRect(0,Math.floor(q.y),max(0,q.x),Math.ceil(y)-Math.floor(q.y)+.4)
     }
     if(p.d<140){
      for(let side of [-1,1]){
       const surf=side<0&&course===0
       ctx.fillStyle=surf?'#efffff8c':c.night?'#80d2ed30':'#ffefb444'
       for(let m=1;m<=5;m++){
        const v=(num*6+m)*side
        const len=surf?.26+.18*sin(v):.12
        const x=p.x+p.w*side*(1.46+.92*(1+sin(v*2.63)))
        ctx.fillRect(x,(p.y+q.y)*.5,p.w*len,max(.8,p.k*.016))
       }
      }
     }
     // Narrow overlap prevents seams between projected asphalt strips.
     p.y+=1.15
     stripe(shade,p,q,-1.23,1.23)
     stripe(asphalt,p,q,-1,1)
     if(p.d<129){
      if(special){
       for(let side of [-1,1]){
        stripe(side<0?'#83fdff22':'#ff87c52c',p,q,.7*side,.9*side)
        stripe('#ffffff12',p,q,.72*side,.745*side)
       }
      }
      for(let n of [-.745,-.553,-.102,.102,.553,.745])stripe('#15132513',p,q,n-.032,n+.032)
      if(pattern%2===1)stripe('#ffffff09',p,q,-.99,.99)
     }
     for(let side of [-1,1]){
      stripe(pattern<2?c.edge:c.line,p,q,side,side*1.079)
      if(p.d<230){
       stripe(c.line,p,q,side*.971,side*.988)
       if(pattern===0)stripe(c.line,p,q,side*.322,side*.346)
      }
     }
     if(p.seg.d<=c.length&&q.seg.d>c.length){
      for(let i=0;i<20;i++)stripe(i%2?'#141125':'#fff',p,q,i*.1-1,i*.1-.9)
     }
     p.y-=1.15
     if(p.d>106){ctx.fillStyle=c.night?'#463a7852':'#ffebd83d';ctx.fillRect(0,q.y,W,y-q.y)}
     if(clip)ctx.restore()
    }
    if(p.d<-6||p.d>320)continue;
    if(rail&&p.d<172&&p.y-p.k*.7<p.top+3){
     deck.push({p,q,d:p.d-.03,type:'rail',alternate:num%3===0})
    }
    for(let obj of p.seg.things){
     if(p.y-p.top>p.k*(obj.size||12))continue
     const cx=p.x+p.w*obj.x
     if(cx< -p.k*(obj.size||12)||cx>W+p.k*(obj.size||12))continue
     deck.push({obj,p,d:p.d,x:cx,type:obj.type})
    }
   }
   const playerX=center+(g.x*half-xc)*f/zcam
   const playerY=ybase+cam*f/zcam
   const playerW=2.52*f/zcam
   function addCar(a){
    const d=a.d-g.d
    if(d< -4||d>310)return
    const index=(d+offset)/step,lo=Math.floor(index),p=pts[3+lo],q=pts[4+lo],part=index-lo
    const k=f/(zcam+d),x=lerp((p.x-center)/p.k,(q.x-center)/q.k,part)*k+center+a.x*half*k
    const y=lerp((p.y-ybase)/p.k,(q.y-ybase)/q.k,part)*k+ybase
    if(x<-k*2||x>W+k*2||y-1.45*k>p.top)return
    deck.push({d,p,a,x,y,k,type:'car'})
   }
   g.vehicles.forEach(addCar)
   if(g.ghost)addCar(g.ghost)
   deck.sort((a,b)=>b.d-a.d)
   for(const o of deck){
    let {p,q,d,x,obj,type}=o,k=p.k
    if(type==='rail'){
     for(let side of [-1,1]){
      let a=p.x+p.w*side*1.28,b=q.x+q.w*side*1.28
      if((a<-20&&b<-20)||(a>W+20&&b>W+20))continue
      if(o.alternate)quad('#323049',a-.068*k,p.y,a+.068*k,p.y,a+.068*k,p.y-.62*k,a-.068*k,p.y-.62*k)
      quad('#282546',a,p.y-k*.38,b,q.y-q.k*.38,b,q.y-q.k*.68,a,p.y-k*.68)
      quad(c.night?(side>0?c.edge:c.line):'#d2cce2',a,p.y-k*.54,b,q.y-q.k*.54,b,q.y-q.k*.69,a,p.y-k*.69)
     }
     continue
    }
    ctx.save()
    ctx.beginPath();ctx.rect(0,0,W,p.top+1);ctx.clip()
    ctx.globalAlpha=1-.82*clamp((d-115)/205,0,1)
    if(type==='car'){
     vehicle(x,o.y,o.k*2.38,o.a,false,g,t)
     if(o.a.ghost===true&&d<94){
      const h=Math.max(12,U*.02),ty=Math.min(o.y-o.k*1.35,playerY-playerW*.57)
      ctx.fillStyle='#071733dd';ctx.fillRect(x-h*1.55,ty-h*1.54,h*3.1,h*1.42)
      ctx.font='bold '+h+'px monospace';ctx.textAlign='center'
      ctx.fillStyle='#76fdff';ctx.fillText(o.a.tag||'PB',x,ty-h*.5)
     }
    }else if(type==='pad'){
     const width=p.w*.47,height=width*.25
     ctx.fillStyle='#18e3ffac';ctx.fillRect(x-width*.5,p.y-height,width,height)
     for(let j=0;j<3;j++)for(let i of [-1,1]){
      const y=p.y-height*(j*.31+.12)
      quad('#e2ffff',x,y-height*.11,x+i*width*.48,y,x+i*width*.48,y+.12*height,x,y)
     }
    }else{
     const img=type==='prop'?Props.get(obj.prop,obj.k):sign(obj)
     const height=k*(obj.size||({gate:6.3,turn:2.35,sign:3.55})[type]),w=height*img.width/img.height
     if(type==='prop'&&d<115){
      ctx.fillStyle='#17162c48';ctx.beginPath();ctx.ellipse(x,p.y,w*.45,w*.068,0,0,6.3);ctx.fill()
     }
     ctx.drawImage(img,x-w/2,p.y-height,w,height)
    }
    ctx.restore()
   }
   if(c.night&&g.speed>1)glow(playerX,playerY-.14*U,.3*U,.13*U,'#fff9ce2e')
   if(!reduced&&(g.boost||g.strip>0||g.draft>.7)){
    ctx.fillStyle=g.draft>.7?'#94f7ff58':'#dcffffa2'
    for(let i=0;i<30;i++){
     const v=(i*.103+t*(1.6+i*.031))%1,x0=W*(i%2?.52:.48),b=(i%2?1:-1)*W*(.36+i*.014),a=H*(.64*sin(i*2.31))
     quad(ctx.fillStyle,x0+b*v,ybase+a*v,x0+b*(v+.2),ybase+a*(v+.2),x0+b*v,ybase+a*v+1.7*v,x0+b*v,ybase+a*v)
    }
   }
   vehicle(playerX,playerY,playerW,g,true,g,t)
   Weather.front(ctx,g,W,H,hy,t)
   if(g.bump>0&&!reduced){
    ctx.fillStyle='rgba(255,70,65,'+g.bump*.56+')';ctx.fillRect(0,0,W,H)
   }
  }
  return draw
 }
 return {make,panorama,skies}
})();
