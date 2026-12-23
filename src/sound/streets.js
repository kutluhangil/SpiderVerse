// The street under the player: one bed per city (scripts/sound/streets.mjs,
// npm run sound → out/sound/street-<city>.mp3), fetched only for the city
// being played. It sits in the effects mix beside the rain (weather.js) and
// drops at night, in rain and high above the street.
import { guard } from './scene.js'

// Loop length in seconds; the file carries `guard` either side. With the
// 1.5 s splice it stays inside the 24 s that foley/dsp.mjs drift() covers.
export const BED = 22
// The pavement's height in the cities (street/map.js walkY), and how far up
// the bed is still heard in full.
const STREET = -19.2, CLEAR = 160

export const bedUrl = city => new URL(`../../out/sound/street-${city}.mp3`, import.meta.url)

// How loud the bed is: night and rain take some away, height more.
export function bedLevel({night = 0, rain = 0, y = STREET} = {}) {
  const up = Math.max(0, Math.min(1, (y-STREET)/CLEAR))
  return .42*(1-.4*night)*(1-.45*rain)*(1-.6*up)
}

export function createStreetBed(fetcher = url => fetch(url)) {
  let city = null, loading = null, buffer = null, delay = 0, source = null, gain = null, output = null
  function stop() {
    source?.stop()
    source = gain = output = null
  }
  // Pick the city; its bed loads on the next update with sound on.
  function choose(name) {
    if (name === city) return
    stop()
    city = name
    loading = buffer = null
  }
  function load(ctx) {
    const asked = city
    loading = fetcher(bedUrl(asked))
      .then(r => { if (!r.ok) throw new Error('Street bed unavailable ('+r.status+')'); return r.arrayBuffer() })
      .then(data => ctx.decodeAudioData(data))
      .then(decoded => {
        if (asked !== city) return
        buffer = decoded
        // Decoders without gapless MP3 support leave the encoder delay.
        delay = decoded.duration-(BED+2*guard) > .022 ? 1105/48000 : 0
      })
      .catch(error => console.warn('Could not load the street', error))
  }
  function update(ctx, out, state) {
    if (!city) return
    if (!loading) load(ctx)
    if (!buffer) return
    const level = state ? bedLevel(state) : 0
    if (!source || output !== out) {
      stop()
      gain = ctx.createGain()
      gain.gain.value = 0
      source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.loopStart = guard+delay
      source.loopEnd = guard+delay+BED
      source.connect(gain).connect(out)
      source.start(ctx.currentTime, guard+delay)
      output = out
    }
    gain.gain.setTargetAtTime(level, ctx.currentTime, .4)
  }
  return {choose, update, stop, get city() { return city }}
}
