// Atlas: original street swinger — curly espresso-dark hair swept high with
// loose curls catching the sunset wind, trimmed dark beard & moustache, warm
// gold hoop earring in left ear, and a hand-inked compass-rose graffiti print.
import { CanvasTexture } from 'three'
import { V, PI, TAU, sin, cos, abs, max, min, mix, smooth, rng, COIL, METAL } from '../atelier.js'
import { skull, skinOf } from './scalp.js'
import { portrait } from './atlas-features.js'

const skin = 0xd6966b
const ink = 0x0b0708, espresso = 0x1a100d, darkBrown = 0x291812, chestnut = 0x42261a, warmTint = 0x693e28
const beardBase = 0x4a2e22, beardDark = 0x261712, scalpCol = 0x5c3a2b, gold = 0xf4bc4c
const blend = (a, b, t) => [16, 8, 0].reduce((c, k) => c | Math.round(mix(a >> k & 255, b >> k & 255, t)) << k, 0)
const deg = PI / 180
const at = (a, e) => V(sin(a) * cos(e), sin(e), cos(a) * cos(e))

function face(p, n, weights) {
  const {x, y, z} = p
  const skull = smooth(1500, 1555, y)
  const reach = 54 + 1.18 * max(0, y - 1505)
  p.x = max(-reach, min(reach, x))
  p.x *= mix(0.96, 1.05, smooth(1512, 1605, y))
  p.y += 0.055 * (y - 1512) * skull
  const nape = -44 - 31 * smooth(1510, 1635, y)
  p.z = (z < nape ? mix(nape, z, smooth(1545, 1600, y)) : z) * (1 + 0.035 * skull)
  const ex = abs(x) - 29, ey = y - 1615
  const eye = smooth(22, 10, abs(ey)) * smooth(25, 15, abs(ex)) * smooth(74, 92, z)
  const dome = 104.2 - 0.18 * ex - 0.016 * ex * ex - 0.025 * ey * ey
  p.z = mix(p.z, dome * 1.06, eye)
  n.lerp(V(Math.sign(x) * (0.18 + 0.032 * ex), 0.043 * ey, 1).normalize(), eye).normalize()
  if (eye > 0.3) {
    weights.length = 0
    weights.push('head', 1)
  }
  const throat = smooth(1506, 1488, y)
  p.z = mix(p.z, min(p.z, 10 + 0.2 * (p.z - 10)), throat)
  p.x *= 1 - 0.18 * throat
  const base = smooth(1492, 1465, y)
  p.x *= 1 - 0.12 * base
  p.z = mix(p.z, -8 + 0.8 * (p.z + 8), base)
}

function shaped(table) {
  const n = V(0, 0, 1), w = []
  return {...table, vertex: i => { const p = table.vertex(i); face(p, n, w); return p }}
}

const curve = knots => a => {
  const b = abs(a)
  for (let k = 1; k < knots.length; k++) if (b <= knots[k][0]) {
    const [a0, e0] = knots[k - 1], [a1, e1] = knots[k]
    return mix(e0, e1, smooth(a0, a1, b))
  }
  return knots.at(-1)[1]
}
const hairline = curve([[0, 32], [0.55, 29], [0.95, 18], [1.2, 4], [1.35, -6], [1.55, 2], [1.85, 4], [2.2, -12], [2.6, -32], [PI, -42]])

// Trimmed short beard + moustache mask in bind-space mm.
function beard({x, y, z}) {
  const ax = abs(x)
  const cheekLine = ax < 26 ? 1569 : mix(1560, 1604, smooth(26, 65, ax)) + 16 * smooth(62, 72, ax)
  let m = smooth(cheekLine + 8, cheekLine - 5, y) * smooth(1484, 1500, y) * smooth(-12, 12, z)
  m *= smooth(78, 65, ax)
  // Leave the lips clear while keeping a neat moustache above and soul-patch below.
  m *= 1 - smooth(27, 21, ax) * smooth(1536, 1541, y) * smooth(1560, 1555, y)
  return max(0, min(1, m))
}

const grownAt = ({x, y, z}) => {
  const a = Math.atan2(x, z - 4), r = Math.hypot(x, y - 1626, z - 4)
  return Math.asin((y - 1626) / r) / deg - hairline(a)
}

const shade = p => {
  const b = beard(p)
  let base = blend(skin, beardBase, 0.58 * b)
  base = blend(base, beardDark, 0.34 * b * smooth(1555, 1510, p.y))
  const g = grownAt(p)
  if (g <= 0) return base
  let c = blend(base, scalpCol, smooth(0, 6, g))
  c = blend(c, darkBrown, smooth(4, 18, g))
  return blend(c, espresso, smooth(16, 36, g))
}

function hair(table) {
  const {put, panel, cord} = table
  const random = rng(884121)
  const drawn = shaped(table)
  const head = skull(drawn, V(0, 1626, 4))
  const onSkin = skinOf(drawn, head.centre)
  const tints = [ink, espresso, darkBrown, chestnut, darkBrown]
  const pick = () => tints[Math.floor(random() * tints.length)]

  // Short tapered hair along sides & nape.
  for (let k = 0; k < 1100; k++) {
    const a = (random() - 0.5) * TAU
    const grown = 2 + 46 * random() ** 0.85
    const d = at(a, (hairline(a) + grown) * deg)
    const p = onSkin(d, 0.5)
    const down = V(0, -1, 0).addScaledVector(d, d.y).normalize()
    const len = 1.4 + 2.4 * random(), w = 0.28 + 0.25 * random()
    cord([p, onSkin(d, 0.9).addScaledVector(down, len * 0.5), onSkin(d, 0.5).addScaledVector(down, len)],
      [w, w * 0.85, 0.08], 'head', random() < 0.5 ? espresso : darkBrown, COIL, {n: 3, flat: 0.45, extra: [0, 0.22]})
  }

  // Dense dark base dome on the crown so curls read full from every angle.
  panel(56, 18, (u, v) => {
    const a = (u - 0.5) * TAU
    const e0 = max(hairline(a) + 14, mix(36, 4, smooth(0, 1.8, abs(a))))
    const e = mix(e0, 89, v) * deg
    const d = at(a, e)
    const wave = 4.5 * sin(8 * a + 5 * v) + 3.0 * cos(13 * a - 4 * v)
    const lift = mix(3.5, 22, smooth(0, 0.55, v)) * (0.7 + 0.45 * smooth(-0.3, 0.7, d.z)) + wave * smooth(0.1, 0.5, v)
    return put(head.surface(d, lift), 'head', v > 0.3 ? espresso : darkBrown, COIL, [8 * u, v], [0.18 * v, 0.25 + 0.45 * v])
  }, {closed: true})

  // 165 sculpted bouncy curls over the crown and forehead with wind follow-through.
  for (let k = 0; k < 165; k++) {
    const a = (random() - 0.5) * TAU
    const front = smooth(-0.2, 0.85, cos(a))
    const eMin = mix(12, 34, front)
    const e = mix(eMin, 86, random() ** 0.72) * deg
    const dir = at(a, e)
    const root = head.surface(dir, 3.5)
    const tangent = V(sin(a + 0.45 * (random() - 0.5)), 0.35 + 0.4 * front, cos(a) * 0.65 + 0.35 * front).normalize()
    const side = dir.clone().cross(tangent).normalize()
    const curlLen = 28 + 30 * random() * (0.65 + 0.5 * front)
    const curlRad = 5.5 + 4.5 * random()
    const turns = 1.6 + 1.4 * random()
    const phase = random() * TAU
    const col = random() < 0.16 ? warmTint : pick()
    const pts = [], widths = []
    const N = 12
    for (let i = 0; i <= N; i++) {
      const t = i / N
      const ang = phase + t * turns * TAU
      const r = curlRad * (0.45 + 0.75 * sin(t * PI))
      const p = root.clone()
        .addScaledVector(dir, (6 + 14 * sin(t * PI * 0.85)) * (0.5 + 0.5 * front))
        .addScaledVector(tangent, curlLen * t)
        .addScaledVector(side, r * cos(ang))
        .addScaledVector(dir, r * 0.55 * sin(ang))
      // Forehead curls dip gently over the brow.
      if (front > 0.55 && e < 52 * deg) p.y -= 14 * t * t * front
      pts.push(head.clear(p, 2.5))
      widths.push(mix(4.2, 1.1, t * t))
    }
    cord(pts, widths, 'head', col, COIL, {
      n: 5, flat: 0.75,
      extra: (p, v) => [0.55 * v * v, 0.25 + 0.65 * v],
    })
  }

  // Subtle short beard hairs along the jaw & chin for hand-inked texture.
  for (let k = 0; k < 260; k++) {
    const a = (random() - 0.5) * 2.1
    const y = mix(1498, 1558, random())
    const d = V(sin(a), (y - 1626) / 98, cos(a)).normalize()
    const p = onSkin(d, 0.3)
    if (beard(p) < 0.35) continue
    cord([p, p.clone().add(V(sin(a) * 0.6, -1.6 - random(), cos(a) * 0.6))],
      [0.42, 0.1], 'head', random() < 0.5 ? ink : espresso, COIL, {n: 3, extra: [0, 0.15]})
  }

  // Warm gold hoop earring in Atlas's left ear.
  const ear = V(75.5, 1579, 4)
  const hoopPts = Array.from({length: 17}, (_, i) => {
    const u = i / 16 * TAU
    return V(ear.x + 1.5 * cos(u), ear.y - 7.2 + 7.2 * cos(u), ear.z + 7.2 * sin(u))
  })
  cord(hoopPts, 1.35, 'head', gold, METAL, {n: 6})
}

// 1024x1024 stylized golden-amber compass-rose & crescent street print for Atlas's jacket back.
function atlasPrint() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const g = canvas.getContext('2d', {willReadFrequently: true})
  const rand = rng(34077)

  const spray = (col, cx, cy, n, rad) => {
    g.fillStyle = col
    for (let i = 0; i < n; i++) {
      const a = rand() * TAU, r = rad * rand() ** 1.35
      g.globalAlpha = 0.2 + 0.75 * rand()
      g.beginPath()
      g.arc(cx + r * cos(a), cy + r * sin(a), 0.8 + rand() ** 2.6 * 4, 0, TAU)
      g.fill()
    }
    g.globalAlpha = 1
  }

  spray('#141128', 512, 500, 320, 290)
  spray('#e88a28', 512, 500, 260, 265)

  // Outer compass rings with broken hand-painted strokes.
  g.save()
  g.translate(512, 500)
  for (const [r, w, col] of [[248, 12, '#141128'], [240, 7, '#f5b342'], [172, 10, '#141128'], [165, 5, '#ffe8bc']]) {
    g.strokeStyle = col
    g.lineWidth = w
    g.beginPath()
    g.arc(0, 0, r, 0.15, TAU - 0.12)
    g.stroke()
  }

  // 8-point compass star: warm amber gold + cream highlights + dark ink shadows.
  const drawStar = (count, outerR, innerR, rot, colA, colB) => {
    for (let i = 0; i < count; i++) {
      const a = rot + i * TAU / count
      const aL = a - PI / count, aR = a + PI / count
      g.fillStyle = colA
      g.beginPath()
      g.moveTo(0, 0); g.lineTo(cos(a) * outerR, sin(a) * outerR); g.lineTo(cos(aL) * innerR, sin(aL) * innerR)
      g.closePath(); g.fill()
      g.fillStyle = colB
      g.beginPath()
      g.moveTo(0, 0); g.lineTo(cos(a) * outerR, sin(a) * outerR); g.lineTo(cos(aR) * innerR, sin(aR) * innerR)
      g.closePath(); g.fill()
    }
  }
  drawStar(4, 210, 52, PI / 4, '#242040', '#c86824')
  drawStar(4, 310, 62, -PI / 2, '#f5b342', '#17132c')
  drawStar(4, 285, 42, -PI / 2, '#ffefc8', '#e68428')

  g.fillStyle = '#141128'
  g.beginPath(); g.arc(0, 0, 32, 0, TAU); g.fill()
  g.fillStyle = '#f5b342'
  g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.fill()
  g.restore()

  spray('#ffefc8', 512, 460, 140, 220)
  const tex = new CanvasTexture(canvas)
  tex.flipY = false
  return tex
}

export const look = {
  face,
  hair,
  skin,
  shade,
  portrait,
  print: atlasPrint,
  accent: 0xf4a836,
  noNails: true,
  noRings: true,
  height: 1.025,
  shader: {noNails: true},
}
