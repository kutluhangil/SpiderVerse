// Faz 9: the view distance setting and each city's street planting.
import test from 'node:test'
import assert from 'node:assert/strict'
import { viewDistance, DISTANCES } from '../src/distance.js'
import { CITY_TREES } from '../src/island/theme.js'

const memory = () => { const m = new Map(); return () => ({getItem:k => m.get(k) ?? null, setItem:(k,v) => m.set(k,String(v))}) }

test('a phone starts on Standard, a computer on Far', () => {
  assert.equal(viewDistance({low:true,storage:memory()}).name,'standard')
  assert.equal(viewDistance({low:false,storage:memory()}).name,'far')
})

test('the choice cycles Standard, Far, Max and is kept for the next load', () => {
  const store = memory()
  store().setItem('swing-distance','standard')
  assert.equal(viewDistance({storage:store}).next(),'far')
  assert.equal(viewDistance({storage:store}).next(),'max')
  assert.equal(viewDistance({storage:store}).next(),'standard')
  store().setItem('swing-distance','nowhere')
  assert.equal(viewDistance({low:true,storage:store}).name,'standard')
})

test('a longer view streams further, sees further and thins the air', () => {
  const [s,f,m] = ['standard','far','max'].map(k => DISTANCES[k])
  assert.deepEqual([s.reach,s.far,s.camera,s.trees,s.air],[760,2400,7800,1,1],'Standard is the game as made')
  for (const [a,b] of [[s,f],[f,m]]) {
    for (const key of ['reach','mid','far','trees','camera','send']) assert.ok(b[key] > a[key],key)
    assert.ok(b.air < a.air)
  }
  assert.equal(Math.round(m.trees*460),1000)
})

test('no storage at all (a worker) still gives a distance', () => {
  assert.equal(viewDistance({storage:() => { throw Error('no storage') }}).name,'far')
})

test('each city plants its streets denser than the plain default', () => {
  for (const [name,city] of Object.entries(CITY_TREES)) {
    assert.ok(city.odds.every(o => o > 0 && o <= 1),name)
    assert.ok(city.spacing[0] >= 7,name+': a pit is never closer than 7 m')
  }
  const paris = CITY_TREES.paris
  assert.ok(paris.odds[1] >= .9 && paris.rows,'Paris lines its boulevards')
})

test('a slow device draws the next city one step less far, unless the player chose', () => {
  const storage = memory()
  const first = viewDistance({storage})
  assert.equal(first.name,'far')
  assert.equal(first.lower(),'standard')
  assert.equal(viewDistance({storage}).name,'standard')
  assert.equal(viewDistance({storage}).lower(),null,'standard is the floor')
  const chosen = memory()
  chosen().setItem('swing-distance','max')
  assert.equal(viewDistance({storage:chosen}).lower(),null)
  assert.equal(viewDistance({storage:chosen}).name,'max')
})
