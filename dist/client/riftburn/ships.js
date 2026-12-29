'use strict';
// Riftburn shipyard. Armor plates and articulated parts are painted once,
// then reassembled at their joints with independent motion during flight.
const Forge=(()=>{
 const pi=Math.PI,tau=pi*2,{sin,cos}=Math,ink='#080b21',ice='#eaffff',hot='#ff6845',cyan='#1affff';
 const palette=s=>s.split(' ').map(x=>'#'+x);
 const steel=palette('0c1026 1a2443 364566 667c9b b7d5e9');
 const black=palette('07091a 0e142c 232745 354369 7b9abc');
 const white=palette('193355 5b79a2 a2bfe1 ecfaff ffffff');
 const blue=palette('091449 122e84 165bc8 359dfb 7ce7ff');
 const orange=palette('61211c ad3615 ff6119 ff9833 fff098');
 const gold=palette('492035 9d401e d47b19 ffbc36 fff896');
 const teal=palette('03283c 005168 009d9c 3de4c6 cdffdc');
 const red=palette('380c2a 791532 c51e36 ff4846 ffba72');
 const purple=palette('240e4f 49209d 8d38d8 d272ff ffd6ff');
 const pearl=palette('20265d 434895 8a93d4 c6e5ff ffffff');
 const green=palette('092e3c 08605d 37b657 9df357 efffba');
 const mag=palette('440e50 8a1e77 cc2a9b ff5bbc ffdced');
 const cache=new Map();let c;
 function part(key,x,y,w,h,fn,scale=1.5){
  let canvas=cache.get(key)
  if(canvas){c.drawImage(canvas,x,y,w,h);return}
  const dom=typeof document!=='undefined'&&typeof document.createElement==='function'
  if(!dom&&typeof OffscreenCanvas==='undefined'){fn();return}
  const outer=c;
  canvas=dom?document.createElement('canvas'):new OffscreenCanvas(w,h)
  if(!canvas?.getContext){fn();return}
  canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale)
  const layer=canvas.getContext('2d')
  if(!layer){fn();return}
  c=layer; c.scale(canvas.width/w,canvas.height/h); c.translate(-x,-y)
  c.lineJoin='round';c.lineCap='round';fn();c=outer;cache.set(key,canvas)
  c.drawImage(canvas,x,y,w,h)
 }
 function tr(x,y,a,fn,sx=1,sy=1){
  c.save();c.translate(x,y);if(a)c.rotate(a);if(sx!==1||sy!==1)c.scale(sx,sy);fn();c.restore()
 }
 function pair(fn){fn(1);tr(0,0,0,()=>fn(-1),1,-1)}
 function around(n,a,fn){for(let j=0;j<n;j++)tr(0,0,a+tau*j/n,()=>fn(j))}
 function paint(f,b,w){
  if(f){c.fillStyle=f;c.fill()}
  if(b&&w){c.strokeStyle=b;c.lineWidth=w;c.stroke()}
 }
 function poly(f,p,b=ink,w=2){
  c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();paint(f,b,w)
 }
 function line(f,w,...p){
  c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);paint(null,f,w)
 }
 function oval(x,y,r,h,f,b=ink,w=2){c.beginPath();c.ellipse(x,y,r,h,0,0,tau);paint(f,b,w)}
 function arc(x,y,r,a,d,f,w){c.beginPath();c.arc(x,y,r,a,d);paint(null,f,w)}
 function disk(x,y,r,f,b=ink,w=2){oval(x,y,r,r,f,b,w)}
 function rect(f,x,y,w,h){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function gradient(x1,y1,x2,y2,...colors){
  let g=c.createLinearGradient(x1,y1,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 function plate(p,m,y0,y1,w=2.2){
  poly(gradient(0,y0,0,y1,m[4],m[3],m[2],m[1],m[0]),p,ink,w)
 }
 function band(m,a,b){return gradient(0,a,0,b,m[1],m[2],m[4],m[3],m[2],m[1],m[0])}
 function halo(x,y,r,col,strength=.45){
  let g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(.45,col+'5c');g.addColorStop(1,col+'00')
  c.save();c.globalAlpha*=strength;c.globalCompositeOperation='lighter';rect(g,x-r,y-r,r*2,r*2);c.restore()
 }
 function hex(r,n=6,angle=0){
  let p=[];for(let j=0;j<n;j++)p.push(r*cos(angle+tau*j/n),r*sin(angle+tau*j/n));return p
 }
 function bolt(x,y,r,m=steel){
  disk(x,y,r,band(m,y-r,y+r),ink,r*.23);disk(x,y,r*.53,m[0],null);line(m[3],r*.18,x-r*.31,y+r*.31,x+r*.31,y-r*.31)
 }
 function socket(x,y,r,m=steel){
  tr(x,y,0,()=>{
   poly(band(m,-r,r),hex(r,10),ink,2.4)
   disk(0,0,r*.79,black[0],ink,1)
   around(6,0,()=>rect(m[3],r*.57,-.95,r*.18,1.9))
   disk(0,0,r*.47,band(m,-r*.48,r*.6),ink,1)
   disk(0,0,r*.19,ink)
  })
 }
 function lens(x,y,r,col){
  disk(x,y,1.15*r,ink,null)
  disk(x,y,r,gradient(x-r,y-r,x+r,y+r,ice,col,col,ink),null)
  disk(x-r*.14,y-r*.14,r*.6,ice,null)
  halo(x,y,2*r,col,.8)
 }
 function grill(x,y,n,w,col=steel){
  for(let i=0;i<n;i++){let a=x+i*4;line(col[3],2.6,a,y+1,a-w*.33,y+w+1);line(ink,2.1,a,y,a-w*.33,y+w)}
 }
 // Machined fins with a recessed illuminated runner.
 function blade(length,w,m,light){
  let a=length,b=w
  plate([-4,-.72*b,.22*a,-b,.54*a,-.78*b,a,0,.52*a,b,.14*a,b,-4,.56*b],m,-b,b)
  poly(m[1],[0,.24*b,.28*a,-.08*b,a,0,.58*a,.8*b,.22*a,.84*b],null)
  line(m[4],1.5,.11*a,-.49*b,.28*a,-.75*b,.54*a,-.6*b,a-4,0)
  poly(ink,[.12*a,0,.28*a,-.38*b,.68*a,0,.33*a,.41*b,.14*a,.41*b],null)
  line(light,1.7,.22*a,.09*b,.32*a,-.12*b,.56*a,0)
  line(m[0],1.5,.32*a,.4*b,.31*a,.98*b)
 }
 function wingJet(x,y,sz,t,col){
  tr(x,y,0,()=>{
   c.save();c.globalCompositeOperation='lighter'
   let l=sz*(4.6+.85*sin(t*67)+.5*sin(t*107))
   poly(gradient(0,0,-l,0,col,col+'95',col+'00'),[0,-sz,-l*1.6,-sz*.15,-l*1.6,.14*sz,0,sz],null)
   poly(gradient(0,0,-l,0,ice,col,col+'11'),[0,-sz*.78,-l*.42,-sz*.4,-l,0,-l*.4,.4*sz,0,.77*sz],null)
   poly(ice,[0,-sz*.57,-l*.54,0,0,sz*.57],null); c.restore()
  })
 }
 const gunColor={pulse:cyan,fan:'#ff9636',lance:'#c395ff',arc:'#56ff98'}
 function playerHull(level){
  pair(()=>{
   // Uppermost fins are slightly aft of the two ion intakes.
   plate([-11,5,-27,27,-42,30,-37,8,-27,3],blue,9,31,1.5)
   poly(orange[2],[-34,23,-28,22,-29,26,-40,28],ink,.6)
   plate([-23,5,-8,9,-8,18,-32,21,-37,19,-35,16],steel,8,21,1.3)
   poly('#6abaff',[-34,17,-24,14,-28,19,-34,20],null)
   plate([-32,6,-37,11,-43,11,-43,5,-38,4],black,5,11,1.1)
   rect(cyan,-43.5,6,1.8,4)
   plate([18,5,-10,21,-37,26,-31,18,-10,3],white,11,25,1.4)
   poly(blue[2],[-34,24,-30,19,3,8,-12,19],null)
   poly(orange[2],[-18,17,-12,15,-9,18,-15,20],null)
   line(ice,.8,-35,24,-31,19,-12,11)
   plate([-15,9,-22,14,-7,15,9,10,25,10,22,7,5,6],white,7,16,1.3)
   poly(blue[2],[2,10,-15,13,-6,9],null);rect(orange[2],10,8,5,2)
   rect(ink,18,7.4,6,1)
   if(level>1){
    plate([-16,15,6,14,14,16,12,18,-11,19,-19,17],blue,14,19,1.2)
    line(orange[2],1,-10,17,8,16)
    rect(steel[4],13,15,level>3?15:8,1.7)
   }
   plate([-38,1,-28,1,-16,4,-17,9,-37,8],steel,0,10,1.3)
   rect(cyan,-38,1,2,5)
   for(let a=-34;a<=-30;a+=2)line(steel[4],1,a,2,a-1,7)
  })
  poly(band(blue,-10,12),[-29,-8,-14,-11,14,-7,46,-2,50,0,41,3,15,8,-16,9,-29,6],ink,1.45)
  poly(band(white,-8,11),[-23,-6,-7,-9,20,-5,49,0,36,2,12,3,-12,6,-25,4],ink,1.1)
  poly(orange[2],[-27,-5,-17,-8,-6,-6,-11,4,-26,4],ink,.7)
  poly(blue[2],[-30,-1,-21,-4,-7,-3,-10,2,-27,3],ink,.6)
  poly(orange[2],[30,-3,47,0,27,1],null)
  // Faceted canopy
  oval(12,-1.8,13,4.9,gradient(10,-7,13,3,cyan,'#1ec8f4','#163f90','#061b48'),ink,1.3)
  line(ice,1.2,4,-4.5,12,-5.8,19,-4.5)
  line(blue[0],1,13,-6,16,-1,14,2.5)
  line(white[2],.7,1,1,9,3.7,23,1.8)
  grill(-6,5,3,1.9,blue)
  rect(ice,-31,-1,9,1.3)
 }
 function player(ctx,x,y,t,bank=0,gun='pulse',level=1,focus=false){
  c=ctx;c.save();c.translate(x,y);c.rotate(bank*.125);c.scale(1,1-.18*Math.abs(bank))
  const col=gunColor[gun]||cyan
  wingJet(-38,0,focus?4.5:6,t,cyan)
  pair(()=>wingJet(-43,8,focus?1.9:3,t+.4,cyan))
  part('p'+(level>3?4:level>1?2:1),-48,-34,102,68,()=>playerHull(level),2.5)
  pair(()=>{halo(23,8,6,col,.66);rect(col,22,7,3,2);if(level>1)halo(level>3?28:21,16,6,col,.7)})
  halo(-39,0,13,cyan,.68);halo(45,0,8+level*.7,col,.58)
  c.restore()
 }

 const eColors=[red,blue,steel,gold,teal,red,blue,orange,purple,pearl,green,teal,gold,white,mag,purple]
 const lights=['#ffe563','#14fbff','#ff8243','#ffec3a','#65fff5',hot,'#1dfbff','#ffaa43','#ff77fb','#49e5ff','#cfff39','#92ffc2','#ffe770','#ff516f','#ff68d8','#8b8aff']
 function barrel(x,y,L,m=steel,col=hot){
  tr(x,y,0,()=>{
   rect(ink,-L,-7,L+4,14)
   rect(band(m,-6,6),-L,-5,L,10)
   rect(m[0],-L,-2,L*.8,4);rect(col,-L,-1,L*.73,2)
   rect(ink,-L-3,-8,10,16);rect(band(m,-7,7),-L-1,-7,6,14)
   rect(col,-L-4,-4,3,8)
   for(let i=0;i<3;i++)line(ink,2,-4*i,-6,-4*i,6)
  })
 }
 function eyePod(x,y,r,m,l){
  tr(x,y,0,()=>{
   plate(hex(r,8,pi/8),m,-r,r,3)
   disk(0,0,r*.68,ink)
   lens(0,0,r*.43,l)
  })
 }
 function fighter(i){
  let m=eColors[i],l=lights[i]
  switch(i){
  case 0:
   pair(()=>{
    plate([-41,0,-24,13,27,36,15,18,25,8,13,0],m,2,35,4)
    poly(m[4],[-32,5,15,12,23,28,-3,11],null)
    plate([0,3,21,8,31,22,17,22,-12,11],steel,8,24,3)
    line(l,4,15,16,27,20)
   })
   poly(band(m,-13,15),[-46,0,5,-16,23,-8,35,0,21,10,2,12],ink,4)
   line(ice,3,-32,-3,2,-12,14,-9);eyePod(-2,0,15,black,l);break
  case 1:
   pair(()=>{
    plate([-11,2,14,24,42,36,31,12,7,2],m,3,36,4)
    line(m[4],4,32,29,18,15,1,9)
   })
   poly(band(m,-17,15),[-60,0,-8,-11,18,-16,40,-8,40,9,12,15],ink,4)
   line(l,4,-44,0,27,0);eyePod(2,0,16,steel,l);break
  case 2:
   pair(()=>{
    plate([-10,2,-13,38,2,41,37,24,42,9,17,0],blue,2,43,3)
    barrel(-2,25,37,white,l)
    line(blue[4],3,-7,37,8,34,31,22,36,10)
   })
   disk(0,0,32,band(m,-32,32),ink,4)
   socket(0,0,26,black);barrel(-8,0,33,m,l)
   eyePod(0,0,18,orange,l);break
  case 3:
   pair(()=>{
    plate([-32,20,-8,37,49,56,22,24,-4,4],m,3,58,3)
    line(m[4],3,-14,23,23,43,11,26)
    line(ink,5,-6,14,-28,20,-45,15)
   })
   oval(18,0,27,17,band(m,-18,19),ink,4)
   for(let j=0;j<3;j++)line(ink,5,7+j*11,-13,10+j*11,0,7+j*11,13)
   eyePod(-14,0,24,black,l);break
  case 4:
   pair(()=>{
    oval(8,16,18,14,band(purple,3,31),ink,2.5)
    lens(14,20,6,l)
   })
   oval(-8,0,30,37,band(m,-38,36),ink,4)
   pair(()=>{
    plate([-38,1,-35,24,-17,38,8,38,-4,14,-6,4],m,9,41,3)
    line(m[4],3,-33,8,-29,21,-15,33,0,34)
   })
   eyePod(-8,0,18,purple,l);break
  case 5:
   around(8,0,()=>{plate([19,-11,53,0,19,11],m,-10,11,3);line(l,2,23,0,42,0)})
   disk(0,0,33,band(m,-34,36),ink,4);disk(0,0,25,ink)
   around(8,0,()=>rect(m[4],20,-2,7,4));eyePod(0,0,19,red,l);break
  case 6:
   pair(()=>{
    plate([-38,9,-20,40,20,54,15,36,35,32,30,13,17,7],m,7,48,3.5)
    line(l,3,-27,18,-15,36,10,47)
    plate([-50,11,-45,20,16,28,33,18,27,11,-25,8],white,8,30,3)
    grill(-31,13,5,6);line(m[4],3,3,14,27,17)
   })
   poly(band(steel,-19,20),[-23,-17,31,-14,44,0,32,14,-23,17],ink,3)
   barrel(0,0,39,blue,l);eyePod(9,0,21,m,l);break
  case 7:
   pair(()=>{
    plate([-27,0,-35,23,-22,39,32,33,36,14,12,0],red,2,39,3)
    oval(6,24,30,12,band(m,8,36),ink,3)
    grill(2,18,5,11)
    lens(-15,24,6,l)
   })
   poly(band(steel,-23,21),[-42,-11,-30,-19,21,-22,39,0,27,19,-31,20,-43,11],ink,3)
   eyePod(-5,0,21,orange,l);grill(19,-6,4,13);break
  case 8:
   poly(band(m,-44,42),hex(45,4),ink,3)
   around(4,0,()=>{
    poly(m[1],[12,-12,44,0,12,12],ink,2)
    line(m[4],3,5,-12,38,0)
    poly(m[3],[19,19,34,7,33,33,7,34],ink,3)
   })
   eyePod(0,0,17,mag,l);break
  case 9:
   pair(()=>{
    poly(band(m,-5,40),[-45,8,1,18,38,48,29,16,-18,-2],ink,4)
    line(l,4,-34,6,14,18,32,36)
   })
   poly(band(blue,-14,15),[-49,0,5,-15,50,0,10,14],ink,4)
   eyePod(-4,0,16,m,l);break
  case 10:
   disk(0,0,34,ink)
   pair(()=>{
    plate([-27,1,-38,29,-19,47,-13,25,31,38,10,18,22,0],m,2,48,3)
    line(gold[4],2,-34,28,-22,40,-18,22)
   })
   eyePod(2,0,26,gold,l);break
  case 11:
   pair(()=>{
    plate([-39,24,-19,38,11,34,47,12,19,4,-21,1],m,0,40,4)
    line(m[4],3,-24,29,-13,30,21,18)
    line(ink,4,-12,12,-38,18,-48,9)
    plate([-5,4,16,10,39,3,28,22,2,19],gold,3,23,3)
   })
   eyePod(-10,0,21,steel,l);break
  case 12:
   disk(0,0,35,band(black,-35,35),ink,4)
   around(12,0,j=>{
    poly(band(m,-8,8),[23,-5,40,-7,40,6,23,5],ink,2)
    if(j%3===0)poly(l,[37,-7,48,0,37,7],ink,2)
   })
   eyePod(0,0,24,m,l);break
  case 13:
   pair(()=>{
    for(let j=2;j>=0;j--)tr(-12,j*8+9,.15+.31*j,()=>blade(50+j*5,11,m,l))
    plate([-16,2,-35,21,-43,43,-18,28,4,10],red,0,44,3)
   })
   poly(band(white,-21,21),[-45,0,-19,-15,6,-18,32,0,7,18,-19,14],ink,3)
   eyePod(-6,0,19,gold,l);break
  case 14:
   around(3,0,()=>{
    plate([11,12,35,10,46,-10,19,-37,22,-17,4,-11],m,-26,14,4)
    line(m[4],3,33,-13,26,-26,27,-14,10,-7)
   })
   eyePod(0,0,20,purple,l);break
  default:
   pair(()=>{
    plate([-10,0,6,21,32,35,50,53,46,18,22,4],m,0,51,2.5)
    line(m[4],2,-5,5,29,21,46,45)
    plate([3,0,54,21,45,6,56,0],teal,0,18,2)
   })
   oval(-4,0,43,31,band(m,-33,37),ink,3)
   pair(()=>{
    plate([-52,12,-27,32,3,30,30,14,-25,5],m,8,34,2)
    grill(-25,14,7,10,m)
    lens(-35,15,4,cyan)
    line(m[4],2,-43,13,-26,10,17,15)
   })
   eyePod(-7,0,19,teal,l)
  }
 }
 function impact(r,strength){
  if(!strength)return
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=Math.min(1,strength)*.7
  disk(0,0,r,ice,null);c.restore()
 }
 function enemy(ctx,i,x,y,r,t,flash=0,phase=0){
  c=ctx;let a=phase+t,scale=r/40
  tr(x,y,i===5||i===8||i===12||i===14?t*(i===14?-2:1.4)+phase:.095*sin(a*4),()=>{
   if(i===4)for(let j=-2;j<=2;j++){
    c.beginPath();c.moveTo(2,j*9)
    c.bezierCurveTo(40,20*sin(a*6+j)+j*13,44,-20*sin(a*6+j)+j*13,68-j*j*4,j*12+sin(a*7+j)*11)
    paint(null,ink,5);paint(null,lights[i],1.7)
   }
   if(i===10)tr(0,0,t*1.5,()=>part('orb',-59,-59,118,118,()=>{
    disk(0,0,47,null,ink,6);disk(0,0,47,null,gold[3],3)
    around(6,0,()=>lens(47,0,5,green[3]))
   },1))
   if(i===0||i===1||i===2||i===3||i===6||i===7||i===9||i===11)
    tr(23,0,pi,()=>wingJet(0,0,9,t+phase,lights[i]))
   part('e'+i,-64,-74,128,148,()=>fighter(i),1.05)
   impact(31,flash)
  },scale,scale)
 }

 const paints=[blue,gold,teal,red,purple,pearl,green,gold,red]
 const fire=['#ff6f2b','#ffcc26','#21ffec','#ff6514','#ff5dfe','#00dbff','#baff39','#ffdc49','#ff1f59']
 function rivets(m,x,y,n,dx,dy=0){
  for(let i=0;i<n;i++){disk(x,y,1.6,m[0],null);disk(x-.25,y-.6,.9,m[4],null);x+=dx;y+=dy}
 }
 function cord(x,y,u,v,a,b,d,e,col,sz=3){
  c.beginPath();c.moveTo(x,y);c.bezierCurveTo(u,v,a,b,d,e);paint(null,ink,sz+3);paint(null,col,sz)
 }
 function core(i,t,rage){
  // A bright, high-contrast eye remains visible through every attack phase.
  const m=paints[i],l=fire[i]
  tr(0,0,t*.65,()=>part('iris'+i,-52,-52,104,104,()=>{
   poly(band(steel,-42,46),hex(47,12),ink,3)
   disk(0,0,41,ink);around(12,0,k=>{
    plate([25,-3,35,-9,40,-7,40,3,29,5],k%3?m:steel,-8,4,1.7)
    bolt(35,0,2.8)
    if(k%3===0)line(l,2.4,42,-4,42,4)
   })
   disk(0,0,28,black[1]);disk(0,0,24,l)
   disk(0,0,22,black[0]);arc(0,0,19,0,pi*.75,l,1.6);arc(0,0,19,pi,pi*1.75,l,1.6)
  }))
  const pulse=sin(t*5)
  lens(0,0,15+pulse*1.5,l)
  tr(-4+sin(t)*2,0,0,()=>{
   switch(i){
    case 1: case 6: disk(0,0,7,ink,null);disk(-1,-1,3,l,null);break
    case 2: case 3: oval(0,0,9,3,ink,null);break
    case 4: case 7: poly(ink,hex(8,4,t),null);disk(0,0,3,l,null);break
    case 8: poly(ink,[0,-13,4,-3,10,0,4,3,0,13,-4,3,-10,0,-4,-3],null);break
    default: oval(0,0,3,9,ink,null)
   }
   disk(-3,-5,2.2,ice,null)
  })
  halo(0,0,60+pulse*4,l,rage?.78:.31)
  if(rage)tr(0,0,-t*1.1,()=>around(3,0,()=>{
   arc(0,0,52,0,1.5,l,2)
   poly(l,[47,-6,64,-13,52,0,65,10,47,6],ink,1)
   line(ice,2,54,0,47,0)
  }))
 }
 function crab(t,rage){
  pair(()=>{
   for(let k=0;k<3;k++)tr(17+22*k,50-12*k,1.7-.25*k+.12*sin(t*3+k),()=>part('crabLeg',-19,-62,122,84,()=>{
    plate([0,-14,45,-24,70,-21,90,-54,88,-34,71,1,16,12],steel,-18,8)
    plate([36,-12,55,-25,69,-19,78,-36,78,-14,65,3,51,5],blue,-23,5)
    line(cyan,2,18,-4,44,-11,58,-12)
    rivets(blue,52,-5,3,5)
    socket(0,0,17);socket(61,-11,7)
   }))
   const a=.09*sin(t*2.5)+(rage?.19:0)
   tr(-13,60,-a,()=>{
    part('crabArm',-80,-22,102,85,()=>{
     cord(12,6,-12,32,-47,57,-65,34,steel[3],9)
     plate([9,5,2,23,-49,55,-68,47,-68,15,-24,-9],steel,6,50)
     plate([-14,18,-46,14,-58,27,-51,52,-20,41],blue,14,50)
     line(blue[4],2,-49,42,-29,33,-21,24)
     grill(-44,20,5,8)
     socket(-4,2,16);socket(-59,37,19)
    })
    tr(-60,37,.1*sin(t*2),()=>{
     tr(-7,-6,.16+.18*sin(t*4),()=>part('crabClaw',-89,-42,98,62,()=>{
      plate([3,7,-20,5,-47,-22,-68,-22,-83,-11,-72,-32,-39,-37,-10,-29,5,-14],steel,-30,7)
      plate([-46,-32,-16,-31,-1,-17,-8,-4,-27,-10],blue,-34,-7)
      line(orange[3],3,-35,-15,-14,-7,-1,-12)
      bolt(-15,-19,5)
     }))
     part('crabPalm',-105,-31,137,85,()=>{
      plate([16,18,-19,38,-62,29,-97,5,-97,-6,-60,4,-26,-14,4,-14],black,-12,37)
      plate([20,6,2,38,-30,45,-67,29,-97,2,-48,14,-36,0,-4,-21,16,-11],blue,-14,46,3)
      plate([-42,15,-32,8,-22,16,-30,35,-63,27,-80,11],white,8,35)
      poly(orange[2],[-33,10,-27,14,-37,33,-44,32],null)
      socket(0,4,20,steel);lens(0,4,8,cyan);grill(-19,20,4,7,blue)
      line(blue[4],2,15,12,0,33,-25,40)
      rivets(steel,-60,21,4,4,1.2)
     })
    })
   })
  })
  part('crabShell',-120,-92,235,184,()=>{
   oval(4,0,93,70,band(steel,-72,80),ink,3)
   pair(()=>{
    plate([9,0,23,55,70,62,105,42,87,32,101,7],blue,6,62)
    line(blue[4],2,35,50,66,56,94,41)
    grill(61,35,6,9,blue)
    plate([-102,7,-87,25,-42,49,-32,23,-64,3],white,6,47)
    for(let j=0;j<3;j++)lens(-85+j*14,14+j*6,4,hot)
    plate([-81,32,-64,66,-22,86,34,77,59,43,16,23,-38,17],blue,21,86,3)
    line(blue[4],3,-73,35,-59,60,-39,67,7,67,41,45)
    poly(blue[0],[-63,38,-50,54,-21,62,26,54,12,21],null)
    plate([-79,21,-54,16,1,27,-22,54,-49,50],blue,19,52)
    line(cyan,2,-68,28,-51,43,-37,46)
    bolt(-30,38,6);socket(28,55,14)
    rivets(blue,-34,73,7,6,.7)
    poly(white[3],[45,12,63,9,77,22,61,20],null)
   })
   plate([-98,-7,-63,-14,-30,-8,-31,8,-66,13,-98,7],steel,-14,15)
   barrel(-40,0,59,black,orange[3])
  })
 }
 function wasp(t,rage){
  pair(()=>{
   for(let j=0;j<2;j++)tr(0,32,.44+j*.59+sin(t*18+j*.45)*(rage?.26:.17),()=>part('queenWing',-24,-47,191,99,()=>{
    poly(gradient(1,0,152,-20,'#ffda58d9','#ffbc6fc7','#ffc88b55','#ffffbeab'),[-16,1,41,-30,118,-36,157,-9,145,12,94,36,52,30],ink,3)
    for(let k=0;k<5;k++)line(gold[1],1.5,14,0,46,-3,79,-11+k*9,117-k*2,-34+k*15)
    line(gold[4],2,19,-13,44,-25,116,-31,149,-8)
    plate([-14,4,42,9,131,-18,90,-6,44,-10],gold,-10,11)
    line(gold[4],1.4,41,0,101,-12)
    socket(10,0,15,gold)
   }))
   for(let k=0;k<3;k++)tr(-19+k*29,29,1.45-k*.25+.12*sin(t*3+k),()=>part('queenLeg',-10,-15,114,68,()=>{
    plate([0,-6,42,-10,100,40,54,20,38,8,4,10],black,-12,16,3)
    line(gold[3],3,12,3,37,-2,77,26)
    plate([55,11,89,25,72,22,96,38,61,21],gold,12,34)
    socket(40,2,11,gold)
   }))
  })
  part('queenBody',-130,-89,298,178,()=>{
   for(let k=3;k>=0;k--){
    let x=56+k*20,r=50-k*7;
    oval(x,0,35-k*2,r,band(black,-r,r),ink,3)
    oval(x,0,26-k*2,r-1,band(gold,-r,r),ink,3)
    line(gold[4],2,x+18,0,x+11,r*.65)
   }
   pair(()=>{
    cord(-46,12,-72,43,-85,73,-113,74,gold[3],2)
    lens(-113,74,4,orange[3])
    plate([-126,1,-88,10,-75,32,-47,37,-62,7],gold,3,38,3)
    plate([-104,20,-73,45,-48,42,-25,19,-45,3,-90,8],black,2,42)
    poly(gradient(-100,10,-60,36,ice,hot,red[1]),[-94,17,-63,12,-51,25,-76,36],ink,3)
    for(let k=0;k<4;k++)line(gold[0],1,-83+k*7,15,-85+k*7,28)
    line(ice,2,-86,18,-65,15)
    plate([-67,0,-62,39,-29,66,12,74,65,54,78,20,55,0],gold,0,73,3)
    poly(black[1],[-56,37,-27,57,7,69,62,49,68,25,9,43],null)
    line(gold[4],2,-60,23,-50,38,-23,51,25,50,65,30)
    grill(31,32,5,9,gold);socket(2,56,10,gold)
    rivets(gold,-45,48,6,5,2.8)
   })
   plate([-106,-5,-48,-16,-20,-8,-20,8,-48,16,-106,5],gold,-12,17)
   line(gold[0],2,-101,0,-47,0)
  })
 }
 function nautilus(t,rage){
  pair(()=>{for(let j=0;j<4;j++)tr(-22,12+16*j,.55-j*.13,()=>{
   const a=sin(t*2+j*1.3+1),b=cos(t*2.5+j),f=135-11*j
   for(let k=0;k<3;k++)cord(9,-8,-85,-55*a,-70,50+57*b,-f,9+20*b,[purple[1],teal[3],teal[4]][k],[12,6,1][k])
   lens(-f,9+20*b,4.5,cyan)
  })})
  tr(20,0,t*.21,()=>part('whorl',-135,-135,270,270,()=>{
   disk(0,0,99,band(teal,-98,100),ink,4)
   around(13,0,j=>{
    plate([20,-12,77,-32,109,-23,82,-3,65,30,31,25],j%3===0?purple:teal,-30,31,3)
    poly(ink,[105,-22,126,-3,92,-15,72,15,57,18,77,-12],null)
    line(teal[4],2,50,-16,80,-27,102,-21)
    line(purple[4],2,75,10,91,-16,108,-20,122,-6)
    socket(81,-14,8);lens(81,-14,3,cyan)
    rivets(teal,62,-11,5,-1.4,5)
   })
   disk(0,0,64,band(purple,-69,66),ink,3)
   around(16,0,()=>line(teal[3],5,50,-8,61,3))
  }))
  pair(()=>tr(-35,15,.23+.3*sin(t*2.1)+(rage?.22:0),()=>part('beak',-86,-36,120,102,()=>{
   plate([-79,28,-67,-7,-47,-27,3,-29,22,-9,0,32,-32,46,-28,25,-48,1,-63,4],purple,-27,43,3)
   plate([-62,-6,-29,-16,-6,-9,12,15,-19,36,-30,11],teal,-14,38)
   line(ice,1.5,-75,18,-64,-10,-41,-24)
   lens(-43,-3,6,cyan);grill(-21,3,5,9,teal)
  })))
 }
 function foundry(t,rage){
  pair(()=>{
   tr(14,91+sin(t*3)*9,0,()=>part('foundryTop',-151,-49,277,98,()=>{
    plate([-62,-39,55,-39,91,-8,80,14,-17,34,-64,23],black,-19,38,3)
    for(let j=0;j<3;j++)barrel(8,-18+16*j,133-j*13,steel,orange[2])
    barrel(-30,0,109,red,hot)
    plate([-63,-32,77,-32,100,-19,95,24,51,39,-32,36,-55,20],red,-30,42,3)
    poly(red[1],[-57,-29,29,-21,30,2,-22,11,-54,3],null)
    plate([-68,7,-50,-18,25,-18,14,16,-45,23],black,-12,20)
    for(let j=0;j<6;j++){
     let x=-42+j*10;line(gold[3],4,x,-11,x-9,14)
    }
    line(red[4],2,-52,19,-33,29,45,32)
    rivets(red,-31,33,10,7)
    socket(51,0,28);lens(51,0,10,hot)
    grill(79,-21,5,37,red)
   }))
   for(let j=0;j<2;j++)tr(90-j*157,66,-t*2,()=>part('foundrySaw',-51,-51,102,102,()=>{
    around(12,0,()=>{
     plate([21,-4,43,-11,36,6,23,10],white,-11,10)
    })
    socket(0,0,35,steel);lens(0,0,11,orange[3])
   }))
  })
  part('foundryHeart',-124,-79,247,158,()=>{
   plate([-92,0,-76,-62,89,-62,106,-22,106,32,76,60,-76,64],steel,-61,68,4)
   pair(()=>{
    plate([-70,5,-97,15,-86,52,-57,56,-53,32,54,38,65,60,97,54,96,6],red,8,57)
    rect(ink,-48,37,102,19)
    for(let j=0;j<11;j++)rect(hot,-44+j*9,41,6,11)
    line(orange[4],2,-41,46,47,46)
    rivets(steel,-36,60,9,9);bolt(-71,38,8);bolt(77,40,8)
   })
   barrel(-38,0,64,steel,hot)
   for(let j=0;j<5;j++)rect(ink,55+9*j,-17,5,34)
  })
 }

 function prism(t,rage){
  for(let j=0;j<2;j++){
   let span=(j?.91:1.14)*(1+.08*sin(t*2+j*pi))+(rage?.09:0)
   tr(0,0,0,()=>around(8,t*(j?-.23:.23),k=>{
    tr(3*sin(t+k),0,.1*sin(t*2+j*pi),()=>part('facet'+j,-10,-43,151,86,()=>{
     let m=j?purple:mag
     plate([0,0,57,-25,88,-18,125,0,88,21,65,22],m,-13,31)
     poly(m[1],[58,-22,118,-1,56,5,22,0],null)
     poly(m[2],[75,-15,117,0,92,-13],null)
     poly(m[3],[83,2,116,1,89,13,60,17],null)
     poly(m[4],[55,-17,110,-2,74,-17],null)
     line(m[4],1.5,56,-22,86,-16,120,0,68,0,28,4)
     line(j?cyan:'#ffe364',2,53,0,92,0)
     plate([30,-14,60,-14,78,0,55,14,33,13],pearl,-15,19)
     poly(ink,[36,0,57,-10,71,0,54,10],null)
     lens(55,0,5,j?cyan:hot)
     if(!j){
      poly(teal[1],[47,14,63,34,88,20,60,26],ink,2.5)
      line(teal[4],1,51,18,62,29,83,22)
     }
    }))
   }),span,span)
  }
  tr(0,0,-t*.44,()=>part('flowerHeart',-75,-75,150,150,()=>{
   poly(band(purple,-68,72),hex(70,8),ink,3)
   poly(ink,hex(58,8),purple[4],2)
   around(8,0,()=>{poly(pearl[4],[39,0,54,-6,66,0,54,6],ink,1.4);disk(54,0,3,purple[3])})
  }))
 }
 function dragon(t,rage){
  for(let k=5;k>=0;k--){
   let y=25*sin(t*2.7+k*.64)+4*k
   let f=1-k*.095
   tr(49+22*k,y,.25*cos(t*2.7+.64*k),()=>part('spine',-48,-96,113,192,()=>{
    oval(0,0,38,56,band(blue,-55,65),ink,4)
    pair(()=>{
     plate([-31,3,-27,47,-7,61,52,82,22,47,12,6],pearl,6,72,3.4)
     line(white[4],2,-22,17,-15,43,3,55,45,76)
     poly(blue[1],[-16,21,-7,44,20,53,5,32,0,12],null)
     line(cyan,2,-6,30,-2,42,11,47)
    })
    socket(0,0,19,black);lens(0,0,8,cyan)
   }),f,f)
  }
  pair(()=>{
   tr(0,16,-.24-.23*sin(t*2.8)-(rage?.16:0),()=>{
    part('dragonJaw',-142,-27,179,94,()=>{
     for(let j=0;j<7;j++){
      let x=-123+j*11
      plate([x,15,x+4,-12-8*(j%2),x+12,19],white,-19,17)
     }
     plate([-135,-5,-114,5,-80,12,-50,2,-13,-10,15,17,-22,49,-85,41,-126,25],pearl,-5,53,3)
     poly(blue[0],[-119,19,-46,16,-31,21,-61,32,-99,29],null)
     line(pearl[4],2,-130,4,-111,12,-78,17)
     for(let j=0;j<5;j++)line(cyan,2,-104+j*11,20,-98+j*11,26)
     line(blue[2],2,-97,32,-84,37,-46,40)
     plate([-56,22,-61,39,-18,57,10,27],blue,23,53)
     lens(-35,39,6,cyan)
    })
   })
   for(let k=0;k<2;k++)tr(-35+k*19,35+k*9,.37+k*.54+.09*sin(t*2+k),()=>part('dragonHorn'+k,-30,-45,173,105,()=>{
    let m=k?pearl:blue
    plate([0,-25,37,-26,49,-10,81,-17,126,-32,100,0,37,24,-13,26,-24,10],m,-22,24,3)
    poly(m[1],[9,7,87,-11,115,-24,75,5,16,22],null)
    line(m[4],1.7,-11,-10,21,-20,42,-4,81,-12,118,-27)
    for(let j=0;j<5;j++)line(m[0],1.4,17+j*10,-17+Math.min(j*6,9),28+j*10,18-j*2)
    line(cyan,2,6,11,68,-1)
    socket(0,0,18,blue)
   }))
  })
  part('dragonMask',-131,-92,255,184,()=>{
   pair(()=>{
    plate([-120,0,-83,33,-55,46,-37,73,6,84,85,42,21,8,0,0],blue,13,81,3)
    plate([-111,2,-82,9,-41,46,-13,48,-2,17,34,4],pearl,4,48)
    plate([-77,33,-51,40,-29,67,34,75,21,35,-18,21,-58,12],white,13,75,3)
    poly(black[1],[-71,27,-33,24,-41,45,-60,40],ink,2)
    poly(cyan,[-65,28,-40,27,-46,39,-55,37],null)
    oval(-52,32,2,5,ink,null)
    line(ice,2,-71,25,-45,20,-28,29)
    line(blue[1],2,-21,55,3,61,19,57)
    plate([-25,37,4,50,22,41,48,60,80,72,8,71,-18,60],pearl,41,76)
    lens(-90,14,3,cyan)
   })
   plate([-113,0,-73,-16,-30,-8,-27,10,-68,16],white,-14,17,2.8)
   line(blue[2],2,-106,0,-67,0,-47,6)
  })
 }
 // A dark stone reliquary surrounded by independent watchful eyes.
 function idol(t,rage){
  tr(0,0,t*.08,()=>part('idolBack',-151,-151,302,302,()=>{
   disk(0,0,130,null,ink,8);disk(0,0,130,null,gold[2],4)
   disk(0,0,122,null,green[2],1)
   around(32,0,k=>{
    if(k%4===0)blade(146,13,green,gold[3])
    else{line(gold[3],2,116,0,133,0);disk(119,0,2,green[3],null)}
   })
  }))
  part('idolHull',-117,-153,234,306,()=>{
   poly(band(black,-101,96),[-110,0,-55,-80,0,-145,55,-80,110,0,55,80,0,145,-55,80],ink,4)
   pair(()=>{
    plate([-87,12,-21,69,0,126,21,69,87,12,16,30],green,8,126,4)
    line(gold[3],3,-103,3,-45,81,-2,136,49,79,104,2)
    poly(ink,[-53,30,0,48,51,30,0,110],gold[2],2)
    for(let k=0;k<4;k++)line(green[3],1.5,-19+k*5,57+k*8,0,68+k*8,19-k*5,57+k*8)
   })
   disk(0,0,72,band(black,-75,72),gold[2],3)
   around(12,0,()=>{
    plate([43,0,55,-10,70,0,54,12],green,-12,13)
    disk(56,0,4,gold[3])
   })
  })
  around(7,t*(rage?.48:.27),j=>{
   const a=t*(rage?.48:.27)+j*tau/7
   tr(101+8*sin(t*3+j),0,-a,()=>{
    let blink=1-.93*Math.pow(Math.max(0,sin(t*2+j*1.5)),27)
    part('eyeStone',-39,-38,78,76,()=>{
     plate(hex(33,6),black,-28,28,3)
     poly(gold[2],hex(30,4),ink,2)
     poly(black[0],hex(27,4),ink,1)
     line(green[2],2,-23,-17,0,-29,22,-17)
     line(green[2],2,-23,17,0,28,22,17)
    })
    tr(0,0,0,()=>{
     oval(0,0,22,13,green[4],gold[2])
     disk(-6,0,12,green[2])
     oval(-7,0,3.5,11,ink,null);disk(-9,-5,2,ice,null)
    },1,blink)
   })
  })
 }
 function gear(n,size,m,l){
  disk(0,0,size-6,band(m,-size,size),ink,3)
  disk(0,0,size-22,black[1],ink,3)
  disk(0,0,size-19,null,m[4],1.5)
  around(n,0,j=>{
   const a=size-15
   poly(band(m,-8,8),[a,-7,size+4,-6,size+4,6,a,7],ink,1.5)
   if(j%2===0)line(m[4],1.5,a-7,0,a+12,0)
   if(j%4===0)bolt(a+6,0,4,m)
  })
  disk(0,0,size-26,null,l,1.5)
 }
 function eclipse(t,rage){
  const a=t*(rage?.69:.38)
  tr(0,0,a*.5,()=>part('sunGear',-172,-172,344,344,()=>{
   around(16,0,j=>{
    let s=j%2===0?164:137
    poly(band(gold,-12,12),[80,-18,120,-9,s,0,120,9,80,18],ink,2)
    poly(black[1],[109,0,122,-5,s-12,0,122,5],null)
    line(gold[4],1.4,114,0,s-10,0)
   })
   gear(32,115,gold,orange[3])
   around(8,0,()=>{
    plate([41,-8,84,-12,92,0,84,12,41,8],gold,-9,15)
    line(ink,3,46,0,82,0)
    bolt(83,0,5)
   })
  }))
  tr(0,0,-a,()=>part('sunHeart',-86,-86,172,172,()=>{
   gear(20,75,steel,gold[3])
   disk(0,0,48,ink)
   around(12,0,()=>rect(orange[3],48,-1.5,4,3))
  }))
  around(3,a*.5,j=>tr(96,0,t*1.3,()=>part('sunSmall',-43,-43,86,86,()=>{
   gear(12,35,gold,hot)
   lens(0,0,9,orange[3])
  })))
  for(let j=0;j<2;j++)tr(0,0,j?a*1.6:-a*1.4,()=>part('hand'+j,-9,-17,144,34,()=>{
   blade(j?121:92,10,j?gold:orange,ice)
  }))
 }
 function seraph(t,rage){
  let spread=sin(t*2.2)*.12+(rage?.18:0)
  tr(0,0,.14*t,()=>part('seraphHalo',-152,-152,304,304,()=>{
   for(let j=0;j<3;j++)disk(0,0,110+5*j,null,j===1?red[3]:gold[3],j===1?4:1.2)
   around(12,0,()=>{
    poly(band(gold,-7,8),[95,0,116,-7,143,0,116,7],ink,2)
    poly(red[2],[101,0,116,-4,137,0,116,4],null)
   })
  }))
  pair(()=>{
   for(let j=2;j>=0;j--){
    tr(10,23+5*j,j*.74-.15+spread*(j*.45+.6),()=>{
     part('wing'+j,-42,-68,237,140,()=>{
      let m=j===1?red:white
      for(let k=4;k>=0;k--){
       let R=180-k*15
       tr(12,0,-.24+k*.18,()=>{
        plate([0,-15,R*.68,-11,R,0,R*.78,7,R*.35,19,0,17],m,-9,20,2.5)
        poly(m[2],[R*.39,-8,R*.78,-2,R*.56,1,R*.33,11],null)
        line(m[4],1.8,R*.33,-8,R*.69,-8,R-6,0)
        line(m[0],2,R*.49,7,R*.68,0,R*.83,1)
        line(k%2?gold[4]:red[3],1.8,R*.65,5,R*.85,1)
       })
      }
      plate([-9,9,3,-28,62,-35,119,-31,84,-8,38,17,42,48,-22,18],gold,-30,33,3)
      plate([-22,-22,60,-29,75,-24,39,-8,55,10,13,28,-25,18],m,-29,25,3)
      line(m[4],2,10,-17,34,-26,64,-24)
      socket(17,0,18,black);lens(17,0,8,hot)
     })
    })
   }
   tr(-33,32,1.96+.19*sin(t*2),()=>{
    part('spear',-28,-51,173,101,()=>{
     blade(141,22,white,hot)
     plate([-12,-15,38,-38,25,-19,94,-31,47,-5,17,28,-10,30],red,-29,21,2.5)
     line(gold[3],2,0,24,21,19,49,-13,84,-26)
     socket(0,0,18,gold);lens(0,0,9,hot)
    })
   })
  })
  part('seraphMask',-118,-113,233,226,()=>{
   poly(band(black,-78,79),hex(94,8),ink,4)
   pair(()=>{
    plate([-102,0,-92,23,-48,37,-14,68,36,80,81,44,52,8],white,6,73,3)
    plate([-77,10,-67,27,-26,36,8,71,71,51,45,35,-5,25],red,18,61,3)
    plate([-21,44,0,92,61,99,17,64,60,34,11,37],gold,36,92)
    line(gold[4],2,-15,48,5,84,45,94)
    poly(ink,[-91,12,-51,17,-34,35,-60,29],null)
    line(red[3],4,-79,17,-59,20,-49,27)
    line(white[4],2,-98,8,-76,11,-44,12)
    socket(0,61,11,white);lens(0,61,5,hot)
    plate([34,0,75,27,95,22,78,5,93,0],gold,0,26)
   })
   plate([-112,0,-57,-13,-34,0,-57,13],gold,-12,16)
   line(gold[0],2,-101,0,-58,0)
  })
 }
 const assembly=[crab,wasp,nautilus,foundry,prism,dragon,idol,eclipse,seraph]
 function boss(ctx,i,x,y,r,t,flash=0,rage=false){
  c=ctx;c.save();c.translate(x,y);c.scale(r/100,r/100)
  c.lineJoin='round';c.lineCap='round'
  if(rage)halo(0,0,172,fire[i],.24)
  assembly[i](t,rage)
  core(i,t,rage)
  impact(53,flash)
  c.restore()
 }
 return {player,enemy,boss}
})();
