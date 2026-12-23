// A city's own print over the finished picture (cities/looks.js): a paper
// it is printed on and a drawing technique of its own. CITY_SIGN picks the
// technique when the program is built, so a city pays for its own alone.
// Neither touches the runner, the rope's shafts, the rings or the arrow
// (actorMask, beamMask): what is played is read the same in every city.
//   signature  x technique gain  y paper gain  z slow clock (s)  w paper step
uniform vec4 signature;
uniform vec3 paperTint;
#ifndef CITY_SIGN
  #define CITY_SIGN 0
#endif
float signNoise(vec2 x){
  vec2 i=floor(x),f=fract(x);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
// The sheet: two octaves of tooth and long fibres, fixed to the picture,
// not the world. It moves a hair every eight seconds (signature.w), as a
// print would on another pull; the capture build holds it still.
vec3 paperOf(vec3 c,vec2 q){
  vec2 s=q*900.+signature.w*vec2(3.1,1.7);
  float tooth=.6*signNoise(s*.11)+.4*signNoise(s*.37);
  float fibre=signNoise(vec2(s.x*.9,s.y*.05)+tooth*2.);
  float rough=(tooth-.5)*.1+(fibre-.5)*.05;
  vec3 sheet=mix(c,c*paperTint*1.06,smoothstep(.35,.95,gray(c)));
  return mix(c,sheet*(1.-rough),signature.y);
}
// Diagonal pen lines across the picture, `pitch` pixels apart.
float penLines(vec2 c,vec2 dir,float pitch){
  return 1.-smoothstep(.07,.16,abs(fract(dot(c,dir)/pitch)-.5));
}
vec3 citySign(vec3 work,vec2 p,float z,float glint){
  float open=(1.-actorMask)*(1.-beamMask);
  if(open<.001)return work;
  vec3 base=work;
  float s=signature.x;
  float y=gray(work);
  float sky=smoothstep(5200.,7400.,z);
  // Pen work is for the near city: far off it would only be a mesh.
  float near=1.-smoothstep(180.,900.,z);
  vec2 q=p*vec2(stepSize.y/stepSize.x,1.);
  vec2 c=gl_FragCoord.xy*clamp(1100.*stepSize.y,.68,1.4);
#if CITY_SIGN==1
  // Istanbul, ebru: marbled paint drifting in the sky, minutes to a turn,
  // and gold leaf on the lit edges of domes and minarets.
  float t=signature.z*.004;
  vec2 m=q*vec2(3.,5.);
  vec2 warp=vec2(signNoise(m+vec2(t,0.)),signNoise(m+vec2(5.2,1.3)-t));
  float vein=sin((m.y+2.6*warp.x+1.4*signNoise(m*2.+warp*3.))*8.17);
  vec3 marble=mix(vec3(.92,.62,.28),vec3(.18,.46,.62),.5+.5*vein);
  work=mix(work,work*.74+marble*(.3*y+.08),s*sky*.55);
  work+=glint*vec3(.95,.72,.25)*.55*s;
#elif CITY_SIGN==2
  // Paris, watercolour: pigment pooling at every edge and washes that
  // bleed at a low frequency; less at night, where it would blur the lamps.
  float wet=s*(1.-.7*night)*(1.-sky);
  float wash=signNoise(q*7.+signature.w*.3)-.5;
  work*=1.+wash*.22*wet;
  work=mix(vec3(gray(work)),work,1.+.12*wet);
  vec4 step4=abs(filmDepths-z)/max(.05,z);
  float rim=smoothstep(.03,.2,max(max(step4.x,step4.y),max(step4.z,step4.w)));
  work*=1.-rim*.2*wet;
#elif CITY_SIGN==3
  // Tokyo, cel: the light falls in three flat bands. The bands are cut
  // from the light around the pixel, before the dots and the grain of the
  // print, so their edges run clean instead of breaking into specks.
  vec2 r=1.6*stepSize;
  float here=gray(texture2D(film,p).rgb);
  float around=.25*gray(texture2D(film,p+r).rgb+texture2D(film,p-r).rgb+
    texture2D(film,p+vec2(r.x,-r.y)).rgb+texture2D(film,p+vec2(-r.x,r.y)).rgb);
  float tone=mix(y,y*clamp(around/max(here,.02),.5,2.),.8);
  float band=mix(mix(.16,.42,smoothstep(.215,.265,tone)),.8,smoothstep(.51,.59,tone));
  work=mix(work,work*(band/max(tone,.01)),.6*s*(1.-sky));
#elif CITY_SIGN==4
  // London, ink noir: the colour drained to a third, but for the reds of
  // buses and phone boxes, and close crossed hatching in the shade.
  float red=smoothstep(.06,.22,work.r-max(work.g,work.b));
  work=mix(work,mix(vec3(y),work,.35),s*(1.-red));
  float shade=1.-smoothstep(.1,.3,y);
  float hatch=max(penLines(c,vec2(.7071,.7071),7.),penLines(c,vec2(.7071,-.7071),7.)*step(y,.14));
  work*=1.-hatch*shade*.34*s*near;
#elif CITY_SIGN==5
  // Germany, woodcut: cuts that follow the slope of each face, read from
  // the depth around the pixel, heavy in shade.
  vec2 slope=vec2(filmDepths.y-filmDepths.x,filmDepths.w-filmDepths.z);
  vec2 dir=normalize(vec2(-slope.y,slope.x)+vec2(.0001,.7071));
  float cut=penLines(c,dir,6.);
  float shade=1.-smoothstep(.14,.42,y);
  work*=1.-cut*shade*.42*s*near;
#elif CITY_SIGN==6
  // Dubai, art deco: the sky in flat horizontal bands, gold on the glass.
  // The bands are steps of light alone: a step in each colour on its own
  // would edge them with green and pink.
  float level=y*6.,rung=floor(level)+smoothstep(.42,.58,fract(level));
  work*=mix(1.,rung/max(level,.01),s*sky*.7*step(1.,level));
  // The bright bands of a warm sky are leafed with gold.
  work*=mix(vec3(1.),vec3(1.02,1.09,.74),s*sky*.7*smoothstep(.45,.62,y)*smoothstep(.05,.35,work.r-work.b));
  work+=glint*vec3(1.,.78,.3)*.5*s;
#elif CITY_SIGN==7
  // Hong Kong, risograph: two inks, pink and turquoise, laid by tone.
  vec3 riso=mix(vec3(.08,.6,.64),vec3(1.,.36,.56),smoothstep(-.2,.3,work.r-work.b))*(.36+.74*y);
  work=mix(work,riso,.32*s*(1.-.5*sky));
#elif CITY_SIGN==8
  // The Netherlands, Delft: the shade drawn in cobalt.
  float shade=1.-smoothstep(.18,.55,y);
  work=mix(work,vec3(.1,.22,.56)*(.45+y),shade*.42*s*(1.-sky));
#endif
  work=paperOf(work,q);
  return mix(base,work,open);
}
