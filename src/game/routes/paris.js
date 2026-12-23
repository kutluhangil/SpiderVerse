// Paris — Eiffel Tower → Arc de Triomphe → La Défense race course.
// Origin at Eiffel Tower [2.294481, 48.858370], +X north, +Z east. No imports.

export const physics = '2.7'
export const version = 'paris-2-p2.6'
export const title = 'Eiffel to La Defense'
export const north = [1, 0]

// Starts atop Eiffel Tower (330 m real scale -> STREET -19.2 + 330 = 310.8 m).
export const start = { x: 0, y: 310.8, z: 0, r: 18 }

const S = 'sphere'
// Plunges north off the Eiffel Tower spire across the Seine past Trocadéro
// to Place Charles de Gaulle (Arc de Triomphe), then rockets west along
// Avenue de la Grande Armée & Pont de Neuilly into La Défense & Grande Arche!
export const rings = [
  [380, 145, -180, 14, S],
  [820, 68, -240, 14, S],
  [1280, 56, -80, 14, S],
  [1715, 58, 40, 14, S],
  [2020, 52, -460, 14, S],
  [2260, 48, -940, 14, S],
  [2640, 52, -1680, 14, S],
  [3015, 58, -2455, 14, S],
  [3395, 108, -3145, 14, S],
  [3807, 68, -4280, 16, S]
]

export const legs = [
  ['Eiffel Drop', 0],
  ['Trocadero', 1],
  ['Arc de Triomphe', 3],
  ['Porte Maillot', 5],
  ['Pont de Neuilly', 7],
  ['Tour First', 8],
  ['Grande Arche', rings.length - 1]
].map(([name, end]) => ({ name, end }))

export const windows = { novice: [120, 195], expert: [80, 120] }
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
