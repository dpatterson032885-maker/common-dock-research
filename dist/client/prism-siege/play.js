(()=>{
'use strict';
const $=id=>document.getElementById(id),seats=[0,1,2,3],directions=['Bottom left','Top left','Top right','Bottom right'],
 letters=[['←','→'],['A','D'],['J','L'],['V','N']],
 keys=[['ArrowLeft','ArrowRight'],['KeyA','KeyD'],['KeyJ','KeyL'],['KeyV','KeyN']],
 main=document.querySelector('main'),canvas=$('board'),sheet=$('sheet'),paint=painter(canvas,$('nebula'));
const read=(key,d)=>{try{return JSON.parse(localStorage.getItem('ps1.'+key))??d}catch{return d}};
const save=(key,v)=>{try{localStorage.setItem('ps1.'+key,JSON.stringify(v))}catch{}};
const cpu=[false,true,true,true],pending=new Map(),latch=new Map(),gamepads=[0,0,0,0];
let preview,game,phase='ready',round=0,teams=false,count=0,party=null,me=0,muted=read('muted',false),calm=read('calm',matchMedia('(prefers-reduced-motion: reduce)').matches);
let note='',until=0,elapsed=0,modal='',lastSeq=0,events=[],eventId=0,latest=null,busy=false;
const clock=()=>performance.now(),active=()=>phase==='live'||phase==='count',
 net=i=>party&&!me&&party.remotes.has(i),
 human=i=>!game.bots[i],place=i=>(i-me+4)%4,
 sideName=i=>'P'+(i+1)+' · '+directions[place(i)],
 fmt=n=>n.toLocaleString('en-US'),msg=(s,len=3200)=>{note=s;until=clock()+len};
const track=$('track');track.volume=.28;let ctx=null,noise=null;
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
 const [v,hz,dur,to]=({flip:[.21,1800,.067,425],brick:[.3,2300,.12,360],core:[.27,1450,.48,120],out:[.46,900,.54,48],boost:[.2,3400,.18,5300],launch:[.24,700,.23,3900],hit:[.36,3100,.12,175],win:[.25,700,.54,5400]})[k]||[.11,1500,.1,320];
 const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),gain=ctx.createGain();
 src.buffer=noise;f.type=k==='flip'?'lowpass':'bandpass';f.Q.value=k==='boost'?6:1.4;
 f.frequency.setValueAtTime(hz,n);f.frequency.exponentialRampToValueAtTime(to,n+dur);
 gain.gain.setValueAtTime(.001,n);gain.gain.linearRampToValueAtTime(v,n+.004);gain.gain.exponentialRampToValueAtTime(.0001,n+dur);
 src.connect(f).connect(gain).connect(ctx.destination);src.start(n);src.stop(n+dur)
}
const swap=(i,m)=>place(i)===1||place(i)===2?(m&1)*2+(m>>1):m;
function winnerName(){
 if(game.winner===null)return '';
 if(teams)return game.winner%2?'P2 + P4 win':'P1 + P3 win';
 return 'P'+(game.winner+1)+' wins'
}
const boxes=seats.map(i=>{
 const row=document.createElement('div');
 row.style.setProperty('--hue',hues[i]);row.className='seat';
 row.innerHTML='<i>P'+(i+1)+'</i><div class="life"></div><strong>0</strong><div class="keys"><kbd></kbd><kbd></kbd></div><button></button><div class="bar"></div>';
 $('seats').append(row);const btn=row.children[4];
 btn.onclick=()=>{if(!me&&!party&&i>0){setBot(i,!cpu[i]);update()}};
 return {row,btn,score:row.children[2],life:row.children[1],caps:row.querySelectorAll('kbd')}
});
function setBot(i,v){
 if(!i||me||net(i)||party?.slots?.includes(i))return;
 cpu[i]=v;game.bots[i]=v
}
function emptyInputs(){
 pending.clear();latch.clear();gamepads.fill(0);party?.set(0)
}
let wins=[0,0,0,0],showResult;
function reset(rematch=false){
 clearTimeout(showResult);
 if(!rematch)wins.fill(0);
 emptyInputs();round++;latest=null;count=0;events=[];note='';until=0;elapsed=0;
 paint.reset();game=Arena.create({seed:Math.floor(Math.random()*4294967296),bots:cpu,teams,onEvent:impact});
 if(party&&!me)for(const p of party.remotes.values())game.bots[p.seat]=!!p.away;
 phase='ready';soundtrack();update();party?.kick()
}
function impact(e){
 displayEvent(e);
 if(!me&&party&&e.type!=='wall'){
  events.push([++eventId,e.type,e.seat,Math.round(e.x),Math.round(e.y),e.points||0,e.owner??-1,e.pierce||0]);
  if(events.length>7)events.shift()
 }
}
function displayEvent(e){
 paint.burst(e,calm);fx(e.type);
 const who='P'+(e.seat+1);
 if(e.type==='out')msg(who+' lost their last crystal.',2300);
 if(e.type==='launch')msg(e.id===2?'Triple threat! Three comets in play.':'Double trouble! A second comet has joined.',2100);
 if(e.type==='core')msg(who+' took a direct hit!',1500);
 if(e.type==='hit'&&e.pierce)msg(who+' fired a piercing shot!',1350)
}
function setText(el,txt){if(el.textContent!==txt)el.textContent=txt}
function update(){
 const open=phase==='ready',over=phase==='over',paused=phase==='pause';
 main.classList.toggle('live',!open);main.style.setProperty('--me',hues[me]);
 for(const i of seats){
  const p=game.players[i],{row,btn,score,life,caps}=boxes[i];
  const desc=game.bots[i]?'CPU':i===me?'You':net(i)?'Online':'Player';
  row.style.setProperty('--rot',place(i)*90+'deg');
  row.style.setProperty('--order',[3,1,2,4][place(i)]);
  row.style.setProperty('--energy',Math.max(0,1-p.cool/8));
  row.classList.toggle('out',!p.lives);setText(score,String(p.score).padStart(4,'0'));
  const val=String(p.lives);
  if(life.dataset.value!==val){
   life.dataset.value=val;life.innerHTML=!p.lives?'OUT':[0,1,2].map(j=>'<i class="'+(j<p.lives?'':'gone')+'"></i>').join('');
   life.setAttribute('aria-label',p.lives+(p.lives===1?' life':' lives'))
  }
  setText(btn,desc);btn.dataset.mode=desc==='CPU'?'cpu':desc==='Online'?'online':'human';
  btn.disabled=!!party||!i||over||!p.lives;
  btn.setAttribute('aria-label',sideName(i)+' · '+desc+(btn.disabled?'':' · switch to '+(human(i)?'CPU':'Player')));
  caps.forEach((k,j)=>{
   k.hidden=(!!me&&i!==me)||!!net(i);
   setText(k,(i===me?letters[0]:letters[i])[j]);k.classList.toggle('on',!!(p.mask&swap(i,1<<j)))
  })
 }
 const local=game.players[me];
 setText($('charge'),local.charged?'Charged':local.cool>0?Math.ceil(local.cool)+'s':'Boost');
 $('charge').disabled=local.cool>0||!local.lives;
setText($('all'),cpu.some(Boolean)?'4 local players':'Solo vs CPU');$('all').hidden=!!party||!open;
 setText($('seatTitle'),party?(me?'Visiting · P'+(me+1):'Host · '+(party.remotes.size+1)+' online'):'Players');
 for(const [id,state] of [['battle',!teams],['free',teams]]){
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
 let tip=teams?'P1 + P3 vs P2 + P4. A partner’s comet bounces safely off your walls.':'Guard your core. Press both keys to charge a shot that blasts through two bricks.';
 if(!teams&&open&&matchMedia('(pointer:coarse)').matches)tip='Drag in your corner to aim. Tap Boost to smash through two bricks.';
 if(me&&open)tip='You’re P'+(me+1)+' at bottom left. The host launches the match.';
 else if(active())tip=local.lives?(local.charged?'Charged! Return a comet now to pierce two bricks.':local.cool>0?'Boost recharging. Move as you hit to steer the rebound.':'Boost ready! Press both keys or tap your core to widen your shield.'):'You’re out. Watch the remaining cores battle it out.';
 if(party&&clock()-party.seen>5000)tip='Reconnecting to the room…';
 if(over)tip=winnerName()+'! Choose Results for the scores.';
 if(paused)tip=me?'Waiting for the host to resume.':'Paused. Select Setup to return to the lobby.';
 setText($('tip'),until>clock()?note:tip);
 const cover=phase==='count'?String(Math.max(1,Math.ceil(count))):paused?'Paused':over?winnerName():me&&!latest?'Connecting':'';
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
function finish(){
 const ended=game;
 clearTimeout(showResult);
 showResult=setTimeout(()=>{
  if(phase==='over'&&game===ended&&!sheet.open)results()
 },calm?100:1250)
}
function results(){
 pop('result',winnerName());
 setText($('ending'),'Points this round · Wins by '+(teams?'team':'seat')+' across rematches');
 const list=$('ranks');list.replaceChildren();
 seats.slice().sort((a,b)=>game.players[b].score-game.players[a].score).forEach(i=>{
  const row=document.createElement('div');row.className='row';row.style.setProperty('--hue',hues[i]);
  row.innerHTML='<span>'+sideName(i)+(game.bots[i]?' · CPU':'')+'</span><strong>'+fmt(game.players[i].score)+' pts</strong><small>'+wins[i]+(wins[i]===1?' win':' wins')+'</small>';list.append(row)
 });
 $('again').hidden=!!me;setText($('setup'),me?'Back to arena':'Setup')
}
function begin(){
 if(me)return;
 if(phase==='over')reset(true);wake();phase='count';count=2.65;elapsed=0;update();soundtrack();party?.kick()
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
$('battle').onclick=()=>{teams=false;reset()};$('free').onclick=()=>{teams=true;reset()};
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

function pace(){
 // Allow extra reaction time for seats on the HTTP fallback.
 if(party&&!me)for(const peer of party.remotes.values())if(!party.isDirect(peer))return .72;
 return 1
}
function frame(){
 const snap=game.snapshot();snap.wins=wins.slice();
 return [round,phase,Math.round(10*count)/10,snap,events,pace()]
}
const bounded=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max,seatNum=n=>seats.includes(n);
function consume(data){
 if(!Array.isArray(data)||data.length!==6)return false;
 const [r,ph,cd,snap,ev,speed]=data;
 if((speed!==1&&speed!==.72)||!Number.isSafeInteger(r)||!['ready','live','pause','over','count'].includes(ph)||
  !bounded(cd,0,3)||!Arena.valid(snap)||(ph==='over')!==(snap.winner!==null)||!Array.isArray(ev)||ev.length>7)return false;
 const changed=round!==r||!latest,shift=ph!==phase;
 if(changed){
  round=r;game=Arena.create();preview=Arena.create();paint.reset();
  if(sheet.open&&modal==='result')dismiss()
 }
 phase=ph;count=cd;teams=snap.teams;wins=snap.wins.slice();
 game.apply(snap,changed||ph!=='live'?1:.45);
 preview.apply(snap);
 latest={at:clock(),debt:0,speed};
 for(const a of ev){
  if(!Array.isArray(a))continue;
  const [n,type,seat,x,y,points,owner,pierce]=a;
  if(n<=lastSeq||!Number.isSafeInteger(n)||!['core','brick','launch','out','boost','hit','win'].includes(type)||
     !(seatNum(seat)||seat===-1)||!bounded(x,-630,630)||!bounded(y,-630,630)||!bounded(points,0,500)||
     !(seatNum(owner)||owner===-1)||!bounded(pierce,0,2))continue;
  lastSeq=n;if(!changed)displayEvent({type,seat,x,y,points,owner,pierce,id:snap.b.length-1})
 }
 if(shift||changed){
  soundtrack();update();if(ph==='over'&&!sheet.open)finish()
 }
 return true
}
// Only motion is forecast between messages. Damage, points and winners come from the host.
function remoteStep(dt,now,own){
 if(!latest||phase!=='live'||now-latest.at>400)return;
 latest.debt+=dt*latest.speed;
 const keys=game.players.map((p,i)=>i===me?own:p.mask);
 while(latest.debt>=Arena.DT){preview.step(keys);latest.debt-=Arena.DT}
 const t=1-Math.exp(-dt*41);
 game.balls.forEach((b,i)=>{
   const q=preview.balls[i];b.x+=(q.x-b.x)*t;b.y+=(q.y-b.y)*t
 });
 game.players.forEach((p,i)=>{
  const q=preview.players[i];p.a+=(q.a-p.a)*t;p.half+=(q.half-p.half)*t;
  if(i===me&&p.lives)p.mask=own
 })
}
function roomDetails(){
 const names=[...party.remotes.values()].map(p=>'P'+(p.seat+1)+' · '+(p.away?'Reconnecting':party.isDirect(p)?'Direct':'Relay'));
 setText($('party'),me?'You’re P'+(me+1)+'. Your crystal is at bottom left. '+(party.isDirect()?'Connected directly.':'Using the site relay.'):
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
  $('invited').textContent=phase==='ready'?'Host a match here, or use a friend’s room code.':'Return to setup to create a new room. Joining another room replaces your current game.'
 }
}
function offline(send){
 const guest=me>0;
 party?.stop(send);party=null;me=0;latest=null;lastSeq=0;
 if(guest){teams=false;reset()}else{for(const i of seats)game.bots[i]=cpu[i];update()}
}
function roomFailed(){
 dismiss();offline(false);pause();msg('Room closed or connection lost. Back on this screen.',7000)
}
async function connect(host){
 if(party||busy)return;
 const code=$('code').value.toUpperCase().replace(/[ -]/g,'');
 if(!host&&!/^[A-HJ-NP-Z2-9]{12}$/.test(code)){$('networkMsg').textContent='Enter all 12 characters of the invite code.';return}
 wake();busy=true;$('host').disabled=$('join').disabled=true;
 $('networkMsg').textContent=host?'Opening your arena…':'Finding a seat…';
 const relay=$('relay').checked;
 try{
  const info=await postRoom(host?{action:'create',slots:available()}:{action:'join',code});
  if(!sheet.open||modal!=='online'){
   postRoom({action:'close',token:info.token,code:info.code},true).catch(()=>{});return
  }
  emptyInputs();
  if(!host){phase='ready';track.pause();me=info.seat;latest=null;lastSeq=0;game=Arena.create();note='';until=0}
  party=new Party(info,{frame,consume,relay,live:active,failed:roomFailed,change:(i,connected)=>{
   game.bots[i]=!connected;msg('P'+(i+1)+(connected?' joined the arena.':' is back on CPU.'));update()
  }});
  party.start();update();
  if(host)roomPane();else{dismiss();msg('You’re P'+(me+1)+' · Guard the lower left.',4400)}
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

// Each drag stays with the corner it began in. The bottom buttons are dedicated to the viewer.
function down(id,i,m,target){
 if(sheet.open||phase==='over'||!game.players[i].lives||net(i)||(me&&me!==i))return;
 if(!me&&game.bots[i]&&party)return;
 if(typeof id==='number'&&!me&&game.bots[i]&&active())return;
 if(!me&&game.bots[i]){setBot(i,false);update()}
 pending.set(id,{i,m,target});if(m===3)latch.set(i,clock()+72);else if(m&&target===undefined)latch.set(4+i,{m,until:clock()+44});wake();
 if(me&&active())party?.set(maskFor(i))
}
function maskFor(i){
 let val=gamepads[i];
 for(const p of pending.values())if(p.i===i){
  if(p.target===undefined)val|=p.m;
  else{const q=game.players[i],delta=p.target-q.a-q.v*.023;val|=Math.abs(delta)<.034?0:delta>0?2:1}
 }
 if(latch.get(i)>clock())return 3;
 if(!val&&latch.get(4+i)?.until>clock())return latch.get(4+i).m;
 return val
}
function mapping(code){
 if(me)return code==='ArrowLeft'?[me,1]:code==='ArrowRight'?[me,2]:null;
 for(const i of seats){const j=keys[i].indexOf(code);if(j!==-1)return [i,swap(i,1<<j)]}
}
window.addEventListener('keydown',e=>{
 if(sheet.open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Space'||e.code==='Escape'||e.code==='ArrowUp'||e.code==='ArrowDown'){

  e.preventDefault();if(e.repeat)return;
  if(e.code==='Escape'||e.code==='ArrowDown')active()?pause():phase==='pause'&&primary();
  else if(e.code==='ArrowUp'&&active())down(e.code,me,3);
  else primary();return
 }
 const pair=mapping(e.code);if(!pair)return;
 e.preventDefault();if(!e.repeat)down(e.code,...pair)
});
window.addEventListener('keyup',e=>pending.delete(e.code));
window.addEventListener('blur',()=>{emptyInputs();if(!party)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){emptyInputs();pause()}soundtrack()});
function contact(evt,fixed){
 const box=canvas.getBoundingClientRect(),x=(evt.clientX-box.left)*1200/box.width-600,y=(evt.clientY-box.top)*1200/box.height-600;
 const j=fixed===undefined?(x<0?(y>0?0:1):(y<0?2:3)):place(fixed),seat=(j+me)%4;
 const p=Arena.local(j,x,y),dx=Math.max(0,p.x+Arena.B),dy=Math.min(0,p.y-Arena.B);
 if(fixed===undefined&&Math.hypot(dx-67,dy+67)<78)return [seat,3];
 return [seat,0,Math.atan2(dy,dx)+seat*Math.PI/2]
}
for(const el of [canvas,$('left'),$('right'),$('charge')]){
 el.onpointerdown=e=>{
  e.preventDefault();
  const a=el===canvas?contact(e):[me,el===$('left')?1:el===$('right')?2:3];
  el.setPointerCapture(e.pointerId);down(e.pointerId,...a)
 };
 el.oncontextmenu=e=>e.preventDefault();
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>pending.delete(e.pointerId)
}
canvas.onpointermove=e=>{
 const p=pending.get(e.pointerId);if(p&&p.target!==undefined)p.target=contact(e,p.i)[2]
};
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
  if((v||bit(0))&&!gamepads[i]&&!me&&game.bots[i])setBot(i,false);
  gamepads[i]=bit(0)?3:swap(i,v);start=start||bit(9)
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
     wins[game.winner]++;
     if(teams)wins[(game.winner+2)%4]++;
     phase='over';emptyInputs();soundtrack();update();finish();party?.kick();break
    }
   }
  }
 }
 if(now-lastHUD>60){update();lastHUD=now}
 paint.draw(game,me,now/1000,dt,calm,phase);
 requestAnimationFrame(tick)
}
const vertical=matchMedia('(orientation:portrait),(max-width:780px) and (min-height:625px)');
function placeTools(){(vertical.matches?$('heading'):document.querySelector('aside')).append($('tools'))}
vertical.addEventListener('change',placeTools);placeTools();
reset();reduceText();invite();requestAnimationFrame(tick)
})();
