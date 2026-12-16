// Frankfurt custom 3D hero landmarks (origin = Commerzbank Tower [8.6743, 50.1110]).
//   1. Commerzbank Tower (259 m roof / 300 m antenna, Norman Foster triangular tower + sky-garden notches + start perch!)
//   2. Messeturm (257 m Helmut Jahn granite tower + illuminated glass pyramid crown!)
//   3. Main Tower (200 m blue glass cylinder + spire!)
//   4. European Central Bank (185 m Coop Himmelb(l)au twin twisted glass towers!)
import {
  makeProjector, yawToward, landmarkEntry, buildTieredTower,
  Batch, done, STREET, heightAt, WINDOWS
} from './common.js'

const proj = makeProjector(8.6743, 50.1110, 0)
const COMMERZ = [0, 0]
const MESSE = proj(8.6527, 50.1125)
const MAIN = proj(8.6721, 50.1125)
const ECB = proj(8.7024, 50.1095)
const BANK_WEST = proj(8.6624, 50.1115)

const START_YAW = yawToward(0, 0, BANK_WEST[0], BANK_WEST[1])

export const landmarks = [
  landmarkEntry({
    id: 'commerzbank-tower',
    name: 'Commerzbank Tower',
    at: COMMERZ,
    suppressRadius: 46,
    alwaysNear: true,
    build() {
      return buildTieredTower({
        cx: COMMERZ[0],
        cz: COMMERZ[1],
        yaw: 0.45,
        tiers: [
          { hx: 34, hz: 34, h0: 0, h1: 92, shape: 'poly', sides: 3, color: 0x9aa8b4, trimColor: 0xe6ecf0, atlas: WINDOWS.glass, coat: [0.94, 1.1, 1.24, 0.16], litBand: true },
          { hx: 30, hz: 30, h0: 92, h1: 168, shape: 'poly', sides: 3, color: 0xa6b4c0, trimColor: 0xeef2f5, coat: [0.95, 1.12, 1.26, 0.16], litBand: true },
          { hx: 26, hz: 26, h0: 168, h1: 230, shape: 'poly', sides: 3, color: 0xb2c0cb, litBand: true },
          { hx: 19, hz: 19, h0: 230, h1: 259, shape: 'poly', sides: 3, color: 0xc2ced8, litBand: true }
        ],
        spireH: 298,
        spireR: 2.0,
        crownGlow: 0xffe066, // Commerzbank's signature yellow-gold night crown!
        perchAt: 298,
        startYaw: START_YAW,
        seed: 701
      })
    }
  }),
  landmarkEntry({
    id: 'messeturm-frankfurt',
    name: 'Messeturm',
    at: MESSE,
    suppressRadius: 40,
    alwaysNear: true,
    build() {
      const res = buildTieredTower({
        cx: MESSE[0],
        cz: MESSE[1],
        yaw: 0.15,
        tiers: [
          { hx: 22, hz: 22, h0: 0, h1: 192, color: 0xb88c7e, trimColor: 0xd4afa0, atlas: WINDOWS.deco, coat: [1.05, 0.94, 0.88, 0.14], litBand: true },
          { hx: 18, hz: 18, h0: 192, h1: 215, shape: 'poly', sides: 10, color: 0xc49c8e, litBand: true }
        ],
        crownGlow: 0xffe2a8,
        seed: 709
      })
      // Iconic 36 m stainless/glass pyramid crown rising to 257 m
      const near = new Batch(), far = new Batch()
      const [cx, cz] = MESSE
      const k = heightAt(257, cx, cz) / 257
      const y0 = STREET + 215 * k, y1 = STREET + 257 * k
      const pyr = { color: 0xffe0a8, kind: 'light', glow: -1.1 }
      for (const b of [near, far]) {
        b.push(cx, 0, cz, 0.15 + Math.PI / 4)
        b.rod([0, y0, 0], [0, y1, 0], 22, pyr, 4, 0.5)
        b.pop()
      }
      res.extra = [{ geometry: done(near), material: 'trim' }]
      return res
    }
  }),
  landmarkEntry({
    id: 'main-tower-frankfurt',
    name: 'Main Tower',
    at: MAIN,
    suppressRadius: 36,
    build() {
      return buildTieredTower({
        cx: MAIN[0],
        cz: MAIN[1],
        yaw: 0.1,
        tiers: [
          { hx: 18, hz: 18, ox: 0, oz: -8, h0: 0, h1: 168, color: 0x4b7496, atlas: WINDOWS.glass, coat: [0.85, 1.12, 1.38, 0.22] },
          { hx: 16, hz: 16, ox: 2, oz: 10, h0: 0, h1: 200, shape: 'poly', sides: 12, color: 0x5685ab, coat: [0.88, 1.15, 1.4, 0.24], litBand: true }
        ],
        spireH: 240,
        spireR: 1.4,
        perchX: 2,
        perchZ: 10,
        crownGlow: 0x8ce0ff,
        seed: 719
      })
    }
  }),
  landmarkEntry({
    id: 'ecb-frankfurt',
    name: 'European Central Bank',
    at: ECB,
    suppressRadius: 56,
    alwaysNear: true,
    build() {
      return buildTieredTower({
        cx: ECB[0],
        cz: ECB[1],
        yaw: 0.28,
        tiers: [
          { hx: 26, hz: 12, ox: -4, oz: -10, h0: 0, h1: 185, dyaw: 0.08, color: 0x6286a3, trimColor: 0xcbd6de, atlas: WINDOWS.glass, litBand: true },
          { hx: 24, hz: 12, ox: 4, oz: 10, h0: 0, h1: 165, dyaw: -0.08, color: 0x527591, trimColor: 0xcbd6de, atlas: WINDOWS.glass, litBand: true },
          { hx: 18, hz: 8, ox: 0, oz: 0, h0: 10, h1: 155, color: 0x3b4c5e, atlas: WINDOWS.glass }
        ],
        spireH: 201,
        spireR: 1.1,
        perchX: -4,
        perchZ: -10,
        crownGlow: 0x9ad4ff,
        seed: 727
      })
    }
  })
]
