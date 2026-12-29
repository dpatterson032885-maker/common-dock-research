// Optional, one-way rooms. Each row is a route in landing order.
// Columns are clear span, change of elevation (up is negative), width,
// and a feature. Bells beyond grilles must be struck through the bars.
window.Annex=(()=>{
'use strict';
const names=["The Bellfounder's Loft","The Hanged Orchard","Ghost Fleet","The Cinder Run","Hall of Lost Coins","The Unwritten Stair","Three Peaks","Prism Lock","The Inverted Well","Ashen Battlements","Crescent Vault","The Seraph's Trial"];
const wings=[
 [[46,-56,94],[38,-60,106],[44,-54,104],[40,0,256,'bell'],[32,-62,84,'fall'],[36,-52,94,'fall'],[42,-58,142]],
 [[184,108,108,'wind'],[36,-54,90],[210,128,106,'wind'],[42,-58,98,'fall'],[184,100,88,'wind'],[36,-44,148]],
 [[194,-10,132,'wake'],[42,-52,90],[194,-14,128,'wake'],[34,-44,106,'fall'],[204,4,148,'wake']],
 [[30,-52,96],[186,-10,120,'coals'],[52,38,76,'fall'],[40,42,136],[190,-20,182,'coals'],[50,-46,148]],
 [[64,-120,120,'crown'],[58,-120,106,'crown'],[54,112,100,'fall'],[70,-114,100,'crown'],[62,-122,120,'crown'],[56,-128,146,'crown']],
 [[50,-118,104,'fall'],[44,32,84,'fall'],[60,-126,116,'fall'],[60,44,82,'fall'],[72,-126,118],[50,-56,88,'fall'],[52,-124,156]],
 [[58,-122,110,'crown'],[56,122,270,'far'],[60,-132,114,'crown'],[42,132,100],[58,-134,138,'crown'],[48,-34,146]],
 [[42,-56,288,'far'],[52,-118,138,'crown'],[50,-46,276,'high'],[56,-118,140],[44,-50,278,'far']],
 [[200,116,96,'wind'],[78,-116,122,'crown'],[0,0,136,'spring'],[96,-216,134,'halo'],[54,-122,122,'crown'],[0,0,140,'spring'],[98,-224,160,'halo']],
 [[40,-60,136],[184,-18,126,'coals'],[64,-114,290,'high'],[38,84,100,'fall'],[194,-4,136,'coals'],[60,-122,152]],
 [[44,-86,94,'fall'],[50,-130,108,'crown'],[40,-64,94,'fall'],[196,0,132,'wake'],[40,64,94,'fall'],[202,130,98,'wind'],[38,86,144]],
 [[66,-118,276,'far'],[196,-18,124,'coals'],[56,-116,92,'fall'],[190,-22,276,'high'],[0,0,122,'spring'],[88,-222,144,'halo']]
];
function build(t){
 const a={name:names[t],plats:[],things:[],mobs:[],hazards:[]};
 let x=0,y=0;
 const add=(type,x,y,extra)=>a.things.push({type,x,y,...extra});
 a.start={x:64,y};
 a.plats.push({x,y,w:164,type:'floor'});x=164;
 add('torch',24,y);
 for(const [gap,dy,w,k] of wings[t]){
  const edge=x;
  x+=gap;y+=dy;
  a.plats.push({x,y,w,type:k==='fall'?'fall':k==='crown'||k==='wind'?'ledge':'floor'});
  if(k==='spring')add('spring',x+w-38,y);
  else if(['far','high','bell'].includes(k)){
   const gate=x+92;
   add('bell',gate+(k==='bell'?58:102),y-(k==='high'?94:0),{gate});
   add('torch',gate-42,y)
  }else if(k==='coals'||k==='wake'||k==='wind'){
   for(let j=1;j<=3;j++)add('gem',edge+Math.floor(gap*j/4),y-dy+(k==='wind'?Math.floor(dy*j/4)-56:-84));
   if(k==='coals')a.hazards.push({type:'blade',x:edge+84,y:y+30,w:34})
  }else if(k==='halo'||k==='crown'){
   for(let j=1;j<4;j++)add('gem',edge+Math.floor(gap*j/4),y-dy+Math.floor(dy*j/4)-20)
  }else if(gap)add('gem',x+16,y-16);
  x+=w
 }
 const low=Math.max(...a.plats.map(o=>o.y));
 const offset=206-Math.min(...a.plats.map(o=>o.y));
 a.width=x+104;a.height=offset+low+62;
 a.plats.push({x,y,w:104,type:'floor'});
 a.exit={x:x+30,y};add('prize',a.exit.x,y);
 for(const o of [a.start,a.exit,...a.plats,...a.things,...a.hazards])o.y+=offset;
 return a
}
return Object.freeze({names,build})
})();

