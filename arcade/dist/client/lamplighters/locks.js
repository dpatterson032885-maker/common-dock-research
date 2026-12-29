// Lantern mechanisms. Each lock starts with a known solution, not a random unsolvable state.
const Locks=(()=>{
'use strict';
const line=(length,fn)=>Array.from({length},(_,i)=>fn(i));
const row=(i,w)=>Math.floor(i/w),adj=(i,w)=>[i>=w?i-w:-1,i%w<w-1?i+1:-1,i<w*(w-1)?i+w:-1,i%w?i-1:-1];
function make(ch,z,f){
 const index=ch*5+(z==='main'?(f===2?0:3):({a:1,b:2,c:4})[z]);
 let seed=(index+31)*91873;
 const roll=n=>{seed=seed*16807%2147483647;return seed%n};
 const scramble=a=>{for(let i=a.length-1;i>0;i--){const n=roll(i+1);[a[n],a[i]]=[a[i],a[n]]}return a};
 const kind=(index+Math.floor(index/7)*2)%4;
 if(kind===0){
  let bits=511,answer=0;
  function press(i){
   for(const j of [i,...adj(i,3)])if(j>=0)bits^=1<<j;
   answer^=1<<i
  }
  scramble(line(9,i=>i)).slice(0,Math.min(7,3+Math.floor(ch/2))).forEach(press);
  return {w:3,title:'Nine panes',how:'Light all nine panes. Each press flips a pane and its neighbors above, below and beside it.',
   cells:()=>line(9,i=>({on:bits>>i&1,label:bits>>i&1?'◆':'◇'})),press,won:()=>bits===511,hint:()=>line(9,i=>i).find(i=>answer>>i&1)}
 }
 if(kind===1){
  const w=4,n=w*w,grid=Array(n).fill(0),source=roll(n),included=[source];
  while(included.length<n){
   const moves=included.flatMap(i=>adj(i,w).map((j,d)=>({i,j,d})).filter(a=>a.j>=0&&!included.includes(a.j)));
   const {i,j,d}=moves[roll(moves.length)];
   grid[i]|=1<<d;grid[j]|=1<<((d+2)%4);included.push(j)
  }
  const tiles=grid.slice();
  function press(i){tiles[i]=((tiles[i]<<1)&15)|(tiles[i]>>3)}
  tiles.forEach((_,i)=>{for(let k=roll(4);k;k--)press(i)});
  function powered(){
   const live=new Set([source]);
   for(const i of live)adj(i,w).forEach((j,d)=>{if(j>=0&&(tiles[i]>>d&1)&&(tiles[j]>>((d+2)%4)&1))live.add(j)});
   return live
  }
  if(powered().size===n)press(grid.findIndex(a=>a!==15));
  function cells(){
   const live=powered();
   return tiles.map((v,i)=>({on:live.has(i),source:i===source,wire:v,label:''}))
  }
  return {w,title:'Borrowed fire',how:'Rotate the channels to carry the spark from the white star to every tile. Tap a tile to turn it clockwise.',cells,press,won:()=>powered().size===n,hint:()=>tiles.findIndex((v,i)=>grid[i]!==v)}
 }
 if(kind===2){
  const w=4,n=w*w,goal=Array.from({length:4},()=>scramble([0,0,1,1])).flat(),value=line(n,i=>1+roll(6)),lit=Array(n).fill(0);
  const sums=bits=>line(8,j=>bits.reduce((a,v,i)=>a+(v&&j===(j<4?row(i,w):4+i%w)?value[i]:0),0));
  const targets=sums(goal);
  return {w,title:'The weighhouse',how:'Light tiles so each row and column adds up to its target. The margins show current and target sums.',
   cells:()=>lit.map((v,i)=>({on:v,label:value[i]})),meters:()=>sums(lit).map((v,i)=>[v,targets[i]]),
   press:i=>{lit[i]^=1},won:()=>sums(lit).every((v,i)=>v===targets[i]),hint:()=>lit.findIndex((v,i)=>v!==goal[i])}
 }
 const w=4,n=w*w;
 function extend(path,goal){
  if(path.length===n)return goal===undefined||path.at(-1)===goal?path:null;
  for(const v of scramble(adj(path.at(-1),w))){
   if(v<0||path.includes(v)||v===goal&&path.length!==n-1)continue;
   const next=extend([...path,v],goal);if(next)return next
  }
  return null
 }
 const path=[roll(n)],goal=extend(path).at(-1);
 return {w,title:'A single thread',how:'Starting at 1, step to a neighboring tile each time. Visit every tile once and finish on the star. Tap a numbered tile to retrace your steps.',
  cells:()=>line(n,i=>({on:path.includes(i),label:path.includes(i)?path.indexOf(i)+1:i===goal?'✦':'·',source:path.at(-1)===i})),
  press:i=>{if(path.includes(i))path.splice(path.indexOf(i)+1);else if(adj(path.at(-1),w).includes(i)&&(i!==goal||path.length===n-1))path.push(i);else return false},
  won:()=>path.length===n,hint:()=>{const solution=extend(path,goal);return solution?solution[path.length]:path[path.length-2]}}
}
return {make};
})();
