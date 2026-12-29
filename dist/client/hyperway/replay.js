'use strict';
// Race inputs are sampled on fixed 60 Hz ticks. Both the server and player
// drive the time-trial simulation from these same quantized controls.
const Replay=(()=>{
 const bits='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
 function encode(u){
  return bits[(Math.round(Way.clamp(u.steer||0,-1,1)*2)+2)|(u.gas?8:0)|(u.brake?16:0)|(u.boost?32:0)]
 }
 function decode(ch){
  const n=bits.indexOf(ch)
  if(n<0||(n&7)>4)return null
  return {steer:((n&7)-2)*.5,gas:!!(n&8),brake:!!(n&16),boost:!!(n&32)}
 }
 function run(course,car,tape){
  if(typeof tape!=='string'||tape.length>18000||tape.length<Way.roads[course].length*.6)return null
  const g=Drive.grid(Way.build(course),car,'trial')
  for(let i=0;i<tape.length;i++){
   const u=decode(tape[i])
   if(!u||g.done)return null
   Drive.update(g,u,1/60)
  }
  return g.done&&Number.isFinite(g.time)?g:null
 }
 return {encode,decode,run}
})();
