// The wet street. Where level ground is soaked it mirrors what stands over
// it: a ray is followed from the ground through the depth buffer, and what it
// meets is pulled down the road in short strokes, as wet paint would run. A
// ray that leaves the picture takes the edge of it and the sky. The puddles
// are the ones the ground is painted with (render/wash.frag). Dry weather
// skips all of it.
export const streetCode=/* glsl */`
uniform vec4 glaze;
uniform int bounces;
// The rings of falling drops: the tilt they give the water, and how bright.
vec3 dropRings(vec2 at,float z){
  vec3 tilt=vec3(0.);
  if(weather.y<.02||z>38.)return tilt;
  for(int k=0;k<2;k++){
    vec2 q=at/(.46+.33*float(k))+17.3*float(k),c=floor(q);
    float seed=hash(c+.5),phase=fract(time*(1.1+.5*seed)+seed*7.);
    vec2 d=q-c-.5-.28*(vec2(hash(c+3.7),hash(c+9.1))-.5);
    float r=length(d),front=1.-smoothstep(0.,.055,abs(r-.42*phase));
    front*=(1.-phase)*step(seed,.25+.6*weather.y);
    tilt+=vec3(d/max(r,.01),1.)*front;
  }
  return tilt*(1.-smoothstep(16.,38.,z));
}
vec3 wetStreet(vec3 col,vec2 p,float z,vec3 form){
  if(weather.x*glaze.y<.01||z>190.)return col;
  vec3 up=vec3(world[0].y,world[1].y,world[2].y);
  float level=smoothstep(.93,.985,dot(form,up))*(1.-actorMask);
  if(level<.01)return col;
  vec3 at=placeOf(p,z);
  // The rivers lie lower than any street and have a mirror of their own.
  if(at.y<-21.4)return col;
  float blur=log2(1.+z*.05);
  vec4 b=textureLod(strokeSheet,at.xz*vec2(.203,.174),blur);
  vec4 s=textureLod(strokeSheet,at.xz*vec2(.051,.067)+.52,blur);
  float pool=smoothstep(.5,.72,b.g+.45*(s.r-.5)+.25*weather.x);
  vec3 P=fromLens(p,z),v=normalize(P);
  vec3 rings=dropRings(at.xz,z);
  vec3 lean=vec3((b.r-.5)*.02+rings.x*.07,0.,(s.g-.5)*.02+rings.y*.07);
  vec3 ray=reflect(v,normalize(up+lean*mat3(world)));
  float glance=pow(1.-max(0.,-dot(v,up)),3.);
  float amount=level*weather.x*glaze.y*mix((.10+.42*glance)*(.55+.9*b.b),.34+.5*glance,pool)*(1.-smoothstep(110.,190.,z));
  // Longer steps the farther it goes; the brush, not the pixel, sets where
  // the first one falls, so the breaks in it read as strokes.
  vec2 scale=.5/vec2(invProj[0].x,invProj[1].y),q=p;
  float grow=bounces>20?1.24:1.52,before=0.,t=(.3+.25*b.a)*(1.+z*.02);
  vec3 seen=vec3(0.);
  float met=0.;
  for(int i=0;i<bounces;i++){
    vec3 w=P+ray*t;
    if(w.z>-.2)break;
    q=projectDrop(w,scale);
    vec2 away=abs(q-.5);
    if(max(away.x,away.y)>.497)break;
    float gap=-w.z-meters(q);
    if(gap>.05&&gap<.8+.5*(t-before)){
      float lo=before,hi=t;
      for(int k=0;k<4;k++){
        float mid=.5*(lo+hi);
        vec3 m=P+ray*mid;
        if(-m.z-meters(projectDrop(m,scale))>.03)hi=mid;else lo=mid;
      }
      q=projectDrop(P+ray*hi,scale);
      met=1.-smoothstep(.40,.495,max(abs(q.x-.5),abs(q.y-.5)));
      break;
    }
    before=t;
    t*=grow;
  }
  vec2 pull=vec2(0.,.006+.010*b.b);
  q=clamp(q,vec2(.004),vec2(.996));
  seen=min(vec3(2.4),.4*texture2D(film,q).rgb+.3*texture2D(film,min(q+pull,.996)).rgb+.3*texture2D(film,max(q-pull,.004)).rgb);
  vec3 open=skyAt(mat3(world)*ray,day,dusk,weather.z);
  open=mix(open,seen,.55)+texture2D(reflected,p).rgb*.35*night;
  seen=mix(open,seen,met);
#if CITY_SIGN==3
  // Tokyo: keep the hue of bright shop signs in a puddle after dark.
  float neon=signature.x*night*met*pool*smoothstep(.26,.9,max(max(seen.r,seen.g),seen.b));
  seen+=.28*neon*max(vec3(0.),seen-gray(seen));
#endif
  // Wet paint is deeper in tone: what shines lies on a darkened road.
  return mix(col*(1.-.25*amount),seen*vec3(.92,.97,1.06),min(.88,amount))+rings.z*level*(.05+.10*gray(seen))*vec3(.8,.9,1.1)*weather.x*glaze.y;
}
`
