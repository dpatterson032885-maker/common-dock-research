'use strict';
(()=>{
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s))
const {roads,models,points,rivals,clamp}=Way
const root=$('#game'),panel=$('#panel'),canvas=$('#view'),draw=Art.make(canvas)
const now=()=>performance.now(),two=n=>String(n).padStart(2,'0')
const clock=ms=>two(Math.floor(ms/60000))+':'+two(Math.floor(ms/1000)%60)+'.'+String(Math.floor(ms)%1000).padStart(3,'0')
const ord=n=>n+(['TH','ST','ND','RD'][n]||'TH')
const html=(id,txt)=>{let n=document.getElementById(id);if(n&&n.innerHTML!==txt)n.innerHTML=txt}
const svg=(d)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
const icons={
 tour:'M8 21h8m-4-6v6M7 3h10v7a5 5 0 01-10 0ZM7 5H3v2a5 5 0 005 5M17 5h4v2a5 5 0 01-5 5',
 race:'M4 22V4m0 0 8-2 8 3v11l-8-3-8 2M12 2v11M4 9l8-2 8 3M8 3v5m8 0v6',
 trial:'M4 21V10a8 8 0 1116 0v11l-4-3-4 3-4-3ZM9 10V8m6 2V8',
 help:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M9 9a3 3 0 116 0c0 2-3 2-3 5m0 3v.1',
 sound:'M3 9h4l6-5v16l-6-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
 quiet:'M3 9h4l6-5v16l-6-5H3ZM17 9l5 6m0-6-5 6',
 disc:'M2 12h.5M6 8v8m4-12v16m4-13v10m4-8v6m4-4v2',
 again:'M4 4v6h6M4 10a8 8 0 11.8 6',
}
const names=['Radio off','Sunline','Violet FM','Ion Trail']
let touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
const load=(k,def=null)=>{try{return JSON.parse(localStorage.getItem('hyperway1:'+k))??def}catch{return def}}
function save(k,v){try{localStorage.setItem('hyperway1:'+k,JSON.stringify(v));return true}catch{return false}}
const prefs={car:0,level:1,auto:touch,station:1,muted:false,tag:'',...load('prefs',{})}
let tour=load('tour'),marks=load('times',{}),course=0,car=prefs.car,mode='race',difficulty=prefs.level
let stage='home',g=null,board=null,ghost=null,connected=false,active=0,toastId
let inputs=new Set(),touches=new Map(),padX=0,auto=prefs.auto,elapsed=0,tape='',ticks=0,sec=-1,postURL='/api/hyperway',countdown=0,last=0,clockwork=0
const reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches
const info=txt=>{$('#toast').textContent=txt;clearTimeout(toastId);toastId=setTimeout(()=>$('#toast').textContent='',2400)}
const km=c=>(c.length/1000).toFixed(1)+' km'
const label=m=>({tour:'World Tour',race:'Single Race',trial:'Ghost Trial'})[m]
const levelNames=['Cruise','Sport','Expert']
const remember=()=>save('prefs',prefs)
function audio(){
 Radio.mute(prefs.muted);Radio.station(prefs.station)
 const sound=prefs.muted?'Enable sound':'Mute sound'
 html('audio',svg(icons[prefs.muted?'quiet':'sound']));$('#audio').title=sound+' (M)';$('#audio').setAttribute('aria-label',sound)
 html('fm',svg(icons.disc)+'<span>'+names[prefs.station]+'</span>')
 $('#fm').title='Change station (R)';$('#fm').setAttribute('aria-label',names[prefs.station]+'. Change radio station')
}
audio()
function safeTag(s){return String(s||'').toUpperCase().replace(/[^0-9A-Z]/g,'').slice(0,3)}
function show(key,body=''){
 stage=key;active++;root.dataset.page=key;const racing=key==='drive'
 const over=racing||key==='pause'||key==='results'
 $('#arc').hidden=key!=='home'
 $('#back').hidden=over||key==='home'
 $('#overlay').hidden=!racing
 panel.hidden=racing
 canvas.hidden=!over
 panel.innerHTML=body;panel.scrollTop=0
 panel.className=key
 if(!racing){
  clearInput()
  if(key!=='pause')Radio.drive(null)
  const el=$('[data-first]');if(el)el.focus({preventScroll:true})
 }
 Radio.pause(key==='pause'||document.hidden)
}
function choice(action,title,desc,icon,gold=false){
 return `<button data-do="${action}" class="choice ${gold?'gold':''}" ${gold?'data-first':''}>${svg(icons[icon])}<span><b>${title}</b><small>${desc}</small></span></button>`
}
function home(){
 g=null
 const mid=tour&&tour.next<roads.length
 show('home',`<div class="titleBlock"><h1><img src="title.svg" alt="Hyperway"></h1>
 <div class="modes">${choice('tour',mid?'Continue tour':'World Tour',mid?two(tour.next+1)+' / 14  ·  '+roads[tour.next].name:'14 stages  ·  Championship','tour',true)}
 ${choice('race','Single Race','Pick any road','race')}
 ${choice('trial','Ghost Trial','Race the site record','trial')}</div>
 <div class="minor"><button data-do="help">${svg(icons.help)}How to play</button>${mid?'<button data-do="new">New tour</button>':''}</div></div>
 <footer><b>PROJECT 963</b><span>14 COURSES<i></i>3 CARS<i></i>1 JOURNEY</span></footer>`)
}
function help(){
 show('help',`<div class="modal"><div class="eyebrow">Driver handbook</div><h2>How to play</h2>
 <div class="keysList"><span>Steer</span><b>← → &nbsp; / &nbsp; A D</b><span>Accelerate</span><b>↑ &nbsp; / &nbsp; W</b><span>Brake</span><b>↓ &nbsp; / &nbsp; S</b><span>Hold boost</span><b>Space &nbsp; / &nbsp; Shift</b><span>Pause</span><b>Esc &nbsp; / &nbsp; P</b><span>Radio / mute / full screen</span><b>R &nbsp; M &nbsp; F</b></div>
 <p>On touchscreens, hold a steering button to turn. Auto gas is on by default for touch. On a gamepad, use the left stick, triggers and A for boost.</p>
 <p>Hit cyan strips, follow in a rival’s slipstream or skim past a car to charge boost. Brake before the sharp turns. A flashing yellow chevron warns of the next bend.</p>
 <p><strong>World Tour</strong> saves here after each finish. Accumulate points across all 14 roads. A podium earns 12, 9 or 7 points.</p>
 <p><strong>Ghost Trial</strong> is a clear road. Beat the fastest published time to leave your ghost for everyone. You can drive right through it.</p>
 <button class="mainBtn" data-first data-do="home">Got it</button></div>`)
}
function chooseMode(m){
 mode=m;car=prefs.car;difficulty=prefs.level
 if(mode==='tour'){
  if(tour&&tour.next<14){course=tour.next;difficulty=tour.level;car=tour.car;garage()}
  else{course=0;garage()}
 }else routes()
}
function confirmNew(){
 show('new',`<div class="modal"><div class="eyebrow">World Tour</div><h2>Start over?</h2>
 <p>Replace the current tour at stage ${tour.next+1}? Your best times and all published ghosts stay intact.</p>
 <div class="actions"><button data-first class="mainBtn" data-do="home">Keep tour</button><button class="alt" data-do="reset">Start over</button></div></div>`)
}
async function request(query='',post){
 const ctrl=new AbortController(),id=setTimeout(()=>ctrl.abort(),6500)
 try{
  const r=await fetch(postURL+query,{keepalive:!!post,cache:'no-store',signal:ctrl.signal,...(post?{method:'POST',headers:{'Content-Type':'application/json','X-Archive':'963'},body:JSON.stringify(post)}:{})})
  if(!r.ok)throw Error('Offline')
  return await r.json()
 }finally{clearTimeout(id)}
}
function routeData(){
 for(const c of roads){
  const rec=board?.find(b=>b.course===c.i),local=mode==='trial'?load('g'+c.i)?.ms:marks[c.i]
  const txt=mode!=='trial'?(local?'PB  '+clock(local):km(c)+'   ·   '+c.sky):
    rec?safeTag(rec.initials)+'   '+clock(rec.ms):board?'Set first ghost':local?'Local   '+clock(local):km(c)
  $('#record'+c.i).textContent=txt
 }
}
function routes(){
 show('roads',`<div class="wide"><div class="eyebrow">${label(mode)} &nbsp; / &nbsp; 14 courses</div><h2>Pick a road</h2>
 <div id="recordState">${mode==='race'?'Seven rivals. One finish line.':'Checking site records…'}</div><div class="roadsGrid">
 ${roads.map((c,i)=>`<button class="route" data-do="road" data-value="${i}" ${i===course?'data-first':''}>
 <canvas width="500" height="214" data-sky="${c.art}"></canvas><em>${two(i+1)}</em><b>${c.name}</b><small id="record${i}"></small></button>`).join('')}
 </div></div>`)
 routeData()
 for(const el of $$('[data-sky]')){
  const id=+el.dataset.sky
  const fill=()=>Art.panorama(el.getContext('2d'),id,0,0,el.width,el.height,.07,true)
  const im=Art.skies[id>>2];if(im.complete)fill();else im.addEventListener('load',fill,{once:true})
 }
 if(mode==='trial'){
  const token=active;board=null
  request().then(data=>{
   if(token!==active)return
   board=data.records
   $('#recordState').textContent='Each road keeps its fastest driver. Choose one to challenge.'
   routeData()
  }).catch(()=>{if(token===active){$('#recordState').textContent='Site records offline. Local ghosts available.';routeData()}})
 }
}
function carInfo(){
 $$('.car').forEach((el,i)=>el.setAttribute('aria-pressed',i===car))
 $('#carInfo').textContent=models[car].desc
}
function garage(){
 const c=roads[course],trial=mode==='trial',resume=mode==='tour'&&tour?.next===course&&course>0
 ghost=null;connected=false
 show('garage',`<div class="wide"><div class="eyebrow">${label(mode)} &nbsp; / &nbsp; ${two(course+1)} &nbsp; / &nbsp; ${km(c)}</div>
 <h2>${c.name}</h2><p class="sub">${c.info}</p>
 <div class="garageGrid" aria-label="Choose your car">${models.map((m,i)=>`<button class="car" data-value="${i}" data-do="car" style="--car:${m.color}">
 <div class="carArt"><img src="garage.webp" style="top:-${i*100}%" alt=""></div>
 <div class="specs"><div><b>${m.name}</b><em>${m.mph} mph</em></div><small>${m.type}</small>
 <div class="specRows">${m.bars.map((v,k)=>`<div><span>${['Speed','Launch','Grip'][k]}</span><i style="--v:${v*10}%"></i></div>`).join('')}</div></div></button>`).join('')}</div>
 <p id="carInfo"></p>
 <div class="setup">${trial?`<label class="tagBox">Initials<input id="tag" aria-label="Three initials" autocomplete="off" maxlength="3" placeholder="AAA" value="${safeTag(prefs.tag)}"></label><div class="target" id="target">Checking ghost…</div>`:
 `<div class="levels">${levelNames.map((n,i)=>`<button data-do="level" data-value="${i}" aria-pressed="${i===difficulty}" ${resume?'disabled':''}>${n}</button>`).join('')}</div>`}
 <button class="alt" data-do="auto" id="auto">Auto gas &nbsp; ${prefs.auto?'On':'Off'}</button>
 <button class="mainBtn" data-first data-do="start" ${trial?'disabled':''}>${trial?'Race ghost':resume?'Next stage':'Start race'}</button></div>
 ${trial?'<p class="note">Enter 3 letters or digits. A winning time posts your initials, car and ghost for everyone. Five-minute limit.</p>':resume?tourTable():'<p class="note">Choose a car and rival speed. All three cars are available on every road.</p>'}</div>`)
 carInfo()
 if(trial){
  $('#tag').oninput=e=>e.target.value=safeTag(e.target.value)
  getGhost()
 }
}
async function getGhost(){
 const token=active
 try{
  const payload=await request('?course='+course)
  if(active!==token)return
  ghost=payload.best;connected=true
 }catch{
  if(active!==token)return
  ghost=load('g'+course);connected=false
 }
 $('#target').textContent=(connected?'Site ghost   ·   ':'Offline   ·   ')+(ghost?safeTag(ghost.initials)+'   '+models[ghost.car].name+'   '+clock(ghost.ms):connected?'Be the first':'Solo trial')
 const start=$('[data-do="start"]');start.disabled=false;start.textContent=ghost?'Race ghost':'Set a time'
 if(!$('#tag').value&&document.activeElement===document.body)$('#tag').focus({preventScroll:true})
}
function tourTable(){
 if(!tour)return ''
 const standings=rivals.map((s,i)=>[s,tour.score[i]]).sort((a,b)=>b[1]-a[1])
 return '<div class="standings">'+standings.map(([s,pts],i)=>`<span class="${s==='You'?'you':''}">${i+1} &nbsp; ${s} <b>${pts}</b></span>`).join('')+'</div>'
}
function back(){
 if(stage==='pause')resume()
 else if(stage==='drive')pause()
 else if(stage==='garage'&&mode!=='tour')routes()
 else if(stage!=='home')home()
}

function setAuto(){
 prefs.auto=!prefs.auto;auto=prefs.auto;remember()
 $('#auto').textContent='Auto gas   '+(auto?'On':'Off')
}
function changeRadio(){
 prefs.station=(prefs.station+1)%4;audio();remember()
 info(names[prefs.station]+(prefs.muted?'   ·   Muted':''))
}
function mute(){prefs.muted=!prefs.muted;audio();remember()}
async function full(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
 }catch{info('Full screen unavailable in this browser')}
}
function click(action,v){
 switch(action){
 case 'back':back();break
 case 'audio':mute();break
 case 'radio':changeRadio();break
 case 'full':full();break
 case 'help':help();break
 case 'pause':pause();break
 case 'resume':resume();break
 case 'race':case 'trial':case 'tour':chooseMode(action);break
 case 'home':home();break
 case 'roads':routes();break
 case 'new':confirmNew();break
 case 'reset':tour=null;save('tour',null);chooseMode('tour');break
 case 'road':course=v;garage();break
 case 'car':car=v;carInfo();break
 case 'level':difficulty=v;$$('[data-do="level"]').forEach((el,i)=>el.setAttribute('aria-pressed',v===i));break
 case 'auto':setAuto();break
 case 'start':
  if(mode==='trial'){
   const tag=safeTag($('#tag').value)
   if(tag.length!==3){$('#tag').focus();info('Enter three initials first');return}
   prefs.tag=tag
  }else prefs.level=difficulty
  prefs.car=car;remember();begin();break
 case 'retry':if(mode==='trial'){Radio.pause(false);garage()}else begin();break
 case 'next':course=tour.next;garage();break
 case 'send':publish(g);break
 }
}
let resolution=2,probes=0,duration=0
function fit(){
 const w=innerWidth,h=innerHeight,scale=Math.min(devicePixelRatio,1512/w,900/h,resolution)
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
 if(g)draw(g,elapsed,reduced)
}
function begin(){
 clearInput();tape='';ticks=0;auto=prefs.auto
 const road=Way.build(course);g=Drive.grid(road,car,mode,difficulty,Radio.event)
 if(mode==='trial'&&ghost){
  g.ghost=Drive.grid(road,ghost.car,'trial');g.ghost.ghost=true;g.ghost.tag=safeTag(ghost.initials)
 }
 for(const p of new Set(road.c.props))for(let j=0;j<3;j++)Props.get(p,j)
 for(let i=0;i<9;i++)Cars.get(i,0,false)
 countdown=2.85;elapsed=clockwork=0;sec=-1
 root.classList.toggle('touch',touch);root.classList.toggle('trial',mode==='trial')
 html('keys',auto?'← → &nbsp; Steer &nbsp; &nbsp; ↓ &nbsp; Brake &nbsp; &nbsp; Space &nbsp; Boost':'↑ &nbsp; Gas &nbsp; &nbsp; ← → &nbsp; Steer &nbsp; &nbsp; ↓ &nbsp; Brake &nbsp; &nbsp; Space &nbsp; Boost')
 show('drive')
 fit();clicks('start');last=now()
}
function clicks(ev){Radio.init();Radio.event(ev)}
function pause(){
 if(stage!=='drive'||g.done)return
 show('pause',`<div class="modal"><div class="eyebrow">${label(mode)} &nbsp; / &nbsp; ${roads[course].name}</div><h2>Paused</h2>
 <p>Steer with left and right. Up for gas, down to brake. Hold Space to boost. On touch, use the on-screen pedals.</p>
 <div class="actions"><button data-do="resume"  data-first class="mainBtn">Resume</button>
 <button class="alt" data-do="auto" id="auto">Auto gas &nbsp; ${auto?'On':'Off'}</button>
 <button class="alt" data-do="retry">Restart</button><button class="alt" data-do="home">Main menu</button></div>
 ${mode==='tour'?'<p class="note">Your last completed stage stays saved.</p>':''}</div>`)
}
function resume(){
 if(stage!=='pause')return
 clearInput();show('drive');last=now();clockwork=0
}
const validRace=run=>run===g&&stage==='results'
async function publish(run){
 const status=$('#status')
 if(!validRace(run)||run.sending||!run.upload||!status)return
 run.sending=true;status.textContent='Checking your run…'
 try{
  const result=await request('',run.upload)
  run.sending=false
  if(!validRace(run))return
  const b=result.best
  status.textContent=result.improved?'Site record! '+prefs.tag+' is the ghost to beat.':'Site ghost   ·   '+safeTag(b.initials)+'   '+clock(b.ms)
  if(result.improved)Radio.event('gate')
  $('#retryGhost').textContent='Race '+safeTag(b.initials)
 }catch{
  run.sending=false
  if(validRace(run))status.innerHTML='Ghost could not be posted. <button class="alt" data-do="send">Try again</button>'
 }
}
function result(){
 if(stage!=='drive')return
 const trial=mode==='trial',route=roads[course],ms=Math.round(g.time*1000)
 const best=trial?load('g'+course)?.ms:marks[course],pb=!best||ms<best
 const final=mode==='tour'&&course===13
 let heading='',sub='',status='',rank=0
 const valid=!g.expired
 if(mode==='tour'){
  if(course===0)tour={next:0,score:Array(8).fill(0),level:difficulty,total:0,wins:0}
  if(tour.next===course){
   Drive.order(g).forEach((v,j)=>tour.score[v.id]+=points[j])
   tour.car=car;tour.total+=ms;tour.wins+=Number(g.place===1);tour.next++
   if(!save('tour',tour))info('Device storage full. Tour held in this tab.')
  }
  rank=1+tour.score.slice(0,7).filter(n=>n>=tour.score[7]).length
  heading=final?(rank===1?'Tour champion':'Tour complete'):ord(g.place)+' place'
  sub=final?ord(rank)+' overall   ·   '+tour.wins+' stage wins   ·   '+clock(tour.total):'+'+points[g.place-1]+' points   ·   '+ord(rank)+' in the tour'
 }else if(trial){
  heading=!valid?'Time’s up':ghost?(ms<ghost.ms?'Ghost beaten':ms===ghost.ms?'Dead heat':'Finish'):'Trial complete'
  sub=valid?(ghost?(ms<ghost.ms?'−':'+')+(Math.abs(ms-ghost.ms)/1000).toFixed(3)+' s   vs   '+safeTag(ghost.initials):'First run on this road'):'Finish within five minutes to set a ghost.'
  if(valid){
   g.upload={course,car,initials:prefs.tag,tape}
   if(pb&&!save('g'+course,{...g.upload,ms}))info('Local ghost storage unavailable')
   if(connected&&ghost&&ms>=ghost.ms)status='Site ghost   ·   '+safeTag(ghost.initials)+'   '+clock(ghost.ms)
   else status='Checking your run…'
  }
 }else{heading=ord(g.place)+' place';sub=g.place===1?'Race winner':'Field of eight'}
 if(pb&&!trial){marks[course]=ms;save('times',marks)}
 const actions=mode==='tour'?(final?'<button data-first class="mainBtn" data-do="home">Main menu</button>':'<button data-first class="mainBtn" data-do="next">Next stage</button>'):
 `<button id="retryGhost" data-first class="mainBtn" data-do="retry">${trial?'Race again':'Retry race'}</button><button class="alt" data-do="roads">Courses</button>`
 show('results',`<div class="modal resultsBox"><div class="eyebrow">${label(mode)} &nbsp; / &nbsp; ${route.name}</div>
 <h2>${heading}</h2><p class="sub">${sub}</p>
 <div class="stats"><div><b>${clock(ms)}</b>${pb&&valid?'Personal best':'Time'}</div><div><b>${Math.round(g.peak*2.23694)}</b>Top mph</div><div><b>${g.boosts}</b>Strips</div></div>
 ${mode==='tour'?tourTable():''}
 <div role="status" id="status">${status}</div>
 <div class="actions">${actions}${final?'':'<button data-do="home" class="alt">Main menu</button>'}</div></div>`)
 if(trial&&valid&&(!connected||!ghost||ms<ghost.ms))publish(g)
}
function hud(){
 const c=g.road.c,trial=mode==='trial',left=c.length-g.d
 const p=g.ghost,dist=p?p.d-g.d:0
 const txt=(id,v)=>{let e=document.getElementById(id);if(e.textContent!==v)e.textContent=v}
 html('place',trial?(p?'VS <b>'+safeTag(ghost.initials)+'</b>':'<b>SOLO</b>'):'<b>'+g.place+'</b> / 8')
 txt('clock',clock(Math.round(g.time*1000)))
 txt('where',c.name)
 txt('remaining',left>999?(left/1000).toFixed(2)+' km':Math.ceil(left)+' m')
 $('#progress').style.width=clamp(g.d/c.length*100,0,100)+'%'
 $('#other').hidden=!p
 if(p)$('#other').style.left=clamp(p.d/c.length*100,0,100)+'%'
 txt('gear',String(Radio.gear(g)));txt('speed',String(Math.round(g.speed*2.23694)))
 $('#power i').style.width=g.tank+'%'
 $('#rev i').style.width=Math.min(100,g.speed/90*100)+'%'
 txt('powerText',g.draft>.45&&!g.boost?'Slipstream':g.off?'Off road':'Boost  '+Math.round(g.tank))
 txt('pacer',trial&&p?clock(ghost.ms)+(g.time>0?(p.done?'  ·  Finished':(dist>0?'  ·  Behind ':'  ·  Ahead ')+Math.round(Math.abs(dist))+' m'):''):'')
 const next=g.road.signs.find(e=>e.d>=g.d&&e.d-g.d<Math.max(100,g.speed*2.15))
 const warn=next&&g.speed>12&&!g.done
 txt('advice',warn?((next.dir===1?'❯':'❮').repeat(next.force-1)+'  '+Math.ceil((next.d-g.d)/10)*10+' m'):'')
 const intro=countdown>0||g.time<.82
 const word=g.done?(g.expired?'Time':'Finish'):countdown>0?Math.ceil(countdown)+'':g.time<.82?'Go!':g.noticeT>0?g.notice:''
 const el=$('#flash');txt('flash',word);el.classList.toggle('big',intro||g.done);
 $('#keys').style.opacity=g.time<6||g.speed<3?1:0
}
function simulate(u){
 if(g.done){g.finish+=1/60;if(g.finish>.95)result();return}
 if(countdown>0){
  if(Math.ceil(countdown)!==sec){sec=Math.ceil(countdown);Radio.event('tick')}
  countdown-=1/60
  if(countdown<=0)Radio.event('go')
  return
 }
 if(mode==='trial'){
  const ch=Replay.encode(u);tape+=ch;u=Replay.decode(ch)
  if(g.ghost&&!g.ghost.done &&ticks<ghost.tape.length){
   const move=Replay.decode(ghost.tape[ticks])
   if(move)Drive.update(g.ghost,move,1/60)
  }
 }
 Drive.update(g,u,1/60);ticks++
 if(mode==='trial'&&ticks>=18000&&!g.done){g.done=g.expired=true;g.time=300}
}
function clearInput(){
 inputs.clear();touches.clear();$$('[data-hold]').forEach(b=>b.classList.remove('down'));padX=0
}
function driveInput(){
 const held=(...names)=>names.some(k=>inputs.has(k)||Array.from(touches.values()).includes(k))
 return {steer:(Number(held('ArrowRight','KeyD','right'))-Number(held('ArrowLeft','KeyA','left')))||padX,gas:auto||held('ArrowUp','KeyW','gas'),brake:held('ArrowDown','KeyS','brake'),boost:held('Space','ShiftLeft','ShiftRight','boost')}
}
function moveFocus(dir){
 const list=$$('#panel button:not(:disabled), #panel input').filter(b=>b.offsetWidth)
 const at=list.indexOf(document.activeElement)
 if(!list.length)return
 let offset=dir==='ArrowLeft'||dir==='ArrowUp'?-1:1
 if(stage==='roads'&&at>=0&&(dir==='ArrowUp'||dir==='ArrowDown'))offset*=list.filter(e=>e.offsetTop===list[0].offsetTop).length
 const n=list[at<0?0:(at+offset+list.length)%list.length]
 n.focus();n.scrollIntoView({block:'nearest'})
}
function key(e){
 const k=e.code
 if(e.target.tagName==='INPUT'&&k!=='Escape'){
  if(k==='Enter'){e.preventDefault();$('[data-do="start"]').click()}
  return
 }
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(stage==='drive'&&e.target.tagName==='BUTTON'&&e.code!=='Enter')e.target.blur()
 if(stage==='drive'&&['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight'].includes(k)){
  e.preventDefault();inputs.add(k);return
 }
 if(e.repeat)return
 if(k==='Escape'||k==='KeyP'&&(stage==='drive'||stage==='pause')){e.preventDefault();back()}
 else if(k==='KeyF')full()
 else if(k==='KeyM')mute()
 else if(k==='KeyR')changeRadio()
 else if(stage!=='drive'&&k.startsWith('Arrow')){e.preventDefault();moveFocus(k)}
 else if(k==='Enter'&&e.target===document.body)$('[data-first]')?.click()
}
window.addEventListener('keydown',key)
window.addEventListener('keyup',e=>inputs.delete(e.code))
document.addEventListener('pointerdown',e=>{
 Radio.init()
 if(e.pointerType==='touch'){touch=true;root.classList.add('touch')}
 const b=e.target.closest('[data-hold]')
 if(b&&stage==='drive'){e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.hold);b.classList.add('down')}
})
for(const ev of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(ev,e=>{
 const name=touches.get(e.pointerId)
 if(name){touches.delete(e.pointerId);if(![...touches.values()].includes(name))$('[data-hold="'+name+'"]').classList.remove('down')}
})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]')
 if(!b||b.disabled)return
 clicks('select');click(b.dataset.do,Number(b.dataset.value))
})
window.addEventListener('resize',fit)
window.addEventListener('blur',()=>{clearInput();if(stage==='drive')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();Radio.pause(document.hidden||stage==='pause');last=now()})
let padPrev=[]
function gamepad(){
 let p;try{p=navigator.getGamepads?.()[0]}catch{}
 if(!p){padX=0;for(const key of ['boost','brake','gas'])inputs.delete(key);return}
 const buttons=p.buttons.map(b=>b.pressed)
 const axis=Math.abs(p.axes[0])>.18?p.axes[0]:0
 if(buttons[9]&&!padPrev[9]){if(stage==='drive')pause();else if(stage==='pause')resume()}
 else if(stage==='drive'){
  padX=buttons[14]?-1:buttons[15]?1:axis
  for(const [key,j] of [['gas',7],['brake',6],['boost',0]])buttons[j]?inputs.add(key):inputs.delete(key)
 }else if(buttons[1]&&!padPrev[1])back()
 else if(buttons[0]&&!padPrev[0])document.activeElement?.click()
 else for(let i=12;i<16;i++)if(buttons[i]&&!padPrev[i])moveFocus(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][i-12])
 padPrev=buttons
}
// Use display refresh when available. Some embedded browsers throttle rAF
// to 1 Hz while still visible. A low-frequency watchdog keeps both drivers
// on the same simulation clock until normal display callbacks return.
let lastDisplay=0
function loop(ts){
 lastDisplay=now()
 if(ts>last)advance(ts)
 requestAnimationFrame(loop)
}
function advance(ts){
 const dt=clamp((ts-last)/1000,0,.16);last=ts
 gamepad()
 if(stage==='drive'){
  const u=driveInput()
  elapsed+=dt;clockwork+=dt
  if(probes<55&&dt>0){
   probes++;duration+=dt
   if(probes===25&&duration>1.02||probes===54&&duration>2.2){
    resolution=Math.min(canvas.width/innerWidth,canvas.height/innerHeight)*.78
    if(canvas.width>890)fit()
   }
  }
  while(clockwork>=1/60&&stage==='drive'){simulate(u);clockwork-=1/60}
  if(stage==='drive'){
   Radio.drive(g,u);draw(g,elapsed,reduced);hud()
  }
 }
 }
if(typeof setInterval==='function')setInterval(()=>{
 const t=now()
 if(stage==='drive'&&!document.hidden&&t-lastDisplay>86&&t-last>22)advance(t)
},32)
home();requestAnimationFrame(loop)
})();
