// The keyboard's main keys, which a player can change (title page,
// Controls). Each action keeps its spare keys (arrows, Ctrl, T, P …); only
// the main one moves. Kept in this browser as swing-keys: {action: code}.
export const KEYS_KEY = 'swing-keys'

// In the Controls table's order: what it is called and its key out of the box.
export const BINDINGS = [
  {id:'forward', name:'Move forward', code:'KeyW'},
  {id:'left', name:'Move left', code:'KeyA'},
  {id:'back', name:'Move back', code:'KeyS'},
  {id:'right', name:'Move right', code:'KeyD'},
  {id:'grip', name:'Swing', code:'KeyE'},
  {id:'run', name:'Sprint', code:'ShiftLeft'},
  {id:'jump', name:'Jump', code:'Space'},
  {id:'dive', name:'Dive', code:'KeyQ'},
  {id:'face', name:'Next checkpoint', code:'KeyF'},
  {id:'photo', name:'Photo', code:'KeyG'},
  {id:'hide', name:'Hide HUD', code:'KeyH'},
  {id:'reset', name:'Restart', code:'KeyR'},
]
export const DEFAULT_KEYS = Object.fromEntries(BINDINGS.map(b => [b.id, b.code]))
// Keys that stay what they are: the menu and the browser's own.
const FIXED = new Set(['Escape','Tab','KeyP','Slash','KeyM','MetaLeft','MetaRight','AltLeft','AltRight'])

export function loadKeys(storage = () => globalThis.localStorage) {
  const keys = {...DEFAULT_KEYS}
  try {
    const kept = JSON.parse(storage()?.getItem(KEYS_KEY) ?? '{}')
    for (const id in keys) if (typeof kept[id] === 'string' && kept[id] && !FIXED.has(kept[id])) keys[id] = kept[id]
  } catch { /* Unreadable or no storage: the defaults. */ }
  return keys
}

// Kept only where it differs from the default; nothing left, nothing kept.
export function saveKeys(keys, storage = () => globalThis.localStorage) {
  const changed = Object.fromEntries(Object.entries(keys).filter(([id, code]) => DEFAULT_KEYS[id] !== code))
  try {
    if (Object.keys(changed).length) storage().setItem(KEYS_KEY, JSON.stringify(changed))
    else storage().removeItem(KEYS_KEY)
  } catch { /* This page only. */ }
}

// The actions two or more of which share a key.
export function clashes(keys) {
  const by = new Map()
  for (const [id, code] of Object.entries(keys)) by.set(code, [...by.get(code) ?? [], id])
  return new Set([...by.values()].filter(ids => ids.length > 1).flat())
}

export const fixed = code => FIXED.has(code)

// What each key does in play (game/controls.js): the player's main keys
// and the spares that always work beside them.
export function keyTables(bound) {
  const shortcuts = {
    KeyP:'togglePause', Escape:'togglePause', Slash:'togglePause', KeyM:'toggleMusic', KeyV:'reset', KeyT:'face',
    [bound.reset]:'reset', [bound.face]:'face', [bound.hide]:'hide', [bound.photo]:'photo'
  }
  const actions = {ControlLeft:'dive', ControlRight:'dive', [bound.grip]:'grip', [bound.jump]:'jump', [bound.dive]:'dive'}
  for (const code in actions) delete shortcuts[code]
  const directions = new Set([bound.forward, bound.back, bound.left, bound.right, bound.run,
    'KeyC', 'ShiftRight', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'])
  return {shortcuts, actions, directions}
}

// What a key is called on its cap: KeyW → W, ShiftLeft → Shift.
export function keyName(code) {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3)
  if (/^Digit\d$/.test(code)) return code.slice(5)
  const names = {Space:'Space', ShiftLeft:'Shift', ShiftRight:'Right Shift', ControlLeft:'Ctrl', ControlRight:'Right Ctrl',
    ArrowUp:'↑', ArrowDown:'↓', ArrowLeft:'←', ArrowRight:'→', Enter:'Enter', Backspace:'Backspace', CapsLock:'Caps Lock'}
  return names[code] ?? code.replace(/^(Numpad|Bracket|Key)/, '')
}
