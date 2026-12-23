import test from 'node:test'
import assert from 'node:assert/strict'
import {ROOFS,dressRoofs,roofLayer,roofFinish,roofDecl} from '../src/island/look/roofs.js'
import {YARDS,yardFinish} from '../src/island/look/yards.js'
import {blankFinish,paneFinish} from '../src/island/look/blanks.js'
import {Layer,lid} from '../src/island/build.js'
import {CITY_THEMES} from '../src/island/theme.js'
import {levels} from '../src/render/look.js'

const themes = ['manhattan','chicago',...Object.keys(CITY_THEMES)]
const roofOf = (ring,seed) => {
  const L = new Layer(roofLayer())
  lid(L,[ring],0,{color:[.5,.5,.5],kind:'tar',seed})
  return L
}

test('a roof carries its size, its place and a seed; one without a seed stays bare', () => {
  const L = roofOf([10,20,30,20,30,50,10,50],77)
  for (let i = 0; i < L.n; i++) {
    const [u,v,w,d] = L.more.plot.subarray(4*i,4*i+4)
    assert.deepEqual([w,d].sort((a,b) => a-b).map(Math.round),[20,30])
    assert.ok(u > -.01 && u < w+.01 && v > -.01 && v < d+.01)
    assert.ok(L.more.roof[2*i] >= 0 && L.more.roof[2*i] < 1)
  }
  const bare = roofOf([10,20,30,20,30,50,10,50],undefined)
  assert.ok(bare.more.plot.subarray(0,4*bare.n).every(v => v === 0))
})

test('a turned roof is measured along its own walls, and a notched one is marked', () => {
  const c = Math.cos(.4), s = Math.sin(.4), turn = r => r.flatMap(([x,z]) => [x*c-z*s,x*s+z*c])
  const L = roofOf(turn([[0,0],[24,0],[24,12],[0,12]]),5)
  assert.deepEqual([...L.more.plot.subarray(2,4)].map(Math.round).sort((a,b) => a-b),[12,24])
  const notched = roofOf(turn([[0,0],[24,0],[24,12],[12,12],[12,24],[0,24]]),5)
  assert.ok(notched.more.roof[0] >= 2)
})

test('the light setting carries no roof fields', () => {
  dressRoofs(false)
  try { assert.deepEqual(roofLayer(),{}); assert.equal(roofOf([0,0,9,0,9,9,0,9],3).more?.plot,undefined) }
  finally { dressRoofs(true) }
})

test('the same building wears the same roof in every tier', () => {
  const a = roofOf([0,0,20,0,20,20,0,20],1234), b = roofOf([0,0,20,0,20,20,0,20],1234)
  assert.deepEqual(a.more.roof.subarray(0,2),b.more.roof.subarray(0,2))
})

test('every city has its own roofs and lots, and their shares leave some plain', () => {
  const sum = a => a.reduce((x,y) => x+y,0)
  for (const theme of themes) {
    assert.ok(ROOFS[theme],theme+' roofs')
    assert.ok(YARDS[theme],theme+' lots')
    assert.ok(Math.abs(sum(ROOFS[theme].field)-1) < 1e-6,theme+' fields')
    assert.ok(sum(ROOFS[theme].items) < .7,theme+' items')
    assert.ok(sum(YARDS[theme].lots) < 1,theme+' lots')
  }
})

test('the painted surfaces are written whole and each stands behind a gain', () => {
  for (const theme of themes) for (const source of [roofFinish(theme),yardFinish(theme)]) {
    assert.doesNotMatch(source,/undefined|NaN|\$\{/)
    assert.equal(source.split('{').length,source.split('}').length)
  }
  assert.match(roofFinish('paris'),/fittings\.x>/)
  assert.match(yardFinish('paris'),/fittings\.y>/)
  assert.match(blankFinish,/fittings\.z>/)
  assert.match(paneFinish,/fittings\.z>/)
  assert.match(roofDecl,/uniform vec4 fittings/)
  for (const level of levels) for (const key of ['roofs','yards','blanks','depth']) assert.ok(key in level)
})
