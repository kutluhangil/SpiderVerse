import { MathUtils, Vector3 } from 'three'

// Physics 2.7: two moves, each on an input of its own, so a run made
// without them goes tick for tick as it did on 2.6.
//
// Glide (input.glide: the jump held a moment while falling, controls.js):
// arms out, the fall eased to GLIDE.fall m/s and the pace down to 92% of
// what it came in with, never faster than GLIDE.most: slower than a swing,
// for long descents and looking around. The stick bends it in wide arcs.
// It ends by itself close above a roof, the street or the water.
//
// Slingshot (input.sling: Swing with the stick pulled back, on the ground):
// two lines thrown ahead pull taut over SLING.draw s while the feet hold;
// let go and it throws you the way the view faces, at up to SLING.most m/s,
// then rests SLING.rest s.
export const GLIDE = {fall:6, keep:.92, most:24, least:6, ease:4, pace:.6, turn:.7, floor:4, water:-22.2+4}
export const SLING = {draw:.8, least:.15, most:32, rise:.5, rest:3}
const { clamp } = MathUtils

export function glider(feet,p,v,action) {
  let entry = 0
  const along = new Vector3()
  // Whether to glide this tick: falling, free of every line, and clear of
  // what lies below. Called only when the input asks.
  function wanted(free) {
    return free && v.y < 0 && p.y > GLIDE.water && !feet.below(p.x,p.y,p.z,GLIDE.floor)
  }
  // fell: what gravity took from the climb this tick, which the arms
  // give back; the fall then eases to GLIDE.fall from wherever it was.
  function step(dt,intent,fell) {
    const level = Math.hypot(v.x,v.z)
    if (!action.glide) entry = level
    action.glide = true
    v.y += fell
    v.y += (-GLIDE.fall-v.y)*Math.min(1,dt*GLIDE.ease)
    const want = clamp(entry*GLIDE.keep,GLIDE.least,GLIDE.most)
    const pace = level+(want-level)*Math.min(1,dt*GLIDE.pace)
    along.set(v.x,0,v.z)
    if (along.lengthSq() < 1e-6) along.copy(intent)
    // Wide arcs: the heading turns toward the stick at a slow, fixed rate.
    if (intent.lengthSq() > .01 && along.lengthSq() > 1e-6) {
      const turn = clamp(Math.atan2(along.x*intent.z-along.z*intent.x,along.x*intent.x+along.z*intent.z),
        -GLIDE.turn*dt,GLIDE.turn*dt)
      along.applyAxisAngle(up,-turn)
    }
    if (along.lengthSq() > 1e-6) along.normalize().multiplyScalar(pace)
    v.x = along.x
    v.z = along.z
  }
  return {wanted,step,stop(){ action.glide = false }}
}
const up = new Vector3(0,1,0)

export function slingshot(v,action) {
  let draw = 0, rest = 0
  action.sling = 0
  return {
    // Each tick on the ground with the sling asked for, or just let go.
    // Returns 'hold' while drawing, 'throw' on the tick of the throw.
    step(dt,asked,grounded,yaw) {
      rest -= dt
      if (asked && grounded && rest <= 0) {
        draw += dt
        action.sling = Math.min(1,draw/SLING.draw)
        v.x = v.z = 0
        return 'hold'
      }
      if (!draw) return null
      const pull = action.sling
      draw = action.sling = 0
      if (asked || pull*SLING.draw < SLING.least) return null
      const speed = SLING.most*pull
      v.set(-Math.sin(yaw)*Math.cos(SLING.rise)*speed,Math.sin(SLING.rise)*speed,-Math.cos(yaw)*Math.cos(SLING.rise)*speed)
      rest = SLING.rest
      return 'throw'
    },
    get resting(){ return Math.max(0,rest) },
    clear(){ draw = action.sling = 0 }
  }
}
