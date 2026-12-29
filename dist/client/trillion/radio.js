'use strict';
// Music loads only after a station or Play button press.
const Radio=(()=>{
 const stations=[
  ['drift.mp3','Orbital Drift','Soothing space','#6affcf'],
  ['pulse.mp3','Pixel Pulse','Upbeat arcade','#ffd363'],
  ['dusk.mp3','Dust at Dusk','Lo-fi beats','#f4a1fb'],
  ['../riftburn/hangar.mp3','Hangar Lights','Soothing space','#6affcf'],
  ['../hyperway/2.mp3','Violet FM','Upbeat arcade','#ffd363'],
  ['../lamplighters/music/cave.mp3','Cave Tapes','Lo-fi mix','#f4a1fb']
 ]
 const key='planet-trillion:radio:1',$=id=>document.getElementById(id)
 let station=0,volume=50,effects=true
 try{
  const pref=JSON.parse(localStorage.getItem(key))||{}
  if(Number.isInteger(pref.station)&&stations[pref.station])station=pref.station
  if(Number.isFinite(pref.volume))volume=Math.round(Math.max(0,Math.min(100,pref.volume)))
  if(typeof pref.effects==='boolean')effects=pref.effects
 }catch{}
 function save(){
  try{localStorage.setItem(key,JSON.stringify({station,volume,effects}))}catch{}
 }
 let ctx,chip,player,source,gain,hiss,playing=false,error=''
 function unlock(){
  try{
   if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)()
   if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume()?.catch(()=>{})
   return ctx
  }catch{return null}
 }
 // Short, inharmonic stone impacts. One reusable buffer, one voice per dig.
 function tick(depth=0){
  if(!effects||!unlock())return
  try{
   if(!chip){
    const hz=ctx.sampleRate
    chip=ctx.createBuffer(1,Math.round(.095*hz),hz)
    const data=chip.getChannelData(0)
    for(let i=0;i<data.length;i++){
     const t=i/hz,r=t*2*Math.PI
     const impact=(Math.random()-.5)*.14*Math.exp(-500*t)
     const body=.065*Math.sin(638*r)*Math.exp(-75*t)
     const glint=.029*Math.sin(1619*r)*Math.exp(-54*t)+.017*Math.sin(2713*r)*Math.exp(-92*t)
     data[i]=Math.min(1,t*2400)*(impact+body+glint)
    }
   }
   const voice=ctx.createBufferSource()
   voice.buffer=chip
   voice.playbackRate.value=1.04+.07*Math.random()-.25*Math.min(1,Math.max(0,depth)/500000)
   voice.connect(ctx.destination);voice.start()
  }catch{} // An unavailable audio device must never prevent a dig.
 }
 function adjust(){
  const level=volume/100
  if(gain)gain.gain.setTargetAtTime(level,ctx.currentTime,.015)
  else if(player)player.volume=level
 }
 function stop(message=''){
  const a=player
  player=null;playing=false;error=message
  if(a){
   a.onplaying=a.onpause=a.onwaiting=a.onerror=null
   a.pause();a.removeAttribute('src');a.load()
  }
  hiss?.stop();hiss?.disconnect();hiss=null;source?.disconnect();gain?.disconnect();source=gain=null
  sync()
  if(message)window.note(message)
 }
 function play(i){
  if(player&&i===station){stop();return}
  if(player)stop()
  station=i;save();error=''
  const a=player=new Audio()
  const fail=()=>{if(player===a)stop('Audio unavailable. Try again.')}
  try{
   a.loop=true
   a.onplaying=()=>{if(player===a){playing=true;sync()}}
   a.onwaiting=()=>{if(player===a){playing=false;sync()}}
   a.onpause=()=>{if(player===a&&a.paused)stop()}
   a.onerror=fail
   a.src=stations[i][0]
   if(i===5){
    a.preservesPitch=false
    a.playbackRate=.887
   }
   // Gain works on mobile browsers that ignore media.volume.
   if((location.protocol!=='file:'||a.src.startsWith('data:'))&&unlock()&&ctx.createMediaElementSource){
    try{
     source=ctx.createMediaElementSource(a)
     gain=ctx.createGain();gain.gain.value=volume/100
     gain.connect(ctx.destination)
     if(i!==5)source.connect(gain)
     else{
      // Tape treatment of the Arcade's original Cave recording.
      const low=ctx.createBiquadFilter(),warm=ctx.createWaveShaper(),cut=ctx.createBiquadFilter()
      low.type='lowpass';low.frequency.value=3400;low.Q.value=.45
      cut.type='highpass';cut.frequency.value=130
      warm.curve=Float32Array.from({length:1024},(_,k)=>Math.tanh(1.38*(2*k/1023-1))*.83)
      source.connect(cut);cut.connect(warm);warm.connect(low);low.connect(gain)
      const dust=ctx.createBuffer(1,Math.round(ctx.sampleRate*3.5),ctx.sampleRate)
      const ch=dust.getChannelData(0)
      for(let k=0;k<ch.length;k++)ch[k]=(Math.random()-.5)*.007+(Math.random()<.00075?(Math.random()-.5)*.19:0)
      hiss=ctx.createBufferSource();hiss.buffer=dust;hiss.loop=true;hiss.connect(low);hiss.start()
     }
    }catch{source?.disconnect();source?.connect(ctx.destination);gain=null}
   }
   adjust();sync();a.play()?.catch(fail)
  }catch{fail()}
 }
 function sync(){
  const track=stations[station],header=$('sound')
  if(header){
   header.classList.toggle('on',playing)
   header.title=playing?'Playing '+track[1]:'Music and sound'
   header.setAttribute('aria-label',header.title)
  }
  const box=$('radioBox')
  if(!box)return
  box.classList.toggle('live',playing);box.style.setProperty('--tone',track[3])
  $('radioTrack').textContent=track[1]
  $('radioState').textContent=error?'Playback error':playing?'Now playing':player?'Tuning in…':'Ready to play'
  $('radioPlay').textContent=player?'Stop':'Play'
  $('radioError').textContent=error
  $('radioError').hidden=!error
  $('radioVolume').value=volume
  $('radioLevel').textContent=volume+'%'
  $('radioFx').setAttribute('aria-checked',String(effects))
  $('radioFx').textContent=effects?'On':'Off'
  stations.forEach((s,i)=>{
   const b=$('radioTune'+i),active=!!player&&station===i
   b.classList.toggle('chosen',station===i)
   b.setAttribute('aria-label',(active?'Stop ':'Play ')+s[1]+', '+s[2])
   b.querySelector('span').textContent=active?'■':'▶'
  })
 }
 function open(){
  if(!$('radioSkin')){
   const style=document.createElement('style')
   style.id='radioSkin'
   style.textContent=`
    #radioBox{display:grid;gap:7px;color:#fff8ed}
    #radioBox .broadcast{display:flex;align-items:center;gap:12px;position:relative;overflow:hidden;padding:16px 12px;background:linear-gradient(90deg,#12142766,#281e5370),url("stars.png") center/cover;border-radius:14px;border:1px solid #9285fc70;margin-bottom:4px}
    #radioBox .signal{display:flex;gap:3px;align-items:center;height:42px;color:var(--tone)}
    #radioBox .signal i{display:block;background:currentColor;width:4px;border-radius:2px;height:5px;box-shadow:0 0 9px currentColor}
    #radioBox.live .signal i{animation:ptBeat .6s ease-in-out alternate infinite;height:24px}
    #radioBox.live .signal i:nth-child(2n){animation-duration:.32s;height:40px}
    #radioBox.live .signal i:nth-child(3n){animation-delay:-.5s;height:30px}
    @keyframes ptBeat{from{transform:scaleY(.16)}to{transform:scaleY(1)}}
    @media(prefers-reduced-motion:reduce){#radioBox.live .signal i{animation:none}}
    #radioState{color:var(--tone);font-size:10px;text-transform:uppercase;letter-spacing:.12em;font-weight:bold}
    #radioTrack{display:block;font-size:clamp(16px,4vw,20px);margin-top:4px}
    #radioBox button{min-height:44px;cursor:pointer}
    #radioBox #radioPlay,#radioBox #radioFx{margin:0 0 0 auto;padding:0 12px;width:auto;min-width:63px}
    #radioBox .tune{display:flex;gap:10px;align-items:center;text-align:left;padding:6px 12px;background:#141633;border:1px solid #7372a653;border-radius:10px;width:100%;height:auto;color:inherit;font:inherit}
    #radioBox .tune:hover,#radioBox .tune.chosen{border-color:var(--station);background:#262650}
    #radioBox .tune span{color:var(--station);width:14px;font-size:13px}
    #radioBox .tune small{margin-left:auto;text-align:right}
    #radioBox .row{margin-top:4px}
    #radioBox #radioVolume{height:30px;width:100%;padding:0;margin:0;accent-color:var(--tone);cursor:pointer;border:0;background:transparent}
    #radioFx[aria-checked=true]{color:var(--mint);border:1px solid var(--mint);background:#133232}
    #radioError{color:var(--gold)}
    #sound.on{color:var(--mint);border-color:var(--mint)}
   `
   document.head.append(style)
  }
  window.panel('Orbital radio',`<div id="radioBox">
   <div class="broadcast">
    <div class="signal" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
    <div role="status"><div id="radioState"></div><strong id="radioTrack"></strong></div>
    <button class="action" id="radioPlay"></button>
   </div>
   <div id="radioError" class="small" role="alert" hidden></div>
   ${stations.map((s,i)=>`<button class="tune" id="radioTune${i}" style="--station:${s[3]}"><span aria-hidden="true"></span><b>${s[1]}</b><small class="small">${s[2]}</small></button>`).join('')}
   <div class="row"><label for="radioVolume">Music volume</label><output for="radioVolume" id="radioLevel"></output></div>
   <input id="radioVolume" type="range" min="0" max="100" step="1">
   <div class="row"><span id="radioFxLabel">Mining sounds</span><button id="radioFx" role="switch" aria-labelledby="radioFxLabel"></button></div>
  </div>`)
  $('radioPlay').onclick=()=>play(station)
  stations.forEach((s,i)=>$('radioTune'+i).onclick=()=>play(i))
  $('radioVolume').oninput=e=>{
   volume=Number(e.target.value);$('radioLevel').textContent=volume+'%'
   adjust();save()
  }
  $('radioFx').onclick=()=>{effects=!effects;save();sync();if(effects)tick()}
  sync()
 }
 return {open,tick}
})();
