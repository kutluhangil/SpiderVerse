// Chicago — The Loop, Willis Tower & Riverwalk race course. No imports.
export const physics = '2.7'
export const version = 'chicago-1-p2.6'
export const title = 'Loop & River Run'
export const north = [1, 0]
export const start = { x: 0, y: 451.8, z: 0, r: 18 }
const S = 'sphere'
export const rings = [
  [180, 220, 120, 14, S], [520, 95, 260, 14, S], [960, 82, 520, 14, S],
  [1080, 92, 980, 14, S], [1480, 88, 1180, 14, S], [2180, 110, 1080, 14, S],
  [1820, 85, 580, 14, S], [980, 76, 480, 14, S], [420, 74, 180, 14, S], [-180, 70, 60, 14, S]
]
export const legs = [
  ['Willis Drop', 0], ['Wacker Drive', 2], ['Chicago River', 4],
  ['Hancock Peak', 6], ['The Loop Finish', rings.length - 1]
].map(([name, end]) => ({ name, end }))
export const windows = { novice: [95, 165], expert: [65, 95] }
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
