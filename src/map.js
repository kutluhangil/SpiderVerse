// Which city the page builds: the player's last, kept in this browser, else
// Manhattan, which is also what a browser that keeps nothing gets. The
// address names it only in a link to a course a player made, whose city it
// is (#c=..., game/courses/code.js). A capture build alone takes ?map= (its
// tools and the film pick a city with it), and with ?proof and no map keeps
// Sunset City, the city its tools were made for. Changing city reloads the
// page, so only one city is ever in memory.
import { CITY_LIST, CITY_BY_CODE, isStreamCity } from './cities/registry.js'

const key = 'swing-map'
export const cities = CITY_LIST.map(({ name, label }) => ({ name, label }))
const names = cities.map(c=>c.name)
const capture = () => typeof __CAPTURE__ !== 'undefined' && !!__CAPTURE__
const here = () => typeof location === 'undefined' ? '' : location.search
const fragment = () => typeof location === 'undefined' ? '' : location.hash
// The city of a course in a link: its first letter, `#c=1m.`, `#c=1s.`, `#c=1i.`, etc.
const course = /^#c=1([a-z])\./
export const linkedMap = (hash=fragment()) => CITY_BY_CODE[course.exec(hash)?.[1]] ?? null

export function chosenMap(search=here(),hash=fragment()) {
  try {
    const asked = new URLSearchParams(search)
    if (names.includes(asked.get('map'))) return asked.get('map')
    if (linkedMap(hash)) return linkedMap(hash)
    const stored = typeof localStorage === 'undefined' ? null : localStorage.getItem(key)
    if (names.includes(stored)) return stored
    return capture() && asked.has('proof') ? 'sunset' : 'manhattan'
  } catch {
    return 'manhattan'
  }
}

// Keep the city the page was opened in as the player's last.
export function remember(name=mapName) {
  try { localStorage.setItem(key,name) } catch {}
}

// The address to reload into a city: this page's own, with no city in it,
// nor a course from a link, which belongs to its own city. A capture page
// that was given ?map= has it changed to the new city.
export function cityAddress(name,href=location.href) {
  const url = new URL(href)
  if (capture() && url.searchParams.has('map')) url.searchParams.set('map',name)
  else url.searchParams.delete('map')
  if (course.test(url.hash)) url.hash = ''
  return url.href
}

export function chooseMap(name) {
  if (!names.includes(name) || name === mapName) return
  remember(name)
  const next = cityAddress(name)
  if (next === location.href) location.reload()
  else location.replace(next)
}

export const mapName = chosenMap()
export const island = isStreamCity(mapName)
export const cityName = (name=mapName)=>cities.find(c=>c.name === name)?.label ?? ''
