// The weather over the city. Auto lets it change by itself, a few minutes
// at a time, as each city's sky usually goes; a player can also hold one
// kind, kept in this browser. Nothing here touches the game's physics: a
// wet street is as quick as a dry one, so a run is fair in any weather.
//
// Each kind is a target the weather eases toward:
//   cloud  how overcast the sky is (0 to 1)
//   rain   how hard it rains (0 to 1)
//   fog    how thick the air lies (1 as painted)
//   storm  whether lightning strikes: two strokes a fifth of a second
//          apart, then none for five seconds; one slow glow when calm
// and the city follows: `wet` rises under rain and dries slowly after it.
export const KINDS = {
  clear:{cloud:0, rain:0, fog:1, storm:false},
  overcast:{cloud:.75, rain:0, fog:1.15, storm:false},
  rain:{cloud:.9, rain:.7, fog:1.35, storm:false},
  storm:{cloud:1, rain:1, fog:1.5, storm:true},
  fog:{cloud:.5, rain:0, fog:2.6, storm:false}
}
// The choices a player has, in menu order.
export const WEATHERS = ['auto','clear','overcast','rain','storm','fog']
// How often each kind comes in Auto, by city theme (the rest: default).
export const ODDS = {
  default:{clear:.5, overcast:.2, rain:.18, storm:.06, fog:.06},
  london:{clear:.3, overcast:.3, rain:.26, storm:.04, fog:.1},
  netherlands:{clear:.32, overcast:.28, rain:.26, storm:.06, fog:.08},
  germany:{clear:.4, overcast:.28, rain:.2, storm:.06, fog:.06},
  paris:{clear:.46, overcast:.24, rain:.2, storm:.05, fog:.05},
  tokyo:{clear:.46, overcast:.2, rain:.22, storm:.08, fog:.04},
  hongkong:{clear:.36, overcast:.22, rain:.24, storm:.14, fog:.04},
  istanbul:{clear:.52, overcast:.2, rain:.16, storm:.05, fog:.07},
  dubai:{clear:.86, overcast:.06, rain:.02, storm:.02, fog:.04}
}
// The weather a capture is taken in: `weather` of an address, or clear.
export function heldWeather(search = '') {
  const asked = new URLSearchParams(search).get('weather') ?? ''
  return Object.hasOwn(KINDS,asked) ? asked : 'clear'
}
const KEY = 'swing-weather'
// Seconds a spell of weather lasts in Auto, and how fast it turns.
export const SPELL = [150,330]
const TURN = .05, DRY = .012, SOAK = .08

const store = storage => { try { return storage() } catch { return null } }

// The light of a stroke t seconds after it, and the slow glow in its place.
const stroke = t => t < 0 ? 0 : Math.max(0,1-t*3.2)
const glow = t => .3*Math.max(0,Math.min(1,t/.7,(3.4-t)/2.7))

// Picks a kind by the odds with r in [0, 1).
export function pick(odds,r) {
  let sum = 0
  for (const [kind,p] of Object.entries(odds)) if ((sum += p) > r) return kind
  return 'clear'
}

// random: a generator in [0, 1); a capture build holds Clear and its
// pictures stay the same.
export function createWeather({theme = 'default', storage = () => localStorage, hold, random = Math.random} = {}) {
  const saved = store(storage)?.getItem(KEY)
  let choice = hold ?? (WEATHERS.includes(saved) ? saved : 'auto')
  const odds = ODDS[theme] ?? ODDS.default
  // Auto opens on a fair sky more often than not.
  let kind = choice === 'auto' ? (random() < .6 ? 'clear' : pick(odds,random())) : choice
  let left = SPELL[0]+random()*(SPELL[1]-SPELL[0])
  const now = {...KINDS[kind], storm:0, wet:KINDS[kind].rain > 0 ? .8 : 0, flash:0, bolt:0, bearing:0}
  let strike = 4+random()*10, since = 9
  return {
    get choice() { return choice },
    get kind() { return kind },
    now,
    // Motion comfort: lightning as a slow glow.
    calm:false,
    // Steps the weather by dt seconds. Returns true on the frame lightning
    // strikes, for its thunder.
    step(dt) {
      if (choice === 'auto' && (left -= dt) <= 0) {
        kind = pick(odds,random())
        left = SPELL[0]+random()*(SPELL[1]-SPELL[0])
      }
      const aim = KINDS[kind], k = 1-Math.exp(-TURN*dt)
      now.cloud += (aim.cloud-now.cloud)*k
      now.rain += (aim.rain-now.rain)*k
      now.fog += (aim.fog-now.fog)*k
      now.storm += (+aim.storm-now.storm)*k
      // Rain soaks the city quickly; it dries slowly once the rain stops.
      now.wet = Math.min(1,Math.max(0,now.wet+(now.rain > .05 ? SOAK*now.rain : -DRY)*dt))
      since += dt
      const struck = now.storm > .5 && (strike -= dt) <= 0
      if (struck) {
        strike = 5+random()*14
        since = 0
        now.bearing = random()*2*Math.PI
      }
      now.flash = this.calm ? glow(since) : Math.max(stroke(since),.65*stroke(since-.2))
      now.bolt = this.calm ? 0 : now.flash
      return struck
    },
    next() {
      choice = WEATHERS[(WEATHERS.indexOf(choice)+1)%WEATHERS.length]
      if (choice !== 'auto') kind = choice
      try { store(storage)?.setItem(KEY,choice) } catch { /* This page only. */ }
      return choice
    }
  }
}
