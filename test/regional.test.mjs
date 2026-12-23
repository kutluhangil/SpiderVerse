// Each world city's own street dress and boats: lamps whose light falls
// where the city lamp's does, hydrants only in the United States, a
// paving of its own, and boat lanes that keep well off every shore.
import test from 'node:test'
import assert from 'node:assert/strict'
import {configureCity} from '../src/island/theme.js'
import {REGIONS,LAMPS,HEAD,region,regionalLamp,hydrantCover} from '../src/island/dress/regional.js'
import {PAVES,CITY_PAVES,paveFinish} from '../src/island/look/paving.js'
import {channelLanes} from '../src/island/water/lanes.js'
import {cityFleet,CITY_BOATS,draws} from '../src/island/water/boats.js'
import {Batch} from '../src/world/batch.js'
import {signal} from '../src/world/street/lamps.js'

const WORLD = ['istanbul','tokyo','paris','netherlands','germany','dubai','london','hongkong']

test('every world city has a lamp of its own; the reference cities keep the city lamp',()=>{
  const kinds = WORLD.map(theme => REGIONS[theme].lamp)
  assert.equal(new Set(kinds).size,WORLD.length)
  for (const kind of kinds) assert(LAMPS[kind],kind)
  for (const theme of ['manhattan','chicago']) {
    configureCity(theme === 'manhattan' ? null : {id:theme,theme})
    assert.equal(region().lamp,undefined)
  }
  configureCity(null)
})

test('a lamp hangs its light where the city lamp does',()=>{
  for (const kind of Object.keys(LAMPS)) {
    const g = regionalLamp(kind)
    const p = g.attributes.position, glow = []
    g.computeBoundingBox()
    assert(g.boundingBox.min.y > -.01,kind+' stands on the ground')
    assert(g.boundingBox.max.y < 11.5,kind+' is a street lamp')
    // The lit face: the lowest vertices out at the head.
    for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)-HEAD.x) < .5 && p.getY(i) > 7.5) glow.push(p.getY(i))
    assert(glow.length,kind+' has a head over the street')
    assert(Math.abs(Math.min(...glow)-HEAD.y) < .3,kind+' head height '+Math.min(...glow))
  }
})

test('hydrants stand only in the United States; elsewhere a flush cover',()=>{
  for (const theme of WORLD) assert.equal(REGIONS[theme].hydrant,false,theme)
  for (const theme of ['manhattan','chicago']) assert.notEqual(REGIONS[theme].hydrant,false)
  const g = hydrantCover()
  g.computeBoundingBox()
  assert(g.boundingBox.max.y < .05)
})

test('a signal lies on its side, takes a frame or a walker post of its own',()=>{
  const size = form => { const b = new Batch(), d = new Batch(), f = new Batch(); signal(b,d,f,form)
    const g = b.geometry(); g.computeBoundingBox(); return g }
  const plain = size(), lie = size({lie:true}), apart = size({apart:true}), frame = size({frame:true})
  assert(lie.boundingBox.min.x < plain.boundingBox.min.x,'the head lies across the arm')
  assert(apart.boundingBox.min.z < plain.boundingBox.min.z-1,'the walker light stands apart')
  assert(frame.attributes.position.count > plain.attributes.position.count)
})

test('each world city lays its own paving, and the shader has no placeholder left',()=>{
  for (const [theme,pave] of Object.entries(CITY_PAVES)) {
    assert(PAVES[pave],theme)
    const glsl = paveFinish(undefined,undefined,undefined,undefined,PAVES[pave])
    assert.doesNotMatch(glsl,/PAVE_/)
    assert.match(glsl,new RegExp(PAVES[pave].cell.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')))
  }
  assert.match(paveFinish(undefined,undefined,undefined,undefined,null),/vec2 q=p\.xz\*\.5;/)
})

// Brute-force distance from a point to the nearest land, on a fine grid.
function shoreDistance(land,x,z,limit) {
  let best = limit
  for (let dz = -limit; dz <= limit; dz += 4) for (let dx = -limit; dx <= limit; dx += 4)
    if (land(x+dx,z+dz)) best = Math.min(best,Math.hypot(dx,dz))
  return best
}

test('the lanes keep at least 40 m off every shore along their length',()=>{
  // A river 300 m wide winding across a 6 km square, an island in it,
  // and a canal too narrow for any boat.
  const centre = x => 600*Math.sin(x/1400)
  const land = (x,z) => Math.abs(z-centre(x)) > 150 && !(Math.abs(z-2600) < 12) ||
    Math.hypot(x-800,z-centre(800)) < 60
  const bounds = [-3000,-3000,3000,3000]
  const lanes = channelLanes(land,bounds)
  assert(lanes.length >= 1,'the river has a lane')
  for (const lane of lanes) assert(lane.slice(1).reduce((sum,p,i) => sum+Math.hypot(p[0]-lane[i][0],p[1]-lane[i][1]),0) >= 500)
  const along = lane => lane.slice(1).reduce((sum,p,i) => sum+Math.hypot(p[0]-lane[i][0],p[1]-lane[i][1]),0)
  assert(along(lanes[0]) > 3000,'the lane follows the river round its bends to the island')
  assert.equal(lanes.length,2,'the island parts the river in two')
  for (const lane of lanes) for (let i = 1; i < lane.length; i++) {
    const a = lane[i-1], b = lane[i], length = Math.hypot(b[0]-a[0],b[1]-a[1])
    for (let t = 0; t <= 1; t += 10/length) {
      const x = a[0]+(b[0]-a[0])*t, z = a[1]+(b[1]-a[1])*t
      assert(x > bounds[0]+40 && x < bounds[2]-40 && z > bounds[1]+40 && z < bounds[3]-40)
      assert(shoreDistance(land,x,z,44) >= 40,`(${x.toFixed(0)}, ${z.toFixed(0)}) is near a shore`)
      assert(Math.abs(z-2600) > 100,'no lane in the canal')
    }
  }
  assert.deepEqual(channelLanes(land,bounds),lanes,'the same water, the same lanes')
  assert.deepEqual(channelLanes(() => true,bounds),[],'no water, no lanes')
})

test('every city fleet is drawn, two boats a lane, apart',()=>{
  for (const kinds of Object.values(CITY_BOATS)) for (const kind of kinds) assert(draws[kind],kind)
  const fleet = cityFleet('istanbul',[[[0,0],[1000,0]],[[0,500],[900,500]]])
  assert.equal(fleet.length,4)
  assert.equal(fleet[0][0],'vapur')
  assert.equal(fleet[0][1],'lane0')
  assert.equal(Math.abs(fleet[1][3]-fleet[0][3]),.5)
  for (const kind of ['vapur','mouche','twin','canal']) {
    const b = new Batch(); draws[kind](b)
    const g = b.geometry(); g.computeBoundingBox()
    assert(g.boundingBox.max.x-g.boundingBox.min.x > 15,kind)
  }
})
