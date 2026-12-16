// The local and home server compress text once and leave packed files alone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {brotliDecompressSync,gunzipSync} from 'node:zlib'
import {compress} from '../scripts/serve.mjs'

const text=Buffer.from('const swing = "web";\n'.repeat(400))

test('text goes out as brotli when asked, else gzip, and comes back the same',async()=>{
  const br=await compress(text,'text/javascript','gzip, deflate, br')
  assert.equal(br.encoding,'br')
  assert(br.body.length<text.length/10)
  assert.deepEqual(brotliDecompressSync(br.body),text)
  const gz=await compress(text,'application/json','gzip')
  assert.equal(gz.encoding,'gzip')
  assert.deepEqual(gunzipSync(gz.body),text)
})

test('tiles, pictures, small bodies and plain clients are sent as they are',async()=>{
  assert.equal(await compress(text,'application/octet-stream','br'),null)
  assert.equal(await compress(text,'image/webp','br'),null)
  assert.equal(await compress(Buffer.from('{}'),'application/json','br'),null)
  assert.equal(await compress(text,'text/css',''),null)
})

test('the same body is compressed once',async()=>{
  const a=await compress(text,'text/css','br'),b=await compress(Buffer.from(text),'text/css','br')
  assert.equal(a.body,b.body)
})
