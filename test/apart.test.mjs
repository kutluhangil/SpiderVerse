// The player set apart from the city, and what parts in front of them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {readFileSync} from 'node:fs'
import {parting,partCode} from '../src/render/part.js'
import {apartCode} from '../src/render/apart.js'
import {levels} from '../src/render/look.js'
import {lenses} from '../src/island/look/lights.js'

test('the line of sight runs from the lens to the chest of the player',()=>{
  const ticks=[],camera=new PerspectiveCamera()
  camera.position.set(0,3,5)
  const ctx={u:{},tick:fn=>ticks.push(fn),actor:{root:{position:new Vector3(0,2,1)}}}
  parting(ctx)
  ticks[0](0,1/60,camera,new Vector3(9,9,9))
  const {x,y,z,w}=ctx.u.sightArm.value
  assert.deepEqual([x,y,z,w].map(v=>+v.toFixed(6)),[0,0,-1,4])
  // Without a player yet it follows the place the game starts at.
  delete ctx.actor
  ticks[0](0,1/60,camera,new Vector3(0,2,2))
  assert.equal(+ctx.u.sightArm.value.w.toFixed(6),3)
})

test('every gain of the player is on at every level and can be switched off',()=>{
  for(const level of levels)for(const name of ['apart','signlight','footing','cloth','part'])assert.equal(level[name],1,name)
  assert.match(apartCode,/if\(cue\.x\+cue\.y<\.001/)
  assert.match(partCode,/return cue\.w\*/)
})

test('only posts, signs, ironwork and leaves part, never a wall or a street',()=>{
  const index=readFileSync(new URL('../src/island/index.js',import.meta.url),'utf8')
  assert.equal(index.split(/trim\('Island \w+',true\)/).length-1,1,'the posts alone')
  const wash=readFileSync(new URL('../src/render/wash.frag',import.meta.url),'utf8')
  assert.match(wash,/#ifdef PARTS\n  if\(dist<sightArm\.w&&parted\(p\)>partDots\(\)\)discard;\n#endif/)
})

test('a street lamp that lights the player hangs where its lens is drawn',()=>{
  const matrix=[1,0,0,0,0,1,0,0,0,0,1,0,4,-19.14,7,1]
  const [x,y,z]=lenses({kinds:['pool'],matrices:[matrix]})
  assert.equal(x,4)
  assert.equal(z,7)
  assert.ok(Math.abs(y-(-19.2+8.33))<1e-9)
})
