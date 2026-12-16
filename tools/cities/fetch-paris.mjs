// Paris fetcher: Overture Maps STAC + TUM GBA LoD1 + official France IGN
// Géoplateforme BD TOPO V3 WFS (full bbox tiled with pagination, strict 1-to-1
// point-in-polygon matching, all heights >= 2.5 m).
//
// Usage: node tools/cities/fetch-paris.mjs [--reuse-raw]
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { assignHeightsOneToOne, applyLandmarksOneToOne } from './enrich-heights.mjs'

const reuse = process.argv.includes('--reuse-raw')
const presetFile = resolve('tools/cities/presets/paris.json')
const preset = JSON.parse(readFileSync(presetFile, 'utf8'))
const [xmin, ymin, xmax, ymax] = preset.bbox
const midLat = (ymin + ymax) * 0.5

// Step 1: Overture + GBA + clean Seine land + connector-split planar streets
execFileSync('node', [resolve('tools/cities/fetch-overture.mjs'), presetFile, ...(reuse ? ['--reuse-raw'] : [])], { stdio: 'inherit' })

// Step 2: Official IGN BD TOPO V3 WFS heights tiled over the full Paris bbox
const cachePath = resolve('assets/city-raw/paris/ign.cache.json')
let ignPts = []
if (reuse && existsSync(cachePath)) {
  ignPts = JSON.parse(readFileSync(cachePath, 'utf8'))
} else {
  const cols = 4, rows = 3
  const dx = (xmax - xmin) / cols, dy = (ymax - ymin) / rows
  const boxes = []
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    boxes.push([xmin + i * dx, ymin + j * dy, xmin + (i + 1) * dx, ymin + (j + 1) * dy])
  }
  console.log(`Querying France IGN BD TOPO V3 WFS across ${boxes.length} tiles...`)
  for (let bi = 0; bi < boxes.length; bi++) {
    const [bx0, by0, bx1, by1] = boxes[bi].map(v => +v.toFixed(5))
    let startIndex = 0
    for (let page = 0; page < 4; page++) {
      // WFS 2.0.0 with CRS84 expects lon,lat ordering.
      const url = `https://data.geopf.fr/wfs/ows?service=WFS&version=2.0.0&request=GetFeature&typenames=BDTOPO_V3:batiment&outputFormat=application/json&srsName=urn:ogc:def:crs:OGC:1.3:CRS84&count=2500&startIndex=${startIndex}&bbox=${bx0},${by0},${bx1},${by1},urn:ogc:def:crs:OGC:1.3:CRS84`
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(25000) })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        const feats = data.features || []
        for (const f of feats) {
          const h = Number(f.properties?.hauteur || 0)
          if (!(h >= 2.5)) continue
          const ring = f.geometry?.type === 'Polygon' ? f.geometry.coordinates?.[0] : f.geometry?.coordinates?.[0]?.[0]
          if (!ring?.length) continue
          let sx = 0, sy = 0
          for (const [x, y] of ring) { sx += x; sy += y }
          ignPts.push({
            lon: +(sx / ring.length).toFixed(6),
            lat: +(sy / ring.length).toFixed(6),
            h: Math.round(h * 10) / 10,
            floors: Number(f.properties?.nombre_d_etages || 0)
          })
        }
        if (feats.length < 2500) break
        startIndex += 2500
      } catch (err) {
        console.warn(`  IGN tile ${bi} p${page} skipped:`, err.message)
        break
      }
    }
  }
  if (ignPts.length) writeFileSync(cachePath, JSON.stringify(ignPts))
  console.log(`Loaded ${ignPts.length} official IGN BD TOPO V3 records for Paris!`)
}

if (ignPts.length) {
  const bldgFile = resolve('assets/city-raw/paris/buildings.geojson')
  const fc = JSON.parse(readFileSync(bldgFile, 'utf8'))
  const matched = assignHeightsOneToOne(fc.features, ignPts, {
    midLat,
    maxDistM: 8,
    overwriteOfficial: false,
    source: 'ign',
    minHeight: 2.5,
    floorHeight: 3.3,
    aggregate: 'median'
  })
  applyLandmarksOneToOne(fc.features, preset.landmarks || [], midLat)
  writeFileSync(bldgFile, JSON.stringify(fc))
  console.log(`Enriched ${matched} Paris buildings (1-to-1) from ${ignPts.length} official IGN BD TOPO V3 records.`)
}
