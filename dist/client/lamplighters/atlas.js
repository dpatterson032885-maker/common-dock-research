// Lamplighter field atlas. Coordinates are zero-based tiles. Sprites and terrain
// use a 512 by 288 logical grid with higher-resolution character layers.
const Atlas=(()=>{
'use strict';
const T=24,W=512,H=288,DIR=[[1,0],[0,1],[-1,0],[0,-1]],TAU=Math.PI*2;
const floorCount=zone=>zone==='hub'?1:zone==='main'?6:3;
function rng(key){
 return ()=>{key=key+0x6D2B79F5|0;let z=Math.imul(key^key>>>15,1|key);z^=z+Math.imul(z^z>>>7,61|z);return ((z^z>>>14)>>>0)/4294967296}
}
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),round=Math.round;
function build(chapter=0,zone='hub',floor=0){
 const hub=zone==='hub',main=zone==='main',z=['hub','main','a','b','c'].indexOf(zone),last=floorCount(zone)-1===floor;
 const seed=19632+chapter*49791+z*6187+floor*2783,random=rng(seed);
 const int=n=>Math.floor(random()*n),pick=v=>v[int(v.length)],shuffle=v=>{for(let i=v.length-1;i>0;i--){const j=int(i+1);[v[j],v[i]]=[v[i],v[j]]}return v};
 const nx=4+int(2)+(main&&floor>=3?1:0),ny=4+int(2),dx=9+int(2),dy=8+int(2);
 const w=hub?43:dx*nx+4,h=hub?33:dy*ny+4;
 const grid=Array.from({length:h},()=>Array(w).fill(hub?'~':'#'));
 const get=(x,y)=>grid[y]?.[x]||'#',set=(x,y,c)=>{if(grid[y]?.[x])grid[y][x]=c};
 const walk=(x,y)=>'.:=,-'.includes(get(x,y));
 const objects=[],houses=[],props=[],ids={};
 const add=(type,x,y,n=ids[type]||0)=>{ids[type]=n+1;objects.push({id:[chapter,zone,floor,type,n].join('_'),type,x,y,n});return {x,y}};
 const rect=(x,y,b,d,c)=>{for(let j=y;j<y+d;j++)for(let i=x;i<x+b;i++)set(i,j,c)};
 const each=f=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)f(x,y,get(x,y))};
 let start,end,style;
 if(hub){
  style='town';
  // The outer islands and waterways vary but the heart of every settlement
  // retains a secluded public square, a lodge and a workshop.
  each((x,y)=>{
   const d=Math.hypot((x-21)/18.5,(y-16)/14.3)+Math.sin((x+y)*.85+chapter)*.035+Math.cos(x*.68-y*.6+z)*.035;
   if(d<1.035)set(x,y,d>.84?'*':'.')
  });
  const river=(chapter%2?32:10),flow=y=>river+round(Math.cos(y*.35+chapter)*1.2);
  for(let y=1;y<h-1;y++)rect(flow(y)-1,y,2,1,'~');
  const square=chapter===0?':':'-';
  for(let y=4;y<=29;y++){
   const x=21+round(1.5*Math.sin(y*.5+chapter))*(y>22||y<11?1:0);
   for(let i=x-1;i<=x+1;i++)set(i,y,square)
  }
  for(let x=4;x<39;x++)for(let y=16;y<19;y++)set(x,y,get(x,y)==='~'?'=':square);
  rect(12,15,19,4,square);rect(18,11,7,12,square);
  for(let y=14;y<=21;y++)for(let x=13;x<=29;x++){
   if(y===15||y===20||x===14||x===28||x===21)set(x,y,square);
   else if(get(x,y)==='~'||get(x,y)==='*')set(x,y,'.')
  }
  for(let x=9;x<=33;x++)set(x,22,get(x,22)==='~'?'=':square);
  for(let y=20;y<24;y++)for(let x=7;x<36;x++)if(get(x,22)==='=')set(x,y,y===21||y===22?'=':'~');
  // Solid masonry occupies the foot of a roof. Light poles and trees never
  // block an otherwise clear road.
  const cabin=(x,y,kind)=>{
   rect(x-2,y-3,5,4,'@');houses.push({x,y,kind});
   if(y===14)rect(x-2,y+1,5,1,square);
  };
  const village=[[14,14,28,14],[13,13,28,14],[14,14,29,12],[14,12,27,13],[14,14,28,14],[13,12,28,14],[14,13,29,13],[13,12,29,12],[14,14,29,13]][chapter];
  const [ix,iy,sx,sy]=village;
  cabin(ix,iy,0);cabin(sx,sy,1);
  if(chapter%3!==2)cabin(chapter%2?14:27,7,2);
  if(chapter%3!==1)cabin(chapter%2?27:15,26,3);
  if([1,5,7,8].includes(chapter)){
   // Canals, lava channels and sky-walks cut across the public square.
   for(let x=7;x<=35;x++){
    if(x<12||x>30||Math.abs(x-21)<=1)continue;
    const span=(x>=14&&x<=16)||(x>=23&&x<=25);
    if(!span)set(x,21,'~');
    if(chapter===1||chapter===8)set(x,19,span?'=':'~')
   }
   if(chapter===1||chapter===8)for(let x=10;x<=32;x++)if(Math.abs(x-21)>2)set(x,18,'=');
   if(chapter===7||chapter===5){
    for(let j=11;j<17;j++)for(const x of [17,25])set(x,j,j===15?'=':'~')
   }
  }
  if(chapter===3||chapter===0){
   for(const [x,y] of [[18,13],[24,13],[17,12],[25,12],[12,19],[30,19],[16,21],[26,21]])set(x,y,'*')
  }
  if(chapter===2||chapter===4)for(let j=15;j<=21;j++)for(let i=12;i<=30;i++){
   if(Math.abs(i-21)>1&&Math.abs(j-17)>0&&walk(i,j))set(i,j,'.')
  }
  rect(20,11,3,3,'@');
  props.push({type:'monument',x:21,y:13});
  for(const [x,y] of [[17,15],[25,15],[17,19],[25,19],[19,8],[23,8],[13,22],[29,22],[6,15],[36,15],[19,26],[23,26]]){
   if(!walk(x,y)) continue;
   set(x,y,'@');props.push({type:'lamp',x,y})
  }
  start={x:21,y:17};
  add('npc',21,14,0);add('npc',15,20,3);add('npc',24,20,4);add('npc',30,17,5);
  for(const o of objects)if(!walk(o.x,o.y))set(o.x,o.y,square);
  add('travel',19,20);
  // Make an unobstructed landing next to each gate even at a high tide.
  for(const [x,y] of [[21,6],[5,17],[37,17],[21,28]]){
   for(let u=x-1;u<=x+1;u++)for(let v=y-1;v<=y+1;v++)if(!walk(u,v)&&get(u,v)!=='@')set(u,v,square);
   const spot=add('entry',x,y);if(x===21&&y===6)end=spot
  }
  each((x,y,c)=>{
   if(c!=='.'||Math.abs(x-21)<5||Math.abs(y-17)<3||y>=19&&y<=23||random()>.24)return;
   if(!walk(x+1,y)||!walk(x,y+1)||!walk(x-1,y))set(x,y,'*')
  });
  // Doors occupy their own wall tile. Keep a lane to the public square
  // even where trees previously surrounded a decorative cottage.
  for(const p of houses){
   if(p.kind>=2)for(let x=p.x;x!==21;x+=Math.sign(21-x)){
    if(get(x,p.y+1)!=='@')set(x,p.y+1,square)
   }
   set(p.x,p.y+1,square);set(p.x,p.y,square);add('door',p.x,p.y,p.kind)
  }
 }else{
  const themes=['grove','grotto','mine','temple','ruin','forge','keep','spire','palace'];
  style=themes[chapter];
  const rough=chapter<=2||chapter===5||zone==='a',island=chapter===7||chapter===1||zone==='b';
  // A region's underground routes follow a growing room graph. Blending
  // long branches and cross-links leaves replayable shortcuts without
  // forbidding detours. Room centers lie on different axes every floor.
  const rooms=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   let x=2+i*dx+Math.floor(dx*.5)+int(3)-1,y=2+j*dy+Math.floor(dy*.5)+int(3)-1;
   rooms.push({x,y,i,j,adj:[],index:rooms.length})
  }
  const neighbors=r=>DIR.map(([i,j])=>i+r.i>=0&&i+r.i<nx&&j+r.j>=0&&j+r.j<ny&&rooms[(j+r.j)*nx+i+r.i]).filter(Boolean);
  const join=(a,b)=>{a.adj.push(b);b.adj.push(a)};
  const origin=pick(rooms),seen=new Set([origin]),stack=[origin];
  const turn=pick([.1,.2,.32,.55,.78]);
  while(stack.length){
   const p=random()<turn?int(stack.length):stack.length-1,r=stack[p];
   const fresh=neighbors(r).filter(v=>!seen.has(v));if(!fresh.length){stack.splice(p,1);continue}
   const t=pick(fresh);join(r,t);stack.push(t);seen.add(t)
  }
  const loops=int(4)+1;
  for(let j=0;j<loops;j++){
   const r=pick(rooms),other=pick(neighbors(r).filter(v=>!r.adj.includes(v)));if(other)join(r,other)
  }
  const far=r=>{
   const q=[r];rooms.forEach(v=>v.dist=Infinity);r.dist=0;
   for(const u of q)for(const v of u.adj)if(v.dist>u.dist+1){q.push(v);v.dist=u.dist+1}
   return q.at(-1)
  };
  const first=far(origin),final=far(first),open=rough?'.':'-';
  for(const r of rooms){
   const large=r===first||r===final||random()<.27;
   const a=large?3:2+int(2),b=large?3:2+int(2),curved=rough||random()<.27;
   // Carve a chamber, then erode selected corners. Nonlinear room edges
   // give woodland, tide-pool, mine and foundry floors visible relief.
   for(let y=-b;y<=b;y++)for(let x=-a;x<=a;x++){
    if(curved&&Math.abs(x)+Math.abs(y)>a+b-1-int(2))continue;
    if(rough&&(Math.abs(x)===a||Math.abs(y)===b)&&random()<.19)continue;
    set(r.x+x,r.y+y,open)
   }
   if(!curved&&large&&random()<.65)for(const sx of [-2,2])for(const sy of [-2,2])set(r.x+sx,r.y+sy,'#');
   rect(r.x-1,r.y-1,3,3,open)
  }
  for(const r of rooms)for(const q of r.adj){
   if(r.index>q.index)continue;
   const horiz=r.i!==q.i;
   let x=r.x,y=r.y;
   const c=island?'=':rough?':':',',radius=random()<.19?1:0;
   const pen=()=>{
    const shape=(x,y)=>{if(get(x,y)==='#'||get(x,y)==='~')set(x,y,c)};
    for(let j=-radius;j<=1;j++)for(let i=-radius;i<=1;i++)shape(x+i,y+j)
   };
   const moveX=a=>{while(a!==x){x+=Math.sign(a-x);pen()}},moveY=a=>{while(a!==y){y+=Math.sign(a-y);pen()}};
   if(horiz){moveX(round((r.x+q.x)*.5));moveY(q.y);moveX(q.x)}
   else{moveY(round((r.y+q.y)*.5));moveX(q.x);moveY(q.y)}
  }
  const mark=int(6);
  each((x,y,c)=>{
   if(c!=='#')return;
   if(island||chapter===5&&Math.sin(x*.32)+Math.cos(y*.5)>.22||Math.cos((x+y)*.31+mark)+Math.cos(y*.42)+Math.sin(x*.62)>(rough?1.65:2.22))set(x,y,'~');
   else if(chapter===0)set(x,y,'*')
  });
  start={x:first.x,y:first.y};add('back',first.x,first.y+1);
  end=add(last?'boss':'next',final.x,final.y);
  const available=shuffle(rooms.filter(r=>r!==first&&r!==final));
  const addAt=(type,r)=>add(type,r.x,r.y);
  const levers=main?1+Math.floor(floor/2):1+(floor===2?1:0);
  const loot=2+int(3);
  available.sort((a,b)=>a.adj.length-b.adj.length||b.dist-a.dist);
  for(let j=0;j<levers;j++)addAt('switch',available.shift());
  addAt('lore',available.shift());
  for(let j=0;j<loot;j++)addAt('chest',available.shift());
  for(const r of rooms)props.push({type:'room',x:r.x,y:r.y});
 }
 // Discard one-cell pockets disconnected by eroded corners.
 const idx=start.y*w+start.x,reached=new Set([idx]),q=[idx];
 for(const p of q)for(const n of [p-1,p+1,p-w,p+w]){
  if(!reached.has(n)&&walk(n%w,Math.floor(n/w))){q.push(n);reached.add(n)}
 }
 each((x,y)=>{if(walk(x,y)&&!reached.has(y*w+x))set(x,y,hub?'*':'#')});
 return {chapter,zone,floor,w,h,grid,get,walk,objects,start,end,seed,houses,props,style}
}

// THE PALETTE
const ramp=s=>s.split(' ').map(k=>'#'+k);
const dyes=[
 ['10242d 153c39 1d4f44 326748 63944c aaca6b','0c242e 143846 205653 37836a 64a561 b1d06e','0c162d 192b44 324566 46648a 7695a1 a0c6be','091a31 0d354e 135268 196e79 379c9a 6ce7c5','4affe2 ffd56a f29c5f'],
 ['122b3e 18465d 296578 509097 78afa4 b0e6b2','0c1838 14375a 145676 21858f 67c6af b2eed9','111a3b 232b55 41406d 585d8b 9e9bbe e9ced3','081433 0d2956 12407d 215aa9 298bbd 77edf4','6befff f9e28e fb9c80'],
 ['19273e 273954 43587a 7898b2 afced7 ecf6ff','12243b 1f4255 45697a 6d9fab b8d3df f7fcff','16203c 273354 344673 445f8a 7d95b2 f4fbff','0e1641 182957 214783 326a9f 559ac6 97f5ff','95ddff f9e6ac a2dfff'],
 ['182d34 1c433f 2a5a46 48814b 8cac5c d7d758','172740 1f3f45 275d47 51844b 8ebb52 d9d878','1b203e 303a56 505777 8383a1 b3b4bb e9ddc2','111c40 142f52 254268 4c6190 6fb2a9 90fff0','bdf876 ffc17b de86cc'],
 ['412039 61334a 8c4b4e ae6652 d99564 f9cb81','2e1536 593248 895053 a7734a d79f5c f8ce71','1c132b 3d233a 673647 924b4b cc7655 efb775','171534 271f43 372b53 5e3664 a75775 e5967d','ffca6b f49556 ffbc87'],
 ['301632 4b2339 6c3240 864144 a85549 cc7454','220f27 3b1d33 562737 7d3444 b33e42 d86535','140f26 291731 422646 593451 8a525e bc7b65','420f26 841d29 d23826 fb672d ffaa45 ffe16e','ff7c3e ffd055 fd85a7'],
 ['131a30 222646 363058 523e69 725581 9a80ad','15132c 241d44 3c2657 582f70 914887 ca75a6','100f2a 211d3b 353255 4f4671 78658b b58aa9','0e0d22 18152d 281d47 3b265d 61398c 9b56aa','ef87ed ffb187 9d86ff'],
 ['172341 22365c 36567a 4b7595 769fbc acd4ee','171e3d 263360 354789 5768a0 78a9d9 e8e5fe','0c142d 212347 383768 545193 937ec0 d1c9ec','070a20 10122f 151843 302663 55498f d2c2fa','99cfff fde39f 9aeaff'],
 ['0e172c 121e3b 203250 384568 386386 4a9ab6','08142b 122344 1a345b 2a4b76 307e91 61c0d7','090d24 101534 1e2348 383763 515881 8588b7','050a20 081331 0b2141 103350 165577 38aca3','55e4ff fbbc76 9188dc']
].map(group=>group.map(ramp));
const wood=ramp('21172a 3c2430 693c37 99563e c58250 f0b965');
const gold=ramp('321c29 733927 a85028 e28a32 ffcc65 fff6af');
const amber=ramp('391a22 69262e ae402e e9682a ffac3a fff99a');
const roof=[ramp('261837 542544 863144 ba473e e46b45 ff9b50'),ramp('141731 202554 393c78 5f589e 9d77b1 e99c92'),ramp('19152a 3f1e32 6f3742 9b5841 d49453 f2c56f')];
const path=[ramp('422639 5c3742 7d5248 a16d55 bd8e69 e6bb7b'),ramp('43293e 633a50 8f5963 a36b6a b17c74 d3987f')];
const ink='#0b1021';
let g;
const box=(x,y,w,h,c)=>{if(!w||!h)return;g.fillStyle=c;g.fillRect(round(x),round(y),w,h)};
const dot=(x,y,c)=>box(x,y,1,1,c);
function rule(x,y,u,v,c,t=1){
 const l=Math.max(Math.abs(u-x),Math.abs(v-y),1);
 g.fillStyle=c;for(let n=0;n<=l;n++)g.fillRect(round(x+(u-x)*n/l),round(y+(v-y)*n/l),t,t)
}
function oval(x,y,rx,ry,c){
 g.fillStyle=c;for(let v=-ry;v<=ry;v++){const span=round(rx*Math.sqrt(1-(v*v)/(ry+.2)**2));g.fillRect(round(x)-span,round(y)+v,span*2+1,1)}
}
function glow(x,y,r,c,a=.4){
 const blend=g.globalAlpha;g.globalAlpha=blend*a;
 const gg=g.createRadialGradient(x,y,0,x,y,r);
 gg.addColorStop(0,c);gg.addColorStop(.38,c+'74');gg.addColorStop(1,c+'00');
 g.fillStyle=gg;g.fillRect(x-r,y-r,r*2,r*2);g.globalAlpha=blend
}
function sparkle(x,y,c,r=2){
 box(x,y-r,1,r*2+1,c);box(x-r,y,r*2+1,1,c);dot(x,y,'#fffde3')
}
function shadow(x,y,a,b){oval(x,y,a,b,'#09082083')}
function tuft(x,y,c,i=3){
 box(x-3,y,7,1,c[1]);box(x-2,y-1,5,1,c[2]);
 box(x-2,y-2,1,2,c[i]);dot(x-3,y-3,c[i]);box(x,y-3,1,3,c[i]);dot(x+1,y-4,c[Math.min(5,i+1)]);
 dot(x+2,y-2,c[Math.min(5,i+1)]);dot(x+3,y-3,c[i])
}
function shroom(x,y,c){
 shadow(x,y,4,1);box(x-1,y-5,3,5,ink);box(x-1,y-4,2,4,'#edd59f');
 box(x-4,y-5,8,2,c[0]);box(x-3,y-7,6,3,c[2]);box(x-2,y-8,4,3,c[3]);dot(x-1,y-7,'#fff1a6');dot(x+2,y-5,'#fffdeb')
}
function foliage(x,y,w,h,c,r,shade=0){
 // Overlap groups of scalloped leaves. The upper-left facets catch the light.
 oval(x,y,w,h,c[0]);
 for(let j=0;j<7;j++){
  const a=TAU*j/7,xx=x+round(w*.69*Math.cos(a)),yy=y+round(h*.7*Math.sin(a)),q=round(w*.47);
  oval(xx,yy,q,round(h*.49),c[0]);oval(xx,yy-1,q-1,round(h*.49)-1,c[1])
 }
 for(let j=0;j<4;j++){
  const cy=y+round(h*(.52-j*.42)),k=round((1-Math.abs(j-1.5)*.12)*w);
  for(let v=-k;v<k;v+=2+Math.floor(r()*4)){
   const n=clamp(j+1+shade+Math.floor(r()*2)-Number(v>w*.25)-Number(j===3),1,4);
   const yy=cy+Math.floor(r()*3),xx=x+v,hh=2+Math.floor(r()*3);
   box(xx-1,yy,4,2,c[n-1]);box(xx-1,yy-hh+1,2,hh,c[n]);box(xx+1,yy-hh,2,hh,c[n]);dot(xx,yy-hh-1,c[Math.min(5,n+1)]);
   if(r()<.28)dot(xx-1,yy-hh,c[5])
  }
 }
}
function pine(x,y,c,r){
 shadow(x,y,12,4);box(x-3,y-23,7,23,ink);box(x-2,y-20,3,19,wood[2]);
 for(let j=0;j<4;j++){
  const n=16-j*3,yy=y-j*9-6;
  for(let k=0;k<=n;k++){
   const width=round(k*.96);
   box(x-width,yy-n+k,width*2+1,2,c[0]);box(x-width+1,yy-n+k,width*2-1,1,c[k<3?3:1]);
   for(let l=-width+1;l<width;l+=2){
    const shade=clamp(round(4-k/n*2-(l>2?.9:0)+r()*1.3),1,5);box(x+l,yy-n+k,2,1,c[shade])
   }
  }
  for(let i=-n;i<=n;i+=4){box(x+i,yy+1,3,2,c[0]);box(x+i+1,yy+3,1,2,c[1]);dot(x+i,yy,c[3])}
 }
}
function tree(x,y,c,r,huge=false){
 const a=huge?30:17,b=huge?24:14,k=huge?2:1;
 shadow(x,y,a,round(b*.35));box(x-4*k,y-23*k,9*k,23*k,c[0]);
 for(const u of [-1,1]){
  rule(x-1,y-6*k,x+u*10*k,y-1,wood[1],k*2);rule(x,y-12*k,x+u*11*k,y-20*k,c[0],k*3)
 }
 box(x-3*k,y-20*k,k*3,20*k,wood[2]);box(x-2*k,y-14*k,k,12*k,wood[3]);
 foliage(x,y-21*k,a,b,c,r,-1);foliage(x-3*k,y-27*k,round(a*.77),round(b*.77),c,r)
}
function rock(x,y,a,c,r){
 const h=round(a*.72),u=round(a*.53);
 oval(x,y-1,a,3,c[0]);box(x-a+1,y-h,a*2-1,h,c[0]);box(x-a+2,y-h+1,a*2-3,h-1,c[1]);
 oval(x,y-h,a,h,c[0]);oval(x,y-h,a-1,h-1,c[2]);oval(x-2,y-h-1,a-3,h-2,c[3]);
 box(x-a+2,y-h,3,h-1,c[2]);box(x-2,y-h+2,5,h-1,c[2]);
 box(x-u,y-h*2+1,u+2,2,c[4]);box(x-u-1,y-h*2+3,2,1,c[5]);
 for(let j=0;j<u;j++)dot(x+round((r()-.5)*a),y-round(r()*h),c[1])
}
function gem(x,y,c,s=1){
 for(let j=0;j<6*s;j++){
  const q=round(j*.6);
  box(x-q,y+j,q*2+1,1,c[3]);box(x,y+j,q+1,1,c[2]);box(x-q,y+j,1,1,c[4]);
  box(x-q,y+12*s-j,q*2+1,1,c[2]);box(x,y+12*s-j,q+1,1,c[1]);dot(x-q,y+12*s-j,c[3])
 }
 box(x-3*s,y+6*s,6*s+1,1,c[4]);dot(x,y,c[5]);dot(x-1,y+3*s,c[5])
}
function pane(x,y,w,h,c,lit=true){
 box(x-2,y-2,w+4,h+4,wood[0]);box(x-1,y-1,w+2,h+2,c[3]);box(x,y,w,h,lit?amber[3]:c[1]);
 if(lit){
  box(x,y+2,w,h-3,amber[4]);box(x+1,y+2,w-3,round(h*.55),amber[5])
 }
 box(x+round(w*.5)-1,y,2,h,wood[1]);box(x,y+round(h*.5),w,1,wood[1]);box(x-3,y+h+1,w+6,3,wood[1]);box(x-2,y+h+1,w+4,1,wood[4]);
 if(lit)glow(x+w*.5,y+h*.5,20,'#ffb13f',.46)
}
function lantern(x,y,s=1){
 const a=round(3*s);
 box(x-a-1,y-6,a*2+3,11,ink);box(x-a,y-5,a*2+1,9,gold[2]);box(x-2,y-4,5,7,amber[4]);box(x-1,y-3,3,5,amber[5]);
 box(x-a-1,y-6,a*2+3,2,gold[1]);box(x-2,y-8,5,2,gold[3]);dot(x,y-9,gold[5]);box(x-2,y+5,5,1,gold[3]);glow(x,y,22,'#ff8a32',.26)
}
function lamppost(x,y){
 shadow(x,y,8,3);box(x-2,y-24,5,23,ink);box(x-1,y-21,2,17,wood[3]);box(x-5,y-4,11,4,ink);box(x-3,y-5,7,3,wood[2]);
 box(x-3,y-6,7,1,gold[3]);box(x-3,y-16,7,1,gold[3]);lantern(x,y-24);glow(x,y-24,47,'#ffa648',.23)
}

function cottage(x,y,kind,chapter,c,r,f){
 const col=chapter===2?c[1]:chapter===4||chapter===5?roof[2]:chapter>=6?c[2]:roof[(kind+(chapter===1?1:0))%3];
 const base=chapter===4?wood:c[2],plaster=chapter>=6?base[3]:chapter===1?'#c89177':'#c0906e';
 shadow(x+1,y-2,64,9);
 box(x-53,y-64,106,63,ink);box(x-51,y-58,102,51,plaster);
 for(let j=0;j<6;j++){
  const cy=y-6-j*4;box(x-51,cy,102,4,base[1]);
  for(let k=0;k<7;k++){
   const cx=x-51+((k*16+j%2*8)%107);
   box(cx,cy,Math.min(15,x+51-cx),3,base[2+Math.floor(r()*2)]);box(cx,cy,Math.min(12,x+51-cx),1,base[3])
  }
 }
 for(let j=-48;j<=48;j+=16){
  box(x+j-2,y-59,5,45,wood[0]);box(x+j-1,y-56,2,40,wood[2]);box(x+j-1,y-41,1,30,wood[3])
 }
 box(x-51,y-51,102,9,wood[0]);box(x-51,y-43,102,5,'#1a12265e');
 box(x-51,y-20,102,4,wood[1]);box(x-51,y-20,100,1,wood[3]);
 for(const d of [-1,1]){
  const u=x+d*30;rule(u-d*9,y-23,u-d*18,y-33,wood[1],3);
  pane(u-7,y-34,14,16,wood);if(kind===0||kind===3)for(let i=0;i<6;i++){const z=u-7+i*3;box(z,y-15,3,3,c[1][3]);dot(z+1,y-16,i%2?c[4][2]:gold[4])}
 }
 box(x-13,y-38,26,38,wood[0]);box(x-10,y-34,20,34,wood[2]);
 for(let j=-8;j<10;j+=4){box(x+j,y-34,1,34,wood[1]);box(x+j+1,y-34,1,34,wood[3])}
 pane(x-5,y-29,10,9,wood);box(x-8,y-11,3,3,gold[1]);box(x-8,y-12,2,2,gold[4]);
 box(x-15,y-3,30,5,base[1]);box(x-14,y-3,28,2,base[4]);box(x-17,y+2,34,2,base[2]);box(x-16,y+2,32,1,base[4]);
 // Tapered slate or tiled roof, lit in overlapping rows.
 const roofY=y-92;
 box(x+23,roofY-8,13,23,base[0]);box(x+25,roofY-7,9,20,base[3]);
 box(x+22,roofY-10,15,5,base[1]);box(x+23,roofY-11,13,2,base[4]);f.push([x+29,roofY-12,'smoke']);
 for(let j=0;j<9;j++){
  const a=44+j*2,b=roofY+j*6;
  box(x-a-1,b-1,a*2+2,10,col[0]);box(x-a,b,a*2,6,col[1]);
  for(let d=-a;d<a;d++){
   const n=(d+a+(j%2)*5)%10;
   if(n===0){box(x+d,b+1,1,5,col[0]);continue}
   const tone=n<2?2:n<4?3:2+Number(r()>.85);box(x+d,b,1,5,col[tone]);
   if(n<4)box(x+d,b+1,1,2,col[tone+1]);if(n>1&&n<9)box(x+d,b+4,1,1,col[3]);
   if(chapter===2||j===8&&r()>.9)box(x+d,b,1,chapter===2?2:1,col[5])
  }
 }
 for(const d of [-1,1]){
  rule(x+d*45,roofY-1,x+d*63,y-39,wood[0],3);rule(x+d*45,roofY-1,x+d*63,y-39,wood[4]);
  box(x+d*57-2,y-39,5,4,wood[1]);box(x+d*57-1,y-40,3,2,gold[4]);
 }
 box(x-47,roofY-3,94,4,col[0]);box(x-46,roofY-3,92,2,col[4]);box(x-62,y-39,124,3,wood[1]);box(x-61,y-39,122,1,wood[4]);
 // Region-specific rooflines and arcade awnings.
 if(chapter===6||chapter===8||chapter===5){
  const q=base;
  for(let dx=-54;dx<=54;dx+=12){
   const d=dx+x;box(d-6,y-83,12,42,q[1]);box(d-6,y-83,11,41,q[2]);
   for(let n=0;n<5;n++){
    box(d-6,y-81+n*8,11,1,q[3]);box(d-6,y-82+n*8,11,1,q[1])
   }
   box(d-6,y-88,12,10,q[0]);if(dx%24){box(d-6,y-97,12,14,q[1]);box(d-5,y-96,10,12,q[3]);box(d-5,y-96,10,2,q[4])}
  }
  box(x-60,y-81,120,4,q[1]);box(x-59,y-81,118,1,q[4]);
  for(const d of [-1,1]){
   const xx=x+d*32;
   box(xx-9,y-80,18,37,col[0]);box(xx-8,y-80,16,36,col[3]);box(xx-6,y-79,12,33,col[1]);
   gem(xx,y-75,gold,2)
  }
 }
 if(chapter===4||chapter===1){
  for(let j=0;j<12;j++){
   const u=x-59+10*j;const c=j%2===0?(chapter===4?roof[0]:roof[1]):gold;
   box(u,y-56,10,16,c[3]);box(u,y-54,10,10,c[4]);box(u,y-41,10,5,c[1]);box(u+1,y-39,8,5,c[2]);box(u+1,y-40,8,3,c[3]);
  }
 }
 if(chapter===3||chapter===7){
  for(let i=-48;i<49;i+=8){
   const b=round(28*Math.sqrt(1-i*i/2500));
   const a=chapter===3?c[1]:c[2];
   box(x+i-4,y-62-b,8,b+18,a[1]);box(x+i-3,y-61-b,6,b+13,a[3]);box(x+i-2,y-62-b,4,Math.min(21,b),a[4]);box(x+i-2,y-64-b,4,2,gold[4])
  }
  box(x-52,y-62,104,3,gold[2]);box(x-52,y-62,104,1,gold[4]);box(x-50,y-45,99,1,gold[3])
 }
 // Dormer and timber braces.
 for(let i=0;i<=24;i++){
  box(x-i,y-65+i,i*2+1,1,wood[0]);if(i>4)box(x-i+5,y-65+i,(i-5)*2+1,1,wood[2]);
  if(i>2){box(x-i+1,y-65+i,3,1,gold[3]);box(x+i-3,y-65+i,3,1,gold[2])}
 }
 pane(x-5,y-53,10,12,wood);
 for(let i=-45;i<=45;i+=90){
  const sx=x+i;lantern(sx,y-25);f.push([sx,y-25,'lamp'])
 }
 // Hand-painted hanging shield at the shop or lodge.
 const xx=x-20;rule(xx-2,y-38,xx-2,y-25,wood[0]);box(xx-10,y-34,17,18,ink);box(xx-9,y-33,15,16,wood[3]);box(xx-8,y-32,13,14,wood[1]);
 if(kind===0){
  oval(xx-2,y-25,5,5,gold[4]);oval(xx,y-27,4,4,wood[1]);dot(xx+2,y-26,amber[5])
 }else{
  rule(xx-5,y-21,xx+2,y-29,'#fef1c2',2);rule(xx-6,y-26,xx-1,y-21,gold[3],2);dot(xx-6,y-20,gold[5])
 }
 if(chapter!==4)for(let i=-1;i<=1;i+=2)foliage(x+i*49,y-6,9,6,c[1],r,-1)
}
function monument(x,y,ch,c,r,f){
 const m=c[2],h=c[4][0];
 if(ch===0||ch===3){
  const a=c[1];
  if(ch===0){box(x+8,y-105,13,32,m[1]);box(x+8,y-103,9,30,m[2]);box(x+6,y-106,17,6,m[3]);box(x+7,y-105,16,1,m[4]);f.push([x+14,y-107,'smoke'])}
  for(const [u,v] of [[-29,-66],[26,-59],[4,-91]]){
   rule(x,y-21,x+u,y+v,wood[0],7);rule(x+1,y-21,x+u+1,y+v,wood[3],2)
  }
  tree(x,y-7,a,r,true);foliage(x-23,y-59,21,17,a,r);foliage(x+23,y-58,24,16,a,r);foliage(x+6,y-75,28,16,a,r);
  for(let i=0;i<23;i++)dot(x+round(r()*69)-35,y-round(r()*29)-49,i%2?gold[5]:h);
  for(let i=-1;i<=1;i+=2){rule(x+i*31,y-58,x+i*31,y-39,wood[3]);lantern(x+i*31,y-37);f.push([x+i*31,y-37,'lamp'])}
 }else if(ch===1){
  for(let j=0;j<68;j++){
   const a=10+round(j/12);box(x-a-1,y-86+j,2*a+3,1,m[0]);box(x-a,y-86+j,2*a,1,j%22<11?m[4]:roof[0][3]);
   box(x+5,y-86+j,a-5,1,'#0e133b77')
  }
  box(x-15,y-93,31,11,m[0]);box(x-13,y-92,27,9,m[2]);pane(x-9,y-103,18,17,m);box(x-16,y-108,32,5,m[1]);glow(x,y-95,60,gold[4],.6)
 }else if(ch===7){
  for(let i=0;i<3;i++){
   for(let j=0;j<57;j++){
    const a=j/57*TAU+i;box(x+Math.sin(a)*29,y-43+Math.cos(a)*25+i*6,2,2,gold[2+i])
   }
  }
 }else{
  for(let i=-1;i<=1;i++){
   const height=i===0?89:55,xx=x+i*22;
   box(xx-7,y-height,15,height-7,m[0]);box(xx-6,y-height+1,13,height-10,m[2]);box(xx-4,y-height+2,4,height-11,m[3]);box(xx-4,y-height+6,1,height-20,m[4]);
   for(let k=0;k<2;k++){box(xx-10,y-height+3+k*7,21,6,m[0]);box(xx-10,y-height+3+k*7,21,2,k?m[4]:gold[3])}
   if(ch===2)gem(xx,y-height-23,m,2);
   if(ch===5||ch===8){lantern(xx,y-height-7);f.push([xx,y-height-7,'lamp'])}
   if(ch===6){box(xx-6,y-height+20,13,25,roof[0][2]);box(xx-3,y-height+20,7,27,roof[0][3]);dot(xx,y-height+27,gold[5])}
  }
 }
 for(let j=0;j<3;j++){
  oval(x,y-j*5,35-j*6,8,m[0]);oval(x,y-j*5-2,34-j*6,7,m[2+j%2]);
  for(let i=-3;i<=3;i++)box(x+i*(10-j*2),y-j*5+2,3,3,m[4])
 }
 oval(x,y-13,19,5,m[0]);oval(x,y-14,16,3,h);
 gem(x,y-39,m,2);glow(x,y-29,35,h,.8);f.push([x,y-31,'beacon'])
}
function plaza(ch,c,r){
 const x=21*T+12,y=17*T+12;
 // An inlaid civic seal worn into the road beneath the party.
 const bright=ch>=6?gold[4]:ch===0?path[0][4]:c[2][5],deep=ch===0?path[0][1]:c[2][1];
 g.save();g.globalAlpha=.56;
 for(let i=0;i<16;i++){
  const a=i*TAU/16,b=(i+1)*TAU/16;
  for(const r of [27,32]){
   rule(x+Math.cos(a)*r,y+Math.sin(a)*r*.76+1,x+Math.cos(b)*r,y+Math.sin(b)*r*.76+1,deep);
   rule(x+Math.cos(a)*r,y+Math.sin(a)*r*.76,x+Math.cos(b)*r,y+Math.sin(b)*r*.76,bright)
  }
  const n=i%2?10:22,m=i%2?22:10;
  rule(x+Math.cos(a)*n,y+Math.sin(a)*n*.76,x+Math.cos(b)*m,y+Math.sin(b)*m*.76,bright);
  if(i%4===0)sparkle(x+Math.cos(a)*30,y+Math.sin(a)*22,bright,3)
 }
 for(const j of [-1,1]){
  for(let k=0;k<8;k++)box(x+j*(40+12*k)-5,y-1,10,2,deep);
 }
 g.restore();
 if(ch===6){
  for(let i=0;i<2;i++){
   const xx=x-13+i*26;
   box(xx-13,y-208,26,169,roof[0][1]);box(xx-12,y-208,24,169,roof[0][2]);box(xx-11,y-208,1,169,gold[4]);
   box(xx+11,y-208,1,169,gold[4]);for(let j=0;j<11;j++)box(xx-8,y-48-j*15,16,1,roof[0][1])
  }
 }
 if(ch===3||ch===0){
  for(const s of [-1,1])for(let i=0;i<11;i++){
   const xx=x+(100+Math.floor(r()*60))*s,yy=y-60+Math.floor(r()*10);
   foliage(xx,yy,5,4,c[1],r,-1);if(ch===3)for(let a=0;a<7;a++)dot(xx+Math.floor(r()*9)-4,yy-4+Math.floor(r()*6),c[4][a%3])
  }
 }
 if(ch===2){
  for(const s of [-1,1])for(let i=0;i<7;i++){
   const xx=x+(111+Math.floor(r()*45))*s,yy=y+35+Math.floor(r()*10);
   oval(xx,yy,10,5,c[0][3]);oval(xx,yy-2,10,5,c[0][4]);oval(xx,yy-4,8,3,c[0][5])
  }
 }
}

// The floor is a baked plane. Water moves below its cut-outs, and the crowns
// of tall landmarks move with respect to their feet as the camera passes by.
const buildings=sheet('landmarks'),flora=sheet('wilds'),materials=sheet('surfaces'),relics=sheet('relics');
const ready=im=>!!(im?.complete&&im.naturalWidth);
const rich=()=>ready(buildings)&&ready(flora)&&ready(materials)&&ready(relics);
const reduce=typeof window==='undefined'?null:window.matchMedia?.('(prefers-reduced-motion: reduce)');
const houses=[
 [8,12,337,344],[370,15,336,343],[724,0,374,358],[1126,0,276,359],
 [12,371,330,325],[368,368,339,329],[723,370,343,326],[1084,363,352,331],
 [18,711,324,352],[425,720,223,341],[730,716,298,347],[1086,709,334,352]
];
const herbs=[
 [0,0,309,307],[313,4,311,300],[629,31,304,263],[946,20,298,278],
 [23,313,262,307],[310,312,315,312],[630,332,304,285],[945,326,309,286],
 [36,629,245,306],[312,635,303,297],[626,628,313,303],[989,628,199,311],
 [4,961,308,281],[319,972,301,269],[638,945,287,305],[953,991,288,221]
];
const objectsArt=[
 [43,18,246,275],[345,18,242,275],[627,12,309,290],[955,7,286,296],
 [13,331,281,271],[315,312,304,293],[650,317,271,287],[981,317,240,288],
 [4,625,305,296],[315,619,305,302],[629,643,307,277],[946,648,301,264],
 [10,977,298,250],[317,955,310,275],[628,948,310,288],[966,941,266,306]
];
const haunt=[[3,0,2,13],[12,10,6,12],[4,10,4,12],[3,6,6,13],[7,0,7,12],
 [5,5,5,14],[8,8,8,13],[10,9,10,11],[10,10,9,11]];
const houseStyles=[[0,1,6,0],[4,1,4,8],[5,5,5,5],[6,4,0,6],[6,0,6,1],
 [7,1,7,0],[7,8,7,7],[8,4,8,1],[8,7,8,7]];
const smallStamps=new Map();
function smallPatch(type,src){
 if(smallStamps.has(type))return smallStamps.get(type);
 const crop=document.createElement('canvas');
 crop.width=96;crop.height=round(src[3]/src[2]*96);
 const pen=crop.getContext('2d');pen.imageSmoothingEnabled=true;pen.imageSmoothingQuality='high';
 pen.drawImage(type>=16?relics:flora,...src,0,0,crop.width,crop.height);
 smallStamps.set(type,crop);return crop
}
function patch(type,x,y,w,h,flip=false,landmark=false){
 const src=landmark?houses[type]:type>=16?objectsArt[type-16]:herbs[type];
 if(flip){g.save();g.translate(x,0);g.scale(-1,1);x=0}
 if(!landmark&&w<58){
  // Pre-filter small crops once. This prevents shimmer in fine leaf clusters.
  const crop=smallPatch(type,src);
  g.drawImage(crop,x-w/2,y-h,w,h)
 }else g.drawImage(landmark?buildings:type>=16?relics:flora,...src,x-w/2,y-h,w,h);
 if(flip)g.restore()
}
function pool(x,y,r,h,c,opacity){
 g.save();g.translate(x,y);g.scale(1,h/r);glow(0,0,r,c,opacity);g.restore()
}
function contact(x,y,r,amt=.94){
 pool(x,y,r,r*.39,'#030624',amt);
 pool(x-1,y+1,r*.64,r*.153,'#080419',amt)
}
// Crop the exact margins of each texture square before sampling. One swatch
// extends across many map cells. Neighbours always share the same stonework.
function texture(style,i,j,size=6){
 const d=300/size,fx=!!(Math.floor(i/size)%2),fy=!!(Math.floor(j/size)%2);
 const tx=fx?size-1-i%size:i%size,ty=fy?size-1-j%size:j%size;
 if(fx||fy){
  g.save();g.translate(fx?(i*2+1)*T:0,fy?(j*2+1)*T:0);g.scale(fx?-1:1,fy?-1:1)
 }
 g.drawImage(materials,7+313.5*(style%4)+tx*d,7+313.5*Math.floor(style/4)+ty*d,d,d,i*T,j*T,T,T);
 if(fx||fy)g.restore()
}
function weathered(l,day){
 const {chapter:ch,grid,w,h,walk,get}=l,col=dyes[ch],hub=l.zone==='hub',glint=col[4],m=haunt[ch];
 const r=rng(l.seed+7319),rand=n=>Math.floor(r()*n);
 // Ground texels sit between the coarser collision grid and the fine actors.
 const canvas=document.createElement('canvas'),zoom=2,features=[],upright=[];
 canvas.width=w*T*zoom;canvas.height=h*T*zoom;
 g=canvas.getContext('2d');g.scale(zoom,zoom);g.imageSmoothingEnabled=true;
 const masonry=ch>2&&ch!==5,stone=col[2];
 const tile=(i,j,k)=>k==='-'||k===','?m[hub?1:2]:k===':'?hub?0:ch===0?6:ch===4?0:m[1]:
   k==='*'?m[0]:k==='#'?15:k==='@'?ch===2||ch===4||ch===0&&Math.abs(i-21)>3?m[0]:m[1]:m[hub?0:2];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=grid[j][i],x=i*T,y=j*T,wall=walk(i,j+1);
  if(k==='~'){
   // Exposed cliff faces belong to the ground, not the water plane.
   if(get(i,j-1)!=='~'){
    g.save();g.beginPath();g.rect(x,y,T,15);g.clip();texture(15,i,j,4);g.restore();
    for(let z=0;z<T;z+=3){
     const n=rand(4);box(x+z,y+9+n,3,6-n,'#1015359f');
     box(x+z,y+14+n,3,1,col[3][4]+'b0')
    }
    box(x,y,T,2,'#04051c8a')
   }
   if(get(i-1,j)!=='~')box(x,y,2,T,'#09132b9c');
   if(get(i+1,j)!=='~')box(x+22,y,2,T,col[3][4]+'51');
   if(get(i,j+1)!=='~')box(x,y+19,T,5,'#02071c90');
   continue
  }
  if(k==='='){
   const cross=get(i-1,j)==='~'||get(i+1,j)==='~';
   const plank=(a,b,u,h,c)=>cross?box(x+a,y+b,u,h,c):box(x+b,y+a,h,u,c);
   plank(0,0,T,T,'#140f24');
   for(let n=0;n<T;n+=6){
    plank(0,n,23,5,wood[2+rand(2)]);plank(1,n,21,1,wood[4]);
    for(let d=0;d<6;d++)plank(1+rand(13),n+rand(4)+1,2+rand(7),1,'#21122545');
    for(const a of [2,21]){plank(a,n+1,1,2,ink);plank(a,n+1,1,1,wood[5])}
   }
   for(const [dx,dy] of DIR)if(get(i+dx,j+dy)==='~'){
    box(x+(dx>0?21:0),y+(dy>0?21:0),dx?3:T,dy?3:T,'#392434');
    box(x+(dx>0?21:0),y+(dy>0?21:0),dx?1:T,dy?1:T,'#cf8755')
   }
   continue
  }
  const type=tile(i,j,k);
  texture(type,i,j,type===0?5:type===9?4:6);
  // Cool skylight keeps the strong material detail below actor contrast.
  box(x,y,T,T,k==='#'?'#07082176':type===0?'#3d293058':type===4?'#1c3c685c':type===3||type===2?'#1140445c':
   type===7?'#461e353b':type===5?'#44113233':type===9?'#282e6060':'#1b254138');
  if(k==='#'){
   if(wall){
    if(masonry){
     for(let n=0;n<4;n++){
      const b=y+n*6;box(x,b,T,6,stone[0]);
      for(let p=0;p<24;p++){
       const u=(p+6*(n%2))%12;
       if(u){box(x+p,b+1,1,5,stone[2-Number(n===3)]);box(x+p,b+1,1,1,stone[3-Number(n===3)])}
      }
      for(let v=0;v<5;v++)dot(x+rand(23),b+rand(5),stone[1])
     }
    }
    box(x,y,24,2,stone[4]);box(x,y+2,24,2,stone[2]);box(x,y+21,24,3,stone[0]);
    if(r()<.16)features.push([x+12,y+12,'sconce'])
   }else box(x,y,24,24,'#09081c6f');
   if(walk(i-1,j))box(x,y,2,T,stone[2]);if(walk(i+1,j))box(x+22,y,2,T,stone[2]);
   if(walk(i,j-1)){box(x,y,T,1,stone[4]);box(x,y+1,T,2,stone[2])}
   continue
  }
  if(!walk(i,j))continue;
  for(const [dx,dy] of DIR){
   const other=get(i+dx,j+dy);
   if(other==='~'||other==='=')continue;
   if(!walk(i+dx,j+dy)){
    const depth=dy<0?11:5;
    for(let e=0;e<depth;e++){
     g.globalAlpha=.1+.33*(1-e/depth)**2;
     box(x+(dx===1?23-e:dx===-1?e:0),y+(dy===1?23-e:dy===-1?e:0),dx?1:T,dy?1:T,'#030822')
    }
    g.globalAlpha=1
   }else if(other==='.'&&tile(i+dx,j+dy,other)!==type){
    // Uneven edges where paving has been reclaimed by weeds.
    const leaf=col[0];
    for(let b=0;b<24;b++){
     const e=rand(4),u=x+(dx?dx>0?24-e:0:b),v=y+(dy?dy>0?24-e:0:b);
     box(u,v,dx?e:1,dy?e:1,leaf[1+rand(2)]);if(e===3)dot(u,v,leaf[3])
    }
   }
  }
 }
 if(hub)plaza(ch,col,r);
 for(const p of l.props)if(p.type==='room'){
  const x=p.x*T+12,y=p.y*T+12;
  // Pools of cool light pick out chambers and suggest openings overhead.
  pool(x+26,y-16,130,76,glint[0],.09);
  if(r()<.35){
   g.save();g.translate(x,y);g.scale(1,.72);g.lineWidth=.55;g.strokeStyle=glint[1];g.fillStyle=glint[1];
   g.globalAlpha=.29;
   for(const a of [16,22,24]){g.beginPath();g.arc(0,0,a,0,TAU);g.stroke()}
   for(let n=0;n<12;n++){g.rotate(TAU/12);g.fillRect(-.55,18,1.1,n%3?2:6)}
   g.restore()
  }
 }
 // Vary scenery height only where there is room above a tile. This preserves
 // traversable silhouettes and leaves signposts and quest icons unobstructed.
 const forbid=l.objects.map(o=>o.x+o.y*w);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=i*T+12,y=j*T+23,k=get(i,j),clear=k==='~'&&get(i,j-1)==='~';
  if(k==='~'&&!clear||k==='@'||k==='=')continue;
  if(walk(i,j)){
   if(forbid.includes(i+j*w))continue;
   if(k==='.'&&r()<.13&&![2,5,6,7,8].includes(ch)){
    const u=x-7+rand(14);patch(ch===1?13:12,u,y,10,7,r()<.5)
   }
   if(!hub&&r()<.25&&(!walk(i-1,j)||!walk(i+1,j))){
    const u=x+(walk(i-1,j)?9:-9);
    if(ch===0||ch===1||ch===3||ch===4)patch(ch===1?13:ch===0?3:12,u,y,11,8,r()<.5);
    else if(ch===2||ch===5)patch(ch===5?7:6,u,y,9,9,r()<.5)
   }
   continue
  }
  const tall=!walk(i,j-1)&&!walk(i+1,j-1)&&!walk(i-1,j-1);
  const high=tall&&!walk(i,j-2)&&!walk(i+1,j-2)&&!walk(i-1,j-2);
  const space=high?3:tall?2:1;
  const border=DIR.some(([dx,dy])=>walk(i+dx,j+dy));
  if(k==='*'){
   const tree=tall&&r()<.52;
   const t=tree?(ch===2?4:ch===4?(rand(4)?5:30):ch>4?6:[1,24,25,1,24][(rand(4)+i)%5]):
     ch===2?6:ch===4?12:[2,26,27,2,26,3,28,26,2][rand(9)];
   const size=tree?(high?42+rand(25):31+rand(14)):15+rand(10);
   const u=x-4+rand(9),d=tree?size*(.83+r()*.23):size*(1.08+r()*.25);
   const base=y-3+rand(5);
   contact(u,base,d*.72);
   if(high&&tree&&r()<.13&&(!hub||!border))upright.push([u,base,t,d,size,0]);
   else patch(t,u,base,d,size,r()<.5);
   if(!tree&&t===3&&border)features.push([u,base-10,'mushroom']);
   if(!tree&&r()<.21)patch(12,u-8,base+1,13,10,r()<.5)
  }else if(k==='#'||clear){
   const island=clear&&(ch===1||ch===7);
   if(r()>(clear?(island?.097:.025):tall?.19:.065)) continue;
   const t=ch===1?(rand(4)?13:28):ch===5?(rand(3)?7:28):ch===2||ch===7?(rand(3)?6:28):ch===4?(rand(2)?5:30):
    ch===3||ch===6||ch===8?[8,9,28,29,30,31,29][rand(7)]:3;
   const size=clamp(16+rand(49),14,space*T-4);
   if((t===8||t===9||t>=29||t===5)&&size<26)continue;
   const d=size*(t===8?.62:.95);
   contact(x,y,d*.72);patch(t,x,y,d,size,r()<.5);
   if((t===6||t===7)&&size>23)features.push([x,y-size/2,'crystal'])
  }
 }
 if(hub){
  for(const p of l.houses){
   const type=houseStyles[ch][p.kind],x=p.x*T+12,y=p.y*T+20;
   contact(x,y,81);upright.push([x,y,type,126,111,1]);
   if([0,1,4,5,6].includes(type))features.push([x+31,y-108,'smoke']);
   features.push([x,y-5,'door'])
  }
  for(const p of l.props){
   const x=p.x*T+12,y=p.y*T+19;
   if(p.type==='monument'){
    const item=[2,3,10,2,11,11,11,9,11][ch],size=item===9?71:item===2?99:85;
    contact(x,y,57);upright.push([x,y,item,size,97,1]);
    features.push([x,y-(item===3?79:item===9?65:40),'beacon'])
   }else if(p.type==='lamp'){
    contact(x,y,15);upright.push([x,y,11,22,36,0]);features.push([x+6,y-23,'lamp'])
   }
  }
  for(const [i,j] of [[12,19],[13,19],[29,19],[30,19],[16,17],[26,17],[18,11],[24,11],[16,20],[26,20],[11,20],[31,20]]){
   if(!walk(i,j)||get(i,j)==='=')continue;
   const x=i*T+12,y=j*T+22,large=get(i,j)==='.';
   const type=ch===1?13:ch===5?7:ch===2||ch>6?6:12;
   for(let k=-1;k<=1;k++)patch(type,x+8*k,y-rand(4),large?15:9,large?11:6,r()<.5)
  }
 }
 if(day&&hub){
  for(let i=0;i<120;i++){
   const x=rand(w),y=rand(h);
   if(get(x,y)==='.')patch(12,x*T+12,y*T+18,15,10,r()<.5)
  }
 }
 // Source-atop leaves the animated channel below each landmass visible.
 g.globalCompositeOperation='source-atop';
 box(0,0,w*T,h*T,day&&hub?'#fbc88812':hub?'#0e164945':ch===0?'#051d3c77':'#0709343a');
 for(const [x,y,k] of features){
  if(k==='sconce')patch(23,x,y+9,17,20);
  if(k==='smoke')continue;
  const cold=k==='mushroom'||k==='crystal'||k==='beacon';
  pool(x,y+(k==='lamp'?26:3),k==='door'?70:51,k==='door'?29:32,cold?glint[0]:'#ff9e43',cold?.20:.30)
 }
 g.globalCompositeOperation='source-over';
 upright.sort((a,b)=>a[1]-b[1]);
 // Render a mirrored caustic patch once to avoid obvious seams between tiles.
 const water=document.createElement('canvas'),s=320;
 water.width=water.height=s*2;
 const ctx=water.getContext('2d'),n=m[3];
 for(const dx of [0,1])for(const dy of [0,1]){
  ctx.save();ctx.translate(dx*2*s,dy*2*s);ctx.scale(dx?-1:1,dy?-1:1);
  ctx.drawImage(materials,7+(n%4)*313.5,7+Math.floor(n/4)*313.5,300,300,0,0,s,s);
  ctx.restore()
 }
 ctx.fillStyle=n===14?'#39062b36':n===11?'#060a352e':n===12?'#041b4a99':'#08153376';
 ctx.fillRect(0,0,s*2,s*2);
 return {canvas,water,features,upright,rich:true}
}

function terrain(l,lit){
 const {w,h,grid,get,chapter:ch,walk}=l,c=dyes[ch],r=rng(l.seed+31),features=[],hub=l.zone==='hub';
 const [grass,leaf,stone,water,light]=c;
 const canvas=document.createElement('canvas');canvas.width=w*T;canvas.height=h*T;g=canvas.getContext('2d');
 g.imageSmoothingEnabled=false;
 const rand=n=>Math.floor(r()*n),any=v=>v[rand(v.length)],stonework=hub||ch===3||ch===4||ch>=6;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=grid[j][i],x=i*T,y=j*T,next=get(i,j+1),prev=get(i,j-1);
  if(k==='~'){
   box(x,y,T,T,water[1]);
   for(let q=0;q<22;q++){
    const w=1+rand(9),a=rand(T-w),b=rand(T-1);
    box(x+a,y+b,w,q<12?1:2,water[rand(3)]);if(q<3)box(x+a,y+b,w,1,water[3]);
    if(ch===7&&q<4)dot(x+a,y+b,q%2?water[4]:water[5])
   }
   if(prev!=='~'){
    box(x,y,T,17,water[0]);box(x,y+17,T,2,water[2]);box(x,y+19,T,1,water[4]);
    for(let k=0;k<8;k++)box(x+rand(21),y+18+rand(4),3,1,water[3+rand(3)]);
    for(let a=0;a<T;a+=4){
     const b=rand(4),d=1+rand(3);box(x+a,y,4,13+b,stone[0]);box(x+a,y,3,12+b,stone[1]);
     box(x+a,y,2,7+d,stone[2]);box(x+a,y+8,2,1,stone[3])
    }
   }
   if(get(i-1,j)!=='~')box(x,y,2,T,water[3]);if(get(i+1,j)!=='~')box(x+22,y,2,T,water[2]);
   if(next!=='~')box(x,y+21,T,3,water[0]);
   continue
  }
  if(k==='='){
   const vx=get(i-1,j)==='~'||get(i+1,j)==='~';
   for(let n=0;n<24;n+=6){
    const add=(a,b,w,h,c)=>vx?box(x+a,y+b,w,h,c):box(x+b,y+a,h,w,c);
    add(0,n,24,6,wood[0]);add(0,n+1,24,4,wood[2]);add(0,n+1,24,1,wood[3]);
    add(3+rand(8),n+3,5+rand(7),1,wood[3]);add(2,n+2,1,1,wood[4]);add(20,n+2,1,1,wood[4])
   }continue
  }
  if(k==='#'){
   const wall=walk(i,j+1),a=wall?1:0;
   box(x,y,T,T,stone[a]);for(let n=0;n<26;n++)box(x+rand(20),y+rand(22),rand(4)+1,1,stone[rand(2)]);
   if(wall){
    if(stonework){
     for(let n=0;n<4;n++){
      const yy=y+n*6;
      box(x,yy,24,1,stone[0]);for(let p=0;p<24;p++)if((p+n*6)%12!==0){
       box(x+p,yy+1,1,4,stone[2-Number(n===3)]);box(x+p,yy+1,1,1,stone[3-Number(n===3)])
      }
     }
    }else{
     for(let n=0;n<24;n+=4){
      box(x+n,y,3,21-rand(6),stone[2]);box(x+n,y,2,9+rand(8),stone[3])
     }
    }
    box(x,y,24,2,stone[4]);box(x,y+2,24,3,stone[2]);box(x,y+21,24,3,stone[0]);
    if(r()<.13)features.push([x+12,y+11,'sconce'])
   }
   if(walk(i-1,j))box(x,y,2,T,stone[2]);if(walk(i+1,j))box(x+22,y,2,T,stone[3]);
   if(walk(i,j-1)){box(x,y,T,1,stone[4]);box(x,y+1,T,2,stone[2])}
   if(!wall&&get(i,j+1)==='#')box(x,y,24,24,'#00021a66');
   continue
  }
  if(k==='-'||k===','){
   const a=hub?3:2;
   box(x,y,T,T,stone[a]);
   for(let n=0;n<3;n++){
    const b=y+8*n;box(x,b,24,1,stone[a-1]);box(x,b+1,24,1,stone[a+1]);
    for(let j=0;j<2;j++){const u=x+12*j+(n%2?0:6);box(u,b,1,8,stone[a-1]);box(u+1,b+1,1,3,stone[a+1])}
   }
   for(let n=0;n<11;n++)box(x+rand(20),y+rand(22),1+rand(3),1,stone[a+(n%2?1:-1)]);
   box(x,y,24,24,hub?'#13253b47':'#9383aa1a');
   if(k===',')box(x,y,24,24,'#eebc8f28')
  }else if(k===':'){
   const p=hub?path[0]:ch===0?path[1]:stone;
   box(x,y,T,T,p[hub?2:2]);
   for(let n=0;n<13;n++){
    const a=x+rand(20),b=y+rand(22);box(a,b,2+rand(3),1,p[n%3?3:1]);if(n%4===0)box(a,b+1,3,1,p[1])
   }
   if(rand(4)===1){box(x+5,y+13,9,3,p[1]);box(x+6,y+12,7,3,p[3]);box(x+7,y+12,5,1,p[4])}
   for(const [dx,dy] of DIR)if(get(i+dx,j+dy)==='.'){
    for(let n=0;n<T;n+=2){
     const b=rand(4);box(x+(dy?n:dx===1?24-b:0),y+(dx?n:dy===1?24-b:0),dx?b:2,dy?b:2,grass[2])
    }
   }
  }else{
   const a=hub?2:2;
   box(x,y,T,T,grass[a]);
   for(let n=0;n<19;n++){
    const b=x+rand(T-5),d=y+rand(T-2),t=grass[n%3?1:3];box(b,d,2+rand(3),1,t);if(n%6===0)dot(b+1,d+1,t)
   }
   if(ch!==2&&ch!==4&&ch!==5&&rand(3)){
    const a=x+4+rand(15),d=y+4+rand(17);
    tuft(a,d,grass,rand(3)?3:4);
    if(r()<.18){dot(a,d-3,light[2]);dot(a+2,d-2,gold[5]);dot(a-1,d-4,gold[4])}
   }else if(ch===2||ch===4)box(x,y,24,24,grass[4]+'78')
  }
  if((k==='.'||k===':')&&!hub&&ch!==2)box(x,y,24,24,'#6bd2cf0f');
  if(!walk(i,j-1)&&prev!=='~'&&prev!=='@'){
   box(x,y,T,3,'#08041a72');box(x,y+3,T,3,'#08041a40')
  }
 }

 // Bake repeated trees and masonry once, then stamp them into the terrain.
 const stamps={};
 function stamp(name,x,y,paint){
  const key=name+rand(4);
  if(!stamps[key]){
   const prev=g,im=document.createElement('canvas');im.width=52;im.height=64;
   g=im.getContext('2d');paint(26,58);g=prev;stamps[key]=im
  }
  g.drawImage(stamps[key],x-26,y-58)
 }
 // Perimeters have taller silhouettes than interior edges to preserve sight lines.
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=grid[j][i],x=i*T+12,y=j*T+22;
  if(k==='*'){
   const tall=!walk(i,j-1)&&!walk(i,j-2)&&!walk(i+1,j-1)&&!walk(i-1,j-1);
   if(tall&&r()<.69){
    if(ch===2)stamp('pine',x,y,(x,y)=>pine(x,y,leaf,r));
    else if(ch===4||ch===5||ch>=6)stamp('boulder',x,y,(x,y)=>rock(x,y,13,stone,r));
    else stamp('tree',x,y,(x,y)=>tree(x,y,leaf,r))
   }else{
    stamp('shrub',x,y,(x,y)=>foliage(x,y-8,11,7,leaf,r));if(r()<.24)shroom(x-7,y,roof[ch===0?0:1])
   }
  }
  if(k==='#'){
   if(walk(i,j+1)&&r()<.38){
    if(ch===2||ch===5){gem(x,y-16,stone);dot(x,y-17,light[0])}
    if(ch===3||ch===6){
     box(x-5,y-19,10,16,stone[1]);box(x-3,y-19,6,16,stone[3]);box(x-6,y-19,12,3,gold[2]);box(x-6,y-4,12,3,stone[2])
    }
   }else if(!walk(i,j+1)&&r()<.27){
    stamp('rocks',x,y,(x,y)=>{rock(x,y,8,stone,r);if(rand(3)===0)rock(x-5,y,5,stone,r)})
   }
  }
  if(walk(i,j)&&k!=='='){
   const left=!walk(i-1,j),right=!walk(i+1,j);
   if(!hub&&(left||right)&&r()<.31){
    const u=x+(left?-9:9);
    if(ch===0||ch===3||ch===1){tuft(u,y,grass,4);if(rand(3))shroom(u,y-3,roof[rand(3)])}
    else rock(u,y-4,4,stone,r)
   }
  }
 }
 if(hub)plaza(ch,c,r);
 for(const p of l.houses)cottage(p.x*T+12,p.y*T+20,p.kind,ch,c,r,features);
 for(const p of l.props){
  const x=p.x*T+12,y=p.y*T+19;
  if(p.type==='lamp'){lamppost(x,y);features.push([x,y-24,'lamp'])}
  else if(p.type==='monument')monument(x,y,ch,c,r,features);
  else if(p.type==='room'){
   if(r()<.38){
    g.save();g.globalAlpha=.32;
    for(let k=0;k<8;k++){
     const a=k*TAU/8,b=(k+1)*TAU/8;
     rule(x+Math.cos(a)*21,y-7+Math.sin(a)*16,x+Math.cos(b)*21,y-7+Math.sin(b)*16,light[1]);
     if(k%2===0)sparkle(x+Math.cos(a)*21,y-7+Math.sin(a)*16,light[1])
    }g.restore()
   }
  }
 }
 if(hub){
  for(const [i,j] of [[12,19],[13,19],[29,19],[30,19],[16,17],[26,17],[18,11],[24,11],[16,20],[26,20],[11,20],[31,20]]){
   const x=i*T+12,y=j*T+22;
   if(!walk(i,j)||get(i,j)==='=')continue;
   for(let u=-10;u<=10;u+=4){
    tuft(x+u,y,grass,4);const a=x+u,b=y-2-rand(5);box(a,b,2,2,r()<.5?light[2]:light[1]);dot(a,b,'#fff5bc')
   }
  }
  for(const [x,y] of [[16,16],[26,16],[12,15],[29,15],[19,14],[23,14],[20,20],[22,20]]){
   const a=x*T+12,b=y*T+10;
   if(x===16||x===26){
    box(a-4,b-2,12,12,wood[0]);box(a-3,b-1,10,10,wood[3]);box(a-2,b,8,8,wood[1]);rule(a-2,b,a+4,b+6,wood[3],2);
    box(a-4,b-2,12,1,wood[4])
   }else if(x===19||x===23)shroom(a,b+4,roof[0])
  }
 }
 g.fillStyle=lit?(hub?'#fbb84413':'#35258410'):(hub?'#10184c4c':'#0a0a3626');g.fillRect(0,0,w*T,h*T);
 if(hub&&lit){
  // A restored district gains shafts of morning light and fresh flowers.
  for(let n=0;n<12;n++){
   const u=n*95+rand(60),thick=10+rand(36);
   for(let j=0;j<h*T;j+=2)box(u-j*.38,j,thick,2,'#fff7a816')
  }
  for(let j=0;j<370;j++){
   const u=rand(w),v=rand(h);
   if(get(u,v)!=='.')continue;
   const ax=u*T+rand(T),ay=v*T+rand(T);
   box(ax,ay-1,3,2,light[1+j%2]);box(ax+1,ay-2,1,3,'#fff5ce')
  }
  glow(21*T+12,13*T,195,'#ffdc75',.35)
 }
 for(const [x,y,k] of features){
  if(k==='sconce')lantern(x,y);
  if(k!=='smoke')glow(x,y,k==='beacon'?72:52,k==='beacon'?light[0]:'#ff9b48',lit?.21:.37)
 }
 return {canvas,features}
}
// A small articulated sprite rig. Distinct hairstyles, costume silhouettes
// and accessories keep the chosen heroes recognizable when they turn.
const hair=[
 '2b101d 642136 a63330 e05d36 ffab56','29243c 4f5265 7d8ba2 bdc3d5 fff3ce',
 '351228 80342d ce722d fbc457 fff09a','121637 152e53 117775 42bc94 8ef1cc',
 '171125 301931 573039 764536 b36b46','1b1037 342061 5f3290 9153b6 d796ee',
 '1e1936 493e56 796875 b2a4a1 e5d6b9','32132c 702239 a44741 de8555 ffb681',
 '231224 44303b 675245 9d7951 c3975a'
].map(ramp);
const cloth=[
 '1c1b34 293956 45648b 649eb1 9accca','191838 452952 874b69 cb8259 f3c87c',
 '1a1639 394438 607143 9ca751 e2d276','171633 214470 3d7c9f 59c8c0 99eada',
 '241436 523346 8a5344 af804e e2bf79','130d31 312151 533784 9960b4 ec9ab7',
 '261634 49334c 875161 b86f61 ef9e6d','171635 303b5c 3f6374 599482 97cca0',
 '131336 30274b 4d3e72 78569b cda8c3'
].map(ramp);
const skin=['561d28 ad5241 e0935e ffc894 ffe6ae','301428 602739 9a4d40 bc7150 f4ad74','3c1632 904337 be654d e39761 fbc189'].map(ramp);
// Frames are tightly bounded independently because cloaks and braids extend
// further on the running frame. Front, east (mirror for west), back.
const stand=[
 [[41,7,195,326],[297,11,196,321],[550,6,184,327],[800,12,192,320],[1038,7,226,326],[1298,10,212,322]],
 [[56,350,167,323],[307,350,167,321],[560,344,163,329],[807,352,167,319],[1046,344,182,329],[1293,350,187,321]],
 [[52,683,176,329],[298,686,186,326],[555,683,178,329],[801,689,186,323],[1039,685,222,327],[1299,689,211,323]]
];
const stride=[
 [[9,8,226,319],[247,14,240,313],[505,8,226,319],[754,14,234,313],[1000,9,253,319],[1272,12,238,316]],
 [[6,346,237,312],[243,348,257,310],[505,344,248,314],[762,352,245,306],[1009,346,259,312],[1269,350,259,308]],
 [[14,676,217,335],[249,684,243,327],[505,676,227,335],[753,685,244,326],[1009,678,247,333],[1272,686,248,325]]
];
const townsfolk=[
 [72,10,221,301],[368,11,211,301],[656,17,231,295],[947,17,242,295],
 [61,327,229,294],[361,330,228,293],[663,322,212,303],[957,322,241,303],
 [64,630,227,301],[348,636,233,297],[642,636,241,293],[975,634,196,298],
 [64,946,223,301],[351,942,237,306],[645,964,255,283],[975,945,202,303]
];
const population=[
 [0,1,2,3,5,8],[6,1,2,0,9,15],[7,1,2,5,8,11],
 [10,1,2,4,13,3],[12,1,2,5,14,9],[11,1,2,4,8,13],
 [0,1,2,12,5,9],[13,1,2,7,10,14],[15,1,2,6,9,4]
];
function sheet(name){
 if(typeof Image==='undefined')return null;
 const img=new Image();
 if(name!=='walkers')img.fetchPriority='low';
 img.src='art/'+name+'.webp';return img
}
const heroes=sheet('walkers'),runners=sheet('stride'),village=sheet('village');
// Rows follow the portrait sheet. Extra coordinates mark the boot seam
// measured up from the sole, and the horizontal split between the shoes.
const townEast=sheet('village-east'),townNorth=sheet('village-north');
const sidefolk=[
 [76,8,192,306,32,93],[367,12,190,303,26,96],[680,16,188,299,37,76],[952,20,231,295,36,125],
 [62,329,204,294,28,98],[348,329,215,294,26,116],[672,321,205,304,36,92],[975,326,214,298,23,106],
 [68,630,201,303,28,90],[340,637,230,296,22,133],[647,637,227,296,31,130],[987,635,193,299,36,95],
 [54,948,214,300,12,115],[338,940,251,308,15,149],[653,963,222,285,23,119],[975,949,209,299,33,110]
];
const backfolk=[
 [72,10,216,303,35],[376,10,196,303,17],[661,12,219,302,34],[956,14,222,299,35],
 [68,325,217,302,33],[364,330,223,297,27],[665,323,207,304,37],[945,322,243,305,22],
 [69,634,217,300,30],[357,638,222,296,24],[659,638,222,296,15],[977,634,189,300,42],
 [65,946,226,304,13],[357,942,230,308,20],[641,966,255,284,27],[973,946,193,303,41]
];
const frontBoots=[37,17,30,37,27,28,39,17,22,21,18,36,8,25,27,39];
function villager(x,y,id,o,t){
 const s=o.stride,dir=s?.dir||o.facing||'down',still=!!reduce?.matches;
 const side=(dir==='left'||dir==='right')&&townEast?.complete&&townEast.naturalWidth;
 const back=dir==='up'&&townNorth?.complete&&townNorth.naturalWidth;
 if(!side&&!back&&(!s||still))return actor(x,y,id,'down',0,still?0:t,false,true);
 const img=side?townEast:back?townNorth:village;
 if(!img?.complete||!img.naturalWidth)return actor(x,y,id,dir,0,t,false,true);
 const [sx,sy,sw,sh,leg=frontBoots[id],mid=round(sw/2)]=(side?sidefolk:back?backfolk:townsfolk)[id];
 const h=id===14?25:32,scale=h/sh,left=-sw*scale/2,top=1-h;
 // Two footfalls per tile. Keep one sole planted as its partner passes,
 // and pivot the upper body from the hem, with a little overlap at the hip.
 const u=s&&!still?clamp(s.u,0,1):0,wave=Math.sin(TAU*u),lift=wave*wave;
 const stride=Math.min(1,leg/30),hip=sh-leg,seam=top+hip*scale;
 const breath=s||still?0:Math.sin(t*2.8+id)*.16;
 contact(x,y,14,.96);
 g.save();g.translate(x,y);
 if(side&&dir==='left')g.scale(-1,1);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='medium';
 for(let d=-1;d<=1;d+=2){
  const dx=d<0?0:mid,w=d<0?mid:sw-mid;
  const toe=Math.max(0,wave*d),step=side?d*stride*(lift*1.85-1.9):0;
  g.drawImage(img,sx+dx,sy+hip-7,w,leg+7,left+dx*scale+step,seam-7*scale-toe*stride*1.45,w*scale,(leg+7)*scale)
 }
 g.translate(0,seam-lift*.63+breath);
 g.rotate(side?lift*.018:wave*.019);
 g.drawImage(img,sx,sy,sw,hip+4,left,-hip*scale,sw*scale,(hip+4)*scale);
 g.restore()
}
// Passing foot, knee lift, full extension, footfall. Phase is measured in
// distance traveled so the gait also tracks short taps and automatic routes.
const gait=[
 {img:sheet('pass'),frames:[
 [[5,5,230,325],[247,10,244,320],[508,5,222,325],[767,10,216,320],[1006,5,247,325],[1269,10,239,320]],
 [[5,343,218,321],[228,350,244,314],[508,343,220,320],[763,350,216,314],[994,343,246,321],[1262,350,235,313]],
 [[16,679,212,334],[250,684,235,329],[511,679,216,334],[769,685,216,328],[1010,682,241,331],[1267,685,244,328]]]},
 {img:sheet('upstep'),frames:[
 [[10,4,226,333],[253,10,220,326],[531,4,197,333],[789,10,193,327],[1021,4,227,333],[1272,9,237,328]],
 [[6,342,220,325],[235,348,245,319],[510,342,224,325],[765,348,220,319],[1004,342,247,326],[1266,349,237,319]],
 [[19,673,211,346],[275,675,207,344],[525,675,202,344],[784,678,197,341],[1025,675,223,344],[1270,678,248,341]]]},
 {img:runners,frames:stride},
 {img:sheet('contact'),frames:[
 [[28,6,208,325],[269,11,210,320],[529,6,203,325],[789,11,195,320],[1018,6,237,325],[1279,11,228,320]],
 [[13,347,222,318],[249,350,241,315],[517,343,222,322],[764,351,226,313],[1014,343,237,322],[1269,350,245,315]],
 [[38,679,198,335],[268,683,217,331],[538,678,199,336],[783,683,205,331],[1032,678,226,336],[1288,686,228,328]]]}
];
function gaitFrame(id,row,phase){
 const frame=Math.floor(phase*4)%4;
 const f=phase>=0&&gait[frame].img?.complete&&gait[frame].img.naturalWidth?gait[frame]:{img:heroes,frames:stand};
 const dx=row===1?(phase<0?[1,2,1,1,1,2][id]:[2.6,3.3,2.2,1.8][frame]+(id===1?.6:0)):phase<0?0:[1.9,1.5,2.1,1][frame];
 return {img:f.img,src:f.frames[row][id],dx}
}
function villageArt(ch,slot,id=population[ch][slot]){
 const [x,y,w,h]=townsfolk[id];
 return 'background-image:url(art/village.webp);aspect-ratio:'+w+'/'+h+';background-size:'+(125400/w)+'% '+(125400/h)+'%;background-position:'+(100*x/(1254-w))+'% '+(100*y/(1254-h))+'%'
}
function actor(x,y,id,dir,step,time,leader=false,npc=false,rank=-1,gear){
 const side=dir==='left'||dir==='right',row=side?1:dir==='up'?2:0;
 const phase=npc||!(step>=0)?-1:step;
 const moving=phase>=0;
 const base=npc?{img:village,src:townsfolk[id],dx:0}:gaitFrame(id,row,phase);
 const promoted=rank>=0&&!npc&&Art.dawnGait(id,row,phase,rank);
 const {img:source,src}=promoted||base,offset=base.dx;
 if(!promoted&&(!source?.naturalWidth||!source.complete||!src))return fallbackActor(x,y,npc?6+id%3:id,dir,moving?step:0,time,leader,npc);
 const [sx,sy,sw,sh]=src;
 const h=npc?(id===14?25:32):[36,36,34,35,37,36][id],w=Math.round(sw*h*3/sh)/3;
 const flip=dir==='left'||(!side&&moving&&Math.floor(phase)%2===1);
 const motion=moving?Math.sin(phase*Math.PI):0,rise=moving?Math.sin(phase*Math.PI)**2*1.45:0;
 contact(x,y,npc?14:17,.96);
 g.save();g.translate(x,y-rise);g.scale(flip?-1:1,1+(moving||!time?0:Math.sin(time*2.8+id)*.008));
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='medium';
 const cell=gear?Armor.dress(source,src,id,gear,['front','side','back'][row],!!promoted,phase):{img:source,src};
 if(gear&&row!==2){
  g.save();if(!side&&flip)g.scale(-1,1);
  Wardrobe.carry(g,id,gear,h,time,!!reduce?.matches);
  g.restore()
 }
 g.drawImage(cell.img,...cell.src,-w/2-offset,-h+1,w,h);
 if(gear&&row===2){
  g.save();if(flip)g.scale(-1,1);
  Wardrobe.carry(g,id,gear,h,time,!!reduce?.matches,true);
  g.restore()
 }
 g.restore();
 if(leader){
  g.save();
  g.translate(x+(side&&dir==='left'?-1:1)*(side?9:10),y-10-rise+Math.round(motion));
  glow(0,0,14,'#ffa733',.5+.07*Math.cos(time*5));
  g.scale(1/3,1/3);
  box(-4,-13,8,6,ink);box(-2,-12,4,5,gold[3]);box(-7,-8,14,17,ink);
  box(-6,-7,12,15,gold[2]);box(-4,-5,8,11,'#ffbf40');box(-3,-4,6,8,'#fff8c1');
  box(-7,-7,14,2,gold[4]);box(-7,6,14,2,gold[3]);glow(0,0,15,'#fff285',.46);
  g.restore()
 }
}


function fallbackActor(x,y,id,dir,step,time,leader=false,npc=false){
 id=typeof id==='number'?Math.abs(id)%9:0;
 const a=hair[id],b=cloth[id],s=skin[id===1?1:id===4||id===8?2:0],side=dir==='left'||dir==='right',up=dir==='up',fl=dir==='left'?-1:1;
 const stride=step?round(Math.sin(step*TAU/2)*1.7):0;
 shadow(x,y,9,3);g.save();g.translate(round(x),round(y));g.scale(fl,1);
 for(const d of [-1,1]){
  const off=side?d*(1+Math.abs(stride)):d*3,walk=side?0:stride*d;
  box(off-2,-6+walk,5,7,ink);box(off-1,-5+walk,3,4,b[2]);box(off-1,-2+walk,3,2,wood[2]);
  box(off-(side?0:1),-1+walk,side?4:3,1,wood[3])
 }
 if(stride)g.translate(0,-1);
 const body=side?5:6;
 box(-body,-15,body*2+1,11,ink);box(-body+1,-14,body*2-1,9,b[2]);
 box(-body+1,-11,3,6,b[1]);box(-body+1,-7,body*2-1,1,gold[3]);
 box(-body+3,-12,body-1,4,b[3]);dot(-1,-10,b[4]);
 if(up){box(-4,-12,9,8,ink);box(-3,-11,7,6,wood[3]);box(-2,-8,5,3,wood[2]);dot(0,-8,gold[5])}
 for(const d of [-1,1]){
  if(side&&d===1)continue;
  const fx=side?stride:d*6,fy=side?0:-stride*d;
  box(fx-2,-12+fy,5,7,ink);box(fx-1,-11+fy,3,3,b[3]);box(fx-1,-8+fy,3,2,s[2]);dot(fx,-8+fy,s[4])
 }
 // Hair and face.
 if(id===1||id===5){
  const xx=side?-7:-6;box(xx-2,-22,4,16,ink);box(xx-1,-18,2,11,a[2]);
  for(let n=0;n<4;n++)dot(xx,-9-n*2,a[4]);
  if(!side){box(5,-22,4,16,ink);box(6,-18,2,11,a[2])}
 }
 box(-6,-23,13,10,ink);box(-7,-22,15,7,ink);box(-5,-24,11,10,a[0]);box(-6,-22,13,8,a[2]);box(-5,-23,11,8,a[3]);
 if(!up){
  const fx=side?1:-4;
  box(fx,-19,side?6:10,6,s[2]);box(fx,-18,side?6:9,5,s[3]);box(fx+(side?0:1),-13,side?5:7,1,s[2]);
  for(const e of (side?[4]:[-3,3])){box(e,-18,2,3,ink);dot(e+1,-18,'#fff5cf');dot(e-1,-15,s[2])}
  if(id===4||id===6){
   box(fx,-15,side?6:9,4,a[1]);box(fx+1,-14,side?4:7,4,a[2]);
   box(fx+2,-11,side?3:5,2,a[3]);dot(fx+1,-14,a[4])
  }
  if(side)box(-3,-18,3,4,s[2]);else dot(0,-14,s[4])
 }else{
  box(-6,-20,13,6,a[2]);box(-4,-17,9,4,a[1]);if(id===5||id===1)box(-3,-17,7,8,a[2])
 }
 for(let j=-5;j<6;j++){
  const height=1+(j+id+6)%3;box(j,-21,1,up?height+1:height,a[2]);if(j%2===0)dot(j,-22,a[4])
 }
 if(id===0||id===2||id===7){
  for(let j=0;j<4;j++){const d=-5+j*3;box(d,-24-(j%2),2,4,a[2]);box(d+1,-24,2,2,a[4])}
 }
 if(id===0){
  box(-5,-13,11,3,roof[0][2]);box(-4,-13,8,1,roof[0][4]);box(-6,-12,4,4,roof[0][3]);box(-7,-10,3,3,roof[0][4])
 }else if(id===2){
  box(-6,-22,13,2,wood[0]);for(const t of [-4,1]){box(t,-23,5,4,ink);box(t+1,-22,3,2,gold[3]);dot(t+1,-22,'#fffab5')}
 }else if(id===1||id===5){
  box(-6,-21,13,1,gold[3]);box(-1,-22,3,3,gold[4]);dot(0,-21,id===1?'#d6533b':'#fcfffe');dot(-6,-15,gold[5])
 }else if(id===3){
  box(-7,-21,3,9,a[1]);box(-6,-20,2,7,a[3]);dot(-6,-16,a[4]);box(-5,-14,1,3,gold[4])
 }else if(id===4)box(-6,-11,12,2,wood[4]);
 if(npc&&id>=6){
  box(-7,-23,15,3,b[1]);box(-5,-26,11,5,b[2]);box(-6,-23,13,1,gold[3]);dot(4,-24,gold[4])
 }
 if(!up&&id!==4&&id!==6&&Math.cos(time*2.1+x*.1)>.994){
  box(side?4:-3,-18,2,2,s[3]);if(!side)box(3,-18,2,2,s[3])
 }
 if(leader){
  const yy=-9+(stride>0?1:0);box(6,yy-2,4,6,ink);box(7,yy-1,2,3,amber[5]);dot(8,yy,amber[4]);glow(8,yy,15,'#ffb531',.55)
 }
 g.restore()
}

function portal(x,y,c,color,t,open){
 shadow(x,y,15,4);box(x-13,y-20,27,20,ink);oval(x,y-19,13,11,ink);
 for(let n=0;n<9;n++){
  const a=n*Math.PI/8,u=x+round(11*Math.cos(a)),v=y-19-round(10*Math.sin(a));
  box(u-3,v-3,7,6,c[0]);box(u-2,v-2,5,5,c[3]);box(u-2,v-2,4,1,c[4])
 }
 for(const d of [-1,1]){
  const u=x+d*11;for(let n=0;n<4;n++){box(u-2,y-4-n*5,5,4,c[3]);box(u-2,y-4-n*5,2,4,c[4]);dot(u,y-3-n*5,c[1])}
  box(u-4,y-2,9,3,c[0]);box(u-3,y-3,7,2,c[3])
 }
 if(open){
  for(let i=0;i<8;i++){const fy=(t*13+i*7)%20;dot(x+round(Math.sin(i*2)*6),y-fy,color)}
  glow(x,y-10,18,color,.66)
 }else{
  for(let j=-6;j<=6;j+=4){box(x+j,y-19,2,17,c[2]);box(x+j,y-19,1,16,c[4])}
  box(x-7,y-14,15,2,c[3]);box(x-3,y-14,7,6,gold[3]);box(x,y-13,1,3,wood[1])
 }
 box(x-10,y,21,2,c[3]);box(x-9,y,19,1,c[4]);dot(x,y-29,gold[4])
}
// The wick stays planted while the tongues of colour curl at different rates.
function wick(x,y,height,phase){
 if(height<.35)return;
 const q=Math.floor(phase*16)/16;
 g.save();g.translate(x,y);g.scale(height/22,height/22);
 const bend=4.3*Math.sin(q*8)+1.7*Math.sin(q*14);
 const top=21+round(1.55*Math.sin(q*12)+1.5*Math.cos(q*7));
 for(let j=0;j<top;j++){
  const a=j/top,k=Math.sin(Math.PI*Math.pow(a,.67));
  const u=round(a*a*bend+Math.sin(8*a-q*9)*a*2.2);
  const w=round(k*(7.1-3.35*a)+.88-a*.45);
  box(u-w,-j,w*2+1,1,j<4?'#d44824':'#ff7624');
  if(j<top*.86){
   const n=round(w*.74);box(u-n,-j,n*2+1,1,'#ffb529')
  }
  if(j<top*.64){
   const n=round(w*.54);box(round(u*.67)-n,-j,n*2+1,1,'#ffec52')
  }
  if(j<top*.41){
   const n=round(w*.36);box(-n,-j,n*2+1,1,'#fffde2')
  }
 }
 g.restore()
}
function guildLamp(x,y,t,lit,phase){
 const age=lit&&!reduce?.matches&&Number.isFinite(phase)?Math.max(0,phase):3;
 const spark=lit?clamp(age/.19,0,1):0;
 const burst=Math.sin(Math.PI*clamp((age-.08)/.57,0,1))**2;
 const flicker=.95+.055*Math.cos(t*8.2)+.05*Math.sin(t*12.2);
 const power=spark*flicker;
 contact(x,y,15);
 if(lit){
  g.save();g.globalCompositeOperation='screen';
  pool(x,y+1,44+37*burst,16+16*burst,'#ff8936',power*.48);
  glow(x,y-13,54+43*burst,'#ffb542',power*(.25+.22*burst));
  g.restore()
 }
 g.save();g.translate(x,y);g.scale(.5,.5);
 // Stepped bluestone pedestal, chased brass frame, hinged carrying hoop.
 const band=(w,b,h,c)=>box(-w,b,2*w+1,h,c);
 const trim=(w,b,h)=>{
  band(w,b,h,'#421827');band(w-1,b+1,h-2,'#c27026');
  band(w-2,b+1,1,'#ffcf55');box(-w+3,b+1,6,1,'#fffaab');
  box(w-4,b+2,2,h-3,'#814622')
 };
 band(18,-7,8,ink);band(16,-10,7,ink);band(16,-6,5,'#36426b');band(15,-5,1,'#7b87a2');
 band(14,-9,4,'#555980');band(13,-9,1,'#95aaba');band(12,-15,8,ink);
 band(11,-13,5,'#824226');band(9,-13,4,'#ec992a');
 band(14,-40,25,ink);band(11,-38,20,'#543a44');
 band(9,-37,19,lit&&spark>.17?'#9a3c1f':'#19233d');
 for(const d of [-1,1]){
  box(d*13-2,-41,5,27,'#51252a');box(d*13-1,-40,3,25,'#d17b2c');
  box(d*13-1,-38,1,19,'#ffdc63');box(d*13-1,-37,1,6,'#fffbbe');
  box(d*10,-35,1,15,'#ffa935')
 }
 box(-2,-21,5,4,'#ffb239');box(-1,-23,3,4,'#53202a');
 box(-1,-24,2,2,'#ae7751');
 oval(0,-49,6,6,ink);oval(0,-49,5,5,'#f6b741');oval(0,-49,3,3,ink);
 for(let j=0;j<9;j++){
  const n=5+j;
  band(n,-49+j,1,'#4e2226');band(n-2,-49+j,1,j<3?'#ffe477':'#ca7221');
  box(-n+3,-49+j,3,1,'#ffcf56');box(n-4,-49+j,3,1,'#86381d')
 }
 trim(16,-42,6);trim(16,-19,6);
 oval(0,-14,5,5,'#53242b');oval(0,-14,4,4,'#ffde7c');oval(0,-14,3,3,lit?'#2fa897':'#b34a27');
 box(-1,-16,2,2,lit?'#a5ffde':'#ffb840');
 if(!lit){box(-8,-35,2,8,'#55638c');box(7,-27,2,5,'#3b5269')}
 g.restore();
 if(!lit){
  const glint=.5+.5*Math.cos(t*3.4);
  g.save();g.globalAlpha=.3+.7*glint;sparkle(x-6,y-20,'#ffde6d',2);
  glow(x-6,y-20,9,'#ffa439',.4);g.restore();return
 }
 wick(x,y-11,spark*(7.1+2*burst),t);
 g.save();g.globalCompositeOperation='screen';
 glow(x,y-14,16+7*burst,'#ffb635',.61*power);
 glow(x,y-13,7,'#ffe949',.59*power);
 if(!reduce?.matches){
  for(let j=0;j<4;j++){
   const h=wrap(t*.55+j*.25,1);
   const u=x+Math.sin(t*3+j*2)*h*6,v=y-23-h*16;
   g.globalAlpha=power*.85*Math.sin(h*Math.PI);
   g.fillStyle=j%2?'#ffd455':'#fffac0';g.fillRect(u,v,.67,1.03)
  }
 }
 g.restore()
}
// The first spark rises into a single crest and settles back to the glass.
// Cast the flare above the party so it reads from all four approaches.
function rekindle(x,y,age){
 if(reduce?.matches||age<0||age>2.15)return;
 const wave=clamp((age-.13)/.84,0,1),ember=clamp((age-.08)/.66,0,1);
 const flash=Math.sin(Math.PI*ember)**2;
 g.save();g.globalCompositeOperation='screen';
 if(wave>0&&wave<1){
  g.save();g.translate(x,y);g.scale(1,.46);
  const r=8+53*(1-(1-wave)**2);
  g.strokeStyle='#ffde81';g.lineWidth=1.2-.9*wave;g.globalAlpha=Math.sin(Math.PI*Math.sqrt(wave))*.70;
  g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();
  for(let j=0;j<12;j++){g.rotate(TAU/12);sparkle(r,0,'#ffe791',1)}
  g.restore()
 }
 const u=x,b=y-14;
 if(flash>.002){
  const k=flash*17;
  g.save();g.globalAlpha=flash;
  glow(u,b,43,'#ffae46',.77);
  pool(u,b,49,3,'#ffef9f',.86);
  g.translate(u,b);g.rotate(.13*Math.sin(age*5));
  g.fillStyle='#fff9b4';g.beginPath();
  for(let j=0;j<8;j++){
   const a=j*TAU/8,r=(j%2?.15:j%4?.92:.81)*k;
   g.lineTo(Math.cos(a)*r,Math.sin(a)*r*1.5)
  }
  g.closePath();g.fill();g.restore()
 }
 for(let i=0;i<27;i++){
  const p=clamp((age-.1-(i%8)*.052)/(.8+(i*11%13)*.062),0,1);
  if(p<=0||p>=1)continue;
  const k=i*2.39996,h=1-(1-p)**2;
  const a=u+Math.cos(k)*(11+i%6*4)*h+3*p*Math.cos(7*p+i);
  const v=b-Math.sin(k)*15*h-p*(27+i%7*5);
  g.globalAlpha=.98*Math.sin(Math.PI*Math.sqrt(p));
  const hue=i%3?'#ffbe48':'#ffffc9';
  glow(a,v,4,hue,.38);
  if(i%6===0)sparkle(a,v,hue,1);
  else{g.fillStyle=hue;g.fillRect(a,v,i%3?.7:1.2,1.4)}
 }
 g.restore()
}
function token(o,x,y,col,t,done,open,ch,level,age){
 const {type,n}=o,[grass,leaf,stone,water,light]=col,bob=round(Math.cos(t*2.8+x)*1.45);
 if(type==='door'){
  glow(x,y-9,13,'#ffba46',.12+.06*Math.sin(t*3+n));
  sparkle(x,y-8,'#fff1b2',1.25+.4*Math.sin(t*2));return
 }
 if(type==='npc'){
  villager(x,y,population[ch][n],o,t);return
 }
 if(type==='entry'||type==='next'){
  if(cache.rich&&type==='next'&&!open) {
   contact(x,y,22);g.save();g.imageSmoothingEnabled=true;patch(21,x,y,34,33);g.restore()
  }else if(cache.rich&&(type==='entry'||open)){
   contact(x,y,23);g.save();g.imageSmoothingEnabled=true;patch(10,x,y,36,35);g.globalCompositeOperation='screen';
   glow(x,y-16,20+Math.cos(t*2)*3,'#83dcff',.34);
   for(let i=0;i<5;i++){const a=i*TAU/5+t*2;dot(x+Math.sin(a)*7,y-16+Math.cos(a)*8,'#c5ffff')}g.restore()
  }else portal(x,y,stone,n===0?light[1]:light[0],t,type==='entry'||open);return
 }
 if(type==='switch'){guildLamp(x,y,t+n*.67,done,age);return}
 if(cache.rich&&['back','travel','lore','chest'].includes(type)){
  g.save();g.imageSmoothingEnabled=true;contact(x,y,15);
  if(type==='back'){
   patch(20,x,y,24,16);
   g.translate(x,y-22+bob);g.fillStyle='#aeedff';g.strokeStyle='#213244';g.lineWidth=1;
   g.beginPath();g.moveTo(0,0);g.lineTo(5,4);g.lineTo(5,7);g.lineTo(0,3);g.lineTo(-5,7);g.lineTo(-5,4);g.closePath();g.stroke();g.fill()
  }else if(type==='travel'){
   patch(19,x,y,23,25);g.globalCompositeOperation='screen';glow(x,y-17,15,'#6bdcff',.5);
   for(let j=0;j<8;j++)dot(x+Math.cos(t+j*TAU/8)*11,y-4+Math.sin(t+j*TAU/8)*3,'#b7faff')
  }else if(type==='lore'){
   if(done)g.globalAlpha=.59;
   patch(18,x,y+(done?0:bob),16,17);
   if(!done&&bob>=0)sparkle(x+6,y-16+bob,light[1])
  }else{
   if(done)g.globalAlpha=.72;
   patch(done?22:15,x,y,21,done?20:16);
   if(bob>0&&!done)sparkle(x+6,y-13,gold[5],2)
  }
  g.restore();return
 }
 if(type==='back'||type==='travel'){
  const h=type==='travel'?light[0]:'#92d9f6';
  oval(x,y,13,5,ink);oval(x,y-1,12,4,stone[3]);oval(x,y-1,9,3,stone[0]);
  if(type==='travel'){
   for(let j=0;j<8;j++)dot(x+Math.cos(t+j*TAU/8)*10,y-1+Math.sin(t+j*TAU/8)*3,h);
   gem(x,y-19+bob,stone);glow(x,y-12,16,h,.7)
  }else{
   for(let j=0;j<3;j++){box(x-6,y-j*3,13,2,stone[4]);box(x-6,y-j*3,13,1,stone[2])}
   rule(x-4,y-12+bob,x,y-16+bob,h,2);rule(x,y-16+bob,x+4,y-12+bob,h,2)
  }
  return
 }
 if(type==='chest'){
  shadow(x,y,10,3);box(x-9,y-11,19,12,ink);box(x-8,y-11,17,10,wood[2]);box(x-8,y-10,17,3,roof[0][2]);
  box(x-8,y-7,17,1,gold[3]);box(x-8,y-5,17,2,wood[3]);box(x-8,y-1,17,1,gold[3]);
  if(done){box(x-8,y-15,17,5,ink);box(x-7,y-14,15,3,wood[2]);box(x-7,y-10,15,4,wood[0])}
  else{
   box(x-8,y-13,17,4,wood[0]);box(x-7,y-12,15,3,roof[0][3]);box(x-6,y-12,14,1,gold[3]);
   for(const d of [-6,6]){box(x+d-1,y-12,3,12,gold[2]);box(x+d,y-12,1,11,gold[4])}
   box(x-2,y-9,5,5,gold[4]);dot(x,y-7,ink);if(bob>0)sparkle(x+6,y-12,gold[4],2)
  }
  return
 }
 if(type==='lore'){
  shadow(x,y,9,3);const v=y-12+(done?2:bob);
  box(x-7,v-1,15,12,wood[0]);box(x-6,v,13,10,done?wood[3]:'#edd49d');
  for(let j=0;j<3;j++)box(x-3,v+2+j*2,6-j,1,wood[2]);box(x-7,v-1,15,2,wood[4]);box(x-7,v+9,15,2,wood[4]);
  if(!done)sparkle(x+6,v-2,light[1]);return
 }
 if(type==='boss'&&!done)creature(level,o,x,y,t,bob,col)
}
function scout(l){
 return l.zone==='main'?27+l.chapter:3*l.chapter+'abc'.indexOf(l.zone)
}
function creature(l,o,x,y,t,bob,col){
 // Approach a guardian and its real silhouette emerges from the red light.
 // Keep the small drawn scout as the fallback while this encounter loads.
 if(typeof BattleStage!=='undefined'&&BattleStage.monster&&typeof Creatures!=='undefined'){
  const c=l.chapter,chief=l.zone==='main',e={id:0,hp:1,max:1,master:true,chief,idx:chief?3*c:scout(l)};
  const s=chief?46:39,still=!!reduce?.matches;
  const unit={x,y,e,s,id:'e0',slot:0,alpha:1};
  Creatures.prepare(e,c,true);
  const body=BattleStage.monster(e,c);
  if(body){
   Creatures.move(unit,c,t,null,0,still);
   g.save();g.imageSmoothingEnabled=true;
   contact(x,y,s*.53);
   const red='#ff4264';
   pool(x,y-7,s*.79,s*.52,red,.21);
   g.save();g.translate(x,y);g.scale(1,.36);g.rotate(t*.62);
   g.strokeStyle='#ff6982';g.lineWidth=.69;g.globalAlpha=.84;
   for(let p=0;p<4;p++){
    g.rotate(TAU/4);g.beginPath();g.arc(0,0,s*.44,.18,1.4);g.stroke();
    g.fillStyle='#fec0a7';g.fillRect(s*.44-1,-1,2,2)
   }
   g.restore();Creatures.paint(g,unit,c,body,t,still);g.restore();return
  }
 }
 const id=scout(l,o),boss=o.type==='boss',a=boss?1.48:1;
 const kinds=['mouse','hog','moth','bat','crab','jelly','moth','worm','guard','robe','toad','flower','worm','crab','robe','hog','bat','guard','robe','guard','crab','owl','moth','robe','worm','guard','crab','hart','jelly','guard','robe','hog','guard','robe','owl','eclipse'];
 const k=kinds[id],palette=[wood,col[1],gold,roof[0],roof[1],col[2],amber];
 const c=palette[[0,1,2,4,3,5,5,4,5,1,1,3,3,2,2,6,3,6,4,5,4,5,4,4,4,5,5,2,4,2,1,2,6,4,2,4][id]];
 const wing=round(2*Math.sin(t*6+o.n)),hot=boss?'#ff4369':'#ed4c6b',bright=boss?'#ffe88b':'#ff8c63';
 shadow(x,y,round(10*a),3);g.save();g.translate(x,y+bob);g.scale(a,a);
 glow(0,-9,boss?26:19,hot,boss?.69:.38);
 if(k==='mouse'){
  rule(6,-5,11,-7,c[3]);rule(11,-7,12,-12,c[3]);box(11,-14,3,4,gold[4]);dot(12,-15,amber[3])
 }
 if(k==='worm'){
  oval(-5,-2,8,3,ink);oval(-5,-3,7,2,c[2]);box(-4,-8,5,6,c[3]);rule(-8,-4,-12,-7,c[4],2)
 }
 if(k==='robe'||k==='jelly'){
  for(let j=0;j<6;j++){
   const v=j*3-8,h=round(Math.sin(t*4+j)*1.4);
   box(v,-8,3,8+h,ink);box(v,-8,2,7+h,c[2+j%2]);dot(v,-1+h,c[4])
  }
 }
 for(const d of [-1,1]){
  g.save();g.scale(d,1);
  if(k==='mouse'||k==='toad'){
   const ry=k==='mouse'?-15:-12;
   oval(6,ry,5,5,ink);oval(6,ry,4,4,c[3]);oval(6,ry,2,2,k==='toad'?c[5]:roof[0][3]);
   oval(8,-2,3,2,ink);box(7,-3,4,2,c[3])
  }
  if(k==='moth'||k==='bat'||k==='owl'){
   const top=-17+wing;
   if(k==='moth'){
    oval(10,top+3,5,7,ink);oval(10,top+3,4,6,c[3]);oval(11,top+2,2,3,c[5]);
    oval(9,-5+wing,4,4,ink);oval(9,-5+wing,3,3,c[2]);dot(10,-5+wing,c[5])
   }else{
    for(let v=0;v<8;v++){
     const h=round(top+v*.76);
     box(14-v,h,2,7+(v%3),ink);box(14-v,h+1,1,4,c[2]);dot(14-v,h+1,c[4])
    }
   }
   rule(2,-14,6,-20,c[3]);dot(6,-20,c[5])
  }
  if(k==='hart'){
   rule(4,-14,10,-19,c[4],2);rule(10,-19,10,-26,c[4],2);rule(10,-20,14,-24,c[3],2);
   rule(10,-22,7,-25,c[5]);sparkle(11,-26,gold[4],2)
  }
  if(k==='crab'||k==='hog'){
   for(let v=0;v<3;v++){rule(4,-9,10-v,-6+v*2,ink,2);rule(9-v,-6+v*2,11-v,-3+v*2,c[2],2)}
   if(k==='crab'){
    const yy=-12+wing;
    oval(11,yy,4,4,ink);oval(11,yy,3,3,c[3]);box(10,yy-4,2,4,ink);box(13,yy-3,1,2,c[5])
   }else{
    rule(4,-12,6,-18,c[4],2);dot(7,-18,c[5])
   }
  }
  if(k==='flower'){
   for(const p of [[6,-17],[9,-11],[7,-4]]){
    oval(...p,5,5,ink);oval(...p,4,4,c[3]);box(p[0],p[1]-3,2,5,c[4])
   }
  }
  if(k==='guard'||k==='robe'){
   box(6,-11,5,8,ink);box(7,-10,3,5,c[3]);box(8,-9,1,3,c[4]);
   if(d===1){
    box(10,-15,2,16,wood[3]);gem(11,-23,k==='guard'?gold:c)
   }
  }
  if(k==='eclipse'){
   for(let j=0;j<10;j++)dot(round(14*Math.cos(j*.31+t)),round(-11+11*Math.sin(j*.31+t)),gold[5]);
   oval(0,-10,11,11,gold[4]);oval(0,-10,10,10,ink)
  }
  g.restore()
 }
 oval(0,-9,8,8,ink);oval(0,-10,7,6,c[2]);oval(-1,-12,5,3,c[3]);box(-4,-14,4,1,c[4]);
 if(k==='owl'){for(const d of [-1,1])oval(d*4,-9,4,4,c[5])}
 if(k==='guard'){box(-8,-12,17,3,c[4]);box(-1,-17,3,6,gold[4])}
 box(-6,-11,13,6,ink);box(-4,-12,10,2,ink);
 for(const d of [-1,1]){
  box(d*3-1,-10,3,2,hot);box(d*3-1,-10,2,1,bright);dot(d*3,-10,'#fff9bb');
  if(!['jelly','robe','worm','eclipse'].includes(k))box(d*4-1,-4,3,3,ink);
  if(k==='hog'){rule(d*3,-4,d*6,-7,'#fff8b8',2)}
 }
 if(boss){box(-5,-17,11,2,gold[3]);gem(0,-23,gold)}
 g.restore()
}
// The centered cover crop can hide the top and bottom on wide monitors.
function verticalCrop(v){return round((H-clamp(v.height||H,64,H))*.5)}
function camera(l,v){
 if(l.indoor)return Hearth.camera(v);
 const cut=verticalCrop(v);
 const extra=round((W-clamp(v.width||W,64,W))/2);
 return {x:clamp(round((v.x*T+12-W/2)*3)/3,-extra,l.w*T-W+extra),y:clamp(round((v.y*T+12-H/2-(l.zone==='hub'?32:0))*3)/3,-cut,l.h*T-H+cut)}
}
function chart(l,v){
 const big=v.map==='full',s=big?Math.floor(Math.min((W-32)/l.w,(H-24)/l.h)):l.w>49?1:2;
 const width=l.w*s,height=l.h*s,extra=round((W-clamp(v.width||W,64,W))/2);
 return {s,big,width,height,x:big?Math.floor((W-width)/2):W-10-width-extra,y:big?Math.floor((H-height)/2):10+verticalCrop(v)}
}
function pick(l,v,px,py){
 if(v.map==='full'){
  const {x,y,s}=chart(l,v),i=Math.floor((px-x)/s),j=Math.floor((py-y)/s);
  if(i<0||i>=l.w||j<0||j>=l.h)return {x:-1,y:-1};
  return {x:i,y:j}
 }
 const a=camera(l,v);return {x:Math.floor((a.x+px)/T),y:Math.floor((a.y+py)/T)}
}
const tint={door:'#ffcb73',exit:'#ffc265',search:'#a1e2db',host:'#ffe99a',npc:'#ffe99a',boss:'#ff5074',entry:'#ffd375',switch:'#ffd457',chest:'#ef993b',travel:'#5ed6ff',lore:'#f5e7c7',next:'#a4ffbc',back:'#b3cfff'};
const maps=new WeakMap();
function minichart(l,v,t,done){
 const {s,big,width,height,x,y}=chart(l,v);
 if(big){
  box(0,0,W,H,'#050a19');
  if(ready(materials)){
   g.save();g.globalAlpha=.32;g.imageSmoothingEnabled=true;
   g.drawImage(materials,949,635,288,285,0,0,W,H);
   g.restore()
  }
  glow(256,122,240,'#235c6d',.25);
  for(let i=0;i<89;i++)dot((31*i*i+19)%W,(47*i)%H,'#40536c')
 }
 // The chart's stone relief is static. Live markers are painted independently.
 let map=maps.get(l);
 if(!map){map={};maps.set(l,map)}
 if(!map[s]){
  const copy=map[s]=document.createElement('canvas');copy.width=width;copy.height=height;
  const saved=g;g=copy.getContext('2d');
  for(let j=0;j<l.h;j++)for(let i=0;i<l.w;i++){
   const u=i*s,v=j*s;
   if(l.walk(i,j)){
    box(u,v,s,s,big?(l.get(i,j)==='='?'#9b7259':'#405670'):'#60789bb0');
    if(big&&!l.walk(i,j-1))box(u,v,s,1,'#7b9abc')
   }else if(big&&l.get(i,j)==='~')box(u,v,s,s,'#102642')
  }
  g=saved
 }
 const n=big?7:4;
 box(x-n,y-n,width+2*n,height+2*n,big?'#080c1ef0':'#050718d8');
 g.save();g.lineWidth=.48;g.strokeStyle='#d7c393bd';
 g.strokeRect(x-n+1,y-n+1,width+2*n-2,height+2*n-2);
 g.imageSmoothingEnabled=false;g.drawImage(map[s],x,y);g.restore();
 for(const u of [x-n+1,x+width+n-1])for(const b of [y-n+1,y+height+n-1]){
  g.save();g.translate(u,b);g.rotate(Math.PI*.25);
  g.fillStyle='#dec88c';g.fillRect(-.86,-.86,1.72,1.72);g.restore()
 }
 const marker=(i,j,a,c,kind)=>{
  const xx=x+round((i+.5)*s),yy=y+round((j+.5)*s);
  box(xx-a-1,yy-a-1,a*2+3,a*2+3,ink);box(xx-a,yy-a,2*a+1,2*a+1,c);
  if(!big)return;
  if(kind==='chest')box(xx-2,yy,5,1,ink);
  if(kind==='switch'||kind==='entry'||kind==='next')dot(xx,yy,ink);
  if(kind==='boss')sparkle(xx,yy,'#ffdad2',2)
 };
 for(const o of l.objects){
  if(done[o.id]&&['boss','chest','lore'].includes(o.type))continue;
  marker(o.x,o.y,big?2:1,done[o.id]?'#6bcabb':tint[o.type]||'#ffffff',o.type)
 }
 const hereX=x+round((v.x+.5)*s),hereY=y+round((v.y+.5)*s);
 glow(hereX,hereY,big?12:5,'#52e2ff',.55+.22*Math.cos(t*3.7));
 marker(v.x,v.y,big?2:1,Math.sin(t*4)<0?'#7df8ff':'#ffffff');
 if(big)sparkle(x+round((v.x+.5)*s),y+round((v.y+.5)*s),'#9ffeff',5)
}
const wrap=(n,d)=>(n%d+d)%d;
function undercurrent(l,a,t,still){
 let count=0;
 for(let j=Math.floor(a.y/T);j<=Math.floor((a.y+H)/T);j++){
  for(let i=Math.floor(a.x/T);i<=Math.floor((a.x+W)/T);i++)if(l.get(i,j)==='~')count++
 }
 if(!count)return;
 const star=l.chapter===7,lava=l.chapter===5;
 const k=still?1:star?.37:.86;
 const x=-wrap(a.x*k+(star?t:t*1.8),320);
 const y=-wrap(a.y*k+(star?0:t*.6),320);
 g.save();g.imageSmoothingEnabled=true;
 for(let i=x;i<W;i+=320)for(let j=y;j<H;j+=320)g.drawImage(cache.water,i,j,320.45,320.45);
 // In the spire the gaps reveal a slowly turning starfield far below the floor.
 if(star&&!still){
  for(let i=0;i<43;i++){
   const u=wrap(i*79-a.x*.63,540)-14,v=wrap(i*97-a.y*.63,310)-11;
   const ph=.5+.5*Math.cos(t*1.9+i*7);
   if(ph>.72)sparkle(u,v,'#e3f9ff',1);else dot(u,v,'#4c7ad6')
  }
 }else if(count>12&&!still){
  g.globalCompositeOperation='screen';g.globalAlpha=lava?.23:.13;
  const dx=-wrap(a.x*.92-t*3,375),dy=-wrap(a.y*.92+t*1.2,375);
  for(let i=dx;i<W;i+=375)for(let j=dy;j<H;j+=375)g.drawImage(cache.water,i,j,376,376)
 }
 g.restore()
}
function highlands(l,a,t,day,still){
 const hub=l.zone==='hub',ch=l.chapter;
 for(const [x,y,n,w,h,landmark] of cache.upright){
  const left=x-a.x,bottom=y-a.y;
  if(left<-w*.6||left>W+w*.6||bottom<-5||bottom>H+h+6)continue;
  g.save();g.translate(left,bottom);g.imageSmoothingEnabled=true;
  if(!still){
   // Feet stay on the collision surface. A small off-axis projection on the
   // vertical plane gives the roof or canopy a different apparent speed.
   const wind=!landmark&&n!==11?Math.sin(t*1.2+x)*.014:0;
   g.transform(1,0,-(left-W/2)*.00025+wind,1-(bottom-H/2)*.00017,0,0)
  }
  patch(n,0,0,w,h,false,landmark);
  if(!landmark&&n===11)wick(6,-21.6,3.9,t+x*.11);
  if(landmark&&[0,1,4,5,6,7,8].includes(n)){
   g.globalCompositeOperation='screen';
   pool(0,-7,37,20,'#ffba51',.21+.03*Math.sin(t*3+x));
   for(const s of [-1,1])glow(w*.265*s,-h*.382,17,'#ffa749',.21+.047*Math.cos(t*3.4+s+x))
  }
  g.restore()
 }
 if(hub||[0,1,3,7].includes(ch)){
  // Cool, soft bands of skylight vary slowly in the spaces between trees.
  const b=day&&hub?'#ffe693':ch===3?'#cdf18a':'#88dcff';
  g.save();g.globalCompositeOperation='screen';g.translate(0,0);g.transform(1,0,-.36,1,0,0);
  for(let i=0;i<3;i++){
   const u=wrap(i*261-(a.x+a.y*.36)*(still?1:.52)+7*Math.cos(i*4+t*.48)+107,790)-76;
   const mist=g.createLinearGradient(u-65,0,u+47,0);
   for(const [p,j] of [[0,'00'],[.36,'09'],[.447,'14'],[.485,'07'],[.586,'10'],[.7,'04'],[.77,'0c'],[1,'00']])mist.addColorStop(p,b+j);
   g.fillStyle=mist;g.globalAlpha=day?.97:hub?.42:.76;g.fillRect(u-65,0,112,H)
  }
  g.restore()
 }
}
function candle(x,y,dir,t,day){
 // A warm reflected footprint on the floor and a cool, wide falloff. Shift
 // the source only a little on turns so the light never snaps across a tile.
 const flicker=.97+.03*Math.sin(4.1*t)+.02*Math.cos(8.1*t);
 g.save();g.globalCompositeOperation='screen';
 pool(x,y,96*flicker,66,'#ffb659',day?.08:.17);
 pool(x+(dir==='left'?-7:7),y+3,36*flicker,15,'#ff9130',day?.13:.25);
 g.restore()
}
function weather(l,a,t,day,still,v){
 const c=l.chapter,hub=l.zone==='hub',snow=c===2,ash=c===5,leaves=c===4||c===0||c===3;
 const col=snow?'#f1f9ff':ash?'#ff9b43':hub?'#ffdb79':dyes[c][4][0];
 const edge=(W-(v.width||W))*.5,span=W-edge*2;
 g.save();
 // Atmospheric depth bands drift at different rates in world space.
 for(let i=0;i<4;i++){
  const depth=still?1:.38+i*.17;
  const x=wrap(116+i*169-a.x*depth+t*(3+i),852)-182;
  const y=wrap(300+i*119-a.y*depth+8*Math.sin(t*.28+i),H+78)-39;
  pool(x,y,187,32,ash?'#ec5072':c===4?'#ffc974':'#85cbff',hub?.055:.089)
 }
 for(let i=0;i<(snow?87:53);i++){
  const d=i%5,near=d>2,p=.5+.5*Math.cos(t*(1.24+i*.018)+i);
  const leaf=leaves&&i%7===0,speed=snow?13:ash?-13:leaf?10:0,drift=leaf?6:ash?1.4:snow?3:.7;
  const depth=still?1:.38+d*.27;
  const x=wrap(i*107.76+17+5*Math.sin(t*.73+i)+t*drift*depth-a.x*depth,W+32)-16;
  const y=wrap(i*69.82+22+6*Math.cos(t*.63+i)+t*speed*depth-a.y*depth,H+22)-11;
  g.globalAlpha=(near?.9:.58)*(.2+.8*p);
  if(leaf){
   // Handfuls of petals turn edge-on in a gust.
   g.save();g.translate(x,y);g.rotate(.8*Math.cos(t+i));
   const hue=c===4?'#f08e52':c===3?'#ffc6e4':'#bfdf73';
   const size=near?2.3:1.4;
   g.scale(size,.28+.65*Math.abs(Math.sin(t*2+i)));g.fillStyle=hue;
   g.beginPath();g.ellipse(0,0,1,1,0,0,TAU);g.fill();g.restore()
  }else if(snow||ash||p>.26){
   if(near&&p>.5)glow(x,y,snow?2.5:5,col,.59);
   const w=near?1.2:.7;
   g.fillStyle=col;g.fillRect(x,y,w,w)
  }
 }
 g.globalAlpha=1;
 if(!still){
  // Defocused silhouettes pass near the lens. They stay outside the main
  // action and recede as the player approaches the edges of the map.
  const px=v.x*T+12-a.x,py=v.y*T+12-a.y;
  const loose=[2,13,4,2,5,7,9,6,8][c],range=Math.min(1,span/400);
  for(let i=0;i<4;i++){
   const d=i%2?1:-1,size=(i<2?103:86)*range;
   const x=W/2+d*(span*.5-size*.12+Math.cos(t*.24+i+a.x*.019)*size*.11);
   const y=(i<2?H:0)+size*(.62+Math.sin(t*.23+i*8+a.y*.021)*.108-(i<2?0:.31));
   const fade=clamp((Math.hypot(px-x,py-(i<2?H:0))-size*.56)/32,0,1);
   g.globalAlpha=(i<2?.62:.36)*fade;
   g.imageSmoothingEnabled=true;
   patch(loose,x,y,size*1.07,size,i%2===1)
  }
 }
 g.restore()
}

let previous,cache,previousDay,shade;
function draw(ctx,l,v){
 const a=camera(l,v),day=!!v.lit,still=!!reduce?.matches,t=still?0:Number(v.time)||0,done=v.done||{},col=dyes[l.chapter],accent=col[4][0];
 if(v.map==='full'){
  g=ctx;g.save();minichart(l,v,t,done);g.restore();return a
 }
 if(l.indoor){
  g=ctx;
  Hearth.draw(ctx,l,v,a,t,still,{villager,actor,glow,sparkle});
  return a
 }
 if(l!==previous||previousDay!==day||!cache.rich&&rich()){cache=rich()?weathered(l,day):terrain(l,day);previousDay=day;previous=l}
 g=ctx;g.save();g.imageSmoothingEnabled=false;
 if(a.x<0||a.x+W>l.w*T||a.y<0||a.y+H>l.h*T)box(0,0,W,H,'#070d1e');
 if(cache.rich)undercurrent(l,a,t,still);
 if(cache.rich)g.imageSmoothingEnabled=true;
 const k=cache.canvas.width/(l.w*T),sx=Math.max(0,a.x),sy=Math.max(0,a.y);
 const sw=Math.min(l.w*T,a.x+W)-sx,sh=Math.min(l.h*T,a.y+H)-sy;
 g.drawImage(cache.canvas,sx*k,sy*k,sw*k,sh*k,sx-a.x,sy-a.y,sw,sh);
 g.imageSmoothingEnabled=false;
 if(cache.rich)highlands(l,a,t,day,still);
 if(!shade){
  shade=g.createRadialGradient(W/2,H/2,56,W/2,H/2,305);shade.addColorStop(0,'#03072200');shade.addColorStop(.64,'#0307222a');shade.addColorStop(1,'#030322de')
 }
 for(let j=Math.floor(a.y/T);j<=Math.floor((a.y+H)/T);j++)for(let i=Math.floor(a.x/T);i<=Math.floor((a.x+W)/T);i++){
  if(l.get(i,j)!=='~')continue;
  const d=(i*541+j*213)%63,u=i*T-a.x+10+Math.cos(t*.8+d)*4,b=j*T-a.y+12+Math.sin(t*.7+d)*5;
  if(l.chapter===7){if(Math.sin(t+d)>.43)sparkle(u,b,col[3][5],1)}
  else if(l.get(i,j-1)==='~'){
   const phase=.5+.5*Math.sin(t*1.9+d);
   g.globalAlpha=cache.rich?.09+.24*phase:.72;
   box(u,b,2+round(phase*3),1,col[3][d%3+3]);g.globalAlpha=1
  }
 }
 for(const [x,y,k] of cache.features){
  const u=x-a.x,b=y-a.y;if(u<-60||b<-60||u>W+60||b>H+60)continue;
  if(cache.rich&&k!=='smoke'){
   if(k==='door')continue;
   const flame=k==='sconce'||k==='lamp',c=flame?'#ffaf34':accent;
   if(k==='sconce')wick(u+3,b+2,4.25,t+x*.12);
   g.save();g.globalCompositeOperation='screen';
   const flux=(k==='mushroom'?.39:k==='crystal'?.61:.94)*(.48+.12*Math.cos(t*3.7+x+Math.sin(t*4.5+y)));
   glow(u,b,flame?27:31,c,flux*.72);glow(u,b,9,c,flux);
   if(!flame)for(let i=0;i<3;i++){const h=wrap(t*8+i*14+x,31);g.globalAlpha=Math.sin(Math.PI*h/31)*.9;dot(u+Math.cos(i*7+h*.13)*7,b-h,c)}
   g.restore();continue
  }
  if(k==='smoke'){for(let n=0;n<4;n++){const h=(t*9+n*10)%40;oval(u+Math.cos(h*.23)*2,b-h,3+Math.floor(h/14),3,'#9599bc34')}}
  else{const flicker=.5+.5*Math.sin(t*4+x+Math.cos(t*3+y));glow(u,b,20+flicker*5,k==='beacon'?accent:'#ffb645',.10+flicker*.18)}
 }
 candle(v.x*T+12-a.x,v.y*T+20-a.y,v.dir,t,day);
 const open=!l.objects.some(o=>o.type==='switch'&&!done[o.id]);
 const queue=l.objects.map(o=>{
  const pos=o.type==='npc'&&o.stride||o;
  return {o,y:pos.y,x:pos.x}
 });
 const party=v.party?.length?v.party:[0];
 for(let i=party.length-1;i>=0;i--){
  const p=i?(v.trail?.[i-1]||null):v;
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;
  if(i&&Math.hypot(v.x-p.x,v.y-p.y)<.44)continue;
  const id=typeof party[i]==='number'?party[i]:party[i]?.id??i;
  queue.push({hero:id,x:p.x,y:p.y,dir:p.dir||v.dir,phase:v.moving?(v.steps/1.65+i*.27):-1,leader:i===0})
 }
 let flare=null;
 queue.sort((a,b)=>a.y-b.y);
 for(const ent of queue){
  const x=round((ent.x*T+12-a.x)*3)/3,y=round((ent.y*T+20-a.y)*3)/3;
  if(x<-28||x>W+28||y<-8||y>H+52)continue;
  if(ent.o){
   const age=v.ignition?.id===ent.o.id&&ent.o.type==='switch'&&done[ent.o.id]?v.ignition.age:undefined;
   if(Number.isFinite(age))flare=[x,y,age];
   token(ent.o,x,y,col,t,done[ent.o.id],open,l.chapter,l,age);
   if(v.focus===ent.o.id&&ent.o.type!=='npc'&&age===undefined){
    const yy=y-32+round(Math.sin(t*4)*2)-(ent.o.type==='boss'?24:ent.o.type==='switch'?4:0);
    for(let j=0;j<5;j++)box(x-5+j,yy+j,11-2*j,1,j<2?gold[5]:gold[4])
   }
  }else actor(x,y,ent.hero,ent.dir,ent.phase,t,ent.leader,false,v.ranks?.[ent.hero],v.gear?.[ent.hero])
 }
 if(flare)rekindle(...flare);
 if(cache.rich)weather(l,a,t,day,still,v);else for(let j=0;j<31;j++){
  const snow=l.chapter===2,ash=l.chapter===5;
  const u=((j*4507+Math.cos(t*.8+j)*5+30)%(W+16))-8;
  const b=(j*3169+Math.sin(t+j)*4+(snow?t*14:ash?-t*11:0))%(H+12);
  const p=Math.sin(t*1.4+j);
  if(snow||ash||p>.18){
   const c=snow?'#f1f9ff':ash?'#ff9b43':l.zone==='hub'?'#ffe783':accent;
   const y=b<0?b+H:b;
   dot(u,y,c);if(p>.76&&!snow)glow(u,y,5,c,.51)
  }
 }
 g.fillStyle=shade;g.globalAlpha=day?.48:.9;g.fillRect(0,0,W,H);g.globalAlpha=1;
 if(v.map)minichart(l,v,t,done);
 g.restore();return a
}
return {build,gaitFrame,villageArt,floors:floorCount,draw,pick,chart,tile:T};
})();
if(typeof module!=='undefined')module.exports=Atlas;
