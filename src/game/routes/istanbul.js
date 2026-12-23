// Istanbul — Levent / Maslak / Büyükdere race course ("Buyukdere Run"),
// in the streamed island metric frame (origin at Istanbul Sapphire, +X north
// toward Maslak, +Z east toward the Bosphorus). This file has no imports.

export const physics = '2.7'
export const version = 'istanbul-2-p2.6'
export const title = 'Buyukdere Run'
export const north = [1, 0]

// Starts atop Istanbul Sapphire (STREET -19.2 + WORLD_CITY_SCALE 261 m ≈ 254.9 m).
export const start = { x: 0, y: 254.9, z: 0, r: 16 }

const S = 'sphere'
// Sweeps south down Büyükdere Caddesi (-X, +Z) past Soyak Kristalkule,
// QNB Kristal Kule, İş Kuleleri, Levent 199, Kanyon, ÖzdilekPark and Metrocity,
// then arcs back north along Levent & Sabancı Center to finish near Sapphire.
export const rings = [
  [-110, 145, 75, 13, S],
  [-265, 65, 170, 13, S],
  [-420, 52, 265, 13, S],
  [-610, 48, 365, 13, S],
  [-780, 45, 445, 13, S],
  [-960, 54, 535, 13, S],
  [-1120, 68, 645, 13, S],
  [-890, 82, 725, 13, S],
  [-640, 72, 635, 13, S],
  [-420, 80, 560, 13, S],
  [-180, 88, 425, 13, S],
  [60, 78, 305, 13, S],
  [255, 84, 215, 13, S],
  [185, 62, 90, 13, S]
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

export const windows = { novice: [75, 125], expert: [48, 75] }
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
