// The people a rescue mission is for (world/sidewalk/stranded.js): figures of
// the pavement crowd who wave from their roof, look at the player as they
// come, clap once safe and leave after the mission.
import test from 'node:test'
import assert from 'node:assert/strict'
import {stranded} from '../src/world/sidewalk/stranded.js'
import {cast} from '../src/world/sidewalk/wardrobe.js'
import {CHEER} from '../src/world/sidewalk/cheer.js'

const points = [[0,50,0],[60,40,0],[120,30,0]]

function stage() {
  const ctx = {}, state = {done:0,t:0}
  const crew = stranded(ctx,points.map(p => [...p]),() => state.done)
  const run = (player,seconds) => {
    let seen = []
    for (const end = state.t+seconds; state.t < end; state.t += 1/60) {
      seen = []
      for (const visit of ctx.sidewalkGuests) visit(state.t,1/60,null,player,seen)
    }
    return seen
  }
  return {ctx,state,crew,run}
}

test('each stands where the mission puts them, with both hands free, waving from afar',() => {
  const {crew,run} = stage()
  const seen = run({x:-200,y:80,z:0},1)
  assert.deepEqual(seen.map(a => [a.x,a.y,a.z]),points)
  assert(seen.every(a => a.react === 'wave' && a.cheer === 1 && a.alpha === 1))
  assert(crew.people.every(a => cast[a.design].prop === 'none'))
  assert.equal(new Set(crew.people.map(a => a.design)).size,3)
})

test('they turn to the player and look, then clap for a while once they are safe',() => {
  const {state,run} = stage()
  const player = {x:6,y:52,z:0}
  let [a,b] = run(player,4)
  assert.equal(a.react,'look')
  assert(Math.abs(a.yaw-Math.PI/2) < .05,'faces the player')
  assert(Math.abs(a.lookSide) < .1 && a.lookHeight > 0,'and looks up at them')
  assert.equal(b.react,'wave','the next one still waves')
  state.done = 1
  ;[a] = run(player,1)
  assert.equal(a.react,'clap')
  ;[a,b] = run(player,6)
  assert.equal(a.react,'look')
  assert.equal(b.react,'wave')
})

test('a gesture is put down before the next is taken up',() => {
  const {run} = stage()
  run({x:-200,y:80,z:0},1)
  const [a] = run({x:6,y:52,z:0},CHEER.rise/2)
  assert(a.react === 'wave' && a.cheer < 1 && a.cheer > 0)
})

test('they stay a few seconds after the mission, then fade and are gone for good',() => {
  const {ctx,crew,run} = stage()
  run({x:0,y:52,z:3},1)
  crew.end()
  assert.equal(run({x:0,y:52,z:3},4).length,3)
  const fading = run({x:0,y:52,z:3},1.5)
  assert(fading.every(a => a.alpha > 0 && a.alpha < 1))
  assert.equal(run({x:0,y:52,z:3},2).length,0)
  assert.equal(ctx.sidewalkGuests.length,0)
  // A new try at once: the last one's people make way.
  const next = stage()
  next.crew.end()
  next.crew.leave()
  assert.equal(next.ctx.sidewalkGuests.length,0)
})
