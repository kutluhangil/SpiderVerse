// Overlapping parks lie at their own heights, the largest lowest, all
// below the kerbs, so their greens never fight for a pixel.
import test from 'node:test'
import assert from 'node:assert/strict'
import { parkTiers, parkHeight, PARK_STEPS, STREET } from '../src/island/build.js'

test('larger parks are laid first and lowest', () => {
  const order = parkTiers([{size:20,id:'b'},{size:500,id:'a'},{size:20,id:'c'},{size:3,id:'d'}])
  assert.deepEqual(order.map(([i,p]) => [i,p.id]),[[0,'a'],[1,'b'],[2,'c'],[3,'d']])
})

test('every tier stays above the street and below the kerb', () => {
  const heights = Array.from({length:PARK_STEPS*2},(_,i) => parkHeight(i)-STREET)
  for (const h of heights) assert.ok(h >= .06-1e-9 && h < .11, String(h))
  assert.equal(new Set(heights.slice(0,PARK_STEPS).map(h => h.toFixed(4))).size,PARK_STEPS)
})
