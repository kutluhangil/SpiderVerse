// Serve a build from out/ through the same Worker handler as the deployment.
// node scripts/serve.mjs [--build build|test|capture|edge] [--port 4173] [--board] [--db out/local/play.sqlite] [--backup dir]
// --board adds a leaderboard and play counts kept in memory until the server stops.
import {once} from 'node:events'
import {createServer} from 'node:http'
import {access,mkdir,readFile} from 'node:fs/promises'
import {dirname,extname} from 'node:path'
import {parseArgs,promisify} from 'node:util'
import {createHash} from 'node:crypto'
import {brotliCompress,gzip,constants} from 'node:zlib'
import worker from '../worker/index.js'
import {limiter,lru} from './guard.mjs'

const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css',
  '.woff2':'font/woff2','.woff':'font/woff','.mp3':'audio/mpeg','.ico':'image/x-icon','.png':'image/png',
  '.jpg':'image/jpeg','.webp':'image/webp','.webmanifest':'application/manifest+json'}

// Text compresses to about a third; tiles and pictures are packed already.
// Each body is compressed once and kept, keyed by its content, in at most
// 64 MB; the least recently sent go first.
const packers={br:(body)=>promisify(brotliCompress)(body,{params:{[constants.BROTLI_PARAM_QUALITY]:5}}),
  gzip:(body)=>promisify(gzip)(body,{level:6})}
const packed=lru(64*2**20)
export async function compress(body,type,accepted){
  if(body.length<1024||!/^(?:text\/|application\/(?:json|manifest\+json))/.test(type))return null
  const encoding=/\bbr\b/.test(accepted)?'br':/\bgzip\b/.test(accepted)?'gzip':null
  if(!encoding)return null
  const key=encoding+createHash('sha256').update(body).digest('base64')
  let small=packed.get(key)
  if(!small){
    small=await packers[encoding](body)
    packed.set(key,small,small.length)
  }
  return {encoding,body:small}
}

// A validator for a body: the same bytes, the same tag.
export const tag=body=>'"'+createHash('sha256').update(body).digest('base64url')+'"'

// Posts from one address, at most 120 a minute in bursts of 40; behind the
// tunnel the address is the one Cloudflare saw.
const posts=limiter({rate:120,burst:40})
const address=req=>String(req.headers['cf-connecting-ip']||req.socket.remoteAddress||'')

export async function serve(build,port,host='127.0.0.1',bindings={}){
  const home=new URL('../out/'+build+'/',import.meta.url)
  await access(new URL('index.html',home))
  // Files read once and kept, at most 256 MB of them.
  const files=lru(256*2**20)
  // A race or course is posted by one player at most ten times a minute,
  // as the edge's own limit allows (worker/race.js, community.js).
  bindings={RACE_LIMIT:limiter({rate:10}),...bindings}
  const ASSETS={
    async fetch(input){
      const {pathname}=new URL(input.url||input)
      // Like the asset host, serve page.html for /page.
      const name=pathname==='/'?'index.html':'.'+pathname+(/^\/[\w-]+$/.test(pathname)?'.html':'')
      const file=new URL(name,home)
      if(!file.href.startsWith(home.href))return new Response(null,{status:404})
      try{
        let data=files.get(file.href)
        if(!data){
          data=await readFile(file)
          files.set(file.href,data,data.length)
        }
        const type=types[extname(file.pathname)]||'application/octet-stream'
        return new Response(data,{headers:{'Content-Type':type}})
      }catch{return new Response(null,{status:404})}
    }
  }

  const server=createServer(async(req,res)=>{
    try{
      const host=req.headers.host
      const protocol=/^(localhost|127\.0\.0\.1)(:|$)/.test(host)?'http':'https'
      const headers={}
      for(const key of ['origin','content-length','content-type'])if(req.headers[key])headers[key]=req.headers[key]
      const init={method:req.method,headers}
      if(req.method==='POST'&&!posts.take(address(req))){
        res.writeHead(429,{'Retry-After':'30','Cache-Control':'no-store'})
        return res.end()
      }
      // No route takes more than 4 KB: say so rather than pass on an empty body.
      if(req.method==='POST'&&Number(headers['content-length'])>4096){
        res.writeHead(413,{'Cache-Control':'no-store','Connection':'close'})
        return res.end()
      }
      if(req.method==='POST'&&Number(headers['content-length'])<=4096){
        const chunks=[]
        for await(const part of req)chunks.push(part)
        init.body=Buffer.concat(chunks)
      }
      const request=new Request(protocol+'://'+host+req.url,init)
      // The capture build reads the scene with plain GETs (delivery.js
      // without __EDGE__), which the Worker only answers to POSTs.
      const plain=build==='capture'&&req.method==='GET'&&/^\/scene\/[0-9a-f]{16}-\d+$/.test(new URL(request.url).pathname)
      const result=plain?await ASSETS.fetch(request):await worker.fetch(request,{ASSETS,...bindings})
      const out=Object.fromEntries(result.headers)
      let body=Buffer.from(await result.arrayBuffer())
      // What may be kept is sent with a tag, and not sent again while the
      // copy a browser holds still matches it.
      // The page's policy is part of what it is: a new policy is a new tag.
      if(result.status===200&&['GET','HEAD'].includes(req.method)&&!/no-store/.test(out['cache-control']||'')){
        out['etag']=tag(Buffer.concat([body,Buffer.from(out['content-security-policy']||'')]))
        if(req.headers['if-none-match']===out['etag']){
          const kept={...out}
          delete kept['content-length']
          res.writeHead(304,kept)
          return res.end()
        }
      }
      const small=!out['content-encoding']&&await compress(body,out['content-type']||'',req.headers['accept-encoding']||'')
      if(small){
        body=small.body
        out['content-encoding']=small.encoding
        out['vary']='Accept-Encoding'
        delete out['content-length']
      }
      res.writeHead(result.status,out)
      res.end(req.method==='HEAD'?undefined:body)
    }catch{
      if(!res.headersSent)res.writeHead(400)
      res.end()
    }
  })
  server.listen(port,host)
  await once(server,'listening')
  return server
}

if(import.meta.main){
  const {values:{build,port,board,db,backup:copies}}=parseArgs({options:{build:{type:'string',default:'build'},port:{type:'string'},
    board:{type:'boolean'},db:{type:'string'},backup:{type:'string'}}})
  const host=process.env.HOST||'127.0.0.1'
  // --db keeps the board in a SQLite file across restarts; without it, in memory.
  const file=db||process.env.PLAY_DB
  if(file)await mkdir(dirname(file),{recursive:true})
  const d1=board||file?await import('./d1.mjs'):null
  const store=d1?.database(file||':memory:')
  const bindings=store?{PLAY:store.db}:{}
  // --backup (or PLAY_BACKUP) copies the board there once a day.
  const dir=copies||process.env.PLAY_BACKUP
  if(file&&dir){
    const copy=()=>{try{console.log('Board copied to '+d1.backup(store.sql,dir))}catch(error){console.error('Board copy failed:',error.message)}}
    copy()
    setInterval(copy,86400000).unref()
  }
  const server=await serve(build,Number(port||process.env.PORT||4173),host,bindings)
  // The board's scheduled recount, as the Worker config runs it when deployed.
  if(bindings.PLAY){
    const recount=()=>worker.scheduled({},bindings,{waitUntil:work=>work.catch(()=>{})})
    recount()
    setInterval(recount,600000).unref()
  }
  console.log('Serving out/'+build+' on http://'+host+':'+server.address().port+'/')
}
