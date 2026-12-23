// Fetches, unpacks and builds the island's pieces away from the page:
// a tile, regions of the far outlines, or the land. What it makes travels
// back in the same parcels the district workers use, its arrays moved
// rather than copied.
import {packer} from '../world/parcel.js'
import {pad} from '../render/pad.js'
import {decodeTile,decodeFar,decodeBase,TILE} from './format.js'
import {buildTile,buildBase} from './build.js'
import {wallFeet} from './far.js'
import {buildFarCity} from './farCity.js'
import {farSolids} from './perf/solid.js'
import {cells,FAR} from './perf/chunks.js'
import {heightAt} from './scale.js'
import {dressers} from './dress/index.js'
import {landmarks} from './landmarks/index.js'
import {suppressor} from './seams.js'
import {grounds} from './ground/index.js'
import {area,reverse} from './polygon.js'
import {readPlan} from './plan.js'
import {planIndex} from './facade/blocks.js'
import {byTile} from './road/page.js'
import {waterfront} from './water/walk.js'
import {configureCity,cityProfile} from './theme.js'
import {dressRoofs} from './look/roofs.js'

async function bytes(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(response.status+' '+url)
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

let far = null, feet = null, parks = null, plan = null
// The island's street plan, beside the land file: fetched once a worker.
// The waterfront laid from the plan's shore and pier rows (water/walk.js),
// once a worker.
let shore = null
async function shoreOf(base) {
  shore ??= planOf(base).then(p => p ? waterfront(p) : null).catch(error => { console.error('Island waterfront:',error); return null })
  return shore
}
async function planOf(base) {
  if (!base) return null
  plan ??= fetch(new URL('plan.json',base)).then(r => r.ok ? r.json() : null).then(json => {
    if (!json) return null
    const p = readPlan(json)
    p.byTile = byTile(p)
    // Its traced blocks are the block engine's (facade/blocks.js).
    p.index = planIndex(p)
    return p
  }).catch(error => { console.error('Island plan:',error); return null })
  return plan
}
// The parks, with their bounds, for the dressers: fetched once a worker.
async function parksNear(url,i,j) {
  if (!dressers.length || !url) return []
  parks ??= decodeBase(await bytes(url)).filter(s => s.kind === 1).map(s => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
    const r = s.rings[0]
    for (let k = 0; k < r.length; k += 2) { x0 = Math.min(x0,r[k]); x1 = Math.max(x1,r[k]); z0 = Math.min(z0,r[k+1]); z1 = Math.max(z1,r[k+1]) }
    return {rings:s.rings,box:[x0,z0,x1,z1]}
  })
  const X0 = i*TILE, Z0 = j*TILE
  return parks.filter(p => p.box[0] < X0+TILE && p.box[2] > X0 && p.box[1] < Z0+TILE && p.box[3] > Z0).map(p => p.rings)
}
const towers = f => {
  // The tall ones, for the darker light down in the canyons and the minimap.
  // Manhattan lifts low buildings sharply; real-scale world cities use a lower
  // threshold so the minimap shows dense, readable city blocks.
  const minH = cityProfile().manhattan ? 63 : 24
  const minA = cityProfile().manhattan ? 180 : 120
  const out = []
  for (let b = 0; b < f.count; b++) {
    const r = f.rings[b], h = heightAt(f.height[b]/10,r[0],r[1],f.id[b])
    if (h < minH) continue
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
    for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0,r[i]); x1 = Math.max(x1,r[i]); z0 = Math.min(z0,r[i+1]); z1 = Math.max(z1,r[i+1]) }
    if ((x1-x0)*(z1-z0) < minA) continue
    out.push((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,h)
  }
  return new Float32Array(out)
}

function send(id,result,extra={}) {
  const {pack,transfer} = packer()
  const parcel = pack(result,'island')
  self.postMessage({id,parcel,...extra},transfer())
}

self.onmessage = async ({data}) => {
  const {id,kind} = data, began = performance.now()
  if (data.city !== undefined) configureCity(data.city)
  if (data.low !== undefined) dressRoofs(!data.low)
  try {
    if (kind === 'tile') {
      const tile = decodeTile(await bytes(data.url))
      const fetched = performance.now()
      // The plan on every part: the block engine draws each part of the
      // same blocks (the roadway is laid only with the base).
      const result = buildTile(tile,data.bands,{parks:data.detail === 'fine' ? [] : await parksNear(data.base,tile.i,tile.j),low:!!data.low,detail:data.detail,
        plan:await planOf(data.base),water:data.detail === 'mid' || data.detail === 'fine' ? null : (await shoreOf(data.base))?.near(tile.i,tile.j) ?? null})
      // The walls, roofs and roadway join one buffer for all tiles on the
      // page (perf/merged.js), which is written as they come: left as they are.
      if (data.pads) {
        const done = new Map()
        for (const g of [result.solid,result.shade,...(result.layers ?? []).map(l => l.geometry)]) pad(g,done)
      }
      send(id,result,{ms:performance.now()-began,fetch:fetched-began})
    } else if (kind === 'far') {
      far ??= decodeFar(await bytes(data.url))
      if (data.towers) send(id,{towers:towers(far)},{part:true})
      // Walls no eye can reach are left out: found once for the island.
      feet ??= wallFeet(far,suppressor())
      for (const region of data.regions) {
        const r = buildFarCity(far,data.grid,data.bands,region,feet,!!data.simple)
        // The boxes' indices, which are never written again, in squares.
        if (data.simple) Object.assign(r,squared(r))
        if (data.pads) { pad(r.walls); pad(r.decks) }
        send(id,{region,...r},{part:true})
      }
      self.postMessage({id,done:true,ms:performance.now()-began})
    } else if (kind === 'solid') {
      // A tile that could not be built: the far tier's boxes for its buildings.
      far ??= decodeFar(await bytes(data.url))
      send(id,{shapes:farSolids(far,data.grid,data.bands,data.i,data.j)},{ms:performance.now()-began})
    } else if (kind === 'shores') {
      // The buildings across the rivers, loaded only by the worker that builds them.
      const [{shoreBlocks},{buildFarBlocks}] = await Promise.all([import('./water/shores.js'),import('./farCity.js')])
      // Sorted by square here, so the page need not (perf/chunks.js, chunk).
      const r = buildFarBlocks(shoreBlocks(),{cell:data.cell,solid:true})
      send(id,{...r,...squared(r)},{ms:performance.now()-began})
    } else if (kind === 'backdrop') {
      // Distant horizon city blocks outside a world city's inner bounds.
      const [{fillLots},{buildFarBlocks}] = await Promise.all([import('./far.js'),import('./farCity.js')])
      const [x0,z0,x1,z1] = data.inner
      const pad = 40
      const inInner = (x,z) => x >= x0-pad && x <= x1+pad && z >= z0-pad && z <= z1+pad
      const list = []
      let bid = 2000000
      for (const rings of data.polys ?? []) {
        const lots = fillLots(rings,{
          bearing:data.bearing || 0,
          lot:data.lot || [110,48],
          street:data.street || 22,
          heights:data.heights || [10,28],
          tall:data.tall ?? .008,
          skip:inInner,
          seed:data.seed || 73,
          step:data.step || 1
        })
        for (const l of lots) list.push({id:bid++,ring:l.ring,height:l.height,real:l.real,family:l.family,base:0})
      }
      // Keep distant backdrop fast & within GPU budget on huge outer landmasses.
      const MAX_BACKDROP = 12000
      const keep = list.length > MAX_BACKDROP
        ? list.filter((_,i) => i % Math.ceil(list.length/MAX_BACKDROP) === 0)
        : list
      const r = buildFarBlocks(keep,{band:4,simple:true,cell:data.cell,solid:false})
      send(id,{...r,...squared(r)},{ms:performance.now()-began})
    } else if (kind === 'base') {
      const shapes = decodeBase(await bytes(data.url))
      // Holes the registries cut in the land, wound against its outline.
      const land = shapes.find(s => s.kind === 0)
      if (land && cityProfile().manhattan) {
        const sign = Math.sign(area(land.rings[0]))
        for (const r of [...landmarks,...grounds]) for (const hole of r.holes ?? [])
          land.rings.push(Math.sign(area(hole)) === sign ? reverse(hole) : hole)
      }
      const landPolys = shapes.filter(s => s.kind === 0).map(s => s.rings)
      send(id,{...buildBase(shapes),land:landPolys.flat(),landPolys},{ms:performance.now()-began})
    }
  } catch (error) {
    self.postMessage({id,error:String(error?.stack || error)})
  }
}
// The far tier's walls and roofs sorted by square, each its own run
// (perf/runs.js): wallCells and deckCells, or nothing where one would not pay.
function squared({walls,decks}) {
  const out = {}
  const w = walls && cells(walls,FAR), d = decks && cells(decks,FAR)
  if (w) out.wallCells = w
  if (d) out.deckCells = d
  return out
}
self.postMessage({ready:true})
