// The title page's globe and turning hero: places land where they are,
// the land data is small and on the map, and the turn steps 15° a frame.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PLACES,project,landAt,rings} from '../src/globe.js'
import {frameOf,homeOf,FRAMES} from '../src/turntable.js'
import {CITY_LIST as CITIES} from '../src/cities/registry.js'

test('every city has a place on the globe',()=>{
  for (const c of CITIES) assert(PLACES[c.name],c.name)
  assert.equal(Object.keys(PLACES).length,CITIES.length)
})

test('a city faced is at the globe centre, and the far side is hidden',()=>{
  for (const [name,[lat,lon]] of Object.entries(PLACES)) {
    const p = project(lat,lon,{lat,lon},100,200,200)
    assert(p.front,name)
    assert(Math.abs(p.x-200) < 1e-9 && Math.abs(p.y-200) < 1e-9,name)
    assert.equal(project(-lat,lon+180,{lat,lon},100).front,false,name)
  }
  // Seen from the equator at the meridian: east is right, north is up.
  const view = {lat:0,lon:0}
  assert.deepEqual([project(0,90,view,1).x,project(90,0,view,1).y].map(v => Math.round(v*1e6)/1e6),[1,-1])
  // Tokyo lies east of Istanbul, which lies east of London.
  const v = {lat:45,lon:60}, x = n => project(...PLACES[n],v,1).x
  assert(x('tokyo') > x('istanbul') && x('istanbul') > x('london'))
})

test('the land is small, in bounds, and where the cities are',()=>{
  const size = readFileSync(new URL('../src/cities/globe-data.js',import.meta.url)).length
  assert(size < 25*1024,size+' bytes')
  for (const r of rings) for (let i = 0; i < r.length; i += 2) {
    assert(r[i] >= -180 && r[i] <= 180)
    assert(r[i+1] >= -90 && r[i+1] <= 90)
  }
  for (const name of ['paris','berlin','frankfurt','chicago','dubai']) assert(landAt(...PLACES[name]),name)
  assert(!landAt(0,-150),'the Pacific')
  assert(!landAt(30,-40),'the Atlantic')
})

test('the hero turns 15° a frame and settles facing front',()=>{
  assert.equal(FRAMES,24)
  assert.equal(frameOf(0),0)
  assert.equal(frameOf(15),1)
  assert.equal(frameOf(-15),23)
  assert.equal(frameOf(360+7),0)
  assert.equal(frameOf(8),1)
  assert.equal(homeOf(170),0)
  assert.equal(homeOf(190),360)
  assert.equal(homeOf(-200),-360)
})

test('leaving through the rift marks the next page, which opens it',async()=>{
  const store = new Map()
  globalThis.sessionStorage = {getItem:k => store.get(k) ?? null,setItem:(k,v) => store.set(k,v),removeItem:k => store.delete(k)}
  const {rift,RIFT} = await import('../src/rift.js')
  let went = false
  rift(() => { went = true })
  assert(went)
  assert.equal(store.get(RIFT),'1')
  // The page's head reads the same key.
  const head = readFileSync(new URL('../index.html',import.meta.url),'utf8')
  assert.match(head,new RegExp(`sessionStorage\\.getItem\\('${RIFT}'\\)`))
  delete globalThis.sessionStorage
})
