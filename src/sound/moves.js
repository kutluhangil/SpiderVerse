// The 2.7 moves, made here like the rain (weather.js): nothing loaded. A
// glide hums with the air over the arms, a band of noise that rises with
// it; a drawn slingshot creaks, a low saw wavering under its strain.
import { noise } from './weather.js'

export function createMoveSound() {
  let air = null, creak = null
  function hum(ctx,out) {
    const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain()
    source.buffer = noise(ctx,2,{seed:31})
    source.loop = true
    band.type = 'bandpass'; band.frequency.value = 620; band.Q.value = .9
    gain.gain.value = 0
    source.connect(band).connect(gain).connect(out)
    source.start()
    return {out,gain,band,sources:[source]}
  }
  function strain(ctx,out) {
    const saw = ctx.createOscillator(), wobble = ctx.createOscillator(), depth = ctx.createGain()
    const low = ctx.createBiquadFilter(), gain = ctx.createGain()
    saw.type = 'sawtooth'; saw.frequency.value = 74
    wobble.frequency.value = 7.5; depth.gain.value = 9
    low.type = 'lowpass'; low.frequency.value = 900
    gain.gain.value = 0
    wobble.connect(depth).connect(saw.frequency)
    saw.connect(low).connect(gain).connect(out)
    saw.start(); wobble.start()
    return {out,gain,saw,sources:[saw,wobble]}
  }
  const drop = layer => { for (const s of layer.sources) s.stop(); layer.gain.disconnect() }
  function stop() {
    if (air) drop(air)
    if (creak) drop(creak)
    air = creak = null
  }
  // Each frame: the effects output, whether gliding, how far the sling is drawn.
  function update(ctx,out,{glide = false,sling = 0} = {}) {
    const now = ctx.currentTime
    if ((air && air.out !== out) || (creak && creak.out !== out)) stop()
    if (glide || air) {
      air ??= hum(ctx,out)
      air.gain.gain.setTargetAtTime(glide ? .22 : 0,now,glide ? .25 : .4)
      if (!glide && air.gain.gain.value < .002) { drop(air); air = null }
    }
    if (sling > 0 || creak) {
      creak ??= strain(ctx,out)
      creak.gain.gain.setTargetAtTime(.05+.09*sling,now,.05)
      creak.saw.frequency.setTargetAtTime(74+60*sling,now,.1)
      if (!sling) { drop(creak); creak = null }
    }
  }
  return {update,stop}
}
