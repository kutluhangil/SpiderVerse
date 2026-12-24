// The boards a run races on, by the physics it was set on. From 2.7 on,
// with its glide and slingshot, the movement has boards of its own: the
// course's day and all-time boards named with "~2.7" after them. Earlier
// physics, or none, keeps the classic boards. No imports: the Worker and
// the game both read it.
export function laneOf(physics) {
  const [major,minor] = String(physics ?? '').split('.').map(Number)
  return major > 2 || major === 2 && minor >= 7 ? '~'+major+'.'+minor : ''
}
// Every lane there has been, the classic one first. A new physics adds its
// own: a browser counts once among a course's finishers whichever it is on.
export const LANES = ['','~2.7']
