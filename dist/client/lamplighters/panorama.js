// Painted backdrops, set pieces and front-of-lens props occupy different
// camera planes. The combat simulation and the tap targets stay in world units.
const Panorama=(()=>{
'use strict';
const {PI,sin,cos,min,max}=Math,T=2*PI;
const sat=x=>max(0,min(1,x)),ease=(x,l,r)=>{x=sat((x-l)/(r-l));return x*x*(3-2*x)};
const colors=['#70eedf','#59ceff','#d3e8ff','#a0ffbd','#ffad61','#ff733e','#b29aff','#c8a3ff','#65fff7'];
const floors=[0,1,1,0,2,2,3,3,1];
const sides=[[8,4,401,401],[435,7,382,395],[850,4,394,397],[14,416,382,390],[441,414,380,391],[845,416,399,387],[26,814,373,430],[465,814,317,429],[845,817,384,426]];
const close=[[2,65,408,339],[423,62,406,342],[840,48,411,355],[1,465,411,353],[418,458,416,343],[840,531,414,263],[1,866,416,363],[418,843,416,389],[834,865,418,362]];
const images={};
function load(key){
 if(!images[key]){const im=images[key]=new Image();im.src=Art.file(key)}
 return images[key]
}
function ready(im){return im?.complete&&im.naturalWidth>0}
function prepare(ch){
 load('vista'+Math.floor(ch/3));load('floor');load('sides');load('foreground')
}
function glow(g,x,y,r,c,alpha,aspect=1){
 if(r<=0||alpha<=.001)return;
 g.save();g.translate(x,y);g.scale(1,aspect);g.globalAlpha*=min(1,alpha);
 const f=g.createRadialGradient(0,0,0,0,0,r);
 f.addColorStop(0,c);f.addColorStop(.36,c+'75');f.addColorStop(1,c+'00');
 g.fillStyle=f;g.fillRect(-r,-r,r*2,r*2);g.restore()
}
function shade(g,x,y,w,h,points){
 const f=g.createLinearGradient(0,y,0,y+h);
 for(const [u,color] of points)f.addColorStop(u,color);
 g.fillStyle=f;g.fillRect(x,y,w,h)
}
function prop(g,img,src,x,y,height,flip=false){
 if(!ready(img))return;
 const width=height*src[2]/src[3];
 g.save();g.translate(x,y);if(flip)g.scale(-1,1);
 g.drawImage(img,...src,-width*.5,-height,width,height);g.restore()
}
// Mask the recessed edge of the textured floor once per material.
const decks=[];
function deck(c){
 const id=floors[c],im=images.floor;
 if(!ready(im))return null;
 if(decks[id])return decks[id];
 const tile=document.createElement('canvas');tile.width=1640;tile.height=182;
 const g=tile.getContext('2d');
 g.drawImage(im,5,181*id+4,2162,173,0,0,1640,182);
 g.globalCompositeOperation='destination-in';
 shade(g,0,0,1640,182,[[0,'#0000'],[.21,'#000c'],[.34,'#000'],[1,'#000']]);
 return decks[id]=tile
}
function lens(w,h,t,fx,u,units,still){
 const power=fx?.heavy||fx?.kind==='burst'||fx?.kind==='true';
 const attack=fx&&fx.kind!=='tick'&&fx.kind!=='run',hit=fx?.labels.some(a=>a.text.includes('−'));
 const push=attack&&!still?ease(u,.04,.49)*(1-ease(u,.57,1)):0;
 const snap=hit&&push?sin(PI*sat((u-.5)/.132))*(power?1.25:1):0;
 const target=units[fx?.targets?.[0]],cx=target&&fx.targets.length===1?target.x/w-.5:0;
 const open=still?0:1-ease(t,0,1.08);
 const zoom=(power?.072:fx?.close?.055:.038)*push+.038*open+.012*snap;
 const x=-cx*zoom*w*.67+(still?0:sin(t*12)*snap*1.1);
 const y=(h*.21)*-zoom+snap*(power?3.2:1.6);
 const drift=still?0:(.018*sin(t*.69)+.009*cos(t*.34)+open*.029)*min(w,h*2);
 return {x,y,zoom,drift,open,still}
}
function plane(g,w,h,l,depth,idle=0){
 const scale=1+depth*l.zoom;
 g.translate(w*.5+l.x*depth+l.drift*idle,h*.5+l.y*depth);
 g.scale(scale,scale);g.translate(-w*.5,-h*.5)
}
// Glints are attached to landmarks rather than to the viewport.
function glimmer(g,c,t,w,h){
 const [ax,ay]=[[.474,.46],[.513,.383],[.599,.256],[.535,.26],[.628,.29],[.606,.275],[.501,.255],[.505,.32],[.5,.783]][c];
 g.save();g.globalCompositeOperation='lighter';const tint=[0,1,2,4,5,6].includes(c)?'#fff092':colors[c];
 const pulse=.5+.5*sin(t*2.14);
 glow(g,ax*w,ay*h,h*.15,tint,.11+.08*pulse);
 if(c===1){
  const n=.96*cos(t*.74),ray=g.createLinearGradient(0,0,w*.28,0);
  ray.addColorStop(0,'#ffecacbd');ray.addColorStop(1,'#ffecac00');
  g.save();g.translate(ax*w,ay*h);g.scale(n,1);g.fillStyle=ray;g.globalAlpha=.4;
  g.beginPath();g.moveTo(0,0);g.lineTo(.28*w,-h*.07);g.lineTo(.28*w,h*.12);g.closePath();g.fill();g.restore()
 }
 if(c===0||c===5){
  for(let i=0;i<40;i++){
   const q=(i*.618+t*(.8+.04*(i%7)))%1;
   const x=(c===0?.455+.034*(i*117%41)/41:.32+.035*(i*117%41)/41+.047*q)*w;
   const y=(c===0?.43+.149*q:.095+.38*q)*h;
   g.globalAlpha=.5*sin(q*PI);g.fillStyle=c===0?'#8aefff':'#ffac4e';g.fillRect(x,y,.002*w,.028*h)
  }
 }
 if(c===7||c===8){
  for(let i=1;i<20;i++){
   const d=(t*.04+i*.618)%1,x=(.14+(i*.791%1)*.72)*w,y=(.21+d*.54)*h;
   g.globalAlpha=.42*sin(d*PI)*(.6+.4*sin(i+t*2));g.fillStyle='#ffffee';
   g.fillRect(x-1,y-2.5,1,5);g.fillRect(x-3,y-.5,5,1)
  }
 }
 g.restore()
}
function back(g,w,h,c,t,l,compact,big=false){
 const im=images['vista'+Math.floor(c/3)],color=colors[c];
 if(!ready(im))return;
 const hor=compact?.448:.616; // top of the playable stage
 const H=h*(compact?.62:.827),W=max(w*1.08,H*3.04);
 const y=-H*.009,x=(w-W)/2;
 g.save();plane(g,w,h,l,.27,-.36);g.translate(x,y);
 g.drawImage(im,4,418*(c%3)+4,1246,410,0,0,W,H);
 if(!l.still)glimmer(g,c,t,W,H);
 g.restore();
 const z=hor*h,ground=deck(c);
 g.save();plane(g,w,h,l,.97,.13);
 const fw=max(w*1.1,h*2.7);
 g.fillStyle='#0b1125';g.fillRect(-w*.1,H*.95,1.2*w,h);
 if(ground)g.drawImage(ground,(w-fw)*.5,z-.056*h,fw,h-z+.093*h);
 shade(g,-w*.1,z-.09*h,w*1.2,h-z+.14*h,[[0,'#070f2900'],[.25,'#13213e6c'],[.62,'#0b0e234c'],[1,'#050a22ab']]);
 g.restore();
 // A bank of mist between the mountains and the parapet.
 g.save();g.globalCompositeOperation='screen';
 for(let i=0;i<3;i++){
  const flow=l.still?0:sin(t*.29+i);
  glow(g,w*(i*.38+.13+flow*.115),z+h*.007,w*.36,color,.095+.02*sin(i+t*.74),.14)
 }
 g.restore();
 g.save();plane(g,w,h,l,.68,.92);
 const ph=(compact?.446:.677)*h;
 const offset=w*.029;
 g.globalAlpha=.91;
 prop(g,images.sides,sides[c],offset,z+.036*h,ph,false);
 prop(g,images.sides,sides[c],w-.014*w,z+.082*h,ph*.82,true);
 g.restore();
 // Cool recess behind the actors, soft atmospheric depth at both wings.
 g.save();
 const edge=g.createLinearGradient(0,0,w,0);
 for(const [q,v] of [[0,.46],[.26,.22],[.5,.02],[.73,.22],[1,.46]])edge.addColorStop(q,'rgba(5,10,30,'+v+')');
 g.fillStyle=edge;g.fillRect(0,0,w,h);
 shade(g,0,0,w,h,[[0,'#04091ecb'],[.16,'#04091e26'],[.53,'#07092817'],[.76,'#0a102b32'],[1,'#02051a6f']]);
 if(big){g.globalCompositeOperation='screen';glow(g,w*.768,h*.55,h*.56,color,.23)}
 g.restore()
}
function front(g,w,h,c,t,l,compact){
 const im=images.foreground;if(!ready(im))return;
 g.save();plane(g,w,h,l,1.62,1.46);
 const H=min(w*.238,h*(compact?.228:.32));
 g.globalAlpha=.95;
 prop(g,im,close[c],-.06*H,h+.195*H,H);
 prop(g,im,close[c],w+.14*H,h+.36*H,H*1.01,true);
 g.restore();
 shade(g,0,h*.87,w,h*.13,[[0,'#02071900'],[1,'#040516bd']]);
 if(l.still)return;
 // Close petals, flakes, bubbles and embers drift at a different focal depth.
 g.save();
 for(let i=0;i<10;i++){
  const q=(i*.61803+t*(.048+(i%5)*.009))%1,fall=c===2||c===0||c===3||c===4;
  const px=w*(.5+.47*sin(5.92*i+t*.19)+.026*cos(q*21))+l.drift*1.42,py=h*(fall?q:1-q);
  const size=min(h,w)*(.005+.002*(i%4));
  g.globalAlpha=sin(q*PI)*(.31+.2*cos(t+i*.5)**2);
  if(c===8||c===1){
   g.strokeStyle='#b0faff';g.lineWidth=.9;g.beginPath();g.arc(px,py,size,0,T);g.stroke();
   g.fillStyle='#b1ffff';g.fillRect(px-.47*size,py-.67*size,1.3,1.3)
  }else if(fall&&c!==2){
   g.save();g.translate(px,py);g.rotate(t*1.5+i);g.scale(1,cos(t*2+i));
   g.fillStyle=c===0?'#98e06d':c===3?'#ff96bb':'#ffc070';
   g.beginPath();g.moveTo(-1.8*size,0);g.quadraticCurveTo(0,-1.5*size,size,0);g.quadraticCurveTo(0,size,-1.8*size,0);g.fill();g.restore()
  }else{
   glow(g,px,py,size*3,colors[c],.53);
   g.fillStyle=c===5?'#ffb259':'#fff9ec';g.fillRect(px,py,size*.8,size*1.2)
  }
 }
 g.restore()
}
return {prepare,lens,plane,back,front,glow,colors}
})();
