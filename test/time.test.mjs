// Faz 10: the clock and the hours of the day.
import test from 'node:test'
import assert from 'node:assert/strict'
import { hourAt, createClock, heldTime, TIMES, HOURS, HOUR_SECONDS } from '../src/world/time.js'

const memory = () => { const m = new Map(); return () => ({getItem:k => m.get(k) ?? null, setItem:(k,v) => m.set(k,String(v))}) }

test('the golden hour is the city as painted', () => {
  const h = hourAt(TIMES.golden,13)
  assert.equal(h.sun,13)
  assert.equal(h.day,0)
  assert.equal(h.dusk,0)
  assert.equal(h.mist,1)
  assert.equal(h.turn,0)
})

test('noon is high and clear, night is dark, dawn is misty', () => {
  const noon = hourAt(13), night = hourAt(23), dawn = hourAt(6.25)
  assert.equal(noon.sun,60)
  assert.equal(noon.day,1)
  assert.equal(night.dusk,1)
  assert.ok(dawn.mist > 1.5)
  assert.ok(dawn.sun > 0 && dawn.sun < 5)
})

test('the hours change smoothly, round midnight too', () => {
  let last = hourAt(0)
  for (let h = .05; h < 24; h += .05) {
    const now = hourAt(h)
    for (const k of ['sun','day','dusk','mist']) assert.ok(Math.abs(now[k]-last[k]) < (k === 'sun' ? 2 : .08),k+' at '+h.toFixed(2))
    last = now
  }
  assert.deepEqual(hourAt(24),hourAt(0))
})

test('the sun turns fifteen degrees an hour', () => {
  assert.equal(hourAt(13).turn,-82.5)
  assert.equal(hourAt(6.25).turn,-183.75)
})

test('a running clock goes round the day; a held one stays', () => {
  const store = memory()
  const clock = createClock({storage:store})
  assert.equal(clock.name,'cycle')
  assert.equal(clock.hour,TIMES.golden)
  clock.advance(HOUR_SECONDS*2)
  assert.equal(clock.hour,20.5)
  clock.advance(HOUR_SECONDS*6)
  assert.equal(clock.hour,2.5)
  assert.equal(clock.next(),'sunrise')
  assert.equal(clock.hour,TIMES.sunrise)
  clock.advance(1000)
  assert.equal(clock.hour,TIMES.sunrise)
  assert.equal(createClock({storage:store}).name,'sunrise')
})

test('every held hour is offered in the menu order and the capture build can hold one', () => {
  assert.deepEqual(Object.keys(TIMES),['cycle','sunrise','morning','noon','afternoon','golden','dusk','night'])
  const held = createClock({hold:'golden',storage:() => null})
  held.advance(3600)
  assert.equal(held.hour,TIMES.golden)
  assert.ok(HOURS.every((k,i) => i === 0 || k.at > HOURS[i-1].at))
})

test('a held build shows the golden hour unless the address names another', () => {
  assert.equal(heldTime(''), 'golden')
  assert.equal(heldTime('?proof&time=noon'), 'noon')
  assert.equal(heldTime('?time=night'), 'night')
  // A running clock or an unknown hour would change the picture.
  assert.equal(heldTime('?time=cycle'), 'golden')
  assert.equal(heldTime('?time=toString'), 'golden')
  assert.equal(heldTime('?time=midnight'), 'golden')
})
