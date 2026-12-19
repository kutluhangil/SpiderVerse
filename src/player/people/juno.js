// Juno: shaved sides and a tall mohawk of spikes, black at the roots and
// electric teal at the tips, a row of silver rings up each ear, and three
// lightning bolts in violet and teal on the jacket's back.
import { V, PI, TAU, sin, cos, abs, mix, smooth, rng, COIL, METAL } from '../atelier.js'
import { skull, skinOf } from './scalp.js'
import { sculpt, shaped, at, deg, blend, curve } from './sculpt.js'
import { paintedFace } from './painted.js'
import { stencil } from './stencil.js'

const skin = 0xb98059
const shaved = 0x6e4a38, root = 0x0d1214, deep = 0x0b5f6a, teal = 0x2ee6d6, ice = 0xb8fff6, silver = 0xd7dde8

const face = sculpt({reach: 52, narrow: [0.94, 1.04], crown: 0.056, dome: 104.4, throat: 0.19, base: 0.13, tuck: 2})
const hairline = curve([[0, 31], [0.6, 28], [1.0, 18], [1.25, 4], [1.4, -6], [1.6, 1], [1.9, 3], [2.25, -14], [2.65, -32], [PI, -42]])
const grownAt = ({x, y, z}) => {
  const r = Math.hypot(x, y - 1626, z - 4)
  return Math.asin((y - 1626) / r) / deg - hairline(Math.atan2(x, z - 4))
}
// The shaved scalp: a shadow of regrowth wherever hair would be.
const shade = p => blend(skin, shaved, 0.55 * smooth(-1, 5, grownAt(p)))

function hair(table) {
  const {cord} = table
  const random = rng(290611)
  const drawn = shaped(table, face)
  const head = skull(drawn, V(0, 1626, 4))
  const onSkin = skinOf(drawn, head.centre)
  const strand = (v, glow) => blend(blend(root, deep, smooth(0.08, 0.45, v)), glow > 0.7 ? ice : teal, smooth(0.45, 0.95, v))

  // The strip: from the hairline over the top to the crown's back. Each
  // spike stands out of the scalp, leaning back, longest over the crown.
  const spikes = 150
  for (let k = 0; k < spikes; k++) {
    const t = random()
    const e = mix(hairline(0) + 2, 180 - 58, t)
    const across = (random() - 0.5) * 2 * mix(0.16, 0.24, sin(t * PI))
    const dir = e <= 90 ? at(across, e * deg) : at(PI - across, (180 - e) * deg)
    const base = onSkin(dir, 0.5)
    const out = dir.clone().add(V(0, 0, -0.55 - 0.4 * t)).normalize()
    const len = mix(34, 92, sin(mix(0.15, 0.95, t) * PI)) * (0.8 + 0.3 * random())
    const bend = V((random() - 0.5) * 0.25, 0.1, -0.3)
    const pts = Array.from({length: 7}, (_, i) => {
      const s = i / 6
      return base.clone().addScaledVector(out, len * s).addScaledVector(bend, len * s * s * 0.4)
    })
    const glow = random()
    cord(pts.map(p => head.clear(p, 0.5)), pts.map((_, i) => mix(7.5, 0.6, (i / 6) ** 0.8)), 'head',
      (p, v) => strand(v, glow), COIL, {n: 4, flat: 0.3, extra: (p, v) => [0.4 * v, 0.3 + 0.6 * v]})
  }

  // Shaved sides, a millimetre of regrowth.
  for (let k = 0; k < 900; k++) {
    const a = (random() - 0.5) * TAU
    if (abs(a) < 0.3 || abs(abs(a) - PI) < 0.25) continue
    const e = (hairline(a) + 3 + 70 * random()) * deg
    const p = onSkin(at(a, e), 0.4)
    cord([p, onSkin(at(a, e - 0.6 * deg), 1.1)], [0.3, 0.08], 'head', root, COIL, {n: 3, extra: [0, 0.1]})
  }

  // Four silver rings climbing each ear.
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const c = V(s * (75 + i * 0.6), 1572 + i * 9, 2 - i * 2.5), r = i ? 4.2 : 6.5
    cord(Array.from({length: 15}, (_, j) => {
      const u = j / 14 * TAU
      return V(c.x + s * 1.2 * cos(u), c.y - r + r * cos(u), c.z + r * sin(u))
    }), 1.1, 'head', silver, METAL, {n: 5})
  }
}

// Three bolts striking down, violet behind teal, in an ink storm.
const print = () => stencil(80127, ({spray, poly}) => {
  spray('#120d24', 512, 470, 360, 300)
  spray('#8b5cff', 512, 470, 260, 260)
  const bolt = (dx, s, col) => poly([[512 + dx - 40 * s, 170], [512 + dx + 70 * s, 170], [512 + dx + 10 * s, 440],
    [512 + dx + 90 * s, 440], [512 + dx - 70 * s, 860], [512 + dx - 10 * s, 520], [512 + dx - 90 * s, 520]], col)
  for (const [dx, s] of [[-170, 0.7], [170, 0.7], [0, 1]]) {
    bolt(dx + 10, s, '#120d24')
    bolt(dx, s, dx ? '#b896ff' : '#2ee6d6')
  }
  spray('#e9fffb', 512, 470, 110, 220)
})

export const look = {
  face,
  hair,
  skin,
  shade,
  portrait: paintedFace({
    ink: 0x0a0710, blush: [0x2a0a10, 0.36], iris: [0x0a0806, 0x5a4a20],
    brow: {weight: 3.4, lift: 0.4, arch: 2.1}, liner: 0.35,
    lips: [0x3e1a22, 0x6c3a40], mouth: 25, seed: 0.91,
  }),
  print,
  accent: 0x2ee6d6,
  noRings: true,
  height: 0.99,
}
