/* HYPERWAY · hand-built rear projections. The same body panels move in
   perspective with the steering angle, including the glazing and wheels. */
window.Cars = (() => {
  'use strict';
  const sprites = new Map();
  const paint = [
    // deep shade, side, base, edge, sun, accent
    ['#590e31','#aa102e','#ee1c32','#ff6745','#ffddb3','#f42941'],
    ['#102964','#0662a1','#05bee7','#53f8ff','#e0ffff','#ff4785'],
    ['#8d3a21','#e58015','#ffbc10','#ffe253','#ffffbf','#ffd432'],
    ['#343355','#8394b7','#dadeee','#f2ffff','#fff','#4e68e9'],
    ['#430d54','#970a86','#ec2fbc','#ff8ad8','#fff1fd','#68f2ff'],
    ['#15505c','#369a42','#93e42a','#caff52','#ffffc0','#ffbd24'],
    ['#7a1923','#cd341d','#ff7116','#ffb82b','#fff3b0','#fbfaff'],
    ['#190e61','#222895','#325bfc','#56a6ff','#cbfeff','#ff8540'],
    ['#15162b','#313652','#595f7c','#959aba','#dbe1ff','#14f9bd']
  ];
  const families = [0,1,2,0,1,2,1,0,2];
  const ink='#0d0d1d', dark='#1b1b31', rubber='#1c1c2d', steel='#7382a0', light='#dce5ff';
  const get = (model, turn=0, brake=false) => {
    const n = Math.abs(model|0) % paint.length;
    const steps = n < 3 ? 4 : 2;
    const yaw = Math.round(Math.min(1,Math.max(-1,+turn||0))*steps)/steps;
    const id = (n*32) + (yaw+1)*8 + (brake ? 1 : 0);
    if (!sprites.has(id)) sprites.set(id, assemble(n, yaw, !!brake));
    return sprites.get(id);
  };
  function assemble(n, yaw, brake) {
    const cv=document.createElement('canvas');
    cv.width=448; cv.height=224;
    const ctx=cv.getContext('2d'), turn=Math.abs(yaw);
    ctx.translate(224,0);
    if(yaw<0)ctx.scale(-1,1);
    ctx.lineCap='round';
    ctx.lineJoin='round';
    const type=families[n], wedge=type===0, aero=type===1;
    const [shade,side,base,edge,sun,accent]=paint[n];
    const wing=n===0||n===1||n===4||n===6||n===8;
    const stripes=n===2||n===7||n===8||n===3;
    const roofWidth=[111,115,120][type];
    const pillarWidth=[156,143,155][type];
    const belt=[96,92,103][type];
    const darkGlass='#171934';
    // y is the screen elevation in a neutral pose. z covers the wheelbase.
    const X = (x,z=0)=>(x*(1-.20*z)+124*turn*(z-.30))*(1-.104*turn);
    const Y = (x,y)=>y+turn*(2-x*.028-.146*Math.max(0,y-169));
    function path(points,fill,stroke,width) {
      ctx.beginPath();
      for(let i=0;i<points.length;i++){
        const [x,y,z]=points[i];
        if(i===0)ctx.moveTo(X(x,z),Y(x,y));else ctx.lineTo(X(x,z),Y(x,y));
      }
      if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
    }
    const poly=(p,c,s=null,w=2)=>path(p,c,s,w);
    const line=(p,c,w=2)=>path(p,null,c,w);
    const flip=p=>p.map(([x,y,z])=>[-x,y,z]);
    const pair=(p,...style)=>{poly(p,...style);poly(flip(p),...style)};
    const lines=(p,...style)=>{line(p,...style);line(flip(p),...style)};
    const body=(p,...style)=>poly([...flip(p).reverse(),...p],...style);
    const seam=(p,...style)=>line([...flip(p).reverse(),...p],...style);
    const grad=(y1,y2,...colors)=>{
      const g=ctx.createLinearGradient(0,y1,0,y2);
      colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
      return g;
    };
    function oval(x,y,rx,ry,c,z=0,s=null,w=2) {
      ctx.beginPath();
      ctx.ellipse(X(x,z),Y(x,y),rx*(1-.104*turn),ry,-.028*turn,0,Math.PI*2);
      if(c){ctx.fillStyle=c;ctx.fill()}
      if(s){ctx.strokeStyle=s;ctx.lineWidth=w;ctx.stroke()}
    }
    function flare(x,y,r,c,z=0) {
      const xx=X(x,z),yy=Y(x,y),g=ctx.createRadialGradient(xx,yy,0,xx,yy,r);
      g.addColorStop(0,c+'c5');g.addColorStop(.48,c+'53');g.addColorStop(1,c+'00');
      ctx.fillStyle=g;ctx.fillRect(xx-r,yy-r,r*2,r*2);
    }
    const chrome=grad(178,201,'#99b2d9','#f6ffff','#8391a8','#20233b','#75849d');
    function wheel(x,z,y,r) {
      const rx=(4+turn*10)*r/37;
      oval(x,y,rx,r,ink,z);
      if(!turn)return;
      oval(x,y,rx*.71,r*.76,'#47526c',z);
      oval(x,y,rx*.62,r*.69,dark,z);
      oval(x,y,rx*.46,r*.54,'#0c0a18',z);
      oval(x+1,y,rx*.32,r*.28,side,z);
      oval(x+1,y,rx*.18,r*.18,light,z);
    }
    // Square shoulders, soft contact edge, cut grooves on both rear tires.
    for(const s of [-1,1]){
      const p=[[114,155,.07],[194,139,.12],[205,170,.14],[198,210,.125],[191,220,.12],[125,220,.12],[116,215,.10]];
      poly(s>0?p:flip(p),grad(174,220,ink,rubber,'#151220',ink),ink,3);
      for(const x of [132,151,168,186]){
        const track=[[s*x,184,.1],[s*(x+1),203,.112],[s*(x-1),217,.12]];
        line(track,ink,4);
        line(track.map(([x,y,z])=>[x+2,y,z]),'#292537',1.4);
      }
      for(let j=0;j<3;j++)line([[124*s,203+j*6,.106],[143*s,208+j*6,.114]],'#0f101e',2);
    }
    if(turn) {
      // The far wheel and door appear progressively as the nose turns.
      const z=.82;
      poly([[158,106,.02],[199,72,.44],[195,69,.78],[188,82,.96],[178,131,.99],[163,149,.73],[160,178,.12]],ink,ink,3);
      wheel(194,z,132,32);
      poly([[180,91,.02],[200,75,.4],[196,64,.76],[190,70,.96],[190,93,.99],[186,108,.96],[203,99,.88],[206,98,.80],[207,115,.72],[201,147,.68],[201,180,.18],[179,164,.08]],grad(72,167,edge,base,side,shade),ink,3);
      poly([[189,87,.22],[198,80,.73],[193,76,.95],[196,88,.92],[199,91,.77],[203,104,.47],[199,136,.26]],base);
      line([[192,86,.07],[199,72,.61],[192,69,.91]],sun,3);
      line([[201,161,.31],[204,141,.68],[204,110,.73]],side,5);
      line([[201,170,.30],[205,145,.68]],edge,4);
      line([[208,106,.73],[199,86,.68],[195,81,.69]],shade,2);
      poly([[197,112,.28],[201,102,.54],[198,137,.43],[199,158,.28]],shade);
      poly([[198,116,.29],[200,108,.48],[196,137,.39],[199,158,.3]],ink);
      wheel(201,.155,181,35);
    }
    // Lower sill and diffuser.
    const fender=type===2?203:205;
    body([[92,113],[fender,131],[197,168],[187,190],[117,200],[85,207],[30,208]],ink,ink,3);
    body([[34,168],[177,175],[171,193],[106,197],[75,202],[16,204]],grad(186,204,'#101022','#313348',ink),ink,2);
    seam([[32,203],[76,202],[105,196],[141,195]],'#464257',1.5);
    for(let x=19;x<79;x+=17)pair([[x,182],[x+5,184],[x+8,203],[x+1,206]],ink);
    if(aero)lines([[25,207],[81,205],[121,197]],accent,3);
    // C pillars and mirror pods.
    if(turn){
      poly([[roofWidth-8,11,.60],[roofWidth+19,18,.65],[170,66,.76],[175,76,.71],[151,87,.25],[130,57,.32]],edge,ink,3);
      poly([[119,18,.59],[139,29,.63],[157,65,.74],[147,66,.48],[144,59,.37]],darkGlass,ink,3);
      poly([[137,35,.629],[154,60,.725],[153,47,.66],[146,39,.62]],'#5c7fb2');
      line([[137,27,.574],[147,63,.548]],ink,5);
      line([[145,67,.4],[166,68,.73]],sun,2);
    }
    pair([[128,71,.46],[171,63,.52],[182,61,.52],[179,71,.52],[134,84,.44]],ink,ink,2);
    pair([[171,64,.52],[174,55,.53],[187,51,.54],[209,50,.55],[214,53,.55],[212,63,.55],[201,67,.55],[177,67,.52]],base,ink,3);
    pair([[177,62,.52],[182,56,.53],[209,54,.55],[207,60,.55],[200,64,.55]],dark,ink,1.5);
    lines([[178,56,.53],[188,52,.54],[208,51,.55]],sun,2);
    // The roof arc.
    const rw=roofWidth,pw=pillarWidth;
    body([[42,7,.60],[rw-14,10,.59],[rw+2,15,.56],[rw+11,25,.51],[pw+9,76,.29],[pw+16,88,.26],[142,109,.18],[37,112,.15]],grad(7,98,sun,edge,base,edge,side),ink,4);
    body([[47,12,.59],[rw-12,13,.58],[rw+2,18,.55],[rw-8,22,.53],[62,18,.54]],base);
    seam([[50,8,.6],[rw-20,11,.59],[rw-5,14,.57]],sun,2.4);
    lines([[rw+8,23,.52],[pw+7,76,.30]],shade,3);
    lines([[rw+5,24,.52],[pw+2,72,.30]],sun,2);
    if(stripes){
      pair([[5,6,.6],[35,7,.60],[39,25,.51],[5,25,.51]],n===7?accent:dark);
      lines([[40,8,.6],[44,25,.51]],ink,2);
    }
    if(n===6){
      body([[36,3,.61],[47,15,.57],[21,15,.56]],base,ink,3);
      body([[34,6,.61],[40,12,.57],[24,12,.56]],ink);
    }
    if(n===4||n===5)body([[55,9,.60],[rw-18,12,.59],[rw,21,.54],[70,23,.54]],dark);
    const rack=pw-16;
    const wind=[[39,19,.54],[rw-9,22,.52],[rw-1,28,.49],[rack,71,.29],[rack-6,77,.27],[44,79,.26]];
    body(wind,grad(18,77,'#6987ae','#394673','#252445','#141529'),ink,4);
    seam([[35,20,.54],[rw-10,23,.52],[rw-4,28,.49]],'#aec0de',2);
    pair([[rw-6,29,.49],[rack-2,67,.30],[rack-18,62,.32]],'#0d1023');
    poly([[-rw+21,25,.51],[-rw+51,25,.51],[-rack+62,67,.31],[-rack+12,68,.31]],'#f2f3ff1d');
    poly([[-rw+60,25,.51],[-rw+40,64,.34],[-rw+48,62,.35],[-rw+74,25,.51]],'#bcccee24');
    if(n===0||n===7) {
      // Slats progressively open toward the viewer.
      for(let i=0;i<5;i++){
        const w=rw-6+i*7,y=29+i*9.6,z=.49-i*.048;
        body([[w*.42,y,z],[w,y+2,z],[w+4,y+8,z-.019],[w*.54,y+6,z-.02]],'#141427',ink,2);
        seam([[w*.43,y,z],[w,y+2,z]],i<2?'#7686a5':'#434866',2.3);
      }
    } else {
      if(aero){
        lines([[96,28,.50],[-40,76,.27]],'#0a1025',7);
        lines([[96,28,.50],[-40,76,.27]],'#b7e6ff60',3);
      }
      for(const x of [-65,65]){
        poly([[x-28,77,.27],[x-23,49,.39],[x-15,44,.41],[x+15,44,.41],[x+23,49,.39],[x+28,77,.27]],'#0e1124be');
        line([[x-14,46,.40],[x+14,46,.40]],'#596285',2);
      }
      for(let y=33;y<77;y+=10)line([[-rw+5-(y-30)*.45,y,.47-(y-30)*.005],[rw-5+(y-30)*.45,y,.47-(y-30)*.005]],'#f3e4ff20',1.2);
    }
    // Sculpted rear quarters.
    body([[49,80,.25],[135,77,.28],[158,69,.32],[183,73,.29],[199,83,.18],[fender,101,.07],[fender,151,.02],[192,180,.04],[166,184,.02],[129,184,.02],[116,179,.01],[64,177],[33,181]],grad(75,184,edge,base,base,side,shade),ink,4);
    pair([[137,79,.27],[156,71,.31],[183,75,.28],[196,84,.18],[167,81,.21],[149,87,.17]],edge);
    lines([[148,77,.27],[160,72,.31],[178,74,.28]],sun,3);
    pair([[146,82,.23],[184,80,.24],[202,99,.08],[202,150,.02],[189,169,.02],[178,144],[189,109,.05]],side);
    lines([[180,78,.25],[196,87,.15],[202,102,.06],[202,130,.03]],edge,3);
    pair([[121,88,.21],[149,80,.26],[189,105,.05],[182,113,.04],[131,99,.11]],base);
    body([[80,80,.25],[140,80,.26],[169,belt,.07],[140,belt+12,.01],[79,belt+12,.01]],grad(78,belt+10,edge,base,side));
    if(stripes){
      pair([[6,79,.26],[40,79,.26],[47,108,.02],[6,108,.02]],n===7?accent:dark);
      lines([[45,79,.26],[52,108,.02]],ink,2);
    }
    lines([[141,80,.26],[162,belt,.07],[155,belt+10,.02]],shade,2.2);
    if(aero||n===0) {
      for(let i=0;i<4;i++){
        const x=81+13*i;
        pair([[x,83,.21],[x+8,83,.21],[x+15,94,.09],[x+7,94,.09]],shade);
        lines([[x+7,94,.09],[x+15,94,.09]],edge,1.4);
      }
    }
    seam([[49,104,.03],[157,104,.03],[184,106,.03],[196,111,.03]],sun,2.2);
    // Three lamp housings, all drawn on the same bumper rail.
    const lit=brake?'#fff8dc':'#ffbc90', red=brake?'#ff3719':'#fb183e';
    if(wedge){
      body([[30,111],[159,111],[192,113],[188,149],[173,155],[50,155]],grad(110,156,ink,dark,ink),ink,3);
      for(let y=117;y<153;y+=6)line([[-175,y],[175,y]],'#3d3448',1.8);
      for(const s of [-1,1])for(const x of [91*s,138*s]){
        oval(x,132,21,19,'#080818',0,'#615565',1.5);
        oval(x,132,17,15.5,'#8f0625');
        oval(x,132,15,13.5,red);
        oval(x,132,11,9.8,brake?'#ffceb0':'#800022');
        oval(x,132,9,8,brake?'#ff4127':'#b20122');
        oval(x,129,6,3,lit);
        line([[x-11,126],[x-7,122],[x+4,121]],brake?'#fff':'#ff8d76',2.5);
        line([[x-9,142],[x-3,144],[x+7,143]],'#ff5940',1.6);
      }
      pair([[166,118],[185,119],[182,133],[166,133]],'#ff6d21',ink,2);
      lines([[169,121],[183,122]],'#ffe590',2);
      pair([[166,134],[182,134],[179,145],[166,146]],'#b9c6e2',ink,2);
    } else if(aero){
      body([[38,117],[84,112],[170,101],[196,101],[192,130],[174,139],[85,149],[64,141],[35,142]],dark,ink,4);
      pair([[71,119],[189,106],[187,123],[170,134],[97,143]],'#6e0935');
      lines([[78,121],[186,108],[181,121],[166,131],[99,140],[90,134],[165,125]],red,5.8);
      lines([[87,120],[183,109],[180,117]],lit,2.2);
      lines([[110,138],[164,131]],lit,2);
      pair([[158,114],[177,113],[168,121],[143,124]],'#e9f2ff');
      line([[-73,121],[73,121]],brake?lit:side,2.5);
      lines([[93,143],[172,135],[189,127]],ink,2);
    } else {
      body([[38,109],[177,106],[193,109],[191,144],[176,154],[33,153]],ink,ink,3);
      body([[44,115],[177,112],[185,114],[182,141],[167,149],[35,148]],'#341633');
      for(const x of [77,114,151]){
        pair([[x+6,115],[x+33,115],[x+23,145],[x-4,145]],red,ink,2.5);
        pair([[x+11,121],[x+25,121],[x+20,139],[x+5,139]],brake?'#ff6740':'#9a0a2b');
        lines([[x+24,117],[x+8,117],[x+1,141]],lit,2.5);
        lines([[x+10,137],[x+18,137]],'#ffbf75',2.5);
      }
    }
    // Custom ray emblem.
    body([[11,123],[21,131],[11,140]],ink);
    lines([[18,127],[6,129],[0,136]],n===8?accent:light,3);
    lines([[6,125],[0,123]],accent,2);
    // Lower valance.
    body([[60,153],[126,151],[180,145],[197,139],[201,147],[194,175],[180,185],[144,189],[123,185],[66,181],[51,187],[26,188]],grad(145,187,edge,base,side,shade),ink,3);
    if(stripes)pair([[6,153],[46,153],[49,185],[6,185]],n===7?accent:dark);
    seam([[29,155],[123,153],[181,147],[194,142]],edge,3);
    pair([[52,159],[122,157],[174,149],[183,153],[149,156],[128,172],[49,171]],base);
    if(wedge) {
      pair([[128,165],[188,154],[178,179],[140,180]],dark,ink,3);
      lines([[137,169],[180,161]],steel,1.8);
      lines([[139,174],[178,168]],'#575168',1.8);
      lines([[141,180],[179,178],[188,158]],edge,2.3);
      lines([[146,155],[178,150]],brake?lit:'#ff3c33',3);
    } else if(aero) {
      pair([[126,181],[149,158],[192,145],[179,184],[155,186]],shade,ink,3);
      pair([[135,180],[152,161],[186,151],[176,180]],ink);
      lines([[136,184],[181,184],[192,155]],edge,3.2);
      lines([[144,179],[154,168],[178,159]],accent,2);
      pair([[52,174],[68,159],[109,158],[64,164]],side);
      lines([[55,172],[68,160],[131,156]],edge,2);
    } else {
      pair([[50,176],[181,167],[190,165],[183,180],[57,186]],shade);
      lines([[56,177],[179,168],[193,163]],sun,2.5);
      pair([[136,165],[139,155],[177,151],[176,161]],ink,ink,2);
      lines([[143,159],[173,156]],brake?lit:red,3);
      lines([[60,187],[175,181]],'#78758d',2);
    }
    body([[42,150],[53,155],[46,183],[31,187]],shade,ink,2.5);
    body([[31,152],[38,155],[37,181],[9,182]],'#efebcf',ink,3);
    line([[-34,156],[34,156]],'#6287bb',3);
    for(const x of [-30,30])oval(x,168,1.6,1.6,ink);
    const digits=['111101101101111','010110010010111','111001111100111',
      '111001111001111','101101111001001','111100111001111','111100111101111',
      '111001001010010','111101111101111','111101111001111'];
    const plate=['963','963','963','305','407','518','602','719','824'][n];
    for(let j=0;j<3;j++)for(let k=0;k<15;k++)if(digits[plate[j]][k]==='1'){
      const x=-23+j*17+(k%3)*4.15,y=159+Math.floor(k/3)*4;
      const pixel=[[x,y],[x+4.6,y],[x+4.6,y+4.4],[x,y+4.4]];
      poly(yaw<0?flip(pixel):pixel,ink);
    }
    // Exhaust tips sit at the boost effect anchors.
    for(const s of [-1,1]){
      const x=s*95;
      if(type===2){
        pairTip(x);
      }else{
        oval(x,189,21,13,chrome,0,ink,3);
        oval(x,190,15.5,8.8,ink);
        oval(x,192,11,4.8,'#402238');
        line([[x-11,181],[x+4,179],[x+11,181]],'#fff6eb',2);
      }
    }
    function pairTip(x){
      poly([[x-24,181],[x+24,181],[x+19,200],[x-19,200]],chrome,ink,3);
      poly([[x-18,185],[x+18,185],[x+14,195],[x-14,195]],ink);
      line([[x-18,182],[x+18,182]],'#fff1d2',2);
    }
    // The wing is independent of the deck and moves forward with the body.
    const wingY=[68,37,0,0,54,0,62,0,72][n];
    if(wing){
      const y=wingY;
      const blade=aero||n===8?dark:base;
      pair([[87,99,.06],[105,y+8,.10],[118,y+8,.10],[114,100,.06]],ink,ink,2.5);
      lines([[96,96,.06],[109,y+12,.1]],steel,2);
      pair([[77,101,.05],[87,95,.07],[121,95,.07],[126,101,.05]],dark,ink,2);
      body([[88,y-1,.15],[198,y-6,.17],[207,y+2,.12],[199,y+11,.08],[102,y+17,.05],[64,y+17,.05]],ink,ink,3);
      body([[110,y+1,.14],[198,y-4,.17],[204,y+1,.13],[195,y+5,.10],[109,y+10,.07],[45,y+10,.07]],blade);
      seam([[91,y,.14],[198,y-5,.17]],aero?steel:sun,2.5);
      seam([[64,y+12,.07],[140,y+10,.08],[199,y+6,.10]],aero?edge:side,3.4);
      if(aero||n===8) {
        pair([[181,y-12,.2],[206,y-9,.18],[211,y+19,.08],[182,y+21,.07],[174,y+12,.09]],shade,ink,3);
        lines([[181,y-10,.2],[204,y-7,.18],[208,y+13,.09]],edge,3);
        lines([[188,y+13,.10],[202,y+9,.12]],accent,3);
      }
      if(brake)line([[-43,y+14,.06],[43,y+14,.06]],lit,3.7);
    }else{
      body([[107,91,.13],[183,87,.18],[192,95,.09],[184,101,.06],[93,103,.04],[25,103,.04]],n===2||n===7?ink:shade,ink,2);
      seam([[128,94,.11],[180,91,.16]],n===2?steel:edge,3);
      if(brake)line([[-33,101,.06],[33,101,.06]],lit,3);
    }
    // Ambient tail light and brake bloom.
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=brake ? .68 : .27;
    for(const s of [-1,1]){
      const y=[132,124,128][type];
      flare(119*s,y,brake?69:48,'#f50719');
      flare(159*s,y-2,brake?45:26,'#fb3623');
      if(brake){
        flare(86*s,y+2,40,'#ff4222');
        line([[s*52,y+2],[s*188,y-1]],'#ff29358a',2.1);
      }
    }
    if(brake)flare(0,wing?wingY+14:102,40,'#ef2220',.06);
    return cv;
  }
  return Object.freeze({get});
})();
