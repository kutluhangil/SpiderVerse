// Istanbul — Levent / Maslak race course ("Buyukdere Run"), in the shape of
// course.js and manhattan.js. Distances are metres in Istanbul's local metric
// frame (origin at Istanbul Sapphire, +Z north toward Maslak, +X east toward
// the Bosphorus). This file has no imports.

export const physics = '2.6'
export const version = 'istanbul-1-p2.6'
export const title = 'Buyukdere Run'
export const north = [0, 1]

// Starts on the observation deck rooftop of Istanbul Sapphire (261 m).
export const start = { x: 0, y: 261.2, z: 0, r: 16 }

const S = 'sphere'
// Checkpoints sweep south down Buyukdere Caddesi past QNB Kristal Kule,
// Levent 199, Is Kuleleri, Kanyon, OzdilekPark and Metrocity, then arc back
// over Levent Plaza and Sabanci Center.
export const rings = [
  [70, 155, -110, 13, S],
  [165, 78, -265, 13, S],
  [255, 62, -430, 13, S],
  [355, 55, -610, 13, S],
  [445, 48, -780, 13, S],
  [540, 58, -960, 13, S],
  [650, 72, -1120, 13, S],
  [730, 88, -890, 13, S],
  [640, 76, -640, 13, S],
  [565, 86, -420, 13, S],
  [430, 95, -180, 13, S],
  [310, 84, 60, 13, S],
  [225, 92, 260, 13, S],
  [95, 70, 195, 13, S]
]

export const legs = [
  ['Sapphire Drop', 0],
  ['Buyukdere', 2],
  ['Levent 199', 4],
  ['Kanyon', 6],
  ['Metrocity Arc', 8],
  ['Is Kuleleri', 10],
  ['Sabanci Finish', rings.length - 1]
].map(([name, end]) => ({ name, end }))

export const windows = { novice: [70, 115], expert: [45, 70] }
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
