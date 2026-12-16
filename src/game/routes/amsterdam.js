// Amsterdam — Zuidas Skyscrapers to Amstel & Historic Canals race course.
// Origin at Ito Tower (Zuidas), +X north, +Z east. No imports.

export const physics = '2.6'
export const version = 'amsterdam-1-p2.6'
export const title = 'Zuidas & Canals Run'
export const north = [1, 0]

export const start = { x: 0, y: 100.8, z: 0, r: 18 }

const S = 'sphere'
export const rings = [
  [120, 68, 220, 14, S],
  [260, 62, 680, 14, S],
  [480, 58, 1450, 14, S],
  [780, 64, 2450, 14, S],
  [820, 72, 2900, 14, S],
  [1550, 56, 2650, 14, S],
  [2350, 54, 2200, 14, S],
  [2950, 52, 1650, 14, S],
  [3450, 52, 1150, 14, S]
]

export const legs = [
  ['Zuidas', 1],
  ['Amstel', 4],
  ['De Pijp', 6],
  ['Canals Finish', rings.length - 1]
].map(([name, end]) => ({ name, end }))

export const windows = { novice: [95, 160], expert: [62, 95] }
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
