// Faz 15–16: the home server's limits, caches and page policy.
import test from 'node:test'
import assert from 'node:assert/strict'
import { limiter, lru } from '../scripts/guard.mjs'
import { tag } from '../scripts/serve.mjs'
import { policy } from '../worker/index.js'

test('a bucket lets a burst through, then the rate', () => {
  let t = 0
  const l = limiter({rate:2,per:1000,burst:3,now:() => t})
  assert.deepEqual([1,2,3,4].map(() => l.take('a')),[true,true,true,false])
  assert.equal(l.take('b'),true,'each key has its own bucket')
  t = 500
  assert.equal(l.take('a'),true,'one token back after half a second')
  assert.equal(l.take('a'),false)
})

test('the limiter answers as the edge binding does and forgets old keys', async () => {
  const l = limiter({rate:1,cap:2})
  assert.deepEqual(await l.limit({key:'p'}),{success:true})
  assert.deepEqual(await l.limit({key:'p'}),{success:false})
  l.take('q'); l.take('r')
  assert.equal(l.size,2)
})

test('the cache keeps the most recent bytes', () => {
  const c = lru(10)
  c.set('a','A',4); c.set('b','B',4)
  c.get('a')
  c.set('c','C',4)
  assert.equal(c.get('b'),undefined,'the least recent went')
  assert.equal(c.get('a'),'A')
  assert.equal(c.used,8)
  c.set('huge','H',11)
  assert.equal(c.get('huge'),undefined,'too big to keep')
})

test('the same bytes get the same tag', () => {
  assert.equal(tag(Buffer.from('abc')),tag(Buffer.from('abc')))
  assert.notEqual(tag(Buffer.from('abc')),tag(Buffer.from('abd')))
})

test('the page policy allows its own inline scripts by hash and nothing from elsewhere', async () => {
  const html = '<script>start()</script><script type="module" src="/a.js"></script><script>\nmore()\n</script>'
  const csp = await policy(html)
  assert.equal((csp.match(/'sha256-/g) || []).length,2,'the two inline scripts, not the linked one')
  assert.match(csp,/default-src 'self'/)
  assert.match(csp,/object-src 'none'/)
  assert.match(csp,/frame-ancestors 'self' https:\/\/x\.com/)
  assert.doesNotMatch(csp,/'unsafe-eval'/)
})

test('the board file is private, journals ahead and is copied whole', async () => {
  const {mkdtempSync,statSync,readdirSync,rmSync} = await import('node:fs')
  const {tmpdir} = await import('node:os')
  const {join} = await import('node:path')
  const {database,backup} = await import('../scripts/d1.mjs')
  const dir = mkdtempSync(join(tmpdir(),'board-'))
  try {
    const {sql} = database(join(dir,'play.sqlite'))
    assert.equal(statSync(join(dir,'play.sqlite')).mode & 0o777,0o600)
    assert.equal(sql.prepare('PRAGMA journal_mode').get().journal_mode,'wal')
    for (const day of ['2026-12-01','2026-12-02','2026-12-03']) backup(sql,join(dir,'copies'),{keep:2,day})
    assert.deepEqual(readdirSync(join(dir,'copies')).sort(),['board-2026-12-02.sqlite','board-2026-12-03.sqlite'])
    assert.equal(statSync(join(dir,'copies','board-2026-12-03.sqlite')).mode & 0o777,0o600)
    sql.close()
  } finally { rmSync(dir,{recursive:true,force:true}) }
})

test('the server refuses a body over 4 KB', async () => {
  const {serve} = await import('../scripts/serve.mjs')
  const server = await serve('test',0,'127.0.0.1',{})
  try {
    const url = 'http://127.0.0.1:'+server.address().port+'/play'
    const big = await fetch(url,{method:'POST',body:'x'.repeat(5000),headers:{'content-type':'application/json'}})
    assert.equal(big.status,413)
  } finally { server.close() }
})
