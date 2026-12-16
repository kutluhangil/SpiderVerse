// The style chain: moves strung together in the air score with a rising
// multiplier, a trick counts only inside a chain, and half a second on the
// ground banks it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {combo,multiplier,POINTS} from '../src/game/combo.js'

const act = (mode,{vy = 0,speed = 0,dive = false} = {}) => ({mode,dive,velocity:{x:speed,y:vy,z:0}})
const run = (c,feats,list) => { for (const [a,dt = 1/60] of list) c.step(a,dt,feats) }

test('the multiplier climbs one step every two moves, up to ten',()=>{
  assert.deepEqual([0,1,2,3,4,5,19,40].map(multiplier),[1,1,1,2,2,3,10,10])
})

test('swing, wall run and swing bank once on the ground',()=>{
  const banked = [], feats = {count:0,last:null}
  const c = combo({bank:b => banked.push(b)})
  run(c,feats,[[act('ground')],[act('swing',{speed:20})],[act('air')],[act('wall')],[act('air')],[act('swing',{speed:10})]])
  assert.equal(c.moves,3)
  assert.equal(c.points,POINTS.swing+40+POINTS.wall+POINTS.swing+20)
  run(c,feats,[[act('ground'),.3]])
  assert.equal(banked.length,0)
  run(c,feats,[[act('ground'),.3]])
  assert.deepEqual(banked,[{score:(POINTS.swing+40+POINTS.wall+POINTS.swing+20)*2,moves:3,mult:2}])
  assert.equal(c.moves,0)
})

test('a lone move is not banked, and a trick needs a chain to count',()=>{
  const banked = [], feats = {count:0,last:null}
  const c = combo({bank:b => banked.push(b)})
  c.step(act('ground'),1/60,feats)
  feats.count++; feats.last = 'back'
  c.step(act('air'),1/60,feats)
  assert.equal(c.moves,0)
  c.step(act('swing'),1/60,feats)
  feats.count++; feats.last = 'barrel'
  c.step(act('air'),1/60,feats)
  assert.deepEqual(c.last,['Swing','Barrel Roll'])
  c.cancel()
  run(c,feats,[[act('ground'),1]])
  assert.equal(banked.length,0)
})

test('a dive counts at speed, and a long flight once',()=>{
  const feats = {count:0,last:null}
  const c = combo()
  run(c,feats,[[act('air',{vy:-30,speed:30,dive:true})],[act('air',{vy:-50,speed:20,dive:true})],[act('air'),5]])
  assert.deepEqual(c.last,['Dive','Big Air'])
  run(c,feats,[[act('air'),5]])
  assert.equal(c.moves,2)
})
