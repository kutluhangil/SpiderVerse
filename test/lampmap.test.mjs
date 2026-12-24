// The sheet of street lamps the roadway reads from above (island/look/lampmap.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {EDGE,POOL,lampMap} from '../src/island/look/lampmap.js'
import {LAMP_WINDOW,nightShader} from '../src/render/night.js'
import {TILE} from '../src/island/format.js'

// The sheet at a place in the city: [light, known].
function read(map,x,z) {
  map.settle(Infinity)
  const {data,width} = map.texture.image
  const texel = v => Math.floor(((v%LAMP_WINDOW)+LAMP_WINDOW)%LAMP_WINDOW/LAMP_WINDOW*width)
  const t = 2*(texel(x)+width*texel(z))
  return [data[t]/255,data[t+1]/255]
}

test('a pool lies under its post and ends at its reach',() => {
  for (const low of [false,true]) {
    const map = lampMap({low})
    map.show(0,0,[100,-11,60])
    assert.ok(read(map,100,60)[0] > .9)
    assert.equal(read(map,100+POOL+5,60)[0],0)
    assert.deepEqual(read(map,128,200),[0,1],'known, and dark')
    assert.deepEqual(read(map,TILE+30,60),[0,0],'not loaded yet')
  }
})

test('a pool crosses the edge of its tile, whichever tile comes first',() => {
  const first = lampMap(), second = lampMap(), lamp = [TILE-2,-11,60]
  first.show(0,0,lamp)
  first.show(1,0,[])
  second.show(1,0,[])
  second.show(0,0,lamp)
  assert.ok(read(first,TILE+3,60)[0] > .4)
  second.settle(Infinity)
  assert.deepEqual(first.texture.image.data,second.texture.image.data)
})

test('the known lamps ease off toward a tile that is not here',() => {
  const map = lampMap()
  map.show(0,0,[])
  const lone = read(map,TILE-EDGE/2,128)[1]
  assert.ok(Math.abs(lone-.5) < .05)
  assert.ok(read(map,TILE-1,128)[1] < .05)
  map.show(1,0,[])
  assert.equal(read(map,TILE-1,128)[1],1)
  map.drop(1,0)
  assert.ok(Math.abs(read(map,TILE-EDGE/2,128)[1]-lone) < .001)
})

test('pools that meet do not burn out',() => {
  const map = lampMap()
  map.show(0,0,[100,-11,60,104,-11,60,100,-11,64,104,-11,64])
  assert.ok(read(map,102,62)[0] <= 1 && read(map,102,62)[0] > .9)
})

test('a tile west and north of the origin has its own share',() => {
  const map = lampMap()
  map.show(-1,-2,[-40,-11,-300])
  assert.ok(read(map,-40,-300)[0] > .9)
})

test('a tile that left gives its share back, unless another holds it by then',() => {
  const map = lampMap(), across = LAMP_WINDOW/TILE
  map.show(0,0,[100,-11,60])
  map.drop(0,0)
  assert.ok(map.texture.image.data.every(v => v === 0))
  map.show(0,0,[])
  map.show(across,0,[LAMP_WINDOW+100,-11,60])
  map.drop(0,0)
  assert.ok(read(map,100,60)[0] > .9,'the tile that came after keeps it')
})

test('the sheet is written over several frames and sent once',() => {
  const map = lampMap(), sent = () => map.texture.version
  for (let i = 0; i < 3; i++) map.show(i,0,[256*i+100,-11,60])
  const before = sent()
  map.settle(0)
  assert.equal(sent(),before)
  for (let k = 0; k < 2; k++) map.settle(0)
  assert.equal(sent(),before+1)
  map.settle(0)
  assert.equal(sent(),before+1)
})

test('only the roadway reads the sheet',() => {
  assert.match(nightShader,/#ifdef ROADWAY\nuniform sampler2D lampMap;\n#endif/)
})
