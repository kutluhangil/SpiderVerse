import { passing } from './sidewalk/match.js'
import { routes } from './sidewalk/routes.js'
import { company } from './sidewalk/company.js'
import { shade } from './sidewalk/shade.js'
import { flashes } from './sidewalk/cheer.js'
import { stranded } from './sidewalk/stranded.js'

export function sidewalk(ctx){
  const outside=[]
  const people=routes(ctx,passing(ctx),outside)
  const cast=company(ctx)
  const draw=shade(ctx,cast.count)
  const flash=flashes(ctx,ctx.cheer)
  // People a mission puts on a roof, drawn with the rest of the crowd.
  ctx.stranded=(points,progress)=>stranded(ctx,points,progress)
  // The capture build can count who is drawn each frame (ctx.census).
  ctx.tick(typeof __CAPTURE__!=='undefined'&&__CAPTURE__ ? (t,dt,camera,player)=>{
    const list=people(t,dt,camera,player)
    ctx.census?.walkers(list,ctx.low)
    draw(t,list,cast,outside)
    flash(t)
  } : (t,dt,camera,player)=>{
    draw(t,people(t,dt,camera,player),cast,outside)
    flash(t)
  })
}
