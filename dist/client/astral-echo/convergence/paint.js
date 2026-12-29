// All decorative layers use the same world coordinates as the colliders.
const hues=['#57edff','#ffae58','#ff71c3','#51f4ad'],gold='#ffdf91';
function painter(canvas,art){
 const pi=Math.PI, tau=2*pi, w=Arena.wing, layer=document.createElement('canvas');
 let g,field,view=0,scale=1,particles=[],traces=[[],[],[],[]],blink=[0,0,0,0],last=-1;
 function path(points,loop=false){
  g.beginPath();
  for(let i=0;i<points.length;i++){
   const p=points[i];g[i?'lineTo':'moveTo'](p.x??p[0],p.y??p[1])
  }
  if(loop)g.closePath()
 }
 function stroke(c,n=1){g.strokeStyle=c;g.lineWidth=n;g.stroke()}
 function fill(c){g.fillStyle=c;g.fill()}
 function circle(x,y,r,c,n=0,a=0,b=tau){
  g.beginPath();g.arc(x,y,r,a,b);if(n)stroke(c,n);else fill(c)
 }
 function shine(x,y,r,col){
  const t=g.createRadialGradient(x,y,0,x,y,r);t.addColorStop(0,col);t.addColorStop(1,col.slice(0,7)+'00');
  g.fillStyle=t;g.fillRect(x-r,y-r,2*r,2*r)
 }
 function star(x,y,r,col,n=4,a=0){
  const p=[];for(let i=0;i<n*2;i++){
   const b=a+pi*i/n,k=i%2?.31*r:r;p.push([x+k*Math.cos(b),y+k*Math.sin(b)])
  }path(p,true);fill(col)
 }
 function spin(i,fn){g.save();g.rotate(i*pi/2);fn(hues[i],i);g.restore()}
 const outline=w.outline;
 const shape=()=>path([0,3,2,1].flatMap(i=>outline.map(p=>Arena.world(i,p.x,p.y))),true);
 function style(){g.lineCap='round';g.lineJoin='round'}
 function bake(){
  g=layer.getContext('2d');g.setTransform(scale,0,0,scale,600*scale,600*scale);style();
  g.clearRect(-600,-600,1200,1200);
  shape();stroke('#02041c',36);stroke('#818ebc66',31);stroke('#020419',28);
  g.save();g.clip();fill('#07122b');
  if(art.naturalWidth)g.drawImage(art,-600,-600,1200,1200);
  g.fillStyle='#060b2152';g.fillRect(-600,-600,1200,1200);
  // Soft pools of light lead from each mouth to the shared floor.
  for(let i=0;i<4;i++)spin(i,col=>{
   shine(0,427,292,col+'20');
   for(let k of [-1,1]){
    shine(213*k,387,164,col+'22');
    path([[k*45,570],[k*176,321],[k*195,238],[k*66,390]],true);fill(col+'09');
   }
  });
  g.restore();
  g.save();g.setLineDash([6,14]);shape();stroke('#ffe0ba99',27);g.restore();stroke('#12182b',24);
  g.save();g.setLineDash([4,11]);g.lineDashOffset=1;
  path([[-245,-245],[245,-245],[245,245],[-245,245]],true);stroke('#c2d2ff77',1.5);g.restore();
  // Etched brass inlays in the four corners of the square.
  for(let i=0;i<4;i++)spin(i,col=>{
   path([[162,234],[204,234],[234,204],[234,162]]);stroke(gold+'c0',2);
   path([[190,225],[200,225],[225,200],[225,190]]);stroke(col+'80',2);
   star(199,199,9,gold);
   for(let j=0;j<2;j++){
    const list=outline.slice(j*outline.length/2,(j+1)*outline.length/2);
    path(list);stroke('#7190b9',19);stroke('#0d1225',16);stroke(col+'8a',9);stroke('#111529',6);stroke(col,2.7);
    const side=j===0?-1:1;
    const guide=w.walls.find(l=>l.x2===side*146);if(guide){
     path([[guide.x,guide.y],[guide.x2,guide.y2]]);stroke('#05081d',17);stroke('#e4dfbd',10);stroke('#273454',7);stroke(col,2)
    }
    const pts=w.slings[j];path(pts,true);fill('#09142d');stroke('#030411',20);stroke('#846f6d',14);stroke('#171429',11);stroke(col,5);
    path(pts,true);fill(col+'35');
    for(const p of pts){circle(p.x,p.y,9,'#05071b');circle(p.x,p.y,7,col,2);circle(p.x,p.y,3,'#eee5ce')}
    for(let k=0;k<3;k++){
     const x=(157-5*k)*side,y=364+k*17;
     path([[x-8,y+13],[x,y],[x+8,y+6]]);stroke(col,3)
    }
    for(let k=0;k<4;k++){
     const x=side*207,y=303+25*k;
     path([[x-8,y+7],[x,y-1],[x+8,y+7]]);stroke(col+(k===0?'fa':k===1?'ae':'65'),3.5)
    }
   }
   path([[-74,588],[74,588]]);stroke('#091227',25);stroke(col+'51',2);
   for(let x=-60;x<=60;x+=12){path([[x,582],[x+2,590]]);stroke('#f86e85aa',4)}
   circle(245,245,14,'#030b20');circle(245,245,12,gold,2);circle(245,245,6,'#e3e3ef');
   for(let k=0;k<20;k++){
    const a=k*pi/40,l=k%5?5:10;
    path([[201*Math.cos(a),201*Math.sin(a)],[(201+l)*Math.cos(a),(201+l)*Math.sin(a)]]);stroke('#eed29178',1.5)
   }
  });
  for(const r of [60,72,144,188,196])circle(0,0,r,'#ffedc04f',1.35);
  for(let k=0;k<4;k++){g.save();g.rotate(pi*k/4);g.beginPath();g.ellipse(0,0,189,63,0,0,tau);stroke('#ffcb722e',1.4);g.restore()}
  for(const b of field.bumpers){
   const {x,y,r,seat}=b;
   const col=seat<0?(x===0?gold:'#c4aeff'):hues[seat];
   shine(x,y,r*1.85,col+'66');circle(x,y+6,r+7,'#020313bf');
   circle(x,y,r+4,'#0b1021');circle(x,y,r+3,'#bdb6dc',1.7);
   circle(x,y,r,col,3.5);circle(x,y,r*.84,col+'80',1.4);
   shine(x,y-r*.7,r*.8,col+'55');circle(x,y,r*.64,'#0a0c25');
   circle(x,y,r*.65,col+'b3',2);
   if(x||y)star(x,y,r*.54,col,seat<0?6:4,pi/2);
   else{circle(0,0,r*.50,'#000212');circle(0,0,r*.5,gold,3);shine(-13,-14,23,'#ffa54899');star(-13,-14,10,'#fffaee')}
  }
 }
 function resize(){
  const n=Math.max(650,Math.min(1980,Math.round(canvas.clientWidth*Math.max(1.25,window.devicePixelRatio||1))));
  if(n!==canvas.width||!layer.width||layer.width!==n){
   layer.width=layer.height=canvas.width=canvas.height=n;scale=n/1200;if(field)bake()
  }
 }
 new ResizeObserver(resize).observe(canvas);art.addEventListener('load',()=>{if(field)bake()});
 function burst(e,calm){
  if(e.type==='drain'||e.type==='out')blink[e.seat]=1;
  if(['flip','out','win'].includes(e.type))return;
  const col=e.type==='drain'?'#ff6788':hues[e.seat]||gold;
  if(e.points>=100&&!calm)particles.push({x:e.x,y:e.y,vx:0,vy:-60,t:0,len:.54,txt:'+'+e.points,col});
  const count=calm?1:e.type==='wall'?3:e.type==='drain'?30:12;
  for(let i=0;i<count;i++){
   const a=Math.random()*tau,v=45+Math.random()*190;
   particles.push({x:e.x,y:e.y,vx:v*Math.cos(a),vy:v*Math.sin(a),t:0,len:.14+Math.random()*.25,col})
  }
  if(particles.length>230)particles.splice(0,particles.length-230)
 }
 function draw(match,angle,t,dt,calm,live){
  if(match!==field||angle!==view){
   field=match;view=angle;particles=[];blink.fill(0);traces.forEach(v=>v.length=0);resize();bake()
  }
  const g0=canvas.getContext('2d');g=g0;g.setTransform(scale,0,0,scale,scale*600,scale*600);g.clearRect(-600,-600,1200,1200);style();
  g.save();g.rotate(-angle*pi/2);
  g.drawImage(layer,-600,-600,1200,1200);
  const time=calm?0:t;
  for(let i=0;i<4;i++){
   const p=match.players[i];blink[i]=Math.max(0,blink[i]-dt*1.9);
   spin(i,col=>{
    if(!p.lives||p.guard>0){
     const c=p.lives?col:'#ff7887';
     const k=w.gate;path([[k.x,k.y],[k.x2,k.y2]]);stroke('#070619',19);stroke(c+'75',16);stroke(c,5);
     if(!p.lives){g.fillStyle='#00041870';g.fillRect(-229,302,458,140)}
    }
    if(blink[i]){g.globalAlpha=blink[i];shine(0,552,206,'#ff4e7599');g.globalAlpha=1}
    w.slings.forEach((ps,j)=>{if(p.slings[j]){path(ps,true);g.globalAlpha=p.slings[j]*4;fill('#fff');g.globalAlpha=1}});
    for(let j=0;j<2;j++){
     const x=(j?-1:1)*242,y=259+(time*96+i*42)%174;
     shine(x,y,20,col+'a9');star(x,y,6,'#ecfffd')
    }
    const a=time*.32;
    circle(0,0,188,col+'88',2,a,a+.48);star(188*Math.cos(a),188*Math.sin(a),6,col)
   })
  }
  for(const b of match.bumpers){
   const {x,y,r,flash}=b;
   if(flash>0){g.globalAlpha=flash*4;circle(x,y,r+1,'#fff9ec');circle(x,y,r+30*(1-flash*5),gold,3);g.globalAlpha=1}
   const a=time*(x?1:-1);
   if(b.seat<0)for(let i=0;i<3;i++)circle(x,y,r+4,x?'#e8e0ff':gold,3,a+i*tau/3,a+i*tau/3+.7)
  }
  for(const s of match.stars){
   const {x,y,cooldown}=s;
   circle(x,y,18,'#fde29655',1.8);
   if(!cooldown){
    const k=16+Math.sin(time*3+x)*1.5;
    shine(x,y,39,'#ffb626a6');star(x,y,k,gold,5,-pi/2);star(x,y,k*.6,'#fffbd1',5,-pi/2)
   }else circle(x,y,18,gold,2,-pi/2,tau*(1-cooldown/4)-pi/2)
  }
  for(const f of match.flippers){
   const c=hues[f.seat],p=match.players[f.seat];
   g.globalAlpha=p.lives?1:.20;
   path([[f.x,f.y+5],[f.x2,f.y2+5]]);stroke('#020314ca',31);
   path([[f.x,f.y],[f.x2,f.y2]]);stroke('#090721',31);stroke(c,25);stroke('#151930',18);stroke(f.up>.5?'#fff':c,9);
   circle(f.x,f.y,15,'#0b1025');circle(f.x,f.y,13,gold,2.5);circle(f.x,f.y,7,c);
   g.globalAlpha=1
  }
  for(const b of match.balls){
   const q=traces[b.id],{x,y}=b,c=hues[b.owner];
   if(b.delay>0){q.length=0;circle(x,y,23,c+'82',2,-pi/2,tau*(1-b.delay/1.05)-pi/2);continue}
   if(live&&!calm){
    if(q.length&&Math.hypot(q[0].x-x,q[0].y-y)>130)q.length=0;
    q.unshift({x,y});if(q.length>10)q.length=10;
    for(let i=1;i<q.length;i++){path([q[i-1],q[i]]);g.globalAlpha=(1-i/10)*.7;stroke(c,18-i*1.6)}
    g.globalAlpha=1
   }
   shine(x,y,54,c+'bd');circle(x,y,17,'#060624');circle(x,y,16,c,4);
   const grad=g.createRadialGradient(x-4,y-6,1,x,y,15);
   grad.addColorStop(0,'#fff');grad.addColorStop(.3,'#f2ffff');grad.addColorStop(.58,c);grad.addColorStop(.9,c+'99');grad.addColorStop(1,'#fff');circle(x,y,12,grad)
  }
  particles=particles.filter(p=>{
   p.t+=dt;if(p.t>=p.len)return false;
   p.x+=p.vx*dt;p.y+=p.vy*dt;g.globalAlpha=Math.min(1,1.8*(1-p.t/p.len));
   if(p.txt){g.save();g.translate(p.x,p.y);g.rotate(angle*pi/2);g.fillStyle='#fffee5';g.textAlign='center';g.font='700 23px display, sans-serif';g.fillText(p.txt,0,0);g.restore()}
   else circle(p.x,p.y,2.9,p.col);return true
  });g.globalAlpha=1;g.restore()
 }
 return {draw,burst}
}
