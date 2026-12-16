// Distant horizon backdrop & painted waterfront for world cities.
// Eliminates the abrupt cliff-into-void edge past index.bounds by:
//   1. Laying a continuous outer ground plate (from backdrop.json's real
//      simplified surrounding landmass minus oceans/lakes, or default outer
//      bands honoring openWater sides).
//   2. Generating distant painterly city blocks (fillLots + buildFarBlocks)
//      off the main thread in the tile worker, melting smoothly into sunset haze.
import { Mesh } from 'three'
import { Layer, lid, STREET, WATER } from '../island/build.js'
import { area } from '../island/polygon.js'

const ccw = pts => {
  if (area(pts) > 0) return pts
  const out = []
  for (let i = pts.length - 2; i >= 0; i -= 2) out.push(pts[i], pts[i + 1])
  return out
}

function defaultOuterPolys([x0, z0, x1, z1], pad, open = {}) {
  // Four framing strips around index.bounds (+X = north, +Z = east).
  const ox0 = open.south ? x0 : x0 - pad
  const ox1 = open.north ? x1 : x1 + pad
  const oz0 = open.west ? z0 : z0 - pad
  const oz1 = open.east ? z1 : z1 + pad
  const polys = []
  const rect = (a, b, c, d) => {
    if (c - a > 100 && d - b > 100) polys.push([ccw([a, b, c, b, c, d, a, d])])
  }
  if (!open.south) rect(ox0, oz0, x0 + 60, oz1)
  if (!open.north) rect(x1 - 60, oz0, ox1, oz1)
  if (!open.west) rect(x0, oz0, x1, z0 + 60)
  if (!open.east) rect(x0, z1 - 60, x1, oz1)
  return polys
}

export async function mountBackdrop({ ctx, api, index, path, cityConfig, profile, air }) {
  const opts = cityConfig?.backdrop || {}
  const pad = opts.pad ?? 5200
  let polys = null
  try {
    const res = await fetch(path('backdrop.json'))
    if (res.ok) {
      const json = await res.json()
      if (Array.isArray(json?.polys) && json.polys.length) {
        polys = json.polys.map(rings => rings.map(r => Float32Array.from(r)))
      }
    }
  } catch {
    // Optional backdrop.json; fall back to framed outer strips.
  }
  if (!polys) polys = defaultOuterPolys(index.bounds, pad, opts.openWater || {})
  if (!polys.length) return

  // Outer ground plate sits slightly below STREET so it never fights the
  // detailed inner Island · land mesh at the boundary.
  const groundLayer = new Layer()
  const y = STREET - 0.18
  for (const rings of polys) {
    const valid = rings.filter(r => r.length >= 6 && Math.abs(area(r)) >= 400)
    if (!valid.length) continue
    lid(groundLayer, valid, y, { color: [0.30, 0.28, 0.34], kind: 'asphalt' })
    for (const r of valid) {
      const n = r.length / 2
      for (let k = 0; k < n; k++) {
        const ax = r[2 * k], az = r[2 * k + 1], bx = r[2 * ((k + 1) % n)], bz = r[2 * ((k + 1) % n) + 1]
        const len = Math.hypot(bx - ax, bz - az)
        if (len < 1) continue
        groundLayer.quad([ax, WATER - 3, az], [bx, WATER - 3, bz], [bx, y, bz], [ax, y, az],
          [(bz - az) / len, 0, -(bx - ax) / len], { color: [0.42, 0.37, 0.40], kind: 'stone' })
      }
    }
  }
  const g = groundLayer.geometry()
  if (g) {
    const mat = ctx.material({ name: 'Backdrop · ground', aerial: air })
    const m = new Mesh(g, mat)
    m.name = 'Island far · backdrop ground'
    m.castShadow = false
    m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false
    m.userData.dynamic = false
    m.renderOrder = -2
    ctx.scene.add(m)
  }

  // Fill outer landmasses with simplified painted distant blocks in the worker.
  const seed = (cityConfig?.id || 'w').split('').reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 17) >>> 0
  api.build({
    kind: 'backdrop',
    cell: api.far.cell,
    inner: index.bounds,
    polys,
    bearing: ((index.frame?.bearing || 0) * Math.PI) / 180,
    heights: opts.heights ?? [10, 26],
    lot: opts.lot ?? [120, 52],
    street: opts.street ?? 24,
    tall: opts.tall ?? 0.008,
    step: ctx.low ? 2 : 1,
    seed,
    city: profile
  }).then(r => {
    for (const [geom, mat, name, sorted] of [
      [r.walls, api.far.walls, 'Backdrop · walls', r.wallCells],
      [r.decks, api.far.decks, 'Backdrop · roofs', r.deckCells]
    ]) {
      if (!geom) continue
      const mesh = new Mesh(geom, mat)
      mesh.name = name
      mesh.castShadow = false
      mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false
      mesh.userData.dynamic = false
      mesh.frustumCulled = false
      if (sorted) mesh.userData.sorted = sorted
      ctx.scene.add(mesh)
      api.far.cut?.(mesh)
    }
  }).catch(err => console.warn('City backdrop blocks:', err))
}
