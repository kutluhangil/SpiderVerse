// Tokyo — Shinjuku · Shibuya · Roppongi race course ("Shinjuku to Tokyo Tower"),
// in the streamed island metric frame (origin at Tokyo Metropolitan Government
// Building, +X north, +Z east). This file has no imports.

export const physics = '2.6'
export const version = 'tokyo-1-p2.6'
export const title = 'Shinjuku Sky Run'
export const north = [1, 0]

// Starts atop Tokyo Metropolitan Government Building (258 m spire, WORLD_CITY_SCALE ≈ 251.5 m).
export const start = { x: 0, y: 251.5, z: 0, r: 18 }

const S = 'sphere'
// Drops into the Nishi-Shinjuku skyscraper canyon (+Z toward Shinjuku Station /
// Mode Gakuen Cocoon Tower), sweeps south past Yoyogi & NTT DoCoMo Tower into
// Shibuya Scramble Square, then drives east to Roppongi Hills & Tokyo Tower!
export const rings = [
  [120, 145, 220, 14, S],
  [240, 88, 430, 14, S],
  [10, 74, 520, 14, S],
  [-420, 82, 540, 14, S],
  [-860, 76, 860, 14, S],
  [-1550, 68, 920, 14, S],
  [-2450, 72, 950, 14, S],
  [-3380, 78, 950, 14, S],
  [-3350, 74, 1750, 14, S],
  [-3250, 82, 2650, 14, S],
  [-3220, 95, 3420, 14, S],
  [-3210, 115, 4380, 14, S],
  [-3420, 130, 4850, 14, S]
]

export const legs = [
  ['Tocho Drop', 0],
  ['Nishi-Shinjuku', 2],
  ['Yoyogi Run', 5],
  ['Shibuya', 7],
  ['Aoyama', 9],
  ['Roppongi', 10],
  ['Tokyo Tower', rings.length - 1]
].map(([name, end]) => ({ name, end }))

export const windows = { novice: [130, 210], expert: [85, 130] }
export const margin = 3
export const topSpeed = 200
export const pace = 150

const flat = (a, b) => Math.hypot(b[0] - a[0], b[2] - a[2])
const from = [start.x, start.y, start.z, start.r]
const before = i => (i ? rings[i - 1] : from)

export function facing(i) {
  const a = before(i), b = rings[i], c = rings[Math.min(rings.length - 1, i + 1)]
  let x = 0, z = 0
  for (const [p, q] of [[a, b], [b, c]]) {
    const d = flat(p, q)
    if (d) { x += (q[0] - p[0]) / d; z += (q[2] - p[2]) / d }
  }
  return Math.abs(x) > Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z) || 1]
}

export const length = rings.reduce((sum, ring, i) => sum + flat(before(i), ring), 0)
export const fastest = rings.map((ring, i) =>
  Math.floor(100 * Math.max(0, flat(before(i), ring) - ring[3] - before(i)[3] - 2 * margin) / topSpeed))
export const fastestRun = Math.floor(fastest.reduce((sum, leg) => sum + leg, 0) * topSpeed / pace)
