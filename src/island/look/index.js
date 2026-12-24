// The island's own settings of the shared painting. The island is drawn
// by the city's surfaces, air and print; only what its size and its
// streets call for is set here, before anything is built or baked.
import {Vector3} from 'three'
import {followGlow} from './glow.js'
import {islandScatter} from './plan.js'

// The sun at another height above the horizon (degrees), on the same
// bearing, or (along) straight down the cross streets, which run along z,
// or (bearing, degrees) that far off the cross streets, on the sun's side.
export function raised(sun,degrees,along = false,bearing = null) {
  const h = Math.hypot(sun.x,sun.z) || 1
  let x = sun.x/h, z = sun.z/h
  if (along) bearing = 0
  if (Number.isFinite(bearing)) {
    const a = bearing*Math.PI/180
    x = (Math.sign(sun.x) || 1)*Math.sin(a)
    z = (Math.sign(sun.z) || -1)*Math.cos(a)
  }
  return new Vector3(x,Math.tan(degrees*Math.PI/180),z).normalize()
}
const height = v => Math.asin(Math.min(1,Math.abs(v.y)/v.length()))*180/Math.PI

// sun: the evening sun's height for the whole island (null: the city's own).
// shadowSun: the height the baked shadows are cast from while surfaces and
// sky keep the city's sun, so the tall walls let light down to the street;
// along: cast them straight down the cross streets, so the evening sun
// runs the length of each street between its walls, as it does twice a
// year on the real island.
// Forty-two degrees, eight off the cross streets: the evening comes down the
// side streets onto the walls that face it, from the cornices nearly to
// the shopfronts, as on the old city's low streets (between the island's
// taller walls a lower sun leaves the corners in shade), while the
// roadway keeps a low sun's shade (road.js). Straight down the streets
// (along) puts the walls edge-on to the shadow map and leaves them dark.
export const settings = {sun:null,shadowSun:42,along:false,bearing:8}

// The day lifts them (day: world/time.js, 0 at the golden hour, about .8 in
// the morning and the afternoon, 1 at noon). Each change bakes every map
// again, so they climb by half a degree at a time: the edge of a house's
// shade moves less than a metre, and the eye never sees it jump.
const CLIMB = [[.2,settings.shadowSun],[.8,50],[.85,50],[1,62]], STEP = .5
export function castHeight(day) {
  if (day <= CLIMB[0][0]) return settings.shadowSun
  const k = Math.max(1,CLIMB.findIndex(([at]) => day <= at))
  const [a,low] = CLIMB[k-1], [b,high] = CLIMB[k]
  return Math.round((low+(high-low)*Math.min(1,(day-a)/(b-a)))/STEP)*STEP
}

export function islandLook(ctx,{sun = settings.sun,shadowSun = settings.shadowSun,along = settings.along,
  bearing = settings.bearing,bounds = null} = {}) {
  const {u} = ctx
  let follow = true
  // A capture build can try others from the address (?isun=, ?ishadow=,
  // ?ialong=1), or keep the light volume where the city keeps it (?ifollow=0).
  if (typeof __CAPTURE__ !== 'undefined' && __CAPTURE__ && typeof location !== 'undefined') {
    const q = new URLSearchParams(location.search)
    if (q.has('isun')) sun = +q.get('isun')
    if (q.has('ishadow')) shadowSun = +q.get('ishadow')
    if (q.has('ialong')) along = q.get('ialong') === '1'
    if (q.has('ibear')) bearing = +q.get('ibear')
    follow = q.get('ifollow') !== '0'
  }
  // The lamps' glow in the air goes wherever the player goes, and the
  // night air over each district takes its own colours.
  if (follow) followGlow(ctx)
  islandScatter(ctx,bounds)
  if (Number.isFinite(sun)) u.sun.value.copy(raised(u.sun.value,sun))
  if (Number.isFinite(shadowSun) || along)
    u.shadowSun = {value:raised(u.sun.value,Number.isFinite(shadowSun) ? shadowSun : height(u.sun.value),along,bearing)}
  // Whether the hour asks for another height than the maps were baked at;
  // turnShadows() takes it, for the bake that follows. A height given by
  // hand stays.
  if (shadowSun !== settings.shadowSun || along) return
  const evening = u.sun.value.clone()
  let cast = shadowSun
  ctx.shadowsTurn = () => castHeight(u.day?.value ?? 0) !== cast
  ctx.turnShadows = () => {
    cast = castHeight(u.day?.value ?? 0)
    u.shadowSun.value.copy(raised(evening,cast,false,bearing))
  }
}
