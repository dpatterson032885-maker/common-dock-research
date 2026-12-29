// 1,200-unit playfield. Cache the nebula, etched rails and unbroken tile geometry.
const hues=['#46f6ff','#ffb347','#ff559e','#b689ff'];
function painter(canvas,space){
 'use strict';
 const dark=['#0346b4','#c22d0b','#bd095d','#4a13bd'],hot=['#c4ffff','#fff4af','#ffd3e9','#f2dcff'];
 const PI=Math.PI,T=2*PI,Q=PI*.5,C=Arena.corners,R=Arena.ORBIT,S=Math.sin,K=Math.cos;
 const ctx=canvas.getContext('2d',{alpha:false});
 let g=ctx,bg=null,tiles=null,layout='',now=0,shake=0,still=false;
 let sparks=[],waves=[],labels=[],trails=[[],[],[]],last=0;
 const polar=(a,r)=>[K(a)*r,S(a)*r];
 function polygon(v,f,s,w=1){
  g.beginPath();for(const xy of v)g.lineTo(...xy);g.closePath();
  if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke()}
 }
 function line(v,s,w=1){
  g.beginPath();for(const xy of v)g.lineTo(...xy);g.lineWidth=w;g.strokeStyle=s;g.stroke()
 }
 function ring(r,a,b,s,w=1){
  g.beginPath();g.arc(0,0,r,a,b);g.lineWidth=w;g.strokeStyle=s;g.stroke()
 }
 function dot(x,y,r,f){
  g.beginPath();g.arc(x,y,r,0,T);g.fillStyle=f;g.fill()
 }
 function grad(c,v){v.forEach((col,i)=>c.addColorStop(i/(v.length-1),col));return c}
 function shine(x,y,r,c,str=1){
  const a=g.globalAlpha;g.globalAlpha=a*str;
  const gl=grad(g.createRadialGradient(x,y,0,x,y,r),[c,c+'55',c+'11',c+'00']);
  dot(x,y,r,gl);g.globalAlpha=a
 }
 function star(x,y,size,c){
  polygon([[x,y-size],[x+size*.15,y-size*.13],[x+size*.85,y],[x+size*.15,y+size*.13],[x,y+size],[x-size*.15,y+size*.13],[x-size*.85,y],[x-size*.15,y-size*.13]],c)
 }
 function begin(){
  const layer=document.createElement('canvas');layer.width=layer.height=1200;
  g=layer.getContext('2d');g.translate(600,600);return layer
 }
 let seed=1653;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const stars=Array.from({length:112},()=>[random()*1110-555,random()*1110-555,random()*T,1+random()*2.2]);
 function back(){
  bg=begin();g.fillStyle='#060519';g.fillRect(-600,-600,1200,1200);
  if(space.naturalWidth)g.drawImage(space,-600,-600,1200,1200);
  for(let i=0;i<750;i++){
   const x=random()*1160-580,y=random()*1160-580;
   g.globalAlpha=.18+random()*.64;
   dot(x,y,.35+random()**4*1.45,i%4?'#a6baff':'#fffbd4');
   if(i%39===0){shine(x,y,14,'#a4ceff',.48);star(x,y,5.4,'#e9f6ff')}
  }
  g.globalAlpha=1;
  for(const r of [144,152,312,410,417,520]){
   g.setLineDash(r===152?[1,11]:r===417?[16,24]:[]);
   ring(r,0,T,'#a6aeff21',r===152?6:1.3);
  }
  g.setLineDash([]);
  for(let i=0;i<4;i++){
   g.save();g.rotate(i*Q);
   const n=(i+1)%4,m=(i+2)%4;
   g.fillStyle=grad(g.createLinearGradient(0,-600,0,-578),['#141124','#657297','#111126','#303651','#080617']);
   g.fillRect(-600,-600,1200,20);
   polygon([[-579,-580],[-600,-600],[600,-600],[580,-580]],'#0b113499','#b9bbff77',1);
   const rail=grad(g.createLinearGradient(-540,0,540,0),[hues[n],hues[n],'#d4c5ff',hues[m],hues[m]]);
   line([[-578,-580],[578,-580]],rail,3);
   line([[-582,-592],[-255,-592],[-244,-586],[-116,-586]],hues[n]+'ab',2);
   line([[582,-592],[255,-592],[244,-586],[116,-586]],hues[m]+'ab',2);
   for(let j=-5;j<=5;j++){
    const dx=j*18;
    polygon([[dx-6,-595],[dx+6,-595],[dx+2,-586],[dx-10,-586]],j?'#8c9abd66':'#ffffff')
   }
   for(let j=-12;j<=12;j++){
    const x=j*15;
    line([[x,-571],[x,-571+(j%4?5:12)]],j%4?'#8f90c976':'#d0dbffae',2)
   }
   for(const s of [-1,1]){
    const col=s>0?hues[m]:hues[n];
    shine(s*305,-582,100,col,.26);
    for(let j=0;j<3;j++)line([[s*(130+22*j),-544],[s*(121+22*j),-536],[s*(130+22*j),-528]],col+'77',3)
   }
   g.translate(-580,-580);
   const col=hues[n];
   for(const r of [160,183,258,327,339,366,394,403]){
    g.setLineDash(r===366?[9,9]:r===339||r===394?[2,6]:[]);
    ring(r,0,Q,col+(r===366?'83':'42'),r===366?3:1.5)
   }
   g.setLineDash([]);
   for(let j=1;j<32;j++){
    const a=j*Q/32;
    line([polar(a,403),polar(a,j%4?408:416)],col+(j%4?'4d':'a6'),j%4?1.4:2.6)
   }
   for(let j=0;j<5;j++)ring(170,j*Q/5+.02,(j+1)*Q/5-.02,col+'9c',2);
   for(let j=0;j<4;j++){
    const a=j*Q/4;
    line([polar(a+.012,414),polar(a+.012,433),polar(a+.06,435)],col+'55',1.4);
   }
   g.restore()
  }
  g=ctx
 }
 space.addEventListener('load',()=>bg=null);
 // The six bevels around a tile give each shard a colored refracting edge.
 function brick(h){
  const i=h.seat,k=C[i],a=h.a0,b=h.a1,r=h.r,u=Arena.THICK/2,s=h.row?1:0;
  g.save();g.translate(k.x,k.y);
  const face=(d,t)=>[polar(a+t,r-u+d),polar(b-t,r-u+d),polar(b-t,r+u-d),polar(a+t,r+u-d)];
  const v=face(0,0),w=face(5,5/r),z=(a+b)*.5;
  const edge=grad(g.createLinearGradient(...polar(z,r-u),...polar(z,r+u)),[dark[i],hues[i],hot[i]]);
  polygon(v,edge,hues[i],1);
  polygon([v[0],v[1],w[1],w[0]],'#100835aa');
  polygon([v[0],w[0],w[3],v[3]],'#ffffff70');
  polygon([w[1],v[1],v[2],w[2]],dark[i]+'cc');
  polygon([w[3],w[2],v[2],v[3]],hot[i]+'b0');
  const fill=grad(g.createLinearGradient(...w[1],...w[3]),[dark[i],s?dark[i]:hues[i],hues[i]]);
  polygon(w,fill,'#ffffff80',.9);
  polygon([w[0],w[1],w[3]],'#2d004c35');
  polygon([w[0],w[3],polar(z,r+u-5)],'#ffffff32');
  line([v[3],v[2]],'#fffefa',1.3);
  if(h.id%3===0)star(...w[3],4.5,'#ffffff');
  g.restore()
 }
 function walls(game){
  if(!tiles)tiles=begin();else{g=tiles.getContext('2d');g.clearRect(-600,-600,1200,1200)}
  for(let i=0;i<4;i++){
   const k=C[i];g.save();g.translate(k.x,k.y);
   if(game.players[i].lives){
    for(let j=0;j<6;j++)ring(257,k.a,k.a+Q,hues[i]+'08',160-18*j)
   }g.restore()
  }
  for(const h of game.bricks)if(h.alive)brick(h);
  g=ctx
 }
 function core(p,me){
  const i=p.seat,h=hues[i],a=C[i].a+Q/2;
  g.save();g.translate(p.x,p.y);g.rotate(me*Q);
  if(!p.lives){ring(44,0,T,'#514c68',2);line([[-12,-12],[12,12]],'#a6a0c4',4);line([[12,-12],[-12,12]],'#a6a0c4',4);g.restore();return}
  const u=still?0:now;
  shine(0,0,95,h,p.guard?.96:.51+.14*K(4*u+i));
  dot(0,0,49,'#080d21ca');ring(47,0,T,h+'aa',2);
  for(let j=0;j<3;j++){
   let rot=j*T/3+u*.48;
   ring(55,rot,rot+1.87,p.lives>j?h:'#44485a',4);
   if(p.lives>j)dot(...polar(rot,55),3.2,hot[i])
  }
  if(p.guard>0){ring(62,0,T,'#ffffff',4);dot(0,0,60,h+'44')}
  g.save();g.rotate(.13*S(u*1.5+i));
  const top=[0,-41],bottom=[0,41],F=.67*u+.3,faces=[];
  for(let j=0;j<6;j++){
   const a=F+j*T/6;faces.push([32*K(a),12*S(a)])
  }
  const poly=[top,...faces.slice().sort((a,b)=>b[0]-a[0]).slice(0,1),bottom,...faces.slice().sort((a,b)=>a[0]-b[0]).slice(0,1)];
  polygon(poly,h);
  for(let j=0;j<6;j++){
   const x=faces[j],y=faces[(j+1)%6];if(x[0]<y[0])continue;
   const lum=(x[0]+y[0])/64;
   polygon([top,x,y],lum<-.25?'#ffffff':lum<.28?hot[i]:h,'#ffffffa6',1.2);
   polygon([bottom,x,y],lum<-.25?h:lum<.28?dark[i]:'#17134e',h,1.2)
  }
  star(0,-40,8+2*K(u*3),'#ffffff');g.restore();
  g.rotate(-Q*me);g.translate(51*K(a),51*S(a));g.rotate(me*Q);
  // Monogram follows each player's corner, readable in every rotated view.
  g.translate(26*K(a-me*Q),26*S(a-me*Q));
  g.font='700 23px ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffffff';g.fillText('P'+(i+1),0,0);
  g.restore()
 }
 function shield(p){
  if(!p.lives)return;
  const i=p.seat,k=C[i],h=hues[i],a=p.a-p.half,b=p.a+p.half;
  g.save();g.translate(k.x,k.y);g.lineCap='round';
  ring(R,a,b,h+'1b',63);ring(R,a,b,h+'43',37);ring(R,a,b,'#0a0b1b',26);
  ring(R,a,b,p.boost?'#fff4bf':h,22);
  ring(R-1,a,b,dark[i],16);
  ring(R+2,a,b,p.flash?'#ffffff':h,12);ring(R+5,a,b,'#ffffff',4.2);
  ring(R-7,a,b,h+'cc',2.5);
  if(p.boost)ring(R+15,a,b,p.charged?'#ffffb8':'#ffffffad',3);
  for(const x of [a,b]){
   const xy=polar(x,R);shine(...xy,38,h,.65);dot(...xy,10,hot[i]);dot(...xy,7,h);dot(...xy,4,'white')
  }
  g.rotate(p.a);g.translate(R,0);
  polygon([[-15,0],[0,-17],[14,0],[0,17]],'#14142b',hot[i],2.6);
  polygon([[-9,0],[0,-10],[8,0],[0,10]],p.charged?'#fff3a3':h);
  if(p.charged||p.flash>0){shine(0,0,82,'#fffecd',.6);star(0,0,43,'#ffffff')}
  g.restore()
 }

 function vortex(t,teams){
  g.save();g.rotate(t*.074);
  for(let j=0;j<3;j++){
   g.rotate(T/3);
   const c=['#ffe6bb','#88d7ff','#bd89ff'][j];
   for(let k=0;k<4;k++){
    g.beginPath();g.moveTo(28,18);
    g.bezierCurveTo(-5,-90-k*4,-208,-37-k*18,-248-k*14,90+k*20);
    g.strokeStyle=c+(k===0?'5a':'1c');g.lineWidth=k?1:1.5;g.stroke()
   }
  }
  g.restore();
  for(let j=0;j<36;j++){
   const a=(j*T/36+t*.26),r=144;
   line([polar(a,r),polar(a,r+(j%3===0?10:5))],'#eadcff5c',1.8)
  }
  if(teams)for(let i=0;i<4;i++){
   const a=C[i].a+Q/2;
   g.save();g.rotate(a);g.translate(380,0);
   if(i%2)polygon([[0,9],[-8,-6],[8,-6]],hues[i]);
   else polygon([[0,10],[-8,0],[0,-10],[8,0]],hues[i]);
   g.restore()
  }
 }
 function comet(b,preview){
  const h=hues[b.owner]||'#ffcb6d',tr=trails[b.id];
  if(preview){
   tr.length=0;
   for(let j=0;j<24;j++){
    const a=now*.83-(24-j)*.047,r=205+38*S(2*a);
    tr.push({x:r*K(a),y:r*S(a)})
   }
   b=tr.at(-1)
  }else{
   if(tr.length&&Math.hypot(tr.at(-1).x-b.x,tr.at(-1).y-b.y)>180)tr.length=0;
   if(!tr.length||Math.hypot(tr.at(-1).x-b.x,tr.at(-1).y-b.y)>2)tr.push({x:b.x,y:b.y});
   if(tr.length>(still?6:20))tr.shift();
   while(tr.length>1&&Math.hypot(tr[0].x-b.x,tr[0].y-b.y)>165)tr.shift()
  }
  g.save();g.globalCompositeOperation='lighter';g.lineCap='round';
  for(let j=1;j<tr.length;j++){
   const t=j/tr.length,m=tr[j],n=tr[j-1],path=[[n.x,n.y],[m.x,m.y]];
   g.globalAlpha=t*t*.38;line(path,h,30*t);g.globalAlpha=t*.82;line(path,h,12*t);
   if(t>.5)line(path,'#fffacb',5*t)
  }
  g.globalAlpha=1;g.translate(b.x,b.y);shine(0,0,59,h,.6);shine(0,0,34,h);
  dot(0,0,14,h);dot(0,0,Arena.R,'white');star(0,0,23,'#fff6e7');
  if(b.pierce){g.rotate(now*4);ring(22,0,T,'#fff1a9',3);star(0,0,34,'#ffffff')}
  g.restore()
 }
 function burst(e,quiet){
  const c=hues[e.seat]||hues[e.owner]||'#ffe5ae';
  const power=({wall:.35,hit:1,brick:1.1,boost:1.15,launch:2,core:2,out:3,win:2.5})[e.type]||1;
  if(!quiet&&e.type==='win'){
   const k=C[e.seat];
   for(let j=0;j<48;j++){
    const a=k.a+random()*Q,v=400+random()*710;
    sparks.push({x:k.x*.76,y:k.y*.76,c:j%2?c:'#ffffff',vx:v*K(a),vy:v*S(a),r:random()*10+4,
     t:0,a,ttl:.52+random()*.64,chip:true})
   }
  }
  if(!quiet)shake=Math.max(shake,({brick:2,core:7,hit:1.2,out:10})[e.type]||0);
  if(e.points&&!quiet)labels.push({x:e.x,y:e.y,c:hues[e.owner]||c,t:0,n:e.points});
  waves.push({x:e.x,y:e.y,c,t:0,power});
  if(quiet)return;
  for(let i=0;i<power*17&&sparks.length<280;i++){
   const a=random()*T,v=(55+random()*305)*power**.65;
   sparks.push({x:e.x,y:e.y,c:i%5?c:'#ffffff',vx:v*K(a),vy:v*S(a),r:2+random()*6,
     t:0,a,ttl:.2+random()*.42,chip:e.type==='brick'||e.type==='out'})
  }
 }
 function impacts(dt,me){
  g.save();g.globalCompositeOperation='lighter';
  waves=waves.filter(q=>{
   q.t+=dt*3;if(q.t>=1)return false;
   const v=1-q.t;g.save();g.translate(q.x,q.y);g.globalAlpha=v*v*.78;
   shine(0,0,74,q.c,.76);ring(11+(1-v*v)*q.power*82,0,T,q.c,1+v*5);g.restore();return true
  });
  sparks=sparks.filter(q=>{
   q.t+=dt;if(q.t>q.ttl)return false;
   q.x+=dt*q.vx;q.y+=dt*q.vy;g.globalAlpha=1-q.t/q.ttl;
   if(q.chip){
    g.save();g.translate(q.x,q.y);g.rotate(q.a+q.t*6);
    polygon([[q.r*1.9,0],[-q.r,-q.r],[-q.r*.62,q.r*.5]],q.c,'white',.8);g.restore()
   }else line([[q.x,q.y],[q.x-q.vx*.04,q.y-q.vy*.04]],q.c,q.r*.53);
   return true
  });g.restore();
  labels=labels.filter(q=>{
   q.t+=dt*1.55;if(q.t>=1)return false;
   g.save();g.translate(q.x,q.y);g.rotate(me*Q);g.globalAlpha=Math.min(1,2*(1-q.t));g.fillStyle=q.c;g.font='bold 28px ui,sans-serif';
   g.textAlign='center';g.lineWidth=6;g.strokeStyle='#060819';g.strokeText('+'+q.n,0,-14-56*q.t);g.fillText('+'+q.n,0,-14-56*q.t);g.restore();return true
  })
 }
 function reset(){sparks=[];labels=[];waves=[];trails=[[],[],[]];shake=0;layout='';last=0}
 function draw(game,me,time,dt,calm,phase){
  const idle=phase==='ready',live=phase==='live';
  if(!live&&phase!=='over'&&time-last<1/(calm?10:32))return;
  last=time;still=calm;if(!calm&&(idle||live||phase==='count'))now+=dt*(idle?1.85:1);
  if(!bg)back();
  const key=game.bricks.map(b=>b.alive?1:0).join('');
  if(layout!==key){layout=key;walls(game)}
  g.save();g.fillStyle='#060511';g.fillRect(0,0,1200,1200);g.translate(600,600);g.rotate(-me*Q);
  if(shake>.1&&!calm){g.translate(shake*(random()-.5),shake*(random()-.5));shake*=Math.exp(-13*dt)}
  g.drawImage(bg,-600,-600);
  for(const [x,y,a,r] of stars){
   const brightness=.5+.5*K(a+now*2);
   g.globalAlpha=.22+brightness*.64;star(x,y,r*(1.05+brightness),'#cfcaff')
  }
  g.globalAlpha=1;vortex(now,game.teams);
  g.drawImage(tiles,-600,-600);
  for(const p of game.players){core(p,me);shield(p)}
  if(phase!=='count')for(const b of game.balls)comet(b,idle);
  impacts(phase==='pause'?0:dt,me);g.restore()
 }
 return {draw,burst,reset}
}
