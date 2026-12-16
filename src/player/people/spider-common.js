// Shared geometry, 3D accessories, back-print graffiti, and GLSL shaders for
// Spider-Verse characters (Spider-Man, Miles, Gwen, Symbiote, Spider-2099).
// Uses the same painterly Spider-Verse shader pipeline as Rook (layers.js).
import { CanvasTexture } from 'three'
import {
  V, PI, TAU, sin, cos, abs, max, min, mix, smooth, sat, ribbon, rng,
  CLOTH, INK, METAL, JACKET, HOOD, LEATHER,
} from '../atelier.js'
import { skull } from './scalp.js'

const both = [-1, 1]

// Smooth the head mesh into a taut spider-mask form: flatten lip clefts,
// soften nostril creases & ear bumps, and smooth eye sockets into crisp convex
// domes for animated lenses while keeping the iconic athletic nose & jaw contour.
export function maskSculpt(p, n, weights) {
  const {x, y, z} = p
  const head = smooth(1500, 1555, y)
  // Pull ears cleanly inward under taut spandex mask.
  const ear = smooth(62, 84, abs(x)) * smooth(1542, 1592, y) * smooth(1660, 1612, y) * smooth(28, -22, z)
  p.x -= Math.sign(x) * 11.5 * ear
  // Smooth mouth/lips & lower nose cleft cleanly under taut mask fabric.
  const frontFace = smooth(58, 92, z)
  const mouth = smooth(32, 8, abs(y - 1554)) * smooth(42, 14, abs(x)) * frontFace
  const tautZ = 99.5 - 0.0085 * x * x - 0.011 * (y - 1572) * (y - 1572)
  p.z = mix(p.z, tautZ, 0.85 * mouth)
  n.lerp(V(x * 0.014, (y - 1565) * 0.006, 1).normalize(), 0.88 * mouth).normalize()
  // Soften nostril wings & philtrum while keeping a subtle athletic nose bridge.
  const subNose = smooth(16, 4, abs(y - 1579)) * smooth(24, 6, abs(x)) * frontFace
  p.z = mix(p.z, 102.5 - 0.02 * x * x, 0.65 * subNose)
  n.lerp(V(x * 0.02, -0.12, 1).normalize(), 0.7 * subNose).normalize()
  // Smooth convex eye domes for sharp dynamic spider lenses.
  const ex = abs(x) - 31, ey = y - 1616
  const eye = smooth(28, 10, abs(ey)) * smooth(32, 14, abs(ex)) * smooth(62, 86, z)
  const dome = 104.2 - 0.15 * ex - 0.013 * ex * ex - 0.020 * ey * ey
  p.z = mix(p.z, dome * 1.045, eye)
  n.lerp(V(Math.sign(x) * (0.19 + 0.026 * ex), 0.034 * ey, 1).normalize(), eye).normalize()
  if (eye > 0.25) {
    weights.length = 0
    weights.push('head', 1)
  }
  // Subtle comic athletic crown lift.
  p.y += 0.032 * (y - 1515) * head
}

// Sleek metallic wrist web-shooters aligned with the exact spool() wrist frame
// so web lines fire directly from the nozzle on full-body Spider suits.
export function webShooter(table, {
  band = 0x161824, trim = 0xc81d25, metal = 0xb8c4d8, nozzle = 0x202230, glow = null,
} = {}) {
  const {panel, put, joint} = table
  for (const side of both) {
    const suffix = side > 0 ? '_l' : '_r'
    const wrist = 'hand' + suffix, fore = 'lowerarm' + suffix
    const origin = joint(wrist)
    const down = origin.clone().sub(joint(fore)).normalize()
    const out = V(side, 1, 0).normalize()
    const thumb = down.clone().cross(out).multiplyScalar(side).normalize()
    const palm = thumb.multiplyScalar(sin(0.46)).addScaledVector(out, -cos(0.46))
    const lateral = down.clone().cross(palm).multiplyScalar(side).normalize()
    const w = ribbon(fore, wrist, 0.28)
    const at = (x, y, z) => origin.clone()
      .addScaledVector(lateral, x)
      .addScaledVector(down, y)
      .addScaledVector(palm, z)

    // Sleek cuff band around wrist.
    const bandProfile = [
      [-26, 36.5, band, METAL], [-22, 38.8, trim, METAL], [-12, 39.2, band, METAL],
      [-4, 39.2, glow ?? trim, METAL], [4, 38.4, band, METAL], [8, 36.0, band, METAL],
    ]
    panel(24, bandProfile.length - 1, (u, v, i, j) => {
      const [h, r, c, g] = bandProfile[j]
      const a = u * TAU
      const p = at(r * 0.92 * cos(a), h, r * 0.86 * sin(a) + 6)
      return put(p, w, c, g, [u, v])
    }, {closed: true, reverse: side < 0})

    // Compact palm-side emitter housing + silver nozzle aligned with spool exit.
    const housing = [
      [11, 28, band, INK], [13.5, 36, metal, METAL], [12.5, 42, trim, METAL],
      [9, 46, band, METAL], [6, 48, metal, METAL], [0.2, 48.5, nozzle, INK],
    ]
    for (let j = 1; j < housing.length; j++) {
      const [r, z, c, g] = housing[j], [r0, z0] = housing[j - 1]
      panel(14, 1, (u, v) => {
        const a = u * TAU
        return put(at(mix(r0, r, v) * cos(a), -8 + mix(r0, r, v) * sin(a), mix(z0, z, v)), w, c, g, [u, v])
      }, {closed: true, reverse: side < 0})
    }
    // Nozzle barrel pointing toward palm exit (0, 25, 53).
    const barrel = [
      [5.2, 6, band, INK], [5.4, 14, metal, METAL], [4.6, 22, glow ?? trim, METAL],
      [3.5, 25, metal, METAL], [0.2, 25, nozzle, INK],
    ]
    for (let j = 1; j < barrel.length; j++) {
      const [r, y, c, g] = barrel[j], [r0, y0] = barrel[j - 1]
      panel(12, 1, (u, v) => {
        const a = u * TAU
        return put(at(mix(r0, r, v) * cos(a), mix(y0, y, v), 49 + mix(r0, r, v) * sin(a)), w, c, g, [u, v])
      }, {closed: true, reverse: side > 0})
    }
  }
}

// Thin athletic suit soles / tread caps for full-body spider boots (or Gwen's
// turquoise ballet-style sneaker soles) so feet ground cleanly on rooftops.
export function suitSoles(table, {
  sole = 0x161422, upper = 0xb81a24, accent = null, height = 22,
} = {}) {
  const {joint, put, panel} = table
  for (const side of both) {
    const foot = side > 0 ? 'foot_l' : 'foot_r'
    const toe = side > 0 ? 'ball_l' : 'ball_r'
    const ankle = joint(foot)
    const ball = joint(toe)
    const at = (x, y, z) => V(ankle.x + side * x, y, ankle.z + z)
    const weight = p => ribbon(foot, toe, smooth(ankle.z + 55, ball.z + 35, p.z))

    const ring = [
      [0, -48], [26, -45], [40, -24], [43, 18], [47, 74], [51, 132], [44, 178], [24, 202], [0, 208],
      [-22, 200], [-38, 174], [-42, 128], [-39, 70], [-37, 16], [-34, -26], [-22, -45], [0, -48],
    ]
    const tiers = [
      [0, 0.92, sole], [4, 1.02, sole], [10, 1.03, accent ?? sole],
      [height, 0.99, upper], [height + 16, 0.92, upper],
    ]
    panel(ring.length - 1, tiers.length - 1, (u, v, i, j) => {
      const [rx, rz] = ring[i], [h, sc, col] = tiers[j]
      const p = at(rx * sc, h + 1, rz * sc + 16)
      return put(p, weight(p), col, LEATHER, [u, v])
    }, {closed: true, reverse: side > 0})

    // Closed sole bottom.
    panel(ring.length - 1, 1, (u, v, i) => {
      const [rx, rz] = ring[i]
      const p = at(rx * 0.92 * (1 - v), 1, mix(rz * 0.92 + 16, 72, v))
      return put(p, weight(p), sole, LEATHER, [u, v])
    }, {closed: true, reverse: side < 0})
  }
}

// 3D pulled-up Spider hood (for Ghost-Spider / Gwen): crisp white outer shell,
// hot-pink webbed lining, draped over the shoulders with wind flutter.
export function spiderHood(table, {
  outer = 0xf2f0f6, outerShade = 0xcfd1e4, inner = 0xf03888, webInk = 0x221024, trim = 0x2de6d6,
} = {}) {
  const {put, panel} = table
  const centre = V(0, 1624, 2)
  const head = skull(table, centre)

  // Outer hood shell wrapping head from a wide comic opening back to a soft
  // trailing peak, letting the hot-pink webbed lining frame the face cleanly.
  const cols = 48, rows = 24
  const pointOnHood = (u, v, lift = 0) => {
    const ang = u * PI
    const rimElev = mix(42, -52, abs(u)) * PI / 180
    const rimAz = u * 1.46
    const backDir = V(sin(ang) * 0.32, 0.34 - 0.56 * abs(u), -0.92).normalize()
    const rimDir = V(sin(rimAz) * cos(rimElev), sin(rimElev), cos(rimAz) * cos(rimElev)).normalize()
    const dir = rimDir.clone().lerp(backDir, smooth(0, 1, v)).normalize()
    const peak = 28 * smooth(0.30, 0.95, v) * smooth(0.60, 0.0, abs(u))
    const flare = 16 * smooth(0.15, 0.72, abs(u)) * smooth(0.5, 0.0, v)
    const billow = 14 * sin(PI * v) + 5 * sin(5 * ang + 2.2 * v) * smooth(0.15, 0.85, v)
    const p = head.surface(dir, 14 + peak + flare + billow + lift)
    const drapeDown = smooth(0.58, 1.0, abs(u)) * smooth(0.20, 0.95, v)
    p.y -= 52 * drapeDown
    p.z -= 26 * smooth(0.45, 1.0, v) * smooth(0.55, 0.0, abs(u))
    return p
  }

  const hoodWeight = (p, v, u) => {
    if (p.y > 1530) return 'head'
    if (p.y > 1475) return ribbon('head', 'neck', smooth(1530, 1475, p.y))
    return ribbon('neck', 'spine_03', smooth(1475, 1410, p.y))
  }

  // Outer white shell.
  panel(cols, rows, (u, v) => {
    const s = 2 * u - 1
    const p = pointOnHood(s, v, 2.2)
    const fold = smooth(0.4, 0.9, v) * (0.5 + 0.5 * sin(6 * s + 4 * v))
    const col = fold > 0.65 ? outerShade : outer
    const flutter = 10 * smooth(0.3, 1, v) * smooth(0.8, 0.1, abs(s))
    return put(p, hoodWeight(p, v, s), col, JACKET, [u, v], [flutter, s * 2])
  })

  // Inner hot-pink lining with painted web pattern baked into vertex shading + crisp ink ribs.
  panel(cols, rows, (u, v) => {
    const s = 2 * u - 1
    const p = pointOnHood(s, v, -1.6)
    const radial = abs(sin(s * PI * 7)) < 0.09
    const ring = abs(sin(v * PI * 5.5)) < 0.09
    const col = (radial || ring) ? webInk : inner
    const flutter = 10 * smooth(0.3, 1, v) * smooth(0.8, 0.1, abs(s))
    return put(p, hoodWeight(p, v, s), col, HOOD, [u, v], [flutter, s * 2])
  }, {reverse: true})

  // Crisp rolled front rim + subtle turquoise accent piping.
  panel(cols, 3, (u, v) => {
    const s = 2 * u - 1
    const p = pointOnHood(s, 0.015 * sin(PI * v), mix(2.2, -1.6, v))
    p.z += 3.5 * sin(PI * v)
    const col = v > 0.35 && v < 0.65 ? trim : outer
    return put(p, hoodWeight(p, 0, s), col, JACKET, [u, v])
  })

  // Soft rounded collar cuff connecting hood neatly to the white suit yoke.
  const mantle = [
    [1466, 64, 62, outer], [1454, 78, 76, outer], [1440, 96, 86, outerShade], [1424, 114, 92, outer],
  ]
  panel(36, mantle.length - 1, (u, v, i, j) => {
    const [h, rx, rz, col] = mantle[j]
    const a = u * TAU
    const p = V(sin(a) * rx, h - 10 * max(0, cos(a)) - 10 * smooth(0, -1, cos(a)) * v, cos(a) * rz)
    return put(p, ribbon('spine_03', 'neck', smooth(1425, 1466, h)), col, JACKET, [u, v])
  }, {closed: true})
}

// 3D forearm blades + cyber web-cape ribbons for Spider-2099.
export function spider2099Gear(table) {
  const {joint, put, panel} = table
  const navy = 0x101c4a, crimson = 0xe8182c, glow = 0xff3b46, ink = 0x090b18
  for (const side of both) {
    const s = side > 0 ? '_l' : '_r'
    const elbow = joint('lowerarm' + s), hand = joint('hand' + s)
    const dir = hand.clone().sub(elbow)
    const len = dir.length()
    const along = dir.clone().normalize()
    // Outward-posterior fin direction along the ulna edge of the forearm.
    const finOut = V(0.32 * side, 0.48, -0.82).normalize()
    const finSide = along.clone().cross(finOut).normalize()

    // Three jagged futuristic blades along each forearm.
    for (let k = 0; k < 3; k++) {
      const t0 = 0.24 + k * 0.22, t1 = t0 + 0.17
      const tipH = 38 + k * 7
      const rootA = elbow.clone().addScaledVector(along, len * t0).addScaledVector(finOut, 26)
      const rootB = elbow.clone().addScaledVector(along, len * t1).addScaledVector(finOut, 23)
      const tip = elbow.clone().addScaledVector(along, len * (t0 - 0.06)).addScaledVector(finOut, 26 + tipH)
      const w = ribbon('lowerarm' + s, 'hand' + s, smooth(0.55, 0.95, t0))
      for (const f of [-1, 1]) {
        const a = put(rootA.clone().addScaledVector(finSide, 3.2 * f), w, navy, METAL)
        const b = put(rootB.clone().addScaledVector(finSide, 2.8 * f), w, crimson, METAL)
        const c = put(tip.clone().addScaledVector(finSide, 0.6 * f), w, glow, METAL)
        if (f > 0) table.tri(a, b, c)
        else table.tri(a, c, b)
      }
    }

    // Sleek cyber-web cape streamers trailing from shoulder blades to upper arms.
    const shoulder = joint('shoulder' + s), arm = joint('upperarm' + s)
    const spine = joint('spine_03')
    panel(10, 8, (u, v) => {
      // u runs from spine back toward outer upper arm; v runs down along the hanging web edge.
      const top = V(
        mix(side * 42, arm.x - side * 12, u),
        mix(1375, arm.y - 45, u),
        mix(-96, arm.z - 52, u),
      )
      const drop = (120 + 170 * sin(PI * (0.18 + 0.68 * u))) * v
      const p = top.clone().add(V(side * 22 * v * u, -drop, -26 * v - 14 * sin(PI * u) * v))
      const w = u < 0.45 ? 'spine_03' : ribbon('spine_03', 'upperarm' + s, (u - 0.45) / 0.55)
      const webRib = (abs(sin(u * PI * 5)) < 0.14 || abs(sin(v * PI * 4)) < 0.14)
      const col = webRib ? glow : (v > 0.72 ? crimson : ink)
      return put(p, w, col, JACKET, [u, v], [24 * v, side * 1.4 + u * 2])
    }, {reverse: side < 0})
  }
}

// 1024x1024 hand-sprayed Spider-Verse graffiti logo for jacket backs (Miles).
export function spiderBackPrint({
  main = '#e8222e', highlight = '#ff6a52', shadow = '#7a0e1e', outline = '#120b1a',
  splatter = '#ff3846', accent = '#ffe9cc',
} = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const g = canvas.getContext('2d', {willReadFrequently: true})
  const rand = rng(201812)

  function spray(col, cx, cy, n, radius, maxR = 4.2) {
    g.fillStyle = col
    for (let i = 0; i < n; i++) {
      const a = rand() * TAU, r = radius * rand() ** 1.4
      g.globalAlpha = 0.18 + 0.8 * rand()
      g.beginPath()
      g.arc(cx + r * cos(a), cy + r * sin(a), 0.7 + rand() ** 2.6 * maxR, 0, TAU)
      g.fill()
    }
    g.globalAlpha = 1
  }

  function strokeLeg(pts, width, col) {
    g.strokeStyle = col
    g.lineWidth = width
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.beginPath()
    g.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1])
    g.stroke()
  }

  function drip(x, y, len, w, col) {
    g.fillStyle = col
    g.globalAlpha = 0.85
    g.beginPath()
    g.moveTo(x - w * 0.5, y)
    g.lineTo(x + w * 0.5, y)
    g.lineTo(x + w * 0.22, y + len)
    g.arc(x, y + len, w * 0.36, 0, TAU)
    g.closePath()
    g.fill()
    g.globalAlpha = 1
  }

  // Soft aerosol halo behind the graffiti spider.
  spray(shadow, 512, 470, 520, 290, 5.5)
  spray(splatter, 512, 460, 420, 250, 4.5)

  // Draw the graffiti spider with ink shadow offset, main red spray body, and bright highlight.
  const drawSpider = (ox, oy, col, scale = 1) => {
    g.save()
    g.translate(512 + ox, 470 + oy)
    g.scale(scale, scale)
    g.fillStyle = col
    // Head / cephalothorax
    g.beginPath()
    g.moveTo(0, -135); g.quadraticCurveTo(44, -108, 36, -54)
    g.lineTo(0, -34); g.lineTo(-36, -54); g.quadraticCurveTo(-44, -108, 0, -135)
    g.fill()
    // Sharp comic abdomen
    g.beginPath()
    g.moveTo(0, -40); g.bezierCurveTo(64, -12, 74, 96, 0, 205)
    g.bezierCurveTo(-74, 96, -64, -12, 0, -40)
    g.fill()
    // 4 pairs of angular graffiti legs
    const legs = [
      [[26, -78], [126, -152], [202, -258]],
      [[38, -56], [178, -98], [278, -172]],
      [[42, -28], [198, -12], [298, 92]],
      [[34, 6], [156, 76], [234, 246]],
    ]
    for (const s of [-1, 1]) {
      for (let i = 0; i < legs.length; i++) {
        const pts = legs[i].map(([x, y]) => [s * x, y])
        strokeLeg(pts, 25 - i * 1.5, col)
      }
    }
    g.restore()
  }

  drawSpider(10, 14, outline, 1.04)
  drawSpider(-4, -3, shadow, 1.01)
  drawSpider(0, 0, main, 1.0)
  drawSpider(-6, -8, highlight, 0.92)
  // Sharp inner black notch + accent flicks for hand-stenciled feel.
  drawSpider(0, 4, main, 0.86)

  // Paint drips hanging from legs & abdomen tip.
  for (const [x, y, len, w] of [
    [512, 668, 92, 11], [488, 618, 52, 7], [536, 610, 64, 8],
    [282, 706, 74, 9], [744, 708, 68, 8], [218, 558, 58, 7], [806, 562, 62, 8],
  ]) {
    drip(x, y, len, w, main)
  }
  spray(accent, 512, 430, 140, 185, 2.8)
  spray(main, 512, 500, 320, 270, 3.6)

  const texture = new CanvasTexture(canvas)
  texture.flipY = false
  return texture
}

// Reusable GLSL snippet for sharp analytical 8-legged spider emblem SDF on chest/back.
export const SPIDER_SDF_GLSL = /* glsl */`
float sdSeg(vec2 p, vec2 a, vec2 b){
  vec2 pa=p-a, ba=b-a;
  float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-5),0.,1.);
  return length(pa-ba*h);
}
// Spider emblem in local mm centered at (0,0), symmetrical in X.
// style: 0 = classic sharp, 1 = broad symbiote, 2 = angular 2099 skull-spider.
float spiderEmblem(vec2 q, float sc, float aa, int style){
  vec2 p = vec2(abs(q.x), q.y) / sc;
  float d = 1e5;
  if(style == 0){
    // Classic Spider-Man sharp emblem.
    float head = length((p - vec2(0., 16.)) * vec2(1.45, 1.0)) - 11.5;
    float abd  = length((p - vec2(0., -14.)) * vec2(1.25, 0.72)) - 17.5;
    d = min(head, abd);
    d = min(d, sdSeg(p, vec2(6., 14.), vec2(26., 32.)) - 3.0);
    d = min(d, sdSeg(p, vec2(26., 32.), vec2(44., 54.)) - 2.3);
    d = min(d, sdSeg(p, vec2(8., 6.), vec2(36., 18.)) - 3.1);
    d = min(d, sdSeg(p, vec2(36., 18.), vec2(58., 30.)) - 2.2);
    d = min(d, sdSeg(p, vec2(9., -4.), vec2(40., -4.)) - 3.0);
    d = min(d, sdSeg(p, vec2(40., -4.), vec2(58., -24.)) - 2.2);
    d = min(d, sdSeg(p, vec2(8., -14.), vec2(30., -30.)) - 3.0);
    d = min(d, sdSeg(p, vec2(30., -30.), vec2(42., -58.)) - 2.2);
  } else if(style == 1){
    // Giant sweeping Symbiote spider wrapping toward the shoulders.
    float head = length((p - vec2(0., 22.)) * vec2(1.3, 0.95)) - 15.;
    float abd  = length((p - vec2(0., -18.)) * vec2(1.15, 0.62)) - 25.;
    d = min(head, abd);
    d = min(d, sdSeg(p, vec2(10., 22.), vec2(42., 48.)) - 4.8);
    d = min(d, sdSeg(p, vec2(42., 48.), vec2(74., 84.)) - 3.4);
    d = min(d, sdSeg(p, vec2(12., 10.), vec2(56., 28.)) - 5.0);
    d = min(d, sdSeg(p, vec2(56., 28.), vec2(96., 44.)) - 3.4);
    d = min(d, sdSeg(p, vec2(12., -4.), vec2(58., -10.)) - 4.8);
    d = min(d, sdSeg(p, vec2(58., -10.), vec2(92., -36.)) - 3.4);
    d = min(d, sdSeg(p, vec2(10., -18.), vec2(42., -42.)) - 4.6);
    d = min(d, sdSeg(p, vec2(42., -42.), vec2(58., -84.)) - 3.2);
  } else {
    // Spider-2099 sharp jagged skull-spider emblem.
    float skull = length((p - vec2(0., 18.)) * vec2(1.1, 0.95)) - 19.;
    float jaw = max(abs(p.x) - 11., abs(p.y + 4.) - 13.);
    float spike = length((p - vec2(0., -32.)) * vec2(2.2, 0.65)) - 18.;
    d = min(min(skull, jaw), spike);
    // Hollow skull eyes cut out.
    float eyeCut = length((p - vec2(7.5, 19.)) * vec2(1.2, 1.5)) - 4.8;
    d = max(d, -eyeCut);
    d = min(d, sdSeg(p, vec2(14., 26.), vec2(52., 58.)) - 5.4);
    d = min(d, sdSeg(p, vec2(52., 58.), vec2(84., 72.)) - 3.6);
    d = min(d, sdSeg(p, vec2(16., 10.), vec2(66., 22.)) - 5.4);
    d = min(d, sdSeg(p, vec2(66., 22.), vec2(98., 12.)) - 3.4);
    d = min(d, sdSeg(p, vec2(14., -8.), vec2(64., -16.)) - 5.0);
    d = min(d, sdSeg(p, vec2(64., -16.), vec2(92., -46.)) - 3.4);
    d = min(d, sdSeg(p, vec2(10., -24.), vec2(42., -52.)) - 4.8);
    d = min(d, sdSeg(p, vec2(42., -52.), vec2(48., -92.)) - 3.2);
  }
  return ss(aa / sc, -aa / sc, d);
}
`

// Generate the GLSL portrait() function for any Spider-Verse mask with
// expressive blink/squint animated lenses + crisp anti-aliased radial webbing.
export function spiderMaskPortrait({
  webColor = 'vec3(.04,.03,.06)',
  webStrength = 0.92,
  webDensity = 1.0,
  frameColor = 'vec3(.04,.03,.06)',
  lensColor = 'vec3(.96,.97,1.0)',
  lensShade = 'vec3(.68,.75,.88)',
  lensScaleX = 1.0,
  lensScaleY = 1.0,
  frameThick = 4.6,
  tiltDeg = 20,
  mode = 'classic', // 'classic' | 'symbiote' | '2099' | 'gwen'
} = {}) {
  const rad = (tiltDeg * PI / 180).toFixed(4)
  return /* glsl */`
float lineAA(float dist,float radius,float aa){
  return ss(radius+aa,radius-aa,abs(dist))*sat(radius/aa*1.4);
}
float spot(vec2 p,vec2 centre,vec2 size){
  return ss(1.,.18,length((p-centre)/size));
}
float flick(vec2 p,vec2 a,vec2 b,float w,float aa){
  vec2 ab=b-a;
  float u=sat(dot(p-a,ab)/dot(ab,ab));
  return lineAA(length(p-a-ab*u),w*(1.-.85*u),aa);
}
vec3 portrait(vec3 c,vec2 p,float lamp,float sky){
  float aa=clamp(.55*max(fwidth(rest.x),fwidth(rest.y)),.18,4.2);
  float light=sat(lamp*1.15+.14*sky+(1.-paint)*.65);
  vec3 hc=rest-vec3(0.,1606.,12.);
  vec3 hd=normalize(hc);
  // Radial spider webbing centered on the bridge of the nose, wrapping smoothly over the entire head.
  ${webStrength > 0 ? `
  {
    vec2 wp=vec2(rest.x, rest.y-1595.);
    float frontMix=ss(-15., 35., rest.z);
    // Spherical angle around the face center (+Z axis) so web radiates cleanly onto crown, sides & nape.
    float theta=atan(hd.x, hd.y);
    float phi=acos(clamp(hd.z, -1., 1.)); // 0 at nose, PI at back of head
    float spokes=12.*${webDensity.toFixed(2)};
    float sCoord=theta/6.2831853*spokes;
    float spokeDist=abs(fract(sCoord+.5)-.5)*sin(max(phi,.08))*102./spokes*6.2831853;
    float spokeW=mix(.85, 1.35, ss(.15, 1.2, phi));
    float spokeLine=lineAA(spokeDist, spokeW, aa)*ss(.04, .18, phi);
    // Concave catenary web rings curving between spokes.
    float cell=abs(fract(sCoord)-.5)*2.;
    float sag=.042*(1.-cell*cell);
    float ringFreq=7.8*${webDensity.toFixed(2)};
    float rCoord=(phi-sag)*ringFreq/3.1415926;
    float ringDist=abs(fract(rCoord)-.5)*102.*3.1415926/ringFreq;
    float ringLine=lineAA(ringDist, .92, aa)*ss(.11, .22, phi);
    float webMask=max(spokeLine, ringLine)*${webStrength.toFixed(2)};
    ${mode === 'gwen' ? 'webMask*=ss(42., 18., rest.z)*ss(1520., 1640., rest.y);' : ''}
    vec3 webCol=${webColor}*(.58+.42*light);
    c=mix(c, webCol, webMask);
  }
  ` : ''}
  ${mode === '2099' ? `
  // Futuristic crimson facial markings on Spider-2099 mask, cleanly framing the eyes.
  {
    float ax=abs(rest.x), y=rest.y;
    float front=ss(38., 68., rest.z);
    // Bold vertical twin brow-to-jaw crimson stripes keeping eye region crisp.
    float jawStripe=ss(aa*1.4, -aa*1.4, abs(ax - (11. + .28*max(0., y-1535.))) - 4.5)
      * ss(1522., 1536., y) * ss(1600., 1588., y);
    float browWing=ss(aa*1.4, -aa*1.4, abs(y - (1638. + .45*(ax-14.))) - 4.2)
      * ss(12., 18., ax) * ss(64., 54., ax);
    float centerCrown=ss(aa*1.4, -aa*1.4, ax - 4.2) * ss(1635., 1648., y) * ss(1705., 1690., y);
    float mark2099=sat(max(max(jawStripe, browWing), centerCrown))*front;
    vec3 crim=vec3(.92,.11,.18)*(.75+.45*light) + vec3(.28,.02,.04)*(1.-light);
    c=mix(c, crim, mark2099);
  }
  ` : ''}
  // Expressive animated Spider-Verse eye lenses (front of mask only).
  if(rest.z > 52.){
    float x=abs(p.x), y=p.y, s=sign(p.x);
    float blink=look.z;
    float squint=sat(.55*blink + .35*ss(1.6, 3.2, motion.w) - .32*look.w + .25*recognition.z);
    float widen=sat(.45*look.w + .22*recognition.x);
    float cs=cos(${rad}), sn=sin(${rad});
    vec2 cen=vec2(33.0, 1620.0);
    vec2 d=vec2(x, y)-cen;
    // Rotate into angled Spider-Man lens frame (upward toward temples).
    vec2 lp=vec2(d.x*cs + d.y*sn, -d.x*sn + d.y*cs);
    lp.x/=${lensScaleX.toFixed(3)};
    lp.y/=${lensScaleY.toFixed(3)};
    // Asymmetric comic lens silhouette: narrow inner corner, sweeping outer wing, sharp brow.
    float tx=clamp((lp.x + 23.)/48., 0., 1.);
    float arch=sin(tx*3.14159265);
    float upper=(15.5 + 6.2*tx)*pow(arch, .75) - 2.8*squint*(1.+.45*tx) + 2.6*widen;
    float lower=-(10.8 + 3.0*(1.-tx))*pow(arch, .85) + 3.4*squint + 2.1*recognition.y;
    ${mode === 'symbiote' ? `
    // Huge fierce sweeping Symbiote eyes with dramatic outer wing.
    upper=(19.5 + 8.5*tx)*pow(arch, .68) - 3.0*squint + 2.5*widen;
    lower=-(13.5 + 3.8*(1.-tx))*pow(arch, .78) + 3.6*squint;
    ` : ''}
    ${mode === '2099' ? `
    // Razor-sharp futuristic V-slit 2099 lenses with glowing white-red core.
    upper=(12.0 + 7.6*tx)*pow(arch, .64) - 2.2*squint;
    lower=-(7.4 + 2.6*(1.-tx))*pow(arch, .84) + 2.5*squint;
    ` : ''}
    float topE=mix(upper, lower+1.8, blink*.85);
    float botE=mix(lower, lower+.4, blink*.6);
    float insideX=ss(-23.5-aa, -23.5+aa, lp.x)*ss(25.5+aa, 25.5-aa, lp.x);
    float lensFill=insideX*ss(botE-aa, botE+aa, lp.y)*ss(topE+aa, topE-aa, lp.y);
    // Bold comic black frame around the white lens (thicker on top/outer wing).
    float ft=${frameThick.toFixed(2)}*(.85 + .50*tx);
    float frameX=ss(-23.5-ft*.85-aa, -23.5-ft*.85+aa, lp.x)*ss(25.5+ft*1.18+aa, 25.5+ft*1.18-aa, lp.x);
    float frameMask=frameX*ss(botE-ft*.82-aa, botE-ft*.82+aa, lp.y)*ss(topE+ft*1.12+aa, topE+ft*1.12-aa, lp.y);
    // Lens shading: crisp comic white/crimson with soft curvature, sunset glint, and subtle night glow.
    float grad=sat((lp.y - botE)/max(topE - botE, 1.));
    vec3 lens=mix(${lensShade}, ${lensColor}, .42 + .58*grad);
    lens*=mix(vec3(.92,.90,.96), vec3(1.06,1.0,.95), light);
    lens*=mix(vec3(1.), vec3(.78,.86,1.08), night);
    // Specular comic highlight streak near upper outer corner of each lens.
    float glint=spot(lp, vec2(7., topE-6.0), vec2(10.5, 3.5))*(.55+.45*light);
    lens+=vec3(.34,.30,.28)*glint;
    ${mode === '2099' ? 'lens+=vec3(.65,.18,.16)*(.48+.52*night);' : ''}
    vec3 fCol=${frameColor}*(.72+.28*light);
    c=mix(c, fCol, frameMask);
    c=mix(c, lens, lensFill);
  }
  return c;
}
`
}
