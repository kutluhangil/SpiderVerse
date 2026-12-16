// Tokyo custom 3D hero landmarks (origin = Tokyo Metropolitan Gov. Bldg No.1 [139.691706, 35.689487]).
//   1. Tokyo Metropolitan Government Building No. 1 (243 m twin-tower Kenzo Tange cathedral silhouette + start perch!)
//   2. Tokyo Tower (333 m iconic vermilion-red & white curved lattice tower + 2 decks!)
//   3. Mode Gakuen Cocoon Tower (204 m sculptural curved white-and-glass oval tower in Nishi-Shinjuku!)
import {
  makeProjector, yawToward, landmarkEntry, buildTieredTower, buildLatticeTower, WINDOWS, Batch, done, STREET, heightAt
} from './common.js'

const proj = makeProjector(139.691706, 35.689487, 0)
const TMG = [0, 0]
const COCOON = proj(139.69689, 35.69158)
const TOKYO_TOWER = proj(139.74543, 35.65858)
const SHINJUKU_CORE = proj(139.6955, 35.6918)

// Face straight east-northeast from Tokyo Metro Gov. twin tower across the Nishi-Shinjuku skyscraper canyon!
const START_YAW = yawToward(0, 0, SHINJUKU_CORE[0], SHINJUKU_CORE[1])

export const landmarks = [
  landmarkEntry({
    id: 'tokyo-metro-gov',
    name: 'Tokyo Metropolitan Government Building',
    at: TMG,
    suppressZones: [{ x: -22, z: 3, r: 58 }],
    alwaysNear: true,
    build() {
      // Kenzo Tange's iconic twin-tower split above floor 33 (148 m) to 243 m!
      // Authentic open gap between the North (243 m) & South (243 m) towers;
      // North tower centered at (0, 0) for the start perch.
      return buildTieredTower({
        cx: TMG[0],
        cz: TMG[1],
        yaw: 0.14,
        tiers: [
          { hx: 48, hz: 22, ox: -22, oz: 0, h0: 0, h1: 28, color: 0xb6b2b0, trimColor: 0x626674, atlas: WINDOWS.office },
          { hx: 42, hz: 19, ox: -22, oz: 0, h0: 28, h1: 148, color: 0x9ea2ad, trimColor: 0x4f5463, atlas: WINDOWS.deco, coat: [0.86, 0.96, 1.12, 0.1] },
          // North (at origin) & South twin cathedral towers with open sky notch
          { hx: 15, hz: 15, ox: 0, oz: 0, h0: 148, h1: 228, color: 0xa8acb6, trimColor: 0x525868, atlas: WINDOWS.deco, litBand: true },
          { hx: 15, hz: 15, ox: -44, oz: 0, h0: 148, h1: 228, color: 0xa8acb6, trimColor: 0x525868, atlas: WINDOWS.deco, litBand: true },
          // Stepped pointed cathedral crowns
          { hx: 11, hz: 11, ox: 0, oz: 0, h0: 228, h1: 243, color: 0xc2c6cf, litBand: true },
          { hx: 11, hz: 11, ox: -44, oz: 0, h0: 228, h1: 243, color: 0xc2c6cf, litBand: true }
        ],
        spireH: 258,
        spireR: 1.9,
        crownGlow: 0xffe0a8,
        perchAt: 258,
        startYaw: START_YAW,
        seed: 211
      })
    }
  }),
  landmarkEntry({
    id: 'tokyo-tower',
    name: 'Tokyo Tower',
    at: TOKYO_TOWER,
    suppressRadius: 58,
    alwaysNear: true,
    build() {
      const red = { color: 0xd93a24, kind: 'iron', glow: -0.18 }
      const white = { color: 0xf2ede6, kind: 'iron', glow: -0.22 }
      // International aviation orange-red & white 7-band alternating stripe pattern!
      const bandColor = h => {
        if (h < 58) return red
        if (h < 105) return white
        if (h < 150) return red
        if (h < 195) return white
        if (h < 250) return red
        if (h < 292) return white
        return red
      }
      const profile = t => {
        if (t < 0.25) return 44.0 - (44.0 - 24.0) * (t / 0.25)
        const u = (t - 0.25) / 0.75
        return 24.0 * Math.pow(1 - u, 1.55) + 3.4 * u
      }
      return buildLatticeTower({
        cx: TOKYO_TOWER[0],
        cz: TOKYO_TOWER[1],
        yaw: 0.2,
        tipReal: 332.9,
        antennaH: 83,
        profile,
        bandColor,
        decks: [
          { h: 150, half: 19.5, thick: 12.0, glow: -0.5 },
          { h: 250, half: 9.8, thick: 10.5, glow: -0.65 }
        ],
        arches: { h0: 4, rise: 34, thick: 1.5 },
        perch: false,
        steps: 30
      })
    }
  }),
  landmarkEntry({
    id: 'cocoon-tower',
    name: 'Mode Gakuen Cocoon Tower',
    at: COCOON,
    suppressRadius: 34,
    build() {
      // Sculptural bulging cocoon oval (bulges mid-height, narrows at base & crown)
      const near = new Batch(), far = new Batch()
      const colliders = []
      const hS = heightAt(204, COCOON[0], COCOON[1])
      const segs = 14
      const glass = { color: 0x7ea2bd, kind: 'glass' }
      const web = { color: 0xedf0f4, kind: 'stone' }
      const glow = { color: 0xaad8ff, kind: 'light', glow: -0.8 }
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs, t1 = (i + 1) / segs
        const y0 = STREET + t0 * hS, y1 = STREET + t1 * hS
        const r0 = 15 + 11 * Math.sin(t0 * Math.PI)
        const r1 = 15 + 11 * Math.sin(t1 * Math.PI)
        near.rod([COCOON[0], y0, COCOON[1]], [COCOON[0], y1, COCOON[1]], r0, i % 3 === 0 ? web : glass, 10, r1)
        far.rod([COCOON[0], y0, COCOON[1]], [COCOON[0], y1, COCOON[1]], r0, i % 3 === 0 ? web : glass, 6, r1)
        colliders.push([COCOON[0], (y0 + y1) * 0.5, COCOON[1], r0 * 2, y1 - y0, r0 * 2, 0, Math.max(r0, r1)])
      }
      near.sphere(COCOON[0], STREET + hS - 2, COCOON[1], 11, 5, 11, glow, 8, 6)
      return { near: done(near), far: done(far), colliders }
    }
  })
]
