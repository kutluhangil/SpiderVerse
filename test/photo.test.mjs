// A photo is drawn again at up to twice the size of the screen's picture
// (src/photo.js), within what the card and its memory allow.
import test from 'node:test'
import assert from 'node:assert/strict'
import { enlarged } from '../src/photo.js'

test('a photo is twice the picture on each side where there is room',() => {
  assert.equal(enlarged(1280,720),2)
  assert.equal(enlarged(1920,1080,{side:16384}),2)
})

test('a large window is held to the memory a photo may take',() => {
  const by = enlarged(2560,1440,{side:16384})
  assert(by > 1 && by < 2)
  assert(2560*by*1440*by <= 8.3e6+1)
  const phone = enlarged(900,1700,{low:true})
  assert(phone > 1 && 900*phone*1700*phone <= 3.2e6+1)
})

test('no side is wider than the card allows, and none shrinks',() => {
  assert(3000*enlarged(3000,500,{side:4096}) <= 4096)
  assert.equal(enlarged(3840,2160),1)
  assert.equal(enlarged(1290,2796,{low:true}),1)
})
