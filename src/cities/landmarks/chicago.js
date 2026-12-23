// Chicago custom 3D hero landmarks (origin = Willis Tower [-87.6359, 41.8789]).
//   1. Willis Tower (442 m iconic 3x3 bundled 9-tube setbacks + twin 527 m white antennas + start perch!)
//   2. 875 North Michigan / John Hancock Center (344 m tapered black X-braced + twin 457 m white antennas!)
//   3. Trump International Hotel & Tower (423 m silver-blue glass setbacks + spire!)
import {
  makeProjector, yawToward, landmarkEntry, buildTieredTower, addPerch,
  Batch, done, STREET, WATER, heightAt, WINDOWS
} from './common.js'

const proj = makeProjector(-87.6359, 41.8789, 0)
const WILLIS = [0, 0]
const TRUMP = proj(-87.6264, 41.8889)
const HANCOCK = proj(-87.6229, 41.8988)
const LOOP = proj(-87.6295, 41.8825)

const START_YAW = yawToward(0, 0, LOOP[0], LOOP[1])

export const landmarks = [
  landmarkEntry({
    id: 'willis-tower',
    name: 'Willis Tower',
    at: WILLIS,
    suppressRadius: 56,
    alwaysNear: true,
    build() {
      // Exact 3x3 bundled tube layout (each tube 22.8 m square -> total 68.4 x 68.4 m).
      // Real heights: 2 tubes at 50F (205 m), 2 at 66F (265 m), 3 at 90F (360 m), 2 at 108F (442 m).
      const step = 22.8
      const hGrid = [
        [205, 360, 265],
        [360, 442, 442],
        [265, 360, 205]
      ]
      const tiers = []
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        tiers.push({
          hx: step * 0.5,
          hz: step * 0.5,
          ox: (r - 1) * step,
          oz: (c - 1) * step,
          h0: 0,
          h1: hGrid[r][c],
          color: 0x1e222a,
          kind: 'iron',
          trimColor: 0x353b46,
          atlas: WINDOWS.office,
          coat: [0.68, 0.76, 0.88, 0.14],
          roofColor: 0x262a33,
          litBand: hGrid[r][c] >= 360
        })
      }
      const res = buildTieredTower({
        cx: WILLIS[0],
        cz: WILLIS[1],
        yaw: 0,
        tiers,
        spireH: 470,
        spireR: 1.5,
        perchAt: 470,
        perchX: 0,
        perchZ: 0,
        crownGlow: 0xfff0cc,
        startYaw: START_YAW,
        seed: 311
      })
      // Add Willis Tower's unmistakable twin white broadcast antennas (442 m -> 527 m)
      const near = new Batch(), far = new Batch()
      const k = heightAt(527, 0, 0) / 527
      const yBase = STREET + 442 * k, yTop = STREET + 527 * k
      const white = { color: 0xf2f0ec, kind: 'iron', glow: -0.25 }
      const glow = { color: 0xfff2d2, kind: 'light', glow: -0.7 }
      const red = { color: 0xff4632, kind: 'light', glow: -2.2 }
      for (const ox of [-6, 6]) {
        const oz = step // east-center 442 m tube
        for (const b of [near, far]) {
          b.rod([ox, yBase, oz], [ox, yTop, oz], 1.5, white, 6, 0.25)
          b.rod([ox, yBase + 18, oz], [ox, yBase + 46, oz], 1.65, glow, 6, 1.0)
          b.sphere(ox, yTop + 0.6, oz, 1.2, 1.2, 1.2, red, 6, 4)
        }
        res.colliders.push([ox, (yBase + yTop) * 0.5, oz, 2.8, yTop - yBase, 2.8, 0, 1.4])
      }
      res.extra = [{ geometry: done(near), material: 'trim' }]
      return res
    }
  }),
  landmarkEntry({
    id: 'hancock-center',
    name: '875 North Michigan Avenue',
    at: HANCOCK,
    suppressRadius: 52,
    alwaysNear: true,
    build() {
      const near = new Batch(), far = new Batch()
      const colliders = []
      const hS = heightAt(344, HANCOCK[0], HANCOCK[1])
      const k = hS / 344
      const segs = 10 // 5 iconic diagonal X-brace tiers
      const dark = { color: 0x1b1f27, kind: 'iron' }
      const brace = { color: 0x2c323e, kind: 'iron' }
      const white = { color: 0xf2f0ec, kind: 'iron', glow: -0.2 }
      const bandGlow = { color: 0xffe8b8, kind: 'light', glow: -1.5 }
      const red = { color: 0xff4632, kind: 'light', glow: -2.2 }
      const [cx, cz] = HANCOCK
      const hw = t => [40 * (1 - 0.36 * t), 26 * (1 - 0.36 * t)]
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs, t1 = (i + 1) / segs
        const y0 = STREET + t0 * hS, y1 = STREET + t1 * hS
        const [wx, wz] = hw((t0 + t1) * 0.5)
        for (const b of [near, far]) {
          b.box(cx, (y0 + y1) * 0.5, cz, wx * 2, y1 - y0, wz * 2, dark)
        }
        colliders.push([cx, (y0 + y1) * 0.5, cz, wx * 2, y1 - y0, wz * 2, 0, 0])
      }
      // 5 dramatic exterior X-bracing diagonals on all 4 tapered faces
      for (let i = 0; i < 5; i++) {
        const t0 = i / 5, t1 = (i + 1) / 5
        const y0 = STREET + t0 * hS, y1 = STREET + t1 * hS
        const [x0, z0] = hw(t0), [x1, z1] = hw(t1)
        const c0 = [[-x0, -z0], [x0, -z0], [x0, z0], [-x0, z0]]
        const c1 = [[-x1, -z1], [x1, -z1], [x1, z1], [-x1, z1]]
        for (let q = 0; q < 4; q++) {
          const nq = (q + 1) % 4
          near.rod([cx + c0[q][0], y0, cz + c0[q][1]], [cx + c1[nq][0], y1, cz + c1[nq][1]], 1.05, brace, 4)
          near.rod([cx + c0[nq][0], y0, cz + c0[nq][1]], [cx + c1[q][0], y1, cz + c1[q][1]], 1.05, brace, 4)
          near.rod([cx + c1[q][0], y1, cz + c1[q][1]], [cx + c1[nq][0], y1, cz + c1[nq][1]], 0.9, i === 4 ? bandGlow : brace, 4)
        }
      }
      // Signature white glowing roof rim + twin 457 m antennas
      const [tx, tz] = hw(1)
      far.box(cx, STREET + hS - 2.5, cz, tx * 2.04, 4.5, tz * 2.04, bandGlow)
      const yAnt = STREET + 457 * k
      for (const ox of [-10, 10]) {
        for (const b of [near, far]) {
          b.rod([cx + ox, STREET + hS, cz], [cx + ox, yAnt, cz], 1.35, white, 6, 0.2)
          b.sphere(cx + ox, yAnt + 0.5, cz, 1.1, 1.1, 1.1, red, 6, 4)
        }
        colliders.push([cx + ox, (STREET + hS + yAnt) * 0.5, cz, 2.4, yAnt - (STREET + hS), 2.4, 0, 1.2])
      }
      return { near: done(near), far: done(far), colliders }
    }
  }),
  landmarkEntry({
    id: 'trump-tower-chicago',
    name: 'Trump International Hotel & Tower',
    at: TRUMP,
    suppressRadius: 42,
    build() {
      return buildTieredTower({
        cx: TRUMP[0],
        cz: TRUMP[1],
        yaw: 0.08,
        tiers: [
          { hx: 30, hz: 19, h0: 0, h1: 68, color: 0x6f94ad, atlas: WINDOWS.glass, coat: [0.92, 1.12, 1.32, 0.2] },
          { hx: 23, hz: 16, ox: 2, h0: 68, h1: 145, color: 0x7ba0b8, atlas: WINDOWS.glass, coat: [0.94, 1.14, 1.34, 0.2], litBand: true },
          { hx: 17, hz: 13.5, ox: 3, h0: 145, h1: 225, color: 0x89adc4, atlas: WINDOWS.glass, litBand: true },
          { hx: 12, hz: 10.5, ox: 3, h0: 225, h1: 342, color: 0x9abbd0, atlas: WINDOWS.glass, litBand: true }
        ],
        spireH: 423,
        spireR: 1.5,
        perchX: 3,
        crownGlow: 0xd8f0ff,
        seed: 317
      })
    }
  })
]
