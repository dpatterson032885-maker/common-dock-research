(()=>{
'use strict';
// Five simultaneous force and tilt constraints, independent reversible sources.
// All dimensions in lattice pitches, all drives in normalized dipole units.
const PI=Math.PI, TAU=2*PI, sin=Math.sin, cos=Math.cos, norm=Math.hypot, abs=Math.abs, min=Math.min, max=Math.max;
const clip=(x,a,b)=>max(a,min(b,x));
function arrayGrid(nx,ny,x0=0,y0=0){
 const grid=[];for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)grid.push({x:i+x0,y:j+y0,a:[0,0,0,0,0],v:0});return grid
}
function allocate(G,x,y,h,rad=.45){
 const A=Array.from({length:5},(_,i)=>[0,0,0,0,0,+(i===2)]);
 const k=rad>0?32:1, h2=h*h;
 for(const cell of G)cell.a.fill(0);
 for(let j=0;j<k;j++){
  let p=rad*cos(TAU*j/k),q=rad*sin(TAU*j/k);
  for(const cell of G){
    const dx=x+p-cell.x,dy=y+q-cell.y,r=dx*dx+dy*dy,d=r+h2;
    const s=3/(k*d*d*d*Math.sqrt(d)),a=cell.a,b=s*(r-4*h2),F=s*h*(3*r-2*h2);
    a[0]+=b*dx;a[1]+=b*dy;a[2]+=F;
    a[3]+=q*F-s*h*dy*d;a[4]+=s*h*dx*d-p*F;
  }
 }
 for(const {a} of G)for(let j=0;j<5;j++)for(let k=0;k<5;k++)A[j][k]+=a[j]*a[k];
 for(let j=0;j<5;j++){
  let p=j;for(let i=j+1;i<5;i++)if(abs(A[i][j])>abs(A[p][j]))p=i;
  [A[j],A[p]]=[A[p],A[j]];
  const b=A[j][j];if(abs(b)<1e-14)throw new Error('No unique five-axis balance.');
  for(let i=j;i<6;i++)A[j][i]/=b;
  for(let i=0;i<5;i++)if(i!==j){const r=A[i][j];for(let k=j;k<6;k++)A[i][k]-=r*A[j][k]}
 }
 let peak=0,total=0;const check=[0,0,-1,0,0];
 for(const cell of G){
  cell.v=0;for(let k=0;k<5;k++)cell.v+=cell.a[k]*A[k][5];
  total+=cell.v*cell.v;peak=max(peak,abs(cell.v));
  for(let k=0;k<5;k++)check[k]+=cell.a[k]*cell.v;
 }
 return {peak,total:Math.sqrt(total),resid:max(...check.map(abs))}
}

const $=id=>document.getElementById(id),label=(id,s)=>{let e=$(id);s=String(s);if(e.textContent!==s)e.textContent=s}, fmt=x=>Math.floor(x).toLocaleString('en-US').padStart(1,'0');
const cyan='#56f9ff',pink='#ff62c6',violet='#ba98ff',amber='#ffce73',jade='#75ffbf',ice='#eafcff',fire='#ff8356';
const chapters=[
 ['First light','Touch 5 lights','A single spark asks, “Where am I?”',5,cyan],
 ['Resonance','Light the 3, 6 and 9 bumpers','Three voices find a shared rhythm.',27,amber],
 ['Reflection','Dive through both violet portals','What you send out comes back.',27,violet],
 ['The still point','Catch two orbiting pearls','The quiet center holds a universe.',27,jade],
 ['The crossing','Hit the skyway or eclipse twice','Let go of the edge of the world.',28,pink],
 ['The weave','Collect 3 drifting crystals','Every thread touches another.',30,cyan],
 ['Awakening','Release 3 magnetic pulses','The universe opens its eyes.',30,amber],
 ['One sky','Chase the moving gold ring','You are the sky, and every light in it.',1,ice]
];
const secrets=[
 ['Echo chamber','Light all three numbered suns. Three pucks take the field.'],
 ['Through the mirror','Ride both spiral gates. Bend the pace of time.'],
 ['Orbital return','Ride the skyway from both sides to light a jackpot.'],
 ['Event horizon','Get pulled through the eclipse. Its gravity throws you back.'],
 ['Prism mind','Collect six crystals. A safety net catches a drain.'],
 ['Stillness','Catch three orbiting pearls. The table takes a slow breath.'],
 ['Cosmic tide','Strike the forge wheels five times. Gravity briefly reverses.'],
 ['Starfall','Complete The crossing. Catch the shower of stars.'],
 ['One sky','Complete a journey and watch the sky open.']
];
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('astralEcho1.'+k))??d}catch{return d}},
 save=(k,v)=>{try{localStorage.setItem('astralEcho1.'+k,JSON.stringify(v))}catch{}};
let found=load('found',[]),musicOn=load('music',true),sfxOn=load('sound',true),calm=load('calm',matchMedia('(prefers-reduced-motion: reduce)').matches),zen=true,pilot=false;
const W=1400,H=1120,R=18,halves=[1,-1];
const leftWall=[[154,973],[82,914],[-212,763],[-270,722],[-306,669],[-306,196],[-291,146],[-251,92],[-187,52],[-108,29],[360,29]],
 wall=leftWall.concat(leftWall.slice(0,-1).reverse().map(([x,y])=>[720-x,y]));
const suns=[[147,269,48,cyan,3],[360,287,48,amber,6],[573,269,48,pink,9],[255,744,33,violet,0],[465,744,33,jade,0]]
 .map(([x,y,r,color,n],i)=>({x,y,r,color,n,i}));
const bats=[],slings=[];
for(const s of halves){
 const X=x=>s===1?x:720-x;
 for(const [x,y,l,r,rest,up] of [[154,973,166,17,.398,-.474],[58,636,136,14,.286,-.591],[-256,652,148,14,.347,-.52]])
  bats.push({s,x:X(x),y,l,r,rest,up,a:rest,w:0});
 slings.push({s,v:[[125,774],[133,834],[225,899]].map(([x,y])=>[X(x),y]),color:s>0?cyan:pink})
}
const gems=[[-224,188],[944,188],[253,175],[467,175],[165,480],[555,480],[-52,610],[772,610]].map(([x,y],j)=>({x,y,j}));
const floating=(g,t)=>[g.x+sin(t*1.8+g.j*2)*6,g.y+cos(t*2.3+g.j)*6];
let sim,parts=[],sparks=[],badges=[],story=[],rand=Math.random,uiTime=0;
const down=[new Set(),new Set()],held=[0,0],isHeld=i=>down[i].size>0||held[i]>0;
function release(){down.forEach(x=>x.clear());held.fill(0);for(const id of ['left','right'])$(id).classList.remove('lit')}
function seedBall(x=360,y=910,vx=0,vy=0,col=ice){
 return {x,y,vx,vy,col,spin:0,rot:0,dust:[],lock:0,aim:0,gate:0,rail:0,stuck:0,eye:0,pop:0,wheel:0}
}
function reset(){
 release();parts=[];sparks=[];badges=[];story=[];
 sim={orbit:1,highRoutes:0,lowRoutes:0,elapsed:0,shards:[0,0],rebuild:[0,0],rain:[],starTime:0,flash:0,comets:0,mode:'ready',balls:[seedBall()],score:0,lives:3,level:0,prog:0,stageMask:0,stageGoal:0,charge:100,
 save:0,extra:0,chain:0,timer:0,combo:1,shake:0,slow:0,tide:0,radiance:0,total:0,
 gateMask:0,railMask:0,prisms:0,stills:0,rot:0,rpm:.6,spins:0,bag:[],pops:0,wait:0,hunt:0,jackpots:0,goalTime:0,showStory:0,
 best:load(pilot?'demo':zen?'endlessBest':'arcade3',0),age:0,marquee:0,shields:0,sky:0};

 for(const t of [...suns,...gems,...slings]){t.lit=false;t.hot=0;t.cd=0}
 for(const f of bats){f.a=f.rest;f.w=0}
 story.push('A spark arrives at the edge of space.');
}
function fx(k){
 if(!sfxOn||!audioCtx)return;
 const a=audioCtx,n=a.currentTime;
 if(n-(fx[k]??-1)<.038)return;fx[k]=n;
 const [vol,hz,len,end]=({launch:[.31,600,.38,4600],bat:[.32,1250,.082,400],gem:[.28,3400,.16,7200],bump:[.5,2500,.13,430],wall:[.13,2600,.06,1200],portal:[.31,5000,.55,150],prize:[.28,1100,.67,5500],loss:[.48,1150,.55,80]})[k]||[.2,1600,.12,850];
 const src=a.createBufferSource(),f=a.createBiquadFilter(),v=a.createGain();src.buffer=noise;
 f.type=k==='bat'||k==='bump'?'lowpass':'bandpass';f.Q.value=k==='gem'?6:1.4;f.frequency.setValueAtTime(hz,n);f.frequency.exponentialRampToValueAtTime(end,n+len);
 v.gain.setValueAtTime(.001,n);v.gain.linearRampToValueAtTime(vol,n+.004);v.gain.exponentialRampToValueAtTime(.0001,n+len);
 src.connect(f).connect(v).connect(a.destination);src.start(n);src.stop(n+len)
}
function announce(head,sub,color=amber,span=2){
 sim.message={head,sub,color,span,remain:span};story.unshift(head+' · '+sub);if(story.length>16)story.pop()
}
function particle(x,y,col,n=12,f=1){
 if(calm)n=Math.ceil(n*.27);
 for(let j=0;j<n;j++){const a=rand()*TAU,v=(70+rand()*250)*f;parts.push({x,y,vx:v*cos(a),vy:v*sin(a),life:.24+rand()*.35,age:0,col})}
 if(parts.length>360)parts.splice(0,parts.length-360)
}
function wave(x,y,col,r=90){sparks.push({x,y,col,r,age:0})}
function gain(v,x,y,col=amber,noscale=false){
 v=Math.round(v*(noscale?1:sim.combo));sim.score+=v;
 if(sim.score>sim.best){sim.best=sim.score;save(pilot?'demo':zen?'endlessBest':'arcade3',sim.best)}
 if(x!=null){badges.push({x:clip(x,-252,972),y,age:0,col,t:'+'+fmt(v)});if(badges.length>10)badges.shift()}
}
function award(i,msg){
 if(!pilot&&!found.includes(i)){found.push(i);save('found',found)}
 if(!sim.bag.includes(i))sim.bag.push(i);
 if(!sim.showStory||i===8){announce(secrets[i][0],msg,chapters[sim.level][4]);fx('prize')}
}
function multi(){
 for(let j=sim.balls.length;j<3;j++){
  const b=seedBall(j===1?260:460,488,j===1?-355:355,-790,j===1?cyan:pink);b.gate=.5;sim.balls.push(b);wave(b.x,b.y,b.col,126)
 }
 sim.save=max(sim.save,4)
}
function milestone(){
 const s=sim;if(s.level>=7)return;
 s.level++;s.showStory=2.5;s.prog=0;s.stageMask=0;s.stageGoal=0;s.radiance=1.8;
 gain(3000*s.level,null,null,ice,true);particle(360,438,chapters[s.level][4],36,2.4);wave(360,438,chapters[s.level][4],400);
 announce(chapters[s.level][0],chapters[s.level][2],chapters[s.level][4],2.7);fx('prize');
 if(s.level===1){for(let t of suns)t.lit=false}
 if(s.level===2){if(zen&&s.balls.length===1)multi();s.slow=3.5}
 if(s.level===3){s.save=3}
 if(s.level===4){s.rpm=7;s.charge=100}
 if(s.level===5){beginRain()}
 if(s.level===6){multi();s.charge=100}
 if(s.level===7){s.hunt=4;s.sky=13;gain(96300,null,null,amber,true);award(8,'+96,300  /  Your light fills the sky');s.message.remain=s.message.span=4;multi()}
}
function changingShot(s){
 if(s.orbit%3===2)return ({2:['rail','Ride both skyway ramps'],3:['wheel','Spin the side wheels twice'],4:['drop','Hit two orange targets']})[s.level];
 if(s.orbit%3===0)return ({2:['tunnel','Dive through both violet portals'],3:['eye','Cross the forehead star twice'],4:['wheel','Strike the wheels twice']})[s.level];
}
function event(kind,idx=0){
 const s=sim;if(s.level>=7)return;
 s.prog++;
 let clear=false;const alt=changingShot(s);
 switch(s.level){
  case 1:if(kind==='sun'&&idx<3)s.stageMask|=1<<idx;clear=s.stageMask===7;break;
  case 2:if(kind===(alt?.[0]||'tunnel'))s.stageMask|=1<<idx;clear=s.stageMask===3;break;
  case 3:if(kind===(alt?.[0]||'pearl'))s.stageGoal++;clear=s.stageGoal>=2;break;
  case 4:if(alt?kind===alt[0]:kind==='rail'||kind==='eclipse')s.stageGoal++;clear=s.stageGoal>=2;break;
  case 5:if(kind==='gem'||kind==='star')s.stageGoal++;clear=s.stageGoal>=3;break;
  case 6:if(kind==='pulse')s.stageGoal++;clear=s.stageGoal>=3;break;
 }
 if(clear||s.level!==6&&s.prog>=chapters[s.level][3])milestone()
}
function touch(kind,x,y,col,points,idx=0){
 const s=sim;s.total++;s.chain=s.timer>0?s.chain+1:1;s.timer=3.2;s.combo=min(9,1+Math.floor((s.chain-1)/3));
 s.charge=min(100,s.charge+12);particle(x,y,col,10);gain(points,x,y,col);event(kind,idx)
}
function launch(){
 const s=sim;if(s.mode==='over')reset();
 if(sim.mode!=='ready')return;
 const b=sim.balls[0];b.vx=(rand()<.5?1:-1)*(350+rand()*210);b.vy=-1260;b.spin=b.vx*.018;
 sim.mode='live';beginRanked(sim);sim.save=4;sim.wait=0;sim.charge=100;sim.message=null;wave(b.x,b.y,amber,142);fx('launch')
}
function pulse(){
 const s=sim;if(s.mode!=='live'||s.charge<100)return;
 s.charge=0;s.shake=.15;fx('launch');event('pulse');s.save=max(s.save,zen?1.8:.6);
 for(const b of s.balls){
  wave(b.x,b.y,cyan,300);particle(b.x,b.y,amber,23,1.8);
  if(b.rail||b.aim>0)continue;
  const side=(isHeld(0)?1:0)-(isHeld(1)?1:0);
  b.vx=side?side*670:b.vx*.62+(360-b.x)*1.35;b.vy=b.y<185?890:-max(1020,abs(b.vy));b.stuck=0
 }
}
function lose(){
 const s=sim;
 if(s.save>0||s.extra||zen||pilot){
  if(s.save<=0&&s.extra)s.extra--;
  const b=seedBall(360,953,(rand()-.5)*960,-1250);
  s.balls.push(b);wave(360,960,jade,140);fx('launch');announce('Back in orbit',s.save>0?'Launch shield':zen||pilot?'Puck returned':'Safety net',jade,1.3);return
 }
 s.lives--;s.chain=0;s.combo=1;s.timer=0;s.slow=s.tide=0;release();fx('loss');
 if(s.lives){s.balls=[seedBall()];s.mode='ready';s.charge=100;s.message=null}
 else{endRound()}
}
function contact(b,x,y,X,Y,r,e,w=0){
 const dx=X-x,dy=Y-y,j=clip(((b.x-x)*dx+(b.y-y)*dy)/(dx*dx+dy*dy||1),0,1);
 const a=x+dx*j,k=y+dy*j,d=norm(b.x-a,b.y-k);if(d>=R+r||d<.00001)return 0;
 const nx=(b.x-a)/d,ny=(b.y-k)/d,ux=-w*(k-y+ny*r),uy=w*(a-x+nx*r);
 b.x=a+nx*(R+r+.01);b.y=k+ny*(R+r+.01);
 let v=(b.vx-ux)*nx+(b.vy-uy)*ny;if(v>=0)return 0;
 const impulse=-(1+e)*v,t=-(b.vx-ux)*ny+(b.vy-uy)*nx-b.spin*R,q=clip(-t/3,-.05*impulse,.05*impulse);
 b.vx+=nx*impulse-ny*q;b.vy+=ny*impulse+nx*q;b.spin=clip(b.spin-2*q/R,-26,26);return -v
}
function nova(){return [360+164*sin(sim.age*1.23),478+112*sin(sim.age*2.46)]}
function moveBall(b,dt){
 const s=sim;
 if(b.rail){if(abs(b.rail)===3)throughHatch(b,dt);else trackStep(b,dt);return}
 if(b.aim>0){
  b.aim=max(0,b.aim-dt);let k=max(0,b.aim)/.66;
  b.x=360+cos(14*k)*44*k;b.y=157+sin(14*k)*44*k;
  if(b.aim<=0){b.vx=(rand()>.5?-1:1)*(490+rand()*720);b.vy=705+rand()*380;b.gate=.45;wave(360,157,amber,135);fx('launch')}
  return
 }
 for(let key of ['gate','eye','wheel'])b[key]=max(0,b[key]-dt);
 b.vy+=dt*(s.tide>0?-680:885);b.vx*=1-.056*dt;b.vy*=1-.056*dt;b.spin*=1-.35*dt;b.rot+=b.spin*dt;
 b.x+=b.vx*dt;b.y+=b.vy*dt;
 for(let i=1;i<wall.length;i++){
  const v=contact(b,...wall[i-1],...wall[i],6,.83);
  if(v>385){particle(b.x,b.y,cyan,4,.6);fx('wall')}
 }
 for(const f of bats){
  const v=contact(b,f.x,f.y,f.x+f.s*f.l*cos(f.a),f.y+f.l*sin(f.a),f.r,.77,f.w);
  if(v>290){fx('bat');particle(b.x,b.y,amber,5)}
  if(v>510&&f.w*f.s< -1&&b.y<f.y+45&&s.age>=(b.nextShot||0)){
   b.shotUntil=s.age+.78;b.nextShot=s.age+.35
  }
 }
 for(const a of slings)for(let i=0;i<3;i++){
  const v=contact(b,...a.v[i],...a.v[(i+1)%3],7,1.01);
  if(i===2&&v>5&&a.cd<=0){b.vx+=a.s*224;b.vy-=210;a.hot=.23;a.cd=.2;fx('bump');gain(60,b.x,b.y,a.color);particle(b.x,b.y,a.color,5)}
 }
 for(const t of suns){
  const dx=b.x-t.x,dy=b.y-t.y,d=norm(dx,dy);
  if(d>=R+t.r||!d)continue;
  const nx=dx/d,ny=dy/d,v=nx*b.vx+ny*b.vy;
  b.x=t.x+nx*(R+t.r+.01);b.y=t.y+ny*(R+t.r+.01);
  if(v>=0)continue;
  const fire=t.cd<=0,k=-v+(fire?max(517,-v*.75+95):-v*.85);
  b.vx+=nx*k;b.vy+=ny*k;
  if(fire){
   if(b.shotUntil>s.age){
    b.shotUntil=0;gain(3690,b.x,b.y+35,cyan,true);wave(b.x,b.y,ice,130);
    if(!s.showStory)announce('Direct hit','Flipper to bumper   /   +3,690',cyan,1.1)
   }
   t.cd=.14;t.hot=.38;t.lit=true;wave(t.x,t.y,t.color,t.r+35);fx('bump');
   if(t.n&&suns.slice(0,3).every(z=>z.lit)){
    for(const z of suns)z.lit=false;
    const triple=!s.bag.includes(0)||s.pops++%4===3;if(triple)multi();gain(3690,360,204,amber,true);award(0,triple?'3 · 6 · 9    /    Triple puck':'3 · 6 · 9    /    +3,690')
   }
   touch('sun',t.x,t.y-t.r,t.color,t.n?300:225,t.i)
  }
 }
 deckContact(b,dt);
 if(!b.gate){
  if(norm(b.x-360,b.y-157)<44){
   b.aim=.66;award(3,'Gravity slingshot');touch('eclipse',360,194,ice,900);fx('portal');return
  }
  if(tryTrack(b)||takeHatch(b))return
 }
 for(const g of gems){
  if(g.cd>0)continue;
  const [x,y]=floating(g,s.age);
  if(norm(b.x-x,b.y-y)<32){
   g.cd=5;fx('gem');touch('gem',x,y,jade,165);if(++s.prisms%36===6){s.extra=1;award(4,'A safety net guards the drain')}
  }
 }
 if((!s.starTime||starDepth(s)<.4)&&!b.eye&&norm(b.x-360,b.y-439)<46){
  b.eye=1.15;wave(360,439,amber,178);fx('gem');
  if(++s.comets%3===0){s.charge=100;gain(3960,360,485,amber,true);announce('Third eye','+3,960   /   Full pulse')}
  touch('eye',360,439,amber,963)
 }
 if(s.goalTime>0){
  const [gx,gy]=nova();
  if(norm(gx-b.x,gy-b.y)<47){
   s.goalTime=0;s.hunt=1.9;s.caught=true;s.jackpots++;const reward=9630*min(s.jackpots,9);gain(reward,gx,gy,amber,true);
   wave(gx,gy,amber,330);particle(gx,gy,amber,44,1.7);fx('prize');s.charge=100;
   announce('Supernova '+s.jackpots,'+'+fmt(reward)+'   /   Full pulse',amber,2);s.showStory=2
  }
 }
 const m=norm(b.vx,b.vy);
 if(m>1550){b.vx*=1550/m;b.vy*=1550/m}
 b.stuck=m<85?b.stuck+dt:0;
 if(b.stuck>.84){b.vx=(b.x>360?-355:355);b.vy=-680;b.stuck=0;wave(b.x,b.y,cyan)}
}
function step(dt){
 const s=sim;if(s.mode!=='live'&&s.mode!=='ready')return;
 for(let j=0;j<2;j++)held[j]=max(0,held[j]-dt);
 const live=s.mode==='live';
 if(live){
  s.elapsed++;if(s.starTime>0||s.rain.length)rainStep(dt);
  for(let key of ['showStory','save','slow','tide','shake','timer','radiance','sky'])s[key]=max(0,s[key]-dt);
  if(!s.timer)s.combo=1;
  if(s.level===7){
   if(s.goalTime>0){
    s.goalTime=max(0,s.goalTime-dt);
    if(!s.goalTime)nextOrbit()
   }else if((s.hunt-=dt)<=0){
    if(s.caught)nextOrbit();
    else{s.goalTime=11;announce('Supernova','Chase the moving gold ring',amber,2);s.showStory=2}
   }
  }
  if(s.message)s.message.remain=max(0,s.message.remain-dt);
  s.charge=min(100,s.charge+dt*4.8);
  if(pilot&&s.charge>=100&&(s.level===6||s.balls.some(b=>b.y>943&&b.vy>0&&abs(b.x-360)<74)))pulse();
 }
 const factor=live&&s.slow>0?.62:1;
 const h=dt*factor;
 s.age+=h;s.rpm+=((s.tide?4:.66)-s.rpm)*h*.65;s.rot+=s.rpm*h;
 for(const f of bats){
  const i=f.s>0?0:1,old=f.a;
  if(live&&pilot&&f.a>f.rest-.1&&s.balls.some(b=>b.vy>90&&b.y>f.y-75&&b.y<f.y+24&&(b.x-f.x)*f.s>3&&(b.x-f.x)*f.s<f.l+39))held[i]=.12;
  const on=isHeld(i);
  if(on&&f.a===f.rest&&f.l>150)fx('bat');
  f.a=clip(f.a+(on?-11.8:8.4)*dt,f.up,f.rest);f.w=(f.a-old)*f.s/h
 }
 if(!live)return;
 for(const t of [...suns,...gems,...slings]){t.hot=max(0,t.hot-h);t.cd=max(0,t.cd-h)}
 for(const b of s.balls){
  moveBall(b,h);
  if(b.x0===undefined||norm(b.x-b.x0,b.y-b.y0)>45){b.x0=b.x;b.y0=b.y;b.still=0}
  if((b.still+=dt)>1.27){b.still=0;b.vx=360-b.x;b.vy=-750;wave(b.x,b.y,jade)}
  b.dust.push([b.x,b.y]);if(b.dust.length>25)b.dust.shift();
 }
 // Equal mass collisions for the discs. Entrances and tunnels are grade separated.
 for(let i=0;i<s.balls.length;i++)for(let j=0;j<i;j++){
  const a=s.balls[i],b=s.balls[j];if(a.rail||a.aim>0||b.rail||b.aim>0)continue;
  const dx=a.x-b.x,dy=a.y-b.y,d=norm(dx,dy);if(!d||d>=R*2)continue;
  const u=dx/d,v=dy/d,p=(R*2-d)/2,q=min(0,(a.vx-b.vx)*u+(a.vy-b.vy)*v)*.95;
  a.x+=p*u;a.y+=p*v;b.x-=p*u;b.y-=p*v;
  a.vx-=u*q;a.vy-=v*q;b.vx+=u*q;b.vy+=v*q;
  if(q<-280)fx('wall')
 }
 s.balls=s.balls.filter(b=>b.y<1112&&(b.y<973||abs(b.x-360)<206)&&b.x> -340&&b.x<1060&&b.y>0);
 if(!s.balls.length)lose()
 for(let f of parts){f.x+=h*f.vx;f.y+=h*f.vy;f.age+=h}
 for(let f of badges)f.age+=dt;for(let f of sparks)f.age+=dt;
 parts=parts.filter(f=>f.age<f.life);badges=badges.filter(f=>f.age<.72);sparks=sparks.filter(f=>f.age<.44)
}

// Playfield rendering. All trajectories are drawn in mechanical table coordinates.
const field=$('game'),ctx=field.getContext('2d'),board=document.createElement('canvas'),art=$('art'),glows=new Map();
let c,ratio=1.5;
function brush(f,s,w=1){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function circle(x,y,r,f,s,w=1,a=0,b=TAU){c.beginPath();c.arc(x,y,r,a,b);brush(f,s,w)}
function lines(p,s,w=1,f){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);brush(f,s,w)}
function rect(x,y,w,h,r,f,s,l=1){c.beginPath();c.roundRect(x,y,w,h,r);brush(f,s,l)}
function ramp(g,cols){cols.forEach((k,i)=>g.addColorStop(i/(cols.length-1),k));return g}
function grad(x,y,X,Y,...cols){return ramp(c.createLinearGradient(x,y,X,Y),cols)}
function metal(x,y,r){return grad(x-r*.5,y-r,x+r*.5,y+r,'#f0fdff','#557398','#232943','#f6fcff','#5c638a','#132047','#9cb7d4')}
function brass(x,y,r){return grad(x-r,y-r,x+r,y+r,'#ffce85','#88532d','#fff9b8','#cc9050','#493329','#f3c577')}
function halo(x,y,r,color,a=1){
 let img=glows.get(color);
 if(!img){
  img=document.createElement('canvas');img.width=img.height=144;const d=img.getContext('2d');
  d.fillStyle=ramp(d.createRadialGradient(72,72,0,72,72,72),[color,color+'95',color+'42',color+'12',color+'00']);d.fillRect(0,0,144,144);glows.set(color,img)
 }
 const o=c.globalAlpha;c.globalAlpha*=clip(a,0,1);c.drawImage(img,x-r,y-r,2*r,2*r);c.globalAlpha=o
}
function textAt(str,x,y,size,col,face='display',limit=700){
 c.font=(face==='display'?'700 ':'')+size+'px '+face+',sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(str,x,y,limit)
}
function stellar(x,y,r,f,pts=4,turn=0,k=.28,stroke){
 const v=[];for(let i=0;i<=pts*2;i++){const a=i*PI/pts+turn-PI/2,l=(i%2?k:1)*r;v.push(x+cos(a)*l,y+sin(a)*l)}
 lines(v,stroke,1.3,f)
}
function bolt(x,y,r=5){circle(x,y,r+1,'#00071a');circle(x,y,r,metal(x,y,r));lines([x-r*.48,y+r*.42,x+r*.48,y-r*.42],'#071427',1.9)}
function gem(x,y,k,s){
 c.save();c.translate(x,y);c.scale(s,1);
 halo(0,0,34,k,.77);lines([0,-20,12,0,0,20,-12,0,0,-20],ice,1.6,k);
 lines([-11,0,0,-18,0,0,-11,0],null,1,ice);lines([-11,0,0,0,0,19],null,1,'#005282');lines([0,0,11,0,0,19],null,1,'#14275888');c.restore()
}
// The art remains registered to the playfield. Only light, colour and sky evolve.
const base=document.createElement('canvas'),tint=document.createElement('canvas');
let phaseKey='',mix=0;
function prepare(){
 ratio=min(1.5,max(.78,field.clientWidth*min(2,devicePixelRatio||1)/W));
 field.width=board.width=Math.round(W*ratio);field.height=board.height=Math.round(H*ratio);
 base.width=tint.width=W;base.height=tint.height=H;
 phaseKey='';mix=1;
 c=board.getContext('2d');c.scale(ratio,ratio);c.translate(340,0);c.lineJoin=c.lineCap='round';
 rect(-338,2,1396,1116,56,null,metal(330,400,450),6);
 rect(-331,9,1382,1102,48,null,'#988150',2);
 for(const x of [-311,1031])for(const y of [29,1091])bolt(x,y,7);
 const edge=wall.flat();lines(edge,'#040719',33);lines(edge,metal(150,510,545),27);lines(edge,'#020614',23);
 lines(edge,'#202445',16);lines(edge,'#256283',7);lines(edge,cyan,2.5);
 for(const s of halves){
  c.save();c.translate(s===1?0:720,0);c.scale(s,1);
  const k=s>0?cyan:pink;
  for(let j=0;j<20;j++){let y=206+23*j;rect(-317,y,8,11,2,j%5===0?amber:'#477697','#092141',1)}
  for(let [x,y] of leftWall.slice(1,-1))bolt(x,y,5);
  for(let j=0;j<3;j++){
   const delta=24+j*8;
   lines([-316,670+delta,-277,724+delta,-217,767+delta,78,920+delta,149,978+delta,220,1042+delta,269,1042+delta],j?'#96deff45':'#f8cc7999',1.8);
   circle(269,1042+delta,3,k)
  }
  for(let j=0;j<4;j++){
   let y=582-12*j;lines([-225,y,-214,y-7,-203,y],j===0?ice:k+'bb',3)
  }
  for(let j=0;j<5;j++)stellar(244-j*28,1039+j*8,6,amber,4,.15);
  c.restore()
 }
 drawTracksBase();
 for(const t of suns){
  let {x,y,r,color:k}=t;
  for(let j=0;j<24;j++){
   let u=TAU*j/24;lines([x+(r+5)*cos(u),y+(r+5)*sin(u),x+(r+10+6*(j%3===0))*cos(u),y+(r+10+6*(j%3===0))*sin(u)],k+'aa',1.5)
  }
  circle(x,y,r+7,null,k+'66',1);circle(x,y+5,r+3,'#07061a','#0a0822',5);
  circle(x,y,r+1,metal(x,y,r),'#121123',2);circle(x,y,r-4,'#04081a',k,1.6)
 }
 for(const a of slings){
  const v=a.v.concat([a.v[0]]).flat();lines(v,'#060a17',22,'#0e1132');lines(v,brass(150,820,100),17);lines(v,'#201739',12);lines(v,a.color,5);
  for(const [x,y] of a.v){circle(x,y,12,'#13132e',amber,1.5);bolt(x,y,7)}
  c.save();c.translate(a.v[0][0],a.v[0][1]);c.scale(a.s,1);
  for(let i=0;i<3;i++){let x=15+i*9,y=53+i*16;lines([x-4,y-6,x+6,y,x,y+6],a.color,2.5)}c.restore()
 }
 for(const [x,y,X,Y] of kickers){
  const side=x<X?1:-1;
  lines([x,y,X,Y],'#090d26',30);lines([x,y,X,Y],metal(x,y,52),25);lines([x,y,X,Y],'#082548',17);
  for(let j=0;j<3;j++){
   const p=(j+.55)/3,px=x+(X-x)*p,py=y+(Y-y)*p;
   lines([px-side*6,py+4,px-side*6,py-5,px+side*4,py-6],cyan,3)
  }
 }
}
function newSky(){
 const s=sim,phase=(s.orbit-1)*8+s.level;
 const key=phase+'-'+calm;if(phaseKey===key)return;
 const ct=base.getContext('2d');ct.globalAlpha=phaseKey?mix:1;ct.drawImage(tint,0,0);ct.globalAlpha=1;
 const d=tint.getContext('2d');d.fillStyle='#070c29';d.fillRect(0,0,W,H);
 const hue=[0,22,52,-42,-67,101,141,188][s.level]+(s.orbit-1)*47;
 if(art.naturalWidth){d.save();d.filter='hue-rotate('+hue+'deg) saturate(1.14)';d.drawImage(art,0,0,W,H);d.restore()}
 const light=chapters[s.level][4];
 const g=d.createRadialGradient(700,553,120,700,553,760);
 g.addColorStop(0,'#09041e12');g.addColorStop(.6,light+'15');g.addColorStop(1,'#02051bba');
 d.fillStyle=g;d.fillRect(0,0,W,H);
 const bottom=d.createLinearGradient(0,700,0,1110);
 bottom.addColorStop(0,'#04091d00');bottom.addColorStop(1,'#08061ebb');d.fillStyle=bottom;d.fillRect(0,700,W,H-700);
 mix=!phaseKey||calm||!phase?1:0;phaseKey=key
}
function evolve(t){
 const s=sim,k=chapters[s.level][4];newSky();
 if(mix<1){
  mix=min(1,mix+max(0,uiTime-(evolve.t??uiTime))*.46);
  c.drawImage(base,-340,0);c.globalAlpha=mix
 }
 c.drawImage(tint,-340,0);c.globalAlpha=1;evolve.t=uiTime;
 // Threads grow farther out into the wings with each completed objective.
 const n=clip((s.orbit-1)*7+s.level-(mix<1?1-mix:0),0,7);
 for(const side of halves){
  if(n>0){
   c.save();c.translate(360,0);c.scale(side,1);
   c.globalAlpha=.25;halo(417,440+sin(t*.5)*128,350,k,.56);
   for(let j=0;j<5;j++){
    c.beginPath();c.moveTo(180,525);
    c.bezierCurveTo(336,280+13*j+sin(t*.4)*83,520,708+cos(t*.56+j*.06)*129,667,315+16*j);
    brush(null,k+'63',1.75)
   }
   c.restore()
  }
  c.save();c.globalAlpha=.4;
  let last=null;
  for(let i=0;i<n*3.4;i++){
   const a=i*.465+.44+(s.orbit-1)*.22;
   const x=360+side*(192+18.3*i+17*sin(a)),y=523+sin(a+i*.47)*184;
   if(last)lines([...last,x,y],k+'a0',1.35);
   stellar(x,y,6+sin(i+t*1.4)*3,ice);last=[x,y]
  }
  c.restore()
 }
 if(s.sky>0&&!calm)for(let j=0;j<75;j++){
  let a=j*2.399+t*.31,r=(j*127+t*175)%760;
  stellar(360+cos(a)*r,515+sin(a)*r,3+5*r/720,j%2?cyan:amber)
 }
 if(s.level>=6||s.radiance>0){
  const v=s.level>=6?.95:sin(PI*s.radiance/1.8)*.68;
  for(let i of halves){
   const x=360+75*i;halo(x,516,51,k,v*.72);c.save();c.translate(x,516);c.scale(i,1);c.globalAlpha=v;
   c.beginPath();c.moveTo(-32,0);c.quadraticCurveTo(-6,-19,34,1);c.quadraticCurveTo(-5,13,-32,0);brush(ice,k,2);
   circle(0,-2,9,k);circle(0,-2,5,'#151138');stellar(2,-4,4,ice);c.restore()
  }
 }
}
function popper(t,clock){
 const {x,y,r,color:k,n,hot,lit}=t;
 c.save();c.translate(x,y);halo(0,0,r*1.74,k,lit?.91:.38+hot);
 if(hot>0)c.scale(1+hot*.17,1+hot*.17);
 const z=r-10;
 circle(0,0,z+2,'#090e23',lit?ice:k,3);circle(0,0,z-2,ramp(c.createRadialGradient(-9,-12,0,0,0,z),lit?[ice,k,'#254266']:[k,'#283469','#09112d']));
 for(let j=0;j<6;j++){let a=j*TAU/6+clock*.55;circle(0,0,r-6,null,lit?ice:k,3,a,a+.64)}
 if(n){
  circle(0,0,z-5,lit?'#ffffffb7':'#04082186',lit?'#18294f':k,1);
  textAt(n,0,1,41,lit?'#0a112e':ice,'display')
 }else{
  c.rotate(clock*.8);stellar(0,0,20,ice,8,0,.44,k);circle(0,0,6,k)
 }
 c.restore()
}
function bat(f){
 const k=f.s>0?cyan:pink,r=f.r,l=f.l;
 c.save();c.translate(f.x,f.y);c.scale(f.s,1);c.rotate(f.a);
 lines([0,6,l,6],'#020616dd',r*2+6);lines([0,0,l,0],k,r*2+2);
 lines([0,-1,l,-1],grad(0,-r,0,r,'#fff9d8','#f0e2bf','#906134','#ffdb95','#6c461d'),2*r-4);
 lines([3,0,l,0],'#121634',r*1.15);lines([8,-1,l-4,-1],k,3);
 for(let j=0;j<5;j++){let x=l-17-j*14;lines([x-5,-r*.36,x,0,x-5,r*.36],ice,2.6)}
 circle(0,0,r+7,'#070921',brass(0,0,r),4);circle(0,0,r,k,'#10122b',2);circle(0,0,r-4,'#161532');stellar(0,0,r-5,amber,6,0,.5);
 c.restore()
}
const grid=arrayGrid(24,19,-6,-1);
let lastTile=-9;
function tiles(){
 if(!sim.balls.length)return;
 const b=sim.balls[0];if(b.rail||b.aim>0)return;
 if(abs(sim.age-lastTile)>.06){allocate(grid,(b.x-30)/66,(b.y-32)/66,.8);lastTile=sim.age}
 for(let a of grid){
  const k=abs(a.v);if(k<.020)continue;let x=a.x*66+30,y=a.y*66+32;if(x< -296||y<70||y>1040||x>1016||abs(x-360)>655-max(0,y-670)*1.5)continue;
  c.globalAlpha=min(.54,k*1.55);const color=a.v>0?cyan:amber;
  circle(x,y,18,null,color,1.7);circle(x,y,12,null,color,2.8);halo(x,y,45,color,.78)
 }
 c.globalAlpha=1
}
function comet(b,t){
 let a=b.col===ice?amber:b.col;
 for(let i=1;i<b.dust.length;i+=2){let z=i/25;c.globalAlpha=z*.36;circle(...b.dust[i],R*z,a)}
 c.globalAlpha=1;c.save();c.translate(b.x,b.y);c.rotate(b.rot);if(field.clientWidth<600)c.scale(1.2,1.2);
 halo(0,0,52,a,.95);circle(0,2,20,'#08081b','#130f26',2);circle(0,0,18.8,metal(0,0,19),a,3);circle(0,0,15,'#fffce6',ice,2);
 circle(0,0,12,'#1a2549');stellar(0,0,11,a,6,0,.54);circle(0,0,4,ice);
 c.restore()
}
function mechanisms(t){
 const s=sim;
 for(let i=0;i<2;i++){
  const [x,y,d]=wheels[i];
  c.beginPath();c.ellipse(x,y,94,104,0,0,TAU);brush(null,'#8efed978',1.8);
  c.save();c.translate(x,y);c.rotate(d*s.rot);
  circle(0,0,54,null,'#ffc99388',1.4);lines([-46,0,46,0],brass(0,0,37),15);lines([-46,0,46,0],'#291842',8);
  for(let j of halves){circle(j*44,0,8,amber,ice,1);stellar(j*44,0,7,ice)}
  circle(0,0,19,'#120d29',amber,3);stellar(0,0,14,amber,8,0,.5);c.restore();
  const [u,v]=pearl(d);halo(u,v,53,jade,.7);circle(u,v,21,null,jade,2);
  circle(u,v,15,ramp(c.createRadialGradient(u-5,v-5,2,u,v,16),[ice,jade,'#09617c','#042153']),ice,2);
  stellar(u-6,v-6,8,ice);
  for(let j=0;j<3;j++){
   const x=banks[i][j],y=159-j*9,down=s.shards[i]&(1<<j);
   rect(x-28,y-13,56,26,5,'#100e28',down?'#967551':brass(x,y,32),3);
   if(!down){rect(x-24,y-10,48,20,3,'#aa3b1a',fire,2);stellar(x,y,11,ice);halo(x,y,45,amber,.5)}
   else lines([x-9,y,x+9,y],amber,3)
  }
 }
 halo(360,157,95,fire,.66);c.save();c.translate(360,157);c.rotate(t*.82);
 for(let i=0;i<5;i++){
  c.rotate(TAU/5);c.beginPath();c.moveTo(0,-36);c.bezierCurveTo(29,-52,53,-23,64,22);brush(null,brass(0,0,65),3)
 }
 circle(0,0,38,'#09051d',amber,4);circle(0,0,30,'#040415',fire,1);stellar(0,0,14,ice);c.restore();
 if(s.starTime&&starDepth(s)>.14)iris(s,t);else{halo(360,439,60+sin(t*3)*7,amber,.56);
 stellar(360,439,30,'#fff0b7',8,t*.14,.27,amber);circle(360,439,8,ice);
 for(let i=0;i<7;i++){
  const a=i*TAU/7+t*.38;circle(360,439,43,null,i<s.level?amber:'#ffd99488',i<s.level?4:1.5,a,a+.71)
 }
 }
 for(const a of s.rain){
  halo(a.x,a.y,38,amber,.75);lines([a.x-a.dx*.18,a.y-a.dy*.18,a.x,a.y],'#fbd57288',3);
  stellar(a.x,a.y,22,amber,5,a.r,.5,ice)
 }
 if(s.goalTime>0){
  const [x,y]=nova();halo(x,y,80,amber,.52);circle(x,y,40,null,amber,6);circle(x,y,34,null,ice,2);
  for(let j=0;j<6;j++)stellar(x+40*cos(t*2+j*PI/3),y+40*sin(t*2+j*PI/3),9,ice)
 }
}
function apron(){
 const s=sim,m=s.message;
 const status=s.tide?'GRAVITY FLIP':s.save?'SHIELD '+Math.ceil(s.save):s.slow?'SLOW ORBIT':s.extra?'SAFETY NET':s.balls.length>1?'MULTIPUCK':s.mode==='ready'?'LAUNCH':'×'+s.combo;
 if(s.save||s.extra){halo(360,1061,110,jade,.28);lines([298,1060,422,1060],jade,4)}
 textAt(status,360,1085,23,s.extra||s.save?jade:amber,'mono',225);
 const active=m&&m.remain>0;
 // Keep event announcements off the playable lanes.
 for(const side of halves){
  const x=side>0?-126:846;
  const col=side>0?cyan:violet;
  rect(x-163,952,326,112,17,'#080b25d6',col+'59',1.5);
  if(side>0){
   textAt('S K Y W A Y',x,981,20,cyan,'mono');
   textAt('× '+s.highRoutes,x,1026,43,ice);
  }else{
   textAt('U N D E R T O W',x,981,20,violet,'mono');
   textAt('× '+s.lowRoutes,x,1026,43,ice)
  }
 }
 if(s.starTime&&!active){
  rect(-305,938,410,139,15,'#050820fa',jade,1.5);
  textAt('STARFALL',-100,986,34,jade);
  textAt(s.balls.some(b=>abs(b.rail)===3)?'←  Choose an exit  →':'Dive through the open star',-100,1032,23,ice,'ui',375)
 }
 if(active){
  const color=m.color;c.save();c.globalAlpha=min(1,m.remain*5);
  rect(-305,938,410,139,15,'#050820fa',color,1.5);
  textAt(m.head.toUpperCase(),-100,986,34,color,'display',377);
  textAt(m.sub,-100,1032,23,ice,'ui',375);c.restore()
 }
}
function overlay(){
 const s=sim;
 if(s.mode!=='paused'&&s.mode!=='over')return;
 rect(-336,3,1392,1113,50,'#040720c2');
 const end=s.mode==='over';stellar(360,409,47,amber,8);
 textAt(end?'ARCADE COMPLETE':'PAUSED',360,516,70,ice);
 textAt(end?fmt(s.score)+'  POINTS':chapters[s.level][0].toUpperCase(),360,582,36,amber,'mono');
 textAt(end?'Launch to play again':'Tap Resume or press ↓',360,651,32,ice,'ui')
}
function paint(t){
 c=ctx;c.setTransform(ratio,0,0,ratio,340*ratio,0);c.lineCap=c.lineJoin='round';c.clearRect(-340,0,W,H);
 c.save();c.beginPath();c.roundRect(-340,0,W,H,57);c.clip();
 const s=sim,clock=calm?0:t;
 if(!calm&&s.shake)c.translate(18*s.shake*sin(t*93),18*s.shake*cos(t*81));
 evolve(clock);c.drawImage(board,-340,0,W,H);tiles();drawTracks(clock);
 for(let b of s.balls)if(abs(b.rail)>=2)drawRider(b,clock);
 for(let a of slings)if(a.hot>0)halo(a.v[1][0],831,100,a.color,4*a.hot);
 for(let a of suns)popper(a,clock);
 for(let g of gems)if(!g.cd)gem(...floating(g,sim.age),g.j%2?cyan:amber,.73+.27*cos(clock*3+g.j));
 mechanisms(clock);for(let f of bats)bat(f);apron();
 for(const q of sparks){const a=q.age/.44;c.globalAlpha=(1-a)*.79;circle(q.x,q.y,4+q.r*a,null,q.col,3-2*a)}
 for(const q of parts){c.globalAlpha=1-q.age/q.life;lines([q.x,q.y,q.x-q.vx*.032,q.y-q.vy*.032],q.col,3)}
 for(const q of badges){c.globalAlpha=1-q.age/.72;c.lineWidth=5;c.strokeStyle='#09091c';c.font='700 28px display';c.textAlign='center';c.textBaseline='middle';c.strokeText(q.t,q.x,q.y-q.age*93);textAt(q.t,q.x,q.y-q.age*93,28,q.col)}
 c.globalAlpha=1;

 for(let b of s.balls)if(!b.rail)comet(b,clock);
 for(let b of s.balls)if(abs(b.rail)===1)drawRider(b,clock);
 c.restore();overlay()
}

// Starfall. The puck stays under the player's flippers during the meteor shower.
function beginRain(){
 sim.starTime=14;sim.starTick=0;sim.starCount=0;award(7,'Dive through the open star')
}
function rainStep(dt){
 const s=sim;
 if(s.starTime>0){
  s.starTime=max(0,s.starTime-dt);s.starTick-=dt;
  if(s.starTick<=0){
   s.starTick=.66;
   s.rain.push({x:-165+1050*rand(),y:85,dx:(rand()-.5)*120,dy:126+68*rand(),r:rand()*TAU})
  }
 }
 for(const a of s.rain){a.x+=a.dx*dt;a.y+=a.dy*dt;a.r+=dt*1.9}
 s.rain=s.rain.filter(a=>a.y<873&&abs(a.x-360)<min(634,770-(a.y-530)*1.45))
}
function nextOrbit(){
 const s=sim;s.orbit++;s.level=s.stageGoal=s.stageMask=s.prog=0;
 s.caught=false;s.charge=100;s.showStory=3;s.radiance=1.8;
 announce('Orbit '+s.orbit,'First light    /    Your journey continues',cyan,2.8);
 fx('prize');wave(360,439,cyan,690);
 if(s.orbit%3===0)beginRain()
}
const ranked=()=>!zen&&!pilot;
function endRound(){sim.mode='over';sim.message=null;release()}
// A branch drops into the existing trough. Choose the exit before the fork.
function starDepth(s){
 return min(1,s.starTime/.8,(14-s.starTime)/.8)
}
function takeHatch(b){
 if(sim.starTime<=0||b.gate||b.eye||starDepth(sim)<.55||norm(b.x-360,b.y-439)>49)return false;
 b.rail=b.vx>=0?3:-3;b.lock=0;b.entryX=b.x-360;b.entryY=b.y-439;b.dust.length=0;
 sim.lowRoutes++;touch('hatch',360,390,cyan,1963);
 wave(360,439,cyan,190);fx('portal');return true
}
function throughHatch(b,h){
 const f=b.lock=min(1,b.lock+h/.96);
 b.x=360+b.entryX*(1-f)**4;
 b.y=439+b.entryY*(1-f)**4+371*f*f*(3-2*f);
 b.z=-38*min(1,4*f);b.rot+=h*18;
 if(f===1){
  // +2 emerges on the right. The player can override the incoming direction.
  const side=isHeld(0)!==isHeld(1)?(isHeld(0)?-1:1):Math.sign(b.rail);
  b.rail=side*2;b.lock=.5;b.entryX=b.entryY=0;b.lastPath=2;b.lastRide=sim.age;
  gain(3690,360,801,violet,true);wave(b.x,b.y,violet,84)
 }
}
function iris(s,t){
 const f=starDepth(s);if(f<=0)return;
 const r=82*f;
 c.save();c.translate(360,439);
 halo(0,0,155*f,violet,.8);
 circle(0,0,r+6,'#080f21',brass(0,0,r),6);
 circle(0,0,r,'#050622',cyan,2);
 c.save();c.beginPath();c.arc(0,0,r,0,TAU);c.clip();
 for(let i=0;i<8;i++){
  const q=(t*.48+i/8)%1;
  circle(0,0,r*q*q,null,i%2?'#778affab':'#4173c966',max(.5,q*2))
 }
 for(let j=0;j<60;j++){
  const a=j*2.399+t*.65,drift=(j*.38+t*.52)%1;
  const rad=r*drift*drift;
  lines([cos(a)*rad,sin(a)*rad,cos(a)*rad*1.14,sin(a)*rad*1.14],j%2?cyan:ice,1.5)
 }
 halo(0,0,r*.69,'#632cd2',.87);stellar(0,0,16*f,ice,5,-t);c.restore();
 for(let i=0;i<12;i++){
  const a=i*PI/6+f*1.2;
  circle(0,0,r+5,null,amber,4,a,a+.34);
  stellar(cos(a)*(r+6),sin(a)*(r+6),5*f,ice)
 }
 c.restore()
}

// One contiguous table. No moving origins, cuts or arena loads.
const wheels=[[36,434,1],[684,434,-1]];
const kickers=[[-253,359,-216,423],[973,359,936,423]];
const banks=[[-16,48,112],[736,672,608]];
function pearl(side){
 const a=sim.age*(1.16+.035*(sim.orbit%5))+(side>0?0:PI);
 return [360-side*324+side*94*cos(a),434+104*sin(a)]
}
function deckContact(b,dt){
 const s=sim;
 for(let i=0;i<2;i++){
  const side=halves[i];
  if((b.x-360)*side>0)continue;
  const v=contact(b,...kickers[i],10,.96);
  if(v>10&&!b.wheel){
   b.wheel=.29;b.vy=-max(805,abs(b.vy));b.vx=side*max(180,abs(b.vx));
   fx('bump');touch('boost',b.x,b.y,cyan,325)
  }
  if(!b.eye){
   const [x,y]=pearl(side);
   if(norm(b.x-x,b.y-y)<37){
    b.eye=.51;wave(x,y,jade,150);fx('gem');
    if(++s.stills%3===0){s.slow=4;award(5,'Four seconds of slow motion')}
    touch('pearl',x,y,jade,963)
   }
  }
  const [x,y,d]=wheels[i],vx=cos(s.rot)*46,vy=sin(s.rot)*46*d;
  const spinHit=contact(b,x-vx,y-vy,x+vx,y+vy,7,.92,d*s.rpm);
  if(spinHit>4&&!b.wheel){
   s.rpm=clip(s.rpm+12*(b.x<x?d:-d),-18,18);b.wheel=.29;fx('bump');touch('wheel',x,y,amber,200);
   if(++s.spins%5===0){s.tide=2.8;award(6,'Gravity reverses for a moment')}
  }
  if(s.shards[i]===7&&s.age>s.rebuild[i])s.shards[i]=0;
  if(b.y<200)for(let j=0;j<3;j++){
   if(s.shards[i]&(1<<j))continue;
   const x=banks[i][j],y=159-j*9,v=contact(b,x-20,y,x+20,y,8,1.06);
   if(v>0){
    s.shards[i]|=1<<j;fx('gem');touch('drop',x,y,amber,640);
    if(s.shards[i]===7){
     s.rebuild[i]=s.age+12;gain(12960,x,y+35,amber,true);s.charge=100;
     if(s.shards[1-i]===7){multi();announce('Twin flare','Both banks   /   Triple puck',amber)}
     else announce('Solar flare','+12,960   /   Full pulse',amber)
    }
   }
  }
 }
 for(const a of s.rain)if(norm(b.x-a.x,b.y-a.y)<40){
  const k=++s.starCount;touch('star',a.x,a.y,amber,400+k*133);wave(a.x,a.y,amber,117);
  a.y=2000;fx('gem');
  if(k===3){s.save=max(s.save,4);gain(9630,null,null,amber,true);announce('Stardust','+9,630   /   Shield',jade)}
 }
 const dx=360-b.x,dy=157-b.y,r=norm(dx,dy);
 if(!b.gate&&r<123){
  const k=(123-r)*10*dt/max(r,1);
  b.vx+=k*(dx-.33*dy);b.vy+=k*(dy+.33*dx)
 }
}

// Skyway and undertow. Sample one half of each route by distance, then reflect
// it so either entry travels along the same path in the opposite direction.
function makeTrack(x,y,bend,shoulder,mid){
 const points=[[x,y]],dist=[0],line=[];
 for(let i=1;i<=96;i++){
  const t=i/96,u=1-t;
  const X=u*u*(1+2*t)*x+t*t*(3*u*shoulder+360*t);
  const Y=u*u*(u*y+3*t*bend)+t*t*(1+2*u)*mid;
  const a=points[i-1];points.push([X,Y]);dist.push(dist[i-1]+norm(X-a[0],Y-a[1]))
 }
 for(let i=0;i<=192;i++){
  const [X,Y]=points[min(i,192-i)];line.push(i<=96?X:720-X,Y)
 }
 function at(p,side=1){
  const d=min(p,1-p)*2*dist[96];let lo=0,hi=96;
  while(hi-lo>1){const m=(lo+hi)>>1;if(dist[m]<d)lo=m;else hi=m}
  const f=(d-dist[lo])/(dist[hi]-dist[lo]),a=points[lo],b=points[hi];
  return [360+side*(p>.5?-1:1)*(a[0]+(b[0]-a[0])*f-360),a[1]+(b[1]-a[1])*f]
 }
 return {at,line,x,y}
}
const skyway=makeTrack(-161,277,91,-44,66),undertow=makeTrack(-132,535,711,105,810);
function tryTrack(b){
 if(b.rail||b.gate>0)return false;
 const side=b.x<360?1:-1,idx=side>0?0:1,x=side>0?b.x:720-b.x;
 if(x> -82)return false;
 const up=norm(x-skyway.x,b.y-skyway.y)<42;
 if(!up&&norm(x-undertow.x,b.y-undertow.y)>=40)return false;
 const route=up?skyway:undertow,col=up?cyan:violet;
 b.rail=side*(up?1:2);b.lock=0;b.z=0;b.stuck=0;b.dust.length=0;
 b.entryX=side*(x-route.x);b.entryY=b.y-route.y;
 if(up)sim.highRoutes++;else sim.lowRoutes++;
 if(up){
  sim.railMask|=1<<idx;
  if(sim.railMask===3){
   sim.railMask=0;
   gain(5000,null,null,amber,true);
   award(2,'Skyway jackpot   /   +5,000')
  }
 }
 if(!up){
  sim.gateMask|=1<<idx;
  if(sim.gateMask===3){sim.gateMask=0;sim.slow=4;award(1,'Time stretches across the table')}
 }
 if(b.lastPath&&b.lastPath!==abs(b.rail)&&sim.age-b.lastRide<6){
  gain(19630,b.x,b.y-42,amber,true);announce('Over & under','Two routes    /    +19,630',amber);sim.charge=100
 }
 b.lastRide=sim.age;b.lastPath=abs(b.rail);
 wave(b.x,b.y,col,89);fx('portal');touch(up?'rail':'tunnel',b.x,b.y,col,up?800:700,idx);
 return true
}
function trackStep(b,dt){
 const up=abs(b.rail)===1,s=b.rail>0?1:-1;
 const f=b.lock=min(1,b.lock+dt/(up?1.65:1.46));
 // Slow over the crest, accelerate in the trough. Blend entry to avoid a snap.
 const p=f+(up?.14:-.16)*sin(TAU*f)/TAU,blend=max(0,1-15*f)**2;
 const [x,y]=(up?skyway:undertow).at(p,s);
 b.x=x+b.entryX*blend;b.y=y+b.entryY*blend;b.rot+=dt*s*15;b.z=(up?41:-38)*sin(PI*p);
 if(f===1){
  b.rail=b.z=0;b.gate=.45;b.dust.length=0;b.vx=-s*(up?502:627);b.vy=up?736:-827;
  wave(x,y,up?cyan:violet,110);fx('launch')
 }
}
function drawTracksBase(){
 c.save();
 // The underpass is visible through tinted slots in the deck.
 lines(undertow.line,'#04051a49',35);c.setLineDash([12,14]);
 lines(undertow.line,'#b899ff82',1.9);c.setLineDash([]);
 // Recessed trough between brass lips, with separated raised rail shadows.
 c.save();c.translate(0,18);lines(skyway.line,'#01061d66',51);c.restore();
 const gold=grad(0,48,0,278,'#fce9a6','#aa6935','#fff7c1','#92623d','#ffdf8c');
 for(const [w,col] of [[47,'#040820'],[43,gold],[37,'#191739'],[31,'#729ec3'],[28,'#09293e'],[21,'#081629'],[3,'#225669']])lines(skyway.line,col,w);
 for(let i=1;i<56;i++){
  const [x,y]=skyway.at(i/56);
  if(i%7){circle(x,y,2.2,'#75f8ff99');continue}
  const [X,Y]=skyway.at((i+.1)/56),a=Math.atan2(Y-y,X-x);
  c.save();c.translate(x,y);c.rotate(a);
  for(const s of halves){
   rect(-5,15*s-6,10,12,3,brass(0,15*s,7),'#07142c',1.4);bolt(0,15*s,2.6)
  }
  c.restore()
 }
 for(const sign of halves){
  const x=360+sign*(skyway.x-360),y=skyway.y;
  halo(x,y,67,cyan,.43);circle(x,y,41,'#050c22',brass(x,y,41),4);
  circle(x,y,33,'#082e42',cyan,2);
  for(let j=-1;j<=1;j++)lines([x-13,y+8+13*j,x,y-4+13*j,x+13,y+8+13*j],j?cyan:ice,4.5);
  const u=360+sign*(undertow.x-360),v=undertow.y;
  halo(u,v,78,violet,.48);circle(u,v,45,metal(u,v,45),'#100a22',4);
  circle(u,v,40,'#030422','#170c35',4);circle(u,v,36,'#110d35','#8368f3',2.5);
  circle(u,v,27,'#040318','#4e3989',3)
 }
 c.restore()
}
function drawTracks(t){
 for(let j=0;j<7;j++){
  const [x,y]=skyway.at((.28*t+j/7)%1);halo(x,y,22,cyan,.84);stellar(x,y,6,ice)
 }
 for(const sign of halves){
  const x=360+sign*(undertow.x-360),y=undertow.y;
  c.save();c.translate(x,y);c.rotate(sign*t*1.9);
  for(let i=0;i<3;i++){
   c.rotate(TAU/3);circle(0,0,41,null,ice,2,0,.53);
   c.beginPath();c.moveTo(34,0);c.bezierCurveTo(30,-26,-9,-27,-8,-5);brush(null,violet,3)
  }
  circle(0,0,9,null,'#91b9ff',1.6);c.restore();
  if(sim.railMask&(sign===1?1:2)){
   const u=360+sign*(skyway.x-360);halo(u,skyway.y,63,amber,.43);
   circle(u,skyway.y,37,null,amber,3)
  }
 }
}
function drawRider(b,t){
 const h=b.z||0,k=1+h/134;
 c.save();c.translate(b.x,b.y);
 if(h>=0){
  circle(0,7+h*.70,19,'#00051ab0');halo(0,0,47+h*.61,cyan,.56)
 }else{
  halo(0,0,60,violet,.76);
  for(let i=1;i<b.dust.length;i+=3){const [x,y]=b.dust[i];circle(x-b.x,y-b.y,1+i*.24,'#b7aaffaa')}
  c.globalAlpha=.96+h*.006
 }
 c.scale(k,k);c.rotate(b.rot);
 circle(0,0,20,metal(0,0,21),h>=0?amber:violet,3);circle(0,0,14,'#121c38',ice,2);
 stellar(0,0,12,b.col||ice,6,0,.52);circle(0,0,4,ice);
 if(h<0){circle(0,0,21,'#615af644');circle(0,0,18,null,'#e2fcffbb',3,3.5,5)}
 c.restore()
}

// Only explicit player submissions are public. No personal accounts.
const hall=$('hall'),glyphs='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',dials=[];
let period='all',activeSlot=0,tag,requestId=0,goBack=false,posting=false,editing=false;
function scoreHud(s){
 const mode=pilot?'Watch':zen?'Endless':'Arcade';
 label('scoreLabel',s.network==='offline'?'Offline · Local':s.ticket&&!s.network?'Connecting…':'Score');
 label('deckName','Orbit '+s.orbit);
 label('miniName',mode+' · Orbit '+s.orbit);
 for(const [id,val] of [['chooseEnd',zen&&!pilot],['chooseArc',ranked()]]){
  const b=$(id);if(b.getAttribute('aria-pressed')!==String(val))b.setAttribute('aria-pressed',String(val))
 }
 const accent=chapters[s.level][4];if($('room').style.getPropertyValue('--lamp')!==accent)$('room').style.setProperty('--lamp',accent)
}
async function scoresAPI(body,span){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),9500);
 try{
  const r=await fetch('/api/astral-scores'+(body?'':'?period='+span),{
   signal:abort.signal,cache:'no-store',method:body?'POST':'GET',
   ...(body?{headers:{'Content-Type':'application/json','X-Archive':'963'},body:JSON.stringify(body)}:{})
  });
  const info=await r.json();
  if(!r.ok)throw Error(info.error||'offline');
  return info
 }finally{clearTimeout(timer)}
}
function beginRanked(s){
 if(!ranked()||s.ticket)return;
 s.ticket=scoresAPI({action:'start',rules:'three'}).then(data=>data.token||null).catch(()=>null).then(token=>{
  s.network=token?'ready':'offline';
  if(!token&&s===sim)announce('Local game','Board unavailable for this run',amber,4);
  return token
 })
}
// Renew the opaque game ticket even if a player takes a break.
setInterval(async()=>{
 const game=sim;
 if(!game.ticket||game.receipt)return;
 const token=await game.ticket;
 if(token&&game===sim)scoresAPI({action:'keep',token}).catch(()=>{})
},600000);
function drawDials(){
 dials.forEach((d,i)=>{
  d.classList.toggle('selected',i===activeSlot);
  const cell=d.children[1];cell.textContent=tag[i]||'–';
  cell.setAttribute('aria-label','Initial '+(i+1)+', '+(tag[i]||'blank'));
 });
 $('post').disabled=posting||!tag.every(v=>!!v);
}
function turn(i,d){
 if(posting)return;
 activeSlot=i;let k=glyphs.indexOf(tag[i]||'?');
 tag[i]=glyphs[((k<0&&d<0?0:k)+d+36)%36];drawDials()
}
for(let i=0;i<3;i++){
 const d=document.createElement('div');d.className='dial';
 for(const step of [1,0,-1]){
  const b=document.createElement('button');
  b.textContent=step===1?'▲':step===-1?'▼':'–';
  b.setAttribute('aria-label',(step===1?'Advance':step===-1?'Reverse':'Select')+' initial '+(i+1));
  b.onclick=()=>{if(posting)return;if(step)turn(i,step);else{activeSlot=i;drawDials()}};
  d.append(b)
 }
 $('wheels').append(d);dials.push(d)
}
hall.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||!editing||posting)return;
 const k=e.key;
 if(k==='Enter'&&![hall.querySelector('#dismiss'),$('browse')].includes(document.activeElement)){
  e.preventDefault();if(!e.repeat&&!$('post').disabled)sendScore();return
 }
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Backspace','Delete'].includes(k)||/^[a-zA-Z0-9]$/.test(k)){
  e.preventDefault();
  if(k==='ArrowLeft')activeSlot=(activeSlot+2)%3;
  else if(k==='ArrowRight')activeSlot=(activeSlot+1)%3;
  else if(k==='ArrowUp'||k==='ArrowDown')turn(activeSlot,k==='ArrowUp'?1:-1);
  else if(k==='Backspace'||k==='Delete'){
   if(k==='Backspace'&&!tag[activeSlot])activeSlot=max(0,activeSlot-1);
   tag[activeSlot]=''
  }else{
   tag[activeSlot]=k.toUpperCase();activeSlot=min(activeSlot+1,2)
  }
  drawDials();dials[activeSlot].children[1].focus({preventScroll:true})
 }
});
function openPanel(isEntry){
 editing=isEntry;requestId++;
 $('entry').hidden=!editing;$('leaders').hidden=editing;
 label('hallTitle',editing?'Enter initials':'High scores');hall.scrollTop=0
}
function enterTag(){
 openPanel(true);
 const old=load('tag','');
 tag=/^[A-Z0-9]{3}$/.test(old)?old.split(''):['','',''];
 activeSlot=0;drawDials();label('finalScore',fmt(sim.score));label('peak','Orbit '+sim.orbit+'  /  '+chapters[sim.level][0]);
 label('warning','');label('post','Post score');dials[0].children[1].focus({preventScroll:true})
}
async function sendScore(){
 if(posting||!editing||!ranked()||sim.mode!=='over'||sim.receipt||!tag.every(v=>!!v))return;
 const s=sim,initials=tag.join('');
 posting=true;drawDials();label('post','Posting…');label('warning','');$('browse').disabled=true;$('dismiss').disabled=true;
 try{
  const token=await s.ticket;
  if(!token)throw Error('missing');
  const data=await scoresAPI({action:'submit',token,initials,seconds:Math.floor(s.elapsed/180),score:s.score,orbit:s.orbit});
  if(!Number.isInteger(data.rank))throw Error('offline');
  save('tag',initials);s.receipt={...data,initials};
  showLeaders('all')
 }catch(e){
  const errors={missing:'This run started offline or the board was busy. Start a fresh Arcade run to rank.',early:'The clock is catching up. Try posting again in a moment.',expired:'Run expired after 24 hours of inactivity. Start another Arcade run.',used:'This run was already posted. Check the board.',busy:'The board is busy. Please retry shortly.'};
  label('warning',errors[e.message]||'No confirmation. Retry with the same initials.');label('post','Retry')
 }finally{
  posting=false;$('dismiss').disabled=false;$('browse').disabled=false;drawDials()
 }
}
async function showLeaders(span){
 openPanel(false);
 const s=sim,id=requestId,r=s.receipt,over=s.mode==='over',canBank=over&&ranked()&&!r&&s.network!=='offline';
 period=span;
 for(const id of ['today','all','classic'])$(id).setAttribute('aria-pressed',String(id===span));
 label('rankNote',span==='classic'?'Archived scores from the original timed game.':r?r.initials+'   /   '+(r.improved?'New best':'Best')+'  '+fmt(r.best)+'   ·   #'+r.rank+' at posting':!ranked()?'Choose Arcade to compete with three pucks.':s.network==='offline'?'This run is local. Start a new game to rank.':over?'Final score  ·  '+fmt(s.score):'Arcade  ·  Three pucks  ·  No time limit');
 $('bank').hidden=!canBank;
 label('backToGame',over?'Play again':goBack?'Resume game':'Back to table');
 const list=$('ranks');list.replaceChildren();
 label('statusText','Checking scores…');
 try{
  const data=await scoresAPI(null,span);
  if(id!==requestId)return;
  if(!Array.isArray(data.rows))throw Error('offline');
  label('statusText',data.rows.length?'':span==='classic'?'No archived scores.':span==='today'?'No scores yet today. Take the first spot!':'First spot is open. Launch an Arcade run!');
  const own=load('tag','');
  data.rows.forEach((row,i)=>{
   const line=document.createElement('li');
   if(row.initials===own)line.className='mine';
   for(const v of [String(i+1).padStart(2,'0'),row.initials,row.orbit??'–',fmt(row.score)]){
    const e=document.createElement('span');e.textContent=v;line.append(e)
   }
   list.append(line)
  })
 }catch{if(id===requestId)label('statusText','The board is offline. Select a tab to retry.')}
}
function showHall(auto=false){
 if(menu.open||hall.open)return;
 goBack=sim.mode==='live';if(goBack)togglePause();release();hall.showModal();sounds();
 if(auto&&sim.network!=='offline'&&!sim.receipt&&sim.mode==='over')enterTag();else showLeaders(period)
}
function leaveHall(){
 if(posting)return;
 requestId++;hall.close();release();
 if(goBack&&sim.mode==='paused'&&!document.hidden&&document.hasFocus())togglePause();
 goBack=false;sounds()
}
$('scores').onclick=$('cup').onclick=()=>showHall();
$('dismiss').onclick=leaveHall;hall.oncancel=e=>{e.preventDefault();leaveHall()};
$('backToGame').onclick=()=>{const retry=sim.mode==='over';leaveHall();if(retry)primary()};
$('today').onclick=()=>showLeaders('today');$('all').onclick=()=>showLeaders('all');
$('post').onclick=sendScore;$('browse').onclick=()=>showLeaders(period);
$('classic').onclick=()=>showLeaders('classic');
$('bank').onclick=()=>{
 if(sim.mode!=='over'||sim.receipt||!ranked())return;
 enterTag()
};

let audioCtx=null,noise,frameTime=0,cursor=0,wasLive=false,initialized=false,canPlay=false;
const track=$('music'),menu=$('menu');
function wake(){
 canPlay=true;
 try{
  if(!audioCtx){
   audioCtx=new(window.AudioContext||window.webkitAudioContext)();noise=audioCtx.createBuffer(1,audioCtx.sampleRate,audioCtx.sampleRate);
   const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  if(audioCtx.state==='suspended')audioCtx.resume()
 }catch{}
}
function sounds(){
 const on=musicOn||sfxOn;
 $('mute').classList.toggle('off',!on);$('mute').setAttribute('aria-label',on?'Mute':'Turn sound on');
 if(musicOn&&canPlay&&sim.mode==='live'&&!hall.open&&!menu.open){
  track.volume=.48;if(track.paused)track.play().catch(()=>{})
 }else track.pause()
 for(const [id,on] of [['calmSwitch',calm],['musicSwitch',musicOn],['sfxSwitch',sfxOn]]){
  label(id,on?'On':'Off');$(id).setAttribute('aria-pressed',String(on))
 }
}
function setMute(){
 wake();if(musicOn||sfxOn){musicOn=false;sfxOn=false}else{musicOn=true;sfxOn=true}
 save('music',musicOn);save('sound',sfxOn);sounds()
}
$('musicSwitch').onclick=()=>{wake();musicOn=!musicOn;save('music',musicOn);sounds()};
$('sfxSwitch').onclick=()=>{wake();sfxOn=!sfxOn;save('sound',sfxOn);sounds();fx('gem')};
$('calmSwitch').onclick=()=>{calm=!calm;save('calm',calm);sounds()};
const menuItems=chapters.slice(0,7).map((a,j)=>{
 const e=document.createElement('li');e.innerHTML='<i>'+(j+1)+'</i><span>'+a[0]+'</span>';$('route').append(e);return e
});
function objective(){
 const s=sim,l=s.level,sub=chapters[l];
 const alt=changingShot(s);let hint=alt?.[1]||sub[1],total=sub[3],n=s.prog;
 if(l===1){total=3;n=[1,2,4].filter(v=>s.stageMask&v).length;hint='Light the '+[3,6,9].filter((v,i)=>!(s.stageMask&(1<<i))).join(' · ')+((n===2)?' sun':' suns')}
 if(l===2){total=2;n=+(!!(s.stageMask&1))+(!!(s.stageMask&2));if(n)hint='Enter the '+(s.stageMask===1?'right':'left')+(alt?.[0]==='rail'?' ramp':' spiral')}
 if(l===3||l===4){total=2;n=s.stageGoal}
 if(l===5||l===6){total=3;n=s.stageGoal}
 if(l===7){return s.goalTime?['Supernova','Chase the moving gold ring',Math.ceil(s.goalTime)+' s',s.goalTime/11]:[sub[0],s.caught?'Supernova caught!':'Find the gold ring when it appears','∞',1]}
 return [sub[0],hint,n+' / '+total,l>0&&l<6?max(n/total,s.prog/sub[3]):n/total]
}
function status(){
 const s=sim,paused=s.mode==='paused',live=s.mode==='live',score=fmt(s.score),l=s.level;
 scoreHud(s);
 const [name,hint,tally,p]=objective(),col=chapters[l][4];
 let action=s.mode==='ready'?'Launch':s.mode==='over'?'Play again':paused?'Resume':s.charge>=100?'Pulse':'Pulse '+Math.floor(s.charge)+'%';
 label('score',score);label('miniScore',score);label('mult','×'+s.combo);label('record',fmt(s.best));label('modeName',pilot?'Watching':zen?'Endless':s.lives===1?'Last puck':'Pucks left');
 label('miniLives',(zen||pilot?'∞':'◉ '+s.lives)+'  ×'+s.combo);
 const life=zen||pilot?'∞':s.lives;
 if($('lives').dataset.n!==String(life)){
  $('lives').innerHTML=zen||pilot?'∞':'<i></i>'.repeat(s.lives);$('lives').dataset.n=life;$('lives').setAttribute('aria-label',life+(s.lives===1?' puck':' pucks'))
 }
 label('n',l===7?'Supernova':'Stage '+(l+1)+' / 7');label('tally',tally);label('title',name);label('mission',hint);
 $('progress').style.width=100*p+'%';$('progress').style.background=col;
 label('quick',paused?'Paused · Tap Resume':s.mode==='over'?'Arcade complete  ·  '+score:(pilot?'Watching   ·   ':'')+(l===7?'':(l+1)+'/7  ·  ')+hint+'  ('+tally+')');
 label('miniTitle',name);
 label('notice',s.starTime>0?'Starfall · Dive through the star and choose an exit':s.message&&s.message.remain>0?s.message.head+' · '+s.message.sub:'');
 for(const id of ['act','bigGo'])label(id,action);
 for(const id of ['trigger','bigGo']){$(id).style.setProperty('--level',(!live?100:s.charge)+'%')}
 $('pause').classList.toggle('play',paused);$('pause').setAttribute('aria-label',paused?'Resume':'Pause');$('pause').disabled=!paused&&!live;
 $('score').style.fontSize=score.length>9?'clamp(22px,2.2vw,36px)':score.length>7?'clamp(26px,2.48vw,40px)':'';
 menuItems.forEach((e,i)=>{e.className=i===l?'current':i<l?'visited':'';const txt=i<l?'✦':String(i+1);if(e.firstChild.textContent!==txt)e.firstChild.textContent=txt});
}
function primary(){
 if(hall.open||menu.open)return;
 wake();if(sim.mode==='paused')sim.mode='live';else if(sim.mode==='live')pulse();else launch();
 status();sounds()
}
function togglePause(){
 if(hall.open||menu.open)return;
 if(sim.mode==='paused'){wake();sim.mode='live'}else if(sim.mode==='live'){sim.mode='paused';release()}
 status();sounds()
}
function switchMenu(book=false){
 $('confirmMode').hidden=true;
 $('guideText').hidden=book;$('book').hidden=!book;$('back').hidden=!book;
 label('menuHead',book?'Discoveries':'Table guide');
 if(book)$('book').innerHTML='<p>'+found.length+' of 9 found in this browser</p>'+secrets.map(([n,d],i)=>found.includes(i)?'<section>✦ &nbsp; '+n+'<p>'+d+'</p></section>':'<section class="lock">◇ &nbsp; Hidden discovery '+(i+1)+'<p>Keep exploring the table.</p></section>').join('')+'<h3>This run</h3><p>'+story.slice(0,9).join('<br>')+'</p>';
 menu.scrollTop=0
}
function showMenu(book=false){
 wasLive=sim.mode==='live';if(wasLive)togglePause();release();switchMenu(book);menu.showModal();sounds()
}
function closeMenu(){
 menu.close();if(wasLive&&sim.mode==='paused'&&!document.hidden)togglePause();wasLive=false;release();sounds()
}
function switchRun(demo,infinite){
 wasLive=false;menu.close();pilot=demo;zen=infinite;reset();primary()
}
function chooseMode(infinite){
 if(!pilot&&zen===infinite)return;
 if(sim.elapsed&&sim.mode!=='over'){
  $('changeText').textContent='Switching to '+(infinite?'Endless':'Arcade')+' will restart your score.';
  $('startMode').textContent='Start '+(infinite?'Endless':'Arcade');
  $('startMode').onclick=()=>switchRun(false,infinite);
  showMenu();$('guideText').hidden=true;$('confirmMode').hidden=false;label('menuHead','Switch modes?');$('keepMode').focus();return
 }
 pilot=false;zen=infinite;reset();status();sounds()
}
$('keepMode').onclick=closeMenu;
$('chooseEnd').onclick=()=>chooseMode(true);$('chooseArc').onclick=()=>chooseMode(false);
$('close').onclick=closeMenu;menu.oncancel=e=>{e.preventDefault();closeMenu()};
$('guide').onclick=()=>showMenu();$('see').onclick=()=>switchMenu(true);$('back').onclick=()=>switchMenu(false);
$('pilot').onclick=()=>switchRun(true,false);$('zen').onclick=()=>switchRun(false,true);$('arcade').onclick=()=>switchRun(false,false);
$('mute').onclick=setMute;$('trigger').onclick=$('bigGo').onclick=primary;$('pause').onclick=togglePause;
function press(i,id){
 down[i].add(id);held[i]=.085;$(i?'right':'left').classList.add('lit')
}
function lift(id){
 down.forEach((a,i)=>{a.delete(id);if(!a.size)$(i?'right':'left').classList.remove('lit')})
}
for(let item of [field,$('left'),$('right')]){
 item.onpointerdown=e=>{
  e.preventDefault();item.setPointerCapture(e.pointerId);
  const r=item.getBoundingClientRect();
  if(item===field&&sim.mode!=='live'){primary();return}
  press(item===field?+(e.clientX>r.left+r.width/2):+(item.id==='right'),e.pointerId)
 };
 item.onlostpointercapture=e=>lift(e.pointerId);item.onpointerup=item.onpointercancel=e=>lift(e.pointerId);item.oncontextmenu=e=>e.preventDefault()
}
const keySide={ArrowLeft:0,ArrowRight:1,KeyA:0,KeyD:1};
addEventListener('keydown',e=>{
 if(hall.open||menu.open||e.ctrlKey||e.altKey||e.metaKey)return;
 const k=e.code;if(k==='Space'&&e.target.matches?.('button:focus-visible')&&e.target!==$('trigger')&&e.target!==$('bigGo'))return;
 if(!(k in keySide)&&!['KeyB','ArrowUp','ArrowDown','KeyP','KeyM','KeyH','Escape','Space'].includes(k))return;
 e.preventDefault();if(e.repeat)return;
 if(k in keySide)press(keySide[k],k);
 else if(k==='ArrowUp'||k==='Space')primary();
 else if(k==='KeyB')showHall();
 else if(k==='KeyM')setMute();
 else if(k==='KeyH')showMenu();
 else togglePause()
});
addEventListener('keyup',e=>lift(e.code));
function backgroundPause(){release();if(sim.mode==='live')togglePause();track.pause()}
addEventListener('blur',backgroundPause);document.addEventListener('visibilitychange',()=>{if(document.hidden)backgroundPause()});
function sky(){
 const canvas=$('sky'),w=canvas.width=innerWidth,h=canvas.height=innerHeight;
 c=canvas.getContext('2d');c.fillStyle='#06091e';c.fillRect(0,0,w,h);
 let seed=295;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let i=0;i<62;i++){
  let x=rnd()*w,y=h*(.5+.4*sin(x/w*4-1.7)+.35*(rnd()-.5));
  halo(x,y,(.12+rnd()*.32)*h,[violet,'#4a51dd','#445ade','#b430c0'][i%4],.035+rnd()*.09)
 }
 for(let i=0;i<w*h/410;i++){
  const x=rnd()*w,y=rnd()*h,r=rnd()**5*1.5+.31;c.globalAlpha=.15+rnd()*.82;
  circle(x,y,r,ice);if(r>1.6){halo(x,y,r*5,cyan,.6);if(rnd()>.4)stellar(x,y,r*3.6,ice,4,0,.13)}
 }
 c.globalAlpha=1;
 for(let j=0;j<3;j++){
  c.save();c.translate(w*.47,h*.45);c.rotate(-.39);c.beginPath();c.ellipse(0,0,w*(.56+j*.02),h*(.41+j*.1),0,0,TAU);brush(null,'#acbbed29',.9);c.restore()
 }
 const mobile=getComputedStyle($('port')).display==='none';
 $(mobile?'miniMode':'deskMode').append($('modePick'));
 $(mobile?'miniTools':'toolsDock').append($('controls'));$('guide').querySelector('span').hidden=mobile;
 if(initialized)prepare()
}
addEventListener('resize',sky);
let lastStill=-999,prev=performance.now(),lastHUD=-1;
function tick(now){
 const dt=min(.065,max(0,(now-prev)/1000));prev=now;
 if(!document.hidden&&!hall.open&&!menu.open){
  if(sim.mode!=='paused'&&sim.mode!=='over'){
   uiTime+=dt;cursor+=dt;
   while(cursor>=1/180){step(1/180);cursor-=1/180}
   if(pilot&&sim.mode==='ready'&&(sim.wait+=dt)>.95){sim.wait=0;launch()}
  }
  if(sim.mode==='over'&&ranked()&&!sim.prompted){sim.prompted=true;status();sounds();showHall(true)}
  if(now-lastHUD>70){status();lastHUD=now;if(sim.mode!=='live'&&!track.paused)sounds()}
  if(sim.mode==='live'||sim.mode==='ready'||now-lastStill>120){paint(uiTime);lastStill=now}
 }
 requestAnimationFrame(tick)
}
reset();sky();status();sounds();
Promise.all([art.decode().catch(()=>{}),document.fonts.ready]).then(()=>{initialized=true;prepare();$('waiting').hidden=true;requestAnimationFrame(tick)});

})();
