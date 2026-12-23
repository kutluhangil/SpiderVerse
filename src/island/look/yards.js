// The ground between the island's streets and buildings: lots of paving,
// gravel, garden, sand and parked cars in place of one sheet of tar, so the
// open land of a city whose map draws few buildings (Dubai's sands,
// Istanbul's slopes) reads as land in use. Laid from the world's own place:
// no texture, no geometry, and nothing the map does not say but its paint.
// Only level tar (the land and the plate past its edge); the road's sheet
// lies over it.
//
//   fittings.y  the gain (render/look.js, yards)

// lots: how often a lot is paved, gravelled, planted, bare sand or earth,
// parked on; the rest keeps the tar. earth: the bare ground's colour. green:
// the planting's, dark and light.
const PLAIN = {lots:[.30,.16,.16,.04,.14],earth:[.30,.24,.20],green:[[.08,.15,.05],[.20,.26,.08]]}
export const YARDS = {
  manhattan:PLAIN,
  chicago:PLAIN,
  istanbul:{lots:[.30,.12,.32,.10,.08],earth:[.38,.27,.20],green:[[.08,.17,.07],[.24,.30,.10]]},
  tokyo:{lots:[.42,.18,.14,.02,.14],earth:[.30,.26,.24],green:[[.07,.15,.06],[.18,.26,.09]]},
  paris:{lots:[.34,.24,.26,.04,.06],earth:[.44,.37,.27],green:[[.10,.17,.05],[.28,.32,.09]]},
  netherlands:{lots:[.34,.08,.40,.02,.10],earth:[.30,.26,.20],green:[[.07,.18,.07],[.20,.34,.10]]},
  germany:{lots:[.28,.14,.38,.04,.10],earth:[.34,.28,.22],green:[[.07,.16,.06],[.20,.30,.09]]},
  dubai:{lots:[.20,.16,.07,.40,.10],earth:[.47,.40,.33],green:[[.10,.17,.08],[.22,.28,.12]]},
  london:{lots:[.26,.12,.42,.03,.09],earth:[.30,.26,.23],green:[[.06,.15,.06],[.17,.29,.09]]},
  hongkong:{lots:[.40,.10,.28,.03,.12],earth:[.36,.29,.23],green:[[.05,.16,.08],[.14,.30,.12]]}
}

const number = v => Number(v).toFixed(4)
const vec = a => `vec3(${a.map(number)})`
const steps = a => a.map((_,k) => number(a.slice(0,k+1).reduce((x,y) => x+y,0)))

export const yardDecl = /* glsl */`
uniform vec4 fittings;
float yardHash(vec2 c,float seed){
  vec3 a=fract(c.xyx*vec3(.1031,.1030,.0973)+seed*vec3(1.7,2.3,3.1));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
`

export function yardFinish(theme) {
  const own = YARDS[theme] ?? PLAIN, l = steps(own.lots)
  return /* glsl */`
if(k==12&&N.y>.9&&p.y<-18.9&&fittings.y>.001){
  // Rows of lots, each row shifted along and each lot split again or not.
  vec2 q=p.xz*mat2(.9703,.2419,-.2419,.9703);
  float px=max(.001,max(fwidth(q.x),fwidth(q.y)));
  float row=floor(q.y/38.);
  q.x+=61.*yardHash(vec2(row,3.),.4);
  vec2 lot=vec2(54.,38.),id=vec2(floor(q.x/lot.x),row),in_=vec2(q.x-id.x*lot.x,q.y-row*lot.y);
  float split=yardHash(id,.7);
  if(split<.62){
    float cut=lot.x*(.34+.32*fract(split*13.7));
    if(in_.x<cut)lot.x=cut;
    else{in_.x-=cut;lot.x-=cut;id.x+=.5;}
  }
  float kind=yardHash(id*2.,.15),more=yardHash(id*2.+17.,.55);
  vec2 rim=min(in_,lot-in_);
  float brink=min(rim.x,rim.y);
  float coarse=(s.g-.5)*.5+(b.r-.5)*.3;
  float far=smoothstep(70.,170.,dist);
  vec3 laid=base*(.86+.3*more);
  if(kind<${l[0]}){
    laid=mix(vec3(.335,.315,.345),vec3(.42,.36,.34),more);
    vec2 slab=in_/2.4,gap=abs(fract(slab)-.5);
    laid*=.93+.14*yardHash(floor(slab),more)*(1.-smoothstep(1.,3.,px));
    laid*=1.-.22*smoothstep(.46,.49,max(gap.x,gap.y))*(1.-smoothstep(.05,.2,px));
  }else if(kind<${l[1]}){
    laid=mix(vec3(.36,.33,.31),${vec(own.earth)},.45)*(.9+.2*more);
    laid*=1.+(yardHash(floor(q*2.6),.3)-.5)*.4*(1.-smoothstep(.12,.45,px));
  }else if(kind<${l[2]}){
    // Grass and the round tops of what is planted in it.
    float turf=clamp(.5+1.8*coarse,0.,1.);
    laid=mix(${vec(own.green[0])},${vec(own.green[1])},turf);
    laid=mix(laid,vec3(.40,.35,.30),(1.-smoothstep(1.1,1.1+px,abs(in_.x-lot.x*.5+4.*sin(in_.y*.13+more*6.))))*min(1.,2./px)*step(.5,more));
    vec2 plot_=floor(in_/6.5),mid=(plot_+.5)*6.5;
    float grown=yardHash(plot_+id*7.,.9);
    vec2 to=in_-mid-(vec2(grown,fract(grown*5.7))-.5)*2.4;
    float crown=1.7+1.3*fract(grown*3.3),show=far*step(grown,.62)*step(3.,brink)*(1.-smoothstep(2.,5.,px));
    vec2 lee=normalize(sun.xz*mat2(.9703,.2419,-.2419,.9703))*1.7;
    laid*=1.-.5*show*bright*(1.-smoothstep(crown-px,crown+px,length(to+lee)));
    float top=1.-smoothstep(crown-px,crown+px,length(to));
    laid=mix(laid,mix(${vec(own.green[1])}*1.15,${vec(own.green[0])}*.9,clamp(.5-.28*dot(to,lee),0.,1.)),top*show);
  }else if(kind<${l[3]}){
    laid=${vec(own.earth)}*(.88+.24*more);
    laid*=1.+coarse*.7+.10*sin(q.x*.55+q.y*.21+9.*b.g)*(1.-smoothstep(1.5,5.,px));
  }else if(kind<${l[4]}){
    // Parking: bays off an aisle, two rows to a module, half of them full.
    laid=vec3(.185,.18,.215)*(.9+.2*more);
    float module=mod(in_.y,16.5),side=step(8.25,module),deep=side>.5?16.5-module:module;
    float bay=in_.x/2.7,mark=abs(fract(bay+.5)-.5)*2.7;
    float inBay=step(deep,5.2)*step(1.2,brink);
    laid=mix(laid,vec3(.70,.68,.66),(1.-smoothstep(.07,.07+px,mark))*inBay*min(1.,.18/px));
    vec2 slot=vec2(floor(bay),floor(in_.y/16.5)*2.+side);
    float who=yardHash(slot+id*11.,.25);
    vec2 body=vec2((fract(bay)-.5)*2.7,deep-2.7);
    vec2 d=vec2(.95,2.15)-abs(body);
    float car=smoothstep(-.5*px,.5*px,min(d.x,d.y))*inBay*step(who,.55)*far;
    vec3 coat=who<.12?vec3(.62,.61,.64):who<.24?vec3(.10,.10,.14):who<.34?vec3(.50,.12,.11):who<.44?vec3(.13,.22,.42):vec3(.66,.52,.22);
    float glassy=step(abs(body.y),1.35)*step(.75,abs(body.y));
    coat=mix(coat,vec3(.07,.09,.15),glassy*(1.-smoothstep(.3,.9,px)));
    laid=mix(laid,mix(coat,vec3(.25),.35*smoothstep(1.,3.,px)),car*(1.-smoothstep(1.6,3.6,px)*.6));
  }
  // A wall, a hedge or a kerb between one lot and the next.
  float bound=(1.-smoothstep(.28,.28+px,brink))*min(1.,.9/px);
  laid*=1.-.42*bound;
  laid*=1.+coarse*.35;
  // Blocks together, a little warmer or cooler than their neighbours.
  // and far off the lots sink into one tone, so the land never glitters.
  laid=mix(laid,mix(base,${vec(own.earth)},.35),.45*smoothstep(500.,2200.,dist));
  vec4 quarter=texture2D(strokeSheet,p.xz*.00083+.31);
  laid*=mix(vec3(.88,.92,1.02),vec3(1.10,1.02,.90),smoothstep(.3,.7,quarter.r));
  // At night no lot is darker than the tar it replaced.
  laid=mix(laid,max(laid,base*.9),mist.y);
  vec3 pigment_=lit*clamp((laid+.03)/(base+.03),vec3(.12),vec3(4.));
  lit=mix(lit,pigment_,fittings.y);
}`
}
