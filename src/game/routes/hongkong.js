// Hong Kong — Central · Bank of China · Victoria Harbour race course. No imports.
export const physics = '2.7'
export const version = 'hongkong-1-p2.6'
export const title = 'Victoria Harbour Run'
export const north = [1, 0]
export const start = { x: 0, y: 404.0, z: 0, r: 18 }
const S = 'sphere'
export const rings = [
  [-220, 210, 120, 14, S], [-580, 110, 220, 14, S], [-680, 95, 620, 14, S],
  [-620, 115, 1380, 14, S], [-240, 88, 1280, 14, S], [-160, 82, 480, 14, S],
  [-120, 92, -320, 14, S], [-480, 86, -420, 14, S], [-640, 74, -80, 14, S]
]
export const legs = [
  ['IFC2 Drop', 0], ['Bank of China', 2], ['Central Plaza', 4],
  ['The Center', 6], ['Admiralty Finish', rings.length - 1]
].map(([name, end]) => ({ name, end }))
export const windows = { novice: [90, 155], expert: [60, 90] }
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
