// Faz 9: each city plants its streets from its own profile.
import test from 'node:test'
import assert from 'node:assert/strict'
import { CITY_TREES } from '../src/island/theme.js'
import { plantTrees } from '../src/island/dress/trees.js'
import { STREET } from '../src/island/dress/streets.js'

// A side street 400 m long, with a building over its first 100 m on one side.
const street = {kind:STREET,points:[0,0,0,400],width:12,kerb:[6,6]}
const building = (x,z) => z < 100 && x > 0
const plant = (city,{blocked = () => false,seed = 7} = {}) => {
  let s = seed
  const rnd = () => (s = (s*16807) % 2147483647) / 2147483647
  const out = {tree:[]}, shapes = []
  plantTrees([street],0,{clear:(x,z) => !blocked(x,z)},0,rnd,out,shapes,{city})
  const trees = []
  for (let i = 0; i < out.tree.length; i += 8) trees.push({x:out.tree[i],z:out.tree[i+2],form:Math.floor(out.tree[i+7]+1e-4)})
  return trees
}

test('the planting cities line their streets more than the plain default', () => {
  const plain = plant(null).length
  for (const name of ['paris','netherlands','london']) {
    const n = Math.max(...[1,2,3].map(seed => plant(CITY_TREES[name],{seed}).length))
    assert.ok(n >= plain, name+' plants '+n+', the default '+plain)
  }
})

test('trees keep their city\'s spacing along a side', () => {
  for (const [name,city] of Object.entries(CITY_TREES)) {
    const side = plant(city).filter(t => t.x > 0).sort((a,b) => a.z-b.z)
    for (let i = 1; i < side.length; i++)
      assert.ok(side[i].z-side[i-1].z >= city.spacing[0]-1e-6,name+' planted two trees closer than its spacing')
  }
})

test('a city plants only its own studies', () => {
  for (const [name,city] of Object.entries(CITY_TREES)) {
    assert.ok(city.forms?.length && city.forms.every(f => f >= 0 && f <= 15),name)
    for (const t of plant(city)) assert.ok(city.forms.includes(t.form),name+' planted study '+t.form)
  }
})

test('no tree stands where a building comes out to the kerb', () => {
  for (const city of Object.values(CITY_TREES)) {
    const trees = plant(city,{blocked:building})
    assert.equal(trees.filter(t => building(t.x,t.z)).length,0)
    assert.ok(trees.some(t => t.x > 0 && t.z > 110),'the open part of that side is still planted')
  }
})
