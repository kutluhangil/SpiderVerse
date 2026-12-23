// Physics 2.7 (game/motion/glide.js): glide and slingshot, each on an
// input of its own. Without them the motor runs tick for tick as on 2.6;
// with them, the glide's fall, pace and ending, and the sling's draw,
// throw and rest stay inside their limits.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createMotor,PHYSICS_VERSION} from '../src/game/motor.js'
import {GLIDE,SLING,slingshot} from '../src/game/motion/glide.js'
import {Vector3} from 'three'
import {play} from './fixtures/motor-runs.mjs'

// Recorded on physics 2.6, before glide.js: five runs through the towers.
const ON_2_6 = 2532503326

test('runs that never ask for the new moves are the same, bit for bit, as on 2.6',() => {
  assert.equal(PHYSICS_VERSION,'2.7')
  assert.equal(play().hash,ON_2_6)
  // Asking for them as false is the same as not asking.
  assert.equal(play(input => ({...input,glide:false,sling:false})).hash,ON_2_6)
})

const solid = {grip:true,roof:true,camera:true,player:true,tag:'building'}
const idle = {x:0,y:0,run:false,walk:false,grip:false,jump:false,jumpDown:false,gripUp:false,dive:false}
const edges = [['x',-4e3,1],['x',4e3,-1],['z',-4e3,1],['z',4e3,-1]]
const flat = v => Math.hypot(v.x,v.z)

function fall({glide = true,height = 400,over = 'street',ticks = 900,input = {}} = {}) {
  const tower = {x:0,y:-19.2,z:0,w:12,h:height,d:12,...solid}
  const motor = createMotor({shapes:[tower],edges,...over === 'water' ? {crossing:true,waterAt:() => true} : {}})
  // A shape's y is its middle: the roof is half its height above.
  motor.reset([0,tower.y+height/2+.02,0],Math.PI)
  const seen = []
  for (let i = 0; i < ticks; i++) {
    const leave = i < 40
    motor.step(i/60,1/60,{...idle,y:1,run:leave,jump:i < 3,jumpDown:i === 0,glide:glide && i > 60,...input},0,0)
    seen.push({y:motor.position.y,vy:motor.velocity.y,pace:flat(motor.velocity),glide:!!motor.action.glide,mode:motor.action.mode,
      sling:motor.action.sling})
  }
  return seen
}

test('a glide eases the fall to 6 m/s and never runs faster than a swing',() => {
  const seen = fall()
  const gliding = seen.filter(s => s.glide)
  assert(gliding.length > 120,'glided '+gliding.length+' ticks')
  const settled = gliding.slice(60)
  assert(settled.every(s => s.vy >= -GLIDE.fall-.05),'slowest fall '+Math.min(...settled.map(s => s.vy)))
  assert(gliding.every(s => s.pace <= GLIDE.most+.5),'fastest '+Math.max(...gliding.map(s => s.pace)))
  // Without the glide the same fall is far faster.
  const free = fall({glide:false})
  assert(Math.min(...free.map(s => s.vy)) < -25)
})

test('a glide ends by itself close above the street or the water',() => {
  for (const over of ['street','water']) {
    const seen = fall({over,height:140,ticks:1400})
    const last = seen.findLastIndex(s => s.glide)
    assert(last > 0,over)
    assert(seen.slice(last+1).every(s => !s.glide),over)
    const ground = over === 'water' ? -22.2 : -19.2
    assert(seen[last].y-ground <= GLIDE.floor+1.5,`${over}: let go ${seen[last].y-ground} m up`)
  }
})

test('a glide stays off while a line is held or a dive is on',() => {
  assert(fall({input:{grip:true}}).every(s => !s.glide))
  assert(fall({input:{dive:true}}).every(s => !s.glide))
})

function roof() {
  const tower = {x:0,y:-19.2,z:0,w:60,h:60,d:60,...solid}
  const motor = createMotor({shapes:[tower],edges})
  motor.reset([0,tower.y+30.02,0],Math.PI)
  for (let i = 0; i < 30; i++) motor.step(i/60,1/60,idle,0,0)
  return motor
}

test('the slingshot draws in 0.8 s with the feet held, throws at up to 32 m/s, then rests 3 s',() => {
  const motor = roof()
  let t = 1
  const tick = input => { motor.step(t,1/60,{...idle,...input},0,0); t += 1/60 }
  const start = motor.position.clone()
  for (let i = 0; i < 70; i++) tick({sling:true,grip:true,y:-1})
  assert(motor.position.distanceTo(start) < .05,'the feet hold')
  assert.equal(motor.action.sling,1)
  tick({})
  const speed = motor.velocity.length()
  assert(speed > SLING.most-.5 && speed <= SLING.most+1e-9,'thrown at '+speed)
  assert(motor.velocity.y > 0)
})

test('after a throw the slingshot rests 3 s before it draws again',() => {
  const v = new Vector3(), action = {}, sling = slingshot(v,action), dt = 1/60
  for (let i = 0; i < 60; i++) assert.equal(sling.step(dt,true,true,0),'hold')
  assert.equal(sling.step(dt,false,true,0),'throw')
  let held = 0
  for (let i = 0; i < 4*60 && !held; i++) if (sling.step(dt,true,true,0) === 'hold') held = (i+1)*dt
  assert(held > SLING.rest-dt && held < SLING.rest+2*dt,'drew again after '+held+' s')
})

test('a short tug does not throw, and the slingshot is not drawn in the air',() => {
  const motor = roof()
  let t = 1
  const tick = input => { motor.step(t,1/60,{...idle,...input},0,0); t += 1/60 }
  for (let i = 0; i < 5; i++) tick({sling:true,grip:true,y:-1})
  tick({})
  assert(motor.velocity.length() < 1,'a tug')
  const air = fall({glide:false,ticks:400,input:{sling:true}})
  assert(air.every(s => s.mode === 'ground' || s.mode === 'land' || !s.sling))
})
