// The numbers looks.mjs puts on a picture.
import test from 'node:test'
import assert from 'node:assert/strict'
import { measure, difference, seam, flicker, silhouette } from '../scripts/lib/picture.mjs'
import { spots } from '../scripts/lib/spots.mjs'
import { cities } from '../src/map.js'

const paint = (n,color) => Uint8Array.from({length:n*3},(_,i) => color[i%3])
const join = (...parts) => Uint8Array.from(parts.flatMap(p => [...p]))

test('each share counts only its own pixels', () => {
  const m = measure(join(paint(1,[0,0,0]),paint(1,[255,255,255]),paint(1,[10,20,220]),paint(1,[240,170,60])))
  assert.equal(m.dark,25)
  assert.equal(m.blown,25)
  assert.equal(m.blue,25)
  assert.equal(m.warm,25)
})

test('the same picture differs by nothing and another size is not compared', () => {
  const a = paint(12,[90,80,70])
  assert.equal(difference(a,a),0)
  assert.equal(difference(paint(4,[0,0,0]),paint(4,[255,255,255])),100)
  assert.equal(difference(a,paint(11,[90,80,70])),null)
})

test('a straight edge is a seam and an even slope is not', () => {
  const width = 8, rows = c => join(...c.map(v => paint(width,[v,v,v])))
  const edge = seam(rows([200,200,200,120,120]),width,0,4)
  assert.equal(edge.row,3)
  assert.ok(Math.abs(edge.jump-80*Math.sqrt(3)) < 1e-6)
  assert.ok(seam(rows([200,198,196,194,192]),width,0,4).jump < 4)
  assert.equal(seam(rows([200,200,200,120,120]),width,0,2).jump,0,'outside the rows asked for')
})

test('a steady picture that slides does not flicker; one that blinks does', () => {
  const width = 12, scene = Array.from({length:20},(_,i) => (i*53)%256)
  const frame = k => Uint8Array.from({length:width},(_,x) => scene[x+k])
  assert.equal(flicker([frame(0),frame(1),frame(2)],width,1),0)
  const back = k => Uint8Array.from({length:width},(_,x) => scene[x+4-k])
  assert.equal(flicker([back(0),back(1),back(2)],width,-1),0)
  assert.ok(flicker([frame(0),frame(1).map(v => 255-v)],width,1) > 10)
})

test('every city has a street to stand in', () => {
  for (const {name} of cities) assert.equal(spots[name]?.street.length,3,name)
})

test('a figure is measured against what stands round its outline', () => {
  const width = 12, height = 12, inside = (x,y) => x > 3 && x < 8 && y > 3 && y < 8
  const figure = Uint8Array.from({length:width*height},(_,i) => +inside(i%width,Math.floor(i/width)))
  const scene = (own,behind) => join(...Array.from(figure,f => paint(1,Array(3).fill(f ? own : behind))))
  const clear = silhouette(scene(160,40),figure,width)
  assert.ok(Math.abs(clear.apart-120) < 1e-6)
  assert.equal(clear.lost,0)
  assert.equal(silhouette(scene(44,40),figure,width).lost,100)
  assert.equal(silhouette(scene(1,2),new Uint8Array(width*height),width),null)
})
