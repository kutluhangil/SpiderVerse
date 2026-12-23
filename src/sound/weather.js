// Rain and thunder, made here from noise: nothing to load and nothing
// recorded by anyone else. Rain is two layers of looping noise, a soft
// hiss and a brighter patter, as loud as it rains; thunder is a rumble
// worked out once per strike, a sharp crack when it is near.
const RAIN_SECONDS = 3

export function noise(ctx,seconds,{brown = false,seed = 1} = {}) {
  const rate = ctx.sampleRate, buffer = ctx.createBuffer(2,Math.ceil(seconds*rate),rate)
  let s = seed
  const white = () => ((s = (s*16807) % 2147483647)/2147483647)*2-1
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c)
    // Brown noise: white noise summed and leaking, the low roar of rain.
    let last = 0
    for (let i = 0; i < data.length; i++) data[i] = brown ? (last = (last+.02*white())/1.02)*3.2 : white()
  }
  return buffer
}

export function createWeatherSound() {
  let rain = null, rumble = null
  function build(ctx,out) {
    const hiss = ctx.createBufferSource(), patter = ctx.createBufferSource()
    hiss.buffer = noise(ctx,RAIN_SECONDS,{brown:true,seed:7})
    patter.buffer = noise(ctx,RAIN_SECONDS,{seed:11})
    hiss.loop = patter.loop = true
    const low = ctx.createBiquadFilter(), high = ctx.createBiquadFilter()
    low.type = 'lowpass'; low.frequency.value = 1400
    high.type = 'bandpass'; high.frequency.value = 5200; high.Q.value = .6
    const gain = ctx.createGain(), bright = ctx.createGain()
    gain.gain.value = 0
    bright.gain.value = .32
    hiss.connect(low).connect(gain)
    patter.connect(high).connect(bright).connect(gain)
    gain.connect(out)
    hiss.start(); patter.start(ctx.currentTime+.37)
    return {out,gain,sources:[hiss,patter]}
  }
  function stop() {
    if (!rain) return
    for (const s of rain.sources) s.stop()
    rain.gain.disconnect()
    rain = null
  }
  // Each frame: the audio context, the effects output and how hard it rains.
  function update(ctx,out,level) {
    if (level < .01 && !rain) return
    if (rain && rain.out !== out) stop()
    rain ??= build(ctx,out)
    rain.gain.gain.setTargetAtTime(.36*Math.min(1,level),ctx.currentTime,.5)
    if (level < .01 && rain.gain.gain.value < .003) stop()
  }
  // A strike: near cracks first, far only rolls. Light reaches the eye at
  // once, the sound a moment later.
  function thunder(ctx,out,random = Math.random) {
    const near = random() < .35, seconds = 6.5, rate = ctx.sampleRate
    rumble ??= noise(ctx,seconds,{brown:true,seed:23})
    const buffer = ctx.createBuffer(2,Math.ceil(seconds*rate),rate)
    const swells = [0,1,2].map(() => [1.1+random()*2.4,random()*6.28])
    for (let c = 0; c < 2; c++) {
      const from = rumble.getChannelData(c), to = buffer.getChannelData(c)
      for (let i = 0; i < to.length; i++) {
        const t = i/rate
        let swell = .55
        for (const [f,phase] of swells) swell += .15*Math.sin(t*f+phase)
        const roll = (1-Math.exp(-t*2.6))*Math.exp(-t*.62)*swell
        const crack = near ? 1.6*Math.exp(-t*7)*(t < .05 ? t/.05 : 1) : 0
        to[i] = from[i]*(roll+crack)
      }
    }
    const source = ctx.createBufferSource(), tone = ctx.createBiquadFilter(), gain = ctx.createGain()
    source.buffer = buffer
    tone.type = 'lowpass'
    tone.frequency.value = near ? 1100 : 380
    gain.gain.value = near ? .8 : .55
    source.connect(tone).connect(gain).connect(out)
    source.start(ctx.currentTime+(near ? .25 : 1+random()*2.2))
    source.onended = () => gain.disconnect()
  }
  return {update,thunder,stop}
}
