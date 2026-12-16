// Sketch pages: twenty to a city, the same spots every visit, each off to
// one side of the course's leg it belongs to.
import test from 'node:test'
import assert from 'node:assert/strict'
import {placements,COUNT} from '../src/game/pages.js'

const plan = [[0,100,0],[400,120,0],[400,80,300],[0,60,300]]

test('twenty pages, the same every time',()=>{
  const a = placements(plan), b = placements(plan)
  assert.equal(a.length,COUNT)
  assert.deepEqual(a,b)
})

test('each page stands 60 to 200 metres off its leg, alternating sides',()=>{
  const spots = placements(plan)
  spots.forEach(([x,z,bx,bz,y],i)=>{
    const off = Math.hypot(x-bx,z-bz)
    assert.ok(off >= 59.9 && off <= 200.1,`page ${i} is ${off} m off`)
    assert.ok(y >= 60 && y <= 120)
  })
  const [x0,z0,bx0,bz0] = spots[0], [x1,z1,bx1,bz1] = spots[3]
  // Pages 0 and 3 share the first leg, which runs along +x: one each side.
  assert.ok(Math.sign(z0-bz0) !== Math.sign(z1-bz1))
})

test('a course of one point has no pages',()=>{
  assert.deepEqual(placements([[0,0,0]]),[])
})
