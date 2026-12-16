// Two settings for players the motion gets to, kept in this browser.
// Comfort holds the view's width steadier at speed and leaves out the speed
// lines, bursts, impact panels and sound words. The field of view sets the
// lens wider or narrower than the game's own framing.
const COMFORT = 'swing-comfort', FOV = 'swing-fov'
export const FOVS = {narrow:-6, normal:0, wide:8}
const ORDER = Object.keys(FOVS)

export function comfortSettings(storage = () => localStorage) {
  const read = (key, fallback) => { try { return storage().getItem(key) ?? fallback } catch { return fallback } }
  const write = (key, value) => { try { storage().setItem(key,value) } catch { /* This page only. */ } }
  let calm = read(COMFORT,'off') === 'on'
  let fov = FOVS[read(FOV,'normal')] === undefined ? 'normal' : read(FOV,'normal')
  return {
    get calm() { return calm },
    get fov() { return fov },
    // Degrees added to the camera's own framing.
    get widen() { return FOVS[fov] },
    setCalm(value) { calm = !!value; write(COMFORT,calm ? 'on' : 'off') },
    cycleFov() { fov = ORDER[(ORDER.indexOf(fov)+1)%ORDER.length]; write(FOV,fov) }
  }
}
