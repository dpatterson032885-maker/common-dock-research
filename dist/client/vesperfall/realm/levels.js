/** Vesperfall • The roads of the twelve marches
 * A score is read left to right. Letters are encounters, not interchangeable
 * tiles: bridges, sunken naves, hanging bells, watches, vertical returns ...
 * Dressing and patrols use the road number as seed. All coordinates are
 * logical pixels at the foot of an actor or along the top edge of a platform.
 */
(()=>{
'use strict';
const roads=[
[
'ABAHQB The Last Procession',
'BAQIDWK The Fallow Bells',
'HSAQBAM Danse of the Crows',
'BIAQGDA The Gate of Yew',
'AMWBEQR Chapel of Rain',
'IQBSODAG Penance Walk',
'GKBAQCSH Saints in Wax',
'SEHQRBIM The Tilted Steeple',
'ANOWQIDC The Carver’s Due',
'GCHAQSEKR Lantern Yard',
'BQMGIOADK The Long Tomb',
'HEAKRQGWS The Ivory Choir',
'SKIBQADCG Vigil of the Unburied',
'IGEQSWAKDG The Nine Knells'
],[
'BHQSIWD Greenwake',
'IOGCQDM The Briar Oath',
'SQLHBGA The Ropewrights',
'AEQWRNMK Caterpillar Road',
'GMLAQHGB The Honey Tax',
'IKSQDLCH Gallows Orchard',
'HBCGIWDQ A Feast of Owls',
'SLBQENRG The Nest of Vines',
'EMGHRQICD The Mosshouse',
'KQONGWLSA At the Thresher’s Door',
'HSALQGSNE Root and Talon',
'IGFQBHDCL The Millrace',
'LBEGQRSYK Elderbark',
'OWKIQCLDY Thorn Pavilion'
],[
'WSBQDHA Shipbreaker Row',
'HGQSILDA Wharf of Sighs',
'CQLHJBUS The Pilots’ Guild',
'WALQFMOG Customs of the Drowned',
'GLIQDCSH Mouth of the Sluice',
'UQNSLJKB The Brine Vaults',
'SCIQWDNG Watch of the Eels',
'LALHQGLBS Salt Cart Alley',
'DQMSIKLJG The Chained Current',
'KSWBQCGIL The Oarless Fleet',
'YLNQEHSRK Masts Like Spears',
'LJHGQUCLS The Sunken Quarters',
'BSYIDQLFK A Tide of Knives',
'GLQKSEWRNC Last Ferry'
],[
'MWBQJGUS The Crucible Steps',
'AGIMQFKD Cindermouth',
'FQKNLBGA Blacksmith Row',
'IPWQGODH Hammerfall',
'GCLKQFMP Cooling Baths',
'CEQRFSPG The Failed Casting',
'JWPKBQULG Chimney Saints',
'MISGQDFPC Tithe of Steel',
'FKGJNMQUY The Chain Gang',
'YOPLCQMSW The Hissing Vault',
'LPKFQGICD Wounds in the Earth',
'CEGSFRQNM Hephaestion',
'NFMQUPGJK Anvil of Mercy',
'PIWLQKDCGY Furnace Crown'
],[
'KIGWQDNS The Brass Petition',
'MEQCRFGO Chamber of Measures',
'OLPGIQDM The Empty Purse',
'GWMYHQSB Locks and Lenders',
'PIGSLQHDK Coin of the Realm',
'NQBMEYORK The Mithril Choir',
'WLQJFPUGK Gallows of Gold',
'YCNPIQDAF The Appraiser’s Fee',
'IGEDKQGRS Jewelled Skeletons',
'SQWKCYGMP Broken Scales',
'VNLHEQRFG The Mint at Midnight',
'GKLJQSFUP The Eagle Standard',
'FOQGYMBCV The Ransom Stair',
'YEQRWCLPVG A Thousand Keys'
],[
'AWQICGDS Script of Birds',
'GQECPRBS The Burning Index',
'HLJUVQYG A Margin of Ash',
'IQSDNWHS Scriptorium',
'YEMRQLGPB The Black Bindery',
'CQLVHKMSY Hall of Errata',
'JWGQIUDNV The High Lectern',
'GOVHQCEKR Chain of Custody',
'BVJQLUKGI A Letter Undelivered',
'FHNCQMWYG The Forbidden Racks',
'VYQIOVDRS A Word for Winter',
'ILNGQCKYD The Wind Catalogue',
'GUQVFJEPR The Lost Language',
'YWSKQECRGL Ink of Kings'
],[
'SIWQOBDG Steps of Rime',
'LNJHQUAK Snowblind Cloister',
'EGQRBLTP The Cairn Road',
'IWMSQNDC The Crown Glacier',
'GTSYQBLNV Glass Avalanche',
'CLQJTUKFS The Sledmaker’s Lament',
'VIEQWRGDK Heaven’s Ladder',
'KGTNQCVLM The Frozen Falcon',
'DCIQSPYJT Stones of Thunder',
'TCQVEWMRY Watchfires',
'GOYLNKQBT Long Night Pass',
'BQIEGCDRT Summit of Fangs',
'MTCLQSGVN The White Crossing',
'WYNJGQUVPK Silverspine'
],[
'WBQISGDL Glasswalker',
'NYCKQVSO Prism of Saint Alban',
'OVLTJQCPU The Second Window',
'GMEWQRYCS The Cut of Light',
'ICQTFSNVD Tourmaline Veins',
'QGJVVNUHP The Lapidary',
'YLWPGQTFO Bastion of Quartz',
'BVNIEQDRG The Curved Gallery',
'GQLNCYVSP Seven Facets',
'CWHFQMTYK The Painted Wind',
'VJPSQNUGL The Alabaster Dial',
'FQTLEGRVC Amethyst March',
'SVYITQDGP White Fire',
'YQVPCTGWNK Glass Cathedral'
],[
'DWQNSLGI Pilgrim’s Descent',
'CJSUHQTOR The Breath Below',
'TGVCQXLF Rift of Stars',
'SUQYJWKPH The Oldest Well',
'REQVNGBXF A Sky of Stone',
'XNSLPQCVY Choir of Moths',
'JXKQGWLUC The Long Echo',
'YCDXQSHIG Labyrinth of Teeth',
'VQLERTXPN Petrified Grove',
'WCQNIYGDL Fields of Pitch',
'FXTSLGQPV Swallow the Sun',
'GXYQTJEUR Wings Unfurled',
'NXQINCDGF The Ferryman’s Eye',
'XKGSLQWYTC Depths of Erebus'
],[
'FIMWQDPY The Siege Road',
'GSXFTQLCV Red Banner Ward',
'KMQNEVRGP The Black Regiment',
'PJWYQTXUN The Archer’s Bargain',
'VCKGQMLFX Cinder Barracks',
'KFOQYSKVP The Armoury',
'YNSLPQCWG The Siege Engine',
'MGXIQLVDF Murder Holes',
'QPKJYXUCF Emberheart',
'TVQMGWSNP March of Bronze',
'KCQFFTGYV The Broken Standard',
'FLXKQEPGR The Empty Throne',
'YMPXVGQCK Riders of Smoke',
'GPKQFVRXWY A Crown of Ash'
],[
'SLCWQIGDB Moonrise',
'YLJQVTXUS The Winding Way',
'GVTQPOXSL Beast of the Tides',
'LWCLYQBNE The Pale Meridian',
'IEXNGQTRD Stair of the Winds',
'XHTJQVCUY Silence of the Stars',
'CWGYQFELR The Lesser Light',
'VYSLMQXTK The Silver Host',
'EQXRJVUGT Garden of Night',
'TGPVCQSWY Arc of the Moon',
'LQCNLXYIP A Bridge of Feathers',
'GXJTVQUMK Siege of the Sky',
'XSYILQGTD A Single Wingbeat',
'WGVJQSUXCY The Last Crescent'
],[
'IEQGHWRDY First Court',
'VLPJFXQUC Gilded Crossroads',
'YGJQNIPUD Threshold of Harps',
'CBSQTWXGK The Rain of Lilies',
'XEIQRLYPD Choir Invisible',
'GKJGOQSVU The Keeper of Doors',
'VFTQWYNXC A Garden Without Bees',
'NJQPYETUR Courts of Marble',
'TIKCHQXDG The Unbroken Ring',
'GYQFWLPXK Law of the Morning',
'ECNRTQJUS The Highest Spire',
'SVYXQGIFT The Last Trumpet',
'KJLGNXQUP Host of Dawn',
'IGWQETKXYR Morning Star'
]];

function name(t,n){const text=roads[t][n];return text.slice(text.indexOf(' ')+1)}
function build(t,n){
 const score=roads[t][n].split(' ')[0],walk={name:name(t,n),start:{x:64,y:0},plats:[],mobs:[],things:[],hazards:[]};
 let state=(t+1)*1215589+(n+7)*63251;
 const roll=count=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(count*state/4294967296)};
 let x=0,y=0,i=0;
 const gentle=t===0&&n<3,hard=t>=5,danger=t>=9;
 function p(dx,dy,w,type='floor'){
  walk.plats.push({x:x+dx,y:y+dy,w,type});
 }
 function led(dx,dy,w){p(dx,dy,w,'ledge')}
 function item(type,dx,dy=0,gate=null){
  const thing={type,x:x+dx,y:y+dy};
  if(gate!==null)thing.gate=x+gate;
  walk.things.push(thing);
 }
 function gems(dx,dy,count,step=22,rise=0){
  for(let j=0;j<count;j++) item('gem',dx+step*j,dy+rise*j)
 }
 function mob(kind,lo,hi,dy=0){
  walk.mobs.push({x:x+Math.round((lo+hi)*.5),y:y+dy,kind,lo:x+lo,hi:x+hi})
 }
 function trap(type,dx,dy,w){walk.hazards.push({x:x+dx,y:y+dy,w,type})}
 function next(width,height=0){x+=width;y+=height}
 function perch(dx,dy,w){led(dx,dy,w);item(roll(2)?'urn':'heart',dx+(w>>1),dy)}
 const strength=['walk','guard','shoot','charge','hop','guard','fly','shoot','charge','guard','fly','shoot'];
 const patrol=()=>gentle?(i===0?'walk':i===2?'hop':i>=4?'guard':'walk'):roll(3)?['walk','hop','charge','guard'][roll(t?4:2)]:strength[t];
 function ambush(lo,hi,y0=0){if((hard||roll(3)===0)&&!gentle)mob('fly',lo,hi,y0-74)}
 // No text prompts or moving obstacles on the approach. A single target,
 // a raised landing and a short line of coins teach the first three inputs.
 if(t===0&&n===0){
  p(0,0,408);item('torch',106);item('urn',172);mob('walk',268,342);
  led(374,-38,152);p(408,0,226);
  gems(414,-51,3,30);item('spirit',582);next(634);
 }else{
  p(0,0,276);item('torch',100);item('spirit',164);item('urn',234);next(276);
 }
 const count=1+Number(n>3||t>0)+Number(n>=10||t>=6);
 const sealPlaces=new Set(Array.from({length:count},(_,j)=>Math.floor((j+1)*score.length/(count+1))-1));
 const stops=score.length>=9?[2,4,6]:[1,score.length-3];
 for(i=0;i<score.length;i++){
  const code=score[i],v=roll(3);
  const ox=x,oy=y,groups=[walk.plats,walk.hazards,walk.things,walk.mobs];
  const starts=groups.map(g=>g.length);
  switch(code){
   case 'A': { // A defended road with a shortcut over the arch
    p(0,0,518);item('torch',28);item('urn',460);
    if(!(i===0&&gentle))mob(patrol(),88,200);
    if(v===1){
     led(208,-48,170);gems(246,-62,4,24);mob('walk',315,444);
     if(!gentle)trap('spikes',247,0,28)
    }else{
     led(102,-48,88);perch(216,-102,96);led(342,-52,112);
     gems(355,-65,3,30);mob(gentle?'walk':'guard',255,389)
    }
    next(518);break
   }
   case 'B': { // Broken causeway
    const step=gentle?18:24+v*8;
    p(0,0,106);p(130,-step,126);p(288,-step-16,112);p(430,0,114);
    gems(156,-step-15,3);item('torch',476);
    if(gentle&&i===score.length-1)mob('fly',220,420,-step-52);
    else if(gentle)mob('walk',310,382,-step-16);
    else if(v===1)mob('shoot',319,362,-step-16);
    else mob('fly',200,416,-step-68);
    next(544);break
   }
   case 'C': { // Two measures, a rest, two more
    p(0,0,92);item('torch',42);
    p(112,-16,68,'fall');p(208,-28,64,'fall');
    p(296,-16,114);p(434,-36,74,'fall');p(536,-12,64,'fall');p(626,0,102);
    gems(139,-32,2,96,-12);gems(464,-52,2,98,24);
    item('urn',360,-16);ambush(306,522,-30);next(728);break
   }
   case 'D': { // Descent
    p(0,0,122);
    if(!v){led(42,-54,72);item('urn',86,-54)}
    for(let k=1;k<=3;k++){
     p(16+136*k,52*k,110);
     if(k===2)mob(patrol(),308,378,104);
     else gems(45+136*k,52*k-14,2)
    }
    ambush(265,450,72);next(534,156);break
   }
   case 'E': { // The west stairs, climbed against the direction of travel
    p(0,0,392);item('torch',50);mob(patrol(),94,225);
    led(298,-52,104);led(170,-104,104);led(49,-156,104);
    led(178,-208,132);p(338,-208,160);
    gems(356,-66,3,-128,-52);item('urn',78,-156);
    mob(v?'walk':'guard',365,470,-208);
    next(498,-208);break
   }
   case 'F': { // A line of vents with a broken overhead bypass
    p(0,0,566);item('urn',26);item('torch',514);
    trap('jet',114,0,28);trap('jet',272,0,30);trap('jet',428,0,28);
    if(v!==1){led(155,-50,94);p(296,-88,88,v?'fall':'ledge');gems(312,-102,3)}
    if(hard)mob('fly',208,432,-103);
    next(566);break
   }
   case 'G': { // Warden's bell
    p(0,0,502);item('torch',20);
    const bell=v===1?128:266;
    if(v===1){led(280,-53,120);led(72,-107,180);item('urn',350,-53)}
    else{led(62,-50,116);led(200,-104,142);gems(99,-65,2)}
    item('bell',bell,v===1?-107:-104,423);mob(gentle?'walk':'guard',165,335);
    item('torch',464);next(502);break
   }
   case 'H': { // Forked transept. The high route is a little richer.
    p(0,0,120);led(114,-52,118);led(256,-90,124);led(416,-46,100);
    p(118,44,140);p(280,87,114);p(412,42,146);p(576,0,104);
    gems(277,-102,4,26);item('urn',488,-46);
    item('heart',332,87);mob(patrol(),439,534,42);
    if(v===1)mob('fly',280,448,-140);
    next(680);break
   }
   case 'I': { // Three terraces
    p(0,0,100);item('urn',57);
    for(let k=1;k<=3;k++){
     p(134*k-14,-52*k,114,k===2&&v===1?'ledge':'floor');
     if(k===3)mob(patrol(),410,480,-156);
     else gems(134*k+14,-52*k-14,2,24)
    }
    next(502,-156);break
   }
   case 'J': { // Catch basin allows spring retries and reverse traversal
    p(0,0,358);item('spring',130);item('torch',28);
    led(186,-124,138);p(346,-124,168);
    gems(144,-66,3,19,-39);item('urn',304,-124);
    if(t>2)mob(patrol(),382,490,-124);
    next(514,-124);break
   }
   case 'K': { // Muster yard
    p(0,0,640);item('torch',24);item('torch',612);
    mob(v?'guard':'walk',74,182);mob(v===1?'charge':'walk',382,560);
    led(204,-54,156);gems(230,-68,3,34);
    if(!gentle){led(369,-104,158);mob('shoot',410,492,-104)}
    item('heart',298);next(640);break
   }
   case 'L': { // Horizontal lifts park 60 px from the quays at mid-cycle
    p(0,0,102);p(162,-12,106,'lift');p(328,-36,122);
    p(510,-24,100,'lift');p(670,0,110);
    gems(372,-50,2);item('torch',728);
    if(v&&t>2)mob('walk',350,428,-36);
    next(780);break
   }
   case 'M': { // Buried thorns
    p(0,0,562);item('torch',30);trap('spikes',118,0,36);trap('spikes',380,0,42);
    led(172,-52,118);perch(294,-98,88);gems(220,-66,2);
    mob(v?'walk':'guard',210,324);
    next(562);break
   }
   case 'N': { // Pendulum gallery. Coins mark the low and high safe lanes.
    p(0,0,528);
    trap('blade',119,-16,28);trap('blade',270,-78,34);trap('blade',403,-18,30);
    gems(112,-76,2);gems(252,-14,2);gems(392,-80,2);
    if(v){led(450,-52,78);led(346,-108,92);perch(210,-148,116)}
    item('torch',484);next(528);break
   }
   case 'O': { // Organ pipes
    const heights=[0,-30,-74,-34,-53,0];
    for(let k=0;k<6;k++){
     const width=k===0||k===5?110:76;
     p(k===0?0:38+k*104,heights[k],width);
     if(k>0&&k<5)item('gem',76+k*104,heights[k]-16)
    }
    mob('fly',294,464,-128);item('urn',619);next(668);break
   }
   case 'P': { // Service shaft. Climb a narrow refuge between furnaces.
    p(0,0,570);trap('jet',156,0,22);trap('spikes',336,0,40);
    led(42,-54,90);led(162,-100,124);led(302,-126,104);led(435,-64,90);
    gems(176,-113,3,32);mob('shoot',322,390,-126);
    item('heart',270);next(570);break
   }
   case 'Q': { // Side chapels: look above, beneath, or behind the road.
    switch((n+5*t)%8){
     case 0:
      p(0,0,552);mob(patrol(),152,376);
      led(422,-50,102);led(286,-103,110);led(138,-148,128);led(28,-192,96);
      item('cache',76,-192);gems(312,-117,2);item('torch',474);break;
     case 1:
      p(0,0,108);led(122,0,118);led(264,0,132);p(432,0,120);
      led(112,52,96);led(192,104,102);led(286,152,122);p(404,200,142);
      item('cache',488,200);gems(164,36,3,26,27);mob('walk',295,372);break;
     case 2:
      p(0,0,552);mob(patrol(),278,436);item('spring',92);
      led(142,-126,102);led(258,-174,132);led(404,-228,142);
      gems(168,-141,2);item('cache',476,-228);break;
     case 3:
      p(0,0,552);mob(patrol(),76,214);
      led(42,-48,96);p(166,-98,88,'fall');p(284,-150,90,'fall');led(400,-196,136);
      item('cache',482,-196);gems(188,-112,2);item('torch',490);break;
     case 4:
      p(0,0,114);led(140,-42,110);led(272,-54,120);p(430,0,122);
      p(136,40,110);p(210,92,124);p(116,140,104);p(22,190,118);
      item('cache',68,190);gems(168,24,3,32,26);mob('fly',276,388,-104);break;
     case 5:
      p(0,0,552);mob(patrol(),88,246);
      led(436,-52,104);p(270,-72,100,'lift');led(92,-104,118);led(206,-158,100);
      item('cache',260,-158);item('urn',140,-104);break;
     case 6:
      p(0,0,552);mob('guard',252,396);item('spring',476);
      led(316,-126,100);led(180,-172,116);led(46,-220,108);
      item('cache',102,-220);item('torch',156);break;
     default:
      p(0,0,100);led(120,0,144);led(280,0,126);p(436,0,116);
      p(356,48,106);p(228,96,102);p(102,146,106);p(178,200,130);
      item('cache',234,200);gems(392,34,3,-36,20);mob('guard',146,238);break;
    }
    next(552);break
   }
   case 'R': { // A broken return stair. Climb back by doubling around.
    p(0,0,170);mob(patrol(),46,116);
    led(200,52,112);led(302,104,104);led(178,156,114);p(68,208,416);
    item('urn',118,208);item('heart',350,208);gems(228,142,2);
    next(484,208);break
   }
   case 'S': { // Aerial patrols between ruins
    p(0,0,164);led(192,-36,136);p(360,0,196);
    gems(238,-50,3);item('urn',442);
    mob('fly',128,282,v===1?-68:-83);
    if(!gentle)mob('fly',330,504,-86);
    next(556);break
   }
   case 'T': { // Gondola to the crumbling landing
    p(0,0,104);p(160,0,100,'lift');p(318,-4,82,'fall');p(426,-36,82,'fall');
    p(538,-4,126);gems(352,-18,2,106,-32);item('torch',622);
    next(664);break
   }
   case 'U': { // A chain hoist for the return trip
    p(0,0,134);led(162,40,152);p(156,124,416);
    item('spring',218,124);item('urn',528,124);mob(patrol(),346,478,124);
    gems(178,18,3,24);next(572,124);break
   }
   case 'V': { // A pair of opposing balconies
    p(0,0,602);led(36,-54,100);led(152,-102,142);led(322,-106,142);led(492,-48,94);
    mob('shoot',192,264,-102);mob('guard',262,432);
    gems(348,-121,4);item('heart',516,-48);
    if(danger)trap('spikes',144,0,34);
    next(602);break
   }
   case 'X': { // The shattered line. Two routes trade height for footing.
    p(0,0,120);led(137,-54,112);p(278,-82,72,'fall');led(390,-110,90);led(502,-54,90);
    p(138,52,130);p(334,52,92,'lift');p(486,52,104);p(620,0,108);
    gems(284,-94,3);item('heart',444,-110);mob('fly',206,396,-57);
    next(728);break
   }
   case 'Y': { // Sunken bell. The upper street remains a fast return.
    p(0,0,102);led(138,0,108);led(272,0,108);p(404,0,256);
    led(340,50,102);led(212,98,112);p(68,144,218);
    gems(410,36,3,-14,-27);
    mob('guard',282,362);item('bell',128,144,548);gems(254,86,2);item('torch',612);
    next(660);break
   }
   case 'W': { // Each march has its own architectural landmark.
    switch(t){
     case 0: // Side aisles and a torchlit reliquary under the nave
      p(0,0,126);led(140,-24,104);led(268,-24,88);led(382,-24,106);p(508,0,110);
      p(132,48,114);p(248,96,120);p(392,48,106);
      item('torch',252,96);item('torch',360,96);item('heart',308,96);
      mob('walk',280,338,-24);gems(180,34,2);break;
     case 1: // Vines alternate sides of the trunk at each turn.
      p(0,0,614);trap('spikes',150,0,36);trap('spikes',398,0,36);
      led(44,-52,104);led(168,-96,102);led(260,-146,88);led(364,-94,104);led(472,-48,92);
      mob('hop',216,354);mob('fly',212,388,-188);item('heart',302,-146);gems(260,-15,3);break;
     case 2: // Two drowned pontoons either side of a low tide shelf
      p(0,0,100);p(158,0,94,'lift');led(312,0,100);p(472,0,102,'lift');p(632,0,98);
      led(324,54,100);p(254,106,122);item('heart',284,106);item('gem',380,36);
      mob('fly',322,482,-74);break;
     case 3: // Spill channels
      p(0,0,146);p(172,-24,116);p(318,-54,112);p(458,-28,150);p(608,0,92);
      trap('jet',112,0,24);trap('jet',340,-54,24);trap('jet',470,-28,22);
      item('spring',62);led(140,-112,158);led(326,-156,92);led(446,-108,100);
      item('urn',372,-156);mob('walk',164,266,-112);break;
     case 4: // Weighed coins. The longer descent leads to the larger reward.
      p(0,0,100);led(136,-42,112);led(272,-80,106);led(408,-38,92);p(522,0,98);
      p(122,48,106);p(248,102,134);p(402,50,106);
      gems(280,-94,3);gems(256,88,6);mob('guard',146,206,48);mob('shoot',422,478,50);break;
     case 5: // Stacks of books with a reading lamp at each end
      p(0,0,616);led(64,-50,162);led(264,-94,134);led(422,-134,136);
      led(290,-178,116);led(116,-222,150);
      item('torch',66,-50);item('torch',552,-134);item('heart',142,-222);gems(188,-236,3);
      mob('shoot',452,508,-134);mob('guard',98,258);mob('hop',366,546);break;
     case 6: // Ice slabs above a second bank of frost
      p(0,0,88);p(120,-40,74,'fall');p(228,-74,76,'fall');p(340,-90,76,'fall');p(456,-46,68,'fall');p(548,0,102);
      led(128,54,134);p(286,94,120);led(422,56,108);
      mob('hop',312,380,94);gems(250,-88,2,110,-16);item('urn',162,54);break;
     case 7: // A refraction. Three ascending tiers and their inversion.
      p(0,0,96);led(122,-50,98);led(246,-96,118);led(388,-50,98);p(510,0,106);
      led(122,50,98);led(246,96,118);led(388,50,98);
      trap('blade',302,0,36);mob('fly',213,442,-150);
      item('heart',304,96);gems(270,-110,4);break;
     case 8: // In the deep shaft, each side holds half the rungs.
      p(0,0,106);led(112,52,112);p(208,106,122);led(86,156,104);
      p(204,208,174);led(386,156,104);led(358,104,114);led(426,52,104);p(504,0,108);
      item('torch',240,208);item('heart',318,208);gems(156,36,2);mob('guard',414,452,104);
      mob('shoot',124,176,156);break;
     case 9: // Ramparts with three sentries
      p(0,0,620);led(56,-52,128);led(222,-100,170);led(430,-52,128);
      mob('shoot',266,346,-100);mob('charge',96,248);mob('guard',402,516);
      trap('spikes',288,0,42);item('heart',504,-52);gems(82,-66,3);break;
     case 10: // Stepping across the arc of the moon
      p(0,0,96);p(122,-40,80,'fall');led(226,-84,96);p(352,-120,102);led(488,-78,86);p(596,-34,92,'fall');p(718,0,100);
      mob('fly',296,526,-156);mob('walk',370,432,-120);
      gems(152,-54,3,116,-40);item('heart',532,-78);break;
     case 11: // The colonnade. Jets beneath, an airborne guard above.
      p(0,0,614);led(68,-52,108);led(210,-102,78);led(328,-102,82);led(438,-52,108);
      trap('jet',180,0,24);trap('jet',398,0,24);mob('guard',244,366);
      mob('fly',200,410,-162);gems(218,-116,3);gems(344,-116,3);break;
    }
    next(walk.plats.reduce((m,p)=>Math.max(m,p.x+p.w-x),0));break
   }
   default:throw Error('Unscored road '+code)
  }
  // Local rhythm changes by road: some arms are reflected, others draw
  // the pillars closer together or spread out their steps. Each encounter
  // is transformed as a whole, never moving a patrol off its platform.
  const flip='ABCFHKLMNOPQSTVWX'.includes(code)&&!gentle&&!!roll(2);
  const sx=gentle||'LTXWQ'.includes(code)?1:(89+roll(17))/100;
  const sy=gentle||'JNPUVW'.includes(code)?1:(94+roll(12))/100;
  const width=x-ox;
  const X=a=>ox+Math.round((flip?width-a+ox:a-ox)*sx);
  const Y=a=>oy+Math.round((a-oy)*sy);
  groups.forEach((g,j)=>{
   for(let k=starts[j];k<g.length;k++){
    const o=g[k];
    if('w' in o&&o.type!=='blade'){
     const l=X(o.x),r=X(o.x+o.w);
     o.x=Math.min(l,r);o.w=Math.abs(l-r)
    }else o.x=X(o.x);
    if('lo' in o){
     const l=X(o.lo),r=X(o.hi);
     o.lo=Math.min(l,r);o.hi=Math.max(l,r)
    }
    if('gate' in o)o.gate=X(o.gate);
    o.y=Y(o.y)
   }
  });
  x=ox+Math.round(sx*width);y=Y(y);
  if(sealPlaces.has(i)){
   // Never hide a required item on a crumbling stone. The approach piles
   // up one short step; the next scene can be reached in either direction.
   p(0,0,92);p(92,-34,115);p(207,0,92);
   item('seal',150,-34);item('torch',44);item('torch',248);
   next(299)
  }
  if(stops.includes(i)){
   p(0,0,282);item('heart',48);item('save',110);item('torch',250);next(282)
  }
 }
 p(0,0,236);item('torch',40);
 walk.exit={x:x+150,y};walk.width=x+236;
 // The camera can settle above the highest chapel without obscuring a
 // landing behind the health gauge. Leave a runway beneath the last stone.
 const top=Math.min(...walk.plats.map(p=>p.y)),bottom=Math.max(...walk.plats.map(p=>p.y));
 const offset=200-top;
 walk.height=bottom+offset+56;
 for(const o of [walk.start,walk.exit,...walk.plats,...walk.mobs,...walk.things,...walk.hazards])o.y+=offset;
 return walk
}
window.Paths=Object.freeze({build,name});
})();
