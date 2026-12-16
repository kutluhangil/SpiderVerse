// Shared, mathematically clean 1-to-1 building height enrichment helpers.
// Replaces the old 30–55 m radius multi-match loops that inflated neighboring
// houses into fake twin skyscrapers.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

export function pointInRing(lon, lat, ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1]
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside
    }
  }
  return inside
}

export function pointInGeom(lon, lat, geom) {
  if (!geom) return false
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : []
  for (const poly of polys) {
    if (!poly?.[0]?.length || !pointInRing(lon, lat, poly[0])) continue
    let inHole = false
    for (let k = 1; k < poly.length; k++) {
      if (pointInRing(lon, lat, poly[k])) { inHole = true; break }
    }
    if (!inHole) return true
  }
  return false
}

export function featureCenter(geom) {
  const ring = geom?.type === 'Polygon' ? geom.coordinates?.[0] : geom?.type === 'MultiPolygon' ? geom.coordinates?.[0]?.[0] : null
  if (!ring?.length) return null
  let sx = 0, sy = 0
  for (const [x, y] of ring) { sx += x; sy += y }
  return [sx / ring.length, sy / ring.length]
}

export function approxAreaM2(geom) {
  const ring = geom?.type === 'Polygon' ? geom.coordinates?.[0] : geom?.type === 'MultiPolygon' ? geom.coordinates?.[0]?.[0] : null
  if (!ring || ring.length < 3) return 0
  const lat = ring[0][1]
  const kx = 111320 * Math.cos((lat * Math.PI) / 180), ky = 110540
  let sum = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    sum += (ring[j][0] * kx) * (ring[i][1] * ky) - (ring[i][0] * kx) * (ring[j][1] * ky)
  }
  return Math.abs(sum) * 0.5
}

export function distM(lon1, lat1, lon2, lat2) {
  const kx = 111320 * Math.cos((((lat1 + lat2) * 0.5) * Math.PI) / 180)
  return Math.hypot((lon2 - lon1) * kx, (lat2 - lat1) * 111132)
}

// Build a spatial hash grid of Overture building features by bbox (~25 m cells)
// for fast point-in-polygon + tight nearest-centroid reverse lookup.
export function indexBuildings(features, midLat) {
  const stepLat = 25 / 111132
  const stepLon = 25 / (111320 * Math.cos((midLat * Math.PI) / 180))
  const grid = new Map()
  const meta = features.map((f, idx) => {
    const geom = f.geometry
    const polys = geom?.type === 'Polygon' ? [geom.coordinates] : geom?.type === 'MultiPolygon' ? geom.coordinates : []
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const poly of polys) for (const [x, y] of poly[0] || []) {
      if (x < x0) x0 = x; if (x > x1) x1 = x
      if (y < y0) y0 = y; if (y > y1) y1 = y
    }
    const c = featureCenter(geom) || [0, 0]
    const area = approxAreaM2(geom)
    if (Number.isFinite(x0)) {
      const ix0 = Math.floor(x0 / stepLon), ix1 = Math.floor(x1 / stepLon)
      const iy0 = Math.floor(y0 / stepLat), iy1 = Math.floor(y1 / stepLat)
      for (let ix = ix0; ix <= ix1; ix++) for (let iy = iy0; iy <= iy1; iy++) {
        const k = ix * 1000003 + iy
        let list = grid.get(k)
        if (!list) grid.set(k, list = [])
        list.push(idx)
      }
    }
    return { idx, lon: c[0], lat: c[1], x0, y0, x1, y1, area }
  })
  return { features, meta, grid, stepLon, stepLat }
}

function candidates(index, lon, lat, padCells = 1) {
  const ix0 = Math.floor(lon / index.stepLon), iy0 = Math.floor(lat / index.stepLat)
  const seen = new Set(), out = []
  for (let dx = -padCells; dx <= padCells; dx++) {
    for (let dy = -padCells; dy <= padCells; dy++) {
      const list = index.grid.get((ix0 + dx) * 1000003 + (iy0 + dy))
      if (!list) continue
      for (const idx of list) {
        if (seen.has(idx)) continue
        seen.add(idx)
        out.push(idx)
      }
    }
  }
  return out
}

// Reverse-assign external height records (point -> single Overture building):
// each external point goes strictly to the ONE building containing it (or the
// single nearest centroid within maxDistM). Prevents 1 tall point from ever
// inflating neighboring low buildings.
export function assignHeightsOneToOne(features, points, {
  midLat,
  maxDistM = 8,
  overwriteOfficial = false,
  source = 'ext',
  minHeight = 2.5,
  floorHeight = 3.4,
  aggregate = 'median' // 'median' | 'closest' | 'max'
}) {
  if (!points.length || !features.length) return 0
  const index = indexBuildings(features, midLat)
  const buckets = new Map() // bldgIdx -> [{ h, d, floors, year, inside }]
  const pad = Math.max(1, Math.ceil(maxDistM / 25))
  for (const pt of points) {
    const h = Number(pt.h)
    if (!(h >= minHeight && h <= 950)) continue
    let bestIn = -1, bestInD = Infinity
    let bestNear = -1, bestNearD = maxDistM
    for (const idx of candidates(index, pt.lon, pt.lat, pad)) {
      const m = index.meta[idx]
      if (pt.lon >= m.x0 && pt.lon <= m.x1 && pt.lat >= m.y0 && pt.lat <= m.y1 && pointInGeom(pt.lon, pt.lat, features[idx].geometry)) {
        const d = distM(pt.lon, pt.lat, m.lon, m.lat)
        if (d < bestInD) { bestInD = d; bestIn = idx }
      } else if (bestIn < 0) {
        const d = distM(pt.lon, pt.lat, m.lon, m.lat)
        if (d < bestNearD) { bestNearD = d; bestNear = idx }
      }
    }
    const target = bestIn >= 0 ? bestIn : bestNear
    if (target < 0) continue
    let list = buckets.get(target)
    if (!list) buckets.set(target, list = [])
    list.push({ h, d: bestIn >= 0 ? bestInD : bestNearD, floors: Number(pt.floors) || 0, year: Number(pt.year) || 0, inside: bestIn >= 0 })
  }

  let updated = 0
  for (const [idx, list] of buckets) {
    const p = features[idx].properties
    const hasOfficial = p.h_src === 'landmark' || p.h_src === '3dbag' || p.h_src === 'plateau' || p.h_src === 'ign' || p.h_src === 'lod2'
    if (hasOfficial && !overwriteOfficial) continue
    if (!overwriteOfficial && p.h_src === 'overture' && source === 'gba') continue
    if (!overwriteOfficial && p.h_src === 'overture_floors' && source === 'gba') continue
    // Prefer inside-polygon matches over near-centroid matches.
    const ins = list.filter(x => x.inside)
    const use = ins.length ? ins : list
    let chosen
    if (aggregate === 'max') {
      chosen = use.reduce((a, b) => (b.h > a.h ? b : a))
    } else if (aggregate === 'closest') {
      chosen = use.reduce((a, b) => (b.d < a.d ? b : a))
    } else {
      const sorted = [...use].sort((a, b) => a.h - b.h)
      chosen = sorted[sorted.length >> 1]
    }
    // When overwriting Overture height with an official LiDAR/LoD2 source, trust official.
    // Never shrink a named Overture supertall (> 100 m) down to a small satellite estimate.
    if (source === 'gba' && Number(p.height_m) > 80 && chosen.h < Number(p.height_m) * 0.7) continue
    p.height_m = Math.round(chosen.h * 10) / 10
    p.floors = chosen.floors > 0 ? chosen.floors : Math.max(1, Math.round(chosen.h / floorHeight))
    if (chosen.year > 1500 && chosen.year < 2030) p.year = chosen.year
    p.h_src = source
    updated++
  }
  return updated
}

// Compute 5x5 degree TUM GlobalBuildingAtlas LoD1 tile URLs covering bbox.
export function gbaTileUrls([xmin, ymin, xmax, ymax]) {
  const fmtLon = v => (v >= 0 ? 'e' : 'w') + String(Math.abs(v)).padStart(3, '0')
  const fmtLat = v => (v >= 0 ? 'n' : 's') + String(Math.abs(v)).padStart(2, '0')
  const urls = []
  const lx0 = Math.floor(xmin / 5) * 5, lx1 = Math.floor(xmax / 5) * 5
  const ly0 = Math.floor(ymin / 5) * 5, ly1 = Math.floor(ymax / 5) * 5
  for (let lon = lx0; lon <= lx1; lon += 5) {
    for (let lat = ly0; lat <= ly1; lat += 5) {
      const name = `${fmtLon(lon)}_${fmtLat(lat + 5)}_${fmtLon(lon + 5)}_${fmtLat(lat)}.parquet`
      urls.push(`https://data.source.coop/tge-labs/globalbuildingatlas-lod1/${name}`)
    }
  }
  return urls
}

// Fetch TUM GlobalBuildingAtlas LoD1 centroids + heights for bbox via DuckDB
// (cached in assets/city-raw/<id>/gba.cache.json).
export function fetchGBAPoints(cityId, bbox, reuse = false) {
  const cachePath = resolve('assets/city-raw', cityId, 'gba.cache.json')
  if (reuse && existsSync(cachePath)) {
    return JSON.parse(readFileSync(cachePath, 'utf8'))
  }
  const [xmin, ymin, xmax, ymax] = bbox
  const urls = gbaTileUrls(bbox)
  const pts = []
  for (const url of urls) {
    try {
      const raw = execFileSync('duckdb', ['-json', '-c', `
        LOAD httpfs; LOAD spatial; SET geometry_always_xy = true;
        SELECT
          round((bbox.xmin + bbox.xmax) * 0.5, 6) AS lon,
          round((bbox.ymin + bbox.ymax) * 0.5, 6) AS lat,
          round(height, 1) AS h
        FROM read_parquet('${url}')
        WHERE bbox.xmin <= ${xmax} AND bbox.xmax >= ${xmin}
          AND bbox.ymin <= ${ymax} AND bbox.ymax >= ${ymin}
          AND height >= 2.5 AND height <= 900;
      `], { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024, timeout: 90000 })
      const rows = JSON.parse(raw || '[]')
      for (const r of rows) pts.push(r)
    } catch (err) {
      console.warn(`  GBA tile skipped (${url}):`, err.message.split('\n')[0])
    }
  }
  mkdirSync(resolve('assets/city-raw', cityId), { recursive: true })
  writeFileSync(cachePath, JSON.stringify(pts))
  return pts
}

// Strict 1-to-1 landmark matcher: assigns each preset landmark's verified
// height to AT MOST ONE building (never inflating neighbors!).
export function applyLandmarksOneToOne(features, landmarks, midLat) {
  if (!landmarks?.length) return []
  const index = indexBuildings(features, midLat)
  const claimed = new Set()
  const report = []
  for (const lm of landmarks) {
    if (lm.suppressOnly) {
      report.push({ name: lm.name, status: 'custom3d', height: lm.height })
      continue
    }
    const r = Math.min(lm.radius || 55, 85)
    const pad = Math.max(2, Math.ceil(r / 25))
    const needle = lm.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
    const tokens = needle.split(' ').filter(t => t.length >= 3)
    let best = -1, bestScore = Infinity
    for (const idx of candidates(index, lm.lon, lm.lat, pad)) {
      if (claimed.has(idx)) continue
      const m = index.meta[idx]
      const d = distM(lm.lon, lm.lat, m.lon, m.lat)
      const ins = lm.lon >= m.x0 && lm.lon <= m.x1 && lm.lat >= m.y0 && lm.lat <= m.y1 && pointInGeom(lm.lon, lm.lat, features[idx].geometry)
      if (!ins && d > r) continue
      const bname = String(features[idx].properties.name || '').toLowerCase()
      const nameHit = tokens.length && tokens.some(t => bname.includes(t))
      // Reject tiny sheds when matching skyscrapers (> 80 m) unless inside or named.
      if (lm.height >= 80 && m.area < 120 && !ins && !nameHit) continue
      // Lower score wins: name match inside > inside > name match near > largest nearby within 35 m.
      let score = d
      if (ins) score -= 200
      if (nameHit) score -= 120
      if (lm.height >= 80 && m.area >= 400) score -= 30
      if (!ins && !nameHit && d > 38) continue
      if (score < bestScore) { bestScore = score; best = idx }
    }
    if (best >= 0) {
      claimed.add(best)
      const p = features[best].properties
      const m = index.meta[best]
      if (lm.height > (Number(p.height_m) || 0) || lm.forceHeight) {
        p.height_m = lm.height
        p.floors = lm.floors || Math.round(lm.height / 3.7)
        p.h_src = 'landmark'
      }
      if (lm.origin) p.origin = true
      report.push({ name: lm.name, status: 'matched', distM: Math.round(distM(lm.lon, lm.lat, m.lon, m.lat)), bname: p.name || '', h: p.height_m })
    } else if (lm.synthesizeIfMissing) {
      const hw = (lm.w || 40) / 2, hd = (lm.d || 40) / 2
      const dLon = hw / (111320 * Math.cos((lm.lat * Math.PI) / 180))
      const dLat = hd / 111132
      features.push({
        type: 'Feature',
        properties: {
          id: 'lm-' + lm.name.toLowerCase().replace(/\W+/g, '-'),
          name: lm.name,
          height_m: lm.height,
          floors: lm.floors || Math.round(lm.height / 3.7),
          bldg_class: 'O4',
          landuse: 5,
          year: 2012,
          origin: !!lm.origin,
          h_src: 'landmark'
        },
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [lm.lon - dLon, lm.lat - dLat],
            [lm.lon + dLon, lm.lat - dLat],
            [lm.lon + dLon, lm.lat + dLat],
            [lm.lon - dLon, lm.lat + dLat],
            [lm.lon - dLon, lm.lat - dLat]
          ]]
        }
      })
      report.push({ name: lm.name, status: 'synthesized', h: lm.height })
    } else {
      report.push({ name: lm.name, status: 'unmatched', h: lm.height })
    }
  }
  return report
}
