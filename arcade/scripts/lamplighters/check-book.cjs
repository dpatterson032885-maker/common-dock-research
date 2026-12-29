const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=process.argv[2]||__dirname;
const Book=new Function(fs.readFileSync(path.resolve(root,'book.js'),'utf8')+'\nreturn Book')();
const unique=items=>assert.equal(new Set(items).size,items.length);
const words=s=>s.trim().split(/\s+/g).length;
let lines=[],lore=[],decisions=[],scenes=[],quests=[],speakers=[],tally=0;
const text=s=>{assert.equal(typeof s,'string');assert(s.trim()===s&&s.length>1);assert(!/[<>~|]/.test(s));tally+=words(s)};
const talk=arr=>{
  assert(Array.isArray(arr)&&arr.length>=1);
  for (const l of arr){text(l.text);assert.equal(typeof l.speaker,'string');lines.push(l);speakers.push(l.speaker)}
};
talk(Book.intro);talk(Book.ending);talk(Book.breakfast);assert.equal(Book.margins.length,9);for(const m of Book.margins){text(m.name);talk(m.script)}
assert.equal(Book.heroes.length,6);assert.equal(Book.chapters.length,9);
for(const h of Book.heroes){text(h.name);text(h.bio);text(h.title)}
for(const ch of Book.chapters){
 for(const field of ['inn','shop','boss','hub'])text(ch[field]);
 talk(ch.entry);talk(ch.npc.before);talk(ch.npc.after);text(ch.npc.name);
 assert.equal(ch.quests.length,3);
 for(const loc of [ch,...ch.quests]){
  const side=loc!==ch;
  if(side){quests.push(loc);text(loc.npc);talk(loc.give);talk(loc.done);assert(['weapon','armor','charm'].includes(loc.reward.type));text(loc.reward.name)}
  for(const f of ['name','goal','dungeon'])text(loc[f]);
  scenes.push(loc);assert.equal(loc.lore.length,side?3:6);assert.equal(loc.floors.length,loc.lore.length);
  loc.lore.forEach(text);lore.push(...loc.lore);
  loc.floors.forEach(talk);talk(loc.before);talk(loc.after);
  const {choice}=loc;
  decisions.push(choice);text(choice.prompt);assert.equal(choice.options.length,2);
  for(const opt of choice.options){text(opt.label);talk(opt.reply);text(opt.echo)}
 }
}
assert.equal(lore.length,135);assert.equal(scenes.length,36);assert.equal(quests.length,27);unique(lore);unique(scenes.map(s=>s.name));unique(scenes.map(s=>s.dungeon));unique(quests.map(q=>q.reward.name));unique(decisions.flatMap(d=>d.options.map(o=>o.echo)));
for(const h of ['weapon','armor'])assert.deepEqual(quests.filter(q=>q.reward.type===h).map(q=>q.reward.hero).sort(),[0,1,2,3,4,5]);
assert.equal(quests.filter(q=>q.reward.type==='charm'&&q.reward.hero===-1).length,15);
assert.equal(Book.epilogue().length,0);
for(const pick of [0,1]){
 const eps=Book.epilogue(Array(9).fill(pick),Array(27).fill(pick));
 assert.deepEqual(eps.map(l=>l.text),decisions.map(c=>c.options[pick].echo));
 assert.equal(Book.epilogue(Array(9).fill(pick),Array(27).fill(null)).length,9)
}
console.log('Story paths verified', {words:tally,dialogueLines:lines.length,maxChars:Math.max(...lines.map(l=>l.text.length)),locations:scenes.length,quests:quests.length,distinctSpeakers:new Set(speakers.filter(Boolean)).size,lore:lore.length,epilogues:decisions.length*2});
