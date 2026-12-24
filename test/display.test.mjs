// Faz 18: the frame-rate cap, the shadows and the render scale, kept in this
// browser, and a cap that thins the drawing but not the simulation.
import test from 'node:test'
import assert from 'node:assert/strict'
import { displaySettings, tooSoon, CHOICES } from '../src/display.js'

const memory = (start = {}) => { const m = new Map(Object.entries(start)); return () => ({
  getItem:k => m.get(k) ?? null, setItem:(k,v) => m.set(k,String(v)), removeItem:k => m.delete(k), m}) }

test('each setting starts on Auto, cycles through its choices and is kept',()=>{
  const store = memory()
  const d = displaySettings(store)
  assert.deepEqual([d.cap,d.shadows,d.scale,d.style,d.photo],['auto','auto','auto','on','printed'])
  assert.equal(d.fps,0)
  assert.equal(d.held,null)
  assert.equal(d.cycle('cap'),'30')
  assert.equal(d.fps,30)
  d.cycle('shadows'); d.cycle('shadows'); d.cycle('shadows')
  assert.equal(d.shadows,'off')
  d.cycle('scale'); d.cycle('scale'); d.cycle('style')
  assert.equal(d.held,.85)
  // A page loaded again finds them as they were left.
  const again = displaySettings(store)
  assert.deepEqual([again.cap,again.shadows,again.scale],['30','off','85'])
  assert.equal(store().m.get('swing-fps-cap'),'30')
  assert.equal(store().m.get('swing-shadows'),'off')
  assert.equal(store().m.get('swing-scale'),'85')
  assert.equal(again.style,'classic')
  assert.equal(store().m.get('swing-city-style'),'classic')
  // Round again to Auto, which keeps nothing.
  for (const name of Object.keys(CHOICES)) while (again[name] !== CHOICES[name][0]) again.cycle(name)
  assert.equal(store().m.size,0)
})

test('a value kept by another version, or no storage at all, reads as Auto',()=>{
  const d = displaySettings(memory({'swing-fps-cap':'144','swing-scale':'toString'}))
  assert.equal(d.cap,'auto')
  assert.equal(d.scale,'auto')
  const blocked = displaySettings(() => { throw new Error('private window') })
  assert.equal(blocked.cycle('cap'),'30')
  assert.equal(blocked.fps,30)
})

test('a cap of 30 on a 60 Hz display draws every other frame, and loses no time',()=>{
  for (const [rate,cap,drawn] of [[60,30,30],[60,60,60],[120,60,60],[120,30,30],[60,0,60]]) {
    let prev = 0, frames = 0, carried = 0
    for (let k = 1; k <= rate; k++) {
      // The display's own jitter: a frame a little early or late.
      const now = k*1000/rate+(k%3-1)*.4
      if (tooSoon(now,prev,cap)) continue
      frames++
      carried += now-prev
      prev = now
    }
    assert.equal(frames,drawn,rate+' Hz, cap '+cap)
    // The time handed to the fixed tick is the whole second, however many frames drew it.
    assert(Math.abs(carried-1000)<=1000/rate,rate+' Hz, cap '+cap)
  }
})
