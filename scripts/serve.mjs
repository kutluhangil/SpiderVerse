// Serve a build from out/ through the same Worker handler as the deployment.
// node scripts/serve.mjs [--build build|test|capture|edge] [--port 4173] [--board] [--db out/local/play.sqlite]
// --board adds a leaderboard and play counts kept in memory until the server stops.
import {once} from 'node:events'
import {createServer} from 'node:http'
import {access,mkdir,readFile} from 'node:fs/promises'
import {dirname,extname} from 'node:path'
import {parseArgs,promisify} from 'node:util'
import {createHash} from 'node:crypto'
import {brotliCompress,gzip,constants} from 'node:zlib'
import worker from '../worker/index.js'

const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css',
  '.woff2':'font/woff2','.woff':'font/woff','.mp3':'audio/mpeg','.ico':'image/x-icon','.png':'image/png',
  '.jpg':'image/jpeg','.webp':'image/webp','.webmanifest':'application/manifest+json'}

// Text compresses to about a third; tiles and pictures are packed already.
// Each body is compressed once and kept, keyed by its content.
const packers={br:(body)=>promisify(brotliCompress)(body,{params:{[constants.BROTLI_PARAM_QUALITY]:5}}),
  gzip:(body)=>promisify(gzip)(body,{level:6})}
const packed=new Map()
export async function compress(body,type,accepted){
  if(body.length<1024||!/^(?:text\/|application\/(?:json|manifest\+json))/.test(type))return null
  const encoding=/\bbr\b/.test(accepted)?'br':/\bgzip\b/.test(accepted)?'gzip':null
  if(!encoding)return null
  const key=encoding+createHash('sha1').update(body).digest('base64')
  if(!packed.has(key))packed.set(key,await packers[encoding](body))
  return {encoding,body:packed.get(key)}
}

export async function serve(build,port,host='127.0.0.1',bindings={}){
  const home=new URL('../out/'+build+'/',import.meta.url)
  await access(new URL('index.html',home))
  const ASSETS={
    async fetch(input){
      const {pathname}=new URL(input.url||input)
      // Like the asset host, serve page.html for /page.
      const name=pathname==='/'?'index.html':'.'+pathname+(/^\/[\w-]+$/.test(pathname)?'.html':'')
      const file=new URL(name,home)
      if(!file.href.startsWith(home.href))return new Response(null,{status:404})
      try{
        const data=await readFile(file)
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
  const {values:{build,port,board,db}}=parseArgs({options:{build:{type:'string',default:'build'},port:{type:'string'},
    board:{type:'boolean'},db:{type:'string'}}})
  const host=process.env.HOST||'127.0.0.1'
  // --db keeps the board in a SQLite file across restarts; without it, in memory.
  const file=db||process.env.PLAY_DB
  if(file)await mkdir(dirname(file),{recursive:true})
  const bindings=board||file?{PLAY:(await import('../test/d1.mjs')).database(file||':memory:').db}:{}
  const server=await serve(build,Number(port||process.env.PORT||4173),host,bindings)
  // The board's scheduled recount, as the Worker config runs it when deployed.
  if(bindings.PLAY){
    const recount=()=>worker.scheduled({},bindings,{waitUntil:work=>work.catch(()=>{})})
    recount()
    setInterval(recount,600000).unref()
  }
  console.log('Serving out/'+build+' on http://'+host+':'+server.address().port+'/')
}
