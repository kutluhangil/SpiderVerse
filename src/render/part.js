import {Vector4} from 'three'

// What stands between the camera and the player thins out to the dots of
// the print: a lamp post, a sign, a fire escape, the crown of a tree. The
// opening follows one line of sight, from the lens to the player's chest,
// widens on the way and closes just before them, so what they hold on to
// stays whole. Only the drawing parts: nothing here is read by the camera's
// or the player's own collisions. cue.w is the gain (render/look.js).
export const partCode=/* glsl */`
uniform vec4 sightArm,cue;
// The dots of a coarse screen, fixed to the picture: 0 in the middle of a
// dot and 1 between them, so a share of the surface is let go dot by dot.
float partDots(){
  vec2 g=fract(mat2(.766,.643,-.643,.766)*gl_FragCoord.xy*.21)-.5;
  return min(1.,2.1*dot(g,g));
}
// The share of a surface let go here.
float parted(vec3 p){
  vec3 ray=p-cameraPosition;
  float along=dot(ray,sightArm.xyz),left=sightArm.w-along;
  if(left<.5)return 0.;
  float off=length(ray-sightArm.xyz*along);
  float wide=.36+.34*clamp(along/sightArm.w,0.,1.);
  float gone=(1.-smoothstep(wide,wide+.5,off))*smoothstep(.5,1.,left);
  return cue.w*max(gone,1.-smoothstep(.45,.9,length(ray)));
}
// A crown is let go further out too, down to a thin veil of leaves.
float partedLeaves(vec3 p){
  float along=dot(p-cameraPosition,sightArm.xyz);
  return cue.w*.66*(1.-smoothstep(.55,1.05,along/(sightArm.w+.8)));
}
`

// The line of sight, shared by every surface that can part: its direction
// and, last, its length.
export function parting(ctx){
  const axis=(ctx.u.sightArm={value:new Vector4()}).value
  ctx.tick((t,dt,camera,p)=>{
    const a=ctx.actor?.root.position??p,b=camera.position
    axis.set(a.x-b.x,a.y+1-b.y,a.z-b.z,0)
    const reach=Math.max(.001,axis.length())
    axis.divideScalar(reach)
    axis.w=reach
  })
}
