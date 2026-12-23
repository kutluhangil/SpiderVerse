// The hour of the day. The city was painted at one hour, the golden hour
// of an evening; the clock carries it round the day from there: sunrise,
// a bright morning, noon high overhead, the long afternoon, the golden
// hour as painted, dusk and the night. A player can let it run (Cycle, a
// day in 24 minutes) or hold one hour, kept in this browser.
//
// At each hour the clock gives:
//   sun    the sun's height above the horizon (degrees); its bearing turns
//          fifteen degrees an hour from the painted evening's
//   day    how far the sky, the air and the sunlight are carried from the
//          painted evening toward a clear day (0 to 1)
//   dusk   how far toward the night (0 to 1), as the old Sky switch was
//   mist   how thick the air lies (1 as painted); dawn leaves a mist
const GOLDEN = 18.5
export const HOURS = [
  {at:4.5, sun:-18, day:0, dusk:1, mist:1.2},
  {at:6.25, sun:2, day:.15, dusk:.35, mist:1.7},
  {at:9, sun:26, day:.85, dusk:0, mist:1.15},
  {at:13, sun:60, day:1, dusk:0, mist:.9},
  {at:16, sun:34, day:.8, dusk:0, mist:.95},
  {at:GOLDEN, sun:null, day:0, dusk:0, mist:1},
  {at:19.6, sun:-4, day:0, dusk:.62, mist:1},
  {at:21.5, sun:-22, day:0, dusk:1, mist:1.05}
]
// The hours a player can hold, in the order the menu offers them.
export const TIMES = {cycle:null, sunrise:6.25, morning:9, noon:13, afternoon:16, golden:GOLDEN, dusk:19.6, night:22.5}
const ORDER = Object.keys(TIMES), KEY = 'swing-time'
// Real seconds for one hour of the clock when it runs.
export const HOUR_SECONDS = 60

const ease = x => x*x*(3-2*x)
const wrap = h => ((h%24)+24)%24

// The clock's values at hour h; painted: the sun's own height (degrees)
// at the golden hour, so that hour is the city exactly as painted.
export function hourAt(h,painted = 13) {
  h = wrap(h)
  const n = HOURS.length
  let i = n-1
  for (let k = 0; k < n; k++) if (HOURS[k].at <= h) i = k
  const a = HOURS[i], b = HOURS[(i+1)%n]
  const span = wrap(b.at-a.at) || 24
  const f = ease(wrap(h-a.at)/span)
  const sunOf = k => k.sun ?? painted
  const mix = (x,y) => x+(y-x)*f
  return {hour:h,sun:mix(sunOf(a),sunOf(b)),day:mix(a.day,b.day),dusk:mix(a.dusk,b.dusk),mist:mix(a.mist,b.mist),
    // Degrees the sun's bearing has turned from the painted evening's.
    turn:(h-GOLDEN)*15}
}

const store = storage => { try { return storage() } catch { return null } }

// The hour a held build shows: the golden hour, or another the address
// names (?time=noon), to compare a city's look across the day (looks.mjs).
export function heldTime(search = '') {
  const asked = new URLSearchParams(search).get('time')
  return asked !== 'cycle' && Object.hasOwn(TIMES, asked ?? '') ? asked : 'golden'
}

// The clock: `hold` the name of a held hour, or 'cycle'. A capture build
// holds the golden hour, so its pictures stay the same.
export function createClock({storage = () => localStorage, hold, start = GOLDEN} = {}) {
  const saved = store(storage)?.getItem(KEY)
  let name = hold ?? (saved in TIMES ? saved : 'cycle')
  let hour = TIMES[name] ?? start
  return {
    get name() { return name },
    get hour() { return hour },
    // Seconds of play move a running clock on.
    advance(seconds) {
      if (name === 'cycle') hour = wrap(hour+seconds/HOUR_SECONDS)
      return hour
    },
    // The next choice: Cycle carries on from the hour it was held at.
    next() {
      name = ORDER[(ORDER.indexOf(name)+1)%ORDER.length]
      if (TIMES[name] != null) hour = TIMES[name]
      try { store(storage)?.setItem(KEY,name) } catch { /* This page only. */ }
      return name
    }
  }
}
