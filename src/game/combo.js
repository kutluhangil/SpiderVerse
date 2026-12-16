// The style chain: swings, wall runs, vaults, dives, flips and long flights
// strung together without touching the ground score points, and the longer
// the chain the higher its multiplier. Half a second on the ground, or in
// the water, banks it. It only watches the motor and the figure's picked
// tricks (player/feats.js); nothing here changes the flight or the clock.

const NAMES = {flip:'Flip', front:'Front Flip', back:'Back Flip', twist:'Twist', barrel:'Barrel Roll'}
const SETTLE = .5
const FLIGHT = 4
// Each move's points; a swing also earns two points per metre a second.
export const POINTS = {swing:100, wall:150, vault:80, dive:200, trick:250, flight:150}

// The multiplier for a chain of n moves: x1, then one more every two moves, up to x10.
export const multiplier = n => n < 1 ? 1 : Math.min(10, 1+Math.floor((n-1)/2))

// bank({score,moves,mult}): a chain of two moves or more, as it is banked.
export function combo({bank = () => {}} = {}) {
  let moves = [], points = 0, was = 'ground', settled = 0, aloft = 0, flown = false, dived = false, seen = null

  function add(name, value) {
    moves.push(name)
    points += value
  }

  function end() {
    if (moves.length >= 2) bank({score:points*multiplier(moves.length), moves:moves.length, mult:multiplier(moves.length)})
    moves = []
    points = 0
    flown = false
  }

  // a: the motor's action; dt: seconds; feats: the figure's trick count.
  function step(a, dt, feats) {
    if (!a) return
    if (seen === null) seen = feats.count
    const {mode, velocity} = a
    const speed = Math.hypot(velocity.x, velocity.y, velocity.z)
    const air = mode === 'air' || mode === 'jump'
    if (mode === 'swing' && was !== 'swing') add('Swing', POINTS.swing+Math.round(speed*2))
    if (mode === 'wall' && was !== 'wall') add('Wall Run', POINTS.wall)
    if (mode === 'vault' && was !== 'vault') add('Vault', POINTS.vault)
    const diving = !!a.dive && air && velocity.y < -24
    if (diving && !dived && speed > 40) add('Dive', POINTS.dive)
    dived = diving
    // A trick counts inside a chain, not as one from a standing start.
    if (feats.count !== seen) {
      seen = feats.count
      if (moves.length) add(NAMES[feats.last] ?? 'Trick', POINTS.trick)
    }
    aloft = air || mode === 'swing' ? aloft+dt : 0
    if (aloft > FLIGHT && !flown) {
      add('Big Air', POINTS.flight)
      flown = true
    }
    if (!aloft) flown = false
    settled = mode === 'ground' || mode === 'land' || mode === 'swim' ? settled+dt : 0
    if (settled > SETTLE && moves.length) end()
    was = mode
  }

  // A reset or a teleport drops the chain unbanked.
  function cancel() {
    moves = []
    points = 0
    was = 'ground'
    settled = aloft = 0
    flown = dived = false
  }

  return {
    step, cancel,
    get moves() { return moves.length },
    get last() { return moves.slice(-3) },
    get points() { return points },
    get mult() { return multiplier(moves.length) }
  }
}
