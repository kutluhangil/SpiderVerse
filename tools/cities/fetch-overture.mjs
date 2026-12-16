// Global Overture Maps + TUM GlobalBuildingAtlas DuckDB GeoParquet fetcher.
// Produces clean, Manhattan-grade standardized GeoJSON under assets/city-raw/<id>/:
//   - buildings.geojson   (real footprints + Overture/OSM + GBA LoD1 + strict 1-to-1 landmarks)
//   - streets.geojson     (connector-split planar road segments, one-way, width, tunnels dropped)
//   - parks.geojson       (parks, recreation, forests clipped to bbox)
//   - shore.geojson       (ST_Difference(bbox, water) -> disjoint valid land polygons, ZERO overlap)
//   - outer-land.geojson  (±0.06 deg surrounding landmass minus water for distant horizon backdrop)
//   - config.json         (compiler config)
//
// Usage: node tools/cities/fetch-overture.mjs tools/cities/presets/<city>.json [--reuse-raw] [--no-gba]
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import {
  approxAreaM2,
  assignHeightsOneToOne,
  applyLandmarksOneToOne,
  featureCenter,
  fetchGBAPoints
} from './enrich-heights.mjs'

const RELEASE = process.env.OVERTURE_RELEASE || '2026-11-18.0'
const args = process.argv.slice(2)
const presetPath = args.find(a => !a.startsWith('--'))
const reuseRaw = args.includes('--reuse-raw')
const skipGBA = args.includes('--no-gba')

if (!presetPath) {
  console.error('Usage: node tools/cities/fetch-overture.mjs tools/cities/presets/<city>.json [--reuse-raw] [--no-gba]')
  process.exit(1)
}

const preset = JSON.parse(readFileSync(resolve(presetPath), 'utf8'))
const [xmin, ymin, xmax, ymax] = preset.bbox
const midLat = (ymin + ymax) * 0.5
const outDir = resolve('assets/city-raw', preset.id)
mkdirSync(outDir, { recursive: true })

const STAC_INDEX = `https://stac.overturemaps.org/${RELEASE}/collections.parquet`
const WATER_EXCLUDE = `'swimming_pool','ditch','drain','wastewater','basin','fountain','reflecting_pool','fishpond','salt_pond','sewage','treatment_pond','moat','hot_spring','geyser'`

function queryDuckDB(sql, capture = false) {
  const full = `
LOAD spatial;
LOAD httpfs;
SET geometry_always_xy = true;
${sql}
`
  return execFileSync('duckdb', capture ? ['-json', '-c', full] : ['-c', full], {
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
    maxBuffer: 128 * 1024 * 1024,
    encoding: capture ? 'utf8' : undefined
  })
}

const bldgPath = join(outDir, 'buildings.raw.geojson')
const streetPath = join(outDir, 'streets.v2.raw.geojson')
const parkPath = join(outDir, 'parks.v2.raw.geojson')
const shorePath = join(outDir, 'shore.v2.raw.geojson')
const outerPath = join(outDir, 'outer-land.raw.geojson')

const needDownload = !reuseRaw || ![bldgPath, streetPath, parkPath, shorePath, outerPath].every(existsSync)
if (needDownload) {
  const padLon = 0.06 / Math.max(0.35, Math.cos((midLat * Math.PI) / 180))
  const padLat = 0.055
  const [ox0, oy0, ox1, oy1] = [xmin - padLon, ymin - padLat, xmax + padLon, ymax + padLat]

  console.log(`Resolving Overture Maps (${RELEASE}) STAC shards for ${preset.id} bbox=[${preset.bbox.join(', ')}]`)
  const shardRows = JSON.parse(queryDuckDB(`
    SELECT collection, assets.aws.href AS href
    FROM read_parquet('${STAC_INDEX}')
    WHERE collection IN ('building', 'segment', 'land_use', 'land', 'water')
      AND bbox.xmin <= ${ox1} AND bbox.xmax >= ${ox0}
      AND bbox.ymin <= ${oy1} AND bbox.ymax >= ${oy0};
  `, true))

  const shards = { building: [], segment: [], land_use: [], land: [], water: [] }
  for (const row of shardRows) shards[row.collection]?.push(row.href)
  for (const [k, v] of Object.entries(shards)) console.log(`  ${k}: ${v.length} shard(s)`)
  const parquetList = list => '[' + list.map(u => `'${u}'`).join(', ') + ']'

  if (!reuseRaw || !existsSync(bldgPath)) {
    queryDuckDB(`
      COPY (
        SELECT
          id,
          COALESCE(names.primary, '') AS name,
          COALESCE(height, 0.0) AS height_m,
          COALESCE(num_floors, 0) AS floors,
          COALESCE(class, '') AS bldg_class,
          COALESCE(subtype, '') AS subtype,
          geometry
        FROM read_parquet(${parquetList(shards.building)})
        WHERE bbox.xmin <= ${xmax} AND bbox.xmax >= ${xmin}
          AND bbox.ymin <= ${ymax} AND bbox.ymax >= ${ymin}
      ) TO '${bldgPath}' WITH (FORMAT GDAL, DRIVER 'GeoJSON');
    `)
  }

  // Streets with connectors (for splitting at real intersections), one-way access, width, and flags.
  if (!reuseRaw || !existsSync(streetPath)) {
    queryDuckDB(`
      COPY (
        SELECT
          id,
          COALESCE(names.primary, '') AS name,
          COALESCE(class, 'residential') AS road_class,
          COALESCE(to_json(connectors), '[]') AS connectors_json,
          COALESCE(to_json(access_restrictions), '[]') AS access_json,
          COALESCE(to_json(width_rules), '[]') AS width_json,
          COALESCE(to_json(road_flags), '[]') AS flags_json,
          geometry
        FROM read_parquet(${parquetList(shards.segment)})
        WHERE subtype = 'road'
          AND class IN ('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified')
          AND bbox.xmin <= ${xmax} AND bbox.xmax >= ${xmin}
          AND bbox.ymin <= ${ymax} AND bbox.ymax >= ${ymin}
      ) TO '${streetPath}' WITH (FORMAT GDAL, DRIVER 'GeoJSON');
    `)
  }

  // Parks & forests clipped to bbox.
  if (!reuseRaw || !existsSync(parkPath)) {
    queryDuckDB(`
      COPY (
        SELECT
          id,
          COALESCE(names.primary, '') AS name,
          COALESCE(subtype, 'park') AS kind,
          ST_Intersection(ST_MakeValid(geometry), ST_MakeEnvelope(${xmin}, ${ymin}, ${xmax}, ${ymax})) AS geometry
        FROM read_parquet(${parquetList(shards.land_use)})
        WHERE subtype IN ('park', 'recreation', 'horticulture')
          AND COALESCE(class, '') NOT IN ('pitch', 'swimming_pool', 'playground', 'tennis', 'cemetery', 'golf_course', 'stadium')
          AND ST_GeometryType(geometry) IN ('POLYGON', 'MULTIPOLYGON')
          AND bbox.xmin <= ${xmax} AND bbox.xmax >= ${xmin}
          AND bbox.ymin <= ${ymax} AND bbox.ymax >= ${ymin}
      ) TO '${parkPath}' WITH (FORMAT GDAL, DRIVER 'GeoJSON');
    `)
  }

  // Inner clean land = bbox envelope MINUS union of real navigable water polygons.
  // Guarantees disjoint, valid, non-overlapping polygons with zero XOR fall-through holes.
  const minWaterM2 = preset.minWaterM2 ?? 2500
  if ((!reuseRaw || !existsSync(shorePath)) && shards.water.length) {
    queryDuckDB(`
      COPY (
        WITH env AS (
          SELECT ST_MakeEnvelope(${xmin}, ${ymin}, ${xmax}, ${ymax}) AS g
        ),
        w AS (
          SELECT ST_MakeValid(ST_Intersection(ST_MakeValid(geometry), (SELECT g FROM env))) AS g
          FROM read_parquet(${parquetList(shards.water)})
          WHERE ST_GeometryType(geometry) IN ('POLYGON', 'MULTIPOLYGON')
            AND COALESCE(is_intermittent, false) = false
            AND COALESCE(level, 0) >= 0
            AND COALESCE(class, '') NOT IN (${WATER_EXCLUDE})
            AND bbox.xmin <= ${xmax} AND bbox.xmax >= ${xmin}
            AND bbox.ymin <= ${ymax} AND bbox.ymax >= ${ymin}
        ),
        w_big AS (
          SELECT g FROM w WHERE ST_Area_Spheroid(g) >= ${minWaterM2}
        ),
        w_union AS (
          SELECT ST_Union_Agg(g) AS g FROM w_big
        ),
        land AS (
          SELECT CASE
            WHEN (SELECT g FROM w_union) IS NULL THEN (SELECT g FROM env)
            ELSE ST_MakeValid(ST_Difference((SELECT g FROM env), (SELECT g FROM w_union)))
          END AS g
        ),
        dumped AS (
          SELECT unnest(ST_Dump(g)).geom AS geometry FROM land
        )
        SELECT row_number() OVER () AS id, geometry
        FROM dumped
        WHERE ST_GeometryType(geometry) = 'POLYGON'
          AND ST_Area_Spheroid(geometry) >= 1500
      ) TO '${shorePath}' WITH (FORMAT GDAL, DRIVER 'GeoJSON');
    `)
  } else if (!existsSync(shorePath)) {
    writeFileSync(shorePath, JSON.stringify({
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        properties: { id: 1 },
        geometry: { type: 'Polygon', coordinates: [[[xmin, ymin], [xmax, ymin], [xmax, ymax], [xmin, ymax], [xmin, ymin]]] }
      }]
    }))
  }

  // Outer simplified landmass (±5.5 km) minus major water for real horizon continuity.
  if ((!reuseRaw || !existsSync(outerPath)) && shards.water.length) {
    queryDuckDB(`
      COPY (
        WITH env AS (
          SELECT ST_MakeEnvelope(${ox0}, ${oy0}, ${ox1}, ${oy1}) AS g
        ),
        w AS (
          SELECT ST_MakeValid(ST_Intersection(ST_MakeValid(geometry), (SELECT g FROM env))) AS g
          FROM read_parquet(${parquetList(shards.water)})
          WHERE ST_GeometryType(geometry) IN ('POLYGON', 'MULTIPOLYGON')
            AND COALESCE(is_intermittent, false) = false
            AND COALESCE(level, 0) >= 0
            AND COALESCE(subtype, '') IN ('ocean', 'sea', 'bay', 'strait', 'lake', 'harbor', 'river', 'canal', 'reservoir', 'physical', 'water')
            AND COALESCE(class, '') NOT IN (${WATER_EXCLUDE})
            AND bbox.xmin <= ${ox1} AND bbox.xmax >= ${ox0}
            AND bbox.ymin <= ${oy1} AND bbox.ymax >= ${oy0}
        ),
        w_big AS (
          SELECT ST_SimplifyPreserveTopology(g, 0.00025) AS g FROM w WHERE ST_Area_Spheroid(g) >= 35000
        ),
        w_union AS (
          SELECT ST_Union_Agg(ST_MakeValid(g)) AS g FROM w_big
        ),
        land AS (
          SELECT CASE
            WHEN (SELECT g FROM w_union) IS NULL THEN (SELECT g FROM env)
            ELSE ST_MakeValid(ST_Difference((SELECT g FROM env), (SELECT g FROM w_union)))
          END AS g
        ),
        dumped AS (
          SELECT unnest(ST_Dump(ST_SimplifyPreserveTopology(g, 0.0003))).geom AS geometry FROM land
        )
        SELECT row_number() OVER () AS id, geometry
        FROM dumped
        WHERE ST_GeometryType(geometry) = 'POLYGON'
          AND ST_Area_Spheroid(geometry) >= 80000
      ) TO '${outerPath}' WITH (FORMAT GDAL, DRIVER 'GeoJSON');
    `)
  } else if (!existsSync(outerPath)) {
    writeFileSync(outerPath, JSON.stringify({ type: 'FeatureCollection', features: [] }))
  }
}

// 1. Normalize buildings (preserve real Overture heights/floors with source tags)
console.log(`Normalizing ${preset.id} buildings, streets, parks, shore...`)
const rawBldgs = JSON.parse(readFileSync(bldgPath, 'utf8')).features || []
const defaultMinH = preset.defaultHeight?.[0] ?? 9
const defaultMaxH = preset.defaultHeight?.[1] ?? 18

const normBldgs = []
for (const f of rawBldgs) {
  if (!f.geometry || (f.geometry.type !== 'Polygon' && f.geometry.type !== 'MultiPolygon')) continue
  const center = featureCenter(f.geometry)
  if (!center) continue
  const p = f.properties || {}
  const rawH = Number(p.height_m) || 0
  const rawFloors = Number(p.floors) || 0
  let h = 0, floors = rawFloors, h_src = 'fallback'
  if (rawH >= 2.5) {
    h = Math.min(920, rawH)
    h_src = 'overture'
  } else if (rawFloors > 0) {
    h = rawFloors * 3.4 + 1.2
    h_src = 'overture_floors'
  }
  normBldgs.push({
    type: 'Feature',
    properties: {
      id: p.id,
      name: p.name || '',
      height_m: Math.round(h * 10) / 10,
      floors: floors || (h > 0 ? Math.max(1, Math.round(h / 3.5)) : 0),
      bldg_class: '',
      subtype: p.subtype || '',
      raw_class: p.bldg_class || '',
      landuse: 2,
      year: 0,
      origin: false,
      h_src
    },
    geometry: f.geometry
  })
}

// 2. TUM GlobalBuildingAtlas LoD1 enrichment (strict 1-to-1, only fills gaps left by Overture)
let gbaMatched = 0
if (!skipGBA) {
  console.log(`Enriching ${preset.id} with TUM GlobalBuildingAtlas LoD1 (1-to-1 gap fill)...`)
  const gbaPts = fetchGBAPoints(preset.id, preset.bbox, reuseRaw)
  if (gbaPts.length) {
    gbaMatched = assignHeightsOneToOne(normBldgs, gbaPts, {
      midLat,
      maxDistM: 8,
      overwriteOfficial: false,
      source: 'gba',
      minHeight: 2.5,
      aggregate: 'median'
    })
    console.log(`  GBA LoD1: ${gbaPts.length} records -> ${gbaMatched} buildings enriched`)
  }
}

// 3. Strict 1-to-1 verified landmark heights (never inflates neighboring buildings!)
const lmReport = applyLandmarksOneToOne(normBldgs, preset.landmarks || [], midLat)
for (const r of lmReport) {
  if (r.status === 'unmatched') console.warn(`  [landmark unmatched] ${r.name} (${r.h} m)`)
}

// 4. Gentle realistic fallback for any remaining buildings without height
const srcCounts = {}
for (const f of normBldgs) {
  const p = f.properties
  if (!(p.height_m >= 2.5)) {
    const c = featureCenter(f.geometry) || [0, 0]
    const a = approxAreaM2(f.geometry)
    const seed = Math.abs(Math.sin(c[0] * 1234.5 + c[1] * 6789.1))
    const span = defaultMaxH - defaultMinH
    const base = a > 1200 ? defaultMinH + span * 0.55 : a > 350 ? defaultMinH + span * 0.25 : defaultMinH
    p.height_m = Math.round((base + seed * span * 0.55) * 10) / 10
    p.floors = Math.max(1, Math.round(p.height_m / 3.4))
    p.h_src = 'fallback'
  }
  const h = p.height_m
  p.bldg_class = h >= 85 ? 'O4' : p.subtype === 'commercial' || p.raw_class === 'office' ? 'O6' : h >= 35 ? 'D6' : 'C1'
  p.landuse = h >= 50 || p.subtype === 'commercial' ? 5 : 2
  if (!p.year) p.year = h >= 55 ? 2006 : 1976
  srcCounts[p.h_src] = (srcCounts[p.h_src] || 0) + 1
}
writeFileSync(join(outDir, 'buildings.geojson'), JSON.stringify({ type: 'FeatureCollection', features: normBldgs }))
console.log(`  Height sources:`, srcCounts)

// 5. Streets: parse tunnel flags, one-way access, width, and split at shared Overture connectors!
const rawStreets = JSON.parse(readFileSync(streetPath, 'utf8')).features || []
const ROAD_META = {
  motorway: [2, 20],
  trunk: [2, 18],
  primary: [1, 16],
  secondary: [1, 13],
  tertiary: [1, 10.5],
  residential: [1, 8.5],
  unclassified: [1, 8]
}

function parseJson(s, fallback) {
  if (!s) return fallback
  if (typeof s !== 'string') return s
  try { return JSON.parse(s) } catch { return fallback }
}

function isTunnel(flags) {
  if (!Array.isArray(flags)) return false
  for (const r of flags) {
    const vals = r?.values
    if (Array.isArray(vals) && vals.includes('is_tunnel') && !r.between) return true
  }
  return false
}

function parseOneWay(access) {
  if (!Array.isArray(access)) return 0
  let denyFwd = false, denyBack = false
  for (const r of access) {
    if (r?.access_type !== 'denied') continue
    if (r.between) continue
    const modes = r.when?.mode
    if (Array.isArray(modes) && modes.length && !modes.includes('motor_vehicle') && !modes.includes('vehicle') && !modes.includes('car')) continue
    if (r.when?.heading === 'backward') denyBack = true
    if (r.when?.heading === 'forward') denyFwd = true
  }
  if (denyBack && !denyFwd) return 1
  if (denyFwd && !denyBack) return -1
  return 0
}

function parseWidth(rules, fallback) {
  if (!Array.isArray(rules) || !rules.length) return fallback
  const v = Number(rules[0]?.value || 0)
  return v >= 6 && v <= 40 ? v : fallback
}

function splitLineAtFractions(coords, fracs) {
  const unique = [...new Set(fracs.filter(t => t > 0.002 && t < 0.998).map(t => Math.round(t * 10000) / 10000))].sort((a, b) => a - b)
  if (!unique.length) return [coords]
  const cum = [0]
  for (let i = 1; i < coords.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(coords[i][0] - coords[i - 1][0], coords[i][1] - coords[i - 1][1]))
  }
  const total = cum[cum.length - 1]
  if (!(total > 0)) return [coords]
  const at = t => {
    const target = t * total
    let lo = 0, hi = cum.length - 1
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= target) lo = m; else hi = m }
    const seg = cum[lo + 1] - cum[lo] || 1
    const u = (target - cum[lo]) / seg
    return [coords[lo][0] + (coords[lo + 1][0] - coords[lo][0]) * u, coords[lo][1] + (coords[lo + 1][1] - coords[lo][1]) * u]
  }
  const cuts = [0, ...unique, 1]
  const pieces = []
  for (let c = 0; c < cuts.length - 1; c++) {
    const t0 = cuts[c], t1 = cuts[c + 1]
    const s0 = t0 * total, s1 = t1 * total
    const pts = [at(t0)]
    for (let i = 1; i < coords.length - 1; i++) {
      if (cum[i] > s0 + 1e-10 && cum[i] < s1 - 1e-10) pts.push(coords[i])
    }
    pts.push(at(t1))
    if (pts.length >= 2) pieces.push(pts)
  }
  return pieces
}

// Pass 1: filter tunnels and count connector references across all surface roads.
const surfaceRoads = []
const connCount = new Map()
for (const f of rawStreets) {
  if (!f.geometry || f.geometry.type !== 'LineString' || f.geometry.coordinates.length < 2) continue
  const p = f.properties || {}
  const flags = parseJson(p.flags_json, [])
  if (isTunnel(flags)) continue
  const connectors = parseJson(p.connectors_json, [])
  for (const c of connectors) {
    if (c?.connector_id) connCount.set(c.connector_id, (connCount.get(c.connector_id) || 0) + 1)
  }
  surfaceRoads.push({ f, p, connectors })
}

// Pass 2: split each segment at every shared connector (degree >= 2).
const normStreets = []
for (const { f, p, connectors } of surfaceRoads) {
  const [kind, defW] = ROAD_META[p.road_class] || [1, 8.5]
  const width_m = parseWidth(parseJson(p.width_json, []), defW)
  const oneway = parseOneWay(parseJson(p.access_json, []))
  const splits = connectors.filter(c => c?.connector_id && (connCount.get(c.connector_id) || 0) >= 2).map(c => Number(c.at))
  const parts = splitLineAtFractions(f.geometry.coordinates, splits)
  for (const coords of parts) {
    normStreets.push({
      type: 'Feature',
      properties: { kind, width_m, oneway, name: p.name || '', road_class: p.road_class || 'residential' },
      geometry: { type: 'LineString', coordinates: coords }
    })
  }
}
writeFileSync(join(outDir, 'streets.geojson'), JSON.stringify({ type: 'FeatureCollection', features: normStreets }))

// 6. Copy normalized parks, shore (clean land), and outer-land.
const copyPolys = (src, dst) => {
  const raw = JSON.parse(readFileSync(src, 'utf8'))
  const features = (raw.features || []).filter(f => f.geometry && (f.geometry.type === 'Polygon' || f.geometry.type === 'MultiPolygon'))
  writeFileSync(dst, JSON.stringify({ type: 'FeatureCollection', features }))
  return features.length
}
const nParks = copyPolys(parkPath, join(outDir, 'parks.geojson'))
const nShore = copyPolys(shorePath, join(outDir, 'shore.geojson'))
const nOuter = copyPolys(outerPath, join(outDir, 'outer-land.geojson'))

// 7. Write compiler config.json
writeFileSync(join(outDir, 'config.json'), JSON.stringify({
  id: preset.id,
  label: preset.label,
  origin: preset.origin,
  bearingDeg: preset.bearingDeg,
  autoBearing: preset.autoBearing,
  bounds: preset.bounds,
  bands: preset.bands,
  zones: preset.zones || [],
  maxStreets: preset.maxStreets || 8500,
  sources: [
    { dataset: `Overture Maps ${RELEASE}`, agency: 'Overture Maps Foundation (ODbL / CDLA-Permissive-2.0)', fetched: new Date().toISOString().slice(0, 10) },
    ...(gbaMatched ? [{ dataset: 'TUM GlobalBuildingAtlas LoD1', agency: 'TU Munich / Source Cooperative', fetched: new Date().toISOString().slice(0, 10) }] : [])
  ]
}, null, 2))

console.log(`Prepared ${outDir}: ${normBldgs.length} buildings, ${normStreets.length} planar streets (from ${surfaceRoads.length}), ${nParks} parks, ${nShore} land polys, ${nOuter} outer-land polys`)
