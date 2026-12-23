// The title page's globe over the city list: the world's land in a cream
// halftone on the ink ocean, a pin at each city, turned by dragging. A
// pin picked turns the globe to its city in 0.8 s. Drawn in Canvas 2D
// only while something moves and the globe is in view; still, it costs
// nothing. The list beside it stays the keyboard's and screen reader's
// way to pick (the globe is aria-hidden).
import {LAND,STEP} from './cities/globe-data.js'

// Where each city is: [latitude, longitude]. Sunset City is the game's
// own, set by the harbour it is drawn after.
export const PLACES = {
  manhattan:[40.76,-73.98],sunset:[40.55,-74.3],istanbul:[41.08,29.01],tokyo:[35.68,139.7],
  paris:[48.86,2.35],rotterdam:[51.92,4.48],amsterdam:[52.34,4.87],frankfurt:[50.11,8.68],
  berlin:[52.51,13.38],chicago:[41.88,-87.63],hongkong:[22.28,114.16],dubai:[25.2,55.27],
  london:[51.51,-.1]
}

const RAD = Math.PI/180
const TURN = 800
const ease = t => t < .5 ? 4*t*t*t : 1-(-2*t+2)**3/2

// A place on the globe seen from above view {lat, lon}: x, y in the
// canvas from its centre (cx, cy) and radius r; front is false on the far side.
export function project(lat,lon,view,r,cx = 0,cy = 0) {
  const la = lat*RAD, lo = (lon-view.lon)*RAD, v = view.lat*RAD
  const x = Math.cos(la)*Math.sin(lo)
  const y = Math.sin(la)*Math.cos(v)-Math.cos(la)*Math.cos(lo)*Math.sin(v)
  const z = Math.sin(la)*Math.sin(v)+Math.cos(la)*Math.cos(lo)*Math.cos(v)
  return {x:cx+x*r,y:cy-y*r,front:z > 0,z}
}

// The land rings in degrees, [lon, lat, ...] each.
export const rings = LAND.map(steps => {
  const out = new Float32Array(steps.length)
  let x = 0, y = 0
  for (let i = 0; i < steps.length; i += 2) {
    x += steps[i]; y += steps[i+1]
    out[i] = x/STEP; out[i+1] = y/STEP
  }
  return out
})

// Is a [lat, lon] on land: even-odd over the rings.
export function landAt(lat,lon) {
  let inside = false
  for (const r of rings) for (let i = 0, j = r.length-2; i < r.length; j = i, i += 2) {
    const xi = r[i], yi = r[i+1], xj = r[j], yj = r[j+1]
    if ((yi > lat) !== (yj > lat) && lon < (xj-xi)*(lat-yi)/(yj-yi)+xi) inside = !inside
  }
  return inside
}

// The halftone's dots: an even spread over the sphere (a Fibonacci
// lattice), the land's kept, worked out once on first draw.
let dots = null
function landDots(count = 5200) {
  if (dots) return dots
  const out = [], gold = Math.PI*(3-Math.sqrt(5))
  for (let i = 0; i < count; i++) {
    const lat = Math.asin(1-2*(i+.5)/count)/RAD, lon = ((i*gold/RAD)%360+540)%360-180
    if (landAt(lat,lon)) out.push(lat,lon)
  }
  return dots = new Float32Array(out)
}

const INK = '#18152f', CREAM = '#ffedcf', RED = '#e2384d', CYAN = '#2fd6ff'

// canvas: the globe's own; places: [{name, label}]; onPick(name).
export function createGlobe(canvas,places,{onPick,still = false} = {}) {
  const g = canvas.getContext('2d')
  const view = {lat:30,lon:10}
  let chosen = null, turn = null, drag = null, raf = 0, seen = false, size = 0
  const pins = places.filter(p => PLACES[p.name])

  function draw(now = performance.now()) {
    raf = 0
    if (turn) {
      const t = Math.min(1,(now-turn.start)/turn.long), k = ease(t)
      view.lat = turn.from.lat+(turn.to.lat-turn.from.lat)*k
      view.lon = turn.from.lon+(turn.to.lon-turn.from.lon)*k
      if (t === 1) turn = null
    }
    const dpr = Math.min(2,devicePixelRatio || 1), css = canvas.clientWidth
    if (!css) return
    if (size !== css*dpr) { size = canvas.width = canvas.height = css*dpr }
    const r = size*.46, c = size/2
    g.clearRect(0,0,size,size)
    g.fillStyle = INK
    g.beginPath(); g.arc(c,c,r,0,2*Math.PI); g.fill()
    // The land: a cream dot over a red one set off its register.
    const d = landDots(), dot = size*.0072
    for (const [color,dx] of [[RED,dot*.45],[CREAM,0]]) {
      g.fillStyle = color
      g.beginPath()
      for (let i = 0; i < d.length; i += 2) {
        const p = project(d[i],d[i+1],view,r,c,c)
        if (!p.front) continue
        const s = dot*(.55+.45*p.z)
        g.moveTo(p.x+dx+s,p.y); g.arc(p.x+dx,p.y,s,0,2*Math.PI)
      }
      g.fill()
    }
    // The rim, and the pins: the chosen one ringed in cyan and named.
    g.strokeStyle = CREAM; g.lineWidth = size*.006
    g.beginPath(); g.arc(c,c,r,0,2*Math.PI); g.stroke()
    for (const p of pins) {
      const [lat,lon] = PLACES[p.name], q = project(lat,lon,view,r,c,c)
      if (!q.front) continue
      const on = p.name === chosen
      g.fillStyle = on ? CYAN : RED
      g.beginPath(); g.arc(q.x,q.y,size*(on ? .016 : .011),0,2*Math.PI); g.fill()
      if (!on) continue
      g.strokeStyle = CYAN; g.lineWidth = size*.006
      g.beginPath(); g.arc(q.x,q.y,size*.034,0,2*Math.PI); g.stroke()
      const name = p.label.split(' — ')[0]
      g.font = `italic 800 ${Math.round(size*.06)}px 'Barlow Condensed',sans-serif`
      g.textAlign = q.x > c ? 'right' : 'left'
      const tx = q.x+(q.x > c ? -1 : 1)*size*.05, ty = q.y-size*.04
      g.fillStyle = RED; g.fillText(name,tx-size*.006,ty)
      g.fillStyle = CYAN; g.fillText(name,tx+size*.006,ty)
      g.fillStyle = CREAM; g.fillText(name,tx,ty)
    }
    if (turn && seen) raf = requestAnimationFrame(draw)
  }
  const ask = () => { if (!raf && seen) raf = requestAnimationFrame(draw) }

  // Turn to a city: the shorter way round, over 0.8 s (at once if still).
  function select(name,{animate = true} = {}) {
    chosen = name
    const at = PLACES[name]
    if (!at) return ask()
    let lon = at[1]
    while (lon-view.lon > 180) lon -= 360
    while (lon-view.lon < -180) lon += 360
    const to = {lat:Math.max(-50,Math.min(60,at[0]-8)),lon}
    if (still || !animate) { view.lat = to.lat; view.lon = to.lon; turn = null }
    else turn = {from:{...view},to,start:performance.now(),long:TURN}
    ask()
  }

  canvas.addEventListener('pointerdown',e => {
    drag = {x:e.clientX,y:e.clientY,lat:view.lat,lon:view.lon,moved:0}
    turn = null
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e => {
    if (!drag) return
    const per = 180/Math.max(1,canvas.clientWidth)
    drag.moved = Math.max(drag.moved,Math.hypot(e.clientX-drag.x,e.clientY-drag.y))
    view.lon = drag.lon-(e.clientX-drag.x)*per
    view.lat = Math.max(-60,Math.min(70,drag.lat+(e.clientY-drag.y)*per))
    ask()
  })
  const release = e => {
    if (!drag) return
    const tap = drag.moved < 6
    drag = null
    if (!tap) return
    // A tap on a pin picks its city.
    const box = canvas.getBoundingClientRect(), k = size/box.width
    const x = (e.clientX-box.left)*k, y = (e.clientY-box.top)*k, r = size*.46, c = size/2
    let best = null
    for (const p of pins) {
      const [lat,lon] = PLACES[p.name], q = project(lat,lon,view,r,c,c)
      const d = Math.hypot(q.x-x,q.y-y)
      if (q.front && d < size*.05 && (!best || d < best.d)) best = {d,name:p.name}
    }
    if (best) { select(best.name); onPick?.(best.name) }
  }
  canvas.addEventListener('pointerup',release)
  canvas.addEventListener('pointercancel',() => { drag = null })

  // Drawn only while it can be seen.
  const watch = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([e]) => {
    seen = e.isIntersecting
    if (seen) ask()
  }) : null
  if (watch) watch.observe(canvas)
  else seen = true

  return {select,draw,get chosen() { return chosen ?? undefined },get view() { return {...view} },
    stop() { watch?.disconnect(); cancelAnimationFrame(raf) }}
}
