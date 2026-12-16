// PS5 DualSense & Xbox Controller input with Marvel's Spider-Man (PS5) layout,
// analog movement/camera curves, and dual-motor haptic rumble.
// Bits follow the W3C Standard Gamepad button indices.
const A = 1 << 0       // PS5 Cross (×) / Xbox A — Jump, Wall Kick, Mid-Air Zip
const B = 1 << 1       // PS5 Circle (○) / Xbox B — Dive / Back in menu
const X = 1 << 2       // PS5 Square (□) / Xbox X — Quick Web Zip
const Y = 1 << 3       // PS5 Triangle (△) / Xbox Y — Zip to Point
const LB = 1 << 4      // PS5 L1 / Xbox LB — Zoom Out
const RB = 1 << 5      // PS5 R1 / Xbox RB — Zoom In
const LT = 1 << 6      // PS5 L2 / Xbox LT — L2+R2 Zip to Point / Aim
const RT = 1 << 7      // PS5 R2 / Xbox RT — Web Swing & Parkour Sprint
const VIEW = 1 << 8    // PS5 Create/Share / Xbox View — Restart on summit
const MENU = 1 << 9    // PS5 Options / Xbox Menu — Pause
const LS = 1 << 10     // PS5 L3 / Xbox LS — Dive (Marvel's Spider-Man PS5)
const RS = 1 << 11     // PS5 R3 / Xbox RS — Face next checkpoint
const UP = 1 << 12, DOWN = 1 << 13, LEFT = 1 << 14, RIGHT = 1 << 15
const TOUCHPAD = 1 << 17 // PS5 DualSense Touchpad click (when exposed by browser)

export function detectController(id = '') {
  const s = String(id).toLowerCase()
  if (/xbox|045e|xinput|microsoft/.test(s)) {
    return { brand: 'xbox', label: 'Xbox Controller' }
  }
  if (/dualsense|054c|sony|playstation|dualshock|wireless controller/.test(s)) {
    const label = /dualsense|0ce6|0df2/.test(s) ? 'PS5 DualSense' : 'PlayStation Controller'
    return { brand: 'ps5', label }
  }
  return { brand: 'xbox', label: 'Gamepad' }
}

// Radial deadzone with smooth non-linear response curve for analog sticks.
export function stickCurve(x, y, dead, exponent = 1.35) {
  const raw = Math.hypot(x, y)
  if (raw <= dead) return { x: 0, y: 0, mag: 0 }
  const norm = Math.min(1, (raw - dead) / (1 - dead))
  const curved = Math.pow(norm, exponent)
  return { x: (x / raw) * curved, y: (y / raw) * curved, mag: curved }
}

function isUsablePad(g) {
  if (!g?.connected) return false
  return (g.mapping === 'standard' || g.buttons.length >= 12) && g.axes.length >= 4
}

// There is no polling until a recognised controller is connected.
// Keep the menu responsive even when the simulation is paused.
export function gamepad(on, state, held, ui, invoke) {
  let index, frame, previous = 0, blocked = 0
  let lastMode = '', lastMove = null
  let lastSwingPulse = 0, lastDivePulse = 0, lastWallPulse = 0, lastNav = 0
  let zipPulseFrames = 0
  let controllerInfo = { brand: 'xbox', label: 'Gamepad' }

  const pad = {
    x: 0, y: 0, walk: false, run: false, dx: 0, dy: 0, zoom: 0,
    get brand() { return controllerInfo.brand },
    get label() { return controllerInfo.label },
    reset, dispose: disconnect, rumble, feel, haptic
  }

  function currentPad() {
    if (index === undefined) return null
    const g = navigator.getGamepads?.()[index]
    return g?.connected ? g : null
  }

  // DualSense & Xbox dual-rumble actuator (Chrome/Edge/macOS) or hapticActuators fallback (Safari/Firefox).
  function actuator() {
    const g = currentPad()
    if (!g) return null
    if (g.vibrationActuator?.playEffect) return { kind: 'dual', target: g.vibrationActuator }
    if (g.hapticActuators?.[0]?.pulse) return { kind: 'pulse', target: g.hapticActuators[0] }
    return null
  }

  function haptic() { return !!actuator() }

  function rumble(strong = 0, weak = 0, duration = 60) {
    if (state.haptics === false || ui.device !== 'gamepad') return
    const act = actuator()
    if (!act) return
    const s = Math.max(0, Math.min(1, strong))
    const w = Math.max(0, Math.min(1, weak))
    try {
      if (act.kind === 'dual') {
        act.target.playEffect('dual-rumble', {
          startDelay: 0,
          duration,
          weakMagnitude: w,
          strongMagnitude: s
        })?.catch?.(() => {})
      } else {
        act.target.pulse(Math.max(s, w), duration)?.catch?.(() => {})
      }
    } catch {}
  }

  // Speed- and tension-scaled haptics for web-swinging, diving, wall-running and impacts.
  function feel(action) {
    if (!action) return
    const now = performance.now()
    const { mode, move, impact = 0, tension = 0, speed = 0, dive = false } = action
    if (move !== lastMove) {
      if (move === 'corner') rumble(0.55, 0.72, 105)
      else if (move === 'launch') rumble(0.38, 0.68, 80)
      else if (move === 'zip' || move === 'point') rumble(0.24, 0.56, 65)
      else if (move === 'roll') rumble(0.45, 0.35, 90)
      else if (move === 'skid') rumble(0.22, 0.4, 70)
    }
    if (mode !== lastMode) {
      if (mode === 'swing') {
        const boost = Math.min(0.25, speed / 180)
        rumble(0.24 + boost, 0.55 + boost * 0.6, 65)
        lastSwingPulse = now
      } else if (mode === 'land' && impact > 7) {
        const k = Math.min(1, (impact - 7) / 22)
        rumble(0.3 + 0.65 * k, 0.2 + 0.35 * k, 85)
      }
    }
    // High-G bottom-of-swing line tension rumble (DualSense/Xbox)
    if (mode === 'swing' && tension > 0.62 && now - lastSwingPulse > 110) {
      const k = Math.min(1, (tension - 0.62) / 0.38)
      rumble(0.14 + 0.28 * k, 0.08 + 0.18 * k, 75)
      lastSwingPulse = now
    }
    // High-speed dive wind rumble
    if (dive && speed > 22 && now - lastDivePulse > 120) {
      const k = Math.min(1, (speed - 22) / 48)
      rumble(0.08 + 0.22 * k, 0.12 + 0.3 * k, 85)
      lastDivePulse = now
    }
    // Wall-run rhythmic footstep pulse
    if (mode === 'wallrun' && now - lastWallPulse > 170) {
      rumble(0.12, 0.24, 42)
      lastWallPulse = now
    }
    lastMode = mode
    lastMove = move
  }

  function reset() {
    blocked |= previous
    previous = 0
    zipPulseFrames = 0
    pad.x = pad.y = pad.dx = pad.dy = pad.zoom = 0
    pad.walk = false
    pad.run = false
    lastMode = ''
    lastMove = null
  }

  function disconnect() {
    if (index === undefined) return
    cancelAnimationFrame(frame)
    for (const key in held) held[key].set('pad', false)
    index = undefined
    reset()
    blocked = 0
    ui.unplug()
  }

  function attach(g) {
    if (index !== undefined || !isUsablePad(g)) return false
    index = g.index
    controllerInfo = detectController(g.id)
    ui.controllerBrand?.(controllerInfo.brand, controllerInfo.label)
    frame = requestAnimationFrame(poll)
    return true
  }

  function poll() {
    const g = navigator.getGamepads?.()[index]
    if (!g?.connected) return disconnect()
    frame = requestAnimationFrame(poll)
    if (!document.hasFocus()) return

    let bits = 0
    const count = Math.min(g.buttons.length, 18)
    for (let i = 0; i < count; i++) {
      const b = g.buttons[i]
      // Lower analog trigger threshold on L2/R2 (LT/RT) for snappy Spider-Man web response
      const threshold = i === 6 || i === 7 ? 0.22 : 0.3
      if (b?.pressed || b?.value > threshold) bits |= 1 << i
    }
    blocked &= bits
    bits &= ~blocked
    const down = bits & ~previous
    previous = bits

    const [x, y, u, v] = g.axes
    const left = stickCurve(x, y, 0.14, 1.35)
    const right = stickCurve(u, v, 0.12, 1.5)
    if (left.mag || right.mag || down) ui.activity('controller')

    if (down & MENU) return invoke('togglePause')
    // Share / Create / Touchpad (PS5) or View (Xbox) restarts cleanly on summit
    if (down & (VIEW | TOUCHPAD)) return invoke('reset')

    if (state.paused) {
      if (down & B) return invoke('togglePause')
      if (down & A) return ui.navigate(0)
      if (down & UP) return ui.navigate(-2)
      if (down & DOWN) return ui.navigate(2)
      if (down & LEFT) return ui.navigate(-1)
      if (down & RIGHT) return ui.navigate(1)
      // Allow Left Stick menu navigation with clean repeat delay
      const now = performance.now()
      if (left.mag > 0.65 && now - lastNav > 210) {
        lastNav = now
        if (Math.abs(left.y) > Math.abs(left.x)) ui.navigate(left.y > 0 ? 2 : -2)
        else ui.navigate(left.x > 0 ? 1 : -1)
      }
      return
    }

    // R3 / RS — Spider-Sense / Face next checkpoint
    if (down & RS) {
      invoke('face')
      rumble(0.12, 0.32, 45)
    }

    // Analog movement: gentle Left Stick walks, full stick runs, R2/RT sprints & parkours
    pad.x = left.x
    pad.y = -left.y
    pad.walk = left.mag > 0 && left.mag < 0.42 && !(bits & RT) && !(bits & LT)
    // PS5 Marvel's Spider-Man: holding R2 (RT) sprints/parkours on ground and swings in air!
    // Holding L2 (LT) alone also allows sprinting for classic muscle memory.
    pad.run = !!(bits & RT) || !!(bits & LT)

    // Smooth analog camera look + L1/R1 (LB/RB) zoom
    pad.dx = -right.x * 3.1
    pad.dy = right.y * 1.85
    pad.zoom = (!!(bits & LB) - !!(bits & RB)) * 4

    // PS5 Marvel's Spider-Man Web Zip / Point Launch:
    // L2 + R2 combo, or Triangle (Y), or Square (X) pulses a crisp mid-air jump/zip!
    const l2r2Combo = (down & LT) && (bits & RT)
    if (l2r2Combo || (down & Y) || (down & X)) {
      zipPulseFrames = 3
      rumble(0.2, 0.48, 50)
    }
    const zipping = zipPulseFrames > 0
    if (zipPulseFrames > 0) zipPulseFrames--

    // R2 / RT pull haptic tick
    if (down & RT) rumble(0.1, 0.26, 32)

    // R2 (RT): Web Swing
    held.grip.set('pad', !!(bits & RT))
    // Cross (A) OR L2+R2 / Triangle (Y) / Square (X) zip pulse: Jump / Wall Kick / Web Zip / Point Launch
    held.jump.set('pad', !!(bits & A) || zipping)
    // L3 (LS — exact PS5 Marvel's Spider-Man Dive!) OR Circle (B): Dive
    held.dive.set('pad', !!(bits & LS) || !!(bits & B))
  }

  on(window, 'gamepadconnected', e => attach(e.gamepad))
  on(window, 'gamepaddisconnected', e => {
    if (e.gamepad.index === index) disconnect()
  })

  // Detect controllers already connected before page load (common on Bluetooth DualSense / Xbox)
  const existing = navigator.getGamepads?.() || []
  for (const g of existing) {
    if (attach(g)) break
  }

  return pad
}
