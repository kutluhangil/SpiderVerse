import test from 'node:test'
import assert from 'node:assert/strict'
import { detectController, stickCurve, gamepad } from '../src/game/input/gamepad.js'

test('detects PS5 DualSense and Xbox controllers accurately', () => {
  assert.deepEqual(
    detectController('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'),
    { brand: 'ps5', label: 'PS5 DualSense' }
  )
  assert.deepEqual(
    detectController('Sony Interactive Entertainment Wireless Controller'),
    { brand: 'ps5', label: 'PlayStation Controller' }
  )
  assert.deepEqual(
    detectController('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)'),
    { brand: 'xbox', label: 'Xbox Controller' }
  )
})

test('stickCurve enforces radial deadzone and smooth non-linear ramp', () => {
  assert.equal(stickCurve(0.05, 0.08, 0.14).mag, 0)
  const full = stickCurve(1, 0, 0.14)
  assert.ok(Math.abs(full.x - 1) < 1e-6 && full.mag === 1)
  const mid = stickCurve(0.57, 0, 0.14)
  assert.ok(mid.mag > 0 && mid.mag < 0.5, 'mid tilt stays gentle for analog walk/aim precision')
})

test('PS5 Marvel Spider-Man layout maps R2 swing/sprint, L3 dive, L2+R2 zip, R3 face, and dual-rumble', () => {
  const listeners = new Map()
  let rafCb = null
  const rumbleCalls = []
  const invoked = []
  const brandCalls = []

  const buttons = Array.from({ length: 18 }, () => ({ pressed: false, value: 0 }))
  const mockPad = {
    index: 0,
    connected: true,
    mapping: 'standard',
    id: 'DualSense Wireless Controller (Vendor: 054c Product: 0ce6)',
    axes: [0, -0.35, 0.5, 0],
    buttons,
    vibrationActuator: {
      playEffect(type, params) {
        rumbleCalls.push({ type, params })
        return Promise.resolve()
      }
    }
  }

  Object.defineProperty(globalThis, 'navigator', {
    value: { getGamepads: () => [mockPad] },
    configurable: true
  })
  globalThis.window = {}
  globalThis.document = { hasFocus: () => true }
  globalThis.requestAnimationFrame = fn => { rafCb = fn; return 1 }
  globalThis.cancelAnimationFrame = () => {}

  const on = (target, type, fn) => listeners.set(type, fn)
  const state = { paused: false, haptics: true }
  const heldState = { grip: false, jump: false, dive: false }
  const held = Object.fromEntries(
    Object.keys(heldState).map(k => [k, { set: (_, v) => { heldState[k] = !!v } }])
  )
  const ui = {
    device: 'gamepad',
    activity() {},
    unplug() {},
    navigate() {},
    controllerBrand(b, l) { brandCalls.push([b, l]) }
  }

  const pad = gamepad(on, state, held, ui, action => invoked.push(action))
  assert.deepEqual(brandCalls[0], ['ps5', 'PS5 DualSense'])
  assert.equal(pad.haptic(), true)

  // Gentle Left Stick tilt walks; R2 not held
  rafCb()
  assert.equal(pad.walk, true)
  assert.equal(pad.run, false)
  assert.equal(heldState.grip, false)

  // Hold R2 (index 7): Web Swing + Sprint + trigger rumble
  buttons[7] = { pressed: true, value: 0.9 }
  rafCb()
  assert.equal(heldState.grip, true)
  assert.equal(pad.run, true)
  assert.equal(pad.walk, false)
  assert.ok(rumbleCalls.length >= 1 && rumbleCalls[0].type === 'dual-rumble')

  // Press L2 while holding R2 (index 6): Web Zip / Point Launch combo
  buttons[6] = { pressed: true, value: 0.9 }
  rafCb()
  assert.equal(heldState.jump, true)

  // Hold L3 (index 10): PS5 Marvel's Spider-Man Dive
  buttons[6] = { pressed: false, value: 0 }
  buttons[7] = { pressed: false, value: 0 }
  buttons[10] = { pressed: true, value: 1 }
  rafCb()
  assert.equal(heldState.dive, true)

  // Click R3 (index 11): Face next checkpoint
  buttons[10] = { pressed: false, value: 0 }
  buttons[11] = { pressed: true, value: 1 }
  rafCb()
  assert.ok(invoked.includes('face'))

  // Haptics feel on swing catch & landing
  const before = rumbleCalls.length
  pad.feel({ mode: 'swing', move: 'corner', speed: 45, tension: 0.8 })
  assert.ok(rumbleCalls.length > before)

  pad.dispose()
})
