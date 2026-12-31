import {Vector2,Vector3,Vector4,Color,MathUtils,CustomBlending,AddEquation,OneFactor,DstAlphaFactor,
  SrcAlphaFactor,OneMinusSrcAlphaFactor} from 'three'

import {words} from './words.js'
import {setHorizon} from './hour.js'
import {AMBER,BEACONS} from './night.js'

const {smoothstep,clamp}=MathUtils

// Every printed effect has one gain. A level is a preset of all of them,
// so a slow machine can shed the print before it sheds resolution.
//   screen  dots on half-lit and lamplit surfaces    hatch  lines in shadow
//   ink     contour and crease lines                  plates colour layers out of register
//   ghost   doubled plates on fast motion             group  tone families, warm light, violet shade
//   rim     hot edge of a cast shadow, lit corners    glass  sky mirrored in dark panes
//   rooms   varied lamp colours behind windows        layers stepped haze between skylines
//   glow    screened halo of lamps and signs          flourish  bursts, speed lines, impact panels
//   curve   the hue kept in bright light, navy for pure blue (render/tone.js)
//   windows rooms burning at night  streets  pools of the street lamps
//   uplight landmarks lit from the foot  skyglow  the city's light on the sky (render/night.js)
//   roofs   what lies and stands on the roofs   yards  lots on the open ground
//   blanks  storeys and old windows on bare walls (island/look/)   depth  rooms seen as boxes
//   mirror  the hour's own sky and a lived-in skyline in the glass   wet  the soaked street as a mirror
//   tide    the rivers in the light of the hour (island/water/river.js)
//   clouds  the painted clouds of noon, night and foul weather (render/clouds.js)
//   breath  the city's own mist, damp or dust (render/breath.js)
//   apart   the player set off from what is behind them   signlight  a sign's colour on them (render/apart.js)
//   footing the shade a landing leaves (render/light.js)   cloth  the gloss of cloth, leather and hair (player/layers.js)
//   part    what stands in front of the player thins to dots (render/part.js)
//   cord    the rope as a stroke of paint and its splash (game/fiber.js)   scuff  dust, ink rings, prints (player/scuff.js)
//   tails   lines of light behind far traffic (world/street/light.js)   motif  the rush in the city's own material, chains
//   brush   the scenery in strokes of a wide brush (render/brush.js): photos only
//   crease  ink gathered where surfaces meet (render/survey.js)   lean  a pen that swells and thins
// The tone groups and the layered air are off at every level: they lift
// the shade into a pale violet and veil the far city, and the evening
// loses its dark canyons and its contrast. look.set() can still raise them.
export const levels=[
  {screen:0,hatch:0,ink:.6,plates:.7,ghost:0,group:0,rim:.6,glass:1,rooms:1,layers:0,glow:0,flourish:0,curve:1,windows:1,streets:1,uplight:0,skyglow:1,roofs:1,yards:1,blanks:1,depth:0,crease:0,lean:0,mirror:1,wet:1,tide:1,clouds:1,breath:1,apart:1,signlight:1,footing:1,cloth:1,part:1,cord:1,scuff:1,tails:1,motif:1,brush:0},
  {screen:.8,hatch:.8,ink:1,plates:1,ghost:.7,group:0,rim:1,glass:1,rooms:1,layers:0,glow:.7,flourish:1,curve:1,windows:1,streets:1,uplight:1,skyglow:1,roofs:1,yards:1,blanks:1,depth:1,crease:1,lean:1,mirror:1,wet:1,tide:1,clouds:1,breath:1,apart:1,signlight:1,footing:1,cloth:1,part:1,cord:1,scuff:1,tails:1,motif:1,brush:0},
  {screen:1,hatch:1,ink:1,plates:1,ghost:1,group:0,rim:1,glass:1,rooms:1,layers:0,glow:1,flourish:1,curve:1,windows:1,streets:1,uplight:1,skyglow:1,roofs:1,yards:1,blanks:1,depth:1,crease:1,lean:1,mirror:1,wet:1,tide:1,clouds:1,breath:1,apart:1,signlight:1,footing:1,cloth:1,part:1,cord:1,scuff:1,tails:1,motif:1,brush:0}
]
// Distance between dots as a fraction of the picture height, measured
// through the game's own lens. A wider view or the rush of a dive does
// not rescale the screen, so the dots never pump with the lens.
const pitch=1/96
const LENS=2*Math.tan(44*Math.PI/360)
const kinds={burst:0,lines:1,impact:2,chain:3}
// The multipliers of a chain of moves that are said out loud.
const SAID=new Set([3,5,7,10])
// The cities' own techniques (render/sign.frag), by their CITY_SIGN number.
export const SIGNS=['','ebru','watercolour','cel','noir','woodcut','deco','riso','delft']
// A city's print comes in over this many seconds as it opens.
const ARRIVE=1.2
// How strongly a run at its peak draws the speed lines.
const PEAK=.8

export function look(ctx){
  const {u,camera}=ctx
  const gain={...levels[2]}
  const tone=u.tone={value:new Vector4()}
  const grade=u.grade={value:new Vector4()}
  const press=u.press={value:new Vector4()}
  const extra=u.extra={value:new Vector4()}
  const develop=u.develop={value:new Vector4()}
  // The gains of the lit night and the colour of the city's lamps.
  const lamps=u.lamps={value:[new Vector4(),new Vector4(...AMBER,1)]}
  // The gains of what the city's bare surfaces are dressed in (island/look/
  // roofs.js, yards.js, blanks.js) and of the rooms' depth (uptown/glazing.js).
  const fittings=u.fittings={value:new Vector4()}
  // The gains of the shade in the creases and of the leaning pen.
  const strokes=u.strokes={value:new Vector4()}
  // The gains of what shines: the sky in the glass, the wet street and the
  // rivers.
  const glaze=u.glaze={value:new Vector4()}
  // The player: the gains of standing apart, of the signs' light, of the
  // cloth, and of what parts in front of them.
  const cue=u.cue={value:new Vector4()}
  // What moves: the gains of the rope's paint, of what the feet leave, of the
  // traffic's lines of light, and of the rush in the city's own material.
  const kinetic=u.kinetic={value:new Vector4()}
  const brush=u.brush={value:0}
  // The sky: the gains of the clouds and of the city's own air, then where
  // lightning stands and how bright (world/weather.js).
  const heaven=u.heaven={value:new Vector4()}
  // The city's own air (render/breath.js): colour and thickness, then how
  // fast it thins with height and how far off it begins.
  const breath=u.breath={value:new Vector4()},breathing=u.breathing={value:new Vector2(.02,60)}
  const beacons=u.beacons={value:Array.from({length:BEACONS},()=>new Vector4())}
  // A city's own print: technique gain, paper gain, a slow clock, a paper step.
  const signature=u.signature={value:new Vector4()}
  const paperTint=u.paperTint={value:new Color(1,1,1)}
  // The gain of the layered air, the hour without the shade of a canyon,
  // the thickness of the air (1 as drawn, less for a longer view,
  // ctx.air.view, more in fog, ctx.air.fog, and at dawn, ctx.air.hour) and
  // how far the hour is carried toward a clear day (u.day, world/time.js).
  const mist=u.mist={value:new Vector4(0,0,1,0)}
  const air=ctx.air??={view:1,fog:1}
  // Screen position, age from 0 to 1 and strength of each flourish.
  const burst=u.burst={value:new Vector4(.5,.5,1,0)}
  const dash=u.dash={value:new Vector4(.5,.5,0,0)}
  const panel=u.panel={value:new Vector4(.5,.5,1,0)}
  const chain=u.chain={value:new Vector4(.5,.5,1,0)}
  const marks=[burst,dash,panel,chain].map((uniform,i)=>({uniform,at:new Vector3(),start:-10,life:[.3,.2,.34,.5][i],power:0}))
  let count=0
  const point=new Vector3()
  // The sound words, off in the capture build so its pictures stay the same.
  const say=typeof __CAPTURE__!=='undefined'&&__CAPTURE__?()=>{}:words(camera)
  let dived=false
  let level=2,hold=0,armed=false,holding=false,was='ground',fall=0,sweep=0,auto=true

  // A city's own drawing style (cities/looks.js): each gain scaled, and the
  // tone groups and layered air lifted, over whatever level is chosen.
  const scale={},lift={}
  const g=name=>gain[name]*(scale[name]??1)+(lift[name]??0)
  let calm=false,dotGain=1
  // The city's technique and paper (cities/looks.js), and whether the
  // player keeps them (City style; Classic is the plain print).
  let signGain=0,paperGain=0,cityStyle=true,since=null
  // The city's own air at the horizon (render/hour.js).
  let airTint=[1,1,1]
  const capture=typeof __CAPTURE__!=='undefined'&&__CAPTURE__
  const still=()=>calm||capture||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  let chosen=2,ceiling=2
  function quality(n){
    chosen=clamp(Math.round(n),0,levels.length-1)
    level=Math.min(chosen,ceiling)
    Object.assign(gain,levels[level])
    return level
  }
  // The frame clock shrinks the picture when a machine falls behind.
  // The print goes with it: screens and doubled plates first, then the
  // halos and accents. scale is the side of the picture as a share of
  // its full size. The print returns once the picture has grown back.
  function fit(scale){
    const next=scale<.7?0:scale<.8?Math.min(ceiling,1):scale<.88?1:scale<.96?Math.max(ceiling,1):2
    if(next===ceiling)return
    ceiling=next
    quality(chosen)
  }
  function place(mark){
    point.copy(mark.at).project(camera)
    const behind=point.z>1
    mark.uniform.value.x=behind?.5:point.x*.5+.5
    mark.uniform.value.y=behind?.5:point.y*.5+.5
  }
  // ctx.flourish(kind,position,strength) draws one accent over the picture.
  //   'burst'   a jagged star at a point, 0.3 s: a catch, a pickup, a gate
  //   'lines'   short speed strokes thrown out from a point, clear of the
  //             middle of the view, 0.2 s after the last call: call it
  //             every frame while the rush lasts
  //   'impact'  wedges and a ground ring from a point, 0.34 s. Above 0.6
  //             the picture also holds for a twentieth of a second
  //   'chain'   strokes round the player, one for each step of `number`, the
  //             multiplier a chain of moves has reached, 0.5 s
  // position is a Vector3 in the world and is followed as the view moves,
  // or nothing for the middle of the view. strength runs from 0 to 1.5.
  // A new call of the same kind replaces the one in flight. Nothing is
  // allocated and nothing is drawn while no accent is live.
  function flourish(kind,position,strength=1,number=0){
    const mark=marks[kinds[kind]]
    if(calm||!mark||!(strength>0)||gain.flourish<=0)return
    if(position)mark.at.copy(position)
    else camera.getWorldDirection(mark.at).multiplyScalar(30).add(camera.position)
    mark.start=u.time.value
    mark.power=Math.min(1.5,strength)
    if(kind==='chain')count=clamp(Math.round(number),0,10)
    if(kind==='impact'&&strength>.6){
      hold=strength>1?.05:.034
      armed=true
    }
  }
  // The player's own moments need no call. A swing caught at speed
  // bursts at its anchor, a steep dive draws lines toward where it is
  // heading and a hard landing strikes at the feet. look.auto(false)
  // leaves all three to the caller.
  function watch(dt){
    const a=ctx.action
    if(!auto||!a||!ctx.actor)return
    const p=ctx.actor.root.position
    const speed=a.velocity.length()
    const loud=!calm&&gain.flourish*u.paint.value>0
    if(a.mode==='swing'&&was!=='swing'){
      if(fall>26)flourish('burst',a.anchor||p,smoothstep(fall,26,58)*.75+.35)
      // The sound of the line goes up with a quicker swing than the burst.
      if(loud&&fall>12)say('web',a.anchor||p)
    }
    if(a.mode==='land'&&was!=='land'&&a.impact>19){
      flourish('impact',p,smoothstep(a.impact,19,44)*.9+.3)
      if(loud)say(a.impact>32?'slam':'land',p)
    }
    const aloft=a.mode==='air'||a.mode==='jump'
    const diving=a.dive&&aloft&&a.velocity.y<-24
    if(diving&&!dived&&loud&&speed>40)say('dive',null)
    dived=diving
    const flying=aloft||a.mode==='swing'
    // A dive draws them in full. Any flight or swing at racing pace
    // draws them fainter, and slower than that draws none. A run at its
    // peak draws them at any pace, stronger than pace alone does.
    const pace=diving?smoothstep(speed,34,70):flying?.55*smoothstep(speed,50,76):0
    const rush=Math.max(pace,flying&&speed>12?PEAK*(ctx.actor.pace?.peak??0):0)
    sweep+=(rush-sweep)*(1-Math.exp(-dt*(rush>sweep?5:9)))
    if(sweep>.02){
      const mark=marks[1]
      mark.at.copy(a.velocity).normalize().multiplyScalar(60).add(camera.position)
      mark.start=u.time.value
      mark.power=sweep
    }
    was=a.mode
    fall=a.mode==='swing'?0:Math.max(0,-a.velocity.y)*.6+speed*.4
  }
  // A chain of moves (game/combo.js) has gone up to a new multiplier.
  function climb(mult){
    const p=ctx.actor?.root.position
    if(!p||mult<2||calm||gain.motif*gain.flourish*u.paint.value<=0)return
    flourish('chain',point.copy(p).setY(p.y+1),.7+.05*mult,mult)
    if(SAID.has(mult))say('chain',p,[...SAID].indexOf(mult))
  }
  ctx.tick((t,dt)=>{
    const paint=u.paint.value
    // Draw the frame of the impact first, then hold it. The flourishes
    // wait with the picture. The hold is measured in time, so a slow
    // screen holds fewer frames.
    holding=dt>0&&hold>dt*.6&&!armed
    if(holding){
      hold-=dt
      for(const mark of marks)mark.start+=dt
      return
    }
    if(!armed)hold=0
    armed=false
    if(dt>0)watch(dt)
    tone.value.set(g('screen')*paint*dotGain,g('hatch')*paint*dotGain,LENS*pitch,g('rooms')*paint)
    grade.value.set(g('group')*paint,g('rim')*paint,g('glass')*paint,g('layers')*paint)
    press.value.set(g('ink'),g('plates'),g('ghost'),g('glow'))
    extra.value.set(calm?0:gain.flourish*paint,count,0,0)
    brush.value=g('brush')
    kinetic.value.set(g('cord')*paint,g('scuff'),g('tails')*paint,g('motif')*paint)
    develop.value.set(g('curve')*paint,1-Math.max(u.day?.value??0,u.dusk?.value??0),0,0)
    lamps.value[0].set(g('windows'),g('streets'),g('uplight'),g('skyglow')).multiplyScalar(paint)
    fittings.value.set(g('roofs'),g('yards'),g('blanks'),g('depth')).multiplyScalar(paint)
    glaze.value.set(g('mirror')*paint,!ctx.low&&ctx.quality?.bounces?g('wet')*paint:0,g('tide')*paint,0)
    heaven.value.x=g('clouds')
    heaven.value.y=g('breath')*paint
    cue.value.set(g('apart')*paint,g('signlight')*paint,g('cloth')*paint,g('part'))
    strokes.value.set(g('crease')*paint,g('lean')*paint,0,0)
    // The print arrives with the city, and on the lightest print level
    // only its paper stays. Comic dots scale both, and Off takes both away.
    since??=t
    const arrive=capture?1:smoothstep(t-since,0,ARRIVE)
    const on=cityStyle?dotGain*arrive*paint:0
    signature.value.set(level>0?signGain*on:0,paperGain*on,still()?0:t,capture?0:Math.floor(t/8))
    mist.value.set(g('layers')*paint,u.dusk?.value??0,air.view*air.fog*(air.hour??1),u.day?.value??0)
    if(u.horizon)setHorizon(u.horizon,u.day.value,u.dusk.value,u.weather.value.z,airTint,lamps.value[1],lamps.value[0].w)
    for(const mark of marks){
      const age=(t-mark.start)/mark.life
      const live=age>=0&&age<1
      mark.uniform.value.z=live?age:1
      mark.uniform.value.w=live?mark.power*gain.flourish*paint:0
      // The strokes of a chain go with the runner, the others stay put.
      if(live&&mark===marks[3]&&ctx.actor)mark.at.copy(ctx.actor.root.position).y+=1
      if(live)place(mark)
    }
  })
  // ctx.beam(material) makes a material a shaft of light for the picture:
  // a column, a ray, a gate of light drawn by any part of the game. Its
  // colour is added to what is behind it, and the picture knows where it
  // shines: the colour plates stay in register there, and none of it is
  // dragged into the strokes of a wall going by. The shader writes the
  // light already multiplied by its strength, with that strength, from
  // 0 to 1, as alpha. No line is inked round it: it writes no depth.
  function beam(material){
    return Object.assign(material,{transparent:true,depthWrite:false,blending:CustomBlending,blendEquation:AddEquation,
      blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:DstAlphaFactor,blendDstAlpha:OneFactor})
  }
  // ctx.mark(material) is the same for a sign painted over the picture,
  // a ring to fly through or an arrow: it covers what is behind it by
  // its alpha as paint does, and the picture treats it as it treats a
  // shaft. The shader writes its colour and, as alpha, its cover.
  function sign(material){
    return Object.assign(beam(material),{blendSrc:SrcAlphaFactor,blendDst:OneMinusSrcAlphaFactor})
  }
  quality(ctx.low?1:2)
  ctx.flourish=flourish
  ctx.beam=beam
  ctx.mark=sign
  ctx.look={
    // beacons([[x,z,radius,height],...]) lights a world's landmarks at night.
    beacons(list){beacons.value.forEach((b,i)=>b.set(...(list[i]??[0,0,0,0])))},
    gain,levels,quality,fit,flourish,
    get level(){return level},
    set(name,value){if(name in gain)gain[name]=+value},
    // style({scale:{ink:1.2},lift:{layers:.3}}) draws a city its own way;
    // style() goes back to the plain print.
    // A city's sign ({kind, gain}) and paper ({tint, grain}) are its own
    // technique and sheet (render/sign.frag).
    style({scale:s={},lift:l={},sign,paper,air:tint,breath:own,lamps:hue=AMBER}={}){
      breath.value.set(...(own?.tint??[1,1,1]),own?.thick??0)
      breathing.value.set(own?.fall??.02,own?.from??60)
      for(const k of Object.keys(gain)){scale[k]=s[k]??1;lift[k]=l[k]??0}
      const kind=Math.max(0,SIGNS.indexOf(sign?.kind??''))
      signGain=kind?sign.gain??1:0
      paperGain=kind?paper?.grain??0:0
      paperTint.value.setRGB(...(paper?.tint??[1,1,1]))
      ctx.sign?.(kind)
      airTint=tint??[1,1,1]
      lamps.value[1].set(...hue,1)
      since=null
    },
    // climb(mult): the running chain of moves has reached this multiplier.
    climb,
    // City style (display.js): false draws every city in the plain print.
    cityStyle(on){cityStyle=!!on},
    auto(on){auto=!!on},
    // Motion comfort: no accents, no words, no held drawings (input/comfort.js).
    get comfortable(){return calm},
    calm(on){calm=!!on},
    // Comic dots (input/comfort.js): the share of dots and shadow lines drawn.
    dots(gain){dotGain=clamp(+gain||0,0,1)},
    // A landing holds its drawing for two or three frames.
    held:()=>holding,
    // A reset or a teleport: drop the hold and every accent in flight.
    cut(){
      hold=0
      holding=armed=false
      was='ground'
      fall=sweep=0
      for(const mark of marks)mark.start=-10
    }
  }
  if(typeof __CAPTURE__!=='undefined'&&__CAPTURE__)globalThis.look=ctx.look
  return ctx.look
}
