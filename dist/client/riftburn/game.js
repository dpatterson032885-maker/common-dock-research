'use strict';
(()=>{
const $=s=>document.querySelector(s),app=$('#app'),panel=$('#panel'),frame=$('#frame'),ctx=frame.getContext('2d',{alpha:false})
const {map,gear,mods}=Flight,db='project963.riftburn.v1',fmt=n=>String(n).padStart(2,'0'),money=n=>Math.floor(n).toLocaleString('en-US')
const shapes={
 bolt:'M14 2 4 14h7l-1 8 10-13h-7z',
 shield:'M12 2 3 5v6q0 7 9 11 9-4 9-11V5zM12 6v11',
 hex:'m12 2 9 5v10l-9 5-9-5V7zM8 10l4-2 4 2v4l-4 2-4-2z',
 wing:'M12 19 3 9V4l7 5 2-6 2 6 7-5v5zM9 21h6',
 nova:'m12 1 2.5 8.5L23 12l-8.5 2.5L12 23l-2.5-8.5L1 12l8.5-2.5zM4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 loot:'M2 12 12 2l10 10-10 10zM9 12l3-3 3 3-3 3z',
 plus:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 aim:'M12 1v5m0 12v5M1 12h5m12 0h5M12 4a8 8 0 110 16 8 8 0 010-16M12 11v2',
 heart:'M12 21 3 12Q-1 4 7 4q3 0 5 3 2-3 5-3 8 0 4 8z',
 focus:'M3 8V3h5m8 0h5v5m0 8v5h-5M3 16v5h5M12 9a3 3 0 110 6 3 3 0 010-6',
 play:'M4 4l16 8-16 8 3-8zM7 12h6',next:'M5 12h14m-6-6 6 6-6 6',back:'M20 12H4l6-6m-6 6 6 6',
 wrench:'M14 4a6 6 0 00-4 8l-7 7 2 2 7-7a6 6 0 008-7l-4 4-3-3 4-4z',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 mute:'M3 9h4l6-5v16l-6-5H3zM17 10l5 5m0-5-5 5',sound:'M2 9h4l6-5v16l-6-5H2zM16 8q4 4 0 8m3-11q7 7 0 14',
 check:'m4 12 5 5 11-11',pause:'M8 6v12M16 6v12',star:'m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+shapes[k]+'"/></svg>'
const button=(k,v,cls='',more='')=>'<button class="'+cls+'" data-act="'+k+'" '+more+'>'+v+'</button>'
let s=Flight.newSave(),local=true,g,view='',touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches,clock=0,stopAt=0,from='home',callTimer,preview=null
try{
 const raw=JSON.parse(localStorage.getItem(db)||'null')
 if(raw?.v===1&&Array.isArray(raw.up)&&raw.up.length===6)s=raw
 else s.calm=matchMedia('(prefers-reduced-motion:reduce)').matches
}catch{local=false}
function notify(v){let el=$('#toast');el.hidden=false;el.textContent=v;clearTimeout(callTimer);callTimer=setTimeout(()=>el.hidden=true,2500)}
function save(){try{localStorage.setItem(db,JSON.stringify(s));local=true}catch{local=false;notify('Storage unavailable. Progress lasts until you close this page.')}}
function sound(k,x,y,v){Screen.signal(k,x,y,v);Sound.sfx(k,x,y,v);if(k==='alarm')Sound.play('boss')}
function bars(){return '<span class="credit">'+icon('loot')+money(s.cash)+'<small>salvage</small></span>'}
function tools(){
 let back=view==='home'?'<a class="back" href="/#arcade">'+icon('back')+' Arcade</a>':button('back',icon('back')+(view==='paused'?'Resume':'Back'),'back')
 const audio=s.muted?'Turn sound on':'Mute sound'
 $('#tools').innerHTML=back+'<div>'+bars()+button('mute',icon(s.muted?'mute':'sound'),'tool','aria-label="'+audio+'" title="'+audio+'"')+button('full',icon('focus'),'tool','aria-label="Full screen" title="Full screen"')+'</div>'
}
function show(name,html){
 view=name;app.dataset.view=name;app.classList.toggle('touch',touch);app.classList.toggle('calm',s.calm)
 $('#stage').hidden=!['flight','paused','end'].includes(name)
 $('#menu').hidden=['flight','end'].includes(name)
 $('#panel').innerHTML=html;$('#menu').scrollTop=0;preview=panel.querySelector('#display');release()
 if(!$('#menu').hidden){
  tools();select(panel.querySelector('button:not(:disabled)'))
  if(name!=='paused')Sound.play('hangar')
 }
 Sound.set(s.muted,name==='paused'||document.hidden)
}
function select(btn){
 if(!btn)return
 document.querySelectorAll('.selected').forEach(b=>b.classList.remove('selected'))
 btn.classList.add('selected')
}
function home(){
 const r=s.run,mission=r?'Continue run':'Launch run'
 show('home',`<div class="landing"><div class="badge"><i></i> PROJECT 963 <b>/</b> ARCADE</div>
 <h1 aria-label="Riftburn"><img alt="Riftburn" src="title.svg"></h1>
 <div class="line"></div>
 <div class="homeBtns">
 ${button('start',icon('play')+mission+'<small>'+(r?'SECTOR '+fmt(r.i+1):'')+'</small>'+icon('next'),'main')}
 ${button('hangar',icon('wrench')+'Hangar'+(gear.some((_,i)=>Flight.costs(s,i)<=s.cash)?'<small>UPGRADE</small>':''),'sub')}
 ${button('help',icon('book')+'Flight manual','sub')}
 ${s.wins&&!r?button('eclipse',icon('star')+'Eclipse run','sub'):''}
 </div></div>
 <div class="stats"><div><small>Best score</small>${String(s.best).padStart(8,'0')}</div><div><small>Furthest sector</small>${fmt(s.reached)} <b>/ 09</b></div>
 <div><small>Runs</small>${fmt(s.runs)}</div></div>
 <div class="footer">${local?'SAVES ON THIS DEVICE':'TEMPORARY SAVE'}</div>`)
}
function manual(){
 show('help',`<article class="page"><small>Pilot reference &nbsp; / &nbsp; 01</small><h2>Flight manual</h2>
 <div class="manual"><section><h3>Protect the white dot</h3>
 <p>Your guns fire automatically. Only the dot in the center of the fighter takes damage. Graze the edge of a bullet to recharge Nova. Leave dashed laser paths before they turn solid.</p>
 <div class="keys"><b>Move</b><span>Arrows / WASD</span><b>Focus · slow flight</b><span>Hold Shift</span><b>Nova · clear fire</b><span>Space</span><b>Swap weapon</b><span>X</span><b>Pause</b><span>Esc / P</span><b>Sound / full screen</b><span>M / F</span></div>
 <p>Drag anywhere to steer on touch. On a controller use the left stick, hold LT for focus, A for Nova, X to swap and Start to pause.</p></section>
 <section><h3>Learn the drops</h3><p><strong>P</strong> boosts all guns up to level 5. Further boosts give rapid fire. New weapons equip automatically. Swap back anytime.</p>
 <div class="keys"><b>F · Fan</b><span>Spread, tighter in focus</span><b>L · Lance</b><span>Pierces a line</span><b>A · Arc</b><span>Seeks targets</span><b>S / + / N</b><span>Shield / Hull / Nova</span></div>
 <p>Pick one mod after each boss. Mods and guns last until the ship is destroyed. Salvage and all Hangar upgrades carry into future runs on this browser. Sectors save at departure.</p>
 ${button('motion','Screen shake & flashes &nbsp; '+(s.calm?'Off':'On'),'soft')}
 </section></div>${button('back','Got it '+icon('next'),'main')}</article>`)
}
function shop(){
 const list=gear.map(([name,info,prices,k],i)=>{
  const qty=s.up[i],price=Flight.costs(s,i)
  return button('buy-'+i,`<div class="cardtop">${icon(k)}<h3>${name}</h3></div><p>${info}</p><div class="cardbottom"><span class="pips">${prices.map((_,j)=>'<i class="'+(j<qty?'lit':'')+'"></i>').join('')}</span><b>${price?icon('loot')+price:'MAX'}</b></div>`,'card '+(price<=s.cash?'ready':'locked'),price==null?'disabled':'')
 }).join('')
 show('hangar',`<article class="page"><small>Permanent upgrades</small><h2>Hangar</h2><canvas id="display" width="500" height="190" aria-hidden="true"></canvas>
 <p>Spend salvage to improve every future flight. Select an affordable part to buy it.</p>
 <div class="cards">${list}</div>
 <div class="actions">${button('back',from==='home'?'Main menu':'Flight report','soft')}${button('start',(s.run?'Continue run':'Launch run')+icon('next'),'main')}</div></article>`)
}
function pause(){
 if(view!=='flight')return
 const a=g.run
 show('paused',`<article class="box"><small>Sector ${fmt(g.i+1)} &nbsp; / &nbsp; ${map[g.i][0]}</small>
 <h2>Paused</h2><p>${map[g.i][3]}</p>
 ${a.mods.length?'<p>Mods · '+a.mods.map(i=>mods[i][0]).join(', ')+'</p>':''}
 <div class="actions">${button('resume','Resume '+icon('play'),'main')}${button('exit','Save & exit','soft')}${button('help','Controls','soft')}</div>
 <p class="fine">Save & exit keeps your last sector start. Progress in this sector resets.</p></article>`)
}
function report(){
 const r=g.run,won=g.end==='won',finish=won&&g.i===8,title=finish?'Dawn restored':won?'Sector clear':'Ship lost'
 const line=finish?'The channel opens. One by one, the missing pilots answer. The route home is clear. Eclipse runs are now available from the main menu.':won?map[g.i][1]+' fell. Hull and shield recover one point each. '+map[s.run.i][2]:map[g.i][3]+' Salvage and permanent upgrades are safe.'
 show('report',`<article class="box wide"><small>Sector ${fmt(g.i+1)} &nbsp; / &nbsp; ${map[g.i][0]}${r.hard?' · ECLIPSE':''}</small>
 <div class="debrief"><div><h2>${title}</h2><p>${line}</p></div><canvas id="display" width="460" height="340" aria-label="${map[g.i][1]}"></canvas></div>
 ${g.rescue?'<p class="gift">Recovery bonus · +'+g.rescue+' included. You can afford a Hangar upgrade.</p>':''}
 <div class="stats"><div><small>Run score</small>${money(r.score)}</div><div><small>Kills</small>${r.kills}</div><div><small>Grazes</small>${r.near}</div><div><small>Banked now</small><em>+${money(g.credits)}</em></div></div>
 <div class="actions">${button('hangar',icon('wrench')+' Hangar','soft')}${button('start',(s.run?(s.run.offer?'Pick a mod':'Continue'):'New run')+icon('next'),'main')}${button('home','Main menu','soft')}</div></article>`)
}
function offer(){
 const a=s.run
 show('offer',`<article class="page"><small>Field modifications &nbsp; / &nbsp; Choose one</small><h2>Build your loadout</h2>
 <p>These bonuses last until the end of this run. Your Hangar upgrades are permanent.</p>
 <div class="cards mods">${a.offer.map(i=>button('mod-'+i,`<div class="cardtop">${icon(mods[i][2])}<h3>${mods[i][0]}</h3></div><p>${mods[i][1]}</p><div class="install">Install ${icon('next')}</div>`,'card')).join('')}</div>
 <p>Next &nbsp; / &nbsp; ${fmt(a.i+1)} &nbsp; ${map[a.i][0]}</p></article>`)
}
function start(hard=false){
 if(!s.run){s.runs++;s.run=Flight.fresh(s,hard);s.reached=Math.max(s.reached,1);save()}
 if(s.run.offer)return offer()
 g=Flight.launch(s,Date.now(),sound);Screen.reset();clock=0;stopAt=0;acc=0
 show('flight','');Sound.play(g.i%4<2?'flight':'depth');Sound.sfx('launch')
 last=performance.now();Screen.render(ctx,g,0,0,s.calm,touch);padInfo()
}
function back(){
 if(view==='paused')resume()
 else if(view==='help'&&from==='paused'){view='flight';pause()}
 else if((view==='hangar'||view==='offer')&&from==='report')report()
 else home()
}
function resume(){show('flight','');last=performance.now();acc=0}
function full(){
 try{
  if(document.fullscreenElement)document.exitFullscreen()
  else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>notify('Full screen is unavailable in this browser'))
  else notify('Use landscape mode for a wider view')
 }catch{}
}
function act(k){
 Sound.unlock();Sound.sfx('select')
 if(k==='mute'){s.muted=!s.muted;Sound.set(s.muted,view==='paused');Sound.unlock();save();if(view!=='flight')tools();return}
 if(k==='full')return full()
 if(k==='motion'){s.calm=!s.calm;save();return manual()}
 if(k==='back')return back()
 if(k==='pause')return pause()
 if(k==='resume')return resume()
 if(k==='start'||k==='eclipse'){
  if(view!=='hangar')from=view
  return start(k==='eclipse')
 }
 if(k==='home'||k==='exit'){g=null;home();return}
 if(k==='hangar'){from=view;shop();return}
 if(k==='help'){from=view;manual();return}
 if(k.startsWith('buy-')){
  const i=+k.slice(4)
  if(Flight.buy(s,i)){save();Sound.sfx('buy');const scroll=$('#menu').scrollTop;shop();$('#menu').scrollTop=scroll;select(panel.querySelector('[data-act="'+k+'"]:not(:disabled)'));notify(gear[i][0]+' · Level '+s.up[i]+' installed')}
  else notify('Need '+(Flight.costs(s,i)-s.cash)+' more salvage')
 }
 if(k.startsWith('mod-')&&Flight.choose(s,+k.slice(4))){save();start()}
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-act]');if(b)act(b.dataset.act)})
function navigate(key){
 if(view==='end'||view==='flight')return
 if(key==='Escape'){if(view!=='home')back();return}
 const all=[...panel.querySelectorAll('button:not(:disabled)')]
 if(!all.length)return
 let i=all.findIndex(el=>el.classList.contains('selected'));if(i<0)i=0
 if(key==='Enter'||key==='Space')return act(all[i].dataset.act)
 const dir={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[key]
 if(!dir)return
 if(view==='hangar'&&(key==='ArrowUp'||key==='ArrowDown')&&all[i].classList.contains('card')){
  const tops=all.filter(b=>b.offsetTop===all[i].offsetTop).length
  i=dir===1?Math.min(i+tops,all.length-1):i<tops?all.length-1:i-tops
 }else i=(i+dir+all.length)%all.length
 select(all[i]);all[i].scrollIntoView({block:'nearest'});Sound.sfx('move')
}
let keys={},drag=null,holds={},one={},prev={},axis=[0,0]
function release(){keys={};drag=null;holds={};one={}}
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.code==='Tab')return
 const k=e.code
 if(!e.repeat&&k==='KeyF'){act('full');return}
 if(!e.repeat&&k==='KeyM'){act('mute');return}
 if(!e.repeat&&view==='paused'&&k==='KeyP'){resume();return}
 if(view==='flight'){
  e.preventDefault();keys[k]=true;if(e.repeat)return
  if(k==='Escape'||k==='KeyP')pause()
  if(k==='Space')one.nova=true;if(k==='KeyX')one.swap=true
 }else if(['Enter','Space','Escape','ArrowDown','ArrowLeft','ArrowUp','ArrowRight'].includes(k)){
  if((k==='Enter'||k==='Space')&&document.activeElement?.matches('button:focus-visible,a:focus-visible')&&!e.repeat)return
  e.preventDefault();if(!e.repeat)navigate(k)
 }
})
window.addEventListener('keyup',e=>{delete keys[e.code]})
document.addEventListener('focusin',e=>{if(panel.contains(e.target))select(e.target)})
window.addEventListener('blur',()=>{release();pause()})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){release();pause()}
 Sound.set(s.muted,document.hidden||view==='paused')
})
document.addEventListener('pointerdown',e=>{
 Sound.unlock()
 if(view!=='flight')return
 if(e.pointerType==='touch'){touch=true;app.classList.add('touch')}
 if(e.target.closest('#pause'))return
 if(e.target.closest('#bomb'))one.nova=true
 else if(e.target.closest('#swap'))one.swap=true
 else if(e.target.closest('#slow'))holds[e.pointerId]=true
 else if(!drag)drag={id:e.pointerId,x:e.clientX,y:e.clientY,tx:g.p.x,ty:g.p.y}
})
window.addEventListener('pointermove',e=>{
 if(drag&&drag.id===e.pointerId){
  const f=(e.pointerType==='touch'?1.32:1)*1280/frame.getBoundingClientRect().width
  drag.tx=Math.max(35,Math.min(1240,drag.tx+(e.clientX-drag.x)*f));drag.ty=Math.max(76,Math.min(678,drag.ty+(e.clientY-drag.y)*f))
  drag.x=e.clientX;drag.y=e.clientY
 }
})
function up(e){delete holds[e.pointerId];if(drag?.id===e.pointerId)drag=null}
window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up)
function poll(){
 let pad
 try{pad=navigator.getGamepads&&Array.from(navigator.getGamepads()).find(Boolean)}catch{pad=null}
 axis=[0,0]
 if(!pad){prev={};return}
 let b=i=>pad.buttons[i]?.pressed,next={}
 for(let i of [0,1,2,6,9,12,13,14,15])next[i]=b(i)
 const tap=i=>next[i]&&!prev[i]
 if(view==='flight'){
  axis=pad.axes.slice(0,2).map(v=>Math.abs(v)<.16?0:v)
  if(b(14)||b(15))axis[0]=b(14)?-1:1
  if(b(12)||b(13))axis[1]=b(12)?-1:1
  if(tap(0))one.nova=true;if(tap(2))one.swap=true;if(tap(9))pause()
 }else if(tap(9)&&view==='paused')resume()
 else for(let [i,k] of [[0,'Enter'],[1,'Escape'],[12,'ArrowUp'],[13,'ArrowDown'],[14,'ArrowLeft'],[15,'ArrowRight']])if(tap(i)){navigate(k);break}
 prev=next
}
function read(){
 let x=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0)||axis[0]||0
 let y=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0)||axis[1]||0
 if(drag){
  const dx=drag.tx-g.p.x,dy=drag.ty-g.p.y,l=Math.max(8,Math.hypot(dx,dy))
  x=dx/l;y=dy/l
 }
 let u={x,y,focus:keys.ShiftLeft||keys.ShiftRight||prev[6]||Object.keys(holds).length>0,...one};one={};return u
}
function padInfo(){
 const txt='Nova ×'+g.bombs
 if($('#bomb').textContent!==txt)$('#bomb').textContent=txt
 $('#swap').hidden=g.run.weapons.length<2
}
function paintBay(t){
 const q=preview.getContext('2d')
 if(s.calm)t=0
 q.clearRect(0,0,preview.width,preview.height)
 if(view==='hangar'){
  const a=s.run
  q.save();q.translate(280,99+Math.sin(t*1.6)*6);q.scale(2.75,2.75)
  Forge.player(q,0,0,t,-.41,Flight.guns[a?.gun||0],a?.power||1,false)
  for(let i=0;i<s.up[3];i++){
   const y=(i?1:-1)*24
   q.beginPath();q.arc(-45,y,5,0,Math.PI*2);q.strokeStyle='#ffd57c';q.lineWidth=2;q.stroke()
  }
  q.restore()
 }else if(g&&view==='report')Forge.boss(q,g.i,234,170,94,t,0,false)
}
let last=performance.now(),lastBay=0,acc=0
function advance(now){
 const dt=Math.max(0,Math.min(.18,(now-last)/1000));last=now
 poll()
 if(preview&&now-lastBay>48){paintBay(now*.001);lastBay=now}
 if(!g||!['flight','end'].includes(view))return
 clock+=dt
 if(view==='flight'){
  acc+=dt
  while(acc>=1/60){
   Flight.tick(g,read());acc-=1/60
   if(g.end){
    Flight.bank(s,g,g.end==='won');save();show('end','');stopAt=clock+(g.end==='won'?1.8:1.36);break
   }
  }
  if(touch)padInfo()
 }else if(clock>=stopAt){report();return}
 Screen.render(ctx,g,dt,clock,s.calm,touch)
}
function loop(t){if(!document.hidden&&t>last)advance(t);requestAnimationFrame(loop)}
setInterval(()=>{if(document.hidden)return;const t=performance.now();if(t-last>78)advance(t)},34)
$('#dust').innerHTML=Array.from({length:32},(_,i)=>'<i style="left:'+(i*193%100)+'%;top:'+(i*43%100)+'%;animation-delay:-'+(i*.73)+'s;animation-duration:'+(4+i%8)+'s"></i>').join('')
home();requestAnimationFrame(loop)
})();
