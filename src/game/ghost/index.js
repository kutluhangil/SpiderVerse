// The ghost: the city's record run, flown again beside each new one. The
// run is traced while the race clock runs (trace.js) and kept, one per
// course, only when it set the record. The ghost is a cyan silhouette that
// leans with its speed and trails a line behind it; on the Low tier, only
// the line and a dot. It never collides, sounds or scores.
import * as T from 'three'
import {encodeTrace,decodeTrace,traceAt,RATE} from './trace.js'

const KEY = 'swing-ghost'
const SWITCH = 'swing-ghost-on'
const TRAIL = 30
const CYAN = 0x2fd6ff

const read = key => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key,value) => { try { localStorage.setItem(key,value) } catch { /* This page only. */ } }

function figure() {
  const body = new T.Group()
  const skin = new T.MeshBasicMaterial({color:CYAN,transparent:true,opacity:.35,depthWrite:false})
  const torso = new T.Mesh(new T.CapsuleGeometry(.28,.75,4,10),skin)
  torso.position.y = 1.05
  const head = new T.Mesh(new T.SphereGeometry(.2,12,8),skin)
  head.position.y = 1.78
  const legs = new T.Mesh(new T.CapsuleGeometry(.15,.6,4,8),skin)
  legs.position.y = .4
  body.add(torso,head,legs)
  return body
}

// course: the race's {version}; low: the Low tier draws the line alone.
export function ghost(ctx,{course,low = false}) {
  const key = KEY+'-'+course.version
  let on = read(SWITCH) !== 'off'
  let trace = decodeTrace(read(key) ?? '')
  let samples = [], was = 'idle', running = false
  const at = {x:0,y:0,z:0,yaw:0}, prev = {x:0,y:0,z:0,yaw:0}
  const root = new T.Group()
  root.name = 'Ghost'
  root.visible = false
  const body = low ? null : figure()
  const dot = low ? new T.Mesh(new T.SphereGeometry(.5,10,6),new T.MeshBasicMaterial({color:CYAN})) : null
  const line = new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(TRAIL*3),3))
  const trail = new T.Line(line,new T.LineBasicMaterial({color:CYAN,transparent:true,opacity:.6}))
  trail.frustumCulled = false
  root.add(...[body,dot].filter(Boolean))
  ctx.scene.add(root,trail)
  trail.visible = false

  function draw(t) {
    const show = on && running && trace.length > 0
    root.visible = trail.visible = show
    if (!show) return
    traceAt(trace,t,at)
    traceAt(trace,Math.max(0,t-1/RATE),prev)
    root.position.set(at.x,at.y,at.z)
    root.rotation.y = at.yaw
    // Leaning into the speed, as a runner would.
    if (body) body.rotation.x = Math.min(.6,Math.hypot(at.x-prev.x,at.z-prev.z)*RATE*.012)
    const p = line.attributes.position
    for (let i = 0; i < TRAIL; i++) {
      traceAt(trace,Math.max(0,t-i*.05),prev)
      p.setXYZ(i,prev.x,prev.y+1.2,prev.z)
    }
    p.needsUpdate = true
  }

  return {
    get on() { return on },
    get has() { return trace.length > 0 },
    toggle() { on = !on; write(SWITCH,on ? 'on' : 'off') },
    // Each step of the game, after the race's: trace the run, keep a record.
    step(race,motor) {
      const state = race.state
      if (state === 'run' && was !== 'run') { samples = []; running = true }
      if (state === 'run') {
        const due = Math.floor(race.elapsed*RATE)
        const {x,y,z} = motor.position
        while (samples.length <= due) samples.push([x,y,z,motor.yaw])
        draw(race.elapsed)
      }
      if (state !== 'run' && was === 'run') {
        running = false
        draw(0)
        if (state === 'done' && race.result?.record && samples.length > 1) {
          const text = encodeTrace(samples)
          write(key,text)
          trace = decodeTrace(text)
        }
      }
      was = state
    }
  }
}
