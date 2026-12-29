// The host is authoritative. The relay only keeps the latest frame, never a replay.
// Repeating edge counters make quick taps survive skipped or out-of-order packets.
const postRoom=async(body,closing=false)=>{
 const ctrl=new AbortController(),expire=setTimeout(()=>ctrl.abort(),7000);
 try{
  const r=await fetch(typeof location!=='undefined'&&location.pathname.startsWith('/prism-siege/')?'/api/prism-siege':'/api/convergence',{method:'POST',cache:'no-store',keepalive:closing,
   headers:{'X-Archive':'963','Content-Type':'application/json'},signal:ctrl.signal,body:JSON.stringify(body)});
  const data=await r.json();
  if(!r.ok)throw new Error(data.error||'offline');
  return data
 }finally{clearTimeout(expire)}
};
class Party{
 constructor(info,opt){
  this.auth={code:info.code,token:info.token};this.opt=opt;
  this.seat=info.seat;this.slots=info.slots;this.remotes=new Map();
  this.seq=0;this.last=-1;this.presses=[0,0];this.mask=0;this.closed=false;this.seen=performance.now();
  this.lastDirect=-Infinity;this.initial=info.snapshot;
 }
 start(){
  if(this.initial)this.consume(this.initial);
  this.tick();this.timer=setInterval(()=>this.fast(),33)
 }
 stop(post=true){
  this.closed=true;clearTimeout(this.pending);clearInterval(this.timer);
  this.link?.close();for(const p of this.remotes.values())p.link?.close();
  if(post)postRoom({...this.auth,action:'close'},true).catch(()=>{})
 }
 async send(action,data={}){
  if(this.closed)throw Error('closed');
  return postRoom({...this.auth,action,...data})
 }
 set(v){
  if(this.mask===v||!this.seat||this.closed)return;
  for(let i=0;i<2;i++)if((v&~this.mask)&1<<i)this.presses[i]++;
  this.mask=v;
  if(!this.link?.send(this.input()))this.kick()
 }
 input(){return JSON.stringify([++this.seq,this.mask,...this.presses,!this.opt.relay])}
 snapshot(){const frame=this.opt.frame();
  if(frame[1]!=='live'&&frame[1]!=='count'){
   const sig=JSON.stringify(frame);
   if(this.lastStatic===sig)return this.staticPacket;
   this.lastStatic=sig;return this.staticPacket=JSON.stringify([++this.seq,frame])
  }
  this.lastStatic=null;return JSON.stringify([++this.seq,frame])}
 consume(s,live=false){
  if(this.closed||!s)return;
  try{
   const [n,d]=JSON.parse(s);
   if(live)this.lastDirect=performance.now();
   if(!Number.isSafeInteger(n)||n<=this.last)return;
   if(this.opt.consume(d)!==false){this.last=n;this.lastFrame=performance.now()}
  }catch{}
 }
 ingest(p,s,live){
  if(this.closed||this.remotes.get(p.seat)!==p||!s)return;
  try{
   const [n,m,a,b,ok]=JSON.parse(s);
   if(![n,m,a,b].every(v=>Number.isSafeInteger(v)&&v>=0)||m>3||n<=p.n)return;
   p.direct=ok===true;p.n=n;p.m=m;
   const now=performance.now();if(live)p.lastDirect=now;
   if(p.counts)for(let i=0;i<2;i++)if([a,b][i]>p.counts[i])p.until[i]=now+(live?86:124);
   p.counts=[a,b];p.received=now;
  }catch{}
 }
 read(i){
  const p=this.remotes.get(i),now=performance.now();if(!p||now-p.received>1100)return 0;
  return p.m|(p.until[0]>now?1:0)|(p.until[1]>now?2:0)
 }
 guests(list){
  for(const [seat,p] of this.remotes){
   if(!list.some(q=>q.id===p.id)){p.link?.close();this.remotes.delete(seat);this.opt.change(seat,false)}
  }
  for(const r of list){
   const {seat,id}=r;
   let p=this.remotes.get(seat);
   if(!p){
    p={seat,id,n:-1,m:0,until:[0,0],lastDirect:-Infinity,received:performance.now()};
    this.remotes.set(seat,p);this.opt.change(seat,true)
   }
   this.ingest(p,r.input,false);
   if(!p.link&&p.direct&&!this.opt.relay&&typeof PinLink!=='undefined'){
    p.link=new PinLink({host:true,signal:offer=>this.send('offer',{id,offer}),receive:s=>this.ingest(p,s,true)});
    p.link.start()
   }
   if(r.answer&&p.link&&!p.link.accepted)p.link.accept(r.answer);
   const away=performance.now()-p.received>4300;
   if(away!==!!p.away){p.away=away;this.opt.change(seat,!away)}
  }
 }
 fast(){
  if(this.closed)return;
  if(this.seat){if(this.link?.ready)this.link.send(this.input())}
  else{
   let data;
   for(const p of this.remotes.values())if(p.link?.ready)p.link.send(data??=this.snapshot())
  }
 }
 kick(){
  if(this.closed)return;
  if(this.waiting){this.urgent=true;return}
  clearTimeout(this.pending);this.pending=setTimeout(()=>this.tick(),0)
 }
 isDirect(p=this){return !!p.link?.ready&&performance.now()-p.lastDirect<800}
 async tick(){
  if(this.closed||this.waiting)return;
  this.waiting=true;
  const start=performance.now();
  let interval=900;
  try{
   if(this.seat){
    // A poll still reads the latest state. Avoid rewriting the same released
    // or held button state on every poll while waiting for a new input.
    const signature=this.mask+':'+this.presses.join(',');
    if(this.signature!==signature||!this.cachedInput||performance.now()-this.inputAt>=420){
     this.signature=signature;this.inputAt=performance.now();this.cachedInput=this.input()
    }
    const r=await this.send('sync',{input:this.cachedInput});
    if(this.closed)return;
    this.consume(r.snapshot);
    if(r.offer&&!this.opt.relay&&typeof PinLink!=='undefined'){
     if(!this.link)this.link=new PinLink({host:false,signal:answer=>this.send('answer',{answer}),receive:s=>this.consume(s,true)});
     if(!this.link.accepted)this.link.accept(r.offer)
    }
    interval=this.isDirect()?1700:this.opt.live()?118:480;
   }else{
    const r=await this.send('sync',{snapshot:this.snapshot()});
    if(this.closed)return;
    this.guests(r.guests);
    const slow=[...this.remotes.values()].some(p=>!this.isDirect(p));
    interval=slow?(this.opt.live()?118:480):this.remotes.size?1400:880
   }
   this.seen=performance.now()
  }catch(e){
   if(this.closed)return;
   if(e.message==='expired'||performance.now()-this.seen>30500){this.stop(false);this.opt.failed();return}
   interval=1600
  }finally{
   this.waiting=false;
   if(!this.closed){
    this.pending=setTimeout(()=>this.tick(),this.urgent?10:Math.max(22,interval-(performance.now()-start)));
    this.urgent=false
   }
  }
 }
}
