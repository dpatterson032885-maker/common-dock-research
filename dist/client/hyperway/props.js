// HYPERWAY • roadside sprites. All coordinates are measured up from the tyre line.
// Each silhouette is rasterized once. No random numbers come from the race simulation.
;(() => {
  'use strict'
  const cache = new Map(), art = Object.create(null), TAU = Math.PI * 2
  const ink = '#171636', { sin, cos, PI } = Math
  let c, seed
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function paint(f, s, w) {
    if (f) { c.fillStyle = f; c.fill() }
    if (s) { c.lineWidth = w; c.strokeStyle = s; c.stroke() }
  }
  function trace(a) {
    c.beginPath(); c.moveTo(a[0], a[1])
    for (let j = 2; j < a.length; j += 2) c.lineTo(a[j], a[j + 1])
  }
  function poly(a, f, s, w = 1) {
    trace(a); c.closePath(); paint(f,s,w)
  }
  function line(a, s, w = 1) { trace(a); paint(null,s,w) }
  function box(x,y,w,h,f) { c.fillStyle=f; c.fillRect(x,y,w,h) }
  function oval(x,y,rx,ry,f,s,w=1,rot=0) {
    c.beginPath(); c.ellipse(x,y,rx,ry,rot,0,TAU); paint(f,s,w)
  }
  function place(x,y,k,r,draw) {
    c.save(); c.translate(x,y); c.rotate(r); c.scale(k,k); draw(); c.restore()
  }
  function grad(x,y,X,Y,...stops) {
    const g = c.createLinearGradient(x,y,X,Y)
    stops.forEach((col,i)=>g.addColorStop(i/(stops.length-1),col))
    return g
  }
  function glow(x,y,r,col) {
    const g = c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,col+'bb'); g.addColorStop(.47,col+'45'); g.addColorStop(1,col+'00')
    box(x-r,y-r,r*2,r*2,g)
  }
  function star(x,y,r,col='#fffefa') {
    poly([x,y+r,x+r*.18,y+r*.16,x+r*.78,y,x+r*.14,y-r*.13,x,y-r,x-r*.14,y-r*.13,x-r*.78,y,x-r*.14,y+r*.16],col)
  }
  function tuft(x,y,k,a='#103d45',b='#267642',d='#96d635') {
    place(x,y,k,0,()=>{
      for(let i=-4;i<=4;i++){
        const l=8+8*rand()-Math.abs(i)*1.25
        poly([i*1.5,0,i*4,l,i*2.1+2,l*.42,i*1.5+3,0],i%2===0?a:b)
        line([i*1.7+1,1,i*4,l],i%2===0?b:d,.85)
      }
    })
  }
  function leaf(x,y,size,angle,light,dark) {
    place(x,y,size,angle,()=>{
      poly([0,0,2,7,8,11,14,13,18,12,22,13,17,4,11,1,7,.5,4,2],dark,'#173a39',.75)
      poly([0,0,2,7,8,11,14,13,18,12,9,8,8,5,6,6],light)
      line([1,1,11,7,19,11],'#cfff8688',1)
    })
  }

  art.palm=[124,[161,169,161],v=>{
    const x=[-10,8,1][v], y=[122,130,125][v]
    function shaft(h) { return x*(h/y)**2 + [5,-6,1][v]*sin(h/y*PI) }
    for(let h=2;h<=y;h+=7) {
      const s=shaft(h), t=shaft(h+8), k=7.6-4*h/y
      poly([s-k,h-1,t-k-.5,h+9,t+k+.5,h+9,s+k,h-1],'#713c37','#342535',1.25)
      poly([s-k+1,h,t-k,h+8,t+k*.55,h+8,s,h+1],'#cf7948')
      line([s-k,h+1,s-k*.15,h+2],'#ffcc75',1.25)
      line([t-k+.5,h+8,t+k-1,h+7],'#8c5043',1)
    }
    function frond(dir,a,l,bend,i) {
      const dark=['#114a53','#154947','#146651'][i], mid=['#258762','#1fa856','#6dbb39'][i]
      const hi=['#6cc656','#87ec53','#d5f351'][i]
      place(x,y,.9+rand()*.08,dir*a,()=>{
        c.scale(dir,1)
        const pt=t=>[t*l,bend*(1-(2*t-1)**2)]
        const body=[0,0]
        for(let j=1;j<=10;j++)body.push(...pt(j*.1))
        for(let j=10;j>0;j--){
          const [u,z]=pt(j*.1), b=sin(j*.285)*8.8
          body.push(u+4,z-b-1.5,u-1,z-b*.57,u-1.5,z-b*.75,u-4,z-b*.45)
        }
        poly(body,dark,'#123840',1.3)
        for(let j=1;j<10;j++){
          const [u,z]=pt(j*.1), [m,n]=pt((j+1)*.1)
          poly([u-3,z-1,m,n,m+2,n-6-rand()*6,u+1,z-3],mid)
        }
        for(let j=1;j<9;j++){
          const [u,z]=pt(j*.1)
          poly([u-3,z-1,u+1,z+2,u+5,z+1,u+3,z-1],hi)
        }
      })
    }
    for(const d of [1,-1]){
      frond(d,.85+rand()*.3,41,6,0)
      frond(d,.22+rand()*.3,49,9,2)
      frond(d,-.19,51,12,1)
      frond(d,-.53-rand()*.31,41,11,d===-1?2:0)
      frond(d,-1.18,32,7,1)
    }
    for(const [a,b] of [[-5,-2],[4,-3],[1,-7]]) {
      oval(x+a,y+b,4,5,'#914944','#3b242b',1.4)
      oval(x+a-1,y+b+1.6,2,2,'#ffb55c')
    }
    tuft(-9,1,.89); tuft(8,1,.67)
  }]

  function fir(v,snow) {
    const [d,m,l,h]=snow?['#1b2958','#31528f','#75a7da','#a5e3ff']:
      [['#0b2940','#0d5448','#139d61','#95ce49'],['#102844','#105364','#1b957c','#73e07e'],['#192840','#265c45','#528e43','#b4d85a']][v]
    box(-6,1,12,49,'#2a2030');box(-4,2,5,36,'#9c5d45')
    const levels=[5,7,6][v]
    for(let i=0;i<levels;i++) {
      const y=17+i*(102/(levels-1)), a=(40-29*i/(levels-1))*(.91+.16*rand()), top=Math.min(y+68-i*4,158)
      let bottom=[]
      for(let j=0;j<=12;j++) {
        const u=j/6-1
        bottom.push(a*u,y+Math.abs(u)*5+(j%2===1?5+rand()*6:0)+rand()*4)
      }
      poly([0,top,...bottom],d,'#0f2436',2)
      poly([0,top-3,-a,y+6,-a*.65,y+18,-a*.67,y+11,-a*.4,y+19,-a*.35,y+11,-a*.14,y+17,a*.14,y+10,a*.17,y+20,a*.6,y+14,a*.5,y+22,a*.94,y+11],m)
      for (let j=-3;j<=3;j++) {
        const u=j/4, k=y+14+Math.abs(u)*8+rand()*4
        poly([u*a*.35,top-6,(u-.24)*a,k-9,u*a,k,(u+.04)*a,k-8,(u+.21)*a,k-3],j<=1?l:m)
        poly([(u-.1)*a*.25,top-6,(u-.21)*a,k-6,(u-.06)*a,k+1,(u+.13)*a,k-2],j<=-1?h:l)
      }
      if(snow){
        let snowline=[]
        for(let j=0;j<=10;j++) snowline.push((j/5-1)*a*.93,y+10+rand()*5+(j%2===0?0:6))
        poly([0,top,...snowline],'#cbe9ff')
        poly([0,top,-a*.87,y+12,-a*.55,y+22,-a*.53,y+17,-a*.24,y+25,0,y+18,-a*.1,y+32,a*.3,y+23],'#ffffff')
      }
    }
    if(snow){
      oval(0,4,16,3.6,'#85a9dc');oval(-3,5,12,3,'#efffff')
    }else tuft(-7,1,.64)
  }
  art.pine=[92,161,v=>fir(v,false)]
  art.snowpine=[92,161,v=>fir(v,true)]

  art.cactus=[90,[140,135,130],v=>{
    const lime=['#a4ec53','#c4ed5d','#bff774'][v],green=['#469452','#43965d','#149779'][v]
    function stem(a,k){
      const stroke=(ox,w,col)=>line(a.map((n,i)=>i%2?n:n+ox),col,w*k)
      stroke(0,21,'#313041');stroke(0,18,'#16564a');stroke(-2*k,14,green);stroke(-5*k,5,lime)
      stroke(0,2,'#83c857');stroke(4*k,1,'#5bad52')
      const end= a.length-1
      for(let y=a[end-2]+6;y<a[end]-1;y+=9) {
        const x=a[end-1]
        line([x-8*k,y-1,x-12*k,y+2],'#333244',1.4)
        line([x+7*k,y+3,x+10*k,y+5],'#302b3b',1.4)
        box(x+1,y,2*k,2*k,'#fef29b')
      }
    }
    const r=41+v*12,l=65-v*12
    stem([0,l,-24,l,-32,l+9,-32,87+v*6],.82)
    stem([1,r,20,r,31,r+9,31,79+v*9],.78)
    stem([0,11,0,120-v*5],1.05)
    for(let i=0;i<2;i++){
      const x=i===0?0:(v===1?31:-32),y=i===0?128-v*5:(v===1?93:94+v*6)
      for(let j=-1;j<=1;j++)oval(x+4*j,y+3,3,6,'#ef4556','#783247',1,-j*.58)
      oval(x,y+1,3.5,3,'#ffcb41')
    }
    tuft(-8,1,.93,'#74482f','#bd6f32','#ffd965')
    tuft(8,1,.85,'#613f35','#b87f42','#ffe772')
  }]

  function crag(x,y,k,heat,pal) {
    const [d,m,l,h]=pal||['#32263e','#975248','#e98345','#ffcb73']
    place(x,y,k,0,()=>{
      poly([-28,1,-27,9,-14,22,2,27,23,18,28,1],d,ink,1.4)
      poly([-27,2,-25,10,-14,22,2,26,11,16,3,4],m)
      poly([-27,9,-13,22,1,26,8,18,-13,15,-17,7],l)
      poly([3,4,12,16,22,17,19,10],m)
      line([-23,12,-14,22,1,26],h,2)
      line([-20,4,-13,13,-10,14,-6,8],d,1.4)
      if(heat)line([2,25,-4,17,4,14,-3,8,0,1],'#ff764f',2)
    })
  }
  art.rock=[118,60,v=>{
    const pal=[['#35273c','#62506b','#92788a','#f5c7a1'],['#142541','#39516c','#6989a5','#cee4eb'],['#302530','#805249','#b66c4b','#ffbb61']][v]
    crag(0,3,1.99,false,pal);crag(20,1,.9,false,pal);crag(-33,1,.76,false,pal)
    tuft(-26,1,.91)
  }]
  art.mesa=[135,[161,151,142],v=>{
    function spire(x,y,k,w){
      place(x,y,k,0,()=>{
        c.scale(w,1)
        const out=[-43,1,-38,14,-25,30,-20,57,-16,61,-16,98,-22,100,-19,111,-10,114,20,113,22,101,18,94,22,68,25,36,34,21,46,1]
        poly(out,'#682e4a','#54233d',2)
        trace(out);c.clip()
        poly([-43,0,-25,120,12,120,8,99,11,60,6,32,14,11,12,1],'#c94f31')
        poly([-43,0,-21,119,-6,119,-10,68,-6,67,-9,39,0,35,-8,24,-14,7],'#ff8833')
        for(let j=0;j<13;j++){
          const h=j*9+rand()*5
          poly([-44,h+7,42,h,40,h-1,-42,h+rand()*6],j%3===0?'#ffbb53b0':'#4f204b90')
        }
        box(-26,104,48,12,'#fc993e')
        poly([-22,114,19,114,8,109,-20,108],'#ffe67c')
        for(let j=0;j<8;j++) {
          const ax=rand()*39-21,ay=rand()*64+35
          poly([ax,ay,ax+3,ay-9,ax+1,ay-39],j%3?'#7a2c3788':'#ffcd7866')
        }
      })
    }
    spire(31,1,.73+v*.16,.68); spire(-18,1,1.36-v*.08,.72)
    crag(-37,1,.98);crag(23,1,1.23);crag(-5,1,.69)
  }]

  art.crystal=[133,162,v=>{
    const [a,b,d,e,h]=[
      ['#462acf','#0074eb','#05f3ff','#a7ffff','#b9faff'],
      ['#4221aa','#8e34ff','#f058ff','#ffbff6','#ff72ef'],
      ['#1827a1','#006adb','#19ffd5','#affffc','#57ffff']
    ][v]
    glow(0,72,66,d)
    function prism(x,y,k,r){
      place(x,y,k,r,()=>{
        const q=[-14,0,-19,108,3,146,21,107,14,0]
        poly(q,grad(0,0,0,137,a,b,d),h,1.4)
        poly([-14,0,-19,108,-4,90,-1,8],grad(-11,6,-10,109,b,d,e))
        poly([-19,108,3,146,-4,90],'#ffffff')
        poly([-4,90,3,146,21,107],d)
        poly([-4,90,21,107,5,80,0,24],a+'99')
        poly([-16,59,18,89,18,72,-15,12],h+'72')
        poly([-14,45,-15,27,-10,76,-16,95],e)
        line([-4,90,0,8],e,1.7);line([3,146,21,107,14,1],d,1.5)
        for(let i=0;i<6;i++)box(rand()*22-12,12+rand()*90,1.4,1.4,'#ffffff')
        star(-17,106,7);star(10,73,4)
      })
    }
    prism(-7,4,.67,-.48); prism(-2,5,1,[.07,-.12,.14][v]);prism(-8,1,.61,.54)
    prism(8,2,.42,-.77);prism(-1,1,.38,.09)
    glow(1,21,38,b);star(2,36,7)
  }]

  art.sakura=[179,151,v=>{
    const [shadow,mid,high,light]=[
      ['#823263','#ea5b98','#ff9ebe','#fff2ed'],
      ['#8e3876','#e04dab','#ff8ce6','#fff1ff'],
      ['#aa4159','#ff697f','#ffaba7','#fff3d0']
    ][v]
    function branch(a,k) {
      line(a,'#221a38',k+2);line(a,'#5c3248',k)
      line(a.map((z,i)=>z+(i%2?1:-1)),'#b75753',k*.26)
    }
    function crown(x,y,k){
      place(x,y,k,0,()=>{
        oval(0,1,23,14,shadow)
        for(let j=0;j<16;j++){
          const a=j*TAU/16, dx=cos(a)*20,dy=sin(a)*12
          oval(dx,dy,6+rand()*4,6+rand()*3,shadow)
          oval(dx-1,dy+4,6+rand()*5,5+rand()*3,mid)
        }
        oval(-3,5,22,12,high)
        for(let j=0;j<60;j++){
          const a=rand()*TAU, r=Math.sqrt(rand()),dx=cos(a)*25*r,dy=sin(a)*16*r
          const br=dy-dx*.22+rand()*7
          const f=br>14?light:br>1?high:br>-6?mid:shadow
          box(dx-3,dy,5,3,f);box(dx-2,dy-2,3,7,f)
        }
      })
    }
    crown(-36,82,.92); crown(24,83,1.24)
    poly([-20,1,-10,15,-15,34,-10,50,0,56,13,49,5,30,7,14,22,1],'#382137',ink,2)
    branch([-3,9,-7,32,8,61,4,87,15,109],10)
    branch([-4,35,-21,55,-27,79,-49,96],7)
    branch([-19,57,-41,63,-52,70,-65,78],4)
    branch([7,57,37,70,45,86,61,95],6)
    branch([34,69,58,73,64,81],3)
    branch([4,72,-13,89,-21,108],5)
    for(let [x,y,k] of [[37,103,1.23],[-18,109,1.2],[5,122,1.06],[-57,78,.9],[59,86,.82],[-42,94,1.1],[14,91,.76]]){
      crown(x,y+rand()*8-4,k)
    }
    for(let j=0;j<27;j++) {
      const x=rand()*151-75
      oval(x,rand()*62+5,2,1,j%2?light:high,null,0,rand()*PI)
    }
    tuft(-16,1,.63);tuft(13,1,.77)
  }]
  art.building=[108,212,v=>{
    const [neon,accent,lit]=[
      ['#ff2689','#44faff','#772df6'],['#00ffed','#ffe63b','#097ec9'],['#c659ff','#ff5f61','#284fd4']
    ][v]
    function tower(x,y,w,h,antenna){
      const top=y+h, l=x-w/2, r=l+w,d=l+w*.64
      if(antenna){
        box(x-1,top-1,2,22,'#292246')
        box(x-5,top-1,10,9,'#182548')
        box(x+4,top-2,2,15,lit)
        glow(x,top+21,9,accent);star(x,top+21,4)
        box(l+4,top-3,w*.64,8,'#282654')
      }
      box(l,y,w,h,grad(l,y,l,top,'#100d27','#332058','#1e204f'))
      box(d,y,r-d,h,'#101433')
      for(let Y=y+6;Y<top-6;Y+=6){
        const bright=rand()>.81
        box(l,Y,w,1,'#100e2d')
        for(let X=l+3;X<r-5;X+=6)if(rand()>.33||bright){
          box(X,Y,4.4,3.1,rand()>.84?accent:bright?neon:X<d?lit:'#294485')
        }
      }
      box(l,y,1.5,h,accent);box(d,y,2.5,h,lit)
      box(l,top-5,w,2,neon);box(l,top-10,w,1,neon)
      box(l,y+1,w,15,'#170e32')
      for(let a=l+4;a<r-6;a+=10)box(a,y+1,6,10,lit)
      box(l,y+14,w,2,accent)
    }
    tower(-24,1,54,[158,106,184][v],true)
    tower(26,1,49,[119,181,146][v],v===1)
    tower(-2,1,54,[180,161,98][v],v===0)
    const b=35+21*v
    box(-25,b,28,57,ink)
    c.lineWidth=2;c.strokeStyle=neon;c.strokeRect(-24,b,27,57)
    for(let j=0;j<3;j++){
      const y=b+14+j*13
      line([-18,y,-10,y+6,-3,y],neon,5)
      line([-18,y,-10,y+6,-3,y],'#ffedff',1.2)
    }
    glow(-11,b+27,28,neon)
    glow(21,25,24,accent)
  }]

  art.lamp=[82,175,v=>{
    const a=['#00e9ff','#ff168a','#9346ff'][v]
    poly([-7,1,-4,112,-2,125,-24,151,-20,157,20,157,24,151,3,126,7,1],'#1f1d43','#10162d',2)
    box(-1,1,4,127,'#374a74')
    line([-4,1,-2,121,-4,129],a,1.6)
    line([-20,151,0,129,20,151],a,4)
    line([-20,151,0,129,20,151],'#f5ffff',1.5)
    box(-26,151,52,4,a);box(-24,152,48,2,'#ffffff')
    box(-8,1,16,27,'#192138');box(-9,22,18,2,a)
    for(let i=0;i<4;i++)box(-5,i*4+3,10,2,i===0?a:'#6e82ad')
    glow(0,139,39,a);glow(-18,152,18,a);glow(18,152,18,a)
    star(-20,154,6);star(19,154,5)
  }]

  art.alien=[142,133,v=>{
    const [d,f,h]=[['#018a80','#4bff7b','#ecff8c'],['#177cc4','#41fff0','#d4fff8'],['#892cc5','#fc70ee','#ffee88']][v]
    glow(0,73,65,f)
    for(let s of [-1,1]) {
      line([s*9,22,s*15,6,s*24,7],ink,11)
      line([s*9,22,s*15,6,s*24,7],f,7)
    }
    let arm=(s,slant)=>{
      place(s*16,37,1,slant,()=>{
        c.scale(s,1)
        line([0,0,24,1,31,18],ink,9)
        line([0,0,24,1,31,18],f,6)
        oval(31,18,6,6,d,ink)
        for(let j=-1;j<=1;j++){
          line([31,18,31+7*j,30-3*Math.abs(j)],ink,5)
          line([31,18,31+7*j,30-3*Math.abs(j)],f,3)
          oval(31+7*j,30-3*Math.abs(j),2.6,2.6,h)
        }
      })
    }
    arm(-1,v===0?.75:.1);arm(1,v===1?-.71:.06)
    oval(0,33,20,23,'#482caf',ink,3)
    oval(-3,33,15,17,'#886ef9')
    oval(0,33,7,7,ink)
    star(0,33,6,h)
    line([-16,46,0,42,16,46],f,4)
    place(0,79,1,[.09,-.10,0][v],()=>{
      for(let s of [-1,1]){
        line([s*15,25,s*25,43],ink,5)
        line([s*15,25,s*25,43],f,2)
        oval(s*25,43,5,5,f,ink,1.7)
        oval(s*25-1,45,2.3,2.3,h)
      }
      c.beginPath();c.moveTo(0,-31)
      c.bezierCurveTo(-17,-31,-41,-6,-41,13)
      c.bezierCurveTo(-41,47,41,47,41,13)
      c.bezierCurveTo(41,-6,17,-31,0,-31)
      paint(grad(-16,29,17,-22,h,f,f,d),ink,3)
      oval(-13,24,12,4,'#ffffffbc',null,0,.25)
      for(let s of [-1,1]){
        oval(18*s,0,16,9,ink,null,0,s*.68)
        oval(18*s-4,4,4.1,3.6,'#ffffff')
        oval(18*s+4,0,2.1,2.1,f)
      }
      line([-6,-15,-2,-18,2,-18,6,-15],ink,2)
    })
    for(const [x,y] of [[-45,101],[49,87],[-39,28]])star(x,y,6,h)
  }]

  art.shroom=[146,142,v=>{
    const lights=['#ff5095','#37fffd','#b5ff4f']
    function mushroom(x,y,k,r,id){
      const light=lights[id], cap=['#d40062','#0874f3','#05a876'][id]
      place(x,y,k,r,()=>{
        poly([-20,1,-10,24,-12,68,9,72,9,27,15,12,20,1],grad(-12,15,12,12,'#a298ec','#fffddf','#6656dd','#3f189e'),ink,2)
        poly([-10,50,11,61,18,44,3,39,-15,46],'#786ffa')
        line([-15,46,3,39,18,44],light,2)
        oval(0,68,50,13,cap,ink,1.5)
        for(let j=-45;j<=46;j+=7)line([j,62+(j*j)/550,j*.14,71],light,2.5)
        c.beginPath();c.moveTo(-52,65)
        c.bezierCurveTo(-43,105,-25,131,0,131)
        c.bezierCurveTo(29,131,43,104,52,65)
        c.bezierCurveTo(31,73,-29,74,-52,65)
        paint(grad(-10,133,15,68,light,cap,'#311166'),ink,2)
        for (const [u,z,q] of [[-25,101,7],[-8,119,5],[1,91,9],[23,104,6],[33,85,4],[-37,81,5]]){
          oval(u,z,q*.92,q,light);oval(u,z+1,q*.66,q*.7,'#fffce7')
        }
        line([-51,65,-29,70,-2,72,29,70,51,65],light,4.2)
        line([-50,65,-29,70,-2,72,29,70,50,65],'#ffeefe',1.4)
        glow(0,73,44,light);glow(-35,69,22,light);glow(35,69,22,light)
        star(-29,111,6)
      })
    }
    mushroom(-2,6,1,v===1?.1:-.07,v)
    mushroom(-38,3,.48,.23,(v+1)%3)
    mushroom(33,3,.52,-.23,(v+2)%3)
    tuft(-12,1,1,ink,'#236795',lights[v])
    tuft(19,1,.71,ink,'#236795',lights[(v+2)%3])
  }]

  art.lava=[146,137,v=>{
    const f=['#ff530e','#ff156a','#ff380a'][v]
    glow(0,70,67,f)
    for (let j=0;j<13;j++){
      const x=rand()*88-44,y=rand()*(58-Math.abs(x)*.65)+68
      poly([x,y,x+6,y+8,x+3,y-3],j%2===0?'#ffcb27':f)
    }
    for(let j=-2;j<=2;j++){
      const x=j*11,y= j===0 ? 129:70+rand()*45
      poly([x-11,51,x-3,y*.78,x-12,y,x+6,y*.84,x+15,51],f)
      poly([x-5,51,x-4,y*.86,x+8,51],'#ffce32')
    }
    poly([-68,1,-48,20,-37,52,-30,61,30,61,42,38,68,1],'#231132',ink,2)
    oval(0,60,31,8,'#761429','#371534',2)
    oval(0,60,29,6,'#ffe34f','#ff6012',3)
    for(let j=-2;j<=2;j++){
      const x=j*12
      const path=[x,58,x*1.21,43,x*1.42+rand()*8,31,x*1.43-4,23,x*2,9]
      line(path,'#b53229',10);line(path,f,6);line(path,'#ffcc35',2)
    }
    const palette=['#171327','#342043','#78324a','#ff6838']
    crag(-40,1,1,true,palette);crag(32,1,1.2,true,palette);crag(-4,1,.73,true,palette)
    glow(0,60,46,f)
  }]

  art.ruin=[86,[152,152,130],v=>{
    const shade='#655471', sun='#fff8ce', amber='#d6bc9c'
    const col=grad(-20,6,20,6,'#f7dda9',sun,amber,'#937987',shade)
    const steps=(y,w,k)=>{
      box(-w,y,w*2,k,ink);box(1-w,y+2,w*2-2,k-2,col)
      box(-w,y+k-1,2*w-2,2,sun)
    }
    steps(2,34,8);steps(10,29,7);steps(16,26,6)
    const t=v===2?104:135
    box(-21,22,42,t-22,col)
    for(let x=-18;x<=14;x+=7){
      box(x,22,4,t-25,'#58385065');box(x+4,22,1,t-24,'#fff1bfc0')
    }
    line([-21,22,-21,t],sun,2);line([21,22,21,t],shade,2)
    if(v===2){
      poly([-21,t-5,-21,t+17,-13,t+22,-8,t+10,0,t+17,8,t+4,21,t+10,21,t-5],col)
      line([-20,t+16,-13,t+22,-8,t+10,0,t+17,8,t+4,21,t+10],sun,2)
    }else{
      steps(t-7,23,6);steps(t-2,27,9);steps(t+6,33,7)
      for(let j of [-1,1]){
        oval(24*j,t,7,7,amber,shade,1.3)
        oval(24*j,t,4,4,shade,sun,1);oval(24*j,t,1.7,1.7,amber)
      }
    }
    line([-19,75,-9,69,-13,60,5,51,-2,37],shade,1.8)
    line([21,110,10,96,13,89],shade,2)
    for(let i=0;i<9;i++){
      let x=15-4*i, y=t+1-i*7
      leaf(x,y,.62+.19*rand(),i%2?3.61:-.6,'#98b74a','#2e6548')
    }
    crag(-23,1,.57,false,[shade,'#b39181',amber,sun]);tuft(15,1,1.17);tuft(-13,1,.61)
  }]
  art.coral=[139,139,v=>{
    function fan(x,y,k,tilt,num){
      const [d,b,h]=[['#94116d','#ff4d89','#ffdc96'],['#2936cb','#15d6ff','#89ffe1'],['#a3229c','#da5fff','#fee7ff']][num]
      place(x,y,k,tilt,()=>{
        function twig(points,width){
          line(points,d,width+3);line(points,b,width)
          line(points.map((a,j)=>a+(j%2?.5:-.18*width)),h,width*.28)
          const u=points.at(-2),w=points.at(-1)
          oval(u,w,width*.6,width*.59,h)
          glow(u,w,width,h)
        }
        twig([0,9,7,44,2,74,-3,96,1,123],16)
        twig([7,52,-24,62,-34,81,-31,111],10)
        twig([-34,82,-48,88,-54,103],7)
        twig([2,80,23,94,24,117],9)
        twig([23,96,38,101,44,115],5)
        twig([3,31,32,43,48,65,49,84],11)
        twig([27,43,26,70,34,80],7)
        twig([-1,99,-14,108,-15,118],6)
        twig([5,26,-26,31,-45,52],9)
        twig([-45,52,-51,64],6)
      })
    }
    fan(0,4,.97,v*.07-.1,v);fan(-25,4,.52,.2,(v+1)%3);fan(22,4,.45,-.38,(v+2)%3)
    crag(-2,1,1.12,false,['#211d42','#2a3d77','#4c559a','#ac8ddd'])
    tuft(17,2,1.3,'#0f2d58','#097489','#25ffc1');tuft(-29,1,1.5,'#182352','#067c99','#3affdd')
    for(let j=0;j<8;j++){
      const x=rand()*122-61,y=rand()*85+52,a=rand()*3+1
      oval(x,y,a,a,'#9dfff95a','#b9fff3',.8)
      oval(x-a*.25,y+a*.35,.8,.8,'#ffffff')
    }
  }]

  art.windmill=[170,[218,203,213],v=>{
    poly([-9,1,-4,128,3,128,9,1],grad(-6,0,7,0,'#d5eaff','#ffffff','#a9bdd5','#476487'),'#4c7793',1.2)
    box(-7,14,13,4,'#ec5940')
    box(-7,18,13,2,'#f0a948')
    for(let j=0;j<3;j++){
      const a=j*TAU/3+[0,.62,-.33][v]
      place(0,131,1,a,()=>{
        poly([-2,3,-6,17,-2,82,1,83,3,18,2,3],grad(-3,10,3,10,'#a8c9df','#ffffff','#ffffff'),'#5f85aa',1.2)
        poly([-6,17,-2,82,-1,40,0,18,-2,3],'#b2cedf')
        poly([-3,66,1.55,67,1.35,73,-2.4,73],'#e95034')
        poly([-2,78,1,79,1,83,-2,82],'#ff7f53')
      })
    }
    oval(0,131,8,8,'#8ba7ce','#59749c',1.6);oval(-1,133,6.5,5.5,'#ffffff')
    oval(0,132,3,3,'#e55840')
    tuft(3,1,1.2);tuft(-12,1,.55)
  }]

  art.rocket=[101,210,v=>{
    const body=grad(-16,0,16,0,'#aac8df','#ffffff','#dbf6ff','#92a2c5','#46456d')
    const stripe=['#f64239','#f9ac23','#27c1db'][v]
    for (let j of [-1,1]) {
      place(26*j,10,.73,0,()=>{
        poly([-11,0,-11,80,-8,108,0,130,8,108,11,80,11,0],body,ink,2)
        box(-10,24,20,8,stripe)
        box(-11,2,22,13,'#444064')
        poly([-11,82,0,130,11,82],stripe)
        box(-11,79,22,5,ink)
        box(-5,30,3,65,'#ffffffb3')
      })
    }
    poly([-15,23,-16,89,-18,146,-14,171,0,202,14,171,18,146,16,89,15,23],body,ink,2)
    poly([-17,148,-8,184,0,202,10,181,17,148],stripe,ink,1.5)
    poly([0,202,10,181,17,148,5,148],'#4a153e6b')
    line([-11,156,-5,180],'#ffe6bb',3.5)
    for(let y of [28,42,90,144])box(-16,y,32,4,ink)
    box(-16,35,32,7,stripe);box(-16,84,32,6,stripe)
    oval(0,121,11,11,ink,stripe,2)
    oval(0,121,7,7,grad(-4,127,3,115,'#99ffff','#1a90cd','#20215c'))
    star(-4,125,4)
    for(let j of [-1,1]){
      poly([12*j,59,43*j,31,47*j,11,13*j,20],stripe,ink,2)
      line([16*j,53,40*j,31],'#fffbea',1.4)
    }
    poly([-12,24,12,24,18,8,-18,8],'#514066',ink,2)
    box(-46,1,92,10,ink);box(-46,8,92,3,'#6f84a2')
    for(let i=-41;i<41;i+=10)poly([i,2,i+5,2,i+8,7,i+3,7],'#fbb73c')
  }]

  art.sunflower=[162,137,v=>{
    function bloom(x,y,k,r){
      place(x,y,k,r,()=>{
        line([0,4,-2,32,1,69,0,103],'#225036',8)
        line([-1,4,-3,32,0,69,-1,103],'#9abc32',3)
        leaf(1,24,1.28,.08,'#abcf37','#477a2d')
        leaf(-1,42,1.29,2.13,'#84c634','#2d733d')
        leaf(0,60,1.06,-.39,'#96dc42','#39794b')
        for(let j=0;j<22;j++){
          const a=j*TAU/22
          oval(cos(a)*20,102+sin(a)*20,12+rand()*3,5,j%2?'#ffdc1d':'#ffa511',j%2?'#ff9a08':'#ae5716',.8,a)
          line([cos(a)*15,102+sin(a)*15,cos(a)*28,102+sin(a)*28],j%2?'#fff67c':'#ffe014',1.6)
        }
        oval(0,102,18,18,'#883825','#f78113',3)
        oval(0,102,12,12,'#532230')
        for(let j=0;j<38;j++){
          let theta=j*2.399963
          const u=Math.sqrt(j)*2.6
          oval(u*cos(theta),102+u*sin(theta),1.4,1.4,j%3?'#ef8911':'#d56311')
        }
      })
    }
    bloom(2,2,.96,.03+v*.03)
    bloom(30,2,.84,-.23+v*.04)
    bloom(-34,2,.65+v*.08,.18)
    bloom(10,1,.51,-.14)
    for(let j=-2;j<=2;j++)tuft(j*18,1,1.1+rand())
  }]

  art.bamboo=[162,187,v=>{
    for(const [x,k,r] of [[-21,.81,.12],[24,.91,-.11],[14,.82,-.04],[0,1,v*.033-.02],[-18,.93,-.02]]){
      place(x,1,k,r,()=>{
        for(let j=0;j<7;j++){
          const y=j*22+1
          poly([-5,y,-4,y+10,-5,y+22,6,y+22,5,y+10,6,y],grad(-5,y,6,y,'#89d65a','#c9e94e','#459c52','#1e694c'),'#0f403d',1)
          box(-6,y+19.5,13,2,'#245344')
          box(-5.5,y+21,12.5,1.2,'#c6f478')
          if(j<2||j===3||rand()<.31)continue
          place(0,y+20,.90+rand()*.15,.02,()=>{
            if(rand()<.5)c.scale(-1,1)
            line([0,0,14,12,29,16],'#1c6644',2)
            for(let i=0;i<7;i++){
              const u=5+i*3, a=i%2? .99:-.47
              place(u,u*.58,1,a,()=>{
                poly([0,0,6,4,13,3,19,0,24,-6,12,-3,6,-3],i%2?'#6fbd43':'#148455','#174f45',.5)
                line([0,0,10,1,20,-3],'#94d453',1)
              })
            }
          })
        }
      })
    }
    tuft(-19,1,1.33);tuft(7,1,1.92);tuft(32,1,1.06)
  }]
  // End of drawings.
  function get(name,variant=0) {
    const v=Math.abs(variant|0)%3, key=name+v
    let canvas=cache.get(key)
    if(canvas)return canvas
    const [w,height,draw]=art[name]||art.rock
    const h=Array.isArray(height)?height[v]:height
    canvas=document.createElement('canvas')
    canvas.width=w*2; canvas.height=h*2
    c=canvas.getContext('2d')
    c.translate(w,h*2); c.scale(2,-2)
    c.lineCap='round'; c.lineJoin='round'
    seed=80173543+v*199593
    draw(v)
    c=null
    cache.set(key,canvas)
    return canvas
  }
  window.Props={get}
})();
