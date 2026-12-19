// Deniz: a close skin fade, darker on top, a full short beard, round
// wire glasses, and a tulip in Iznik red and turquoise on the jacket's back.
import { V, PI, TAU, sin, cos, mix, smooth, rng, COIL, METAL } from '../atelier.js'
import { skull, skinOf } from './scalp.js'
import { sculpt, shaped, at, deg, blend, curve, beardOf } from './sculpt.js'
import { paintedFace } from './painted.js'
import { stencil } from './stencil.js'

const skin = 0xcf9670
const stubble = 0x5a3a2a, dark = 0x21140f, black = 0x0f0a08, frame = 0x2a2420, brass = 0xb58a4a

const face = sculpt({reach: 55, narrow: [0.97, 1.05], crown: 0.05, dome: 104.2, throat: 0.17, base: 0.11})
const hairline = curve([[0, 30], [0.55, 28], [0.95, 17], [1.2, 3], [1.35, -7], [1.55, 1], [1.85, 3], [2.2, -14], [2.6, -34], [PI, -44]])
const beard = beardOf({cheek: 1566, high: 1600, low: 1478})
const grownAt = ({x, y, z}) => {
  const r = Math.hypot(x, y - 1626, z - 4)
  return Math.asin((y - 1626) / r) / deg - hairline(Math.atan2(x, z - 4))
}
// The fade: skin-close at the ears and nape, darkening towards the top.
const shade = p => {
  const b = beard(p)
  let c = blend(skin, stubble, 0.62 * b)
  c = blend(c, dark, 0.45 * b * smooth(1555, 1500, p.y))
  const g = grownAt(p)
  if (g <= 0) return c
  return blend(blend(c, stubble, smooth(0, 5, g)), dark, smooth(6, 26, g) * smooth(1600, 1660, p.y))
}

function hair(table) {
  const {cord} = table
  const random = rng(410377)
  const drawn = shaped(table, face)
  const head = skull(drawn, V(0, 1626, 4))
  const onSkin = skinOf(drawn, head.centre)

  // Short dense hair on top, a few millimetres long, combed slightly forward.
  for (let k = 0; k < 1500; k++) {
    const a = (random() - 0.5) * TAU
    const grown = 8 + 80 * random() ** 0.8
    const e = (hairline(a) + grown) * deg
    if (e > 89 * deg) continue
    const d = at(a, e)
    const p = onSkin(d, 0.6)
    const tip = onSkin(at(a * 0.97, e - 1.5 * deg), 0.6 + 2.6 * smooth(8, 40, grown))
    cord([p, tip], [0.42, 0.1], 'head', random() < 0.6 ? dark : black, COIL, {n: 3, extra: [0, 0.2]})
  }

  // The beard's own hairs, thick over the chin and along the jaw.
  for (let k = 0; k < 900; k++) {
    const a = (random() - 0.5) * 2.3
    const y = mix(1482, 1600, random())
    const d = V(sin(a), (y - 1626) / 98, cos(a)).normalize()
    const p = onSkin(d, 0.4)
    if (beard(p) < 0.4) continue
    const fall = V(sin(a) * 0.5, -2.4 - 1.6 * random(), cos(a) * 0.9)
    cord([p, p.clone().add(fall)], [0.55, 0.14], 'head', random() < 0.55 ? black : dark, COIL, {n: 3, extra: [0, 0.2]})
  }

  // Round wire glasses: two rings before the eyes, a bridge and the arms.
  const lens = s => V(s * 30, 1613, 117)
  for (const s of [-1, 1]) {
    const c = lens(s)
    cord(Array.from({length: 25}, (_, i) => {
      const u = i / 24 * TAU
      return V(c.x + 15.5 * cos(u), c.y + 14.5 * sin(u), c.z - 1.5 * (1 + s * cos(u)))
    }), 1.15, 'head', frame, METAL, {n: 5})
    const temple = V(s * 46, 1615, 112)
    cord([temple, V(s * 66, 1614, 82), V(s * 74, 1606, 30), V(s * 73, 1590, 6)], 1.1, 'head', frame, METAL, {n: 4})
  }
  cord([V(-14.5, 1616, 117), V(0, 1619, 121), V(14.5, 1616, 117)], 1.1, 'head', brass, METAL, {n: 4})
}

// A tulip from an Iznik tile: red petals edged in ink, turquoise leaves.
const print = () => stencil(66120, ({spray, poly, stroke}) => {
  spray('#14202c', 512, 520, 320, 300)
  spray('#25b3b0', 512, 520, 240, 270)
  stroke([[512, 860], [512, 560]], '#14202c', 26)
  stroke([[512, 860], [512, 560]], '#2fc9b8', 12)
  for (const s of [-1, 1]) {
    poly([[512, 780], [512 + s * 210, 640], [512 + s * 150, 560], [512 + s * 40, 700]], '#14202c')
    poly([[512, 770], [512 + s * 190, 640], [512 + s * 140, 575], [512 + s * 40, 705]], '#2fc9b8')
  }
  poly([[512, 600], [380, 470], [400, 250], [460, 380], [512, 200], [564, 380], [624, 250], [644, 470]], '#14202c')
  poly([[512, 580], [395, 465], [410, 280], [465, 400], [512, 230], [559, 400], [614, 280], [629, 465]], '#e2392f')
  poly([[512, 560], [460, 450], [512, 300], [564, 450]], '#ff7a4a')
  spray('#fff3dc', 512, 430, 120, 200)
})

export const look = {
  face,
  hair,
  skin,
  shade,
  portrait: paintedFace({
    ink: 0x0c0706, blush: [0x1e0604, 0.34], iris: [0x0e0804, 0x3c2610],
    brow: {weight: 4.6, lift: -0.4, arch: 1.5}, beard: 0.8,
    lips: [0x401a16, 0x6e3630], mouth: 24.8, seed: 0.71,
  }),
  print,
  accent: 0x2fc9b8,
  noNails: true,
  noRings: true,
  height: 1.03,
}
