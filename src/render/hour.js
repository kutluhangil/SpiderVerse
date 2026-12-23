// The colours of the hour, in one place. The sky, the far air, the far
// blocks, the rivers and every painted surface take the light of the day
// from here, so none of them can keep the evening while the rest is at noon.
//
// The horizon is worked out on the page from the hour and the weather and
// sent as u.horizon: [0] the colour under the sun, [1] the colour across
// from it. The sky settles into it at its foot and the far air ends in it,
// so there is no seam between them.
//
// day   how far the hour is carried to a clear day (u.day, world/time.js)
// dusk  how far to the night (u.dusk)
export const HORIZON = {
  golden:{toward:[1.03,.52,.36],away:[.92,.49,.52]},
  clear:{toward:[.68,.76,.86],away:[.48,.65,.88]},
  night:{toward:[.25,.235,.47],away:[.20,.215,.50]}
}
// How strongly the lamps of the city light the foot of the night sky.
export const SKYGLOW = .055
// What colour a grey deck of cloud takes from the light over it: slate, as
// the shade of the city is painted, never a dead grey.
export const DECK = [.84,.92,1.16]
// What the light of the lamps turns to under it: rose, not olive.
export const UNDERGLOW = [1,.70,1.8]
export const deckShader = `vec3(${DECK.map(v => v.toFixed(2))})`
const mix = (a,b,t) => a+(b-a)*t

// The horizon at an hour, toward the sun and away from it. overcast: 0 to 1
// (weather.z); tint: a city's own air (cities/looks.js), by day and at night;
// lamp, glow: the colour of its street lamps and the gain of their glow.
export function horizonAt(day,dusk,overcast = 0,tint = [1,1,1],lamp = {x:0,y:0,z:0},glow = 0) {
  const {golden,clear,night} = HORIZON
  const side = key => {
    const c = golden[key].map((v,i) => mix(mix(v,clear[key][i],day),night[key][i],dusk)*mix(1,tint[i],Math.max(day,dusk)))
    // The grey deck the sky draws under cloud (render/sky.js), at its foot.
    const deck = .3*c[0]+.59*c[1]+.11*c[2], foot = .04*(1-dusk)
    // The light of the city's lamps on the haze over it.
    const lit = [lamp.x,lamp.y,lamp.z].map((v,i) => SKYGLOW*glow*dusk*v*mix(1,UNDERGLOW[i],overcast))
    return c.map((v,i) => mix(v,deck*DECK[i]*(1-.3*overcast)+foot,.85*overcast)+lit[i])
  }
  return [side('toward'),side('away')]
}

// Writes the hour's horizon to its uniform.
export function setHorizon(uniform,...hour) {
  horizonAt(...hour).forEach((c,i) => uniform.value[i].set(...c,1))
}

// skyFoot(az): the horizon in the direction az, whose length on the ground
// is 1. Needs `sun`.
export const horizonShader = /* glsl */`
#ifndef SKY_FOOT
#define SKY_FOOT
uniform vec4 horizon[2];
vec3 skyFoot(vec2 az){
  return mix(horizon[1].rgb,horizon[0].rgb,smoothstep(-.35,.95,dot(az,normalize(sun.xz))));
}
#endif
`

// skyAt(ray,day,dusk,overcast): the open sky in the direction of a ray, as
// a pane or a puddle gives it back: the painted sky without its clouds.
export const skyShader = horizonShader+/* glsl */`
vec3 skyAt(vec3 ray,float day,float dusk,float overcast){
  vec2 az=ray.xz*inversesqrt(dot(ray.xz,ray.xz)+.0001);
  vec3 high=mix(mix(vec3(.20,.24,.58),vec3(.13,.32,.76),day),vec3(.03,.065,.20),dusk);
  vec3 c=mix(skyFoot(az),high,smoothstep(-.02,.62,ray.y));
  float near=max(0.,dot(ray,sun));
  c+=vec3(1.,.82,.58)*(.35*pow(near,14.)+.9*pow(near,160.))*(1.-dusk)*(1.-overcast);
  float deck=dot(c,vec3(.3,.59,.11));
  return mix(c,deck*${deckShader}*(1.-.3*overcast),.85*overcast);
}
`

// The light on a surface as the hour is carried toward midday (day): the
// sun whitens, and the open sky and the street under it fill the shade
// with blue and grey where the evening fills it with rose.
export const lightShader = /* glsl */`
vec3 sunTint(vec3 evening,float day){return mix(evening,vec3(.93,.86,.74),day);}
vec3 fillTint(vec3 evening,float openSky,float day){
  return mix(evening,mix(vec3(.36,.39,.47),vec3(.47,.60,.82),openSky),day);
}
`
