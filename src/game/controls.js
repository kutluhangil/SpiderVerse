import { overlay } from './input/overlay.js'
import { pointers } from './input/pointers.js'
import { gamepad } from './input/gamepad.js'
import { loadKeys, keyTables } from './input/keys.js'

// Ticks the jump is held before a fall becomes a glide (0.3 s).
const GLIDE_HOLD = 18

// A quick tap between simulation steps must still get one full tick, even
// during frame drops. Overlapping hands/keys count as one continuous hold.
function button() {
  const sources = new Set()
  let value = false, edges = 0
  return {
    set(source, on) {
      const before = sources.size > 0
      if (on) sources.add(source)
      else sources.delete(source)
      if (before !== (sources.size > 0)) edges++
    },
    tick() {
      if (edges) {
        edges--
        value = !value
      }
      return value
    },
    get value() { return value },
    reset() { sources.clear(); value = false; edges = 0 }
  }
}

// The settings that hold a word (a level, a lens, a share of dots, a
// distance, an hour); the
// rest are switches, on or off.
const WORDS = new Set(['quality','fov','dots','distance','time','weather'])

export function controls(canvas, config) {
  const abort = new AbortController()
  function on(target, type, fn, options) {
    target.addEventListener(type, fn, { signal:abort.signal, ...options })
  }
  // `assist` and `haptics` are a touch screen's two settings: the view that
  // looks after itself, and the pulse under a pressed button.
  const state = { paused:false, sound:false, music:false, night:false, hide:false, boundary:false, summit:false, comfort:false, fov:'normal', dots:'full', distance:'standard', time:'cycle', weather:'auto',
    board:false, quality:'auto', assist:false, haptics:false }
  // The saved settings, so the first frame does not announce them.
  state.sound = !!config.sound?.on
  state.music = !!config.sound?.music
  state.assist = !!config.assist?.on
  state.haptics = !!config.haptics?.on
  const keys = new Set()
  // The main keys, changed on the title page (swing-keys) as they are kept.
  let bound = loadKeys(), {shortcuts, actions, directions} = keyTables(bound)
  on(window,'swing-keys',() => {
    reset()
    bound = loadKeys()
    ;({shortcuts, actions, directions} = keyTables(bound))
  })
  const jump = button(), grip = button(), dive = button(), sling = button()
  let gripWins = false, leapHeld = 0
  const held = {jump, grip, dive, sling}
  const ui = overlay(on, state, invoke, !!config.haptics?.able)
  const pointer = pointers(on, canvas, state, held, ui, invoke, role=>config.haptics?.tap(role))
  const pad = gamepad(on, state, held, ui, invoke)
  // The pause menu offers Vibration to a gamepad that can rumble.
  ui.rumbles = pad.haptic

  function invoke(action, event) {
    if (action === 'hide') return sync({hide:!state.hide})
    if (action === 'fullscreen') return ui.fullscreen()
    // Escape, B or Resume from a panel the menu opened goes back to the menu.
    if (action === 'togglePause' && ui.back()) return
    if (event?.type === 'cancel' && pointer.justExited) return
    // A mouse click that resumes play at a new location also restores look.
    const capture = state.paused && pointer.restore && event?.pointerType === 'mouse'
    config[action === 'resume' ? 'togglePause' : action]?.()
    if (capture && !state.paused) pointer.lock(event)
  }

  function keyboard(e) {
    const {code} = e
    if (e.type === 'keyup') {
      keys.delete(code)
      held[actions[code]]?.set(code, false)
      return
    }
    const typing = e.isComposing || e.target.isContentEditable || e.target.matches?.('textarea, input, select')
    // Tab opens and closes the leaderboard. Shift+Tab, and Tab in a text
    // field, still move focus.
    if (code === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !typing) {
      e.preventDefault()
      reset()
      if (!e.repeat) invoke('leaderboard')
      return
    }
    // OS shortcuts can swallow keyup, particularly on macOS.
    if (code === 'Tab' || e.metaKey || e.altKey) return reset()
    if (e.defaultPrevented || typing) return
    const command = shortcuts[code]
    if (e.ctrlKey && !code.startsWith('Control') && command) return
    if (code === 'Space' && e.target.matches?.('button')) return
    if (!command && (state.paused || !actions[code] && !directions.has(code))) return
    e.preventDefault()
    if (e.repeat || code === 'Escape' && pointer.justExited) return
    if (command !== 'hide') ui.activity('keys')
    if (command) return invoke(command)
    if (actions[code]) held[actions[code]].set(code, true)
    else keys.add(code)
  }
  on(window,'keydown',keyboard)
  on(window,'keyup',keyboard,{capture:true})
  on(window,'blur',reset)
  on(window,'pagehide',reset)
  on(document,'visibilitychange',reset)
  on(document,'freeze',reset)

  function reset() {
    keys.clear()
    grip.reset()
    jump.reset()
    dive.reset()
    sling.reset()
    gripWins = false
    leapHeld = 0
    pointer.reset()
    pad.reset()
  }

  function sync(next) {
    let dirty = false
    for (const key in state) {
      if (next[key] === undefined) continue
      const value = WORDS.has(key) ? next[key] : !!next[key]
      if (value === state[key]) continue
      state[key] = value
      dirty = true
      if (key === 'paused') {
        pointer.pauseChanged()
        reset()
      }
    }
    if (dirty) ui.update()
  }

  function read() {
    // A resting stick must not skew keyboard movement or cancel forward.
    const right = keys.has(bound.right), left = keys.has(bound.left)
    const forward = keys.has(bound.forward), back = keys.has(bound.back)
    const steering = right || left || forward || back
    const x = steering ? right - left : pointer.x + pad.x
    const y = steering ? forward - back : pointer.y + pad.y
    const length = Math.max(1, Math.hypot(x,y))
    const jumped = jump.value, gripped = grip.value, diving = dive.value
    const swing = grip.tick(), plunge = dive.tick(), drawn = sling.tick()
    // Overlap is normal when exchanging Q for E at the bottom of a
    // dive. Honour the new press before the previous finger lifts.
    if (swing && !gripped) gripWins = true
    else if (plunge && !diving) gripWins = false
    const leap = jump.tick()
    // 2.7 (motion/glide.js): the jump held a moment is a glide while
    // falling; Swing with the stick pulled back draws the slingshot, as
    // a touch screen's own button for it does.
    leapHeld = leap ? leapHeld+1 : 0
    return {
      x:x/length, y:y/length,
      walk:keys.has('KeyC') || pad.walk,
      run:keys.has(bound.run) || keys.has('ShiftRight') || pointer.run || pad.run,
      jump:leap, jumpDown:jump.value && !jumped,
      glide:leapHeld >= GLIDE_HOLD, sling:drawn || swing && y/length < -.5,
      grip:swing, gripDown:swing && !gripped, gripUp:!swing && gripped,
      dive:plunge && !(swing && gripWins),
      // The swing button thrown sideways: -1 left, 1 right.
      whip:pointer.whip,
      // A thumb on the swing button aims the swing with the view.
      aim:pointer.aiming
    }
  }

  // Per-tick rates for sticks and arrow keys. Pointer deltas are integrated
  // once, independent of how many fixed steps fall in a single frame.
  function look(dt=1/60) {
    const delta = pointer.look(dt)
    delta.dx += ((keys.has('ArrowLeft') - keys.has('ArrowRight')) * 2.35 + pad.dx) * dt
    delta.dy += ((keys.has('ArrowDown') - keys.has('ArrowUp')) * 1.38 + pad.dy) * dt
    delta.zoom += pad.zoom*dt
    return delta
  }

  function dispose() {
    reset()
    abort.abort()
    pointer.dispose()
    pad.dispose()
    ui.dispose()
  }

  return { read, look, reset, sync, grounded:ui.grounded, menu:ui, rumble:pad.rumble, feel:pad.feel,
    get device(){return ui.device}, get hide() { return state.hide }, dispose }
}
