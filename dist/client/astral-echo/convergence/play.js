(()=>{
'use strict';
const $=id=>document.getElementById(id),seats=[0,1,2,3],directions=['South','West','North','East'],
 letters=[['←','→'],['W','S'],['V','N'],['I','K']],
 keys=[['ArrowLeft','ArrowRight'],['KeyW','KeyS'],['KeyV','KeyN'],['KeyI','KeyK']],
 main=document.querySelector('main'),canvas=$('board'),sheet=$('sheet'),paint=painter(canvas,$('nebula'));
const read=(key,d)=>{try{return JSON.parse(localStorage.getItem('ae4.'+key))??d}catch{return d}};
const save=(key,v)=>{try{localStorage.setItem('ae4.'+key,JSON.stringify(v))}catch{}};
const cpu=[false,true,true,true],pending=new Map(),latch=new Map(),gamepads=[0,0,0,0];
const markers=[
 '<circle cx="20" cy="20" r="11"/><ellipse cx="20" cy="20" rx="20" ry="5" transform="rotate(-28 20 20)"/><path d="M27 7h8m-4-4v8"/>',
 '<circle cx="20" cy="20" r="10"/><circle cx="20" cy="20" r="6"/>'+Array.from({length:12},(_,j)=>'<path d="M20 2v5" transform="rotate('+j*30+' 20 20)"/>').join(''),
 '<path d="M24 4a16.3 16.3 0 1 0 12 22A16 16 0 0 1 24 4Z"/><path d="m15 16 2 4 4 1-4 1-2 4-1-4-4-1 4-1Zm16-8 1.6 5L37 14l-4.4 1L31 20l-1.5-5-4.5-1 4.5-1Z"/>',
 '<path d="M20 1 24 15 38 20 24 24 20 39 16 24 2 20 16 15Z"/><circle cx="20" cy="20" r="12"/><path d="M6 6l4 4m20 20 4 4M6 34l4-4m20-20 4-4"/>'
];
let preview,game,phase='ready',round=0,endless=false,count=0,party=null,me=0,muted=read('muted',false),calm=read('calm',matchMedia('(prefers-reduced-motion: reduce)').matches);
let note='',until=0,elapsed=0,modal='',lastSeq=0,events=[],eventId=0,latest=null,busy=false;
const clock=()=>performance.now(),active=()=>phase==='live'||phase==='count',
 net=i=>party&&!me&&party.remotes.has(i),
 human=i=>!game.bots[i],place=i=>(i-me+4)%4,
 sideName=i=>'P'+(i+1)+' · '+directions[place(i)],
 fmt=n=>n.toLocaleString('en-US'),msg=(s,len=3200)=>{note=s;until=clock()+len};
const track=$('track');track.volume=.23;let ctx=null,noise=null;
function wake(){
 if(muted)return;
 try{
  if(!ctx){
   ctx=new(window.AudioContext||window.webkitAudioContext)();
   noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.55),ctx.sampleRate);
   const a=noise.getChannelData(0);for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }catch{}
}
function soundtrack(){
 $('sound').classList.toggle('off',muted);
 $('sound').setAttribute('aria-label',muted?'Enable sound':'Mute sound');
 if(!muted&&active()&&!document.hidden)track.play().catch(()=>{});else if(!track.paused)track.pause()
}
const taps={};
function fx(k){
 if(muted||!ctx||document.hidden||!noise)return;
 const n=ctx.currentTime;
 if(n-(taps[k]??-1)<.054)return;taps[k]=n;
 const [v,hz,dur,to]=({flip:[.21,1800,.067,425],bumper:[.3,2300,.12,360],drain:[.27,1450,.48,120],star:[.2,3400,.18,5300],launch:[.24,700,.23,3900],hit:[.23,2200,.074,240],win:[.25,700,.54,5400]})[k]||[.11,1500,.1,320];
 const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),gain=ctx.createGain();
 src.buffer=noise;f.type=k==='flip'?'lowpass':'bandpass';f.Q.value=k==='star'?6:1.4;
 f.frequency.setValueAtTime(hz,n);f.frequency.exponentialRampToValueAtTime(to,n+dur);
 gain.gain.setValueAtTime(.001,n);gain.gain.linearRampToValueAtTime(v,n+.004);gain.gain.exponentialRampToValueAtTime(.0001,n+dur);
 src.connect(f).connect(gain).connect(ctx.destination);src.start(n);src.stop(n+dur)
}
const boxes=seats.map(i=>{
 const box=document.createElement('div'),row=document.createElement('div');
 for(const el of [box,row])el.style.setProperty('--hue',hues[i]);
 box.className='scorebox';box.innerHTML='<svg class="mark" viewBox="0 0 40 40" aria-hidden="true">'+markers[i]+'</svg><span class="name"></span><strong>0</strong><div class="life"></div>';
 $('hud').append(box);row.className='seat';
 row.innerHTML='<i>P'+(i+1)+'</i><span class="side"></span><div class="keys"><kbd></kbd><kbd></kbd></div><button></button>';
 $('seats').append(row);const btn=row.lastElementChild;
 btn.onclick=()=>{if(!me&&!party&&i>0){setBot(i,!cpu[i]);update()}};
 return {box,row,btn,name:box.children[1],score:box.children[2],life:box.lastElementChild,caps:row.querySelectorAll('kbd')}
});
function setBot(i,v){
 if(!i||me||net(i)||party?.slots?.includes(i))return;
 cpu[i]=v;game.bots[i]=v
}
function emptyInputs(){
 pending.clear();latch.clear();gamepads.fill(0);party?.set(0)
}
function reset(){
 emptyInputs();round++;latest=null;count=0;events=[];note='';until=0;elapsed=0;
 game=Arena.create({seed:Math.floor(Math.random()*4294967296),bots:cpu,endless,onEvent:impact});
 if(party&&!me)for(const p of party.remotes.values())game.bots[p.seat]=!!p.away;
 phase='ready';soundtrack();update();party?.kick()
}
function impact(e){
 displayEvent(e);
 if(!me&&party&&e.type!=='wall'){
  events.push([++eventId,e.type,e.seat,Math.round(e.x),Math.round(e.y),e.points||0]);
  if(events.length>7)events.shift()
 }
}
function displayEvent(e){
 paint.burst(e,calm);fx(e.type);
 if(e.type==='out')msg(sideName(e.seat)+' is out. Gate closed.',2000);
 else if(e.type==='drain'&&!endless)msg(sideName(e.seat)+' lost a life.',1600)
}
function setText(el,txt){if(el.textContent!==txt)el.textContent=txt}
function update(){
 const open=phase==='ready',over=phase==='over',paused=phase==='pause';
 main.classList.toggle('live',!open);main.style.setProperty('--me',hues[me]);
 for(const i of seats){
  const p=game.players[i],{row,box,btn,name,score,life,caps}=boxes[i];
  const desc=game.bots[i]?'CPU':i===me?'You':net(i)?'Online':'Player';
  const label=i===me?'You':game.bots[i]?'CPU':directions[place(i)];
  box.dataset.place=place(i);
  setText(name,'P'+(i+1)+' · '+label);
  setText(score,fmt(p.score));box.classList.toggle('out',!p.lives);
  const val=String(endless?'∞':p.lives);
  if(life.dataset.value!==val){
   life.dataset.value=val;life.innerHTML=endless?'∞':!p.lives?'OUT':[0,1,2].map(j=>'<i class="'+(j<p.lives?'':'gone')+'"></i>').join('');
   life.setAttribute('aria-label',endless?'Endless':p.lives+(p.lives===1?' life':' lives'))
  }
  setText(row.children[1],directions[place(i)]);
  setText(btn,desc);btn.dataset.mode=desc==='CPU'?'cpu':desc==='Online'?'online':'human';
  btn.disabled=!!party||!i||over||!p.lives;
  btn.setAttribute('aria-label',sideName(i)+' · '+desc+(btn.disabled?'':' · switch to '+(human(i)?'CPU':'Player')));
  caps.forEach((k,j)=>{
   k.hidden=!!me&&i!==me;
   setText(k,(i===me?letters[0]:letters[i])[j]);k.classList.toggle('on',!!(p.mask&(1<<(place(i)>=2?1-j:j))))
  })
 }
 setText($('all'),cpu.some(Boolean)?'4 local players':'Solo vs CPU');$('all').hidden=!!party||!open;
 setText($('seatTitle'),party?(me?'Visiting · P'+(me+1):'Host · '+(party.remotes.size+1)+' online'):'Players');
 for(const [id,state] of [['battle',!endless],['free',endless]]){
  $(id).disabled=!open||!!me;$(id).setAttribute('aria-pressed',String(state))
 }
 const title=me?(over?'Results':open?'Waiting for host':paused?'Paused by host':'Your seat · P'+(me+1)):
   open?'Launch':paused?'Resume':over?'Results':'Pause';
 const btn=$('primary');
 if(btn.dataset.state!==title){btn.dataset.state=title;btn.textContent=title;
  if(!me&&!over){const k=document.createElement('kbd');k.textContent='Space';btn.append(k)}
 }
 btn.disabled=!!me&&!over;
 $('connect').classList.toggle('online',!!party);
 setText($('connect').lastElementChild,!party?'Play online':!me?'Invite · '+party.remotes.size+'/'+party.slots.length:party.isDirect()?'Room · Direct':'Room · Relay');
 const help=paused&&!me?'Setup':'How to play';
 setText($('guide').lastElementChild,help);$('guide').setAttribute('aria-label',help);$('guide').title=help;
 $('helpIcon').style.display=help==='Setup'?'none':'';$('setupIcon').style.display=help==='Setup'?'':'none';
 let tip=endless?'Every puck returns. Keep stealing shots and chase the highest score.':'Return any puck to claim it. Guard your drain. Last player standing wins.';
 if(me&&open)tip='You’re P'+(me+1)+'. Your lane is at the bottom. The host launches all four pucks.';
 else if(active())tip=game.players[me].lives?'You’re P'+(me+1)+' · Defend the lower lane. Catch stars for 250 points.':'Your gate is closed. Watch the remaining players battle it out.';
 if(party&&clock()-party.seen>5000)tip='Reconnecting to the room…';
 if(paused)tip=me?'Waiting for the host to resume.':'Paused. Select Setup to return to the lobby.';
 setText($('tip'),until>clock()?note:tip);
 const cover=phase==='count'?String(Math.max(1,Math.ceil(count))):paused?'Paused':over?'P'+(game.winner+1)+' wins':me&&!latest?'Connecting':'';
 $('call').hidden=!cover;setText($('call'),cover);
 if(sheet.open&&modal==='online'&&party)roomDetails()
}
function pop(id,text){
 emptyInputs();modal=id;
 for(const k of ['online','instructions','confirm','result'])$(k).hidden=k!==id;
 setText($('title'),text);if(!sheet.open)sheet.showModal();sheet.scrollTop=0
}
function dismiss(){modal='';sheet.close();emptyInputs()}
function confirmChoice(text,action){
 pop('confirm','Back to setup?');setText($('question'),text);
 $('proceed').onclick=()=>{dismiss();action()}
}
function results(){
 pop('result',sideName(game.winner)+' wins');
 setText($('ending'),'Last player standing · '+fmt(game.players[game.winner].score)+' points');
 const list=$('ranks');list.replaceChildren();
 seats.slice().sort((a,b)=>game.players[b].score-game.players[a].score).forEach(i=>{
  const row=document.createElement('div');row.className='row';row.style.setProperty('--hue',hues[i]);
  row.innerHTML='<span>'+sideName(i)+(game.bots[i]?' · CPU':'')+'</span><strong>'+fmt(game.players[i].score)+'</strong>';list.append(row)
 });
 $('again').hidden=!!me;setText($('setup'),me?'Back to table':'Setup')
}
function begin(){
 if(me)return;
 if(phase==='over')reset();wake();phase='count';count=2.8;elapsed=0;update();soundtrack();party?.kick()
}
function pause(){
 if(me||!active())return;
 emptyInputs();phase='pause';soundtrack();update();party?.kick()
}
function primary(){
 if(sheet.open)return;
 if(phase==='over')return results();
 if(me)return;
 if(phase==='ready')return begin();
 if(active())return pause();
 if(phase==='pause'){wake();phase=count>0?'count':'live';soundtrack();update();party?.kick()}
}
$('primary').onclick=primary;
$('all').onclick=()=>{const val=!cpu.some(Boolean);for(let i=1;i<=3;i++)setBot(i,val);update()};
$('battle').onclick=()=>{endless=false;reset()};$('free').onclick=()=>{endless=true;reset()};
$('again').onclick=()=>{dismiss();begin()};$('setup').onclick=()=>{dismiss();if(!me)reset()};
$('close').onclick=$('cancel').onclick=dismiss;
sheet.oncancel=e=>{e.preventDefault();dismiss()};
$('guide').onclick=()=>{
 if(phase==='pause'&&!me)return confirmChoice('End this match and return all four seats to setup?',reset);
 pause();pop('instructions','How to play')
};
$('reduce').onclick=()=>{calm=!calm;save('calm',calm);reduceText()};
function reduceText(){$('reduce').textContent='Reduced effects · '+(calm?'On':'Off')}
$('sound').onclick=()=>{muted=!muted;save('muted',muted);wake();soundtrack()};
$('expand').hidden=!document.fullscreenEnabled;
$('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{msg('Full screen is unavailable here.')}};

// An invited client draws only a bounded numeric frame and plays the owner's events.
// Positions glide toward the newest sample. A local flipper always moves immediately.
const round1=n=>Math.round(n*10)/10,round2=n=>Math.round(n*100)/100;
function pace(){
 // Allow extra reaction time for seats on the HTTP fallback.
 if(party&&!me)for(const peer of party.remotes.values())if(!party.isDirect(peer))return .72;
 return 1
}
function frame(){
 return [round,phase,endless,round1(count),game.winner,
  game.players.map((p,i)=>[p.lives,p.score,round2(p.guard),p.mask,...p.slings.map(round2),+game.bots[i]]),
  game.balls.map(b=>[round1(b.x),round1(b.y),round1(b.vx),round1(b.vy),b.owner,round2(b.delay),b.through]),
  game.flippers.map(f=>round2(f.up)),game.bumpers.map(b=>round2(b.flash)),game.stars.map(s=>round2(s.cooldown)),events,pace()]
}
const bounded=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max,seatNum=n=>seats.includes(n),
 vector=(a,n,check)=>Array.isArray(a)&&a.length===n&&a.every(check);
function consume(data){
 if(!Array.isArray(data)||data.length!==12)return false;
 const [r,ph,free,cd,win,ps,bs,fs,ms,ss,ev,speed]=data;
 if((speed!==1&&speed!==.72)||!Number.isSafeInteger(r)||!['ready','live','pause','over','count'].includes(ph)||typeof free!=='boolean'||!bounded(cd,0,3)||
 (ph==='over'?!seatNum(win):win!==null)||
 !vector(ps,4,p=>vector(p,7,n=>bounded(n,0,1e12))&&seatNum(p[0])&&seatNum(p[3])&&p[4]<=1&&p[5]<=1)||
 !vector(bs,4,b=>vector(b,7,n=>bounded(n,-4000,4000))&&seatNum(b[4])&&bounded(b[5],0,2)&&Number.isInteger(b[6])&&bounded(b[6],-1,3))||
 !vector(fs,8,n=>bounded(n,0,1))||!vector(ms,13,n=>bounded(n,0,.21))||!vector(ss,8,n=>bounded(n,0,4))||
 !Array.isArray(ev)||ev.length>7)return false;
 const changed=round!==r||!latest,shift=ph!==phase;
 if(changed){
  round=r;game=Arena.create({endless:free});preview=Arena.create({bots:seats.map(()=>false),endless:true});if(sheet.open&&modal==='result')dismiss()
 }
 phase=ph;count=cd;game.winner=win;endless=free;
 ps.forEach(([lives,score,guard,mask,l,h,bot],i)=>{
  Object.assign(game.players[i],{lives,score,guard,mask,slings:[l,h]});game.bots[i]=!!bot
 });
 game.bumpers.forEach((b,i)=>b.flash=ms[i]);game.stars.forEach((s,i)=>s.cooldown=ss[i]);
 bs.forEach(([x,y,vx,vy,owner,delay],j)=>{
  const b=game.balls[j];if(changed||ph!=='live'||delay||b.delay||Math.hypot(x-b.x,y-b.y)>230)Object.assign(b,{x,y});
  Object.assign(b,{owner,vx,vy,delay})
 });
 // A disposable forecast runs the same collision solver between network frames.
 // It cannot award points, decide a loss or alter the host's actual simulation.
 latest={bs,fs,at:clock(),debt:0,speed};
 game.balls.forEach((b,i)=>{
  const q=preview.balls[i], [x,y]=bs[i];
  Object.assign(q,{x,y,vx:b.vx,vy:b.vy,owner:b.owner,delay:b.delay,ax:x,ay:y,through:bs[i][6],stall:0,slow:0})
 });
 for(const i of seats)Object.assign(preview.players[i],{lives:ps[i][0],mask:ps[i][3],guard:ps[i][2]});
 preview.flippers.forEach((f,i)=>{
  f.up=f.seat===me?game.flippers[i].up:fs[i];setTip(f)
 });
 for(const a of ev){
  if(!Array.isArray(a))continue;
  const [n,type,seat,x,y,points]=a;
  if(n<=lastSeq||!Number.isSafeInteger(n)||typeof type!=='string'||!seatNum(seat)||!bounded(x,-630,630)||!bounded(y,-630,630)||!bounded(points,0,500))continue;
  lastSeq=n;if(!changed)displayEvent({type,seat,x,y,points})
 }
 if(shift||changed){
  soundtrack();update();
  if(ph==='over'&&!sheet.open)results()
 }
 return true
}
function setTip(f){
 const a=(25-58*f.up)*Math.PI/180,v=Arena.world(f.seat,-f.side*120*Math.cos(a),120*Math.sin(a));
 f.x2=f.x+v.x;f.y2=f.y+v.y
}
function remoteStep(dt,now,own){
 if(!latest)return;
 if(phase==='live'&&now-latest.at<340){
  latest.debt+=dt*latest.speed;
  const buttons=game.players.map((p,i)=>i===me?own:p.mask);
  while(latest.debt>=Arena.DT){preview.step(buttons);latest.debt-=Arena.DT}
  game.balls.forEach((b,i)=>{
   const q=preview.balls[i],blend=1-Math.exp(-dt*40);
   if(!q.delay&&!b.delay){b.x+=(q.x-b.x)*blend;b.y+=(q.y-b.y)*blend}
  })
 }
 game.flippers.forEach((f,i)=>{
  const user=f.seat===me&&game.players[me].lives&&active();
  if(user){
   const on=own&(f.side<0?1:2);
   f.up=Math.max(0,Math.min(1,f.up+(on?dt/.073:-dt/.12)))
  }else f.up=latest.fs[i];
  setTip(f)
 })
}
function roomDetails(){
 const names=[...party.remotes.values()].map(p=>'P'+(p.seat+1)+' · '+(p.away?'Reconnecting':party.isDirect(p)?'Direct':'Relay'));
 setText($('party'),me?'You’re P'+(me+1)+'. Your flippers are at the bottom. '+(party.isDirect()?'Connected directly.':'Using the site relay.'):
  (names.length?names.join('  /  ')+'. ':'')+(party.slots.length===names.length?'All seats filled.':(party.slots.length-names.length)+' open. The computer covers empty seats.'))
}
function available(){return seats.filter(i=>i&&cpu[i])}
function roomPane(){
 pause();pop('online',party?'Your room':'Play online');
 $('lobby').hidden=!!party;$('invitation').hidden=!party;$('networkMsg').textContent='';
 if(party){
  $('hostInfo').hidden=!!me;$('roomCode').value=party.auth.code.match(/.{4}/g).join(' ');
  $('leave').textContent=me?'Leave room':'Close room';roomDetails()
 }else{
  const n=available().length;
  $('hostBlock').hidden=phase!=='ready';
  $('host').disabled=!n;
  $('availability').textContent=n?n+(n===1?' seat':' seats')+' available. Any local players keep their seats.':'Switch a local player to CPU to open a seat for a friend.';
  $('invited').textContent=phase==='ready'?'Host a table here, or use a friend’s room code.':'Return to setup to create a new room. Joining another room replaces your current game.'
 }
}
function offline(send){
 const guest=me>0;
 party?.stop(send);party=null;me=0;latest=null;lastSeq=0;
 if(guest){endless=false;reset()}else{for(const i of seats)game.bots[i]=cpu[i];update()}
}
function roomFailed(){
 dismiss();offline(false);pause();msg('Room closed or connection lost. Back on this screen.',7000)
}
async function connect(host){
 if(party||busy)return;
 const code=$('code').value.toUpperCase().replace(/[ -]/g,'');
 if(!host&&!/^[A-HJ-NP-Z2-9]{12}$/.test(code)){$('networkMsg').textContent='Enter all 12 characters of the invite code.';return}
 wake();busy=true;$('host').disabled=$('join').disabled=true;
 $('networkMsg').textContent=host?'Opening your table…':'Finding a seat…';
 const relay=$('relay').checked;
 try{
  const info=await postRoom(host?{action:'create',slots:available()}:{action:'join',code});
  if(!sheet.open||modal!=='online'){
   postRoom({action:'close',token:info.token,code:info.code},true).catch(()=>{});return
  }
  emptyInputs();
  if(!host){phase='ready';me=info.seat;latest=null;lastSeq=0;game=Arena.create();note='';until=0}
  party=new Party(info,{frame,consume,relay,live:active,failed:roomFailed,change:(i,connected)=>{
   game.bots[i]=!connected;msg('P'+(i+1)+(connected?' joined the table.':' is back on CPU.'));update()
  }});
  party.start();update();
  if(host)roomPane();else{dismiss();msg('You’re P'+(me+1)+' · Use the lower flippers.',4400)}
 }catch(e){
  $('networkMsg').textContent=({expired:'That room is closed. Ask the host for a new code.',full:'All guest seats are taken.',busy:'Rooms are busy. Try again shortly.',code:'That code is invalid.'})[e.message]||'Couldn’t reach the room service. Try again.'
 }finally{busy=false;$('host').disabled=!available().length;$('join').disabled=false}
}
$('host').onclick=()=>connect(true);$('join').onclick=()=>connect(false);
$('code').onkeydown=e=>{if(e.key==='Enter')connect(false)};
$('copy').onclick=async()=>{
 const link=location.origin+location.pathname+'#join='+party.auth.code;
 try{await navigator.clipboard.writeText(link);$('networkMsg').textContent='Link copied. Share it with your friends.'}
 catch{$('roomCode').focus();$('roomCode').select();$('networkMsg').textContent='Copy the selected room code to share it.'}
};
$('returnGame').onclick=dismiss;
$('leave').onclick=()=>{dismiss();offline(true);msg('Room closed. Local play is ready.')};
$('connect').onclick=roomPane;
window.addEventListener('pagehide',()=>{if(party)offline(true)});
function invite(){
 const code=new URLSearchParams(location.hash.slice(1)).get('join');
 if(code&&!party){
  history.replaceState(null,'',location.pathname+location.search);
  $('code').value=code.slice(0,16);roomPane();
  $('hostBlock').hidden=true;$('invited').textContent='Your friend invited you to a four-way game. Select Join to take a seat.'
 }
}
window.addEventListener('hashchange',invite);

// A seat's own left and right are relative to the center. Keyboard labels instead
// follow the screen, so the left key always fires the visually left paddle.
function down(id,i,m){
 if(sheet.open||phase==='over'||!game.players[i].lives||net(i)||(me&&me!==i))return;
 if(!me&&game.bots[i]&&party)return;
 if(!me&&game.bots[i]){setBot(i,false);update()}
 pending.set(id,{i,m});latch.set(i*4+m,clock()+(party?120:87));wake();
 if(me&&active())party?.set(maskFor(i))
}
function maskFor(i){
 let val=gamepads[i];for(const p of pending.values())if(p.i===i)val|=p.m;
 for(const bit of [1,2])if(latch.get(i*4+bit)>clock())val|=bit;
 return val
}
function mapping(code){
 if(me)return code==='ArrowLeft'?[me,1]:code==='ArrowRight'?[me,2]:null;
 for(const i of seats){const j=keys[i].indexOf(code);if(j!==-1)return [i,1<<(i>=2?1-j:j)]}
}
window.addEventListener('keydown',e=>{
 if(sheet.open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Space'||e.code==='Escape'||e.code==='ArrowUp'||e.code==='ArrowDown'){
  if(e.code==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&e.target!==$('primary')&&phase==='ready')return;
  e.preventDefault();if(e.repeat)return;
  if(e.code==='Escape'||e.code==='ArrowDown')active()?pause():phase==='pause'&&primary();
  else if(e.code==='ArrowUp'&&active())return;
  else primary();return
 }
 const pair=mapping(e.code);if(!pair)return;
 e.preventDefault();if(!e.repeat)down(e.code,...pair)
});
window.addEventListener('keyup',e=>pending.delete(e.code));
window.addEventListener('blur',()=>{emptyInputs();if(!party)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){emptyInputs();pause()}soundtrack()});
function contact(evt){
 const box=canvas.getBoundingClientRect(),x=(evt.clientX-box.left)*1200/box.width-600,y=(evt.clientY-box.top)*1200/box.height-600;
 if(Math.max(Math.abs(x),Math.abs(y))<205)return;
 const j=Math.abs(y)>Math.abs(x)?(y>0?0:2):(x>0?3:1);
 const i=(j+me)%4,p=Arena.local(j,x,y);
 if(Math.abs(p.x)>290||me&&i!==me)return;
 return [i,p.x<0?1:2]
}
for(const el of [canvas,$('left'),$('right')]){
 el.onpointerdown=e=>{
  e.preventDefault();const a=el===canvas?contact(e):[me,el===$('left')?1:2];
  if(!a)return;
  el.setPointerCapture(e.pointerId);down(e.pointerId,...a)
 };
 el.oncontextmenu=e=>e.preventDefault();
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>pending.delete(e.pointerId)
}
let startHeld=false;
function pads(){
 let devices;try{devices=navigator.getGamepads?.()}catch{return}
 if(!devices||sheet.open)return;
 let start=false;
 for(const i of seats){
  if(me&&i!==me)continue;
  const d=devices[me?0:i];
  const bit=k=>!!d?.buttons[k]?.pressed;
  const v=(bit(4)||bit(6)||bit(14)?1:0)|(bit(5)||bit(7)||bit(15)?2:0);
  if(net(i)||!me&&party?.slots.includes(i))continue;
  if(v&&!gamepads[i]&&!me&&game.bots[i])setBot(i,false);
  gamepads[i]=v;start=start||bit(9)
 }
 if(start&&!startHeld)primary();
 startHeld=start
}
window.addEventListener('gamepaddisconnected',e=>{gamepads.fill(0);if(!me&&e.gamepad.index>0&&e.gamepad.index<4)setBot(e.gamepad.index,true)});
let prev=clock(),lastHUD=0;
function tick(now){
 const dt=Math.max(0,Math.min(.075,(now-prev)/1000));prev=now;
 pads();
 const input=seats.map(i=>net(i)?party.read(i):maskFor(i));
 if(me){
  party.set(!sheet.open&&active()?input[me]:0);remoteStep(dt,now,input[me])
 }else{
  if(phase==='count'){
   count=Math.max(0,count-dt);if(!count){phase='live';fx('launch');party?.kick()}
  }
  if(phase==='live'){
   elapsed+=dt*pace();
   while(elapsed>=Arena.DT){
    game.step(input);elapsed-=Arena.DT;
    if(game.winner!==null){
     phase='over';emptyInputs();soundtrack();update();results();party?.kick();break
    }
   }
  }
 }
 if(now-lastHUD>60){update();lastHUD=now}
 paint.draw(game,me,now/1000,dt,calm,active());
 requestAnimationFrame(tick)
}
const vertical=matchMedia('(orientation:portrait),(max-width:780px) and (min-height:625px)');
function placeTools(){(vertical.matches?$('heading'):document.querySelector('aside')).append($('tools'))}
vertical.addEventListener('change',placeTools);placeTools();
reset();reduceText();invite();requestAnimationFrame(tick)
})();
