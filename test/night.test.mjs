// The lit night (render/night.js, island/look/beacons.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Mesh } from 'three'
import { BEACONS, nightShader } from '../src/render/night.js'
import { beaconsOf } from '../src/island/look/beacons.js'
import { members } from '../src/render/frame.js'
import { CITY_LOOKS } from '../src/cities/looks.js'

const tower = (x,z,w,h) => {
  const m = new Mesh(new BoxGeometry(w,h,w))
  m.position.set(x,h/2-19.2,z)
  return {at:[x,z],objects:[m]}
}

test('the tallest landmarks are lit, and no bridge', () => {
  const list = beaconsOf([tower(0,0,40,300),tower(500,0,400,120),tower(900,0,20,30),...Array.from({length:8},(_,i) => tower(i*100,900,30,100+i))])
  assert.equal(list.length,BEACONS)
  assert.deepEqual(list[0].slice(0,2),[0,0])
  assert.ok(Math.abs(list[0][3]-300) < .5)
  assert.ok(Math.abs(list[0][2]-Math.hypot(20,20)) < .1)
  assert.ok(!list.some(b => b[1] === 0 && b[0] > 0))
})

test('the shared block holds as many beacons as the shader reads', () => {
  assert.equal(members.find(m => m[1] === 'beacons')[2],BEACONS)
  assert.ok(nightShader.startsWith(`#define BEACONS ${BEACONS}\n`))
})

test('no light of the night is drawn from the clock: nothing can flicker', () => {
  assert.ok(!/\btime\b/.test(nightShader))
})

test('every city has its own lamps, all of them warm', () => {
  for (const [city,{lamps}] of Object.entries(CITY_LOOKS)) {
    assert.equal(lamps?.length,3,city)
    assert.ok(lamps[0] > lamps[1] && lamps[1] > lamps[2],city)
  }
})
