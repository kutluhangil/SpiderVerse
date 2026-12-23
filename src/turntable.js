// The title page's hero turns: a strip of 24 frames painted with the game
// itself (scripts/portraits.mjs --turn), a full turn in steps of 15°. The
// still portrait shows until the strip is in, so the first paint never
// waits on it. Dragged sideways the hero turns with the pointer; let go,
// they spring back to face front in 0.6 s. Left alone, every 8 s they
// look half round and back, unless motion is reduced.
export const FRAMES = 24
const BACK = 600, IDLE = 8000, LOOK = 2600

// The frame shown for a turn of `degrees` (0 faces front).
export const frameOf = degrees => ((Math.round(degrees/(360/FRAMES))%FRAMES)+FRAMES)%FRAMES

// The nearest front-facing turn to `degrees`.
export const homeOf = degrees => Math.round(degrees/360)*360

// frame: the figure the portrait sits in; face: the portrait, whose
// framing (object-fit: cover, its object-position) the turn keeps; still():
// no turning by itself.
export function turntable(frame,face,{still = () => false} = {}) {
  const sheet = document.createElement('canvas')
  sheet.className = 'title-turn'
  sheet.setAttribute('aria-hidden','true')
  face.after(sheet)
  const g = sheet.getContext('2d')
  let angle = 0, motion = null, drag = null, raf = 0, idle = 0, url = null, strip = null, shown = -1

  // The frame cut from the strip as the portrait is: covering the panel,
  // set at the portrait's own position.
  function paint() {
    if (!strip) return
    const dpr = Math.min(2,devicePixelRatio || 1)
    const w = Math.round(sheet.clientWidth*dpr), h = Math.round(sheet.clientHeight*dpr), k = frameOf(angle)
    if (!w || !h) return
    if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; shown = -1 }
    if (k === shown) return
    shown = k
    const fw = strip.width/FRAMES, fh = strip.height, scale = Math.max(w/fw,h/fh)
    const sw = w/scale, sh = h/scale
    const [px,py] = getComputedStyle(face).objectPosition.split(' ').map(v => parseFloat(v)/100)
    g.drawImage(strip,k*fw+(fw-sw)*(px || .5),(fh-sh)*(py ?? .5),sw,sh,0,0,w,h)
  }
  function step(now) {
    raf = 0
    if (motion) {
      const t = Math.min(1,(now-motion.start)/motion.long)
      angle = motion.at(t)
      if (t === 1) motion = null
    }
    paint()
    if (motion) raf = requestAnimationFrame(step)
  }
  const run = (long,at) => { motion = {start:performance.now(),long,at}; if (!raf) raf = requestAnimationFrame(step) }
  const settle = () => {
    const from = angle, to = homeOf(angle)
    run(BACK,t => from+(to-from)*(1-(1-t)**3))
  }
  // A look half round and back, eased at both ends.
  const look = () => {
    if (drag || motion || still() || !frame.classList.contains('turning')) return
    const from = angle
    run(LOOK,t => from+180*Math.sin(Math.PI*t)**2)
  }

  frame.addEventListener('pointerdown',e => {
    if (!frame.classList.contains('turning')) return
    drag = {x:e.clientX,angle}
    motion = null
    frame.setPointerCapture(e.pointerId)
  })
  frame.addEventListener('pointermove',e => {
    if (!drag) return
    angle = drag.angle-(e.clientX-drag.x)*.9
    if (!raf) raf = requestAnimationFrame(step)
  })
  const release = () => { if (drag) { drag = null; settle() } }
  frame.addEventListener('pointerup',release)
  frame.addEventListener('pointercancel',release)

  return {
    // Show a hero's strip once it has loaded; the portrait until then.
    show(next) {
      if (next === url) return
      url = next
      frame.classList.remove('turning')
      angle = 0
      motion = null
      strip = null
      clearInterval(idle)
      if (!next) return
      const image = new Image()
      image.onload = () => {
        if (url !== next) return
        strip = image
        shown = -1
        paint()
        frame.classList.add('turning')
        idle = setInterval(look,IDLE)
      }
      image.src = next
    },
    stop() { clearInterval(idle); cancelAnimationFrame(raf) }
  }
}
