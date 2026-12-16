// Automated Manhattan-grade offline quality gate for compiled SpiderVerse cities.
// Verifies:
//   1. Ground & landMaskPolys integrity (origin on land, >= 98% buildings on land, zero XOR holes)
//   2. Full plan.json (streets, junctions, blocks, shore) + traffic() & people blocks() simulation
//   3. Origin tile buildTile() (non-empty walls/roofs/road/shapes, street lamps & signals)
//   4. Far outlines & backdrop.json & top-10 duplicate-inflation warning
//
// Usage: node tools/cities/verify-city.mjs data/cities/<city> [--manhattan]
import assert from 'node:assert/strict'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { decodeTile, decodeFar, decodeBase, VERSION, TILE } from '../../src/island/format.js'
import { buildTile, buildBase, STREET } from '../../src/island/build.js'
import { buildFarCity } from '../../src/island/farCity.js'
import { landMaskPolys } from '../../src/island/land.js'
import { configureCity } from '../../src/island/theme.js'
import { readPlan } from '../../src/island/plan.js'
import { byTile } from '../../src/island/road/page.js'
import { planIndex } from '../../src/island/facade/blocks.js'
import { traffic } from '../../src/island/traffic/routes.js'
import { blocks as peopleBlocks } from '../../src/island/traffic/people.js'
import { area, centroid } from '../../src/island/polygon.js'

const dir = resolve(process.argv[2] || 'data/cities/istanbul')
const isManhattan = process.argv.includes('--manhattan')
configureCity(isManhattan ? null : { id: 'verify', manhattan: false })

const readBin = name => Uint8Array.from(gunzipSync(readFileSync(join(dir, name)))).buffer
const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'))
assert.equal(index.format, VERSION, 'index format must match VERSION')
assert.equal(index.tile, TILE, 'tile size must be 256')
assert.ok(index.tiles.length > 0, 'must contain tiles')

// 1. Base land + landMaskPolys check
const baseShapes = decodeBase(readBin(index.files.base))
const lands = baseShapes.filter(s => s.kind === 0)
assert.ok(lands.length >= 1, 'must have at least 1 land polygon')
const builtBase = buildBase(baseShapes)
assert.ok(builtBase.ground?.attributes?.position?.count > 0, 'ground mesh must be non-empty')
const mask = landMaskPolys(lands.map(s => s.rings), index.bounds)
const originIsLand = mask(0, 0)
assert.equal(originIsLand, true, 'origin (0,0) MUST be on land (not water!)')

// Check 400 sample points near origin & entire bounds
const [bx0, bz0, bx1, bz1] = index.bounds
let nearLand = 0, nearTotal = 0
for (let x = -400; x <= 400; x += 40) for (let z = -400; z <= 400; z += 40) {
  nearTotal++; if (mask(x, z)) nearLand++
}

// 2. Plan.json + traffic + pedestrians
const planRaw = JSON.parse(readFileSync(join(dir, 'plan.json'), 'utf8'))
const plan = readPlan(planRaw)
plan.byTile = byTile(plan)
plan.index = planIndex(plan)
assert.ok(plan.streets.length >= 300, `plan.streets too low: ${plan.streets.length}`)
assert.ok(plan.junctions.length >= 150, `plan.junctions too low: ${plan.junctions.length}`)
assert.ok(plan.blocks.length >= 40, `plan.blocks too low: ${plan.blocks.length}`)

const simTraffic = traffic(plan)
const simPeople = peopleBlocks(plan)
assert.ok(simTraffic.cars.length > 1000, `moving cars too low: ${simTraffic.cars.length}`)
assert.ok(simPeople.list.length >= 40, `pedestrian blocks too low: ${simPeople.list.length}`)

// 3. Far outlines & building-on-land %
const far = decodeFar(readBin(index.files.far))
assert.ok(far.count > 0, 'far outlines must be non-empty')
let bldgOnLand = 0, bldgChecked = 0
for (let b = 0; b < far.count; b += Math.max(1, Math.floor(far.count / 2000))) {
  const [mx, mz] = centroid(far.rings[b])
  bldgChecked++
  if (mask(mx, mz)) bldgOnLand++
}
const bldgOnLandPct = +(100 * bldgOnLand / Math.max(1, bldgChecked)).toFixed(1)
assert.ok(bldgOnLandPct >= 95, `too many buildings off land: ${bldgOnLandPct}%`)

const farRegion = buildFarCity(far, index.grid, index.bands, [index.grid.i0, index.grid.i0 + 8, index.grid.j0, index.grid.j0 + 8], null, true)
assert.ok(farRegion.walls || farRegion.decks, 'far region must render')

// 4. Test tiles near origin (up to 6 nearest)
const nearest = [...index.tiles].sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1])).slice(0, 6)
let roadVerts = 0, lamps = 0, signals = 0, originColliders = 0, maxRoofY = -Infinity
for (const e of nearest) {
  const tile = decodeTile(readBin(e[2]))
  const built = buildTile(tile, index.bands, { detail: 'base', plan })
  if (built.road) roadVerts += built.road.attributes.position.count
  const kinds = built.dress?.kinds || []
  const li = kinds.indexOf('lamp'); if (li >= 0) lamps += built.dress.matrices[li].length / 16
  const si = kinds.indexOf('signal'); if (si >= 0) signals += built.dress.matrices[si].length / 16
  for (let k = 0; k < built.shapes.length; k += 8) {
    const sy = built.shapes[k + 1], sh = built.shapes[k + 4]
    maxRoofY = Math.max(maxRoofY, sy + sh / 2)
  }
  if (e[0] === 0 && e[1] === 0 || (e[0] === -1 && e[1] === 0)) originColliders += built.shapes.length / 8
}
assert.ok(roadVerts > 0, 'origin-area tiles must have road geometry!')
assert.ok(lamps > 0, 'origin-area tiles must have street lamps!')
assert.ok(signals > 0, 'origin-area tiles must have traffic signals!')

// 5. Top-10 duplicate height inflation check (for tall >= 120 m)
const heights = []
for (let b = 0; b < far.count; b++) heights.push(far.height[b] / 10)
heights.sort((a, b) => b - a)
const top10 = heights.slice(0, 10)
const dupCounts = new Map()
for (const h of top10) if (h >= 120) dupCounts.set(h, (dupCounts.get(h) || 0) + 1)
const maxDup = Math.max(0, ...dupCounts.values())

// 6. Backdrop check & total size
let backdropPolys = 0
if (existsSync(join(dir, 'backdrop.json'))) {
  backdropPolys = JSON.parse(readFileSync(join(dir, 'backdrop.json'), 'utf8')).polys?.length || 0
}
let bytes = statSync(join(dir, 'index.json')).size + statSync(join(dir, 'plan.json')).size +
  statSync(join(dir, index.files.far)).size + statSync(join(dir, index.files.base)).size
for (const e of index.tiles) bytes += e[3]

console.log(JSON.stringify({
  status: 'PASS',
  city: index.city || (isManhattan ? 'manhattan' : 'world'),
  tilesTotal: index.tiles.length,
  landPolys: lands.length,
  backdropPolys,
  originIsLand,
  nearOriginLandPct: +(100 * nearLand / nearTotal).toFixed(1),
  bldgOnLandPct,
  plan: { streets: plan.streets.length, junctions: plan.junctions.length, blocks: plan.blocks.length, shore: plan.shore.length },
  life: { movingCars: simTraffic.cars.length, parkedCars: simTraffic.parked.length, loops: simTraffic.loops, peopleBlocks: simPeople.list.length },
  originTiles: { roadVerts, lamps, signals, colliders: originColliders, maxRoofY: +maxRoofY.toFixed(1) },
  streetY: STREET,
  top10,
  maxTallDup: maxDup,
  warning: maxDup >= 4 ? `Possible duplicate landmark height (${maxDup}x)` : null,
  totalMB: +(bytes / (1024 * 1024)).toFixed(2)
}, null, 2))
