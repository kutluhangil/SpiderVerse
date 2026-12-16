// Fetches real OpenStreetMap building footprints, heights, roads, and parks
// for Istanbul's Levent – Maslak – Büyükdere Caddesi skyscraper district
// and builds a compact, oriented metric dataset at data/istanbul/city.json.
//
// Usage: node tools/istanbul/build.mjs
import { mkdirSync, writeFileSync } from 'node:fs'

// Origin: Istanbul Sapphire (4. Levent / Büyükdere Caddesi), true north (+Z) / east (+X)
const ORIGIN_LAT = 41.0849
const ORIGIN_LON = 29.0061
const BEARING = 0
const COS_B = Math.cos(BEARING)
const SIN_B = Math.sin(BEARING)
const M_PER_LAT = 111132.92
const M_PER_LON = 111412.84 * Math.cos((ORIGIN_LAT * Math.PI) / 180)

function project(lat, lon) {
  const north = (lat - ORIGIN_LAT) * M_PER_LAT
  const east = (lon - ORIGIN_LON) * M_PER_LON
  // x across Büyükdere (eastward), z along Büyükdere (northward = +z, southward = -z)
  const x = east * COS_B - north * SIN_B
  const z = east * SIN_B + north * COS_B
  return [x, z]
}

// Verified real iconic skyscrapers along Levent – Zincirlikuyu – Maslak (heights in metres)
// Ensures flagship Istanbul towers have accurate heights even when OSM height tags are absent.
const LANDMARKS = [
  { name: 'Istanbul Sapphire', lat: 41.0849, lon: 29.0061, w: 54, d: 48, h: 261, yaw: 0, style: 'sapphire' },
  { name: 'Skyland Istanbul Office', lat: 41.1066, lon: 28.9990, w: 52, d: 46, h: 284, yaw: 0.1, style: 'glass' },
  { name: 'Skyland Istanbul Residence', lat: 41.1058, lon: 28.9998, w: 48, d: 44, h: 284, yaw: 0.1, style: 'glass' },
  { name: 'Spine Tower', lat: 41.1112, lon: 29.0205, w: 44, d: 44, h: 202, yaw: 0.05, style: 'glass' },
  { name: 'Is Kuleleri 1', lat: 41.0825, lon: 29.0119, w: 46, d: 42, h: 181, yaw: 0, style: 'stone' },
  { name: 'Is Kuleleri 2', lat: 41.0819, lon: 29.0124, w: 38, d: 36, h: 118, yaw: 0, style: 'stone' },
  { name: 'Is Kuleleri 3', lat: 41.0829, lon: 29.0126, w: 38, d: 36, h: 118, yaw: 0, style: 'stone' },
  { name: 'Levent 199', lat: 41.0803, lon: 29.0097, w: 46, d: 40, h: 170, yaw: 0, style: 'glass' },
  { name: 'OzdilekPark River Plaza', lat: 41.0772, lon: 29.0108, w: 44, d: 42, h: 170, yaw: 0, style: 'glass' },
  { name: 'OzdilekPark Wyndham', lat: 41.0764, lon: 29.0105, w: 40, d: 38, h: 148, yaw: 0, style: 'glass' },
  { name: 'QNB Kristal Kule', lat: 41.0815, lon: 29.0085, w: 42, d: 42, h: 169, yaw: 0.2, style: 'crystal' },
  { name: '42 Maslak A', lat: 41.1135, lon: 29.0218, w: 42, d: 40, h: 167, yaw: 0, style: 'glass' },
  { name: '42 Maslak B', lat: 41.1128, lon: 29.0226, w: 42, d: 40, h: 167, yaw: 0, style: 'glass' },
  { name: 'Soyak Kristalkule', lat: 41.0837, lon: 29.0092, w: 44, d: 38, h: 165, yaw: -0.1, style: 'crystal' },
  { name: 'Nidakule Levent', lat: 41.0778, lon: 29.0138, w: 46, d: 40, h: 155, yaw: 0, style: 'glass' },
  { name: 'Kanyon Tower', lat: 41.0784, lon: 29.0114, w: 40, d: 38, h: 146, yaw: 0.05, style: 'stone' },
  { name: 'Metrocity Tower 1', lat: 41.0757, lon: 29.0124, w: 36, d: 34, h: 143, yaw: 0, style: 'glass' },
  { name: 'Metrocity Tower 2', lat: 41.0752, lon: 29.0129, w: 34, d: 32, h: 132, yaw: 0, style: 'glass' },
  { name: 'Metrocity Tower 3', lat: 41.0748, lon: 29.0135, w: 34, d: 32, h: 124, yaw: 0, style: 'glass' },
  { name: 'Istanbloom', lat: 41.0736, lon: 29.0148, w: 40, d: 38, h: 150, yaw: 0.12, style: 'glass' },
  { name: 'Zorlu Center T1', lat: 41.0668, lon: 29.0165, w: 44, d: 38, h: 160, yaw: 0, style: 'stone' },
  { name: 'Zorlu Center T2', lat: 41.0661, lon: 29.0174, w: 44, d: 38, h: 145, yaw: 0, style: 'stone' },
  { name: 'Zorlu Center T3', lat: 41.0674, lon: 29.0181, w: 42, d: 36, h: 135, yaw: 0, style: 'stone' },
  { name: 'Tekfen Tower', lat: 41.0842, lon: 29.0110, w: 42, d: 36, h: 128, yaw: 0, style: 'glass' },
  { name: 'Sabanci Center 1', lat: 41.0865, lon: 29.0096, w: 38, d: 38, h: 158, yaw: 0, style: 'stone' },
  { name: 'Sabanci Center 2', lat: 41.0872, lon: 29.0099, w: 36, d: 36, h: 140, yaw: 0, style: 'stone' },
  { name: 'Sun Plaza', lat: 41.1095, lon: 29.0209, w: 38, d: 36, h: 147, yaw: 0, style: 'glass' },
  { name: 'Maslak No 1', lat: 41.1080, lon: 29.0216, w: 42, d: 38, h: 138, yaw: 0, style: 'glass' },
  { name: 'Abdi Ibrahim Tower', lat: 41.1045, lon: 29.0189, w: 38, d: 36, h: 125, yaw: 0, style: 'glass' },
  { name: 'Hilton Maslak', lat: 41.1055, lon: 29.0195, w: 44, d: 36, h: 120, yaw: 0, style: 'stone' }
]

const QUERY = `
[out:json][timeout:35];
(
  way["building"](41.068,28.997,41.114,29.024);
  way["highway"~"primary|secondary|trunk|tertiary"](41.068,28.997,41.114,29.024);
  way["leisure"="park"](41.068,28.997,41.114,29.024);
);
out body;
>;
out skel qt;
`

const MIRRORS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
]

async function fetchOSM() {
  const body = new URLSearchParams({ data: QUERY }).toString()
  for (const url of MIRRORS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'SpiderVerse-Istanbul/1.0' },
        body,
        signal: AbortSignal.timeout(40000)
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      if (json?.elements?.length) {
        console.log(`Fetched ${json.elements.length} OSM elements from ${url}`)
        return json
      }
    } catch (err) {
      console.warn(`Mirror failed (${url}): ${err.message}`)
    }
  }
  throw new Error('All Overpass mirrors failed')
}

function parseNum(s) {
  if (!s) return 0
  const m = String(s).match(/[\d.]+/)
  return m ? Number(m[0]) : 0
}

// Compute oriented bounding box aligned to the longest polygon edge
function fitOBB(pts) {
  let bestLen = 0, angle = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0]
    const dz = pts[i + 1][1] - pts[i][1]
    const len = Math.hypot(dx, dz)
    if (len > bestLen) {
      bestLen = len
      angle = Math.atan2(dz, dx)
    }
  }
  const c = Math.cos(-angle), s = Math.sin(-angle)
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity
  for (const [px, pz] of pts) {
    const rx = px * c - pz * s
    const rz = px * s + pz * c
    if (rx < minX) minX = rx
    if (rx > maxX) maxX = rx
    if (rz < minZ) minZ = rz
    if (rz > maxZ) maxZ = rz
  }
  const lx = (minX + maxX) * 0.5
  const lz = (minZ + maxZ) * 0.5
  const cx = lx * Math.cos(angle) - lz * Math.sin(angle)
  const cz = lx * Math.sin(angle) + lz * Math.cos(angle)
  return { cx, cz, w: maxX - minX, d: maxZ - minZ, yaw: -angle }
}

function deterministicHash(x, z) {
  const n = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453
  return n - Math.floor(n)
}

const osm = await fetchOSM()
const nodes = new Map()
for (const e of osm.elements) {
  if (e.type === 'node') nodes.set(e.id, [e.lat, e.lon])
}

// Build landmarks first so OSM footprints don't collide/duplicate them
const buildings = []
const landmarkBoxes = []

for (const lm of LANDMARKS) {
  const [x, z] = project(lm.lat, lm.lon)
  const rec = [
    Math.round(x * 10) / 10,
    Math.round(z * 10) / 10,
    lm.w,
    lm.d,
    lm.h,
    Math.round(lm.yaw * 1000) / 1000,
    lm.style === 'sapphire' ? 3 : lm.style === 'crystal' ? 2 : lm.style === 'glass' ? 1 : 0
  ]
  buildings.push(rec)
  landmarkBoxes.push({ x, z, r: Math.hypot(lm.w, lm.d) * 0.55 })
}

// Keep gameplay focused in the dense Zincirlikuyu – Levent – 4. Levent – Maslak skyscraper corridor
const X_MIN = -1100, X_MAX = 1700, Z_MIN = -2300, Z_MAX = 3600
const roads = []
const parks = []

for (const e of osm.elements) {
  if (e.type !== 'way' || !e.nodes || e.nodes.length < 3) continue
  const tags = e.tags || {}
  const pts = []
  for (const nid of e.nodes) {
    const ll = nodes.get(nid)
    if (ll) pts.push(project(ll[0], ll[1]))
  }
  if (pts.length < 3) continue

  if (tags.building) {
    const obb = fitOBB(pts)
    if (obb.cx < X_MIN || obb.cx > X_MAX || obb.cz < Z_MIN || obb.cz > Z_MAX) continue
    if (obb.w < 7 || obb.d < 7 || obb.w > 160 || obb.d > 160) continue
    // Skip if overlapping a placed landmark tower
    if (landmarkBoxes.some(l => Math.hypot(obb.cx - l.x, obb.cz - l.z) < l.r + Math.min(obb.w, obb.d) * 0.35)) continue

    let h = parseNum(tags.height)
    const levels = parseNum(tags['building:levels'])
    if (!h && levels) h = levels * 3.8
    const distFromAve = Math.abs(obb.cx)
    const rnd = deterministicHash(obb.cx, obb.cz)
    if (!h) {
      // Realistic Levent/Maslak vertical gradient: towers along Büyükdere (|x|<280), mid-rises further out
      if (distFromAve < 220 && obb.w * obb.d > 480) {
        h = 34 + rnd * 64
      } else if (distFromAve < 420 && obb.w * obb.d > 260) {
        h = 20 + rnd * 34
      } else {
        h = 12 + rnd * 18
      }
    }
    h = Math.max(10, Math.min(260, Math.round(h)))
    // Style: 0 = stone/masonry, 1 = glass tower, 2 = crystal/curtain wall
    const style = h >= 60 ? (rnd > 0.3 ? 1 : 2) : h >= 32 ? (rnd > 0.55 ? 1 : 0) : 0
    buildings.push([
      Math.round(obb.cx * 10) / 10,
      Math.round(obb.cz * 10) / 10,
      Math.round(obb.w * 10) / 10,
      Math.round(obb.d * 10) / 10,
      h,
      Math.round(obb.yaw * 1000) / 1000,
      style
    ])
  } else if (tags.highway) {
    const seg = []
    for (const [px, pz] of pts) {
      if (px >= X_MIN - 100 && px <= X_MAX + 100 && pz >= Z_MIN - 100 && pz <= Z_MAX + 100) {
        seg.push([Math.round(px), Math.round(pz)])
      }
    }
    if (seg.length >= 2) {
      const width = tags.highway === 'trunk' || tags.highway === 'primary' ? 22 : tags.highway === 'secondary' ? 14 : 9
      roads.push([width, seg])
    }
  } else if (tags.leisure === 'park') {
    const obb = fitOBB(pts)
    if (obb.cx >= X_MIN && obb.cx <= X_MAX && obb.cz >= Z_MIN && obb.cz <= Z_MAX && obb.w >= 18 && obb.d >= 18) {
      parks.push([
        Math.round(obb.cx),
        Math.round(obb.cz),
        Math.round(Math.min(180, obb.w)),
        Math.round(Math.min(180, obb.d)),
        Math.round(obb.yaw * 1000) / 1000
      ])
    }
  }
}

// Keep top ~1600 most prominent buildings (all 30 flagship skyscrapers + dense Levent/Maslak blocks)
const landmarksSlice = buildings.slice(0, LANDMARKS.length)
const rest = buildings.slice(LANDMARKS.length)
  .sort((a, b) => (b[4] * Math.sqrt(b[2] * b[3])) - (a[4] * Math.sqrt(a[2] * a[3])))
  .slice(0, 1570)

// Keep roads clean and compact
const prunedRoads = roads.slice(0, 320)

const payload = {
  source: 'OpenStreetMap contributors (ODbL) — Levent / Maslak / Buyukdere Caddesi, Istanbul',
  origin: { lat: ORIGIN_LAT, lon: ORIGIN_LON, bearingDeg: 0 },
  bounds: { xMin: X_MIN, xMax: X_MAX, zMin: Z_MIN, zMax: Z_MAX },
  buildings: [...landmarksSlice, ...rest],
  roads: prunedRoads,
  parks: parks.slice(0, 40)
}

mkdirSync('data/istanbul', { recursive: true })
writeFileSync('data/istanbul/city.json', JSON.stringify(payload))
console.log(
  `Built data/istanbul/city.json: ${payload.buildings.length} buildings, ${payload.roads.length} roads, ${payload.parks.length} parks`
)
