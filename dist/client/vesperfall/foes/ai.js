/* Vesperfall • the twelve seals
 * Arena coordinates are local to a single 480 by 270 chamber. Each encounter
 * has a score of moves. Targets commit before the warning appears, and all
 * damaging volumes are drawn and simulated from the same geometry.
 */
window.Wardens=(()=>{
'use strict';
const names=['Garan, the Bell Hound','Meliai, Root Matron','Nym, Keel Singer','Oros, the Brass Bull',
 'Iskra, Tithe Raven','Argus of the Veil','Thalos, Rime Stag','Veyra, Glass Gorgon',
 'Ceto, the Gut of Night','Iven, King of Cinders','Azem, the Pale Rider','Lucifer, First of Dawn','Ader'];
const rects=[
 [[2,2,252,201],[258,2,252,235],[514,2,252,252],[770,2,252,236],[2,258,252,231],[258,258,252,237],[514,258,252,251],[770,258,252,249],[2,514,252,249],[258,514,252,237],[514,514,252,246],[770,514,252,239]],
 [[2,2,252,186],[258,2,252,239],[514,2,248,252],[770,2,233,252],[2,258,252,216],[258,258,218,252],[514,258,252,207],[770,258,252,242],[2,514,239,252],[258,514,252,180],[514,514,217,252],[770,514,252,231]],
 [[2,2,252,126],[258,2,252,170],[514,2,252,251],[770,2,252,180],[2,258,252,157],[258,258,252,156],[514,258,234,252],[770,258,252,221],[2,514,252,138],[258,514,252,167],[514,514,252,158],[770,514,252,208]]
];
const sheets=[new Image(),new Image(),new Image()];
const ready=Promise.all(sheets.map((im,i)=>new Promise((ok,fail)=>{
 im.onload=ok;im.onerror=fail;im.src=['foes/wardens.webp','foes/crest.webp','foes/break.webp'][i];
})));
const health=[34,75,90,96,148,152,170,200,221,240,295,327,220];
const size=[73,98,87,94,83,87,95,96,110,99,100,119,38];
// scale changes in anticipation drawings account for horns lowering, raised
// axes, wings closing, etc., keeping the torso at a consistent scale.
const spread=[.90,1,1,1.14,.96,1.04,.87,1,1.06,.82,1.18,1,1];
const widths=[59,62,50,63,52,52,65,58,68,74,66,68,22];
const hue=['#ff7249','#97f46e','#65ebfb','#ff9442','#ffbe42','#dc8bff','#87e0ff','#52ffd2','#fd68ae','#ff9737','#c3a4ff','#ffdc75','#ff5474'];
const score=[
 ['knell','pounce','knell','rush','pounce'],
 ['rose','briar','garden','briar'],
 ['tide','song','dive','chorus'],
 ['hammer','stampede','forge','hammer'],
 ['tithe','swoop','gilt','tithe','swoop'],
 ['gaze','dust','sky','wing'],
 ['stampede','rime','vault','snow'],
 ['glass','viper','jade','statues'],
 ['maw','flood','breach','foam'],
 ['suns','pounce','scepter','pyre','rush'],
 ['lance','riders','charge','rain','charge'],
 ['wings','judgment','glory','dive','fall','storm'],
 ['lash','evade','cut','lash','echo','vault','cut']
];
// A broken seal changes the cadence as well as the sprite effects.
const broken=[
 ['rush','knell','pounce','knell'],
 ['garden','briar','rose','briar'],
 ['chorus','song','tide','dive'],
 ['forge','stampede','stampede','hammer'],
 ['swoop','gilt','tithe','gilt'],
 ['wing','gaze','dust','sky','gaze'],
 ['snow','stampede','vault','rime','stampede'],
 ['jade','glass','statues','viper','glass'],
 ['breach','foam','maw','flood','maw'],
 ['pyre','suns','rush','scepter','pounce'],
 ['charge','riders','rain','lance','riders'],
 ['fall','storm','judgment','dive','wings','glory','judgment'],
 ['evade','lash','echo','cut','lash','rite','vault','rite']
];
// Invocation, warning time, active time, recovery, optional motion.
const moves={
 knell:['Bell toll',.82,.33,1.32],
 pounce:['Pounce',.76,.86,1.26,'jump'],
 rush:['Red hunt',.93,1.08,1.15,'run'],
 rose:['Rose thorns',.84,.37,1.15],
 briar:['Briar fan',.68,.36,1.12],
 garden:['Wild orchard',.8,.48,1.12],
 tide:['Undertow',.8,.6,1.06],
 song:['High song',.96,.31,.98],
 dive:['Plummet',.81,1.02,.94,'jump'],
 chorus:['Siren choir',.76,.77,.97],
 hammer:['Axe fall',.88,.32,1.16],
 stampede:['Stampede',.78,.92,1.16,'run'],
 forge:['Ironworks',.77,.45,1.08],
 tithe:['Coin rain',.81,.38,.96],
 swoop:['Talon dive',.74,.95,.99,'swoop'],
 gilt:['Gold fever',.64,.53,.95],
 gaze:['Evil eye',.93,.38,1.1],
 dust:['Moon dust',.68,.3,1.02],
 sky:['Star chart',.82,.42,1],
 wing:['Wingbeat',.73,1.05,.97,'swoop'],
 rime:['Hoarfrost',.75,.45,.97],
 vault:['Vault',.63,.87,.96,'jump'],
 snow:['Whiteout',.77,.44,1.12],
 glass:['Glass needles',.71,.49,1.02],
 viper:['Serpent rush',.7,.87,1.03,'run'],
 jade:['Stone gaze',.77,.35,1.03],
 statues:['Fallen idols',.86,.61,.93],
 maw:['Black jaws',.9,.44,1.02],
 flood:['Rising tide',.8,.36,1.05],
 breach:['Breach',.71,.94,.99,'jump'],
 foam:['Sea foam',.7,.44,.96],
 suns:['Twin suns',.66,.43,.97],
 scepter:['Golden edict',.86,.36,.96],
 pyre:['Coronation',.83,.54,.92],
 lance:['Lance',.74,.77,1,'run'],
 riders:['Procession',.78,.39,.91],
 charge:['Spectral ride',.81,1.02,.97,'jump'],
 rain:['Falling stars',.74,.41,.98],
 wings:['Six wings',.75,.65,.9],
 judgment:['Judgment',.93,.36,.95],
 glory:['Glory',.86,.39,.93],
 fall:['Heavenfall',.9,.55,.95],
 storm:['Morningstar',.68,.49,1],
 lash:['Scourge',.61,.23,.86],
 evade:['Feint',.52,.52,.59,'jump'],
 cut:['Nightfall',.63,.66,.81,'run'],
 echo:['Afterimage',.78,.47,.86],
 rite:['Red rite',.67,.4,.74]
};
const floor=226,pi=Math.PI,clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const wings=i=>i===4||i===5||i===11;
// Dip into a low pass, then sail behind the player's shoulder.
function sweep(u){return 18*Math.sin(pi*u)-33*Math.sin(2*pi*u)}
function pursue(b,p,dt){
 if(b.i!==12)return 'idle';
 const d=p.x-b.x;
 b.face=d>=0?1:-1;
 if(Math.abs(d)>87){
  b.x=clamp(b.x+(b.phase?139:113)*dt*b.face,16,464);
  return 'run'
 }
 return 'idle'
}
function ground(b){
 return floor-(wings(b.i)?16+5*Math.sin(b.time*3):0)
}
function make(i){
 const h=size[i],hp=health[i];
 const b={i,x:366,y:floor,w:widths[i],h:Math.floor(h*.85),height:h,hp,max:hp,face:-1,color:hue[i],
  time:0,flash:0,beats:0,bolts:[],path:[],zones:[],seq:0,key:'',clock:0,phase:0,pose:'idle',poseTime:0,cool:1.22};
 if(i===12)b.h=h;
 b.y=ground(b);return b
}
function plan(b,p,api){
 const angry=b.hp<=b.max*.5,set=angry?broken[b.i]:score[b.i];
 if(angry&&!b.phase){
  b.phase=1;b.beats=0;api.fx(b.x,b.y-b.h/2,b.color,23);api.sound('chime')
 }
 let key=set[b.beats++%set.length];
 if(key==='lash'&&Math.abs(b.x-p.x)>143)key='rite';
 b.key=key;b.seq++;
 const [name,wind,active,recovery,move]=moves[key];
 b.name=name;b.wind=wind;b.active=active;b.cool=recovery*(angry?.79:1);
 b.stage='wind';b.clock=-wind;b.move=move;b.face=p.x>=b.x?1:-1;
 b.from=b.x;b.to=b.x;b.zones=[];b.path=[];
 const margin=Math.max(47,b.height*.63);
 const target=clamp(p.x,16,464),f=b.face,x=b.x,edge=f===1?480-margin:margin;
 const area=(cx,width,top=0,bottom=floor,delay=0,duration=.29,kind='pillar')=>{
  const a=clamp(cx-width*.5,0,480),z=clamp(cx+width*.5,0,480);
  if(z>a)b.zones.push({x:a,w:z-a,y:top,h:bottom-top,delay,duration,kind})
 };
 const teeth=(count,gap,width,height,stagger)=>{for(let j=-count;j<=count;j++)
  area(target+j*gap,width,floor-height,floor,Math.abs(j)*stagger,.32,'teeth')};
 const low=()=>area(240,480,213,225,0,.25,'beam');
 const high=()=>area(240,480,188,198,0,.35,'beam');
 if(move){
  const along=Math.min(Math.abs(edge-x),Math.max(105,Math.abs(target-x)+52));
  b.to=move==='jump'&&key!=='charge'&&key!=='dive'?clamp(x+f*along,margin,480-margin):edge;
  if(Math.abs(b.to-b.x)<88){b.to=x>240?margin:480-margin;b.face=Math.sign(b.to-x)}
  if(key==='evade'){b.to=clamp(x+Math.sign(240-x||1)*155,44,436);b.face=Math.sign(b.to-x)}
  b.arc=key==='evade'?59:key==='charge'?78:key==='breach'?99:85;
  const landing=active-.03;
  if(move==='jump'&&key!=='evade'){
   area(b.to,['pounce','vault'].includes(key)?78:105,201,226,landing,.19,'teeth')
  }
 }
 switch(key){
 case 'rose':teeth(1,101,34,73,.13);break;
 case 'garden':teeth(4,115,40,61,.13);break;
 case 'song':case 'gaze':case 'scepter':high();break;
 case 'hammer':area(x+76*f,142,157,226,0,.21,'teeth');break;
 case 'forge':teeth(2,93,35,58,.17);break;
 case 'tithe':case 'sky':case 'rain':
  for(let i=-4;i<=4;i++)area(target+i*98,27,69,floor,.09*Math.abs(i),.25);
  break;
 case 'rime':teeth(3,101,45,66,.11);break;
 case 'jade':if((b.beats-1)%2===0&&angry)low();else high();break;
 case 'statues':teeth(3,106,42,115,.15);break;
 case 'maw':area(target,97,126,floor,0,.34,'teeth');break;
 case 'flood':case 'glory':low();break;
 case 'pyre':teeth(5,88,35,87,.1);break;
 case 'judgment':if(angry&&b.beats%7===0)low();else high();break;
 case 'fall':for(let i=-4;i<=4;i++)area(target+105*i,48,41,floor,.13*Math.abs(i),.3);break;
 case 'lash':area(x+69*f,136,185,211,0,.19,'chain');break;
 case 'echo':teeth(4,98,44,87,.11);break;
 }
 b.aim=Math.atan2(p.y-17-(b.y-b.h*.56),p.x-(b.x+f*b.w*.3));
 b.casts=[];prepareShots(b);
}
function release(b,api){
 const k=b.key,f=b.face,x=b.x,y=b.y;
 api.sound(k==='knell'?'chime':b.move?'dash':b.zones.length?'boom':'shot');
 if(b.zones.length)api.shake(1.8);
 api.fx(x+f*b.w*.32,y-b.h*.55,b.color,9);
 b.bolts.push(...b.casts);b.casts=[]
}
function prepareShots(b){
 const k=b.key,f=b.face,x=b.x,y=b.y,a=b.phase;
 function shot(x,y,dx,dy,r=5,extra={}){
  b.casts.push({x,y,dx,dy,r,age:0,origin:y,kind:k,...extra})
 }
 const straight=(v,h=14,r=6,offs=0)=>shot(x+f*offs,floor-h,f*v,0,r);
 const fan=(n,v,spread=.28,extra={})=>{
  const aim=clamp(Math.atan2(Math.sin(b.aim),f*Math.cos(b.aim)),-.98,.49);
  for(let i=0;i<n;i++){
   const t=aim+(i-(n-1)/2)*spread;
   shot(x+f*b.w*.28,y-b.h*.54,f*Math.cos(t)*v,Math.sin(t)*v,5,extra)
  }
 };
 switch(k){
 case 'knell':straight(130,14,8,23);if(a)straight(130,14,6,-23);break;
 case 'briar':fan(a?5:3,115,.33,{spikes:true});break;
 case 'tide':straight(160,13,7,20);straight(160,13,6,-46);break;
 case 'chorus':fan(a?5:3,136,.3,{wave:8});break;
 case 'hammer':if(a)straight(130,11,7,71);break;
 case 'gilt':fan(a?6:4,137,.32,{coin:true});break;
 case 'dust':fan(a?7:5,112,.38,{wave:11});break;
 case 'snow':for(let j=0;j<3;j++)shot(x,189-j*27,f*141,25,6,{spikes:true});break;
 case 'glass':fan(a?5:3,165,.28,{spikes:true});break;
 case 'foam':fan(5,120,.44,{bounce:1});break;
 case 'suns':for(let j=0;j<2+a;j++)shot(x-f*j*85,173,f*134,-60,8,{gravity:430,bounce:2});break;
 case 'riders':for(let j=0;j<2+a;j++)straight(180,j===1?37:13,7,12-j*134);break;
 case 'wings':fan(6,139,.32,{spikes:true});break;
 case 'storm':fan(a?7:5,165,.3,{bounce:1});break;
 case 'rite':fan(a?3:1,197,.31,{spikes:true});break;
 }
}
function step(b,dt,p,api){
 if(b.hp<=0)return;
 b.time+=dt;b.flash=Math.max(0,b.flash-dt);
 let pose='idle';
 if(!b.key){
  b.y=ground(b);b.face=p.x>b.x?1:-1;pose=pursue(b,p,dt);
  if((b.cool-=dt)<=0)plan(b,p,api);
 }else{
  const last=b.clock;b.clock+=dt;
  if(b.clock<0)pose='wind';
  else{
   if(last<0){b.stage='act';release(b,api)}
   const u=clamp(b.clock/b.active,0,1);
   pose=b.move==='run'?'dash':'lash';
   if(b.move&&b.stage==='act'){
    b.path.push({x:b.x,y:b.y});
    if(b.path.length>12)b.path.shift();
    b.x=b.from+(b.to-b.from)*u;
    b.y=ground(b);
    if(b.move==='jump'){b.y-=b.arc*4*u*(1-u);pose=u<.5?'rise':'fall'}
    if(b.move==='swoop')b.y=Math.min(floor,ground(b)-sweep(u));
   }
   if(b.clock>=b.active&&b.stage==='act'){
    if(b.move==='jump'){
     api.fx(b.x,b.y,b.color,14);api.shake(2.2);api.sound('boom')
    }
    b.stage='rest';b.path=[]
   }
   if(b.stage==='rest'){
    pose=pursue(b,p,dt);b.y=ground(b);
    if(b.clock>b.active+.23)b.face=p.x>=b.x?1:-1
   }
   if(b.clock>=b.active+b.cool)plan(b,p,api)
  }
 }
 b.poseTime=pose===b.pose?b.poseTime+dt:0;b.pose=pose;
 const ph=p.crouch?21:33,px=p.x,py=p.y;
 function touch(l,t,w,h){return px+6>l&&px-6<l+w&&py>t&&py-ph<t+h}
 const contact=b.w*(b.stage==='act'?.73:.57);
 if(touch(b.x-contact*.5,b.y-b.h*.86,contact,b.h*.86-3))api.hit(b.x,1);
 for(const z of b.zones){
  const age=b.clock-z.delay;
  if(age>=0&&age<z.duration&&touch(z.x,z.y,z.w,z.h))api.hit(b.x,1)
 }
 for(let i=b.bolts.length-1;i>=0;i--){
  const q=b.bolts[i];
  q.age+=dt;q.x+=q.dx*dt;q.dy+=(q.gravity||0)*dt;q.y+=q.dy*dt;
  if(q.wave)q.y=q.origin+q.age*q.dy+q.wave*Math.sin(9*q.age);
  if(q.bounce&&q.y>=floor-q.r&&q.dy>0){
   q.y=floor-q.r;q.dy=q.gravity?-175:-q.dy;q.bounce--;api.fx(q.x,q.y,b.color,5)
  }
  const hit=touch(q.x-q.r,q.y-q.r,q.r*2,q.r*2);
  if(hit){api.hit(q.x,1);api.fx(q.x,q.y,b.color,6)}
  if(hit||q.age>5||q.y>floor+9||q.y<0||q.x>750||q.x< -270)b.bolts.splice(i,1)
 }
}


// Light and stagecraft. All drawing is at the game's logical resolution.
// The neutral, preparation and follow-through drawings have separate anchors.
const impact=[.77,.82,1,.87,.82,.78,1.03,.93,.79,.82,.81,.96,1];
function sprite(g,i,x,y,h,face,frame,pose='idle',t=0,flash=0){
 if(i===12){
  Actors.hero(g,x,y,face,flash>.067?'hurt':pose,t,h,true);return
 }
 const im=sheets[frame];
 if(!im.naturalWidth)return;
 const r=rects[frame][i];
 const sh=h*(frame===1?spread[i]:frame===2?impact[i]:1),sw=sh*r[2]/r[3];
 g.save();g.translate(x,y);g.scale(-face,1);
 g.imageSmoothingEnabled=true;
 g.drawImage(im,...r,-sw/2,-sh,sw,sh);
 if(flash>.015){
  g.globalCompositeOperation='lighter';g.globalAlpha*=Math.min(1,flash*10);
  g.drawImage(im,...r,-sw/2,-sh,sw,sh)
 }
 g.restore()
}
function portrait(g,i,x,y,h){sprite(g,i,x,y,h,-1,0)}
const white='#fff8df',dark='#100b1f';
function circle(g,x,y,r,c,stroke=0){
 g.beginPath();g.arc(x,y,r,0,2*pi);
 if(stroke){g.lineWidth=stroke;g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}
}
function glow(g,x,y,r,c,power){
 g.save();g.globalAlpha*=power;
 const l=g.createRadialGradient(x,y,0,x,y,r);
 l.addColorStop(0,c);l.addColorStop(1,c+'00');
 g.fillStyle=l;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
}
function ray(g,x1,y1,x2,y2,c,w=1){
 g.strokeStyle=c;g.lineWidth=w;
 g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()
}
function kite(g,x,y,w,h,c){
 g.beginPath();g.moveTo(x,y-h);g.lineTo(x+w,y);
 g.lineTo(x,y+h);g.lineTo(x-w,y);g.closePath();g.fillStyle=c;g.fill()
}
function seal(g,x,y,r,c,t,n){
 g.save();g.translate(x,y);g.rotate(t);
 circle(g,0,0,r,c,.8);circle(g,0,0,r*.91,c,.5);
 for(let j=0;j<n;j++){
  g.rotate(2*pi/n);
  const a=pi*4/n;
  ray(g,0,-r*.9,Math.sin(a)*r*.9,-Math.cos(a)*r*.9,c,.6);
  kite(g,0,-r,r*.045,r*.1,white)
 }
 g.restore()
}
// Individual light sockets on the three painted stances of each guardian.
// Coordinates are local fractions of the visible frame, facing left.
const sockets=[
 [[.134,.27],[.233,.63],[.188,.36]], // Garan's eye
 [[.088,.24],[.167,.214],[.506,.34]], // Meliai's rose
 [[.13,.09],[.295,.11],[.307,.31]],
 [[.286,.235],[.428,.33],[.301,.365]],
 [[.28,.37],[.35,.33],[.228,.527]],
 [[.186,.552],[.294,.74],[.269,.574]],
 [[.245,.462],[.234,.5],[.428,.202]],
 [[.328,.29],[.436,.25],[.295,.42]],
 [[.255,.241],[.406,.108],[.15,.614]],
 [[.273,.297],[.157,.551],[.181,.414]],
 [[.534,.155],[.439,.202],[.36,.125]],
 [[.49,.133],[.397,.148],[.567,.197]]
];
function glitter(g,b,x,y,f){
 const i=b.i,c=i===1?'#ff6495':b.color;
 const r=rects[f][i],h=b.height*(f===1?spread[i]:f===2?impact[i]:1);
 const p=sockets[i][f],t=b.time;
 const u=x+b.face*(.5-p[0])*h*r[2]/r[3],v=y-h*(1-p[1]);
 const strength=f===1?clamp(1+b.clock/b.wind,0,1):f===2?1-clamp(b.clock/.25,0,1):.16;
 const d=1.4+strength*2+.42*Math.sin(t*6);
 glow(g,u,v,d*3.5,c,.88);
 kite(g,u,v,d*1.25,d*.59,c);kite(g,u,v,d*.46,d*.32,white);
 if(strength>.38){
  const k=(strength-.38)/.62;
  kite(g,u,v,d*(1+3*k),.7,c+'dc');
  kite(g,u,v,d*(.6+1.5*k),.4,white);kite(g,u,v,.37,k*2.8,white)
 }
}
function ellipse(g,x,y,w,h,c){
 g.beginPath();g.ellipse(x,y,w,h,0,0,pi*2);g.fillStyle=c;g.fill()
}
function contact(g,b,sc){
 const lift=clamp((floor-b.y)/95,0,1);
 g.save();g.globalAlpha*=1-lift*.67;
 ellipse(g,b.x,floor+.5,sc*1.35,5.5,'#01051855');
 ellipse(g,b.x,floor,sc,3.3,'#060817ad');
 ellipse(g,b.x,floor-.25,sc*.73,2,'#06071ee0');
 if(b.stage==='wind'){
  const u=1+b.clock/b.wind;
  const w=sc*(.53+u*.66);
  ellipse(g,b.x,floor,w,2.5,b.color+'39');
  for(let i=0;i<10;i++){
   const a=i*.2*pi-u*.93,d=Math.cos(a)*w,f=Math.sin(a)*2.5;
   kite(g,b.x+d,floor+f,.85,1.3,b.color)
  }
 }
 if(b.stage==='rest'&&b.move&&b.clock-b.active<.27){
  const u=clamp((b.clock-b.active)/.27,0,1);
  g.globalAlpha*=1-u;
  for(let i=0;i<12;i++){
   const d=(i%2?1:-1)*sc*(.48+u*(i%7)*.25);
   kite(g,b.x+d,floor-4*u*(1-u)*(1.9+(i*5)%11),1.9-u,1.25,b.color)
  }
 }
 g.restore()
}
// A unique idle accent for each encounter. Only the attack warnings extend
// beyond the actor silhouette into the player's lane.
function aura(g,b){
 const {x,y,time:t,height:h,color:c,i}=b;
 if(i===12)return;
 const a=b.stage==='wind'?clamp(1+b.clock/b.wind,0,1):0;
 g.save();g.globalAlpha*=.61+.28*a;
 // Slow-turning interrupted halo with stars at the tips.
 const halo=i===11||i===5||i===9||b.phase;
 if(halo){
  const radius=h*(.57+.035*Math.sin(t*3)-.06*a),count=i===11?12:i===5?8:6;
  const qx=x,qy=y-h*.55;
  g.save();g.translate(qx,qy);g.rotate(t*(b.phase?-.25:.21));
  for(let j=0;j<count;j++){
   g.rotate(2*pi/count);
   g.strokeStyle=c;g.lineWidth=.59;g.beginPath();g.arc(0,0,radius,.11,2*pi/count-.11);g.stroke();
   kite(g,0,-radius,2,3.5+a*2,c);
   kite(g,0,-radius,.69,1.46,white);
   for(let k=1;k<4;k++){
    const p=k*pi*.5/count;
    ray(g,radius*Math.sin(p),-radius*Math.cos(p),(radius+1.6)*Math.sin(p),-(radius+1.6)*Math.cos(p),c+'bd',.55)
   }
  }
  g.restore();
 }
 const s=6+(b.phase?3:0);
 for(let k=0;k<s;k++){
  const phase=(t*(.47+(k%3)*.071)+k*.618034)%1;
  const w=Math.sin(pi*phase);
  const px=x+Math.sin(k*2.2+phase*1.8)*(b.w*.65+4);
  const py=y-h*phase;
  if(i===1||i===4||i===10||i===11){
   // Falling petals, coins, spectral pennants and dawn feathers.
   g.save();g.translate(px,y-h*(1-phase));g.rotate(2.1*k+3*phase);
   kite(g,0,0,1.55*w,3.5*w,i===1?'#ff6486':c);
   if(i===11)kite(g,-.4,0,.56*w,4.7*w,white);
   if(i===4)kite(g,0,0,.85*w,1.6*w,dark);
   g.restore()
  }else if(i===2||i===8){
   circle(g,px,py,2*w,c,.67);
   kite(g,px-.63,py-.68,.68*w,.54*w,white)
  }else if(i===6||i===7||i===5){
   kite(g,px,py,.73*w,3.7*w,c);
   kite(g,px,py,2.33*w,.62*w,white)
  }else{
   ray(g,px,py,px+1.5*w,py+5*w,c,1);
   kite(g,px,py,1.2*w,1.8*w,white)
  }
 }
 g.restore()
}
function breakLight(g,b){
 const t=clamp(b.flash/.11,0,1);
 if(!t)return;
 const x=b.x+b.face*b.w*.24,y=b.y-b.h*.46,c=b.color;
 g.save();g.globalAlpha*=t;g.translate(x,y);g.rotate(b.face*(b.seq%2?.83:-.83));
 glow(g,0,0,19,c,.55);
 kite(g,0,0,2.65,17+17*t,c);kite(g,0,0,1.1,16+14*t,white);
 kite(g,0,0,15*t,.7,white);circle(g,0,0,2,white);
 for(let j=0;j<7;j++){
  g.rotate(pi*2/7);
  kite(g,0,7+(1-t)*(6+j*1.7),.65,2.75,c)
 }
 g.restore()
}
function tell(g,b){
 const u=clamp(1+b.clock/b.wind,0,1),c=b.color;
 const x=b.x+b.face*b.w*.3,y=b.y-b.h*.56;
 for(const q of b.casts){
  const speed=Math.hypot(q.dx,q.dy);
  // Preview the first half-second of travel, including gravity and waves.
  for(let j=0;j<8;j++){
   const t=(j+u)*10/speed,px=q.x+q.dx*t;
   const py=q.y+q.dy*t+(q.gravity||0)*t*t*.5+(q.wave||0)*Math.sin(9*t);
   if(py>floor||px<0||px>480)break;
   g.save();g.globalAlpha*=.88-.045*j;
   kite(g,px,py,2.4,2.4,dark);kite(g,px,py,1.6,1.6,j%3?c:white);
   g.restore()
  }
 }
 if(!b.move&&!b.zones.length){
  glow(g,x,y,15+u*24,c,.9);seal(g,x,y,23-10*u,c,b.time*4,7);
  circle(g,x,y,2+u*4,white)
 }
 // The dotted path locks before movement begins.
 if(b.move){
  const n=Math.ceil(Math.abs(b.to-b.from)/11);
  for(let j=1;j<=n;j++){
   const k=j/n,wy=b.move==='jump'?b.arc*4*k*(1-k):b.move==='swoop'?sweep(k):0;
   const wx=b.from+(b.to-b.from)*k,r=1.1+1.1*Math.cos(5*k-9*u);
   kite(g,wx,b.y-17-wy,1.5+r,2+r,dark);
   kite(g,wx,b.y-17-wy,.8+r,1+r,j%3===0?white:c)
  }
 }
 // Compact, centered invocation with a shrinking warning timer.
 const beam=b.zones.find(z=>z.kind==='beam');
 const text=b.name.toUpperCase()+(beam?(beam.y>200?'  ·  JUMP':'  ·  DUCK'):'');
 g.save();g.textAlign='center';g.textBaseline='middle';g.font='bold 9px Georgia, serif';
 const w=Math.max(47,g.measureText(text).width*.5+13);
 const band=g.createLinearGradient(240-w-21,0,240+w+21,0);
 band.addColorStop(0,'#0a071c00');band.addColorStop(.2,'#0a071ce6');
 band.addColorStop(.8,'#0a071ce6');band.addColorStop(1,'#0a071c00');
 g.fillStyle=band;g.fillRect(240-w-21,51,2*w+42,18);
 ray(g,240-w,68,240+w,68,c+'55');
 ray(g,240-w*(1-u),68,240+w*(1-u),68,c,1.4);
 for(const s of [-1,1])kite(g,240+w*s,60,2,4,c);
 g.fillStyle=white;g.fillText(text,240,60);g.restore()
}
function warning(g,x,y,w,h,c,u,kind){
 const m=x+w*.5,v=y+h*.5;
 if(kind==='beam'||kind==='chain'){
  g.fillStyle='#100a1e80';g.fillRect(x,y,w,h);
  ray(g,x,y,x+w,y,c);ray(g,x,y+h,x+w,y+h,c);
  ray(g,m-w*.5*u,v,m+w*.5*u,v,c,2);
  for(let j=0;j<Math.ceil(w/21);j++){
   const mx=x+(u*20+21*j)%w;
   kite(g,mx,v,3,2,white)
  }
  return
 }
 const foot=y+h;
 const band=g.createLinearGradient(0,y,0,foot);
 band.addColorStop(0,c+'08');band.addColorStop(.60,c+'11');band.addColorStop(.98,c+'7f');
 g.fillStyle=band;g.fillRect(x,y,w,h);
 ray(g,x,y,x,foot,c+'80',1);ray(g,x+w,y,x+w,foot,c+'80',1);
 ray(g,x,foot-1,x+w,foot-1,c,3);
 ray(g,m-w*u*.5,foot-2,m+w*u*.5,foot-2,white,1.5);
 g.strokeStyle=c;g.lineWidth=.9;
 g.beginPath();g.ellipse(m,foot-2,w*.50,3+u*2,0,0,pi*2);g.stroke();
 const beam=kind==='pillar';
 const mark=beam?y+9+(h-28)*Math.pow(u,3):foot-12-(h-24)*Math.pow(u,2);
 if(w>9){
  if(beam)seal(g,m,y+10,Math.min(13,w*.44),c,u*2,5);
  for(let j=0;j<Math.ceil(w/13);j++){
   const t=(u*1.85+.378*j)%1,k=x+w*((j+.5)/Math.ceil(w/13));
   kite(g,k,beam?y+t*h:foot-t*h,1.1,3,c+'cf')
  }
  kite(g,m,mark,4,8,dark);kite(g,m,mark,3,6,c);kite(g,m,mark,1.5,3,white)
 }
}
// Each eruption grows out of the ground. The side planes and spine are
// drawn separately, rather than extending a symmetric shape below the floor.
function eruption(g,b,z,u){
 const {x,y,w,h}=z,c=b.color,heel=y+h,s=.78+.22*Math.sin(pi*Math.sqrt(u));
 const n=Math.max(1,Math.ceil(w/22)),r=w/n;
 const grad=g.createLinearGradient(0,y,0,heel);
 grad.addColorStop(0,white);grad.addColorStop(.53,c);grad.addColorStop(1,c+'44');
 const thorn=b.i===1,jaw=b.key==='maw',pyre=b.key==='pyre',ice=b.i===6;
 g.fillStyle=grad;
 for(let k=0;k<n;k++){
  const tx=x+r*(.5+k),len=(h-3)*(k%2&&!thorn?.83:1)*s,tilt=k%2?-1:1;
  const hx=tx+tilt*r*.28,hy=heel-len;
  const mx=tx-tilt*r*.25,my=heel-len*.52;
  g.beginPath();g.moveTo(tx-r*.62,heel);g.lineTo(mx-r*.31,my);
  g.lineTo(hx,hy);g.lineTo(mx+r*.28,my);g.lineTo(tx+r*.56,heel);
  g.closePath();g.fillStyle=grad;g.fill();
  ray(g,tx,heel,mx,my,white,2.4);ray(g,mx,my,hx,hy,white,1.1);
  if(thorn){
   for(const t of [-1,1]){
    const tx=mx+t*r*.4,ty=my-len*.23;
    ray(g,mx,my+3,tx,ty,c,2);kite(g,tx,ty,2.5,6,c)
   }
   kite(g,hx,hy+1,4.5,5,'#ff4788');kite(g,hx,hy+1,2,2,white);
  }else if(jaw){
   kite(g,hx,hy+2,2,4,white);kite(g,tx,heel-len*.18,4,7,'#fc57bb')
  }else if(pyre){
   circle(g,hx,hy+7,4,c);circle(g,hx,hy+6,2,white);
  }else{
   kite(g,hx,hy,2,4,c);kite(g,hx,hy,.8,3,white);
   if(ice){ray(g,mx,my,mx+tilt*6,my-9,c,1.7);kite(g,mx+tilt*6,my-9,2.6,6,white)}
  }
 }
 ray(g,x,heel,x+w,heel,c,3);
 ray(g,x,heel-1,x+w,heel-1,white);
 if(jaw){
  // A second set of teeth closes from above.
  for(let i=0;i<n;i++){
   kite(g,x+r*(i+.5),y+4,6,10,c);kite(g,x+r*(i+.5),y+4,3,8,white)
  }
 }
}

function zone(g,b,z){
 const {x,y,w,h,kind,duration}=z;
 const a=b.clock-z.delay;
 if(a>=duration)return;
 const m=x+w*.5,v=y+h*.5,c=b.color;
 g.save();
 if(a<0){
  const u=clamp(1+a/(z.delay+b.wind),0,1);
  g.globalAlpha*=.86+.13*Math.cos(15*a);
  warning(g,x,y,w,h,c,u,kind)
 }else{
  const u=a/duration,s=.8+.2*Math.sin(u*pi);
  g.globalAlpha*=clamp((1-u)*5,0,1);
  if(kind==='chain'&&typeof Lash!=='undefined'&&typeof Lash.shadow==='function'){
   // Scourge is drawn with the same articulated chain as the hero. Keep a
   // faint strike band aligned to the attack's full vertical collision area.
   const lit=g.createLinearGradient(0,y,0,y+h);
   lit.addColorStop(0,c+'00');lit.addColorStop(.5,c+'56');lit.addColorStop(1,c+'00');
   g.fillStyle=lit;g.fillRect(x,y,w,h);
   kite(g,b.face>0?x+w:x,v,2.5,7*(1-u),white)
  }else if(kind==='chain'){
   const start=b.x+b.face*20;
   const end=b.face>0?x+w:x;
   ray(g,start,v,end,v,c+'99',11);
   for(let i=0;i<25;i++){
    const k=i/24,dy=3*(1-k)*Math.sin(k*10-u*5);
    circle(g,start+(end-start)*k,v+dy,2.9,c);kite(g,start+(end-start)*k,v+dy,2,2,white)
   }
   kite(g,end,v,6,11,white)
  }else if(kind==='beam'){
   g.fillStyle=c+'77';g.fillRect(x,y-2,w,h+4);
   ray(g,x,v,x+w,v,c,h*s);ray(g,x,v,x+w,v,white,h*.41);
   for(let j=0;j<11;j++)kite(g,(j*49+61*u)%480,v,5,10*(1-u),white)
  }else if(kind==='teeth'){
   eruption(g,b,z,u)
  }else{
   const span=w*(1-.41*u);
   ray(g,m,y,m,y+h,c+'88',w+5);ray(g,m,y,m,y+h,c,span);
   ray(g,m,y,m,y+h,white,span*.46);
   kite(g,m,y+h,span,9,c);kite(g,m,y+h,span*.7,6,white)
  }
 }
 g.restore()
}
function projectile(g,q,c){
 const {x,y,r,age}=q;
 if(x< -15||x>495)return;
 glow(g,x,y,3.8*r,c,.53);
 const speed=Math.hypot(q.dx,q.dy);
 let tx=x,ty=y;
 for(let k=1;k<=6;k++){
  const dt=3.5*k/speed,ago=age-dt;
  if(ago<0)break;
  const xx=x-q.dx*dt,yy=q.wave?q.origin+ago*q.dy+q.wave*Math.sin(9*ago):y-q.dy*dt+(q.gravity||0)*dt*dt*.5;
  if(yy>floor)break;
  ray(g,tx,ty,xx,yy,c+'66',r*(1.6-k*.23));
  ray(g,tx,ty,xx,yy,c+'a9',r*(.54-k*.081));
  tx=xx;ty=yy
 }
 if(q.kind==='knell'){
  // The clapper sends crescents of sound rolling along the floor.
  const a=q.dx>0?0:pi;
  for(let j=0;j<3;j++){
   const f=(age*1.48+j/3)%1;
   g.save();g.globalAlpha*=1-f;
   g.beginPath();g.arc(x,y,9+8*f,a-1.05,a+1.05);
   g.strokeStyle=c;g.lineWidth=1.5;g.stroke();g.restore()
  }
 }else if(q.kind==='riders'){
  g.save();g.globalAlpha*=.36;
  sprite(g,10,x,y+10,29,Math.sign(q.dx),2);
  g.restore()
 }else if(q.kind==='chorus'||q.kind==='dust'||q.kind==='foam'||q.kind==='storm'){
  for(let k=0;k<3;k++){
   const theta=age*5+k*pi*2/3;
   kite(g,x+Math.cos(theta)*r*1.5,y+Math.sin(theta)*r*1.5,.81,1.4,white)
  }
 }else if(q.kind==='suns'){
  g.save();g.globalAlpha*=.85;seal(g,x,y,r*1.72,c,age*3,7);g.restore()
 }
 g.save();g.translate(x,y);g.rotate(age*(q.coin?12:5));
 circle(g,0,0,r+.4,dark);
 if(q.spikes){
  for(let k=0;k<3;k++){g.rotate(pi/3);kite(g,0,0,r*.6,r*1.5,c)}
 }else{
  circle(g,0,0,r,c);
  if(q.coin||q.bounce){circle(g,0,0,r*.8,dark,.9);kite(g,0,0,1,r*.75,white)}
  else circle(g,0,0,r*.75,white,1.2)
 }
 circle(g,0,0,r*.37,white);g.restore()
}
// When the combat clock has stopped, the chamber's fade doubles as the
// timing signal for the last broken seal. Never leave an active warning or
// a frozen projectile over the hero at the end of an encounter.
function depart(g,b,win){
 const {x,y,height:h,i,face,color:c}=b;
 const u=clamp(win>0?(1-win/1.6)*1.14:(1-g.globalAlpha)*1.23,0,1),m=y-h*.5;
 const ring=(.38+.64*u)*h;
 glow(g,x,m,h,c,.73);
 seal(g,x,m,ring,c,.3+2.5*u,9);
 seal(g,x,m,ring*.8,c,-.2-2*u,7);
 g.save();g.globalAlpha*=1-u;
 sprite(g,i,x,y-u*16,h,face,0,'hurt',0,(1-u)*.056);g.restore();
 // The bell seal opens in twelve directions. Each lost fragment widens
 // the gaps without washing out the approaching chamber fade.
 g.save();g.translate(x,m);g.rotate(-u*.42);
 const radius=(.34+.45*u)*h;
 for(let j=0;j<12;j++){
  g.rotate(pi/6);
  const gap=.064+u*.15;
  g.strokeStyle=c;g.lineWidth=1.15;g.beginPath();
  g.arc(0,0,radius,gap,pi/6-gap);g.stroke();
  const d=radius+h*u*(.2+.2*Math.sin(j*5));
  kite(g,0,d,2.1*(1-u),4+3*u,c);
  ray(g,0,d+5,0,d+8+h*.32*u,white,.67)
 }
 g.restore();
 for(let j=0;j<23;j++){
  const a=j*2.39996,d=(.1+.63*u)*(h*(.7+.41*Math.cos(j*13)));
  const tx=x+Math.sin(a)*d,ty=m+Math.cos(a)*d-22*u;
  ray(g,tx,ty,x+Math.sin(a)*d*.81,m+Math.cos(a)*d*.81-22*u,c,.8);
  kite(g,tx,ty,1.1,1.7+3.5*u,j%3?white:c)
 }
 const s=Math.sin(pi*u);
 if(s>.001){
  kite(g,x,m,h*s,1.6,c);
  kite(g,x,m,3*s,1.4*h*s,c);
  kite(g,x,m,.56*h*s,1,white);
  kite(g,x,m,1.4*s,.79*h*s,white);
  circle(g,x,m,6*s,white)
 }
}
function draw(g,b,win){
 g.save();
 if(!b.hp){depart(g,b,win);g.restore();return}
 const c=b.color,x=b.x,y=b.y,t=b.time,h=b.height;
 const frame=b.stage==='wind'?1:b.stage==='act'?2:0;
 const sc=b.w*(.75-.33*clamp((floor-y)/95,0,1));
 contact(g,b,sc);
 glow(g,x,y-h*.56,h*.85,c,b.phase?.42:.26);
 aura(g,b);
 if(b.phase||b.i===11){
  g.save();g.globalAlpha*=.5;seal(g,x,y-h*.55,h*.55,c,t*.42,b.i===11?9:7);g.restore()
 }
 if(b.stage==='wind')tell(g,b);
 if(b.path.length){
  g.save();g.globalAlpha*=.12;
  for(let j=0;j<b.path.length;j+=5){
   const pos=b.path[j];sprite(g,b.i,pos.x,pos.y,h,b.face,frame,b.pose,b.poseTime)
  }
  g.restore()
 }
 const rise=frame===0&&b.i!==12?(wings(b.i)?1.7:1)*Math.sin(t*4.3):0;
 const wind=frame===1?clamp(1+b.clock/b.wind,0,1):0;
 const recoil=frame===1?-b.face*4*wind*wind:frame===2&&!b.move?b.face*5*Math.sin(pi*b.clock/b.active):0;
 const bounce=frame===2&&b.move==='run'?-3*Math.abs(Math.sin(t*14)):0;
 const bx=x+recoil-b.face*b.flash*31,by=y+rise+bounce;
 if(b.i===12&&b.key==='lash'&&b.clock>=-.2&&b.clock<b.active&&typeof Lash!=='undefined'&&typeof Lash.shadow==='function'){
  const {contact,release}=Realm.whip
  const phase=b.clock<0?contact*(1+b.clock/.2):b.clock<.19?contact+(release-contact)*b.clock/.19:release+(1-release)*(b.clock-.19)/(b.active-.19);
  Lash.shadow(g,x,y,b.face,phase,137,c)
 }else{
  sprite(g,b.i,bx,by,h,b.face,frame,b.pose,b.poseTime,b.flash);
  if(b.i!==12)glitter(g,b,bx,by,frame)
 }
 if(b.flash>0)breakLight(g,b);
 // Release rings make the change from anticipation to contact legible.
 if(frame===2&&!b.move&&b.clock<.26&&b.i!==12){
  const u=b.clock/.26,dx=x+b.face*b.w*.3,dy=y-b.h*.56;
  g.save();g.globalAlpha*=.7*(1-u);
  circle(g,dx,dy,8+39*u,c,1.5);
  circle(g,dx,dy,6+26*u,white,.8);
  g.restore()
 }
 // The final guardian sheds sparks of its own in the second movement.
 if(b.phase&&b.i===12){
  for(let j=0;j<9;j++){
   const u=(t*.77+j*.314159)%1;
   const dx=h*.44*Math.sin(2*j+1.8*u),dy=-u*h;
   kite(g,x+dx,y+dy,1.2*(1-u),2*(1-u),c)
  }
 }
 for(const z of b.zones)zone(g,b,z);
 for(const q of b.bolts)projectile(g,q,c);
 g.restore()
}
return {ready,names,make,draw,portrait,step}
})();
