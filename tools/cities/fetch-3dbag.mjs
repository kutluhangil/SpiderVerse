// Netherlands fetcher (Rotterdam & Amsterdam): combines Overture Maps STAC
// footprints/streets/parks/water with FULL official Netherlands 3DBAG v20250903
// LoD2.2 CityJSON tiles (https://data.3dbag.nl/v20250903/tile_index.fgb),
// matched strictly 1-to-1 via assignHeightsOneToOne.
//
// Usage: node tools/cities/fetch-3dbag.mjs tools/cities/presets/<rotterdam|amsterdam>.json [--reuse-raw]
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { assignHeightsOneToOne, applyLandmarksOneToOne } from './enrich-heights.mjs'

const args = process.argv.slice(2)
const presetPath = resolve(args.find(a => !a.startsWith('--')) || 'tools/cities/presets/rotterdam.json')
const reuseRaw = args.includes('--reuse-raw')
const preset = JSON.parse(readFileSync(presetPath, 'utf8'))

const INDEX_URL = 'https://data.3dbag.nl/v20250903/tile_index.fgb'
const CACHE_DIR = resolve('assets/city-raw/_cache')
const INDEX_PATH = join(CACHE_DIR, '3dbag_tile_index.fgb')
const CITY_DIR = resolve('assets/city-raw', preset.id)
const BAG_CACHE = join(CITY_DIR, '3dbag.cache.json')

// Standard Kadaster WGS84 <-> EPSG:28992 (RD New) polynomials (Schreutelkamp & Strang van Hees).
function wgs84ToRD(lon, lat) {
  const dF = 0.36 * (lat - 52.15517440)
  const dL = 0.36 * (lon - 5.38720621)
  const x = 155000 + 190094.945 * dL - 11832.228 * dF * dL - 114.221 * dF * dF * dL - 32.391 * dL * dL * dL
  const y = 463000 + 309056.544 * dF + 3638.893 * dL * dL + 73.077 * dF * dF - 157.984 * dF * dL * dL
  return [x, y]
}

function rdToWgs84(x, y) {
  const dX = (x - 155000) * 1e-5
  const dY = (y - 463000) * 1e-5
  const lat = 52.15517440 + (
    3235.65389 * dY - 32.58297 * dX * dX - 0.24750 * dY * dY
    - 0.84978 * dX * dX * dY - 0.06550 * dY * dY * dY
    - 0.01709 * dX * dX * dY * dY - 0.00738 * dX + 0.00530 * dX ** 4
    - 0.00039 * dX * dX * dY ** 3 + 0.00033 * dX ** 4 * dY - 0.00012 * dX * dY
  ) / 3600
  const lon = 5.38720621 + (
    5260.52916 * dX + 105.94684 * dX * dY + 2.45656 * dX * dY * dY
    - 0.81885 * dX ** 3 + 0.05594 * dX * dY ** 3 - 0.05607 * dX ** 3 * dY
    + 0.01199 * dY - 0.00256 * dX ** 3 * dY * dY + 0.00128 * dX * dY ** 4
    + 0.00022 * dY * dY - 0.00022 * dX * dX + 0.00026 * dX ** 5
  ) / 3600
  return [lon, lat]
}

// Step 1: Overture Maps STAC base footprints, streets, parks, clean land/water, GBA gap-fill
const ovArgs = [resolve('tools/cities/fetch-overture.mjs'), presetPath]
if (reuseRaw) ovArgs.push('--reuse-raw')
execFileSync('node', ovArgs, { stdio: 'inherit' })

// Step 2: Load official 3DBAG LoD2.2 tiles intersecting bbox
let bagPts = []
if (reuseRaw && existsSync(BAG_CACHE)) {
  bagPts = JSON.parse(readFileSync(BAG_CACHE, 'utf8'))
  console.log(`Loaded ${bagPts.length} cached official 3DBAG LoD2.2 records for ${preset.id}.`)
} else {
  mkdirSync(CACHE_DIR, { recursive: true })
  if (!existsSync(INDEX_PATH)) {
    console.log(`Downloading official 3DBAG tile index (${INDEX_URL})...`)
    execFileSync('curl', ['-sSL', '-o', INDEX_PATH, INDEX_URL], { stdio: 'inherit' })
  }
  const [xmin, ymin, xmax, ymax] = preset.bbox
  const [rx0, ry0] = wgs84ToRD(xmin, ymin)
  const [rx1, ry1] = wgs84ToRD(xmax, ymax)
  const pad = 120
  const raw = execFileSync('duckdb', ['-json', '-c', `
    LOAD spatial;
    SELECT tile_id, cj_download
    FROM ST_Read('${INDEX_PATH}')
    WHERE ST_Intersects(geom, ST_MakeEnvelope(${rx0 - pad}, ${ry0 - pad}, ${rx1 + pad}, ${ry1 + pad}));
  `], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
  const tiles = JSON.parse(raw || '[]')
  console.log(`Fetching ${tiles.length} official 3DBAG v20250903 LoD2.2 tiles for ${preset.id}...`)

  const CONC = 8
  let cursor = 0, done = 0, failed = 0
  async function worker() {
    while (cursor < tiles.length) {
      const t = tiles[cursor++]
      try {
        const res = await fetch(t.cj_download, { signal: AbortSignal.timeout(45000) })
        if (!res.ok) { failed++; continue }
        const buf = Buffer.from(await res.arrayBuffer())
        const rawJson = (buf[0] === 0x1f && buf[1] === 0x8b) ? gunzipSync(buf) : buf
        const cj = JSON.parse(rawJson.toString('utf8'))
        const objs = cj.CityObjects || {}
        for (const obj of Object.values(objs)) {
          if (obj.type !== 'Building') continue
          const ext = obj.geographicalExtent
          if (!ext || ext.length < 6) continue
          const a = obj.attributes || {}
          const ground = Number.isFinite(a.b3_h_maaiveld) ? a.b3_h_maaiveld : ext[2]
          const d70 = Number(a.b3_h_dak_70p)
          const dMax = Number(a.b3_h_dak_max)
          const d50 = Number(a.b3_h_dak_50p)
          if (!Number.isFinite(ground)) continue
          let roof = Number.isFinite(d70) ? d70 : (Number.isFinite(d50) ? d50 : dMax)
          if (!Number.isFinite(roof)) continue
          // Avoid chimney/antenna spikes while keeping authentic pitched ridges & flat tower parapets
          if (Number.isFinite(dMax) && dMax > roof && dMax - roof <= 4.5) roof = dMax
          const h = roof - ground
          if (!(h >= 2.2 && h <= 450)) continue
          const [lon, lat] = rdToWgs84((ext[0] + ext[3]) * 0.5, (ext[1] + ext[4]) * 0.5)
          if (lon < xmin - 0.002 || lon > xmax + 0.002 || lat < ymin - 0.002 || lat > ymax + 0.002) continue
          bagPts.push({
            lon: Math.round(lon * 1e6) / 1e6,
            lat: Math.round(lat * 1e6) / 1e6,
            h: Math.round(h * 10) / 10,
            floors: Number(a.b3_bouwlagen) > 0 ? Math.round(Number(a.b3_bouwlagen)) : 0,
            year: Number(a.oorspronkelijkbouwjaar) || 0
          })
        }
        done++
        if (done % 15 === 0 || done === tiles.length) {
          console.log(`  3DBAG progress: ${done}/${tiles.length} tiles (${bagPts.length} buildings, ${failed} failed)`)
        }
      } catch (err) {
        failed++
        console.warn(`  3DBAG tile ${t.tile_id} skipped:`, err.message)
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONC, tiles.length || 1) }, worker))
  writeFileSync(BAG_CACHE, JSON.stringify(bagPts))
  console.log(`Loaded ${bagPts.length} official 3DBAG LoD2.2 records for ${preset.id} (${failed} failed tiles).`)
}

// Step 3: Strict 1-to-1 official enrichment (overwrites Overture/GBA/fallback with centimeter-accurate AHN/3DBAG!)
if (bagPts.length) {
  const bldgFile = join(CITY_DIR, 'buildings.geojson')
  const fc = JSON.parse(readFileSync(bldgFile, 'utf8'))
  const midLat = (preset.bbox[1] + preset.bbox[3]) * 0.5
  const matched = assignHeightsOneToOne(fc.features, bagPts, {
    midLat,
    maxDistM: 7,
    overwriteOfficial: true,
    source: '3dbag',
    minHeight: 2.2,
    floorHeight: 3.15,
    aggregate: 'max'
  })
  // Re-apply strict 1-to-1 curated skyscraper heights (e.g. Zalmhaventoren / Rembrandt / Ito)
  applyLandmarksOneToOne(fc.features, preset.landmarks || [], midLat)
  const srcCounts = {}
  for (const f of fc.features) {
    const p = f.properties
    const h = p.height_m
    p.bldg_class = h >= 85 ? 'O4' : p.subtype === 'commercial' || p.raw_class === 'office' ? 'O6' : h >= 35 ? 'D6' : 'C1'
    p.landuse = h >= 50 || p.subtype === 'commercial' ? 5 : 2
    srcCounts[p.h_src || 'unknown'] = (srcCounts[p.h_src || 'unknown'] || 0) + 1
  }
  writeFileSync(bldgFile, JSON.stringify(fc))
  console.log(`Enriched ${matched}/${fc.features.length} ${preset.id} buildings (1-to-1) from official 3DBAG LoD2.2. Sources:`, srcCounts)

  const cfgPath = join(CITY_DIR, 'config.json')
  if (existsSync(cfgPath)) {
    const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'))
    cfg.sources = [
      ...(cfg.sources || []).filter(s => !String(s.dataset || '').includes('3DBAG')),
      { dataset: '3DBAG v20250903 LoD2.2 (AHN3/4/5 + BAG)', agency: 'TU Delft / Kadaster (CC BY 4.0)', fetched: new Date().toISOString().slice(0, 10) }
    ]
    writeFileSync(cfgPath, JSON.stringify(cfg, null, 2))
  }
}
