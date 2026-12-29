'use strict'
const UI=(()=>{
const R=Realm,g=Game,panel=$('panel'),rname=R.roomName,snd=Music.sound
let actions=[],back=null,first=-1,playing=false,started=false,ready=false
function reset(){actions=[];first=-1;Input.clear()}
function btn(label,fn,cl='',props=''){
 const i=actions.push(fn)-1
 if(cl.includes('primary')&&first<0&&fn)first=i
 return '<button data-act="'+i+'" class="'+cl+'" '+props+(fn?'':' disabled')+'>'+label+'</button>'
}
const span=s=>'<span class="sub">'+s+'</span>',row=s=>'<div class="row">'+s+'</div>',note=s=>'<p class="note">'+s+'</p>',tile=(a,b,f,cl='')=>btn(a+'<small>'+b+'</small>',f,'tile '+cl)
const main=(s,f)=>btn(s,f,'primary'),active=()=>!playing
function show(html,exit,style=''){
 playing=false;back=exit;panel.className=style==='title'?'title':''
 panel.innerHTML=style==='title'?html:'<section class="box '+style+'">'+html+'</section>'
 panel.scrollTop=0;$('map').hidden=$('pause').hidden=$('pad').hidden=true
 if(first<0)first=actions.findIndex(Boolean)
}
function off(){
 playing=true;reset();back=null;panel.innerHTML='';panel.className=''
 $('pause').hidden=false;$('map').hidden=g.battle;$('pad').hidden=!settings.touch;$('use').hidden=true
}
function fire(i){const f=actions[i];if(f){snd('tap');f()}}
panel.onclick=e=>{const el=e.target.closest('[data-act]');if(el)fire(+el.dataset.act)}
panel.addEventListener('focusin',e=>{if(e.target.dataset.act!=null)first=+e.target.dataset.act})
function key(k){
 if(k==='pause'||k==='map'){back?.();return}
 if(['jump','lash','enter'].includes(k)){fire(first);return}
 let dir=['down','right'].includes(k)?1:-1
 if(!['left','right','up','down'].includes(k))return
 for(let j=0;j<actions.length;j++){
  first=(first+dir+actions.length)%actions.length
  if(actions[first]){const el=panel.querySelector('[data-act="'+first+'"]');el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});break}
 }
}
const elapsed=s=>Math.floor(s.secs/3600)+'h '+String(Math.floor(s.secs/60)%60).padStart(2,'0')+'m'
const file=i=>{const s=read('file'+i,null);return s?.v===1?s:null}
function title(){
 reset();started=false;Music.theme('hush')
 const last=read('last',0),s=file(last)
 let light=''
 for(let i=0;i<28;i++)light+='<i class="ash" style="left:'+(i*79%99)+'%;bottom:'+(i*13%55)+'%;animation-delay:-'+(i*7.1%11)+'s;animation-duration:'+(7+i%7)+'s"></i>'
 show(light+'<section class="cover"><div class="mark">✧ <b>✦</b> ✧</div><h1><i>V</i>esperfall</h1>'+span('The twelve bells')+'<div class="options">'+(ready?
  (s?main('Continue',()=>resume(last,s))+btn('Journeys',slots):main('New journey',slots))+btn('How to play',()=>help(title))+btn('Settings',()=>prefs(title))
  :btn('Kindling the lights…',null))+'</div></section><a class="corner" href="/#arcade">Project 963 &nbsp; / &nbsp; Arcade</a>',null,'title')
}
function loaded(){ready=true;title()}
function failed(){reset();show('<h2>The road is veiled</h2><p>The artwork did not finish loading. Your saved journeys are untouched.</p>'+main('Reload',()=>location.reload()),null)}
function resume(slot,s){started=true;store('last',slot);g.arrive(slot,s)}
function slots(){
 reset()
 let html=span('Saved on this device')+'<h2>Choose a journey</h2>'
 for(let i=0;i<3;i++){
  const s=file(i),create=()=>resume(i,R.newSave())
  const start=()=>{if(!s)return create();reset();show(span('Journey '+(i+1))+'<h2>Begin again?</h2><p>This will erase this slot’s saved journey.</p>'+row(main('Keep save',slots)+btn('Replace save',create)),slots)}
  html+='<div class="row">'+(s?tile((i+1)+' · '+R.lands[s.where[0]],elapsed(s)+' · '+R.count(s)+' bells'+(s.cleared?' · Complete':''),()=>resume(i,s))+btn('Restart',start,'narrow'):tile((i+1)+' · New journey','Empty slot',create))+'</div>'
 }
 show(html+btn('Back',title),title)
}
const still=i=>'<div aria-hidden="true" class="scene scene'+i+'"></div>'
function dialog(label,head,line,next=off,yes='Continue',image=-1){
 reset();show((image>=0?still(image):'')+span(label)+'<h2>'+head+'</h2><p class="dia">'+line+'</p>'+main(yes,next),next)
}
function intro(){
 dialog('The last toll of noon','Mourning Vale','When Lucifer took the sun, twelve bells rang beneath the earth. Ader, last courier of the Vale, was given a chain forged from their tongues.',off,'Take up the chain',0)
}
function help(exit){
 reset()
 const moves=[['← →  /  A D','Move. Hold Down to crouch.'],['Space / X','Jump. Hold for height. Down + Jump drops through thin shelves.'],['Z / J','Hold to lash. Break urns, strike bells and knock spells away.'],['C / Shift','Dash through danger. The gold bar shows recovery.'],['V','Cast a piercing rite. Lash foes to fill the blue bar.'],['H','Drink a healing flask. Refill at a shrine.'],['↑ / E','Speak or enter a door. A shrine saves as you pass.'],['M','Atlas and fast travel. Look for green diamonds over crossings.'],['Esc / F','Pause / full screen.']]
 show(span('Field guide')+'<h2>How to play</h2><div class="controls">'+moves.map(([a,b])=>'<kbd>'+a+'</kbd><p>'+b+'</p>').join('')+'</div>'+note('Touch controls mirror these actions. On a standard controller use the left stick or D-pad, A to jump, X to whip, B to dash, Y for rites, LB to heal, RB to enter, View for the atlas and Start to pause.')+note('Collect cyan seals for the far gate. Side doors by the blue flames work without seals. The atlas keeps every visited entrance and shrine.')+main('Back',exit),exit)
}
function prefs(exit){
 reset()
 const option=(k,t,sub)=>tile(t+' · '+(settings[k]?'On':'Off'),sub,()=>{
  if(k==='sound')Music.toggle();else settings[k]=!settings[k]
  store('options',settings);prefs(exit)
 },settings[k]?'selected':'')
 const content=option('sound','Sound','Music and effects')+option('touch','Touch controls','Show the on-screen buttons')+option('shake','Impact effects','Camera shake and hit flash')+option('assist','Wayfarer aid','Longer protection, heal every third defeat, shorter guardian fights on entry')
 show(span('Preferences')+'<h2>Settings</h2>'+content+main('Back',exit),exit)
}
function pause(){
 if(!started||g.win>0||g.out>0)return
 reset();g.save();const s=g.s
 show(span(R.lands[g.t])+'<h2>'+g.a.name+'</h2>'+note((g.saved?'Checkpoint saved':'Local save unavailable')+' · Journey '+(g.slot+1)+' · '+elapsed(s)+' · '+R.count(s)+' / 12 bells')+
 row(main('Resume',off)+btn(g.battle?'Leave arena':'Atlas',g.battle?()=>g.enter(...s.last):()=>atlas()))+
 row(btn('Relics & vows',ledger)+btn('How to play',()=>help(pause)))+
 row(btn('Settings',()=>prefs(pause))+btn('Title screen',title))+
 (g.annex?btn('Leave the trial',()=>g.enter(...s.returnDoor)):btn('Return to checkpoint',()=>g.enter(...s.where,g.extra))),off)
}
function lost(){
 reset();show(span('The bell tolls')+'<h2>Rise again, courier.</h2><p>Keys, silver and discoveries stay with you.</p>'+main('Retry',()=>g.enter(...g.s.where,g.extra))+row(btn('Settings',()=>prefs(lost))+btn(g.battle?'Leave arena':'Atlas',g.battle?()=>g.enter(...g.s.last):()=>{g.enter(...g.s.where);atlas()})),()=>g.enter(...g.s.where,g.extra))
}
function challenge(){dialog('Guardian of '+R.lands[g.t],g.a.name,'“'+R.challenges[g.t]+'”',off,'Face the guardian')}
function shrine(){
 reset()
 show(still(1)+span('Way shrine   ·   '+g.s.silver+' silver')+'<h2>A moment of rest</h2><p>Your health, focus and flasks are restored. You can return to this flame through the atlas.</p>'+
 row(main('Travel on',off)+btn('Forge',forge))+row(btn('Atlas',()=>atlas())+btn('Relics & vows',ledger)),off)
}
function forge(){
 reset()
 const s=g.s,found=Object.values(s.memo).filter(m=>m.cache).length
 let list=''
 for(const [key,label,base,max,benefit] of [['vitality','Tempered heart',45,6,'One extra heart'],['glass','Pilgrim’s glass',110,3,'Carry another flask'],['magic','Sun rune',85,4,'Rite damage +1']]){
  const n=s[key],cost=base*(n+1)
  list+=tile(label+'   '+n+' / '+max,n===max?'Complete':benefit+'   ·   '+cost+' silver',n<max&&s.silver>=cost?()=>{s.silver-=cost;s[key]++;g.restore();g.save();snd('bell');forge()}:null)
 }
 list+=tile('Vesper Star',s.master?'Fully forged':found+' / 36 hidden caches   ·   500 silver and the Sphinx’s Seal',!s.master&&found>=36&&s.silver>=500&&R.has(s,9)?()=>{s.master=true;s.silver-=500;g.save();snd('bell');forge()}:null)
 show(span('Shrine forge   ·   '+s.silver+' silver')+'<h2>'+R.lash(s).name+'</h2>'+list+main('Back',shrine),shrine)
}
function remembrances(){
 if(!g.s.cleared)return ledger()
 reset()
 const words=[
  ['Fear','I learned to hear footsteps long before they came.'],
  ['Attachment','I held on so tightly the roots grew through my hands.'],
  ['Longing','I sang across the water and waited for a shore to answer.'],
  ['Anger','If I struck first, nobody would see me flinch.'],
  ['Greed','I kept a coin for every winter I could imagine.'],
  ['Suspicion','I watched a hundred doors and let no one in.'],
  ['Isolation','I kept the snow unbroken all the way to my door.'],
  ['Envy','I knew the color of every window but my own.'],
  ['Hunger','I swallowed a sea and woke up thirsty.'],
  ['Pride','I sat so high I could no longer reach a hand.'],
  ['Guilt','I went back every night to a field where nothing could be changed.'],
  ['Judgment','I kept the lamp burning until I could forgive the man who carried it.']
 ]
 show(still(2)+span('Ader’s journal')+'<h2>The twelve faces</h2>'+words.map(([k,v],i)=>'<div class="data">'+Wardens.names[i]+' · '+k+note('“'+v+'”')+'</div>').join('')+main('Back',ledger),ledger)
}
function ledger(){
 reset();let s=g.s,n=0,html='',gear='',runes=''
 for(let t=0;t<12;t++){
  const q=s.quest[t],a=R.tuples[t]
  if(s.runes?.[t])runes+=tile('✧ '+R.runes[t][0]+(s.rune===t?'  ·  Bound':''),R.runes[t][1],()=>{s.rune=s.rune===t?-1:t;g.save();ledger()},s.rune===t?'selected':'')
  if(q===3){n++;html+=tile(a[4]+(s.charm===t?'   ·   Equipped':''),a[5],()=>{
   s.charm=s.charm===t?-1:t;g.p.hp=Math.min(R.maxHP(s),g.p.hp);g.p.bottles=Math.min(R.flasks(s),g.p.bottles);g.save();ledger()
  },s.charm===t?'selected':'')}
  if(q&&q!==3)html+='<div class="data">'+a[0]+note(q===2?'Return to '+R.roomName(t,R.vow[t]):'Find '+a[1]+' in the cache on '+R.roomName(t,R.lost[t]))+'</div>'
  if(R.has(s,t))gear+='<div class="data em">'+R.trophies[t]+note(R.effects[t])+'</div>'
 }
 const r=R.lash(s)
 show(span('Chain   ·   '+r.power+' power    ·    '+r.reach+' reach')+'<h2>'+r.name+'</h2>'+note(s.silver+' silver    ·    '+Object.values(s.memo).filter(m=>m.cache).length+' / 168 caches    ·    '+s.kills+' foes')+
 (s.cleared?tile('The twelve faces','Read Ader’s journal',remembrances):'')+'<div class="cols">'+gear+'</div><h3>Whip runes</h3>'+(runes?'<div class="cols">'+runes+'</div>':note('Return to a violet crossing with its relic. Finish the trial to bind a rune.'))+'<h3>Vows   ·   '+n+' / 12</h3>'+note('The atlas marks a pilgrim with ! in each territory. Return their lost keepsake to earn a charm. Equip one at a time.')+'<div class="cols">'+html+'</div>'+main('Back',pause),pause)
}
function talk(){
 const {s,t,n}=g,a=R.tuples[t],q=s.quest[t]
 if(n===R.vow[t]){
  if(q===2){s.quest[t]=3;g.save();snd('bell');dialog('Charm found   ·   '+a[4],a[0],'“'+a[3]+'”<br><small>'+a[5]+'. Equip it under Relics & vows.</small>');return}
  if(!q){s.quest[t]=1;g.save()}
  dialog('Vow   ·   '+R.lands[t],a[0],q===3?'“'+a[3]+'”':'“'+a[2]+'”<br><small>Seek the hidden cache on '+R.roomName(t,R.lost[t])+'.</small>');return
 }
 const hint=n===0&&t===0?'Look for the blue flame. The two doors beside the shrines lead to different lands. The far gate wants every blue seal on this road.':n===0?'Two treasures turn the first lock. Seek the Sun on '+R.roomName(t,4)+' and the Moon on '+R.roomName(t,6)+'.':n===7?'Bring the Censer and Chalice to the last stair. Look on '+R.roomName(t,8)+' and '+R.roomName(t,10)+'.':R.sayings[t][n%3]
 dialog('Roadside encounter',['A pilgrim','The ferryman','A watchman','The keeper'][n%4], '“'+hint+'”')
}
const gateName=i=>['First crossing','Second crossing','Far gate'][i]
const roadName=(t,n)=>n===14?Wardens.names[t]:R.roomName(t,n)
function lock(t,n){
 if(R.open(g.s,t,n))return ''
 const idx=n===7?[4,6]:[8,10]
 return 'Needs '+idx.filter(k=>!g.s.done[R.id(t,k)]).map(k=>R.key(t,k)).join(' & ')
}
function travel(t,n){
 const dest=R.id(t,n)
 if(n!==14)g.s.returns[dest]=g.s.where.slice()
 g.enter(t,n)
}
function crossback(){
 const path=g.s.returns[g.id]
 if(!path)return atlas()
 reset();show(span('Return passage')+'<h2>'+R.lands[path[0]]+'</h2>'+tile(roadName(...path),'Go back through the last crossing',()=>g.enter(...path),'primary')+row(btn('Atlas',()=>atlas())+btn('Stay here',off)),off)
}
function prize(){
 const [name,desc]=R.runes[g.t]
 dialog('Rune bound   ·   '+g.a.name,name,desc+'. <br><small>Change your active rune under Relics & vows.</small>',()=>g.enter(...g.s.where),'Return through the gate')
}
function gates(i,fresh=false){
 reset()
 const {t,n,s}=g,at=R.rifts.find(r=>r[0]===t&&r[1]===n&&r[2]===i)
 let choices=''
 if(at){
  const miss=R.gateReq(s,at)
  choices+=tile('✦  '+R.lands[at[3]],miss.length?'Needs '+miss.map(k=>R.trophies[k]).join(', '):'Ancient passage   ·   '+roadName(at[3],0),miss.length?null:()=>travel(at[3],0),'primary')
 }
 const dest=R.roads(t,n,i)
 for(const j of dest){
  const why=lock(t,j)
  choices+=tile(roadName(t,j),why||(j===14?'Guardian’s chamber':s.done[R.id(t,j)]?'Explored':R.relic(s,t,j)?'Holds the '+R.key(t,j):'Road '+(j+1)+'   ·   '+R.lands[t]),why?null:()=>travel(t,j),at?'':'primary')
 }
 if(R.vaults[t][0]===n&&R.vaults[t][1]===i){
  const need=R.trial(s,t)
  choices+=tile('✧ '+Annex.names[t],need.length?'Needs '+need.map(a=>R.trophies[a]).join(' and '):(s.runes[t]?'Trial mastered':'Trial  ·  '+R.runes[t][0]),need.length?null:()=>g.enter(t,15))
 }
 let intro=fresh?(R.stars.includes(n)?'Claimed the '+R.key(t,n):'Road cleared'):'Choose a passage'
 if(fresh&&R.stars.includes(n))intro+=n<7?'   ·   Sun and Moon open road 8':'   ·   Censer and Chalice open road 14'
 show(span(gateName(i)+'   ·   '+g.a.name)+'<h2>'+intro+'</h2>'+choices+row(btn('Atlas',()=>atlas())+btn('Stay here',off)),off)
}
function trail(t){
 const s=g.s,pieces=R.stars.filter(n=>s.done[R.id(t,n)])
 if(R.has(s,t))return 'Bell restored   ·   '+R.trophies[t]
 const need=R.stars.filter(n=>!pieces.includes(n))
 if(need.length)return 'Seek '+need.slice(0,need[0]<7?2-pieces.length:2).map(n=>R.key(t,n)+' on road '+(n+1)).join(' and ')+'.'
 return 'Take the far gate on road 12 or 13 to reach road 14 and the altar.'
}
function net(points,edges,visited,done,chosen,here,pick,name,mark,bg){
 let svg='',nodes=''
 for(const [a,b] of edges){
  const col=visited(a)&&visited(b)?'#f3cc82':'#8193af'
  svg+='<line x1="'+points[a][0]+'%" y1="'+points[a][1]+'%" x2="'+points[b][0]+'%" y2="'+points[b][1]+'%" stroke="'+col+'" stroke-width="2" '+(visited(a)&&visited(b)?'':'stroke-dasharray="4 5"')+'/>'
 }
 for(const [i,[x,y]] of points.entries()){
  const cl='node '+(done(i)?'done':visited(i)?'seen':'')+(i===here?' here':'')+(i===chosen?' pin':'')
  nodes+=btn((i+1)+(mark(i)?'<b>'+(typeof mark(i)==='string'?mark(i):'✦')+'</b>':''),()=>pick(i),cl,'style="left:'+x+'%;top:'+y+'%" aria-label="'+(i+1)+' · '+name(i)+'" title="'+name(i)+'"')
 }
 return '<div class="chart" style="background:'+bg+'"><svg aria-hidden="true">'+svg+'</svg>'+nodes+'</div>'
}
function warp(t,n,i){g.enter(t,n,i)}
function atlas(t=g.t,n=t===g.t?(g.annex?g.s.returnDoor[1]:g.n):0){
 if(!started||g.battle||g.win>0)return;g.save()
 reset();const s=g.s,seen=j=>!!s.memo[R.id(t,j)],done=j=>!!s.done[R.id(t,j)]||j===14&&R.has(s,t)
 const edges=[],route=[]
 for(let j=0;j<14;j++)for(let k=0;k<3;k++)for(let r of R.roads(t,j,k)){
  if(!edges.some(([a,b])=>a===r&&b===j||a===j&&b===r))edges.push([j,r])
  if(r===n)route.push([j,k])
 }
 const bg='linear-gradient(#050e23a8,#050e23cc),url(land/'+Math.floor(t/3)+'.webp) center '+[0,50,100][t%3]+'% / auto 306%'
 const layout=R.layout.map(([x,y],i)=>[x,t%2?100-y:y])
 const chart=net(layout,edges,seen,done,n,t===g.t?g.n:-1,i=>atlas(t,i),i=>roadName(t,i),i=>i===R.vow[t]&&s.quest[t]!==3?'!':i===R.vaults[t][0]&&!s.runes[t]?'✧':R.relic(s,t,i)||R.rifts.some(r=>r[0]===t&&r[1]===i&&!seenRift(r)),bg)
 function seenRift(r){return s.memo[R.id(r[3],0)]}
 const m=s.memo[R.id(t,n)],cross=R.rifts.find(r=>r[0]===t&&r[1]===n)
 let info=lock(t,n)
 let moves=''
 if(m&&n!==14){
  const a=Paths.build(t,n),end=a.things.filter(o=>o.type==='save').length+1
  for(let k=0;k<=end;k++)if(m.beacons[k])moves+=btn(!k?'Entrance':k===end?'Far gate':'Shrine '+k,()=>warp(t,n,k))
  info=(done(n)?'Gate open':'Far gate still sealed')+'   ·   '+(m.cache?'Cache found':'Cache hidden')
 }else{
  // Shortest route from any known camp. Never bounce between two unvisited roads.
  const trail=new Map([[0,null]])
  for(let a=1;a<14;a++)if(seen(a))trail.set(a,null)
  for(const [j] of trail)if(j!==14)for(let k=0;k<3;k++)for(const dest of R.roads(t,j,k))if(!trail.has(dest))trail.set(dest,[j,k])
  const origin=trail.get(n)
  if(origin){
   const [j,k]=origin
   info=(info?info+' · ':'')+gateName(k)+' on road '+(j+1)+' · '+roadName(t,j)
   moves=btn('Trace route',()=>atlas(t,j))
  }else{
   const r=R.rifts.find(r=>r[3]===t)
   if(r){info=gateName(r[2])+' in '+R.lands[r[0]]+' · '+roadName(r[0],r[1]);moves=btn('Trace route',()=>atlas(r[0],r[1]))}
  }
 }
 const tip=R.stars.includes(n)?'<strong class="'+(done(n)?'mint':'em')+'">'+R.key(t,n)+(done(n)?'  ✓':'  ·  Take the far gate')+'</strong>':''
 let exits=R.rifts.filter(r=>r[0]===t&&r[1]===n).map(r=>note('✦ '+gateName(r[2])+' to '+R.lands[r[3]]+(R.gateReq(s,r).length?' · Needs '+R.gateReq(s,r).map(j=>R.trophies[j]).join(', '):' · Open'))).join('')
 if(n===R.vow[t]&&s.quest[t]!==3)exits+=note('! '+R.tuples[t][0]+' waits near the entrance.')
 if(n===R.vaults[t][0]){
  const req=R.trial(s,t)
  exits+='<p class="note violet">✧ '+gateName(R.vaults[t][1])+' to '+Annex.names[t]+(req.length?' · Needs '+req.map(i=>R.trophies[i]).join(' and '):s.runes[t]?' · Mastered':' · Open')+'</p>'
 }
 show('<div class="split"><h2>'+R.lands[t]+'</h2>'+btn('World map',()=>world(t))+'</div>'+note(trail(t))+
 '<div class="atlas">'+chart+'<div class="stack">'+span('Road '+(n+1)+(g.n===n&&t===g.t?'   ·   Current':''))+'<h3>'+roadName(t,n)+'</h3>'+tip+note(info)+exits+'<div class="cols">'+moves+'</div></div></div>'+
 note('Gold · visited　 Green · cleared　 ✦ treasure or crossing　 ✧ trial　 ! vow')+row(btn('Relics & vows',ledger)+main('Resume',off)),off,'mapbox')
}
function world(t=g.t){
 reset();const s=g.s,seen=i=>!!s.memo[R.id(i,0)],r=R.rifts.find(o=>o[3]===t)
 const bg='linear-gradient(#0508142c,#05081444),url(land/map.webp) center / cover'
 const chart=net(R.sites,R.rifts.map(r=>[r[0],r[3]]),seen,i=>R.has(s,i),t,g.t,world,i=>R.lands[i],i=>{const j=R.rifts.find(o=>o[3]===i);return !seen(i)&&j&&seen(j[0])&&!R.gateReq(s,j).length},bg)
 let hint=r?gateName(r[2])+' on '+R.roomName(r[0],r[1])+' in '+R.lands[r[0]]:'Your first road.'
 let missing=r?R.gateReq(s,r):[]
 show('<div class="split"><h2>The twelve marches</h2>'+span(R.count(s)+' / 12 bells')+'</div><div class="atlas">'+chart+'<div class="stack">'+span('March '+(t+1))+'<h3>'+R.lands[t]+'</h3><p>'+(seen(t)?trail(t):hint)+'</p>'+
 (missing.length?note('Needs '+missing.map(i=>R.trophies[i]+' from '+R.lands[i]).join(', ')):'')+
 (seen(t)?btn('View roads',()=>atlas(t)):btn('Find crossing',()=>atlas(r[0],r[1])))+'</div></div>'+note('✦ A passage is open. Select a territory for directions. Gold marks explored lands, green marks a restored bell.')+main('Resume',off),off,'mapbox')
}
function won(fresh){
 reset();const {s,t}=g,available=R.rifts.filter(r=>s.memo[R.id(r[0],0)]&&!s.memo[R.id(r[3],0)]&&!R.gateReq(s,r).length)
 const hint=available.length?available.slice(0,3).map(r=>note(R.lands[r[3]]+'   ·   '+gateName(r[2])+' on '+R.roomName(r[0],r[1])+' in '+R.lands[r[0]])).join(''):note('Consult the world map for open crossings.')
 show(span(R.count(s)+' bells restored')+'<h2>'+R.trophies[t]+'</h2><p class="dia">'+R.effects[t]+'</p>'+hint+row(main('World map',()=>{g.enter(...s.where);world(available[0]?.[3]??t)})+btn('Return',()=>g.enter(...s.where))),null)
}
function twilight(){
 const fight=()=>{g.s.threshold=true;g.s.reveal=false;g.enter(11,14,0,true)}
 dialog('The last bell','A voice beneath the altar','“You came to kill Lucifer. I only held the lamp.”',()=>{
  dialog('The twelfth toll','Ader','The throne is empty. From the soles of your boots a second figure rises. Your height. Your scar. The chain in its hand has every link you earned.',()=>{
   dialog('A voice you know','“Who carried you?”','“I was the Hound when you were afraid. The Bull when you were angry. The Stag when you wanted to be left alone. You gave us names so you could hunt us.”',fight,'Face the last guardian',2)
  })
 })
}
function ending(){
 const s=g.s;Music.theme('hush')
 dialog('Silence','The chain falls.','You lift the last link to strike. The other hand rises with yours. Instead, you let the chain go. For the first time, the figure does something different.',()=>{
  dialog('Ader','“Stay.”','It takes your hand. Twelve bells sound together, then resolve into a small, insistent noise.',()=>{
   reset()
   const end=()=>{reset();show(span('The twelve bells')+'<h2>Vesperfall</h2><p class="dia">For a while he sits there, the phone ringing. Then he picks it up. <br>“Hey. It’s me. Can we talk?”</p>'+note(elapsed(s)+' · '+Object.keys(s.done).length+' roads cleared · '+Object.values(s.memo).filter(m=>m.cache).length+' caches · '+Object.values(s.quest).filter(i=>i===3).length+' vows kept')+note('Ader’s journal is now in Relics & vows.')+row(main('Explore further',()=>g.enter(...s.where))+btn('Title screen',title)),null)}
   show('<div class="last"><div class="wake"><p class="dia">Ader wakes up.</p>'+main('Epilogue',end)+'</div></div>',null,'finale')
  },'Open your eyes',2)
 })
}
return {title,loaded,failed,on:active,off,key,atlas,pause,crossback,prize,gates,challenge,shrine,intro,talk,dialog,lost,won,twilight,ending}
})()
