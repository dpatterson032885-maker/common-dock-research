'use strict';
const Sound=(()=>{
 let ac,noise,amp,started=false,muted=false,song=null,theme='',last={},paused=false
 function unlock(){
  started=true
  if(muted)return
  try{
   if(!ac){
    ac=new (window.AudioContext||window.webkitAudioContext)()
    amp=ac.createGain();amp.connect(ac.destination);amp.gain.value=.44
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   }
   if(ac.state==='suspended')ac.resume().catch(()=>{})
  }catch{}
  update()
 }
 function update(){
  if(!started||!song)return
  if(muted||paused){song.pause();return}
  if(song.paused)song.play().catch(()=>{})
 }
 function play(name){
  if(theme!==name){
   if(song)song.pause()
   theme=name;song=new Audio(name+'.mp3');song.loop=true;song.volume=name==='hangar'?.33:.47
  }
  update()
 }
 function set(m,p){muted=m;paused=p;if(amp)amp.gain.value=m||p?0:.44;update()}
 function sfx(k,x,y,val){
  if(!ac||muted||paused)return
  const t=ac.currentTime
  if(t-(last[k]??-1)<({fire:.13,pop:.065,graze:.09,warn:.42}[k]||.03))return
  last[k]=t
  function zap(from,to,len,volume,wave='sine',delay=0){
   const when=t+delay,vol=ac.createGain();vol.connect(amp)
   vol.gain.setValueAtTime(.0001,when);vol.gain.linearRampToValueAtTime(volume,when+.006);vol.gain.exponentialRampToValueAtTime(.0001,when+len)
   let o,filter
   if(wave==='noise'){
    o=ac.createBufferSource();o.buffer=noise
    filter=ac.createBiquadFilter();filter.type='lowpass';o.connect(filter);filter.connect(vol)
   }else{o=ac.createOscillator();o.type=wave;o.connect(vol);filter=o}
   filter.frequency.setValueAtTime(from,when);filter.frequency.exponentialRampToValueAtTime(to,when+len)
   o.start(when);o.stop(when+len+.01)
  }
  switch(k){
   case 'fire':zap([760,445,290,920][val],130,.105,.05,'triangle');break
   case 'graze':zap(2200,670,.12,.036);break
   case 'pop':zap(1300,80,.37,.32,'noise');zap(165,45,.23,.135);break
   case 'hit':zap(2700,70,.52,.55,'noise');zap(160,40,.39,.21,'sawtooth');break
   case 'nova':case 'won':case 'lost':case 'rage':
    zap(85,31,1.19,.51);zap(4000,47,.98,.62,'noise')
    if(k==='nova'||k==='won')zap(90,1320,.92,.17,'triangle');break
   case 'warn':zap(670,720,.19,.07);break
   case 'alarm':for(let i=0;i<3;i++)zap(180,540,.45,.16,'sawtooth',i*.51);break
   case 'get':case 'full':case 'buy':zap(470,1670,.22,.16);zap(960,2150,.22,.08,'sine',.073);break
   case 'select':zap(410,900,.09,.095);break
   case 'launch':zap(60,820,.57,.17,'triangle');zap(470,2500,.66,.28,'noise');break
   case 'move':zap(530,450,.052,.07);break
  }
 }
 return {unlock,play,set,sfx}
})();
