import * as T from 'three'
import {rng} from './atelier.js'
import {surfaceOffset} from '../render/offset.js'

// What the feet leave on the city for a moment: dust thrown up by a landing
// or a jump, a ring of ink run out over the ground, and the prints of a run
// along a wall. All of them are one batch of flat quads in the world, drawn
// once a frame; each is written when it is made and moves, grows and dries
// by its age alone, in the shader. It only watches the motor's action.
const CAPACITY=72
const PUFF=0,RING=1,PRINT=2
// The body stands this far off a wall it runs along (render/touch.js).
const STAND=.35
// Seconds between two prints on a wall, and the pace that leaves them.
const STRIDE=.12,PACE=4

const vertexShader=/* glsl */`
uniform float time;
attribute vec4 place;   // where, and how large
attribute vec4 facing;  // the surface's normal, and the kind
attribute vec4 course;  // the way it goes, and a seed
attribute vec2 span;    // when it was made, and how long it lasts
varying vec2 at;
varying vec3 state;     // age 0 to 1, kind, seed
void main(){
  float age=(time-span.x)/span.y;
  if(age<0.||age>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
  at=position.xy;
  state=vec3(age,facing.w,course.w);
  float out3=1.-(1.-age)*(1.-age)*(1.-age);
  vec3 p=place.xyz;
  if(facing.w<.5){
    // Thrown, then held up by the air.
    p+=course.xyz*out3+facing.xyz*(.04+.16*out3);
    vec4 eye=viewMatrix*vec4(p,1.);
    eye.xy+=position.xy*place.w*(.35+.75*out3);
    gl_Position=projectionMatrix*eye;
    return;
  }
  vec3 along=normalize(course.xyz),aside=cross(facing.xyz,along);
  float grow=facing.w<1.5?.25+.75*out3:1.;
  vec2 size=facing.w<1.5?vec2(1.):vec2(.42,1.);
  // The drawn front of a wall stands a little proud of the one that is met.
  float lift=facing.w<1.5?.025:.06;
  p+=facing.xyz*lift+(aside*position.x*size.x+along*position.y*size.y)*place.w*grow;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`
const fragmentShader=/* glsl */`
uniform float night,dusk,paint;
varying vec2 at;
varying vec3 state;
float grit(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
void main(){
  float age=state.x,seed=state.z*6.2832,r=length(at),turn=atan(at.y,at.x);
  vec3 color;
  float cover;
  if(state.y<.5){
    // A puff is a few round lobes with a lit crown and a shaded foot, and
    // it goes the way everything here does: into dots.
    float edge=.72+.13*sin(turn*3.+seed)+.09*sin(turn*5.-seed*2.);
    if(r>edge)discard;
    vec2 cell=fract(at*7.5+seed)-.5;
    float thin=smoothstep(.15,1.,age);
    if(length(cell)>mix(.74,.04,thin))discard;
    float crown=smoothstep(-.28,.2,at.y+.35*at.x+.12*sin(turn*4.+seed));
    vec3 low=mix(vec3(.4,.33,.46),vec3(.14,.13,.31),night),high=mix(vec3(.8,.69,.62),vec3(.36,.39,.66),night);
    high=mix(high,vec3(.88,.58,.48),dusk*(1.-night));
    color=mix(low,high,crown);
    cover=.72*(1.-smoothstep(.75,1.,age));
  }else if(state.y<1.5){
    // The ring of ink: a loaded brush that runs dry on the way round, with
    // a pale line inside it so that it is read on dark ground too.
    float wave=.86+.03*sin(turn*7.+seed)+.02*sin(turn*13.-seed);
    float width=.11*(1.-age)+.012;
    float body=1.-smoothstep(width*.75,width,abs(r-wave));
    float light=1.-smoothstep(.02,.04,abs(r-wave+width+.045));
    float dry=step(.3+.6*age,.5+.5*sin(turn*2.+seed*3.)*.6+.4*grit(vec2(floor(turn*22.),floor(state.z*97.))));
    float open=1.-smoothstep(.55,1.,age);
    color=mix(vec3(.05,.035,.13),mix(vec3(1.25,1.12,.92),vec3(.62,.84,1.15),night),step(body,light*.99));
    cover=max(body,.7*light)*dry*open*.8;
  }else{
    // The sole of a shoe, the ball and the heel: ink, with the pale paint of
    // its tread, so that it is read on a dark wall and on a light one.
    vec2 ball=(at-vec2(0.,.34))/vec2(.78,.5),heel=(at+vec2(0.,.62))/vec2(.6,.3);
    float sole=max(1.-smoothstep(.8,1.,length(ball)),1.-smoothstep(.8,1.,length(heel)));
    float tread=step(.5,fract(at.y*4.+.2*sin(at.x*6.)));
    color=mix(vec3(.05,.035,.13),mix(vec3(.86,.8,.76),vec3(.42,.52,.86),night),tread);
    cover=.55*sole*(1.-smoothstep(.3,1.,age));
  }
  if(cover*paint<.02)discard;
  gl_FragColor=vec4(color,cover*paint);
}
`

export function createScuffs(ctx){
  const {u,scene}=ctx
  const quad=new T.PlaneGeometry(2,2),geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(quad.index)
  geometry.setAttribute('position',quad.attributes.position)
  const attribute=(name,n)=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(CAPACITY*n),n).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name,a)
    return a
  }
  const place=attribute('place',4),facing=attribute('facing',4),course=attribute('course',4),span=attribute('span',2)
  const all=[place,facing,course,span]
  geometry.instanceCount=CAPACITY
  const material=new T.ShaderMaterial({name:'Scuffs',vertexShader,fragmentShader,side:T.DoubleSide,
    ...surfaceOffset(ctx),
    uniforms:{time:u.time,night:u.night,dusk:u.dusk??{value:0},paint:{value:1}}})
  const mesh=new T.Mesh(geometry,ctx.mark?ctx.mark(material):material)
  mesh.name='Dust, ink rings and prints'
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.renderOrder=11
  scene.add(mesh)

  const up=new T.Vector3(0,1,0),at=new T.Vector3(),along=new T.Vector3(),side=new T.Vector3(),normal=new T.Vector3()
  let next=0,until=-1,was='ground',step=0,foot=0,rand=rng(5147)

  function put(kind,p,n,d,size,t,life){
    place.setXYZW(next,p.x,p.y,p.z,size)
    facing.setXYZW(next,n.x,n.y,n.z,kind)
    course.setXYZW(next,d.x,d.y,d.z,rand())
    span.setXY(next,t,life)
    for(const a of all)a.needsUpdate=true
    next=(next+1)%CAPACITY
    until=Math.max(until,t+life)
  }
  // `count` puffs thrown out over the surface from a point, and pushed on a
  // little by the way the body was going.
  function dust(p,n,count,force,push,t){
    side.set(0,0,1)
    if(Math.abs(n.z)>.8)side.set(1,0,0)
    side.cross(n).normalize()
    for(let i=0;i<count;i++){
      const a=(i+.7*rand())/count*Math.PI*2
      along.copy(side).applyAxisAngle(n,a).multiplyScalar(force*(.45+.6*rand())).addScaledVector(push,.022)
      along.addScaledVector(n,-along.dot(n))
      put(PUFF,p,n,along,.08+.13*force*(.4+.6*rand()),t,.38+.3*rand())
    }
  }
  function ring(p,n,size,t){
    along.set(0,0,1)
    if(Math.abs(n.z)>.8)along.set(0,1,0)
    along.addScaledVector(n,-along.dot(n)).normalize()
    put(RING,p,n,along,size,t,.3+.12*size)
  }

  function reset(){
    for(const a of all)a.array.fill(0)
    for(const a of all)a.needsUpdate=true
    next=step=foot=0
    until=-1
    was='ground'
    rand=rng(5147)
    mesh.visible=false
  }

  function update(t,dt,motor,actor){
    const a=motor.action,{mode}=a,v=motor.velocity,gain=u.kinetic?.value.y??1
    material.uniforms.paint.value=(u.paint?.value??1)*gain
    if(dt>0&&gain>0){
      // Wet ground gives no dust.
      const dry=1-.8*(u.weather?.value.x??0)
      if(mode==='land'&&was!=='land'&&a.impact>5){
        const force=T.MathUtils.smoothstep(a.impact,5,34)
        ring(motor.position,up,.55+1.15*force,t)
        dust(motor.position,up,Math.round((4+7*force)*dry),.45+.95*force,v,t)
      }
      if(mode==='jump'&&was!=='jump'){
        if(was==='wall')dust(at.copy(motor.position).addScaledVector(normal,-STAND),normal,Math.round(3*dry),.4,v,t)
        else if(was==='ground'||was==='land'){
          ring(motor.position,up,.5,t)
          dust(motor.position,up,Math.round(4*dry),.5,v,t)
        }
      }
      if(mode==='wall'&&a.wall){
        normal.copy(a.wall)
        step-=dt
        if(step<=0&&v.length()>PACE&&actor.feet?.[0]){
          step=STRIDE
          foot=1-foot
          // The foot, laid on the wall.
          at.copy(actor.feet[foot])
          at.addScaledVector(normal,-at.dot(normal)+motor.position.dot(normal)-STAND)
          along.copy(v).addScaledVector(normal,-v.dot(normal)).normalize()
          put(PRINT,at,normal,along,.2,t,1.5)
          dust(at,normal,Math.round(2*dry),.22,v,t)
        }
      }else step=0
    }
    was=mode
    mesh.visible=t<until&&gain>0
  }
  return {update,reset}
}
