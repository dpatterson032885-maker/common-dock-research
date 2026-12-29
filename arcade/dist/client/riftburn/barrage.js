'use strict';
// RIFTBURN • Attack scores. Enemy movement and firing run at 60 ticks/sec.
// Each route has a fixed teaching order, with mirrored and offset formations.
const Barrage=(()=>{
 const pi=Math.PI,tau=pi*2,{sin,cos}=Math;
 const hp=[14,11,54,18,36,19,76,65,32,19,72,26,38,87,58,184];
 const r =[18,15,30,19,25,22,35,32,24,18,30,22,22,33,28,48];
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
 const aim=(g,x,y)=>Math.atan2(y-g.p.y,Math.max(30,x-g.p.x))+pi;
 // Returns a 1-based note index or zero on a silent frame.
 const note=(f,start,period=1,n=1)=>f>=start&&f<start+n*period&&((f-start)%period===0)?1+(f-start)/period:0;
 const split=(g,x,y,angle,n,step,v,s,c,opts)=>{
  for(let i=0;i<n;i++)g.bullet(x,y,angle+(i-(n-1)/2)*step,v,s,c,opts);
 };
 const halo=(g,x,y,n,angle,v,s,c,opts)=>{
  for(let i=0;i<n;i++)g.bullet(x,y,angle+i*tau/n,v,s,c,opts);
 };
 const scores=[
  'glide wing pair dart guard glide pincer crown',
  'swarm twin sting pair hive mine stinger swarm pincer',
  'tide ripple mine sting reef shoal crown tide shoal reef',
  'line ember pincer press mine rail ember line reef press rail',
  'glass reflection shoal rail bloom wave crystal tide line reflection bloom gate',
  'shards lance mist wave frost glass gate shards ribbon line lance mist frost',
  'beetle altar sting spiral pack mist hymn shards shoal altar spiral gate pack hymn',
  'swing tick knight lance altar flare wave frost knight spiral swing flare hymn tick dawn',
  'helix choir ring gate ribbon flare fleet dawn helix hymn orbital choir ring swing fleet ascension'
 ].map(line=>line.split(' '));
 function schedule(g){
  const list=[],score=scores[g.i],bar=(g.duration-3.8)/score.length;
  for(let i=0;i<score.length;i++){
   const form=score[i],at=0.45+i*bar,side=g.rng()<.5?1:-1,skew=(g.rng()-.5)*74;
   let offset=g.rng()*tau;
   function ship(kind,y,delay=0,opt={}){
    y=clamp(373+side*(y-373)+skew,110,638);
    list.push({kind,y,at:at+delay,opts:{baseY:y,phase:offset,dir:side,...opt}});
   }
   const squad=(kind,n,y,step,lag=0.28,delay=0)=>{
    for(let k=0;k<n;k++)ship(kind,y+step*k,delay+k*lag,{silent:k%2===1&&g.i<3});
   };
   const pair=(kind,dy,delay=0,lag=0)=>{
    ship(kind,373-dy,delay,{dir:side});ship(kind,373+dy,delay+lag,{dir:-side,phase:offset+pi});
   };
   const cross=(kind,n,y,interval=.32)=>{
    for(let k=0;k<n;k++)pair(kind,y,k*interval);
   };
   switch(form){
    case 'glide':
     if(i===0)for(let j=0;j<5;j++)ship(0,373,.45*j,{baseY:365,trainer:true,silent:true});
     else squad(0,5,372,-32,.43);
     break;
    case 'wing':for(let k=-2;k<=2;k++)ship(0,373+k*82,.29*Math.abs(k),{silent:k!==0});break;
    case 'pair':cross(0,3,127,.46);break;
    case 'dart':squad(1,5,218,65,.44);break;
    case 'guard':ship(2,350);pair(0,178,.53);pair(0,178,1);break;
    case 'pincer':pair(2,155);squad(1,4,373,0,.3,.79);break;
    case 'crown':ship(2,385);cross(1,3,189,.38);break;
    case 'swarm':squad(3,6,183,23,.33);break;
    case 'twin':pair(2,170);cross(3,2,100,.51);break;
    case 'sting':pair(3,193);pair(3,180,.46);pair(3,165,.92);ship(2,370,1.4);break;
    case 'hive':ship(2,239);squad(3,5,483,21,.26,.6);break;
    case 'mine':ship(5,213);ship(5,500,.8);squad(0,4,351,14,.31,.9);break;
    case 'stinger':ship(5,380);pair(3,223,.38);cross(1,2,104,.48);break;
    case 'tide':ship(4,282);squad(0,5,514,-14,.24);break;
    case 'ripple':pair(4,140,.1,.9);squad(3,3,380,0,.43,.88);break;
    case 'reef':pair(5,172,0,.25);ship(4,370,.32);cross(1,2,148,.44);break;
    case 'shoal':squad(4,3,195,177,.53);pair(3,215,1.12);break;
    case 'line':ship(6,374);squad(1,6,239,46,.26,.36);break;
    case 'ember':ship(7,257);squad(3,5,493,-13,.37);break;
    case 'press':pair(7,176,0,.62);squad(1,4,373,0,.26,.92);break;
    case 'rail':pair(6,152);squad(0,5,383,-10,.29,.36);break;
    case 'glass':ship(8,375);cross(1,3,188);break;
    case 'reflection':pair(8,166,0,.37);ship(5,377,.94);break;
    case 'bloom':pair(8,180);ship(4,398,.74);cross(1,2,180);break;
    case 'wave':squad(8,3,178,160,.55);squad(3,4,570,-72,.41,.6);break;
    case 'crystal':ship(6,246);ship(8,469,.41);squad(1,5,571,-30,.26,.75);break;
    case 'gate':pair(6,215);pair(8,103,.72);ship(5,362,1.7);break;
    case 'shards':cross(9,4,207,.42);break;
    case 'lance':squad(9,5,149,35,.37);ship(6,523,.28);break;
    case 'mist':pair(4,137);cross(9,3,209,.41);break;
    case 'frost':ship(7,390);cross(9,3,166,.46);ship(8,180,1.69);break;
    case 'ribbon':squad(9,7,205,58,.32);pair(8,161,1.37);break;
    case 'beetle':cross(11,4,172,.46);break;
    case 'altar':ship(10,364);cross(11,3,194,.36);break;
    case 'spiral':pair(10,125,.25,.47);squad(3,4,252,54,.38,.78);break;
    case 'pack':squad(11,5,138,46,.34);squad(9,4,579,-32,.36,.54);break;
    case 'hymn':ship(10,225);ship(6,506,.4);squad(11,5,461,-53,.36,.75);break;
    case 'swing':squad(12,3,225,148,.6);cross(11,2,176,.47);break;
    case 'tick':pair(12,178);ship(6,387,.68);cross(9,2,228,.55);break;
    case 'knight':ship(13,262);squad(9,5,463,21,.34);ship(12,521,.84);break;
    case 'flare':pair(13,205,0,.64);squad(11,5,318,31,.34,.61);break;
    case 'dawn':ship(13,348);pair(12,137,.59,.45);cross(9,3,179,.42);break;
    case 'helix':pair(14,115,0,.72);cross(11,3,202,.48);break;
    case 'choir':ship(14,214);ship(10,521,.5);squad(9,5,413,-26,.39,.85);break;
    case 'ring':ship(15,368);cross(1,4,202,.43);break;
    case 'fleet':pair(13,190,.11,.44);ship(14,353,.94);cross(9,2,180,.55);break;
    case 'orbital':pair(12,174);ship(15,360,.91);cross(1,2,168,.4);break;
    case 'ascension':ship(15,382);pair(14,210,.68,.4);cross(9,3,195,.42);break;
   }
  }
  return {i:g.i,last:-1,n:0,list:list.sort((a,b)=>a.at-b.at)};
 }
 function wave(g,dt){
  let q=g.scoreWaves;
  if(!q||g.i!==q.i||g.time<q.last)q=g.scoreWaves=schedule(g);
  q.last=g.time;
  while(q.n<q.list.length&&q.list[q.n].at<=g.time){
   const a=q.list[q.n++];
   g.spawn(a.kind,1294+r[a.kind],a.y,a.opts);
  }
 }
 // Enemies withdraw left. Fighters stop tracking before crossing the player.
 function move(g,e,dt){
  const t=e.t,k=e.kind,f=Math.round(t*60),j=g.i,h=e.phase,d=e.dir||1;
  const y0=e.baseY??(e.baseY=e.y),v=1+j*.045;
  function drift(speed,amp,w){e.x-=dt*speed*v;e.y=y0+amp*sin(t*w+h)}
  function hold(x,seconds,amp,w){
   e.x=t<1.33?x+(1294+r[k]-x)*(1-t/1.33)**2:x-Math.max(0,t-seconds)*244*v;
   e.y=y0+amp*sin(w*t+h);
  }
  switch(k){
   case 0:drift(193,e.trainer?7:45,1.88);break;
   case 1:drift(299,23,2.15);break;
   case 2:hold(1020,3.9,55,1.55);break;
   case 3:
    if(f<67||e.diveY==null)e.diveY=clamp(g.p.y-y0,-185,185);
    e.y=y0+e.diveY*clamp((t-1.1)*.68,0,1)+40*sin(3*t+h);
    e.x-=dt*v*(t<1.48?178:324);break;
   case 4:hold(958,3.8,96,1.5);break;
   case 5:hold(763,2.95,24,2.6);break;
   case 6:hold(1048,3.8,0,0);break;
   case 7:hold(1030,4.1,80,1.63);break;
   case 8:hold(952,3.3,66,2);break;
   case 9:
    e.x-=dt*v*251;
    e.y=y0+d*180*sin(1.3*t-.7)*sin(Math.min(pi,t*.87));break;
   case 10:hold(1002,4.44,69,2.26);break;
   case 11:drift(181,98,2.4);break;
   case 12:hold(956,4,115,1.85);break;
   case 13:hold(1010,4.35,70,1.5);break;
   case 14:hold(984,4.12,104,1.66);break;
   case 15:hold(1044,6,133,1.15);break;
  }
  e.y=clamp(e.y,66+r[k],693-r[k]);
  const x=e.x-r[k]*.65,y=e.y,a=aim(g,x,y),speed=158+j*13;
  if(e.silent||x<205||x>1275||Math.hypot(g.p.x-x,g.p.y-y)<125)return;
  let n;
  switch(k){
   case 0:if(note(f,110))g.bullet(x,y,a,speed,7,0);break;
   case 1:if(j&&note(f,58))g.bullet(x,y,pi,213+j*12,6,1);break;
   case 2:if(note(f,76,j===0?94:69,j===0?2:3))split(g,x,y,a,j<3?3:5,.19,speed,8,0);break;
   case 3:if(note(f,69,16,2))g.bullet(x,y,a,speed+66,6,1);break;
   case 4:if((n=note(f,69,83,3)))split(g,x,y,pi,7,.31,speed-18,7,2,{turn:d*(n%2?-.16:.16)});break;
   case 5:if(note(f,107))halo(g,x,y,16,a,165,8,3,{delay:.36,accel:17});break;
   case 6:if(note(f,80))g.beam(x,y,pi,23,1.28,.84,1);break;
   case 7:if((n=note(f,74,76,3)))split(g,x,y,pi,6,.241,93,10,3,{accel:84,delay:.23});break;
   case 8:if((n=note(f,61,22,6))){
    const a1=pi+d*.39*cos(n*.91);
    split(g,x,y,a1,3,.17,speed+9,6,2,{turn:-.12*d});
   }break;
   case 9:if(note(f,79))split(g,x,y,a,2,.14,speed+93,6,1);break;
   case 10:if((n=note(f,58,44,5)))halo(g,x,y,18,pi+n*.119*d,speed-48,7,2);break;
   case 11:if(note(f,56,37,3))split(g,x,y,pi,3,.22,speed,7,0,{turn:.105*d});break;
   case 12:if((n=note(f,75,36,5)))halo(g,x,y,12,n*pi/12,111,8,1,{delay:.32,accel:74});break;
   case 13:
    if(note(f,70))g.beam(x,y,a,19,1.24,.6,0);
    if(note(f,153,31,4))split(g,x,y,a,6,.21,speed,7,1);break;
   case 14:if((n=note(f,50,6,28)))split(g,x,y,pi+.54*sin(.28*n)*d,2,.31,268,6,0);break;
   case 15:
    if((n=note(f,65,77,4)))split(g,x,y,pi+(n%2?.06:0),14,.115,221,9,2);
    if(note(f,110,99,3))split(g,x,y,a,5,.11,337,6,1);break;
  }
 }
 // Wall of individual tracers with a readable, moving opening. The forewarning
 // and size of each opening allow a player to change lanes even in focus mode.
 function screen(g,gap,half,dy,speed,color,delay=.53){
  for(let y=67;y<=692;y+=dy)
   if(Math.abs(y-gap)>half)g.bullet(1243,y,pi,speed,8,color,{delay});
 }
 const lengths=[292,289,317,328,304,316,323,335,313];
 const rates=[.64,.99,.69,.47,.82,1.15,.92,.86,.96];
 // A fresh phase should reveal a new motif even to a maxed-out ship.
 const reprises=[1,1,1,1,1,2,2,2,2];
 function boss(g,e,dt){
  const i=g.i,t=e.t,f=Math.round(t*60),k=rates[i];
  e.x=1028+54*cos(t*.91+i)+26*sin(t*1.53)+Math.max(0,1-t/2)**2*(392-54*cos(i));
  e.y=360+Math.min(t/2,1)*((i===3?91:i===5?184:145)*sin(t*k)+38*sin(t*k*.59));
  if(f<120)return;
  if(e.hp<=e.max*.5&&e.flipTick==null)e.flipTick=f;
  const rage=e.flipTick!=null;
  const clock=rage?f-e.flipTick-84:f-120;
  if(clock<0)return;
  const L=lengths[i],bar=Math.floor(clock/L),act=(bar+(rage?reprises[i]:0))%3,u=clock%L;
  const b=act===0,c=act===1,z=act===2,d=bar%2?-1:1;
  const x=e.x-e.r*.52,y=e.y,a=aim(g,x,y),speed=165+14*i+(rage?21:0);
  let n;
  switch(i){
   // Brineclaw • The red center shot teaches tracking, then each pincer
   // marks a rail and the two meet in a loosely woven crossfire.
   case 0:
    if(b&&(n=note(u,21,63,4))){
     split(g,x,y,a,rage?5:3,.184,speed,8,0);
     if(rage)g.bullet(x,y,pi,212,9,1,{delay:.27});
    }
    if(c){
     if(note(u,6)){
      for(let s of [-1,1])g.beam(x,y+s*103,pi,23,1.55,.7,1);
     }
     if(note(u,123,60,3))split(g,x,y,a,3,.225,speed+5,8,0);
    }
    if(z&&note(u,22))g.beam(x,y,a,21,1.65,.46,1);
    if(z&&(n=note(u,22,46,6))){
     for(let s of [-1,1])split(g,x,y+s*75,pi+s*.16*sin(n*.65),rage?3:2,.26,speed,7,s<0?0:1);
    }
    break;
   // Hornet • Alternating stingers, clusters of six and a chasing tail.
   case 1:
    if(b&&(n=note(u,6,13,20))){
     const s=n%2?1:-1;
     g.bullet(x,y+s*41,a+s*(.08+.22*cos(n*.72)),speed+55,7,1);
     if(rage&&n%3===0)split(g,x,y,pi,5,.246,speed,8,0);
    }
    if(c&&(n=note(u,22,52,5))){
     for(let j=0;j<6;j++){
      const w=j*pi/3+n*.154;
      g.bullet(x+50*cos(w),y+50*sin(w),a+w*.035-.1,speed+29,9,1,{delay:.25});
     }
     if(rage)split(g,x,y,a,4,.347,speed-24,7,0);
    }
    if(z){
     if((n=note(u,18,41,7)))split(g,x,y,pi+.39*sin(n*.84),5,.17,speed,7,0);
     if(note(u,50,54,4))split(g,x,y,a,rage?3:1,.178,319,7,1,{delay:.26});
    }
    break;
   // Nautilus • Three currents of opposite handedness roll past the ship.
   case 2:
    if(b&&(n=note(u,1,12,24))){
     halo(g,x,y,rage?8:6,n*.169*d,speed-10,7,2,{turn:d*.084});
     if(n%6===1)g.bullet(x,y,a,speed+35,9,0);
    }
    if(c&&(n=note(u,13,44,7))){
     for(let s of [-1,1])split(g,x,y+s*66,pi+s*.28,5,.226,speed-16,8,s===1?0:2,{turn:-s*.167});
     if(rage&&n%2===0)split(g,x,y,a,3,.135,254,8,1);
    }
    if(z&&(n=note(u,12,10,29))){
     for(let s of [-1,1]){
      let angle=pi+s*(.42+.47*sin(n*.205));
      g.bullet(x,y,angle,speed+3,9,0,{turn:-s*.18});
      if(rage)g.bullet(x,y,angle-.19*s,speed-28,7,2,{turn:-s*.12});
     }
    }
    break;
   // Forge • Foundry pistons drive the pilot into one lane at a time.
   case 3:
    if(b){
     if((n=note(u,1,101,3)))for(let j=0;j<4;j++)
      g.beam(1244,91+(n%2?0:77)+j*155,pi,28,1.12,.44,1);
     if(note(u,63,44,6))split(g,x,y,a,rage?5:3,.245,speed,8,3);
    }
    if(c){
     if((n=note(u,10,78,4)))screen(g,366+d*155*cos(n*.87),rage?67:92,25,248,3);
     if(note(u,22,65,4))split(g,x,y,a,rage?4:2,.268,172,7,1);
    }
    if(z){
     if(note(u,1,126,2))g.beam(x,y,a,32,1.43,.76,3);
     if((n=note(u,18,36,8)))split(g,x,y,pi+sin(n*.57)*.21,rage?11:8,.16,110,9,1,{accel:62});
    }
    break;
   // Prism • Rotating petals fold under each other. The second act
   // illuminates a safe diamond, drawn by converging warning beams.
   case 4:
    if(b&&(n=note(u,0,9,32))){
     for(let s of [-1,1])halo(g,x,y,rage?8:6,s*n*.159+bar*.18,speed+s*22,7,s===1?0:2);
    }
    if(c){
     if((n=note(u,9,138,2))){
      const y1=334+79*n;
      for(let s of [-1,1]){
       g.beam(1240,y1+s*228,pi+s*.161,21,1.45,.57,2);
       g.beam(1240,y1-s*119,pi-s*.31,21,1.45,.57,2);
      }
     }
     if(note(u,32,32,8))split(g,x,y,a,rage?5:3,.178,speed+38,7,1);
    }
    if(z&&(n=note(u,0,7,39))){
     const theta=sin(n*.19)*.61;
     for(let s of [-1,1])split(g,x,y+s*36,pi+s*theta,rage?3:2,.191,speed-18,7,s===1?2:0,{turn:-s*.067});
    }
    break;
   // Icewyrm • Icicle lances accelerate through a broken curtain of frost.
   case 5:
    if(b){
     if((n=note(u,0,63,5)))screen(g,366+d*149*sin(.94*n),rage?64:85,29,234,2);
     if((n=note(u,28,27,10)))split(g,x,y,a,rage?4:3,.132,124,7,1,{accel:131});
    }
    if(c&&(n=note(u,1,8,36))){
     let dir=pi+d*sin(n*.251)*.53;
     split(g,x,y,dir,3,.163,126,6,1,{accel:99});
     if(rage||n%2)g.bullet(x,y,2*pi-dir,speed-41,9,2);
    }
    if(z){
     if(note(u,1,93,3))for(let s of [-1,1])g.beam(x,y,a+s*.112,21,1.04,.43,1);
     if((n=note(u,0,21,14)))split(g,x,y,pi+.06*(n%2),rage?12:9,.139,speed-27,7,0);
    }
    break;
   // Idol • Each eye focuses independently. A closed flower can be threaded
   // at the seams before its petals fully unfurl.
   case 6:
    if(b&&(n=note(u,0,9,34))){
     let j=(n-1)%5,w=j*tau/5+t*.74,ex=x+81*cos(w),ey=y+81*sin(w);
     split(g,ex,ey,aim(g,ex,ey),3,.175,speed+j*12,7,1,{delay:.1*j});
     if(n%(rage?2:3)===0)halo(g,x,y,17,n*.117,speed-36,8,2);
    }
    if(c&&(n=note(u,6,23,13))){
     for(let j=-4;j<=4;j++){
      const sign=j%2?1:-1;
      g.bullet(x,y,pi+j*.224+sign*.092*cos(n*.48),203+sign*27,8,sign<0?2:0,{turn:.114*sign*d});
     }
     if(rage)split(g,x,y,a,3,.092,speed+67,6,1);
    }
    if(z){
     if((n=note(u,0,82,4)))for(let j=0;j<4;j++){
      let ex=x-112,ey=138+j*148;
      halo(g,ex,ey,rage?17:13,n*.193,speed-30,7,0,{delay:.36});
     }
     if(note(u,31,38,7))split(g,x,y,a,4,.225,speed+66,7,1);
    }
    break;
   // The Astrarium • The hour hand signals a lane. The minute and second
   // hands trace faster, interleaving arcs around the pendulum.
   case 7:
    if(b){
     if((n=note(u,0,13,24))){
      const ang=n*pi/12*d;
      halo(g,x,y,12,ang*.46,208,8,1);
      if(n%2||rage)halo(g,x,y,12,-ang*.29,259,6,0);
     }
     if(note(u,6,91,3))g.beam(x,y,a,18,1,.4,1);
    }
    if(c&&(n=note(u,1,7,45))){
     for(let s of [-1,1]){
      const w=n*.126*s,ex=x+105*cos(w),ey=y+105*sin(w);
      split(g,ex,ey,pi+.57*sin(w),rage?3:2,.139,speed+s*24,7,s===1?0:1);
     }
     if(n%6===1)split(g,x,y,a,5,.181,301,8,2);
    }
    if(z){
     if((n=note(u,2,90,4))){
      for(let j=0;j<3;j++)g.beam(1247,116+j*205+(n%2?95:0),pi,22,1.03,.35,1);
     }
     if((n=note(u,6,11,28)))split(g,x,y,pi+d*.3*sin(n*.26),rage?9:6,.172,speed-39,7,2,{turn:.079*d});
    }
    break;
   // Seraph • Two articulated wings inscribe ribbons in the air. Wait for
   // the wings to part, slip through the gates, then ride the final spiral.
   case 8:
    if(b){
     if((n=note(u,0,6,50)))for(let s of [-1,1]){
      const w=.29*n,ey=y+s*(93+53*cos(w)),ang=pi+s*(.29+.52*sin(w));
      split(g,x,ey,ang,rage?4:3,.119,speed+17*s,7,s<0?3:2,{turn:-.14*s});
     }
     if(note(u,9,59,5))split(g,x,y,a,rage?7:5,.182,328,7,1);
    }
    if(c){
     if((n=note(u,0,56,6))){
      const gap=368+sin(n*.96)*d*148;
      screen(g,gap,rage?75:89,23,282,1,.46);
      if(n%2===0)for(let s of [-1,1])g.beam(1243,gap+s*158,pi,21,1.29,.47,3);
     }
     if((n=note(u,1,10,30)))halo(g,x,y,rage?18:13,.145*n*d,221,7,2);
    }
    if(z){
     if((n=note(u,1,6,50))){
      for(let s of [-1,1]){
       const dir=pi+s*n*.124+.09*sin(n*.38);
       halo(g,x,y,rage?14:11,dir,speed-32+s*19,7,s<0?0:2,{turn:.053*s});
      }
     }
     if(rage&&note(u,0,101,3))g.beam(x,y,a,26,1.19,.47,1);
     if(note(u,17,38,8))split(g,x,y,a,5,.143,346,7,1);
    }
    break;
  }
 }
 return {wave,move,boss,hp,r};
})();
