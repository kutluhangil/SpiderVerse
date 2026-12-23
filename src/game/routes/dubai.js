// Dubai — Burj Khalifa Drop & Sheikh Zayed Road race course. No imports.
export const physics = '2.7'
export const version = 'dubai-1-p2.6'
export const title = 'Burj & Sheikh Zayed Run'
export const north = [1, 0]
export const start = { x: 0, y: 808.8, z: 0, r: 22 }
const S = 'sphere'
export const rings = [
  [260, 290, 120, 15, S], [680, 140, 240, 14, S], [1180, 115, 380, 14, S],
  [1720, 125, 580, 14, S], [2240, 145, 840, 14, S], [1620, 110, 620, 14, S],
  [780, 95, 320, 14, S], [-180, 90, -140, 14, S], [-840, 115, -920, 14, S], [-1280, 130, -1580, 14, S]
]
export const legs = [
  ['Burj Drop', 0], ['DIFC', 2], ['Emirates Towers', 4],
  ['Downtown', 7], ['Business Bay Finish', rings.length - 1]
].map(([name, end]) => ({ name, end }))
export const windows = { novice: [105, 175], expert: [70, 105] }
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
