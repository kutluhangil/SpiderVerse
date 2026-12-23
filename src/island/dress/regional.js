// Each world city's own street dress over the island's: its lamp post,
// its signal and whether its kerbs keep fire hydrants. Only the shapes
// change. A lamp's light stays where the city lamp's is (island/look/
// lights.js reads the pool under it), so its head hangs at the same
// reach and height, and light and shadow are drawn by the same code
// everywhere. Generic shapes, no maker's mark. Worker-safe.
import {Batch} from '../../world/batch.js'
import {cityProfile} from '../theme.js'
import {ARM} from '../road/posts.js'

// The lens: out over +x at the city lamp's reach, at its height.
export const HEAD = {x:ARM,y:8.46}

// lamp: the post's form (LAMPS); signal: the signal's (world/street/
// lamps.js: lie on its side, a framed backboard, the walker's light on a
// post of its own); hydrant: false lays a flush cover in its place, as
// cities outside the United States keep theirs under the pavement.
export const REGIONS = {
  manhattan:{},
  chicago:{},
  paris:{lamp:'lyre',signal:{apart:true},hydrant:false},
  london:{lamp:'victorian',signal:{frame:true},hydrant:false},
  germany:{lamp:'gas',signal:{apart:true},hydrant:false},
  netherlands:{lamp:'canal',signal:{apart:true},hydrant:false},
  istanbul:{lamp:'classic',hydrant:false},
  tokyo:{lamp:'slim',signal:{lie:true},hydrant:false},
  dubai:{lamp:'palm',hydrant:false},
  hongkong:{lamp:'sodium',signal:{frame:true},hydrant:false}
}

export const region = () => REGIONS[cityProfile().theme] ?? {}

const ink = (color,kind = 'paint',extra = {}) => ({color,kind,...extra})
const light = (color = 0xfff1d6,glow = 1.65) => ink(color,'light',{glow})

// A post from the ground to `top`: a plinth, the shaft and a collar.
function post(b,top,{color,radius = .11,plinth = .34,base = 1.1,taper = .7}) {
  const iron = ink(color,'iron')
  b.rod([0,0,0],[0,base,0],radius*plinth/.11*.5+radius,iron,8,radius*1.3)
  b.rod([0,base,0],[0,top,0],radius,iron,8,radius*taper)
  b.rod([0,top-.05,0],[0,top+.08,0],radius*1.2,iron,8,radius*.9)
}
// An arm from the post's top out to the head, curving up then level.
function arm(b,from,color,{rise = .5,radius = .05} = {}) {
  const iron = ink(color,'iron'), x = HEAD.x, y = HEAD.y+.36
  const pts = [[0,from,0],[x*.18,from+rise*.7,0],[x*.45,y,0],[x,y,0]]
  for (let i = 1; i < pts.length; i++) b.rod(pts[i-1],pts[i],radius,iron,6,radius,false)
}
// A four-sided lantern hanging at the head, wider at the top.
function lantern(b,color,{w = .44,h = .62,glass = 0xffe7b8} = {}) {
  const iron = ink(color,'iron'), {x,y} = HEAD
  b.rod([x,y+.36,0],[x,y+h+.02,0],.025,iron,4,.025,false)
  b.rod([x,y+h,0],[x,y+h+.16,0],w*.62,iron,8,.04)
  b.rod([x,y,0],[x,y+h,0],w*.42,ink(glass,'glass',{glow:1.1}),4,w*.6,false)
  b.rod([x,y-.06,0],[x,y,0],w*.3,iron,4,w*.42)
  b.quad([x-.12,y-.065,.12],[x+.12,y-.065,.12],[x+.12,y-.065,-.12],[x-.12,y-.065,-.12],light())
}

export const LAMPS = {
  // Paris: a fluted cast-iron post, a scrolled arm and a lyre of two
  // curls under it, the lantern hung from its end.
  lyre(b) {
    const c = 0x1f2a26
    post(b,7.6,{color:c,radius:.12,base:1.4})
    arm(b,7.6,c,{rise:.4})
    for (const s of [-1,1]) {
      const pts = [[.3,7.3,s*.02],[.9,7.9,s*.18],[1.6,8.1,s*.2],[2.1,8.55,s*.12],[2.5,8.82,0]]
      for (let i = 1; i < pts.length; i++) b.rod(pts[i-1],pts[i],.025,ink(c,'iron'),4,.025,false)
    }
    lantern(b,c)
  },
  // London: a stout ringed column, a crossbar under the arm, a lantern.
  victorian(b) {
    const c = 0x203126
    post(b,7.8,{color:c,radius:.14,base:1.6,taper:.6})
    for (const y of [1.7,2.3,5.9]) b.rod([0,y,0],[0,y+.08,0],.18,ink(c,'iron'),8,.18)
    b.rod([-.45,7.2,0],[.45,7.2,0],.035,ink(c,'iron'),6,.035)
    arm(b,7.8,c,{rise:.3,radius:.06})
    lantern(b,c,{w:.5,h:.7})
  },
  // Germany: a slender green post, a short swan neck, a tall lantern
  // shaped as the old gas lamps were.
  gas(b) {
    const c = 0x2c4a3c
    post(b,7.4,{color:c,radius:.09,base:.9})
    arm(b,7.4,c,{rise:.8,radius:.04})
    lantern(b,c,{w:.38,h:.84,glass:0xfff0c8})
  },
  // The Netherlands: a black canal post with a crowned lantern.
  canal(b) {
    const c = 0x15181c
    post(b,7.7,{color:c,radius:.1,base:1.2})
    arm(b,7.7,c,{rise:.5,radius:.045})
    lantern(b,c,{w:.42,h:.6})
    const {x,y} = HEAD
    for (let k = 0; k < 4; k++) {
      const a = k*Math.PI/2
      b.rod([x,y+.78,0],[x+.12*Math.cos(a),y+.92,.12*Math.sin(a)],.02,ink(0xb89a4a,'paint'),4,.02,false)
    }
  },
  // Istanbul: a dark classic post, a single curved arm, a round lantern.
  classic(b) {
    const c = 0x23252b
    post(b,7.8,{color:c,radius:.11,base:1.3})
    arm(b,7.8,c,{rise:.6})
    const {x,y} = HEAD
    b.rod([x,y+.36,0],[x,y+.5,0],.03,ink(c,'iron'),4,.03,false)
    b.sphere(x,y+.22,0,.26,.3,.26,ink(0xffe2b0,'glass',{glow:1.1}),10,6)
    b.rod([x,y+.48,0],[x,y+.6,0],.2,ink(0xb08a40,'paint'),8,.03)
    b.quad([x-.12,y-.07,.12],[x+.12,y-.07,.12],[x+.12,y-.07,-.12],[x-.12,y-.07,-.12],light())
  },
  // Tokyo: a thin grey pole and a straight arm with a flat lamp.
  slim(b) {
    const c = 0x8a9096, {x,y} = HEAD
    b.rod([0,0,0],[0,y+.4,0],.075,ink(c,'iron'),6,.06)
    b.rod([0,y+.38,0],[x+.2,y+.38,0],.035,ink(c,'iron'),4,.035,false)
    b.box(x,y+.3,0,.7,.08,.28,ink(0xc8ccd0,'zinc'))
    b.quad([x-.3,y+.255,.12],[x+.3,y+.255,.12],[x+.3,y+.255,-.12],[x-.3,y+.255,-.12],light(0xf4f8ff))
  },
  // Dubai: a tall pale column, fronds of a palm at its crown and a long
  // blade of an arm to a gold-trimmed head.
  palm(b) {
    const c = 0xd8cdb6, {x,y} = HEAD
    post(b,y+1.3,{color:c,radius:.13,base:1.5,taper:.55})
    for (let k = 0; k < 6; k++) {
      const a = k*Math.PI/3
      b.beam([0,y+1.35,0],[.9*Math.cos(a),y+.95,.9*Math.sin(a)],.12,.02,ink(0xb89448,'paint'))
    }
    b.beam([0,y+.6,0],[x,y+.4,0],.12,.06,ink(c,'zinc'))
    b.box(x,y+.32,0,.8,.14,.34,ink(0xb89448,'paint'))
    b.quad([x-.34,y+.245,.14],[x+.34,y+.245,.14],[x+.34,y+.245,-.14],[x-.34,y+.245,-.14],light())
  },
  // Hong Kong: a grey pole with a long straight arm and an oval sodium head.
  sodium(b) {
    const c = 0x6f767c, {x,y} = HEAD
    b.rod([0,0,0],[0,y+.5,0],.1,ink(c,'iron'),6,.07)
    b.rod([0,y+.48,0],[x-.2,y+.42,0],.045,ink(c,'iron'),4,.045,false)
    b.sphere(x,y+.36,0,.42,.13,.2,ink(0x9aa0a4,'zinc'),10,5)
    b.quad([x-.3,y+.24,.12],[x+.3,y+.24,.12],[x+.3,y+.24,-.12],[x-.3,y+.24,-.12],light(0xffc070))
  }
}

export function regionalLamp(kind) {
  const b = new Batch()
  LAMPS[kind](b)
  return b.geometry()
}

// A hydrant's flush cover: a cast iron disc and its rim in the pavement.
export function hydrantCover() {
  const b = new Batch()
  b.rod([0,0,0],[0,.025,0],.24,ink(0x3c3a3a,'iron'),12,.23)
  b.rod([0,.025,0],[0,.03,0],.16,ink(0x5a5652,'iron'),12,.16)
  return b.geometry()
}
