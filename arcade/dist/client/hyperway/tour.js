'use strict';
const Way=(()=>{
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t;
 const seed=n=>()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
 const models=[
  {name:"Rosso V12",type:"All-rounder",mph:163,accel:12.7,grip:1.03,color:"#ff556a",bars:[8,8,8],desc:"Quick off the line. Steady in the bends."},
  {name:"Kite RS",type:"Corner specialist",mph:159,accel:14.9,grip:1.2,color:"#62edff",bars:[6,10,10],desc:"Light steering and tenacious grip on ice."},
  {name:"Brass GT",type:"Speed king",mph:171,accel:11.6,grip:.91,color:"#ffcb42",bars:[10,7,6],desc:"A heavy V8 with a huge top end."}
 ]
 const rivals=['Vega','Juno','Sol','Lark','Ace','Echo','Nova','You']
 const points=[12,9,7,5,4,3,2,1]
 // Each road has its own curvature plan, hill frequencies, sector names and surface.
 const rows=[
 ['Sunset Key',0,4.2,'Golden hour','Palm Beach|Marina Mile|West Pier','5565475567365643756465',.45,'palm palm lamp palm','e67585 526178 ffe5a6 ff5561',1,'coast','Ride the seafront past the palms. Watch for cyan boost strips.'],
 ['Sunwheel Downs',12,4.8,'Midday','Seed Market|Turbine Fields|Mill Hollow','5543755674357462856637445',.83,'sunflower windmill pine sunflower','90bd48 656776 fff4d6 f26f4d',1,'hills','Crest the green hills and cut through the wind farms.'],
 ['Red Rock Dash',2,5.2,'High noon','Sunstroke|Needle Pass|Dry Wells','55746635428557562375842655',.87,'cactus rock mesa cactus','ec9856 705d61 fff0bb ff7934',.965,'dust','Desert straights give way to tight mesa switchbacks.'],
 ['Petal Express',3,4.9,'Spring dawn','Lantern Road|Blossom Bend|Shrine Gate','5467237573456835357265473645',.68,'sakura bamboo lamp sakura','c385a4 554f6a fff5da f5578a',1,'petal','Follow a river of petals under the cherry trees.'],
 ['High Divide',1,5.6,'Daylight','Timberline|Cloudbreak|Summit Pass','55627437352583727624372836545',1.28,'pine rock pine snowpine','588b6b 4d596a ffedcd fd6057',.98,'alpine','Climb through the pines. Ease off before the high passes.'],
 ['Aurora Iceway',6,5.1,'Black ice','Blue Glacier|Mirror Strait|North Station','5546755376445756463756428655',.46,'snowpine rock crystal snowpine','9ccccf 647ea0 ddffff 43d4fb',.68,'snow','Cold tires take longer to bite. Start steering early on the ice.'],
 ['Neon Narrows',4,5.5,'Midnight rain','After Hours|Electric Row|Pulse Tower','555682573264558362574657284655',.41,'building lamp building lamp','352753 302747 7ff9ff ff349e',.9,'rain','Wet asphalt, electric pink towers and fast expressway traffic.'],
 ['Signal 51',5,5.8,'Meteor shower','Radio Peak|The Array|Visitor Center','555376524657725583546282755345',.64,'cactus alien lamp mesa','42345d 363651 c5fcf6 aaff66',1,'alien','Chase the meteor shower. A flying saucer is following the race.'],
 ['Prism Fault',7,5.7,'Glowstone','Blue Fault|Geode Gorge|Amethyst Gate','5542738275624673536825457372855',.94,'crystal rock crystal crystal','604790 3f3766 dbfbff d546ff',.95,'gem','Take the bends between towers of glowing quartz.'],
 ['Lantern Wilds',9,5.4,'Firefly season','Moss Garden|Spore Hollow|Ghost Orchard','5562374627835567327372816542755',.88,'shroom bamboo shroom crystal','164652 26334f 6cffe4 ab65ff',.99,'wild','Catch the light trails beyond a forest of giant mushrooms.'],
 ['Deep Current',8,6.0,'Ocean floor','Pearl Shelf|Whale Song|Blue Trench','55478273572663558352646372945365',.77,'coral crystal coral rock','148799 215273 ddfdfc 4ebeff',.915,'sea','Dive beneath the waves on a glass causeway.'],
 ['Ember Ridge',10,5.9,'Eruption','Cinder Flats|Magma Fall|Caldera','557253861736457246823758384572635',1.05,'rock lava lava mesa','692d36 453743 ffb755 ff4e19',.945,'fire','Dodge traffic as the volcano rains sparks over the ridge.'],
 ['Sky Harbor',11,6.3,'Liftoff','The Acropolis|Launch Bay|Escape Ramp','55487256537428353657268436455725355',1.24,'ruin ruin lamp rocket','eed9bc 606384 fffde1 ffb34d',1,'sky','Race through floating ruins to the launch pads at the edge of the sky.'],
 ['Event Horizon',14,7.0,'Deep space','Orbital Road|Saturn Run|Last Light','5558273564738295264357524836718275655',.98,'crystal rocket rock lamp','201639 292342 f3edff f956b7',.98,'orbit','Fly past the rings and cross the last line at the heart of a galaxy.']
 ]
 const roads=rows.map(([name,art,km,sky,zones,plan,hills,props,colors,grip,fx,info],i)=>{
  const [ground,road,line,edge]=colors.split(' ').map(h=>'#'+h)
  return {i,name,art,length:Math.round(km*1000),sky,zones:zones.split('|'),plan,hills,props:props.split(' '),ground,road,line,edge,grip,fx,info,night:i>=5&&i!==12}
 })
 const step=3,half=6.65;
 function build(course){
  const c=roads[course],r=seed(963+201*course),L=c.length,seg=[],pads=[],arches=[],signs=[]
  const zone=[0,Math.round(L*.34/step)*step,Math.round(L*.68/step)*step,L];
  const events=[...zone.slice(1,3),L]
  const bends=c.plan.length
  const rates=[0,0,0].map((_,i)=>[720,425,272][i]*(.84+.33*r())),phases=rates.map(()=>r()*6)
  function shape(m){
   const pos=clamp(m/L*bends,0,bends-.0001),f=pos%1,b=(+c.plan[Math.floor(pos)]-5)/4
   const ease=Math.sin(1.570796*clamp(Math.min(f,1-f)*3.9,0,1))
   return b*ease*ease
  }
  let angle=0
  for(let j=0;j<=Math.ceil((L+1050)/step);j++){
   const d=j*step,bend=shape(d)
   const h=c.hills*(Math.sin(d*6.283/rates[0]+phases[0])*7.5+Math.sin(d*6.283/rates[1]+phases[1])*3.8+Math.sin(d*6.283/rates[2]+phases[2])*1.35)
   angle+=bend*.00445*step
   const s={d,bend,h,angle,things:[]}
   seg.push(s)
   if(j>0)seg[j-1].slope=(h-seg[j-1].h)/step
   for(let side of [-1,1]){
    const skyport=course===12&&d>L*.51
    if((j+(side>0?5:0))%9===0&&r()>.08){
      let prop=c.props[Math.floor(r()*c.props.length)]
      if(course===0&&side<0&&r()<.77)continue
      if(course===1&&d<L*.32&&prop==='windmill')prop='sunflower'
      if(course===4&&d>L*.6&&prop==='pine')prop='snowpine'
      if(course===12)prop=skyport?(r()<.52?'rocket':'lamp'):'ruin'
      if(course===13&&d>L*.51&&prop==='rocket')prop='crystal'
      if(course===6&&j%2===0)prop='lamp'
      const far=['mesa','windmill','rocket','building'].includes(prop)
      const height=({palm:9,cactus:4,building:26,rocket:20,windmill:24,mesa:13,rock:2.6,lamp:7,sunflower:2.3,crystal:8,alien:3.7,ruin:10,coral:5})[prop]||7.2
      s.things.push({type:'prop',prop,x:side*(far?2.75+r()*1.5:1.52+r()*.92),k:Math.floor(r()*3),size:height*(.76+r()*.59)})
    }
    if((j+(side>0?2:0))%5===0 && Math.abs(bend)>.51 && side*bend<0)s.things.push({type:'turn',x:side*1.17,dir:-side})
   }
  }
  for(let i=0;i<bends;i++){
    const v=Number(c.plan[i])-5
    if(Math.abs(v)>=2) signs.push({d:L*i/bends,dir:Math.sign(v),force:Math.abs(v)})
  }
  function put(d,o){seg[Math.round(d/step)].things.push(o)}
  for(const [i,d] of events.entries()){put(d,{type:'gate',x:0,title:c.zones[i+1]||'FINISH',end:i===2})}
  for(let d=276;d<L-160;d+=305+Math.round(r()*180)){
   if(events.some(e=>Math.abs(e-d)<48))continue
   const x=[-.59,0,.59][Math.floor(r()*3)]
   const p={type:'pad',x,d:Math.round(d/step)*step,index:pads.length}
   put(d,p);pads.push(p)
  }
  for(let j=0;j<3;j++){
   const a=zone[j]+(zone[j+1]-zone[j])*.54
   put(a,{type:'sign',x:(j%2?1:-1)*1.55,label:c.zones[j],n:course+1})
  }
  return {c,seg,pads,signs,events,zone}
 }
 return {roads,models,rivals,points,step,half,build,seed,clamp,lerp}
})();
