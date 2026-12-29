// Run node scripts/check-lamplighters.cjs from the project root.
const path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../dist/client/lamplighters');
for(const name of ['check-book','check-paths','check-locks','check-roads','check-equip','check-stage','check-scale','pace-check','atlas-audit']){
  const file=path.join(__dirname,'lamplighters',name+'.cjs');
  execFileSync(process.execPath,[file,name==='atlas-audit'?path.join(root,'atlas.js'):root],{stdio:'inherit'});
}
for(const filename of fs.readdirSync(root).filter(f=>f.endsWith('.js')))execFileSync(process.execPath,['--check',path.join(root,filename)]);
for(const item of ['morning','cover',...['home','inn','shop','loft'].map(k=>'room-'+k),...['heroes','walkers','contact','pass','upstep','stride','guard','hit','strike','cheer'].map(k=>'dawn-'+k),'heroes','walkers','stride','cheer','village','village-east','village-north','pass','contact','upstep','strike','hit','foes0','foes1','foes2','bosses','vistas','vista0','vista1','vista2','commands','sides','floor','foreground','guard','relics','landmarks','wilds','surfaces','inventory',...['idle','wind','attack'].flatMap(mode=>['foes0','foes1','foes2','bosses'].map(name=>mode+'-'+name))])assert(fs.statSync(path.join(root,'art',item+'.webp')).size>20000);
for(const song of ['lamp','cave','fight'])assert(fs.statSync(path.join(root,'music',song+'.mp3')).size>80000);
assert(fs.statSync(path.join(root,'music','victory.mp3')).size>10000);
