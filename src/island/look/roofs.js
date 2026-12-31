// What stands and lies on the island's roofs, painted by the roof's own
// shader: the field (tar, gravel, pale sheet, pavers, sedum) with its parapet
// and the shade the parapet throws, plant and its fans, skylights that glow
// after dark, solar rows, planted terraces, pools, a landing circle on a few
// towers; and on the low old houses of a city that has them, tiled or zinc
// slopes. No geometry: a roof carries its own size, turn and seed, so the
// far city wears the same roofs as the near one and nothing changes when a
// tile arrives. Things that stand up are drawn only from a distance, where
// their flatness does not show; what lies flat is drawn at any.
//
//   attribute plot   where a point is on the roof's box and how large the
//                    box is, in metres (0: a roof that keeps its plain felt)
//   attribute roof   a seed in [0, 1), 2 more where the roof does not fill
//                    its box, and the box's turn
//   fittings.x       the gain (render/look.js, roofs)
import {frame} from '../facade/massing.js'

// field: how often a flat roof wears tar, gravel, pale sheet, pavers,
// sedum. items: how often a six-metre square of it holds plant, a skylight,
// solar rows, a garden, a pool. slopes: the share of low old houses under a
// pitched roof, and its colour. court: the share of roofs painted over in
// the city's own colour.
const PLAIN = {field:[.38,.26,.18,.12,.06],items:[.20,.09,.05,.06,0],slopes:0,slope:[.5,.3,.25],paint:0,coat:[.3,.45,.4]}
export const ROOFS = {
  manhattan:PLAIN,
  chicago:{...PLAIN,field:[.44,.28,.14,.08,.06]},
  istanbul:{field:[.22,.20,.14,.36,.08],items:[.16,.05,.10,.10,0],slopes:.82,slope:[.66,.27,.17],paint:.10,coat:[.55,.30,.24]},
  tokyo:{field:[.26,.20,.34,.12,.08],items:[.30,.05,.08,.07,0],slopes:.30,slope:[.24,.30,.42],paint:.22,coat:[.17,.30,.29]},
  paris:{field:[.20,.36,.24,.12,.08],items:[.10,.12,.03,.08,0],slopes:.88,slope:[.36,.42,.53],paint:0,coat:[.3,.4,.5]},
  netherlands:{field:[.30,.24,.14,.10,.22],items:[.10,.10,.14,.08,0],slopes:.80,slope:[.52,.22,.16],paint:0,coat:[.3,.4,.5]},
  germany:{field:[.26,.30,.14,.10,.20],items:[.12,.10,.12,.07,0],slopes:.74,slope:[.56,.25,.18],paint:0,coat:[.3,.4,.5]},
  dubai:{field:[.06,.24,.42,.26,.02],items:[.22,.08,.10,.08,.07],slopes:0,slope:[.7,.6,.45],paint:.05,coat:[.55,.42,.28]},
  london:{field:[.28,.28,.20,.08,.16],items:[.14,.11,.05,.07,0],slopes:.72,slope:[.27,.29,.36],paint:0,coat:[.3,.4,.5]},
  hongkong:{field:[.24,.18,.24,.26,.08],items:[.26,.04,.04,.10,.02],slopes:0,slope:[.3,.45,.4],paint:.26,coat:[.18,.46,.36]}
}

export const ROOF_BEND_DECL = 'attribute vec4 plot; attribute vec2 roof; varying vec4 vPlot; flat out vec2 vRoof;'
export const ROOF_BEND = 'vPlot=plot; vRoof=roof;'
// What a layer of roofs carries for each vertex. The light setting paints no
// roofs, so its workers are told to leave the twelve bytes out.
const FIELDS = {plot:4,roof:2}
let dressed = true
export const dressRoofs = on => { dressed = on }
export const roofLayer = () => dressed ? FIELDS : {}

// Fills the roof attributes of a layer's vertices [from, to): the box of the
// ring they were drawn from.
export function plotRoof(layer,ring,seed,from,to = layer.n) {
  const {plot,roof} = layer.more ?? {}
  if (!plot || seed === undefined) return
  const f = frame(ring), c = Math.cos(f.yaw), s = Math.sin(f.yaw)
  const w = f.u1-f.u0, d = f.v1-f.v0
  // Seeds of any size, spread over [0, 1) in steps a half float keeps.
  const own = Math.floor((seed*.61803398875%1+1)%1*512)/512+(f.fill > .9 ? 0 : 2)
  for (let i = from; i < to; i++) {
    const x = layer.pos[3*i], z = layer.pos[3*i+2]
    plot[4*i] = x*c-z*s-f.u0
    plot[4*i+1] = x*s+z*c-f.v0
    plot[4*i+2] = w
    plot[4*i+3] = d
    roof[2*i] = own
    roof[2*i+1] = f.yaw
  }
}

const number = v => Number(v).toFixed(4)
const vec = a => `vec3(${a.map(number)})`
// Running totals, so one draw of a hash picks among them.
const steps = a => a.map((_,k) => number(a.slice(0,k+1).reduce((x,y) => x+y,0)))

export const roofDecl = /* glsl */`
uniform vec4 fittings;
varying vec4 vPlot;
flat in vec2 vRoof;
float roofHash(vec2 c,float seed){
  vec3 a=fract(c.xyx*vec3(.1031,.1030,.0973)+seed*vec3(1.7,2.3,3.1));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
// How much of a pixel lies in a box of half size e round the origin.
float roofBox(vec2 f,vec2 e,float px){
  vec2 d=e-abs(f);
  return smoothstep(-.6*px,.6*px,min(d.x,d.y));
}
`

export function roofFinish(theme) {
  const own = ROOFS[theme] ?? PLAIN, f = steps(own.field), i = steps(own.items)
  return /* glsl */`
if(vPlot.z>3.&&N.y>.9&&fittings.x>.001){
  vec2 at=vPlot.xy,size=vPlot.zw;
  float seed=fract(vRoof.x),whole=step(vRoof.x,1.5);
  float px=max(.001,max(fwidth(at.x),fwidth(at.y)));
  float least=min(size.x,size.y),rise=p.y+19.2;
  vec2 rim=min(at,size-at);
  float brink=min(rim.x,rim.y);
  // The sun in the roof's own frame: the way to it and what a metre throws.
  float turnC=cos(vRoof.y),turnS=sin(vRoof.y);
  vec2 way=vec2(sun.x*turnC-sun.z*turnS,sun.x*turnS+sun.z*turnC);
  float reach=mix(1.5,.75,mist.w);
  way*=reach*inversesqrt(dot(way,way)+.0001);
  float daylight=bright*(1.-night);
  float far=smoothstep(45.,120.,dist);
  // Colours are laid as pigment: the light already found is kept.
  vec3 laid=base;
  float shut=0.,burn=0.;
  float slopes=${number(own.slopes)}>0.?step(roofHash(vec2(5.,2.),seed),${number(own.slopes)})*whole*step(least,19.)*step(rise,31.):0.;
  if(slopes>.5){
    // A hipped roof: each side leans to its own eave, one toward the sun.
    bool across=rim.x<rim.y;
    vec2 out_=across?vec2(at.x<size.x*.5?-1.:1.,0.):vec2(0.,at.y<size.y*.5?-1.:1.);
    float lean=dot(out_,way/reach);
    vec3 tile=${vec(own.slope)}*(.78+.44*roofHash(vec2(1.,7.),seed));
    laid=mix(base,tile,.86);
    float course=abs(fract(brink/.42)-.5)*2.;
    laid*=1.-.22*smoothstep(.55,.95,course)*(1.-smoothstep(.10,.30,px));
    laid*=.88+.24*roofHash(floor(vec2(across?at.y:at.x,brink)/vec2(.9,.42)),seed)*(1.-smoothstep(.2,.7,px))+.12*smoothstep(.2,.7,px);
    laid*=1.+lean*mix(.16,.42,far)*(1.-.75*night);
    // The hips and the ridge, capped in a paler tile; the gutter dark.
    float hip=min(abs(rim.x-rim.y)*.7071,abs(least*.5-brink));
    laid=mix(laid,laid*1.35+.02,(1.-smoothstep(.10,.10+max(px,.14),hip))*min(1.,.4/px));
    laid*=1.-.45*(1.-smoothstep(.18,.18+max(px,.12),brink))*min(1.,.5/px);
    // A chimney or two and a pane let into the slope.
    vec2 cell=vec2(5.2),id=floor(at/cell),off=at-(id+.5)*cell;
    float kind=roofHash(id,seed);
    if(brink>1.4&&kind<.34){
      float show=1.-smoothstep(1.,2.4,px);
      if(kind<.17){
        float body=roofBox(off,vec2(.55,.8),px)*far;
        shut=max(shut,roofBox(off+way*.9,vec2(.6,.85)+abs(way)*.8,px)*far*show*(1.-body));
        laid=mix(laid,vec3(.46,.27,.23),body*show);
      }else{
        float pane=roofBox(off,vec2(.55,.75),px)*show;
        laid=mix(laid,vec3(.16,.24,.38),pane);
        burn=pane*step(.25,kind);
      }
    }
  }else{
    float draw=roofHash(vec2(3.,9.),seed),tone=roofHash(vec2(8.,4.),seed);
    float coarse=(s.g-.5)*.34+(b.r-.5)*.22;
    bool sheet=false;
    if(roofHash(vec2(6.,1.),seed)<${number(own.paint)})laid=mix(base,${vec(own.coat)},.5);
    else if(draw<${f[0]})laid=mix(base*.62,vec3(.115,.105,.145),.6);
    else if(draw<${f[1]}){
      laid=mix(base,vec3(.40,.355,.335),.72)*(.86+.28*tone);
      laid*=1.+(roofHash(floor(at*3.),seed)-.5)*.42*(1.-smoothstep(.12,.4,px));
    }else if(draw<${f[2]}){laid=mix(base,vec3(.53,.52,.55),.66)*(.84+.22*tone);sheet=true;}
    else if(draw<${f[3]}){
      laid=mix(base,vec3(.44,.32,.26),.7)*(.85+.3*tone);
      vec2 slab=at/vec2(1.2,.6),gap=abs(fract(slab)-.5);
      laid*=.9+.2*roofHash(floor(slab),seed);
      laid*=1.-.3*smoothstep(.42,.49,max(gap.x,gap.y))*(1.-smoothstep(.08,.25,px));
    }else{
      laid=mix(vec3(.13,.21,.09),vec3(.27,.26,.10),clamp(.5+2.*coarse,0.,1.));
      laid=mix(laid,vec3(.40,.36,.33),step(brink,1.3));
    }
    if(sheet){
      float lap=abs(fract(at.x/2.1)-.5)*2.;
      laid*=1.-.2*smoothstep(.92,.98,lap)*(1.-smoothstep(.12,.4,px));
    }
    // Tar is black only by day: at night it keeps the sky's navy, so the
    // city from above does not sink into the dark.
    laid=mix(laid,max(laid,base*.9),mist.y);
    // Patches and long stains, wide enough to read from the next tower.
    vec2 patchId=floor(at/vec2(7.3,5.1)+seed*7.);
    laid*=.90+.2*roofHash(patchId,seed+.2);
    laid*=1.+coarse*.7;
    // The parapet: its lit cap, and its shade on the field along the sides
    // the sun comes over.
    if(whole>.5){
      float cap=1.-smoothstep(.42,.42+max(px,.05),brink);
      vec2 sunny=vec2(way.x>0.?size.x-at.x:at.x,way.y>0.?size.y-at.y:at.y);
      vec2 cast_=.45+abs(way)*1.15;
      float under=max(1.-smoothstep(cast_.x-px,cast_.x+px,sunny.x),1.-smoothstep(cast_.y-px,cast_.y+px,sunny.y));
      shut=max(shut,under*(1.-cap)*min(1.,1.6/px));
      laid=mix(laid,mix(base,vec3(.50,.45,.46),.6)*1.12,cap*min(1.,.8/px));
    }
    // The landing circle of a tall tower.
    float disc=9.;
    vec2 mid=at-size*.5;
    bool pad=whole>.5&&rise>95.&&least>25.&&roofHash(vec2(2.,2.),seed)<.4;
    if(pad&&length(mid)<disc+1.5){
      float ring=length(mid);
      vec3 mark=vec3(.74,.62,.30);
      laid=mix(laid,vec3(.17,.19,.25),1.-smoothstep(disc-px,disc+px,ring));
      float line=1.-smoothstep(.28-.5*px,.28+px,abs(ring-disc+1.));
      float letter=max(max(roofBox(mid-vec2(1.9,0.),vec2(.4,3.),px),roofBox(mid+vec2(1.9,0.),vec2(.4,3.),px)),roofBox(mid,vec2(1.9,.4),px));
      laid=mix(laid,mark,max(line,letter)*min(1.,1.2/px));
    }else if(least>7.){
      // Squares of about six metres on a small roof, eleven on a large one
      // and twenty on a hall's.
      float want=least>85.?20.:least>42.?11.:6.4;
      vec2 count=max(vec2(1.),floor((size-2.4)/want)),cell=(size-2.4)/count;
      vec2 q=(at-1.2)/cell,id=clamp(floor(q),vec2(0.),count-1.),off=(q-id-.5)*cell;
      float kind=roofHash(id,seed+.37),more=roofHash(id+31.,seed+.11);
      float show=1.-smoothstep(1.3,3.2,px);
      vec2 e=cell*(vec2(.20)+.17*vec2(more,fract(more*7.3)));
      if(show<=0.){}
      else if(kind<${i[0]}){
        // Plant: a pale box, its fans, and the shade it throws.
        float body=roofBox(off,e,px)*far*show;
        shut=max(shut,roofBox(off+way*.9,e+abs(way)*.9,px)*far*show*(1.-body));
        shut*=1.-body;
        laid=mix(laid,mix(vec3(.50,.51,.57),vec3(.42,.36,.34),step(.6,fract(more*3.7))),body);
        vec2 fan=mod(off+e,vec2(1.9))-.95;
        float blades=(1.-smoothstep(.68-px,.68+px,length(fan)))*step(.35,fract(more*5.1));
        laid=mix(laid,vec3(.16,.16,.22),blades*body*(1.-smoothstep(.5,1.4,px)));
        // Its side away from the sun, a hand wide.
        vec2 lee=vec2(way.x>0.?off.x+e.x:e.x-off.x,way.y>0.?off.y+e.y:e.y-off.y);
        laid*=1.-.4*body*(1.-smoothstep(.35,.35+px,min(lee.x,lee.y)));
      }else if(kind<${i[1]}){
        // A skylight in its frame, lit from below after dark.
        float frame_=roofBox(off,e*.85+.22,px)*show,pane=roofBox(off,e*.85,px)*show;
        vec2 bars=abs(fract(off/1.3)-.5);
        float lead=smoothstep(.43,.48,max(bars.x,bars.y))*(1.-smoothstep(.15,.5,px));
        laid=mix(laid,vec3(.55,.54,.58),frame_);
        laid=mix(laid,mix(vec3(.15,.25,.40),vec3(.42,.60,.74),clamp(.5+.05*(off.x-off.y),0.,1.)),pane*(1.-.7*lead));
        burn=pane*(1.-lead)*step(.35,more);
      }else if(kind<${i[2]}){
        // Solar rows, tipped to the sun.
        float field_=roofBox(off,cell*.42,px)*show;
        float row=fract(off.y/1.55);
        float panel=smoothstep(0.,.05+px,row)*(1.-smoothstep(.66-px,.70+px,row));
        panel=mix(panel,.67,smoothstep(.5,1.2,px));
        vec2 wafer=abs(fract(vec2(off.x/1.05,row*2.9))-.5);
        vec3 blue=vec3(.055,.085,.21)*(1.+.9*smoothstep(.44,.49,max(wafer.x,wafer.y))*(1.-smoothstep(.06,.2,px)));
        blue+=vec3(.16,.20,.30)*(.25+.5*row)*daylight;
        laid=mix(laid,blue,field_*panel);
        laid*=1.-.35*field_*(1.-panel);
      }else if(kind<${i[3]}){
        // A terrace: a bed of green round boards, a parasol or two.
        float bed=roofBox(off,cell*.44,px)*show,deck=roofBox(off,cell*.44-1.1,px)*show;
        float leaf=texture2D(strokeSheet,at*.21).r;
        laid=mix(laid,mix(vec3(.10,.20,.07),vec3(.30,.38,.12),smoothstep(.35,.68,leaf)),bed);
        float board=smoothstep(.40,.48,abs(fract(at.x/.32)-.5))*(1.-smoothstep(.04,.14,px));
        laid=mix(laid,vec3(.47,.30,.20)*(1.-.35*board),deck);
        float shade_=1.-smoothstep(1.05-px,1.05+px,length(off-cell*(vec2(more,fract(more*9.1))-.5)*.35));
        laid=mix(laid,mix(vec3(.78,.30,.22),vec3(.86,.78,.62),step(.5,fract(more*4.3))),shade_*show*far);
      }else if(kind<${i[4]}&&rise>12.&&least<60.){
        // A pool with a pale lip.
        float lip=roofBox(off,cell*.36+.5,px)*show,water=roofBox(off,cell*.36,px)*show;
        laid=mix(laid,vec3(.70,.64,.55),lip);
        float ripple=texture2D(strokeSheet,at*.13+time*.012).g;
        laid=mix(laid,mix(vec3(.03,.34,.46),vec3(.22,.66,.70),ripple),water);
        burn=water*.5;
      }
    }
  }
  vec3 pigment_=lit*clamp((laid+.03)/(base+.03),vec3(.12),vec3(4.));
  // Shade is what the open sky leaves: the sun taken away.
  pigment_*=1.-shut*mix(.06,.52,daylight);
  vec3 lamp_=mix(vec3(1.,.72,.40),lamps[1].rgb,.4);
  // A roof keeps one lamp temperature across neighbouring skylights.
  lamp_=mix(lamp_,vec3(.68,.84,1.),smoothstep(.68,.88,seed));
  pigment_+=lamp_*burn*mist.y*.85*lamps[0].x;
  lit=mix(lit,pigment_,fittings.x);
}`
}
