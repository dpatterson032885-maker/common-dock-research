// The Last Lamplighters • battle presentation. Vale resolves every action.
const Duel=(()=>{
'use strict';
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const percent=(v,max)=>Math.max(0,Math.min(100,100*v/max)).toFixed(2)+'%';
const icon=i=>'<i class="command-icon" aria-hidden="true" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*100+'%"></i>';
const colors=['#ffad7a','#7ad9ff','#c4adff','#ffdf8f'];
const traits={
 'Armored':'Resists ordinary physical hits. Break its armor or use magic.',
 'Venom':'An unguarded hit poisons for three rounds. Healing magic or Clearwater removes venom.',
 'Strikes twice':'Attacks the displayed target and the next standing hero.',
 'Drains life':'Absorbs HP when its attacks land.',
 'Spellcaster':'Can cast a spell against the entire party.',
 'Keeper':'Its weakness changes every three rounds. Watch the element.'
};
let stage,celebration,root,b,config,menu,focus,choice,options,columns,locked,auto,quick=false,timer,detail=-1,line='',tip='',acting=-1;
const el=q=>root.querySelector('.d-'+q);
const live=()=>b.foes.filter(e=>e.hp>0);
const active=()=>b.fighters[b.active];
// Preserve the same letter in the target list, status panel and action banner.
function foeName(e){
 const group=b.foes.filter(x=>x.name===e.name);
 return group.length>1?e.name+' '+String.fromCharCode(65+group.indexOf(e)):e.name
}
const intent=e=>{
 if(e.stun)return 'Staggered';
 if(e.heavy)return e.move+' · All';
 const target=b.fighters.find(f=>f.id===e.target&&f.hero.hp)||b.fighters.find(f=>f.hero.hp);
 const covered=b.fighters.find(f=>f.id===b.shield&&f.hero.hp);
 return e.move+' › '+(e.all?'All':(covered||target)?.name||'—')+(e.trait==='Strikes twice'&&!e.all?' +1':'')
};
function begin(s,o,hooks){
 clearTimeout(timer);stage?.destroy();celebration?.destroy();celebration=null;
 b=Vale.start(s,o);config=hooks;
 if(hooks.practice){
  const strength=hooks.exhibition?75.3/(65+10.3*b.lvl)/(1+b.c*.025):1;
  b.lvl=s.level;
  for(const e of b.foes){e.hp=e.max=Math.round(e.max*15*strength);e.atk=40}
 }menu='root';choice=null;focus=0;locked=auto=false;acting=detail=-1;line=tip='';
 root=document.getElementById('duel');
 const scene=b.c%3*50+'% '+Math.floor(b.c/3)*50+'%';
 root.innerHTML='<div class="d-wrap"><div class="d-stage"><div class="d-vista" style="background-position:'+scene+'"></div>'+
  '<div class="d-fog"></div><canvas aria-hidden="true" class="d-scene"></canvas><div class="d-spots"></div><div class="d-mast"><div class="d-round"></div><div class="d-news" aria-live="polite"></div><div class="d-tools">'+
  '<button type="button" data-duel="speed" aria-label="Battle speed"></button>'+
  (b.boss?'<button type="button" data-duel="inspect" title="Inspect enemy (I)">Intel</button>':'<button type="button" data-duel="auto" title="Use normal attacks automatically (Q)"></button>')+
  ((document.fullscreenEnabled||document.webkitFullscreenEnabled)?'<button type="button" data-expand data-duel="display" title="'+(document.fullscreenElement||document.webkitFullscreenElement?'Exit full screen':'Full screen')+' (F)" aria-label="'+(document.fullscreenElement||document.webkitFullscreenElement?'Exit full screen':'Full screen')+'">'+document.getElementById('fs').innerHTML+'</button>':'')+
  '</div></div></div>'+
  '<div class="d-caption"></div><div class="d-deck"><div class="d-allies"></div><div class="d-controls"></div><div class="d-foes"></div></div><div class="d-examine" hidden></div></div>';
 stage=BattleStage.mount(root,b);
 root.onclick=click;root.onpointermove=hover;
 observer?.disconnect();observer?.observe(root);
 render();return b
}
function tools(){
 root.querySelector('[data-duel=speed]').textContent=quick?'×2':'×1';
 const btn=root.querySelector('[data-duel=auto]');
 if(btn){btn.textContent=auto?'Stop':'Auto';btn.setAttribute('aria-pressed',String(auto))}
}
function news(){
 const heavy=live().find(e=>e.heavy&&!e.stun);
 const status=[b.wall?'Shield '+b.wall:'',b.song?'Song '+b.song:''].filter(Boolean).join(' · ');
 const alert=heavy?'Interrupt with '+heavy.interrupt+' '+Vale.elements[heavy.weak]+' hit'+(heavy.interrupt===1?'':'s')+' or defend':'';
 const tell=Vale.tell(b,live()[0]);
 const info=line||alert||tell||status||(auto?'Auto · normal attacks':config.practice?Book.chapters[b.c].dungeon:(b.z==='main'?Book.chapters[b.c].dungeon:Book.chapters[b.c].quests['abc'.indexOf(b.z)]?.dungeon)||Book.chapters[b.c].hub);
 el('round').innerHTML='Round '+String(b.round).padStart(2,'0')+' <small>Lv '+b.lvl+'</small>';
 el('news').className='d-news'+(alert&&!line?' d-alarm':'');
 el('news').textContent=info;el('news').title=info
}
function inspect(i){
 detail=i;
 const node=el('examine');node.hidden=i<0;
 if(i<0)return;
 const e=b.foes[i];
 node.innerHTML='<button type="button" data-duel="close" class="d-x" aria-label="Close details">×</button>'+
  '<strong>'+esc(foeName(e))+' · '+e.hp+'/'+e.max+' HP</strong>'+
  (e.chief?'<p class="d-secret"><b>'+Vale.tells[b.c][0]+'</b> · '+Vale.tells[b.c][1]+'</p>':'')+
  '<p>'+esc(e.trait)+' · '+esc(traits[e.trait]||'')+'</p>'+
  '<p>Weak to <b style="color:'+colors[e.weak]+'">'+Vale.elements[e.weak]+'</b> · '+esc(intent(e))+'</p>'+
  (e.master?'<p>Every third round, land two weak-point hits to stop the heavy attack. It grows stronger below half HP.</p>':'')+
  (e.cd?'<p>Resists delay for '+e.cd+' more rounds.</p>':'')
}
function makeMenu(){
 const h=active()||b.fighters[0],s=b.s,options=[];
 const add=(name,about,v,sub='',off=false,extra={})=>options.push({name,about,v,sub,off,...extra});
 if(!h)return options;
 if(menu==='root'){
  add('Fight','Strike one foe and recover 2 MP.','fight');
  add('Magic','Use '+Vale.calling(b.s,h.hero.job)+' abilities.','skills');
  add('Item','Use something from the party bag.','bag');
  add('Defend','Block most damage and recover 18% MP.','defend');
  add('Run',b.boss?'This fight cannot be escaped.':'Leave without rewards.','run','',b.boss);
  add('Light','At 100%, heal the party and strike every foe.','light',s.light+'%',s.light<100)
 }else if(menu==='skills'){
  Vale.learned(s,h.hero.job).filter(k=>k.level<=s.level).forEach(k=>{
   const cost=Vale.cost(h,k),noTarget=k.target==='dead'&&!b.fighters.some(f=>!f.hero.hp);
   const el=Vale.element(k.kind),strong=el>=0&&live().some(e=>e.weak===el);
   add(k.name,noTarget?'No fallen companions.':cost>h.hero.mp?'Not enough MP. '+k.desc:k.desc,k,cost+' MP',cost>h.hero.mp||noTarget,{color:colors[el],strong})
  })
 }else if(menu==='bag'){
  Vale.items.forEach(([name,desc],i)=>add(name,desc,i,'×'+s.items[i],!s.items[i]))
 }else if(menu==='foe'){
  live().forEach(e=>add(foeName(e),intent(e),e.id,Vale.elements[e.weak],false,{color:colors[e.weak]}))
 }else if(menu==='ally'){
  b.fighters.forEach(f=>{
   const id=f.id,p=f.hero,revive=choice===2||choice?.target==='dead';
   const off=revive?!!p.hp:!p.hp||choice===0&&p.hp>=f.hp||choice===1&&p.mp>=f.mp||choice===3&&p.hp>=f.hp&&!f.poison;
   const mana=choice===1;
   add(f.name,p.hp?'HP '+p.hp+'/'+f.hp+' · MP '+p.mp+'/'+f.mp:'Fallen',id,mana?p.mp+'/'+f.mp+' MP':p.hp+'/'+f.hp+' HP',off)
  })
 }
 return options
}
function meter(v,max,old){
 const lost=old>v;
 return '<span class="d-meter'+(lost?' loss':'')+'"'+(lost?' style="--lost:'+percent(old,max)+'"':'')+'><i style="width:'+percent(v,max)+'"></i></span>'
}
function field(before){
 const pick=options[focus]?.v;
 el('foes').innerHTML=b.foes.map(e=>{
  const id=e.id,art=e.chief?Art.sprite('boss',b.c):Art.sprite('foe',e.idx);
  const selected=(menu==='foe'&&id===pick)||acting===id;
  const status=[e.stun?'Stunned':'',e.venom?'Venom':'',e.broke?'Break':'',e.phase?'Fury':''].filter(Boolean).join(' · ');
  const level=e.chief?' chief':e.master?' master':'';
  if(!e.hp)return '';
  return '<button type="button" data-duel="foe" data-i="'+id+'" aria-label="'+esc(foeName(e))+' · '+e.hp+' HP, weak to '+Vale.elements[e.weak]+'" class="d-foe'+level+
    (selected?' aim':'')+(!e.hp?' fallen':'')+(acting===id?' dive':'')+'" style="--el:'+colors[e.weak]+';--phase:-'+id*.57+'s">'+
    '<span class="d-body"><span class="d-sprite" style="'+art+'"></span></span>'+

    '<span class="d-plaque"><strong><span>'+esc(foeName(e))+'</span> <small>'+e.hp+'/'+e.max+'</small></strong>'+
    meter(e.hp,e.max,before?.['e'+id]?.hp)+
    '<span class="d-blurb"><b>'+Vale.elements[e.weak]+'</b><span class="'+(e.heavy?'warn':'')+'">'+esc(intent(e))+'</span></span>'+(status?'<span class="d-debuff">'+status+'</span>':'')+'</span></button>'
 }).join('');
 el('foes').dataset.count=live().length;
 el('allies').innerHTML=b.fighters.map((f,j)=>{
  const p=f.hero;
  const dis=menu==='ally'&&options[j]?.off;
  const flags=[f.poison?'Venom':'',f.guard===2?'Riposte':f.guard?'Guard':'',b.shield===f.id?'Cover':''].filter(Boolean).join(' ');
  return '<button type="button" data-duel="ally" data-i="'+f.id+'" class="d-hero'+(j===b.active&&!b.result&&!locked?' current':'')+(menu==='ally'&&f.id===pick?' aim':'')+(!p.hp?' fallen':'')+(dis?' dim':'')+'">'+
   '<span class="d-face" style="'+Art.sprite('hero',f.id,Vale.rank(b.s,f.id))+'"></span>'+
   '<span class="d-readout"><strong>'+esc(f.name)+' <small class="'+(flags?'buff':'')+'">'+(!p.hp?'Fallen':flags||Vale.calling(b.s,p.job))+'</small></strong>'+
   ['hp','mp'].map(k=>'<span class="d-stat '+k+'"><b>'+k.toUpperCase()+'</b>'+meter(p[k],f[k],before?.['h'+f.id]?.[k])+'<span>'+p[k]+'<small>/'+f[k]+'</small></span></span>').join('')+
   '</span></button>'
 }).join('')
}
function caption(){
 const h=active(),title=locked?(acting>=0?'Enemy phase':'Party phase'):menu==='skills'?'Magic':menu==='bag'?'Items':menu==='foe'||menu==='ally'?'Target':(h?h.name+' · '+Vale.calling(b.s,h.hero.job):'Round '+b.round);
 const text=tip||(locked?'':options[focus]?.about||'');
 el('caption').innerHTML=(menu!=='root'&&!locked?'<button type="button" data-duel="back">‹ Back</button>':'')+'<strong>'+esc(title)+'</strong><span>'+esc(text)+'</span>';
 if(!locked)stage.aim(menu,options[focus]?.v)
}
function mark(){
 for(const n of root.querySelectorAll('[data-duel=action]'))n.classList.toggle('chosen',+n.dataset.i===focus);
 if(menu==='foe'||menu==='ally')for(const n of root.querySelectorAll('[data-duel='+menu+']'))n.classList.toggle('aim',+n.dataset.i===options[focus]?.v);
 caption()
}
function render(before){
 tools();news();
 options=makeMenu();
 if(focus<0||focus>=options.length)focus=0;
 if(options[focus]?.off)focus=Math.max(0,options.findIndex(op=>!op.off));
 field(before);caption();
 const node=el('controls');
 node.className='d-controls '+menu+(locked?' blocked':'');
 node.innerHTML=options.map((op,i)=>'<button type="button" data-duel="action" data-i="'+i+'" class="'+
  [i===focus?'chosen':'',op.strong?'strong':'',op.v==='light'&&!op.off?'ready':''].join(' ')+'" aria-disabled="'+!!(op.off||locked)+'" title="'+esc(op.about)+'" style="--el:'+(op.color||'#ffd98c')+'">'+
  (menu==='root'?icon(i):'')+'<span>'+esc(op.name)+'</span>'+(op.sub?'<small>'+esc(op.sub)+'</small>':'')+'</button>').join('');
 layout()
}
function layout(){
 if(!b)return;
 const count=options.length,node=el('controls');
 const portrait=root.clientHeight*1.2>root.clientWidth;
 columns=Math.max(1,Math.min(count,menu==='root'&&portrait?3:2));
 node.style.setProperty('--cols',columns);
 node.style.setProperty('--rows',Math.max(1,Math.ceil(count/columns)));
}
const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(layout);

function wait(ms,fn){
 clearTimeout(timer);
 timer=setTimeout(fn,Math.round(ms*(auto?.36:quick?.54:1)))
}
function actionName(v){
 return typeof v==='number'?Vale.items[v][0]:v.name||({fight:'Fight',light:'Light burst',run:'Retreat',defend:'Defend'})[v]
}
// Resolve combat once, then reveal the resulting changes at the hit frame.
// Actor IDs are stable across a party swap. Monster IDs are encounter slots.
function snapshot(){
 const state={};
 for(const f of b.fighters)state['h'+f.id]={hp:f.hero.hp,mp:f.hero.mp,guard:f.guard,poison:f.poison};
 for(const e of b.foes)state['e'+e.id]={hp:e.hp,venom:e.venom,stun:e.stun};
 return state
}
function animate(before,actor,kind,targets,next,extra={}){
 const events=b.events.splice(0),after=snapshot(),labels=[];
 const add=(id,text,color)=>labels.push({id,text,color});
 const hits=[];
 for(const ev of events){
  const hostile=['foe','weak','flare','bloom','counter'].includes(ev.tag);
  const id=(hostile?'e':'h')+ev.id;
  const heal=ev.tag==='bloom',riposte=ev.tag==='counter',dot=ev.text.includes('venom');
  if(ev.tag==='hurt'&&!dot)hits.push(id);
  if(!ev.n&&ev.tag==='weak')add(id,'Stagger','#ffdb80');
  if(!ev.n||ev.tag==='heal')continue;
  const prefix=dot?'Venom ':riposte?'Riposte ':ev.text.includes('Critical!')?'Crit ':ev.tag==='weak'?'Weak ':'';
  add(id,prefix+(heal?'+':'−')+ev.n,dot?'#d6ff83':riposte?'#ffd79d':heal?'#7dffc0':ev.tag==='hurt'?'#ffb39e':prefix?'#ffe285':'#fffce8')
 }
 for(const f of b.fighters){
  const id='h'+f.id,dh=after[id].hp-before[id].hp,dm=after[id].mp-before[id].mp;
  if(dh>0)add(id,'+'+dh+' HP','#85ffd1');
  if(dm>0&&!(kind==='fight'&&id===actor))add(id,'+'+dm+' MP','#8bdcff');
  if(dm<0&&actor?.[0]==='e')add(id,'−'+(-dm)+' MP','#a8b5ff');
  if(!before[id].poison&&after[id].poison)add(id,'Venom','#d9ff90')
 }
 const flag=({cover:'Cover',defend:'Guard',counter:'Riposte',wall:'Shield',song:'March',echo:'Refrain',fort:'Shield',snare:'Snare',poison:'Venom',crush:'Break'})[kind];
 if(flag)for(const id of targets)if(kind!=='snare'||after[id].stun)add(id,flag,'#9aeeff');
 const parity=events.filter(e=>e.tag==='counter').map(e=>'h'+e.from);
 const job=actor?.[0]==='h'?b.fighters.find(f=>'h'+f.id===actor).hero.job:-1;
 const fx={actor,job,kind,targets,hits,parity,labels,before,after,...extra};
 const strike=()=>{config.sound(kind==='run'||kind==='defend'?'confirm':actor?.[0]==='e'||kind==='tick'?'hurt':kind==='fight'?'attack':labels.some(l=>l.text.endsWith('HP'))?'heal':'spell');
   tip=events.at(-1)?.text||line;render(before)};
 tip=targets.length===1?(targets[0].startsWith('e')?foeName(b.foes[+targets[0].slice(1)]):b.fighters.find(f=>'h'+f.id===targets[0])?.name)||'':'';
 news();caption();el('controls').classList.add('blocked');
 for(const button of root.querySelectorAll('[data-duel=action]'))button.setAttribute('aria-disabled','true');
 const duration=kind==='tick'?580:kind==='run'?650:kind==='fight'?890:kind==='burst'||extra.heavy?1480:actor?.[0]==='e'?850:1100;
 stage.play(fx,()=>auto?2.85:quick?2:1,duration,strike,next)
}
function perform(v,target){
 if(locked||!active()||b.result)return;
 const h=active(),before=snapshot(),id='h'+h.id;
 b.events.length=0;
 if(!Vale.act(b,v,target)){tip='Choose a different target.';caption();return}
 locked=true;menu='root';focus=0;choice=null;tip='';line=h.name+' · '+(v==='fight'?Vale.gear(b.s,h.id,'weapon'):actionName(v));
 const kind=typeof v==='number'?['heal','mana','life','heal','cake','bomb'][v]:v.kind||(v==='light'?'burst':v);
 const targets=b.events.filter(e=>['foe','weak','flare'].includes(e.tag)).map(e=>'e'+e.id);
 if(v.target==='all'||v===4||v==='light')targets.push(...b.fighters.map(f=>'h'+f.id).filter(k=>before[k].hp||afterAlive(k)));
 else if(!targets.length&&kind!=='run')targets.push('h'+target);
 function afterAlive(k){return b.fighters.find(f=>'h'+f.id===k).hero.hp>0}
 animate(before,id,kind,targets,proceed,{spell:v.name||'',item:typeof v==='number'})
}
function proceed(){
 if(b.result){
  const done=b,handler=config.onEnd;
  clearTimeout(timer);observer?.disconnect();root.onclick=root.onpointermove=null;
  stage.destroy();stage=null;
  const finish=skipped=>{
   if(b!==done)return;
   celebration=null;b=null;root.onclick=null;root.innerHTML='';handler(done,skipped)
  };
  if(done.result!=='won'){finish(false);return}
  const rewards=config.onVictory?.(done);
  celebration=Victory.show(root,done,rewards,auto||quick,finish);
  root.onclick=celebration.skip;return
 }
 if(!active()){enemy(0);return}
 menu='root';focus=0;locked=false;line=tip='';render();
 if(auto)wait(285,()=>{if(auto&&!locked)perform('fight',live()[0].id)})
}
function enemy(n){
 while(n<b.foes.length&&!b.foes[n].hp)n++;
 const before=snapshot();
 if(n>=b.foes.length||!b.fighters.some(f=>f.hero.hp)){
  acting=-1;b.events.length=0;Vale.newRound(b);
  if(b.events.length){line='Venom';animate(before,null,'tick',b.events.map(e=>'h'+e.id),proceed)}
  else proceed();return
 }
 const e=b.foes[n];acting=e.id;line=foeName(e)+' · '+(e.stun?'Staggered':e.move);tip='';
 b.events.length=0;Vale.enemyAct(b,e);
 const targets=b.events.filter(ev=>ev.tag==='hurt').map(ev=>'h'+ev.id);
 let kind=e.heavy?['briar','water','crush','prism','sun','fire','doom','true','eclipse'][b.c]:
  e.chief?'claw':['claw','claw','poison','water','claw','air','water','crush','crush','briar','poison','briar','claw','air','light','fire','air','fire','doom','claw','snare','sun','true','prism','water','light','snare'][e.idx];
 if(!targets.length){kind='tick';targets.push('e'+e.id);line=foeName(e)+(e.stun?' · Staggered':' · Venom')}
 animate(before,'e'+e.id,kind,targets,()=>enemy(n+1),{heavy:e.heavy,move:e.move})
}

function show(next,index=0){
 menu=next;focus=index;tip=line='';config.sound('confirm');render()
}
function back(){
 if(detail>=0){inspect(-1);return}
 if(locked)return;
 if((menu==='foe'||menu==='ally')&&typeof choice==='object'&&choice)show('skills',Vale.learned(b.s,active().hero.job).filter(k=>k.level<=b.s.level).indexOf(choice));
 else if(menu==='ally'&&typeof choice==='number')show('bag',choice);
 else if(menu!=='root')show('root',menu==='skills'?1:menu==='bag'?2:0)
}
function select(i){
 if(locked||!options[i])return;
 const op=options[i],v=op.v;
 focus=i;tip='';
 if(op.off){tip=op.about;mark();return}
 if(menu==='foe'||menu==='ally'){perform(choice,v);return}
 if(v==='skills'||v==='bag'){show(v);return}
 choice=v;
 if(v==='fight'||v.target==='one'){
  if(live().length===1)perform(v,live()[0].id);
  else show('foe');
  return
 }
 if(typeof v==='number'&&v<4||['dead','ally'].includes(v.target)){
  const allies=b.fighters;
  const valid=allies.filter(f=>(v===2||v.target==='dead')?!f.hero.hp:f.hero.hp);
  const metric=f=>v===1?f.hero.mp/f.mp:f.hero.hp/f.hp;
  const best=valid.sort((x,y)=>metric(x)-metric(y))[0];
  show('ally',allies.indexOf(best));return
 }
 perform(v,active().id)
}
function toggleAuto(){
 if(b.boss||b.result)return;
 auto=!auto;tools();inspect(-1);
 if(!locked){
  clearTimeout(timer);menu='root';focus=0;tip=line='';render();
  if(auto)perform('fight',live()[0].id)
 }
}
function click(event){
 const node=event.target.closest('[data-duel]');if(!node||!b)return;
 const type=node.dataset.duel,i=Number(node.dataset.i);
 if(type==='display'){node.blur();document.getElementById('fs').click();return}
 if(type==='speed'){quick=!quick;tools();return}
 if(type==='auto'){toggleAuto();return}
 if(locked||auto)return;
 if(detail>=0){inspect(-1);return}
 if(type==='inspect'){inspect(live()[0].id);return}
 if(type==='back')back();
 else if(type==='action')select(i);
 else if(type===menu)select(options.findIndex(op=>op.v===i));
 else if(type==='foe'&&b.foes[i].hp)inspect(i)
}
function hover(event){
 if(!b||locked||auto||detail>=0||event.pointerType!=='mouse')return;
 const node=event.target.closest('[data-duel=action]');
 if(node&&focus!==Number(node.dataset.i)){focus=Number(node.dataset.i);tip='';mark()}
}
function key(e){
 if(!b||e.ctrlKey||e.metaKey||e.altKey)return false;
 const k=e.key.toLowerCase();
 if(!['arrowup','arrowdown','arrowright','arrowleft','a','w','s','d','enter',' ','escape','backspace','z','x','q','i','e','shift','1','2','3','4','5','6','7','8','9'].includes(k))return false;
 e.preventDefault();
 if(e.repeat&&!k.startsWith('arrow'))return true;
 if(celebration){
  if(['enter',' ','z','e','escape','x','backspace'].includes(k))celebration.skip();
  return true
 }
 if(k==='q'){toggleAuto();return true}
 if(k==='shift'&&!e.repeat){quick=!quick;tools();return true}
 if(auto||locked)return true;
 if(detail>=0){
  const ids=live().map(f=>f.id);
  if(k.startsWith('arrow'))inspect(ids[(ids.indexOf(detail)+(k==='arrowleft'||k==='arrowup'?-1:1)+ids.length)%ids.length]);
  else inspect(-1);
  return true
 }
 const n=options.length;
 if(!n)return true;
 if(k==='i')inspect(menu==='foe'?options[focus].v:live()[0].id);
 else if(k==='escape'||k==='x'||k==='backspace')back();
 else if(['enter',' ','z','e'].includes(k))select(focus);
 else if(/^[1-9]$/.test(k))select(Number(k)-1);
 else{
  const step=columns>=n?1:columns;
  const delta={arrowup:-step,arrowdown:step,arrowright:1,arrowleft:-1,a:-1,d:1,w:-step,s:step}[k];
  if(delta){focus=(focus+delta+n)%n;tip='';mark()}
 }
 return true
}
return {begin,key}
})();
