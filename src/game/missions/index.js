// The city's three missions in play (rules: machine.js; each city's own:
// cities/missions/<city>.js). Picked from the pause menu, one at a time:
// a comic-panel banner over the screen while it runs, a beam of light over
// where to go, and a card at the end with the time and the stars. Points
// sit on the first roof or street under them, found by a ray from the sky
// once the player comes near and the tiles round them are in. Nothing here
// moves the player or touches the clock, the race or the combo.
import * as T from 'three'
import {createMission,missionStore,spot,REACH} from './machine.js'
import './missions.css'

const own = import.meta.glob('../../cities/missions/*.js')
export const COUNT = 3
export const missionIds = city => Array.from({length:COUNT},(_,i) => `${city}-${i+1}`)

const SKY = 900, NEAR = 320, SETTLE = 1.2, BEAM = 70
const INK = 0x18152f, CYAN = 0x2fd6ff, GOLD = 0xf2c52a, CREAM = 0xffedcf, RED = 0xe2384d

// The things on the map: a parcel, a person waving for help, a drone, the
// photo spot's gold ring, and the beam over where to go.
function models() {
  const box = (w,h,d,color) => new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}))
  const parcel = () => { const g = new T.Group(); g.add(box(.9,.6,.7,0xc89a5a),box(.95,.08,.75,RED)); return g }
  const person = () => {
    const g = new T.Group(), arm = box(.14,.7,.14,CREAM)
    arm.position.set(.32,1.75,0); arm.geometry.translate(0,.3,0); g.userData.arm = arm
    const body = box(.5,.9,.3,RED); body.position.y = 1.15
    const legs = box(.4,.7,.25,INK); legs.position.y = .35
    const head = box(.3,.32,.3,0xc98d6a); head.position.y = 1.8
    g.add(body,legs,head,arm)
    return g
  }
  const drone = () => {
    const g = new T.Group(); g.add(box(1,.3,1,INK))
    for (const [x,z] of [[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]]) {
      const r = new T.Mesh(new T.CylinderGeometry(.42,.42,.05,12),new T.MeshBasicMaterial({color:CYAN,transparent:true,opacity:.7}))
      r.position.set(x,.2,z); g.add(r)
    }
    return g
  }
  const ring = () => {
    const m = new T.Mesh(new T.TorusGeometry(10,.5,6,40),new T.MeshBasicMaterial({color:GOLD}))
    m.rotation.x = Math.PI/2
    return m
  }
  const beam = () => new T.Mesh(new T.CylinderGeometry(.9,.9,BEAM,10,1,true).translate(0,BEAM/2,0),
    new T.MeshBasicMaterial({color:CYAN,transparent:true,opacity:.32,depthWrite:false,blending:T.AdditiveBlending}))
  return {parcel,person,drone,ring,beam}
}

// city: its name; course: {start, rings}; cast and street as the motor's
// (game/pages.js); note(text): a line in the combo's place; chime(): a sound.
export function missions(ctx,{city,course,cast,street,note = () => {},chime = () => {},storage}) {
  const store = missionStore(storage)
  const ids = missionIds(city)
  let list = null, active = null, banner = null, card = null, shown = []
  const make = models()
  const plan = [[course.start.x,course.start.y,course.start.z],...course.rings.map(r => [r[0],r[1],r[2]])]
  const landmark = [course.start.x,course.start.y*.75,course.start.z]
  const a = new T.Vector3(), b = new T.Vector3(), forward = new T.Vector3()
  const load = () => list ??= (own[`../../cities/missions/${city}.js`]?.() ?? Promise.resolve({missions:[]})).then(m => m.missions)

  // The roof or street under a point, the course's height failing both.
  function ground(x,z,fallback) {
    a.set(x,SKY,z); b.set(x,-SKY,z)
    const d = cast(a,b,.2,false), floor = street(x,z)
    return d < 2*SKY-1 || floor > -Infinity ? Math.max(SKY-d,floor) : fallback
  }

  function clear() {
    for (const o of shown) ctx.scene.remove(o)
    shown = []
    banner?.remove(); banner = null
  }

  function show(def,m) {
    const add = o => { ctx.scene.add(o); shown.push(o); return o }
    m.beam = add(make.beam())
    if (def.kind === 'delivery') { m.parcel = add(make.parcel()); m.back = add(make.parcel()); m.back.scale.setScalar(.6); m.back.visible = false }
    if (def.kind === 'rescue') m.people = m.points.map(() => add(make.person()))
    if (def.kind === 'chase') m.drone3 = add(make.drone())
    if (def.kind === 'photo') m.ring = add(make.ring())
    banner = document.createElement('section')
    banner.className = 'mission'
    banner.setAttribute('role','status')
    banner.innerHTML = '<b></b><p></p><span class="mission-time"></span><i class="mission-hold" hidden></i>'
    banner.querySelector('b').textContent = def.title
    banner.querySelector('b').dataset.text = def.title
    banner.querySelector('p').textContent = def.brief
    document.body.append(banner)
  }

  function finish(m) {
    const def = m.def
    if (m.state === 'done') store.keep(city,def.id,m.stars)
    chime(m.state === 'done')
    card?.remove()
    card = document.createElement('section')
    card.className = 'mission-card'
    card.setAttribute('role','status')
    const won = m.state === 'done'
    card.innerHTML = `<b></b><p></p><span class="mission-stars" aria-label=""></span>`
    card.querySelector('b').textContent = won ? def.title+' — done' : def.title+' — out of time'
    card.querySelector('p').textContent = won ? `Time ${m.time.toFixed(1)} s` : 'Try it again from the pause menu.'
    const stars = card.querySelector('.mission-stars')
    stars.textContent = won ? '★'.repeat(m.stars)+'☆'.repeat(3-m.stars) : ''
    stars.setAttribute('aria-label',won ? `${m.stars} of 3 stars` : '')
    if (m.thumb) card.prepend(m.thumb)
    document.body.append(card)
    setTimeout(() => { card?.remove(); card = null },6000)
    clear()
    active = null
  }

  ctx.tick(t => {
    const m = active
    if (!m) return
    // The things that move: the drone on its loop, the beam over the target,
    // the people waving, the parcel on the player's back.
    const target = m.target()
    if (target) { m.beam.visible = true; m.beam.position.set(target[0],target[1],target[2]) }
    if (m.parcel) { m.parcel.visible = !m.carrying; m.parcel.position.set(...m.points[0]); m.parcel.rotation.y = t }
    if (m.people) m.people.forEach((p,i) => {
      p.visible = i >= m.done
      p.position.set(...m.points[i])
      p.userData.arm.rotation.z = .6+.5*Math.sin(t*6+i)
    })
    if (m.drone3 && m.drone) { m.drone3.position.set(...m.drone); m.drone3.rotation.y = t*2 }
    if (m.ring) m.ring.position.set(m.points[0][0],m.points[0][1]+.3,m.points[0][2])
    if (banner) {
      banner.querySelector('.mission-time').textContent = Math.max(0,m.left).toFixed(0)+' s'
      const hold = banner.querySelector('.mission-hold')
      hold.hidden = !(m.hold > 0)
      hold.style.setProperty('--fill',Math.min(1,m.hold)*360+'deg')
    }
  })

  return {
    // Done of the city's three, for the menu.
    get done() { return store.done(city,ids) },
    get running() { return !!active },
    // Start the first mission not yet done (or the first again); a second
    // tap while one runs gives it up.
    async next() {
      if (active) { active.state = 'failed'; finish(active); return }
      const defs = await load()
      if (!defs.length) return
      const def = defs.find(d => !store.stars(city,d.id)) ?? defs[0]
      const points = def.points.map(p => spot(plan,p)).map(([x,z,y]) => [x,y,z])
      const m = createMission(def,points,def.landmark === 'start' ? landmark : null)
      m.placed = points.map(() => 0)
      active = m
      show(def,m)
      m.start()
      note(def.title.toUpperCase())
    },
    // Each step of the game: the player, Swing held, in the water.
    step(input,motor,dt,camera) {
      const m = active
      if (!m) return
      const p = motor.position
      // A point is set on its roof once the player has been near a moment.
      m.points.forEach((q,i) => {
        if (m.placed[i] < 0) return
        if (Math.hypot(p.x-q[0],p.z-q[2]) > NEAR) { m.placed[i] = 0; return }
        if ((m.placed[i] += dt) < SETTLE) return
        q[1] = ground(q[0],q[2],q[1])+(m.def.kind === 'chase' ? 25 : .1)
        m.placed[i] = -1
      })
      camera?.getWorldDirection(forward)
      const state = m.step({player:p,input,dt,water:motor.action?.water ?? false,look:camera ? forward : null})
      if (m.back) { m.back.visible = m.carrying; m.back.position.set(p.x,p.y+1.5,p.z) }
      if (state !== 'running') finish(m)
    },
    // G pressed: a photo mission at its spot and aimed right is won, and
    // the frame just drawn is pinned to its card.
    photo(canvas,camera) {
      const m = active
      if (!m || m.def.kind !== 'photo') return
      camera.getWorldDirection(forward)
      const state = m.step({player:camera.position.clone().setY(m.points[0][1]),dt:0,look:forward,photo:true})
      if (state !== 'done') return
      const thumb = document.createElement('canvas')
      thumb.width = 192; thumb.height = Math.round(192*canvas.height/canvas.width)
      thumb.getContext('2d').drawImage(canvas,0,0,thumb.width,thumb.height)
      thumb.className = 'mission-photo'
      m.thumb = thumb
      finish(m)
    },
    reach:REACH
  }
}
