// Hong Kong custom 3D hero landmarks (origin = Two IFC [114.1588, 22.2855]).
//   1. Two International Finance Centre (415 m tapered silver-glass tower + crown fins + start perch!)
//   2. International Commerce Centre / ICC (484 m across Victoria Harbour in West Kowloon!)
//   3. Bank of China Tower (367 m I.M. Pei stepped quadrant prisms + diagonal X-brace + twin antennas!)
//   4. Central Plaza (374 m triangular golden-glass tower + illuminated pyramid spire!)
import {
  makeProjector, yawToward, landmarkEntry, buildTieredTower,
  Batch, done, STREET, heightAt, WINDOWS
} from './common.js'

const proj = makeProjector(114.1588, 22.2855, 0)
const IFC2 = [0, 0]
const ICC = proj(114.1602, 22.3034)
const BOC = proj(114.1615, 22.2793)
const CENTRAL_PLAZA = proj(114.1737, 22.2799)

// Face south-southeast from Two IFC straight over Central toward Bank of China & Central Plaza!
const START_YAW = yawToward(0, 0, BOC[0], BOC[1])

export const landmarks = [
  landmarkEntry({
    id: 'two-ifc',
    name: 'Two International Finance Centre',
    at: IFC2,
    suppressRadius: 90,
    alwaysNear: true,
    build() {
      const res = buildTieredTower({
        cx: IFC2[0],
        cz: IFC2[1],
        yaw: 0.16,
        tiers: [
          { hx: 30, hz: 30, h0: 0, h1: 42, shape: 'poly', sides: 8, color: 0x7c9eb5, trimColor: 0xd0dce4, atlas: WINDOWS.glass },
          { hx: 26, hz: 26, h0: 42, h1: 210, shape: 'poly', sides: 8, color: 0x8cb0c7, trimColor: 0xdce4ea, coat: [0.92, 1.15, 1.35, 0.2], litBand: true },
          { hx: 22.5, hz: 22.5, h0: 210, h1: 340, shape: 'poly', sides: 8, color: 0x9ec0d4, coat: [0.95, 1.18, 1.38, 0.22], litBand: true },
          { hx: 18.5, hz: 18.5, h0: 340, h1: 398, shape: 'poly', sides: 8, color: 0xb2cfe0, litBand: true }
        ],
        spireH: 418,
        spireR: 1.9,
        crownGlow: 0xffe8b8,
        perchAt: 418,
        startYaw: START_YAW,
        seed: 503
      })
      // Iconic projecting silver crown ribs ("pencil crown") rising to 415 m
      const near = new Batch()
      const k = heightAt(418, 0, 0) / 418
      const y0 = STREET + 382 * k, y1 = STREET + 415 * k
      const fin = { color: 0xe6edf2, kind: 'iron', glow: -0.45 }
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + 0.16
        const rx = Math.cos(a) * 18.5, rz = Math.sin(a) * 18.5
        near.rod([rx, y0, rz], [rx * 0.92, y1, rz * 0.92], 1.3, fin, 4, 0.45)
      }
      res.extra = [{ geometry: done(near), material: 'trim' }]
      return res
    }
  }),
  landmarkEntry({
    id: 'icc-hongkong',
    name: 'International Commerce Centre',
    at: ICC,
    suppressRadius: 54,
    alwaysNear: true,
    build() {
      return buildTieredTower({
        cx: ICC[0],
        cz: ICC[1],
        yaw: 0.12,
        tiers: [
          { hx: 36, hz: 36, h0: 0, h1: 88, color: 0x4c6e8a, trimColor: 0x8ea6ba, atlas: WINDOWS.glass, coat: [0.85, 1.08, 1.32, 0.2] },
          { hx: 31, hz: 31, h0: 88, h1: 280, color: 0x587d99, coat: [0.88, 1.1, 1.34, 0.2], litBand: true },
          { hx: 27, hz: 27, h0: 280, h1: 430, color: 0x678da8, coat: [0.92, 1.14, 1.36, 0.22], litBand: true },
          { hx: 24, hz: 24, h0: 430, h1: 484, color: 0x7ca2bc, litBand: true }
        ],
        crownGlow: 0x90d8ff,
        seed: 509
      })
    }
  }),
  landmarkEntry({
    id: 'bank-of-china',
    name: 'Bank of China Tower',
    at: BOC,
    suppressRadius: 46,
    alwaysNear: true,
    build() {
      // I.M. Pei's 4 bamboo-inspired rising quadrant shafts + bold white diagonal exo-bracing
      const q = 13.5
      const res = buildTieredTower({
        cx: BOC[0],
        cz: BOC[1],
        yaw: 0.22,
        tiers: [
          { hx: q, hz: q, ox: -q, oz: -q, h0: 0, h1: 118, color: 0x5d8299, trimColor: 0xe6eef4, coat: [0.9, 1.15, 1.38, 0.24], litBand: true },
          { hx: q, hz: q, ox: q, oz: -q, h0: 0, h1: 185, color: 0x6990a8, trimColor: 0xe6eef4, coat: [0.92, 1.18, 1.4, 0.24], litBand: true },
          { hx: q, hz: q, ox: -q, oz: q, h0: 0, h1: 248, color: 0x769eb5, trimColor: 0xeef4f8, coat: [0.95, 1.2, 1.42, 0.25], litBand: true },
          { hx: q, hz: q, ox: q, oz: q, h0: 0, h1: 315, color: 0x86aec4, trimColor: 0xf4f8fc, coat: [0.96, 1.22, 1.44, 0.26], litBand: true }
        ],
        crownGlow: 0xe6f4ff,
        seed: 521
      })
      // Iconic white glowing diagonal X-braces + twin white spires rising to 367 m
      const near = new Batch(), far = new Batch()
      const k = heightAt(367, BOC[0], BOC[1]) / 367
      const brace = { color: 0xf4f8fc, kind: 'light', glow: -1.1 }
      const white = { color: 0xf2f6fa, kind: 'iron', glow: -0.3 }
      const red = { color: 0xff4632, kind: 'light', glow: -2.2 }
      const [cx, cz] = BOC
      const w = q * 2 + 0.5
      for (const b of [near, far]) {
        b.push(cx, 0, cz, 0.22)
        for (const h0 of [0, 60, 120, 180]) {
          const y0 = STREET + h0 * k, y1 = STREET + (h0 + 60) * k
          b.rod([-w, y0, -w], [w, y1, -w], 0.85, brace, 4)
          b.rod([w, y0, -w], [-w, y1, -w], 0.85, brace, 4)
          b.rod([-w, y0, w], [w, y1, w], 0.85, brace, 4)
          b.rod([w, y0, w], [-w, y1, w], 0.85, brace, 4)
        }
        // Twin antenna masts atop the highest quadrant
        const yTop = STREET + 315 * k, yTip = STREET + 367 * k
        for (const [ox, oz] of [[q - 4, q - 4], [q + 5, q + 5]]) {
          b.rod([ox, yTop, oz], [ox, yTip, oz], 1.15, white, 5, 0.2)
          b.sphere(ox, yTip + 0.5, oz, 1.0, 1.0, 1.0, red, 5, 4)
        }
        b.pop()
      }
      res.extra = [{ geometry: done(near), material: 'trim' }]
      return res
    }
  }),
  landmarkEntry({
    id: 'central-plaza',
    name: 'Central Plaza',
    at: CENTRAL_PLAZA,
    suppressRadius: 46,
    build() {
      return buildTieredTower({
        cx: CENTRAL_PLAZA[0],
        cz: CENTRAL_PLAZA[1],
        yaw: 0.3,
        tiers: [
          { hx: 30, hz: 30, h0: 0, h1: 280, shape: 'poly', sides: 3, color: 0xb8a27c, trimColor: 0xe6d4a8, coat: [1.1, 1.05, 0.86, 0.2], litBand: true },
          { hx: 22, hz: 22, h0: 280, h1: 312, shape: 'poly', sides: 3, color: 0xd4be92, litBand: true },
          { hx: 11, hz: 11, h0: 312, h1: 344, shape: 'poly', sides: 3, color: 0xe8d6ad, litBand: true }
        ],
        spireH: 374,
        spireR: 1.4,
        crownGlow: 0xffe49e,
        seed: 541
      })
    }
  })
]
