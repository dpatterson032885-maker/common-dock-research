// Particle and glyph choreography. Time u runs from 0 to 1 for one turn.
// Spells gather at the hand, travel, contact at u=.5, then dissipate.
const BattleFX=(()=>{
'use strict';
const {sin,cos,PI,abs,pow}=Math,T=2*PI;
const cl=x=>Math.max(0,Math.min(1,x)),r=(x,a,b)=>cl((x-a)/(b-a)),rnd=i=>{let a=sin(78.2451*i+1.2)*43211;return a-Math.floor(a)};
const palettes={
 fire:['#ff4522','#ffae23','#fff4a1'],water:['#1165ff','#2fe8ff','#dafff9'],air:['#6942ff','#ca9aff','#ebf4ff'],
 light:['#ff9b12','#ffe14d','#fffde4'],burst:['#fe7137','#ffd533','#fffdeb'],heal:['#12c794','#5dffac','#edffe2'],
 mana:['#3657ed','#59d4ff','#ffffff'],poison:['#6b17c5','#c3ff53','#f2ffe7'],snare:['#375869','#56e5c9','#e2fff2'],
 crush:['#d15a27','#ffc380','#fff4de'],song:['#f95693','#ffaaeb','#ffffbb'],counter:['#d37b27','#ffcb55','#fff8ac'],
 doom:['#6a18dc','#ff3488','#fbcbff'],prism:['#434ffc','#4cfaff','#fff4f9'],claw:['#f82656','#ff7154','#fffcb7'],
 fight:['#2b97ff','#94edff','#ffffff'],eclipse:['#5623ff','#c33bff','#ffeeff']
};
const types={echo:'song',life:'heal',rebirth:'heal',fort:'heal',cake:'heal',bomb:'fire',wall:'mana',cover:'mana',defend:'mana',drain:'doom',briar:'poison',tick:'poison',sun:'light',true:'prism'};
function orb(g,x,y,rad,c,a=1){
 if(rad<=0||a<=0)return;
 const f=g.createRadialGradient(x,y,0,x,y,rad);
 f.addColorStop(0,c);f.addColorStop(.29,c+'ad');f.addColorStop(1,c+'00');
 g.save();g.globalAlpha*=cl(a);g.fillStyle=f;g.fillRect(x-rad,y-rad,rad*2,rad*2);g.restore()
}
function stroke(g,col,l,pts){
 g.lineWidth=l;g.strokeStyle=col;g.beginPath();g.moveTo(pts[0],pts[1]);
 for(let j=2;j<pts.length;j+=2)g.lineTo(pts[j],pts[j+1]);
 g.stroke()
}
function star(g,x,y,z,c='#fff'){
 g.fillStyle=c;g.beginPath();
 for(let i=0;i<8;i++){const a=i*PI/4,d=i%2?.21*z:z;g.lineTo(x+cos(a)*d*.75,y+sin(a)*d)}
 g.closePath();g.fill()
}
function circle(g,c,x,y,z,l=2){
 g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.arc(x,y,z,0,T);g.stroke()
}
function air(g,w,h,t,c){
 const color=['#a1ffe9','#81e8ff','#f2f8ff','#fff4ac','#ffcb60','#ff7d38','#e395ff','#b7caff','#6beaff'][c];
 g.save();g.globalCompositeOperation='lighter';
 for(let i=0;i<45;i++){
  const u=(t*(.022+.04*rnd(i))+rnd(i+51))%1,z=1+rnd(i+9)*2;
  const x=rnd(i+75)*w+10*sin(i+t),y=(c===2?u:1-u)*h;
  g.globalAlpha=(.47+.28*sin(t*2+i))*sin(u*PI);
  if(i%3===0){orb(g,x,y,z*4,color,.45);star(g,x,y,z*1.4,color)}
  else{g.fillStyle=color;g.fillRect(x,y,z,z)}
 }
 g.restore()
}
function seal(g,x,y,z,c,a){
 g.save();g.translate(x,y);g.rotate(a);
 circle(g,c[1],0,0,z,1.3);circle(g,c[1],0,0,z*.89,.8);
 for(let j=0;j<8;j++){
  g.rotate(PI/4);star(g,z,0,z*.098,c[2]);stroke(g,c[1],1,[z*.79,0,0,z*.79]);
  g.fillStyle=c[2];g.fillRect(z*.58,-1.6,3,3)
 }
 g.restore()
}
function shield(g,a,t,gold){
 g.save();const c=gold?palettes.counter:palettes.mana;
 g.translate(a.x+a.s*.36,a.y-a.s*.45);g.scale(.004*a.s,.0057*a.s);
 g.globalAlpha=.48+.13*sin(t*4);g.fillStyle=c[0]+'55';
 const pts=[0,-47,32,-34,29,9,17,29,0,45,-17,29,-29,9,-32,-34,0,-47];
 stroke(g,c[1],5,pts);g.fill();stroke(g,c[2],2,pts);star(g,0,-2,22,c[2]);g.restore()
}
function cut(g,x,y,z,c,q,angle){
 if(q>=1||q<=0)return;
 g.save();g.translate(x,y);g.rotate(angle);
 const w=z*1.38*(.25+Math.sqrt(q)*.94);
 g.globalAlpha*=sin(PI*Math.sqrt(q));
 for(let j=0;j<3;j++){
  const d=z*(.29-j*.09);
  g.fillStyle=c[j];g.beginPath();g.moveTo(-w*.61,-d*.7);g.quadraticCurveTo(0,d*1.22,w*.56,-d*.53);g.quadraticCurveTo(w*.03,d*.24,-w*.61,-d*.7);g.fill()
 }
 g.restore()
}
function arc(g,x,y,ex,ey,z,c,u){
 const pts=[x,y];
 for(let j=1;j<=10;j++){
  const px=x+(ex-x)*j/11+z*(rnd(j+Math.floor(21*u))-.5)*.31,py=y+(ey-y)*j/11;
  pts.push(px,py);
  if(j%3===0)stroke(g,c[1],1.5,[px,py,px+.083*z,py+11,px+.2*z,py+13,px+.23*z,py+26])
 }
 pts.push(ex,ey);
 for(let j=0;j<3;j++)stroke(g,c[j],z*[.108,.046,.018][j],pts)
}
function missile(g,x,y,ex,ey,z,c,q,arrow,curve){
 const dx=ex-x,dy=ey-y;
 const track=p=>[x+dx*p,y+dy*p-curve*sin(PI*p)];
 for(let j=13;j>=0;j--){
  const u=cl(q-j*.025),[a,b]=track(u);if(!u)continue;
  const size=(1-j/15)*z;
  if(!arrow)orb(g,a,b,size*.205,c[0],.88);
  const jitter=sin(j*5+q*16)*j*.43;
  g.fillStyle=c[j%2];g.fillRect(a+jitter,b-jitter,size*.055,size*.055)
 }
 const [a,b]=track(q);
 if(arrow){
  g.save();g.translate(a,b);g.rotate(Math.atan2(dy-curve*PI*cos(PI*q),dx));g.scale(z/100,z/100);
  stroke(g,'#34162a',5,[-45,0,0,0]);stroke(g,c[2],2.5,[-45,0,0,0]);stroke(g,c[1],3,[-37,-5,-29,0,-37,5]);
  stroke(g,c[2],4,[-9,-5,0,0,-9,5]);g.restore()
 }else{orb(g,a,b,z*.15,c[1]);star(g,a,b,z*.078,c[2])}
}
function bloom(g,x,y,z,c,q,k){
 if(q<=0||q>=1)return;
 const flame=k==='fire',aqua=k==='water',support=['heal','mana','song'].includes(k);
 g.save();g.globalAlpha*=1-pow(q,2);
 orb(g,x,y,z*.57*(1-q),c[0]);orb(g,x,y,z*.33*(1-q),c[2]);
 if(aqua||support){
  g.save();g.translate(x,y+z*(.33-q*.53));g.scale(1,.31);
  circle(g,c[1],0,0,z*(.6-.12*q),3);circle(g,c[2],0,0,z*(.48-.23*q),1);g.restore()
 }
 const count=flame?30:19;
 for(let i=0;i<count;i++){
  const t=cl(q*1.13-rnd(i)*.16);
  if(!t)continue;
  const a=T*i/count,r=z*(.15+.62*rnd(i+50))*Math.sqrt(t);
  let px=x+r*cos(a),py=y+r*sin(a)+t*t*z*.28;
  const size=z*(.05+.08*rnd(i+95))*(1-t);
  if(flame||support){
   px=x+z*(rnd(i+12)-.5)*.93+sin(9*t+a)*6;py=y+z*(.4-(.7+rnd(i))*t)
  }
  if(aqua)py=y+z*.25-r*abs(sin(a))*1.7+z*.58*t*t;
  const col=c[i%3];
  if(flame){
   orb(g,px,py,size*2,c[0],.88);g.fillStyle=c[i%2];g.fillRect(px-size/2,py-size*.4,size*.72,size*1.16)
  }else if(k==='heal'&&i%3===0){
   g.fillStyle=col;g.fillRect(px-size,py-size*.26,size*2,size*.52);g.fillRect(px-size*.26,py-size,size*.52,size*2)
  }else if(k==='song'&&i%3===0){
   g.fillStyle=col;g.font='bold '+Math.round(size*3.8)+'px serif';g.fillText('♪',px,py)
  }else if(aqua||k==='poison')circle(g,col,px,py,size*.74,1.6);
  else if(i%2)star(g,px,py,size*1.25,col);
  else stroke(g,col,1.1+size*.3,[px,py,px+size*cos(a)*1.5,py+size*sin(a)*1.5])
 }
 g.restore()
}

function draw(g,w,h,base,units,fx,u,compact,still){
 const {kind,actor,targets,job}=fx,a=units[actor];
 const k=types[kind]||kind,caster=a?.f,dir=caster?1:-1,z=compact?90:114;
 // A normal blow carries the light of the equipped material. Spell colors
 // stay elemental, so combat hints and weaknesses still match the effects.
 const edge=caster&&kind==='fight'&&caster.hero.weapon!==0?drawGear.color(caster.hero.weapon,caster.id):null;
 const c=edge?[edge,caster.hero.weapon===-1?'#ffe496':'#e4faff','#fffdf0']:palettes[k]||palettes.light;
 const x=a?a.x+a.s*(caster?.38:-.29):0,y=a?a.y-a.s*(caster?.66:.55):0;
 const t=r(u,.16,.5),q=r(u,.477,.93),power=fx.heavy||kind==='burst'||kind==='true';
 const magic=!fx.close&&!['fight','tick','run'].includes(kind);
 g.save();
 if(!still){
  g.globalCompositeOperation='lighter';
  if(magic&&a&&u<.75){
   g.save();g.globalAlpha=sin(PI*u/.75)*.94;
   const rad=z*(power?.53:.29)*(.4+.6*r(u,0,.23));
   orb(g,x,y,rad*1.6,c[0]);seal(g,x,y,rad,c,u*3);star(g,x,y,rad*.75,c[2]);
   g.translate(a.x,a.y);g.scale(1,.24);seal(g,0,0,a.s*.64,c,-u*4);g.restore()
  }
  if(power&&u<.93){
   g.save();const radius=h*.33*sin(PI*u/.93);
   g.globalAlpha=.67*sin(PI*u/.93);
   seal(g,w*.5,h*.43,radius,c,-u*1.42);orb(g,w*.5,h*.43,radius,c[0]);g.restore()
  }
  for(const id of new Set(targets)){
   const obj=base[id];if(!obj)continue;
   const friend=id[0]==='h',friendly=friend&&caster;
   const ex=obj.x,ey=obj.y-.47*obj.s,s=Math.min(1.36*z,Math.max(.78*z,obj.s))*(power?1.17:1);
   const theme=kind==='burst'&&friendly?'heal':k,col=edge?c:palettes[theme]||c;
   if(a&&t>0&&t<1&&!fx.close&&kind!=='tick'&&id!==actor&&(theme!=='air'||fx.bow)){
    missile(g,x,y,ex,ey,z,col,t,fx.bow,fx.bow?.16*z:Math.min(z*.84,abs(ex-x)*.22))
   }
   if(fx.close&&a&&u>.12&&u<.4){
    const origin=base[actor];g.save();g.globalAlpha=.45*sin(PI*r(u,.12,.4));
    for(let j=0;j<9;j++){
     const yy=(j-4)*6;
     stroke(g,c[j%3],1+j%2,[origin.x,origin.y-z*.41+yy,a.x-dir*20,a.y-z*.41+yy])
    }
    g.restore()
   }
   if(theme==='air'&&u>.40&&u<.77){
    g.save();g.globalAlpha=sin(PI*r(u,.4,.77));arc(g,ex-30,-6,ex,ey+s*.25,s,col,u);g.restore()
   }
   if(['light','burst','prism','eclipse'].includes(theme)&&u>.31&&u<.86){
    g.save();g.globalAlpha=sin(PI*r(u,.31,.86))**2;
    for(let j=0;j<7;j++){
     const offset=(j-3)*s*.09,ray=theme==='prism'?['#ff6277','#ffbf35','#e4ff61','#65ff97','#56fcff','#526dff','#fb94fc'][j]:col[j%3];
     stroke(g,ray,s*(j===3?.14:.026),[ex+offset*1.8,0,ex+offset*.66,ey+.33*s])
    }
    seal(g,ex,ey,s*.48,col,u*5);g.restore()
   }
   if((theme==='snare'||theme==='poison'||theme==='doom')&&q>0&&q<1){
    g.save();g.globalAlpha=sin(q*PI);
    for(let j=-1;j<2;j++){g.save();g.translate(ex,ey);g.rotate(q*PI+j*1.04);g.scale(1,.38);circle(g,col[1],0,0,s*.55,4);g.restore()}
    g.restore()
   }
   if(fx.close||theme==='crush'||theme==='claw'){
    cut(g,ex,ey,s,col,r(u,.407,.709),dir*.72);
    if(theme==='claw'||theme==='crush'||job===1)cut(g,ex,ey+6,s,col,r(u,.506,.8),-dir*.82);
    if(theme==='claw')cut(g,ex,ey-9,s,col,r(u,.462,.735),dir*.72)
   }
   if(['defend','counter','cover','fort','wall'].includes(kind)&&q>0&&q<1)seal(g,ex,ey,s*.43,col,q*2);
   if(theme==='doom'&&kind==='drain'&&q>0&&q<1)missile(g,ex,ey,x,y,s*.58,palettes.heal,q,false,s*.35);
   bloom(g,ex,ey,s,col,q,theme);
   if(fx.hits.filter(v=>v===id).length===2)cut(g,ex,ey+8,s,col,r(u,.6,.87),-.81)
  }
  if(fx.parity.length&&a){
   for(const who of fx.parity){const o=base[who];missile(g,o.x,o.y-o.s*.6,a.x,a.y-a.s*.45,z,palettes.counter,r(u,.63,.82),true,z*.31)}
   cut(g,a.x,a.y-a.s*.4,a.s,palettes.counter,r(u,.72,1),.76)
  }
 }
 g.restore();
 // Numbers stay in the lane of the actor that actually received the effect.
 const stacks={};
 for(const n of fx.labels){
  const p=base[n.id];if(!p)continue;
  const counter=n.text.startsWith('Riposte'),j=stacks[n.id]||0;stacks[n.id]=j+1;
  const v=r(u,counter?.7:.5+j*.037,1);
  if(v<=0)continue;
  g.save();g.globalAlpha=still?1:cl(v*12)*cl((1-v)*8);
  const size=(compact?Math.min(22,w/21):21)*(n.text.length>8?.8:1);
  g.font='bold '+size+'px ui, sans-serif';g.textAlign='center';g.textBaseline='middle';
  const pad=g.measureText(n.text).width/2+4,px=Math.max(pad,Math.min(w-pad,p.x));
  const py=Math.max(h*.19,p.y-p.s*.72-(still?12:sin(v*PI*.8)*25)-j*size*1.15);
  g.lineJoin='round';g.lineWidth=4.5;g.strokeStyle='#090e26';g.strokeText(n.text,px,py);
  g.fillStyle=n.color;g.fillText(n.text,px,py);g.restore()
 }
}
return {draw,air,shield}
})();

