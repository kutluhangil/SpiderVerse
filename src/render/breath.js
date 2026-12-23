// What hangs in the air of a city: the mist on the strait in Istanbul, the
// low fog of London, the wet air of Hong Kong, the dust of Dubai, and
// scraps of cloud that go by between the upper storeys of a tower. Both are
// laid over the finished picture from its depths, once for all of it. The
// golden hour keeps the air it was painted with.
import {coverCode} from './clouds.js'
import {deckShader,horizonShader} from './hour.js'

// Height over the streets at which the scraps of cloud drift, in metres.
const SCUD=265

export const breathCode=/* glsl */`
uniform vec4 heaven,breath;
uniform vec2 breathing;
${horizonShader}
${coverCode}
// The air between the eye and what it sees. It is thickest at the street
// and thins with height at breathing.x a metre, so its depth along a ray
// has a closed form.
vec3 cityAir(vec3 col,vec3 eye,vec3 v,float far,float z){
  // Rain greys the distance at any hour.
  float grey=heaven.y*weather.z*(1.-exp(-max(0.,far-90.)*.00030*(.3+.7*weather.y)))*(1.-smoothstep(5200.,7400.,z));
  if(grey>.002){
    float deck=dot(skyFoot(v.xz/max(.001,length(v.xz))),vec3(.3,.59,.11));
    col=mix(col,deck*.92*${deckShader},min(.66,grey));
  }
  float amount=heaven.y*max(day,dusk);
  if(amount*breath.a<.002)return col;
  float off=far;
  far=max(0.,far-breathing.y);
  float k=breathing.x,y=max(0.,eye.y+21.+v.y*breathing.y),fall=k*v.y;
  float from=exp(-k*y),to=exp(-k*max(0.,y+v.y*far));
  float thick=breath.a*.001*(abs(fall*far)<.01?far*from:abs(from-to)/abs(fall));
  // Seen from over it the mist stops short of the horizon, where the far
  // air of the picture takes over, so it never ends in a bright line.
  thick*=mix(1.-smoothstep(1800.,5600.,off),1.,from);
  vec3 tint=mix(breath.rgb,breath.rgb*vec3(.17,.17,.33)+vec3(.012,.008,.03),dusk);
  return mix(col,tint,min(.62,1.-exp(-thick))*amount);
}
#ifdef SURVEY
vec3 scud(vec3 col,vec3 eye,vec3 v,float far){
  float drop=${(SCUD-21).toFixed(1)}-eye.y;
  float t=drop/(abs(v.y)<.002?.002:v.y);
  if(t<12.||t>2600.||t>far)return col;
  vec2 at=eye.xz+v.xz*t;
  // Its own page of the same noise, finer and quicker than the bank above.
  float body=cloudCover(at*2.7+vec2(3100.,900.)+vec2(9.,3.)*time)+.16*(cloudField(at*.031+time*.02)-.5);
  float open=mix(.70,.56,weather.z);
  float a=smoothstep(open,open+.16,body)*smoothstep(12.,130.,t)*(1.-smoothstep(1300.,2600.,t))
    *smoothstep(.05,.24,abs(v.y))*smoothstep(0.,70.,far-t);
  a*=heaven.x*max(max(day,dusk),weather.z)*mix(.55,.60,weather.z);
  if(a<.004)return col;
  vec3 c=mix(mix(vec3(.80,.52,.56),vec3(.90,.93,.98),day),vec3(.125,.135,.31),dusk);
  c=mix(c,dot(c,vec3(.3,.59,.11))*.74*${deckShader},.8*weather.z);
  return mix(col,c*(.86+.28*smoothstep(open,open+.35,body)),a);
}
#endif
vec3 breathe(vec3 col,vec2 p,float z){
  vec3 ray=(invProj*vec4(p*2.-1.,0.,1.)).xyz;
  float reach=length(ray)/max(.0001,-ray.z);
  vec3 v=mat3(world)*normalize(ray),eye=world[3].xyz;
  float far=z*reach,open=1.-beamMask;
  vec3 c=cityAir(col,eye,v,min(far,16000.),z);
#ifdef SURVEY
  c=scud(c,eye,v,far);
#endif
  return mix(col,c,open);
}
`
