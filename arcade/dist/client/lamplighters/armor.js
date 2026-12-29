// Costume layers registered to the painted bodies. Armor changes cloth,
// metalwork and the silhouette of the clasps. The character and the job
// retain their own face, hair, insignia and animation.
const Armor=(()=>{
 'use strict';
 const ink='#140e24',white='#fffefa';
 // Shadow, midtone, enamel, highlight, velvet, trim and accent.
 const materials={
  '-2':'201a3d 423470 8464b7 d4c5ff 544e99 cfefef abffef', // Moonreed
  0:'160f28 44202a b24b24 ff9c45 8c4b2f ffb64b ffee93', // Hearth
  1:'091733 094166 02869f 57f7e0 295780 84eee1 67fff0', // Saltglass
  2:'10173a 2d4484 668edb d9f6ff 416fc6 d2eeff 9acfff', // Hoarfrost
  3:'091a2a 0b473c 0c9761 68f4a2 8e4b23 ffcb60 60ffa2', // Jade
  4:'321832 96314c f86c39 ffd25a b96420 fff4b5 ffd66c', // Daybreak
  5:'130e26 32223d 693040 c73526 d74323 ff912b ff7845', // Volcanic
  6:'1b0e32 4e196a 8b32ba f68aff a75733 ffd16b f693ff', // Regal
  7:'100c38 281871 413bcd 8e91ff 238bb2 88fff6 65fff4', // Astral
  8:'090b22 201438 47205e 9b31ac 91318d ff529e ff5bba'  // Abyssal
 };
 const relics=[
  '2b092d 800d36 d9243e ff8354 b96122 ffd462 ffe36b', // Sunday Mantle
  '0b113a 0f2c7d 1c63d7 73eaff bd6536 ffd874 80faff', // The Third Note
  '141330 31466a 5899ac c2eff9 816269 f5fbff ffad55', // Off-Duty Tin
  '1b163e 3d378a 907de2 f6dafa 4967a6 c2fcff c4f7ff', // Quiet Hours
  '160d29 522137 bb411c ff912f 973421 ffb846 ffa43f', // Hearthkeeper
  '100e32 311868 a62e9c fe88b1 5658b5 a8e4ff ff98eb'  // Mirrorfall
 ];
 const jobs=['#87ccff','#ff707e','#c7faff','#e294ff','#71f5a8','#ffd36d'];
 function gradient(colors){
  const stops=colors.map(s=>parseInt(s.slice(1),16)),table=new Uint8ClampedArray(768);
  for(let i=0;i<256;i++){
   const v=i*(stops.length-1)/256,j=v|0;
   for(let a=0;a<3;a++){
    const bit=16-a*8;
    table[i*3+a]=(stops[j]>>>bit&255)*(j+1-v)+(stops[j+1]>>>bit&255)*(v-j)
   }
  }
  return table
 }
 function enamel(set){
  const [black,low,mid,hi,copper,edge,accent]=set.split(' ').map(c=>'#'+c);
  return {black,low,mid,hi,copper,edge,accent,
   cloth:gradient([ink,black,low,mid,hi,white]),
   metal:gradient([ink,black,copper,edge,white])}
 }
 for(const key in materials)materials[key]=enamel(materials[key]);
 for(let i=0;i<6;i++)relics[i]=enamel(relics[i]);
 const palette=(id,rank)=>(rank===-1?relics[id]:materials[rank])||materials[0];
 const accent=(id,rank)=>palette(id,rank).accent;

 // Visible shoulder in percentages of the cropped cell, in roster order.
 // Vary it through the anticipation, swing, recovery and victory beats.
 const sockets={
  ready:[41,47,36,46,35,46,38,49,34,46,42,48],
  strike:[55,49,42,47,50,45,39,48,40,46,52,48],
  cast:[54,42,45,42,47,43,45,43,52,44,52,44],
  wind:[41,32,55,41,42,38,42,38,43,39,51,44],
  hurt:[39,43,35,44,35,43,41,46,35,45,43,45],
  down:[45,46,53,46,42,48,43,46,48,49,52,48],
  guard:[39,45,39,44,36,46,37,44,35,46,39,46],
  gather:[40,47,40,46,38,46,40,47,35,47,41,46],
  release:[47,47,40,47,44,46,45,45,46,46,50,47],
  cheer0:[31,48,31,51,26,49,27,49,25,50,32,50],
  cheer1:[70,48,67,48,69,49,69,50,68,48,68,49],
  cheer2:[69,45,69,45,69,45,30,47,25,47,70,46],
  front:[25,47,25,47,24,46,26,48,23,48,27,48],
  side:[46,46,53,46,45,46,47,47,46,48,53,48],
  run:[55,44,58,44,51,43,53,45,52,45,58,45],
  back:[25,46,26,47,26,46,26,47,23,49,26,47]
 };

 // Areas in which warm skin tones can overlap a gold or bronze trim.
 // Each box is in normalized cell space, in left/top/right/bottom order.
 const hands={
  ready:[[.79,.35,1,.59],[.29,.49,.71,.67]],
  strike:[[.83,.33,1,.58],[.19,.43,.49,.60]],
  cast:[[.78,.20,1,.47]],wind:[[.77,.40,1,.65]],
  guard:[[.4,.35,.98,.54]],hurt:[[.7,.33,1,.62]],
  gather:[[.48,.49,.86,.66]],release:[[.79,.32,1,.57]],
  down:[[.35,.84,1,1]],side:[[.27,.6,.77,.8],[.73,.37,1,.63]],
  running:[[.18,.45,.68,.61],[.73,.32,1,.59]],
  runningFront:[[.07,.4,.56,.66],[.59,.39,1,.65]],
  runningBack:[[0,.38,.25,.6],[.71,.38,1,.62]],
  front:[[0,.46,.32,.81],[.68,.45,1,.81],[.16,.55,.55,.69]],
  back:[[0,.43,.22,.78],[.78,.43,1,.78]],
  cheer0:[[.06,.54,.4,.74],[.6,.54,.96,.74]],
  cheer1:[[.65,.41,1,.65]],cheer2:[[.02,.30,.94,.62],[.56,.46,.99,.72]]
 };
 function shield(x,y,zone){
  // Feather the corners of the mask where a hand crosses the cape or hem.
  const [l,t,r,b]=zone;
  return Math.max(0,Math.min(1,Math.min(x-l,r-x,y-t,b-y)*23+.57))
 }
 // Shade cloth and light fittings using the painted folds. Protect the braid
 // over Sable's cloak and Vesper's purple hair, which falls to her waist.
 function rework(p,w,h,id,pose,promoted,yoke,colors,running){
  const back=pose==='back',front=pose==='front'||pose.startsWith('cheer');
  const start=(yoke-(pose==='wind'?2:9))/100;
  const face=pose==='cheer0'?.50:front?.42:back?.40:pose==='down'?.77:pose==='wind'?.49:.435;
  const windows=hands[running?(back?'runningBack':front?'runningFront':'running'):pose];
  for(let y=Math.floor(h*start);y<h;y++){
   const v=y/h,fade=Math.min(1,Math.max(0,(v-start)*18)),zone=v<face;
   const a=windows[0],b0=windows[1],c=windows[2];
   const one=v>a[1]&&v<a[3],two=b0&&v>b0[1]&&v<b0[3],three=c&&v>c[1]&&v<c[3];
   for(let x=0,i=y*w*4;x<w;x++,i+=4){
    if(p[i+3]<96)continue;
    const r=p[i],g=p[i+1],b=p[i+2],max=Math.max(r,g,b),u=x/w;
    if(max<35)continue;
    if(zone){
     if((front||back)&&u>.26&&u<.74)continue;
     if(!front&&!back&&u>(pose==='down'?.55:pose==='hurt'?.2:.53))continue;
     if(id===2&&v<.40&&r>g&&g>b)continue;
     if(id===0&&r>g*1.4&&g>b*1.2&&v<.39)continue;
    }
    if(id===5&&v<.67){
     if(back||(front&&(u<.23||u>.77))||(!front&&u<.30))continue
    }
    if(id===1&&r>g&&b>=g*.84&&b>=r*.68)continue;
    if(id===3&&v<.4&&g>r*1.12)continue;
    if(id===4&&v<.57&&u>.15&&b>g*.72&&r>g*1.025)continue;
    const warm=r>g+3&&g>b-2;
    if(id===1&&r>g*1.45&&g>b-12&&r>55&&v<.75&&u>.31)continue;
    let skin=0;
    if(warm&&r>67&&b>g*.35&&r<g*3.1&&(!running||r>g*1.10)){
     if(one)skin=shield(u,v,a);
     if(two)skin=Math.max(skin,shield(u,v,b0));
     if(three)skin=Math.max(skin,shield(u,v,c));
     if(skin===1)continue
    }
    let trim=warm&&g>b*1.55&&r<g*1.7&&r>98;
    if(!promoted){
     if(id===3&&b>r*1.1)continue;
     if(id===4&&r>g&&g>b*.95&&b>g*.8&&v>.52)trim=true;
     if(id===2&&v>.7&&b>r*1.12)continue;
    }
    const n=trim?max*.51+g*.49:(r*.24+g*.52+b*.24)*.52+max*.48;
    const index=Math.min(255,n*(1.38-n*.00175)|0)*3;
    const lut=trim?colors.metal:colors.cloth;
    const f=Math.min(1,(max-35)/38)*(trim?.90:promoted?.87:.94)*fade*(1-skin);
    p[i]=r+f*(lut[index]-r);p[i+1]=g+f*(lut[index+1]-g);p[i+2]=b+f*(lut[index+2]-b)
   }
  }
 }

 // Local units are one percent of body height. Layer a ridged metal shell
 // under a cut stone. Distinct flanges break up the silhouette even at 40px.
 function clasp(g,x,y,size,flip,rank,colors,id,job,promoted){
  const {edge,low,mid,hi,copper,black,accent}=colors;
  const relic=rank===-1,stone=promoted?jobs[job]:accent;
  g.save();g.translate(x,y);g.scale(flip?-size:size,size);
  g.lineJoin='bevel';
  function shape(c,p,width=0,stroke=ink){
   g.beginPath();g.moveTo(p[0],p[1]);
   for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
   g.closePath();if(width){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
   g.fillStyle=c;g.fill()
  }
  function leaf(px,py,dx,dy,fill=mid){
   shape(copper,[px,py,px-4,py+.45,dx+1,dy+4,dx,dy,px+1,py-3],2);
   shape(edge,[dx,dy,px,py-3,px,py-1,dx+3,dy+2]);
   shape(fill,[dx+2,dy+2,px,py-1,px,py,px-4,py]);
  }
  function jewel(r,c=stone){
   shape(copper,[-r-1,0,0,-r-1.6,r+1,0,0,r+1.6],1.8);
   shape(edge,[-r-1,0,0,-r-1.6,r+1,0,0,.5]);
   shape(c,[0,-r,r*.79,0,0,r,-r*.79,0],1.8,black);
   shape('#1d0a487c',[r*.79,0,0,r,0,.4]);
   shape(white,[0,-r,-r*.73,0,-.25,-.95,.21,-.92])
  }
  // Long feathers on the courier's mantle, shard fans on the mirror,
  // a surge of red enamel on the cook's coat.
  const large=relic||rank>=4;
  if(rank===2||rank===7||relic&&id===5){
   leaf(-2,1,-13,2,hi);leaf(0,1,-13,-8,mid);leaf(1,-1,-6,-10,hi)
  }else if(rank===3||rank===-2||relic&&id===3){
   leaf(-2,5,-10,5);leaf(-2,3,-13,-3,hi);leaf(-2,2,-8,-7)
  }else if(rank===5||rank===8||relic&&id===4){
   leaf(-2,3,-13,1,edge);leaf(-2,2,-12,-7,copper);leaf(-1,2,-5,-10,accent)
  }else if(rank===6||relic&&id===1){
   leaf(-1,2,-13,-6);leaf(-2,-1,-6,-10,edge)
  }else if(rank===4||relic&&id===0){
   leaf(-1,4,-13,5,copper);leaf(-1,3,-15,-1,hi);leaf(-2,1,-13,-6,edge)
  }else if(rank===1)leaf(0,2,-11,-3);
  const r=large?1:.85;
  g.scale(r,r);
  // Cap, underside, beveled hem and reflected edge.
  shape(black,[-8,4,-7,-2,-3,-6,2,-7,6,-4,8,2,5,5,-1,7],2);
  shape(copper,[-8,4,-7,-1,-3,-5,3,-5,7,0,6,4,-1,6]);
  shape(edge,[-7,3,0,4,6,2,6,4,0,6,-7,4]);
  shape(mid,[-7,2,-6,-2,-3,-5,1,-6,5,-4,7,1,0,4],1.2);
  shape(hi,[-6,0,-5,-3,-2,-5,2,-5,-2,-3,-3,-1]);
  shape(low,[1,3,4,-3,7,1]);shape(white,[-5,-2,-3,-5,0,-5,-2,-4]);
  if(relic&&id===0){
   // Sunday sun wheel.
   for(let i=0;i<8;i++){
    g.rotate(Math.PI/4);shape(edge,[-1.6,-3,0,-8,1.6,-3],1.4)
   }
   jewel(3.6)
  }else if(relic&&id===1){
   // The two halves of Sable's bell, split with a bright seam.
   shape(copper,[-5,3,-3,0,-3,-4,0,-6,3,-4,3,0,5,3,0,4],1.7);
   shape(edge,[-5,3,-2,1,0,-6,1,0,4,3]);
   shape(white,[0,-5,1,-1,-.3,1,.5,3,-1,0]);shape(stone,[-1.7,4,1.7,4,0,6],1)
  }else if(relic&&id===2){
   // Nested plates and brass rivets, stamped like Kit's mechanical toys.
   shape(copper,[-9,7,-8,1,-2,-2,5,0,7,4,1,8],2);
   shape(mid,[-8,5,-6,1,0,-1,5,2,6,4,-2,6]);
   shape(edge,[-8,5,-1,6,6,4,3,7,-3,7,-8,6]);
   for(let d=-1;d<=1;d++){
    const a=d*4-1,b=d?1:2;
    shape(accent,[a-1.5,b,a,b-1.5,a+1.5,b,a,b+1.5],1.3);
    shape(white,[a-1,b,a,b-1,a+.5,b])
   }
  }else if(relic&&id===3){
   // Crescent over the cot in the Sand Hospice.
   shape(edge,[1,-6,-2,-3,-2,1,1,3,6,1,4,4,0,6,-5,3,-6,-1,-4,-5],1.6);
   shape(white,[-5,0,-4,-4,0,-6,-2,-3,-4,-1]);
   g.translate(2,-2);jewel(2.2)
  }else if(relic&&id===4){
   shape(copper,[-1,-9,3,-4,4,-1,6,-3,6,2,2,6,-2,6,-5,2,-4,-5,-2,-3],2);
   shape(edge,[0,-6,2,-2,5,0,3,4,0,6,-4,2,-3,-3,-1,0]);
   shape(white,[0,0,3,3,0,6,-2,3])
  }else if(relic&&id===5){
   jewel(5.3);shape(white,[-2,-4,-5,-4,-2.4,-4.8,-2,-8,-1.3,-4.5,1,-4,-1.3,-3,-2,-1])
  }else if(rank===6){
   shape(edge,[-6,0,-6,-5,-3,-2,0,-6,3,-2,5,-5,5,0,0,4],1.4);jewel(2.3)
  }else jewel(large?3.2:2.4);
  g.restore()
 }

 // Stable keys across the promotion atlas's own cache eviction. A running
 // cell and an idle cell can represent the same pose, so keep their source
 // rectangles and gait phases separate. Nothing is stored in the save.
 const cache=new Map();
 function dress(img,src,id,hero,pose,promoted,phase=-1){
  const raw={img,src},rank=hero?.armor;
  if(!rank||!img||!src||!sockets[pose]||id<0||id>=6||
     typeof document==='undefined'||img.complete===false||
     (!img.naturalWidth&&!img.width))return raw;
  const [x,y,w,h]=src,job=hero.job;
  const step=phase>=0?Math.floor(phase*4)%4:-1;
  const moving=step>=0&&(pose==='front'||pose==='back'||pose==='side');
  const key=[id,rank,job,+!!promoted,pose,step,x,y,w,h].join(':');
  if(cache.has(key)){
   const existing=cache.get(key);cache.delete(key);cache.set(key,existing);
   return existing
  }
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext?.('2d',{willReadFrequently:true});
  if(!ctx?.getImageData||!ctx.putImageData||!ctx.drawImage)return raw;
  ctx.drawImage(img,x,y,w,h,0,0,w,h);
  const d=ctx.getImageData(0,0,w,h),colors=palette(id,rank);
  const side=pose==='side',points=side&&moving?sockets.run:sockets[pose];
  // Cloaks trail to the left in the walk cycle, shifting the torso to
  // the right in its cropped cell. Keep the fittings over both sleeves.
  const shift=moving&&!side?[9,4,6,5][step]:0;
  const cx=points[id*2]+(side&&step===1?-4:0)+shift;
  const cy=points[id*2+1]-(moving&&!side?[4,6,5,4][step]:0);
  rework(d.data,w,h,id,pose,promoted,cy,colors,moving);
  ctx.putImageData(d,0,0);
  const dual=pose==='front'||pose==='back'||pose==='cheer0';
  const size=h/100*(pose==='guard'?.56:dual?.70:pose==='wind'?.72:pose==='down'?.66:.88);
  if(ctx.save&&ctx.lineTo&&ctx.fill&&!(pose==='back'&&id===5)){
   clasp(ctx,cx*w/100,cy*h/100,size,cx>62,rank,colors,id,job,promoted);
   if(dual)clasp(ctx,(100-cx+shift*1.65)*w/100,cy*h/100,size,true,rank,colors,id,job,promoted)
  }
  const out={img:canvas,src:[0,0,w,h]};
  if(cache.size>=72)cache.delete(cache.keys().next().value);
  cache.set(key,out);
  return out
 }
 return {dress,accent,palette}
})();

