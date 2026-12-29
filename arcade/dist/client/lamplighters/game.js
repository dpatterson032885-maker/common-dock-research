(()=>{
'use strict';
const $=id=>document.getElementById(id),V=Vale,H=Book.heroes,C=Book.chapters,J=V.jobs;
const pane=$('pane'),cover=$('cover'),walk=$('walk'),ctx=$('world').getContext('2d'),clock=()=>performance.now();
ctx.scale?.(3,3);ctx.imageSmoothingEnabled=false;
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),dirs={up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]},zones=['main','a','b','c'];
let s,level,screen='title',jobs=[1,0,4,2,5,3],team=[0,1,3,5],mode=1,focus=-1,backs=null,actions=[],offMap=null;
let ignition=null,town=null;
let route=[],walkTo=null,held=[],moving=null,followers=[],dir='down',mapMode=false,steps=0,objectFocus,camera,frame=0;
let noticeTimer,nextSave=0,safe=true,audioOn=true,context,noise,musicName='',time0=clock(),inBattle=false,viewCache,selecting=false;
const track=new Audio(),chime=new Audio('music/victory.mp3?v=8');
track.loop=true;track.volume=.27;chime.preload='auto';chime.volume=.35;
const saveKey='llVale.v1.',read=(key)=>{try{return JSON.parse(localStorage.getItem(saveKey+key))}catch{return null}};
function write(k,v){try{localStorage.setItem(saveKey+k,JSON.stringify(v));return true}catch{return false}}
function toast(text,ms=2450){clearTimeout(noticeTimer);$('msg').textContent=text;noticeTimer=setTimeout(()=>$('msg').textContent='',ms)}
function music(name){
 const win=name==='victory',playing=win?chime:track;
 if(name!==musicName){
  track.pause();chime.pause();musicName=name;
  if(win)chime.currentTime=0;
  else if(name)track.src='music/'+name+'.mp3'
 }
 if(!audioOn||!musicName||document.hidden){playing.pause();return}
 if(playing.paused&&!(win&&playing.ended))playing.play().catch(()=>{})
}
function wake(){
 if(!audioOn)return;
 try{if(!context){
  context=new (window.AudioContext||window.webkitAudioContext)();
  noise=context.createBuffer(1,context.sampleRate*.65,context.sampleRate);const data=noise.getChannelData(0);
  for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1
 }
 if(context.state==='suspended')context.resume().catch(()=>{});
 }catch{}
 if(musicName)music(musicName)
}
function sound(kind){
 if(!context||!noise||!audioOn||document.hidden)return;
 const [from,to,len,vol]=({confirm:[1800,820,.07,.16],attack:[2300,210,.19,.37],spell:[670,3900,.33,.24],hurt:[560,100,.21,.65],heal:[1200,6100,.43,.18],wick:[290,3380,.48,.24]})[kind]||[1200,1730,.07,.1];
 const t=context.currentTime,a=context.createBufferSource(),b=context.createBiquadFilter(),g=context.createGain();
 b.type='bandpass';b.Q.value=kind==='heal'?9:kind==='wick'?.76:2;b.frequency.setValueAtTime(from,t);b.frequency.exponentialRampToValueAtTime(to,t+len);
 g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 a.buffer=noise;a.connect(b).connect(g).connect(context.destination);a.start();a.stop(t+len)
}
audioOn=read('sound')!==false;
function setIcon(){
 $('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="'+(audioOn?'M16 8q4 4 0 8m3-11q7 7 0 14':'m16 9 6 6m0-6-6 6')+'"/></svg>';
 $('sound').setAttribute('aria-label',audioOn?'Mute sound':'Enable sound')
}
setIcon();
$('sound').onclick=()=>{audioOn=!audioOn;setIcon();write('sound',audioOn);wake();music(musicName)};
// Full-window layout works independently of access to the fullscreen API.
const stage=$('game');
const canExpand=!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
const expanded=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
function displayMode(){
 const full=expanded(),label=full?'Exit full screen':'Full screen';
 stage.classList?.toggle('expanded',full);
 for(const n of document.querySelectorAll('#fs,[data-expand]')){
  n.hidden=!canExpand;n.title=label+' (F)';n.setAttribute('aria-label',label);
  if(n.dataset.expand==='menu')n.textContent=label
 }
 viewCache=null;frame=-Infinity
}
async function toggleDisplay(){
 try{
  if(expanded())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else if(canExpand)await (stage.requestFullscreen||stage.webkitRequestFullscreen).call(stage);
  else return toast('This browser only supports window view.');
  displayMode()
 }catch{displayMode();toast(expanded()?'Use your browser to exit full screen.':'Full screen blocked. The game will fill this window.')}
}
document.addEventListener('fullscreenchange',displayMode);
document.addEventListener('webkitfullscreenchange',displayMode);
window.addEventListener('resize',()=>{viewCache=null;frame=-Infinity});
$('fs').onclick=()=>{$('fs').blur?.();return toggleDisplay()};
displayMode();
const expandCommand=()=>canExpand?command(expanded()?'Exit full screen':'Full screen',toggleDisplay,'btn','data-expand="menu"'):'';
document.addEventListener('pointerdown',wake,{once:true});
const portrait=(id,size='')=>'<span class="portrait '+size+'" style="'+Art.sprite('hero',id,V.rank(s,id))+'"></span>';
const bar=(v,n,k='')=>'<span class="bar '+k+'"><i style="width:'+clamp(100*v/n,0,100)+'%"></i></span>';
const scenery=c=>'background-image:linear-gradient(#04081708,#040817b0),url(art/vista'+Math.floor(c/3)+'.webp?v=4);background-size:cover,100% 304%;background-position:center,center '+[.4,50,99.6][c%3]+'%;';
// Keep the vista's proportions on taller portrait cards.
const backdrop=c=>scenery(c).replace('100% 304%','auto 304%');
const vista=c=>'<div class="vista" style="'+scenery(c)+'"><h3>'+C[c].hub+'</h3></div>';
const elapsed=t=>Math.floor(t/3600)+'h '+String(Math.floor(t/60)%60).padStart(2,'0')+'m';
const qid=(z=s.zone,c=s.chapter)=>c*3+'abc'.indexOf(z),qdata=n=>C[Math.floor(n/3)].quests[n%3],chapter=()=>C[s.chapter],chapterZone=()=>s.zone==='main'?chapter():qdata(qid());
const siteName=()=>s.room!==undefined?Hearth.roomName(s.chapter,s.room)+' · '+chapter().hub:s.zone==='hub'?chapter().hub:chapterZone().dungeon;
const keyList=()=>[...(pane.hidden?cover:pane).querySelectorAll('[data-action]:not(:disabled)')];
function keyAt(idx){
 const list=keyList();if(!list.length)return;
 list.forEach(el=>el.classList.remove('key'));focus=(idx+list.length)%list.length;
 const el=list[focus];el.classList.add('key');
 if(el.closest?.('.gearList'))el.dispatchEvent(new Event('gear-focus',{bubbles:true}));
 el.scrollIntoView({block:'nearest',inline:'nearest'})
}
function command(text,fn,cls='btn',extra=''){
 const id=actions.push(fn)-1;return '<button type="button" class="'+cls+'" data-action="'+id+'" '+(fn?'':'disabled')+' '+extra+'>'+text+'</button>'
}
const button=(t,fn,cls='')=>command(t,fn,'btn '+cls),box=(t,fn,cls='')=>command(t,fn,'box '+cls),tiny=(t,fn,cls='')=>command(t,fn,'tiny '+cls);
function activate(el){const fn=actions[Number(el.dataset.action)];if(fn&&!el.disabled){wake();sound('confirm');fn()}}
for(const root of [pane,cover])root.addEventListener('click',e=>{const el=e.target.closest('[data-action]');if(el)activate(el)});
function clearInput(){held=[];route=[];walkTo=null;moving=null;steps=0}
function startPane(back){
 clearInput();actions=[];focus=-1;backs=back;cover.inert=true;walk.inert=true;pane.className='';pane.hidden=false;
 $('sys').hidden=true
}
function panel(tag,title,body,foot='',kind=''){
 pane.innerHTML='<div class="panel '+kind+'"><div class="split"><div><div class="sub">'+tag+'</div><h2>'+title+'</h2></div>'+(backs?tiny('‹ Back',backs):'')+'</div><div class="scroll">'+body+'</div>'+(foot?'<div>'+foot+'</div>':'')+'</div>'
 if(pane.querySelector&&body.includes('data-figure'))Wardrobe.mount(pane)
}
function localSpeaker(name){
 if(!name||!s)return '';
 if(s.room!==undefined){
  const p=level.objects.find(o=>o.type==='host'&&o.name===name);
  if(p)return '<span aria-hidden="true" class="local" style="'+Atlas.villageArt(s.chapter,0,p.sprite)+'"></span>'
 }
 const c=chapter(),slot=[c.npc.name,'','',...c.quests.map(q=>q.npc)].indexOf(name);
 return slot<0?'':'<span aria-hidden="true" class="local" style="'+Atlas.villageArt(s.chapter,slot)+'"></span>'
}
function say(lines,next,idx=0){
 if(idx>=lines.length){next();return}
 const {speaker,text}=lines[idx],i=H.findIndex(h=>h.name===speaker),advance=()=>say(lines,next,idx+1);
 startPane(advance);pane.className='story';
 pane.innerHTML=command((i<0?localSpeaker(speaker):portrait(i))+'<span class="copy">'+(speaker?'<span class="who" style="display:block">'+speaker+(i>=0&&!s.party.includes(i)?' · Twin lamp':'')+'</span>':'')+text+'</span><span class="advance">'+(idx+1)+' / '+lines.length+' &nbsp; ◆</span>',advance,'talk');
}
function question(tag,title,desc,yes,action,back){
 startPane(back);panel(tag,title,'<p>'+desc+'</p>','<div class="choices">'+button(yes,action,'go')+button('Cancel',back)+'</div>','slim')
}
function title(){
 s=null;town=null;screen='title';inBattle=false;cover.inert=false;cover.className='';actions=[];focus=-1;backs=null;pane.hidden=true;$('duel').hidden=walk.hidden=true;cover.hidden=$('sys').hidden=false;clearInput();
 const prev=read(0),dust=Array.from({length:40},(_,i)=>'<i style="left:'+((i*73)%100)+'%;top:'+((i*47)%100)+'%;animation-delay:-'+i*.68+'s;animation-duration:'+(5+i%8)+'s"></i>').join('');
 if(prev?.choices?.[8]===1||prev?.choices?.[8]===0)cover.className='morning';
 cover.innerHTML='<div class="lights" aria-hidden="true"><i></i><span></span><b></b></div><div class="dust">'+dust+'</div><a id="home" href="/#arcade">‹ &nbsp;Arcade</a><div class="splash"><div class="crest"><img src="lamp.svg" alt=""></div><h1><span>The Last</span>Lamplighters</h1><div class="rule">✦</div><div class="titleActions">'+
 (prev?button('Continue · Lv. '+Number(prev.level),()=>loadSave(prev),'go'):'')+
 button('New journey',()=>prev?question('New journey','Begin again?','A new journey will replace the autosave when you set out. Your manual saves will remain.','Choose party',draft,title):draft(),prev?'':'go')+
 button('Load journey',()=>slots(false),'flat')+'</div></div><div class="splashBase"><span>↑ ↓ &nbsp; Select &nbsp;&nbsp; Enter &nbsp; Confirm</span>'+command('Practice battle',gallery,'')+command('How to play',()=>help(title),'')+'</div>';
 music('lamp')
}
const difficulties=['Story','Classic','Perilous'];
// An isolated exhibition. Never let practice touch a journey or its saves.
function regalia(i,rank){
 return '<span class="regalia" aria-hidden="true" style="'+(Art.costume?.(i,rank)||Art.sprite('hero',i,rank))+'"></span>'
}
function model(i,inn){
 if(inn)return figure(i,s.heroes[i],V.advanced(s));
 return '<span class="walker" aria-hidden="true" style="background-position:'+(i*20)+'% 0"></span>'
}
function gains(j){
 return V.growth[j].map((x,i)=>['HP +','MP +','ATK +','MAG +','Damage taken −'][i]+x+'%').join(' · ')
}
function jobCard(i,j,k,preview){
 const art=V.arts[j];
 const inner=regalia(i,j)+'<span class="dawnText"><span class="note">'+H[i].name+' · '+J[j].name+'</span><strong>'+V.titles[j]+'</strong><b>'+art.name+'</b><span class="note">'+art.desc+'</span></span>';
 const attrs='style="--hue:'+V.marks[j]+';--delay:'+k*.105+'s"';
 return preview?command(inner,()=>practice(6,j),'box dawnCard',attrs):'<div class="box dawnCard" '+attrs+'>'+inner+'</div>'
}
function jobPreview(){
 startPane(gallery);
 panel('Guild practice · Sixth dawn','Advanced jobs',
  '<div class="stack"><p>Choose a job to try its new art in battle. Open Magic for the first move. Your saved party stays as it is.</p><div class="cols">'+J.map((_,j)=>jobCard([1,0,3,5,2,4][j],j,j,true)).join('')+'</div></div>',
  '<span class="note">Restore six towns to earn these jobs on your journey.</span>','wide dawnPanel');
 keyAt(1)
}
function unveil(next){
 if(!V.advanced(s)||s.done.mantles)return next();
 startPane(null);sound('heal');
 const order=[...s.party,...s.heroes.map((_,i)=>i).filter(i=>!s.party.includes(i))];
 panel('Six dawns · Job advancement','The lamps remember you',
  '<div class="stack"><p>In the sixth light, the thread in your travelling clothes turns to gold. Even the coats folded away at the inn begin to shine.</p><div class="cols">'+order.map((i,k)=>jobCard(i,V.rank(s,i),k,false)).join('')+'</div></div>',
  '<div class="split"><span class="note">All six companions gained stronger stats and a new art in Magic.</span>'+button('Carry the light',()=>{s.done.mantles=1;next()},'go')+'</div>','wide dawnPanel')
}
function gallery(){
 startPane(title);
 const arenas=C.map((ch,c)=>command('<span class="artwork" style="'+scenery(c)+'"></span><span class="arenaName"><i>'+['I','II','III','IV','V','VI','VII','VIII','IX'][c]+'</i>'+ch.dungeon+'</span>',()=>practice(c),'arena')).join('');
 panel('Lamplighters’ Guild','Practice battle','<div class="arenaGrid">'+arenas+'</div>','<div class="split galleryBase"><p class="note">Practice leaves your saves untouched.</p><div class="row">'+tiny('Advanced jobs',jobPreview)+button('Try equipment',()=>tryGear(),'go')+'</div></div>','gallery');
 keyAt(1)
}
// A detached party for trying the same weapons and armor seen on the road.
// Inventory, quest and save checks still apply to every real journey.
function figure(id,h,advanced){
 return '<canvas class="fitting" data-figure data-id="'+id+'" data-job="'+h.job+'" data-weapon="'+h.weapon+'" data-armor="'+h.armor+'" data-promoted="'+Number(advanced)+'" width="480" height="444" aria-hidden="true"></canvas>'
}
function badge(id,h,k,n){
 return '<canvas aria-hidden="true" class="gearArt'+(n===-1?' heir':'')+'" data-piece="'+k+'" data-id="'+id+'" data-job="'+h.job+'" data-n="'+n+'" width="120" height="120"></canvas>'
}
function tryGear(id=0,weapon=-1,armor=-1,advanced=true){
 const recall=pane.querySelector?.('.showroom')?focus:-1,load=[1,0,4,2,5,3];
 const demo=V.create([id,...[0,1,3,5].filter(i=>i!==id).slice(0,3)],load,1),hero=demo.heroes[id];
 if(advanced)demo.choices.fill(0,0,6);
 Object.assign(hero,{weapon,armor});
 const choose=(k,n)=>tryGear(id,k==='weapon'?n:weapon,k==='armor'?n:armor,advanced);
 startPane(gallery);
 const heroes='<div class="samples">'+H.map(({name},i)=>command('<span class="portrait sm" style="'+Art.sprite('hero',i,V.rank(demo,i))+'"></span><strong>'+name+'</strong>',()=>tryGear(i,weapon,armor,advanced),'box sample'+(i===id?' active':''),'aria-pressed="'+(i===id)+'"')).join('')+'</div>';
 const bank=k=>{
  const label=k==='weapon'?'Weapon':'Armor';
  const options=[0,-2,1,2,3,4,5,6,7,8,-1].map(n=>{
   const name=V.gear(demo,id,k,n),selected=hero[k]===n;
   return command(badge(id,hero,k,n)+(n===-1?'<span>Relic</span>':''),()=>choose(k,n),'box tile'+(selected?' active':'')+(n===-1?' heirloom':''),'aria-label="'+name+'" title="'+name+'" aria-pressed="'+selected+'"')
  });
  return '<div class="gearBank"><div class="split"><span class="sub">'+label+'</span><b>'+V.gear(demo,id,k)+'</b></div><div class="trays">'+options.join('')+'</div></div>'
 };
 const scene='<div class="mannequin" style="'+backdrop(0)+'">'+figure(id,hero,advanced)+'<div class="split"><h3>'+H[id].name+'</h3><span class="tag">'+V.calling(demo,hero.job)+'</span></div></div>';
 const forms='<div class="changeJob"><span class="tag">Class</span>'+[J[hero.job].name,V.titles[hero.job]].map((name,i)=>command(name,()=>tryGear(id,weapon,armor,!!i),'tiny'+(!!i===advanced?' pick':''),'aria-pressed="'+(!!i===advanced)+'"')).join('')+'</div>';
 const spar=count=>()=>exhibit(demo,count===1?[0]:[0,1,2],()=>tryGear(id,weapon,armor,advanced));
 panel('Guild practice','Try equipment',heroes+'<div class="exhibit">'+scene+'<div class="rack">'+forms+bank('weapon')+bank('armor')+'</div></div>',
  '<div class="split tryFoot"><span class="note">Practice leaves your journey untouched.</span><div class="row">'+button('Fight three',spar(3))+button('Fight one',spar(1),'go')+'</div></div>','showroom');
 if(recall>=0)keyAt(recall)
}
function practice(c=0,job){
 const load=[1,0,4,2,5,3],lead=job===undefined?0:load.indexOf(job);
 const demo=V.create([lead,...[0,1,3,5].filter(i=>i!==lead).slice(0,3)],load,1);
 if(c>=6)demo.choices.fill(0,0,6);
 demo.chapter=c;
 exhibit(demo,[3*c+1,3*c+2,3*c],job!==undefined?jobPreview:null)
}
function exhibit(demo,pack,back){
 demo.level=38;demo.zone='main';demo.light=100;V.recover(demo);
 clearInput();s=null;cover.hidden=walk.hidden=pane.hidden=$('sys').hidden=true;
 screen='battle';inBattle=true;$('duel').hidden=false;music('fight');
 // The practice encounter has extra HP so the whole party can act.
 Duel.begin(demo,{type:'enemy',pack},{practice:true,exhibition:demo.chapter>0,sound,onVictory:()=>music('victory'),onEnd:b=>{
  if(/^#(?:practice(?:-[1-9])?|arenas|callings|armory)$/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);
  inBattle=false;$('duel').hidden=true;title();
  if(back)return back();
  if(b.result==='lost'){
   startPane(title);panel('Lamplighters’ Guild','Practice complete','<p>Return to your journey at any time. Practice leaves your saved party and supplies untouched.</p>','<div class="choices">'+button('Again',()=>practice(demo.chapter),'go')+button('Title screen',title)+'</div>','slim')
  }
 }});
}
function draft(){
 jobs=[1,0,4,2,5,3];team=[0,1,3,5];mode=1;roster(false)
}
function roster(inn=false){
 const teamList=inn?s.party:team,back=inn?innMenu:title,refresh=()=>roster(inn);
 startPane(back);
 let body='<div class="stack"><p class="faint">Choose a hero to change their class or swap them into the party.</p><div class="grid party">'+
 H.map((h,i)=>{
  const n=teamList.indexOf(i),j=J[inn?s.heroes[i].job:jobs[i]];
  return box(model(i,inn)+'<span><strong>'+h.name+'</strong><span class="'+(n>=0?'tag':'note')+'">'+(n>=0?(inn?V.calling(s,s.heroes[i].job):j.name):'Reserve')+'</span></span>'+(n>=0?'<span class="ord">0'+(n+1)+'</span>':''),()=>recruit(i,inn),n>=0?'heroCard active':'heroCard')
 }).join('')+'</div>';
 if(!inn)body+='<div class="choices"><span class="sub">Difficulty</span>'+difficulties.map((d,i)=>tiny(d,()=>{mode=i;refresh()},mode===i?'pick':'')).join('')+'</div><p class="note">'+['Gentler fights and more recovery. Take your time exploring.','Balanced encounters. Watch enemy intentions and strike weaknesses.','Fiercer foes and longer battles. Bring healing magic.'][mode]+'</p>';
 const go=()=>{if(inn){V.recover(s);persist();leave();toast('Party ready. Everyone is rested.')}else{const n=V.create([...team],[...jobs],mode);s=n;cover.hidden=true;enter(0,'hub',0,{intro:true})}};
 panel(inn?'Inn · Change freely':'Lamplighters’ Guild · Party of four','Choose your companions',body+'</div>','<div class="split"><div class="note">'+teamList.map(i=>H[i].name).join(' · ')+'</div>'+button(inn?'Set out':'Begin journey',go,'go')+'</div>')
}
function recruit(i,inn,slot){
 const back=()=>roster(inn),list=inn?s.party:team,j=inn?s.heroes[i].job:jobs[i];
 startPane(back);slot=slot??list.indexOf(i);
 const head='<div class="box row">'+portrait(i,'lg')+'<div><span class="sub">'+H[i].title+'</span><p>'+H[i].bio+'</p><div class="tag">'+V.gifts[i]+'</div></div></div>';
 const take=n=>{list[slot]=i;if(inn){s.heroes[i].job=n;V.recover(s);persist()}else jobs[i]=n;back()};
 const body=slot<0?list.map((p,k)=>box(portrait(p,'sm')+'<strong>'+H[p].name+'</strong>',()=>recruit(i,inn,k),'heroCard')).join(''):J.map((job,n)=>box('<b>'+(inn?V.calling(s,n):job.name)+'</b><span class="note">'+job.role+'</span><span class="tag">'+V.learned(inn?s:null,n)[0].name+'</span>',()=>take(n),n===j?'active':'')).join('');
 panel(H[i].name,slot<0?'Who will stay behind?':'Choose a class','<div class="stack">'+head+'<div class="grid">'+body+'</div></div>','<div class="note">Everyone earns experience together. Visit an inn to change classes.</div>')
}
function persist(k=0){
 if(!s||inBattle)return false;
 s.saved=Date.now();const ok=write(k,s);if(k===0&&safe&&!ok)toast('Storage unavailable. Export a save from the menu.');safe=ok;nextSave=clock()+6500;return ok
}
function checkSave(n){
 const ids=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max,arr=(a,len,fn)=>Array.isArray(a)&&a.length===len&&a.every(fn);
 const flags=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>/^[a-zA-Z0-9_]+$/.test(k)&&typeof v[k]==='number');
 if(!n||n.version!==1||!ids(n.chapter,0,8)||!['hub',...zones].includes(n.zone)||!ids(n.floor,0,Atlas.floors(n.zone)-1)||
 !arr(n.party,4,i=>ids(i,0,5))||new Set(n.party).size!==4||!arr(n.items,6,v=>ids(v,0,1e6))||
 !arr(n.heroes,6,h=>h&&ids(h.job,0,5)&&ids(h.hp,0,9999)&&ids(h.mp,0,9999)&&ids(h.weapon,-2,8)&&ids(h.armor,-2,8)&&ids(h.charm,-1,28))||
 !arr(n.choices,9,v=>v===0||v===1||v===null)||!arr(n.side,27,v=>v===0||v===1||v===null)||!arr(n.quests,27,v=>ids(v,0,2))||
 !flags(n.done)||!flags(n.seen)||!flags(n.bestiary)||!ids(n.level,1,60)||!ids(n.mode,0,2)||!ids(n.x,0,128)||!ids(n.y,0,128)||
 !['time','light','coins','kills','xp'].every(k=>Number.isFinite(n[k])&&n[k]>=0&&n[k]<1e12)||!Array.isArray(n.leaves)||!n.leaves.every(v=>Array.isArray(v)&&v.length===3&&ids(v[0],0,8)&&zones.includes(v[1])&&ids(v[2],0,Atlas.floors(v[1])-1)))return false;
 if(n.roam!==undefined&&(!n.roam||!ids(n.roam.pace,0,2)||!ids(n.roam.left,1,105)||typeof n.roam.last!=='string'||!/^(?:[0-9]{1,2}(?:-[0-9]{1,2}){0,2})?$/.test(n.roam.last)))return false;
 if(n.quests.some((x,i)=>(x===2)!==(n.side[i]!==null)))return false;
 const heldCharms=new Set();
 for(const [id,h] of n.heroes.entries()){
  if(h.forged!==undefined&&(!h.forged||!['weapon','armor'].every(k=>{
   const tiers=h.forged[k];
   return Array.isArray(tiers)&&tiers.length<=8&&tiers.every(t=>ids(t,1,8))&&new Set(tiers).size===tiers.length
  })))return false;
  for(const k of ['weapon','armor','charm'])if(!V.owned(n,id,k).includes(h[k]))return false;
  if(h.charm>=0){if(heldCharms.has(h.charm))return false;heldCharms.add(h.charm)}
 }
 if(n.room!==undefined){
  if(n.zone!=='hub'||!ids(n.room,0,3)||!Atlas.build(n.chapter,'hub').houses.some(h=>h.kind===n.room))return false;
  const l=Hearth.build(n.chapter,n.room);
  return l.walk(n.x,n.y)&&!l.objects.some(o=>(o.type!=='host'||o.n===2)&&!dist(o,n))
 }
 return Atlas.build(n.chapter,n.zone,n.floor).walk(n.x,n.y)
}
function loadSave(n){
 if(!checkSave(n)){toast('That save could not be read. Try a different slot.');return}
 s=n;cover.hidden=true;V.recover(s,false);
 if(s.afterQuest===1){delete s.afterQuest;enter(s.chapter,'hub',0);if(V.advanced(s)&&!s.done.mantles)return unveil(leave);if(s.chapter===8&&s.choices[8]!==null)toast('Journey restored. Read the ending in your journal.');else toast('Journey restored in town.');return}
 enter(s.chapter,s.zone,s.floor,{resume:true});
 if(V.advanced(s)&&!s.done.mantles)return unveil(leave);
 toast('Journey restored.')
}
function download(){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));a.download='Lamplighters-Lv'+s.level+'-'+chapter().hub+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
}
$('import').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{if(file.size>500000)throw Error();const n=JSON.parse(await file.text());if(!checkSave(n))throw Error();
 question('Imported save',C[n.chapter].hub+' · Lv. '+n.level,'Load this journey and replace the current autosave?', 'Load',()=>loadSave(n),()=>slots(!!s))
 }catch{toast('Choose a valid Lamplighters JSON save.')}
};
function slots(playing,loading=!playing){
 const back=playing?menu:title;startPane(back);
 let rows='';
 for(let k=0;k<4;k++){
  const n=read(k),tag=k?'Slot '+k:'Autosave',desc=n&&checkSave(n)?C[n.chapter].hub+' · Lv. '+n.level+' · '+elapsed(n.time)+' &nbsp; '+new Date(Number(n.saved)).toLocaleDateString():'Empty';
  const save=()=>{if(persist(k))toast('Journey saved.');else toast('Could not save here. Try Export.');slots(playing,loading)};
  const select=loading?n?()=>question(tag,'Continue from '+C[n.chapter]?.hub+'?','Your autosave will update to this point.','Load journey',()=>loadSave(n),()=>slots(playing,loading)):null:k?n?()=>question(tag,'Replace this save?',desc,'Save',save,()=>slots(playing,loading)):save:null;
  if(k||loading)rows+=box('<span class="sub">'+tag+'</span><span>'+desc+'</span>',select)
 }
 panel('On this device',loading?'Load journey':'Save journey','<div class="stack">'+rows+'<div class="note">Automatic saves stay in this browser. Export a file to keep a backup or move to another device.</div></div>','<div class="choices">'+(playing?button(loading?'Save slots':'Load slots',()=>slots(true,!loading)) + button('Export',download):'')+button('Import',()=>$('import').click())+'</div>','slim')
}

function leave(){
 clearInput();walk.inert=false;backs=null;focus=-1;pane.hidden=true;screen='field';$('duel').hidden=cover.hidden=$('sys').hidden=true;walk.hidden=false;inBattle=false;mapMode=false;
 $('world').style.objectFit='cover';music(s.zone==='hub'?'lamp':'cave');sync();persist()
}
function enter(c,z,f,opt={}){
 if(!opt.resume)delete s.room;
 ignition=null;s.chapter=c;s.zone=z;s.floor=f;V.prepareRoad(s,!opt.resume);
 level=s.room===undefined?Atlas.build(c,z,f):Hearth.build(c,s.room);dir='down';followers=[];offMap=null;
 if(!opt.resume){
  let p=level.start;
  if(opt.backward){const end=level.end;p=adjacent(end)}
  s.x=p.x;s.y=p.y;
  if(z==='hub')followers=[1,2,3].map(k=>({x:p.x-k,y:p.y,dir:'down'}))
 }
 town=z==='hub'?villageLife():null;
 if(z==='hub')for(const h of level.houses||[{kind:s.room}])Hearth.load(h.kind);
 const routeId=c+'_'+z+'_'+f,first=!s.seen[routeId];
 const lines=z==='hub'?chapter().entry:chapterZone().floors[f];
 if(z!=='hub')s.seen['reach_'+c+'_'+z]=Math.max(s.seen['reach_'+c+'_'+z]||0,f);
 s.seen[routeId]=1;
 if(z==='hub'&&s.choices[c]!==null)s.done[c+'_hub_0_entry_0']=1;
 leave();
 if(opt.intro)say([...Book.intro,...lines],()=>briefing());
 else if(first)say(lines,leave)
}
function briefing(){
 startPane(null);
 panel('I · Brindle','The first delivery','<div class="stack">'+vista(0)+'<p>'+C[0].goal+'</p><p class="note">Tap a place to walk there, or use the arrows and Enter. The gold gate is north of town. Question marks lead to side quests. Tap doors to go inside and search for glints.</p></div>',button('Explore Brindle',leave,'go'),'slim')
}
function present(o){return !s.done[o.id]||!['boss','lore','chest'].includes(o.type)}
function objectAt(x,y){return level.objects.find(o=>o.x===x&&o.y===y&&present(o))}
function adjacent(o){
 for(const [dx,dy] of Object.values(dirs))if(level.walk(o.x+dx,o.y+dy)&&!objectAt(o.x+dx,o.y+dy))return {x:o.x+dx,y:o.y+dy};
 return level.start
}
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
// Villagers reserve their next tile, then cross into it. All movement state
// stays on the current town map. Keep its randomness out of encounter rolls.
function villageLife(){
 let seed=(level.seed^Math.floor(clock()*1000))>>>0;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const locals=level.objects.filter(o=>(o.type==='npc'||o.type==='host')&&o.n!==2).map((o,i)=>({
  o,home:{x:o.x,y:o.y},wait:.34+.39*i+random()*.7,left:0,pace:.41+.15*random()
 }));
 const choices=Object.entries(dirs),key=p=>p.y*level.w+p.x,edges=[];
 for(let y=0;y<level.h;y++)for(let x=0;x<level.w;x++)if(level.walk(x,y)){
  const k=key({x,y});edges[k]=[];
  for(const [dx,dy] of Object.values(dirs))if(level.walk(x+dx,y+dy))edges[k].push(k+dy*level.w+dx)
 }
 // Preserve access to every open tile, including alleys around bridges.
 const openCount=edges.filter(Boolean).length-level.objects.length;
 function connected(o,p){
  const seen=new Uint8Array(level.w*level.h),q=[key(level.start)];
  for(const b of level.objects)seen[key(b===o?p:b)]=1;
  seen[q[0]]=1;
  for(const n of q)for(const k of edges[n])if(!seen[k]){seen[k]=1;q.push(k)}
  return q.length===openCount
 }
 function crossing(x,y){
  return locals.some(({o})=>o.stride?.from.x===x&&o.stride.from.y===y)
 }
 function choose(a,resuming=false){
  const {o,home}=a,options=[];
  for(const [d,[dx,dy]] of choices){
   const p={x:o.x+dx,y:o.y+dy},radius=dist(home,p);
   if(!level.walk(p.x,p.y)||level.get(p.x,p.y)==='='||!dist(p,level.start))continue;
   if(o.n===1?(p.y!==home.y||radius>1):radius>(level.indoor?2:3))continue;
   if(level.objects.some(b=>b!==o&&(dist(p,b)<=1||(b.stride&&dist(p,b.stride.from)<=1))))continue;
   if(!resuming&&(dist(p,s)<=1||moving&&dist(p,moving)<=1||followers.some(f=>!dist(p,f))||route.some(r=>!dist(p,r))))continue;
   const score=random()+(o.facing===d&&a.left ? .36:0)+(radius<dist(home,o) ? .14:0);
   options.push({p,d,score})
  }
  return options.sort((a,b)=>b.score-a.score).find(({p})=>connected(o,p))
 }
 // A save can place the player on a temporarily vacant doorstep.
 for(const a of locals)if(!dist(a.o,s)){
  const spot=choose(a,true);if(spot)Object.assign(a.o,spot.p)
 }
 function face(o){
  if(o.n!==2&&dist(o,s)===1)o.facing=choices.find(([, [dx,dy]])=>o.x+dx===s.x&&o.y+dy===s.y)[0]
 }
 function advance(dt){
  for(const a of locals){
   const {o}=a,b=o.stride;
   if(b){
    b.u=Math.min(1,b.u+dt/a.pace);
    const u=b.u-.048*Math.sin(2*Math.PI*b.u);
    b.x=b.from.x+(o.x-b.from.x)*u;b.y=b.from.y+(o.y-b.from.y)*u;
    if(b.u<1)continue;
    delete o.stride;
    if(--a.left<=0){
     a.wait=1.3+2.3*random()+(o.n===1?1.2:0);
     a.settle=a.wait-.29
    }
   }
   if(walkTo===o||dist(s,o)<=1||(moving&&dist(moving,o)<=1)){
    face(o);a.left=0;a.wait=Math.max(.7,a.wait);continue
   }
   if((a.wait-=dt)>0){
    if(a.wait<=a.settle)o.facing='down';
    continue
   }
   const next=choose(a);
   if(!next){a.wait=.6+random();a.left=0;o.facing='down';continue}
   if(a.left<=0)a.left=o.n===1?1:1+Math.floor(random()*3);
   const {x,y}=o;
   o.stride={from:{x,y},x,y,dir:next.d,u:0};o.facing=next.d;
   Object.assign(o,next.p)
  }
 }
 function hit(x,y){
  return level.objects.filter(o=>o.type==='host'||o.type==='npc').find(o=>{
   const p=o.stride||o,feet=p.y*24+20;
   return Math.abs(x-p.x*24-12)<=10&&y<=feet&&y>=feet-31
  })
 }
 return {advance,crossing,hit,face}
}
function near(){
 if(moving||!s)return null;
 const [x,y]=dirs[dir];return objectAt(s.x+x,s.y+y)||level.objects.find(o=>dist(s,o)===1&&present(o))
}
const more=()=>level.objects.filter(o=>o.type==='switch'&&!s.done[o.id]);
function nameOf(o){
 const c=chapter(),n=o.n;
 const status=()=>['? ','','! ','✓ ','✓ '][neighborState(s.chapter)]||'';
 if(o.type==='door')return (n===Hearth.ownerRoom(s.chapter)?status():'')+Hearth.roomName(s.chapter,n);
 if(o.type==='host')return (n===0?status():'')+o.name;
 if(o.type==='exit')return 'Outside';
 if(o.type==='search')return (s.done[o.id]?'Check ':'Search ')+o.name;
 if(o.type==='entry')return n?c.quests[n-1].dungeon:c.dungeon;
 if(o.type==='npc')return n>2?(s.quests[s.chapter*3+n-3]===2?'✓ ':s.quests[s.chapter*3+n-3]?'! ':'? ')+c.quests[n-3].npc:[c.npc.name,'Inn','Shop'][n];
 return ({lore:'Read page',back:s.floor?'Previous floor':'Return to town',switch:s.done[o.id]?'Lit lantern':'Light lantern',travel:'Travel',boss:s.zone==='main'?c.boss:'Guardian',next:'Next floor',chest:'Open chest'})[o.type]
}
function sync(){
 const hub=s.zone==='hub',next=more(),lit=s.choices.filter(v=>v!==null).length;
 const here=siteName()+(hub?'':' · '+(s.floor+1)+'/'+Atlas.floors(s.zone));
 $('hud').innerHTML='<div class="frame row"><span><strong>'+here+'</strong><span style="display:block" class="tag">Lv. '+s.level+' &nbsp; · &nbsp; '+(hub?lit+'/9 dawns':next.length?next.length+' unlit':'Way open')+'</span></span></div>'+(hub?'<div class="frame rank"><img src="lamp.svg" alt="">'+s.coins+' g</div>':'');
 $('hud').style.visibility=mapMode?'hidden':'';
 const closest=near();objectFocus=closest?.id;
 const cleared=level.objects.some(o=>o.type==='boss'&&s.done[o.id]);
 const goal=level.indoor?'Walk to a glint or a person':hub?(s.choices[s.chapter]===null?'North · '+chapter().dungeon:s.chapter<8?'Travel to '+C[s.chapter+1].hub:'The sun has risen'):cleared?'Guardian defeated · Return to town':(next.length?'Light the golden lanterns':s.floor+1===Atlas.floors(s.zone)?'Seek the guardian':'Find the green stairs');
 const task=mapMode?(hub?'Tap a marker to walk':'Gold lanterns · Green stairs · Red guardian'):closest?'◆ '+nameOf(closest):goal;
 $('foot').innerHTML='<button id="aim" class="frame">'+task+'</button><div class="row"><button class="tiny" id="atlasBtn"><span class="hint">M</span>'+(mapMode?'Close':'Map')+'</button><button class="tiny" id="menuBtn"><span class="hint">Esc</span>Menu</button><button class="tiny" id="actBtn"><span class="hint">↵</span>Act</button></div>';
 $('aim').onclick=mapMode?toggleMap:closest?perform:cleared?()=>enter(s.chapter,'hub',0):routes;$('atlasBtn').onclick=toggleMap;$('menuBtn').onclick=menu;$('actBtn').onclick=perform;
 $('mapBtn').textContent=mapMode?'Close':'Map';$('labels').innerHTML='';
 if(hub&&!mapMode)for(const o of level.objects){
  if(o.type==='search')continue;
  const el=document.createElement('button');el.textContent=nameOf(o);el.className=/^[?!✓]/.test(el.textContent)?'quest':['door','entry','travel','exit'].includes(o.type)?'gold':'';
  el.dataset.obj=o.id;el.onclick=()=>target(o);$('labels').append(el)
 }
 viewCache=null
}
function toggleMap(){
 clearInput();mapMode=!mapMode;$('world').style.objectFit=mapMode?'contain':'cover';sync()
}
function draw(now){
 const prog=moving?clamp((now-moving.at)/moving.duration,0,1):0;
 const animate=pos=>({x:pos.x,y:pos.y,dir:pos.dir||dir});
 const all=[animate(s),...followers.map(animate)];
 if(moving){
  const ahead=[moving,...all.map(p=>({...p}))];
  for(let i=0;i<all.length;i++){
   const p=all[i],q=ahead[i],posX=p.x,posY=p.y;p.x+=(q.x-p.x)*prog;p.y+=(q.y-p.y)*prog;p.dir=q.x!==posX? (q.x>posX?'right':'left'):q.y!==posY?(q.y>posY?'down':'up'):q.dir
  }
 }
 const rect=$('world').getBoundingClientRect(),scale=(mapMode?Math.min:Math.max)(rect.width/512,rect.height/288);
 const width=clamp(rect.width/scale,64,512),height=clamp(rect.height/scale,64,288);
 const age=ignition?(now-ignition.start)/1000:0;
 if(age>2.5)ignition=null;
 const view={...all[0],party:s.party,gear:s.heroes,ranks:s.heroes.map((_,i)=>V.rank(s,i)),time:now/1000,steps:steps+prog,moving:!!moving,trail:all.slice(1),done:s.done,lit:s.choices[s.chapter]!==null,focus:objectFocus,map:mapMode?'full':s.zone!=='hub',width,height,ignition:ignition&&{id:ignition.id,age:Math.max(0,age)}};
 camera=Atlas.draw(ctx,level,view);viewCache={view,rect,scale};
 if(s.zone==='hub'&&!mapMode)for(const el of $('labels').children){
  const o=level.objects.find(a=>a.id===el.dataset.obj);
  const at=o.stride||o;
  const x=(at.x*24+12-camera.x-256)*scale+rect.width/2,y=(at.y*24-(o.type==='npc'||o.type==='host'?17:o.type==='door'?24:o.type==='exit'?5:14)-camera.y-144)*scale+rect.height/2;
  // Put the label under a villager when the leader is directly behind them.
  const under=(o.type==='npc'||o.type==='host')&&Math.abs(at.x-view.x)<.8&&at.y-view.y>.34&&at.y-view.y<1.85;
  const top=under?y+50*scale:y;
  el.style.left=x+'px';el.style.top=top+'px';el.hidden=x<0||x>rect.width||top<10||top>rect.height
 }
}
function target(o,to=o){
 if(mapMode)toggleMap();
 // Finish the stride already in progress when a tap redirects us.
 // Plan from the landing square so distance and encounter rolls stay aligned.
 held=[];route=[];walkTo=null;
 const {x,y}=moving||s;
 const key=(x,y)=>x+level.w*y,prev=new Map(),start=key(x,y),queue=[{x,y}];
 prev.set(start,null);let found=null;
 for(const p of queue){
  if(o?dist(p,o)===1:dist(p,to)===0){found=p;break}
  for(const [d,[dx,dy]] of Object.entries(dirs)){
   const x=p.x+dx,y=p.y+dy,k=key(x,y);
   if(!level.walk(x,y)||prev.has(k)||objectAt(x,y))continue;
   prev.set(k,p);queue.push({x,y,dir:d})
  }
 }
 if(!found){toast('Try a clear path.');return}
 let p=found;while(p.dir){route.push(p);p=prev.get(key(p.x,p.y))}route.reverse();walkTo=o||null;
 if(!moving&&!route.length&&o){walkTo=null;interact(o)}
}
$('world').onclick=e=>{
 if(!viewCache||!pane.hidden||inBattle)return;
 const {view,rect,scale}=viewCache;
 const x=(e.clientX-rect.left-rect.width/2)/scale+256,y=(e.clientY-rect.top-rect.height/2)/scale+144;
 if(!mapMode&&s.zone!=='hub'){
  const r=Atlas.chart(level,view);if(x>=r.x-4&&x<=r.x+r.width+4&&y<r.y+r.height+4)return toggleMap()
 }
 const p=Atlas.pick(level,view,x,y);
 if(p.x<0)return;
 const nearby=level.objects.filter(present).sort((a,b)=>dist(p,a)-dist(p,b));
 let o=(!mapMode&&town?.hit(x+camera.x,y+camera.y))||(!mapMode&&level.indoor&&Hearth.hit(level,x+camera.x,y+camera.y))||objectAt(p.x,p.y);
 if(!o&&!mapMode&&!level.indoor&&s.zone==='hub')o=level.objects.find(d=>d.type==='door'&&Math.abs(p.x-d.x)<=2&&p.y<=d.y&&p.y>=d.y-3);
 if(!o&&mapMode&&nearby[0]&&dist(p,nearby[0])<2)o=nearby[0];
 if(!o&&!mapMode&&!level.indoor)o=objectAt(p.x,p.y+1);
 if(!o&&!level.walk(p.x,p.y)){
  if(nearby[0]&&dist(p,nearby[0])<=2)o=nearby[0];else return
 }
 target(o,p)
};
function move(now){
 if(mapMode)return;
 let carry=0;
 if(moving){
  if(now-moving.at<moving.duration)return;
  carry=Math.min(32,now-moving.at-moving.duration);
  followers.unshift({x:s.x,y:s.y,dir});followers.length=Math.min(3,followers.length);
  s.x=moving.x;s.y=moving.y;moving=null;steps++;
  if(near()?.id!==objectFocus)sync();
  const ambush=V.roadStep(s,dist(s,level.end)<=2||dist(s,level.start)<=1);
  if(ambush){fight(ambush,{route,walkTo});return}
 }
 if(!route.length&&walkTo){
  if(walkTo.stride)return;
  const a=walkTo;walkTo=null;if(dist(s,a)===1&&present(a))interact(a);return
 }
 const automatic=route.length>0,d=automatic?route[0].dir:held.at(-1);if(!d)return;
 const [dx,dy]=dirs[d],x=s.x+dx,y=s.y+dy;dir=d;
 if(!level.walk(x,y)){route=[];return}
 if(town?.crossing(x,y))return;
 const o=objectAt(x,y);
 if(o){
  if(!automatic&&(o.type==='door'||o.type==='exit'))return interact(o);
  if(objectFocus!==o.id)sync();return
 }
 if(automatic)route.shift();moving={x,y,dir,at:now-carry,duration:automatic?93:121}
}
function perform(){
 if(!pane.hidden||inBattle)return;
 if(mapMode){toggleMap();return}
 const o=near();if(o)interact(o);else routes()
}
function routes(){
 const hub=s.zone==='hub';startPane(leave);
 const opts=level.objects.filter(o=>present(o)&&(!s.done[o.id]||o.type!=='switch')).sort((a,b)=>dist(s,a)-dist(s,b));
 const detail=o=>o.type==='entry'&&o.n===0?'Main path':o.type==='entry'?'Side quest':o.type==='npc'&&o.n>2?chapter().quests[o.n-3].name:dist(s,o)+' tiles away';
 panel(siteName(),'Walk to…','<div class="cols">'+opts.map(o=>box('<b>'+nameOf(o)+'</b><span class="note">'+detail(o)+'</span>',()=>{leave();target(o)})).join('')+'</div>','<p class="note">'+(hub?'You can start side quests at their gates.':'Wild monsters may attack along the way. Win to keep walking, or run to stop here.')+'</p>')
}
function interact(o){
 if(!pane.hidden||inBattle)return;
 if(o.stride){walkTo=o;held=[];route=[];return}
 clearInput();sound('confirm');
 const n=o.n,c=s.chapter,z=s.zone,f=s.floor,q=c*3+n-3;
 const done=()=>{s.done[o.id]=1;leave()};
 switch(o.type){
  case 'door':return enterRoom(n);
  case 'exit':return stepOutside();
  case 'search':return searchRoom(o);
  case 'host':town?.face(o);return visitNeighbor(o);
  case 'npc':
   town?.face(o);
   if(n===0)return say(s.choices[c]===null?chapter().npc.before:chapter().npc.after,leave);
   if(n===1)return innMenu();if(n===2)return shop();
   return offer(q,false);
  case 'entry':return n?offer(c*3+n-1,true):descend('main');
  case 'travel':return travel();
  case 'switch':
   if(s.done[o.id])return toast('This lantern is already lit.');
   if(!n&&((z==='main'&&(f===2||f===5))||(z!=='main'&&f===1)))return puzzle(o);
   s.light=Math.min(100,s.light+12);done();ignite(o);return toast(more().length?'Lantern lit · '+more().length+' left':'All lanterns lit · The way is open.');
  case 'chest':{
   const pick=(c*3+n+f*5+z.charCodeAt(0))%9;
   let loot;
   if(pick<6){const amount=pick<2?2:1;s.items[pick]+=amount;loot=V.items[pick][0]+' × '+amount}
   else{const coins=(25+c*34)*(pick===8?2:1);s.coins+=coins;loot=coins+' gold'}
   done();sound('heal');toast('Found '+loot);break
  }
  case 'lore':{
   const a=chapterZone();s.leaves.push([c,z,f]);s.done[o.id]=1;persist();
   const pages=s.leaves.filter(v=>v[0]===c).length;
   startPane(leave);return panel('Found page · Floor '+(f+1),a.dungeon,'<div class="stack"><p>'+a.lore[f]+'</p><span class="tag">'+chapter().hub+' · '+pages+'/15 pages</span><p class="note">'+(pages===15?'A new story is waiting in your journal under Pages.':'Gather all 15 pages here to reveal a story in the margins.')+'</p></div>',button('Keep page',leave,'go'),'slim')
  }
  case 'back':
   if(f)return enter(c,z,f-1,{backward:true});
   return enter(c,'hub',0);
  case 'next':case 'boss':{
   if(more().length)return question('Sealed path','A light is missing',more().length+' lanterns remain dark on this floor.','Find a lantern',()=>{leave();target(more().sort((a,b)=>dist(s,a)-dist(s,b))[0])},leave);
   if(o.type==='next'){
    s.party.forEach(id=>restoreCamp(id));
    return enter(c,z,f+1)
   }
   return question('Guardian · Lv. '+V.levelFor(c,z,f),z==='main'?chapter().boss:'A presence stirs','The doors will seal during this battle. You can prepare before stepping through.','Step through',()=>say(chapterZone().before,()=>fight(o)),leave)
  }
 }
}
// A room is a small, safe map inside a hub. Keep its coordinates in the
// regular save and reconstruct the threshold when the party steps out.
function enterRoom(k){
 clearInput();s.room=k;
 level=Hearth.build(s.chapter,k);
 Object.assign(s,level.start);dir='up';followers=[];town=villageLife();
 leave();threshold()
}
function stepOutside(){
 const k=s.room;delete s.room;clearInput();
 level=Atlas.build(s.chapter,'hub',0);
 const door=level.objects.find(b=>b.type==='door'&&b.n===k);
 s.x=door.x;s.y=door.y+1;dir='down';followers=[];town=villageLife();
 leave();threshold()
}
function threshold(){
 if(!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  $('scene').animate?.([{opacity:.04,filter:'brightness(.6)'},{opacity:1,filter:'brightness(1)'}],{duration:310,easing:'ease-out'});
 sound('wick')
}
function visit(c,k){
 if(s.chapter!==c||s.zone!=='hub'||level.indoor)enter(c,'hub',0);
 else leave();
 target(level.objects.find(b=>b.type==='door'&&b.n===k))
}
const storyMark=c=>'knock_'+c;
const neighborState=c=>s.done[storyMark(c)]||0;
function visitNeighbor(o){
 const c=s.chapter,q=Neighbors[c],part=neighborState(c);
 const story=(text,then=leave)=>say([{speaker:o.name,text}],then);
 if(o.n===1)return innMenu();
 if(o.n===2)return shop();
 if(o.n===3)return story(q.visitor.line);
 if(part>=3)return story(q.after[part-3]);
 if(part===1)return story(Hearth.hint(c));
 const prize=Hearth.prize(c);
 if(!part)return story(q.hello,()=>{
  startPane(leave);
  panel(o.name+' · Neighborhood quest',q.title,'<div class="stack"><p>'+q.ask+'</p><span class="tag">'+prize.text+'</span></div>',
   '<div class="choices">'+button('Accept quest',()=>{s.done[storyMark(c)]=1;persist();story(Hearth.hint(c))},'go')+button('Later',leave)+'</div>','slim')
 });
 startPane(leave);
 panel(q.title,o.name,'<div class="stack"><p>'+q.question+'</p>'+q.answers.map(({label,end},j)=>button(label,()=>{
  if(neighborState(c)!==2)return;
  s.done[storyMark(c)]=3+j;s.coins+=prize.coins;s.items[prize.item]++;persist();
  story(end,()=>{leave();sound('heal');toast('Quest complete · '+prize.text,3500)})
 })).join('')+'</div>','','slim')
}
function searchRoom(o){
 const c=s.chapter,k=s.room,q=Neighbors[c],lines=[],roll=Hearth.loot(c,k);
 const found=neighborState(c)===1&&q.place===k&&q.spot===o.n;
 // Inspecting a spot before meeting its owner never spends the quest clue.
 if(found){
  s.done[storyMark(c)]=2;
  lines.push({text:q.discover},{text:'Return to '+q.name+' at home in '+chapter().hub+'.'})
 }
 const fresh=!s.done[o.id];
 if(fresh){
  s.done[o.id]=1;
  if(roll.spot===o.n){
   if(roll.coins)s.coins+=roll.coins;else s.items[roll.item]+=roll.qty;
   lines.push({text:'Tucked out of sight, wrapped in a scrap of guild blue. You found '+roll.text+'!'})
  }
 }
 if(!lines.length)lines.push({text:Hearth.inspect(c,k,o.n)});
 persist();if(found||fresh&&roll.spot===o.n)sound('heal');
 say(lines,leave)
}
function neighborJournal(c){
 const q=Neighbors[c],part=neighborState(c),home=Hearth.ownerRoom(c),where=part===1?q.place:home;
 const text=[q.name+' has a favor to ask. Visit the house with the question mark.',Hearth.hint(c),'You found the clue. Return to '+q.name+'.',...q.after][part];
 const heading=['Available','Underway','Return home','Complete','Complete'][part];
 const doors=Atlas.build(c,'hub',0).houses.map(h=>h.kind);
 return '<div class="box stack"><div class="row"><span class="local" style="'+Atlas.villageArt(c,0,q.sprite)+'"></span><div><span class="tag">'+q.name+' · '+heading+'</span><h3>'+q.title+'</h3></div></div><p>'+text+'</p><span class="tag">'+Hearth.prize(c).text+'</span>'+button('Visit '+Hearth.roomName(c,where),()=>visit(c,where),'go')+'</div>'+
  '<div class="box stack"><span class="sub">Hidden supplies · '+C[c].hub+'</span><div class="cols">'+doors.map(k=>{
   const pick=Hearth.loot(c,k),taken=s.done[Hearth.key(c,k,pick.spot)];
   return box('<strong>'+Hearth.roomName(c,k)+'</strong><span class="note">'+(taken?'✓ '+pick.text:'One stash to find')+'</span>',()=>visit(c,k))
  }).join('')+'</div></div>'
}
function restoreCamp(i){V.restore(s,i,.14,true,true)}
function offer(n,gate){
 const q=qdata(n),z='abc'[n%3],go=()=>gate?descend(z):leave();
 if(s.quests[n]===2)return gate?descend(z):say(q.done,leave);
 if(s.quests[n]===1)return gate?descend(z):say([{speaker:q.npc,text:q.goal}],leave);
 say(q.give,()=>{
  startPane(leave);
  panel('Side quest · '+q.npc,q.name,'<div class="stack"><p>'+q.goal+'</p>'+rewardInfo(q.reward,n)+'</div>','<div class="choices">'+button(gate?'Accept & enter':'Accept quest',()=>{s.quests[n]=1;persist();go()},'go')+button('Later',leave)+'</div>','slim')
 })
}
function descend(z){
 const c=s.chapter,reach=s.seen['reach_'+c+'_'+z]||0,which=z==='main'?chapter():qdata(qid(z));
 startPane(leave);panel(z==='main'?'Main quest':'Side quest',which.dungeon,'<div class="stack">'+vista(c)+'<p>'+which.goal+'</p><p class="note">'+Atlas.floors(z)+' floors · Lv. '+V.levelFor(c,z,0)+' and up. Light all lanterns to open the stairs. You can return to town at any time from the menu.</p></div>',
 '<div class="choices">'+(reach?button('Resume floor '+(reach+1),()=>enter(c,z,reach),'go'):'')+button('Enter floor 1',()=>enter(c,z,0),reach?'':'go')+'</div>','slim')
}
function ignite(o){
 ignition={id:o.id,start:clock()};sound('wick')
}
function puzzle(o){
 const lock=Locks.make(s.chapter,s.zone,s.floor),w=lock.w;
 const gold=30+s.chapter*14;
 function finish(bonus){
  s.done[o.id]=1;s.light=clamp(s.light+18,0,100);s.coins+=bonus;leave();ignite(o);toast(bonus?'Lantern lit! +'+bonus+' gold':'The lamp answers your call.')
 }
 function wire(v,source){
  const path=['M12 12V0','M12 12H24','M12 12V24','M12 12H0'].filter((a,d)=>v>>d&1).join('');
  return '<svg viewBox="0 0 24 24" width="100%" aria-hidden="true"><path d="'+path+'" stroke="currentColor" stroke-width="2.5"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>'+(source?'<path d="M12 5L14 10L19 12L14 14L12 19L10 14L5 12L10 10Z" stroke="#554421" fill="white"/>':'')+'</svg>'
 }
 function draw(hint=-1,status='',focusTile=-1){
  const prev=pane.querySelector?.('.scroll')?.scrollTop||0;
  startPane(leave);
  const meters=lock.meters?.(),meter=i=>'<span class="meter '+(meters[i][0]===meters[i][1]?'right':'')+'">'+meters[i].join('/')+'</span>';
  let tiles='';
  lock.cells().forEach(({on,label,source,wire:v},i)=>{
   const apply=()=>{
    const valid=lock.press(i);
    if(lock.won())return finish(gold);
    draw(-1,valid===false?'Choose a tile next to the last number. Save the star for last.':'',i)
   };
   tiles+=command(v?wire(v,source):label,apply,(on?'on ':'')+(i===hint?'point ':''),'aria-label="Row '+(1+Math.floor(i/w))+', column '+(i%w+1)+(source?', source':'')+(v?', channels '+['up','right','down','left'].filter((a,d)=>v>>d&1).join(' '):', '+label)+(on?', lit':', dark')+'"');
   if(meters&&i%w===w-1)tiles+=meter(Math.floor(i/w))
  });
  if(meters)for(let i=0;i<w;i++)tiles+=meter(i+w);
  const pad='<div class="lamps lock'+w+(meters?' sums':'')+'">'+tiles+'</div>';
  const info=status||(hint>=0?'Try the turquoise tile.':'Solve for '+gold+' gold or ask the guild for help.');
  panel('Lantern lock',lock.title,'<div class="lockrow"><div class="stack"><p>'+lock.how+'</p><span class="tag">'+info+'</span></div>'+pad+'</div>','<div class="choices">'+button('Hint',()=>draw(lock.hint()))+button('Reset',()=>puzzle(o))+button('Let the guild open it',()=>finish(0))+'</div>','slim lockpanel');
  if(prev)pane.querySelector('.scroll').scrollTop=prev;
  if(focusTile>=0||hint>=0)keyAt(1+(focusTile>=0?focusTile:hint))
 }
 draw()
}

function fight(o,trip=null){
 if(inBattle)return;
 clearInput();pane.hidden=true;persist();screen='battle';inBattle=true;walk.hidden=true;cover.hidden=true;
 $('duel').hidden=false;$('sys').hidden=true;
 const saved=JSON.stringify(s),oldLevel=s.level;music('fight');
 // Both the visual recap and subsequent field events use this same roll.
 let rewards;
 const claim=b=>rewards??=V.victory(b);
 const resume=()=>{
  leave();
  if(trip){route=trip.route;walkTo=trip.walkTo}
 };
 Duel.begin(s,o,{sound,onVictory:b=>{music('victory');return claim(b)},onEnd:(b,skipped)=>{
  $('duel').hidden=true;inBattle=false;screen='field';walk.hidden=false;music('cave');sync();
  if(b.result==='run'){leave();toast('Escaped safely.');return}
  if(b.result==='lost'){
   s=JSON.parse(saved);
   const home=()=>{V.recover(s);enter(s.chapter,'hub',0);toast('The innkeeper kept your beds warm.')};
   startPane(home);panel('The wick goes dark','A hand reaches back','<p>The second lamp is still burning. Your friends call you home. You keep everything you earned before this fight.</p>','<div class="choices">'+button('Retry',()=>fight(o,trip),'go')+button('Return to town',home)+'</div>','slim');return
  }
  const v=claim(b);if(b.boss)s.done[o.id]=1;
  const unlocked=v.grew?J.map((job,i)=>V.skills[i].filter(a=>a.level>oldLevel&&a.level<=s.level).map(a=>V.calling(s,i)+' · '+a.name)).flat():[];
  const desc='+'+v.xp+' XP &nbsp; · &nbsp; +'+v.coins+' gold'+(v.drop>=0?' &nbsp; · &nbsp; '+V.items[v.drop][0]:'');
  if(!b.boss&&!v.grew){resume();if(skipped)toast(desc.replaceAll(' &nbsp; · &nbsp; ',' · '),1450);return}
  const next=b.boss?()=>conclude(o):resume;
  if(!b.boss)persist();
  startPane(next);sound('heal');
  panel(v.grew?'Everyone recovered':'Guardian defeated',v.grew?'Level '+s.level+' reached':'The way is clear','<div class="stack"><p>'+desc+'</p>'+(unlocked.length?'<span class="sub">New skills</span><div class="cols">'+unlocked.map(a=>'<div class="note">'+a+'</div>').join('')+'</div>':'')+'</div>',button('Continue',next,'go'),'slim')
 }})
}
function rewardInfo(r,i){
 const text=r.type==='charm'?'Charm · '+V.charmDesc(i):H[r.hero].name+' · Ultimate '+r.type;
 return '<div class="box"><span class="tag">'+text+'</span><b>✧ '+r.name+'</b></div>'
}
function conclude(o){
 const c=s.chapter,main=s.zone==='main',n=qid(),q=chapterZone(),choice=q.choice;
 const decide=()=>{
  startPane(null);
  panel(q.name,'Your answer','<div class="stack"><p>'+choice.prompt+'</p>'+choice.options.map((a,i)=>button(a.label,()=>resolve(i))).join('')+'</div>','','slim')
 };
 const resolve=i=>{
  if(main){s.choices[c]=i;s.done[c+'_hub_0_entry_0']=1}
  else{
   s.side[n]=i;s.quests[n]=2;s.done[c+'_hub_0_entry_'+(n%3+1)]=1;
   const r=q.reward;
   if(r.hero>=0)V.wear(s,r.hero,r.type,-1);
   else{const h=s.party.find(x=>s.heroes[x].charm===-1);if(h!==undefined)s.heroes[h].charm=n}
  }
  V.recover(s);s.afterQuest=1;persist();delete s.afterQuest;
  say(choice.options[i].reply,()=>{
   if(!main){
    const done=()=>enter(c,'hub',0);
    startPane(done);
    const relic=q.reward.hero;
    const showcase=relic>=0?'<div class="rewardArt" style="'+backdrop(c)+'">'+figure(relic,s.heroes[relic],V.advanced(s))+'</div>':'';
    panel('Quest complete',q.name,showcase+rewardInfo(q.reward,n)+'<p class="note">'+(q.reward.type==='charm'?'Open Menu → Equip → Charm to choose a wearer.':'Equipped for '+H[q.reward.hero].name+' in every class.')+'</p>',button('Return to '+chapter().hub,done,'go'),'slim')
   }else if(c===8)ending();
   else{
    unveil(()=>{
    const next=()=>enter(c+1,'hub',0),stay=()=>enter(c,'hub',0);
    startPane(stay);panel('Light restored · '+(c+1)+' of 9',chapter().hub+' remembers',vista(c)+'<p style="margin-top:.8em">The road to '+C[c+1].hub+' has opened. You can always come back for unfinished quests.</p>','<div class="choices">'+button('Travel to '+C[c+1].hub,next,'go')+button('Stay in town',stay)+'</div>','slim')
    })
   }
  })
 };
 say(q.after,decide)
}
function ending(){
 music('lamp');cover.hidden=false;cover.innerHTML='';walk.hidden=true;
 cover.className='morning firstLight';
 const all=s.quests.every(v=>v===2);
 say([...Book.ending,...Book.epilogue(s.choices,s.side),...(all?Book.breakfast:[])],()=>{
  const back=()=>enter(8,'hub',0);
  startPane(back);
  panel('Nine mornings · The end','The Last Lamplighters','<div class="stack"><p>The lamps are yours to carry as long as you like.</p><p>'+s.quests.filter(n=>n===2).length+' of 27 requests fulfilled · '+C.filter((_,i)=>neighborState(i)>=3).length+' of 9 neighbors helped · '+s.leaves.length+' pages recovered · '+elapsed(s.time)+'</p><p class="note">'+(all?'All twenty-seven parcels have arrived. You can keep exploring Vale.':'Finish all 27 requests, then revisit the ending in your journal for one more delivery.')+'</p></div>',button('Return to Vale',back,'go'),'slim')
 })
}
function travel(){
 startPane(leave);
 const rows=C.map((c,i)=>{
  const open=i===0||s.choices[i-1]!==null;
  return box('<div class="sub">'+(i+1)+' · '+(open?c.hub:'Uncharted')+'</div>'+(open?vista(i)+'<span class="note">'+(s.choices[i]!==null?'Restored':'Awaiting light')+' · '+s.quests.slice(3*i,3*i+3).filter(a=>a===2).length+'/3 quests</span>':'<span class="note">Follow the lamp</span>'),open?()=>enter(i,'hub',0):null,i===s.chapter?'active':'')
 }).join('');
 panel('Roads of Vale','Travel','<div class="grid">'+rows+'</div>','<p class="note">Restoring a town opens the next road. Dungeon gates remember the deepest floor you reached.</p>','wide')
}
function innMenu(){
 startPane(leave);
 panel(chapter().hub+' · The inn','A bed by the fire','<div class="stack"><p>'+chapter().inn+'</p><div class="choices">'+button('Rest · Free',()=>{V.recover(s);leave();sound('heal');toast('Health and magic restored.')},'go')+button('Party & classes',()=>roster(true))+'</div><p class="note">Rest as often as you like. Your reserve companions share the party’s level and keep their equipment.</p></div>','','slim')
}
function shop(){
 startPane(leave);const c=s.chapter;
 const buy=(amount,fn)=>{if(s.coins<amount)return toast('You need more gold.');s.coins-=amount;fn();sound('heal');persist();shop()};
 const goods=V.items.map(([name,desc,cost],i)=>box('<div class="split"><b>'+name+'</b><span class="tag">'+cost+' g</span></div><div class="note">'+desc+' · Have '+s.items[i]+'</div>',()=>buy(cost,()=>s.items[i]++))).join('');
 const gear=s.party.map(i=>{
  const h=s.heroes[i];
  return '<div class="box"><div class="row">'+portrait(i,'sm')+'<b>'+H[i].name+'</b></div><div class="stack" style="margin-top:.55em">'+['weapon','armor'].map(k=>{
   const owned=V.owned(s,i,k).includes(c),price=34+c*28,nn=V.sets[c]+' '+J[h.job][k==='weapon'?'arm':'coat'];
   return owned?'<span class="note">✓ '+nn+(h[k]===c?' · Equipped':' · Owned')+'</span>':tiny(nn+' · '+price+' g',()=>buy(price,()=>V.forge(s,i,k,c)))
  }).join('')+'</div>'
 }).join('');
 panel('Outfitter · '+s.coins+' gold',chapter().hub,'<div class="stack"><p>'+chapter().shop+'</p><div class="grid">'+goods+'</div><span class="sub">Forged here · '+V.sets[c]+'</span><div class="cols">'+gear+'</div><p class="note">Upgrades equip automatically. Use Equip to switch gear. Your gear changes shape with your class. Personal quests unlock heirlooms.</p></div>','','wide')
}
function loadout(i){
 const h=s.heroes[i],t=V.stats(s,i);
 const p=H[i];
 return '<div class="row">'+portrait(i)+'<div style="flex:1"><div class="split"><strong>'+p.name+'</strong><span class="tag">'+V.calling(s,h.job)+'</span></div><div class="progress">HP '+bar(h.hp,t.hp)+' '+h.hp+'/'+t.hp+'</div><div class="progress">MP '+bar(h.mp,t.mp,'blue')+' '+h.mp+'/'+t.mp+'</div></div></div>'
}
function gearIcon(i,h,k,n){
 if(k!=='charm')return badge(i,h,k,n);
 const cell=n===27?14:n===28?13:n<0?15:12+n%3;
 return '<i class="gearArt" aria-hidden="true" style="background-position:'+((cell%4)*100/3)+'% '+(Math.floor(cell/4)*100/3)+'%"></i>'
}
function equip(i=s.party[0],k='weapon',back=menu){
 startPane(back);
 const h=s.heroes[i],t=V.stats(s,i),who=H[i],slot={weapon:'Weapon',armor:'Armor',charm:'Charm',skills:'Skills'};
 const heroTabs='<div class="guild">'+s.party.map(id=>box(portrait(id,'sm')+'<span><strong>'+H[id].name+'</strong><span class="note">'+V.calling(s,s.heroes[id].job)+'</span></span>',()=>equip(id,k,back),'companion '+(id===i?'active':''))).join('')+'</div>';
 const slotTabs='<div class="eq-tabs">'+Object.keys(slot).map(key=>tiny(slot[key],()=>equip(i,key,back),k===key?'pick':'')).join('')+'</div>';
 const values=a=>[a.atk,a.mag,Math.round(100*(1-a.def)),a.hp,a.mp],stats=values(t),names=['ATK','MAG','Guard','HP','MP'];
 const meters='<div class="eq-stats">'+stats.map((v,j)=>'<span>'+names[j]+'<b>'+v+(j===2?'%':'')+'</b></span>').join('')+'</div>';
 const equipped=['weapon','armor','charm'].map(key=>box(gearIcon(i,h,key,h[key])+'<span><span class="sub">'+slot[key]+'</span><b>'+V.gear(s,i,key)+'</b></span>',()=>equip(i,key,back),'worn '+(key===k?'active':''))).join('');
 const bio='<div class="eq-bio"><div class="eq-land" style="'+backdrop(s.chapter)+'">'+figure(i,h,V.advanced(s))+'<div><h3>'+who.name+'</h3><span class="tag">'+V.calling(s,h.job)+'</span><span class="note" data-preview-label>'+V.gear(s,i,k==='armor'?'armor':'weapon')+'</span></div></div>'+meters+'<div class="equipped">'+equipped+'</div></div>';
 const redraw=()=>equip(i,k,back);
 const wear=n=>{
  const other=k==='charm'&&n!==-1?s.heroes.findIndex(p=>p.charm===n):-1;
  const use=()=>{
   if(!V.wear(s,i,k,n))return;
   sound('confirm');persist();redraw();
   if(safe)toast(n===-1&&k==='charm'?'Charm removed':who.name+' equipped '+V.gear(s,i,k),1050)
  };
  if(other>=0&&other!==i)return question('Shared charm',V.gear(s,i,k,n),'Move this charm from '+H[other].name+' to '+who.name+'?','Move charm',use,redraw);
  use()
 };
 const choice=n=>{
  const selected=n===h[k],remove=k==='charm'&&n===-1;
  if(remove&&selected)return '';
  const prev=values(V.stats(s,i,{...h,[k]:n}));
  const changes=prev.map((value,j)=>{
   if(stats[j]===value)return '';
   const unit=j===2?'%':'';
   return '<span>'+names[j]+' '+stats[j]+unit+' → <em class="'+(value<stats[j]?'decrease':'increase')+'">'+value+unit+'</em></span>'
  }).join('');
  const icon=remove?'<span class="socket" aria-hidden="true">◇</span>':gearIcon(i,h,k,n);
  const other=k==='charm'&&n!==-1?s.heroes.findIndex(p=>p.charm===n):-1;
  const label=remove?'Remove charm':V.gear(s,i,k,n);
  const property=k==='charm'?remove?'Leave this slot empty':V.charmDesc(n)+(other>=0&&!selected?' · Worn by '+H[other].name:''):n===-1?'Heirloom · '+who.name:n===-2?(k==='weapon'?'+10% magic · −7% attack':'+12% MP · −6% HP'):n===0?'Guild issue':C[n].hub+' · Forged';
  const preview=k==='charm'||selected?'':'data-fitting="'+k+'" data-n="'+n+'" data-item="'+label+'"';
  return command(icon+'<span class="eq-copy"><b>'+label+'</b><span class="note">'+property+'</span>'+(changes?'<span class="delta">'+changes+'</span>':'')+'</span><span class="eq-action">'+(selected?'Equipped':remove?'Remove':other>=0?'Move':'Equip')+'</span>',selected?null:()=>wear(n),'box gearChoice '+(selected?'active':''),preview)
 };
 const skills=k==='skills'?'<div class="box stack">'+who.bio+'<span class="tag">'+V.gifts[i]+'</span></div><div class="box stack"><span class="tag">'+(V.advanced(s)?'Advanced job':('At six dawns · '+s.choices.filter(x=>x!==null).length+'/6'))+' · '+V.titles[h.job]+'</span><span class="note">'+gains(h.job)+'</span>'+(V.advanced(s)?'':'<b>'+V.arts[h.job].name+'</b><span class="note">'+V.arts[h.job].desc+'</span>')+'</div>'+V.learned(s,h.job).map(a=>'<div class="box"><span class="split"><b>'+(a.job!==undefined?'✦ ':'')+a.name+'</b><span class="tag">'+(a.level>s.level?'Lv. '+a.level:V.cost({id:i},a)+' MP')+'</span></span><span class="note">'+a.desc+'</span></div>').join(''):'';
 const ordered=V.owned(s,i,k).sort((a,b)=>Number(b===h[k])-Number(a===h[k]));
 const picks=k==='skills'?skills:ordered.map(choice).join('')+'<p class="note">'+(k==='charm'?'One wearer per charm. Side quests unlock more charms.':'Find new gear at outfitters. Personal quests unlock heirlooms.')+'</p>';
 panel('Guild armory · Lv. '+s.level,'Equipment','<div class="stack">'+heroTabs+'<div class="eq-layout">'+bio+'<div class="rack">'+slotTabs+'<div class="stack gearList">'+picks+'</div></div></div></div>','','armory')
}
function bag(i){
 const choose=i!==undefined;
 startPane(choose?()=>bag():menu);
 if(choose){
  const apply=id=>{
   if(!V.use(s,i,id))return toast('That item would have no effect.');
   sound('heal');persist();if(s.items[i]>0&&i!==4)bag(i);else bag()
  };
  panel('Use on…',V.items[i][0]+' × '+s.items[i],'<div class="cols">'+s.party.map(id=>box(loadout(id),()=>apply(id))).join('')+'</div>','','wide')
 }else panel('Inventory','Supplies','<div class="cols">'+V.items.map(([name,desc],j)=>box('<div class="split"><b>'+name+'</b><span class="tag">× '+s.items[j]+'</span></div><span class="note">'+desc+(j===5?' · Battle only':'')+'</span>',s.items[j]&&j!==5?()=>bag(j):null)).join('')+'</div>',button('Equip',()=>equip(s.party[0],'weapon',()=>bag()),'equipLink'))
}
function menu(){
 if(inBattle||!s)return;mapMode=false;$('world').style.objectFit='cover';
 startPane(leave);
 const tabs=button('Equip',()=>equip(),'equipLink')+button('Journal',()=>journal(s.chapter),'go')+(s.zone==='hub'?button('Neighbors',()=>journal(s.chapter,4)):'')+button('Items',()=>bag())+button('Walk to',routes)+button('Travel',travel)+button('Save / load',()=>slots(true))+button('Options',options)+expandCommand();
 const exp=s.level===60?'Maximum level':s.xp+' / '+V.nextXP(s.level)+' XP';
 panel(siteName()+' · '+s.coins+' gold · '+elapsed(s.time),'Party · Lv. '+s.level,
 '<div class="stack"><div class="progress">'+exp+' '+bar(s.xp,V.nextXP(s.level),'gold')+' &nbsp; Lamp '+s.light+'% '+bar(s.light,100)+'</div><div class="choices partyActions">'+tabs+'</div><div class="cols">'+s.party.map(i=>box(loadout(i),()=>equip(i,'skills'))).join('')+'</div><p class="note">G opens equipment. Select a companion to view skills. Visit the inn to change classes.</p></div>',
 '<div class="split">'+(s.zone!=='hub'?tiny('Return to town',()=>enter(s.chapter,'hub',0)):level.indoor?tiny('Step outside',stepOutside):tiny('Go to inn',()=>visit(s.chapter,0)))+tiny('Title screen',()=>question('Autosave','Return to title?',safe?'Your journey will be saved on this device.':'Local saving is unavailable. Export your save before leaving.', 'Return',()=>{persist();title()},menu))+button('Resume',leave,'go')+'</div>')
}
function options(){
 startPane(menu);panel('Preferences','Options','<div class="stack"><span class="sub">Battle difficulty</span><div class="choices">'+difficulties.map((x,i)=>button(x,()=>{s.mode=i;persist();options()},s.mode===i?'pick':'')).join('')+'</div><span class="sub">Random encounters</span><div class="choices">'+V.travelPace.map((x,i)=>button(x,()=>{V.setPace(s,i);persist();options()},s.roam.pace===i?'pick':'')).join('')+'</div><p class="note">Changes how often wild monsters appear while you walk in a dungeon. Towns are safe.</p>'+button('Sound · '+(audioOn?'On':'Off'),()=>{$('sound').click();options()})+expandCommand()+button('How to play',()=>help(options))+'</div>','','slim')
}
function journal(c=s.chapter,page=0){
 startPane(menu);
 const quest=C[c],won=s.choices[c]!==null,count=s.quests.filter(x=>x===2).length;
 const tabs='<div class="tabrow">'+[0,4,1,2,3].map(i=>tiny(['Quests','Pages · '+s.leaves.length,'Bestiary','Heirlooms','Neighbors'][i],()=>journal(c,i),page===i?'pick':'')).join('')+'</div>';
 const chapterTabs='<div class="tabrow">'+C.map((q,j)=>tiny(String(j+1),!j||s.choices[j-1]!==null?()=>journal(j,page):null,c===j?'pick':'')).join('')+'</div>';
 function goto(n){
  if(s.chapter!==c||s.zone!=='hub'||level.indoor)enter(c,'hub',0);else leave();
  target(level.objects.find(o=>o.type==='entry'&&o.n===n))
 }
 let body='';
 if(!page)body=chapterTabs+'<div class="box stack"><div class="split"><h3>'+quest.name+'</h3>'+tiny(won?'Revisit':'Go to gate',()=>goto(0))+'</div><p>'+(won?quest.choice.options[s.choices[c]].echo:quest.goal)+'</p></div><div class="grid">'+quest.quests.map((q,k)=>{
  const n=c*3+k;
  return '<div class="box stack"><span class="tag">'+['Available','Underway','Complete'][s.quests[n]]+' · '+q.npc+'</span><b>'+q.name+'</b><span class="note">'+(s.quests[n]===2?q.choice.options[s.side[n]].echo:q.goal)+'</span>'+rewardInfo(q.reward,n)+tiny(s.quests[n]===2?'Revisit':'Go to gate',()=>goto(k+1))+'</div>'
 }).join('')+'</div>';
 if(page===1){
  const leaves=s.leaves.filter(([i])=>i===c);
  const story=Book.margins[c],all=leaves.length===15;
  body=chapterTabs+'<div class="box stack"><h3>'+quest.hub+' · '+leaves.length+' / 15</h3>'+(all?button('Read the margins · '+story.name,()=>say(story.script,()=>journal(c,1)),'go'):'<p class="note">Find all 15 pages in this region to reveal a story hidden in the margins.</p>')+'</div>'+
  zones.map(z=>{
   const d=z==='main'?C[c]:qdata(qid(z,c));
   return '<div class="sub">'+d.dungeon+'</div>'+d.lore.map((t,f)=>leaves.some(a=>a[1]===z&&a[2]===f)?'<div class="box"><span class="tag">Floor '+(f+1)+'</span>'+t+'</div>':'<div class="note">Floor '+(f+1)+' · Missing page</div>').join('')
  }).join('')
 }
 if(page===2)body='<div class="grid">'+Array.from({length:36},(_,i)=>{
  const boss=i>=27,k=boss?i-27:i,seen=s.bestiary[boss?'b'+k:k],name=boss?C[k].boss:V.foes[k];return seen?'<div class="box stack"><span class="specimen" style="'+Art.sprite(boss?'boss':'foe',k)+'"></span><b>'+name+'</b><span class="note">'+(boss?'Keeper · Shifting weakness':V.traits[k]+' · Weak to '+V.elements[V.weakness[k]])+'</span></div>':'<div class="box"><span class="sub">'+(boss?'Keeper':'Creature')+'</span>???</div>'
 }).join('')+'</div>';
 if(page===3)body='<div class="cols">'+V.relics().map((r,n)=>r.hero<0?'':box('<span class="tag">'+(s.quests[n]===2?(s.heroes[r.hero][r.type]===-1?'✓ Equipped':'Owned'):C[Math.floor(n/3)].hub)+' · '+H[r.hero].name+'</span><b>'+r.name+' · '+r.type+'</b><span class="note">'+qdata(n).name+'</span>',n<3||s.choices[Math.floor(n/3)-1]!==null?()=>journal(Math.floor(n/3)):null)).join('')+'</div>';
 if(page===4)body=chapterTabs+neighborJournal(c);
 const helped=C.filter((_,c)=>neighborState(c)>=3).length;
 panel((count+helped)+' / 36 side quests · '+s.kills+' foes',page?'Field journal':quest.hub,'<div class="stack">'+tabs+body+'</div>',s.choices[8]!==null?tiny('Read the ending',ending):'','wide')
}
function help(back){
 startPane(back);
 panel('Field guide','How to play','<div class="stack"><p><b>Explore.</b> Use arrows or WASD to move. Enter, E or Space interacts. Press J for your journal, I for supplies or G for equipment. You can also tap a path, a character or an object to walk there. M opens the map. F toggles full screen in supported browsers. Esc opens your menu or goes back. Select Walk to for a list of nearby destinations.</p><p><b>Inside town.</b> Walk up into a door or tap the building. Talk to the innkeeper for a bed or the outfitter to buy gear. Inspect the tiny glints by furniture. There’s a stash in every room. Visit homes marked ? for a request and check Journal → Neighbors to track it. Step through the lower door to leave.</p><p><b>Find the light.</b> Head north for the main dungeon. The west, east and south gates lead to side quests. Light every gold lantern on a floor, then seek the green stairs. White pages hold forgotten stories. Red markers show guardians. Tap a map marker to follow it.</p><p><b>Random encounters.</b> Wild monsters can attack when you move through dungeons, even on familiar paths. A victory resumes your route. Running lets you change course. Towns are safe. Set encounter frequency in Options.</p><p><b>Travel.</b> The menu lets you return to town, revisit old regions and save. Dungeons remember their deepest floor. Rest at an inn to restore your party, change classes or swap in a reserve hero. A shop’s equipment improves in later towns. Your most powerful gear comes from personal quests.</p><p><b>Sixth dawn.</b> Restoring six towns advances every class, including reserve companions. Your gear stays with you. Open Equip → Skills for your new art, or visit any inn to change jobs.</p><p><b>Equipment.</b> Choose Equip in the menu, then a hero and a slot. Compare the changes before selecting an item. Amber and moonstone charms can pass between companions. Taking off gear can lower current HP or MP to the new maximum. Rest at an inn to refill both.</p><p><b>Combat.</b> Each companion acts once per round. Choose a command with the arrows and Enter, or tap its icon. Tap a monster to inspect it, or select Fight first to strike it. Press I for enemy details. Watch its next target and defend to cut damage and restore magic. Strike a keeper’s weakness twice to interrupt a heavy move. A full lamp powers a party burst. Use Q to toggle automatic attacks in ordinary battles or Shift for double speed. You can flee from ordinary fights freely.</p><p><b>Saves.</b> Progress stays in this browser, with three extra save slots. Closing the game during combat restores the point just before battle. Export a file to change devices.</p></div>',button('Got it',back,'go'))
}

const dirkeys={arrowleft:'left',arrowright:'right',arrowup:'up',arrowdown:'down',w:'up',a:'left',s:'down',d:'right'};
function goDir(d){
 if(!pane.hidden||screen!=='field'||inBattle)return;
 if(mapMode)toggleMap();route=[];walkTo=null;
 held=held.filter(k=>k!==d);held.push(d);
 if(!moving)move(clock())
}
const release=d=>held=held.filter(k=>k!==d);
function moveCursor(d){
 const a=keyList();if(!a.length)return;
 if(focus<0){
  const roll=a.findIndex(el=>el.classList.contains('go'));
  if(screen==='title'&&pane.hidden&&d==='down')return keyAt(1);
  return keyAt(roll<0?(a.length>1&&a[0].classList.contains('tiny')?1:0):roll)
 }
 const rect=a[focus]?.getBoundingClientRect();if(!rect)return keyAt(0);
 const [x,y]=dirs[d];let score=1e7,best=-1;
 a.forEach((el,i)=>{
  const r=el.getBoundingClientRect(),dx=r.x+r.width/2-rect.x-rect.width/2,dy=r.y+r.height/2-rect.y-rect.height/2;
  const delta=x*dx+y*dy,off=Math.abs(y*dx+x*dy),test=delta+off*1.9;
  if(delta>.5&&test<score){best=i;score=test}
 });
 keyAt(best<0?focus+x+y:best)
}
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 const k=e.key.toLowerCase(),d=dirkeys[k];
 if(k==='f'){e.preventDefault();if(!e.repeat)toggleDisplay();return}
 if(inBattle&&['enter',' '].includes(k)&&e.target?.matches?.('[data-expand]:focus-visible'))return;
 if(inBattle){if(Duel.key(e)&&!e.repeat)wake();return}
 if(!d&&![' ','enter','e','z','x','escape','backspace','m','q','j','i','g'].includes(k))return;
 e.preventDefault();if(!e.repeat)wake();
 if(!pane.hidden||screen==='title'){
  if(['enter',' '].includes(k)&&e.target?.matches?.(':focus-visible')&&focus<0&&e.target.closest('#pane,#cover,#sys')&&!e.target.closest('[hidden]')){if(!e.repeat)e.target.click();return}
  if(d)return moveCursor(d);
  if(e.repeat)return;
  if(k==='escape'||k==='x'||k==='backspace')return backs?.();
  if([' ','enter','e','z'].includes(k)){
   const list=keyList(),active=focus>=0?list[focus]:list.find(b=>b.classList.contains('go'))||list[0];if(active)activate(active)
  }
  return
 }
 if(e.repeat)return;
 if(d)return goDir(d);
 if(k==='m')toggleMap();
 else if(mapMode)toggleMap();
 else if(k==='j')journal();
 else if(k==='i')bag();
 else if(k==='g')equip();
 else if(['x','q','escape','backspace'].includes(k))menu();
 else perform()
});
window.addEventListener('keyup',e=>release(dirkeys[e.key.toLowerCase()]));
window.addEventListener('blur',()=>{held=[]});
$('mapBtn').onclick=toggleMap;$('bagBtn').onclick=menu;$('useBtn').onclick=perform;
for(const b of document.querySelectorAll('[data-dir]')){
 const d=b.dataset.dir;
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);goDir(d)};
 b.onpointerup=b.onlostpointercapture=b.onpointercancel=()=>release(d);
 b.oncontextmenu=e=>e.preventDefault()
}
function tick(t){
 const delta=Math.min(.25,(t-time0)/1000);time0=t;
 if(s&&!document.hidden){
  s.time+=Math.max(0,delta);
  if(screen==='field'&&!walk.hidden){
   if(pane.hidden){
    if(town&&!mapMode)town.advance(clamp(delta,0,.08));
    move(t);if(t>nextSave)persist()
   }
   if(t-frame>(moving||ignition?0:pane.hidden?24:54)&&!inBattle&&!walk.hidden){draw(t);frame=t}
  }
 }
 requestAnimationFrame(tick)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){held=[];if(pane.hidden)persist()}music(musicName)});
window.addEventListener('pagehide',()=>{if(pane.hidden)persist()});
const hash=typeof location==='undefined'?'':location.hash;
if(/^#practice(?:-[1-9])?$/.test(hash))practice(Number(hash.split('-')[1]||1)-1);
else{title();if(hash==='#arenas')gallery();else if(hash==='#callings')jobPreview();else if(hash==='#armory')tryGear()}
requestAnimationFrame(tick)
})();
