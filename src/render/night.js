// The lit night. After dusk the city is drawn by its own light: rooms
// burning behind a third of the windows, lamps along the streets and a
// landmark or two lit from its foot. All of it is worked out from where a
// point is, with no texture and no list of lamps, and all of it follows the
// dusk of the clock (mist.y), never the shade of a canyon by day.
//
//   lamps[0]  gains: x windows, y streets, z uplight, w sky glow (look.js)
//   lamps[1]  the colour of the city's street lamps (cities/looks.js)
export const AMBER = [1,.62,.28]

// How many landmarks can be lit at once, and the uniform that holds them:
// a plan centre (x, y), a radius and a height above the street (0: none).
export const BEACONS = 6

// The metres of city the sheet of street lamps covers (island/look/lampmap.js).
export const LAMP_WINDOW = 2048

export const lampUniform = 'uniform vec4 lamps[2];\n'

// litRooms(grid,px,seed,office): the rooms burning at a point of a wall.
// grid counts its bays and storeys and px is how much of them one pixel
// covers. Returns the light of the room (rgb) and whether it burns (a).
// Where a pixel covers more than a window the wall is read in blocks of
// two, four, eight windows, one size running into the next, so a far tower
// keeps its scatter of lights and none of them flickers as the view turns.
export const roomShader = /* glsl */`
float lampHash(vec2 c,float seed){
  vec3 a=fract(c.xyx*vec3(.1031,.1030,.0973)+fract(seed*.3719)*vec3(1.7,2.3,3.1));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
vec4 roomBlock(vec2 grid,float size,float seed,float office){
  vec2 c=floor(grid/exp2(size))+size*vec2(37.,59.);
  // Offices burn by the floor, homes by the room; a few blocks are out.
  float storey=lampHash(vec2(c.y,11.),seed);
  float share=mix(.36,storey<.36?.82:.14,office)*(.62+.76*lampHash(vec2(3.,5.),seed));
  float room=lampHash(c,seed),kind=lampHash(c.yx+19.,seed+.7),strength=lampHash(c+71.,seed+.3);
  vec3 lamp=kind<.62?mix(vec3(1.,.55,.20),lamps[1].rgb,.45):kind<.92?vec3(1.,.80,.52):vec3(.62,.80,1.);
  float on=step(room,share);
  return vec4(lamp*(.62+.62*strength)*on,on);
}
vec4 litRooms(vec2 grid,vec2 px,float seed,float office){
  float size=clamp(log2(max(max(px.x,px.y)*2.2,1.)),0.,5.),whole=floor(size);
  vec4 here=roomBlock(grid,whole,seed,office);
  if(size-whole<.01)return here;
  return mix(here,roomBlock(grid,whole+1.,seed,office),size-whole);
}
`

// streetGlow: the light of the street lamps on what stands in the street.
// On the roadway (ROADWAY), from above and afar, each lamp is a pool of its
// own, under its post where the streets are loaded (lampMap) and past them
// on a grid of thirty metres shaken loose (the four nearest are read);
// close by, where the street's own lamps are drawn, and on everything else
// that stands at the street it is one even wash up the first storeys.
export const streetShader = /* glsl */`
#ifdef ROADWAY
uniform sampler2D lampMap;
#endif
vec3 streetGlow(vec3 p,vec3 N,vec3 base,float dist){
  float low=exp(-.075*max(0.,p.y+19.2));
#ifdef ROADWAY
  vec2 posts=texture2D(lampMap,p.xz/${LAMP_WINDOW}.).rg;
  posts.g*=1.-smoothstep(${(.4*LAMP_WINDOW).toFixed(1)},${(.47*LAMP_WINDOW).toFixed(1)},dist);
#endif
  if(low<.015)return vec3(0.);
  float apart=smoothstep(50.,190.,dist),light=mix(.09,.16,apart);
#ifdef ROADWAY
  if(apart>0.){
    float pools=0.;
    vec2 q=p.xz/30.,corner=floor(q-.5);
    for(int k=0;k<4;k++){
      vec2 c=corner+vec2(float(k&1),float(k>>1));
      vec2 at=c+.5+.7*(vec2(lampHash(c,.1),lampHash(c,.6))-.5);
      vec2 d=q-at;
      float reach=max(0.,1.-dot(d,d)*2.6);
      pools+=reach*reach*(.55+.9*lampHash(c,.35));
    }
    pools=mix(pools,1.2*posts.r,posts.g);
    light=mix(.09,.32+1.4*pools,apart);
  }
#endif
  // Sodium light takes the colour out of what it falls on, but a lawn
  // drinks it.
  float grey=dot(base,vec3(.3,.55,.15)),lawn=smoothstep(.01,.08,base.g-max(base.r,base.b));
  return lamps[1].rgb*lamps[1].rgb*(mix(base,vec3(grey),.65)*1.35+.05)*light*low*(.55+.45*abs(N.y))*(1.-.75*lawn);
}
// cityGlow: what the whole lit city throws back on its roofs and walls, warm
// from the streets below and navy from the sky, so nothing falls to black.
vec3 cityGlow(vec3 p,vec3 N,vec3 base){
  float rise=max(0.,p.y+19.2);
  return (base+.03)*(lamps[1].rgb*.085*exp(-rise*.011)*(1.-.5*max(0.,N.y))+vec3(.045,.060,.115)*(.55+.45*max(0.,N.y)));
}
// uplight: the landmarks, lit from the foot, the light thinning as it climbs
// and gathering again at the crown.
vec3 uplight(vec3 p,vec3 N,vec3 base){
  float rise=p.y+19.2,light=0.;
  // The lamps stand on the first cornice: the street below keeps its own.
  if(rise<8.)return vec3(0.);
  for(int i=0;i<BEACONS;i++){
    vec4 b=beacons[i];
    if(b.w<1.)continue;
    float within=1.-smoothstep(b.z*.96,b.z,length(p.xz-b.xy));
    float up=clamp(rise/b.w,0.,1.);
    light=max(light,within*(.62*exp(-3.4*up)+.5*smoothstep(.80,.98,up)+.10));
  }
  return light*smoothstep(8.,26.,rise)*mix(lamps[1].rgb,vec3(1.,.84,.62),.5)*(base*.9+.05)*(1.-.6*abs(N.y));
}
`

// Light that carries through the haze a wall sinks in: set by the windows
// (world/uptown/glazing.js), added back once the air has been laid over.
export const nightShader = `#define BEACONS ${BEACONS}\nvec3 burningThrough=vec3(0.);\n`+roomShader+streetShader
