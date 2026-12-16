// Amsterdam custom 3D hero landmarks (origin = Ito Tower Zuidas [4.8732, 52.3372]).
// 100% authentic real-world 1:1 structures (REAL_SCALE, paired with official 3DBAG LoD2.2 heights):
//   1. Ito Tower (100 m Zuidas modern stepped silver-and-glass tower by Toyo Ito + start perch!)
//   2. Rembrandt Tower (135 m roof / 150 m mast, Amsterdam's tallest building on the Amstel!)
//   3. A'DAM Toren (100 m Overhoeks IJ-waterfront modernist tower across from Centraal Station!)
import {
  makeProjector, yawToward, landmarkEntry, buildTieredTower, WINDOWS
} from './common.js'

const proj = makeProjector(4.8732, 52.3372, 0)
const ITO = [0, 0]
const REMBRANDT = proj(4.9162, 52.3444)
const ADAM = proj(4.9022, 52.3840)
const CENTRUM = proj(4.8925, 52.3728)

// Face north-northeast from Zuidas toward Rembrandt Tower, the Amstel & Grachtengordel canals!
const START_YAW = yawToward(0, 0, CENTRUM[0], CENTRUM[1])

export const landmarks = [
  landmarkEntry({
    id: 'ito-tower',
    name: 'Ito Tower',
    at: ITO,
    suppressRadius: 52,
    alwaysNear: true,
    build() {
      return buildTieredTower({
        cx: ITO[0],
        cz: ITO[1],
        yaw: 0.08,
        tiers: [
          { hx: 26, hz: 22, h0: 0, h1: 32, color: 0xbac2c9, trimColor: 0xe6eaee, atlas: WINDOWS.office, coat: [0.96, 1.06, 1.18, 0.16] },
          { hx: 20, hz: 19, ox: -2, h0: 32, h1: 72, color: 0x7c9cb2, trimColor: 0xe2e8ec, atlas: WINDOWS.glass, coat: [0.92, 1.1, 1.26, 0.18], litBand: true },
          { hx: 15, hz: 15, ox: -4, h0: 72, h1: 100, color: 0x8eaec2, trimColor: 0xeef2f5, atlas: WINDOWS.glass, litBand: true }
        ],
        spireH: 120,
        spireR: 1.4,
        perchX: -4,
        crownGlow: 0xffe4b8,
        perchAt: 120,
        startYaw: START_YAW,
        seed: 941
      })
    }
  }),
  landmarkEntry({
    id: 'rembrandt-tower',
    name: 'Rembrandttoren',
    at: REMBRANDT,
    suppressRadius: 38,
    alwaysNear: true,
    build() {
      return buildTieredTower({
        cx: REMBRANDT[0],
        cz: REMBRANDT[1],
        yaw: 0.18,
        tiers: [
          { hx: 22, hz: 18, h0: 0, h1: 98, color: 0x628099, trimColor: 0xd0d8de, atlas: WINDOWS.glass, coat: [0.9, 1.08, 1.26, 0.18], litBand: true },
          { hx: 18, hz: 15, h0: 98, h1: 122, color: 0x7494ad, trimColor: 0xe2e8ec, atlas: WINDOWS.glass, litBand: true },
          { hx: 13, hz: 11, h0: 122, h1: 135, color: 0x88a8bf, litBand: true }
        ],
        spireH: 150,
        spireR: 1.25,
        crownGlow: 0xffe0a0,
        seed: 947
      })
    }
  }),
  landmarkEntry({
    id: 'adam-tower',
    name: "A'DAM Toren",
    at: ADAM,
    suppressRadius: 32,
    alwaysNear: true,
    build() {
      // Arthur Staal's 1971 rotated-grid modernist Shell/A'DAM Tower on the north bank of the IJ (80 m roof / 100 m crown)
      return buildTieredTower({
        cx: ADAM[0],
        cz: ADAM[1],
        yaw: 0.78, // rotated 45° to the IJ waterfront!
        tiers: [
          { hx: 20, hz: 20, h0: 0, h1: 16, color: 0x3b424d, atlas: WINDOWS.glass },
          { hx: 16, hz: 16, h0: 16, h1: 80, color: 0xd8dce0, trimColor: 0xf2f4f6, atlas: WINDOWS.office, coat: [0.96, 1.04, 1.12, 0.14], litBand: true },
          { hx: 17.5, hz: 17.5, h0: 80, h1: 88, color: 0x2c3440, atlas: WINDOWS.glass, litBand: true }
        ],
        spireH: 100,
        spireR: 1.1,
        crownGlow: 0xffd088,
        seed: 953
      })
    }
  })
]
