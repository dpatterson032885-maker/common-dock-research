/* Coordinates are centered on the table. Each seat faces into its own local -Y. */
const Arena = (() => {
  'use strict';
  const R = 13, DT = 1/120, H = DT/2, MAX_SPEED = 1120;
  const c = [1,0,-1,0], s = [0,1,0,-1];
  const world = (seat,x,y) => ({x:c[seat]*x-s[seat]*y, y:s[seat]*x+c[seat]*y});
  const local = (seat,x,y) => ({x:c[seat]*x+s[seat]*y, y:-s[seat]*x+c[seat]*y});
  const segment = (a,b,r) => ({x:a.x,y:a.y,x2:b.x,y2:b.y,r});
  const half = [[245,245],[245,422],[239,443],[232,464],[208,493],[78,570],[76,590]];
  const outline = [...half.map(([x,y])=>({x:-x,y})),...half.map(([x,y])=>({x,y})).reverse()];
  const walls = [], slings = [], slingR = 6;
  for(let i=1;i<outline.length;i++) if(i!==half.length) walls.push(segment(outline[i-1],outline[i],6));
  for (const k of [-1,1]) {
    walls.push({x:239*k,y:443,x2:146*k,y2:477,r:6});
    slings.push([{x:166*k,y:324},{x:180*k,y:404},{x:108*k,y:440}]);
  }
  const gate = {x:-100,y:556,x2:100,y2:556,r:7};
  const wing = {walls,outline,slings,slingR,gate};
  const clamp = (n,a,b) => Math.min(b,Math.max(a,n));
  const rails = [], tri = [];
  function rotLine(i,l) {
    const a=world(i,l.x,l.y), b=world(i,l.x2,l.y2);
    return segment(a,b,l.r);
  }
  for(let i=0;i<4;i++){
    rails.push(walls.map(l=>rotLine(i,l)));
    tri.push(slings.map(points=>points.map((p,j)=>rotLine(i,segment(p,points[(j+1)%3],slingR)))));
  }
  function create(options={}) {
    let seed=(options.seed??0x12347)>>>0;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const players=[], balls=[], bumpers=[], stars=[], flippers=[];
    const game = {t:0,players,balls,bumpers,stars,flippers,winner:null,
                  bots:Array.from(options.bots||[false,true,true,true]),
                  endless:!!options.endless,step};
    const send=(type,seat,b,data)=>{if(options.onEvent)options.onEvent({type,seat,x:b.x,y:b.y,id:b.id,...data})};
    function addBumper(x,y,r,seat=-1) {bumpers.push({x,y,r,seat,flash:0})}
    function place(b,seat,delay,start) {
      const offset=start?[-46,21,62,-33][seat]:random()*130-65;
      const p=world(seat,offset,start?[381,360,389,398][seat]:363);
      const v=world(seat,(random()-.5)*340,-660-random()*105);
      Object.assign(b,p,{vx:v.x,vy:v.y,delay,owner:seat,through:-1,slow:0,cool:0,rail:0,hit:0,stall:0,ax:p.x,ay:p.y});
    }
    addBumper(0,0,42);
    for(const side of [-1,1])for(const j of [-1,1])addBumper(side*106,j*106,33);
    for(let seat=0;seat<4;seat++){
      players.push({lives:3,score:0,guard:0,mask:0,slings:[0,0],hold:[0,0],rest:[0,0],reaction:0});
      const b={id:seat};
      place(b,seat,0,true);
      balls.push(b);
      for(const side of [-1,1]) {
        const p=world(seat,side*110,266);
        addBumper(p.x,p.y,23,seat);
        const f={seat,side,...world(seat,146*side,477),r:12,up:0};
        positionFlipper(f,0);
        flippers.push(f);
      }
      for(const d of [175,326])stars.push({...world(seat,0,d),seat,cooldown:0,r:14});
    }
    function positionFlipper(f,target) {
      const oldX=f.x2, oldY=f.y2;
      f.up = clamp(f.up + (target ? H/.073 : -H/.12),0,1);
      const a=(25-58*f.up)*Math.PI/180;
      const d=world(f.seat,-f.side*120*Math.cos(a),120*Math.sin(a));
      f.x2=f.x+d.x; f.y2=f.y+d.y;
      f.vx=(f.x2-(oldX??f.x2))/H; f.vy=(f.y2-(oldY??f.y2))/H;
    }
    function autopilot(i,p) {
      p.reaction-=DT;
      for(let j=0;j<2;j++){
        p.hold[j]-=DT; p.rest[j]-=DT;
      }
      if(p.reaction<=0) {
        p.reaction=.041+.044*random();
        for(const b of balls){
          if(b.delay>0||b.through===i)continue;
          const y=-s[i]*b.x+c[i]*b.y;
          if(y<325||y>535)continue;
          const dy=-s[i]*b.vx+c[i]*b.vy;
          if(dy<-45)continue;
          const x=c[i]*b.x+s[i]*b.y, dx=c[i]*b.vx+s[i]*b.vy;
          const time=.05+.05*random();
          const pred=x+dx*time, distance=Math.abs(pred);
          if(distance>156||y+dy*time < 432 + (145-distance)*.29)continue;
          for(let j=0;j<2;j++) {
            if(p.rest[j]>0 || (j===0?pred:-pred)>20)continue;
            if(random()<.185) {p.rest[j]=.18;continue}
            p.hold[j]=.084+.065*random();
            p.rest[j]=p.hold[j]+.092+.056*random();
          }
        }
      }
      return (p.hold[0]>0?1:0)|(p.hold[1]>0?2:0);
    }
    // Closest contact on a capsule. The surface velocity of a rotating
    // flipper varies linearly from the hinge to the free end.
    function lineHit(b,l,kind,i,j) {
      const dx=l.x2-l.x,dy=l.y2-l.y;
      const u=clamp(((b.x-l.x)*dx+(b.y-l.y)*dy)/(dx*dx+dy*dy),0,1);
      const nx=b.x-(l.x+u*dx),ny=b.y-(l.y+u*dy);
      const rad=l.r+R,d2=nx*nx+ny*ny;
      if(d2>=rad*rad)return;
      const d=Math.sqrt(d2)||.0001,x=nx/d,y=ny/d;
      b.x+=x*(rad-d+.01);b.y+=y*(rad-d+.01);
      const v=b.vx*x+b.vy*y;
      if(kind===2){
        const surface=(l.vx*x+l.vy*y)*u;
        if(v>=surface)return;
        const impulse=Math.min(1900,(surface-v)*(l.up>0&&l.up<1?1.5:1.39));
        b.vx+=x*impulse;b.vy+=y*impulse;
        const inward=s[i]*x-c[i]*y;
        if(inward>.15 && (surface>55||v<-130)) {
          b.owner=i;
          if(surface>55) {
            // A coil supplies a small inward kick even near the hinge.
            const boost=Math.max(0,525+s[i]*-b.vx+c[i]*b.vy);
            b.vx+=s[i]*boost; b.vy-=c[i]*boost;
          }
          if(b.hit<=0){send('hit',i,b,{power:Math.abs(surface-v)});b.hit=.095}
        }
      } else if(v<0) {
        const spring=kind===1&&b.cool<=0;
        const impulse=spring?Math.max(-1.93*v,360-v):-1.84*v;
        b.vx+=x*impulse;b.vy+=y*impulse;
        if(spring){
          b.cool=.095;players[i].slings[j]=.2;
          players[b.owner].score+=25;
          send('sling',b.owner,b,{points:25,wing:i,side:j});
        } else if(kind===0&&v<-95&&b.rail<=0) {send('wall',i,b);b.rail=.08}
      }
    }
    function collect(b) {
      for(const a of stars) {
        if(a.cooldown>0)continue;
        const dx=b.x-a.x,dy=b.y-a.y;
        if(dx*dx+dy*dy>(a.r+R)*(a.r+R))continue;
        players[b.owner].score+=250;
        a.cooldown=4;send('star',b.owner,b,{points:250,x:a.x,y:a.y});
      }
      for(const a of bumpers) {
        const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy,limit=R+a.r;
        if(d2>=limit*limit)continue;
        const d=Math.sqrt(d2)||.001,nx=dx/d,ny=dy/d;
        b.x+=nx*(limit-d+.01); b.y+=ny*(limit-d+.01);
        const v=nx*b.vx+ny*b.vy;
        if(v>=0)continue;
        const kick=Math.max(395,Math.min(780,135-v*.85))-v;
        // Slightly different rebound angles avoid closed orbits.
        const spin=70*(random()-.5);
        b.vx+=nx*kick-ny*spin; b.vy+=ny*kick+nx*spin;
        if(a.flash<.16){
          const points=a.seat===-1?100:50;
          players[b.owner].score+=points;
          send('bumper',b.owner,b,{points,x:a.x,y:a.y});
        }
        a.flash=.2;
      }
    }
    function drain(b,i) {
      const p=players[i], points=b.owner===i?0:500;
      players[b.owner].score+=points;
      if(!game.endless)p.lives--;
      send('drain',i,b,{owner:b.owner,points});
      if(!p.lives) {
        send('out',i,b);
        const active=players.map((q,j)=>q.lives?j:-1).filter(j=>j>=0);
        if(active.length===1) {
          game.winner=active[0];send('win',active[0],b);return;
        }
        i=active[Math.floor(random()*active.length)];
      } else p.guard=2.4;
      place(b,i,1.05,false);
    }
    function move(b) {
      if(b.delay>0){
        b.delay=Math.max(0,b.delay-H);
        if(!b.delay) send('launch',b.owner,b);
        return;
      }
      b.rail-=H; b.cool-=H; b.hit-=H;
      const depth=Math.max(Math.abs(b.x),Math.abs(b.y));
      const i=Math.abs(b.x)>Math.abs(b.y)?(b.x>0?3:1):(b.y>0?0:2);
      const gravity=580*clamp((depth-205)/154,0,1);
      b.vx=(b.vx-s[i]*gravity*H)*(1-.112*H);
      b.vy=(b.vy+c[i]*gravity*H)*(1-.112*H);
      const speed=Math.hypot(b.vx,b.vy);
      if(speed>MAX_SPEED){b.vx*=MAX_SPEED/speed;b.vy*=MAX_SPEED/speed}
      if(speed<(depth<240?130:48)) {
        b.slow+=H;
        if(b.slow>.62){
          b.vx+=270*s[i]+(random()-.5)*300;
          b.vy-=270*c[i]+(random()-.5)*300;
          b.slow=0;
        }
      } else b.slow=0;
      // A long-held paddle can cradle a ball against the lower corner
      // of its sling. Give it a nudge back up the adjacent return lane.
      if((b.x-b.ax)**2+(b.y-b.ay)**2>54*54){
        b.ax=b.x; b.ay=b.y; b.stall=0;
      }else if((b.stall+=H)>1.2){
        const side=c[i]*b.x+s[i]*b.y;
        const outer=Math.abs(side)>=112 && depth>380;
        const upLane=outer && Math.abs(side)>190;
        const kick=world(i,outer?(upLane?20:645*Math.sign(side)):random()*270-135,
                         outer&&!upLane?-275:-665);
        b.vx=kick.x;b.vy=kick.y;b.stall=0;
      }
      b.x+=b.vx*H;b.y+=b.vy*H;
      collect(b);
      if(depth<211)return;
      const p=players[i];
      for(const l of rails[i])lineHit(b,l,0,i);
      if(depth<276)return;
      // Only the inward face of the kicker is live. The other two
      // edges are passive guides into the return lanes.
      for(let j=0;j<2;j++){
        const triangle=tri[i][j];
        lineHit(b,triangle[0],0,i,j);
        lineHit(b,triangle[1],0,i,j);
        lineHit(b,triangle[2],1,i,j);
      }
      const y=c[i]*b.y-s[i]*b.x;
      if(y<372)b.through=-1;
      if((!p.lives||p.guard>0)&&y>=gate.y-gate.r-R) {
        const x=clamp(c[i]*b.x+s[i]*b.y,-72,72);
        const u=world(i,x,gate.y-gate.r-R-.5),v=world(i,(random()-.5)*270-x*1.5,-790);
        b.x=u.x;b.y=u.y;b.vx=v.x;b.vy=v.y;b.through=i;
        send('save',i,b);
      } else if(y>586) {drain(b,i);return}
      if(p.lives && b.through!==i && y>369){
        for(let j=0;j<2;j++)lineHit(b,flippers[i*2+j],2,i,j);
      }
    }
    function collide(a,b) {
      const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;
      if(d2>=4*R*R)return;
      const d=Math.sqrt(d2)||.001,nx=dx/d,ny=dy/d;
      const push=(2*R-d+.01)*.5;
      a.x-=nx*push;a.y-=ny*push;b.x+=nx*push;b.y+=ny*push;
      const v=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
      if(v>=0)return;
      a.vx+=nx*v*.965;a.vy+=ny*v*.965;b.vx-=nx*v*.965;b.vy-=ny*v*.965;
      if(v<-125)send('clack',a.owner,a);
    }
    function step(inputs=[]) {
      if(game.winner!==null)return;
      game.t+=DT;
      for(const a of bumpers)a.flash=Math.max(0,a.flash-DT);
      for(const a of stars)a.cooldown=Math.max(0,a.cooldown-DT);
      for(let i=0;i<4;i++) {
        const p=players[i];
        p.guard=Math.max(0,p.guard-DT);
        for(let j=0;j<2;j++)p.slings[j]=Math.max(0,p.slings[j]-DT);
        const mask=!p.lives?0:game.bots[i]?autopilot(i,p):inputs[i]&3;
        if(mask&~p.mask)send('flip',i,flippers[i*2+(mask&1?0:1)]);
        p.mask=mask;
      }
      for(let h=0;h<2;h++) {
        for(const f of flippers)positionFlipper(f,players[f.seat].mask&(f.side<0?1:2));
        for(let j=0;j<balls.length;j++) {
          const b=balls[j];move(b);
          if(game.winner!==null)return;
          if(!b.delay)for(let k=0;k<j;k++)if(!balls[k].delay)collide(b,balls[k]);
        }
        for(const b of balls){
          const v2=b.vx*b.vx+b.vy*b.vy;
          if(v2>MAX_SPEED*MAX_SPEED){
            const scale=MAX_SPEED/Math.sqrt(v2);
            b.vx*=scale;b.vy*=scale;
          }
        }
      }
    }
    return game;
  }
  return {R,DT,wing,create,world,local};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Arena;
