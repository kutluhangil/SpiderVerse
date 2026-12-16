// Lost sketch pages: twenty in each city, scattered either side of the
// city's course, on whatever roof or street is under them. A page's height
// is found the first time the player comes near, by a ray from the sky,
// once the tiles round it have come. Touch one to keep it; the ones kept
// stay kept in this browser. Nothing here touches the flight or the clock.
import * as T from 'three'

export const COUNT = 20
const KEY = 'swing-pages'
const NEAR = 220
const REACH = 3.6
const SHOW = 520
const LIFT = 2.4
// Seconds the player stays near before a page is placed, for the tiles
// round it to come; the ray from the sky starts this high.
const SETTLE = 2
const SKY = 900
const BEAM = 60

// Where the pages lie: [x, z, bx, bz, y] for each, off to either side of
// the course's legs (bx, bz: the point on the leg it stands off from; y: the
// course's height there), the same every visit. plan: the course's rings
// [x, y, z, ...].
export function placements(plan, count = COUNT) {
  const legs = plan.length-1
  if (legs < 1) return []
  const out = []
  for (let i = 0; i < count; i++) {
    const k = i%legs
    const t = (i*.618034+.17)%1
    const [x0,y0,z0] = plan[k], [x1,y1,z1] = plan[k+1]
    const dx = x1-x0, dz = z1-z0, len = Math.hypot(dx,dz) || 1
    const side = i%2 ? 1 : -1
    const off = side*(60+(i*97)%140)
    const bx = x0+dx*t, bz = z0+dz*t
    out.push([bx-dz/len*off, bz+dx/len*off, bx, bz, y0+(y1-y0)*t])
  }
  return out
}

function kept() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} }
}

// The page itself: pencil lines on cream paper, a doodled spider and a
// corner torn off, drawn once.
function paper() {
  const c = document.createElement('canvas')
  c.width = 128; c.height = 176
  const g = c.getContext('2d')
  g.fillStyle = '#fff3dc'
  g.beginPath(); g.moveTo(0,0); g.lineTo(128,0); g.lineTo(128,150); g.lineTo(104,176); g.lineTo(0,176); g.closePath(); g.fill()
  g.strokeStyle = '#2b2140'; g.lineWidth = 3; g.stroke()
  g.strokeStyle = '#8a7a9a'; g.lineWidth = 1.5
  for (let y = 26; y < 166; y += 14) { g.beginPath(); g.moveTo(10,y); g.lineTo(118,y+((y*7)%5)-2); g.stroke() }
  g.strokeStyle = '#e2384d'; g.lineWidth = 4
  g.beginPath(); g.arc(64,84,14,0,Math.PI*2); g.stroke()
  for (let k = 0; k < 8; k++) {
    const a = (k+.5)/8*Math.PI*2, b = a+(k < 4 ? -.5 : .5)
    g.beginPath(); g.moveTo(64+Math.cos(a)*14,84+Math.sin(a)*14)
    g.lineTo(64+Math.cos(a)*30,84+Math.sin(a)*26); g.lineTo(64+Math.cos(b)*40,84+Math.sin(b)*40); g.stroke()
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}

// city: the city's name; plan: its course's rings; cast(a, b): how far a
// ray from a to b goes before it meets something (motor.cast); street(x, z):
// the street's height there, -Infinity over water (motor.street); found(n,
// of): a page was just kept.
export function sketchPages(ctx, {city, plan, cast, street, found = () => {}}) {
  const spots = placements(plan)
  if (!spots.length || typeof document === 'undefined') return {get found() { return 0 }, total:0}
  const have = new Set(kept()[city] ?? [])
  const material = ctx.mark(new T.MeshBasicMaterial({map:paper(), side:T.DoubleSide, transparent:true}))
  const shape = new T.PlaneGeometry(2.6,3.6)
  // A thin column of light over each page, to find it by from afar.
  const glow = ctx.mark(new T.MeshBasicMaterial({color:0xffd27a, transparent:true, opacity:.28, depthWrite:false, blending:T.AdditiveBlending}))
  const column = new T.CylinderGeometry(.5,.5,BEAM,8,1,true).translate(0,BEAM/2,0)
  const a = new T.Vector3(), b = new T.Vector3()
  const pages = spots.map(([x,z,bx,bz,y0],i) => {
    const mesh = new T.Mesh(shape,material)
    mesh.name = 'Sketch page '+(i+1)
    mesh.visible = false
    mesh.frustumCulled = true
    const beam = new T.Mesh(column,glow)
    beam.visible = false
    ctx.scene.add(mesh,beam)
    return {x,z,bx,bz,y0,y:null,near:0,mesh,beam,i,done:have.has(i)}
  })
  ctx.tick((t,dt,camera,player) => {
    if (!player) return
    for (const p of pages) {
      if (p.done) continue
      const far = Math.hypot(player.x-p.x,player.z-p.z)
      if (p.y === null) {
        p.near = far < NEAR ? p.near+dt : 0
        if (p.near < SETTLE) continue
        place(p)
      }
      p.mesh.visible = p.beam.visible = far < SHOW
      if (!p.mesh.visible) continue
      p.beam.position.set(p.x,p.y,p.z)
      p.mesh.position.set(p.x,p.y+Math.sin(t*2+p.i)*.25,p.z)
      p.mesh.rotation.set(Math.sin(t*1.3+p.i)*.18,t*1.4+p.i,0)
      if (Math.hypot(far,player.y-p.y) < REACH) {
        p.done = true
        p.mesh.visible = p.beam.visible = false
        have.add(p.i)
        const all = kept()
        all[city] = [...have].sort((u,v) => u-v)
        try { localStorage.setItem(KEY,JSON.stringify(all)) } catch {}
        ctx.flourish?.('burst',p.mesh.position,1.1)
        found(have.size,pages.length)
      }
    }
  })
  // On the first roof or street under it; over water, drawn in toward the
  // course until there is one, or at the course's own height.
  function place(p) {
    for (const f of [1,.66,.33,0]) {
      const x = p.bx+(p.x-p.bx)*f, z = p.bz+(p.z-p.bz)*f
      a.set(x,SKY,z); b.set(x,-SKY,z)
      const d = cast(a,b,.2,false)
      const ground = street(x,z)
      if (d < 2*SKY-1 || ground > -Infinity) {
        p.x = x; p.z = z
        p.y = Math.max(SKY-d,ground)+LIFT
        return
      }
    }
    p.y = p.y0
  }
  return {get found() { return have.size }, total:pages.length}
}
