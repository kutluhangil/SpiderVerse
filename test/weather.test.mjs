// Faz 11: the weather over the city.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createWeather, KINDS, WEATHERS, ODDS, pick, heldWeather } from '../src/world/weather.js'

const memory = () => { const m = new Map(); return () => ({getItem:k => m.get(k) ?? null, setItem:(k,v) => m.set(k,String(v))}) }
const counter = (values) => { let i = 0; return () => values[i++ % values.length] }

test('every city has odds that add up to one', () => {
  for (const [city,odds] of Object.entries(ODDS)) {
    const sum = Object.values(odds).reduce((a,b) => a+b,0)
    assert.ok(Math.abs(sum-1) < 1e-9,city+' adds to '+sum)
    for (const kind of Object.keys(odds)) assert.ok(kind in KINDS,city+': '+kind)
  }
  assert.ok(ODDS.dubai.clear > ODDS.london.clear,'Dubai is drier than London')
})

test('a capture takes its weather from the address, or a clear sky', () => {
  assert.equal(heldWeather(''),'clear')
  assert.equal(heldWeather('?proof&weather=rain'),'rain')
  assert.equal(heldWeather('?weather=toString'),'clear')
  assert.equal(heldWeather('?weather=auto'),'clear')
})

test('pick walks the odds', () => {
  const odds = {clear:.5, rain:.5}
  assert.equal(pick(odds,.1),'clear')
  assert.equal(pick(odds,.7),'rain')
  assert.equal(pick(odds,.9999),'rain')
})

test('a held kind is eased toward; rain soaks the city and it dries after', () => {
  const sky = createWeather({hold:'rain',storage:() => null})
  for (let i = 0; i < 60*60; i++) sky.step(1/60)
  assert.ok(sky.now.rain > .6 && sky.now.cloud > .8)
  assert.ok(sky.now.wet > .99,'a minute of rain soaks it')
  while (sky.choice !== 'clear') sky.next()
  for (let i = 0; i < 60*90; i++) sky.step(1/60)
  assert.ok(sky.now.rain < .2)
  assert.ok(sky.now.wet > .4 && sky.now.wet < 1,'it is still drying')
})

test('lightning strikes only in a storm, now and then', () => {
  const calm = createWeather({hold:'rain',storage:() => null})
  let strikes = 0
  for (let i = 0; i < 60*120; i++) strikes += calm.step(1/60)
  assert.equal(strikes,0)
  const storm = createWeather({hold:'storm',storage:() => null,random:counter([.3,.6,.1,.9])})
  for (let i = 0; i < 60*120; i++) strikes += storm.step(1/60)
  assert.ok(strikes >= 4 && strikes <= 20,strikes+' strikes in two minutes')
  assert.ok(storm.now.flash >= 0 && storm.now.flash <= 1)
})

test('lightning never flickers: two strokes close together, then a long rest', () => {
  const {weather,dt} = {weather:createWeather({hold:'storm',storage:() => null}),dt:1/60}
  const rises = []
  let was = 0, up = false
  for (let i = 0; i < 60*240; i++) {
    weather.step(dt)
    const {flash} = weather.now
    if (flash > was+.02) { if (!up) rises.push(i*dt); up = true } else up = false
    was = flash
  }
  assert.ok(rises.length > 20)
  for (const t of rises) assert.ok(rises.filter(r => r >= t && r < t+1).length < 3)
})

test('Motion comfort turns lightning into a slow glow without a bolt', () => {
  const weather = createWeather({hold:'storm',storage:() => null})
  weather.calm = true
  let was = 0, most = 0
  for (let i = 0; i < 60*120; i++) {
    weather.step(1/60)
    const {flash,bolt} = weather.now
    assert.equal(bolt,0)
    assert.ok(Math.abs(flash-was) < .01,'the glow comes and goes slowly')
    was = flash
    most = Math.max(most,flash)
  }
  assert.ok(most > .2 && most <= .3)
})

test('the choice is kept in the browser and cycles through the menu order', () => {
  const store = memory()
  const sky = createWeather({storage:store})
  assert.equal(sky.choice,'auto')
  assert.equal(sky.next(),'clear')
  assert.equal(createWeather({storage:store}).choice,'clear')
  for (let i = 0; i < WEATHERS.length; i++) sky.next()
  assert.equal(sky.choice,'clear')
})

test('auto changes the weather after a spell', () => {
  const sky = createWeather({storage:() => null,random:counter([.99,.05,0,.95,.5])})
  const first = sky.kind
  const seen = new Set([first])
  for (let i = 0; i < 60*60*12; i += 30) { sky.step(.5); seen.add(sky.kind) }
  assert.ok(seen.size > 1,'the sky changed: '+[...seen])
})
