// The grip is at (0,0); units are hundredths of a standing hero.
// Each material has a steel ramp, a stone, a right blade profile (tip to
// shoulder), and a quillon. The same forge's designs repeat in the head of
// a staff, both limbs of a bow and the sound board of a harp.
const drawGear=(()=>{
 'use strict';
 const ink='#131127',gold='#ffbf48',light='#fff5ad',bronze='#9a4028',white='#fffffa';
 const patterns=[
 // Hearth
 ['#384464','#92b3cf','#dfffff','#f54042',
  [0,-53,4,-45,4,-22,3,-20,5,-16,4,-11],
  [0,0,10,-4,9,1,5,3,0,3]],
 // Saltglass · barbed and swept back like a wave
 ['#18508a','#22d5ca','#c5fff9','#ffd34d',
  [0,-56,5,-47,3,-43,4,-33,8,-30,4,-29,4,-19,7,-17,5,-11],
  [0,0,8,-6,14,-5,9,-3,7,1,12,0,7,4,0,3]],
 // Hoarfrost
 ['#2944a2','#7fc6ff','#ffffff','#54fbff',
  [0,-60,4,-47,2,-43,6,-46,4,-35,7,-39,4,-22,8,-25,5,-11],
  [0,0,7,-11,7,-5,14,-9,10,0,6,3,0,2]],
 // Jade · laurel leaves
 ['#0e5652','#4ad378','#dbffb9','#b4ff53',
  [0,-58,5,-52,7,-42,6,-34,3,-22,6,-18,4,-11],
  [0,0,4,-6,10,-8,15,-7,12,-2,6,1,11,2,8,4,0,3]],
 // Daybreak
 ['#a45221','#ffab31','#fffbb4','#fffac4',
  [0,-61,4,-54,4,-39,6,-36,4,-33,4,-24,8,-20,6,-11],
  [0,0,7,-8,6,-3,15,-5,11,0,16,2,7,3,0,2]],
 // Volcanic · tongues of obsidian
 ['#681835','#ee3730','#ff9d3d','#ffe46b',
  [0,-64,5,-51,3,-45,8,-49,6,-39,3,-32,8,-36,7,-28,4,-21,8,-24,6,-11],
  [0,0,6,-10,6,-5,12,-9,10,-4,16,-6,12,1,7,3,0,2]],
 // Regal
 ['#522d9a','#b062ff','#ffe4ff','#ff397d',
  [0,-62,6,-51,3,-47,4,-43,4,-24,8,-21,6,-17,8,-14,6,-11],
  [0,0,6,-9,9,-3,15,-9,13,1,6,4,0,3]],
 // Astral
 ['#1a3587','#3679df','#c2fbff','#58fcff',
  [0,-66,4,-54,8,-51,4,-48,3,-29,6,-25,4,-22,7,-18,6,-11],
  [0,0,6,-11,8,-4,17,-4,11,0,13,5,6,2,0,3]],
 // Abyssal
 ['#27103f','#7d44b2','#ff9ee8','#fe3592',
  [0,-68,6,-54,4,-49,7,-52,5,-38,3,-35,9,-41,7,-29,4,-25,9,-29,7,-11],
  [0,0,7,-8,11,-4,16,-12,15,-2,10,3,6,1,2,4]],
 // Wisp
 ['#552d9e','#b690ff','#fff4ff','#6ffff6',
  [0,-52,4,-43,1,-39,4,-35,3,-21,6,-17,4,-11],
  [0,0,3,-6,9,-7,6,-2,12,-4,7,3,0,2]]
 ];
 // A personal heirloom keeps its motif even if its bearer changes jobs.
 const relics=[
 // Rowan · The Long Way Home, courier wings and a scarlet seal
 ['#96214a','#ff5649','#ffe08a','#ff2358',
  [0,-70,6,-58,5,-51,8,-54,6,-39,4,-35,8,-38,5,-26,8,-22,7,-11],
  [0,0,6,-6,18,-13,15,-6,11,-4,16,-5,12,1,8,1,11,4,4,4,0,2]],
 // Sable · Faultsong, flaring bell and a fractured seam
 ['#193d6f','#1fc2c7','#d2feff','#61ffff',
  [0,-70,7,-57,4,-42,8,-46,6,-25,10,-22,7,-19,9,-11],
  [0,0,7,-8,13,-8,14,-3,18,1,8,4,4,2,0,3]],
 // Kit · Wildwind Key, notched teeth and winding gears
 ['#91451d','#ffbd39','#ffffc1','#52f6a0',
  [0,-68,6,-59,10,-59,10,-53,6,-53,6,-49,9,-49,9,-44,5,-44,5,-26,9,-22,6,-11],
  [0,0,5,-8,10,-8,10,-5,14,-5,14,-8,18,-8,18,0,11,0,11,3,0,3]],
 // Miren · Blue Recess, breaking tides
 ['#22388a','#3487ff','#a9ffff','#f0f9ff',
  [0,-70,7,-57,6,-51,3,-47,8,-49,8,-40,3,-32,9,-35,7,-25,4,-22,8,-17,6,-11],
  [0,0,6,-8,13,-12,18,-10,12,-8,9,-3,16,-5,13,1,8,4,0,2]],
 // Oren · Thirteenth Spoon, forged silver warmed by embers
 ['#732642','#f78932','#fff1ac','#ff671e',
  [0,-68,5,-66,9,-58,9,-50,6,-44,4,-42,4,-24,8,-20,5,-11],
  [0,0,6,-7,10,-5,13,-9,17,-7,17,-1,12,3,5,3,0,2]],
 // Vesper · Unwritten Star, a compass rose of violet light
 ['#45288d','#b460ff','#ffe3ff','#eb7dff',
  [0,-70,4,-59,10,-56,4,-53,4,-38,7,-35,4,-32,4,-25,9,-20,6,-11],
  [0,0,7,-12,9,-5,19,-5,12,0,15,5,7,2,0,4]]
 ];
 const pattern=(rank,id)=>rank===-1?relics[id]||relics[0]:patterns[rank===-2?9:rank]||patterns[0];
 function draw(g,job,rank,id=0,time=0,still=false){
  const relic=rank===-1,wisp=rank===-2,rich=relic||rank>=4,magic=relic||wisp||rank>=7;
  const [shade,metal,shine,gem,profile,guard]=pattern(rank,id);
  const t=still?0:time*3+id*1.21;
  const pulse=still?.65:.5+.5*Math.sin(t);
  const trim=relic||rank===0?gold:metal,edge=relic||rank===0?light:shine,base=relic||rank===0?bronze:shade;
  g.save();g.lineJoin='bevel';g.lineCap='round';
  function path(p){
   g.beginPath();g.moveTo(p[0],p[1]);
   for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
  }
  function face(color,p,outline=0){
   path(p);g.closePath();
   if(outline){g.strokeStyle=ink;g.lineWidth=outline*2;g.stroke()}
   g.fillStyle=color;g.fill()
  }
  function line(color,w,p){path(p);g.strokeStyle=color;g.lineWidth=w;g.stroke()}
  function box(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function gemcut(x,y,r,c=gem){
   g.save();g.translate(x,y);g.scale(r,r);
   face(ink,[0,-1.23,1,0,0,1.23,-1,0]);
   face(c,[0,-.95,.78,0,0,.95,-.78,0]);
   face('#2b075c87',[.78,0,0,.95,-.78,0,0,.19]);
   face(white,[0,-.95,.22,-.56,-.51,-.05,-.78,-.06]);g.restore()
  }
  function star(x,y,r,c=white){
   g.save();g.translate(x,y);g.scale(r,r);
   face(c,[0,-1,.2,-.2,.84,0,.2,.2,0,1,-.2,.2,-.84,0,-.2,-.2]);g.restore()
  }
  function halo(x,y,r){
   if(!magic||!g.createRadialGradient)return;
   const glow=g.createRadialGradient(x,y,0,x,y,r);
   glow.addColorStop(0,gem+'95');glow.addColorStop(.52,metal+'54');glow.addColorStop(1,metal+'00');
   g.fillStyle=glow;g.fillRect(x-r,y-r,r*2,r*2)
  }
  function glint(x,y){
   if(magic){
    star(x,y,3.6+2*pulse,gem+'88');
    star(x,y,2+2.6*pulse);
    star(x+5,y+5,2.5-1.5*pulse)
   }else star(x,y,2.3)
  }
  function shaft(end,top){
   box(ink,-2.7,top,5.4,end-top);box('#703042',-1.35,top,2.7,end-top);
   box(bronze,.15,top,1.3,end-top);
   for(const y of [-6,4,end-4]){
    box(ink,-3,y-1,6,4);box(gold,-2,y,4,2);box(light,0,y,2,1)
   }
  }
  // Forged fin. Keep one dark bevel along the underside.
  function fin(x,y,sx,sy,angle=0){
   g.save();g.translate(x,y);g.rotate(angle);g.scale(sx,sy);
   face(base,guard,1.35);
   g.translate(0,-.7);g.scale(.98,.82);face(trim,guard);
   line(edge,1.35,guard.slice(0,6));
   if(rich)face(shade,[2,1,7,-3,9,-2,7,0]);
   if(relic)star(8,-2,2.5,shine);
   g.restore()
  }
  function wings(y,sz,a=0){
   // Leave the hero's face visible behind the close side of a sword.
   fin(0,y,sz,sz,a);fin(0,y,-sz*(job<2?.68:1),sz,-a)
  }
  function seal(x,y,r){
   if(!relic){gemcut(x,y,r);return}
   g.save();g.translate(x,y);g.scale(r/6,r/6);
   if(id===0){
    face(white,[-7,-4,7,-4,7,4,-7,4],1.2);
    line(shade,1.3,[-7,-4,0,1,7,-4]);gemcut(0,0,3.9)
   }else if(id===1){
    face(gold,[-7,3,-5,0,-4,-5,0,-7,4,-5,5,0,7,3],1.3);
    box(light,-3,-4,2,5);gemcut(0,3,3.8)
   }else if(id===2){
    face(gold,[-7,0,-7,-4,-4,-4,-4,-7,4,-7,4,-4,7,-4,7,4,4,4,4,7,-4,7,-4,4,-7,4],1.2);
    gemcut(0,0,5)
   }else if(id===3){
    face(shine,[0,-8,5,0,4,4,0,6,-4,4,-5,0],1.4);
    face(metal,[3,-2,5,0,4,4,0,6,-4,4,1,2]);star(-1,-1,3)
   }else if(id===4){
    face('#fffcb2',[-6,1,-5,-5,-2,-1,1,-8,6,0,5,4,0,6,-4,5],1.3);
    face(gem,[-3,2,1,-2,3,2,1,5,-2,4])
   }else{
    gemcut(0,0,7);star(0,0,7);box(shine,-6,-5,2,2);box(shine,4,3,2,2)
   }
   g.restore()
  }
  function blade(){
   // Both blade types use their exact profile for the edge highlights. Bend
   // each point, including the engraving, into the sabre's sweep.
   const sabre=job===1,tip=profile[1],length=-tip-11;
   const bend=(p,k=1)=>{
    const a=[];
    for(let i=0;i<p.length;i+=2){
     const y=p[i+1],d=(-y-11)/length;
     a.push(sabre?p[i]*k*.78+19*d*d:p[i]*k,sabre?y*.94:y)
    }
    return a
   };
   const opposite=[];
   for(let i=profile.length-2;i>0;i-=2)opposite.push(-profile[i],profile[i+1]);
   const ridge=[0,-11,...opposite];
   if(magic){
    const edge=bend([...profile,...ridge,0,tip]);
    line(metal+'1a',10+pulse,edge);
    line(metal+'30',6.5+pulse,edge);
    line(gem+'75',4.5,edge)
   }
   face(shade,bend([...profile,...ridge]),1.5);
   face(shine,bend([...profile,0,-11]));
   face(metal,bend([...profile,...ridge],.73));
   face(shade,bend([0,tip+7,0,-13,...opposite],.53));
   if(relic||rank>=4){
    const seam=id===1&&relic?[0,tip+8,-1,-47,2,-43,-1,-36,1,-32,0,-19]:
     [0,tip+10,0,-21];
    line(shade,3.6,bend(seam));line(relic?white:gem,1.6,bend(seam));
    const [x,y]=bend([0,-24]);gemcut(x,y,3.6,relic?gem:light)
   }
   shaft(12,-11);gemcut(0,10,3.5,relic?gem:metal);
   if(sabre){
    const loop=[6,-10,11,-4,10,4,6,8,1,8];
    line(ink,6,loop);line(gold,3,loop);line(light,1,[9,-6,11,-4,10,4])
   }
   wings(-11,sabre?.89:1,sabre?-.13:0);seal(0,-11,rich?6:4.7);
   const [gx,gy]=bend([profile[2]*.82,tip+11]);glint(gx,gy);
   if(magic)star(sabre?12:-7,-34+2*pulse,1.6+1.4*pulse)
  }
  function staff(){
   const hook=job===2;
   shaft(26,-43);box(metal,-1.4,-39,2.8,26);box(shine,.3,-37,1.1,24);
   box(metal,-1.4,8,2.8,13);box(shine,.3,9,1.1,11);
   for(const y of [-36,-31,-13,11]){
    box(ink,-3.4,y,6.8,4);box(gold,-2.4,y+.8,4.8,2.4);box(light,0,y+.8,2,1.2)
   }
   if(rich)gemcut(0,24,4.5);
   if(hook){
    const curl=[0,-39,-6,-44,-10,-52,-9,-59,-3,-65,6,-66,12,-62,14,-56,12,-51,9,-50];
    halo(2,-53,21);
    if(relic){
     fin(-1,-63,.67,.61,-.12);
     line(gold,1.6,[11,-59,18,-48]);gemcut(18,-47,3)
    }
    line(ink,8,curl);line(metal,5.4,curl);line(shine,2.1,curl.slice(2,14));
    line(gold,1.8,[2,-65,2,-53]);gemcut(2,-54,6);
    wings(-40,.86,.18);seal(0,-40,5.4);glint(-4,-64)
   }else{
    if(magic){
     halo(0,-56,19);
     const orbit=[-12,-56,0,-72,12,-56,0,-40,-12,-56];
     line(shade,3.8,orbit);line(shine,1.6,orbit)
    }
    wings(-43,1.08,-.33);
    const y=-56+(magic?pulse-1:0);
    gemcut(0,y,rich?10:8,rich?metal:gem);
    if(rich)star(0,y,6);
    seal(0,-40,rich?5.6:3.8);glint(3,-62)
   }
  }
  function bow(){
   const wing=rich?1:.88;
   line('#110e35aa',2.3,[-20,-36,-20,36]);line('#fff7dbb0',.95,[-20,-36,-20,36]);
   g.save();
   for(let i=0;i<2;i++){
    g.scale(1,-1);
    const limb=[0,-1,2,-10,0,-16,-5,-22,-15,-27,-20,-36,-20,-38];
    halo(-12,-25,15);
    line(ink,7,limb);line(metal,4.5,limb);line(shine,1.6,limb);
    fin(1,-10,wing,wing,-.7);seal(1,-12,4.7);
    if(rich){
     face(gold,[-21,-37,-14,-35,-10,-30,-19,-29],1);
     line(light,1.3,[-21,-37,-14,-35]);gemcut(-15,-31,3.3)
    }
   }
   g.restore();shaft(7,-6);glint(-14,-31)
  }
  function harp(){
   const neck=[-2,2,-3,-9,-6,-25,-5,-35,-2,-38,3,-38,14,-33,22,-33,26,-38];
   const frame=[24,-35,19,-19,13,-11,4,-3,-2,2];
   halo(13,-31,18);
   for(let x=-2;x<=15;x+=4){
    const y=-2-(x+2)*.82;
    line(ink,2.6,[x,-35,x,y]);line(x===2?gem:light,1.4,[x,-35,x,y])
   }
   line(ink,8,neck);line(base,5.5,neck);line(trim,3.5,neck);line(edge,1.5,neck.slice(4));
   line(ink,11,frame);line(shade,8,frame);line(metal,5,frame);
   line(shine,2,[22,-32,17,-19,11,-11,1,-2]);
   fin(1,-2,1,1,.21);fin(9,-34,.81,.81,-.14);
   seal(22,-32,6.4);gemcut(-3,-35,5.2);
   box(ink,-4,-3,8,6);box(gold,-3,-2,6,4);glint(-3,-38)
  }
  if(job<2)blade();
  else if(job<4)staff();
  else if(job===4)bow();
  else harp();
  if(relic){
   g.save();g.globalAlpha*=.65+.35*pulse;
   const y=job===4?15:-15,x=job===5?13:job===4?7:-6;
   star(x,y,5.2-2*pulse,gem);star(x,y,3.7-1.6*pulse);
   g.restore()
  }
  g.restore()
 }
 draw.color=(rank,id=0)=>pattern(rank,id)[3];
 return draw
})();
