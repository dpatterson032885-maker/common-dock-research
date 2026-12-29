'use strict'
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function read(k,d){try{return JSON.parse(localStorage.getItem('vesperfall.1.'+k))??d}catch{return d}}
function store(k,v){try{localStorage.setItem('vesperfall.1.'+k,JSON.stringify(v));return true}catch{return false}}
const settings={sound:true,assist:false,shake:!matchMedia('(prefers-reduced-motion: reduce)').matches,touch:matchMedia('(pointer:coarse)').matches,...read('options',{})}
const Music=(()=>{
 let ac,track='',audio,unlocked=false
 const songs=['spire','bells','storm','storm','spire','bells','bells','storm','bells','spire','storm','hush']
 function sync(){
  if(!audio||!unlocked)return
  if(settings.sound&&!document.hidden)audio.play().catch(()=>{});else audio.pause()
 }
 function unlock(){
  if(!ac)try{ac=new AudioContext()}catch{}
  if(ac?.state==='suspended')ac.resume().catch(()=>{})
  if(!unlocked||audio?.paused){unlocked=true;sync()}
 }
 function theme(t){
  const name=typeof t==='string'?t:songs[t]
  if(track!==name){track=name;audio?.pause();audio=new Audio('music/'+name+'.mp3');audio.volume=.35;audio.loop=true;sync()}
 }
 const sfx={jump:[280,540,.14,.048],boom:[125,23,.36,.16],dash:[480,62,.13,.055],hit:[186,61,.115,.14],hurt:[220,34,.24,.135],shot:[530,210,.18,.055],fire:[95,380,.24,.078],coin:[890,1320,.115,.044],chime:[699,710,.52,.065],bell:[412,408,1.4,.078],swing:[240,795,.118,.022],whip:[1500,98,.074,.067],tap:[523,600,.08,.035],heal:[440,1175,.4,.06]}
 function sound(k){
  if(!ac||!settings.sound||document.hidden)return
  const [a,b,d,v]=sfx[k]||sfx.tap
  function note(f,l,z,g,delay=0,type='sine'){
   const t=ac.currentTime+delay,o=ac.createOscillator(),vol=ac.createGain()
   o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(l,t+z)
   vol.gain.setValueAtTime(.0001,t);vol.gain.linearRampToValueAtTime(g,t+.006);vol.gain.exponentialRampToValueAtTime(.0001,t+z)
   o.connect(vol).connect(ac.destination);o.start(t);o.stop(t+z+.01)
  }
  note(a,b,d,v,0,k==='hurt'?'sawtooth':'triangle')
  if(k==='bell'||k==='chime'){note(a*1.5,b*1.5,d*.75,.04,.06);note(a*2.01,b*2,d*.9,.038,.16)}
  if(k==='whip'){
   note(260,48,.085,.125,0,'triangle');note(2340,2190,.064,.012,.01)
  }
  if(k==='swing'){
   const length=Math.floor(.11*ac.sampleRate),z=ac.createBuffer(1,length,ac.sampleRate),arr=z.getChannelData(0)
   let f=0
   for(let i=0;i<length;i++){const u=i/length;f+=((Math.random()-.5)-f)*(.05+.46*u);arr[i]=f*.16*u*u}
   const src=ac.createBufferSource();src.buffer=z;src.connect(ac.destination);src.start()
  }
  if(['whip','dash','hit','fire','boom'].includes(k)){
   const z=ac.createBuffer(1,Math.ceil(ac.sampleRate*d),ac.sampleRate),arr=z.getChannelData(0)
   for(let i=0;i<arr.length;i++)arr[i]=(Math.random()-.5)*v*(k==='whip'?4.1:2.1)*(1-i/arr.length)**3
   const o=ac.createBufferSource();o.buffer=z;o.connect(ac.destination);o.start()
  }
 }
 function icon(){
  $('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3Z '+(settings.sound?'M16 8q4 4 0 8m3-11q6 7 0 14':'M16 9l6 6m0-6-6 6')+'"/></svg>'
  $('sound').ariaPressed=String(settings.sound)
 }
 function toggle(){settings.sound=!settings.sound;store('options',settings);icon();sync();sound('tap')}
 return {theme,unlock,sound,toggle,icon,sync}
})()
const Input=(()=>{
 const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'down',KeyS:'down',ArrowUp:'up',KeyW:'up',KeyE:'up',Space:'jump',KeyX:'jump',KeyJ:'lash',KeyZ:'lash',KeyK:'jump',ShiftLeft:'dash',ShiftRight:'dash',KeyC:'dash',KeyL:'dash',KeyV:'cast',KeyI:'cast',KeyH:'heal',KeyM:'map',Escape:'pause',KeyP:'pause',Enter:'enter',KeyF:'full'}
 const held=new Set(),edge=new Set(),pads=new Map()
 function down(k){if(!held.has(k))edge.add(k);held.add(k)}
 function up(k){held.delete(k)}
 function clear(){held.clear();edge.clear();pads.clear();document.querySelectorAll('[data-pad]').forEach(el=>el.classList.remove('held'))}
 function full(){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen?.().catch(()=>{})}
 function init(){
  Music.icon();$('full').hidden=!document.fullscreenEnabled;$('full').onclick=full;$('sound').onclick=Music.toggle
  $('pause').onclick=()=>UI.pause();$('map').onclick=()=>UI.atlas()
  document.addEventListener('pointerdown',Music.unlock,{passive:true})
  window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return
   Music.unlock()
   const k=keys[e.code];if(!k)return
   if(e.target.closest?.('#quick')&&['Space','Enter'].includes(e.code))return
   e.preventDefault()
   if(k==='full'){if(!e.repeat)full();return}
   if(UI.on()){if(!e.repeat||k==='down'||k==='up')UI.key(k);return}
   if(!e.repeat){if(k==='map')UI.atlas();else if(k==='pause')UI.pause();else down(k==='enter'?'up':k)}
  })
  window.addEventListener('keyup',e=>{const k=keys[e.code];up(k==='enter'?'up':k)})
  const bind=(pointer,el)=>{
   const old=pads.get(pointer)
   if(old===el)return
   if(old){pads.delete(pointer);if(![...pads.values()].includes(old)){old.classList.remove('held');up(old.dataset.pad)}}
   if(el){pads.set(pointer,el);el.classList.add('held');down(el.dataset.pad)}
  }
  $('pad').onpointerdown=e=>{if(!e.target.dataset.pad)return;e.preventDefault();e.target.setPointerCapture(e.pointerId);bind(e.pointerId,e.target)}
  $('pad').onpointermove=e=>{const el=document.elementFromPoint(e.clientX,e.clientY);if(pads.has(e.pointerId)&&el?.dataset.pad)bind(e.pointerId,el)}
  $('pad').onpointerup=$('pad').onpointercancel=$('pad').onlostpointercapture=e=>bind(e.pointerId,null)
  document.addEventListener('visibilitychange',()=>{Music.sync();if(document.hidden)away()})
  function away(){clear();if(!UI.on()&&Game.p)UI.pause()}
  window.addEventListener('blur',away)
  $('quick').addEventListener('click',()=>document.activeElement?.blur())
 }
 let prior=[]
 function gamepad(){
  const gp=navigator.getGamepads?.()?.[0];if(!gp){if(prior.length){clear();prior=[]}return}
  const set=['jump','dash','lash','cast','heal','up',null,null,'map','pause',null,null,'up','down','left','right']
  const next=set.filter((k,i)=>k&&gp.buttons[i]?.pressed)
  for(const [i,pair] of [['0',['left','right']],['1',['up','down']]])if(Math.abs(gp.axes[i])>.48)next.push(pair[+(gp.axes[i]>0)])
  for(const k of prior)if(!next.includes(k))up(k)
  for(const k of next)if(!prior.includes(k)){
   Music.unlock()
   if(UI.on())UI.key(k==='dash'?'pause':k)
   else if(k==='map')UI.atlas();else if(k==='pause')UI.pause();else down(k)
  }
  prior=next
 }
 return {init,clear,gamepad,is:k=>held.has(k),press:k=>edge.has(k),flush:()=>edge.clear()}
})()
