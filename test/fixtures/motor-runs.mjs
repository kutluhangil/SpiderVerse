// Five scripted runs through a block of towers, for proving the motor the
// same tick for tick: every position and velocity, folded into one hash.
import {createMotor} from '../../src/game/motor.js'

const solid = {grip:true,roof:true,camera:true,player:true,tag:'building'}
const towers = []
for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) {
  const h = 40+((i*7+k*13+50)%9)*14
  towers.push({x:i*48,y:-19.2,z:k*48,w:22,h,d:22,...solid})
}
const top = (i,k) => towers.find(t => t.x === i*48 && t.z === k*48)

const idle = {x:0,y:0,run:false,walk:false,grip:false,jump:false,jumpDown:false,gripUp:false,dive:false}
// Each run: where it starts and its input at tick i.
export const RUNS = [
  ['swing chain',[0,0,0],i => ({...idle,y:1,run:true,jump:i%150 < 4,jumpDown:i%150 === 0,grip:i%150 > 20 && i%150 < 120,gripUp:i%150 === 120})],
  ['dive',[1,1,0],i => ({...idle,y:1,jump:i < 3,jumpDown:i === 0,dive:i > 30 && i < 200})],
  ['held jump fall',[-1,0,0],i => ({...idle,y:1,run:true,jump:i%200 < 90,jumpDown:i%200 === 0})],
  ['grip and back on a roof',[0,-1,0],i => ({...idle,y:i < 300 ? -1 : 1,grip:i < 300,run:i > 300})],
  ['steered swing',[2,0,0],i => ({...idle,x:Math.sin(i/40),y:1,run:true,jump:i%180 < 3,jumpDown:i%180 === 0,grip:i%180 > 15 && i%180 < 150})]
]

export function play(make = input => input, ticks = 900) {
  let hash = 2166136261
  const fold = n => {
    const bytes = new Uint8Array(new Float64Array([n]).buffer)
    for (const b of bytes) hash = Math.imul(hash^b,16777619)>>>0
  }
  const ends = []
  for (const [,[i,k],input] of RUNS) {
    const motor = createMotor({shapes:towers,edges:[['x',-4e3,1],['x',4e3,-1],['z',-4e3,1],['z',4e3,-1]]})
    const t = top(i,k)
    motor.reset([t.x,t.y+t.h+.02,t.z],Math.PI*.75)
    for (let n = 0; n < ticks; n++) {
      motor.step(n/60,1/60,make(input(n),n),0,0)
      for (const c of motor.position.toArray()) fold(c)
      for (const c of motor.velocity.toArray()) fold(c)
    }
    ends.push(motor.position.toArray().map(c => Math.round(c*100)/100))
  }
  return {hash,ends}
}
