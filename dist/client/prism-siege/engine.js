/* Prism Siege. All positions and angles are in world space, +Y down. */
const Arena = (() => {
  'use strict';
  const DT=1/120, R=12, B=580, ORBIT=366, PAD=10, THICK=32, CORE=39, INTERVAL=18;
  const Q=Math.PI/2, HALF=62/ORBIT, WIDE=104/ORBIT, RUN=2.18;
  const c=[1,0,-1,0],s=[0,1,0,-1];
  const world=(i,x,y)=>({x:c[i]*x-s[i]*y,y:s[i]*x+c[i]*y});
  const local=(i,x,y)=>({x:c[i]*x+s[i]*y,y:-s[i]*x+c[i]*y});
  const corners=c.map((_,i)=>({...world(i,-B,B),a:(i-1)*Q}));
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const angle=(v,x,y)=>Math.atan2(y,x)+(v===3&&y<0?4*Q:0);
  function create(options={}){
    let seed=(options.seed??0x92ac120d)>>>0;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let n=0;n<4;n++)random();
    const balls=[],players=[],bricks=[],rings=[];
    const game={t:0,players,balls,bricks,bots:Array.from(options.bots||[false,true,true,true]),
      teams:!!options.teams,winner:null,step,snapshot,apply};
    function send(type,seat,b,data){
      if(options.onEvent)options.onEvent({type,seat,x:b.x,y:b.y,id:b.id,owner:b.owner,...data});
    }
    for(let i=0;i<4;i++){
      const k=corners[i];
      players.push({...world(i,67-B,B-67),seat:i,lives:3,mask:0,a:k.a+Q/2,half:HALF,v:0,
        score:0,flash:0,guard:0,boost:0,cool:0,charged:false,
        think:0,target:k.a+Q/2,track:-1,error:0});
      rings[i]=[];
      // Different parity puts a solid inner crystal behind the outer center seam.
      for(const [row,r,n] of [[0,290,10],[1,224,9]]){
        const cells=[];
        for(let j=0;j<n;j++){
          const a=k.a+Q*(j+.5)/n,h=Q/(2*n)-2.5/r;
          const cell={id:bricks.length,seat:i,row,r,a0:a-h,a1:a+h,
            x:k.x+r*Math.cos(a),y:k.y+r*Math.sin(a),alive:true};
          cells.push(cell);bricks.push(cell);
        }
        rings[i].push(cells);
      }
    }
    function launch(){
      const k=corners[Math.floor(random()*4)],a=k.a+.09+random()*(Q-.18);
      const d=Math.atan2(k.y+ORBIT*Math.sin(a),k.x+ORBIT*Math.cos(a));
      const speed=620+Math.min(320,game.t*5.5);
      const b={id:balls.length,x:44*Math.cos(d),y:44*Math.sin(d),vx:speed*Math.cos(d),
        vy:speed*Math.sin(d),owner:-1,pierce:0,safe:-1,push:0,passed:0};
      balls.push(b);
      if(b.id)send('launch',-1,b);
    }
    launch();

    // Bots look briefly ahead, with a fixed aiming error for each approach.
    // They use the same keys, speed limit and recharge delay as human seats.
    function pilot(i,p){
      p.think-=DT;
      if(p.think<=0){
        p.think=.108+.077*random();
        let best=.79,bearing=corners[i].a+Q/2,track=-1;
        for(const b of balls){
          const x=b.x-corners[i].x,y=b.y-corners[i].y,
            v2=b.vx*b.vx+b.vy*b.vy,proj=-x*b.vx-y*b.vy,
            outside=x*x+y*y-(ORBIT+R+PAD)**2;
          if(proj<=0||outside<0)continue;
          const disc=proj*proj-v2*outside;
          if(disc<0)continue;
          const t=(proj-Math.sqrt(disc))/v2;
          if(t>=best)continue;
          const hit=angle(i,x+b.vx*t,y+b.vy*t);
          if(hit<corners[i].a||hit>corners[i].a+Q)continue;
          best=t;bearing=hit;track=b.id;
        }
        if(track!==p.track){
          p.track=track;
          p.error=(random()-.5)*(track===-1 ? .5 : .79);
        }
        p.target=bearing+p.error;
        if(track!==-1 && !p.cool && best<.33 && best>.09 && random()<.18)return 3;
      }
      const delta=p.target-p.a;
      return Math.abs(delta)<.05?0:delta>0?2:1;
    }
    function drive(i,input){
      const p=players[i],k=corners[i];
      for(const key of ['flash','guard','boost','cool'])p[key]=p[key]<=DT+1e-9?0:p[key]-DT;
      if(!p.boost)p.charged=false;
      const mask=!p.lives?0:game.bots[i]?pilot(i,p):input&3;
      if(mask===3 && p.mask!==3 && !p.cool){
        p.boost=1.5;p.cool=8;p.charged=true;
        send('boost',i,{x:k.x+ORBIT*Math.cos(p.a),y:k.y+ORBIT*Math.sin(p.a),id:-1,owner:i});
      }
      p.mask=mask;
      p.half=clamp(p.half+Math.sign(p.boost-.001)*DT*1.1,HALF,WIDE);
      const dir=mask===1?-1:mask===2?1:0;
      p.v+=clamp(dir*RUN-p.v,-DT*46,DT*46);
      const edge=p.half+PAD/ORBIT;
      p.a=clamp(p.a+p.v*DT,k.a+edge,k.a+Q-edge);
      if((p.a===k.a+edge&&p.v<0)||(p.a===k.a+Q-edge&&p.v>0))p.v=0;
    }
    function allied(i,b){return game.teams && b.owner===(i+2)%4}
    function points(i,b,n){
      if(b.owner<0||b.owner===i||allied(i,b))return 0;
      players[b.owner].score+=n;return n;
    }
    function shield(b,i,d,a){
      const p=players[i],k=corners[i],offset=a-p.a;
      // Arc endcaps are round, including for a moving or widening paddle.
      const beyond=Math.max(0,Math.abs(offset)-p.half);
      if((d-ORBIT)**2+2*d*ORBIT*(1-Math.cos(beyond))>(PAD+R)**2)return;
      const x=Math.cos(a),y=Math.sin(a),inward=-b.vx*x-b.vy*y;
      if(inward<=0)return;
      // A one-way field catches incoming shots and lets escaping shots through.
      const tangent=(-b.vx*y+b.vy*x)/Math.hypot(b.vx,b.vy);
      const aim=a+clamp(.55*tangent+.55*offset/p.half+.34*p.v/RUN,-1.10,1.10);
      b.x=k.x+(ORBIT+R+PAD+.01)*x;b.y=k.y+(ORBIT+R+PAD+.01)*y;
      b.owner=i;b.pierce=p.charged?2:0;p.charged=false;
      b.push=b.pierce?186:52;
      const speed=Math.min(1100,Math.hypot(b.vx,b.vy)+b.push);
      b.vx=speed*Math.cos(aim);b.vy=speed*Math.sin(aim);
      p.score+=10;p.flash=.13;
      send('hit',i,b,{pierce:b.pierce,points:10});
    }
    function reflect(b,x,y){
      const dot=b.vx*x+b.vy*y;
      if(dot<0){b.vx-=2*dot*x;b.vy-=2*dot*y}
    }
    // Exact closest point on a thick annular sector, including the radial ends.
    // Pick one contact at a seam so an ordinary shot breaks only one tile.
    function crystal(b,i,d,a,dx,dy){
      const cells=rings[i][d>257?0:1],r=cells[0].r;
      if(Math.abs(d-r)>THICK/2+R||b.passed===r)return;
      // Friendly shots that enter a breach can leave through the back of
      // a friendly row. Otherwise a core and intact tiles can trap them.
      if(allied(i,b)&&d<r&&dx*b.vx+dy*b.vy>0){b.passed=r;return}
      const index=Math.floor((a-corners[i].a)/Q*cells.length);
      let best=R*R,cell,nx,ny;
      for(let j=Math.max(0,index-1);j<=Math.min(index+1,cells.length-1);j++){
        const h=cells[j];if(!h.alive)continue;
        const t=clamp(a,h.a0,h.a1),u=Math.cos(t),v=Math.sin(t);
        const l=clamp(dx*u+dy*v,r-THICK/2,r+THICK/2);
        const x=dx-u*l,y=dy-v*l,z=x*x+y*y;
        if(z<best){best=z;cell=h;nx=x;ny=y}
      }
      if(!cell)return;
      if(!allied(i,b)){
        cell.alive=false;
        send('brick',i,b,{brick:cell.id,x:cell.x,y:cell.y,points:points(i,b,50),pierce:b.pierce});
        // A shot clipping the seam spends only one charge on this layer.
        if(b.pierce){b.pierce--;b.passed=r;return}
      }
      const len=Math.sqrt(best);
      if(len>1e-7){nx/=len;ny/=len}
      else{nx=Math.cos(a);ny=Math.sin(a)}
      b.x+=nx*(R-len+.01);b.y+=ny*(R-len+.01);
      reflect(b,nx,ny);
    }
    function impact(b,i){
      const p=players[i],k=corners[i],dx=b.x-p.x,dy=b.y-p.y;
      if(b.safe===i||dx*dx+dy*dy>(CORE+R)**2)return;
      // Eject along the open side of this corner, even for a rear strike.
      // Ignore this core until the comet has cleared it.
      const a=k.a+Q/2+.46*(random()-.5),v=Math.hypot(b.vx,b.vy);
      b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;b.safe=i;b.pierce=0;
      if(p.guard||allied(i,b))return;
      p.guard=1.35;p.lives--;p.flash=.32;
      send('core',i,b,{x:p.x,y:p.y,points:points(i,b,500),lives:p.lives});
      if(p.lives)return;
      p.mask=0;p.boost=0;p.charged=false;
      for(const row of rings[i])for(const h of row)h.alive=false;
      send('out',i,b,{x:p.x,y:p.y});
      const alive=players.filter(q=>q.lives);
      const winner=alive[0].seat;
      if(alive.length===1||(game.teams&&alive.every(q=>(q.seat&1)===(winner&1)))){
        game.winner=winner;send('win',winner,b);
      }
    }
    function move(b){
      // Softened gravity curves glancing approaches. The speed envelope keeps
      // launches playable and prevents low-speed orbits around the center.
      const rr=b.x*b.x+b.y*b.y+110*110;
      const pull=DT*2.24e7/(rr*Math.sqrt(rr));
      b.vx-=pull*b.x;b.vy-=pull*b.y;
      b.push=Math.max(0,b.push-66*DT);
      const speed=Math.min(1100,620+Math.min(320,game.t*5.5)+b.push+98*12100/rr);
      const scale=speed/Math.hypot(b.vx,b.vy);
      b.vx*=scale;b.vy*=scale;
      b.x+=DT*b.vx;b.y+=DT*b.vy;
      const edge=B-R;
      if(Math.abs(b.x)>edge||Math.abs(b.y)>edge){
        if(Math.abs(b.x)>edge){b.x=clamp(b.x,-edge,edge);b.vx*=-1}
        if(Math.abs(b.y)>edge){b.y=clamp(b.y,-edge,edge);b.vy*=-1}
        // Slight variation at the rails breaks exact horizontal/vertical loops.
        const a=(random()-.5)*.11,vx=b.vx;
        b.vx=vx*Math.cos(a)-b.vy*Math.sin(a);b.vy=vx*Math.sin(a)+b.vy*Math.cos(a);
        if(Math.abs(b.x)===edge)b.vx=-Math.sign(b.x)*Math.abs(b.vx);
        if(Math.abs(b.y)===edge)b.vy=-Math.sign(b.y)*Math.abs(b.vy);
        send('wall',-1,b);
      }
      if(Math.min(Math.abs(b.x),Math.abs(b.y))<B-ORBIT-PAD-R){b.safe=-1;return}
      const i=b.x<0?(b.y<0?1:0):(b.y<0?2:3);
      const k=corners[i],x=b.x-k.x,y=b.y-k.y,d=Math.hypot(x,y);
      if(b.safe!==i||d>158)b.safe=-1;
      if(b.passed&&Math.abs(d-b.passed)>THICK/2+R)b.passed=0;
      if(!players[i].lives||d>ORBIT+R+PAD)return;
      // An exposed star bends incoming shots as they pass through a breach.
      if(d<345&&b.safe!==i){
        const tx=players[i].x-b.x,ty=players[i].y-b.y;
        if(tx*b.vx+ty*b.vy>0){
          const turn=(ty*b.vx-tx*b.vy)*DT*2.65/(speed*Math.hypot(tx,ty));
          const vx=b.vx;
          b.vx=vx*Math.cos(turn)-b.vy*Math.sin(turn);
          b.vy=vx*Math.sin(turn)+b.vy*Math.cos(turn);
        }
      }
      if(d<153)impact(b,i);
      else if(d>=ORBIT)shield(b,i,d,angle(i,x,y));
      else if(d<320)crystal(b,i,d,angle(i,x,y),x,y);
      b.x=clamp(b.x,-edge,edge);b.y=clamp(b.y,-edge,edge);
    }
    function step(inputs=[]){
      if(game.winner!==null)return;
      game.t+=DT;
      if(balls.length<3 && game.t+1e-7>=INTERVAL*balls.length)launch();
      for(let i=0;i<4;i++)drive(i,inputs[i]);
      for(const b of balls){move(b);if(game.winner!==null)break}
    }
    // Network state contains only changing values. Array entries have stable ids.
    const playerFields=['a','half','v','mask','lives','score','flash','guard','boost','cool','charged','think','target','track','error'];
    const ballFields=['x','y','vx','vy','owner','pierce','safe','push','passed'];
    function snapshot(){
      const alive=[0,0,0,0];
      for(const h of bricks)if(h.alive)alive[h.seat]|=1<<(h.id%19);
      return {t:game.t,seed,bots:game.bots.slice(),teams:game.teams,winner:game.winner,alive,
        p:players.map(p=>playerFields.map(k=>p[k])),b:balls.map(b=>ballFields.map(k=>b[k]))};
    }
    function apply(snap,alpha=1){
      seed=snap.seed;game.t=snap.t;game.teams=snap.teams;game.winner=snap.winner;
      for(let i=0;i<4;i++){
        game.bots[i]=snap.bots[i];
        playerFields.forEach((k,j)=>{
          const p=players[i],v=snap.p[i][j];
          p[k]=alpha<1&&j<2?p[k]+(v-p[k])*alpha:v;
        });
      }
      for(const h of bricks)h.alive=!!(snap.alive[h.seat]&(1<<(h.id%19)));
      balls.length=snap.b.length;
      snap.b.forEach((values,i)=>{
        const b=balls[i]||(balls[i]={id:i});
        ballFields.forEach((k,j)=>{
          const v=values[j];
          b[k]=alpha<1&&j<2&&b[k]!==undefined?b[k]+(v-b[k])*alpha:v;
        });
      });
    }
    return game;
  }
  // Validate host frames before restoring a guest simulation.
  const bounded=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max,seatNum=n=>Number.isInteger(n)&&n>=0&&n<=3,
   vector=(a,n,check)=>Array.isArray(a)&&a.length===n&&a.every(check);
  function valid(s){
   return s&&bounded(s.t,0,1e9)&&bounded(s.seed,0,4294967295)&&typeof s.teams==='boolean'&&(s.winner===null||seatNum(s.winner))&&
    vector(s.wins,4,n=>Number.isSafeInteger(n)&&bounded(n,0,1e6))&&vector(s.bots,4,v=>typeof v==='boolean')&&vector(s.alive,4,n=>Number.isInteger(n)&&bounded(n,0,524287))&&
    vector(s.p,4,p=>vector(p,15,(v,j)=>j===10?typeof v==='boolean':bounded(v,-10,j===5?1e10:12))&&
       bounded(p[1],.16,.30)&&seatNum(p[3])&&seatNum(p[4])&&bounded(p[5],0,1e10)&&bounded(p[9],0,8))&&
    Array.isArray(s.b)&&s.b.length>=1&&s.b.length<=3&&s.b.every(b=>vector(b,9,n=>bounded(n,-1500,1500))&&
      Math.hypot(b[2],b[3])>10&&Number.isInteger(b[4])&&bounded(b[4],-1,3)&&[0,1,2].includes(b[5]))
  }
  return {valid,DT,R,B,CORE,ORBIT,PAD,THICK,INTERVAL,corners,world,local,create};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Arena;
