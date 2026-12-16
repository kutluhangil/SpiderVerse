// Rotterdam custom 3D hero landmarks (origin = De Zalmhaventoren [4.4806, 51.9087]).
//   1. De Zalmhaventoren (215 m tallest tower in Benelux, stepped limestone-and-glass + mast + start perch!)
//   2. Erasmus Bridge / De Zwaan (139 m asymmetric pale-blue/white bent-swan pylon + harp cable stays over Nieuwe Maas!)
//   3. De Rotterdam (149 m Rem Koolhaas/OMA iconic triple shifted glass-box monoliths on Wilhelminapier!)
import {
  makeProjector, yawToward, landmarkEntry, buildTieredTower,
  Batch, done, STREET, WATER, heightAt, WINDOWS
} from './common.js'

const proj = makeProjector(4.4806, 51.9087, 0)
const ZALMHAVEN = [0, 0]
const ERASMUS_N = proj(4.4850, 51.9138)
const ERASMUS_S = proj(4.4886, 51.9052)
const ERASMUS_MID = [(ERASMUS_N[0] + ERASMUS_S[0]) * 0.5, (ERASMUS_N[1] + ERASMUS_S[1]) * 0.5]
const DE_ROTTERDAM = proj(4.4899, 51.9061)

// Face straight from De Zalmhaventoren toward Erasmus Bridge & Kop van Zuid!
const START_YAW = yawToward(0, 0, ERASMUS_MID[0], ERASMUS_MID[1])

export const landmarks = [
  landmarkEntry({
    id: 'zalmhaventoren',
    name: 'De Zalmhaventoren',
    at: ZALMHAVEN,
    suppressRadius: 68,
    alwaysNear: true,
    build() {
      return buildTieredTower({
        cx: ZALMHAVEN[0],
        cz: ZALMHAVEN[1],
        yaw: 0.18,
        tiers: [
          { hx: 22, hz: 22, h0: 0, h1: 68, color: 0xc4b8a6, trimColor: 0xe6ded2, atlas: WINDOWS.office, coat: [0.96, 1.0, 1.06, 0.14] },
          { hx: 17.5, hz: 17.5, h0: 68, h1: 148, color: 0x7e9bb0, trimColor: 0xdad4ca, atlas: WINDOWS.glass, coat: [0.92, 1.1, 1.26, 0.18], litBand: true },
          { hx: 14, hz: 14, h0: 148, h1: 188, color: 0x90acc0, trimColor: 0xe8e2d8, atlas: WINDOWS.glass, litBand: true }
        ],
        spireH: 215,
        spireR: 1.7,
        crownGlow: 0xffe4b8,
        perchAt: 215,
        startYaw: START_YAW,
        seed: 809
      })
    }
  }),
  landmarkEntry({
    id: 'erasmus-bridge',
    name: 'Erasmusbrug (De Zwaan)',
    at: ERASMUS_MID,
    suppressRadius: 0,
    alwaysNear: true,
    build() {
      // Ben van Berkel's 139 m asymmetric pale sky-blue/white bent "Swan" cable-stayed bridge!
      const near = new Batch(), far = new Batch()
      const live = []
      const [mx, mz] = ERASMUS_MID
      const dx = ERASMUS_S[0] - ERASMUS_N[0], dz = ERASMUS_S[1] - ERASMUS_N[1]
      const totalLen = Math.max(960, Math.hypot(dx, dz))
      const yaw = Math.atan2(dx / totalLen, dz / totalLen) // +z points south toward Kop van Zuid
      const yDeck = WATER + 14
      const vPylon = totalLen * 0.22 // south-side pylon base
      const vKnee = vPylon - 24      // leans north toward center of river
      const vTip = vPylon + 42       // then sweeps dramatically back south ("swan neck")!
      const yKnee = WATER + 68
      const yTip = WATER + 139
      const white = { color: 0xdfeaf2, kind: 'iron', glow: -0.25 }
      const cable = { color: 0xd8e4ee, kind: 'iron' }
      const glow = { color: 0xc2e6ff, kind: 'light', glow: -1.2 }
      const deck = { color: 0x454957, kind: 'asphalt' }

      for (const b of [near, far]) {
        b.push(mx, 0, mz, yaw)
        // Wide pale-edged deck (33.8 m wide)
        b.box(0, yDeck, 0, 32, 3.0, totalLen, deck)
        b.box(-15.5, yDeck + 1.8, 0, 1.4, 2.0, totalLen, white)
        b.box(15.5, yDeck + 1.8, 0, 1.4, 2.0, totalLen, white)
        // Twin angled legs meeting at the knee, rising as one slender tapered pylon to 139 m
        for (const sx of [-16, 16]) {
          b.rod([sx, WATER - 2, vPylon], [sx * 0.35, yKnee, vKnee], 4.2, white, 6, 3.0)
          b.rod([sx * 0.35, yKnee, vKnee], [0, yTip, vTip], 3.0, white, 6, 1.6)
        }
        // Horizontal crossbeam at deck & knee
        b.rod([-16, yDeck + 2, vPylon], [16, yDeck + 2, vPylon], 2.2, white, 5)
        b.rod([-6, yKnee, vKnee], [6, yKnee, vKnee], 2.0, white, 5)
        b.sphere(0, yTip + 1.2, vTip, 1.4, 1.4, 1.4, glow, 6, 4)

        // 32 forward harp stay cables fanning from upper pylon to the main 284 m north span
        const nStays = b === near ? 16 : 8
        for (let i = 0; i < nStays; i++) {
          const t = i / (nStays - 1)
          const py = yKnee + 10 + t * (yTip - yKnee - 14)
          const pv = vKnee + ((py - yKnee) / (yTip - yKnee)) * (vTip - vKnee)
          const dv = vPylon - 55 - t * 255
          for (const sx of [-14.8, 14.8]) {
            b.rod([sx * 0.12, py, pv], [sx, yDeck + 2, dv], 0.36, cable, 4)
          }
        }
        // 8 backstay cables anchoring pylon tip down to south pier
        for (let i = 0; i < 4; i++) {
          const dv = vPylon + 95 + i * 28
          for (const sx of [-14.5, 14.5]) {
            b.rod([0, yTip - 4 - i * 3, vTip], [sx, yDeck + 1.5, dv], 0.42, glow, 4)
          }
        }
        b.pop()
      }
      live.push([mx, yDeck, mz, 32, 3.0, totalLen, yaw, 0])
      const c = Math.cos(yaw), s = Math.sin(yaw)
      live.push([mx + vKnee * s, WATER + 72, mz + vKnee * c, 24, 138, 18, yaw, 0])
      return { near: done(near), far: done(far), live }
    }
  }),
  landmarkEntry({
    id: 'de-rotterdam',
    name: 'De Rotterdam',
    at: DE_ROTTERDAM,
    suppressRadius: 72,
    alwaysNear: true,
    build() {
      // Rem Koolhaas's iconic 149 m "vertical city": 3 shifted/cantilevered translucent glass towers on a 6-story plinth
      return buildTieredTower({
        cx: DE_ROTTERDAM[0],
        cz: DE_ROTTERDAM[1],
        yaw: 0.34,
        tiers: [
          { hx: 56, hz: 22, h0: 0, h1: 24, color: 0x627c91, trimColor: 0xc2ccd4, atlas: WINDOWS.glass },
          // Lower halves of the 3 towers
          { hx: 17, hz: 19, ox: -38, oz: -2, h0: 24, h1: 86, color: 0x7693a8, coat: [0.92, 1.1, 1.28, 0.2], litBand: true },
          { hx: 17, hz: 19, ox: 0, oz: 2, h0: 24, h1: 86, color: 0x6b889e, coat: [0.9, 1.08, 1.26, 0.2], litBand: true },
          { hx: 17, hz: 19, ox: 38, oz: -2, h0: 24, h1: 86, color: 0x7c99ae, coat: [0.94, 1.12, 1.3, 0.2], litBand: true },
          // Upper cantilevered shifted halves (shifted ~6 m perpendicular/parallel to the Maas!)
          { hx: 17, hz: 19, ox: -34, oz: 5, h0: 86, h1: 149, color: 0x89a6ba, coat: [0.95, 1.12, 1.3, 0.22], litBand: true },
          { hx: 17, hz: 19, ox: -3, oz: -5, h0: 86, h1: 149, color: 0x7c9ab0, coat: [0.94, 1.1, 1.28, 0.22], litBand: true },
          { hx: 17, hz: 19, ox: 41, oz: 5, h0: 86, h1: 149, color: 0x90adc2, coat: [0.96, 1.14, 1.32, 0.22], litBand: true }
        ],
        crownGlow: 0xd8f0ff,
        seed: 821
      })
    }
  })
]
