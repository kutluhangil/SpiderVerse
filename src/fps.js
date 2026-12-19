// The FPS setting: a small frame-rate readout under the corner map, on or
// off and kept in this browser. It counts drawn frames and shows their rate
// twice a second, so it costs nothing while it is off.
const KEY = 'swing-fps'

export function fpsCounter({storage = () => localStorage, doc = globalThis.document} = {}) {
  const read = () => { try { return storage().getItem(KEY) === 'on' } catch { return false } }
  const write = value => { try { storage().setItem(KEY, value ? 'on' : 'off') } catch { /* This page only. */ } }
  let on = read(), shown = null, frames = 0, time = 0
  function place() {
    if (!doc?.body) return
    if (on && !shown) {
      shown = doc.createElement('output')
      shown.id = 'fps'
      shown.setAttribute('aria-hidden', 'true')
      doc.body.append(shown)
    }
    if (shown) shown.hidden = !on
    frames = time = 0
  }
  place()
  return {
    get on() { return on },
    get text() { return shown?.textContent ?? '' },
    toggle() { on = !on; write(on); place() },
    // Seconds since the previous drawn frame.
    frame(seconds) {
      if (!on || !shown) return
      frames++
      time += seconds
      if (time < .5) return
      shown.textContent = Math.round(frames/time)+' FPS'
      frames = time = 0
    }
  }
}
