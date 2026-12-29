'use strict'
Input.init()
UI.title()
Promise.all([Lash.ready,Actors.ready,Paint.ready,Wardens.ready]).then(UI.loaded,UI.failed)
let last=performance.now(),credit=0,paused=true
function frame(now){
 const elapsed=Math.min(.08,(now-last)/1000);last=now
 Input.gamepad()
 if(!UI.on()){
  credit+=Math.max(0,elapsed)
  while(credit>=1/120&&!UI.on()){
   Game.step(1/120)
   Input.flush()
   credit-=1/120
  }
  Paint.draw(now/1000,Math.min(credit,1/120));paused=false
 }else{
  if(!paused&&Game.p)Paint.draw(now/1000)
  paused=true;credit=0
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
window.addEventListener('pagehide',()=>{if(Game.s)Game.save()})
