// People waiting to be fetched off a roof (game/missions): three of the
// pavement's own figures, standing where the mission puts them, on the
// crowd's own draw calls. They wave until the player comes, turn and look
// at them as they near, clap once they are safe, and are gone a few seconds
// after the mission ends. The gestures are the crowd's (cheer.js, pose.js).
import { CHEER, regard } from './cheer.js'
import { cast, palette } from './wardrobe.js'

// Working clothes with both hands free: the Carpenter, the Fisherman and the
// Baker, whose apron does for a painter's.
const CREW = [11,9,15]
// Metres within which a wave becomes a look, seconds a rescue is clapped,
// and seconds they stay once the mission is over, the last of it fading.
const CLOSE = 14, CLAP = 5, STAY = 6, FADE = 1

// points: where each stands, [x, y, z], kept by the mission and read each
// frame, as a point settles on its roof. progress(): how many are safe.
export function stranded(ctx,points,progress) {
  const people = points.map((_,i) => ({design:CREW[i%CREW.length],role:'wait',x:0,y:0,z:0,yaw:i*2.1,
    scale:cast[CREW[i%CREW.length]].height,side:i%2 ? 1 : -1,phase:0,seed:2.7+i*4.3,stride:1.25,
    dyes:palette(CREW[i%CREW.length],i%4),aside:0,glance:0,notice:0,lookSide:0,lookHeight:0,alpha:1,
    cheer:0,react:null,safe:0,minZ:-1e5,maxZ:1e5}))
  let over = -1, ended = false
  function visit(t,dt,camera,player,visible) {
    if (ended && over < 0) over = t
    if (ended && t-over > STAY) return leave()
    people.forEach((a,i) => {
      [a.x,a.y,a.z] = points[i]
      const dx = player.x-a.x, dz = player.z-a.z, h = player.y-a.y, d = Math.hypot(dx,dz)
      if (i < progress() && !a.safe) a.safe = t
      const near = d < CHEER.scan
      // Round to the player at an easy pace, and the head ahead of the feet.
      if (near && d > .6) {
        const turn = Math.atan2(dx,dz)-a.yaw
        a.yaw += Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*3)
        regard(a,dx,dz,h,d)
      }
      const does = a.safe ? t-a.safe < CLAP ? 'clap' : 'look' : near && d < CLOSE && Math.abs(h) < CLOSE ? 'look' : 'wave'
      // One gesture is put down before the next is taken up.
      if (a.react !== does) {
        a.cheer = Math.max(0,a.cheer-dt/CHEER.rise)
        if (!a.cheer) a.react = does
      } else a.cheer = Math.min(1,a.cheer+dt/CHEER.rise)
      a.alpha = ended ? Math.min(1,(STAY-t+over)/FADE) : 1
      visible.push(a)
    })
  }
  const guests = ctx.sidewalkGuests ??= []
  function leave() {
    const i = guests.indexOf(visit)
    if (i >= 0) guests.splice(i,1)
  }
  guests.push(visit)
  return {people, leave, end() { ended = true }}
}
