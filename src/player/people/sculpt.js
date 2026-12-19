// The head of a person built from the MakeHuman body (scripts/person.py),
// reshaped for the painted face: the skull rounded and lifted, the eye
// sockets filled into a smooth dome for the painted eyes, the throat and
// the base of the neck drawn in under the jacket. Millimetres in bind
// space, as in the rest of the tailoring. Atlas and Sora carry their own
// copies of the same shape; the people after them are cut from this one.
import { V, PI, sin, cos, abs, max, min, mix, smooth } from '../atelier.js'

export const deg = PI / 180
// A direction from the head's centre: around (a) and up (e), in radians.
export const at = (a, e) => V(sin(a) * cos(e), sin(e), cos(a) * cos(e))
// Two 0xRRGGBB colours mixed.
export const blend = (a, b, t) => [16, 8, 0].reduce((c, k) => c | Math.round(mix(a >> k & 255, b >> k & 255, t)) << k, 0)

// A curve through [around, elevation] knots, mirrored left to right: a
// hairline, say, in degrees above the eyes for each angle around the head.
export const curve = knots => a => {
  const b = abs(a)
  for (let k = 1; k < knots.length; k++) if (b <= knots[k][0]) {
    const [a0, e0] = knots[k - 1], [a1, e1] = knots[k]
    return mix(e0, e1, smooth(a0, a1, b))
  }
  return knots.at(-1)[1]
}

// reach: half the width of the head at the temples; narrow: how much the
// jaw and the crown are scaled across; crown: how far the skull is lifted;
// dome: the depth of the eyes' dome; throat and base: how far the throat
// and the neck's base are drawn in; tuck: the neck set back under the chin.
export function sculpt({reach = 52, spread = 1.16, narrow = [0.94, 1.045], crown = 0.052, dome = 104.3, bulge = 1.062,
  throat = 0.19, base = 0.13, tuck = 0} = {}) {
  return function face(p, n, weights) {
    if (tuck) p.z -= tuck * smooth(1455, 1495, p.y)
    const {x, y, z} = p
    const skull = smooth(1500, 1555, y)
    const r = reach + spread * max(0, y - 1505)
    p.x = max(-r, min(r, x))
    p.x *= mix(narrow[0], narrow[1], smooth(1512, 1605, y))
    p.y += crown * (y - 1512) * skull
    const nape = -44 - 31 * smooth(1510, 1635, y)
    p.z = (z < nape ? mix(nape, z, smooth(1545, 1600, y)) : z) * (1 + 0.037 * skull)
    const ex = abs(x) - 29, ey = y - 1615
    const eye = smooth(22, 10, abs(ey)) * smooth(25, 15, abs(ex)) * smooth(74, 92, z)
    const round = dome - 0.18 * ex - 0.016 * ex * ex - 0.025 * ey * ey
    p.z = mix(p.z, round * bulge, eye)
    n.lerp(V(Math.sign(x) * (0.18 + 0.032 * ex), 0.043 * ey, 1).normalize(), eye).normalize()
    if (eye > 0.3) {
      weights.length = 0
      weights.push('head', 1)
    }
    const t = smooth(1506, 1488, y)
    p.z = mix(p.z, min(p.z, 10 + 0.2 * (p.z - 10)), t)
    p.x *= 1 - throat * t
    const b = smooth(1492, 1465, y)
    p.x *= 1 - base * b
    p.z = mix(p.z, -8 + 0.8 * (p.z + 8), b)
  }
}

// The cutting table as the hair sees it: every vertex already reshaped.
export function shaped(table, face) {
  const n = V(0, 0, 1), w = []
  return {...table, vertex: i => { const p = table.vertex(i); face(p, n, w); return p }}
}

// Where a beard grows, 0 to 1, over the jaw and chin and above the lip, up
// to `cheek` (mm) along the cheeks; `lip` leaves the lips clear.
export function beardOf({cheek = 1569, high = 1604, low = 1484, lip = true} = {}) {
  return ({x, y, z}) => {
    const ax = abs(x)
    const line = ax < 26 ? cheek : mix(cheek - 9, high, smooth(26, 65, ax)) + 16 * smooth(62, 72, ax)
    let m = smooth(line + 8, line - 5, y) * smooth(low, low + 16, y) * smooth(-12, 12, z) * smooth(78, 65, ax)
    if (lip) m *= 1 - smooth(27, 21, ax) * smooth(1536, 1541, y) * smooth(1560, 1555, y)
    return max(0, min(1, m))
  }
}
