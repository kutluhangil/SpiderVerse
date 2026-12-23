// Missions (game/missions): each city's three are well formed and lie near
// its start, and the rules run start to finish: progress, a soaked parcel,
// a held rescue, a caught drone, an aimed photo, a timeout and the stars.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createMission,missionStore,spot,stars,REACH,HOLD,SOAK} from '../src/game/missions/machine.js'
import {CITY_LIST} from '../src/cities/registry.js'

const KINDS = new Set(['delivery','rescue','chase','photo'])
const course = async name => import(name === 'sunset' ? '../src/game/routes/course.js' : `../src/game/routes/${name}.js`)
const planOf = c => [[c.start.x,c.start.y,c.start.z],...c.rings.map(r => [r[0],r[1],r[2]])]

test('every city has three missions of at least two kinds, near its start',async () => {
  for (const {name} of CITY_LIST) {
    const {missions} = await import(`../src/cities/missions/${name}.js`)
    assert.equal(missions.length,3,name)
    assert(new Set(missions.map(m => m.kind)).size >= 2,name)
    const plan = planOf(await course(name))
    for (const m of missions) {
      assert(KINDS.has(m.kind),m.id)
      assert.match(m.id,new RegExp(`^${name}-[123]$`))
      assert(m.title && m.brief && m.limit > m.par && m.par > 0,m.id)
      assert.equal(m.points.length,{delivery:2,rescue:3,photo:1}[m.kind] ?? m.points.length,m.id)
      for (const p of m.points) {
        assert(p.leg < plan.length-1,m.id+' leg')
        const [x,z] = spot(plan,p)
        assert(Math.hypot(x-plan[0][0],z-plan[0][2]) < 2500,`${m.id} lies ${Math.round(Math.hypot(x-plan[0][0],z-plan[0][2]))} m out`)
      }
    }
  }
})

const at = ([x,y,z]) => ({x,y,z})
const run = (m,frames,step) => { for (let i = 0; i < frames; i++) if (m.step(step(i)) !== 'running') break; return m.state }

test('a delivery is picked up, soaked once a dunk, and delivered',() => {
  const m = createMission({kind:'delivery',limit:60,par:20},[[0,0,0],[100,0,0]])
  m.start()
  assert.equal(m.state,'running')
  assert.deepEqual(m.target(),[0,0,0])
  m.step({player:at([1,0,1]),dt:.1})
  assert(m.carrying)
  assert.deepEqual(m.target(),[100,0,0])
  const left = m.left
  m.step({player:at([50,0,0]),dt:.1,water:true})
  m.step({player:at([50,0,0]),dt:.1,water:true})
  assert(Math.abs(left-.2-SOAK-m.left) < 1e-9,'five seconds, once a dunk')
  m.step({player:at([50,0,0]),dt:.1})
  m.step({player:at([100,0,REACH-1]),dt:.1})
  assert.equal(m.state,'done')
  assert.equal(m.stars,3)
})

test('a rescue needs Swing held a second beside each person',() => {
  const m = createMission({kind:'rescue',limit:60,par:30},[[0,0,0],[50,0,0],[90,0,0]])
  m.start()
  m.step({player:at([0,0,0]),dt:.5,input:{grip:true}})
  m.step({player:at([0,0,0]),dt:.5,input:{grip:false}})
  assert.equal(m.done,0,'let go before the second')
  run(m,30,() => ({player:at([0,0,0]),dt:.1,input:{grip:true}}))
  assert.equal(m.done,1)
  for (const p of [[50,0,0],[90,0,0]]) run(m,(HOLD+.2)/.1,() => ({player:at(p),dt:.1,input:{grip:true}}))
  assert.equal(m.done,3)
  assert.equal(m.state,'done')
})

test('the drone flies its loop until caught, and a slow chase times out',() => {
  const loop = [[0,30,0],[400,30,0],[400,30,400],[0,30,400]]
  const caught = createMission({kind:'chase',limit:30,par:10},loop)
  caught.start()
  assert.equal(run(caught,600,i => ({player:at(caught.drone ?? loop[0]),dt:.05})),'done')
  const slow = createMission({kind:'chase',limit:5,par:2},loop)
  slow.start()
  assert.equal(run(slow,200,() => ({player:at([-500,0,-500]),dt:.05})),'failed')
  assert.equal(slow.left,0)
})

test('a photo counts only from the spot, aimed within 20° of the landmark',() => {
  const m = createMission({kind:'photo',limit:30,par:10},[[0,0,0]],[0,0,-200])
  m.start()
  m.step({player:at([0,0,0]),dt:.1,look:{x:1,y:0,z:0},photo:true})
  assert.equal(m.state,'running','looking away')
  m.step({player:at([200,0,0]),dt:.1,look:{x:-.7,y:0,z:-.7},photo:true})
  assert.equal(m.state,'running','away from the spot')
  const a = 15*Math.PI/180
  m.step({player:at([5,0,0]),dt:.1,look:{x:-Math.sin(a),y:0,z:-Math.cos(a)},photo:true})
  assert.equal(m.state,'done')
  assert(m.photo)
})

test('stars by par, and the best kept per city in the browser',() => {
  assert.deepEqual([stars(10,20),stars(30,20),stars(31,20)],[3,2,1])
  const box = new Map(), storage = () => ({getItem:k => box.get(k) ?? null,setItem:(k,v) => box.set(k,v)})
  const store = missionStore(storage)
  store.keep('paris','paris-1',2)
  store.keep('paris','paris-1',1)
  store.keep('paris','paris-3',3)
  assert.equal(store.stars('paris','paris-1'),2)
  assert.equal(store.done('paris',['paris-1','paris-2','paris-3']),2)
  assert.deepEqual(Object.keys(JSON.parse(box.get('swing-missions'))),['paris'])
})

test('missions never touch the flight, the race or the physics version',() => {
  for (const file of ['../src/game/missions/machine.js','../src/game/missions/index.js']) {
    const source = readFileSync(new URL(file,import.meta.url),'utf8')
    assert.doesNotMatch(source,/motor\.(reset|step|velocity\.set|position\.set)|PHYSICS_VERSION|race\.|scoreOffset/,file)
  }
})
