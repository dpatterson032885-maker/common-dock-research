// Strike atlas. Each frame stores its bounds, planted heel pivot and the visible fist at 4x.
const Lash=(()=>{
'use strict'
const atlas=new Image(),ready=new Promise((resolve,reject)=>{
 atlas.onload=resolve;atlas.onerror=()=>reject(Error('Missing strike atlas'))
})
atlas.src='sprites/strike.webp'
const frames=[[2,2,175,146,100,146,-47,-58],[238,2,175,144,100,144,-54,-101],[474,2,173,146,98,146,-40,-133],[710,2,174,175,98,175,-10,-167],[946,2,175,159,100,159,48,-152],[1182,2,176,143,101,143,64,-132],[1418,2,186,139,102,139,76,-102],[1654,2,172,134,93,134,73,-64],[1890,2,169,137,94,137,57,-40],[2126,2,176,134,101,134,-41,-62],[2,210,158,128,104,128,-32,-119],[238,210,180,127,104,127,69,-92],[474,210,142,140,94,143,-44,-56],[710,210,148,140,101,143,-62,-101],[946,210,152,140,105,143,-44,-127],[1182,210,152,161,104,165,-20,-157],[1418,210,149,148,98,154,43,-146],[1654,210,169,133,104,140,56,-130],[1890,210,178,128,101,136,70,-100],[2126,210,167,124,97,134,62,-64],[2,418,143,109,95,109,-47,-29],[238,418,149,108,101,108,-68,-70],[474,418,148,108,100,108,-40,-97],[710,418,149,131,101,131,-17,-124],[946,418,147,114,98,115,42,-109],[1182,418,163,103,101,104,53,-92],[1418,418,179,103,102,104,69,-71],[1654,418,168,103,98,103,62,-42]]
const {PI,sin,cos}=Math
const sat=x=>Math.max(0,Math.min(1,x))
const {contact,release,height}=Realm.whip
const mix=(a,b,u)=>a+(b-a)*u
function smooth(x){x=sat(x);return x*x*(3-2*x)}
function frame(t,duck,air){
 // The wrist gets out in front first. Leave time for the free end to follow.
 let n=t<.032?0:t<.066?1:t<.102?2:t<.143?3:t<.18?4:t<.218?5:t<.81?6:t<.892?7:t<.95?8:9
 if(duck||air)return (duck?20:12)+(n>=9?0:Math.min(7,n))
 return n
}
function cord(t,reach,low=false,air=false){
 const f=frames[frame(t,low,air)],hx=f[6]/4,hy=f[7]/4
 const axis=-height(low),drop=smooth((t-release)/(1-release))
 const theta=-3.45+3.45*smooth(t/.197)+.38*drop
 const bx=hx+8*cos(theta),by=hy+8*sin(theta)
 const path=[]
 // Build the lash by distance along the cord. Its deployed part runs forward,
 // bends through a half-turn, then trails back to the free end. As the bend
 // travels, every unit paid out on one side comes off the other side.
 const u=sat((t-.158)/(contact-.158))
 const radius=(low?6.1:7.2)*(1-u*u)
 const curl=PI*radius
 // Extra links pay out during the cast, keeping a long upgrade from
 // kicking back across the room as the arm goes overhead.
 const length=reach-bx-(reach-102)*(1-u)**2,run=(length-curl)*u
 const lift=smooth(t/.158),blend=smooth((t-.106)/.084)
 const recoverY=mix(axis,-7,drop)
 const settle=sat((t-contact)/.14)
 const released=t>=release
 const count=64
 for(let i=0;i<=count;i++){
  const s=i/count,d=s*length
  let x,y
  if(released){
   // The handle checks back before the far end falls. A loose wave runs
   // along the returning cord without sweeping a circle around the player.
   const q=smooth((t-release)/.22)
   const tx=mix(reach,-19,q)
   x=mix(bx,tx,s)+sin(PI*s)*sin(PI*drop)*17
   y=mix(by,recoverY,s)+sin(PI*s)*((low?6:8)*sin(2*PI*(s-.85*drop))+1.8)*sin(PI*drop)
  }else if(t>=contact){
   x=mix(bx,reach,s)
   y=mix(by,axis,s)+sin(PI*s)*(1.65*(1-settle)*sin(2*PI*(s-settle))+.65*settle*sin((t-contact)/(release-contact)*PI))
  }else{
   if(d<=run){
    const k=run>0?d/run:0
    x=bx+d;y=by+(axis-by)*smooth(k)*smooth(u*2.4)
   }else{
    const angle=Math.min(PI,(d-run)/radius),tail=Math.max(0,d-run-curl)
    x=bx+run+radius*sin(angle)-tail
    y=mix(by,axis,smooth(u*2.4))-radius*(1-cos(angle))
    // A little slack in the trailing strand clears the hair and cape.
    y-=5*sin(PI*tail/length)*(1-u)-2.4*(tail/length)*sin(PI*u)
   }
   if(blend<1){
    const endX=-38-5*lift, endY=mix(-6,axis-18,lift)
    const windX=mix(bx,endX,s)-8*sin(PI*s)
    const windY=mix(by,endY,s)+sin(PI*s)*((low?2.4:5.4)*(1-lift)-9*lift)
    x=mix(windX,x,blend);y=mix(windY,y,blend)
   }
  }
  path.push([x,y])
 }
 return {f,hx,hy,bx,by,path}
}
function point(t,reach,low,air){return cord(t,reach,low,air).path.at(-1)}
function line(c,x,y,X,Y,color,w){
 c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function light(c,x,y,r,color,alpha){
 const a=c.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,color);a.addColorStop(1,color+'00')
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=alpha;c.fillStyle=a;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
function star(c,x,y,r,q,color){
 c.fillStyle=color;c.beginPath()
 c.moveTo(x-r,y);c.lineTo(x-q*.21,y-q*.21);c.lineTo(x,y-q);c.lineTo(x+q*.21,y-q*.21)
 c.lineTo(x+r,y);c.lineTo(x+q*.21,y+q*.21);c.lineTo(x,y+q);c.lineTo(x-q*.21,y+q*.21);c.closePath();c.fill()
}
// The braid is spaced by arc length so the links keep their size as the
// bend runs down the whip. The last few inches narrow to a bright cracker.
function braid(c,path,color,rank){
 const L=[0]
 for(let i=1;i<path.length;i++)L.push(L[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]))
 const total=L[L.length-1],n=Math.max(5,Math.round(total/1.65))
 // Lay in successively finer sections on the silhouette as well as the core.
 for(let i=0;i<8;i++){
  c.strokeStyle='#190d22';c.lineWidth=3.05-.21*i;c.beginPath()
  for(let j=i*8;j<=i*8+8;j++)c.lineTo(...path[j])
  c.stroke()
 }
 let j=1,prev=path[0]
 for(let i=1;i<=n;i++){
  const dist=total*i/n
  while(j<L.length-1&&L[j]<dist)j++
  const f=(dist-L[j-1])/Math.max(.00001,L[j]-L[j-1])
  const [x,y]=prev,[x1,y1]=path[j-1],[x2,y2]=path[j]
  const u=mix(x1,x2,f),v=mix(y1,y2,f),s=i/n
  const k=1.04-s*.57
  line(c,x,y,u,v,i%2?color:'#db7d3b',2.13*k)
  if(i%2&&s<.86)line(c,x,y-.33*k,u,v-.33*k,'#fffae2',.8*k)
  if(i%9===1&&rank>0&&s<.9)star(c,u,v,1.85,2.3,color)
  prev=[u,v]
 }
 // A bright filament leads the eye to the actual end, even over dark stone.
 const a=path.length-1
 for(let i=a-8;i<a;i++)line(c,...path[i],...path[i+1],i<a-4?color:'#fffadd',1.08-.072*(i-a+8))
}
function strike(c,x,y,d,t,reach,color,low=false,air=false,dark=false,bright=true,rank=0){
 t=sat(t)
 const {f,hx,hy,bx,by,path}=cord(t,reach,low,air)
 const [u,v,w,h,cx,cy]=f,[X,Y]=path[path.length-1]
 c.save();c.translate(x,y);c.scale(d,1);c.lineCap='round';c.lineJoin='round'
 c.imageSmoothingEnabled=true
 c.drawImage(atlas,u,v+(dark?624:0),w,h,-cx/4,-cy/4,w/4,h/4)
 c.globalAlpha*=sat((.965-t)*8.5)
 const crack=t<contact?0:sat(1-(t-contact)/.14)
 // Short horizontal streaks follow only the forward cast. No radial trail.
 if(bright&&t>.237&&t<contact+.11){
  let front=path[0]
  for(const node of path)if(node[0]>front[0])front=node
  const a=sat((t-.237)*10)*sat((contact+.11-t)*9)
  c.save();c.globalCompositeOperation='lighter'
  for(let k=0;k<3;k++){
   const dx=front[0]-k*7,dy=front[1]+[3,-3.4,5.6][k]
   const span=Math.min(dx-bx,24+k*4)
   if(span<2)continue
   const grad=c.createLinearGradient(dx-span,dy,dx,dy)
   grad.addColorStop(0,color+'00');grad.addColorStop(.85,k===1?'#ffe9be':color);grad.addColorStop(1,color+'00')
   c.globalAlpha=a*(k===2?.32:.66)
   line(c,dx-span,dy,dx,dy,grad,k===0?1.12:.62)
  }
  c.restore()
 }
 braid(c,path,color,rank)
 line(c,hx,hy,bx,by,'#1e1125',3.65)
 line(c,hx,hy,bx,by,'#b46739',2.3)
 line(c,hx,hy-.5,bx,by-.5,'#ffe09b',.78)
 for(let i=1;i<4;i++){
  const a=i/5,m=mix(hx,bx,a),n=mix(hy,by,a)
  line(c,m+(hy-by)*.12,n+(bx-hx)*.12,m-(hy-by)*.12,n-(bx-hx)*.12,'#632832',.67)
 }
 star(c,bx,by,1.9,2.4,'#fff5c7')
 light(c,X,Y,4+crack*12,color,.49+crack*.45)
 if(rank>=2)star(c,X,Y,2,rank>3?3:1.8,color)
 if(crack>0){
  star(c,X,Y,10*crack,6*crack,'#fffce3')
  if(bright)for(let j=0;j<6;j++){
   const a=j*2.4,dx=cos(a),dy=sin(a),r=3+11*(1-crack)
   line(c,X+r*dx,Y+r*dy,X+(r+5*crack)*dx,Y+(r+5*crack)*dy,j%2?color:'#fff8dd',.82*crack)
  }
 }
 c.restore()
}
function hero(c,p,s,bright){
 const r=Realm.lash(s)
 strike(c,p.x,p.y,p.face,p.phase,r.reach,r.color,p.duck,!p.base&&!p.duck,false,bright,Realm.rank(s))
}
function shadow(c,x,y,d,phase,reach,color){
 strike(c,x,y,d,phase,reach,color,false,false,true,settings.shake,4)
}
return {ready,hero,shadow,point,frame,cord}
})()
