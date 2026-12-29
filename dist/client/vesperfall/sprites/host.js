// Road enemies. Patrol bounds describe safe foot positions. A committed
// attack travels to its announced endpoint even if the player has moved.
window.Hostiles=(()=>{
 'use strict';
 const pi=Math.PI,tau=pi*2,abs=Math.abs,cap=(x,l,h)=>Math.max(l,Math.min(x,h));
 const sizes=[26,40,24,45,33,21,30,34,38,35,39,41];
 const widths=[33,21,24,27,20,20,22,25,20,21,20,21];
 const colors=['#ff6a53','#65e5ff','#ffbb55','#ff9b57','#ff644c','#6bfcff','#ad91ff','#ff8c45','#74daff','#feba55','#ff7559','#e1abff'];
 const court=[8,10,9,11,9,8,8,11,9,10,11,8],sky=[4,5,6,7,5,4,4,5,6,7,6,4];
 const walk=[0,0,2,1,2,1,0,2,2,1,0,1];
 const rank=[1,1,1,2,2,2,3,3,3,4,5,5];
 // The presentation clock lives outside the enemy records. A defeated
 // enemy is inert immediately even as its last few frames play out.
 const lastBreath=new WeakMap();
 function make(level,t,n,power){
   const scale=rank[t],intro=t===0&&n<3;
   const mobs=level.mobs.map((desc,i)=>{
     const {x,y,kind:k}=desc,s=(t*179+n*41+i*47)%101;
     const alt=s<28&&t+n>2;
     const id=k==='fly'?(alt?sky[(t+n+1)%12]:sky[t]):
       k==='shoot'?(alt?court[(t+4)%12]:court[t]):
       k==='guard'?(alt?3:1):k==='hop'?(alt?0:3):k==='charge'?(alt?2:0):(alt?(s%2?2:0):walk[t]);
     const hits=k==='guard'?(t>6?5:3):k==='fly'?(id===5?1:2):k==='walk'?(intro||t===0&&s<60?1:2):k==='hop'?3:k==='charge'?(t>4?3:2):2;
     const hp=scale*hits-(scale>1&&hits>1?s%Math.min(3,scale):0);
     return {...desc,id,x,y,home:y,w:widths[id],h:sizes[id],hp,max:hp,face:-1,
       seed:s,color:colors[id],flash:0,guard:false,state:'roam',time:0,beat:s*.1,pose:'idle',frame:0,
       cool:.13+.22*s/100,cycle:0,tagged:false}
   });
   return {mobs,bolts:[],time:0,t,intro,floor:(level.plats||[]).filter(o=>o.type==='floor')}
 }
 const spacing={walk:55,charge:133,hop:99,guard:86,fly:152,shoot:184};
 const warning={walk:.39,charge:.61,hop:.54,guard:.67,fly:.62,shoot:.66};
 const active={walk:.22,charge:.48,hop:.65,guard:.28,fly:.61,shoot:.22};
 const rest={walk:.65,charge:.86,hop:.81,guard:1.02,fly:1.12,shoot:1.49};
 function plan(group,m,p){
   const k=m.kind,d=m.face=Math.sign(p.x-m.x)||m.face;
   m.cycle++;
   m.spell=k==='shoot'||(m.id===6||m.id===7)&&m.cycle%2===1;
   m.state='tell';m.time=0;m.tagged=false;
   m.wind=warning[k]+(group.intro?.16:0)-group.t*.009;
   m.duration=m.spell?active.shoot:active[k];
   m.guard=k==='guard';
   m.sx=m.x;m.sy=m.y;
   const dist=k==='guard'?27:k==='hop'?99:k==='charge'?124:24;
   m.tx=cap(m.x+d*dist,m.lo,m.hi);m.ty=m.home;
   if(k==='fly'){
     m.tx=cap(p.x+d*21,m.lo-92,m.hi+92);
     m.ty=cap(p.y-3,m.home-38,m.home+115)
   }
   m.arc=k==='hop'?(m.id===3?49:32):k==='walk'&&m.id===0?5:0;
   m.reach=m.id===1?38:m.id===3?29:m.id===0?24:22;
   m.line=m.h*(m.id===2?.31:m.id===1?.47:.56);
   if(m.spell){
     m.rays=m.id===10&&group.t>=4?[0,-.33,.33]:m.id===7&&group.t>=7?[0,.4*d]:[0];
     m.ox=m.x+d*10;m.oy=m.y-m.h*.6;
     const high=m.id===8&&abs(p.y-m.y)<12;
     m.angle=Math.atan2((high?p.y-30:p.y-16)-m.oy,d*Math.max(6,d*(p.x-m.ox)))
   }
 }
 function shoot(group,m,api){
   const speed=(m.id===9?111:m.id===11?84:95)+group.t*3;
   function add(a){
     group.bolts.push({x:m.ox,y:m.oy,r:4,age:0,vx:speed*Math.cos(a),vy:speed*Math.sin(a),
       color:m.color,id:m.id,tail:[],source:m.x})
   }
   for(const da of m.rays)add(m.angle+da);
   api.sound('shot');api.fx(m.ox,m.oy,m.color,6)
 }
 function pose(m,key,dt){
   m.frame=m.pose===key?m.frame+dt:0;
   m.pose=key
 }
 function roam(g,m,p,dt){
   const k=m.kind,dx=p.x-m.x,dy=p.y-m.y,fly=k==='fly',mage=k==='shoot';
   const sight=abs(dx)<spacing[k]+(k==='walk'?51:22)&&
    (fly?dy>=-39&&dy<133:mage?abs(dy)<139:abs(dy)<(k==='hop'?51:28));
   m.cool-=dt;
   if(!sight)m.tagged=false;
   if(sight){
     m.face=Math.sign(dx)||m.face;
     if(m.cool<=0&&abs(dx)<spacing[k]){plan(g,m,p);return}
   }
   const pace=fly?38:mage?9:k==='walk'&&sight?38:k==='guard'?15:23;
   const x=m.x;
   if(!sight||!mage&&abs(dx)>20){
     m.x=cap(m.x+dt*pace*m.face,m.lo,m.hi);
     if(!sight&&(m.x===m.lo||m.x===m.hi))m.face=m.x===m.lo?1:-1
   }
   if(fly)m.y=m.home+Math.sin(m.beat*3.4)*6;
   pose(m,m.x!==x?'move':'idle',dt)
 }
 function advance(g,m,p,dt,api){
   const k=m.kind,fly=k==='fly';
   m.time+=dt;m.beat+=dt;
   if(m.state==='roam')roam(g,m,p,dt);
   if(m.state==='tell'){
     pose(m,'wind',dt);
     if(m.time>=m.wind){
       m.guard=false;m.state='act';m.time=0;
       if(m.spell)shoot(g,m,api);
       else if(fly||k!=='walk'){api.sound('dash');api.fx(m.x,m.y-4,m.color,5)}
     }
   }
   if(m.state==='act'){
     const u=cap(m.time/m.duration,0,1);
     pose(m,'attack',dt);
     if(!m.spell){
       const z=fly?u*u*(3-2*u):k==='guard'||k==='walk'?Math.min(u*2,1):u;
       m.x=m.sx+(m.tx-m.sx)*z;
       m.y=m.sy+(m.ty-m.sy)*z-4*z*(1-z)*m.arc
     }
     if(u>=1){
       if(k==='hop'){api.fx(m.x,m.y-1,'#e4ad76',7);if(m.id===3)api.shake(.8)}
       m.state='recover';m.time=0;m.rx=m.x;m.ry=m.y
     }
   }
   if(m.state==='recover'){
     const u=cap(m.time/.86,0,1);
     if(fly){
       // A short low glide after the dive gives the whip a clean opening.
       const z=cap((u-.24)/.76,0,1);
       m.x=m.rx+(cap(m.rx,m.lo,m.hi)-m.rx)*z;
       m.y=m.ry+(m.home-m.ry)*z*z
     }
     pose(m,'idle',dt);
     if(m.time>rest[k]-.012*g.t){m.state='roam';m.time=0;m.cool=.14;m.tagged=false}
   }
   if(m.flash>0||m.tagged)return;
   const h=p.crouch?20:33,dx=(p.x-m.x)*m.face;
   const body=abs(dx)<m.w*.35+6&&p.y>m.y-m.h*.77&&p.y-h<m.y-3;
   const edge=m.state==='act'&&!fly&&!m.spell&&dx>=0&&dx<m.reach+5&&abs((p.y-h/2)-(m.y-m.line))<h/2+5;
   if(body||edge){api.hit(m.x,1);m.tagged=true}
 }
 function step(g,dt,p,api){
   g.time+=dt;
   for(const m of g.mobs){
     if(m.hp<=0){
       if(!lastBreath.has(m))lastBreath.set(m,g.time);
       continue
     }
     m.flash=Math.max(0,m.flash-dt);
     if(abs(p.x-m.x)>360&&m.state==='roam')continue;
     advance(g,m,p,dt,api)
   }
   for(let i=g.bolts.length-1;i>=0;i--){
     const b=g.bolts[i],y=b.y;
     if(!b.tail.length||b.age-b.tail[0].a>=.021)b.tail.unshift({x:b.x,y:b.y,a:b.age});
     if(b.tail.length>6)b.tail.pop();
     b.age+=dt;
     const rate=b.id===11?Math.min(1.85,.73+b.age):1;
     b.x+=dt*b.vx*rate;b.y+=dt*b.vy*rate;
     if(b.id===6)b.y+=dt*66*Math.cos(b.age*7);
     if(b.id===9)b.vy+=dt*15;
     const hit=abs(b.x-p.x)<b.r+6&&b.y+b.r>p.y-(p.crouch?20:33)&&b.y-b.r<p.y;
     const stop=b.y>y&&g.floor.some(o=>o.y>=y&&o.y<=b.y&&b.x>=o.x&&b.x<o.x+o.w);
     if(hit)api.hit(b.x,1);
     if(hit||stop)api.fx(b.x,b.y,b.color,4);
     if(hit||stop||b.age>3.4||abs(p.x-b.x)>360)g.bolts.splice(i,1)
   }
 }
 function disc(c,x,y,r,ink){
   c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function glint(c,x,y,r,ink){
   disc(c,x,y,r*1.64,ink+'23');
   disc(c,x,y,r,ink+'88');
   c.fillStyle=ink;
   c.beginPath();c.moveTo(x-r*1.7,y);c.lineTo(x-r*.44,y-r*.44);c.lineTo(x,y-r*1.7);
   c.lineTo(x+r*.44,y-r*.44);c.lineTo(x+r*1.7,y);c.lineTo(x+r*.44,y+r*.44);
   c.lineTo(x,y+r*1.7);c.lineTo(x-r*.44,y+r*.44);c.fill();
   disc(c,x,y,r*.59,'#ffffeb')
 }
 function arc(c,x,y,r,start,length,ink,width){
   c.beginPath();c.arc(x,y,r,start,start+length);c.lineWidth=width;c.strokeStyle=ink;c.stroke()
 }
 function facet(c,x,y,w,h,ink){
   c.fillStyle=ink;c.beginPath();
   c.moveTo(x-w,y);c.lineTo(x,y-h);c.lineTo(x+w,y);c.lineTo(x,y+h);c.closePath();c.fill()
 }
 function ellipse(c,x,y,w,h,ink){
   c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill()
 }
 function shadow(c,g,m){
   let y=m.home;
   if(m.kind==='fly'){
     y=Infinity;
     for(const f of g.floor)if(m.x>=f.x&&m.x<=f.x+f.w&&f.y>=m.y-2&&f.y<y)y=f.y
   }
   const strength=cap(1-(y-m.y)/113,0,1);
   if(strength<=0)return;
   const radius=m.w*(.48+.22*strength);
   c.save();c.globalAlpha=strength;
   ellipse(c,m.x,y,radius*1.22,2.9,'#07051e49');
   ellipse(c,m.x,y-.5,radius,1.9,'#06031c98');
   ellipse(c,m.x,y-.5,radius*.65,1.1,'#050514cf');c.restore()
 }
 // The flash hits at the same instant as the freeze. Little splinters
 // drift away on the game clock, so pausing holds the burst in place.
 function impact(c,m,u,down){
   const x=m.x,y=m.y-m.h*.48,r=down?m.h*.85:16;
   c.save();c.translate(x,y);
   if(down){
     c.globalAlpha=1-u;
     arc(c,0,0,r*(.18+.8*Math.sin(u*pi*.5)),0,tau,m.color+'a2',1.6-u);
     for(let i=0;i<10;i++){
       const a=i*2.399+m.seed,k=r*(.25+.12*(i%5))*(.2+u);
       facet(c,Math.cos(a)*k,Math.sin(a)*k-u*u*26,.42+(1-u)*1.35,4*(1-u)+.5,i%3?m.color:'#fffeed')
     }
   }
   const fade=cap(1-u*(down?3.6:1),0,1);
   if(fade){
     c.globalAlpha=fade;c.rotate(m.face*.81);
     disc(c,0,0,r*.45,m.color+'42');
     facet(c,0,0,2.7,r*.97,m.color);
     facet(c,0,0,1.1,r*1.24,'#ffffde');
     facet(c,0,0,r*.66,1,'#ffdda3');glint(c,0,0,4,'#ffd57a');
   }
   c.restore()
 }
 function scatter(c,m,t){
   const u=(t-(lastBreath.get(m)??t))/.43;
   if(u>=1)return;
   if(u<.37){
     c.save();c.globalAlpha=1-u/.37;
     window.Actors.enemy(c,m.id,m.x-m.face*u*12,m.y-11*u,m.face,'hurt',0,m.h);
     c.restore()
   }
   impact(c,m,u,true)
 }
 // Trace the actual committed attack path, including the curve of a dive.
 function wake(c,m){
   if(m.state!=='act'||m.spell)return;
   const fly=m.kind==='fly';
   if(!fly&&m.kind!=='charge'&&m.kind!=='hop')return;
   c.save();
   for(let i=2;i>0;i--){
     const f=(m.time-i*.039)/m.duration;
     if(f<0)continue;
     const q=fly?f*f*(3-2*f):f;
     c.globalAlpha=i===2?.1:.24;
     window.Actors.enemy(c,m.id,m.sx+(m.tx-m.sx)*q,
       m.sy+(m.ty-m.sy)*q-4*q*(1-q)*m.arc,m.face,'attack',0,m.h)
   }
   c.restore()
 }
 function steps(c,m){
   if(m.kind==='fly'){
     for(let k=0;k<4;k++){
       const f=(m.beat*1.7+k*.25)%1;
       const x=m.x-m.face*(m.w*.41+f*16),y=m.y-m.h*(.56+.21*Math.sin(k*7.4))+9*f*f;
       facet(c,x,y,1.25-f,1.85-f,m.color+'a4')
     }
   }else if(m.pose==='move'||m.state==='act'&&m.kind==='charge'){
     const rush=m.state==='act';
     if(m.kind==='shoot')return;
     for(let k=0;k<(rush?7:3);k++){
       const f=(m.frame*(rush?4:2.3)+k*.29)%1;
       c.fillStyle=rush?m.color+'bd':'#ffd99b75';
       c.fillRect(m.x-m.face*(m.w*.25+f*(rush?24:9)),m.y-1-5*f*(1.5-.18*k),2*(1-f),1.4*(1-f))
     }
   }
 }
 function swipe(c,m){
   const u=m.time/m.duration,x=m.x,y=m.y-m.line,r=m.reach;
   c.save();c.translate(x,y);c.scale(m.face,1);
   // Crescent tapers off behind the moving cutting edge.
   const a=-.64+1.31*Math.sin(u*1.57),wide=1.31*(1-u*.34);
   const len=m.id===0||m.id===2?.66:.86;
   c.scale(1,len);
   arc(c,0,0,r-1,a-wide,wide,m.color+'55',4);
   arc(c,0,0,r,a-wide,wide,m.color,1.1);
   arc(c,0,0,r,a-wide*.68,wide*.68,'#fffae7',1.4);
   for(let j=1;j<3;j++)arc(c,0,0,r-j*3,a-.87,.77,m.color+'ac',.85);
   c.restore();
   glint(c,x+m.face*r,y,2.1,m.color)
 }
 function tell(c,m){
   const u=cap(m.time/m.wind,0,1),cx=m.x,cy=m.y-m.h-(m.hp<m.max?12:7);
   if(u>.63){
     const v=(u-.63)/.37;
     arc(c,cx,cy,5+v*4,-pi*.5,tau,m.color+'83',.8);
     for(const s of [-1,1])facet(c,cx+s*(11-3*v),cy,2,1,'#fff5bd')
   }
   if(m.guard){
     c.save();c.translate(cx,m.y-m.h*.5);c.scale(m.face,1);
     arc(c,-2,0,19,-1.1,2.2,'#76efff69',5);
     arc(c,-2,0,19,-1.1,2.2,'#affaff',1.25);
     glint(c,17,0,2.4,'#76eaff');
     c.restore()
   }
   if(m.spell){
     const a=m.angle,r=4.3+u*3;
     disc(c,m.ox,m.oy,12,m.color+'24');
     for(let j=0;j<5;j++){
       const angle=j*tau/5-2*u,d=16-u*10;
       facet(c,m.ox+d*Math.cos(angle),m.oy+d*Math.sin(angle),.98,1.4,m.color)
     }
     for(let i=0;i<3;i++)arc(c,m.ox,m.oy,r,m.time*7+i*tau/3,1.25,m.color,1);
     glint(c,m.ox,m.oy,1.8+u*2.4,m.color);
     for(const offset of m.rays)for(let j=1;j<5;j++){
       const d=10+j*7+u*3;
       disc(c,m.ox+Math.cos(a+offset)*d,m.oy+Math.sin(a+offset)*d,1,m.color+'a8')
     }
   }else if(m.kind==='fly'||m.kind==='hop'||m.kind==='charge'){
     for(let j=1;j<=9;j++){
       const z=j/9;
       const x=m.sx+(m.tx-m.sx)*z,y=m.sy+(m.ty-m.sy)*z-4*z*(1-z)*m.arc-m.h*.4;
       disc(c,x,y,j===9?2.2:1.34,'#180b20ad');
       disc(c,x,y,j===9?1.65:.82,m.color+(z<u?'ff':'aa'))
     }
     const ey=m.ty-m.h*.4;
     arc(c,m.tx,ey,3.5+4*(1-u),pi*u,tau,m.color+'dd',.8)
   }else{
     const ey=m.y-m.line;
     for(let j=0;j<4;j++)facet(c,m.x+m.face*(m.w*.4+j*4),ey,.9,1.4,j/4<u?'#ffedbc':'#ce815e')
   }
   disc(c,cx,cy,5.5,'#231125bd');
   arc(c,cx,cy,5,-pi/2,tau*u,'#ffba65',1);
   c.fillStyle=u<.75?'#ffcb69':'#fffbe5';
   c.fillRect(cx-.78,cy-3.4,1.56,4.7);c.fillRect(cx-.78,cy+1.95,1.56,1.56)
 }
 function draw(c,g,camX=0,camY=0){
   c.save();
   for(const m of g.mobs){
     if(m.x<camX-80||m.x>camX+560||m.y<camY-16||m.y>camY+346)continue;
     if(m.hp<=0){scatter(c,m,g.time);continue}
     shadow(c,g,m);wake(c,m);steps(c,m);
     const hit=m.flash>0;
     const pace=m.kind==='fly'?0:m.pose==='move'?-.95*Math.abs(Math.sin(m.frame*(m.id===0?14:9))):0;
     const cue=m.state==='tell'?Math.sin(m.time/m.wind*pi):0;
     const x=m.x-m.face*(cue*1.6+m.flash*24),y=m.y+pace-m.flash*12;
     window.Actors.enemy(c,m.id,x,y,m.face,hit?'hurt':m.pose,m.frame,m.h);
     if(hit){
       c.save();c.globalAlpha=cap(m.flash*6,0,.7);c.globalCompositeOperation='lighter';
       window.Actors.enemy(c,m.id,x,y,m.face,'hurt',m.frame,m.h);
       c.restore();impact(c,m,cap(1-m.flash/.11,0,1),false)
     }
     if(m.hp<m.max){
       const y=m.y-m.h-5;
       c.fillStyle='#130c1e';c.fillRect(m.x-12,y,24,3);
       c.fillStyle=m.flash>.045?'#ffffd1':'#fa6d70';c.fillRect(m.x-11.5,y+.5,23*m.hp/m.max,2)
     }
     if(m.state==='tell')tell(c,m);
     if(m.state==='act'&&!m.spell&&m.kind!=='fly'){
       swipe(c,m)
     }
   }
   for(const b of g.bolts){
     c.save();
     c.strokeStyle=b.color;
     for(let i=b.tail.length-1;i>=0;i--){
       c.globalAlpha=.5-.07*i;
       disc(c,b.tail[i].x,b.tail[i].y,b.r-i*.45,b.color)
     }
     c.globalAlpha=.78;c.lineWidth=1.2;c.beginPath();c.moveTo(b.x,b.y);
     for(const p of b.tail)c.lineTo(p.x,p.y);
     c.stroke();
     c.restore();
     disc(c,b.x,b.y,b.r+1,'#26152e');
     glint(c,b.x,b.y,b.r,b.color);
     if(b.id===11){
       arc(c,b.x,b.y,7,b.age*6,2.8,'#ffdc8c',.84);
       arc(c,b.x,b.y,7,b.age*6+pi,2.8,'#ffdc8c',.84)
     }
   }
   c.restore()
 }
 return {make,step,draw}
})();
