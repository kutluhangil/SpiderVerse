// Universal PLAN_VERSION = 3 street, junction, block, shore, park and zone
// builder for any SpiderVerse world city. Produces the exact JSON schema read
// by src/island/plan.js so layRoad, pavements, lampFaces, signalJunctions,
// streetMetal, islandTraffic, islandPeople, waterfront and blockEngine all work
// identically to Manhattan — with zero Manhattan-hardcoded coordinates.
import { PLAN_VERSION } from '../../src/island/plan.js'
import { bandAt } from '../../src/island/dress/common.js'
import { STREET, HIGHWAY, PAVEMENT } from '../../src/island/dress/streets.js'
import { phase } from '../../src/world/street/fleet.js'

const round = v => Math.round(v * 100) / 100
const lanesFor = width => Math.max(1, Math.min(3, Math.floor((width / 2 - 2.4) / 3.2 + 0.35)))
const lanesOneWay = width => Math.max(1, Math.min(4, Math.floor((width - 4.8) / 3.2 + 0.35)))
const lanesHighway = width => Math.max(1, Math.min(4, Math.round(width / 3.5)))

function lanesOf(way, total, width, highway = false) {
  if (way === 2) return [0, 0]
  if (highway) {
    const n = Math.max(1, Math.min(lanesHighway(way === 0 ? width / 2 : width), total ? (way === 0 ? Math.floor(total / 2) : total) : 4))
    return way === 1 ? [n, 0] : way === -1 ? [0, n] : [n, n]
  }
  const cap = n => (total ? Math.max(1, Math.min(n, way === 0 ? Math.max(1, Math.floor(total / 2)) : total)) : n)
  if (way === 1 || way === -1) {
    const n = cap(lanesOneWay(width))
    return way === 1 ? [n, 0] : [0, n]
  }
  const n = cap(lanesFor(width))
  return [n, n]
}

function polyLen(p) {
  let l = 0
  for (let k = 2; k < p.length; k += 2) l += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1])
  return l
}

function splitLong(p, maxLen = 280) {
  const total = polyLen(p)
  if (total <= maxLen) return [p]
  const parts = Math.ceil(total / maxLen)
  const target = total / parts
  const out = []
  let cur = [p[0], p[1]], acc = 0
  for (let k = 2; k < p.length; k += 2) {
    let ax = p[k - 2], az = p[k - 1], bx = p[k], bz = p[k + 1]
    let seg = Math.hypot(bx - ax, bz - az)
    if (seg < 0.05) continue
    while (acc + seg >= target && out.length < parts - 1) {
      const rem = target - acc
      const t = rem / seg
      const mx = ax + (bx - ax) * t, mz = az + (bz - az) * t
      cur.push(mx, mz)
      out.push(cur)
      cur = [mx, mz]
      ax = mx; az = mz; seg -= rem; acc = 0
    }
    if (seg > 0.05) { cur.push(bx, bz); acc += seg }
  }
  if (cur.length >= 4) out.push(cur)
  return out
}

function simplifyLine(p, tol = 0.8) {
  const n = p.length / 2
  if (n <= 2) return p.slice()
  const out = [p[0], p[1]]
  let lx = p[0], lz = p[1]
  for (let k = 1; k < n - 1; k++) {
    const x = p[2 * k], z = p[2 * k + 1]
    if (Math.hypot(x - lx, z - lz) < tol) continue
    const nx = p[2 * (k + 1)], nz = p[2 * (k + 1) + 1]
    const dx = nx - lx, dz = nz - lz, dl = Math.hypot(dx, dz) || 1
    const perp = Math.abs((x - lx) * dz - (z - lz) * dx) / dl
    if (perp >= tol * 0.5) { out.push(x, z); lx = x; lz = z }
  }
  out.push(p[p.length - 2], p[p.length - 1])
  return out
}

function leaving(s, n, nodes) {
  const p = s[10], at = s[0] === n
  const [x0, z0, x1, z1] = at ? [p[0], p[1], p[2], p[3]] : [p[p.length - 2], p[p.length - 1], p[p.length - 4], p[p.length - 3]]
  const l = Math.hypot(x1 - x0, z1 - z0) || 1
  return { ux: (x1 - x0) / l, uz: (z1 - z0) / l, half: s[2] / 2, x: nodes[n][0], z: nodes[n][1] }
}

function buildJunctions(nodes, streets) {
  const by = nodes.map(() => [])
  streets.forEach((s, i) => { by[s[0]].push(i); by[s[1]].push(i) })
  return nodes.map(([x, z], n) => {
    const out = by[n].map(i => ({ i, ...leaving(streets[i], n, nodes) }))
    out.sort((p, q) => Math.atan2(p.uz, p.ux) - Math.atan2(q.uz, q.ux))
    const outline = []
    for (let k = 0; k < out.length && out.length > 1; k++) {
      const a = out[k], b = out[(k + 1) % out.length]
      const pa = [x + a.uz * a.half, z - a.ux * a.half]
      const pb = [x - b.uz * b.half, z + b.ux * b.half]
      const den = a.ux * b.uz - a.uz * b.ux
      let cx, cz
      if (Math.abs(den) > 0.05) {
        const t = ((pb[0] - pa[0]) * b.uz - (pb[1] - pa[1]) * b.ux) / den
        const tt = Math.max(0, Math.min(t, 3 * Math.max(a.half, b.half)))
        cx = pa[0] + a.ux * tt; cz = pa[1] + a.uz * tt
      } else {
        cx = (pa[0] + pb[0]) / 2; cz = (pa[1] + pb[1]) / 2
      }
      outline.push(round(cx), round(cz))
    }
    return [
      round(x), round(z), round(phase(x, z, false)), round(phase(x, z, true)),
      out.map(o => o.i), out.map(o => round(Math.atan2(-o.ux, -o.uz))), outline
    ]
  })
}

function area(ring) {
  let a2 = 0
  for (let j = 0; j < ring.length; j += 2) {
    const i = (j + 2) % ring.length
    a2 += ring[j] * ring[i + 1] - ring[i] * ring[j + 1]
  }
  return a2 / 2
}

function away(x, z, p) {
  let best = Infinity
  for (let k = 0; k + 3 < p.length; k += 2) {
    const dx = p[k + 2] - p[k], dz = p[k + 3] - p[k + 1], l2 = dx * dx + dz * dz || 1
    const t = Math.max(0, Math.min(1, ((x - p[k]) * dx + (z - p[k + 1]) * dz) / l2))
    best = Math.min(best, Math.hypot(p[k] + dx * t - x, p[k + 1] + dz * t - z))
  }
  return best
}

function crosses(ring) {
  const n = ring.length / 2
  if (n > 80) return true
  const side = (ax, az, bx, bz, cx, cz) => (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
  for (let i = 0; i < n; i++) {
    const ax = ring[2 * i], az = ring[2 * i + 1], bx = ring[2 * ((i + 1) % n)], bz = ring[2 * ((i + 1) % n) + 1]
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue
      const cx = ring[2 * j], cz = ring[2 * j + 1], dx = ring[2 * ((j + 1) % n)], dz = ring[2 * ((j + 1) % n) + 1]
      if (side(ax, az, bx, bz, cx, cz) * side(ax, az, bx, bz, dx, dz) < 0 &&
          side(cx, cz, dx, dz, ax, az) * side(cx, cz, dx, dz, bx, bz) < 0) return true
    }
  }
  return false
}

function corners(lines) {
  lines = lines.slice()
  for (let pass = 0; pass < 400 && lines.length >= 3; pass++) {
    const ring = []
    for (let j = 0; j < lines.length; j++) {
      const a = lines[j], b = lines[(j + 1) % lines.length]
      const den = a.ux * b.uz - a.uz * b.ux
      if (Math.abs(den) < 0.02) { ring.push((a.x1 + b.x0) / 2, (a.z1 + b.z0) / 2); continue }
      const t = ((b.x0 - a.x0) * b.uz - (b.z0 - a.z0) * b.ux) / den
      ring.push(a.x0 + a.ux * t, a.z0 + a.uz * t)
    }
    const n = lines.length
    let worst = -1, least = -0.25
    for (let j = 0; j < n; j++) {
      const i = (j - 1 + n) % n, a = lines[j]
      const along = (ring[2 * j] - ring[2 * i]) * a.ux + (ring[2 * j + 1] - ring[2 * i + 1]) * a.uz
      if (along < least) { least = along; worst = j }
    }
    if (worst < 0) { ring.lines = lines; return ring }
    lines.splice(worst, 1)
  }
  return null
}

function sides(loop, half, streets, front) {
  const lines = []
  for (const k of loop) {
    const h = half[k], s = streets[h.i], p = s[10]
    const pts = []
    if (h.fwd) for (let j = 0; j < p.length; j += 2) pts.push(p[j], p[j + 1])
    else for (let j = p.length - 2; j >= 0; j -= 2) pts.push(p[j], p[j + 1])
    const d = front(s, h.fwd)
    for (let j = 0; j + 3 < pts.length; j += 2) {
      const dx = pts[j + 2] - pts[j], dz = pts[j + 3] - pts[j + 1], l = Math.hypot(dx, dz)
      if (l < 0.5) continue
      const ux = dx / l, uz = dz / l, nx = uz, nz = -ux
      lines.push({ x0: pts[j] + nx * d, z0: pts[j + 1] + nz * d, x1: pts[j + 2] + nx * d, z1: pts[j + 3] + nz * d, ux, uz, street: h.i, length: l })
    }
  }
  return lines
}

function buildBlocks(nodes, streets, maxBlocks = 3500) {
  const half = []
  streets.forEach((s, i) => {
    if (s[3] !== 3) half.push({ i, from: s[0], to: s[1], fwd: true }, { i, from: s[1], to: s[0], fwd: false })
  })
  const out = nodes.map(() => [])
  half.forEach((h, k) => {
    const p = streets[h.i][10]
    const [x0, z0, x1, z1] = h.fwd ? [p[0], p[1], p[2], p[3]] : [p[p.length - 2], p[p.length - 1], p[p.length - 4], p[p.length - 3]]
    h.angle = Math.atan2(z1 - z0, x1 - x0)
    out[h.from].push(k)
  })
  for (const list of out) list.sort((p, q) => half[p].angle - half[q].angle)
  const twin = k => k ^ 1
  const used = new Uint8Array(half.length), rows = []
  for (let k0 = 0; k0 < half.length && rows.length < maxBlocks; k0++) {
    if (used[k0]) continue
    const loop = []
    let k = k0
    for (let guard = 0; guard < 120 && !used[k]; guard++) {
      used[k] = 1
      loop.push(k)
      const list = out[half[k].to], back = twin(k), at = list.indexOf(back)
      if (at < 0) break
      k = list[(at + 1) % list.length]
    }
    if (k !== k0 || loop.length < 3) continue
    let middle = 0
    for (const hk of loop) {
      const h = half[hk], [ax, az] = nodes[h.from], [bx, bz] = nodes[h.to]
      middle += ax * bz - bx * az
    }
    if (!(-middle / 2 > 320 && -middle / 2 < 260000)) continue
    const inside = new Set(loop)
    const outline = loop.filter(hk => !inside.has(twin(hk)))
    if (outline.length < 3 || outline.length > 60) continue
    let ring = null, lines = null
    for (const reach of [12, 0, -PAVEMENT]) {
      lines = sides(outline, half, streets, (s, fwd) => {
        const plain = s[2] / 2 + PAVEMENT + Math.min(0, reach)
        return reach > 0 ? Math.min((fwd ? s[8] : s[9]) || plain, s[2] / 2 + PAVEMENT + reach) : plain
      })
      ring = corners(lines)
      if (ring) lines = ring.lines
      if (ring && -area(ring) > 120) break
      ring = null
    }
    if (!ring || ring.length > 160) continue
    const faces = []
    const n = ring.length / 2
    for (let j = 0; j < n; j++) {
      const x0 = ring[2 * ((j - 1 + n) % n)], z0 = ring[2 * ((j - 1 + n) % n) + 1]
      const x1 = ring[2 * j], z1 = ring[2 * j + 1]
      const l = Math.hypot(x1 - x0, z1 - z0)
      if (l < 0.6) continue
      const ux = (x1 - x0) / l, uz = (z1 - z0) / l
      const yaw = Math.atan2(-uz, ux)
      const last = faces.at(-1)
      if (last && last.street === lines[j].street && Math.abs(Math.atan2(Math.sin(yaw - last.yaw), Math.cos(yaw - last.yaw))) < 0.08) {
        last.x1 = x1; last.z1 = z1
        continue
      }
      faces.push({ x0, z0, x1, z1, yaw, street: lines[j].street })
    }
    if (faces.length < 3 || crosses(ring)) continue
    if (faces.some(f => away((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, streets[f.street][10]) > streets[f.street][2] / 2 + 45)) continue
    let broken = false
    for (let j = 0; j < faces.length; j++) {
      const a = faces[j], b = faces[(j + 1) % faces.length]
      if (Math.hypot(a.x1 - b.x0, a.z1 - b.z0) > 1.0) { broken = true; break }
    }
    if (broken) continue
    rows.push([
      ring.map(round),
      faces.map(f => {
        const yaw = Math.atan2(-(f.z1 - f.z0), f.x1 - f.x0)
        const name = Math.abs(Math.sin(yaw)) > Math.abs(Math.cos(yaw)) ? (Math.sin(yaw) > 0 ? 'E' : 'W') : (Math.cos(yaw) > 0 ? 'S' : 'N')
        return [round((f.x0 + f.x1) / 2), round((f.z0 + f.z1) / 2), Math.round(yaw * 1e4) / 1e4, round(Math.hypot(f.x1 - f.x0, f.z1 - f.z0)), name, f.street]
      })
    ])
  }
  return rows
}

function buildShore(landPolys, bounds, maxSegs = 2200) {
  const [bx0, bz0, bx1, bz1] = bounds
  const eps = 18
  // Skip edges lying flush along the rectangular city clip boundary (inland cut, not real water).
  const onClip = (ax, az, bx, bz) =>
    (Math.abs(ax - bx0) < eps && Math.abs(bx - bx0) < eps) ||
    (Math.abs(ax - bx1) < eps && Math.abs(bx - bx1) < eps) ||
    (Math.abs(az - bz0) < eps && Math.abs(bz - bz0) < eps) ||
    (Math.abs(az - bz1) < eps && Math.abs(bz - bz1) < eps)
  const rows = []
  for (const rings of landPolys) {
    for (const r of rings) {
      const n = r.length / 2
      if (n < 3) continue
      // Keep oriented so land is on the LEFT of travel (-dz, dx): outer ring has area > 0, hole < 0.
      // In compile.mjs outer is area > 0 (CCW in x,z), which already puts land on the right/left consistently;
      // shoreRuns checks per-chain/loop sign.
      for (let k = 0; k < n && rows.length < maxSegs; k++) {
        const ax = r[2 * k], az = r[2 * k + 1]
        const bx = r[2 * ((k + 1) % n)], bz = r[2 * ((k + 1) % n) + 1]
        if (Math.hypot(bx - ax, bz - az) < 8) continue
        if (onClip(ax, az, bx, bz)) continue
        rows.push([round(ax), round(az), round(bx), round(bz)])
      }
    }
  }
  return rows
}

export function buildCityPlan({
  rawStreets,
  landPolys,
  parks,
  bounds,
  bands,
  zones = [],
  project,
  maxStreets = 8500
}) {
  // Prioritize arterial roads first, then residential closest to origin so huge
  // metros stay inside Manhattan's ~9,000-segment 60 FPS traffic budget.
  const ranked = [...rawStreets].map(s => {
    const prio = s.kind === HIGHWAY ? 0 : s.width >= 15 ? 1 : s.width >= 12 ? 2 : s.width >= 10 ? 3 : 4
    return { s, prio, d: Math.hypot(s.cx, s.cz) }
  }).sort((a, b) => a.prio - b.prio || a.d - b.d)

  const nodes = [], at = new Map(), streets = [], edgeSet = new Set()
  const snap = 1.6
  const node = (x, z) => {
    const kx = Math.round(x / 2), kz = Math.round(z / 2)
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const n = at.get((kx + dx) * 1000003 + (kz + dz))
      if (n !== undefined && Math.hypot(nodes[n][0] - x, nodes[n][1] - z) < snap) return n
    }
    const id = nodes.length
    nodes.push([x, z])
    at.set(kx * 1000003 + kz, id)
    return id
  }

  for (const { s } of ranked) {
    if (streets.length >= maxStreets) break
    if (s.kind !== STREET && s.kind !== HIGHWAY) continue
    const cleanPts = simplifyLine(s.points, 1.0)
    if (cleanPts.length < 4 || polyLen(cleanPts) < 4) continue
    for (const chunk of splitLong(cleanPts, 280)) {
      if (streets.length >= maxStreets) break
      const n = chunk.length
      if (n < 4 || polyLen(chunk) < 4) continue
      const x0 = chunk[0], z0 = chunk[1], x1 = chunk[n - 2], z1 = chunk[n - 1]
      const a = node(x0, z0), b = node(x1, z1)
      if (a === b) continue
      const ek = a < b ? `${a}:${b}` : `${b}:${a}`
      if (edgeSet.has(ek)) continue
      edgeSet.add(ek)
      const [left, right] = s.faces || [0, 0]
      const highway = s.kind === HIGHWAY
      const kerbs = left && right ? left + right - 2 * PAVEMENT : 0
      const road = s.width > 5 ? Math.min(s.width, 36) : kerbs > 6 ? Math.min(kerbs, 28) : 9.5
      const dx = x1 - x0, dz = z1 - z0
      const cls = highway ? 3 : Math.abs(dx) > 2.2 * Math.abs(dz) ? 1 : Math.abs(dz) > 2.2 * Math.abs(dx) ? 0 : 2
      const way = s.oneway ?? 0
      const [ab, ba] = lanesOf(way, s.lanes || 0, road, highway)
      // Snap chunk ends to the exact junction coordinates for tight road joins.
      const pts = chunk.slice()
      pts[0] = nodes[a][0]; pts[1] = nodes[a][1]
      pts[n - 2] = nodes[b][0]; pts[n - 1] = nodes[b][1]
      streets.push([
        a, b, round(road), cls, ab, ba, way,
        round(Math.atan2(dx, dz)), round(left), round(right),
        pts.map(round), bandAt(bands, (x0 + x1) / 2), s.name || '', s.lanes || 0
      ])
    }
  }

  const junctions = buildJunctions(nodes, streets)
  const blocks = buildBlocks(nodes, streets)
  const shore = buildShore(landPolys, bounds)
  const parkRows = parks.slice(0, 600).map(pk => [pk.name || '', round(pk.x0), round(pk.z0), round(pk.x1), round(pk.z1)])
  const zoneRows = zones.map(z => {
    const ring = []
    if (Array.isArray(z.ring)) {
      for (const [lon, lat] of z.ring) {
        const [x, gz] = project(lon, lat)
        ring.push(round(x), round(gz))
      }
    } else if (z.center && z.radius) {
      const [cx, cz] = project(z.center[0], z.center[1])
      const r = z.radius
      ring.push(round(cx - r), round(cz - r), round(cx + r), round(cz - r), round(cx + r), round(cz + r), round(cx - r), round(cz + r))
    }
    return [z.name || 'center', ring, z.cars ?? 1.8, z.taxis ?? 0.25, z.parked ?? 1.2, z.people ?? 2.2, z.phone ?? 0.5]
  }).filter(z => z[1].length >= 6)

  return {
    version: PLAN_VERSION,
    note: 'Built by tools/cities/build-plan.mjs for SpiderVerse streamed world cities.',
    streets: { fields: ['a', 'b', 'width', 'class', 'lanesAB', 'lanesBA', 'oneway', 'yaw', 'frontLeft', 'frontRight', 'points', 'band', 'name', 'dataLanes'], rows: streets },
    junctions: { fields: ['x', 'z', 'phaseX', 'phaseZ', 'streets', 'yaws', 'outline'], rows: junctions },
    blocks: { fields: ['outline', 'faces'], faceFields: ['x', 'z', 'yaw', 'length', 'face', 'street'], rows: blocks },
    shore: { fields: ['x0', 'z0', 'x1', 'z1'], rows: shore },
    piers: { fields: ['x', 'z', 'length', 'width', 'yaw', 'built'], rows: [] },
    parks: { fields: ['name', 'x0', 'z0', 'x1', 'z1'], rows: parkRows },
    zones: { fields: ['name', 'ring', 'cars', 'taxis', 'parked', 'people', 'phone'], rows: zoneRows }
  }
}
