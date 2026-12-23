// A world city's boat lanes, found in its own water: runs down the
// middle of its widest channels, following their bends, each at least
// `clear` metres off any shore along its whole length. The water is read
// from the city's land test on a grid over its bounds; past the bounds
// counts as shore, so no boat sails out of the map. Deterministic: the
// same water gives the same lanes.
//   land(x, z)  true on land
//   bounds      [x0, z0, x1, z1]
// Returns lanes as [[x, z], ...] polylines, longest first.
export function channelLanes(land,[x0,z0,x1,z1],{clear = 40,count = 4,shortest = 500,cells = 640} = {}) {
  const cell = Math.max(10,Math.max(x1-x0,z1-z0)/cells)
  const nx = Math.ceil((x1-x0)/cell), nz = Math.ceil((z1-z0)/cell)
  const at = (i,j) => j*nx+i
  // Distance to the nearest shore cell, in metres (a two-pass chamfer).
  const far = new Float32Array(nx*nz)
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++)
    far[at(i,j)] = land(x0+(i+.5)*cell,z0+(j+.5)*cell) ? 0 : Math.min(i+.5,j+.5,nx-i-.5,nz-j-.5)*cell
  const d1 = cell, d2 = cell*Math.SQRT2
  const relax = (i,j,di,dj,d) => {
    const a = i+di, b = j+dj
    if (a < 0 || b < 0 || a >= nx || b >= nz) return
    const k = at(i,j), v = far[at(a,b)]+d
    if (v < far[k]) far[k] = v
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    relax(i,j,-1,0,d1); relax(i,j,0,-1,d1); relax(i,j,-1,-1,d2); relax(i,j,1,-1,d2)
  }
  for (let j = nz-1; j >= 0; j--) for (let i = nx-1; i >= 0; i--) {
    relax(i,j,1,0,d1); relax(i,j,0,1,d1); relax(i,j,1,1,d2); relax(i,j,-1,1,d2)
  }
  // A cell's distance is its centre's: anywhere in it is at most half a
  // diagonal (and the chamfer's error) nearer a shore.
  const need = clear+cell
  const key = (x,z) => {
    const i = Math.floor((x-x0)/cell), j = Math.floor((z-z0)/cell)
    return i >= 0 && j >= 0 && i < nx && j < nz ? at(i,j) : -1
  }
  const depth = (x,z) => { const k = key(x,z); return k < 0 ? 0 : far[k] }
  const open = (a,b) => {
    const n = Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(cell/2))
    for (let s = 1; s <= n; s++) if (depth(a[0]+(b[0]-a[0])*s/n,a[1]+(b[1]-a[1])*s/n) < need) return false
    return true
  }
  const used = new Uint8Array(nx*nz)
  const stamp = (mask,[x,z],r) => {
    const i0 = Math.floor((x-r-x0)/cell), i1 = Math.floor((x+r-x0)/cell)
    const j0 = Math.floor((z-r-z0)/cell), j1 = Math.floor((z+r-z0)/cell)
    for (let j = Math.max(0,j0); j <= Math.min(nz-1,j1); j++) for (let i = Math.max(0,i0); i <= Math.min(nx-1,i1); i++)
      if (Math.hypot(x0+(i+.5)*cell-x,z0+(j+.5)*cell-z) <= r) mask[at(i,j)] = 1
  }
  // From a point on a heading, step on down the channel, each step
  // turning toward the deeper water, until it closes or doubles back.
  const stride = Math.max(30,cell*2)
  const walk = (from,heading,mine) => {
    const path = []
    let p = from, h = heading
    for (let n = 0; n < 2000; n++) {
      let best = null
      for (let turn = -.6; turn <= .6001; turn += .15) {
        const a = h+turn, q = [p[0]+stride*Math.cos(a),p[1]+stride*Math.sin(a)], k = key(q[0],q[1])
        if (k < 0 || used[k] || mine[k] || !open(p,q)) continue
        const score = far[k]-Math.abs(turn)*cell
        if (!best || score > best.score) best = {q,a,score}
      }
      if (!best) break
      path.push(best.q)
      if (path.length > 2) stamp(mine,path.at(-3),stride*.9)
      p = best.q
      h = best.a
    }
    return path
  }
  const lanes = []
  const order = [...far.keys()].filter(k => far[k] >= need).sort((a,b) => far[b]-far[a] || a-b)
  for (const k of order) {
    if (lanes.length === count) break
    if (used[k]) continue
    const start = [x0+(k%nx+.5)*cell,z0+(Math.floor(k/nx)+.5)*cell]
    // Head along the longest straight run of open water through it.
    let heading = 0, run = -1
    for (let n = 0; n < 16; n++) {
      const a = n*Math.PI/16, dx = Math.cos(a), dz = Math.sin(a)
      let t = 0
      while (t < 4000 && open(start,[start[0]+dx*(t+stride),start[1]+dz*(t+stride)]) &&
        open(start,[start[0]-dx*(t+stride),start[1]-dz*(t+stride)])) t += stride
      if (t > run) { run = t; heading = a }
    }
    const mine = new Uint8Array(nx*nz)
    stamp(mine,start,stride*.5)
    const ahead = walk(start,heading,mine), behind = walk(start,heading+Math.PI,mine)
    const lane = [...behind.reverse(),start,...ahead]
    let length = 0
    for (let i = 1; i < lane.length; i++) length += Math.hypot(lane[i][0]-lane[i-1][0],lane[i][1]-lane[i-1][1])
    if (length < shortest) { used[k] = 1; continue }
    lanes.push(lane)
    // Keep the next lane off this one's water.
    for (const p of lane) stamp(used,p,Math.max(150,clear*3))
  }
  return lanes
}
