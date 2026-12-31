import {ShaderMaterial,Vector3,Vector4,WebGLRenderTarget,HalfFloatType,UnsignedByteType,
  CustomBlending,ConstantAlphaFactor,OneMinusConstantAlphaFactor} from 'three'

// The player set apart from the city. What stands round them in the picture
// is read into a map of eight by eight, laid over a square some five metres
// wide with the player in its middle: the light there is by day or night
// (alpha) and the colour of whatever burns in it, a sign, a window, a lamp
// (rgb). The map follows the street slowly, so a lit shop gone by at speed
// does not blink on the jacket. The last pass reads it:
//   on dark ground the outline takes a rim of light, in the two inks of the
//   print and the colour of the nearest sign, on bright ground a heavier pen,
//   and the light of the signs falls on the side of the player it comes from.
// cue.x is the gain of the first, cue.y of the second (render/look.js).
const SIZE=8
// Half the side of the square, in metres.
const REACH=2.6
// How fast the map follows, a second.
const PACE=3.2

const gather=/* glsl */`
uniform sampler2D film;
uniform vec4 stand;
varying vec2 point;
void main(){
  vec2 at=stand.xy+(point*2.-1.)*stand.zw,cell=stand.zw*(2./float(${SIZE}));
  vec3 burning=vec3(0.);
  float light=0.,seen=0.;
  for(int i=0;i<12;i++){
    float a=2.39996*float(i),r=1.25*sqrt((float(i)+.5)/12.);
    vec4 c=texture2D(film,clamp(at+cell*r*vec2(cos(a),sin(a)),.002,.998));
    // The player is no part of what is behind them.
    float open=step(.5,c.a);
    vec3 x=min(c.rgb,vec3(1.6));
    burning+=open*x*smoothstep(.42,1.05,max(max(x.r,x.g),x.b));
    light+=open*min(1.,dot(x,vec3(.265,.61,.125)));
    seen+=open;
  }
  gl_FragColor=vec4(burning/12.,seen>.5?light/seen:.25);
}
`

export const apartCode=/* glsl */`
uniform sampler2D surround;
uniform vec4 stand,cue;
// What stands round the player here: burning colour and light.
vec4 ground=vec4(0.);
vec2 groundAt(vec2 p){return (p-stand.xy)/stand.zw;}
void readGround(vec2 p){
  if(cue.x+cue.y<.001)return;
  vec2 q=groundAt(p);
  if(max(abs(q.x),abs(q.y))<1.)ground=texture2D(surround,q*.5+.5);
}
float darkGround(){return 1.-smoothstep(.2,.42,ground.a);}
vec3 setApart(vec3 work,vec2 p,float z){
  if(cue.x+cue.y<.001||z>90.)return work;
  vec2 q=groundAt(p);
  if(max(abs(q.x),abs(q.y))>.62)return work;
  float aspect=stepSize.y/stepSize.x;
  // The light of a sign comes from its own side.
  if(cue.y>.001&&actorMask>.01){
    vec3 fall=texture2D(surround,.5+.5*(q+normalize(q+vec2(.001,.002))*.3)).rgb;
    work+=cue.y*actorMask*night*fall*(.07+.95*clamp(work,0.,1.));
  }
  if(cue.x<.001)return work;
  // On dark ground by night the whole figure is lifted a little out of it.
  work+=cue.x*actorMask*night*darkGround()*(.55*work+vec3(.022,.034,.062));
  // The pen's width goes with the size of the figure, a small one far off
  // having the broader line for its size, and it is pressed
  // and lifted along the outline: the marks stay with the player.
  vec2 mark=q*vec2(17.,13.),cell=floor(mark),part=smoothstep(0.,1.,fract(mark));
  float press=mix(mix(hash(cell),hash(cell+vec2(1.,0.)),part.x),mix(hash(cell+vec2(0.,1.)),hash(cell+1.),part.x),part.y);
  float nib=clamp(stand.w*.0165*(.35+1.1*press),1.7*stepSize.y,mix(.0056,.0038,smoothstep(.3,.6,stand.w)));
  vec2 unit=vec2(nib/aspect,nib),out2=vec2(0.);
  float open=0.,behind=0.;
  for(int k=0;k<8;k++){
    // Four taps crosswise tell the outline from the rest of the picture.
    if(k==4&&(open<.04||open>3.96))return work;
    float a=.3927+1.5708*float(k)+(k<4?0.:.7854);
    vec2 d=vec2(cos(a),sin(a));
    vec4 tap=texture2D(film,p+unit*d);
    float clear=min(1.,tap.a);
    open+=clear;
    behind+=clear*min(1.,gray(tap.rgb));
    out2+=d*clear;
  }
  // A light line on a light wall is no line: the pen turns from light to
  // ink in one narrow step, by the street round the player and, less, by
  // what lies right beside the outline.
  float groundLight=texture2D(surround,q*.5+.5).a;
  float litStreet=night*smoothstep(.22,.42,groundLight);
  float shade=mix(groundLight,behind/open,.4+.27*night-.22*litStreet);
  open*=.125;
  // By night the lit street is neither: there the light line stays, and a
  // thin line of ink outside it parts it from the wall.
  float late=.09*(night-litStreet);
  float dark=1.-smoothstep(.27+late,.36+late,shade),bright=smoothstep(.31+late,.46+late,shade);
  float backing=night*smoothstep(.10,.26,shade)*(1.-bright);
  float inside=actorMask*smoothstep(.06,.4,open),outside=(1.-actorMask)*(1.-beamMask)*smoothstep(.02,.5,1.-open);
  vec2 side=out2*inversesqrt(dot(out2,out2)+.0001);
  // Turquoise from above and the right, rose from the left and below by
  // night; the sun's cream and the sky's blue by day.
  float turn=smoothstep(-.45,.45,dot(side,vec2(.62,.78)));
  vec3 inks=mix(mix(vec3(.62,.74,.98),vec3(1.12,.98,.74),turn),mix(vec3(1.18,.50,.78),vec3(.50,1.02,1.22),turn),night);
  vec3 sign=texture2D(surround,.5+.5*(q+side*.24)).rgb;
  float loud=max(max(sign.r,sign.g),sign.b);
  inks=mix(inks,sign*(1.12/max(loud,.05)),.6*night*smoothstep(.06,.4,loud));
  // The far side of the light is the thinner line, and it breaks.
  inside*=mix(smoothstep(.12,.42,press),1.,max(turn,.66*night));
  work=mix(work,max(work,inks*(.99+.1*turn)),cue.x*mix(.72,1.,night)*dark*inside);
  return work*(1.-cue.x*(bright*((.62+.24*night+.06*litStreet)*inside+.5*outside)+.83*backing*outside)*vec3(1.,.98,.86));
}
`

export function surroundings(ctx,film,quad){
  const {camera,u,renderer}=ctx
  const type=renderer.extensions.has('EXT_color_buffer_float')?HalfFloatType:UnsignedByteType
  const target=new WebGLRenderTarget(SIZE,SIZE,{type,depthBuffer:false})
  const stand={value:new Vector4(.5,.5,1,1)},middle=new Vector3()
  const material=new ShaderMaterial({vertexShader:quad,fragmentShader:gather,depthTest:false,depthWrite:false,
    transparent:true,blending:CustomBlending,blendSrc:ConstantAlphaFactor,blendDst:OneMinusConstantAlphaFactor,
    uniforms:{film:{value:film.texture},stand}})
  let last=-1
  function draw(actor,plane,frame){
    const root=actor?.root
    if(!root?.visible||u.cue.value.x+u.cue.value.y<.001){last=-1;return}
    middle.copy(root.position).y+=1
    const away=Math.max(.5,middle.distanceTo(camera.position)),lens=camera.projectionMatrix.elements
    middle.project(camera)
    const high=REACH*.5*lens[5]/away
    stand.value.set(middle.x*.5+.5,middle.y*.5+.5,high*lens[0]/lens[5],high)
    // A first frame, and one after a stop, takes the street as it is.
    const t=u.time.value,dt=t-last
    material.blendAlpha=last<0||dt<=0||dt>.5?1:1-Math.exp(-dt*PACE)
    last=t
    plane.material=material
    renderer.setRenderTarget(target)
    renderer.render(plane,frame)
  }
  return {draw,material,uniforms:{surround:{value:target.texture},stand}}
}
