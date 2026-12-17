import * as T from 'three'

// Rain as an inker draws it: short pale strokes slanting with the wind in
// a box that travels with the eye, so the city is never filled with drops
// and nothing is moved from the processor. How hard it falls is the
// weather's (u.weather.y, world/weather.js); none is drawn when it is dry.
// Strokes thin out with distance and fade near the eye so none crosses
// the view as a bar.
const BOX = new T.Vector3(70,46,70)

export function rainfall(ctx) {
  const {u,scene} = ctx
  const count = ctx.low ? 2600 : 6400
  const seeds = new Float32Array(count*2*3), ends = new Float32Array(count*2)
  let s = 1
  const rnd = () => (s = (s*16807) % 2147483647)/2147483647
  for (let i = 0; i < count; i++) {
    const x = rnd(), y = rnd(), z = rnd()
    for (let e = 0; e < 2; e++) {
      seeds.set([x,y,z],(2*i+e)*3)
      ends[2*i+e] = e
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(seeds,3))
  g.setAttribute('end',new T.BufferAttribute(ends,1))
  const material = new T.ShaderMaterial({
    name:'Rain strokes',transparent:true,depthWrite:false,
    uniforms:{time:u.time,weather:u.weather,night:u.night,wind:u.wind,box:{value:BOX}},
    vertexShader:`
      uniform float time,wind;
      uniform vec4 weather;
      uniform vec3 box;
      attribute float end;
      varying float vFade;
      void main(){
        // Each drop falls at its own pace through the box and wraps round it.
        float pace=.85+.3*fract(position.x*91.7+position.z*13.1);
        vec3 drift=vec3(2.6+3.*wind,-24.*pace,1.1)*time;
        // Drops keep their place in the world and wrap round the eye, so
        // they never slide with the view.
        vec3 p=fract(position+drift/box)*box;
        vec3 eye=cameraPosition;
        p=eye+mod(p-eye+.5*box,box)-.5*box;
        vec3 fall=normalize(vec3(.11+.12*wind,-1.,.05));
        p+=fall*end*(1.1+.9*weather.y);
        // Only as many strokes as the rain is heavy.
        float share=step(fract(position.y*57.3),weather.y);
        float d=length(p-eye);
        vFade=share*smoothstep(2.,6.,d)*(1.-smoothstep(18.,34.,d));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float night;
      uniform vec4 weather;
      varying float vFade;
      void main(){
        vec3 ink=mix(vec3(.86,.88,1.),vec3(.52,.58,.86),night);
        ink+=weather.w*.6;
        gl_FragColor=vec4(ink,vFade*(.42+.28*weather.y));
      }`
  })
  const strokes = new T.LineSegments(g,material)
  strokes.name = 'Rain'
  strokes.frustumCulled = false
  strokes.renderOrder = 900
  scene.add(strokes)
  ctx.tick(() => { strokes.visible = u.weather.value.y > .01 })
  return strokes
}
