// London — City of London · The Shard · Canary Wharf race course. No imports.
export const physics = '2.6'
export const version = 'london-1-p2.6'
export const title = 'City & Thames Run'
export const north = [1, 0]
export const start = { x: 0, y: 272.8, z: 0, r: 18 }
const S = 'sphere'
export const rings = [
  [-180, 155, 80, 14, S], [-480, 88, -60, 14, S], [-1080, 115, -240, 14, S],
  [-860, 82, 420, 14, S], [-460, 74, 1280, 14, S], [-680, 78, 2450, 14, S],
  [-920, 92, 3680, 14, S], [-1060, 115, 4350, 14, S]
]
export const legs = [
  ['Bishopsgate', 0], ['The Shard', 2], ['Thames Run', 5], ['Canary Wharf', rings.length - 1]
].map(([name, end]) => ({ name, end }))
export const windows = { novice: [110, 180], expert: [74, 110] }
export const margin = 3, topSpeed = 200, pace = 150
const flat = (a, b) => Math.hypot(b[0] - a[0], b[2] - a[2])
const from = [start.x, start.y, start.z, start.r]
const before = i => (i ? rings[i - 1] : from)
export function facing(i) {
  const a = before(i), b = rings[i], c = rings[Math.min(rings.length - 1, i + 1)]
  let x = 0, z = 0
  for (const [p, q] of [[a, b], [b, c]]) { const d = flat(p, q); if (d) { x += (q[0] - p[0]) / d; z += (q[2] - p[2]) / d } }
  return Math.abs(x) > Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z) || 1]
}
export const length = rings.reduce((sum, ring, i) => sum + flat(before(i), ring), 0)
export const fastest = rings.map((ring, i) => Math.floor(100 * Math.max(0, flat(before(i), ring) - ring[3] - before(i)[3] - 2 * margin) / topSpeed))
export const fastestRun = Math.floor(fastest.reduce((sum, leg) => sum + leg, 0) * topSpeed / pace)
