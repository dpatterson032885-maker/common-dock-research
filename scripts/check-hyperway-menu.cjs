'use strict'
const fs=require('fs'),assert=require('assert/strict');
const html=fs.readFileSync('dist/client/hyperway/index.html','utf8');
const code=['tour','drive','replay','game'].map(n=>fs.readFileSync('dist/client/hyperway/'+n+'.js','utf8')).join(';\n')
const storage=new Map(),records=new Map(),posts=[]
let offline=false,postFail=false
const nothing=()=>{},noop=new Proxy({gear:()=>1},{get:(t,p)=>t[p]||nothing});
const wait=()=>new Promise(r=>setImmediate(r));
function newBrowser(){
 let nodes={},fixed=[],dynamic=[],frame,stamp=100,events={},drawn=null
 const on=(name,f)=>{events[name]=f}
 const el=(tag='div',src='')=>{
  const v=attr=>src.match(new RegExp(' '+attr+'="([^"]*)"'))?.[1]
  const e={id:v('id'),tagName:tag.toUpperCase(),dataset:{do:v('data-do'),hold:v('data-hold'),value:v('data-value'),sky:v('data-sky')},first:/ data-first/.test(src),
    style:{},disabled:/ disabled/.test(src),hidden:/ hidden/.test(src),textContent:'',value:v('value')||'',getContext:()=>({}),
    focus(){if(!e.disabled)document.activeElement=e},classList:noop,setAttribute(k,v){e[k]=v},offsetWidth:100,offsetTop:20,
    click(){events.click({target:e})},closest(s){return s==='[data-do]'?e.dataset.do&&e:e.dataset.hold&&e},scrollIntoView:nothing}
  if(e.id)nodes[e.id]=e;
  return e;
 }
 const parse=s=>Array.from(s.matchAll(/<([a-z0-9]+)([^>]+)>/gi),m=>el(m[1],m[2]))
 fixed=parse(html)
 nodes['power i']=el();nodes['rev i']=el()
 Object.defineProperty(nodes.panel,'innerHTML',{set(s){
  for(const e of dynamic)if(e.id)delete nodes[e.id];
  dynamic=parse(s);this.source=s
 },get(){return this.source}})
 const find=s=>{
  const all=fixed.concat(dynamic)
  if(s[0]==='#'&&!s.includes('panel '))return[nodes[s.slice(1)]]
  if(s==='[data-first]')return dynamic.filter(e=>e.first)
  if(s==='[data-sky]')return dynamic.filter(e=>e.dataset.sky)
  if(s==='.car')return dynamic.filter(e=>e.dataset.do==='car')
  if(s==='[data-hold]')return all.filter(e=>e.dataset.hold)
  if(s.includes('panel button'))return dynamic.filter(e=>(e.tagName==='BUTTON'||e.tagName==='INPUT')&&!e.disabled)
  const m=s.match(/data-(do|hold)="(.*)"/)
  if(m)return all.filter(e=>e.dataset[m[1]]===m[2])
  throw Error('unknown selector '+s)
 }
 const storageAPI={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}
 const document={body:el(),addEventListener:on,querySelector:s=>find(s)[0],querySelectorAll:find,getElementById:k=>nodes[k],hidden:false}
 document.activeElement=document.body
 const frameStep=(ms=100)=>{stamp+=ms;frame(stamp)};
 const click=(name,index=0)=>{
   const el=find('[data-do="'+name+'"]')[index];
   assert.ok(el&&!el.disabled,'missing/disabled '+name);el.click()
 }
 const key=(code,down=true)=>events[down?'keydown':'keyup']({code,target:document.body,preventDefault:nothing})
 const page=p=>assert.equal(nodes.game.dataset.page,p)
 const Art={skies:Array(4).fill({complete:true}),panorama:nothing,make:()=>g=>{drawn=g}}
 const matchMedia=()=>({matches:false})
 const fetch=async(path,opt)=>{
   assert.ok(path.startsWith('/api/hyperway'));if(offline)throw Error('offline')
   const r=()=>({ok:true,json:async()=>body})
   let body
   if(opt.method==='POST'){
     const send=JSON.parse(opt.body);posts.push(send)
     if(postFail)throw Error('test retry')
     const g=Replay.run(send.course,send.car,send.tape);assert.ok(g?.done)
     const ms=Math.round(g.time*1000),prior=records.get(send.course)
     const improved=!prior||ms<prior.ms
     if(improved)records.set(send.course,{...send,ms})
     body={improved,best:records.get(send.course)}
   }else if(path.includes('?'))body={best:records.get(+path.split('=')[1])||null}
   else body={records:[...records.values()]}
   return r()
 }
 const context={document,window:{addEventListener:on,matchMedia},matchMedia,navigator:{},innerWidth:1024,innerHeight:768,devicePixelRatio:1,
  Radio:noop,Cars:noop,Props:noop,Art,performance:{now:()=>stamp},requestAnimationFrame:f=>frame=f,setInterval:nothing,setTimeout:nothing,clearTimeout:nothing,
  fetch,localStorage:storageAPI}
 const {Way,Drive,Replay}=new Function(...Object.keys(context),code+'\n;return{Way,Drive,Replay}')(...Object.values(context))
 async function finish(delay=0,boost=true){
   page('drive')
   for(let j=0;j<delay;j++)frameStep()
   key('ArrowUp');if(boost)key('Space')
   let n=0
   while(nodes.game.dataset.page==='drive'&&n++<2200) {
     key('ArrowRight',drawn.x<-.25)
     key('ArrowLeft',drawn.x>.25)
     frameStep()
   }
   await wait();page('results')
   assert.ok(drawn.done&&drawn.d===drawn.road.c.length)
 }
 return {click,key,page,getE:id=>nodes[id],stage:()=>nodes.game.dataset.page,state:()=>drawn,finish,frameStep,events,find}
}
async function main(){
 let b=newBrowser()
 b.page('home');b.click('help');b.page('help');b.click('home');b.click('race')
 b.page('roads');assert.equal(b.find('[data-sky]').length,14)
 b.click('road',13);b.page('garage');b.click('car',2);b.click('level',2);b.click('start')
 b.page('drive');b.key('ArrowUp')
 for(let n=0;n<60;n++)b.frameStep()
 assert.ok(b.state().speed>0)
 b.key('KeyP');b.page('pause');const t=b.state().time;b.frameStep(500);assert.equal(b.state().time,t)
 b.key('Escape');b.page('drive');b.frameStep();assert.ok(b.state().time>t)
 b.events.blur();b.page('pause');b.click('retry');assert.equal(b.state().time,0);b.click('pause');b.click('resume')
 await b.finish();assert.ok(storage.has('hyperway1:times'))
 console.log('PASS help, menu, course, car and difficulty, keyboard and blur pause, resume, restart, single finish')
 b.click('home');b.click('trial');await wait();b.click('road',0)
 assert.ok(b.find('[data-do="start"]')[0].disabled)
 await wait();b.click('start');b.page('garage');b.getE('tag').value='aa1';b.click('start');await b.finish(150)
 assert.equal(records.size,1)
 assert.equal(records.get(0).initials,'AA1')
 assert.equal(records.get(0).ms,Math.round(b.state().time*1000))
 assert.match(b.getE('status').textContent,/Site record!/)
 b.click('retry');await wait()
 assert.match(b.getE('target').textContent,/AA1/)
 b.getE('tag').value='963';b.click('start');await b.finish()
 assert.ok(b.state().ghost?.d>0)
 assert.ok(!b.state().ghost.done)
 assert.equal(records.get(0).initials,'963')
 assert.equal(posts.length,2)
 b.click('retry');await wait();b.click('start');await b.finish(90)
 assert.ok(b.state().ghost.done)
 assert.equal(records.get(0).ms,Math.round(b.state().ghost.time*1000))
 assert.equal(posts.length,2)
 console.log('PASS trial initials, replay-validated championship POST, faster replacement, slower suppression, ghost runtime')
 b.click('roads');await wait();b.click('road',3);await wait();b.click('start')
 postFail=true;await b.finish()
 assert.match(b.getE('status').innerHTML,/Try again/)
 postFail=false;b.events.click({target:{closest:()=>({dataset:{do:'send'}})}});await wait()
 assert.equal(posts.length,4)
 assert.equal(records.get(3).initials,'963')
 b.click('home');offline=true;b.click('trial');await wait();b.click('road',0);await wait()
 assert.match(b.getE('target').textContent,/Offline.*963/)
 b.click('start');for(let i=0;i<2050;i++)b.frameStep(155);b.page('results')
 assert.equal(b.state().time,300);assert.ok(b.state().expired)
 assert.equal(posts.length,4)
 console.log('PASS failed upload then retry, offline ghost fallback, timeout')
 offline=false;b.click('home');b.click('tour');b.click('level',0);b.click('start');await b.finish()
 let tour=()=>JSON.parse(storage.get('hyperway1:tour'))
 assert.equal(tour().next,1);b=newBrowser();assert.match(b.getE('panel').innerHTML,/Continue tour/)
 b.click('new');b.click('home');b.click('tour')
 assert.ok(b.find('[data-do="level"]').every(e=>e.disabled))
 for(let i=1;i<14;i++){
  b.page('garage');b.click('car',i%3);b.click('start');assert.equal(b.state().road.c.i,i)
  await b.finish();assert.equal(tour().next,i+1)
  assert.equal(tour().score.reduce((a,b)=>a+b,0),43*(i+1))
  if(i<13)b.click('next')
 }
 b.click('home');assert.match(b.getE('panel').innerHTML,/World Tour/)
 console.log('PASS complete 14-course tour, saved progress, reload, standings, next stage, restart',tour())
}
main().catch(e=>{console.error(e);process.exitCode=1})
