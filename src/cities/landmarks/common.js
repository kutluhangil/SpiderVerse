// Shared painterly 3D landmark builder for SpiderVerse world cities.
// Uses the exact same Batch, Layer, lit-window facade shader, and iconic
// compass summit perch as Manhattan's Empire State Building (src/island/landmarks/).
import { FrontSide } from 'three'
import { Batch } from '../../world/batch.js'
import { perchParts, perchTop } from '../../world/uptown/summit/perch.js'
import { plate } from '../../world/uptown/summit/plate.js'
import {
  Layer, STREET, WATER, heightAt, paint, WINDOWS, rect, walls, lid, drum, done, ccw
} from '../../island/landmarks/kit.js'

export { Batch, Layer, STREET, WATER, heightAt, paint, WINDOWS, done }

// Exact WGS84 tangent-plane projector matching tools/island/project.mjs
// (+X = north, +Z = east when bearingDeg = 0).
const A = 6378137, F = 1 / 298.257223563, E2 = F * (2 - F)
const rad = d => (d * Math.PI) / 180
function ecef(lon, lat) {
  const p = rad(lat), l = rad(lon), s = Math.sin(p), n = A / Math.sqrt(1 - E2 * s * s)
  return [n * Math.cos(p) * Math.cos(l), n * Math.cos(p) * Math.sin(l), n * (1 - E2) * s]
}
export function makeProjector(lon0, lat0, bearingDeg = 0) {
  const o = ecef(lon0, lat0), p = rad(lat0), l = rad(lon0)
  const east = [-Math.sin(l), Math.cos(l), 0]
  const north = [-Math.sin(p) * Math.cos(l), -Math.sin(p) * Math.sin(l), Math.cos(p)]
  const b = rad(bearingDeg), sb = Math.sin(b), cb = Math.cos(b)
  return (lon, lat) => {
    const q = ecef(lon, lat), d = [q[0] - o[0], q[1] - o[1], q[2] - o[2]]
    const e = d[0] * east[0] + d[1] * east[1] + d[2] * east[2]
    const n = d[0] * north[0] + d[1] * north[1] + d[2] * north[2]
    return [e * sb + n * cb, e * cb - n * sb]
  }
}

// Player spawn yaw facing from (fx, fz) straight toward (tx, tz), matching empire.js.
export const yawToward = (fx, fz, tx, tz) => Math.atan2(fx - tx, fz - tz)

// World Y for a real-world height h above STREET at (x, z) using the active city scale.
export const worldY = (h, x = 0, z = 0) => STREET + heightAt(h, x, z)

// Painted compass summit plate material (identical to Manhattan Empire State).
export const plateLook = (ctx, { aerial } = {}) => ctx.material({
  name: 'City summit plate',
  side: FrontSide,
  map: plate(),
  aerial,
  opacity: 1,
  transparent: false,
  depthWrite: true,
  alphaTest: 0.42
})

// Mount Manhattan's iconic painted compass perch plate at (cx, topY, cz).
export function addPerch(nearBatch, faceBatch, cx, topY, cz, shapes) {
  const lift = topY - perchTop
  perchParts(
    (range, fn) => { nearBatch.push(cx, lift, cz); fn(nearBatch); nearBatch.pop() },
    fn => { faceBatch.push(cx, lift, cz); fn(faceBatch); faceBatch.pop() },
    0, 0
  )
  // Sturdy flat circular platform collider right under the player's feet.
  shapes.push([cx, topY - 0.65, cz, 5.2, 1.3, 5.2, 0, 2.6])
}

// Rotated CCW rectangle ring centered at (cx, cz).
export function rotRect(cx, cz, hx, hz, yaw = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const pts = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].flatMap(([u, v]) => [cx + u * c + v * s, cz - u * s + v * c])
  return ccw(pts)
}

// Regular n-gon ring centered at (cx, cz).
export function polyRing(cx, cz, r, sides = 8, phase = 0) {
  const pts = []
  for (let i = 0; i < sides; i++) {
    const a = phase + (i * Math.PI * 2) / sides
    pts.push(cx + Math.cos(a) * r, cz + Math.sin(a) * r)
  }
  return ccw(pts)
}

// Add a windowed prism tier to a Layer(true) with proper curtain-wall/facade attributes.
export function addWindowTier(W, ring, y0, y1, {
  color = 0x5c7f99,
  kind = 'zinc',
  atlas = WINDOWS.glass,
  pitch = 2.6,
  floor = 3.8,
  xFill = 0.88,
  yFill = 0.78,
  coat = [0.85, 1.05, 1.25, 0.12],
  seed = 17,
  roofColor = null
} = {}) {
  const st = paint(color, kind)
  const n = ring.length / 2, h = y1 - y0
  const rows = Math.max(1, Math.round(h / floor))
  for (let k = 0; k < n; k++) {
    const ax = ring[2 * k], az = ring[2 * k + 1]
    const bx = ring[2 * ((k + 1) % n)], bz = ring[2 * ((k + 1) % n) + 1]
    const len = Math.hypot(bx - ax, bz - az)
    if (len < 0.2) continue
    const nx = (bz - az) / len, nz = -(bx - ax) / len
    const cols = Math.max(1, Math.round(len / pitch))
    W.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [nx, 0, nz], st, {
      face: { bay: [cols, rows, xFill, yFill], house: [atlas, seed + k * 7, len, h], coat, family: [3, 1] }
    })
  }
  if (roofColor != null) lid(W, [ring], y1, paint(roofColor, 'zinc'))
}

// Wrap a landmark build result into the exact registry object src/island/index.js expects.
export function landmarkEntry({ id, name, at, suppressRadius = 0, suppressZones = null, alwaysNear = false, build }) {
  const zones = suppressZones ? [...suppressZones] : []
  if (suppressRadius > 0) zones.push({ x: at[0], z: at[1], r: suppressRadius })
  return {
    id,
    name,
    at,
    alwaysNear,
    suppressZones: zones,
    build(api) {
      const r = build(api)
      const near = []
      if (r.walls) near.push({ geometry: r.walls, material: 'walls' })
      if (r.near) near.push({ geometry: r.near, material: 'trim' })
      if (r.plate) near.push({ geometry: r.plate, material: plateLook, shadow: false })
      if (r.extra) near.push(...r.extra)
      const far = []
      if (r.far) far.push({ geometry: r.far, material: 'trim', shadow: false })
      return {
        near,
        far,
        colliders: r.colliders || [],
        live: r.live || [],
        ...(r.start ? { start: r.start } : {})
      }
    }
  }
}

// Build a curved 4-leg wrought-iron lattice tower (Eiffel Tower, Tokyo Tower).
export function buildLatticeTower({
  cx, cz, yaw = 0,
  tipReal = 330,
  profile, // (t in 0..1) => half-width in metres
  bandColor, // (hReal) => { color, kind, glow? }
  decks = [], // [{ h, half, thick, glow? }]
  arches = null, // { h0, rise, thick }
  perch = false,
  startYaw = 0,
  antennaH = 24,
  steps = 30
}) {
  const near = new Batch(), far = new Batch(), face = new Batch()
  const colliders = []
  const topScaled = heightAt(tipReal, cx, cz)
  const k = topScaled / tipReal
  const yOf = h => STREET + h * k
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const toW = (u, v) => [cx + u * c + v * s, cz - u * s + v * c]

  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  const shaftTop = tipReal - antennaH
  const deckGlow = { color: 0xffd08a, kind: 'light', glow: -1.35 }
  const beacon = { color: 0xffc864, kind: 'light', glow: -2.2 }
  const redBeacon = { color: 0xff4c38, kind: 'light', glow: -2.2 }

  // 4 sweeping corner legs + horizontal girts + X-bracing
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps, t1 = (i + 1) / steps
    const h0 = t0 * shaftTop, h1 = t1 * shaftTop
    const y0 = yOf(h0), y1 = yOf(h1)
    const r0 = profile(t0), r1 = profile(t1)
    const st = bandColor((h0 + h1) * 0.5)
    const legR = Math.max(0.45, 2.8 * (1 - t0) + 0.55)
    const braceR = Math.max(0.22, 1.15 * (1 - t0) + 0.25)
    const isOpenBase = h0 < (decks[0]?.h ?? 50)

    const p0 = corners.map(([sx, sz]) => { const [wx, wz] = toW(sx * r0, sz * r0); return [wx, y0, wz] })
    const p1 = corners.map(([sx, sz]) => { const [wx, wz] = toW(sx * r1, sz * r1); return [wx, y1, wz] })

    for (let q = 0; q < 4; q++) {
      // Main corner leg (doubled at bottom for chunky lattice pier silhouette)
      near.rod(p0[q], p1[q], legR, st, 6)
      if (isOpenBase) {
        const inScale = 0.72
        const [ix0, iz0] = toW(corners[q][0] * r0 * inScale, corners[q][1] * r0 * inScale)
        const [ix1, iz1] = toW(corners[q][0] * r1 * inScale, corners[q][1] * r1 * inScale)
        near.rod([ix0, y0, iz0], [ix1, y1, iz1], legR * 0.75, st, 5)
        // Cross struts tying each massive corner leg into a 3D truss pier
        near.rod(p0[q], [ix0, y0, iz0], braceR * 1.1, st, 4)
        near.rod(p0[q], [ix1, y1, iz1], braceR * 0.9, st, 4)
        near.rod([ix0, y0, iz0], p1[q], braceR * 0.9, st, 4)
        // Side chord for wide pier thickness
        const [mx0, mz0] = toW(corners[q][0] * r0, corners[q][1] * r0 * inScale)
        const [mx1, mz1] = toW(corners[q][0] * r1, corners[q][1] * r1 * inScale)
        const [nx0, nz0] = toW(corners[q][0] * r0 * inScale, corners[q][1] * r0)
        const [nx1, nz1] = toW(corners[q][0] * r1 * inScale, corners[q][1] * r1)
        near.rod([mx0, y0, mz0], [mx1, y1, mz1], legR * 0.72, st, 4)
        near.rod([nx0, y0, nz0], [nx1, y1, nz1], legR * 0.72, st, 4)
        near.rod(p0[q], [mx1, y1, mz1], braceR * 0.85, st, 4)
        near.rod(p0[q], [nx1, y1, nz1], braceR * 0.85, st, 4)
      }
      // Horizontal girder & X-bracing between adjacent legs above the first deck
      if (!isOpenBase || i === steps - 1) {
        const nq = (q + 1) % 4
        near.rod(p0[q], p0[nq], braceR * 1.05, st, 4)
        near.rod(p0[q], p1[nq], braceR * 0.85, st, 4)
        near.rod(p0[nq], p1[q], braceR * 0.85, st, 4)
      }
    }
    // Far silhouette: simplified tapered 4-sided shell every 2 steps (open at bottom via 4 thick legs)
    if (i % 2 === 0 || i === steps - 1) {
      const t2 = Math.min(1, (i + 2) / steps)
      const y2 = yOf(t2 * shaftTop), r2 = profile(t2)
      const f1 = corners.map(([sx, sz]) => { const [wx, wz] = toW(sx * r2, sz * r2); return [wx, y2, wz] })
      for (let q = 0; q < 4; q++) {
        far.rod(p0[q], f1[q], legR * 1.45, st, 4)
        if (!isOpenBase) {
          const nq = (q + 1) % 4
          far.quad(p0[nq], p0[q], f1[q], f1[nq], st)
        }
      }
    }
  }

  // Stone plinth pads under the 4 base legs
  const rBase = profile(0)
  const stone = { color: 0xc2b098, kind: 'stone' }
  for (const [sx, sz] of corners) {
    const [wx, wz] = toW(sx * rBase * 0.86, sz * rBase * 0.86)
    const pw = Math.max(8, rBase * 0.34)
    near.push(wx, 0, wz, yaw)
    near.box(0, STREET + 2.5, 0, pw, 5.5, pw, stone)
    near.pop()
    far.push(wx, 0, wz, yaw)
    far.box(0, STREET + 2.5, 0, pw, 5.5, pw, stone)
    far.pop()
    colliders.push([wx, STREET + 2.5, wz, pw, 5.5, pw, yaw, 0])
  }

  // Decorative curved base arches connecting the 4 legs (e.g. Eiffel Tower)
  if (arches) {
    const st = bandColor(arches.rise)
    const segs = 12
    const spanR = profile(arches.h0 / shaftTop) * 0.82
    const yBase = yOf(arches.h0), yRise = arches.rise * k
    for (let q = 0; q < 4; q++) {
      const aYaw = yaw + q * (Math.PI / 2)
      const ac = Math.cos(aYaw), as = Math.sin(aYaw)
      const pt = (u, h) => [cx + u * ac + spanR * as, yBase + h, cz - u * as + spanR * ac]
      for (let s0 = 0; s0 < segs; s0++) {
        const f0 = (s0 / segs) * 2 - 1, f1 = ((s0 + 1) / segs) * 2 - 1
        const u0 = f0 * spanR * 0.86, u1 = f1 * spanR * 0.86
        const h0 = Math.sqrt(Math.max(0, 1 - f0 * f0)) * yRise
        const h1 = Math.sqrt(Math.max(0, 1 - f1 * f1)) * yRise
        near.rod(pt(u0, h0), pt(u1, h1), arches.thick, st, 5)
        near.rod(pt(u0, h0 - 2.6), pt(u1, h1 - 2.6), arches.thick * 0.65, st, 4)
        far.rod(pt(u0, h0), pt(u1, h1), arches.thick * 1.2, st, 4)
      }
    }
  }

  // Observation decks + railings + glowing glass galleries + walkable colliders
  for (const d of decks) {
    const y = yOf(d.h), w = d.half * 2, th = d.thick * k
    const st = bandColor(d.h)
    const trim = { color: st.color, kind: 'iron', glow: d.glow ?? 0 }
    for (const b of [near, far]) {
      b.push(cx, 0, cz, yaw)
      b.box(0, y, 0, w, th, w, trim)
      b.box(0, y + th * 0.35, 0, w * 0.92, th * 0.55, w * 0.92, deckGlow)
      b.box(0, y + th * 0.68, 0, w * 1.04, th * 0.22, w * 1.04, st)
      b.pop()
    }
    colliders.push([cx, y + th * 0.1, cz, w, th * 1.3, w, yaw, 0])
  }

  // Climbable leg colliders (base) & core colliders (shaft)
  const d0 = decks[0]?.h ?? shaftTop * 0.2
  for (const [sx, sz] of corners) {
    for (let i = 0; i < 4; i++) {
      const t = ((i + 0.5) / 4) * (d0 / shaftTop)
      const r = profile(t) * 0.86
      const [wx, wz] = toW(sx * r, sz * r)
      const h = (d0 / 4) * k
      const w = Math.max(4, r * 0.32)
      colliders.push([wx, yOf((i + 0.5) * (d0 / 4)), wz, w, h, w, yaw, 0])
    }
  }
  const coreSegs = 6
  for (let i = 0; i < coreSegs; i++) {
    const h0 = d0 + ((shaftTop - d0) * i) / coreSegs
    const h1 = d0 + ((shaftTop - d0) * (i + 1)) / coreSegs
    const r = profile(((h0 + h1) * 0.5) / shaftTop) * 0.92
    colliders.push([cx, (yOf(h0) + yOf(h1)) * 0.5, cz, r * 2, (h1 - h0) * k, r * 2, yaw, 0])
  }

  // Summit cupola & antenna spire
  const yShaft = yOf(shaftTop), yTip = yOf(tipReal)
  const antSt = bandColor(tipReal)
  for (const b of [near, far]) {
    b.rod([cx, yShaft, cz], [cx, yShaft + (yTip - yShaft) * 0.45, cz], 2.2, antSt, 6, 1.3)
    b.rod([cx, yShaft + (yTip - yShaft) * 0.45, cz], [cx, perch ? yTip - 4 : yTip, cz], 1.2, antSt, 6, perch ? 0.9 : 0.25)
    b.sphere(cx, yShaft + 3, cz, 3.2, 2.2, 3.2, beacon, 8, 6)
    if (!perch) b.sphere(cx, yTip + 0.5, cz, 1.4, 1.4, 1.4, redBeacon, 6, 4)
  }
  colliders.push([cx, (yShaft + yTip) * 0.5, cz, 3.2, yTip - yShaft, 3.2, 0, 1.6])

  let start = null
  if (perch) {
    addPerch(near, face, cx, yTip, cz, colliders)
    start = { position: [cx, yTip + 0.05, cz], yaw: startYaw }
  }

  return { near: done(near), far: done(far), plate: perch ? done(face) : null, colliders, start }
}

// Build a monumental hollow arch or hollow cube (Arc de Triomphe, Grande Arche).
export function buildHollowArch({
  cx, cz, yaw = 0,
  width, height, depth,
  openW, openH,
  sideOpenD = 0,
  color = 0xe4d4b6,
  trimColor = 0xf0e4cc,
  kind = 'stone',
  innerColor = 0xcbb898
}) {
  const near = new Batch(), far = new Batch()
  const colliders = []
  const hS = heightAt(height, cx, cz), k = hS / height
  const oH = openH * k
  const st = { color, kind }, tr = { color: trimColor, kind }, inn = { color: innerColor, kind }
  const pierW = (width - openW) * 0.5
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const addBox = (u, y, v, bw, bh, bd, mat, col = true) => {
    for (const b of [near, far]) {
      b.push(cx, 0, cz, yaw)
      b.box(u, STREET + y, v, bw, bh, bd, mat)
      b.pop()
    }
    if (col) colliders.push([cx + u * c + v * s, STREET + y, cz - u * s + v * c, bw, bh, bd, yaw, 0])
  }

  // Left & right piers (optionally split for transverse side arch)
  if (sideOpenD > 0) {
    const legD = (depth - sideOpenD) * 0.5
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      addBox(sx * (openW / 2 + pierW / 2), oH * 0.5, sz * (sideOpenD / 2 + legD / 2), pierW, oH, legD, st)
    }
    for (const sx of [-1, 1]) {
      addBox(sx * (openW / 2 + pierW / 2), oH * 0.84, 0, pierW, oH * 0.32, sideOpenD, st)
    }
  } else {
    addBox(-(openW / 2 + pierW / 2), oH * 0.5, 0, pierW, oH, depth, st)
    addBox(openW / 2 + pierW / 2, oH * 0.5, 0, pierW, oH, depth, st)
  }

  // Entablature / attic spanning across the top
  const topH = hS - oH
  addBox(0, oH + topH * 0.5, 0, width, topH, depth, st)
  // Cornice & plinth relief
  addBox(0, hS - topH * 0.35, 0, width + 3.2, Math.max(2.2, topH * 0.14), depth + 3.2, tr, false)
  addBox(0, hS + 0.8, 0, width + 1.8, 1.8, depth + 1.8, tr)
  // Inner soffit recess band
  addBox(0, oH - 0.8, 0, openW + 0.4, 1.6, depth - 0.6, inn, false)

  // Warm ceremonial uplight band
  const glow = { color: 0xffd190, kind: 'light', glow: -1.1 }
  addBox(0, oH + topH * 0.2, 0, width + 0.4, 1.2, depth + 0.4, glow, false)

  return { near: done(near), far: done(far), colliders }
}

// Build a real suspension bridge spanning between two world tower coordinates.
export function buildSuspensionBridge({
  a, b, // [x, z] of tower A and tower B
  sideSpan = 260,
  towerH = 165,
  deckH = 64,
  deckW = 33,
  towerColor = 0x9aa4b2,
  cableColor = 0xc8c2bc,
  deckColor = 0x464857,
  cableGlowColor = 0xff9a6c
}) {
  const near = new Batch(), far = new Batch()
  const live = []
  const dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
  const ux = dx / span, uz = dz / span
  const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5
  const yaw = Math.atan2(ux, uz) // local +z along bridge axis from A to B
  const totalLen = span + 2 * sideSpan
  const yDeck = WATER + deckH, yTop = WATER + towerH
  const tSt = { color: towerColor, kind: 'iron' }
  const cSt = { color: cableColor, kind: 'iron' }
  const dSt = { color: deckColor, kind: 'asphalt' }
  const railSt = { color: 0x626878, kind: 'iron' }
  const lampSt = { color: 0xffc67a, kind: 'light', glow: -1.6 }
  const ledSt = { color: cableGlowColor, kind: 'light', glow: -1.4 }
  const redSt = { color: 0xff4a38, kind: 'light', glow: -2.2 }
  const pierSt = { color: 0x7d7470, kind: 'stone' }

  const cx = Math.cos(yaw), sx = Math.sin(yaw)
  const toW = (u, y, v) => [mx + u * cx + v * sx, y, mz - u * sx + v * cx]

  for (const batch of [near, far]) {
    batch.push(mx, 0, mz, yaw)
    // Continuous road deck + side curbs
    batch.box(0, yDeck, 0, deckW, 3.2, totalLen, dSt)
    batch.box(-deckW / 2 + 0.8, yDeck + 2.2, 0, 1.4, 1.4, totalLen, railSt)
    batch.box(deckW / 2 - 0.8, yDeck + 2.2, 0, 1.4, 1.4, totalLen, railSt)

    // Twin portal towers at v = ±span/2
    for (const sgn of [-1, 1]) {
      const v = sgn * (span * 0.5)
      for (const ls of [-1, 1]) {
        const u = ls * (deckW * 0.56)
        batch.box(u, (WATER + yDeck) * 0.5, v, 9.5, yDeck - WATER + 8, 12, pierSt)
        batch.box(u, (WATER + yTop) * 0.5, v, 6.2, towerH, 8.2, tSt)
        batch.sphere(u, yTop + 1.8, v, 1.4, 1.4, 1.4, redSt, 6, 4)
      }
      // 3 horizontal portal crossbeams
      for (const f of [0.34, 0.66, 0.94]) {
        batch.box(0, WATER + towerH * f, v, deckW * 1.18, 5.2, 6.2, tSt)
      }
    }

    // Main parabolic cables + vertical suspenders + LED evening accent
    const cableU = deckW * 0.54
    const segs = batch === near ? 36 : 16
    const sag = towerH - deckH - 6
    const cableY = v => {
      const av = Math.abs(v), half = span * 0.5
      if (av <= half) {
        const t = av / half
        return yDeck + 6 + sag * t * t
      }
      const t = Math.min(1, (av - half) / sideSpan)
      return yTop - (yTop - STREET - 4) * t
    }
    for (const ls of [-1, 1]) {
      const u = ls * cableU
      for (let i = 0; i < segs; i++) {
        const v0 = -totalLen * 0.5 + (totalLen * i) / segs
        const v1 = -totalLen * 0.5 + (totalLen * (i + 1)) / segs
        const y0 = cableY(v0), y1 = cableY(v1)
        batch.rod([u, y0, v0], [u, y1, v1], 0.85, batch === near ? cSt : ledSt, 5)
        if (batch === near && i > 0) {
          batch.rod([u, y0, v0], [u, yDeck + 1.5, v0], 0.18, cSt, 4)
          if (i % 2 === 0) batch.sphere(u, y0, v0, 0.55, 0.55, 0.55, ledSt, 4, 4)
        }
      }
    }

    // Deck lamps every 55 m
    if (batch === near) {
      for (let v = -totalLen * 0.5 + 30; v < totalLen * 0.5 - 30; v += 55) {
        batch.sphere(-deckW * 0.44, yDeck + 6.5, v, 0.55, 0.55, 0.55, lampSt, 4, 4)
        batch.sphere(deckW * 0.44, yDeck + 6.5, v, 0.55, 0.55, 0.55, lampSt, 4, 4)
      }
    }
    batch.pop()
  }

  // Always-live colliders for deck & both towers
  live.push([mx, yDeck, mz, deckW, 3.2, totalLen, yaw, 0])
  for (const sgn of [-1, 1]) {
    const v = sgn * (span * 0.5)
    for (const ls of [-1, 1]) {
      const [wx, wy, wz] = toW(ls * (deckW * 0.56), (WATER + yTop) * 0.5, v)
      live.push([wx, wy, wz, 7.5, towerH, 9.5, yaw, 0])
    }
    const [bx, by, bz] = toW(0, WATER + towerH * 0.94, v)
    live.push([bx, by, bz, deckW * 1.2, 6, 7, yaw, 0])
  }

  return { near: done(near), far: done(far), live }
}

// Helper to create a multi-tier windowed glass/stone skyscraper with optional perch.
export function buildTieredTower({
  cx, cz, yaw = 0,
  tiers, // [{ hx, hz, h0, h1, color, atlas, coat, roofColor, shape?, sides?, phase?, ox?, oz? }]
  spireH = 0,
  spireR = 1.4,
  crownGlow = 0xffd28e,
  perchAt = null, // real height to place compass perch plate (or null)
  perchX = 0, perchZ = 0, // local offset for spire & perch (defaults to tower center)
  startYaw = 0,
  seed = 41
}) {
  const W = new Layer(true)
  const near = new Batch(), far = new Batch(), face = new Batch()
  const colliders = []
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const toW = (u, v) => [cx + u * c + v * s, cz - u * s + v * c]
  const [px, pz] = toW(perchX, perchZ)
  const topReal = Math.max(...tiers.map(t => t.h1), spireH, perchAt || 0)
  const k = heightAt(topReal, cx, cz) / topReal
  const yOf = h => STREET + h * k

  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i]
    const [tx, tz] = toW(t.ox || 0, t.oz || 0)
    const y0 = t.h0 === 0 ? WATER : yOf(t.h0)
    const y1 = yOf(t.h1)
    const ring = t.shape === 'poly'
      ? polyRing(tx, tz, t.hx, t.sides || 6, (t.phase || 0) + yaw)
      : rotRect(tx, tz, t.hx, t.hz, yaw + (t.dyaw || 0))
    addWindowTier(W, ring, y0, y1, {
      color: t.color ?? 0x4f728c,
      kind: t.kind ?? 'zinc',
      atlas: t.atlas ?? WINDOWS.glass,
      pitch: t.pitch ?? 2.6,
      floor: t.floor ?? 3.8,
      xFill: t.xFill ?? 0.9,
      yFill: t.yFill ?? 0.8,
      coat: t.coat ?? [0.85, 1.08, 1.28, 0.14],
      seed: seed + i * 31,
      roofColor: t.roofColor ?? 0x52586a
    })
    // Vertical architectural corner fins & crown trim
    const finSt = { color: t.trimColor ?? 0x8d97a6, kind: 'iron' }
    const n = ring.length / 2
    for (let q = 0; q < n; q++) {
      near.rod([ring[2 * q], y0, ring[2 * q + 1]], [ring[2 * q], y1 + 0.6, ring[2 * q + 1]], 0.55, finSt, 4)
    }
    if (t.litBand) {
      const gSt = { color: crownGlow, kind: 'light', glow: -1.4 }
      for (let q = 0; q < n; q++) {
        const nq = (q + 1) % n
        near.rod([ring[2 * q], y1 - 0.8, ring[2 * q + 1]], [ring[2 * nq], y1 - 0.8, ring[2 * nq + 1]], 0.7, gSt, 4)
        far.rod([ring[2 * q], y1 - 0.8, ring[2 * q + 1]], [ring[2 * nq], y1 - 0.8, ring[2 * nq + 1]], 1.0, gSt, 4)
      }
    }
    // Far silhouette block
    const fSt = { color: t.color ?? 0x4f728c, kind: 'zinc', glow: t.litBand ? -0.35 : 0 }
    if (t.shape === 'poly') {
      far.rod([tx, y0, tz], [tx, y1, tz], t.hx, fSt, Math.min(8, t.sides || 6))
    } else {
      far.push(tx, 0, tz, yaw + (t.dyaw || 0))
      far.box(0, (y0 + y1) * 0.5, 0, t.hx * 2, y1 - y0, t.hz * 2, fSt)
      far.pop()
    }
    if (t.shape === 'poly') {
      colliders.push([tx, (y0 + y1) * 0.5, tz, t.hx * 1.9, y1 - y0, t.hx * 1.9, 0, t.hx * 0.92])
    } else {
      colliders.push([tx, (y0 + y1) * 0.5, tz, t.hx * 2, y1 - y0, t.hz * 2, yaw + (t.dyaw || 0), 0])
    }
  }

  const maxTierH = Math.max(...tiers.map(t => t.h1))
  if (spireH > maxTierH) {
    const y0 = yOf(maxTierH), y1 = yOf(spireH)
    const st = { color: 0xbac4d0, kind: 'iron' }
    const red = { color: 0xff4a38, kind: 'light', glow: -2.2 }
    for (const b of [near, far]) {
      b.rod([px, y0, pz], [px, perchAt ? y1 - 3.5 : y1, pz], spireR, st, 6, perchAt ? 0.9 : 0.2)
      if (!perchAt) b.sphere(px, y1 + 0.5, pz, 1.3, 1.3, 1.3, red, 6, 4)
    }
    colliders.push([px, (y0 + y1) * 0.5, pz, spireR * 2, y1 - y0, spireR * 2, 0, spireR])
  }

  let start = null
  if (perchAt != null) {
    const py = yOf(perchAt)
    addPerch(near, face, px, py, pz, colliders)
    start = { position: [px, py + 0.05, pz], yaw: startYaw }
  }

  return {
    walls: W.geometry(),
    near: done(near),
    far: done(far),
    plate: perchAt != null ? done(face) : null,
    colliders,
    start
  }
}
