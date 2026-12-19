// Ilse: copper-red hair pulled up into a loose, messy bun on the crown,
// with strands slipping free at the temples, freckles, green eyes, and a
// fox's head in copper and teal on the jacket's back.
import { V, PI, TAU, sin, cos, mix, smooth, rng, COIL } from '../atelier.js'
import { skull, comb, even } from './scalp.js'
import { sculpt, shaped, at, deg, blend, curve } from './sculpt.js'
import { paintedFace } from './painted.js'
import { stencil } from './stencil.js'

const skin = 0xf0c3a2
const rust = 0x6e2410, copper = 0xb5481c, ginger = 0xe0742e, glow = 0xffb070

const face = sculpt({reach: 50, narrow: [0.92, 1.04], crown: 0.05, dome: 104.5, throat: 0.2, base: 0.14, tuck: 6})
const hairline = curve([[0, 35], [0.6, 32], [1.0, 21], [1.25, 7], [1.4, -3], [1.6, 3], [1.9, 3], [2.3, -13], [2.7, -29], [PI, -36]])
const grownAt = ({x, y, z}) => {
  const r = Math.hypot(x, y - 1626, z - 4)
  return Math.asin((y - 1626) / r) / deg - hairline(Math.atan2(x, z - 4))
}
const shade = p => blend(skin, rust, 0.8 * smooth(-1, 4, grownAt(p)))
const strand = (v, tone) => blend(blend(rust, copper, smooth(0, 0.35, v)), tone > 0.6 ? glow : ginger, smooth(0.3, 0.9, v) * (0.5 + 0.5 * tone))

function hair(table) {
  const {put, panel, cord} = table
  const random = rng(173905)
  const head = skull(shaped(table, face), V(0, 1628, 2))

  panel(56, 16, (u, v) => {
    const a = (u - 0.5) * TAU
    return put(head.surface(at(a, mix(hairline(a) + 1, 89, v) * deg), 2), 'head', copper, COIL, [8 * u, v], [0, 0.25])
  }, {closed: true})

  // Everything is drawn up to the bun, sitting high on the crown.
  const bunDir = at(PI, 74 * deg)
  const bun = head.surface(bunDir, 34)
  for (let k = 0; k < 90; k++) {
    const a = (k / 90 - 0.5) * TAU + (random() - 0.5) * 0.05
    const from = at(a, (hairline(a) + 2) * deg)
    const wave = (random() - 0.5) * 0.12
    const pts = Array.from({length: 13}, (_, i) => {
      const t = i / 12
      const d = from.clone().lerp(bunDir, t).normalize()
      return head.surface(at(Math.atan2(d.x, d.z) + wave * sin(t * PI * 2), Math.asin(d.y)), 4.5 + 6 * sin(t * PI) * (0.6 + 0.4 * random()))
    })
    const tone = random()
    cord(pts, pts.map((_, i) => mix(5.2, 3.6, i / 12)), 'head', (p, v) => strand(0.3 + 0.5 * v, tone), COIL,
      {n: 4, flat: 0.6, extra: (p, v) => [0.2 * v, 0.3 + 0.4 * v]})
  }

  // The bun: loose loops wound around its centre, every one tilted its own way.
  const out = bunDir.clone()
  for (let k = 0; k < 70; k++) {
    const axis = out.clone().add(V((random() - 0.5) * 1.4, (random() - 0.5) * 1.4, (random() - 0.5) * 1.4)).normalize()
    const u = V(0, 1, 0).cross(axis).normalize(), w = axis.clone().cross(u)
    const r = 20 + 17 * random(), turn = random() * TAU, sweep = PI * (1.2 + 0.7 * random())
    const pts = Array.from({length: 14}, (_, i) => {
      const s = turn + sweep * i / 13
      return bun.clone().addScaledVector(u, r * cos(s)).addScaledVector(w, r * 0.8 * sin(s)).addScaledVector(axis, 4 * sin(s * 2))
    })
    const tone = random()
    cord(pts.map(p => head.clear(p, 3)), pts.map((_, i) => 8 * (0.45 + 0.55 * sin(i / 13 * PI))), 'head',
      (p, v) => strand(0.55 + 0.4 * v, tone), COIL, {n: 4, flat: 0.4, extra: (p, v) => [0.3, 0.5 + 0.3 * v]})
  }

  // A side-swept fringe over the left brow, tucked back at the temple.
  for (let k = 0; k < 18; k++) {
    const a = mix(-0.35, 0.5, k / 17) + (random() - 0.5) * 0.06
    const pts = Array.from({length: 11}, (_, i) => {
      const t = i / 10
      return head.surface(at(a + mix(0, 1.05 - a, t ** 1.2), mix(hairline(a) + 12, 6, t) * deg), 5 + 7 * sin(t * PI) + 2 * t)
    })
    const tone = random()
    cord(pts, pts.map((_, i) => mix(6.5, 1.4, (i / 10) ** 1.4)), 'head', (p, v) => strand(0.45 + 0.5 * v, tone), COIL,
      {n: 4, flat: 0.55, extra: (p, v) => [0.3 * v, 0.4 + 0.5 * v]})
  }

  // Strands slipping free: at both temples down to the jaw, and a few at the nape.
  for (let k = 0; k < 24; k++) {
    const s = k % 2 ? 1 : -1
    const nape = k >= 18
    const a = nape ? PI + (random() - 0.5) * 0.9 : s * mix(1.05, 1.4, random())
    const rootDir = at(a, (hairline(a) + 4) * deg)
    const {points} = comb(head, rootDir, () => V(s * 0.15, -1, nape ? -0.3 : 0.25), {
      lift: () => 3, step: 4, release: 0.3, end: nape ? 1500 : mix(1520, 1555, random()), flare: 0.05, gap: 5,
    })
    const pts = even(points, 10).map(({p}, i) => p.add(V(s * 2.5 * sin(i * 0.9), 0, 0)))
    const tone = random()
    cord(pts, pts.map((_, i) => mix(2.6, 0.6, i / 10)), 'head', (p, v) => strand(0.4 + 0.5 * v, tone), COIL,
      {n: 3, flat: 0.5, extra: (p, v) => [0.4 * v, 0.4 + 0.5 * v]})
  }
}

// A fox's head in copper, its ears and cheeks in ink, on a teal mist.
const print = () => stencil(24818, ({spray, poly}) => {
  spray('#162024', 512, 500, 340, 300)
  spray('#2ab7a6', 512, 500, 260, 270)
  poly([[512, 820], [250, 470], [290, 190], [420, 360], [604, 360], [734, 190], [774, 470]], '#162024')
  poly([[512, 790], [272, 470], [302, 225], [426, 380], [598, 380], [722, 225], [752, 470]], '#e0742e')
  poly([[512, 790], [380, 560], [512, 610], [644, 560]], '#fff1dc')
  for (const s of [-1, 1]) poly([[512 + s * 60, 500], [512 + s * 140, 470], [512 + s * 120, 520]], '#162024')
  poly([[490, 740], [534, 740], [512, 772]], '#162024')
  spray('#ffd7b0', 512, 430, 120, 220)
})

export const look = {
  face,
  hair,
  skin,
  shade,
  portrait: paintedFace({
    ink: 0x170806, blush: [0x48100a, 0.6], iris: [0x0d1406, 0x3f7a2e],
    brow: {weight: 3.2, lift: 0.8, arch: 2.2}, freckles: 0.85,
    lips: [0x6a2a24, 0xa9504a], mouth: 24.6, seed: 0.88,
  }),
  print,
  accent: 0x2ab7a6,
  noRings: true,
  height: 0.97,
}
