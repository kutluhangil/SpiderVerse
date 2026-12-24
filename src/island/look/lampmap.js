// Where the street lamps stand, for the light they throw on the roadway
// seen from above (render/night.js). Close by, each lamp draws its own warm
// disc; from a roof the road is lit by its shader, which reads the lamps
// here, so a pool lies under every post. The sheet covers a window of the
// city that travels with the player: a place in the city always falls on
// the same texel, its coordinates taken round the window, and a tile's
// share of the sheet is written as it arrives and handed back as it leaves.
// Red: the light; where pools meet they join without adding up, so a
// crossing with a lamp at every corner does not burn out. Green: whether the
// tile there is known, easing off toward one that is not; there the road
// keeps the lamps it makes up for itself.
import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RGFormat,RepeatWrapping} from 'three'
import {LAMP_WINDOW} from '../../render/night.js'
import {TILE} from '../format.js'

// How far a lamp's pool reaches, and over how much road the known lamps give
// way at the edge of what is loaded, in metres.
export const POOL = 14, EDGE = 48
const ACROSS = LAMP_WINDOW/TILE
const around = v => ((v%ACROSS)+ACROSS)%ACROSS

export function lampMap({low = false} = {}) {
  const side = low ? 512 : 1024, share = side/ACROSS, metres = LAMP_WINDOW/side
  const data = new Uint8Array(2*side*side)
  const texture = new DataTexture(data,side,side,RGFormat)
  texture.name = 'Street lamps'
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  // key 'i,j' -> [x,z, ...] of the lamps; and which tile holds each share.
  const tiles = new Map(), holder = new Map()
  const slot = (i,j) => around(i)+ACROSS*around(j)

  // One tile's share, from its own lamps and those just over its edges.
  function write(i,j) {
    const here = []
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) here.push(...tiles.get((i+a)+','+(j+b)) ?? [])
    const light = new Float32Array(share*share), x0 = i*TILE, z0 = j*TILE, r = Math.ceil(POOL/metres)
    for (let k = 0; k < here.length; k += 2) {
      const cx = (here[k]-x0)/metres-.5, cz = (here[k+1]-z0)/metres-.5
      for (let v = Math.max(0,Math.floor(cz-r)); v <= Math.min(share-1,Math.ceil(cz+r)); v++)
        for (let h = Math.max(0,Math.floor(cx-r)); h <= Math.min(share-1,Math.ceil(cx+r)); h++) {
          const near = 1-((h-cx)**2+(v-cz)**2)*(metres/POOL)**2
          if (near > 0) light[h+share*v] = 1-(1-light[h+share*v])*(1-near*near)
        }
    }
    // The neighbours not here yet, as [a,b] steps from this tile.
    const missing = []
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (!tiles.has((i+a)+','+(j+b))) missing.push([a,b])
    const off = (step,k) => step < 0 ? (k+.5)*metres : step > 0 ? TILE-(k+.5)*metres : 0
    const at = share*around(i)+side*share*around(j)
    for (let v = 0; v < share; v++) for (let h = 0; h < share; h++) {
      let gap = EDGE*EDGE
      for (const [a,b] of missing) {
        const x = off(a,h), z = off(b,v)
        gap = Math.min(gap,x*x+z*z)
      }
      const t = 2*(at+h+side*v)
      data[t] = Math.round(255*light[h+share*v])
      data[t+1] = Math.round(255*Math.sqrt(gap)/EDGE)
    }
  }
  function clear(i,j) {
    const at = share*around(i)+side*share*around(j)
    for (let v = 0; v < share; v++) data.fill(0,2*(at+side*v),2*(at+side*v+share))
  }
  const holds = (i,j) => holder.get(slot(i,j)) === i+','+j
  // Shares to write again: a tile's own and its neighbours', a few a frame.
  const due = new Map()
  let changed = false
  function ask(i,j) {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (holds(i+a,j+b)) due.set((i+a)+','+(j+b),[i+a,j+b])
  }

  return {
    texture,
    // A tile arrives: lamps is [x,y,z, ...], as lenses() gives them.
    show(i,j,lamps) {
      const flat = []
      for (let k = 0; k+2 < lamps.length; k += 3) flat.push(lamps[k],lamps[k+2])
      tiles.set(i+','+j,flat)
      holder.set(slot(i,j),i+','+j)
      ask(i,j)
    },
    drop(i,j) {
      tiles.delete(i+','+j)
      if (holds(i,j)) {
        holder.delete(slot(i,j))
        clear(i,j)
        changed = true
      }
      ask(i,j)
    },
    // Each frame: write what is due for `ms`, one share at least, and send
    // the sheet once nothing is left.
    settle(ms = .5) {
      if (!due.size && !changed) return
      const until = performance.now()+ms
      for (const [key,[i,j]] of due) {
        due.delete(key)
        if (holds(i,j)) write(i,j)
        changed = true
        if (performance.now() >= until) break
      }
      if (due.size) return
      changed = false
      texture.needsUpdate = true
    }
  }
}
