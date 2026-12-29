'use strict';
// Planet Trillion. Orthographic camera over a periodic 2,000 × 1,000 atlas.
// The geological palette below is also used at ground level. No pixels are
// assigned a second address at the seam or at the poles.
const Globe=(()=>{
 const {PI,cos,sin,sqrt,abs,min,max,floor,round,imul}=Math,deg=PI/1000
 const wrap=(x,n)=>x<0?(x%n+n)%n:x%n
 const unit=x=>min(1,max(0,x))
 const W=500,H=250,area=W*H,capacity=40*40*500000,offset=189
 const hex=n=>'#'+(0x1000000+n).toString(16).slice(1)
 function project(x,y,cx,cy,r,lon,lat){
  const phi=(y-499.5)*deg,ref=(lat-499.5)*deg,a=(x-lon)*deg
  const v=sin(phi),z=cos(phi)*cos(a)
  if(z*cos(ref)+v*sin(ref)<-1e-10)return null
  return {x:cx+r*cos(phi)*sin(a),y:cy+r*(v*cos(ref)-z*sin(ref))}
 }
 function pick(x,y,cx,cy,r,lon,lat){
  if(!(r>0))return null
  const u=(x-cx)/r,v=(y-cy)/r,z2=1-u*u-v*v
  if(!(z2>=-1e-8))return null
  const z=sqrt(max(0,z2)),a=(lat-499.5)*deg
  return {x:wrap(round(lon+Math.atan2(u,z*cos(a)-v*sin(a))/deg)+2000,2000),
   y:min(999,max(0,floor(500+Math.asin(max(-1,min(1,v*cos(a)+z*sin(a))))/deg)))}
 }

 // Cubic, longitude-periodic noise. Distort the coastline at several
 // frequencies so inlets, mountain chains and small atolls sit together.
 function hash(x,y,s=0){
  let n=imul(x,447599157)^imul(y,1274126177)^s
  n=imul(n^(n>>>16),2146121005)
  n=imul(n^(n>>>15),2221713035)
  return ((n^(n>>>16))>>>0)/4294967296
 }
 const layers=new Map()
 function noise(x,y,n,s=0){
  const id=n*1024+s
  let tiles=layers.get(id)
  if(!tiles){
   tiles=new Float32Array((n+1)*(n+1))
   for(let b=0;b<=n;b++)for(let a=0;a<=n;a++)tiles[b*(n+1)+a]=hash(a%n,b,id)-.5
   layers.set(id,tiles)
  }
  x=wrap(x*n/W,n);y=wrap((y+H/2)*n/W,n)
  const a=x|0,b=y|0,k=b*(n+1)+a
  x-=a;y-=b;x=x*x*(3-2*x);y=y*y*(3-2*y)
  return (tiles[k]*(1-x)+tiles[k+1]*x)*(1-y)+(tiles[k+n+1]*(1-x)+tiles[k+n+2]*x)*y
 }
 const sea=[0x152785,0x183fae,0x0c52de,0x0f79ea,0x19acef,0x36dff3]
 const land=[0xffedac,0x83efae,0x27dca7,0x0caa87,0x098070,0x0b5b65]
 const rock=[0xda9947,0xf8c265,0xffeb9d,0x955d8f,0xd78dbc,0xffc8d9,0xfffbec]
 const ice=[0x629de8,0x89dffa,0xc1ffff,0xfffafa]
 const terrain=new Uint8ClampedArray(area*3),water=new Uint8Array(area)
 const vapor=new Uint8Array(area),blocks=new Float64Array(1250)
 const vaporLevels=[0,.26,.64,.9,1]
 let ready=false
 function build(){
  if(ready)return
  const h=new Float32Array(area),moist=new Float32Array(area)
  for(let y=0,k=0;y<H;y++)for(let tx=0;tx<W;tx++,k++){
   const x=(tx+offset)%W
   let u=x+noise(x,y,14,44)*25+noise(x,y,33)*7
   let v=y+noise(x,y,12,28)*22+noise(x,y,36)*8
   h[k]=.66*noise(u,v,7,17)+.52*noise(u,v,14,8)+.28*noise(u,v,30,91)+
    .145*noise(u,v,62,44)+.08*noise(u,v,132,33)+.06*noise(u,v,253,7)+.034*(hash(x,y)-.5)-.018
   moist[k]=noise(x,y,9,23)+.6*noise(u,v,18,16)+.25*noise(x,y,86,16)
   // A separate longitude-wrapped cloud deck. Spiral the prevailing winds
   // around a few pressure centers before sampling thin belts of vapor.
   let a=x,b=y
   for(let j=0;j<5;j++){
    const dx=wrap(a-(j*100+32)+250,W)-250,dy=b-[81,164,113,183,88][j],d2=dx*dx+dy*dy
    if(d2>1500)continue
    const t=(1-d2/1500)**4*(j%2?-5.5:5.5)
    a+=dx*(cos(t)-1)-dy*sin(t);b+=dy*(cos(t)-1)+dx*sin(t)
   }
   const q=b*2.45+noise(a,b,11)*24+noise(a,b,30,55)*9
   const f=noise(a,q,12,90)+noise(a,q,24,89)*.43+noise(a,q,48,42)*.31+noise(a,q,94,18)*.14
   vapor[k]=f<.298?0:f<.325?1:f<.38?2:f<.45?3:4
  }
  for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k++){
   const a=h[k],m=moist[k],f=hash(x,y,39),frost=abs(y-124.5)+m*24+a*10+f*3
   const slope=h[y?k-W:k]+h[(x? k:k+W)-1]-h[y===H-1?k:k+W]-h[x===W-1?k-W+1:k+1]
   const height=a+m*.1+noise((x+offset)%W,y,30,11)*.29
   let color,light=1+f*.065
   if(frost>109){
    const p=frost+m*6+a*41-slope*20
    color=ice[p>127?3:p>118?2:p>105?1:0]
   }else if(a<0){
    water[k]=1
    const p=a+.045*m
    color=sea[p<-.31?0:p<-.21?1:p<-.13?2:p<-.073?3:p<-.032?4:5]
    light+=m*.13
   }else if(a<.014){
    color=land[0]
   }else if(height>.224){
    color=height<.30?rock[slope>.02?0:slope>-.08?1:2]:
     height>.52&&slope<.05?rock[6]:rock[slope>.05?3:slope>-.05?4:5]
    light-=slope*.69
   }else{
    const p=a*1.5+m*.24+slope*.33
    color=land[p<.087?1:p<.158?2:p<.24?3:p<.33?4:5]
    light-=slope*.67
   }
   terrain[k*3]=(color>>16)*light
   terrain[k*3+1]=(color>>8&255)*light
   terrain[k*3+2]=(color&255)*light
  }
  ready=true;layers.clear()
 }
 function surface(x,y){
  if(!ready)build()
  x=wrap(floor(x),2000);y=min(999,max(0,floor(y)))
  const k=((y>>2)*W+(x>>2))*3
  const light=.93+hash(x,y,367)*.14
  return hex((min(255,terrain[k]*light)<<16)|(min(255,terrain[k+1]*light)<<8)|min(255,terrain[k+2]*light))
 }

 // Cache the inverse projection for a stationary camera. Its longitude can
 // still advance continuously without another pass through asin and atan2.
 let N=0,canvas,q,pixels,sx,sy,light,air,glint,sun,latitude
 let previous=-100,viewlon,viewlat,wasMined,blockStamp=-1
 function allocate(n){
  N=n;canvas=document.createElement('canvas');canvas.width=canvas.height=N
  q=canvas.getContext('2d');pixels=q.createImageData(n,n)
  sx=new Float32Array(n*n);sy=new Int32Array(n*n);light=new Float32Array(n*n)
  air=new Float32Array(n*n);glint=new Float32Array(n*n);sun=new Float32Array(n*n)
  latitude=null
 }
 function camera(lat){
  latitude=lat
  const ca=cos((lat-499.5)*deg),sa=sin((lat-499.5)*deg)
  for(let j=0,i=0;j<N;j++)for(let k=0;k<N;k++,i++){
   const u=(2*k+1)/N-1,v=(2*j+1)/N-1,d=1-u*u-v*v
   if(d<0){sy[i]=-1;continue}
   const z=sqrt(d)
   sx[i]=Math.atan2(u,z*ca-v*sa)*W/(2*PI)
   sy[i]=min(H-1,max(0,floor(H*(.5+Math.asin(max(-1,min(1,v*ca+z*sa)))/PI))))
   const dot=-.62*u-.62*v+.52*z
   const dither=((k&1)!==(j&1)?.023:-.023)
   light[i]=floor((.30+.74*unit(dot*1.1+.32)+dither)*16)*.0625
   sun[i]=unit(.6-.55*u-.47*v)
   air[i]=(1-z)**3
   glint[i]=unit(1-((u+.46)**2*4+(v+.43)**2*14))**2
  }
 }
 function redraw(lon,lat,t){
  if(lat!==latitude)camera(lat)
  let shift=wrap(lon,2000)*.25+W,cloudShift=wrap(-16+t*.72,W),rgba=pixels.data
  for(let p=0,k=0;p<N*N;p++,k+=4){
   const y=sy[p];if(y<0)continue
   const x=(sx[p]+shift)%W|0,id=x+y*W,h=blocks[(y/10|0)*50+(x/10|0)]
   if(h>=1){rgba[k+3]=0;continue}
   const cloudX=(x+cloudShift)%W|0
   const fog=vapor[cloudX+W*y],shade=vapor[(cloudX+499)%W+W*max(0,y-2)]
   const l=light[p],a=air[p],s=sun[p],dark=1-l
   let R=terrain[id*3],G=terrain[id*3+1],B=terrain[id*3+2]
   if(h>0){
    const blend=.29+.59*sqrt(h)
    R+=(255-R)*blend;G+=(175-G)*blend;B+=(25-B)*blend
   }
   if(shade>1){R*=.7;G*=.76;B*=.87}
   if(water[id]&&glint[p]>.04){
    const sparkle=glint[p]*(sin(t*4+x*143+y*191)>.96?1:.18)
    R+=140*sparkle;G+=111*sparkle;B+=55*sparkle
   }
   if(fog){
    const f=vaporLevels[fog]*(h>0?.38:1)
    R+=(245-R)*f;G+=(248-G)*f;B+=(255-B)*f
   }
   R=R*l+dark*13;G=G*l+dark*12;B=B*(.45+.55*l)+dark*54
   const rim=unit(a*1.5)
   rgba[k]=R+(139-s*58-R*.38)*rim+glint[p]*25
   rgba[k+1]=G+(60+183*s-G*.4)*rim+glint[p]*19
   rgba[k+2]=B+(255-B*.27)*rim+dark*10
   rgba[k+3]=255
  }
  q.putImageData(pixels,0,0)
 }
 function orb(c,x,y,r){
  c.save();c.translate(x,y)
  const h=c.createRadialGradient(-.4*r,-.4*r,0,0,0,r)
  h.addColorStop(0,'#e2e7ff');h.addColorStop(.44,'#ad8ffa');h.addColorStop(.82,'#5435c2');h.addColorStop(1,'#301a70')
  c.fillStyle=h;c.beginPath();c.arc(0,0,r,0,2*PI);c.fill()
  c.clip()
  for(let i=0;i<20;i++){
   const u=hash(i,44)*2-1,v=hash(i,11)*2-1
   c.fillStyle=i%2?'#2915634d':'#ffdbff41'
   c.fillRect(round(u*r),round(v*r),r*.35,r*.18)
  }
  c.restore()
 }
 function orbit(c,cx,cy,r,t,front){
  c.save();c.translate(cx,cy);c.rotate(-.303)
  const x=r*1.41,y=r*.358
  c.beginPath();c.ellipse(0,0,x,y,0,front?0:PI,front?PI:2*PI)
  c.lineWidth=max(.65,r*.0034)
  c.strokeStyle=front?'#99dfff50':'#c8b7ff85';c.stroke()
  c.setLineDash([1.25,max(5,r*.035)]);c.lineDashOffset=-t*3.7
  c.lineWidth=max(1.5,r*.008);c.strokeStyle=front?'#b6f0ffbf':'#ffd5ffff';c.stroke()
  c.setLineDash([])
  for(let j=0;j<3;j++){
   const u=t*.077+[3.69,.32,4.79][j]
   if((sin(u)>=0)!==front)continue
   const a=cos(u)*x,b=sin(u)*y
   if(j===0){
    c.save()
    if(front)c.globalAlpha*=unit((sqrt(a*a+b*b)/r-1.07)*5)
    orb(c,a,b,r*.069);c.restore();continue
   }
   const sz=r*(j===1?.014:.008)
   c.fillStyle='#d9faff';c.shadowColor='#48e0ff';c.shadowBlur=r*.049
   c.fillRect(a-sz,b-sz,sz*2,sz*2);c.shadowBlur=0
  }
  c.restore()
 }
 function paint(c,cx,cy,r,lon=1000,lat=500,t=0,states=[]){
  if(!(r>0))return
  if(!ready)build()
  const resolution=r<164?132:r<226?160:196
  const resized=N!==resolution
  if(resized)allocate(resolution)
  let stamp=0
  if(states.length||wasMined)blocks.fill(0)
  for(const a of states){
   const id=(a.y/40|0)*50+(a.x/40|0)
   blocks[id]=min(1,a.n/capacity);stamp+=a.n*(id+1)
  }
  wasMined=states.length>0
  if(resized||lon!==viewlon||lat!==viewlat||t-previous>=.085||t<previous||stamp!==blockStamp){
   redraw(lon,lat,t);previous=t;viewlon=lon;viewlat=lat;blockStamp=stamp
  }
  c.save()
  const h=c.createRadialGradient(cx,cy,r*.95,cx,cy,r*1.39)
  h.addColorStop(0,'#a3ffff');h.addColorStop(.105,'#65f5ff');h.addColorStop(.155,'#178effa8')
  h.addColorStop(.32,'#2772ff59');h.addColorStop(.58,'#8743ff1f');h.addColorStop(1,'#1229ff00')
  c.fillStyle=h;c.beginPath();c.arc(cx,cy,r*1.4,0,PI*2);c.arc(cx,cy,r*.981,PI*2,0,true);c.fill('evenodd')
  orbit(c,cx,cy,r,t,false)
  c.imageSmoothingEnabled=false;c.drawImage(canvas,cx-r,cy-r,2*r,2*r)
  orbit(c,cx,cy,r,t,true)
  c.restore()
 }
 return {paint,project,pick,surface}
})();
