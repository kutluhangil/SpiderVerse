// People on the pavement react to the player: on a landing within 10 m, or
// a pass lower than 8 m over them, the nearest six (of those within 40 m)
// stop and look up for two to four seconds: some only watch, some wave,
// some hold up a phone for a photo (a small flash, not in Comfort), and
// with a combo over x5 they clap. Then they walk on from where they stood,
// on their own path, so nobody steps off the pavement. Only the pose
// changes, through the same pose texture: no new draw call for a figure.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, PointsMaterial } from 'three'

export const CHEER = {near:10, low:8, scan:40, most:6, least:2, longest:4, rise:.3, rest:6}
const KINDS = ['look','wave','photo']

const smooth = x => (x = Math.max(0,Math.min(1,x)), x*x*(3-2*x))

// Turn a figure's head to someone dx,dz away on the ground, d metres off and
// h above its feet.
export function regard(a,dx,dz,h,d) {
  const c = Math.cos(a.yaw), n = Math.sin(a.yaw), ahead = dx*n+dz*c
  a.lookSide = Math.max(-.916,Math.min(.916,Math.atan2(dx*c-dz*n,Math.max(.95,ahead))))
  a.lookHeight = Math.min(.68,.737*Math.atan2(h-.93,Math.max(.53,d)))
}

export function cheering() {
  const seen = [], going = new Set()
  return {
    // Each frame, before the people move.
    begin() { seen.length = 0 },
    // Each person near enough to be asked, with the player's offset.
    offer(a,dx,dz,h) {
      if (Math.abs(dx) > CHEER.scan || Math.abs(dz) > CHEER.scan) return
      const d = Math.hypot(dx,dz)
      if (d <= CHEER.scan) seen.push({a,d,dx,dz,h})
    },
    // After them: who starts, who carries on, who walks on. mult: the
    // combo's multiplier; calm: Comfort, which has no flash.
    end(t,dt,{mult = 1,calm = false} = {}) {
      seen.sort((u,v) => u.d-v.d)
      for (const {a,d,h} of seen) {
        if (going.size >= CHEER.most) break
        if (a.react || (a.cheerRest ?? 0) > t || d > CHEER.near || h > CHEER.low || h < -1) continue
        const roll = (a.seed*7.31)%1
        a.react = mult > 5 ? 'clap' : KINDS[Math.floor(roll*KINDS.length)]
        a.reactFrom = t
        a.reactUntil = t+CHEER.least+(CHEER.longest-CHEER.least)*((a.seed*3.17)%1)
        a.flash = !calm && a.react === 'photo'
        going.add(a)
      }
      const near = new Map(seen.map(s => [s.a,s]))
      for (const a of going) {
        const s = near.get(a)
        // Out of the scan, or done: back to walking, and a rest before the next.
        if (!s || t >= a.reactUntil) {
          a.cheer = Math.max(0,(a.cheer ?? 0)-dt/CHEER.rise)
          if (a.cheer > 0) continue
          a.react = null
          a.cheerRest = t+CHEER.rest
          going.delete(a)
          continue
        }
        a.cheer = Math.min(1,smooth((t-a.reactFrom)/CHEER.rise))
        // The head follows the player.
        regard(a,s.dx,s.dz,s.h,s.d)
        // Standing still: the walk's clock is held back as long as it runs.
        if (a.route) a.offset -= a.speed*dt*a.cheer
      }
      return going
    },
    get going() { return going }
  }
}

// The phone flashes: one small point each, all six in one draw call.
export function flashes(ctx,cheer) {
  const at = new Float32Array(CHEER.most*3)
  const geometry = new BufferGeometry().setAttribute('position',new BufferAttribute(at,3))
  const points = new Points(geometry,new PointsMaterial({color:0xfff6e0,size:.55,transparent:true,
    depthWrite:false,blending:AdditiveBlending,toneMapped:false}))
  points.name = 'Sidewalk • Phone flashes'
  points.frustumCulled = false
  ctx.scene.add(points)
  return t => {
    let n = 0
    for (const a of cheer.going) {
      // A short pop every 1.4 s, once the phone is up.
      if (!a.flash || a.cheer < .9 || (t-a.reactFrom)%1.4 > .07) continue
      const c = Math.cos(a.yaw), s = Math.sin(a.yaw), h = a.scale*1.52
      at[n*3] = a.x+s*.34; at[n*3+1] = a.y+h; at[n*3+2] = a.z+c*.34
      n++
    }
    geometry.setDrawRange(0,n)
    geometry.attributes.position.needsUpdate = n > 0
    points.visible = n > 0
  }
}
