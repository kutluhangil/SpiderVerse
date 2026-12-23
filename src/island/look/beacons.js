// The landmarks a world lights at night (render/night.js): its tallest, each
// by the circle it stands in and its height above the street.
import {Box3} from 'three'
import {BEACONS} from '../../render/night.js'
import {STREET} from '../far.js'

// Only slender ones, this many times as high as the circle's radius: the
// circle of a wide one would take in the streets around it.
const SLENDER = 2

// marks: [{at: [x, z], objects: [Object3D, ...]}]. Returns [x, z, r, height].
export function beaconsOf(marks) {
  const box = new Box3()
  return marks.map(({at,objects}) => {
    box.makeEmpty()
    for (const o of objects) box.expandByObject(o)
    const r = Math.hypot(Math.max(box.max.x-at[0],at[0]-box.min.x),Math.max(box.max.z-at[1],at[1]-box.min.z))
    return [at[0],at[1],r,box.max.y-STREET]
  }).filter(([,,r,height]) => height > 60 && height > SLENDER*r)
    .sort((a,b) => b[3]-a[3]).slice(0,BEACONS)
}
