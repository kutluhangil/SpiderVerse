// Paris custom 3D hero landmarks (origin = Eiffel Tower [2.294481, 48.858370]).
//   1. Eiffel Tower (330 m real 4-leg curved wrought-iron lattice + arches + 3 decks + start perch!)
//   2. Arc de Triomphe (50 m hollow limestone triumphal arch at Place Charles de Gaulle)
//   3. Grande Arche de la Défense (110 m hollow white Carrara marble cube)
import {
  makeProjector, yawToward, landmarkEntry, buildLatticeTower, buildHollowArch, buildTieredTower, WINDOWS
} from './common.js'

const proj = makeProjector(2.294481, 48.858370, 0)
const EIFFEL = [0, 0]
const ARC = proj(2.29503, 48.87379)
const ARCHE = proj(2.23611, 48.89259)
const TOUR_FIRST = proj(2.2516, 48.8889)

// Face straight from Eiffel Tower north toward Arc de Triomphe & Champs-Élysées / La Défense!
const START_YAW = yawToward(0, 0, ARC[0], ARC[1])

export const landmarks = [
  landmarkEntry({
    id: 'eiffel-tower',
    name: 'Tour Eiffel',
    at: EIFFEL,
    suppressRadius: 88,
    alwaysNear: true,
    build() {
      const iron = { color: 0x6f5546, kind: 'iron' }
      const ironDark = { color: 0x574137, kind: 'iron' }
      const ironLit = { color: 0x8f6b52, kind: 'iron', glow: -0.32 }
      // Real Eiffel Tower exponential taper: 125 m base (r=62.5), 70 m at 57 m, 40 m at 115 m, 10 m at 276 m.
      const profile = t => {
        if (t < 0.19) return 62.5 - (62.5 - 35.0) * (t / 0.19)
        if (t < 0.38) return 35.0 - (35.0 - 19.5) * ((t - 0.19) / 0.19)
        const u = (t - 0.38) / 0.62
        return 19.5 * Math.pow(1 - u, 1.45) + 4.8 * u
      }
      return buildLatticeTower({
        cx: EIFFEL[0],
        cz: EIFFEL[1],
        yaw: -0.68, // aligned with Champ de Mars / Seine real axis (~39 deg)
        tipReal: 330,
        antennaH: 26,
        profile,
        bandColor: h => (h > 250 ? ironLit : h < 60 ? ironDark : iron),
        decks: [
          { h: 57, half: 36.5, thick: 6.5, glow: -0.25 },
          { h: 115, half: 21.0, thick: 6.0, glow: -0.35 },
          { h: 276, half: 9.2, thick: 7.5, glow: -0.65 }
        ],
        arches: { h0: 2, rise: 37, thick: 1.75 },
        perch: true,
        startYaw: START_YAW,
        steps: 32
      })
    }
  }),
  landmarkEntry({
    id: 'arc-de-triomphe',
    name: 'Arc de Triomphe',
    at: ARC,
    suppressRadius: 36,
    alwaysNear: true,
    build() {
      return buildHollowArch({
        cx: ARC[0],
        cz: ARC[1],
        yaw: 0.45, // aligned with Axe Historique / Champs-Élysées
        width: 45,
        height: 50,
        depth: 22,
        openW: 15,
        openH: 29,
        sideOpenD: 8.5,
        color: 0xe6d6b8,
        trimColor: 0xf2e6ce,
        innerColor: 0xcab898
      })
    }
  }),
  landmarkEntry({
    id: 'grande-arche',
    name: 'Grande Arche de la Défense',
    at: ARCHE,
    suppressRadius: 68,
    alwaysNear: true,
    build() {
      return buildHollowArch({
        cx: ARCHE[0],
        cz: ARCHE[1],
        yaw: 0.56,
        width: 108,
        height: 110,
        depth: 112,
        openW: 70,
        openH: 90,
        color: 0xeae8e4,
        trimColor: 0xf6f5f2,
        innerColor: 0x6f8fa6,
        kind: 'stone'
      })
    }
  }),
  landmarkEntry({
    id: 'tour-first',
    name: 'Tour First',
    at: TOUR_FIRST,
    suppressRadius: 34,
    build() {
      return buildTieredTower({
        cx: TOUR_FIRST[0],
        cz: TOUR_FIRST[1],
        yaw: 0.52,
        tiers: [
          { hx: 22, hz: 22, h0: 0, h1: 165, shape: 'poly', sides: 3, color: 0x7392ad, coat: [0.9, 1.1, 1.3, 0.16], atlas: WINDOWS.glass },
          { hx: 17, hz: 17, h0: 165, h1: 205, shape: 'poly', sides: 3, color: 0x8aa8c2, coat: [0.95, 1.15, 1.35, 0.18], litBand: true },
          { hx: 10, hz: 10, h0: 205, h1: 231, shape: 'poly', sides: 3, color: 0xa4bdd1, litBand: true }
        ],
        seed: 71
      })
    }
  })
]
