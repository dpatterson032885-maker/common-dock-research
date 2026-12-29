// Each monster has an illustrated pose sequence. The curves move the
// whole subject in the scene. Silhouettes come directly from the sprite cels.
const Creatures=(()=>{
'use strict';
const poses={"attack":{"foes0":[[23,46,404,231],[477,28,408,267],[940,4,398,316],[4,356,442,263],[454,328,455,319],[920,363,438,248],[38,655,374,364],[455,694,453,285],[917,667,444,339]],"foes1":[[4,5,428,354],[457,29,396,305],[888,4,421,356],[20,372,395,315],[440,368,431,323],[879,381,440,297],[5,725,426,284],[467,699,377,337],[881,704,435,327]],"foes2":[[11,4,387,356],[414,24,506,315],[940,12,397,339],[7,369,396,361],[458,377,417,345],[934,368,409,363],[4,741,402,386],[454,745,425,378],[928,739,421,390]],"bosses":[[8,23,404,312],[424,4,419,350],[854,12,418,334],[4,367,412,328],[429,362,409,338],[854,365,419,332],[6,709,408,428],[428,715,411,415],[851,708,425,430]]},"wind":{"foes0":[[11,14,338,354],[401,11,359,361],[878,4,245,375],[13,391,334,391],[365,388,431,396],[853,387,295,399],[4,804,353,419],[403,796,355,434],[804,794,393,439]],"foes1":[[6,6,349,393],[366,52,372,300],[748,4,380,397],[17,409,327,383],[366,411,372,379],[750,409,376,384],[4,801,353,404],[365,805,375,396],[749,805,377,395]],"foes2":[[46,4,302,391],[404,18,382,362],[806,53,396,292],[4,405,387,400],[399,432,393,346],[804,403,401,404],[16,815,362,431],[403,816,384,429],[800,851,409,359]],"bosses":[[21,4,355,391],[405,4,381,392],[807,4,378,392],[5,422,388,367],[402,404,387,403],[801,423,389,364],[4,815,390,444],[406,815,378,443],[797,815,398,444]]},"idle":{"foes0":[[3,3,391,389],[415,-14,408,412],[823,-14,431,410],[-4,402,398,394],[394,376,444,431],[839,395,406,409],[-10,810,409,415],[399,819,415,415],[842,806,417,429]],"foes1":[[1,-2,419,415],[415,0,413,413],[838,-5,414,414],[-12,419,396,401],[384,410,445,402],[844,409,412,401],[4,815,405,403],[410,804,416,419],[831,811,419,412]],"foes2":[[1,5,413,407],[429,3,411,409],[840,10,414,409],[3,415,411,404],[415,426,419,395],[842,416,410,400],[1,823,411,416],[413,817,404,428],[817,818,437,433]],"bosses":[[-3,-38,409,406],[413,-42,411,411],[832,-57,425,423],[-3,373,407,400],[404,369,416,408],[832,366,418,403],[-12,779,405,470],[397,779,420,470],[818,769,440,481]]}};
const {sin,cos,PI,min,max}=Math,TAU=PI*2;
const sat=x=>min(1,max(x,0)),r=(x,a,b)=>sat((x-a)/(b-a));
const ease=(x,a,b)=>{x=r(x,a,b);return x*x*(3-2*x)};
const air=new Set([2,5,6,9,11,14,16,18,21,22,23,24,26]),wing=new Set([2,6,16,21,22]);
const armored=new Set([4,8,13,17,19,20,25]);
const books={};
const category=(e,c)=>e.chief?'bosses':'foes'+Math.floor(e.idx/9);
function prepare(e,c,idleOnly=false){
 const key=category(e,c);
 const collection=books[key]??={};
 for(const [name,atlas] of Object.entries(poses)){
  if(!atlas[key]||collection[name]||(idleOnly&&name!=='idle'))continue;
  const img=collection[name]=new Image();img.src=Art.file(name+'-'+key)
 }
}
function move(a,c,t,fx,u,still){
 const {e,id,slot,s}=a,n=e.idx;
 const casts=e.chief?[1,3,4,6,7,8].includes(c):air.has(n),flap=e.chief?c===8:wing.has(n);
 const heavy=e.chief||armored.has(n),bob=t*(flap?5.7:heavy?1.94:3.06)+slot*2.2+n;
 const action=fx&&fx.actor===id&&fx.kind!=='tick',react=fx&&fx.labels.some(l=>l.id===id&&l.text.includes('−')&&!l.text.startsWith('Riposte'));
 const counter=action&&fx.parity.length,hit=counter?.78:.5;
 const flinch=(react||counter)?sin(PI*r(u,hit,hit+.195)):0;
 const fading=fx&&fx.before[id].hp>0&&!e.hp;
 const deathTime=fading?r(u,hit,.975):0;
 a.phase='stand';a.foot=a.y;a.angle=0;
 if(fading)a.alpha=1-ease(u,hit+.039,.973);
 if(!still){
  const airHeight=casts?s*(.081+.032*cos(bob)):0;
  a.y-=airHeight;
  if(!action&&flap)a.y-=s*.024*sin(2*PI*(t/.46+slot*.41+n*.079));
  if(casts)a.x+=.017*s*sin(bob*.59);
  if(action){
   const hold=Math.min(.99,ease(u,0,.184)-ease(u,.186,.39));
   const fly=ease(u,.18,.45)-ease(u,.597,.956);
   const col=fx.close;
   a.phase=u<.042||u>.901?'stand':u<.292||u>.733?'wind':'attack';
   a.x+=s*((col?.099:.051)*hold-(col?.056:.024)*fly);
   a.y+=s*((casts?-.092:.03)*hold-(col?.044:.064)*fly);
   a.angle=(heavy?.08:.123)*(hold-fly);
   a.hold=hold;a.lunge=fly;
  }else if(!react&&!e.stun&&!fading){
   const turns=t/(flap?.46:casts?2.36:heavy?4.32:3.47)+slot*.41+n*.079;
   const phase=turns-Math.floor(turns);
   const show=phase<(flap?.49:casts?.292:heavy?.152:.194);
   if(show)a.phase='idle';
   if(!casts&&show){
    const p=sin(PI*phase/(heavy?.152:.194));a.x-=p*s*.015;a.angle=-.032*p
   }
  }
  if(e.stun&&!action)a.angle=.103;
  a.angle+=flinch*.138+deathTime*.105;
  if(flinch>.04){a.phase='wind';a.y-=s*.061*flinch}
  a.y-=s*.09*deathTime;
  if(fading&&u>hit)a.phase='wind'
 }else if(action&&u>.33&&u<.67)a.phase='attack';
 a.fall=still?0:deathTime;
 a.pulse=still?0:(sin(bob)+1)/2;
 a.shadow=casts?.60:.85
}
function kinetic(g,a,src,x,y,w,h){
 const {img,rect}=src;
 if(rect)g.drawImage(img,...rect,x,y,w,h);
 else g.drawImage(img,x,y,w,h)
}
function paint(g,a,c,im,t,still){
 const {e,s}=a,key=category(e,c),n=e.chief?c:e.idx%9;
 const cel=poses[a.phase]?.[key]?.[n],page=books[key]?.[a.phase];
 const ok=cel&&page?.complete&&page.naturalWidth;
 if(!ok&&!im)return;
 const src=ok?{img:page,rect:cel}:{img:im};
 const flying=e.chief?[1,3,4,6,7,8].includes(c):air.has(e.idx);
 const stretch=a.phase==='attack'?1.084:1;
 const unit=(flying?.91:.954)*s*stretch;
 const size=ok?unit/max(cel[2],cel[3]):s;
 const crop=ok&&a.phase!=='idle';
 const w=crop?size*cel[2]:s,h=crop?size*cel[3]:s;
 const baseline=crop?(flying?-s*.48+h*.5:-s*.03):0;
 const x=-w*.5-(a.lunge||0)*s*.043,y=-h+baseline;
 // The reflected image is clipped by the lower edge of the stage.
 if([1,6,7,8].includes(c)&&!a.lunge&&!a.fall){
  g.save();g.globalAlpha*=.10;g.translate(a.x,a.foot+2);g.scale(1,-.32);
  kinetic(g,a,src,x,y,w,h);g.restore()
 }
 g.save();g.translate(a.x,a.y);g.rotate(a.angle);
 const tint=Panorama.colors[c];
 if(e.chief||a.lunge||e.heavy){
  g.save();g.globalCompositeOperation='lighter';
  Panorama.glow(g,0,-s*.5,s*.67,e.heavy?'#ff6548':tint,.17+.08*a.pulse+.13*(a.lunge||0));
  g.restore()
 }
 if(a.lunge>.06&&!still){
  g.save();g.globalAlpha*=.155*sin(PI*a.lunge);
  kinetic(g,a,src,x+w*.115,y,w,h);g.restore()
 }
 if(a.flash)g.filter='brightness('+a.flash+')';
 kinetic(g,a,src,x,y,w,h);
 g.restore();
 if(a.fall>0&&a.fall<1){
  const q=a.fall;
  g.save();g.globalAlpha=max(0,sin(q*PI))**.68;
  g.globalCompositeOperation='lighter';
  for(let j=0;j<34;j++){
   const d=j*2.399,z=(.21+(37*j%17)*.024)*s*(.44+.97*q);
   const xx=a.x+cos(d)*z,yy=a.y-s*(.41+.4*q*q)+sin(d)*z*.72;
   const r=s*(.011+(j%6)*.005)*(1-.74*q);
   g.fillStyle=j%4?tint:'#ffe8a1';g.fillRect(xx,yy,r,r);
   if(j%6===0)Panorama.glow(g,xx,yy,r*4,tint,.67)
  }
  g.restore()
 }else if(!a.lunge&&(e.stun||e.venom||e.heavy)){
  g.save();const warn=e.stun?'#ffcf60':e.venom?'#b3fe74':'#ff614d';
  for(let j=0;j<3;j++){
   const z=t*3+j*TAU/3,xx=a.x+cos(z)*s*.21,yy=a.y-s*.93+sin(z)*s*.048;
   Panorama.glow(g,xx,yy,s*.067,warn,.92);g.fillStyle=warn;
   g.fillRect(xx-2,yy-2,4,4)
  }
  g.restore()
 }
}
return {move,paint,prepare}
})();
