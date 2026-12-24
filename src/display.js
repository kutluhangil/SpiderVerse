// The display settings past Graphics, kept in this browser: a frame-rate
// limit, the shadows, the render scale, the cities' own styles and the finish of a photo. The
// first choice of each is the game's own, and is not stored.
//   cap      Auto draws at the display's own rate; 30 and 60 draw at most that
//            many frames a second. A browser draws no faster than its display,
//            so there is no limit past Auto to offer.
//   shadows  Auto follows the quality level; High always filters softly, Low
//            takes one tap, Off draws none (for the weakest devices only: the
//            city reads flatter without them).
//   scale    Auto lets the governor move the render scale; a share of full
//            size holds it there, never under the legible floor (quality.js).
//   style    On draws each world city in its own technique and paper
//            (cities/looks.js); Classic draws all in the plain print.
//   photo    Printed keeps a photo in the game's own picture; Painted lays its
//            scenery down in strokes of a wide brush (render/brush.js).
const KEYS = {cap:'swing-fps-cap', shadows:'swing-shadows', scale:'swing-scale', style:'swing-city-style', photo:'swing-photo'}
export const CHOICES = {
  cap:['auto','30','60'],
  shadows:['auto','high','low','off'],
  scale:['auto','100','85','70','50'],
  style:['on','classic'],
  photo:['printed','painted']
}

export function displaySettings(storage = () => localStorage) {
  const read = name => {
    let kept = null
    try { kept = storage().getItem(KEYS[name]) } catch { /* This page only. */ }
    return CHOICES[name].includes(kept) ? kept : CHOICES[name][0]
  }
  const write = (name, value) => {
    try { value === CHOICES[name][0] ? storage().removeItem(KEYS[name]) : storage().setItem(KEYS[name],value) } catch { /* This page only. */ }
  }
  const chosen = Object.fromEntries(Object.keys(KEYS).map(name => [name,read(name)]))
  return {
    get cap() { return chosen.cap },
    get shadows() { return chosen.shadows },
    get scale() { return chosen.scale },
    get style() { return chosen.style },
    get photo() { return chosen.photo },
    // Frames a second at most, or 0 for none.
    get fps() { return chosen.cap === 'auto' ? 0 : Number(chosen.cap) },
    // The render scale held, or null where the governor moves it.
    get held() { return chosen.scale === 'auto' ? null : Number(chosen.scale)/100 },
    cycle(name) {
      const list = CHOICES[name]
      chosen[name] = list[(list.indexOf(chosen[name])+1)%list.length]
      write(name,chosen[name])
      return chosen[name]
    }
  }
}

// Whether a frame at `now` (ms) comes too soon after the last drawn at `prev`
// to draw under a limit of `fps`. A frame within an eighth of the interval
// of its time is drawn, so the display's jitter does not skip whole frames.
// A skipped frame's time is carried to the next one drawn: the simulation's
// fixed tick still sees all of it.
export function tooSoon(now, prev, fps) {
  return fps > 0 && now-prev < 1000/fps*.875
}
