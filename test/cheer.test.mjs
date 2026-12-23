// People on the pavement react to the player (world/sidewalk/cheer.js): at
// most six at a time, for two to four seconds, then back to their walk on
// their own path, with a flash only outside Comfort.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cheering,CHEER} from '../src/world/sidewalk/cheer.js'

const crowd = n => Array.from({length:n},(_,i) => ({x:i*.7-n*.35,y:0,z:2,yaw:0,seed:i*1.37+.2,speed:1.2,offset:0,
  route:{},role:'walk'}))

function frame(cheer,people,player,t,dt = 1/60,mood) {
  cheer.begin()
  for (const a of people) cheer.offer(a,player.x-a.x,player.z-a.z,player.y-a.y)
  return cheer.end(t,dt,mood)
}

test('a landing close by stops at most six people, the nearest, for two to four seconds',() => {
  const cheer = cheering(), people = crowd(30), player = {x:0,y:1,z:0}
  for (let t = 0; t < 1; t += 1/60) frame(cheer,people,player,t)
  const going = people.filter(a => a.react)
  assert.equal(going.length,CHEER.most)
  const far = Math.min(...people.filter(a => !a.react).map(a => Math.hypot(a.x,a.z-0)))
  assert(going.every(a => Math.hypot(a.x,a.z) <= far+1e-9),'the nearest')
  for (const a of going) {
    const span = a.reactUntil-a.reactFrom
    assert(span >= CHEER.least && span <= CHEER.longest,span)
  }
})

test('a high pass or a far landing stirs nobody',() => {
  const cheer = cheering(), people = crowd(10)
  for (let t = 0; t < 1; t += 1/60) frame(cheer,people,{x:0,y:CHEER.low+2,z:0},t)
  for (let t = 1; t < 2; t += 1/60) frame(cheer,people,{x:30,y:1,z:0},t)
  assert(people.every(a => !a.react))
})

test('they stand still while they react, then walk on from where they stood',() => {
  const cheer = cheering(), [a] = crowd(1), player = {x:0,y:1,z:0}
  let t = 0
  for (; t < .5; t += 1/60) frame(cheer,[a],player,t)
  assert(a.react && a.cheer > .99)
  const held = a.offset
  for (; t < 1; t += 1/60) frame(cheer,[a],player,t)
  // The walk's clock runs at t*speed+offset; held back by as much as it ran.
  assert(Math.abs((a.offset-held)+.5*a.speed) < .05,'stood still')
  for (; t < 6; t += 1/60) frame(cheer,[a],player,t)
  assert.equal(a.react,null)
  assert.equal(a.cheer,0)
  const walking = a.offset
  for (; t < 7; t += 1/60) frame(cheer,[a],{x:40,y:1,z:0},t)
  assert.equal(a.offset,walking,'walks on')
})

test('with a combo over x5 they clap; the phone flashes only outside Comfort',() => {
  const clap = cheering(), loud = crowd(6)
  frame(clap,loud,{x:0,y:1,z:0},0,1/60,{mult:6})
  assert(loud.every(a => a.react === 'clap'))
  const calm = cheering(), still = crowd(40)
  frame(calm,still,{x:0,y:1,z:0},0,1/60,{calm:true})
  assert(still.every(a => !a.flash))
  const kinds = new Set(crowd(60).map((a,i) => {
    const c = cheering(); frame(c,[a],{x:a.x,y:1,z:a.z},0); return a.react
  }))
  assert.deepEqual([...kinds].sort(),['look','photo','wave'])
})

test('a frame of reactions costs well under 0.3 ms, with no new figure drawn',() => {
  const cheer = cheering(), people = crowd(300), player = {x:0,y:1,z:0}
  for (let t = 0; t < .2; t += 1/60) frame(cheer,people,player,t)
  const start = performance.now()
  let t = .2
  for (let i = 0; i < 600; i++, t += 1/60) frame(cheer,people,player,t)
  const each = (performance.now()-start)/600
  assert(each < .3,each+' ms')
  // Only the pose changes: the poses reach the figures through the pose
  // texture, and the one new mesh is a single set of flash points.
  const sidewalk = readFileSync(new URL('../src/world/sidewalk/cheer.js',import.meta.url),'utf8')
  assert.equal((sidewalk.match(/new (Mesh|InstancedMesh|Points)\(/g) ?? []).length,1)
})
