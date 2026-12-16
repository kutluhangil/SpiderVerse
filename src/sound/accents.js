// Each city's own voice, now and then, over the street bed the cities
// share: a ferry's horn and gulls over Istanbul, a crossing's chime in
// Tokyo, a tower bell in London, a street accordion in Paris. Made here, in
// Web Audio, from oscillators and noise: no recordings, nothing to load.

// Gaps between accents, in seconds.
const GAP = [18,38]

function envelope(ctx, out, at, attack, hold, release, peak) {
  const g = ctx.createGain()
  g.gain.setValueAtTime(0,at)
  g.gain.linearRampToValueAtTime(peak,at+attack)
  g.gain.setValueAtTime(peak,at+attack+hold)
  g.gain.exponentialRampToValueAtTime(1e-4,at+attack+hold+release)
  g.connect(out)
  return g
}

function tone(ctx, out, {type = 'sine', freq, at, attack = .02, hold = 0, release = .5, peak = .2, bend = 0, detune = 0}) {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(freq,at)
  if (bend) o.frequency.linearRampToValueAtTime(freq*bend,at+attack+hold+release)
  o.detune.value = detune
  o.connect(envelope(ctx,out,at,attack,hold,release,peak))
  o.start(at)
  o.stop(at+attack+hold+release+.05)
}

function pan(ctx, out, side) {
  const p = ctx.createStereoPanner()
  p.pan.value = side
  p.connect(out)
  return p
}

function lowpass(ctx, out, freq) {
  const f = ctx.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.value = freq
  f.connect(out)
  return f
}

// A ship's horn far off: two low saws a fifth apart, muffled by distance.
function horn(ctx, out, at) {
  const far = lowpass(ctx,out,420)
  for (const [freq,detune] of [[92,0],[138,6]]) tone(ctx,far,{type:'sawtooth',freq,detune,at,attack:.35,hold:1.6,release:1.4,peak:.065})
}

// Gulls: quick falling chirps.
function gulls(ctx, out, at) {
  for (let k = 0; k < 3; k++) {
    const t = at+k*.32+Math.random()*.1
    tone(ctx,out,{type:'triangle',freq:1650+Math.random()*300,at:t,attack:.03,release:.22,peak:.045,bend:.62})
  }
}

// A pedestrian crossing's two-note chime, repeated.
function crossing(ctx, out, at) {
  for (let k = 0; k < 6; k++) tone(ctx,out,{freq:k%2 ? 1046 : 1318,at:at+k*.28,attack:.005,release:.18,peak:.05})
}

// A tower bell: inharmonic partials with a long ring.
function bell(ctx, out, at, strikes = 3) {
  const far = lowpass(ctx,out,2400)
  for (let s = 0; s < strikes; s++) {
    const t = at+s*2.2
    for (const [ratio,peak] of [[.5,.05],[1,.042],[1.19,.025],[1.5,.02],[2,.018],[2.74,.008]]) {
      tone(ctx,far,{freq:196*ratio,at:t,attack:.004,release:3.4/ratio**.4,peak})
    }
  }
}

// A street accordion's chord swelling in and out, its reeds a little apart.
function accordion(ctx, out, at) {
  const reed = lowpass(ctx,out,1800)
  const chords = [[220,277,330],[196,247,294],[220,277,330]]
  chords.forEach((chord,i) => {
    for (const freq of chord) for (const detune of [-9,9]) {
      tone(ctx,reed,{type:'sawtooth',freq,detune,at:at+i*.9,attack:.18,hold:.5,release:.4,peak:.012})
    }
  })
}

// A bicycle's bell: two quick bright rings.
function cycle(ctx, out, at) {
  for (const k of [0,.16]) for (const [ratio,peak] of [[1,.05],[2.76,.02]]) {
    tone(ctx,out,{freq:2100*ratio,at:at+k,attack:.002,release:.6,peak})
  }
}

// A tram's bell: one low clang, struck twice.
function tram(ctx, out, at) {
  for (const k of [0,.35]) for (const [ratio,peak] of [[1,.06],[2.3,.025],[3.9,.01]]) {
    tone(ctx,out,{type:'triangle',freq:620*ratio,at:at+k,attack:.003,release:.9,peak})
  }
}

// Wind off the desert: noise swept through a band.
function gust(ctx, out, at) {
  const seconds = 3.2
  const buffer = ctx.createBuffer(1,Math.round(ctx.sampleRate*seconds),ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random()*2-1
  const src = ctx.createBufferSource()
  src.buffer = buffer
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 1.4
  band.frequency.setValueAtTime(380,at)
  band.frequency.linearRampToValueAtTime(900,at+1.6)
  band.frequency.linearRampToValueAtTime(420,at+seconds)
  src.connect(band).connect(envelope(ctx,out,at,1.2,.6,1.4,.14))
  src.start(at)
  src.stop(at+seconds)
}

export const VOICES = {
  istanbul:[horn,gulls],
  hongkong:[horn,tram],
  tokyo:[crossing],
  london:[bell],
  paris:[accordion],
  netherlands:[cycle],
  germany:[tram,bell],
  dubai:[gust],
  chicago:[horn]
}

// theme: the city's theme (registry.js). step(dt, sound) plays the next
// accent through sound.effect when its time comes.
export function accents(theme, random = Math.random) {
  const voices = VOICES[theme]
  let wait = 6+random()*8, turn = 0
  return {
    voices: voices?.length ?? 0,
    step(dt, sound) {
      if (!voices || !sound?.on) return
      wait -= dt
      if (wait > 0) return
      wait = GAP[0]+random()*(GAP[1]-GAP[0])
      const voice = voices[turn++%voices.length]
      const side = (random()*2-1)*.7
      sound.effect((ctx,out) => voice(ctx,pan(ctx,out,side),ctx.currentTime+.05))
    }
  }
}
