// The colours of the hour (render/hour.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import { HORIZON, horizonAt } from '../src/render/hour.js'

const near = (a,b) => a.forEach((v,i) => assert.ok(Math.abs(v-b[i]) < 1e-9,`${a} is not ${b}`))

test('each stop is its own palette, with nothing left of the others', () => {
  for (const [day,dusk,name] of [[0,0,'golden'],[1,0,'clear'],[0,1,'night'],[1,1,'night']]) {
    const [toward,away] = horizonAt(day,dusk)
    near(toward,HORIZON[name].toward)
    near(away,HORIZON[name].away)
  }
})

test('the horizon is blue by day, warm in the evening and dark at night', () => {
  const [,noon] = horizonAt(1,0), [evening] = horizonAt(0,0), [,night] = horizonAt(0,1)
  assert.ok(noon[2] > noon[0]*1.3)
  assert.ok(evening[0] > evening[2]*1.5)
  const light = c => .3*c[0]+.59*c[1]+.11*c[2]
  assert.ok(light(night) < .5*light(evening))
})

test('an overcast takes the colour out and a city tints its own air', () => {
  const spread = c => Math.max(...c)-Math.min(...c)
  assert.ok(spread(horizonAt(0,0,1)[0]) < .3*spread(horizonAt(0,0,0)[0]))
  assert.ok(horizonAt(1,0,0,[1,.9,.8])[1][2] < horizonAt(1,0)[1][2])
})
