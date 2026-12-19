// Rafa: a high undercut, the top swept up off the forehead and back in a
// full quiff, a shadow of stubble and a trim moustache, silver studs, and a
// sun with a lightning bolt in gold and teal on the jacket's back.
import { V, PI, TAU, sin, cos, abs, mix, smooth, rng, COIL, METAL } from '../atelier.js'
import { skull, skinOf } from './scalp.js'
import { sculpt, shaped, at, deg, blend, curve, beardOf } from './sculpt.js'
import { paintedFace } from './painted.js'
import { stencil } from './stencil.js'

const skin = 0xc68660
const fade = 0x4a2e22, dark = 0x1a100c, brown = 0x3a2216, gloss = 0x6a4430, silver = 0xe0e4ee

const face = sculpt({reach: 54, narrow: [0.96, 1.05], crown: 0.053, dome: 104.2, throat: 0.18, base: 0.12})
const hairline = curve([[0, 32], [0.5, 30], [0.9, 19], [1.2, 4], [1.35, -6], [1.55, 1], [1.85, 3], [2.2, -12], [2.6, -32], [PI, -42]])
const stubble = beardOf({cheek: 1572, high: 1598, low: 1488})
const grownAt = ({x, y, z}) => {
  const r = Math.hypot(x, y - 1626, z - 4)
  return Math.asin((y - 1626) / r) / deg - hairline(Math.atan2(x, z - 4))
}
// The top's edge, in degrees above the eyes: below it the sides are faded.
const topLine = a => mix(34, 47, smooth(0.25, 1.5, abs(a)))
const shade = p => {
  const c = blend(skin, fade, 0.42 * stubble(p))
  const g = grownAt(p)
  return g <= 0 ? c : blend(c, fade, 0.55 + 0.4 * smooth(0, 6, g))
}

function hair(table) {
  const {put, panel, cord} = table
  const random = rng(618044)
  const drawn = shaped(table, face)
  const head = skull(drawn, V(0, 1626, 4))
  const onSkin = skinOf(drawn, head.centre)

  // The faded sides and back, short and close.
  for (let k = 0; k < 1300; k++) {
    const a = (random() - 0.5) * TAU
    const e = mix(hairline(a) + 1, topLine(a) + 2, random() ** 0.9)
    const d = at(a, e * deg)
    const p = onSkin(d, 0.4)
    const down = V(0, -1, 0).addScaledVector(d, d.y).normalize()
    cord([p, onSkin(d, 0.7).addScaledVector(down, 1.4 + 1.6 * smooth(10, 40, e - hairline(a)))], [0.32, 0.08], 'head', fade, COIL, {n: 3, extra: [0, 0.15]})
  }

  // A cap under the top so the scalp never shows through it.
  panel(48, 10, (u, v) => {
    const a = (u - 0.5) * TAU
    return put(head.surface(at(a, mix(topLine(a) - 3, 89, v) * deg), 2.5), 'head', dark, COIL, [6 * u, v], [0, 0.25])
  }, {closed: true})

  // The quiff: locks from the front of the top, up off the forehead, then
  // swept back over the crown, highest at the front.
  for (let k = 0; k < 190; k++) {
    const a = (random() - 0.5) * 2 * 1.4
    const front = smooth(1.4, 0, abs(a))
    const e0 = topLine(a) - 2 + 6 * random()
    const end = at(PI - a * 0.6, mix(34, 52, random()) * deg)
    const from = at(a, e0 * deg)
    const pts = Array.from({length: 15}, (_, i) => {
      const t = i / 14
      const rise = (8 + 44 * front * (1 - t) ** 1.8) * sin(smooth(0, 0.2, t) * PI / 2) + 4
      return head.surface(from.clone().lerp(end, t).normalize(), rise)
    })
    const tone = random()
    cord(pts, pts.map((_, i) => mix(9, 2.4, (i / 14) ** 1.2)), 'head',
      (p, v) => blend(tone < 0.5 ? dark : brown, gloss, 0.5 * smooth(0.1, 0.4, v) * (1 - v) * (tone > 0.75 ? 1.6 : 0.8)), COIL,
      {n: 4, flat: 0.6, extra: (p, v) => [0.3 * v, 0.4 + 0.5 * v]})
  }

  // A trim moustache and the stubble's hairs.
  for (let k = 0; k < 420; k++) {
    const a = (random() - 0.5) * 2.2
    const y = mix(1488, 1596, random())
    const p = onSkin(V(sin(a), (y - 1626) / 98, cos(a)).normalize(), 0.3)
    if (stubble(p) < 0.45) continue
    cord([p, p.clone().add(V(sin(a) * 0.4, -1.2 - 0.6 * random(), cos(a) * 0.5))], [0.38, 0.1], 'head', dark, COIL, {n: 3, extra: [0, 0.15]})
  }

  // A silver stud in each ear.
  for (const s of [-1, 1]) {
    const c = V(s * 75.5, 1569, 6)
    cord([c, c.clone().add(V(s * 1.6, 0, 0))], 3.6, 'head', silver, METAL, {n: 6})
  }
}

// A low sun of gold rays split by a teal bolt.
const print = () => stencil(37450, ({spray, poly, star}) => {
  spray('#1a1226', 512, 520, 340, 300)
  spray('#ff9a2e', 512, 520, 280, 270)
  poly(star(512, 520, 14, 330, 200), '#1a1226')
  poly(star(512, 520, 14, 305, 190), '#ffc547')
  poly(star(512, 520, 30, 190, 176), '#1a1226')
  poly(star(512, 520, 30, 172, 160), '#fff0cf')
  poly([[560, 250], [440, 540], [520, 540], [460, 800], [600, 480], [520, 480], [600, 250]], '#1a1226')
  poly([[552, 270], [452, 530], [532, 530], [480, 760], [585, 490], [505, 490], [585, 270]], '#26d4c4')
})

export const look = {
  face,
  hair,
  skin,
  shade,
  portrait: paintedFace({
    ink: 0x0b0605, blush: [0x2a0804, 0.36], iris: [0x0e0703, 0x48280c],
    brow: {weight: 4.4, lift: 0, arch: 1.7}, beard: 0.5,
    lips: [0x47201a, 0x7a3e32], mouth: 25.6, seed: 0.76,
  }),
  print,
  accent: 0xffa62e,
  noNails: true,
  noRings: true,
  height: 1.02,
}
