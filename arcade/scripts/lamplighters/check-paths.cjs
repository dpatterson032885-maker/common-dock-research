// Node-only story integration check. Pass the directory containing game.js.
// Map walking and battle strategy are covered separately. This test dispatches
// actual field encounters and menu callbacks with an immediate victory adapter.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||__dirname);
const source=name=>fs.readFileSync(path.join(root,name+'.js'),'utf8');
const nodes=new Map(),store=new Map();
function el(id){
 if(!nodes.has(id))nodes.set(id,{style:{},dataset:{},children:[],append(n){this.children.push(n)},setAttribute(){},getContext(){return {}},addEventListener(k,f){this['on'+k]=f},querySelectorAll(){return []}});
 return nodes.get(id);
}
const pane=el('pane'),cover=el('cover');
const env=vm.createContext({console,window:{addEventListener(){}},document:{getElementById:el,createElement:()=>el(Symbol()),addEventListener(){},querySelectorAll:()=>[]},performance:{now:()=>1},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},requestAnimationFrame(){},clearTimeout(){},setTimeout(){},Audio:class{play(){return Promise.resolve()}pause(){}},Art:{sprite(){return ''}}});
for(const js of ['book','rules','atlas','locks','neighbors','hearth'])vm.runInContext(source(js),env,{filename:js+'.js'});
const game=source('game');
const tail=game.lastIndexOf('})();');
assert(tail>0);
vm.runInContext(`const Duel={begin(s,o,api){const b=Vale.start(s,o);b.result='won';api.onEnd(b)}};\n`+
 game.slice(0,tail)+`
 globalThis.api={get s(){return s},get objs(){return level.objects},interact,menu,checkSave,persist,title,read,Book,Atlas,Vale};
`+game.slice(tail),env,{filename:'game.js'});
const a=env.api,chs=a.Book.chapters;
function press(label){
 const root=pane.hidden?cover:pane;
 const choices=Array.from(root.innerHTML.matchAll(/<button [^>]*?data-action="(\d+)"([^>]*)>([\s\S]*?)<\/button>/g)).filter(m=>!m[2].includes('disabled'));
 const match=choices.find(m=>m[3].includes(label));
 assert(match,'Missing '+label+' from '+choices.map(m=>m[3].replace(/<[^>]*>/g,'')).join(', '));
 root.onclick({target:{closest:()=>({dataset:{action:match[1]}})}})
}
function talk(){
 let script='';
 for(let n=0;!pane.hidden&&pane.className==='story';n++){
  assert(n<100);script+=pane.innerHTML;press('class="advance"')
 }
 return script
}
let reloads=0,locks=0;
function reload(){
 assert(a.persist());const prev=a.read(0);assert(a.checkSave(prev));a.title();press('Continue · Lv.');
 assert.equal(a.s.chapter,prev.chapter);assert.equal(a.s.zone,prev.zone);assert.equal(a.s.floor,prev.floor);
 for(const key of ['party','choices','side','quests','leaves','heroes'])assert.deepEqual(a.s[key],prev[key]);
 assert(pane.hidden);reloads++
}
function use(kind,num){
 assert(pane.hidden);
 const o=a.objs.find(q=>q.type===kind&&(num===undefined||q.n===num));
 assert(o,'Missing '+kind+' '+num);
 a.interact(o);return o
}
press('New journey');press('Begin journey');assert(talk().includes(a.Book.intro[0].text));press('Explore Brindle');
for(const [c,ch] of chs.entries()){
 assert.equal(a.s.chapter,c);assert.equal(a.s.zone,'hub');
 use('npc',0);assert(talk().includes(ch.npc.before[0].text));reload();
 for(const [i,z] of ['a','b','c','main'].entries()){
  const main=i===3,loc=main?ch:ch.quests[i],n=c*3+i;
  use('entry',main?0:i+1);
  if(!main){assert(talk().includes(loc.give[0].text));press('Accept & enter');assert.equal(a.s.quests[n],1)}
  press('Enter floor 1');
  for(let f=0;f<loc.floors.length;f++){
   assert.equal(a.s.zone,z);assert.equal(a.s.floor,f);assert(talk().includes(loc.floors[f][0].text));
   use('lore');assert(pane.innerHTML.includes(loc.lore[f]));press('Keep page');
   for(const sw of a.objs.filter(o=>o.type==='switch')){
    use('switch',sw.n);
    if(!pane.hidden){press('Let the guild open it');locks++}
    assert(a.s.done[sw.id])
   }
   if(f===1)reload();
   if(f+1<loc.floors.length)use('next')
  }
  use('boss');press('Step through');
  assert(talk().includes(loc.before[0].text));press('Continue');assert(talk().includes(loc.after[0].text));
  const pick=(i+c)%2,decision=loc.choice.options[pick];
  press(decision.label);const reply=talk();assert(reply.includes(decision.reply[0].text));
  if(!main){
   assert.equal(a.s.quests[n],2);assert.equal(a.s.side[n],pick);assert(pane.innerHTML.includes(loc.reward.name));
   press('Return to '+ch.hub);use('npc',i+3);assert(talk().includes(loc.done[0].text));
  }else{
   assert.equal(a.s.choices[c],pick);
   if(c===5){
    assert(a.Vale.advanced(a.s)&&pane.innerHTML.includes('Job advancement'));
    for(const h of a.s.heroes)assert(pane.innerHTML.includes(a.Vale.titles[h.job]));
    press('Carry the light')
   }
   if(c===8){
    assert(reply.includes(a.Book.ending[0].text));for(const l of a.Book.epilogue(a.s.choices,a.s.side))assert(reply.includes(l.text));
    assert(pane.innerHTML.includes('27 of 27'));press('Return to Vale')
   }else press('Stay in town')
  }
  reload()
 }
 a.menu();press('Journal');assert(pane.innerHTML.includes(ch.choice.options[a.s.choices[c]].echo));
 for(const [i,q] of ch.quests.entries())assert(pane.innerHTML.includes(q.choice.options[a.s.side[3*c+i]].echo));
 press('Pages ·');assert(pane.innerHTML.includes(ch.lore[5]));press('Read the margins');assert(talk().includes(a.Book.margins[c].script[0].text));press('Bestiary');assert(pane.innerHTML.includes(ch.boss));press('Heirlooms');
 if(c<8){press('‹ Back');press('Travel');press(chs[c+1].hub);talk()}
}
assert.equal(a.s.leaves.length,135);
for(const q of a.Vale.relics().filter(r=>r.hero>=0)){
 assert.equal(a.s.heroes[q.hero][q.type],-1);assert(a.Vale.gear(a.s,q.hero,q.type).includes(q.name));assert(pane.innerHTML.includes(q.name));
}
assert.equal((pane.innerHTML.match(/✓ Equipped/g)||[]).length,12);
press('Read the ending');assert(talk().includes(a.Book.breakfast.at(-1).text));press('Return to Vale');
a.menu();press('Save / load');press('Slot 1');press('Load slots');press('Slot 1');press('Load journey');
assert.equal(a.s.quests.filter(v=>v===2).length,27);assert.equal(a.s.chapter,8);
console.log('PASS 9 towns, 36 decisions, 135 pages, 12 heirlooms, '+locks+' lantern locks, '+reloads+' reloads, manual slot, ending and journal replay. Duel victory simulated.');
