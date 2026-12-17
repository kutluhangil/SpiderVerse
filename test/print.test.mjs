// Faz 8: the comic dots setting, the print-free materials and the order of
// overlapping park greens.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { comfortSettings, DOT_GAINS } from '../src/game/input/comfort.js'
import { SETTINGS, setting } from '../src/game/input/menu.js'

const memory = () => { const m = new Map(); return () => ({getItem:k => m.get(k) ?? null, setItem:(k,v) => m.set(k,String(v))}) }

test('comic dots cycle full, soft, off and are kept', () => {
  const store = memory()
  const a = comfortSettings(store)
  assert.equal(a.dots,'full')
  assert.equal(a.dotGain,1)
  a.cycleDots()
  assert.equal(a.dots,'soft')
  assert.equal(a.dotGain,.5)
  a.cycleDots()
  assert.equal(a.dotGain,0)
  assert.equal(comfortSettings(store).dots,'off')
  a.cycleDots()
  assert.equal(a.dots,'full')
  assert.deepEqual(Object.keys(DOT_GAINS),['full','soft','off'])
})

test('an unknown stored dots value falls back to full', () => {
  const store = memory()
  store().setItem('swing-dots','loud')
  assert.equal(comfortSettings(store).dots,'full')
})

test('the pause menu offers the comic dots as a choice', () => {
  const entry = SETTINGS.find(s => s.do === 'cycleDots')
  assert.ok(entry)
  const html = setting(entry,{dots:'soft'})
  assert.match(html,/aria-label="Comic dots: Soft"/)
  assert.match(html,/class="choice"/)
})

test('moving things print no screen unless asked', () => {
  const light = readFileSync(new URL('../src/render/light.js',import.meta.url),'utf8')
  assert.match(light,/print=!dynamic/)
  assert.match(light,/defines\.NO_PRINT=1/)
  const wash = readFileSync(new URL('../src/render/wash.frag',import.meta.url),'utf8')
  assert.match(wash,/#ifdef NO_PRINT\s+bool screens=false;/)
  // The lamp pool's rim comes from its diffuse light, which the eye does not move.
  assert.match(wash,/out float reach/)
})

test('the screen is sized through a fixed lens, not the live field of view', () => {
  const look = readFileSync(new URL('../src/render/look.js',import.meta.url),'utf8')
  assert.match(look,/LENS\*pitch/)
  assert.doesNotMatch(look,/camera\.fov\*Math\.PI\/360\)\s*\n\s*tone/)
})
