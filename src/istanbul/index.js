// Istanbul — Levent / Maslak / Büyükdere Caddesi skyscraper district.
// Built from real OpenStreetMap building footprints, roads and parks
// (data/istanbul/city.json) using SpiderVerse's painterly Batch, palette,
// pack and shadow pipeline for identical Spider-Verse sunset visuals.
import { FrontSide } from 'three'
import { Batch, rng } from '../world/batch.js'
import { pack } from '../render/pack.js'
import { palette } from '../render/palette.js'
import { release } from '../render/release.js'
import { choose } from '../game/routes/chosen.js'
import * as istanbulCourse from '../game/routes/istanbul.js'
import cityData from '../../data/istanbul/city.json'

// Sunset painterly architectural palettes matching Manhattan & Sunset City
const GLASS_PALETTE = [0x3b486e, 0x45567c, 0x324163, 0x4f5f85, 0x385073]
const CRYSTAL_PALETTE = [0x4c6891, 0x5c7ca3, 0x415b82, 0x6783ab]
const STONE_PALETTE = [0xc98c6e, 0xb8755d, 0xd4a17e, 0x9e6a64, 0xc28f78, 0xa87669, 0x8d6369]
const WINDOW_GLOW = [0xffcf87, 0xffb36b, 0xffe2a8, 0xf29f6d]
const TREE_PALETTE = [0x3c5d4c, 0x4c6e55, 0x335247, 0x5d7a59]

function addBuilding(b, lights, x, z, w, d, h, yaw, style, rand) {
  b.push(x, 0, z, yaw)
  lights.push(x, 0, z, yaw)

  const isSapphire = style === 3
  const isCrystal = style === 2
  const isGlass = style === 1

  const bodyColor = isSapphire
    ? 0x4b628a
    : isCrystal
      ? CRYSTAL_PALETTE[Math.floor(rand() * CRYSTAL_PALETTE.length)]
      : isGlass
        ? GLASS_PALETTE[Math.floor(rand() * GLASS_PALETTE.length)]
        : STONE_PALETTE[Math.floor(rand() * STONE_PALETTE.length)]

  const bodyKind = isSapphire || isCrystal || isGlass ? 'glass' : rand() > 0.45 ? 'stone' : 'brick'
  const trimColor = isSapphire || isCrystal ? 0x262d47 : isGlass ? 0x2a2f4a : 0x6e474c
  const roofColor = isSapphire ? 0x353c59 : isGlass || isCrystal ? 0x2f334d : 0x544452

  // Main tower shaft
  b.box(0, h * 0.5, 0, w, h, d, { color: bodyColor, kind: bodyKind, ao: 0.96 })

  // Ground podium / entrance plinth
  const podiumH = Math.min(h * 0.2, h > 80 ? 14 : 6)
  b.box(0, podiumH * 0.5, 0, w + 1.4, podiumH, d + 1.4, { color: trimColor, kind: 'stone', ao: 0.88 })

  // Roof parapet & cap
  b.box(0, h + 0.45, 0, w + 0.6, 0.9, d + 0.6, { color: roofColor, kind: 'tar', ao: 0.92 })

  // Architectural details by height & style
  if (isSapphire) {
    // Istanbul Sapphire: stepped bronze-gold glass crown + observation deck + spire + red beacon
    b.box(0, h * 0.66, 0, w + 0.7, 2.2, d + 0.7, { color: 0xdf9c62, kind: 'iron', ao: 0.95 })
    b.box(0, h * 0.33, 0, w + 0.7, 2.2, d + 0.7, { color: 0xdf9c62, kind: 'iron', ao: 0.95 })
    // Observation rim
    b.box(0, h + 1.6, 0, w * 0.92, 1.4, d * 0.92, { color: 0x5a76a3, kind: 'glass', ao: 0.98 })
    // Corner spire masts (offset so spawn center [0, 261.2, 0] stays completely clear!)
    const sx = w * 0.36, sz = d * 0.36
    b.rod([sx, h + 1, sz], [sx, h + 28, sz], 0.55, { color: 0x30344d, kind: 'iron' }, 6, 0.12)
    b.rod([-sx, h + 1, sz], [-sx, h + 20, sz], 0.45, { color: 0x30344d, kind: 'iron' }, 6, 0.1)
    lights.box(sx, h + 28.4, sz, 1.4, 1.4, 1.4, { color: 0xff4638, kind: 'light', glow: 2.6 })
    lights.box(-sx, h + 20.4, sz, 1.1, 1.1, 1.1, { color: 0xff4638, kind: 'light', glow: 2.2 })
    // Warm golden crown glow band
    lights.box(0, h - 2.5, 0, w + 0.4, 1.6, d + 0.4, { color: 0xffd08a, kind: 'light', glow: 1.45 })
  } else if (h >= 95) {
    // Tall Istanbul skyscrapers: stepped mechanical crown, vertical mullions, glowing sunset bands & aviation beacon
    const crownH = 6 + rand() * 10
    b.box(0, h + crownH * 0.5, 0, w * 0.68, crownH, d * 0.68, { color: trimColor, kind: 'iron', ao: 0.94 })
    if (h >= 130) {
      const spireH = 12 + rand() * 20
      b.rod([0, h + crownH, 0], [0, h + crownH + spireH, 0], 0.42, { color: 0x2c3048, kind: 'iron' }, 6, 0.08)
      lights.box(0, h + crownH + spireH + 0.6, 0, 1.2, 1.2, 1.2, { color: 0xff4234, kind: 'light', glow: 2.4 })
    }
    // Horizontal sunset-lit floor belt bands
    const bands = Math.min(6, Math.floor(h / 28))
    for (let i = 1; i <= bands; i++) {
      const by = (h * i) / (bands + 1)
      b.box(0, by, 0, w + 0.5, 1.3, d + 0.5, { color: trimColor, kind: 'iron', ao: 0.9 })
    }
  } else if (h >= 34) {
    // Mid-rise plazas: rooftop mechanical room
    b.box(w * 0.14, h + 2.1, -d * 0.12, w * 0.34, 3.6, d * 0.32, { color: trimColor, kind: 'zinc', ao: 0.9 })
  }

  // Lit warm sunset office/apartment window bands on facades
  const floors = Math.min(18, Math.max(2, Math.floor(h / 10)))
  const litStep = h > 100 ? 2 : 3
  for (let f = 1; f < floors; f += litStep) {
    if (rand() > 0.55) continue
    const wy = 6 + (f / floors) * (h - 10)
    const wc = WINDOW_GLOW[Math.floor(rand() * WINDOW_GLOW.length)]
    const glow = isGlass || isCrystal || isSapphire ? 1.15 : 0.85
    const bandH = isGlass || isCrystal || isSapphire ? 1.5 : 1.1
    const spanW = w * (0.45 + rand() * 0.42)
    const spanD = d * (0.45 + rand() * 0.42)
    const offX = (rand() - 0.5) * (w - spanW) * 0.7
    const offZ = (rand() - 0.5) * (d - spanD) * 0.7
    lights.box(offX, wy, d * 0.5 + 0.08, spanW, bandH, 0.12, { color: wc, kind: 'light', glow })
    lights.box(offX, wy, -d * 0.5 - 0.08, spanW, bandH, 0.12, { color: wc, kind: 'light', glow })
    if (rand() > 0.35) {
      lights.box(w * 0.5 + 0.08, wy, offZ, 0.12, bandH, spanD, { color: wc, kind: 'light', glow })
      lights.box(-w * 0.5 - 0.08, wy, offZ, 0.12, bandH, spanD, { color: wc, kind: 'light', glow })
    }
  }

  b.pop()
  lights.pop()
}

function addBosphorusVista(b, lights) {
  // Shimmering Bosphorus strait along the eastern horizon (x > 1650)
  b.box(3100, -14, 650, 2900, 1.2, 9200, { color: 0x3b4870, kind: 'glass', ao: 0.96 })
  // Distant Anatolian hills silhouette across the Bosphorus
  b.box(4600, 26, 650, 820, 76, 9200, { color: 0x3a2e4d, kind: 'stone', ao: 0.92 })

  // Iconic Bosphorus suspension bridge (FSM / 15 Temmuz silhouette) spanning east across the water
  const bz = -1050
  const deckY = 66
  const towerH = 175
  const t1 = 1920, t2 = 3020
  // Bridge deck
  b.box(2470, deckY, bz, 1950, 4.5, 34, { color: 0x454663, kind: 'iron', ao: 0.95 })
  // Twin twin-leg suspension towers
  for (const tx of [t1, t2]) {
    for (const tz of [bz - 16, bz + 16]) {
      b.box(tx, towerH * 0.5, tz, 9, towerH, 8, { color: 0xd9a88c, kind: 'iron', ao: 0.96 })
    }
    b.box(tx, towerH - 8, bz, 8, 7, 36, { color: 0xd9a88c, kind: 'iron', ao: 0.96 })
    b.box(tx, deckY + 42, bz, 7, 5, 36, { color: 0xd9a88c, kind: 'iron', ao: 0.94 })
    lights.box(tx, towerH + 3, bz - 16, 2.2, 2.2, 2.2, { color: 0xff493b, kind: 'light', glow: 2.6 })
    lights.box(tx, towerH + 3, bz + 16, 2.2, 2.2, 2.2, { color: 0xff493b, kind: 'light', glow: 2.6 })
  }
  // Catenary cables and sunset deck lights
  const steps = 16
  for (let i = 0; i < steps; i++) {
    const u0 = i / steps, u1 = (i + 1) / steps
    const x0 = t1 + (t2 - t1) * u0, x1 = t1 + (t2 - t1) * u1
    const y0 = deckY + 12 + (towerH - deckY - 14) * Math.pow(2 * u0 - 1, 2)
    const y1 = deckY + 12 + (towerH - deckY - 14) * Math.pow(2 * u1 - 1, 2)
    for (const tz of [bz - 15, bz + 15]) {
      b.rod([x0, y0, tz], [x1, y1, tz], 0.95, { color: 0x2c3048, kind: 'iron' }, 5)
      lights.box((x0 + x1) * 0.5, (y0 + y1) * 0.5, tz, 1.4, 1.4, 1.4, { color: 0xffc67c, kind: 'light', glow: 1.9 })
    }
  }
}

export async function istanbul(ctx, progress) {
  choose(istanbulCourse)
  const rand = rng(14532026)
  const pigments = palette(ctx)
  const { bounds, buildings, roads, parks } = cityData

  // Playable wind edges around the Levent – Maslak skyscraper corridor
  ctx.edges = [
    ['x', bounds.xMin + 20, 1],
    ['x', bounds.xMax - 20, -1],
    ['z', bounds.zMin + 20, 1],
    ['z', bounds.zMax - 20, -1]
  ]
  // Spawn atop Istanbul Sapphire (261m), looking south down Büyükdere Caddesi
  ctx.summit = { position: [0, 261.2, 0], yaw: 0 }
  ctx.placedSounds = false
  ctx.crossing = false
  ctx.borough = false

  // 1. Ground plane, Büyükdere avenues, and green parks
  const ground = new Batch()
  ground.box(300, -1.5, 650, 3200, 3, 6400, { color: 0x3b3347, kind: 'asphalt', ao: 0.94 })

  // Main Büyükdere Caddesi boulevard ribbon
  for (const [width, pts] of roads) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1]
      const len = Math.hypot(x1 - x0, z1 - z0)
      if (len < 4) continue
      const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5
      const yaw = -Math.atan2(z1 - z0, x1 - x0)
      ground.box(mx, 0.08, mz, len + 2, 0.16, width, { color: 0x2c2638, kind: 'asphalt', ao: 0.9 }, yaw)
      if (width >= 18) {
        ground.box(mx, 0.18, mz, len, 0.04, 0.9, { color: 0xd99b6a, kind: 'paint', ao: 0.96 }, yaw)
      }
    }
  }

  // Real OSM parks & painterly trees
  for (const [px, pz, pw, pd, pyaw] of parks) {
    ground.box(px, 0.18, pz, pw, 0.32, pd, { color: 0x456352, kind: 'leaf', ao: 0.92 }, pyaw)
    const count = Math.min(10, Math.max(3, Math.floor((pw * pd) / 1400)))
    for (let t = 0; t < count; t++) {
      const tx = px + (rand() - 0.5) * pw * 0.72
      const tz = pz + (rand() - 0.5) * pd * 0.72
      const r = 3.2 + rand() * 3.2
      const tc = TREE_PALETTE[Math.floor(rand() * TREE_PALETTE.length)]
      ground.rod([tx, 0.3, tz], [tx, 4.2, tz], 0.45, { color: 0x5c3e39, kind: 'wood' }, 5)
      ground.box(tx, 5.2 + r * 0.4, tz, r * 1.9, r * 1.6, r * 1.9, { color: tc, kind: 'leaf', ao: 0.9 }, rand() * 3)
    }
  }
  ground.build(ctx, { name: 'Istanbul · ground', side: FrontSide })
  if (progress) await progress(0.25)

  // 2. Real Istanbul Levent – Maslak skyscrapers & blocks (batched in chunks for fast upload)
  const lights = new Batch()
  const towers = []
  const chunkSize = 400
  for (let start = 0; start < buildings.length; start += chunkSize) {
    const batch = new Batch()
    const end = Math.min(buildings.length, start + chunkSize)
    for (let i = start; i < end; i++) {
      const [x, z, w, d, h, yaw, style] = buildings[i]
      addBuilding(batch, lights, x, z, w, d, h, yaw, style, rand)
      ctx.solid(x, 0, z, w, h, d, { yaw, tag: 'building', grip: true, roof: true })
      if (h >= 24) towers.push({ x, y: 0, z, w, h, d, yaw })
    }
    batch.build(ctx, { name: 'Istanbul · towers ' + start, side: FrontSide })
    if (progress) await progress(0.25 + 0.55 * (end / buildings.length))
  }

  // 3. Bosphorus sunset water & iconic suspension bridge skyline
  const vista = new Batch()
  addBosphorusVista(vista, lights)
  vista.build(ctx, { name: 'Istanbul · Bosphorus', side: FrontSide })
  lights.build(ctx, { name: 'Istanbul · lights', side: FrontSide })

  ctx.towers = towers
  pack(ctx)
  if (ctx.pads) pack(ctx, { loose: true })
  pigments?.add()
  pigments?.finish()
  ctx.prime?.()
  release(ctx)
  if (progress) await progress(1)
  await ctx.step('baked')
  ctx.finish()
}
