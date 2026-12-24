import { Vector3, MathUtils } from 'three'

const {PI, sin, min, max, exp} = Math
const ramp=(a,b,x)=>MathUtils.smoothstep(x,a,b)
const V=()=>new Vector3()
// How far ahead the lines look for a wall to hold on to, in metres, and how
// far to each side of the view they are thrown: a wall ahead first, then the
// two sides of the street.
const FAR=17, SPREADS=[.36,.8,1.5]
// The time a thrown line takes to its hold, and to fly back when let go.
const THROW=.13, SNAP=.17
const POINTS=36

// The slingshot's two lines (motor action.sling, 0 to 1 as it is drawn): one
// from each hand to a hold ahead, a wall where there is one and otherwise
// the roof in front of the feet. How far it is drawn is read from the lines
// themselves: heavy with paint and hanging while they are slack, thin,
// straight and bright when they are ready to throw. Only drawn: the throw
// is the motor's (game/motion/glide.js), and it holds on to nothing.
export function createSling(nib,marks) {
  const holds=[V(),V()], from=V(), to=V(), point=V(), ahead=V(), aside=V(), still=V()
  const ink=[0,0,0]
  let age=-1, back=0, pull=0

  // Where the line of one side holds. Casts only ask the city's shapes.
  function hold(out,motor,side) {
    const p=motor.position
    from.copy(p).y+=1.2
    const reach=(a,b)=>motor.cast(a,b,.05,false)
    // Thrown upward, over the cars, which would drive off with it.
    for(const spread of SPREADS) {
      point.copy(ahead).addScaledVector(aside,side*spread).setY(.32).normalize()
      to.copy(from).addScaledVector(point,FAR)
      const hit=reach(from,to)
      if(hit<FAR-.1 && hit>2) return out.copy(from).addScaledVector(point,hit)
    }
    // Nothing to hold on to ahead: the edge of the roof, or the ground.
    for(const d of [3.6,2.7,1.8,.9]) {
      from.copy(p).addScaledVector(ahead,d).addScaledVector(aside,side*(.5+.28*d))
      from.y+=1
      to.copy(from).y-=2.2
      const drop=reach(from,to)
      if(drop<2.1) {
        out.copy(from).y-=drop-.02
        return out
      }
    }
    return out.copy(p).addScaledVector(ahead,.6).addScaledVector(aside,side*.5)
  }

  function line(hand,at,t,side,tint) {
    const length=hand.distanceTo(at), out=ramp(0,THROW,age)
    if(length<.2) return
    const share=back ? 1-back*back : out
    const sag=(1-pull)**2*min(1.3,.13*length)*(back ? 0 : 1)
    // Fully drawn, it hums.
    const hum=.012*ramp(.86,1,pull)*sin(t*96)
    const radius=MathUtils.lerp(.021,.0075,pull)
    const bright=.2*pull+.55*ramp(.92,1,pull)
    ink[0]=(.72+bright)*tint[0]; ink[1]=(.84+bright)*tint[1]; ink[2]=(1.02+bright)*tint[2]
    nib.begin()
    for(let i=0;i<=POINTS;i++) {
      const q=i/POINTS, belly=sin(PI*q)
      point.copy(hand).lerp(at,q*share)
      point.y-=sag*belly
      point.addScaledVector(aside,side*(hum*belly+.05*(1-pull)*sin(9*q+t*5)*belly)+(back ? .5*back*sin(7*q-9*back)*belly : 0))
      nib.point(point,radius*(.8+.2*sin(q*23+side)),ink,back ? 1-back : 1,.62,.46,9*q*length+side)
    }
    nib.end()
  }

  function reset(){ age=-1; back=pull=0 }

  function step(t,dt,motor,player,camera,tint) {
    const drawn=motor.action.sling||0
    if(drawn>0) {
      if(age<0 || back) {
        age=back=0
        camera.getWorldDirection(ahead).setY(0)
        if(ahead.lengthSq()<1e-6) ahead.set(0,0,-1)
        ahead.normalize()
        aside.set(-ahead.z,0,ahead.x)
        for(let i=0;i<2;i++) hold(holds[i],motor,i ? -1 : 1)
      }
      const was=age
      age+=dt
      pull+=(drawn-pull)*(1-exp(-18*dt))
      if(was<THROW && age>=THROW) for(const at of holds) {
        marks.splash(at,from.copy(motor.position).sub(at),tint)
        marks.flick(at,motor.position,still,'catch')
      }
    } else if(age>=0) {
      // Let go: the lines leave their holds and fly back past the hands.
      back=max(back,.001)+dt/SNAP
      if(back>=1) return reset()
    } else return
    for(let i=0;i<2;i++) {
      // The nearer hand takes the line of its own side.
      const near=player.wrists[0], far=player.wrists[1]
      const right=near.dot(aside)>far.dot(aside)
      line(right===(i===0) ? near : far,holds[i],t,i ? -1 : 1,tint)
    }
  }
  return {step,reset}
}
