// İstanbul custom 3D hero landmarks (origin = Istanbul Sapphire [29.00615, 41.08495]).
//   1. Istanbul Sapphire (261 m, slender curved-crown glass tower + iconic start perch facing Levent skyline & Bosphorus!)
//   2. 15 Temmuz Şehitler Köprüsü (1,074 m Bosphorus suspension bridge, twin 165 m portal towers, glowing evening cables!)
import {
  makeProjector, yawToward, landmarkEntry, buildTieredTower, buildSuspensionBridge, WINDOWS
} from './common.js'

const proj = makeProjector(29.00615, 41.08495, 0)
const SAPPHIRE = [0, 0]
const IS_KULE = proj(29.0119, 41.0825)
// 15 Temmuz Şehitler Köprüsü (Ortaköy European tower -> Beylerbeyi Asian tower)
const BRIDGE_EU = proj(29.0298, 41.0472)
const BRIDGE_AS = proj(29.0419, 41.0442)
const BRIDGE_MID = [(BRIDGE_EU[0] + BRIDGE_AS[0]) * 0.5, (BRIDGE_EU[1] + BRIDGE_AS[1]) * 0.5]

// Face from Istanbul Sapphire south-east down Büyükdere Ave toward İş Kuleleri, Kanyon, Zorlu & Bosphorus!
const START_YAW = yawToward(0, 0, IS_KULE[0], IS_KULE[1])

export const landmarks = [
  landmarkEntry({
    id: 'istanbul-sapphire',
    name: 'Istanbul Sapphire',
    at: SAPPHIRE,
    suppressRadius: 48,
    alwaysNear: true,
    build() {
      return buildTieredTower({
        cx: SAPPHIRE[0],
        cz: SAPPHIRE[1],
        yaw: 0.36, // aligned with Büyükdere Caddesi
        tiers: [
          { hx: 30, hz: 22, h0: 0, h1: 22, color: 0x5c6a7a, trimColor: 0xa4acb5, atlas: WINDOWS.office },
          { hx: 22, hz: 14, h0: 22, h1: 118, color: 0x4b7496, coat: [0.82, 1.12, 1.34, 0.16], atlas: WINDOWS.glass, litBand: true },
          { hx: 19, hz: 12.5, h0: 118, h1: 192, color: 0x5682a6, coat: [0.85, 1.14, 1.36, 0.18], atlas: WINDOWS.glass, litBand: true },
          { hx: 15, hz: 10.5, h0: 192, h1: 236, color: 0x6794b8, coat: [0.92, 1.16, 1.38, 0.2], atlas: WINDOWS.glass, litBand: true }
        ],
        spireH: 261,
        spireR: 2.0,
        crownGlow: 0x8ce2ff,
        perchAt: 261,
        startYaw: START_YAW,
        seed: 103
      })
    }
  }),
  landmarkEntry({
    id: 'bosphorus-bridge',
    name: '15 Temmuz Şehitler Köprüsü',
    at: BRIDGE_MID,
    suppressRadius: 0,
    alwaysNear: true,
    build() {
      return buildSuspensionBridge({
        a: BRIDGE_EU,
        b: BRIDGE_AS,
        sideSpan: 245,
        towerH: 165,
        deckH: 64,
        deckW: 33.4,
        towerColor: 0x9aa6b5,
        cableColor: 0xd0ccc6,
        deckColor: 0x454756,
        cableGlowColor: 0xff6e5a
      })
    }
  })
]
