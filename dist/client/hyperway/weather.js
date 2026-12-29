'use strict';
// HYPERWAY • atmospheric layers. Stateless motion follows the race clock, so
// paused scenes hold still. Sprites are cached separately from the moving lights.
const Weather=(()=>{
  const {sin,cos,PI,min,max}=Math, tau=2*PI, ink='#130d3d'
  const fract=a=>a-Math.floor(a), clamp=a=>min(1,max(0,a))
  const ease=a=>clamp(a)**2*(3-2*clamp(a))
  const sprites=Object.create(null)
  function sprite(key,width,height,draw) {
    if(sprites[key])return sprites[key]
    const s=document.createElement('canvas')
    s.width=width*2; s.height=height*2
    const ctx=s.getContext('2d')
    ctx.translate(width,height);ctx.scale(2,2)
    ctx.lineCap='round';ctx.lineJoin='round'
    draw(ctx)
    sprites[key]=s
    return s
  }
  function stamp(c,s,x,y,w){
    const h=w*s.height/s.width
    c.drawImage(s,x-w*.5,y-h*.5,w,h)
  }
  function oval(c,x,y,rx,ry,color,edge,weight=1,rot=0){
    c.beginPath();c.ellipse(x,y,rx,ry,rot,0,tau)
    if(color){c.fillStyle=color;c.fill()}
    if(edge){c.lineWidth=weight;c.strokeStyle=edge;c.stroke()}
  }
  function line(c,pts,color,w,fill=false){
    c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    if(fill){c.closePath();c.fillStyle=color;c.fill()}
    else{c.lineWidth=w;c.strokeStyle=color;c.stroke()}
  }
  const poly=(c,pts,color)=>line(c,pts,color,1,true)
  function grad(c,x,y,X,Y,...colors){
    const g=c.createLinearGradient(x,y,X,Y)
    for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i])
    return g
  }
  function halo(hex){
    return sprite(hex,48,48,c=>{
      const g=c.createRadialGradient(0,0,0,0,0,24)
      g.addColorStop(0,'#ffffff')
      g.addColorStop(.09,hex)
      g.addColorStop(.31,hex+'77')
      g.addColorStop(1,hex+'00')
      c.fillStyle=g;c.fillRect(-24,-24,48,48)
    })
  }
  function spark(){
    return sprite('spark',34,34,c=>{
      stamp(c,halo('#65eaff'),0,0,34)
      poly(c,[0,-16,1.7,-2,12,0,1.7,2,0,16,-1.7,2,-12,0,-1.7,-2],'#fff')
    })
  }
  // SIGNAL 51. A scout craft, with a pilot who waves back at the driver.
  function cockpit(){
    return sprite('cockpit',120,120,c=>{
      oval(c,0,14,47,47,grad(c,-18,-38,16,14,'#c0ffff','#2ccfe8','#3066b5','#283771'),ink,4)
      oval(c,0,14,46,46,null,'#88faff',2)
      oval(c,0,14,42,42,grad(c,0,21,0,-24,'#2cccff','#073969','#142561'))
      for(const side of [-1,1]){
        line(c,[side*13,-2,side*18,-13],ink,4)
        line(c,[side*13,-2,side*18,-13],'#54ffa9',2)
        oval(c,side*18,-13,3.5,3.5,'#baef69',ink,1.5)
      }
      c.beginPath();c.moveTo(0,33)
      c.bezierCurveTo(-11,33,-26,17,-26,4)
      c.bezierCurveTo(-26,-20,26,-20,26,4)
      c.bezierCurveTo(26,17,11,33,0,33)
      c.fillStyle=grad(c,-10,-10,10,30,'#ecff90','#58ff88','#29f1a4','#047986');c.fill()
      c.strokeStyle=ink;c.lineWidth=2.5;c.stroke()
      oval(c,-8,-2,6,2.4,'#fff9',null,1,-.25)
      for(let s of [-1,1]){
        oval(c,11*s,10,10,5.9,ink,null,1,-s*.68)
        oval(c,11*s-3,8.5,2.5,2.3,'white')
        oval(c,11*s+2.5,9,1.45,1.45,'#73f4ed')
      }
      line(c,[-4,20,0,22,4,20],ink,1.7)
      c.beginPath();c.arc(0,14,40,-2.83,-1.95)
      c.strokeStyle='#d9ffffa1';c.lineWidth=4;c.stroke()
      oval(c,-25,-16,6,2.4,'#ffffff',null,1,-.66)
      stamp(c,spark(),-31,-18,17)
    })
  }
  function disc(){
    return sprite('disc',234,86,c=>{
      const metal=grad(c,0,-30,0,8,'#fff','#acfaff','#939eff','#382d84','#130d3d')
      oval(c,0,2,98,26,'#160d44','#4d9def',2)
      oval(c,0,7,77,19,null,'#b333d7',2)
      oval(c,0,16,50,11,'#4939a2','#493784',2)
      oval(c,0,19,32,9,'#046d77','#29ffcd',2)
      oval(c,0,20,26,6,'#63ffda','#fafff7',1.8)
      oval(c,0,0,111,22,metal,ink,3)
      oval(c,0,1,109,19,null,'#ef5cff',1.9)
      oval(c,0,-4,110,17,'#1a1750','#b2feff',2)
      oval(c,0,-8,108,17,metal)
      for (let j=0;j<11;j++) {
        const a=PI*j/10
        line(c,[cos(a)*43,-20+sin(a)*7,cos(a)*107,-8+sin(a)*16],'#17206591',1.3)
      }
      oval(c,0,-19,65,10,'#747ad1','#9ceaff',1)
      oval(c,0,-21,55,9,'#18204d','#dfdcff',1.2)
      oval(c,0,-24,51,8,grad(c,0,-31,0,-17,'#ffffff','#6284eb','#2a2b80'))
      oval(c,0,-26,46,5,'#103866','#cffaff',1.4)
      for(let j=-3;j<=3;j++){
        const x=j*12
        oval(c,x,-20-x*x*.002,2.4,1.3,'#7cfafa')
      }
      for(let side of [-1,1]){
        oval(c,side*68,-10,15,3.4,side===1?'#aaa9ff':'#edffff',null,1,side*.09)
        stamp(c,halo('#ff51f2'),side*105,4,21)
      }
      stamp(c,halo('#3effd5'),0,21,50)
    })
  }
  function cow(){
    return sprite('cow',70,50,c=>{
      line(c,[-13,-4,-22,-7,-27,-13],ink,2.3)
      oval(c,-27,-14,3,4,ink)
      for(let x of [-13,-6,7,14]){
        line(c,[x,3,x-3,17],ink,6)
        line(c,[x,3,x-2,12],'#fffce1',3.5)
      }
      oval(c,0,0,21,12,'#fffce1',ink,2.4)
      oval(c,-10,-3,6,6,ink)
      oval(c,5,6,4.6,4,ink)
      for (let s of [-1,1]){
        line(c,[18+s*5,-14,18+s*9,-19],'#ffed98',3.4)
        oval(c,18+s*10,-11,5.3,3.6,ink)
      }
      oval(c,18,-7,10,10,'#fffce1',ink,2)
      oval(c,21,-9,3.7,4.3,ink)
      oval(c,14,-9,1.5,2,ink)
      oval(c,19,-2,8.5,4.8,'#ff98a9',ink,1.3)
      for(let x of [16,22])oval(c,x,-2,.85,1.6,ink)
    })
  }
  function beam(){
    return sprite('beam',160,160,c=>{
      poly(c,[-25,-80,25,-80,78,80,-78,80],grad(c,0,-80,0,78,'#ecffe396','#55ffce69','#0fffd607'))
      for(let i=-3;i<=3;i++) {
        line(c,[i*8,-80,i*25,80],grad(c,0,-80,0,80,'#afffcab8','#5effba11'),i%2===0?1.6:4)
      }
    })
  }
  function visitor(c,w,h,z,t){
    const phase=fract((t+1.2)/13.5)
    const near=.5+.5*cos(t*.69-.7)
    const size=min(w*.245,h*.442,z*1.13)*(.5+.5*near)
    const x=w*(.5+.29*sin(t*.54+.72)+.05*cos(t*1.71))
    const y=z*(.638+.049*sin(t*2.1)+.043*sin(t*.56))
    const bank=.13*cos(t*.54+.72)+.036*sin(t*2.7)
    const beamTop=y+size*.091, length=z-beamTop
    const scan=clamp(sin(t*1.41)*.4+.5)
    const lift=ease((phase-.11)/.29)
    const tractor=ease(phase*9)*ease((.52-phase)*11)
    c.save()
    c.globalAlpha=max(tractor,scan*.66+.15)
    c.drawImage(beam(),x-size*.34,beamTop,size*.68,length)
    c.globalAlpha=tractor*.7+.2
    for(let j=0;j<4;j++){
      const p=fract(j*.25-.59*t)
      oval(c,x,beamTop+p*(length-size*.018),size*(.09+.24*p),size*.015,null,'#92ffec',max(.85,h*.00155))
    }
    if(phase>.085&&phase<.425){
      c.save()
      c.globalAlpha=ease((phase-.085)*23)*ease((.425-phase)*16)
      c.translate(x+sin(t*5)*size*.035,beamTop+length*(.86-.7*lift))
      c.rotate(.32*sin(t*4))
      stamp(c,cow(),0,0,min(w*.045,h*.097))
      c.restore()
    }
    c.globalAlpha=1
    c.translate(x,y);c.scale(size/222,size/222);c.rotate(bank)
    c.save();c.scale(1,.81);stamp(c,cockpit(),0,-64,120);c.restore()
    c.save()
    c.translate(24,-29);c.rotate(.25+.45*sin(t*7))
    line(c,[0,0,6,-15],ink,7)
    line(c,[0,0,6,-15],'#28df91',4)
    for(let j=-1;j<=1;j++)line(c,[6,-15,6+j*4,-22+Math.abs(j)],'#adff74',3.3)
    c.restore()
    stamp(c,disc(),0,0,234)
    for(let j=0;j<13;j++){
      const arc=PI*fract(t*.4+j/13), r=sin(arc)
      const X=107*cos(arc), Y=-2+17.8*r
      const hue=j%3===0?'#ff58df':j%3===1?'#3cffff':'#ffdf4f'
      stamp(c,halo(hue),X,Y,17*r+4)
      oval(c,X,Y,4*r+1,2.3,'#fff')
    }
    stamp(c,spark(),-68,-11,16+sin(t*4)*5)
    c.restore()
  }

  function satellite(){
    return sprite('satellite',192,100,c=>{
      line(c,[-75,0,75,0],ink,8);line(c,[-75,-1,75,-1],'#a0b0ff',4)
      for(let side of [-1,1]){
        c.save();c.scale(side,1)
        c.fillStyle=grad(c,32,-14,92,10,'#322788','#218df4','#341a9b')
        c.fillRect(25,-19,66,38)
        c.strokeStyle='#9edefa';c.lineWidth=2;c.strokeRect(25,-19,66,38)
        for(let j=1;j<8;j++)line(c,[25+8.25*j,-18,25+8.25*j,18],'#8adaff',1)
        for(let j=-1;j<=1;j++)line(c,[25,j*9,91,j*9],'#58c4ff',1)
        line(c,[25,-5,91,-5],'#efbcff',1.6)
        c.restore()
      }
      c.fillStyle=grad(c,-15,-6,17,14,'#fff0a4','#f6a343','#e66648')
      c.fillRect(-15,-19,30,41)
      c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(-15,-19,30,41)
      line(c,[-15,-10,15,-10],ink,3);line(c,[-15,14,15,14],ink,3)
      oval(c,0,1,8,8,'#191d48','#fff5d9',2)
      oval(c,0,1,3,3,'#38cfff')
      line(c,[0,22,0,29],'#fff',4)
      oval(c,0,24,17,8,'#697cca','#a6e9ff',1)
      oval(c,0,28,19,6,'#192f67','#e8fcff',2)
      line(c,[0,28,0,40],'#def2ff',2)
      oval(c,0,40,3,3,'#ff5266')
      line(c,[4,-17,4,-33,11,-40],'#fef7ff',2)
      stamp(c,spark(),25,-18,21)
    })
  }
  function streak(){
    return sprite('meteor',160,36,c=>{
      const g=grad(c,-75,0,54,0,'#339eff00','#2ff8ff77','#f1ffff')
      poly(c,[-79,-1,55,-2.2,56,2.2],g)
      poly(c,[-58,-1,53,-.7,53,.7],'#bcffff99')
      stamp(c,spark(),53,0,30)
    })
  }
  function heavens(c,w,h,z,t,alien){
    const unit=min(h,w)
    const point=spark()
    for(let i=1;i<=77;i++){
      const a=sin(t*(i%5*.54+1.34)+i*4)
      const x=w*fract(i*.3766), y=z*.72*fract(i*i*.273)
      if(i%6===0) {
        c.globalAlpha=.7+.28*a
        stamp(c,point,x,y,(.014+.006*a)*unit+3)
      } else {
        c.globalAlpha=.65+.33*a
        c.fillStyle=i%2?'#e8ffff':'#ffd2e5'
        const s=.8+unit/960*(1.1+a)
        c.fillRect(x,y,s,s)
      }
    }
    const meteor=streak()
    for(let j=0;j<(alien?11:7);j++) {
      const n=t/(2.3+j*.16)+.17+j*.412
      const phase=fract(n)*4.1
      if(phase>=1) continue
      const k=j+13*Math.floor(n)
      const x=w*fract(.2581*k+.47), y=z*(.1+.4*fract(.617*k))
      const dir=alien||j%3===0?-1:1
      const a=.33+.23*fract(k*.704), d=unit*(phase-.5)*.48
      c.globalAlpha=sin(PI*phase)
      c.save();c.translate(x+dir*d,y+d*a);c.scale(dir,1);c.rotate(Math.atan(a))
      stamp(c,meteor,0,0,(.16+.17*fract(k*.357))*unit)
      c.restore()
    }
    c.globalAlpha=1
    if(alien) visitor(c,w,h,z,t)
    else{
      const p=fract(t/18+.33), bank=sin(t*.31)*.35-.20
      const size=min(w*.17,h*.287)
      // Distant relay drifts in the opposite direction on a slower orbit.
      const relay=fract(.06+t/31)
      c.save()
      c.translate(w*(1.2*relay-.1),z*(.51+.19*sin(tau*relay)))
      c.rotate(.24+sin(t*.35)*.21)
      stamp(c,satellite(),0,0,size*.42)
      c.restore()
      c.save()
      c.translate(w*(1.18-1.36*p),z*(.72-.37*sin(PI*p)+.03*sin(t*1.6)))
      c.rotate(bank)
      stamp(c,satellite(),0,0,size)
      stamp(c,spark(),size*.46,-size*.1,size*(.13+.07*sin(t*3.8)))
      if(sin(t*5)>.05)stamp(c,halo('#ff5d6a'),0,size*.21,size*.2)
      c.restore()
    }
  }
  function balloon(){
    return sprite('balloon',80,112,c=>{
      line(c,[-13,6,-7,45,7,45,13,6],ink,2)
      c.fillStyle='#723748';c.fillRect(-8,39,16,13)
      c.fillStyle='#e7aa55';c.fillRect(-7,40,10,10)
      for(let j=0;j<3;j++) {
        const w=39-j*14
        c.beginPath();c.moveTo(-w*.24,27)
        c.bezierCurveTo(-w*.57,3,-w,-1,-w,-23)
        c.bezierCurveTo(-w,-63,w,-63,w,-23)
        c.bezierCurveTo(w,-1,w*.57,3,w*.24,27)
        c.closePath()
        c.fillStyle=j===0?'#86245b':j===1?'#ffd752':'#ff5051'
        c.fill();c.strokeStyle='#8d3148';c.lineWidth=1.3;c.stroke()
      }
      oval(c,-16,-40,10,4,'#ffefa399',null,1,-.6)
      c.fillStyle='#772546';c.fillRect(-10,22,20,6)
    })
  }
  function sky(c,g,w,h,z,t) {
    const fx=g.road.c.fx
    if(z<1) return
    c.save()
    if(fx==='alien'||fx==='orbit') heavens(c,w,h,z,t,fx==='alien')
    if(fx==='hills'){
      const s=balloon()
      stamp(c,s,w*(.24+.19*sin(t*.18)),z*(.54+.04*sin(t*.46)),min(w,h)*.081)
      stamp(c,s,w*(.76+.12*cos(t*.15)),z*(.66+.03*sin(t*.32)),min(w,h)*.044)
    }
    if(fx==='coast'||fx==='alpine'||fx==='sky'){
      const p=fract(t/21+.35)
      for(let i=0;i<7;i++){
        const x=w*(p*1.42-.23)+i*h*.04
        const y=z*(.52+.06*sin(t*.84+i*.13)+.045*Math.abs(i-3))
        const k=min(w,h)*(.012+.009*fract(i*.73)),r=sin(t*5+i)*k*.45
        line(c,[x-k,y-r,x-.52*k,y-r*.5-k*.19,x,y,x+.52*k,y-r*.5-k*.19,x+k,y-r],fx==='alpine'?'#2b3553':'#4f3153',max(1.3,.14*k))
      }
    }
    if(fx==='gem'||fx==='wild'||fx==='snow'){
      for(let i=0;i<17;i++){
        const a=sin(t*(1+i%3)+i*3.1)*.45+.46
        stamp(c,spark(),w*fract(i*.3821+.021),z*(.12+.78*fract(i*.834)),min(w,h)*.023*a+.2)
      }
    }
    c.restore()
  }
  function petal(){
    return sprite('petal',25,18,c=>{
      oval(c,0,0,10,5.5,grad(c,-10,-2,9,3,'#ffa8d0','#fff6de','#ff75ad'),'#ed479d',1,-.34)
      line(c,[-8,4,2,0],'#f26f93',1)
    })
  }
  function bubble(){
    return sprite('bubble',28,28,c=>{
      oval(c,0,0,12,12,'#dcfaff2b','#a9fffc',1.4)
      oval(c,-4,-6,4.2,2.1,'#edfffe',null,1,-.52)
      oval(c,6,7,2.4,1.5,'#52ffff',null,1,-.67)
    })
  }
  function front(c,g,w,h,z,t){
    const fx=g.road.c.fx, u=min(w,h), v=clamp(g.speed/75)
    const n=({snow:78,rain:83,wild:36,fire:45,sea:34,petal:36,gem:15,dust:26})[fx]
    if(!n)return
    c.save()
    if(fx==='rain') {
      c.lineWidth=max(1,u*.0017)
      c.beginPath()
      for(let i=0;i<n;i++){
        const x=fract(i*.619+t*.048),y=fract(i*.869+t*(1.2+fract(i*.37))+g.d*.003)
        if(x>.34&&x<.66&&y>.36&&y<.87)continue
        const length=.02+.023*v+.017*fract(i*.52)
        c.moveTo(x*w,y*h)
        c.lineTo(x*w+(x-.41)*length*u,(y+length)*h)
      }
      c.strokeStyle='#c2e7ff46';c.stroke();c.restore()
      return
    }
    const falling=fx==='snow'||fx==='petal'
    const stampImg=fx==='petal'?petal():fx==='sea'?bubble():fx==='gem'?spark():
      fx==='fire'?halo('#ff7424'):fx==='wild'?halo('#bcff49'):null
    for(let i=1;i<=n;i++){
      const depth=.27+.73*fract(i*.34165)
      const s=t*(.45+depth)
      const birth=fract(i*.77191)
      const side=i%2?1:-1
      let x=fract(i*.618034+.024*sin(s*1.93+i*7))
      let y=fract(birth+(falling?1:-1)*(s*.149+g.d*.0009*depth))
      if(fx==='wild'||fx==='gem'){
        x+=.036*sin(t+birth*5);y=fract(birth+s*.013+.05*sin(s+i))
      }
      if(fx==='dust'){
        x=fract(x+s*.24+g.d*.001); y=.49+birth*.49+sin(t+i)*.016
      }
      if(fx==='fire')x=fract(x+t*.034)
      // Keep the vanishing point and the vehicles clear at every road speed.
      const safe=clamp((Math.abs(x-.5)-.075)*6)
      const fade=y>.31?safe:1
      if(fade<.05)continue
      const X=w*x,Y=y*h
      c.globalAlpha=fade*(.42+.48*depth)
      if(fx==='snow'){
        c.fillStyle='#fcffff'
        const a=max(1,.0054*depth*u)
        c.fillRect(X,Y,a,a*(1+v*.45))
      }else if(fx==='petal'){
        c.save();c.translate(X,Y);c.rotate(s*1.9+i)
        const a=depth*u*.025
        c.drawImage(stampImg,-a*.5,-a*.3,a,a*(.36+.43*Math.abs(cos(s*3))))
        c.restore()
      }else if(fx==='dust'){
        c.fillStyle='#ffe5af9d'
        c.fillRect(X,Y,u*depth*(.006+v*.02),max(1,u*.003*depth))
      }else if(fx==='fire'){
        stamp(c,stampImg,X,Y,u*depth*.029)
        line(c,[X,Y,X-side*2,Y+depth*u*.009],'#ffad53',u*.003*depth+.54)
      }else if(fx==='sea'){
        stamp(c,stampImg,X,Y,u*depth*.023)
      }else{
        const a=.51+.49*sin(s*3+i)
        stamp(c,stampImg,X,Y,u*depth*.033*a+.1)
      }
    }
    c.restore()
  }
  return {sky,front}
})();
