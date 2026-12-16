// Sora: original cyber-street swinger — sleek layered silver-lavender bob
// with dark-violet roots and sweeping bangs, 3D aviator/cyber goggles perched
// on her forehead with cyan-amber tinted lenses, and a neon crane back print.
import { CanvasTexture } from 'three'
import { V, PI, TAU, sin, cos, abs, max, min, mix, smooth, rng, COIL, METAL, INK, LEATHER } from '../atelier.js'
import { skull, comb, even } from './scalp.js'
import { backOf, hang } from './drape.js'
import { portrait } from './sora-features.js'

const skin = 0xefc0a4
const root = 0x261d3b, slate = 0x5c4f7a, lilac = 0x9c8cc2, silver = 0xd6d2ea, ice = 0xeeeafd, tipViolet = 0x8654e8
const strapCol = 0x1b182c, frameMetal = 0x30334a, rimChrome = 0xc9d4e8, lensAmber = 0xff9e44, lensCyan = 0x42f0e8
const blend = (a, b, t) => [16, 8, 0].reduce((c, k) => c | Math.round(mix(a >> k & 255, b >> k & 255, t)) << k, 0)
const deg = PI / 180
const at = (a, e) => V(sin(a) * cos(e), sin(e), cos(a) * cos(e))

function face(p, n, weights) {
  p.z -= 7 * smooth(1455, 1495, p.y)
  const {x, y, z} = p
  const skull = smooth(1500, 1555, y)
  const reach = 50 + 1.15 * max(0, y - 1505)
  p.x = max(-reach, min(reach, x))
  p.x *= mix(0.92, 1.04, smooth(1512, 1605, y))
  p.y += 0.05 * (y - 1512) * skull
  p.z = max(z, -44 - 31 * smooth(1510, 1635, y)) * (1 + 0.04 * skull)
  const ex = abs(x) - 29, ey = y - 1615
  const eye = smooth(22, 10, abs(ey)) * smooth(25, 15, abs(ex)) * smooth(74, 92, z)
  const dome = 104.4 - 0.18 * ex - 0.016 * ex * ex - 0.025 * ey * ey
  p.z = mix(p.z, dome * 1.063, eye)
  n.lerp(V(Math.sign(x) * (0.18 + 0.032 * ex), 0.043 * ey, 1).normalize(), eye).normalize()
  if (eye > 0.3) {
    weights.length = 0
    weights.push('head', 1)
  }
  const throat = smooth(1506, 1488, y)
  p.z = mix(p.z, min(p.z, 10 + 0.2 * (p.z - 10)), throat)
  p.x *= 1 - 0.2 * throat
  const base = smooth(1492, 1465, y)
  p.x *= 1 - 0.14 * base
  p.z = mix(p.z, -8 + 0.8 * (p.z + 8), base)
}

function shaped(table) {
  const n = V(0, 0, 1), w = []
  return {...table, vertex: i => { const p = table.vertex(i); face(p, n, w); return p }}
}

function hair(table) {
  const {put, panel, cord, ellipsoid} = table
  const random = rng(552109)
  const drawn = shaped(table)
  const head = skull(drawn, V(0, 1628, 2))
  const back = backOf(table)

  // Color gradient along each strand: deep indigo-violet roots -> luminous silver -> electric lilac tips.
  const strandCol = (v, bright = 0) => {
    let c = blend(root, slate, smooth(0.0, 0.24, v))
    c = blend(c, silver, smooth(0.18, 0.62, v))
    c = blend(c, bright > 0.5 ? ice : tipViolet, smooth(0.68, 0.98, v))
    return c
  }

  // Smooth fitted silver-violet scalp shell under the layered bob.
  panel(56, 16, (u, v) => {
    const a = (u - 0.5) * TAU
    const e0 = (32 - 8 * smooth(0, 0.7, abs(a)) - 14 * smooth(0.7, 1.4, abs(a)) - 42 * smooth(1.7, 2.5, abs(a))) * deg
    const e = mix(e0, 89 * deg, v)
    return put(head.surface(at(a, e), 2.5), 'head', v < 0.3 ? root : slate, COIL, [8 * u, v], [0, 0.25 + 0.2 * v])
  }, {closed: true})

  // Full layered silver-lavender bob ribbons framing cheeks & cleanly covering the nape.
  const locks = 136
  for (let k = 0; k < locks; k++) {
    const a = (k / locks - 0.5) * TAU + (random() - 0.5) * 0.03
    const ax = abs(a)
    if (ax < 0.38) continue
    const startElev = mix(46, 86, random() ** 0.72) * deg
    const rootDir = at(a, startElev)
    // Lush angled bob: chin-framing points in front, full rounded layers at back.
    const endY = mix(1462, 1495, smooth(0.42, 2.7, ax)) + (random() - 0.5) * 22
    const flow = dir => {
      const side = Math.sign(a) || 1
      const forward = ax < 1.35 ? 0.32 : -0.18
      return V(side * 0.32 * smooth(0.65, 0.1, dir.y), -1, forward).normalize()
    }
    const {points} = comb(head, rootDir, flow, {
      lift: d => 8 + 6 * smooth(0.15, 0.9, d.y),
      step: 5,
      release: -0.05,
      end: endY,
      flare: ax < 1.25 ? 0.16 : 0.11,
      gap: 6,
    })
    const sampled = even(points, 14).map(({p, at: t}) => ({
      p: back.clear(p, 5.5),
      t,
    }))
    const bright = random()
    const wBase = 6.8 + 3.6 * random()
    cord(
      sampled.map(s => s.p),
      sampled.map(s => wBase * (0.72 + 0.45 * sin(s.t * PI)) * mix(1, 0.40, smooth(0.72, 1, s.t))),
      p => hang(p),
      (p, v) => strandCol(v, bright),
      COIL,
      {
        n: 4, flat: 0.55,
        extra: (p, v) => [0.65 * v * v, 0.25 + 0.65 * v],
      },
    )
  }

  // Asymmetric sweeping cyber-anime bangs framing the brow & temples.
  for (let k = 0; k < 24; k++) {
    const side = k < 14 ? 1 : -1
    const u = k < 14 ? k / 13 : (k - 14) / 9
    const a0 = side * mix(0.06, 0.62, u)
    const rootDir = at(a0, mix(68, 52, u) * deg)
    const pts = []
    const N = 10
    for (let i = 0; i <= N; i++) {
      const t = i / N
      const az = a0 + side * (0.28 * t + 0.12 * t * t)
      const el = mix(64, mix(8, -14, u), t) * deg
      const lift = 6 + 9 * sin(t * PI) + (t > 0.6 ? 5 * (t - 0.6) : 0)
      pts.push(head.surface(at(az, el), lift))
    }
    const bright = random()
    cord(pts, pts.map((_, i) => mix(4.2, 0.9, (i / N) ** 1.3)), 'head',
      (p, v) => strandCol(v, bright), COIL, {
        n: 4, flat: 0.42,
        extra: (p, v) => [0.5 * v * v, 0.35 + 0.6 * v],
      })
  }

  // 3D Aviator / Cyber Goggles resting on Sora's forehead over her bangs!
  // Elastic head strap wrapping around the crown.
  const strapY = 1666
  panel(48, 3, (u, v) => {
    const a = (u - 0.5) * TAU
    const e = (mix(25, 16, smooth(0, 1.5, abs(a))) - 18 * smooth(1.6, PI, abs(a)) + (v - 0.5) * 9.5) * deg
    const p = head.surface(at(a, e), 11.5 + 2.5 * smooth(0.7, 0.0, abs(a)))
    return put(p, 'head', v > 0.2 && v < 0.8 ? strapCol : 0x0d0b18, LEATHER, [u, v])
  }, {closed: true})

  // Twin goggle cups perched on the brow (left and right).
  for (const side of [-1, 1]) {
    const az = side * 0.36
    const center = head.surface(at(az, 29 * deg), 17)
    const out = at(az, 22 * deg).normalize()
    const right = V(0, 1, 0).cross(out).normalize()
    const up = out.clone().cross(right).normalize()

    const goggleRing = [
      [18.5, -5, strapCol, LEATHER], [21.5, 0, frameMetal, METAL], [21.5, 8, rimChrome, METAL],
      [19.5, 11.5, frameMetal, METAL], [17.0, 10.5, 0x101222, INK],
    ]
    panel(24, goggleRing.length - 1, (u, v, i, j) => {
      const [r, d, col, g] = goggleRing[j]
      const ang = u * TAU
      const p = center.clone()
        .addScaledVector(right, r * 1.12 * cos(ang))
        .addScaledVector(up, r * 0.88 * sin(ang))
        .addScaledVector(out, d)
      return put(p, 'head', col, g, [u, v])
    }, {closed: true})

    // Curved iridescent cyan-amber tinted goggle lens!
    panel(20, 6, (u, v) => {
      const ang = u * TAU
      const r = 17.2 * v
      const bulge = 10.2 + 4.8 * (1 - v * v)
      const p = center.clone()
        .addScaledVector(right, r * 1.12 * cos(ang))
        .addScaledVector(up, r * 0.88 * sin(ang))
        .addScaledVector(out, bulge)
      const col = blend(lensCyan, lensAmber, 0.35 + 0.55 * (0.5 + 0.5 * sin(ang + side * 0.6)))
      return put(p, 'head', col, METAL, [u, v])
    }, {closed: true})
  }
  // Center bridge linking the two goggle frames.
  const bridge = Array.from({length: 7}, (_, i) => {
    const t = i / 6 * 2 - 1
    return head.surface(at(t * 0.22, 27 * deg), 24 + 2 * (1 - t * t))
  })
  cord(bridge, 4.2, 'head', rimChrome, METAL, {n: 6})
}

// 1024x1024 stylized cyber-origami crane & violet lightning back print for Sora.
function soraPrint() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const g = canvas.getContext('2d', {willReadFrequently: true})
  const rand = rng(90421)

  const poly = (pts, col, alpha = 1) => {
    g.globalAlpha = alpha
    g.fillStyle = col
    g.beginPath()
    g.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1])
    g.closePath()
    g.fill()
    g.globalAlpha = 1
  }

  // Soft lavender mist halo.
  g.fillStyle = '#9c6eff'
  for (let i = 0; i < 360; i++) {
    const a = rand() * TAU, r = 280 * rand() ** 1.4
    g.globalAlpha = 0.16 + 0.65 * rand()
    g.beginPath(); g.arc(512 + r * cos(a), 490 + r * sin(a), 1 + rand() ** 2.5 * 4.5, 0, TAU); g.fill()
  }
  g.globalAlpha = 1

  // Sharp faceted origami crane soaring diagonally.
  poly([[512, 470], [875, 195], [645, 515]], '#181430')
  poly([[512, 460], [860, 180], [635, 505]], '#b682ff')
  poly([[512, 460], [860, 180], [568, 360]], '#eef0ff')
  poly([[512, 475], [140, 235], [405, 535]], '#181430')
  poly([[512, 465], [155, 220], [415, 520]], '#42e8e0')
  poly([[512, 465], [155, 220], [460, 365]], '#c4fffb')
  // Body & neck/head + tail spike.
  poly([[415, 520], [635, 505], [512, 665]], '#281f4c')
  poly([[460, 365], [568, 360], [512, 650]], '#eef0ff')
  poly([[512, 360], [538, 178], [588, 204], [526, 232]], '#ff9e52')
  poly([[512, 635], [468, 825], [512, 748], [556, 825]], '#b682ff')

  // Crisp ink accent slashes.
  g.strokeStyle = '#141028'
  g.lineWidth = 8
  g.beginPath()
  g.moveTo(220, 258); g.lineTo(512, 465); g.lineTo(800, 225)
  g.stroke()

  const tex = new CanvasTexture(canvas)
  tex.flipY = false
  return tex
}

export const look = {
  face,
  hair,
  skin,
  portrait,
  print: soraPrint,
  accent: 0xb574ff,
  noRings: true,
  height: 0.97,
}
