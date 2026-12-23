// A mission's rules, apart from anything drawn: where its points are and
// how it is won, lost or timed. It only watches the player (where they
// are, what they hold, where they look); it never moves them, so the
// flight, the race and the board are the same with a mission running.
//
// A mission: {id, kind, title, brief, limit (s), par (s), points, landmark}
//   kind      delivery  pick up at points[0], bring it to points[1]
//             rescue    reach each point and hold Swing for a second
//             chase     catch the drone flying the points within 8 m
//             photo     at points[0], look at the landmark, take a photo
// A point is placed off the city's course: {leg, t, side} is `t` of the
// way along leg `leg` (between rings leg and leg+1), `side` metres off to
// its right (negative: left).

export const REACH = 6
export const HOLD = 1
export const CATCH = 8
export const ZONE = 30
export const AIM = 20
// The penalty for a parcel dropped in the water, once a dunk.
export const SOAK = 5
// The drone flies at this share of a good swing's pace (m/s).
export const SWING = 30, PACE = .85

// Where a point lies: [x, z, y] (y the course's height there, for a
// start; the roof or street under it is found in the city).
export function spot(plan,{leg,t = .5,side = 0}) {
  const a = plan[Math.min(leg,plan.length-2)], b = plan[Math.min(leg+1,plan.length-1)]
  const dx = b[0]-a[0], dz = b[2]-a[2], len = Math.hypot(dx,dz) || 1
  const x = a[0]+dx*t, z = a[2]+dz*t
  return [x-dz/len*side, z+dx/len*side, a[1]+(b[1]-a[1])*t]
}

// Stars for a time: three at or under par, two within half again, one
// for finishing at all.
export const stars = (time,par) => time <= par ? 3 : time <= par*1.5 ? 2 : 1

// A point on the drone's loop at distance s along it.
function along(points,lengths,total,s) {
  s = ((s%total)+total)%total
  let i = 0
  while (i < lengths.length-1 && s > lengths[i]) s -= lengths[i++]
  const a = points[i], b = points[(i+1)%points.length], k = lengths[i] ? s/lengths[i] : 0
  return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
}

// def: the mission; points: its points placed, [x, y, z] each; landmark:
// [x, y, z] (photo). Returns its state, advanced by step().
export function createMission(def,points,landmark = null) {
  const m = {def,points,landmark,state:'ready',time:0,left:def.limit,done:0,carrying:false,
    hold:0,soaked:false,drone:null,stars:0,photo:false}
  const loop = def.kind === 'chase' ? points.map((p,i) => Math.hypot(...[0,1,2].map(k => points[(i+1)%points.length][k]-p[k]))) : null
  const total = loop?.reduce((s,l) => s+l,0) ?? 0

  m.start = () => { m.state = 'running'; m.time = 0; m.left = def.limit; if (loop) m.drone = points[0] }
  m.target = () => {
    if (m.state !== 'running') return null
    if (def.kind === 'delivery') return points[m.carrying ? 1 : 0]
    if (def.kind === 'rescue') return points[m.done]
    if (def.kind === 'chase') return m.drone
    return points[0]
  }
  const win = () => { m.state = 'done'; m.stars = stars(m.time,def.par) }

  // player: {x, y, z}; input: {grip}; dt: seconds; water: in the water;
  // look: the view's forward unit vector {x, y, z}; photo: a photo taken.
  m.step = ({player,input = {},dt,water = false,look = null,photo = false}) => {
    if (m.state !== 'running') return m.state
    m.time += dt
    m.left -= dt
    const near = (p,r) => Math.hypot(player.x-p[0],player.y-p[1],player.z-p[2]) <= r
    if (def.kind === 'delivery') {
      if (!m.carrying && near(points[0],REACH)) m.carrying = true
      else if (m.carrying && near(points[1],REACH)) return win(), m.state
      // A dunk costs the parcel's dryness and five seconds, once a dunk.
      if (m.carrying && water && !m.soaked) { m.soaked = true; m.left -= SOAK }
      if (!water) m.soaked = false
    } else if (def.kind === 'rescue') {
      const p = points[m.done]
      m.hold = near(p,REACH) && input.grip ? m.hold+dt : 0
      if (m.hold >= HOLD) {
        m.hold = 0
        m.done++
        if (m.done === points.length) return win(), m.state
      }
    } else if (def.kind === 'chase') {
      m.drone = along(points,loop,total,m.time*SWING*PACE)
      if (near(m.drone,CATCH)) return win(), m.state
    } else if (def.kind === 'photo') {
      const [x,,z] = points[0]
      if (photo && Math.hypot(player.x-x,player.z-z) <= ZONE && look && landmark) {
        const to = [landmark[0]-player.x,landmark[1]-player.y,landmark[2]-player.z], l = Math.hypot(...to) || 1
        const cos = (to[0]*look.x+to[1]*look.y+to[2]*look.z)/l
        if (cos >= Math.cos(AIM*Math.PI/180)) { m.photo = true; return win(), m.state }
      }
    }
    if (m.left <= 0) { m.left = 0; m.state = 'failed' }
    return m.state
  }
  return m
}

// Progress kept in this browser: {city: {mission id: best stars}}.
const KEY = 'swing-missions'
export function missionStore(storage = () => localStorage) {
  const read = () => { try { return JSON.parse(storage().getItem(KEY)) ?? {} } catch { return {} } }
  return {
    stars(city,id) { return read()[city]?.[id] ?? 0 },
    done(city,ids) { const own = read()[city] ?? {}; return ids.filter(id => own[id] > 0).length },
    keep(city,id,count) {
      const all = read()
      all[city] = {...all[city],[id]:Math.max(count,all[city]?.[id] ?? 0)}
      try { storage().setItem(KEY,JSON.stringify(all)) } catch { /* This visit only. */ }
    }
  }
}
