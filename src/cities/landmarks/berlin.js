// Berlin custom 3D hero landmarks (origin = Berliner Fernsehturm [13.4094, 52.5208]).
// 100% authentic real-world 1:1 structures (REAL_SCALE):
//   1. Berliner Fernsehturm (368 m concrete shaft + 32 m silver ribbed sphere + red-white striped antenna + start perch!)
//   2. Brandenburg Gate (26 m monumental neoclassical 6-column sandstone gate with bronze Quadriga!)
//   3. Kollhoff-Tower (103 m terracotta-brick stepped tower at Potsdamer Platz!)
import {
  makeProjector, yawToward, landmarkEntry, buildTieredTower, addPerch,
  Batch, done, STREET, WATER, heightAt, WINDOWS
} from './common.js'

const proj = makeProjector(13.4094, 52.5208, 0)
const TV_TOWER = [0, 0]
const BRANDENBURG = proj(13.37770, 52.51627)
const KOLLHOFF = proj(13.3759, 52.5092)

// Face straight west-southwest down Unter den Linden toward Museum Island & Brandenburg Gate!
const START_YAW = yawToward(0, 0, BRANDENBURG[0], BRANDENBURG[1])

export const landmarks = [
  landmarkEntry({
    id: 'berliner-fernsehturm',
    name: 'Berliner Fernsehturm',
    at: TV_TOWER,
    suppressRadius: 46,
    alwaysNear: true,
    build() {
      // Authentic 368 m Berliner Fernsehturm proportions:
      //   - Concrete tapered shaft: 0 -> 250 m (r = 16 m at base -> 4.5 m below sphere)
      //   - Silver stainless-steel faceted sphere: centered at 219 m, radius 16 m (203..235 m)
      //   - Observation deck window ring at 203 m, rotating Telecafé ring at 207 m
      //   - Red-and-white striped broadcast antenna spire: 250 -> 368 m
      const near = new Batch(), far = new Batch(), face = new Batch()
      const colliders = []
      const [cx, cz] = TV_TOWER
      const concrete = { color: 0xd0ccc4, kind: 'stone' }
      const pavilion = { color: 0xc4beb4, kind: 'stone' }
      const silver = { color: 0xdce4ec, kind: 'zinc', glow: -0.22 }
      const glass = { color: 0xffe2a8, kind: 'light', glow: -1.35 }
      const red = { color: 0xd43624, kind: 'paint', glow: -0.15 }
      const white = { color: 0xf4f2ee, kind: 'paint', glow: -0.2 }

      const yOf = h => STREET + heightAt(h, cx, cz)

      for (const b of [near, far]) {
        // Low circular fluted base pavilion (1969 Hermann Henselmann pavilion)
        b.rod([cx, WATER, cz], [cx, yOf(14), cz], 32, pavilion, 16, 30)
        // Tapered white-grey concrete shaft (0 -> 203 m)
        b.rod([cx, WATER, cz], [cx, yOf(75), cz], 12.5, concrete, 14, 8.8)
        b.rod([cx, yOf(75), cz], [cx, yOf(165), cz], 8.8, concrete, 14, 6.2)
        b.rod([cx, yOf(165), cz], [cx, yOf(205), cz], 6.2, concrete, 14, 5.2)
        // Iconic 32 m diameter stainless-steel faceted sphere (203..235 m, center 219 m)
        b.sphere(cx, yOf(219), cz, 16.0, 16.0, 16.0, silver, b === near ? 20 : 12, b === near ? 12 : 8)
        // Glowing golden observation & Telecafé window rings wrapping the lower hemisphere
        b.rod([cx, yOf(203), cz], [cx, yOf(206.5), cz], 10.6, glass, 18, 12.6)
        b.rod([cx, yOf(207.5), cz], [cx, yOf(210.5), cz], 13.0, glass, 18, 14.3)
        // Upper concrete/steel collar (235 -> 250 m)
        b.rod([cx, yOf(234), cz], [cx, yOf(250), cz], 4.8, concrete, 12, 2.8)
        // Alternating red-and-white broadcast antenna mast (250 -> 368 m)
        const bands = [[250, 272, white], [272, 294, red], [294, 316, white], [316, 338, red], [338, 356, white], [356, 365, red]]
        for (const [h0, h1, st] of bands) {
          const r0 = 2.6 - ((h0 - 250) / 118) * 1.5
          const r1 = 2.6 - ((h1 - 250) / 118) * 1.5
          b.rod([cx, yOf(h0), cz], [cx, yOf(h1), cz], r0, st, 8, Math.max(0.9, r1))
        }
      }
      // Colliders for shaft, sphere, and antenna
      colliders.push([cx, yOf(7), cz, 62, 16, 62, 0, 31])
      colliders.push([cx, yOf(102), cz, 16, 204, 16, 0, 8.2])
      colliders.push([cx, yOf(219), cz, 32, 32, 32, 0, 16])
      colliders.push([cx, yOf(308), cz, 4.4, 120, 4.4, 0, 2.2])

      const yTip = yOf(368)
      addPerch(near, face, cx, yTip, cz, colliders)
      return {
        near: done(near),
        far: done(far),
        plate: done(face),
        colliders,
        start: { position: [cx, yTip + 0.05, cz], yaw: START_YAW }
      }
    }
  }),
  landmarkEntry({
    id: 'brandenburg-gate',
    name: 'Brandenburger Tor',
    at: BRANDENBURG,
    suppressRadius: 38,
    alwaysNear: true,
    build() {
      // Authentic 65.5 m wide x 26 m tall x 11 m deep Elbe sandstone neoclassical gate (1791)
      const near = new Batch(), far = new Batch()
      const colliders = []
      const [cx, cz] = BRANDENBURG
      const yaw = 0.06 // faces east-west along Unter den Linden (width runs along X = north-south!)
      const stone = { color: 0xe2d2b5, kind: 'stone' }
      const trim = { color: 0xf0e4cc, kind: 'stone' }
      const bronze = { color: 0x3b6e5e, kind: 'iron', glow: -0.2 } // oxidized green bronze Quadriga
      const glow = { color: 0xffd188, kind: 'light', glow: -1.1 }

      for (const b of [near, far]) {
        b.push(cx, 0, cz, yaw)
        // 6 pairs of Doric columns forming the 5 authentic passageways (wider central royal arch)
        const colX = [-19, -12, -5.2, 5.2, 12, 19]
        for (const u of colX) {
          for (const v of [-4.2, 4.2]) {
            b.rod([u, WATER, v], [u, STREET + 14.5, v], 1.15, stone, 8, 0.98)
          }
          b.box(u, STREET + 7.2, 0, 1.8, 14.5, 6.2, stone)
        }
        // Flanking north & south classical guardhouses (Flügelbauten)
        for (const sx of [-1, 1]) {
          b.box(sx * 27.5, STREET + 6.5, 0, 11, 13, 13, stone)
          b.box(sx * 27.5, STREET + 13.5, 0, 12.2, 1.4, 14, trim)
        }
        // Entablature & attic
        b.box(0, STREET + 17.5, 0, 44, 6.0, 11.5, stone)
        b.box(0, STREET + 14.8, 0, 45.6, 1.3, 12.6, trim)
        b.box(0, STREET + 20.6, 0, 45.6, 1.3, 12.6, trim)
        b.box(0, STREET + 17.5, 0, 44.3, 0.9, 11.8, glow)
        // Central attic pedestal + Quadriga silhouette (4 chariot horses & Victoria, oxidized copper-green)
        b.box(0, STREET + 22.8, 0, 14, 3.2, 7.5, stone)
        b.box(0, STREET + 25.6, 0, 7.8, 3.4, 4.2, bronze)
        b.sphere(0, STREET + 27.8, -0.4, 1.2, 1.8, 1.2, bronze, 6, 4)
        b.pop()
      }
      colliders.push([cx, STREET + 17.5, cz, 45, 6.5, 12, yaw, 0])
      for (const sx of [-27.5, -19, 19, 27.5]) {
        const c = Math.cos(yaw), s = Math.sin(yaw)
        colliders.push([cx + sx * c, STREET + 7, cz - sx * s, Math.abs(sx) > 20 ? 11 : 2.5, 14.5, 12, yaw, 0])
      }
      return { near: done(near), far: done(far), colliders }
    }
  }),
  landmarkEntry({
    id: 'kollhoff-tower',
    name: 'Kollhoff-Tower',
    at: KOLLHOFF,
    suppressRadius: 36,
    build() {
      // Hans Kollhoff's 103 m stepped dark-red peat-fired brick tower inspired by 1920s Chicago/NY
      return buildTieredTower({
        cx: KOLLHOFF[0],
        cz: KOLLHOFF[1],
        yaw: 0.28,
        tiers: [
          { hx: 22, hz: 14, h0: 0, h1: 72, color: 0x7c3e36, kind: 'brick', trimColor: 0x4a2a28, atlas: WINDOWS.deco, coat: [0.95, 0.85, 0.8, 0.12] },
          { hx: 17, hz: 12, h0: 72, h1: 92, color: 0x87443b, kind: 'brick', trimColor: 0x54302d, atlas: WINDOWS.deco, litBand: true },
          { hx: 12, hz: 9.5, h0: 92, h1: 103, color: 0x944c42, kind: 'brick', litBand: true }
        ],
        crownGlow: 0xffd28a,
        seed: 907
      })
    }
  })
]
