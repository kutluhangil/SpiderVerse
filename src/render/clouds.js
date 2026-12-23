// The clouds. One sheet of brushwork is painted on the graphics card as the
// city loads, with no picture to download; the sky lays it out twice: a
// high, thin cirrus, and under it the bank whose shade drifts over the
// streets. Both take their colour from the hour, so nothing changes hands
// as noon turns to night. The light tier has the bank alone. The evening
// keeps its own painting (render/sky.js).
import * as T from 'three'

// cloudCover(at): how thick the low bank is over a point of the city, 0 to
// 1. The sky and the shade on the ground read the same one, so a street
// darkens as a cloud comes over it. Needs `time`.
export const coverCode=/* glsl */`
float cloudSeed(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);}
float cloudField(vec2 q){
  vec2 i=floor(q),f=fract(q);
  f=f*f*(3.-2.*f);
  return mix(mix(cloudSeed(i),cloudSeed(i+vec2(1.,0.)),f.x),mix(cloudSeed(i+vec2(0.,1.)),cloudSeed(i+1.),f.x),f.y);
}
float cloudCover(vec2 at){
  vec2 q=at/380.+vec2(.0050,.0017)*time;
  return .65*cloudField(q)+.35*cloudField(q*2.3+7.1);
}
`

// Metres from the ground to the low bank and to the cirrus.
const LOW=1500,HIGH=7000

// skyClouds(air,ray,height,starward): the two layers over the sky already
// painted; starward is how near the ray points to the sun or the moon.
// sheet: r the body of a cloud, g streaks of cirrus, b the bristles.
export const skyClouds=/* glsl */`
uniform sampler2D sheet;
uniform vec4 heaven;
// Where a ray meets a ceiling that bends down to the horizon.
float ceiling(float rise,float h){
  const float R=90000.;
  float b=rise*R;
  return sqrt(b*b+2.*R*h+h*h)-b;
}
vec3 skyClouds(vec3 air,vec3 ray,float height,float starward){
  // The evening's own clouds are in its painting. A grey sky has none, so
  // the bank gathers there at any hour.
  float hour=max(day,night),gather=weather.z;
  float amount=heaven.x*paint*max(hour,gather)*smoothstep(-.005,.06,height);
  if(amount<.01)return air;
  float evening=(1.-day)*(1.-night);
  vec2 toward=normalize(sun.xz);

  float t;
#ifndef ONE_BANK
  if(gather<.99){
    t=ceiling(max(ray.y,0.),${HIGH.toFixed(1)});
    vec2 at=(ray.xz*t)*(1./26000.)+vec2(.00042,.00013)*time;
    vec4 far=texture2D(sheet,vec2(at.x*.8+at.y*.6,(at.y*.8-at.x*.6)*1.7));
    float veil=smoothstep(.40,.80,far.g)*(.55+.45*far.b)*(1.-smoothstep(30000.,62000.,t));
    vec3 thin=mix(mix(vec3(.96,.62,.60),vec3(.95,.91,.98),day),vec3(.17,.175,.38),night);
    air=mix(air,thin,veil*amount*mix(.62,.40,night)*(1.-gather));
  }
#endif

  float over=max(420.,${LOW.toFixed(1)}-cameraPosition.y);
  t=ceiling(max(ray.y,0.),over);
  vec2 hit=cameraPosition.xz+ray.xz*t;
  vec2 page=hit*(1./3400.)+vec2(.00056,.00019)*time;
  vec4 near=texture2D(sheet,page);
  // The bank closes as the weather does. Its edge is torn by the brush.
  float open=mix(.60,.18,gather);
  // Far off only the masses are drawn, not every fleck.
  float detail=.62*(1.-.72*smoothstep(3500.,12000.,t));
  float body=cloudCover(hit)+(near.r-.5)*detail+(near.b-.5)*.10;
  float cover=smoothstep(open,open+.085,body)*(1.-smoothstep(9000.,21000.,t));
  if(cover>.003){
    // Lit where it thins out toward the sun, or the moon.
    float beyond=.65*cloudField((hit+toward*150.)/380.+vec2(.0050,.0017)*time)+.175+(texture2D(sheet,page+toward*.030).r-.5)*detail;
    float lit=clamp(.52+2.3*(body-beyond)-1.5*(body-open-.12)*(1.-gather)+.45*(near.b-.5),0.,1.);
    lit=mix(lit,.06+.72*lit,gather);
    lit=floor(lit*4.+.5+.8*(near.b-.5))/4.;
    vec3 high=mix(mix(vec3(1.02,.60,.52),vec3(1.02,1.,.97),day),vec3(.235,.25,.52),night);
    vec3 deep=mix(mix(vec3(.40,.26,.50),vec3(.50,.57,.86),day),vec3(.060,.070,.185),night);
    vec3 c=mix(deep,high,lit);
    // Its edge burns against the sun, and at night the city lights its foot.
    float rim=(1.-smoothstep(open+.03,open+.16,body));
    c+=rim*pow(max(0.,starward),9.)*mix(vec3(.5,.3,.18),vec3(.35,.3,.2),day)*(1.-night)*(1.-gather);
    c+=mix(lamps[1].rgb,vec3(.62,.34,.92),.78)*(.13*lamps[0].w*night*(1.-lit)*exp(-2.2*max(0.,height)));
    // Foul weather has colours of its own: slate by day, plum in the
    // evening, and at night a deck the city lights from under.
    vec3 foul=mix(mix(mix(vec3(.30,.20,.40),vec3(.25,.29,.45),day),vec3(.052,.056,.150),night),
      mix(mix(vec3(.86,.55,.58),vec3(.66,.73,.92),day),vec3(.165,.165,.345),night),lit);
    foul+=vec3(.17,.075,.12)*night*lamps[0].w*exp(-3.*max(0.,height));
    c=mix(c,foul,.92*gather);
    // The far end of the bank sinks into the air of the horizon.
    float sunk=smoothstep(2500.,17000.,t);
    air=mix(air,mix(c,air,.72*sunk),cover*amount*mix(.93,.80,night));
  }
#ifndef ONE_BANK
  // Rays from the breaks in the bank: light where the way to the sun lies
  // open and shade where a cloud stands in it.
  if(day>.01&&starward>.7){
    float clear=0.;
    vec3 disc=normalize(sun);
    for(int i=1;i<4;i++){
      vec3 r=normalize(mix(ray,disc,float(i)*.27));
      vec2 way=cameraPosition.xz+r.xz*ceiling(max(r.y,0.),over);
      clear+=1.-smoothstep(.44,.66,cloudField(way/380.+vec2(.0050,.0017)*time));
    }
    air+=vec3(1.,.90,.70)*(clear*.333-.5)*.30*amount*day*(1.-gather)*smoothstep(.7,.97,starward)*(1.-.6*cover);
  }
#endif
  return air;
}

// A bolt stands from the bank down behind the city and lights the cloud
// it came from.
vec3 lightning(vec3 air,vec2 east,float height){
  if(heaven.w<.01)return air;
  float off=atan(east.x*cos(heaven.z)-east.y*sin(heaven.z),east.x*sin(heaven.z)+east.y*cos(heaven.z));
  float y=height*26.+heaven.z*40.;
  float path=.055*(cloudField(vec2(y*.35,3.))-.5)+.030*(cloudField(vec2(y*1.3,9.))-.5)+.012*(cloudField(vec2(y*4.,17.))-.5);
  float branch=path+(.30-height)*.42*step(height,.30);
  float up=smoothstep(-.01,.02,height)*(1.-smoothstep(.40,.52,height));
  float core=(1.-smoothstep(.0012,.0034,abs(off-path)))+.6*(1.-smoothstep(.0008,.0022,abs(off-branch)))*step(.12,height)*step(height,.30);
  float halo=.30*exp(-abs(off-path)*26.)+.34*exp(-abs(off)*2.6)*smoothstep(.02,.5,height);
  return air+vec3(.72,.76,1.05)*heaven.w*heaven.x*(2.2*core*up+halo*(.35+.65*up));
}
`

const quad=/* glsl */`
varying vec2 at;
void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}
`
// Noise that repeats at the edge of the sheet.
const noise=/* glsl */`
varying vec2 at;
float seed(vec2 c){return fract(sin(dot(c,vec2(269.5,183.3)))*43758.5453);}
float wrapped(vec2 p,vec2 n){
  p*=n;
  vec2 i=floor(p),f=fract(p);
  f=f*f*f*(f*(f*6.-15.)+10.);
  vec2 a=mod(i,n),b=mod(i+1.,n);
  return mix(mix(seed(a),seed(vec2(b.x,a.y)),f.x),mix(seed(vec2(a.x,b.y)),seed(b),f.x),f.y);
}
`
// The masses, before the brush: heaped cloud, and streaks combed by the wind.
const masses=noise+/* glsl */`
float heap(vec2 p){
  float v=0.,g=.5;
  vec2 n=vec2(4.);
  for(int i=0;i<5;i++){
    float a=wrapped(p+.37*float(i),n);
    v+=g*(1.-abs(2.*a-1.));
    g*=.5;n*=2.;
  }
  return v;
}
float comb(vec2 p){
  float v=0.,g=.54;
  vec2 n=vec2(2.,9.);
  for(int i=0;i<4;i++){v+=g*wrapped(p+.21*float(i),n);g*=.5;n*=2.;}
  return v;
}
void main(){
  vec2 bend=vec2(wrapped(at,vec2(3.)),wrapped(at+.43,vec2(3.)))-.5;
  float body=heap(at+.09*bend);
  float streak=comb(at+vec2(.05,.10)*bend+vec2(0.,.03*sin(6.2831853*at.x)));
  streak=streak*(.55+.75*wrapped(at+.7,vec2(3.,4.)));
  gl_FragColor=vec4(body,streak,0.,1.);
}
`
// The brush: dabs of three sizes, each one tone of what lies under its
// middle, laid along the edge of the mass, the finer over the broader.
const strokes=noise+/* glsl */`
uniform sampler2D under;
void main(){
  vec4 c=texture2D(under,at);
  float bristle=.5;
  for(int k=0;k<3;k++){
    float n=k==0?18.:k==1?34.:64.;
    vec2 cell=floor(at*n);
    float top=-1.;
    for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){
      vec2 id=cell+vec2(x,y),own=mod(id,n);
      float order=seed(own+7.3*float(k));
      if(order<top||order<.16*float(k))continue;
      vec2 mid=(id+.5+.8*(vec2(seed(own+1.7),seed(own+9.2))-.5))/n;
      vec2 e=vec2(1.6/n,0.);
      vec4 l=texture2D(under,mid-e),r=texture2D(under,mid+e),d0=texture2D(under,mid-e.yx),u0=texture2D(under,mid+e.yx);
      // The tone of the whole dab, so that no speck of the mass becomes a
      // dab standing alone.
      vec4 here=.2*(texture2D(under,mid)+l+r+d0+u0);
      vec2 rise=vec2(r.r-l.r,u0.r-d0.r);
      vec2 along=normalize(vec2(-rise.y,rise.x)+vec2(.10,.025)*(k==0?1.6:1.));
      vec2 d=(at-mid)*n;
      vec2 q=vec2(dot(d,along),dot(d,vec2(-along.y,along.x)));
      q.y+=.10*q.x*q.x*(seed(own+4.4)-.5);
      float hair=seed(vec2(floor(q.y*9.+40.*order),order*91.));
      float end=1.62-.5*hair;
      float wide=.50+.10*seed(own+2.2);
      if(abs(q.x)>end||abs(q.y)>wide)continue;
      // A dry end lets the coat below through between the hairs.
      if(q.x>.55*end&&hair>1.35-.55*q.x/end)continue;
      top=order;
      c=mix(c,here,.90);
      bristle=mix(.28,.72,order)+.26*(hair-.5);
    }
  }
  gl_FragColor=vec4(smoothstep(.30,.92,c.r),smoothstep(.20,.86,c.g),bristle,1.);
}
`

// Paints the sheet: once, half as fine on the light tier.
export function cloudSheet(renderer,low){
  const size=low?512:1024
  const target=()=>new T.WebGLRenderTarget(size,size,{depthBuffer:false,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping})
  const under=target(),sheet=target()
  sheet.texture.generateMipmaps=true
  sheet.texture.minFilter=T.LinearMipmapLinearFilter
  sheet.texture.anisotropy=low?2:4
  sheet.texture.name='Clouds'
  const plane=new T.Mesh(new T.PlaneGeometry(2,2)),lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
  plane.frustumCulled=false
  const was=renderer.getRenderTarget()
  for(const [into,fragmentShader,uniforms] of [[under,masses,{}],[sheet,strokes,{under:{value:under.texture}}]]){
    plane.material=new T.ShaderMaterial({vertexShader:quad,fragmentShader,uniforms,depthTest:false,depthWrite:false})
    renderer.setRenderTarget(into)
    renderer.render(plane,lens)
    plane.material.dispose()
  }
  renderer.setRenderTarget(was)
  plane.geometry.dispose()
  under.dispose()
  return sheet.texture
}
