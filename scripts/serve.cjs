// Local preview using a disposable DB. No network API forwarding.
// Usage: node scripts/serve.cjs dist/server/index.js dist/client --host 127.0.0.1 --port 4173
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {DatabaseSync}=require('node:sqlite')
const db=new DatabaseSync(':memory:')
const DB={
 prepare(query){
  const s=db.prepare(query)
  const wrap=(...args)=>({
   all:()=>({results:s.all(...args)}),
   first:()=>s.get(...args)??null
  })
  return {...wrap(),bind(...values){
   if(values.length>100)throw Error('D1 bind limit')
   return wrap(Object.fromEntries(values.map((v,i)=>['?'+(i+1),v])))
  }}
 },
 async batch(statements){
  await Promise.resolve()
  db.exec('BEGIN')
  try{
   const rows=statements.map(s=>s.all())
   db.exec('COMMIT')
   return rows
  }catch(e){db.exec('ROLLBACK');throw e}
 }
}
const linkSchema=path.join(__dirname,'0009_planet_links.sql')
const schema=path.join(__dirname,'0008_planet.sql')
db.exec(fs.readFileSync(fs.existsSync(schema)?schema:path.join(__dirname,'../drizzle/0008_planet.sql'),'utf8'))
db.exec(fs.readFileSync(fs.existsSync(linkSchema)?linkSchema:path.join(__dirname,'../drizzle/0009_planet_links.sql'),'utf8'))
const [worker,root,...args]=process.argv.slice(2)
const flag=(option,fallback)=>args.includes(option)?args[args.indexOf(option)+1]:fallback
const port=Number(flag('--port',process.env.PORT||4173)),host=flag('--host','127.0.0.1')
const base=fs.realpathSync(root)
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',mjs:'text/javascript',json:'application/json',wasm:'application/wasm',jpg:'image/jpeg',jpeg:'image/jpeg',svg:'image/svg+xml',webp:'image/webp',avif:'image/avif',png:'image/png',gif:'image/gif',ico:'image/x-icon',woff:'font/woff',woff2:'font/woff2',ttf:'font/ttf',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',m4a:'audio/mp4',aac:'audio/aac',mp4:'video/mp4',webm:'video/webm'}
const ASSETS={fetch(req){
 try{
  const p=decodeURIComponent(new URL(req.url).pathname)
  let file=fs.realpathSync(path.join(base,p))
  if(fs.statSync(file).isDirectory())file=fs.realpathSync(path.join(file,'index.html'))
  if(file.startsWith(base+path.sep)&&fs.statSync(file).isFile())return new Response(req.method==='HEAD'?null:fs.readFileSync(file),{headers:{'Content-Type':types[path.extname(file).slice(1).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'}})
 }catch{}
 return new Response('Not found',{status:404})
}}
import(pathToFileURL(path.resolve(worker))).then(({default:app})=>http.createServer(async(req,res)=>{
 try{
  const uri=new URL('http://'+req.headers.host+req.url)
  if(uri.pathname.startsWith('/api/')&&uri.pathname!=='/api/planet'){
   res.writeHead(200,{'Content-Type':'application/json'});res.end('{}');return
  }
  const chunks=[];let size=0
  for await(const chunk of req){size+=chunk.length;if(size>16384){res.writeHead(413);res.end();return}chunks.push(chunk)}
  const request=new Request(uri,{method:req.method,headers:req.headers,body:size?Buffer.concat(chunks):undefined})
  const result=await app.fetch(request,{DB,ASSETS})
  res.writeHead(result.status,Object.fromEntries(result.headers))
  res.end(Buffer.from(await result.arrayBuffer()))
 }catch(e){console.error(e);res.writeHead(500);res.end()}
}).listen(port,host,()=>console.log('Planet local preview at http://'+host+':'+port)))
