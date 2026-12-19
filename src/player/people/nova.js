// Nova: long box braids pulled up into a high ponytail that swings down her
// back, gold cuffs on the braids and gold hoops, and a magenta and gold
// star burst sprayed on the back of her jacket.
import { V, PI, TAU, sin, cos, mix, smooth, rng, COIL, METAL } from '../atelier.js'
import { skull } from './scalp.js'
import { backOf, hang } from './drape.js'
import { sculpt, shaped, at, deg, blend, curve } from './sculpt.js'
import { paintedFace } from './painted.js'
import { stencil } from './stencil.js'

const skin = 0x8a5236
const scalp = 0x2a1812, braid = 0x1c110d, sheen = 0x3a2419, deep = 0x0e0807, gold = 0xf2b544

const face = sculpt({reach: 51, narrow: [0.93, 1.04], dome: 104.6, throat: 0.2, base: 0.14, tuck: 4})
const hairline = curve([[0, 34], [0.6, 31], [1.0, 20], [1.25, 6], [1.4, -4], [1.6, 2], [1.9, 2], [2.3, -14], [2.7, -30], [PI, -38]])
const grownAt = ({x, y, z}) => {
  const r = Math.hypot(x, y - 1626, z - 4)
  return Math.asin((y - 1626) / r) / deg - hairline(Math.atan2(x, z - 4))
}
const shade = p => blend(skin, scalp, smooth(-2, 4, grownAt(p)))

function hair(table) {
  const {put, panel, cord} = table
  const random = rng(731904)
  const head = skull(shaped(table, face), V(0, 1626, 4))
  const back = backOf(table)

  // A dark cap under the braids, so no skin shows between the rows.
  panel(56, 16, (u, v) => {
    const a = (u - 0.5) * TAU
    const e = mix(hairline(a) + 1, 89, v) * deg
    return put(head.surface(at(a, e), 1.6), 'head', scalp, COIL, [8 * u, v], [0, 0.2])
  }, {closed: true})

  // The ponytail is tied high on the crown, a little behind the top.
  const tieDir = at(PI, 62 * deg)
  const tie = head.surface(tieDir, 6)
  const side = V(1, 0, 0), lift = tieDir.clone().cross(side).normalize()

  // Rows of braids from the hairline, pulled tight over the scalp to the tie.
  const rows = 34
  for (let k = 0; k < rows; k++) {
    const a = (k / rows - 0.5) * TAU
    const from = at(a, (hairline(a) + 3) * deg)
    const pts = Array.from({length: 15}, (_, i) => {
      const t = i / 14
      return head.surface(from.clone().lerp(tieDir, t).normalize(), 3.4 + 1.6 * sin(t * PI))
    })
    cord(pts, pts.map((_, i) => mix(5.6, 4.2, i / 14)), 'head', (p, v) => blend(braid, sheen, 0.5 + 0.5 * sin(v * 70)), COIL,
      {n: 4, flat: 0.5, extra: (p, v) => [0.2 * v, 0.3 + 0.4 * v]})
  }

  // A gold cuff where they are tied.
  const ring = Array.from({length: 19}, (_, i) => {
    const u = i / 18 * TAU
    return tie.clone().addScaledVector(side, 15 * cos(u)).addScaledVector(lift, 15 * sin(u)).addScaledVector(tieDir, 3)
  })
  cord(ring, 4.4, 'head', gold, METAL, {n: 6})

  // The braids: up out of the tie, over and down the back.
  const braids = 64
  for (let k = 0; k < braids; k++) {
    const u = random() * TAU, r = 15 * Math.sqrt(random())
    const root = tie.clone().addScaledVector(side, r * cos(u)).addScaledVector(lift, r * sin(u)).addScaledVector(tieDir, 6)
    const end = mix(1150, 1290, random())
    const swing = (random() - 0.5) * 170 + r * cos(u) * 5
    const out = 40 + 26 * random(), away = 34 + 36 * random()
    const pts = []
    for (let i = 0; i <= 22; i++) {
      const t = i / 22
      const rise = out * sin(smooth(0, 0.35, t) * PI * 0.5)
      const p = root.clone()
        .addScaledVector(tieDir, rise)
        .add(V(swing * smooth(0.1, 1, t), -(root.y - end) * smooth(0.12, 1, t) ** 1.25, -away * smooth(0, 0.5, t)))
      pts.push(back.clear(head.clear(p, 4), 7))
    }
    const tone = random()
    cord(pts, pts.map((_, i) => mix(4.6, 3.4, i / 22)), p => hang(p),
      (p, v) => blend(tone < 0.3 ? deep : braid, sheen, 0.45 + 0.45 * sin(v * 150 + tone * 9)), COIL,
      {n: 4, flat: 0.3, extra: (p, v) => [0.3 * v * v, 0.35 + 0.5 * v]})
    // Every third braid ends in a gold bead.
    if (k % 3 === 0) {
      const tip = pts.at(-2), last = pts.at(-1)
      cord([tip, tip.clone().lerp(last, 0.6)], 5.6, p => hang(p), gold, METAL, {n: 6})
    }
  }

  // Gold hoops in both ears.
  for (const s of [-1, 1]) {
    const ear = V(s * 74.5, 1576, 4)
    const hoop = Array.from({length: 21}, (_, i) => {
      const u = i / 20 * TAU
      return V(ear.x + s * 1.5 * cos(u), ear.y - 11 + 11 * cos(u), ear.z + 11 * sin(u))
    })
    cord(hoop, 1.5, 'head', gold, METAL, {n: 6})
  }
}

// A magenta burst with a gold star, edged in ink, on the jacket's back.
const print = () => stencil(52211, ({spray, poly, star}) => {
  spray('#170f2a', 512, 500, 340, 300)
  spray('#ff3fa4', 512, 500, 300, 280)
  poly(star(512, 492, 8, 330, 120, -PI / 2 + 0.1), '#170f2a')
  poly(star(512, 486, 8, 300, 110, -PI / 2 + 0.1), '#ffc24d')
  poly(star(512, 486, 4, 210, 70), '#170f2a')
  poly(star(512, 480, 4, 186, 60), '#fff1d2')
  spray('#ffe2f0', 512, 470, 160, 230)
})

export const look = {
  face,
  hair,
  skin,
  shade,
  portrait: paintedFace({
    ink: 0x0a0508, blush: [0x220a06, 0.3], iris: [0x0c0604, 0x4a2812],
    brow: {weight: 3.6, lift: 0.6, arch: 2.3}, liner: 0.55,
    lips: [0x3a1220, 0x7a3448], mouth: 26.2, seed: 0.83,
  }),
  print,
  accent: 0xff4fa3,
  noRings: true,
  height: 1.01,
}
