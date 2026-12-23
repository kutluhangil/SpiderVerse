// The race ghost's trace (game/ghost/trace.js): a 90 s record run comes
// back within 0.3 m everywhere, in about 14 KB, and is read between samples.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {encodeTrace,decodeTrace,traceAt,RATE} from '../src/game/ghost/trace.js'

// A swing-like path: arcs, a dive and a climb, at up to 60 m/s.
function run(seconds = 90) {
  const out = []
  for (let i = 0; i <= seconds*RATE; i++) {
    const t = i/RATE
    out.push([1800*Math.sin(t*.031)+40*Math.sin(t*1.7),120+80*Math.sin(t*.4)+30*Math.abs(Math.sin(t*1.3)),
      -1500*Math.cos(t*.027)+25*Math.cos(t*2.1),Math.sin(t*.3)*3+t*.05])
  }
  return out
}

test('a 90 s run comes back within 0.3 m and 1°, in about 14 KB',() => {
  const samples = run()
  const text = encodeTrace(samples)
  assert(text.length < 1.4*14*1024,text.length+' characters')
  const back = decodeTrace(text)
  assert.equal(back.length,samples.length*4)
  let far = 0, turn = 0
  samples.forEach(([x,y,z,yaw],i) => {
    far = Math.max(far,Math.hypot(back[i*4]-x,back[i*4+1]-y,back[i*4+2]-z))
    turn = Math.max(turn,Math.abs(Math.atan2(Math.sin(back[i*4+3]-yaw),Math.cos(back[i*4+3]-yaw))))
  })
  assert(far < .3,far+' m')
  assert(turn < Math.PI/180,turn+' rad')
})

test('the ghost is read between its samples and held at the ends',() => {
  const trace = decodeTrace(encodeTrace([[0,0,0,0],[10,0,0,0],[20,0,0,0]]))
  assert(Math.abs(traceAt(trace,.5/RATE).x-5) < .03)
  assert.equal(traceAt(trace,-1).x,0)
  assert(Math.abs(traceAt(trace,99).x-20) < .03)
  assert.equal(traceAt(new Float32Array(0),1),null)
  assert.equal(decodeTrace('').length,0)
})

test('the ghost keeps a record only, and never touches the flight',() => {
  const source = readFileSync(new URL('../src/game/ghost/index.js',import.meta.url),'utf8')
  assert.match(source,/race\.result\?\.record/)
  assert.doesNotMatch(source,/motor\.(reset|step|position\.set|velocity)|solid\(|sound\.|chain\./)
})
