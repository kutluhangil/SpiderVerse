// Dubai custom 3D hero landmarks (origin = Burj Khalifa [55.2744, 25.1972]).
//   1. Burj Khalifa (828 m iconic Y-shaped 3-wing spiraling setbacks + spire + start perch!)
//   2. Emirates Towers (twin 355 m / 309 m silver triangular towers with angled tops!)
//   3. Museum of the Future (77 m gleaming hollow silver torus ring!)
import {
  makeProjector, yawToward, landmarkEntry, buildTieredTower, addPerch,
  Batch, Layer, done, STREET, WATER, heightAt, WINDOWS
} from './common.js'

const proj = makeProjector(55.2744, 25.1972, 0)
const BURJ = [0, 0]
const EMIRATES_1 = proj(55.2830, 25.2176)
const EMIRATES_2 = proj(55.2842, 25.2179)
const MUSEUM = proj(55.2819, 25.2192)
const DOWNTOWN = proj(55.2788, 25.2060)

const START_YAW = yawToward(0, 0, DOWNTOWN[0], DOWNTOWN[1])

export const landmarks = [
  landmarkEntry({
    id: 'burj-khalifa',
    name: 'Burj Khalifa',
    at: BURJ,
    suppressRadius: 112,
    alwaysNear: true,
    build() {
      // Real 828 m Y-shaped 3-wing spiraling setback tower (27 staggered tiers).
      // Central hexagonal core tapers from r=16 m to r=3.5 m at 585 m; 3 wings at 120°
      // spiral inward clockwise so the silhouette is unmistakably Burj Khalifa from any angle.
      const tiers = [
        // Central hexagonal structural core
        { hx: 17, hz: 17, h0: 0, h1: 240, shape: 'poly', sides: 6, color: 0x8eaec4, coat: [0.95, 1.15, 1.35, 0.2], litBand: true },
        { hx: 13.5, hz: 13.5, h0: 240, h1: 420, shape: 'poly', sides: 6, color: 0x9ab8cc, coat: [0.98, 1.16, 1.36, 0.22], litBand: true },
        { hx: 9.8, hz: 9.8, h0: 420, h1: 585, shape: 'poly', sides: 6, color: 0xa8c4d6, litBand: true },
        { hx: 6.2, hz: 6.2, h0: 585, h1: 680, shape: 'poly', sides: 6, color: 0xb8d0de, litBand: true }
      ]
      // 3 wings (120° apart), each stepping back radially at staggered heights
      const wingSteps = [
        // [heightM, radialOffsetM, radialHalfLenM, widthHalfM]
        [45, 58, 22, 13], [88, 48, 20, 12], [135, 40, 18, 11],
        [185, 33, 16, 10], [238, 27, 14, 9], [295, 22, 13, 8],
        [355, 18, 11, 7], [420, 14, 10, 6.2], [490, 10.5, 8.5, 5.2],
        [560, 7.5, 7, 4.4]
      ]
      for (let w = 0; w < 3; w++) {
        const ang = (w * Math.PI * 2) / 3 + 0.32
        const ca = Math.cos(ang), sa = Math.sin(ang)
        const stagger = w * 18 // spiral setback offset across the 3 wings
        for (let i = 0; i < wingSteps.length; i++) {
          const [baseH, rad, rLen, wHalf] = wingSteps[i]
          const h1 = baseH + stagger
          tiers.push({
            hx: rLen,
            hz: wHalf,
            ox: ca * rad,
            oz: sa * rad,
            dyaw: -ang,
            h0: 0,
            h1,
            color: i > 6 ? 0xb4ccdb : i > 3 ? 0x98b5c9 : 0x82a3ba,
            trimColor: 0xd0dce4,
            atlas: WINDOWS.glass,
            coat: [0.95, 1.16, 1.38, 0.22],
            litBand: i % 2 === 1
          })
        }
      }
      return buildTieredTower({
        cx: BURJ[0],
        cz: BURJ[1],
        yaw: 0,
        tiers,
        spireH: 828,
        spireR: 3.4,
        crownGlow: 0xffe8c2,
        perchAt: 828,
        startYaw: START_YAW,
        seed: 401
      })
    }
  }),
  landmarkEntry({
    id: 'emirates-tower-1',
    name: 'Emirates Tower One',
    at: EMIRATES_1,
    suppressRadius: 42,
    build() {
      return buildTieredTower({
        cx: EMIRATES_1[0],
        cz: EMIRATES_1[1],
        yaw: 0.42,
        tiers: [
          { hx: 24, hz: 24, h0: 0, h1: 270, shape: 'poly', sides: 3, color: 0xbac4cc, trimColor: 0xe2e6ea, coat: [0.96, 1.08, 1.2, 0.16], litBand: true },
          { hx: 16, hz: 16, ox: 4, h0: 270, h1: 311, shape: 'poly', sides: 3, color: 0xd0d8de, litBand: true }
        ],
        spireH: 355,
        spireR: 1.5,
        perchX: 4,
        seed: 409
      })
    }
  }),
  landmarkEntry({
    id: 'emirates-tower-2',
    name: 'Emirates Tower Two',
    at: EMIRATES_2,
    suppressRadius: 38,
    build() {
      return buildTieredTower({
        cx: EMIRATES_2[0],
        cz: EMIRATES_2[1],
        yaw: 0.42 + Math.PI,
        tiers: [
          { hx: 22, hz: 22, h0: 0, h1: 230, shape: 'poly', sides: 3, color: 0xb0bcc6, trimColor: 0xdce2e6, coat: [0.95, 1.08, 1.2, 0.16], litBand: true },
          { hx: 14, hz: 14, ox: 3, h0: 230, h1: 268, shape: 'poly', sides: 3, color: 0xc8d2da, litBand: true }
        ],
        spireH: 309,
        spireR: 1.35,
        perchX: 3,
        seed: 413
      })
    }
  }),
  landmarkEntry({
    id: 'museum-of-the-future',
    name: 'Museum of the Future',
    at: MUSEUM,
    suppressRadius: 56,
    build() {
      // Sculptural gleaming stainless-steel hollow torus standing on a green landscaped mound
      const near = new Batch(), far = new Batch()
      const colliders = []
      const [cx, cz] = MUSEUM
      const yaw = 0.58
      const mound = { color: 0x4f6d46, kind: 'leaf' }
      const steel = { color: 0xd8dfe6, kind: 'zinc', glow: -0.2 }
      const glow = { color: 0xfff0cc, kind: 'light', glow: -1.1 }
      const R = 30, r = 10.5, cy = STREET + 14 + R, segs = 28
      for (const b of [near, far]) {
        b.push(cx, 0, cz, yaw)
        b.sphere(0, STREET + 3, 0, 54, 15, 36, mound, 14, 6)
        const n = b === near ? segs : 14
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2
          const p0 = [Math.cos(a0) * R * 1.15, cy + Math.sin(a0) * R, 0]
          const p1 = [Math.cos(a1) * R * 1.15, cy + Math.sin(a1) * R, 0]
          b.rod(p0, p1, r, i % 4 === 0 && b === near ? glow : steel, 8)
        }
        b.pop()
      }
      colliders.push([cx, STREET + 42, cz, 80, 74, 24, yaw, 0])
      return { near: done(near), far: done(far), colliders }
    }
  })
]
