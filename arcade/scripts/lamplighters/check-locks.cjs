const assert=require('node:assert/strict');
const path=require('node:path');
const Locks=new Function(require('fs').readFileSync(path.join(process.argv[2]||__dirname,'locks.js'),'utf8')+';return Locks')();
const counts={};
for(let ch=0;ch<9;ch++)for(const [z,f] of [['main',2],['main',5],['a',1],['b',1],['c',1]]){
 const lock=Locks.make(ch,z,f);
 counts[lock.title]=(counts[lock.title]||0)+1;
 assert(!lock.won());
 const N=lock.w*lock.w;
 assert.equal(lock.cells().length,N);
 for(let j=0;j<7&&!lock.won();j++)lock.press((j*5+ch)%N);
 let it=0;
 while(!lock.won()){
  const i=lock.hint();
  assert(i>=0&&i<N);assert.notEqual(lock.press(i),false);assert(++it<100);
 }
}
console.log('45 solvable locks',counts)
