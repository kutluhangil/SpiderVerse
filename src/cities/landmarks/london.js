// London custom 3D hero landmarks (origin = 22 Bishopsgate [-0.0825, 51.5145]).
//   1. 22 Bishopsgate (278 m faceted glass tower in City of London + start perch!)
//   2. The Shard (310 m iconic tapered glass pyramid across the Thames!)
//   3. 30 St Mary Axe / The Gherkin (180 m curved glass diagrid egg!)
//   4. Tower Bridge (twin 65 m Victorian Gothic towers + twin high walkways + sky-blue suspension!)
//   5. One Canada Square (235 m stainless-steel obelisk + illuminated pyramid at Canary Wharf!)
//   6. The Leadenhall Building / Cheesegrater (225 m slanted steel-and-glass wedge!)
import {
  makeProjector, yawToward, landmarkEntry, buildTieredTower,
  Batch, done, STREET, WATER, heightAt, WINDOWS
} from './common.js'

const proj = makeProjector(-0.0825, 51.5145, 0)
const BISHOPSGATE = [0, 0]
const SHARD = proj(-0.0865, 51.5045)
const GHERKIN = proj(-0.0803, 51.5145)
const LEADENHALL = proj(-0.0820, 51.5138)
const TOWER_BRIDGE_N = proj(-0.0751, 51.5060)
const TOWER_BRIDGE_S = proj(-0.0757, 51.5050)
const TOWER_BRIDGE_MID = [(TOWER_BRIDGE_N[0] + TOWER_BRIDGE_S[0]) * 0.5, (TOWER_BRIDGE_N[1] + TOWER_BRIDGE_S[1]) * 0.5]
const CANADA_SQ = proj(-0.0195, 51.5050)

const START_YAW = yawToward(0, 0, SHARD[0], SHARD[1])

export const landmarks = [
  landmarkEntry({
    id: '22-bishopsgate',
    name: '22 Bishopsgate',
    at: BISHOPSGATE,
    suppressRadius: 42,
    alwaysNear: true,
    build() {
      return buildTieredTower({
        cx: BISHOPSGATE[0],
        cz: BISHOPSGATE[1],
        yaw: 0.24,
        tiers: [
          { hx: 26, hz: 22, h0: 0, h1: 110, color: 0x6788a1, trimColor: 0xbac6d0, atlas: WINDOWS.glass, coat: [0.9, 1.12, 1.32, 0.2] },
          { hx: 23, hz: 20, ox: 1, h0: 110, h1: 215, color: 0x7696ae, coat: [0.92, 1.14, 1.34, 0.2], litBand: true },
          { hx: 19, hz: 16, ox: 2, h0: 215, h1: 278, color: 0x86a5bc, litBand: true }
        ],
        spireH: 292,
        spireR: 1.7,
        crownGlow: 0xffe4b5,
        perchAt: 292,
        startYaw: START_YAW,
        seed: 601
      })
    }
  }),
  landmarkEntry({
    id: 'the-shard',
    name: 'The Shard',
    at: SHARD,
    suppressRadius: 54,
    alwaysNear: true,
    build() {
      // Renzo Piano's 310 m 8-faceted tapering glass spire splitting at the open crown
      const near = new Batch(), far = new Batch()
      const colliders = []
      const [cx, cz] = SHARD
      const hS = heightAt(310, cx, cz)
      const segs = 14
      const glass = { color: 0x90b2c9, kind: 'glass', glow: -0.25 }
      const glassHi = { color: 0xb2cfe0, kind: 'glass', glow: -0.45 }
      const fin = { color: 0xdce6ee, kind: 'iron', glow: -0.3 }
      const glow = { color: 0xe6f4ff, kind: 'light', glow: -1.4 }
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs, t1 = (i + 1) / segs
        const y0 = STREET + t0 * hS * 0.94, y1 = STREET + t1 * hS * 0.94
        const r0 = 32 * (1 - 0.88 * Math.pow(t0, 1.05))
        const r1 = 32 * (1 - 0.88 * Math.pow(t1, 1.05))
        const st = t0 > 0.65 ? glassHi : glass
        near.rod([cx, y0, cz], [cx, y1, cz], r0, st, 8, r1)
        far.rod([cx, y0, cz], [cx, y1, cz], r0, st, 6, r1)
        colliders.push([cx, (y0 + y1) * 0.5, cz, r0 * 1.9, y1 - y0, r0 * 1.9, 0, Math.max(r0, r1)])
      }
      // 8 dramatic jagged glass shard tips peeking skyward above the crown
      const yCrown = STREET + hS * 0.84
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        const tipH = hS * (0.94 + ((i * 3) % 5) * 0.016)
        const rx = Math.cos(a) * 5.2, rz = Math.sin(a) * 5.2
        near.rod([cx + rx, yCrown, cz + rz], [cx + rx * 0.25, STREET + tipH, cz + rz * 0.25], 1.1, fin, 4, 0.15)
        far.rod([cx + rx, yCrown, cz + rz], [cx + rx * 0.25, STREET + tipH, cz + rz * 0.25], 1.3, fin, 4, 0.15)
      }
      near.sphere(cx, STREET + hS * 0.94, cz, 3.2, 4.5, 3.2, glow, 6, 4)
      return { near: done(near), far: done(far), colliders }
    }
  }),
  landmarkEntry({
    id: 'the-gherkin',
    name: '30 St Mary Axe (The Gherkin)',
    at: GHERKIN,
    suppressRadius: 34,
    alwaysNear: true,
    build() {
      const near = new Batch(), far = new Batch()
      const colliders = []
      const [cx, cz] = GHERKIN
      const hS = heightAt(180, cx, cz)
      const segs = 16
      const dark = { color: 0x2c4252, kind: 'glass' }
      const light = { color: 0x7398b0, kind: 'glass' }
      const cap = { color: 0xd8eaf5, kind: 'light', glow: -1.1 }
      const rad = t => t < 0.42
        ? 23.5 + 4.8 * Math.sin((t / 0.42) * Math.PI * 0.5)
        : 28.3 * Math.cos(((t - 0.42) / 0.58) * Math.PI * 0.48)
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs, t1 = (i + 1) / segs
        const y0 = STREET + t0 * hS, y1 = STREET + t1 * hS
        const r0 = rad(t0), r1 = Math.max(0.8, rad(t1))
        near.rod([cx, y0, cz], [cx, y1, cz], r0, i % 2 === 0 ? dark : light, 14, r1)
        far.rod([cx, y0, cz], [cx, y1, cz], r0, i % 2 === 0 ? dark : light, 8, r1)
        colliders.push([cx, (y0 + y1) * 0.5, cz, r0 * 2, y1 - y0, r0 * 2, 0, Math.max(r0, r1)])
      }
      near.sphere(cx, STREET + hS - 2, cz, 4.5, 4.5, 4.5, cap, 8, 6)
      return { near: done(near), far: done(far), colliders }
    }
  }),
  landmarkEntry({
    id: 'tower-bridge',
    name: 'Tower Bridge',
    at: TOWER_BRIDGE_MID,
    suppressRadius: 0,
    alwaysNear: true,
    build() {
      const near = new Batch(), far = new Batch()
      const live = []
      const [mx, mz] = TOWER_BRIDGE_MID
      const dx = TOWER_BRIDGE_S[0] - TOWER_BRIDGE_N[0], dz = TOWER_BRIDGE_S[1] - TOWER_BRIDGE_N[1]
      const span = Math.max(76, Math.hypot(dx, dz))
      const yaw = Math.atan2(dx / span, dz / span)
      const sideSpan = 88
      const stone = { color: 0xdcccb2, kind: 'stone' }
      const roof = { color: 0x3b4859, kind: 'iron' }
      const blue = { color: 0x4ea3d8, kind: 'paint', glow: -0.2 }
      const white = { color: 0xf0ede6, kind: 'paint', glow: -0.25 }
      const deck = { color: 0x474a57, kind: 'asphalt' }
      const lamp = { color: 0xffd28a, kind: 'light', glow: -1.4 }
      const yDeck = WATER + 11, yWalk = WATER + 44, yRoof = WATER + 65

      for (const b of [near, far]) {
        b.push(mx, 0, mz, yaw)
        // Main road deck + blue/white side trusses
        b.box(0, yDeck, 0, 18, 2.6, span + sideSpan * 2, deck)
        b.box(-8.8, yDeck + 1.8, 0, 1.0, 2.0, span + sideSpan * 2, blue)
        b.box(8.8, yDeck + 1.8, 0, 1.0, 2.0, span + sideSpan * 2, blue)
        // Twin Victorian Gothic limestone towers with 4 corner turrets & pitched slate spires
        for (const sgn of [-1, 1]) {
          const v = sgn * (span * 0.5)
          b.box(0, WATER + 5, v, 24, 14, 18, stone)
          b.box(-6.8, WATER + 34, v, 7.5, 48, 12, stone)
          b.box(6.8, WATER + 34, v, 7.5, 48, 12, stone)
          b.box(0, WATER + 40, v, 20, 34, 12, stone)
          b.box(0, yRoof - 4, v, 21, 9, 13, roof)
          b.box(0, yRoof + 2, v, 14, 5, 7, roof)
          // 4 pointed corner turrets
          for (const sx of [-9.5, 9.5]) for (const sz of [-5.5, 5.5]) {
            b.rod([sx, WATER + 12, v + sz], [sx, yRoof - 2, v + sz], 1.9, stone, 6)
            b.rod([sx, yRoof - 2, v + sz], [sx, yRoof + 11, v + sz], 2.2, roof, 6, 0.25)
          }
          // Glowing blue-white suspension chains sweeping to riverbank abutments
          for (const sx of [-9, 9]) {
            const vA = v + sgn * 6, vB = v + sgn * sideSpan
            for (let i = 0; i < 10; i++) {
              const t0 = i / 10, t1 = (i + 1) / 10
              const p0 = [sx, yWalk + (1 - t0) * (1 - t0) * 14 - t0 * 28, vA + (vB - vA) * t0]
              const p1 = [sx, yWalk + (1 - t1) * (1 - t1) * 14 - t1 * 28, vA + (vB - vA) * t1]
              b.rod(p0, p1, 0.85, i % 2 === 0 ? blue : white, 4)
              if (b === near && i % 2 === 0) b.rod(p0, [sx, yDeck + 1.5, p0[2]], 0.22, white, 4)
            }
          }
        }
        // Twin iconic high-level horizontal pedestrian walkways at 44 m (painted sky-blue & white!)
        for (const sx of [-5.8, 5.8]) {
          b.box(sx, yWalk, 0, 3.8, 4.2, span, blue)
          b.box(sx, yWalk, 0, 4.1, 1.4, span, lamp)
        }
        b.pop()
      }
      live.push([mx, yDeck, mz, 18, 2.6, span + sideSpan * 2, yaw, 0])
      live.push([mx, yWalk, mz, 15, 4.2, span, yaw, 0])
      for (const sgn of [-1, 1]) {
        const c = Math.cos(yaw), s = Math.sin(yaw), v = sgn * span * 0.5
        live.push([mx + v * s, WATER + 36, mz + v * c, 21, 66, 13, yaw, 0])
      }
      return { near: done(near), far: done(far), live }
    }
  }),
  landmarkEntry({
    id: 'one-canada-square',
    name: 'One Canada Square',
    at: CANADA_SQ,
    suppressRadius: 42,
    alwaysNear: true,
    build() {
      const res = buildTieredTower({
        cx: CANADA_SQ[0],
        cz: CANADA_SQ[1],
        yaw: 0.08,
        tiers: [
          { hx: 26, hz: 26, h0: 0, h1: 202, color: 0xbcc4cc, trimColor: 0xe2e6ea, atlas: WINDOWS.office, coat: [0.96, 1.04, 1.12, 0.14], litBand: true }
        ],
        seed: 617
      })
      // Iconic stainless-steel pyramid roof (202 -> 235 m) + flashing aircraft beacon
      const near = new Batch(), far = new Batch()
      const [cx, cz] = CANADA_SQ
      const k = heightAt(235, cx, cz) / 235
      const y0 = STREET + 202 * k, y1 = STREET + 235 * k
      const steel = { color: 0xd8dfe6, kind: 'iron', glow: -0.35 }
      const red = { color: 0xff4632, kind: 'light', glow: -2.4 }
      for (const b of [near, far]) {
        b.push(cx, 0, cz, 0.08 + Math.PI / 4)
        b.rod([0, y0, 0], [0, y1, 0], 36, steel, 4, 0.4)
        b.sphere(0, y1 + 1.2, 0, 1.8, 1.8, 1.8, red, 6, 4)
        b.pop()
      }
      res.extra = [{ geometry: done(near), material: 'trim' }]
      return res
    }
  }),
  landmarkEntry({
    id: 'leadenhall-building',
    name: 'The Leadenhall Building',
    at: LEADENHALL,
    suppressRadius: 34,
    build() {
      // Slanted "Cheesegrater" wedge tapering sharply inward on its north face (225 m)
      const near = new Batch(), far = new Batch()
      const colliders = []
      const [cx, cz] = LEADENHALL
      const hS = heightAt(225, cx, cz)
      const segs = 12
      const glass = { color: 0x5c7f99, kind: 'glass' }
      const steel = { color: 0xd0d6dc, kind: 'iron' }
      for (let i = 0; i < segs; i++) {
        const t = i / segs, y = STREET + (t + 0.5 / segs) * hS, dh = hS / segs
        const depth = 40 * (1 - 0.72 * t)
        const ox = -(40 - depth) * 0.5
        for (const b of [near, far]) {
          b.box(cx + ox, y, cz, depth, dh, 38, i % 3 === 0 ? steel : glass)
        }
        colliders.push([cx + ox, y, cz, depth, dh, 38, 0, 0])
      }
      return { near: done(near), far: done(far), colliders }
    }
  })
]
