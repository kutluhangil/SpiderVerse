// Berlin — Mitte · Alexanderplatz · Potsdamer Platz · Spree race course.
// Origin at Fernsehturm / Alexanderplatz, +X north, +Z east. No imports.

export const physics = '2.7'
export const version = 'berlin-1-p2.6'
export const title = 'Spree & Mitte Run'
export const north = [1, 0]

export const start = { x: 0, y: 348.8, z: 0, r: 18 }

const S = 'sphere'
// Drops from Alexanderplatz / Fernsehturm across Museum Island & Spree,
// sweeps west down Unter den Linden to Potsdamer Platz towers, then east
// along the Spree toward Edge East Side!
export const rings = [
  [-120, 145, -280, 14, S],
  [-260, 74, -840, 14, S],
  [-420, 62, -1480, 14, S],
  [-740, 66, -2120, 14, S],
  [-1220, 78, -2340, 14, S],
  [-1420, 72, -1620, 14, S],
  [-1360, 62, -620, 14, S],
  [-1440, 64, 620, 14, S],
  [-1620, 76, 1820, 14, S],
  [-1680, 88, 2480, 14, S]
]

export const legs = [
  ['Alexanderplatz', 0],
  ['Spree & Mitte', 2],
  ['Potsdamer Platz', 4],
  ['Kreuzberg', 6],
  ['East Side Finish', rings.length - 1]
].map(([name, end]) => ({ name, end }))

export const windows = { novice: [115, 190], expert: [76, 115] }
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
