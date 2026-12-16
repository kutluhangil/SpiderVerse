// Frankfurt — "Mainhattan Skyline" race course.
// Origin at Commerzbank Tower (259 m), +X north, +Z east. No imports.

export const physics = '2.6'
export const version = 'frankfurt-1-p2.6'
export const title = 'Mainhattan Skyline Run'
export const north = [1, 0]

export const start = { x: 0, y: 278.8, z: 0, r: 18 }

const S = 'sphere'
// Drops from Commerzbank Tower through FOUR & Main Tower, dives west to
// Westendstrasse 1 & Messeturm, sweeps south along Main River and east to ECB!
export const rings = [
  [120, 145, -160, 14, S],
  [210, 88, -420, 14, S],
  [60, 76, -860, 14, S],
  [140, 92, -1480, 14, S],
  [-220, 74, -1380, 14, S],
  [-320, 62, -620, 14, S],
  [-340, 58, 220, 14, S],
  [-240, 66, 1180, 14, S],
  [-160, 88, 1960, 14, S],
  [240, 74, 980, 14, S],
  [360, 72, 120, 14, S]
]

export const legs = [
  ['Commerzbank', 0],
  ['Bankenviertel', 2],
  ['Messeturm', 4],
  ['Main River', 6],
  ['ECB Tower', 8],
  ['Opernturm Finish', rings.length - 1]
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
