// The Last Lamplighters · progression, equipment, and turn resolution
const Vale=(()=>{
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),r=Math.round;
const jobs=[
 ['Warden','Heavy guard · protection','sword','plate',1.34,1.02,.75,.8],
 ['Fencer','Quick strikes · critical hits','sabre','mail',1.02,1.24,.73,.85],
 ['Mender','Healing · revival','crook','mantle',.92,.78,1.16,1.32],
 ['Weaver','Elemental magic · crowds','staff','robes',.84,.76,1.36,1.31],
 ['Ranger','Traps · venom','bow','leathers',1,1.12,.95,1],
 ['Minstrel','Team buffs · recovery','harp','coat',.97,.91,1.06,1.16]
].map(([name,role,arm,coat,hp,atk,mag,mp])=>({name,role,arm,coat,hp,atk,mag,mp}));
const gifts=['First hit each battle deals +45%','Takes 14% less damage','Extra 20% gold while in the party','Healing skills restore 30% more','Party recovers 8% HP after combat','Magic costs 1 less MP'];
const items=[
 ['Rose tonic','Restore 55% HP',12],['Bluebell tea','Restore 55% MP',19],['Ember salt','Revive with 65% HP',38],['Clearwater','Restore all HP and clear venom',44],['Starcake','Restore 40% HP and MP to the party',95],['Flashpot','Blaze damage to all foes',32]
];
const sets=['Hearth','Saltglass','Hoarfrost','Jade','Daybreak','Volcanic','Regal','Astral','Abyssal'];
const foes=['Wickmouse','Brambleboar','Bell Moth','Lamprey Imp','Wreck Crab','Veil Jelly','Rimewing','Ore Eater','Frostguard','Thorn Nun','Dew Toad','Mask Orchid','Dune Viper','Brass Scarab','Sand Caller','Cinder Hound','Bellows Bat','Crucible','Page Wraith','Candle Knight','Crypt Spider','Lens Owl','Star Ray','Orbit Mage','Mourning Eel','Moon Husk','Pearl Widow'];
const bossMoves=['Antler crown','Undertow','Toll of iron','Glass rain','Still noon','Chorus of ash','Royal decree','Falling orrery','Last midnight'];
const attacks=['Bite','Briar charge','Wing dust','Riptide','Claw','Nettle net','Ice lance','Ore crush','Hammer','Thornlash','Sour dew','Foxglove','Fang','Sandstorm','Sun needle','Coal breath','Hot gust','Smelt','Whisper','Red blade','Silk snare','Lens flare','Starburst','Moon arc','Shiver','Broken pearl','Night silk'];
const traits=['Strikes twice','Armored','Venom','Drains life','Armored','Spellcaster','Spellcaster','Strikes twice','Armored','Drains life','Venom','Spellcaster','Venom','Armored','Spellcaster','Strikes twice','Drains life','Armored','Spellcaster','Armored','Venom','Drains life','Strikes twice','Spellcaster','Venom','Armored','Drains life'];
const elements=['Flame','Tide','Storm','Light'];
const skills=[
 ['Cinder edge|3|fire|one|1.48|Flame strike','Stand fast|4|cover|self|0|Take hits for allies at half damage this round','Rampart|8|wall|all|0|Halve party damage for two rounds','Hammerfall|10|crush|one|2.8|Strike and break armor','Dawn arc|14|light|foes|1.7|Light against every foe','Bastion|17|fort|all|0|Shield and heal the party','Fault line|23|crush|foes|2.4|Shatter every armor','First watch|28|sun|one|5|Devastating light blow'],
 ['Riposte|3|counter|self|0|Block and retaliate this round','Wind cut|4|air|one|1.65|Storm slash','Shred|7|crush|one|1.85|Weaken armor for three rounds','Fire whirl|9|fire|foes|1.35|Flame against all','Blood rose|12|drain|one|2.7|Steal health','Gale wheel|16|air|foes|2|Storm against all','Last word|19|doom|one|3.6|Double below 30% enemy HP','Silver rain|25|water|foes|3|Tide strikes all'],
 ['Mend|3|heal|ally|.53|Heal a companion','Ray|4|light|one|1.65|Light spell','Spring|8|heal|all|.32|Heal all survivors','Rekindle|10|life|dead|.6|Revive one ally','Moonwell|13|water|foes|1.7|Tide against all','Sanctuary|14|fort|all|0|Heal and shield all','Sunbeam|20|light|foes|2.6|Light against all','Homecoming|34|rebirth|all|.85|Revive and heal everyone'],
 ['Spark|3|fire|one|1.8|Flame spell','Rain|5|water|foes|1.03|Tide against all','Forked sky|7|air|foes|1.31|Storm against all','Wildfire|10|fire|foes|1.68|Flame against all','Deep current|12|water|one|3.1|Heavy tide spell','Thunderhead|16|air|one|3.75|Heavy storm spell','Prism|22|light|foes|2.32|Light against all','Nova|30|true|foes|3.42|Ignore defenses'],
 ['Briar|3|poison|one|1.34|Venom for three rounds','Spray|4|water|one|1.63|Tide arrow','Pin down|7|snare|one|1.5|Delay its next action','Volley|9|air|foes|1.3|Storm against all','Viper nest|12|poison|foes|1.55|Venom against all','Fire hawk|16|fire|one|3.35|Heavy flame arrow','Daybreak|20|light|foes|2.35|Light against all','Fell beast|25|doom|one|4.5|Double below 30% enemy HP'],
 ['March|4|song|all|0|Party attack and magic up for three rounds','Ripple|4|water|one|1.66|Tide spell','Roundelay|7|heal|all|.24|Heal all survivors','Rattle|8|crush|foes|1.15|Shatter every armor','Hush|11|snare|one|2.1|Delay its next action','Firesong|15|fire|foes|1.95|Flame against all','Refrain|16|echo|all|0|Restore allies’ MP and boost power','Matins|28|rebirth|all|.62|Revive and heal everyone']
].map(list=>list.map((str,i)=>{
 const [name,cost,kind,target,power,desc]=str.split('|');
 return {name,cost:+cost,kind,target,power:+power,desc,level:[1,3,6,10,15,21,29,38][i]}
}));
// The sixth dawn changes all six callings, including the two in reserve.
// Deriving this from story progress also upgrades older journeys on load.
const titles=['Dawnshield','Roseblade','Lifekeeper','Starweaver','Thornwatch','Sunsinger'];
const marks=['#8ccfff','#ff897c','#ffefc0','#dbacff','#8bf3b3','#ffd275'];
const growth=[[22,10,12,8,9],[12,12,21,8,4],[14,20,8,18,5],[10,22,8,21,4],[14,12,18,12,6],[14,18,12,16,6]];
const advanced=s=>!!s?.choices&&s.choices.filter(v=>v===0||v===1).length>=6;
const rank=(s,id)=>advanced(s)?s.heroes[id].job:-1;
const calling=(s,job)=>advanced(s)?titles[job]:jobs[job].name;
const arts=[
 ['Sunhold',24,'fort','all',.38,'Heal the party and halve damage for three rounds.'],
 ['Red thorn',24,'drain','one',4.7,'Drain one foe and split its armor.'],
 ['First rain',29,'rebirth','all',.72,'Revive and heal everyone. Cleanse venom and shield the party.'],
 ['Starfall',29,'light','foes',3.55,'Rain light on all foes and gain 15 lamp charge.'],
 ['Wild hunt',23,'snare','foes',2.16,'Poison all foes and delay those ready to be snared.'],
 ['Sunrise',20,'echo','all',.27,'Heal, empower the party and refill companions’ MP.']
].map(([name,cost,kind,target,power,desc],job)=>({name,cost,kind,target,power,desc,job,level:1}));
function learned(s,job){return advanced(s)?[arts[job],...skills[job]]:skills[job]}
const element=k=>({fire:0,water:1,air:2,light:3,sun:3})[k]??-1;
const relics=()=>Book.chapters.flatMap(c=>c.quests.map(q=>q.reward));
const charms=['+22% HP','+20% MP','+16% attack','+16% magic','+12% defense','+10% attack and magic','+22% HP and MP','+12% attack and defense','+16% magic and MP','+26% MP','+15% defense','+23% attack','+23% magic','+16% HP and defense','+15% to all stats','+6% attack','+6% magic'];
const charmStats=[[22],[0,20],[0,0,16],[0,0,0,16],[0,0,0,0,12],[0,0,10,10],[22,22],[0,0,12,0,12],[0,16,0,16],[0,26],[0,0,0,0,15],[0,0,23],[0,0,0,23],[16,0,0,0,16],[15,15,15,15,15],[0,0,6],[0,0,0,6]];
function charmID(index){return index>=27?index-12:index<0?-1:relics().slice(0,index+1).filter(a=>a.type==='charm').length-1}
function charmDesc(index){return charms[charmID(index)]||'None'}
function stats(s,id,h=s.heroes[id]){
 const j=jobs[h.job],l=s.level;
 const e=charmStats[charmID(h.charm)]||[],rise=advanced(s)?growth[h.job]:[];
 const boost=i=>(1+(e[i]||0)/100)*(1+(rise[i]||0)/100);
 const weapon=h.weapon===-2?.93:h.weapon<0?1.43:1+.038*h.weapon;
 const arcane=h.weapon===-2?1.1:weapon,reed=h.armor===-2;
 const armor=reed?1:h.armor<0 ? .70:1-.028*h.armor;
 const hp=r((90+14*l)*j.hp*boost(0)*(reed?.94:1)),mp=r((22+l*2.5)*j.mp*boost(1)*(reed?1.12:1));
 return {hp,mp,atk:r((21+3*l)*j.atk*boost(2)*weapon),mag:r((21+3*l)*j.mag*boost(3)*arcane),def:armor*(1-(rise[4]||0)/100)*(1-(e[4]||0)/100)*(id===1?.86:1)*(h.job===0?.87:1)}
}
function gear(s,i,k,rank=s.heroes[i][k]){
 const h=s.heroes[i];
 if(k==='charm')return rank<0?'Empty':rank===27?'Amber sunstone':rank===28?'Moonstone drop':relics()[rank].name;
 if(rank===-1)return '✧ '+relics().find(q=>q.hero===i&&q.type===k).name;
 const material=rank===-2?(k==='weapon'?'Wisp':'Moonreed'):sets[rank];
 return material+' '+jobs[h.job][k==='weapon'?'arm':'coat']
}
// Journeys from before the armory retained just the equipped tier. Record it
// before the first swap. Quest rewards are always derived from quest state.
function owned(s,i,k){
 const h=s.heroes[i];
 if(!h)return [];
 const earned=relics().map((r,n)=>s.quests[n]===2&&r.type===k&&(k==='charm'||r.hero===i)?n:-1).filter(n=>n>=0);
 if(k==='charm')return [-1,...earned,27,28];
 if(k!=='weapon'&&k!=='armor')return [];
 const tiers=new Set(h.forged?.[k]||[]);
 if(h[k]>0)tiers.add(h[k]);
 return [...(earned.length?[-1]:[]),...[...tiers].sort((a,b)=>b-a),0,-2]
}
function rememberKit(h){
 h.forged??={weapon:[],armor:[]};
 for(const k of ['weapon','armor'])if(h[k]>0&&!h.forged[k].includes(h[k]))h.forged[k].push(h[k])
}
function wear(s,i,k,rank){
 if(!owned(s,i,k).includes(rank))return false;
 const h=s.heroes[i];rememberKit(h);
 if(k==='charm'&&rank>=0)for(const peer of s.heroes)if(peer.charm===rank)peer.charm=-1;
 h[k]=rank;recover(s,false);return true
}
function forge(s,i,k,rank){
 if(!s.heroes[i]||!['armor','weapon'].includes(k)||!Number.isInteger(rank)||rank<1||rank>=sets.length||owned(s,i,k).includes(rank))return false;
 const h=s.heroes[i];rememberKit(h);h.forged[k].push(rank);
 if(h[k]!==-1&&h[k]<rank)wear(s,i,k,rank);
 return true
}
function recover(s,full=true){
 for(const [i,h] of s.heroes.entries()){
  const cap=stats(s,i);
  h.hp=full?cap.hp:Math.min(h.hp,cap.hp);h.mp=full?cap.mp:Math.min(h.mp,cap.mp)
 }
}
function create(party,jobs,mode){
 const s={version:1,party,mode,level:1,xp:0,coins:80,light:0,items:[8,5,3,1,1,2],heroes:jobs.map(job=>({job,hp:0,mp:0,weapon:0,armor:0,charm:-1})),chapter:0,zone:'hub',floor:0,done:{},quests:Array(27).fill(0),choices:Array(9).fill(null),side:Array(27).fill(null),time:0,seen:{},kills:0,leaves:[],bestiary:{},mos:0};
 recover(s);return s
}
function nextXP(l){return 100+Math.floor(l/5)*10}
function gain(s,xp){
 const was=s.level;s.xp+=xp;
 while(s.level<60&&s.xp>=nextXP(s.level)){s.xp-=nextXP(s.level);s.level++}
 if(s.level===60)s.xp=0;
 if(was!==s.level)recover(s);
 return was!==s.level
}
function restore(s,id,n,hp,mp,revive=false){
 const h=s.heroes[id],cap=stats(s,id);
 if(!h.hp&&!revive)return 0;
 const old=h.hp;
 if(hp)h.hp=Math.min(cap.hp,h.hp+Math.max(1,r(cap.hp*n)));
 if(mp)h.mp=Math.min(cap.mp,h.mp+Math.max(1,r(cap.mp*n)));
 return h.hp-old
}
function use(s,index,id){
 if(!s.items[index]||index===5)return false;
 const h=s.heroes[id],cap=stats(s,id);
 if(index===4){
  for(let i of s.party)restore(s,i,.40,true,true)
 }else if(index===2){
  if(h.hp)return false;restore(s,id,.65,true,false,true)
 }else{
  if(!h.hp||(index===1?h.mp>=cap.mp:h.hp>=cap.hp&&index!==3))return false;
  restore(s,id,index===3?1:.55,index!==1,index===1)
 }
 s.items[index]--;return true
}
const weakness=[0,0,2,2,2,3,0,2,0,0,2,0,1,1,2,1,1,1,3,3,0,2,0,3,2,0,3];
// Each chapter keeper has one readable tell in addition to its heavy attack.
const tells=[
 ['Kindling','The first Flame hit each round fills an extra 10% Light. A Flashpot works too.'],
 ['Undertow','Odd rounds soften your blows by 10%. Save strong hits for even rounds, when they deal 15% more.'],
 ['Resonance','The bell dampens hits by 15% each round. Use Fight to ring it and amplify later hits by 10% this round.'],
 ['Glass garden','The Abbot regrows 2% HP after acting. An elemental hit or Light burst stops growth for the round.'],
 ['Hunt','Single attacks seek the lowest HP ratio at round start. Below half HP the prey takes 15% more damage. Heal or defend.'],
 ['Harmony','The Choir takes 20% less damage while its companion lives. Silence the companion first.'],
 ['Tithe','Each unguarded hero struck by the Throne loses 3 MP. Defend or spend the MP before it can be taken.'],
 ['Orbit','Repeating the last attack element deals 25% less damage. Switch elements or use Fight to reset the orbit.'],
 ['Totality','If Light drops below 50%, the Eclipse deals 18% more damage. Build Light before its attack or wait to spend it.']
];
function tell(b,e){
 if(!e?.chief)return '';
 switch(b.c){
  case 0:return e.lit?'Kindling spent':'Flame gives +10% Light';
  case 1:return b.round%2?'High tide · −10% damage dealt':'Low tide · +15% damage dealt';
  case 2:return e.ringing?'Ringing · +10% damage dealt':'Use Fight to ring the bell';
  case 3:return e.sealed?'Growth sealed':'Stop growth with an element';
  case 4:return 'Hunt · Protect the weakest';
  case 5:return b.foes[1]?.hp?'Harmony · Defeat its ally first':'Harmony broken';
  case 6:return 'Defend to avert MP loss';
  case 7:return e.orbit>=0?'Orbit · Avoid '+elements[e.orbit]:'Orbit · Alternate elements';
  case 8:return b.s.light<50?'Totality · +18% enemy power':'Keep Light at 50% or more'
 }
}
function levelFor(c,z,f){
 return 1+c*5+(z==='main'?Math.floor(f*.8):f+(z==='c'?2:z==='b'?1:0))
}
// Roaming encounters follow movement across dungeon floors. One roll per interval,
// sampled independently of floor generation, keeps consecutive fights separated.
const travelPace=['Occasional','Classic','Frequent'];
const meanSteps=[70,42,26];
function distanceToFight(pace){
 const span=[30,18,12][pace],roll=()=>Math.floor(Math.random()*(span+1));
 return meanSteps[pace]-span+roll()+roll()
}
function prepareRoad(s,entry=false){
 if(!s.roam)s.roam={pace:1,left:16+Math.floor(Math.random()*21),last:''};
 if(entry&&s.zone!=='hub')s.roam.left=Math.max(8,s.roam.left);
 return s.roam
}
function setPace(s,i){
 const r=prepareRoad(s);
 r.left=Math.max(1,Math.round(r.left*meanSteps[i]/meanSteps[r.pace]));r.pace=i
}
function roadStep(s,sanctuary=false){
 if(s.zone==='hub')return null;
 const r=prepareRoad(s);
 if(r.left>1){r.left--;return null}
 if(sanctuary)return null;
 const c=s.chapter;
 const max=c===0?(s.zone==='main'&&!s.floor?1:s.floor<2?2:3):3;
 const roll=n=>Math.floor(Math.random()*n);
 // The opening grove introduces single foes. Reroll repeated parties, even
 // when two mobs occur in a different order. A retry keeps this same pack.
 let pack,stamp;
 for(let attempt=0;attempt<5;attempt++){
  pack=Array.from({length:1+roll(max)},()=>3*c+roll(3));
  stamp=pack.slice().sort((a,b)=>a-b).join('-');
  if(stamp!==r.last)break
 }
 if(stamp===r.last){
  pack[0]=3*c+(pack[0]+1+roll(2))%3;
  stamp=pack.slice().sort((a,b)=>a-b).join('-')
 }
 r.left=distanceToFight(r.pace);r.last=stamp;
 return {type:'enemy',pack}
}

function start(s,o){
 const c=s.chapter,f=s.floor,z=s.zone,main=z==='main',boss=o.type==='boss',big=boss&&main;
 // Keep the original fixed Keepers and their companions, including on retry.
 let random=boss?(c*953+f*371+o.n*13+z.charCodeAt(0)*11)%997:0;
 const pick=n=>{random=(random*113+37)%997;return random%n};
 const foesN=boss?1+(c>1&&big?1:0):o.pack.length;
 const lvl=levelFor(c,z,f),dmg=[.63,1,1.22][s.mode],scale=[.76,1,1.17][s.mode];
 const fighters=s.party.map(id=>({...stats(s,id),id,name:Book.heroes[id].name,hero:s.heroes[id],poison:0,first:true,guard:0}));
 const enemies=Array.from({length:foesN},(_,i)=>{
  const master=boss&&i===0,chief=master&&big;
  const idx=boss?3*c+(master&&!big?'abc'.indexOf(z):(pick(3)+i)%3):o.pack[i];
  const trait=chief?'Keeper':traits[idx],swarm=foesN===1?1.17:foesN===2?.96:.79;
  const hp=r((65+10.3*lvl)*scale*(chief?11.8+c*1.5+(c===8?5:0):master?10+c*.55:swarm*(1+c*.025))*(trait==='Armored'?1.14:1));
  const name=chief?Book.chapters[c].boss:(master?['Elder ','Ivory ','Dread ']['abc'.indexOf(z)]:'')+foes[idx];
  const e={id:i,idx,chief,master,trait,name,hp,max:hp,atk:(12+1.85*lvl)*dmg*(chief?1.83:master?1.55:swarm),weak:chief?(c+2)%4:weakness[idx],broke:0,venom:0,stun:0,cd:0};
  s.bestiary[chief?'b'+c:idx]=1;return e
 });
 const battle={s,o,c,z,lvl,foes:enemies,fighters,boss,big,round:1,active:-1,wall:0,song:0,shield:-1,last:[],result:'',events:[]};
 plan(battle);advance(battle);return battle
}
function plan(b){
 b.shield=-1;
 for(const h of b.fighters)h.guard=0;
 for(const e of b.foes){
  const t=b.round,heavy=e.master&&t%3===0,phase=e.master&&e.hp<=e.max*.48;
  if(e.chief&&t>1&&t%3===1)e.weak=(e.weak+1)%4;
  const party=b.fighters.filter(h=>h.hero.hp>0);
  e.target=party[Math.floor(Math.random()*party.length)]?.id??0;
  if(e.chief){
   e.lit=e.ringing=e.sealed=false;
   if(b.c===4&&!heavy)e.target=party.sort((a,d)=>a.hero.hp/a.hp-d.hero.hp/d.hp)[0]?.id??0;
  }
  e.all=heavy||(e.trait==='Spellcaster'&&t%3===2);
  e.heavy=heavy;e.phase=phase;e.stun=0;e.cd=Math.max(0,e.cd-1);
  e.move=heavy?bossMoves[b.c]:e.chief?['Crush','Swipe','Thrust'][b.c%3]:attacks[e.idx];
  e.interrupt=heavy?2:0
 }
}
function advance(b){
 if(!b.foes.some(e=>e.hp>0)){b.result='won';return}
 if(!b.fighters.some(f=>f.hero.hp)){b.result='lost';return}
 while(++b.active<4&&!b.fighters[b.active].hero.hp){}
}
function log(b,text,id,n,tag){b.events.push({text,id,n,tag})}
const cost=(h,skill)=>Math.max(1,skill.cost-(h.id===5?1:0));
function act(b,what,target=0){
 if(b.active>=4||b.result)return false;
 const h=b.fighters[b.active],p=h.hero,s=b.s;
 const skill=typeof what==='object'?what:null,t=skill?.target,kind=skill?.kind;
 const ally=b.fighters.find(x=>x.id===target)||h,foe=b.foes[target];
 const art=skill?.job;
 if(art!==undefined&&(art!==rank(s,h.id)||arts[art]!==skill))return false;
 if(skill&&(skill.level>s.level||p.mp<cost(h,skill)))return false;
 if(what==='run'){
  if(b.boss)return false;b.result='run';return true
 }
 if(what==='defend'){
  h.guard=1;p.mp=Math.min(h.mp,p.mp+Math.ceil(h.mp*.18));s.light=clamp(s.light+4,0,100);
  log(b,h.name+' guards and gathers breath.',h.id,0,'ward')
 }else if(typeof what==='number'&&what!==5){
  if(!use(s,what,target))return false;
  if(what===3)ally.poison=0;
  log(b,h.name+' used '+items[what][0]+'.',target,0,'heal')
 }else if(skill&&['ally','all','dead','self'].includes(t)){
  if(t==='dead'?ally.hero.hp:t==='ally'&&!ally.hero.hp)return false;
  if(kind==='counter')h.guard=2;
  if(kind==='cover'){h.guard=1;b.shield=h.id}
  if(art===0)b.wall=3;
  else if(kind==='wall'||kind==='fort'||art===2)b.wall=Math.max(2,b.wall);
  if(kind==='song'||kind==='echo')b.song=3;
  for(const m of t==='all'?b.fighters:[ally]){
   if(kind==='echo'&&h!==m)restore(s,m.id,.25,false,true);
   if(art===5||['heal','life','rebirth','fort'].includes(kind)){
    const val=restore(s,m.id,(skill.power||.29)*(h.id===3?1.3:1),true,false,['life','rebirth'].includes(kind));m.poison=0;
    if(val)log(b,m.name+' recovers '+val+' HP.',m.id,val,'heal')
   }
  }
  if(!b.events.length)log(b,h.name+' · '+skill.name,h.id,0,'ward')
 }else{
  const flare=what==='light',pot=what===5;
  if(flare){if(s.light<100)return false;s.light=0;for(const m of b.fighters)restore(s,m.id,.26,true,false)}
  if(pot){if(!s.items[5])return false;s.items[5]--}
  const targets=t==='foes'||flare||pot?b.foes.filter(e=>e.hp):[foe];
  if(!targets[0]?.hp)return false;
  const stat=skill&&[2,3,5].includes(p.job)?h.mag:h.atk,el=pot?0:element(kind);
  for(const e of targets){
   const weak=flare||el===e.weak,crit=Math.random()<(p.job===1?.20:.07);
   const mult=flare?3.5:pot?1.52:skill?skill.power:1;
   const armor=e.broke?1.28:e.trait==='Armored'&&!skill&&!flare ? .76 : 1;
   let resonance=1;
   if(e.chief)switch(b.c){
    case 0:if(el===0&&!e.lit){s.light=Math.min(100,s.light+10);e.lit=true}break;
    case 1:resonance=b.round%2?.9:1.15;break;
    case 2:resonance=e.ringing?1.1:.85;if(what==='fight')e.ringing=true;break;
    case 3:if(flare||el>=0)e.sealed=true;break;
    case 5:if(b.foes[1]?.hp)resonance=.8;break;
    case 7:{
     const orbit=flare?3:el;
     if(orbit>=0&&e.orbit===orbit)resonance=.75;
     e.orbit=orbit;break
    }
   }
   const damage=r(resonance*stat*mult*(.93+Math.random()*.14)*(h.first&&h.id===0?1.45:1)*
    (weak?1.48:1)*(b.song?1.36:1)*(crit?1.5:1)*(kind==='true'?1:armor)*(kind==='doom'&&e.hp<.30*e.max?2:1));
   if(weak&&e.interrupt>0&&!--e.interrupt)e.stun=1;
   e.hp=Math.max(0,e.hp-damage);
   if(kind==='poison'||art===4)e.venom=3;
   if(kind==='crush'||art===1)e.broke=3;
   if(kind==='snare'&&!e.cd){e.stun=1;e.cd=e.master?4:2}
   if(kind==='drain')p.hp=Math.min(h.hp,p.hp+r(damage*.48));
   if(!flare)s.light=clamp(s.light+(weak?9:3),0,100);
   log(b,(crit?'Critical! ':'')+(weak?'Weakness! ':'')+e.name+' −'+damage,e.id,damage,flare?'flare':weak?'weak':'foe')
  }
  if(art===3)s.light=clamp(s.light+15,0,100);
  h.first=false;if(what==='fight')p.mp=Math.min(h.mp,p.mp+2)
 }
 if(skill)p.mp-=cost(h,skill);
 advance(b);return true
}
function enemyAct(b,e){
 if(b.result||!e.hp)return;
 if(e.venom){const hit=Math.ceil(e.max*(e.master?.033:.14));e.hp=Math.max(0,e.hp-hit);e.venom--;log(b,e.name+' · venom −'+hit,e.id,hit,'foe')}
 if(!e.hp||e.stun){if(e.hp)log(b,e.name+' staggered.',e.id,0,'weak');return}
 const alive=b.fighters.filter(m=>m.hero.hp);
 if(!alive.length)return;
 const single=alive.find(m=>m.id===b.shield)||alive.find(m=>m.id===e.target)||alive[0];
 const targets=e.all?alive:e.trait==='Strikes twice'?[single,alive[(alive.indexOf(single)+1)%alive.length]]:[single];
 const totality=e.chief&&b.c===8&&b.s.light<50;
 for(const m of targets){
  if(!m.hero.hp)continue;
  const hunt=e.chief&&b.c===4&&!e.all&&m.hero.hp<m.hp*.5;
  const damage=Math.max(1,r(e.atk*(hunt?1.15:totality?1.18:1)*(.89+Math.random()*.22)*(e.heavy?1.6:e.all?.62:targets.length>1?.71:1)*(e.phase?1.23:1)*m.def*(b.wall?.5:1)*(m.guard?.34:1)));
  m.hero.hp=Math.max(0,m.hero.hp-damage);
  if(m.guard===2){const n=Math.min(e.hp,m.atk*2);e.hp-=n;if(n)b.events.push({id:e.id,from:m.id,n,text:m.name+' ripostes for '+n+'.',tag:'counter'})}
  if(e.trait==='Drains life'&&e.hp){const n=Math.min(e.max-e.hp,damage);e.hp+=n;if(n)log(b,e.name+' drains '+n+' HP.',e.id,n,'bloom')}
  if(e.trait==='Venom'&&!m.guard)m.poison=3;
  const tithe=e.chief&&b.c===6&&!m.guard?Math.min(3,m.hero.mp):0;
  m.hero.mp-=tithe;
  b.s.light=Math.min(100,b.s.light+4);log(b,e.move+' · '+m.name+' −'+damage+(tithe?' · −'+tithe+' MP':''),m.id,damage,'hurt')
 }
 if(e.chief&&b.c===3&&e.hp&&!e.sealed){
  const bloom=Math.min(e.max-e.hp,r(e.max*.02));
  e.hp+=bloom;if(bloom)log(b,'Glass garden · +'+bloom+' HP',e.id,bloom,'bloom')
 }
}
function newRound(b){
 for(const m of b.fighters)if(m.poison&&m.hero.hp){
  m.poison--;const hp=m.hero.hp;m.hero.hp=Math.max(1,hp-r(m.hp*.06));log(b,m.name+' · venom −'+(hp-m.hero.hp),m.id,hp-m.hero.hp,'hurt')
 }
 b.wall=Math.max(0,b.wall-1);b.song=Math.max(0,b.song-1);b.round++;b.active=-1;advance(b);if(!b.result)plan(b)
}
function victory(b){
 const s=b.s;
 const xp=Math.max(4,r((b.big?118:b.boss?80:16+3*b.foes.length)*clamp(1+(b.lvl-s.level)*.16,.18,2.2)));
 const coins=r((12+4*b.lvl)*(b.boss?6:1)*(s.party.includes(2)?1.2:1));
 s.coins+=coins;s.kills+=b.foes.length;
 const grew=gain(s,xp);
 const drop=b.boss?4:Math.random()<.35?Math.floor(Math.random()*3):-1;
 if(drop>=0)s.items[drop]++;
 for(let i of s.party){
  const h=s.heroes[i],cap=stats(s,i);
  if(!h.hp)h.hp=1;
  restore(s,i,(s.mode===0?.19:.06)+(s.party.includes(4)?.08:0),true,false);
  h.mp=Math.min(cap.mp,h.mp+Math.ceil(cap.mp*.08))
 }
 return {xp,coins,grew,drop}
}
return {advanced,rank,calling,marks,arts,titles,learned,growth,prepareRoad,travelPace,setPace,roadStep,jobs,gifts,items,foes,traits,weakness,elements,skills,element,levelFor,stats,gear,owned,wear,forge,sets,create,restore,recover,relics,charmDesc,use,nextXP,gain,start,act,enemyAct,newRound,victory,cost,tells,tell}
})();
