// One street bed per city, made here from noise and oscillators (foley/):
// the shared traffic and building hum, coloured by what that city's street
// sounds like. Nothing is recorded or taken from elsewhere. Each bed is a
// seamless 22 s loop; npm run sound writes it as mono MP3 at 64 kbps.
import { CITY_LIST } from '../../src/cities/registry.js'
import { BED } from '../../src/sound/streets.js'
import { air, buffer, drift, frames, high, join, low, master, mix, range, rate, seed, seconds, shape,
  sin, strike, swell, tau, vary, write } from './foley/dsp.mjs'
import { city, hvac, wind } from './foley/streets.mjs'
import { horn } from './foley/signals.mjs'

const tail = 1.5

// A crowd a little way off: many voices blur into a band of murmur.
function crowd(dst, level) {
  const rise = drift(.37), chatter = drift(3.1)
  const body = buffer(seconds(dst))
  air(body, .5, 240, 1.7)
  air(body, .42, 460, 2.1)
  air(body, .28, 820, 2.4)
  air(body, .12, 1650, 2.2)
  shape(body, t => .8+.2*rise(t)+.12*chatter(t))
  low(body, 2400)
  mix(dst, body, level)
}

// Gulls: a short rising cry then a falling one, now and then, far off.
function gulls(dst, level) {
  for (let t = range(.5, 2); t < seconds(dst)-1.2; t += range(2.4, 5.8)) {
    const calls = 1+Math.floor(range(0, 3)), pitch = range(.85, 1.2)
    for (let k = 0; k < calls; k++) {
      const at = t+k*range(.22, .34), length = range(.18, .3)
      const cry = buffer(length+.05)
      let phase = 0
      write(cry, s => {
        const x = s/length, hz = pitch*(1250+700*Math.sin(Math.PI*Math.min(1, x))-500*x)
        phase += hz/rate
        return (sin(phase)+.35*sin(2*phase)+.12*sin(3*phase))*swell(s, 0, length, .02, .08)
      })
      air(cry, .05, 2400, 1.5, s => swell(s, 0, length, .02, .08))
      mix(dst, cry, level*vary(.3), at)
    }
  }
}

// A slow engine across the water: low throb that comes and goes.
function engine(dst, level, hz = 46) {
  const away = drift(.11)
  const body = buffer(seconds(dst))
  let phase = 0
  write(body, t => {
    phase += hz/rate
    const beat = .6+.4*sin(phase/4)
    return (.5*sin(phase)+.3*sin(2*phase+.4)+.12*sin(3*phase))*beat
  })
  air(body, .2, hz*2.2, 3)
  low(body, 320)
  shape(body, t => .65+.35*away(t))
  mix(dst, body, level)
}

// A walk signal of our own: two plain tones, ticking unevenly, nothing like
// any real crossing's tune.
function signal(dst, level) {
  for (let t = range(.3, 1); t < seconds(dst)-.2; t += range(4.5, 7)) {
    const ticks = 4+Math.floor(range(0, 5))
    for (let k = 0; k < ticks; k++) {
      const at = t+k*.38+range(-.02, .02), hz = k%3 === 2 ? 1180 : 940
      const tick = buffer(.09)
      write(tick, s => sin(hz*s)*Math.exp(-s*38))
      mix(dst, tick, level, at)
    }
  }
}

// A train on a viaduct a block away: a long rumble with wheel beats.
function train(dst, level) {
  for (let t = range(1, 4); t < seconds(dst)-6; t += range(9, 14)) {
    const length = range(5, 7.5), run = buffer(length)
    air(run, .5, 70, 1.6)
    air(run, .35, 150, 2.2)
    air(run, .2, 420, 2.8)
    low(run, 900)
    shape(run, s => swell(s, 0, length, 1.8, 2.2)*(.8+.2*Math.abs(Math.sin(tau*s*2.6))))
    mix(dst, run, level, t)
  }
}

// Cups and plates on a café terrace.
function cafe(dst, level) {
  const china = [[1830, .8, .06], [3120, .5, .04], [4630, .35, .025], [6120, .2, .018]]
  for (let t = range(.1, .6); t < seconds(dst)-.3; t += range(.35, 2.1)) {
    strike(dst, t, level*range(.25, .7), china, range(.82, 1.22), range(.6, 1), .01)
    if (random01() < .3) strike(dst, t+range(.05, .14), level*range(.15, .4), china, range(.9, 1.3), .7, .01)
  }
}
const random01 = () => range(0, 1)

// A scooter passing, its buzz rising then falling as it goes by.
function scooters(dst, level) {
  for (let t = range(.5, 3); t < seconds(dst)-4; t += range(5, 9)) {
    const length = range(2.6, 3.6), pass = buffer(length), base = range(85, 110)
    let phase = 0
    write(pass, s => {
      const by = s/length-.5, hz = base*(1+.06*Math.tanh(-by*6))
      phase += hz/rate
      return ((phase%1)*2-1)*.6+.3*sin(2*phase)
    })
    low(pass, 1600)
    high(pass, 70)
    shape(pass, s => swell(s, 0, length, length*.45, length*.45))
    mix(dst, pass, level, t)
  }
}

// Bicycle bells: one or two light dings, now and then.
function bells(dst, level) {
  const bell = [[3150, 1, .38], [4410, .45, .22], [6900, .2, .12]]
  for (let t = range(.4, 2); t < seconds(dst)-1; t += range(2.2, 5.5)) {
    const pitch = range(.9, 1.1)
    strike(dst, t, level, bell, pitch, 1, .004)
    if (random01() < .5) strike(dst, t+range(.14, .2), level*.8, bell, pitch, 1, .004)
  }
}

// Water against a canal wall.
function lapping(dst, level) {
  const slosh = buffer(seconds(dst)), wave = drift(.9)
  air(slosh, .5, 180, 1.2)
  air(slosh, .3, 520, 1.6)
  air(slosh, .12, 1400, 1.8)
  shape(slosh, t => Math.max(0, .35+.65*Math.sin(tau*t*.55+2.2*wave(t)))**2)
  low(slosh, 2200)
  mix(dst, slosh, level)
}

// A horn now and then, far down the avenue.
function horns(dst, level) {
  for (let t = range(1, 4); t < seconds(dst)-1; t += range(5, 10)) {
    const take = buffer(.8)
    horn(take, random01() < .5)
    low(take, 1800)
    mix(dst, take, level, t)
  }
}

// The street of each city: the shared base, east or west in its colour, and
// what is heard there. Levels are relative; master() sets the loudness.
export const STREETS = {
  manhattan: {east:false, extra:[[horns, .16], [crowd, .25]]},
  sunset: {east:false, extra:[[crowd, .18], [d => wind(d), .2]]},
  istanbul: {east:true, extra:[[gulls, .1], [engine, .5], [crowd, .45]]},
  tokyo: {east:true, extra:[[signal, .12], [train, .4], [crowd, .3]]},
  paris: {east:false, extra:[[cafe, .5], [scooters, .14], [crowd, .3]]},
  rotterdam: {east:false, extra:[[(d, l) => engine(d, l, 38), .4], [gulls, .06], [d => wind(d), .2]]},
  amsterdam: {east:false, extra:[[bells, .14], [lapping, .3], [crowd, .25]]},
  frankfurt: {east:false, extra:[[train, .25], [crowd, .22]]},
  berlin: {east:false, extra:[[train, .35], [bells, .06], [crowd, .2]]},
  chicago: {east:false, extra:[[train, .4], [d => wind(d), .3], [horns, .08]]},
  hongkong: {east:true, extra:[[crowd, .5], [signal, .07], [engine, .25]]},
  dubai: {east:true, extra:[[d => hvac(d), .55], [d => wind(d), .4]], base:.45},
  london: {east:false, extra:[[(d, l) => engine(d, l, 31), .3], [crowd, .32], [horns, .05]]},
}

export function street(name) {
  const recipe = STREETS[name]
  if (!recipe) throw new Error('No street bed for '+name)
  seed('street-'+name)
  const bed = buffer(BED+tail)
  for (const [fn, level] of [[d => city(d, recipe.east), recipe.base ?? 1], ...recipe.extra]) {
    const part = buffer(BED+tail)
    fn(part, 1)
    mix(bed, part, level)
  }
  high(bed, 30)
  return master(join(bed, frames(BED)))
}

export const cities = () => CITY_LIST.map(c => c.name)
