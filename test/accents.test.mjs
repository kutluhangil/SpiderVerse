// City accents: the cities that have them take turns through their voices
// at gaps of 18 to 38 seconds, only while sound is on.
import test from 'node:test'
import assert from 'node:assert/strict'
import {accents,VOICES} from '../src/sound/accents.js'

const sound = on => { const played = []; return {on, played, effect(play){ played.push(play) }} }

test('each voiced city plays its accents in turn, spaced apart',()=>{
  const a = accents('istanbul',()=>0), s = sound(true)
  for (let t = 0; t < 60; t += .5) a.step(.5,s)
  // First after 6 s, then every 18 s: at 6, 24, 42, 60.
  assert.equal(s.played.length,4)
  assert.equal(a.voices,VOICES.istanbul.length)
})

test('nothing plays with sound off, or in a city with no accents',()=>{
  const off = sound(false), quiet = sound(true)
  const a = accents('tokyo',()=>0), b = accents('manhattan',()=>0)
  for (let t = 0; t < 120; t += 1) { a.step(1,off); b.step(1,quiet) }
  assert.equal(off.played.length,0)
  assert.equal(quiet.played.length,0)
})
