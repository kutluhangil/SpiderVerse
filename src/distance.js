// How far the city is drawn, kept in this browser. Standard is the game as
// it was made; Far and Max stream the island's blocks, their outlines and
// the trees out further and thin the air to match, so the extra city is
// seen rather than lost in the haze. A phone starts on Standard, a computer
// on Far. The choice is read as a city loads (island/index.js): changing it
// reloads the city.
//   reach    blocks drawn in full (m)
//   mid      the facades' ornament tier (m)
//   far      regions drawn as outlines (m)
//   trees    multiplier on how far trees stand
//   camera   the far plane of the view (m)
//   send     multiplier on the bytes sent to the card per frame
//   air      multiplier on the thickness of the air
export const DISTANCES = {
  standard:{reach:760,mid:400,far:2400,trees:1,camera:7800,send:1,air:1},
  far:{reach:1100,mid:550,far:3400,trees:750/460,camera:9000,send:1.5,air:.72},
  max:{reach:1500,mid:700,far:4500,trees:1000/460,camera:12000,send:2,air:.55}
}
// KEY holds the player's own choice; FIT the furthest this device has
// kept up with, which lowers only the choice made for them.
const KEY = 'swing-distance', FIT = 'swing-distance-fit', ORDER = Object.keys(DISTANCES)

const store = storage => { try { return storage() } catch { return null } }

export function viewDistance({low = false, storage = () => localStorage} = {}) {
  const saved = store(storage)?.getItem(KEY), fit = store(storage)?.getItem(FIT)
  const chosen = !!DISTANCES[saved]
  const name = chosen ? saved : low ? 'standard' : DISTANCES[fit] ? fit : 'far'
  return {
    name,
    chosen,
    ...DISTANCES[name],
    // The frame rate stayed low with nothing else to shed: unless the
    // player chose this distance, the city's next load draws one step less.
    // Returns the step taken, or null.
    lower() {
      const at = ORDER.indexOf(name)
      if (chosen || at <= 0) return null
      try { store(storage)?.setItem(FIT,ORDER[at-1]) } catch { return null }
      return ORDER[at-1]
    },
    // The next choice, kept for the city's next load.
    next() {
      const following = ORDER[(ORDER.indexOf(name)+1)%ORDER.length]
      try { store(storage)?.setItem(KEY,following) } catch { /* This page only. */ }
      return following
    }
  }
}
