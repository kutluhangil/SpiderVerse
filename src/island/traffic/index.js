// The island's traffic: the city's own fleet (world/street/fleet.js), its
// cars, lights and timing, driven round the island's circuits
// (./routes.js) in place of the city's grid, and its parked cars along
// the island's kerbs. Cars on the move are bodies the player can land on,
// as in the city; a parked car's body comes and goes with its tile.
import {fleet} from '../../world/street/fleet.js'
import {optics} from '../../world/street/light.js'
import {traffic} from './routes.js'
import {onPhone} from '../plan.js'
import {cityProfile} from '../theme.js'

function repaint(list,taxis,buses) {
  if (!list || (!taxis && !buses)) return
  for (let i = 0; i < list.length; i++) {
    const c = list[i]
    if (c.type === 'taxi' && taxis) c.paint = taxis[(i*2654435761 >>> 0) % taxis.length]
    else if (c.type === 'bus' && buses) c.paint = buses[(i*2654435761 >>> 0) % buses.length]
  }
}

export function islandTraffic(ctx,plan) {
  const lights = optics()
  const made = traffic(ctx.low ? onPhone(plan) : plan)
  const profile = cityProfile()
  if (!profile.manhattan && (profile.taxiColors || profile.busColors)) {
    repaint(made.cars,profile.taxiColors,profile.busColors)
    repaint(made.parked,profile.taxiColors,profile.busColors)
  }
  ctx.mapTraffic = made
  // The fleet gives each parked car its bodies as solids; on the island
  // they join the streamed tiles' colliders rather than the fixed ones.
  const solid = ctx.solid, parked = []
  ctx.solid = (x,y,z,w,h,d,options = {}) => {
    if (options.tag !== 'parked' || !ctx.streamed) return solid(x,y,z,w,h,d,options)
    parked.push(Object.assign([x,y,z,w,h,d,options.yaw ?? 0],{tag:'parked',grip:options.grip ?? false}))
  }
  let query
  try { query = fleet(ctx,[],lights) } finally { ctx.solid = solid }
  ctx.streamed?.add(parked)
  lights.build(ctx)
  ctx.movers = (t,p) => query(t,p,100)
  return ctx.mapTraffic
}
