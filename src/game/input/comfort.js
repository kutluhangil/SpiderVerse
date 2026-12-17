// Two settings for players the motion gets to, kept in this browser.
// Comfort holds the view's width steadier at speed and leaves out the speed
// lines, bursts, impact panels and sound words. The field of view sets the
// lens wider or narrower than the game's own framing. The comic dots set how
// strongly the printer's screen and shadow lines are drawn.
const COMFORT = 'swing-comfort', FOV = 'swing-fov', DOTS = 'swing-dots'
export const FOVS = {narrow:-6, normal:0, wide:8}
export const DOT_GAINS = {full:1, soft:.5, off:0}
const ORDER = Object.keys(FOVS), DOT_ORDER = Object.keys(DOT_GAINS)

export function comfortSettings(storage = () => localStorage) {
  const read = (key, fallback) => { try { return storage().getItem(key) ?? fallback } catch { return fallback } }
  const write = (key, value) => { try { storage().setItem(key,value) } catch { /* This page only. */ } }
  let calm = read(COMFORT,'off') === 'on'
  let fov = FOVS[read(FOV,'normal')] === undefined ? 'normal' : read(FOV,'normal')
  let dots = DOT_GAINS[read(DOTS,'full')] === undefined ? 'full' : read(DOTS,'full')
  return {
    get calm() { return calm },
    get fov() { return fov },
    // Degrees added to the camera's own framing.
    get widen() { return FOVS[fov] },
    get dots() { return dots },
    // The share of the print's dots and lines that is drawn.
    get dotGain() { return DOT_GAINS[dots] },
    setCalm(value) { calm = !!value; write(COMFORT,calm ? 'on' : 'off') },
    cycleFov() { fov = ORDER[(ORDER.indexOf(fov)+1)%ORDER.length]; write(FOV,fov) },
    cycleDots() { dots = DOT_ORDER[(DOT_ORDER.indexOf(dots)+1)%DOT_ORDER.length]; write(DOTS,dots) }
  }
}
