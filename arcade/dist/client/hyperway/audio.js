'use strict';
// The receiver and the car share a master fader. Changing stations never
// interrupts the drivetrain, and muting never resets a track or a race.
const Radio=(()=>{
 let ctx,master,sfx,noise,car,parkTimer,paused=false,muted=false
 let dial=0,playing=null,request=null,loaded=null
 const recent=Object.create(null)
 const clip=x=>Math.min(1,Math.max(0,x))
 const gears=[0,.23,.38,.54,.70,.86,1.09]
 const ratios=g=>g.speed/(Way.models[g.car].mph*.44704)
 function gear(g){
  if(!g)return 0
  if(car&&car.state===g)return car.gear
  const r=ratios(g)
  let i=1
  while(i<6&&r>=gears[i])i++
  return i
 }
 function level(out,volume=0){
  const node=ctx.createGain()
  node.gain.value=volume;node.connect(out);return node
 }
 function filter(out,type,hz,q){
  const f=ctx.createBiquadFilter()
  f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(out)
  return f
 }
 function glide(param,value,time){param.setTargetAtTime(value,ctx.currentTime,time)}
 function init(){
  try{
   if(!ctx){
    const AC=window.AudioContext||window.webkitAudioContext
    if(!AC)return
    ctx=new AC()
    master=level(ctx.destination,muted||paused?0:1)
    sfx=level(master,.9)
    noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
    const a=noise.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
   }
   if(ctx.state!=='running'&&!paused)ctx.resume()?.catch(()=>{})
   tune()
  }catch{/* A device without audio can still play. */}
 }
 function mix(){
  if(!ctx||!master)return
  glide(master.gain,paused||muted?0:1,.011)
  if(!muted&&!paused)tune()
 }
 function pause(v){if(paused!==!!v){paused=!!v;mix()}}
 function mute(v){if(muted!==!!v){muted=!!v;mix()}}
 function station(n){
  dial=[1,2,3].includes(+n)?+n:0
  tune()
 }
 // Only keep one stereo song decoded. A stale download cannot steal the
 // dial if the driver changes stations before the previous tune is ready.
 function tune(){
  if(!ctx||!master)return
  if(request&&request.n!==dial){request.abort?.abort();request=null}
  if(playing&&playing.n!==dial){
   glide(playing.g.gain,0,.033)
   playing.src.stop(ctx.currentTime+.22);playing=null
  }
  if(!dial||playing||muted||paused||request)return
  if(loaded&&loaded.n===dial){
   const src=ctx.createBufferSource(),g=level(master)
   src.buffer=loaded.buffer;src.loop=true;src.connect(g)
   src.onended=()=>{src.disconnect();g.disconnect()}
   src.start();glide(g.gain,.65,.07)
   playing={n:dial,src,g}
   return
  }
  loaded=null
  const ticket=request={n:dial,abort:typeof AbortController==='function'?new AbortController():null}
  ;(async()=>{
   try{
    const response=await fetch(ticket.n+'.mp3',{signal:ticket.abort?.signal})
    if(!response.ok)throw Error('Radio unavailable')
    const bytes=await response.arrayBuffer()
    if(request!==ticket)return
    const buffer=await new Promise((ok,fail)=>ctx.decodeAudioData(bytes,ok,fail))
    if(request!==ticket)return
    loaded={n:ticket.n,buffer};request=null;tune()
   }catch{
    if(request===ticket)request=null
   }
  })()
 }
 function hiss(out){
  const src=ctx.createBufferSource()
  src.buffer=noise;src.loop=true;src.connect(out)
  src.start(0,Math.random()*noise.duration)
  return src
 }
 function startCar(g){
  const bus=level(sfx),sources=[]
  function layer(hz,q){
   const amp=level(bus),f=filter(amp,'bandpass',hz,q)
   sources.push(hiss(f))
   return {gain:amp.gain,hz:f.frequency}
  }
  function osc(out,type){
   const node=ctx.createOscillator()
   if(typeof type==='string')node.type=type
   else node.setPeriodicWave(type)
   node.connect(out);node.start();sources.push(node);return node
  }
  // Crankshaft harmonics. The three motors emphasize different firing
  // orders, from the smooth V12 to the uneven low rumble of the V8.
  const spectrum=[
   [0,.1,.38,.26,.14,.08,1,.08,.06,.24,.12,.04,.47,.08,.02,.10,.08,.03,.18],
   [0,.27,.88,.19,.8,.12,.5,.16,.42,.06,.3,.05,.19,.05,.12,.04,.09],
   [0,.53,.95,.48,.87,.27,.32,.16,.44,.2,.11,.1,.21,.08,.03,.04,.08]
  ][g.car]
  const wave=ctx.createPeriodicWave(new Float32Array(spectrum.length),new Float32Array(spectrum))
  const throttle=level(bus),intake=filter(throttle,'lowpass',430,-2)
  const motor=osc(intake,wave),whine=level(bus),turbine=osc(whine,'sine')
  const flutter=level(motor.detune,6);osc(flutter,'sine').frequency.value=8.5
  const wind=layer(430,.82),tread=layer(136,.9),rubber=layer(1150,9),jet=layer(2100,1.7)
  glide(bus.gain,1,.09)
  return {bus,sources,id:g.car,state:g,gear:gear(g),shift:-1,last:-1,
   throttle:throttle.gain,cutoff:intake.frequency,motor:motor.frequency,whine:whine.gain,
   turbine:turbine.frequency,wind,tread,rubber,jet}
 }
 function park(){
  if(!car)return
  const old=car;car=null
  glide(old.bus.gain,0,.049)
  for(const src of old.sources)src.stop(ctx.currentTime+.34)
  old.sources[0].onended=()=>old.bus.disconnect()
 }
 function drive(g,u){
  if(!ctx||!noise)return
  if(!g||g.done||paused||muted){
   if(car&&!parkTimer){
    glide(car.bus.gain,0,.06)
    parkTimer=setTimeout(()=>{parkTimer=null;park()},390)
   }
   return
  }
  if(parkTimer){clearTimeout(parkTimer);parkTimer=null;glide(car.bus.gain,1,.04)}
  if(car&&car.state!==g)park()
  if(!car)car=startCar(g)
  const a=car,t=ctx.currentTime
  if(t-a.last<.022)return
  a.last=t
  const speed=ratios(g),pace=clip(speed)
  const boost=(g.boost||g.strip>0)&&!g.off&&!g.brake
  const gas=boost||!!u?.gas&&!g.brake
  const surface=g.road.c.fx
  // Downshift hysteresis avoids chatter when a corner holds shift speed.
  let k=a.gear
  while(k<6&&speed>=gears[k])k++
  while(k>1&&speed<gears[k-1]-.047)k--
  if(k!==a.gear){
   a.shift=t
   if(k>a.gear&&gas)burst(125,.09,.15,.03)
   a.gear=k
  }
  const shift=clip((t-a.shift)/.17)
  const rev=clip(speed/gears[k])
  const rpm=(.15+.85*rev+(gas?.036:0)+(boost?.038:0)) * [108,127,89][a.id]
  const load=(gas?1:.24)*(.35+.65*shift)
  const wobble=Math.sin(g.time*19)*.004+Math.sin(g.time*30.2)*.002
  glide(a.motor,rpm*(1+wobble),shift<1?.03:.075)
  glide(a.cutoff,220+load*870+rev*370,.045)
  glide(a.throttle,(.046+load*.082+pace*.019)*(a.id===2?1.22:1),.035)
  glide(a.turbine,130+rpm*5.4+speed*340,.075)
  glide(a.whine,(.006*load*pace+(boost?.012:0))*(a.id===1?1.6:1),.08)
  glide(a.wind.hz,330+pace*380,.22)
  glide(a.wind.gain,(.115*pace*pace+.055*g.draft)*(surface==='rain'?1.4:1),.16)
  glide(a.tread.hz,(g.off?196:127)+pace*100,.055)
  glide(a.tread.gain,pace*(g.off?.42:.092)*(1+.16*Math.sin(g.time*87)),.042)
  const slide=clip((Math.abs(g.vx)-1)*.65)+(g.slip&&!g.off?.65:0)
  glide(a.rubber.hz,770+420*pace+120*Math.sin(g.time*21),.032)
  glide(a.rubber.gain,pace*(g.off?.11:clip(slide)*.235)*(surface==='snow'?.55:1),.035)
  glide(a.jet.gain,boost?.137:0,boost?.06:.23)
 }
 // Short filtered noise and pitch envelopes for mechanical, UI and road cues.
 function envelope(amp,time,attack=.008){
  const out=level(sfx),t=ctx.currentTime
  out.gain.setValueAtTime(0,t)
  out.gain.linearRampToValueAtTime(amp,t+attack)
  out.gain.exponentialRampToValueAtTime(.0001,t+time)
  return out
 }
 function burst(hz,time,amp,attack=.007,endHz=hz){
  const out=envelope(amp,time,attack),node=filter(out,'bandpass',hz,1.1),src=hiss(node)
  node.frequency.exponentialRampToValueAtTime(endHz,ctx.currentTime+time)
  src.onended=()=>out.disconnect();src.stop(ctx.currentTime+time+.01)
 }
 function sweep(from,to,time,amp,type='sine',attack=.006){
  const out=envelope(amp,time,attack),osc=ctx.createOscillator(),t=ctx.currentTime
  osc.type=type;osc.frequency.setValueAtTime(from,t)
  osc.frequency.exponentialRampToValueAtTime(to,t+time)
  osc.connect(out);osc.onended=()=>out.disconnect();osc.start();osc.stop(t+time+.01)
 }
 function event(name){
  if(!ctx||!noise||paused||muted||ctx.state!=='running')return
  const now=ctx.currentTime
  if(now-(recent[name]??-1)<(name==='boost'?.38:.055))return
  recent[name]=now
  switch(name){
   case 'bump':
    sweep(147,34,.33,.29,'triangle');burst(720,.24,.42,.003,160);burst(4050,.078,.16);break
   case 'gate':
    sweep(530,1490,.32,.092,'sine',.057);burst(760,.39,.2,.082,3300);break
   case 'tick':
    sweep(985,930,.15,.10);break
   case 'boost':
    burst(380,.92,.34,.155,4950);sweep(78,500,.54,.115,'triangle',.068);break
   case 'zip':
    burst(2650,.38,.29,.06,370);sweep(750,235,.19,.046);break
   case 'finish':
    burst(640,1.9,.28,.23,2350);sweep(286,620,.92,.11,'triangle',.16);sweep(569,1240,.81,.058,'sine',.18);break
   case 'go':
    sweep(1490,1450,.49,.126);burst(770,.26,.13,.015,1800);break
   case 'select':
    sweep(810,1220,.09,.071);burst(1650,.044,.093);break
   case 'start':
    burst(840,.36,.26,.028,180);sweep(64,192,.42,.13,'triangle',.05);break
  }
 }
 return {init,station,mute,pause,event,drive,gear}
})();
