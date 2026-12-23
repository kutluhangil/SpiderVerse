// The tone curve: the last step from the painted light to the screen.
// Mid-tones pass through untouched. What is brighter bends into the paper
// white, and a share of it (develop.x, the `curve` gain of render/look.js)
// bends as a whole, so a bright colour keeps its hue where three separate
// channels would each stop at white. The same gain holds back the pure blue
// the night's grade runs into once red and green reach zero: the shade
// keeps its lightness and comes back as navy. Lamps, signs and the rope,
// all brighter than any shade, keep their full colour, as does the runner.
// At 0 the picture is the old curve's. The golden hour (develop.y) keeps
// most of its own yellows and its deep blue sky: it is the reference look.
export const toneShader = /* glsl */`
uniform vec4 develop;
float highest(vec3 c){return max(max(c.r,c.g),c.b);}
vec3 filmic(vec3 col){
  vec3 x = max(vec3(0.),col-.729);
  return min(col,vec3(.729))+x/(1.+x*mix(3.44,3.85,develop.x));
}
vec3 developed(vec3 col,float kept){
  vec3 each=filmic(col);
  float top=highest(col);
  vec3 whole=col*(filmic(vec3(top)).r/max(top,.001));
  vec3 c=mix(each,whole,.4*develop.x*(1.-.75*develop.y));
  // How far blue stands clear of the other two, and how little of them is
  // left: mixing toward the grey of the same lightness brings them back.
  // The darkest blues are navy already.
  float hi=highest(c),low=min(c.r,c.g),grey=gray(c);
  float blue=smoothstep(.2,.7,(c.b-max(c.r,c.g))/max(hi,.001));
  float least=.36*develop.x*(1.-.25*develop.y)*blue*(1.-kept)*smoothstep(.2+.2*develop.y,.5+.2*develop.y,hi)*(1.-smoothstep(.86,1.,hi));
  float back=clamp((least*hi-low)/max(grey-low+least*(hi-grey),.001),0.,1.);
  c=mix(c,vec3(grey),back);
  // A fixed pattern under one step of the screen, so a long wash of sky
  // never shows its steps.
  float weave=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  return c+weave*develop.x/255.;
}
// A small, wide blur read back four times between its pixels, so a halo
// has no squares or diamonds in it.
vec3 softly(sampler2D map,vec2 p){
  vec2 size=vec2(textureSize(map,0)),at=p*size-.5,f=fract(at),i=at-f;
  vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.+f*f*(3.*f-6.))/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3;
  vec2 g0=w0+w1,g1=w2+w3;
  vec2 a=(i-.5+w1/g0)/size,b=(i+1.5+w3/g1)/size;
  return g0.y*(g0.x*texture2D(map,a).rgb+g1.x*texture2D(map,vec2(b.x,a.y)).rgb)+
    g1.y*(g0.x*texture2D(map,vec2(a.x,b.y)).rgb+g1.x*texture2D(map,b).rgb);
}
`
