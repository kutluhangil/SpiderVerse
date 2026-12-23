// One Sound switch: the effects and the music on and off together, kept in
// one setting, and a browser that muted either of the two old switches
// starts muted. The Music button turns the score alone off and on.
import test from 'node:test'
import assert from 'node:assert/strict'

function storage(entries={}) {
  const map = new Map(Object.entries(entries))
  return {getItem:k=>map.has(k)?map.get(k):null, setItem:(k,v)=>map.set(k,String(v)), removeItem:k=>map.delete(k), map}
}

async function sound(entries) {
  const before = {localStorage:globalThis.localStorage, document:globalThis.document}
  const store = storage(entries)
  globalThis.localStorage = store
  globalThis.document = {hidden:false, addEventListener(){}}
  try {
    const {createSound} = await import('../src/sound.js')
    return {sound:createSound(), store, restore:()=>Object.assign(globalThis,before)}
  } catch (e) { Object.assign(globalThis,before); throw e }
}

test('sound starts on, and one switch turns it off and on, kept in one setting',async()=>{
  const {sound:s, store, restore} = await sound()
  try {
    assert.equal(s.on,true)
    s.toggle()
    assert.equal(s.on,false)
    assert.deepEqual([...store.map],[['swing-sound','off']])
    s.toggle()
    assert.equal(s.on,true)
    assert.equal(store.map.size,0)
  } finally { restore() }
})

test('a browser that muted the sound or the music starts muted',async()=>{
  for (const entries of [{'swing-sound':'off'},{'swing-music':'off'},{'swing-sound':'off','swing-music':'off'}]) {
    const {sound:s, store, restore} = await sound(entries)
    try {
      assert.equal(s.on,false,JSON.stringify(entries))
      // Turned on again, the old music setting goes with it.
      s.toggle()
      assert.equal(s.on,true)
      assert.equal(store.map.size,0)
    } finally { restore() }
  }
})

test('the Music button turns off the score alone, and the browser keeps it',async()=>{
  const {sound:s, store, restore} = await sound()
  try {
    assert.equal(s.music,true)
    s.toggleMusic()
    assert.deepEqual([s.on,s.music],[true,false])
    assert.deepEqual([...store.map],[['swing-tune','off']])
    // The Sound switch leaves the score off.
    s.toggle()
    s.toggle()
    assert.deepEqual([s.on,s.music],[true,false])
    s.toggleMusic()
    assert.deepEqual([s.on,s.music],[true,true])
    assert.equal(store.map.size,0)
  } finally { restore() }
})

test('a browser starts with the music as it was left, and asking for music turns the sound on',async()=>{
  const {sound:s, store, restore} = await sound({'swing-tune':'off'})
  try {
    assert.deepEqual([s.on,s.music],[true,false])
    s.toggle()
    assert.deepEqual([s.on,s.music],[false,false])
    s.toggleMusic()
    assert.deepEqual([s.on,s.music],[true,true])
    assert.equal(store.map.size,0)
  } finally { restore() }
})

// Each city's street bed (scripts/sound/streets.mjs → sound/streets.js).
import {existsSync,statSync} from 'node:fs'
import {CITY_LIST} from '../src/cities/registry.js'
import {STREETS,street} from '../scripts/sound/streets.mjs'
import {BED,bedLevel,bedUrl,createStreetBed} from '../src/sound/streets.js'

test('every city has a street bed of its own, under 300 KB once made',()=>{
  assert.deepEqual(Object.keys(STREETS).sort(),CITY_LIST.map(c=>c.name).sort())
  const made=CITY_LIST.map(c=>bedUrl(c.name)).filter(u=>existsSync(u))
  // npm run sound makes them; a checkout without out/sound has none yet.
  if(made.length)assert.equal(made.length,CITY_LIST.length)
  for(const u of made)assert(statSync(u).size<300*1024,u.pathname)
})

test('a street bed is a seamless loop of the city\'s own sound',()=>{
  const istanbul=street('istanbul'),dubai=street('dubai')
  for(const bed of [istanbul,dubai]){
    assert.equal(bed.length,Math.round(BED*48000))
    assert(bed.every(Number.isFinite))
    assert(bed.every(v=>Math.abs(v)<=1))
    // Across the seam the step is no larger than between other samples.
    const steps=bed.slice(1).map((v,i)=>Math.abs(v-bed[i])).sort((a,b)=>a-b)
    assert(Math.abs(bed[0]-bed.at(-1))<=steps[Math.floor(steps.length*.999)])
  }
  let apart=0
  for(let i=0;i<istanbul.length;i+=97)apart+=Math.abs(istanbul[i]-dubai[i])
  assert(apart/(istanbul.length/97)>.01,'two cities sound alike')
})

test('only the city being played is fetched, and night, rain and height turn it down',async()=>{
  const asked=[]
  const bed=createStreetBed(url=>{asked.push(url.pathname.split('/').at(-1));return Promise.resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)})})
  const nodes=[]
  const node=()=>{const n={gain:{value:0,setTargetAtTime(v){n.gain.value=v}},connect:o=>o??n,start(){},stop(){}};nodes.push(n);return n}
  const ctx={currentTime:0,createGain:node,createBufferSource:node,decodeAudioData:async()=>({duration:BED+.2})}
  bed.update(ctx,node(),{})
  assert.equal(asked.length,0,'no city, nothing fetched')
  bed.choose('paris')
  bed.update(ctx,node(),{})
  await new Promise(r=>setTimeout(r,5))
  bed.update(ctx,node(),{})
  bed.update(ctx,node(),{})
  assert.deepEqual(asked,['street-paris.mp3'])
  bed.choose('tokyo')
  bed.update(ctx,node(),{})
  assert.deepEqual(asked,['street-paris.mp3','street-tokyo.mp3'])
  const street=bedLevel({}),night=bedLevel({night:1}),rain=bedLevel({rain:1}),high=bedLevel({y:300})
  assert(street>night&&street>rain&&street>high&&high>0)
})
