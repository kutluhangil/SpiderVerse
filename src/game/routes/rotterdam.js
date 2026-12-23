// Rotterdam — "Manhattan on the Maas" race course.
// Origin at De Zalmhaventoren (215 m), +X north, +Z east. No imports.

export const physics = '2.7'
export const version = 'rotterdam-1-p2.6'
export const title = 'Maas & Erasmus Run'
export const north = [1, 0]

export const start = { x: 0, y: 195.8, z: 0, r: 18 }

const S = 'sphere'
export const rings = [
  [30, 120, 320, 14, S],
  [-220, 74, 520, 14, S],
  [-360, 68, 660, 14, S],
  [-60, 82, 820, 14, S],
  [480, 66, 620, 14, S],
  [960, 74, 580, 14, S],
  [1240, 72, 120, 14, S],
  [1620, 78, -560, 14, S],
  [760, 74, -220, 14, S],
  [160, 62, -60, 14, S]
]

export const legs = [
  ['Zalmhaven Drop', 0],
  ['Kop van Zuid', 3],
  ['Maastoren', 5],
  ['Weena', 7],
  ['CoolTower Finish', rings.length - 1]
].map(([name, end]) => ({ name, end }))

export const windows = { novice: [85, 145], expert: [55, 85] }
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
