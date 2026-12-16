// Tokyo fetcher: Overture Maps STAC + TUM GBA LoD1 + official Japan MLIT
// Project PLATEAU measured heights (all heights >= 2.5 m, strict 1-to-1
// point-in-polygon + <= 8 m matching so neighboring houses are never inflated).
//
// Usage: node tools/cities/fetch-tokyo.mjs [--reuse-raw]
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { assignHeightsOneToOne, applyLandmarksOneToOne } from './enrich-heights.mjs'

const reuse = process.argv.includes('--reuse-raw')
const presetFile = resolve('tools/cities/presets/tokyo.json')
const preset = JSON.parse(readFileSync(presetFile, 'utf8'))
const [xmin, ymin, xmax, ymax] = preset.bbox
const midLat = (ymin + ymax) * 0.5

// Step 1: Overture + GBA + clean water land + connector-split planar streets
execFileSync('node', [resolve('tools/cities/fetch-overture.mjs'), presetFile, ...(reuse ? ['--reuse-raw'] : [])], { stdio: 'inherit' })

// Step 2: Official Japan MLIT Project PLATEAU measured heights (all heights, cached)
const cachePath = resolve('assets/city-raw/tokyo/plateau.cache.json')
let pts = []
if (reuse && existsSync(cachePath)) {
  pts = JSON.parse(readFileSync(cachePath, 'utf8'))
} else {
  try {
    console.log('Querying Japan MLIT Project PLATEAU measured heights (all heights) via DuckDB...')
    const raw = execFileSync('duckdb', ['-json', '-c', `
      LOAD httpfs;
      SELECT round(longitude, 6) AS lon, round(latitude, 6) AS lat, round(measured_height_m, 1) AS h
      FROM read_parquet('hf://datasets/japan-opendata/japan_plateau_3d_city_master/data/japan_plateau_3d_buildings.parquet')
      WHERE latitude BETWEEN ${ymin} AND ${ymax}
        AND longitude BETWEEN ${xmin} AND ${xmax}
        AND measured_height_m >= 2.5 AND measured_height_m <= 650;
    `], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, timeout: 120000 })
    pts = JSON.parse(raw || '[]')
    writeFileSync(cachePath, JSON.stringify(pts))
    console.log(`Loaded ${pts.length} official Project PLATEAU measured heights for Tokyo!`)
  } catch (err) {
    console.warn('PLATEAU query failed, keeping Overture + GBA heights:', err.message.split('\n')[0])
  }
}

if (pts.length) {
  const bldgFile = resolve('assets/city-raw/tokyo/buildings.geojson')
  const fc = JSON.parse(readFileSync(bldgFile, 'utf8'))
  const matched = assignHeightsOneToOne(fc.features, pts, {
    midLat,
    maxDistM: 8,
    overwriteOfficial: false,
    source: 'plateau',
    minHeight: 2.5,
    floorHeight: 3.5,
    aggregate: 'median'
  })
  // Re-ensure landmark heights remain exact 1-to-1
  applyLandmarksOneToOne(fc.features, preset.landmarks || [], midLat)
  writeFileSync(bldgFile, JSON.stringify(fc))
  console.log(`Enriched ${matched} Tokyo buildings (1-to-1) from ${pts.length} official PLATEAU records.`)
}
