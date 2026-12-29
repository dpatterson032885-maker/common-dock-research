'use strict';
(()=>{
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)],fmt=n=>n.toLocaleString('en-US'),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=x=>(x%2000+2000)%2000,dx=x=>wrap(x+1000)-1000;
const icons={devices:'M9 17V5h13v12H9m-5 3h19M2 9h6v12H2ZM5 18v.1',back:'M20 12H4m7-7-7 7 7 7',pick:'M3 20 15 8m-3 3 2 2L5 22l-2-2ZM5 3Q19 2 21 17L14 9 5 3Z',planet:'M20 13a8 8 0 1 1-16-2 8 8 0 0 1 16 2ZM4 11Q-4 23 12 16T19 6',gem:'M3 9l4-5h10l4 5-9 12L3 9h18M8 9l4-5 4 5-4 12Z',target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 1v5m0 12v5M1 12h5m12 0h5M12 12v.1',share:'M8 11l8-5M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm14-7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm0 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',flag:'M5 22V3m0 1c5-5 8 4 15-1v10c-7 5-10-4-15 1',layers:'m2 7 10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',plus:'M5 12h14M12 5v14',minus:'M5 12h14',music:'M9 18V5l12-3v14M9 18a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0Zm12-2a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0Z',expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4.5 2.6Q12 12 12 14m0 3v.1',edit:'M4 16 17 3l4 4L8 20l-5 1ZM14 6l4 4',group:'M15 20v-1a6 6 0 0 0-12 0v1M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4-4q6 4 0 8m0 3q5 2 4 6',chat:'M21 13a5 5 0 0 1-5 5h-5l-6 4v-5q-2-1-2-4V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5ZM8 9h8m-8 4h5',signal:'M5 5q-6 6 0 13M9 8q-3 3 0 7m6-7q3 3 0 7m4-10q6 6 0 13M12 11v1',close:'M6 6l12 12M6 18 18 6',down:'m5 9 7 7 7-7',send:'M2 11 22 2l-8 20-3-9-9-2Zm9 2L22 2',home:'M2 11 12 2l10 9M5 10v11h5v-7h4v7h5V10',bin:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3',hide:'M4 4l16 16M2 12Q7 5 10 6m4 0q4 0 8 6l-3 3M2 12q6 9 14 6'};
const ico=i=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9"><path d="'+icons[i]+'"/></svg>';
all('[data-i]').forEach(el=>el.innerHTML=ico(el.dataset.i));
const letters={P:[30,17,17,30,16,16,16],L:[16,16,16,16,16,16,31],A:[14,17,17,31,17,17,17],N:[17,25,25,21,19,19,17],E:[31,16,16,30,16,16,31],T:[31,4,4,4,4,4,4],R:[30,17,17,30,20,18,17],I:[31,4,4,4,4,4,31],O:[14,17,17,17,17,17,14]};
let word='';[...'PLANET TRILLION'].forEach((c,k)=>letters[c]?.forEach((b,j)=>{for(let i=0;i<5;i++)if(b&(16>>i))word+='<path fill="'+(k<6?(j<5?'#ffffff':'#b4baff'):(j<5?'#ffe169':'#ff9640'))+'" d="M'+(k*6+i)+' '+j+'h1.2v1.05h-1.2Z"/>'}));
$('brand').innerHTML='<svg viewBox="0 0 89.3 7.2" shape-rendering="crispEdges">'+word+'</svg>';
const esc=s=>String(s).replace(/[&<>"']/g,v=>'&#'+v.charCodeAt(0)+';');
const storageKey=document.documentElement?.hasAttribute("data-practice")?"trillion-demo:":"trillion:";
// A second miner never overwrites the ordinary miner on this browser.
const linkKey=storageKey+'activeDevice';
const readLocal=(k,v)=>{try{return JSON.parse(localStorage.getItem(storageKey+k))??v}catch{return v}};
const device=readLocal('activeDevice',''),linked=!!device;
const memory=new Map();
const get=(k,v)=>linked?(memory.get(k)??v):readLocal(k,v);
const save=(k,v)=>{if(linked){memory.set(k,v);return true}return writeLocal(k,v)};
const writeLocal=(k,v)=>{try{localStorage.setItem(storageKey+k,JSON.stringify(v));return true}catch{return false}};
const status=$('state'),modal=$('modal'),view=$('view'),canvas=$('scene'),ctx=canvas.getContext('2d'),mini=matchMedia('(max-width:825px),(max-height:515px)'),quiet=matchMedia('(prefers-reduced-motion:reduce)');
const uid=()=>crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),(z,i)=>([4,6,8,10].includes(i)?"-":"")+((i===6?(z&15)|64:i===8?(z&63)|128:z)+256).toString(16).slice(1)).join(""),id=device||get('key',uid()),stored=linked||save('key',id);
let revision=0,deviceCount=0,codeExpiry=0,identityTime=0,checking=null,changing=false;
let readyToPlay=!linked&&!get('portable',false),invalid=false,welcomed=false;
function returnLocal(message){
 if(readLocal('activeDevice','')===device){
  try{localStorage.removeItem(linkKey)}catch{}
  writeLocal('returned',message);
 }
 location.reload()
}
addEventListener('storage',e=>{if((e.key===linkKey||!e.key)&&readLocal('activeDevice','')!==device)location.reload()});
let name=get('alias',['Comet','Nova','Quasar','Luna','Orion','Vega'][Math.floor(Math.random()*6)]+' '+Math.floor(1000+Math.random()*9000)),team=get('team',''),tag=get('publicTag',''),mineTotal=get('count',0),start=get('home',null),last=get('last',null),flags=get('flags',[]),hidden=new Set(get('mute',[]));
save('alias',name);
let toastId;
function note(msg,ms=2200){
 clearTimeout(toastId);$('toast').textContent=msg;toastId=setTimeout(()=>$('toast').textContent='',ms);
}
function panel(title,html){
 $('title').textContent=title;$('content').innerHTML=html;
 if(!modal.open)modal.showModal();
 $('content').scrollTop=0;
}
window.panel=panel;window.note=note;
$('close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
$('sound').onclick=()=>Radio.open();
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{note('Fullscreen unavailable in this browser')}};
const total=1e12,bottom=5e5,key=(x,y)=>x+y*2000,block=(x,y)=>Math.floor(y/40)*50+Math.floor(x/40),valid=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<2000&&y>=0&&y<1000;
const strata=[[0,'Surface','#67ebad'],[1,'Sunstone','#ffc642'],[5,'Wild rose','#ff6389'],[12,'Blue opal','#39e4ff'],[24,'Amethyst','#a384ff'],[50,'Lime glass','#b7ee49'],[100,'Blood orange','#ff7049'],[250,'Moonstone','#f3f7ff'],[500,'Indigo sea','#6269fd'],[1000,'Jade forest','#11da99'],[2500,'Honeycomb','#ed9439'],[5000,'Orchid','#ed6cf8'],[10000,'Azurite','#488aff'],[25000,'Ember','#ff344e'],[50000,'Cosmic ice','#b1fbff'],[100000,'Violet veil','#8250df'],[200000,'Molten gold','#ffb631'],[300000,'Midnight','#395598'],[400000,'Heartfire','#ff4d86'],[490000,'White star','#fff5cd'],[bottom,'Void','#080822']];
const band=d=>strata.findLastIndex(row=>row[0]<=d);
let w=0,h=0,dpr=1,cx,cy,r0,lon=1000,lat=500,orb=1,land=false,size=32,focus={x:1000,y:500},fx=[],travel=null,guides=[],needPaint=true;
const visible=new Map(),pending=[],wantBlocks=()=>{
 if(!land)return [];
 let ids=[],left=Math.floor((lon-w/(2*size)-.5)/40),right=Math.floor((lon+w/(2*size)+.5)/40),top=Math.max(0,Math.floor((lat-h/(2*size)-.5)/40)),end=Math.min(24,Math.floor((lat+h/(2*size)+.5)/40));
 for(let i=left;i<=right;i++)for(let j=top;j<=end;j++)ids.push(block(wrap(i*40),j*40));
 return ids;
};
function value(x,y){return visible.get(block(x,y))?.get(key(x,y))||0}
function depth(x,y){
 let n=value(x,y);
 for(let p of pending)if(x===p.x&&y===p.y)n=Math.max(n,p.d+1);
 return n;
}
function setDepth(x,y,n){
 let b=block(x,y),m=visible.get(b);
 if(m&&n>value(x,y))m.set(key(x,y),n);
}
function receiveBlocks(data){
 for(const [i,rows] of Object.entries(data)){
  let b=Number(i),m=visible.get(b)||new Map();
  visible.delete(b);visible.set(b,m);
  for(let row of rows)setDepth(...row);
 }
 if(visible.size>48){
  const keep=new Set([...wantBlocks(),...pending.map(p=>block(p.x,p.y))]);
  for(let b of visible.keys())if(!keep.has(b)){visible.delete(b);if(visible.size<=48)break}
 }
 needPaint=true;
}
// Practice never writes to the shared world. The Node preview on 4173
// uses the full multiplayer API. The static launcher and portable file do not.
const practice=!!document.documentElement?.hasAttribute('data-practice')||location.protocol==='file:'||(['localhost','127.0.0.1'].includes(location.hostname)&&location.port==='8963');
let sandbox;
if(practice){
 const staticCopy=location.protocol==='file:'||document.documentElement?.hasAttribute('data-practice');
 if(staticCopy)document.querySelector('.back').href='https://project963.dpatterson032885.chatgpt.site/#arcade';
 sandbox=get('training',{mined:0,cells:{},members:[],chat:[],map:{},stamp:0});
 document.querySelector('.privacy').textContent='Practice planet · Progress is stored on this device only.';
 $('message').placeholder='Private field notes…';
 $('share').title='Copy coordinates';
 $('share').setAttribute('aria-label','Copy coordinates');
 $('hint').textContent='Practice planet · Drag to rotate';
}
function localReply(data){
 const now=Date.now(),u=data||{},x=u.x??focus.x,y=u.y??focus.y,t=u.team??team,n=u.name??name,who='practice';
 const r={now,online:joined?1:0,crew:[],blocks:{}};
 const a=sandbox;
 if(u.action==='mine'){
  r.taps=u.taps.map(([ix,iy,expected])=>{
   const k=key(ix,iy),v=a.cells[k]||0,b=block(ix,iy);
   if(expected!==v||v===bottom)return [ix,iy,v,0];
   a.cells[k]=v+1;a.map[b]=(a.map[b]||0)+1;a.mined++;a.dig={dx:ix,dy:iy,dig:now};
   if(t){
    let st=a.members.find(z=>z.team===t);
    if(!st){st={team:t,n:0,x:ix,y:iy};a.members.push(st)}
    st.n++
   }
   return [ix,iy,v+1,1]
  })
 }
 if(u.action==='chat'){
  a.chat.push({mid:++a.stamp,tag:who,at:now,x,y,text:u.text,name:n,team:t});a.chat=a.chat.slice(-50)
 }
 if(u.action==='delete')a.chat=a.chat.filter(i=>i.mid!==u.mid);
 if(['mine','delete','chat'].includes(u.action)&&!save('training',sandbox))note('Practice storage full. New progress lasts this session only.');
 for(const b of wantBlocks()){
  const arr=r.blocks[b]=[],x0=b%50*40,y0=Math.floor(b/50)*40;
  for(let y=y0;y<y0+40;y++)for(let x=x0;x<x0+40;x++)if(a.cells[key(x,y)])arr.push([x,y,a.cells[key(x,y)]])
 }
 r.me={tag:who,total:a.mined,team:t};
 if(joined)r.crew=[{...r.me,...a.dig,x,y,seen:now,name:n,depth:a.cells[key(x,y)]||0}];
 r.messages=a.chat.slice();r.teams=a.members.slice().sort((l,b)=>b.n-l.n);
 r.map=Object.entries(a.map).map(([b,n])=>[Number(b),n]);r.mined=a.mined;r.remaining=total-a.mined;
 online=true;mineTotal=mined=a.mined;tag=who;counts();return r
}
let syncedTotal=false,online=false,joined=false,mined=null,map=[],crew=[],teams=[],messages=[],onlineCount=0,lastMap=0,clock=0,serial=0,received=0;
function connection(){
 status.className=online&&!pending.length?'live':'';
 status.textContent=!online?(serial?'Reconnecting':'Connecting'):pending.length?'Sending '+pending.length:practice?'Practice':'Live';
 $('count').textContent=(!online?'Offline':practice?'Practice':onlineCount+' online');
 $('online').textContent=onlineCount;
}
function counts(){
 if(mined!==null){
 $('mined').textContent=fmt(mined);$('left').textContent=fmt(total-mined);
 let m=100;while(m<total&&mined>=m)m*=10;
 $('goalText').textContent=fmt(mined)+' / '+fmt(m);
 $('meter').style.width=(100*mined/m)+'%';
 }
 $('you').textContent=fmt(mineTotal);
 $('home').hidden=!start;
 for(const e of [$('mined'),$('you')]){
  const k=e.textContent.length;
  e.style.fontSize=k>=7?'min('+((mini.matches?41:26)/k)+'vw,'+((mini.matches?240:275)/k)+'px)':'';
 }
 connection()
}
async function request(data,query=''){
 if(practice)return localReply(data);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9500);
 try{
 const res=await fetch('/api/planet'+query,{cache:'no-store',signal:controller.signal,...(data?{method:'POST',keepalive:true,headers:{'Content-Type':'application/json','X-Archive':'963'},body:JSON.stringify({id,linked,name,team,...focus,...data})}:{})});
 let r=await res.json();if(r.error==='device')lostAccess();if(!res.ok||!Number.isSafeInteger(r.mined))throw Error(r.error||'offline');
 online=true;mined=Math.max(mined||0,r.mined);
 // A cached personal score is only a hint until this device hears from the server.
 if(r.me){
  if(r.me.rev)applyProfile(r.me,r.now);
  tag=r.me.tag;save('publicTag',tag);
  mineTotal=syncedTotal?Math.max(mineTotal,r.me.total):r.me.total;
  syncedTotal=true;save('count',mineTotal)
 }else if(!syncedTotal)mineTotal=Math.min(mineTotal,mined);

 counts();
 return r;
 }finally{clearTimeout(timer)}
}
let loading=false,again=false,retry=0,lastPoll=0,lastReport=0,reported='',activeAt=Date.now();
function active(){const idle=Date.now()-activeAt>90000;activeAt=Date.now();if(idle)later(100)}
for(const evt of ['pointerdown','keydown','wheel'])addEventListener(evt,active,{passive:true});
async function poll(){
 if(document.hidden||invalid)return;
 if(loading){again=true;return}
 loading=true;lastPoll=Date.now();let seq=++serial;
 const blocks=wantBlocks(),world=!land&&lastPoll-lastMap>10000;
 try{
 if(!readyToPlay){await refreshProfile();welcome()}
 if(invalid)return;
 // Read-only refreshes while stationary. Idle devices age out of the list.
 const signature=JSON.stringify([name,team,focus.x,focus.y]);
 const report=joined&&lastPoll-activeAt<90000&&(reported!==signature||lastPoll-lastReport>30000);
 const r=await request(report?{action:'sync',blocks,map:world}:null,report?'':'?blocks='+blocks.join(',')+'&map='+(world?1:0));
 if(report){reported=signature;lastReport=Date.now()}
 receiveBlocks(r.blocks);
 if(r.map){map=r.map.map(([b,n])=>({x:b%50*40,y:Math.floor(b/50)*40,n}));lastMap=Date.now()}
 updateFeed(r,seq);retry=0;
 }catch{offline()}
 finally{loading=false;if(again){again=false;later()}}
}
function offline(){
 if(online||!retry)note('Reconnecting… Mining pauses while offline.',3500);
 online=false;retry=Math.min(20000,retry*2||2600);connection();needPaint=true;
}
function updateFeed(r,s){
 if(s<received)return;
 received=s;clock=r.now-Date.now();
 crew=r.crew;teams=r.teams;messages=r.messages;onlineCount=r.online;connection();feed();needPaint=true;
}
let wake;
function later(delay=120){clearTimeout(wake);wake=setTimeout(poll,delay)}
function join(){active();if(!joined){joined=true;later(10)}}
function moved(){if(land&&wantBlocks().some(b=>!visible.has(b)))later(90);needPaint=true}
setInterval(()=>{if(!document.hidden&&Date.now()-lastPoll>(retry||(Date.now()-activeAt>90000?35000:joined?4400:14000)))poll()},650);
addEventListener('online',poll);document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
let sending=false,sendTimer,backoff=0;
function queue(delay=85){if(!sending&&!sendTimer)sendTimer=setTimeout(send,delay)}
async function send(){
 clearTimeout(sendTimer);sendTimer=null;
 if(sending||!pending.length||invalid)return;
 sending=true;
 const first=pending[0],batch=[],lastD=new Map();
 for(const a of pending){
  if(a.team!==first.team||a.name!==first.name||batch.length===12)break;
  let k=key(a.x,a.y);
  if(lastD.has(k)&&lastD.get(k)+1!==a.d)break;
  batch.push([a.x,a.y,a.d]);lastD.set(k,a.d);
 }
 const [x,y]=batch.at(-1);
 try{
 const r=await request({action:'mine',x,y,name:first.name,team:first.team,taps:batch});
 pending.splice(0,batch.length);backoff=0;
 let lost=false;
 for(const [a,b,d,won] of r.taps){
 setDepth(a,b,d);
 if(won){
 if(!r.me?.rev){last={x:a,y:b};save('last',last)}
 if(!start){start=last;save('home',start);note('First dig flagged! Use Home to return.',2600)}
 }else lost=true;
 }
 if(lost)note('Already mined. Counts synced.');
 if(!pending.length)later(600);$('tip').hidden=true;
 counts();needPaint=true;
 }catch(e){
  if(e.message==='rate'){backoff=1050;note('Catching up with your taps…')}
  else if(['id','taps','name','team','position','origin','action'].includes(e.message)){pending.splice(0,batch.length);note('Couldn’t save these taps. Refresh to reconnect.');later()}
  else{offline();backoff=Math.min(12000,backoff*2||1800)}
 }finally{sending=false;if(pending.length&&!invalid)queue(backoff||35)}
}
addEventListener('pagehide',send);
function dig(x,y){
 if(!valid(x,y)||!land||invalid)return;
 if(!readyToPlay||changing){note('Syncing your miner…');return}
 focus={x,y};needPaint=true;
 if(!online||!visible.has(block(x,y))){note(online?'Loading this area…':'Waiting for the planet to reconnect…',1300);later();return}
 const d=depth(x,y);
 if(d>=bottom){note('You reached open space!');return}
 if(pending.length>=48){note('Saving your taps…');return}
 join();pending.push({x,y,d,name,team});queue();connection();
 if(!quiet.matches)fx.push({x,y,d,at:performance.now(),tone:color(x,y,d)});
 Radio.tick(d+1);
 if(band(d)!==band(d+1)&&d>0)note(strata[band(d+1)][1]+' · '+fmt(d+1)+' deep',1350)
}

// Orthographic orbit extends from a distant view to a close-up. At the
// last zoom level the globe opens as a longitude-wrapped atlas of cells.
const scaleMin=()=>Math.max(8,Math.ceil(Math.max(w,h)/74));
function fit(){
 const rect=canvas.getBoundingClientRect();w=rect.width;h=rect.height;
 dpr=Math.min(2,devicePixelRatio||1);canvas.width=Math.max(1,w*dpr);canvas.height=Math.max(1,h*dpr);
 ctx.setTransform(dpr,0,0,dpr,0,0);
 cx=w/2;cy=h/2-(h>350?23:0);
 r0=Math.max(38,Math.min((h-(h>350?134:30))*.48,w*.384));
 size=Math.max(scaleMin(),size);needPaint=true;moved();counts();
}
function atCenter(){return {x:wrap(Math.round(lon)),y:clamp(Math.round(lat),0,999)}}
function cell(x,y){return {x:wrap(Math.round(lon+(x-cx)/size)),y:Math.round(lat+(y-cy)/size)}}
function screen(x,y){
 return land?{x:cx+dx(x-lon)*size,y:cy+(y-lat)*size}:Globe.project(x,y,cx,cy,r0*orb,lon,lat)
}
function syncView(){
 $('tip').textContent='Tap a square to dig';$('tip').hidden=!land||!!start;view.classList.toggle('land',land);$('intro').hidden=land;$('digbar').hidden=$('layer').hidden=!land;
 needPaint=true;moved();
}
function go(x,y,n=0,announce=true){
 if(!valid(x,y))return;
 if(modal.open)modal.close();shut();
 if(!land&&!quiet.matches)travel={x:lon,y:lat,s:orb,t:performance.now(),a:x,b:y};else travel=null;
 lon=x;lat=y;focus={x,y};land=true;size=clamp(n||(mini.matches?36:32),scaleMin(),108);fx=[];
 syncView();join();later(1);canvas.focus({preventScroll:true});
 if(announce&&start)note('Tap to dig · Drag to explore',1600)
}
function orbit(z=1){
 if(land){lon=focus.x;lat=focus.y}
 land=false;travel=null;fx=[];focus=atCenter();orb=z;syncView();lastMap=0;later(50)
}
function zoom(f,x=cx,y=cy){
 travel=null;
 if(land){
  const n=size*f;
  if(n<scaleMin()-.01){
   const target=cell(x,y);if(valid(target.x,target.y))focus=target;
   orbit(2.3);return
  }
  const next=clamp(n,scaleMin(),108);
  lon=wrap(lon+(x-cx)*(1/size-1/next));lat=clamp(lat+(y-cy)*(1/size-1/next),0,999);
  size=next;focus=atCenter();moved()
 }else{
  const target=Globe.pick(x,y,cx,cy,r0*orb,lon,lat)||atCenter();
  if(orb*f>2.8){go(target.x,target.y,scaleMin()*1.24);return}
  const next=clamp(orb*f,.26,2.8);
  if(next>orb){lon=wrap(lon+dx(target.x-lon)*(1-orb/next));lat=clamp(lat+(target.y-lat)*(1-orb/next),0,999)}
  orb=next;focus=atCenter();needPaint=true;
 }
}
function pan(a,b){
 if(!a&&!b)return;
 travel=null;
 const k=land?1/size:320/Math.max(72,r0*orb);
 lon=wrap(lon-a*k);lat=clamp(lat-b*k,0,999);focus=atCenter();moved()
}
const touches=new Map();
let drag=null,pinch=null;
function sep(){const [a,b]=[...touches.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:Math.hypot(a.x-b.x,a.y-b.y)}}
function pt(e){const b=canvas.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top}}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.onpointerdown=e=>{
 if(e.button!==0)return;
 e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
 const p=pt(e);touches.set(e.pointerId,p);
 if(touches.size===1)drag={...p,start:p,moved:false};else{drag=null;pinch=sep()}
};
canvas.onpointermove=e=>{
 if(!touches.has(e.pointerId))return;
 let p=pt(e);touches.set(e.pointerId,p);
 if(touches.size>=2){
 const s=sep();
 if(pinch&&pinch.z>6&&s.z>6){pan(s.x-pinch.x,s.y-pinch.y);zoom(s.z/pinch.z,s.x,s.y)}
 pinch=s;
 }else if(drag){
 if(!drag.moved&&Math.hypot(drag.start.x-p.x,drag.start.y-p.y)<6)return;
 drag.moved=true;pan(p.x-drag.x,p.y-drag.y);drag.x=p.x;drag.y=p.y
 }
};
canvas.onpointerup=e=>{
 if(!touches.has(e.pointerId))return;
 touches.delete(e.pointerId);pinch=null;
 const a=drag,p=pt(e);drag=null;
 if(!a||a.moved||Math.hypot(a.start.x-p.x,a.start.y-p.y)>7)return;
 if(land){if(travel){travel=null;needPaint=true;return}let t=cell(p.x,p.y);if(valid(t.x,t.y))dig(t.x,t.y);else note('Beyond the pole · Drag toward the center')}
 else{
 const marker=guides.find(g=>Math.hypot(p.x-g.sx,p.y-g.sy)<13);
 let t=marker||Globe.pick(p.x,p.y,cx,cy,r0*orb,lon,lat);
 if(t)go(t.x,t.y);else note('Tap the planet or drag to rotate')
 }
};
canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(touches.delete(e.pointerId)){drag=null;pinch=null}};
canvas.addEventListener('wheel',e=>{e.preventDefault();if(!e.deltaY)return;const p=pt(e);zoom(Math.exp(clamp(-e.deltaY*(e.deltaMode?0.075:.0029),-.43,.43)),p.x,p.y)},{passive:false});
$('start').onclick=()=>go(focus.x,focus.y);
$('sky').onclick=$('orbit').onclick=()=>orbit();
$('plus').onclick=()=>zoom(1.7);$('minus').onclick=()=>zoom(1/1.7);
$('mine').onclick=()=>dig(focus.x,focus.y);
document.addEventListener('keydown',e=>{
 if(modal.open||e.target.matches('input,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'){if($('panel').classList.contains('open'))shut();else orbit();return}
 if(e.key===' '||e.key==='Enter'){
 if(e.target.closest('button,a')){if(e.repeat)e.preventDefault();return}
 e.preventDefault();if(!e.repeat){if(land)dig(focus.x,focus.y);else go(focus.x,focus.y)}return}
 if(e.key==='+'||e.key==='=')return zoom(1.4);if(e.key==='-')return zoom(1/1.4);
 if(e.key==='f'||e.key==='F')return showFlags();
 const arrow={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!arrow)return;
 e.preventDefault();canvas.focus({preventScroll:true});let n=land?1:Math.ceil(30/orb);
 lon=wrap(focus.x+arrow[0]*n);lat=clamp(focus.y+arrow[1]*n,0,999);focus=atCenter();travel=null;moved()
});
function color(x,y,d){
 if(!d)return Globe.surface(x,y);
 return strata[band(d)][2]
}
function pin(p,c,title,stamp,t){
 if(!p)return;
 const pos=screen(p.x,p.y);if(!pos||pos.x<-20||pos.y<-20||pos.x>w+20||pos.y>h+20)return;
 const x=Math.round(pos.x),y=Math.round(pos.y)-(land?size*.5+3:1);
 ctx.save();ctx.translate(x,y);
 ctx.beginPath();ctx.arc(0,0,6+2*Math.sin(t*3),0,7);ctx.strokeStyle=c;ctx.lineWidth=1.5;ctx.stroke();
 ctx.fillStyle='#090c28';ctx.fillRect(-3,-3,6,6);ctx.fillStyle=c;ctx.fillRect(-2,-2,4,4);
 if(stamp){
  ctx.fillStyle='#101538';ctx.fillRect(-2,-24,4,22);ctx.fillRect(-2,-24,18,12);
  ctx.fillStyle=c;ctx.fillRect(-1,-23,2,21);ctx.fillRect(1,-23,12,9);ctx.fillRect(13,-21,2,5)
 }
 if(title){
 ctx.font='13px Space, sans-serif';let len=ctx.measureText(title).width;
 ctx.fillStyle='#08091fed';ctx.fillRect(-len/2-6,-(stamp?47:32),len+12,19);ctx.fillStyle=c;ctx.textAlign='center';ctx.fillText(title,0,-(stamp?33:18))
 }
 ctx.restore();guides.push({...p,sx:x,sy:y-(stamp?12:0)})
}
function markers(t){
 guides=[];
 let recent=crew.filter(u=>u.tag!==tag&&u.dig&&Date.now()+clock-u.dig<90000&&!hidden.has(u.tag));
 for(const u of recent.slice(0,30).reverse())pin({x:u.dx,y:u.dy},'#62ffdc',recent.indexOf(u)<4?u.name:'',false,t);
 for(const a of flags)pin(a,'#ff9bf2',land?a.title:'',true,t);
 if(start)pin(start,'#ffcf44',land?'Home':'',true,t)
}
function drawGround(t){
 const half=size/2;
 const l=Math.floor(lon-cx/size-.5),r=Math.ceil(lon+(w-cx)/size+.5),a=Math.max(0,Math.floor(lat-cy/size-.5)),b=Math.min(999,Math.ceil(lat+(h-cy)/size+.5));
 const m=new Map();
 for(const p of pending)m.set(key(p.x,p.y),p.d+1);
 for(let j=a;j<=b;j++)for(let i=l;i<=r;i++){
 const x=wrap(i),y=j,k=key(x,y),loaded=visible.has(block(x,y)),d=Math.max(value(x,y),m.get(k)||0);
 const u=Math.floor(cx+(i-lon)*size-half),v=Math.floor(cy+(j-lat)*size-half),s=Math.ceil(size)+1;
 ctx.fillStyle=color(x,y,d);ctx.fillRect(u,v,s,s);
 if(d){
 ctx.fillStyle='rgba(2,5,28,'+(.03+((Math.imul(k,1664525)+d*57)>>>0)%12*.012)+')';ctx.fillRect(u,v,s,s);
 if(size>=19&&d<bottom){ctx.fillStyle='#ffffff7a';ctx.fillRect(u+size*.26,v+size*.24,size*.2,size*.12);ctx.fillRect(u+size*.59,v+size*.53,size*.14,size*.14)}
 }
 if(!loaded){ctx.fillStyle='#05062177';ctx.fillRect(u,v,s,s)}
 const edge=d?Math.max(2,Math.round(size*.11)):Math.max(1,Math.round(size*.037));
 ctx.fillStyle=d?'#0a082acc':'#0711372d';ctx.fillRect(u,v,s,edge);ctx.fillRect(u,v,edge,s);
 ctx.fillStyle=d?'#17102b75':'#ffffff19';ctx.fillRect(u,v+s-edge,s,edge);ctx.fillRect(u+s-edge,v,edge,s);
 if(m.has(k)){ctx.fillStyle='#fffcbe';ctx.fillRect(u+size*.71,v+size*.18,3,3)}
 }
 const p=screen(focus.x,focus.y);
 ctx.lineJoin='round';ctx.lineWidth=5;ctx.strokeStyle='#05051f99';ctx.strokeRect(p.x-half,p.y-half,size,size);
 ctx.lineWidth=2.5;ctx.strokeStyle='#fff';ctx.strokeRect(p.x-half,p.y-half,size,size);
 markers(t*.001);
 fx=fx.filter(a=>t-a.at<490);
 for(const a of fx){
  const n=(t-a.at)/490,p=screen(a.x,a.y);
  ctx.globalAlpha=1-n;
  for(let i=0;i<10;i++){
   const angle=i*2.4,v=24+(i%3)*9;
   ctx.fillStyle=i%3?a.tone:'#fff4a0';ctx.fillRect(p.x+Math.cos(angle)*n*v,p.y+Math.sin(angle)*n*v-58*n+70*n*n,5-3*n,5-3*n)
  }
  ctx.textAlign='center';ctx.font='18px Space, sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#060823';ctx.strokeText('+1',p.x,p.y-14-n*38);ctx.fillStyle='#fff4aa';ctx.fillText('+1',p.x,p.y-14-n*38);ctx.globalAlpha=1
 }
}
let prev=0;
function frame(t){
 requestAnimationFrame(frame);
 if(document.hidden||(!needPaint&&!travel&&(land?!fx.length:quiet.matches||t-prev<42)))return;
 prev=t;needPaint=false;
 ctx.clearRect(0,0,w,h);
 $('coords').textContent=focus.x+' / '+focus.y;
 if(travel){
  const v=clamp((t-travel.t)/440,0,1),q=1-(1-v)**3;
  Globe.paint(ctx,cx,cy,r0*travel.s*(1+v**3*7),wrap(travel.x+dx(travel.a-travel.x)*q),travel.y+(travel.b-travel.y)*q,t/1000,map);
  ctx.globalAlpha=clamp((v-.48)*2,0,1);
  if(v>=1)travel=null;
 }
 if(land){
 drawGround(t);ctx.globalAlpha=1;
 const {x,y}=focus,d=depth(x,y),ok=visible.has(block(x,y));
 $('stone').style.backgroundColor=color(x,y,d);$('band').textContent=ok?strata[band(d)][1]:'Loading…';
 $('deep').textContent=ok?fmt(d)+' deep'+(pending.length?' · '+pending.length+' pending':''):'Waiting for data';
 }else{Globe.paint(ctx,cx,cy,r0*orb,lon,lat,quiet.matches?0:t/1000,map);markers(quiet.matches?0:t/1000)}
}

function shut(){ $('panel').classList.remove('open') }
function tab(k){
 for(let b of all('[data-tab]'))b.classList.toggle('active',b.dataset.tab===k);
 for(let p of all('.sheet'))p.hidden=p.id!==k;
 if(k==='chat'){$('unread').hidden=true;$('mobileChat').classList.remove('live');$('messages').scrollTop=1e8}
}
function community(k){join();$('panel').classList.add('open');tab(k);later()}
for(let b of all('[data-tab]'))b.onclick=()=>tab(b.dataset.tab);
$('mobileChat').onclick=()=>community('chat');$('mobileTeams').onclick=()=>community('teams');$('mobileCrew').onclick=()=>community('miners');$('closePanel').onclick=shut;
document.addEventListener('pointerdown',e=>{
 if(mini.matches&&$('panel').classList.contains('open')&&!modal.open&&!e.target.closest('#panel,#mobile')){shut();e.preventDefault();e.stopPropagation()}
},true);
const person=(title,details,btn,tone='')=>'<div class="row person"><div><strong style="color:'+tone+'">'+esc(title)+'</strong><span class="small">'+esc(details)+'</span></div><div class="row">'+btn+'</div></div>';
const warp=(x,y,title='Visit')=>'<button class="action" data-warp="'+x+','+y+'">'+esc(title)+'</button>';
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-warp]');if(!b)return;
 const [x,y]=b.dataset.warp.split(',').map(Number);go(x,y,0,false);note('Arrived at '+x+' / '+y,1200)
});
function profile(){
 $('player').querySelector('span').textContent=revision||get('chosen',false)?name:'Choose name';
 $('player').title='Edit nickname · '+name;
 $('name').textContent=name;$('squad').querySelector('span').textContent=team||'Join a team';$('mobileName').textContent=team||'Join a team';$('squad').title=team?'Your team · Invite friends or go solo':'Create or join a team';$('squad').classList.toggle('hasTeam',!!team)
}
function form(title,html,submit){
 panel(title,html+'<p class="warn" id="error" role="alert"></p>');
 $('content').querySelector('form').onsubmit=async e=>{e.preventDefault();let msg=await submit(e.target);if(msg&&$('error'))$('error').textContent=msg}
}
// Portable miners. The original browser keeps its guest key and local history.
// A secondary browser caches the shared profile only in this page's memory.
function lostAccess(){
 if(!linked||invalid)return;
 invalid=true;readyToPlay=false;
 returnLocal('This device was disconnected. Your original miner is active.')
}
function applyProfile(me,at){
 if(!me||!me.rev||me.rev<revision||invalid)return;
 const first=!revision;
 if(first||me.rev>revision){
  if(first)$('devices').title='Link devices or manage access';
  revision=me.rev;flags=me.flags;name=me.name;team=me.team;
  save('portable',true);save('chosen',true);save('alias',name);save('team',team);save('flags',flags);
  profile();teamList();needPaint=true;
 }
 if(at>=identityTime){
  identityTime=at;deviceCount=me.devices;codeExpiry=me.expires;
  $('devices').classList.toggle('paired',!!deviceCount);
 }
 if(first||me.total>=mineTotal){
  start=me.home;last=me.last;mineTotal=me.total;tag=me.tag;syncedTotal=true;
  save('home',start);save('last',last);save('count',mineTotal);save('publicTag',tag);needPaint=true
 }
 readyToPlay=true;counts();
}
async function profileRequest(action,data={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 try{
  const res=await fetch('/api/planet',{method:'POST',cache:'no-store',signal:controller.signal,
   headers:{'Content-Type':'application/json','X-Archive':'963','X-Planet-Profile':'1'},
   body:JSON.stringify({action,id,linked,name,team,...focus,...data})});
  const r=await res.json();
  if(r.error==='device')lostAccess();
  if(!res.ok)throw Error(r.error||'offline');
  if(action!=='redeem'&&r.me)applyProfile(r.me,r.now);
  return r
 }finally{clearTimeout(timer)}
}
function refreshProfile(){
 if(practice||invalid)return Promise.resolve();
 if(!checking)checking=profileRequest('profile').then(r=>{
  if(!r.me){
   if(linked||revision)throw Error('offline');
   // If an original key has no server profile, it still owns the local save.
   save('portable',false);profile()
  }
  readyToPlay=true;return r
 }).finally(()=>{checking=null});
 return checking
}
function issueText(e){
 return ({code:'That code is invalid, expired or already used. Get a new code on the other device.',
  limit:'Disconnect a device before linking another one.',
  conflict:'Your miner changed on another device. Reopen this panel and try again.',
  flags:'Check your flag names and try again.', rate:'Please wait a minute, then try again.',
  storage:'Allow browser storage to save a link on this device.',
  busy:'Finishing your last action. Try again in a moment.'})[e.message]||'Couldn’t reach your miner. Check your connection and try again.'
}
async function editProfile(patch,expected=revision){
 if(changing||!readyToPlay||(revision&&patch.team!==undefined&&(sending||pending.length)))return issueText(Error('busy'));
 if(revision!==expected)return issueText(Error('conflict'));
 if(!revision||practice)return '';
 changing=true;
 try{
  await profileRequest('update',{rev:revision,flags,...patch});
  return ''
 }catch(e){
  await refreshProfile().catch(()=>{});
  return issueText(e)
 }finally{changing=false}
}
const linkArt='<svg viewBox="0 0 100 56" shape-rendering="crispEdges" aria-hidden="true"><path fill="#9590ff" d="M1 7h24v44H1zM45 12h51v31H45z"/><path fill="#080b24" d="M4 11h18v33H4zM48 15h45v25H48z"/><path fill="#c1c7ff" d="M10 46h6v2h-6zM40 45h60v4H40z"/><path fill="#52e7d3" d="M7 24h3v-3h7v3h3v7h-3v3h-7v-3H7zM62 23h4v-4h10v4h4v10h-4v4H66v-4h-4z"/><path fill="#4978ed" d="M7 27h5v3h5v-4h3v5h-3v3h-7v-3H7zM62 26h6v5h5v-4h7v6h-4v4H66v-4h-4z"/><path fill="#ffd363" d="M28 26h3v3h-3zM34 23h3v3h3v3h-3v3h-3v-3h-2v-3h2zM41 26h2v3h-2zM34 0h2v3h3v2h-3v3h-2V5h-3V3h3zM86 28h3v3h-3zM54 20h2v2h-2z"/></svg>';
const linkButton=practice?'':'<button class="action linkButton" id="linkMore">'+ico('devices')+'Link devices</button>';
function bindLink(){if($('linkMore'))$('linkMore').onclick=linkMenu}
function badge(){
 return '<div class="joinTitle">'+linkArt+'<div><strong>'+esc(name)+'</strong><span>'+fmt(mineTotal)+' mined · '+esc(team||'Solo')+'</span></div></div>'
}
const warn='<p id="pairStatus" role="status" aria-live="polite" class="warn"></p>';
let pairTimer;
function clearPair(){
 clearInterval(pairTimer);pairTimer=null;
 if($('pairCode'))$('pairCode').textContent='';
 if($('givenCode'))$('givenCode').value=''
}
modal.addEventListener('close',clearPair);
async function linkOperation(button,task){
 const target=$('pairStatus');
 if(changing||pending.length||sending){target.textContent=issueText(Error('busy'));return}
 changing=true;button.disabled=true;target.textContent='';
 try{await task()}
 catch(e){target.textContent=issueText(e)}
 finally{button.disabled=false;changing=false}
}
function linkMenu(){
 if(practice)return;
 if(!readyToPlay){note('Waiting for your miner to reconnect…');return}
 clearPair();
 const text=linked?'This browser is linked to '+esc(name)+'.':deviceCount?deviceCount+' other '+(deviceCount===1?'browser shares':'browsers share')+' this miner.':'Use one miner on your phone and computer.';
 const storageProblem=!stored?'<p class="warn">Allow browser storage to link devices.</p>':'';
 panel('Link devices',badge()+'<p>'+text+' Your name, team, dig count, Home, last dig and flags sync through the game server.</p>'+
  '<div class="joinActions"><button class="action primary" id="getCode">Get a code</button>'+
  (linked?'':'<button class="action" id="enterCode">Enter a code</button>')+'</div>'+warn+storageProblem+
  '<p class="small">Get a code on the device with the miner you want to keep. Enter it on your other device. Only link browsers you trust.</p>'+
  '<div class="linkFoot" id="deviceActions"></div>');
 $('getCode').disabled=!stored||!readyToPlay;
 $('getCode').onclick=e=>linkOperation(e.currentTarget,async()=>{
  const r=await profileRequest('issue',{home:start,flags});
  if(modal.open&&$('getCode'))displayCode(r)
 });
 if($('enterCode')){
  $('enterCode').disabled=!stored||!readyToPlay;
  $('enterCode').onclick=enterCode
 }
 const foot=$('deviceActions');
 function actions(){
  if(!modal.open||foot!==$('deviceActions'))return;
  foot.innerHTML=(linked?'<button class="disconnect" id="unlink">Disconnect this browser</button>':
    (deviceCount?'<button class="disconnect" id="revoke">Disconnect other devices</button>':''))+
    (codeExpiry>Date.now()+clock?'<button id="cancelLink">Cancel active code</button>':'');
  foot.hidden=!foot.innerHTML;
  if($('unlink'))$('unlink').onclick=()=>disconnect(true);
  if($('revoke'))$('revoke').onclick=()=>disconnect(false);
  if($('cancelLink'))$('cancelLink').onclick=cancelCode
 }
 actions();
 refreshProfile().then(actions).catch(()=>{if(foot===$('deviceActions'))$('pairStatus').textContent=issueText(Error('offline'))})
}
function displayCode(r){
 clearPair();
 const code=r.code.match(/.{4}/g).join('-'),other=deviceCount,deadline=Date.now()+r.expires-r.now;
 panel('Your one-time code',badge()+'<p>On the other device, open Planet Trillion and choose <em>Link devices</em>, then <em>Enter a code</em>.</p>'+
  '<output id="pairCode" aria-label="One-time code">'+code+'</output><div class="row"><span id="expiresIn"></span><button class="action" id="copyCode">Copy code</button></div>'+
  '<p class="small">Keep this private. Anyone with this code can play as you. A new code replaces this one.</p>'+warn+
  '<button class="action" id="cancelLink">Cancel code</button>');
 const box=$('pairCode');
 $('cancelLink').onclick=cancelCode;
 $('copyCode').onclick=async e=>{
  const b=e.currentTarget;
  try{await navigator.clipboard.writeText(code);b.textContent='Copied'}
  catch{const range=document.createRange();range.selectNodeContents(box);getSelection().removeAllRanges();getSelection().addRange(range);b.textContent='Select Copy'}
 };
 let checkAt=0;
 function tick(){
  if(!modal.open||box!==$('pairCode'))return clearInterval(pairTimer);
  const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  $('expiresIn').textContent='Expires in '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
  if(!left||codeExpiry!==r.expires){
   const connected=deviceCount>other;
   clearPair();
   panel(connected?'Device linked':left?'Code closed':'Code expired',badge()+'<p>'+(connected?'Both devices now share your miner.':'Get another code when you’re ready.')+'</p><button id="pairDone" class="action primary">'+(connected?'Keep mining':'Link devices')+'</button>');
   $('pairDone').onclick=connected?()=>modal.close():linkMenu;
   return
  }
  if(!document.hidden&&Date.now()>checkAt){checkAt=Date.now()+3500;refreshProfile().catch(()=>{})}
 }
 pairTimer=setInterval(tick,500);tick()
}
function cancelCode(e){
 linkOperation(e.currentTarget,async()=>{
  await profileRequest('cancel');
  if($('cancelLink')&&modal.open){clearPair();linkMenu();$('pairStatus').textContent='Code cancelled.'}
 })
}
function enterCode(){
 panel('Enter a code','<p>On your other device, select <em>Link devices</em> and <em>Get a code</em>. Type the four groups below.</p>'+
  '<form id="pairForm"><label>One-time code<input id="givenCode" placeholder="XXXX-XXXX-XXXX-XXXX" autocapitalize="characters" spellcheck="false" autocorrect="off" autocomplete="off" maxlength="32" required></label>'+
  '<button class="action primary">Link this device</button></form>'+warn+'<p class="small">Your current miner, <em>'+esc(name)+'</em> ('+fmt(mineTotal)+' mined), stays separate. Disconnect this browser to switch back. Use only a code from your own miner.</p>');
 $('givenCode').focus();
 $('pairForm').onsubmit=e=>{
  e.preventDefault();
  const code=$('givenCode').value.toUpperCase().replace(/[\s-]/g,'');
  if(!/^[2-9A-HJ-NP-Z]{16}$/.test(code)){$('pairStatus').textContent='Enter all four groups. Check for a mistyped letter or number.';return}
  linkOperation(e.target.querySelector('button'),async()=>{
   const r=await profileRequest('redeem',{code});
   if(!writeLocal('activeDevice',r.device)){
    await profileRequest('unlink',{id:r.device,linked:true}).catch(()=>{});
    throw Error('storage')
   }
   try{sessionStorage.setItem('planet-linked','yes')}catch{}
   if(location.hash)history.replaceState(null,'',location.pathname+location.search);location.reload()
  })
 }
}
function disconnect(self){
 const prev=readLocal('alias','your local miner');
 panel(self?'Disconnect this browser?':'Disconnect other devices?',badge()+
  '<p>'+(self?'You’ll switch back to <em>'+esc(prev)+'</em> here. Link again with a new code to return to this miner.':
  'This miner and all its digs stay here. Other browsers will need a new code to use it again.')+'</p>'+warn+
  '<button class="action disconnect" id="confirmDisconnect">Disconnect</button><button class="action" id="keepLink">Stay linked</button>');
 $('keepLink').onclick=linkMenu;
 $('confirmDisconnect').onclick=e=>linkOperation(e.currentTarget,async()=>{
  await profileRequest(self?'unlink':'revoke');
  if(self)returnLocal('Disconnected. Your original miner is active.');
  else{modal.close();note('Other devices disconnected.')}
 })
}
$('devices').hidden=practice;
$('devices').onclick=linkMenu;
function restored(){
 const notice=get('returned','');if(notice){note(notice,3500);save('returned','')}
 if(linked)try{
  if(sessionStorage.getItem('planet-linked')==='yes'){
   sessionStorage.removeItem('planet-linked');
   panel('Device linked',badge()+'<p>Your profile is synced here. Keep at least one linked browser. If you clear them all, your nickname alone can’t restore access.</p>'+
    '<button id="resumeDig" class="action primary">'+(last?'Resume last dig':'Start mining')+'</button>');
   $('resumeDig').onclick=()=>go((last||focus).x,(last||focus).y)
  }
 }catch{}
}

let returnToInvite=false;
function alias(invited=false){
 const editRev=revision;
 returnToInvite=invited===true;
 form('Your miner name','<p>This name appears in chat and on the planet. Use a nickname you’re comfortable sharing.</p><form><input id="nick" aria-label="Nickname" maxlength="16" value="'+esc(name)+'" required><button class="action primary">Save</button></form><p class="small">Use up to 16 letters, numbers, spaces, dashes or underscores. Names can repeat. You keep your progress when you change names.</p>'+linkButton+(hidden.size?'<button id="unmute" class="action">Unmute all ('+hidden.size+')</button>':''),async()=>{
 const n=$('nick').value.trim().replace(/ +/g,' ');
 if(!/^[A-Za-z0-9_ -]{1,16}$/.test(n)||!/[a-z0-9]/i.test(n))return 'Choose a name with at least one letter or number.';
 const err=await editProfile({name:n},editRev);if(err)return err;
 name=n;save('alias',name);save('chosen',true);profile();modal.close();if(joined)later();if(location.hash&&returnToInvite)arrival();else note('Welcome, '+name+'!')
 });
 bindLink();$('nick').focus();$('nick').select();
 if($('unmute'))$('unmute').onclick=()=>{hidden.clear();save('mute',[]);feed();alias()}
}
$('player').onclick=$('alias').onclick=()=>alias();
async function teamChange(t){
 const err=await editProfile({team:t});
 if(err){if($('teamWarn')&&!$('teams').hidden)$('teamWarn').textContent=err;
 if(modal.open){const p=document.createElement('p');p.className='warn';p.textContent=err;$('content').append(p)}else note(err,3500);
 return false}
 team=t;save('team',team);profile();if(modal.open)modal.close();join();later(1);feed();return true
}
function invite(x,y,t=''){
 const a=new URLSearchParams({x,y});if(t)a.set('team',t);
 const url=practice?x+' / '+y:location.href.split('#')[0]+'#'+a;
 panel(t?'Invite friends':'Share this spot','<p>'+(t?'<em>'+esc(t)+'</em> · ':'')+x+' / '+y+'</p><p class="small">'+(practice?'Practice is local. You can copy the coordinates.':t?'Friends can join your team here or just visit.':'This link takes friends straight to your square.')+'</p><input id="link" aria-label="Location link" readonly value="'+esc(url)+'"><button class="action primary" id="copy">Copy '+(practice?'coordinates':'link')+'</button>'+(!practice&&navigator.share?'<button id="nativeShare" class="action">Share via…</button>':''));
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(url);$('copy').textContent='Copied!'}catch{$('link').focus();$('link').select();$('copy').textContent='Select and copy the link'}}
 if($('nativeShare'))$('nativeShare').onclick=async()=>{try{await navigator.share({title:'Planet Trillion',text:t?'Dig with '+t+' on Planet Trillion!':'Meet me on Planet Trillion!',url})}catch(e){if(e.name!=='AbortError')$('nativeShare').textContent='Use Copy link instead'}}
}
$('share').onclick=()=>invite(focus.x,focus.y,team);
$('squad').onclick=()=>community('teams');
function normalizeTeam(s){return s.trim().replace(/ +/g,' ').toUpperCase()}
function usableTeam(t){return /^[A-Z0-9_ -]{1,20}$/.test(t)&&/[A-Z0-9]/.test(t)&&!['TEAM EVERYONE','EVERYONE','SOLO'].includes(t)}
async function startTeam(t){
 const base=teams.find(a=>a.team===t),to=base||focus;
 $('teamName').value='';$('teamWarn').textContent='';
 if(!await teamChange(t))return;tab('teams');go(to.x,to.y,0,false);
 if(!base)$('tip').hidden=false;
 if(base)note('Joined '+t+' · Welcome to the team base!',2450);
 else{$('toast').textContent='';$('tip').textContent='Tap a square to start digging for '+t}
}
function nameHint(){
 const input=normalizeTeam($('teamName').value),known=teams.some(a=>a.team===input);
 $('teamSubmit').textContent=known?'Join':input?'Start':'Go';
 $('teamTip').textContent=known?'Join this team and jump to its base.':'Pick a new name or enter a friend’s team name. The first dig sets the team base.'
}
$('teamName').oninput=()=>{$('teamWarn').textContent='';nameHint()};
$('teamForm').onsubmit=e=>{
 e.preventDefault();
 const t=normalizeTeam($('teamName').value);
 if(!usableTeam(t)){$('teamWarn').textContent='Try a different name. Use letters or numbers with spaces, dashes or underscores.';return}
 startTeam(t)
};
$('solo').onclick=async()=>{
 const was=team;if(!await teamChange(''))return;tab('chat');shut();
 if(!land)go(focus.x,focus.y,0,false);
 note(was?'Mining solo · Your previous digs stay with '+was:'You’re mining for Team Everyone')
};
function teamList(){
 const base=teams.find(a=>a.team===team),pos=base||focus;
 $('solo').textContent=team?'Go solo':'Mine solo';
 const own=team?'<div class="base"><div class="row"><span>Your team</span><strong>'+esc(team)+'</strong></div><p>'+(base?fmt(base.n)+' mined · Base at '+base.x+' / '+base.y:'Choose a spot and mine one pixel to set a new base.')+'</p><div class="row">'+(base?warp(base.x,base.y,'Visit base'):warp(pos.x,pos.y,'Start digging'))+'<button class="action primary" id="invite">Invite friends</button></div></div>':'';
 if($('roster').innerHTML!==own){
  $('roster').innerHTML=own;
  if(team)$('invite').onclick=()=>invite(pos.x,pos.y,team)
 }
 const rows=teams.filter(a=>a.team!==team).map(a=>person(a.team,fmt(a.n)+' mined',warp(a.x,a.y)+'<button class="action" data-join="'+esc(a.team)+'" aria-label="Join '+esc(a.team)+'">Join</button>','var(--mint)')).join('');
 const list=rows?'<p>Visit to help out, or join to count your digs toward a team.</p>'+rows:'<p>'+(team?'Other teams will appear here after their first dig.':'No teams yet. Make the first one above!')+'</p>';
 if($('list').innerHTML!==list)$('list').innerHTML=list;
 nameHint()
}
function showFlags(){
 const editRev=revision;
 const point=(a,i)=>person(a.title,a.x+' / '+a.y,warp(a.x,a.y)+(i>=0?'<button class="textbtn" data-drop="'+i+'" aria-label="Remove flag">'+ico('bin')+'</button>':''),i>=0?'#ff9bf2':'#ffd363');
 const people=crew.filter(a=>a.tag!==tag&&!hidden.has(a.tag));
 form('Flags & quick travel','<p>Plant a flag at <em>'+focus.x+' / '+focus.y+'</em>. '+(revision?'Your flags follow you across linked devices.':'Your flags stay here until you link devices.')+'</p><form><input id="flagName" maxlength="24" placeholder="Name this spot" aria-label="Flag name"><button class="action primary">'+ico('flag')+'Plant flag</button></form>'+
 '<section>'+(start?point({...start,title:'Home · First dig'},-1):'<p class="small">Your first dig becomes Home automatically.</p>')+(last?point({...last,title:'Last dig'},-1):'')+flags.map(point).join('')+'</section><button id="coordsBtn" class="action">Go to coordinates</button>'+
 (people.length?'<section><h3>Active miners</h3>'+people.map(a=>person(a.name,a.x+' / '+a.y,warp(a.x,a.y))).join('')+'</section>':''),async()=>{
 let title=$('flagName').value.trim()||'Flag '+(flags.length+1);
 const ix=flags.findIndex(a=>a.x===focus.x&&a.y===focus.y);
 if(ix<0&&flags.length>=64)return 'All 64 slots are in use. Remove a flag first.';
 const next=[{...focus,title},...flags.filter((f,i)=>i!==ix)];
 const err=await editProfile({flags:next},editRev);if(err)return err;
 flags=next;const ok=save('flags',flags);modal.close();needPaint=true;note(ok?'Flag planted · '+title:'Flag saved for this session only')
 });
 $('coordsBtn').onclick=coords;
 for(const b of all('[data-drop]'))b.onclick=async()=>{
 const next=flags.filter((f,i)=>i!==+b.dataset.drop),err=await editProfile({flags:next},editRev);
 if(err){$('error').textContent=err;return}
 flags=next;save('flags',flags);needPaint=true;showFlags()}
}
$('home').onclick=()=>{if(start)go(start.x,start.y,0,false)};
$('flags').onclick=showFlags;
function coords(){
 form('Go anywhere','<p>Enter a landing point on the planet.</p><form><label>X · 0–1999<input id="gx" type="number" min="0" max="1999" value="'+focus.x+'" required></label><label>Y · 0–999<input id="gy" type="number" min="0" max="999" value="'+focus.y+'" required></label><button class="action primary" style="align-self:end">Go</button></form>',()=>{go(+$('gx').value,+$('gy').value)})
}
$('spot').onclick=coords;
function layers(){
 const d=depth(focus.x,focus.y);
 panel('Inside the planet','<p>Each location is 500,000 pixels deep. Mining the same square reveals the next pixel below it.</p><section>'+strata.map(([n,s,col],i)=>'<div class="row" style="padding:5px;color:'+(i===band(d)?'var(--mint)':'inherit')+'"><span class="chip" style="background:'+col+'"></span><strong style="flex:1">'+esc(s)+(i===band(d)?' ◂':'')+'</strong>'+fmt(n)+'</div>').join('')+'</section>')
}
$('geology').onclick=layers;
$('help').onclick=()=>{panel('How to play','<div class="row"><button class="action primary" id="guideDig">Start mining</button><button class="action" id="guideTeam">Find a team</button></div><section><h3>Choose a spot</h3><p>Spin the planet by dragging. Tap any point to fly in. Pinch, scroll or use + / − for a closer or wider view. The planet button takes you back to orbit.</p></section><section><h3>One tap, one pixel</h3><p>Tap any tile to remove its top pixel. Keep digging on the same tile for deeper colors. Drag to pan. Two miners hitting the same pixel only score it once.</p></section><section><h3>Find each other</h3><p>Open Teams to create or join a team. Your first dig for a new team sets its base. Select Invite friends to bring others there. The flag saves places. Home returns to your first dig. Visit another miner or team from the community tabs. Use Share to send a friend the current coordinates.</p></section><section><h3>Team Everyone</h3><p>2,000 × 1,000 locations, each 500,000 deep. Every dig contributes, even when solo. Public chat shows the last 50 messages. Miners shows up to 40 recent players. Use a nickname and keep personal details private.</p></section><p class="small">Arrows move · Space lands or mines · F opens flags · Esc returns to orbit. '+(practice?'Practice stays on this browser.':'To continue on another device, get a one-time code here and enter it there.')+'</p>'+linkButton+'<button class="action" id="guide">See all layers</button>');bindLink();$('guide').onclick=layers;$('guideDig').onclick=()=>go(focus.x,focus.y);$('guideTeam').onclick=()=>{modal.close();community('teams')}};
const satellite='<svg viewBox="0 0 40 36" shape-rendering="crispEdges" aria-hidden="true"><path fill="#7a77ee" d="M2 20h10v8H2zm26-9h10v8H28Z"/><path fill="#5b54bf" d="M1 24h12v1H1zm26-9h12v1H27Z"/><path fill="#cdcaff" d="M12 15h14v12H12zm-3 6h3v3H9zm17-7h3v3h-3zM13 6h3v3h3v2h4v2h-7v-2h-2V9h-1Z"/><path fill="#ffe489" d="M15 21h8v6h-8zM18 5h3v3h-3z"/><path fill="#84ffe0" d="M24 4h2v3h-2zm-2-2h2v2h-2zm7 0h2v5h-2zm-2-2h2v2h-2zm-5 14h3v3h-3zM5 9h2v6H5zm-2 2h6v2H3zm29 15h2v6h-2zm-2 2h6v2h-6z"/><path fill="#9693dc" d="M12 26h14v2H12zm4 2h6v2h-6zm-1-12h5v2h-5z"/></svg>';
let msgSig='',lastMessage=-1;
function feed(){
 const others=crew.filter(a=>!hidden.has(a.tag));
 $('crew').innerHTML=others.map(a=>{
 const isMe=tag===a.tag;
 const recent=a.dig&&Date.now()+clock-a.dig<90000&&valid(a.dx,a.dy)&&(a.dx!==a.x||a.dy!==a.y);
 return person(a.name+(isMe?' · You':''),(a.team||'Solo')+' · '+fmt(a.total)+' mined · '+a.x+' / '+a.y,warp(a.x,a.y)+(recent?warp(a.dx,a.dy,'Dig'):''),isMe?'var(--gold)':'var(--mint)')
 }).join('')||'<p class="empty">Enter the surface to appear here.</p>';
 teamList();
 const shown=messages.filter(a=>!hidden.has(a.tag)),sig=JSON.stringify([shown,tag]),list=$('messages');
 if(sig===msgSig)return;
 const old=list.scrollTop,bottom=list.scrollHeight-list.clientHeight-old<56;
 const newest=shown.at(-1)?.mid||0;
 if(lastMessage>=0&&newest>lastMessage&&($('chat').hidden||mini.matches&&!$('panel').classList.contains('open'))){$('unread').hidden=false;$('mobileChat').classList.add('live')}
 lastMessage=newest;msgSig=sig;
 list.innerHTML=shown.map(a=>{
 const own=a.tag===tag;
 return '<article><div class="row"><strong style="color:'+(own?'#ffd363':'#79f3df')+'">'+esc(a.name)+'</strong><time>'+esc(new Date(a.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}))+'</time><button title="'+(own?'Delete message':'Mute miner')+'" aria-label="'+(own?'Delete message':'Mute miner')+'" class="textbtn" '+(own?'data-delete="'+a.mid+'"':'data-hide="'+esc(a.tag)+'"')+'>'+ico(own?'bin':'hide')+'</button></div><p dir="auto">'+esc(a.text)+'</p><button class="textbtn" data-warp="'+a.x+','+a.y+'">'+ico('target')+a.x+' / '+a.y+(a.team?' · '+esc(a.team):'')+'</button></article>'
 }).join('')||'<div class="empty">'+satellite+'<h3>'+(practice?'Field journal':'Open frequency')+'</h3><p>'+(practice?'Leave a private note to remember a discovery. Tap its coordinates to return.':'Say hello or share a discovery. Each message carries a shortcut to your spot.')+'</p></div>';
 list.scrollTop=bottom||shown.at(-1)?.tag===tag?1e8:old;
}
let chatPending=null;
async function chatAction(data){
 try{
 const s=++serial,r=await request({...data,blocks:wantBlocks()});
 receiveBlocks(r.blocks);updateFeed(r,s);return true
 }catch(e){
 const m=e.message==='rate'?'Wait a moment before sending again.':e.message==='text'?'Use plain text without angle brackets.':e.message==='private'?'Keep device codes private.':'Chat unavailable. Try again soon.';
 $('message').setCustomValidity(m);$('message').reportValidity();setTimeout(()=>$('message').setCustomValidity(''),1400);return false
 }
}
$('say').onsubmit=async e=>{
 e.preventDefault();const b=$('say').querySelector('button'),a=$('message'),text=a.value.trim();if(!text||b.disabled)return;
 joined=true;b.disabled=true;
 if(chatPending?.text!==text)chatPending={action:'chat',text,nonce:uid()};
 if(await chatAction(chatPending)){if(a.value.trim()===text)a.value='';chatPending=null;$('messages').scrollTop=1e8}
 b.disabled=false
};
$('panel').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.join)startTeam(b.dataset.join);
 if(b.dataset.hide){hidden.add(b.dataset.hide);save('mute',[...hidden]);feed();note('Muted. Tap your name to unmute.')}
 if(b.dataset.delete)chatAction({action:'delete',mid:+b.dataset.delete})
});
function arrival(){
 const p=new URLSearchParams(location.hash.slice(1)),x=Number(p.get('x')),y=Number(p.get('y')),t=p.get('team');
 if(!p.has('x')||!p.has('y')||!valid(x,y))return;
 lon=x;lat=y;focus={x,y};needPaint=true;
 const offer=t&&usableTeam(t)&&t===normalizeTeam(t);
 panel('Landing invitation','<button class="action" id="chooseInviteName">'+ico('edit')+'Playing as '+esc(name)+' · Edit</button><p>Visit '+(offer?'<em>'+esc(t)+'</em> at ':'')+x+' / '+y+'? Your nickname and game coordinates will be public.</p>'+warp(x,y,'Visit this spot')+(offer?'<button id="joinInvitation" class="action primary">Join '+esc(t)+' and visit</button>':''));
 $('chooseInviteName').onclick=()=>alias(true);
 if(offer)$('joinInvitation').onclick=async()=>{if(!await teamChange(t))return;go(x,y);note('Mining with '+t)}
}
// Match active devices without making spectators appear online.
let lastPrivate=0;
function checkPortable(){
 if(practice||invalid||document.hidden||!revision||changing||($('pairCode')&&modal.open)||
  Date.now()-lastPrivate<(Date.now()-activeAt>90000?30000:7500))return;
 lastPrivate=Date.now();refreshProfile().catch(()=>{})
}
setInterval(checkPortable,8000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastPrivate=0;checkPortable()}});
profile();counts();feed();fit();new ResizeObserver(fit).observe(canvas);
if(practice)note('Practice planet · Progress stays on this device',2800);
if(!stored)note('Device storage unavailable. Flags last for this visit.',4500);
addEventListener('hashchange',arrival);
if(!readyToPlay){
 $('player').querySelector('span').textContent='Syncing…';
 $('player').title='Syncing your miner';
 $('name').textContent='Syncing…'
}
function welcome(){
 if(!readyToPlay||welcomed)return;
 welcomed=true;
 if(revision&&last&&!location.hash&&!land&&focus.x===1000&&focus.y===500){
  lon=last.x;lat=last.y;focus={x:lon,y:lat};needPaint=true;
 }
 restored();arrival()
}
if(readyToPlay)welcome();
else note('Syncing your miner…',1200);
poll();requestAnimationFrame(frame);
})();
