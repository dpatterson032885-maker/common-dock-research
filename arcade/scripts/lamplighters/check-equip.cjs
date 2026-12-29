// Run with node check-equip.cjs <directory containing game.js>.
// As in check-roads, only display, sound and storage are simulated. Use the
// journey's own actions, rules and save reader for every equipment change.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||__dirname);
const source=file=>fs.readFileSync(path.join(root,file+'.js'),'utf8');
const nodes=new Map(),store=new Map();
function el(id){
 if(!nodes.has(id))nodes.set(id,{style:{},dataset:{},children:[],append(n){this.children.push(n)},setAttribute(){},getContext(){return {}},addEventListener(k,f){this['on'+k]=f},querySelectorAll(){return []},classList:{remove(){},add(){},toggle(){}}});
 return nodes.get(id)
}
const pane=el('pane'),cover=el('cover');
const env=vm.createContext({
 console,window:el('window'),document:{getElementById:el,createElement:()=>el(Symbol()),fullscreenEnabled:true,
 addEventListener(k,f){this['on'+k]=f},querySelectorAll:s=>s.startsWith('#fs')?[el('fs')]:[]},
 performance:{now:()=>1},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},
 requestAnimationFrame(){},clearTimeout(){},setTimeout(){},Audio:class{play(){return Promise.resolve()}pause(){}},Art:{sprite(){return ''}}
});
for(const js of ['book','rules','atlas','locks','neighbors','hearth'])vm.runInContext(source(js),env,{filename:js+'.js'});
const game=source('game'),tail=game.lastIndexOf('})();');
assert(tail>0);
vm.runInContext(game.slice(0,tail)+`
 globalThis.api={get s(){return s},enter,conclude,shop,innMenu,loadSave,checkSave,persist,title,read,Vale,Book};
`+game.slice(tail),env,{filename:'game.js'});
const a=env.api,V=a.Vale,H=a.Book.heroes;
function buttons(){
 const area=pane.hidden?cover:pane;
 return Array.from(area.innerHTML.matchAll(/<button [^>]*?data-action="(\d+)"([^>]*)>([\s\S]*?)<\/button>/g))
 .filter(m=>!m[2].includes('disabled')).map(m=>({
  label:m[3].replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim(),
  click:()=>area.onclick({target:{closest:()=>({dataset:{action:m[1]}})}})
 }))
}
function press(text){
 const list=buttons(),match=list.find(b=>b.label===text)||list.find(b=>b.label.includes(text));
 assert(match,'Missing '+text+' among '+list.map(b=>b.label).join(', '));
 match.click()
}
function talk(){for(let n=0;!pane.hidden&&pane.className==='story';n++){assert(n<100);buttons()[0].click()}}
function owns(s,i,k,expected){
 const actual=[...V.owned(s,i,k)].sort((a,b)=>a-b);
 assert.deepEqual(actual,[...expected].sort((a,b)=>a-b),H[i].name+' · '+k+' inventory')
}
function equip(s,i,k,rank){
 assert.equal(V.wear(s,i,k,rank),true,'Could not wear '+k+' '+rank);
 assert.equal(s.heroes[i][k],rank);
 const label=V.gear(s,i,k);
 assert(label&&!/undefined|null/.test(label),'Missing '+k+' name');return label
}
function refuse(s,i,k,rank){
 const before=JSON.stringify(s);
 assert.equal(V.wear(s,i,k,rank),false,'Allowed '+k+' '+rank);
 assert.equal(JSON.stringify(s),before,'Failed wear changed state')
}
function reload(slot=0){
 assert(a.persist(slot));const data=a.read(slot);assert(a.checkSave(data));
 a.title();a.loadSave(data);assert(a.s);return a.s
}
press('New journey');press('Begin journey');talk();press('Explore Brindle');
let s=a.s;
const fresh=a.read(0);
const slots=['weapon','armor'],rewards=V.relics().slice(0,27);
for(const [i,h] of s.heroes.entries()){
 for(const k of slots){
  assert.equal(h[k],0);owns(s,i,k,[-2,0]);
  for(const bad of [-3,-1,1,8,9,.5,'0'])refuse(s,i,k,bad);
  const alt=equip(s,i,k,-2);
  assert.notEqual(alt,equip(s,i,k,0))
 }
 assert.equal(h.charm,-1);
 owns(s,i,'charm',[-1,27,28]);
 for(const n of [-2,29,...rewards.keys()])refuse(s,i,'charm',n)
}
refuse(s,0,'job',0);
const base=V.stats(s,0),preview=V.stats(s,0,{...s.heroes[0],weapon:-2,armor:-2});
assert(preview.atk<base.atk&&preview.mag>base.mag&&preview.hp<base.hp&&preview.mp>base.mp);
assert.equal(V.gear(s,0,'weapon',-2),'Wisp sabre');
assert.equal(V.gear(s,0,'armor',-2),'Moonreed mail');
equip(s,0,'weapon',-2);equip(s,0,'armor',-2);
assert.deepEqual(V.stats(s,0),preview);assert.equal(s.heroes[0].hp,preview.hp);
V.recover(s);
equip(s,0,'weapon',0);equip(s,0,'armor',0);
assert.equal(s.heroes[0].mp,base.mp);assert.equal(s.heroes[0].hp,preview.hp);
assert.equal(equip(s,0,'charm',27),'Amber sunstone');assert(V.stats(s,0).atk>base.atk);
assert.equal(equip(s,0,'charm',28),'Moonstone drop');assert(V.stats(s,0).mag>base.mag);
equip(s,0,'charm',-1);
console.log('PASS all six starters, named alternatives, quest locks and rejected equipment.');
// Move bonus-bearing charms between two companions, including a reserve.
// Raising a cap must never heal or revive, lowering it must clamp current HP/MP.
for(const [n,stat] of [[0,'hp'],[1,'mp']]){
 const h=s.heroes[0],base=V.stats(s,0)[stat],other=s.heroes[2];
 s.quests[n]=2;s.side[n]=1;
 h[stat]=1;equip(s,0,'charm',n);assert.equal(h[stat],1);
 V.recover(s);assert(h[stat]>base);
 other[stat]=0;equip(s,2,'charm',n);
 assert.equal(h.charm,-1);assert.equal(h[stat],base);assert.equal(other[stat],0);
 equip(s,2,'charm',-1);V.recover(s)
}
for(const n of [27,28]){
 equip(s,1,'charm',n);equip(s,3,'charm',n);
 assert.equal(s.heroes[1].charm,-1);
 assert.equal(s.heroes.filter(h=>h.charm===n).length,1)
}
equip(s,5,'charm',27);
assert.equal(V.forge(s,0,'charm',1),false);
for(const k of slots){
 for(const rank of [-2,-1,0,9,.5,'1'])assert.equal(V.forge(s,0,k,rank),false);
 for(const rank of [2,8,5]){
  assert.equal(V.forge(s,0,k,rank),true);
  assert.equal(V.forge(s,0,k,rank),false);
  assert.equal(s.heroes[0][k],rank===2?2:8,'Should equip only stronger gear')
 }
 owns(s,0,k,[-2,0,2,5,8]);owns(s,1,k,[-2,0]);
 equip(s,0,k,-2)
}
s=reload(1);
assert.equal(s.heroes[3].charm,28);assert.equal(s.heroes[5].charm,27);
for(const k of slots){
 assert.equal(s.heroes[0][k],-2);owns(s,0,k,[-2,0,2,5,8]);
 for(const n of [2,5,8,0])equip(s,0,k,n)
}
console.log('PASS shared charms and HP/MP caps, independent forge purchases, manual save and reload.');
for(const malformed of [{weapon:-1},{armor:-1},{weapon:9},{charm:27},{charm:3},{charm:26},
 {forged:null},{forged:{}},{forged:{weapon:[2,2],armor:[]}},{forged:{weapon:[],armor:[-1]}}]){
 const data=a.read(1);
 Object.assign(data.heroes[0],malformed);
 assert.equal(a.checkSave(data),false,'Invalid equipment accepted '+JSON.stringify(malformed))
}
// A pre-equipment save only kept the worn tier. Switching away must leave
// those purchases available, even when a quest automatically equips a relic.
const old=a.read(1);
old.heroes=old.heroes.map(({job,hp,mp})=>({job,hp,mp,weapon:0,armor:0,charm:-1}));
Object.assign(old.heroes[0],{weapon:4,armor:3,charm:0});
assert(a.checkSave(old));a.title();a.loadSave(JSON.parse(JSON.stringify(old)));s=a.s;
for(const [k,rank] of [['weapon',4],['armor',3]]){
 assert.equal(s.heroes[0][k],rank);
 equip(s,0,k,0);equip(s,0,k,rank)
}
assert.equal(s.heroes[0].charm,0);
// Re-load the unchanged legacy object to exercise the auto-equip path
// before a player has ever opened the equipment menu.
a.title();a.loadSave(old);s=a.s;
a.enter(1,'a',0);talk();
a.conclude({});talk();press(a.Book.chapters[1].quests[0].choice.options[0].label);talk();
assert.equal(s.heroes[0].weapon,-1);assert.equal(s.quests[3],2);
assert.match(pane.innerHTML,/data-figure data-id="0" data-job="1" data-weapon="-1" data-armor="3"/,'Quest should reveal the equipped relic');
assert(a.checkSave(a.read(0)));a.title();a.loadSave(a.read(0));s=a.s;
assert.equal(s.heroes[0].weapon,-1);equip(s,0,'weapon',4);equip(s,0,'weapon',-1);
refuse(s,1,'weapon',-1);
console.log('PASS older saves and side-quest handoff keep prior purchases.');
// Try each of the 27 rewards before and after its own quest. No unrelated
// quest or personal relic can be worn in the charm slot.
for(const [n,r] of rewards.entries()){
 const test=V.create([0,1,3,5],[1,0,4,2,5,3],1),i=r.type==='charm'?0:r.hero,rank=r.type==='charm'?n:-1;
 test.quests[n]=1;refuse(test,i,r.type,rank);
 test.quests[n]=2;test.side[n]=0;
 assert(equip(test,i,r.type,rank).includes(r.name));
 if(r.type!=='charm'){
  refuse(test,i,'charm',n);refuse(test,(i+1)%6,r.type,-1);
  V.forge(test,i,r.type,8);assert.equal(test.heroes[i][r.type],-1);
  equip(test,i,r.type,8);equip(test,i,r.type,-1)
 }
}
console.log('PASS all side quest rewards, personal relic restrictions and charm identities.');
// Use real shop buttons and autosave. Buying a weaker souvenir while wearing
// a better one must neither replace the better piece nor allow repeat billing.
a.title();a.loadSave(fresh);s=a.s;
s.coins=0;
a.enter(2,'hub',0);talk();a.shop();
const first=s.party[0],label=V.gear(s,first,'weapon',2);
press(label);
assert.equal(s.coins,0);assert.equal(s.heroes[first].weapon,0);
s.coins=500;press(label);
const paid=s.coins;assert(paid<500);
assert.equal(a.read(0).heroes[first].weapon,2);
equip(s,first,'weapon',0);a.shop();
assert(!buttons().some(b=>b.label.includes(label)),'Shop offered an owned piece after a switch');
equip(s,first,'weapon',2);
a.enter(1,'hub',0);talk();a.shop();
press(V.gear(s,first,'weapon',1));assert(s.coins<paid);
a.title();a.loadSave(a.read(0));s=a.s;
assert.equal(s.heroes[first].weapon,2);owns(s,first,'weapon',[-2,0,1,2]);
console.log('PASS shop funds, purchase, owned status, weaker purchases and autosave.');
// Retrain, put the original leader in reserve, then reload. Gear should
// follow its owner through both changes, taking the form of the new class.
a.innMenu();press('Party & classes');press('Rowan');press('Ranger');
assert.equal(V.gear(s,first,'weapon'),'Hoarfrost bow');
press('Kit');press('Rowan');press('Mender');press('Set out');
s=reload();assert.equal(s.party[0],2);
owns(s,first,'weapon',[-2,0,1,2]);owns(s,2,'weapon',[-2,0]);
assert.equal(V.gear(s,first,'weapon'),'Hoarfrost bow');
console.log('PASS equipment follows its owner through class and party changes.');
// Exercise actual menu actions on a party led by Kit instead of hero 0.
const key=key=>env.window.onkeydown({key,preventDefault(){}});
function selected(i){
 assert(!pane.hidden);assert.match(pane.innerHTML,/<h2>Equipment<\/h2>/);
 assert(pane.innerHTML.includes('<h3>'+H[i].name+'</h3>'));
 assert.doesNotMatch(pane.innerHTML,/undefined|NaN/)
}
const [kit,sable]=s.party;
el('menuBtn').onclick();press('Equip');selected(kit);
for(const tab of ['Weapon','Armor','Charm','Skills'])assert(buttons().some(b=>b.label===tab));
const before=V.stats(s,kit),after=V.stats(s,kit,{...s.heroes[kit],weapon:-2});
press('Weapon');
assert(buttons().some(b=>b.label.includes('Wisp crook')&&b.label.includes('MAG '+before.mag+' → '+after.mag)));
assert.equal(s.heroes[kit].weapon,0,'Preview changed the loadout');
press('Wisp crook');assert.equal(a.read(0).heroes[kit].weapon,-2);
press('Armor');press('Moonreed mantle');assert.equal(a.read(0).heroes[kit].armor,-2);
press('Charm');press('Amber sunstone');assert.equal(a.read(0).heroes[kit].charm,27);
press('Sable');selected(sable);press('Amber sunstone');
assert.match(pane.innerHTML,/from Kit to Sable/);
press('Cancel');selected(sable);
assert.equal(s.heroes[kit].charm,27);assert.equal(s.heroes[sable].charm,-1);
press('Amber sunstone');press('Move charm');
assert.equal(a.read(0).heroes[kit].charm,-1);assert.equal(a.read(0).heroes[sable].charm,27);
press('Remove charm');assert.equal(a.read(0).heroes[sable].charm,-1);
press('Moonstone drop');press('Skills');
assert(pane.innerHTML.includes(V.skills[s.heroes[sable].job][0].name));
press('Back');press('Items');press('Equip');selected(kit);
press('Back');assert.match(pane.innerHTML,/<h2>Supplies<\/h2>/);
press('Back');press('Sable');selected(sable);
assert(pane.innerHTML.includes(V.skills[s.heroes[sable].job][0].name));
press('Back');press('Resume');assert(pane.hidden);
key('G');selected(kit);key('Escape');press('Resume');
a.title();press('Continue');
assert.equal(a.s.heroes[kit].weapon,-2);assert.equal(a.s.heroes[kit].armor,-2);assert.equal(a.s.heroes[sable].charm,28);
console.log('PASS menu, inventory, hero shortcut, G key, stat preview, all slots, charm confirmation, Skills and Continue.');
// The preview is available before creating a party. Run it against an
// existing save, with recorded battle hooks and no real-time animation.
const snapshot=JSON.stringify([...store]);
let practice;
env.location={hash:''};
env.Duel={begin(demo,o,hooks){practice={demo,o,hooks}}};
a.title();press('Practice battle');press('Try equipment');
for(let id=0;id<6;id++){
 press(H[id].name);
 assert(pane.innerHTML.includes('data-figure data-id="'+id+'"'));
 for(const k of ['weapon','armor'])for(const n of [0,-2,1,2,3,4,5,6,7,8,-1]){
  // Equipment tiles use an aria-label rather than visible text.
  const control=pane.innerHTML.match(new RegExp('data-action="([0-9]+)"[^>]*><canvas[^>]*data-piece="'+k+'"[^>]*data-n="'+n+'"'));
  assert(control,'Missing '+k+' '+n);
  pane.onclick({target:{closest:()=>({dataset:{action:control[1]}})}});
  assert(pane.innerHTML.includes('data-'+k+'="'+n+'"'))
 }
 for(const size of [1,3]){
  press(size===1?'Fight one':'Fight three');
  const {demo,o,hooks}=practice;
  assert.equal(a.s,null);assert.equal(demo.party[0],id);assert.equal(new Set(demo.party).size,4);
  assert.equal(o.pack.length,size);assert.equal(o.pack[0],0);assert(hooks.practice);
  assert.equal(demo.heroes[id].weapon,-1);assert.equal(demo.heroes[id].armor,-1);
  hooks.onEnd({result:'run'});assert(pane.innerHTML.includes('<h3>'+H[id].name+'</h3>'))
 }
}
press('Weaver');press('Fight one');assert(!V.advanced(practice.demo));practice.hooks.onEnd({result:'won'});
assert.equal(JSON.stringify([...store]),snapshot);a.title();press('Continue');
assert.equal(a.s.heroes[kit].weapon,-2);
console.log('PASS quest reveal, 132 armory selections, solo/group practice and save isolation.');
// Test application behavior with a mock fullscreen host. Real browsers
// can deny this request, in which case the game must keep running in place.
(async()=>{
 const doc=env.document,game=el('game'),fs=el('fs');
 const before=JSON.stringify(a.s);
 game.requestFullscreen=async function(){doc.fullscreenElement=this;doc.onfullscreenchange()};
 doc.exitFullscreen=async function(){this.fullscreenElement=null;doc.onfullscreenchange()};
 await fs.onclick();assert.equal(doc.fullscreenElement,game);assert.equal(fs.title,'Exit full screen (F)');
 key('f');assert.equal(doc.fullscreenElement,null);assert.equal(fs.title,'Full screen (F)');
 key('F');assert.equal(doc.fullscreenElement,game);
 await doc.exitFullscreen();assert.equal(fs.title,'Full screen (F)');
 game.requestFullscreen=async()=>{throw Error('denied')};
 await fs.onclick();assert(el('msg').textContent.includes('blocked'));assert.equal(JSON.stringify(a.s),before);
 console.log('PASS simulated fullscreen enter, F shortcut, host exit, denial and unchanged journey.');
})().catch(e=>{console.error(e);process.exitCode=1});
