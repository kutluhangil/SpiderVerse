// Universal Manhattan-grade city tile compiler (format VERSION = 3).
// Converts standardized GeoJSON (buildings, streets, parks, shore + config.json)
// into SpiderVerse's 256 m streamed binary tiles (t{i}_{j}.bin, far.bin, base.bin,
// index.json, plan.json) consumable directly by src/island/.
//
// Usage:
//   CITY_RAW=assets/city-raw/<city> node tools/cities/compile.mjs --out data/cities/<city>
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gzipSync, constants } from 'node:zlib'
import { createHash } from 'node:crypto'
import { frame, tangent, gridBearing } from '../island/project.mjs'
import { area, perimeter, centroid, reverse, simplify, clean, inside } from '../../src/island/polygon.js'
import { encodeTile, encodeFar, encodeBase, TILE, PARTY, VERSION, FACES } from '../../src/island/format.js'
import { classify, families, hash, SMALL } from '../../src/island/classify.js'
import { buildCityPlan } from './build-plan.mjs'

const root = process.env.CITY_RAW
if (!root || process.argv.includes('--help')) {
  console.log('Usage: CITY_RAW=assets/city-raw/<city> node tools/cities/compile.mjs --out data/cities/<city>')
  process.exit(root ? 0 : 1)
}

const outArg = process.argv.indexOf('--out')
const out = resolve(outArg > 0 ? process.argv[outArg + 1] : 'data/cities/world')

const readGeo = name => {
  const p = join(root, name + '.geojson')
  if (!existsSync(p)) return []
  return JSON.parse(readFileSync(p, 'utf8')).features || []
}
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'))

const [lon0, lat0] = config.origin // [lon, lat]
const stats = { dropped: {}, kept: 0 }
const drop = reason => { stats.dropped[reason] = (stats.dropped[reason] || 0) + 1 }

console.time('compile:' + config.id)
const buildingFeatures = readGeo('buildings')
const streetFeatures = readGeo('streets')
const parkFeatures = readGeo('parks')
const shoreFeatures = readGeo('shore')

// 1. Metric frame centered at city origin (x = grid up/north, z = across/east or rotated by bearing)
const plane = tangent(lon0, lat0)
let bearing = 0
if (typeof config.bearingDeg === 'number') {
  bearing = (config.bearingDeg * Math.PI) / 180
} else if (config.autoBearing && buildingFeatures.length) {
  const sample = buildingFeatures.slice(0, 4000).flatMap(f => {
    const geom = f.geometry
    if (!geom) return []
    const polys = geom.type === 'MultiPolygon' ? geom.coordinates : geom.type === 'Polygon' ? [geom.coordinates] : []
    return polys.map(p => p[0].flatMap(([lon, lat]) => plane(lon, lat)))
  })
  bearing = gridBearing(sample)
  if (bearing > Math.PI / 4) bearing -= Math.PI / 2
}
const project = frame(lon0, lat0, bearing, [0, 0])

// Subdivide long edges so quantise() Int16 deltas never overflow (2000 m cap; keep <= 250 m per segment)
function subdivideRing(pts, maxStep = 220) {
  const out = []
  for (let i = 0; i < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1]
    const n = (i + 2) % pts.length
    const bx = pts[n], bz = pts[n + 1]
    const d = Math.hypot(bx - ax, bz - az)
    const steps = Math.max(1, Math.ceil(d / maxStep))
    for (let s = 0; s < steps; s++) {
      out.push(ax + ((bx - ax) * s) / steps, az + ((bz - az) * s) / steps)
    }
  }
  return out
}

const ring = coords => {
  if (!Array.isArray(coords) || coords.length < 3) return []
  const last = coords.at(-1), first = coords[0]
  const trimmed = last[0] === first[0] && last[1] === first[1] ? coords.slice(0, -1) : coords
  return trimmed.flatMap(([lon, lat]) => project(lon, lat))
}

function asPolygons(geom) {
  if (!geom) return []
  if (geom.type === 'Polygon') return [geom.coordinates]
  if (geom.type === 'MultiPolygon') return geom.coordinates
  return []
}

function asLines(geom) {
  if (!geom) return []
  if (geom.type === 'LineString') return [geom.coordinates]
  if (geom.type === 'MultiLineString') return geom.coordinates
  return []
}

// 2. Land polygons (from shore.geojson or computed city bounds)
let landPolys = []
for (const f of shoreFeatures) {
  for (const poly of asPolygons(f.geometry)) {
    const rings = poly.map((r, k) => {
      const s = clean(simplify(ring(r), 1.5), 0.6, 0.01)
      if (s.length < 6) return []
      const oriented = (area(s) > 0) === (k === 0) ? s : reverse(s)
      return subdivideRing(oriented, 240)
    }).filter(r => r.length >= 6)
    if (rings.length && Math.abs(area(rings[0])) > 10000) landPolys.push(rings)
  }
}

const [bx0, bz0, bx1, bz1] = config.bounds || [-3000, -3000, 3000, 3000]
if (!landPolys.length) {
  // Default rectangular land plate matching city bounds (positive area winding)
  const rect = subdivideRing([bx0, bz0, bx1, bz0, bx1, bz1, bx0, bz1], 240)
  landPolys = [[area(rect) > 0 ? rect : reverse(rect)]]
}

const onLand = (x, z) =>
  x >= bx0 && x <= bx1 && z >= bz0 && z <= bz1 && landPolys.some(rings => inside(rings, x, z))

let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
for (const rings of landPolys) {
  const r = rings[0]
  for (let i = 0; i < r.length; i += 2) {
    x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i])
    z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1])
  }
}
x0 = Math.max(x0, bx0); x1 = Math.min(x1, bx1)
z0 = Math.max(z0, bz0); z1 = Math.min(z1, bz1)
const middle = [Math.round((x0 + x1) / 2), Math.round((z0 + z1) / 2)]

// 3. Buildings
const buildings = []
for (const f of buildingFeatures) {
  const p = f.properties || {}
  const floors = Number(p.floors || p.num_floors || 0) || 0
  let height = Number(p.height_m || p.height || 0) || 0
  if (!(height > 0) && floors > 0) height = floors * 3.6 + 1.5
  if (!(height >= 2.5)) { drop('no height'); continue }
  height = Math.min(950, height)
  const year = Number(p.year || 0) || 0
  const cls = String(p.bldg_class || p.cls || (height >= 70 ? 'O4' : '')).slice(0, 2)
  const landuse = Number(p.landuse || (height >= 45 ? 5 : 2)) || 0
  const bin = Number(p.bin || 0) || 0

  asPolygons(f.geometry).forEach((polygon, part) => {
    let rings = polygon.map(ring).filter(r => r.length >= 6)
    if (!rings.length) return drop('empty')
    const outer = rings[0]
    const [mx, mz] = centroid(outer)
    if (!onLand(mx, mz)) return drop('out of bounds')
    const size = Math.abs(area(outer))
    if (size < 14 || (2 * size) / perimeter(outer) < 0.85) return drop('sliver')

    rings = rings.map((r, k) => {
      let s = r
      for (let tol = 0.5; ; tol *= 2) {
        s = clean(simplify(r, tol), 0.3, 0.02)
        if (s.length <= 96 || tol > 8) break
      }
      const oriented = (area(s) > 0) === (k === 0) ? s : reverse(s)
      return subdivideRing(oriented, 180)
    })
    rings = [rings[0], ...rings.slice(1).filter(r => r.length >= 6 && Math.abs(area(r)) >= 80)]
    if (rings[0].length < 6) return drop('degenerate')

    const id = hash((p.id || bin || 'b') + ':' + part + ':' + Math.round(mx) + ':' + Math.round(mz))
    const b = {
      id,
      bin,
      height,
      ground: Number(p.ground || 0) || 0,
      floors: floors || Math.max(1, Math.round(height / 3.6)),
      year: year > 1500 && year < 2100 ? year : (height >= 55 ? 2005 : 1975),
      cls,
      landuse,
      area: size,
      rings,
      cx: mx,
      cz: mz,
      flags: p.origin ? 1 : 0,
      hist: ''
    }
    b.family = classify(b)
    buildings.push(b)
  })
}

// 4. Party walls (shared edges within 0.7 m)
{
  const CELL = 16, grid = new Map()
  const key = (i, j) => i * 100003 + j
  buildings.forEach((b, index) => {
    b.edges = b.rings.map(r => new Uint8Array(r.length / 2))
    b.rings.forEach((r, ri) => {
      for (let k = 0, n = r.length / 2; k < n; k++) {
        const ax = r[2 * k], az = r[2 * k + 1], bx = r[2 * ((k + 1) % n)], bz = r[2 * ((k + 1) % n) + 1]
        for (let i = Math.floor(Math.min(ax, bx) / CELL); i <= Math.floor(Math.max(ax, bx) / CELL); i++)
          for (let j = Math.floor(Math.min(az, bz) / CELL); j <= Math.floor(Math.max(az, bz) / CELL); j++) {
            const k2 = key(i, j)
            if (!grid.has(k2)) grid.set(k2, [])
            grid.get(k2).push([index, ri, k, ax, az, bx, bz])
          }
      }
    })
  })
  buildings.forEach((b, index) => b.rings.forEach((r, ri) => {
    for (let k = 0, n = r.length / 2; k < n; k++) {
      const ax = r[2 * k], az = r[2 * k + 1], bx = r[2 * ((k + 1) % n)], bz = r[2 * ((k + 1) % n) + 1]
      const len = Math.hypot(bx - ax, bz - az)
      if (len < 0.5) continue
      const ux = (bx - ax) / len, uz = (bz - az) / len
      const seen = new Set(), spans = []
      for (let i = Math.floor(Math.min(ax, bx) / CELL); i <= Math.floor(Math.max(ax, bx) / CELL); i++)
        for (let j = Math.floor(Math.min(az, bz) / CELL); j <= Math.floor(Math.max(az, bz) / CELL); j++)
          for (const e of grid.get(key(i, j)) || []) {
            if (e[0] === index) continue
            const tag = e[0] + ':' + e[1] + ':' + e[2]
            if (seen.has(tag)) continue
            seen.add(tag)
            const [, , , px, pz, qx, qz] = e
            const l2 = Math.hypot(qx - px, qz - pz)
            if (l2 < 0.3 || ((qx - px) * ux + (qz - pz) * uz) / l2 > -0.97) continue
            const dp = Math.abs((px - ax) * uz - (pz - az) * ux)
            const dq = Math.abs((qx - ax) * uz - (qz - az) * ux)
            if (dp > 0.7 || dq > 0.7) continue
            const s = Math.max(0, Math.min((px - ax) * ux + (pz - az) * uz, (qx - ax) * ux + (qz - az) * uz))
            const t = Math.min(len, Math.max((px - ax) * ux + (pz - az) * uz, (qx - ax) * ux + (qz - az) * uz))
            if (t > s) spans.push([s, t])
          }
      spans.sort((a, c) => a[0] - c[0])
      let covered = 0, end = 0
      for (const [s, t] of spans) {
        if (t <= end) continue
        covered += t - Math.max(s, end)
        end = t
      }
      if (covered > 0.6 * len) b.edges[ri][k] |= PARTY
    }
  }))
}

// 5. Streets
const streets = []
for (const f of streetFeatures) {
  const p = f.properties || {}
  const kind = Number(p.kind || 1)
  const width = Number(p.width_m || p.width || 9.5)
  const oneway = Number(p.oneway || 0)
  const name = String(p.name || '')
  for (const line of asLines(f.geometry)) {
    const rawPts = line.flatMap(([lon, lat]) => project(lon, lat))
    if (rawPts.length < 4) continue
    const mid = Math.floor(rawPts.length / 4) * 2
    // Keep streets if at least one endpoint or midpoint lies inside bbox bounds on land (bridges cross water!).
    const ax = rawPts[0], az = rawPts[1], bx = rawPts[rawPts.length - 2], bz = rawPts[rawPts.length - 1]
    if (!onLand(rawPts[mid], rawPts[mid + 1]) && !onLand(ax, az) && !onLand(bx, bz)) continue
    streets.push({ kind, width, oneway, name, points: rawPts, cx: rawPts[mid], cz: rawPts[mid + 1] })
  }
}

// 6. Base: land polygons (kind 0) + parks (kind 1)
const base = landPolys.map(rings => ({ kind: 0, rings }))
const parkMeta = []
let parkCount = 0
for (const f of parkFeatures) {
  for (const poly of asPolygons(f.geometry)) {
    const rings = poly.map((r, k) => {
      const s = clean(simplify(ring(r), 1.2), 0.5, 0.01)
      if (s.length < 6) return []
      const oriented = (area(s) > 0) === (k === 0) ? s : reverse(s)
      return subdivideRing(oriented, 200)
    }).filter(r => r.length >= 6)
    if (!rings.length || Math.abs(area(rings[0])) < 1500) continue
    const [mx, mz] = centroid(rings[0])
    if (!onLand(mx, mz)) continue
    let px0 = Infinity, pz0 = Infinity, px1 = -Infinity, pz1 = -Infinity
    for (let k = 0; k < rings[0].length; k += 2) {
      px0 = Math.min(px0, rings[0][k]); px1 = Math.max(px1, rings[0][k])
      pz0 = Math.min(pz0, rings[0][k + 1]); pz1 = Math.max(pz1, rings[0][k + 1])
    }
    base.push({ kind: 1, rings })
    parkMeta.push({ name: f.properties?.name || '', x0: px0, z0: pz0, x1: px1, z1: pz1 })
    parkCount++
  }
}

// 7. Street frontage faces (median distance from centreline to building walls)
const EDGE_CELL = 32, edgeGrid = new Map()
for (const b of buildings) for (const r of b.rings) for (let k = 0; k < r.length; k += 2) {
  const n = (k + 2) % r.length, ax = r[k], az = r[k + 1], bx = r[n], bz = r[n + 1]
  for (let i = Math.floor(Math.min(ax, bx) / EDGE_CELL); i <= Math.floor(Math.max(ax, bx) / EDGE_CELL); i++)
    for (let j = Math.floor(Math.min(az, bz) / EDGE_CELL); j <= Math.floor(Math.max(az, bz) / EDGE_CELL); j++) {
      const key = i + ',' + j
      if (!edgeGrid.has(key)) edgeGrid.set(key, [])
      edgeGrid.get(key).push(ax, az, bx, bz)
    }
}
function cast(x, z, dx, dz) {
  let best = Infinity
  const seen = new Set()
  const ex = x + dx * FACES, ez = z + dz * FACES
  for (let i = Math.floor(Math.min(x, ex) / EDGE_CELL); i <= Math.floor(Math.max(x, ex) / EDGE_CELL); i++)
    for (let j = Math.floor(Math.min(z, ez) / EDGE_CELL); j <= Math.floor(Math.max(z, ez) / EDGE_CELL); j++) {
      const list = edgeGrid.get(i + ',' + j)
      if (!list || seen.has(list)) continue
      seen.add(list)
      for (let k = 0; k < list.length; k += 4) {
        const ax = list[k], az = list[k + 1], sx = list[k + 2] - ax, sz = list[k + 3] - az
        const den = dx * sz - dz * sx
        if (Math.abs(den) < 1e-9) continue
        const t = ((ax - x) * sz - (az - z) * sx) / den
        const u = ((ax - x) * dz - (az - z) * dx) / den
        if (t > 0 && t < best && u >= 0 && u <= 1) best = t
      }
    }
  return best <= FACES ? best : 0
}
const median = list => (list.length ? list.sort((a, b) => a - b)[list.length >> 1] : 0)
function streetFaces(points) {
  const sides = [[], []]
  let samples = 0
  for (let k = 0; k + 3 < points.length; k += 2) {
    const ax = points[k], az = points[k + 1], bx = points[k + 2], bz = points[k + 3]
    const length = Math.hypot(bx - ax, bz - az)
    if (length < 1) continue
    const dx = (bx - ax) / length, dz = (bz - az) / length
    for (let d = Math.min(8, length / 2); d < length - 4 || d === length / 2; d += 15) {
      const x = ax + dx * d, z = az + dz * d
      samples++
      const left = cast(x, z, dz, -dx), right = cast(x, z, -dz, dx)
      if (left) sides[0].push(left)
      if (right) sides[1].push(right)
      if (d === length / 2) break
    }
  }
  return sides.map(list => (list.length * 3 >= samples ? median(list) : 0))
}
for (const s of streets) s.faces = streetFaces(s.points)

// 8. Tile slicing (256 m × 256 m)
const tileOf = (x, z) => [Math.floor(x / TILE), Math.floor(z / TILE)]
const i0 = Math.floor(x0 / TILE), j0 = Math.floor(z0 / TILE)
const cols = Math.floor(x1 / TILE) - i0 + 1, rows = Math.floor(z1 / TILE) - j0 + 1
const tiles = new Map(), spill = []
const tileFor = (x, z) => {
  const [i, j] = tileOf(x, z), k = i + ',' + j
  if (!tiles.has(k)) tiles.set(k, { i, j, buildings: [], streets: [] })
  return tiles.get(k)
}
for (const b of buildings) tileFor(b.cx, b.cz).buildings.push(b)

function near(points, i, j, reach) {
  const X0 = i * TILE - reach, X1 = i * TILE + TILE + reach
  const Z0 = j * TILE - reach, Z1 = j * TILE + TILE + reach
  for (let k = 0; k + 3 < points.length; k += 2) {
    const steps = Math.max(1, Math.ceil(Math.hypot(points[k + 2] - points[k], points[k + 3] - points[k + 1]) / 8))
    for (let q = 0; q <= steps; q++) {
      const x = points[k] + ((points[k + 2] - points[k]) * q) / steps
      const z = points[k + 1] + ((points[k + 3] - points[k + 1]) * q) / steps
      if (x >= X0 && x <= X1 && z >= Z0 && z <= Z1) return true
    }
  }
  return false
}

function pieces(points, i, j, reach) {
  const X0 = i * TILE - reach, X1 = i * TILE + TILE + reach
  const Z0 = j * TILE - reach, Z1 = j * TILE + TILE + reach
  const dense = [], corner = []
  for (let k = 0; k + 3 < points.length; k += 2) {
    const steps = Math.max(1, Math.ceil(Math.hypot(points[k + 2] - points[k], points[k + 3] - points[k + 1]) / 8))
    for (let q = k ? 1 : 0; q <= steps; q++) {
      dense.push([
        points[k] + ((points[k + 2] - points[k]) * q) / steps,
        points[k + 1] + ((points[k + 3] - points[k + 1]) * q) / steps
      ])
      corner.push(q === 0 || q === steps)
    }
  }
  const inBox = dense.map(([x, z]) => x >= X0 && x <= X1 && z >= Z0 && z <= Z1)
  const outList = []
  let run = null
  dense.forEach((p, k) => {
    const keep = inBox[k] || inBox[k - 1] || inBox[k + 1]
    if (!keep) { run = null; return }
    if (!run) outList.push(run = [])
    const ends = !inBox[k - 1] || !inBox[k + 1] || !inBox[k]
    if (corner[k] || ends) run.push(p[0], p[1])
  })
  return outList.filter(r => r.length >= 4)
}

for (const s of streets) {
  const own = tileFor(s.cx, s.cz)
  own.streets.push(s)
  let sx0 = Infinity, sx1 = -Infinity, sz0 = Infinity, sz1 = -Infinity
  for (let k = 0; k < s.points.length; k += 2) {
    sx0 = Math.min(sx0, s.points[k]); sx1 = Math.max(sx1, s.points[k])
    sz0 = Math.min(sz0, s.points[k + 1]); sz1 = Math.max(sz1, s.points[k + 1])
  }
  for (let i = Math.floor((sx0 - 30) / TILE); i <= Math.floor((sx1 + 30) / TILE); i++)
    for (let j = Math.floor((sz0 - 30) / TILE); j <= Math.floor((sz1 + 30) / TILE); j++) {
      if ((i === own.i && j === own.j) || !near(s.points, i, j, 30)) continue
      const t = tiles.get(i + ',' + j)
      if (t) t.streets.push({ ...s, own: false })
      else spill.push([i, j, s])
    }
}
for (const [i, j, s] of spill) tiles.get(i + ',' + j)?.streets.push({ ...s, own: false })

if (existsSync(out)) rmSync(out, { recursive: true })
mkdirSync(out, { recursive: true })
const hashName = (prefix, bytes) =>
  prefix + '-' + createHash('sha256').update(bytes).digest('hex').slice(0, 10) + '.bin'
const zip = bytes => gzipSync(bytes, { level: constants.Z_BEST_COMPRESSION })

const entries = []
let tileBytes = 0, largest = 0
for (const t of [...tiles.values()].sort((a, b) => a.i - b.i || a.j - b.j)) {
  t.buildings.sort((a, b) => b.height - a.height)
  const tileStreets = t.streets.flatMap(s =>
    pieces(s.points, t.i, t.j, 60).map(pts => ({ ...s, points: clean(simplify(pts, 1), 0.5, 0) }))
  ).filter(s => s.points.length >= 4)
  const bytes = encodeTile(t.i, t.j, t.buildings, tileStreets)
  const packed = zip(bytes), file = hashName('t' + t.i + '_' + t.j, packed)
  writeFileSync(join(out, file), packed)
  tileBytes += packed.length
  largest = Math.max(largest, packed.length)
  entries.push([t.i, t.j, file, packed.length, t.buildings.length, Math.round(Math.max(0, ...t.buildings.map(b => b.height)))])
}

// 9. Far outlines
const far = []
for (const b of buildings) {
  if (b.height < 6 || b.family === SMALL) continue
  let r = b.rings[0]
  for (let tol = 1.5; r.length > 24; tol *= 1.6) r = clean(simplify(b.rings[0], tol), 1, 0.05)
  if (r.length < 6) continue
  if (area(r) < 0) r = reverse(r)
  const [i, j] = tileOf(b.cx, b.cz)
  far.push({ id: b.id, bin: b.bin, height: b.height, family: b.family, floors: b.floors, ring: r, tile: (i - i0) + (j - j0) * cols })
}
far.sort((a, b) => b.height - a.height)
const farBytes = zip(encodeFar(middle, far)), farFile = hashName('far', farBytes)
writeFileSync(join(out, farFile), farBytes)

// 10. Base (land + parks)
const baseBytes = zip(encodeBase(middle, base)), baseFile = hashName('base', baseBytes)
writeFileSync(join(out, baseFile), baseBytes)

// 11. Full PLAN_VERSION = 3 street/junction/block/shore/park/zone plan
const bands = config.bands || [{ name: config.label || config.id, from: -Infinity }]
const bounds = [x0, z0, x1, z1].map(Math.round)
const plan = buildCityPlan({
  rawStreets: streets,
  landPolys,
  parks: parkMeta,
  bounds,
  bands,
  zones: config.zones || [],
  project,
  maxStreets: config.maxStreets || 8500
})
const planJson = JSON.stringify(plan)
writeFileSync(join(out, 'plan.json'), planJson)

// 11b. Backdrop.json (real simplified surrounding landmass minus major water)
const outerFeatures = readGeo('outer-land')
const outerPolys = []
for (const f of outerFeatures) {
  for (const poly of asPolygons(f.geometry)) {
    const rings = poly.map((r, k) => {
      const s = clean(simplify(ring(r), 15), 6, 0.02)
      if (s.length < 6) return []
      const oriented = (area(s) > 0) === (k === 0) ? s : reverse(s)
      return oriented.map(v => Math.round(v))
    }).filter(r => r.length >= 6)
    if (rings.length && Math.abs(area(rings[0])) > 50000) outerPolys.push(rings)
  }
}
writeFileSync(join(out, 'backdrop.json'), JSON.stringify({ polys: outerPolys }))

// 12. Index.json
const originBldg = buildings.find(b => b.flags & 1) || buildings.reduce((best, b) =>
  Math.hypot(b.cx, b.cz) < 120 && (!best || b.height > best.height) ? b : best, null)

const maxH = buildings.reduce((m, b) => Math.max(m, b.height), 0)
const index = {
  format: VERSION,
  tile: TILE,
  city: config.id,
  frame: { origin: [lon0, lat0], bearing: +(bearing * 180 / Math.PI).toFixed(3), shift: [0, 0] },
  grid: { i0, j0, cols, rows },
  bounds,
  origin: originBldg ? { height: +Math.max(originBldg.height, maxH * 0.5).toFixed(1), id: originBldg.id } : { height: Math.round(maxH || 200), id: 0 },
  bands,
  families,
  files: { far: farFile, base: baseFile },
  tiles: entries,
  sources: config.sources || [],
  counts: { buildings: buildings.length, far: far.length, streets: streets.length, parks: parkCount, landPolys: landPolys.length, maxHeight: Math.round(maxH) }
}
writeFileSync(join(out, 'index.json'), JSON.stringify(index))
console.timeEnd('compile:' + config.id)

const top10 = [...buildings].sort((a, b) => b.height - a.height).slice(0, 10).map(b => `${Math.round(b.height)}m`)
const total = tileBytes + farBytes.length + baseBytes.length + planJson.length
console.log(JSON.stringify({
  city: config.id,
  buildings: buildings.length,
  dropped: stats.dropped,
  tiles: entries.length,
  landPolys: landPolys.length,
  outerPolys: outerPolys.length,
  streets: streets.length,
  plan: {
    streets: plan.streets.rows.length,
    junctions: plan.junctions.rows.length,
    blocks: plan.blocks.rows.length,
    shore: plan.shore.rows.length,
    parks: plan.parks.rows.length,
    zones: plan.zones.rows.length,
    mb: +(planJson.length / (1024 * 1024)).toFixed(2)
  },
  parks: parkCount,
  top10,
  largestTileKB: +(largest / 1024).toFixed(1),
  totalMB: +(total / (1024 * 1024)).toFixed(2)
}, null, 2))
