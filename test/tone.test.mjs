// The tone curve (render/tone.js), read back from its shader and run on the
// page: the same few lines, with GLSL's vectors written out.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { toneShader } from '../src/render/tone.js'
import { levels } from '../src/render/look.js'

const frag = readFileSync(new URL('../src/render/finish.frag',import.meta.url),'utf8')

test('the film ends in the tone curve and the curve has its gain at every level', () => {
  assert.ok(frag.includes('/* tone */'))
  assert.match(frag,/gl_FragColor=vec4\(developed\(/)
  assert.ok(!/vec3 filmic\(/.test(frag),'one curve only')
  for (const level of levels) assert.equal(level.curve,1)
})

test('at gain 0 every step falls back to the old curve', () => {
  assert.match(toneShader,/mix\(3\.44,3\.85,develop\.x\)/)
  assert.match(toneShader,/mix\(each,whole,\.4\*develop\.x\*/)
  assert.match(toneShader,/least=\.36\*develop\.x/)
  assert.match(toneShader,/weave\*develop\.x/)
})

test('pure blue comes back as navy of the same lightness', () => {
  const grey = c => .265*c[0]+.61*c[1]+.125*c[2]
  const c = [0,0,.8], hi = .8, low = 0, y = grey(c), least = .36
  const back = (least*hi-low)/(y-low+least*(hi-y))
  const navy = c.map(v => v+(y-v)*Math.min(1,back))
  assert.ok(Math.abs(grey(navy)-y) < 1e-9)
  assert.ok(Math.min(...navy) >= least*Math.max(...navy)*.999)
})
