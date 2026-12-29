// The Last Lamplighters · inside the doors of Vale
const Hearth=(()=>{
'use strict';
const files=['inn','shop','home','loft'],images=[];
function load(k){
 if(typeof Image==='undefined'||images[k])return images[k];
 const pic=images[k]=new Image();pic.src='art/room-'+files[k]+'.webp';return pic
}
const ownerRoom=c=>c%3===2?3:2;
const roomName=(c,k)=>['Inn','Shop',...([2,3].map(n=>(ownerRoom(c)===n?Neighbors[c]:Neighbors[c].visitor).name+'’s home'))][k];
const spots=[
 // Name, inspection tile, glint on the furniture in artwork coordinates.
 [['bedside table',4,5,51,121],['guest book',10,4,268,71],['red trunk',17,9,464,244]],
 [['silver chest',4,5,78,115],['brass scales',8,4,193,76],['anvil',16,4,390,102]],
 [['apple pie',4,6,69,134],['flower box',9,4,222,80],['basket of yarn',17,5,416,116]],
 [['brass chest',4,9,48,254],['star atlas',10,4,256,80],['telescope',17,5,450,62]]
];
const details=[
 ['Carved into the wood, nine tiny doors. Someone has colored in the first one.','The last entry is in your handwriting. You do not remember signing it.','The trunk smells like cedar and the inside of a winter coat.'],
 ['An apprentice has polished one corner down to the brass.','One tray holds a feather. The other holds the shadow of a feather. Perfectly level.','Every hammer blow has left a little crescent. Together they make a moon.'],
 ['A wedge is missing. Crumbs lead towards the smallest chair.','One packet is labeled “Plant after the first real morning.”','A tiny mitten waits for its twin. The thumb is on the wrong side.'],
 ['A map of the night sky is nailed to the lid. The hinges mark east and west.','A single star has walked across the fold between the pages.','For an instant you see a little room with someone looking through a telescope.']
];
const notes=[
 '“If the tree asks for breakfast, send for Cobb.”',
 'A damp envelope floats half an inch above the wood.',
 'A child has drawn the whole town inside one snowflake.',
 'A green shoot has grown straight through an old receipt.',
 'A little dial tells you the time by the length of your thumb.',
 'A warm thumbprint remains on a clay seal.',
 'A palace order forbids the issuing of any further palace orders.',
 'A cup rolls uphill when you look away.',
 'Three scratches in sea glass. Someone has been counting the waves.'
];
const key=(c,k,n)=>'room_'+c+'_'+k+'_'+n;
const hint=c=>{const q=Neighbors[c];return q.hint.replace('{spot}',spots[q.place][q.spot][0])};
function prize(c){
 const item=[1,0,2,3,5,4,2,4,4][c],coins=24+c*12;
 return {coins,item,text:coins+' gold · '+Vale.items[item][0]}
}
function loot(c,k){
 const spot=[[2,0,2,0],[1,2,0],[0,1,1,2],[0,2,1,2],[1,0,2],[2,0,0,1],[1,1,0,2],[2,2,1],[2,0,0,0]][c][k];
 const item=(c*5+k*2)%6,qty=item<3?2:1,coins=(c+k)%4===1?15+c*9:0;
 return {spot,item,qty,coins,text:coins?coins+' gold':Vale.items[item][0]+(qty>1?' × '+qty:'')}
}
const inspect=(c,k,n)=>n===(c+k)%3&&k!==3?notes[c]:details[k][n];
function build(c,k){
 const w=21,h=12,q=Neighbors[c],objects=[],start={x:10,y:9},end={x:10,y:11};
 const flip=[1,4,5,7].includes(c);
 const grid=Array.from({length:h},()=>Array(w).fill('#'));
 // Mirror some town layouts without mirroring characters, icons or input.
 const tile=x=>flip?20-x:x;
 const put=(o)=>{grid[o.y][o.x]='.';objects.push(o)};
 for(let y=5;y<=10;y++)for(let x=5;x<=16;x++)grid[y][tile(x)]='.';
 for(const [i,[name,x,y,px,py]] of spots[k].entries()){
  put({id:key(c,k,i),type:'search',x:tile(x),y,n:i,name,px:flip?508-px:px-4,py})
 }
 put({...end,id:'stepOut',type:'exit',n:0});
 const host=(n,x,y,p)=>put({id:'host_'+n,type:'host',x:tile(x),y,n,sprite:p.sprite,name:p.name});
 if(k===0){
  host(1,8,5,{name:'Innkeeper',sprite:1});
  if(c%3!==0)host(3,14,7,q.visitor)
 }else if(k===1)host(2,11,5,{name:'Outfitter',sprite:2});
 else if(k===ownerRoom(c))host(0,11,6,q);
 else host(3,11,6,q.visitor);
 const get=(x,y)=>grid[y]?.[x]||'#',walk=(x,y)=>get(x,y)==='.';
 return {zone:'hub',floor:0,chapter:c,indoor:true,room:k,flip,seed:561+c*671+k*3321,w,h,start,end,objects,get,walk,grid}
}
function camera(v){
 const cutX=(512-v.width)/2,cutY=(288-v.height)/2;
 const at=(n,limit)=>Math.max(-limit,Math.min(limit,n));
 return {x:-4+at((v.x-10)*24,cutX),y:at(v.y*24+10-144,cutY)}
}
function hit(l,x,y){
 return l.objects.find(o=>o.type==='search'&&Math.hypot(x-o.px,y-o.py)<20)
}
const lights=[
 [[433,101,27],[131,36,17],[324,63,12],[39,235,19],[497,197,19]],
 [[431,77,25],[183,52,14],[333,71,14],[489,239,20]],
 [[75,89,23],[270,76,13],[464,219,15],[102,31,15]],
 [[214,75,9],[305,77,9],[62,213,14],[467,214,12]]
];
const tones=['#ffb943','#79cfff','#bfd9ff','#82e5b5','#ffc772','#ff7a4c','#c58dff','#ad9bff','#8aeeff'];
function draw(g,l,v,a,t,still,{villager,actor,glow,sparkle}){
 const k=l.room,c=l.chapter,bg=load(k),accent=tones[c];
 const px=x=>l.flip?508-x:x-4;
 g.save();g.translate(-a.x,-a.y);g.imageSmoothingEnabled=true;
 if(bg?.complete&&bg.naturalWidth){
  g.save();if(l.flip){g.translate(504,0);g.scale(-1,1)}
  g.drawImage(bg,-4,0,512,288);g.restore()
 }else{
  g.fillStyle='#191731';g.fillRect(-4,0,512,288);
  g.fillStyle=['#7d3240','#2a4267','#434924','#422251'][k];g.fillRect(119,112,275,150)
 }
 g.save();g.globalCompositeOperation='screen';
 glow(250,115,220,accent,v.lit?.2:.085);
 for(const [x,y,r] of lights[k]){
  const pulse=Math.sin(8*t+y)*.07+Math.sin(15*t+x)*.05;
  glow(px(x),y,r*1.8,'#ff983b',.55+pulse);
  if(r>=23)for(let i=0;i<6;i++){
   const phase=(t*(.88+i*.055)+i*.31)%1,wx=px(x)+Math.sin(i*13.3+phase*3)*9;
   glow(wx,y+5-phase*17,5.7-phase*3,'#ffe770',.88*(1-phase))
  }
 }
 for(let i=0;i<33;i++){
  const x=(i*172.2+30+Math.sin(t*.5+i)*7)%510,y=272-((t*(3+i%4)+i*27.111)%233);
  g.fillStyle=accent;g.globalAlpha=.25+.22*Math.sin(t*1.8+i*2.1);g.fillRect(x,y,1.05,1.05)
 }
 g.restore();
 for(const o of l.objects)if(o.type==='search'){
  const active=v.done['knock_'+c]===1&&Neighbors[c].place===l.room&&Neighbors[c].spot===o.n,focus=v.focus===o.id;
  if(v.done[o.id]&&!active&&!focus)continue;
  const strength=still||active||focus?1:Math.pow((1+Math.cos(t*2.7+o.n*2))/2,3);
  const col=active?'#70ffdb':'#ffe6a1';
  g.save();g.globalAlpha=.58+.42*strength;
  const r=2.2+strength*2.2;
  glow(o.px,o.py,15,col,.97);
  g.shadowBlur=4;g.shadowColor='#3b1306';
  g.fillStyle=col;g.beginPath();g.moveTo(o.px,o.py-r*1.65);
  for(let n=1;n<8;n++){
   const a=n*Math.PI/4,d=n%2?.34:1;
   g.lineTo(o.px+Math.sin(a)*r*d,o.py-Math.cos(a)*r*d*1.65)
  }
  g.closePath();g.fill();sparkle(o.px,o.py,'#fffdea',r*.56);
  if(active||focus)sparkle(o.px+6,o.py-4,col,1.25);
  g.restore()
 }
 const actors=l.objects.filter(o=>o.type==='host').map(o=>({...o.stride||o,o}));
 const team=[v,...v.trail];
 for(let j=team.length-1;j>=0;j--){
  const p=team[j];if(!p||j&&team.slice(0,j).some(u=>Math.hypot(u.x-p.x,u.y-p.y)<.44))continue;
  actors.push({...p,id:v.party[j],j})
 }
 for(const p of actors.sort((a,b)=>a.y-b.y)){
  const x=p.x*24+12,y=p.y*24+20;
  if(p.o)villager(x,y,p.o.sprite,p.o,t);
  else actor(x,y,p.id,p.dir,v.moving?v.steps/1.65+p.j*.27:-1,t,!p.j,false,v.ranks[p.id],v.gear?.[p.id])
 }
 glow(252,282,26,'#ffe8ac',.44+.1*Math.sin(4*t));
 g.restore()
}
return {build,draw,camera,hit,key,load,ownerRoom,roomName,prize,inspect,hint,loot}
})();
