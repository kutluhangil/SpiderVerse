// A back print, painted on a 1024 canvas the jacket's print slot reads
// (print.js draws Rook's): spray-paint mist, flat shapes and ink strokes.
import { CanvasTexture } from 'three'
import { TAU, cos, sin, rng } from '../atelier.js'

export function stencil(seed, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const g = canvas.getContext('2d', {willReadFrequently: true})
  const rand = rng(seed)
  // A cloud of sprayed dots around (cx, cy).
  const spray = (col, cx, cy, n, rad) => {
    g.fillStyle = col
    for (let i = 0; i < n; i++) {
      const a = rand() * TAU, r = rad * rand() ** 1.35
      g.globalAlpha = 0.2 + 0.75 * rand()
      g.beginPath()
      g.arc(cx + r * cos(a), cy + r * sin(a), 0.8 + rand() ** 2.6 * 4, 0, TAU)
      g.fill()
    }
    g.globalAlpha = 1
  }
  const poly = (pts, col, alpha = 1) => {
    g.globalAlpha = alpha
    g.fillStyle = col
    g.beginPath()
    g.moveTo(...pts[0])
    for (const p of pts.slice(1)) g.lineTo(...p)
    g.closePath()
    g.fill()
    g.globalAlpha = 1
  }
  const stroke = (pts, col, width) => {
    g.strokeStyle = col
    g.lineWidth = width
    g.lineJoin = g.lineCap = 'round'
    g.beginPath()
    g.moveTo(...pts[0])
    for (const p of pts.slice(1)) g.lineTo(...p)
    g.stroke()
  }
  // A star of `n` points, alternating radii, turned by `turn`.
  const star = (cx, cy, n, outer, inner, turn = -Math.PI / 2) =>
    Array.from({length: 2 * n}, (_, i) => {
      const r = i % 2 ? inner : outer, a = turn + i * Math.PI / n
      return [cx + r * cos(a), cy + r * sin(a)]
    })
  paint({g, rand, spray, poly, stroke, star})
  const tex = new CanvasTexture(canvas)
  tex.flipY = false
  return tex
}
