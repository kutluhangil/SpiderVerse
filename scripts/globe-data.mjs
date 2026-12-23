// The title page's globe (src/title/globe.js) draws the land of Natural
// Earth's 1:110m land polygons (public domain, naturalearthdata.com),
// simplified and written into src/cities/globe-data.js.
//   node scripts/globe-data.mjs [ne_110m_land.geojson]   (fetched if left out)
import { readFile, writeFile } from 'node:fs/promises'

const SOURCE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson'
const TOLERANCE = .2, STEP = 10, SMALLEST = 1

const text = process.argv[2] ? await readFile(process.argv[2],'utf8') : await (await fetch(SOURCE)).text()
const land = JSON.parse(text)

// Douglas-Peucker on [lon, lat] degrees.
function simplify(points,tolerance) {
  if (points.length < 4) return points
  const keep = new Uint8Array(points.length)
  keep[0] = keep[points.length-1] = 1
  const stack = [[0,points.length-1]]
  while (stack.length) {
    const [a,b] = stack.pop(), [ax,ay] = points[a], [bx,by] = points[b]
    const dx = bx-ax, dy = by-ay, l = Math.hypot(dx,dy) || 1
    let far = -1, at = -1
    for (let i = a+1; i < b; i++) {
      const d = Math.abs(dy*(points[i][0]-ax)-dx*(points[i][1]-ay))/l
      if (d > far) { far = d; at = i }
    }
    if (far > tolerance) { keep[at] = 1; stack.push([a,at],[at,b]) }
  }
  return points.filter((_,i) => keep[i])
}
const area = ring => Math.abs(ring.reduce((s,[x,y],i) => { const [u,v] = ring[(i+1)%ring.length]; return s+x*v-u*y },0))/2

const rings = []
for (const f of land.features) {
  const polygons = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  for (const polygon of polygons) {
    // A closed ring starts and ends on one point: simplified in two halves.
    const whole = polygon[0], mid = whole.length >> 1
    const ring = [...simplify(whole.slice(0,mid+1),TOLERANCE).slice(0,-1),...simplify(whole.slice(mid),TOLERANCE)]
    if (ring.length < 4 || area(ring) < SMALLEST) continue
    // Tenths of a degree, each point after the first as a step from the last.
    let px = 0, py = 0
    rings.push(ring.slice(0,-1).flatMap(([x,y]) => {
      const qx = Math.round(x*STEP), qy = Math.round(y*STEP), out = [qx-px,qy-py]
      px = qx; py = qy
      return out
    }))
  }
}
const body = `// Land for the title page's globe: Natural Earth 1:110m land polygons
// (public domain), simplified by scripts/globe-data.mjs. Each ring is
// [longitude, latitude] in tenths of a degree, every point after the first
// a step from the one before.
export const STEP = ${STEP}
export const LAND = ${JSON.stringify(rings)}
`
await writeFile('src/cities/globe-data.js',body)
console.log(`${rings.length} rings, ${rings.reduce((s,r) => s+r.length/2,0)} points, ${(body.length/1024).toFixed(1)} KB`)
