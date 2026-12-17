// The title page: the game's own cover, over the city while it loads.
// Four pages of a comic: the heroes, the cities, the controls and the
// settings, turned like pages; Play starts the game once the city is in.
// A link straight into play (?play, a course link) and a capture build
// pass it by, as does the reload after a city is picked here. Its look is
// title.css, brought in by screen.css.

const SKIP = 'swing-title-skip'
const PAGES = [['heroes','Heroes'],['cities','Cities'],['controls','Controls'],['settings','Settings']]
const CONTROLS = [
  ['Move','W A S D','Left stick'],
  ['Look','Mouse or arrow keys','Right stick'],
  ['Swing','E (hold)','R2 / RT (hold)'],
  ['Sprint','Shift','R2 / RT on the ground'],
  ['Jump · wall kick','Space','× / A'],
  ['Zip to point','Space in the air','L2 + R2 / LT + RT'],
  ['Dive','Q or Ctrl','L3 or ○ / LS or B'],
  ['Next checkpoint','F or T','R3 / RS'],
  ['Zoom','Mouse wheel','L1 · R1 / LB · RB'],
  ['Photo · hide HUD','G · H',''],
  ['Restart','R','Create / View'],
  ['Pause','Esc or P','Options / Menu']
]
const title = word => String(word).replace(/^./,c => c.toUpperCase())

export function wantsTitle({search = location.search, linked = false, session = () => sessionStorage} = {}) {
  try {
    if (session().getItem(SKIP)) {
      session().removeItem(SKIP)
      return false
    }
  } catch { /* Private mode keeps nothing: show it. */ }
  // Framed in a post, the poster already asks for the tap that starts it.
  const framed = typeof window !== 'undefined' && (() => { try { return window.top !== window.self } catch { return true } })()
  return !linked && !framed && !new URLSearchParams(search).has('play')
}

const el = (tag,attrs = {},...kids) => {
  const node = document.createElement(tag)
  for (const [k,v] of Object.entries(attrs)) {
    if (k === 'text') node.textContent = v
    else if (v !== false && v != null) node.setAttribute(k,v === true ? '' : v)
  }
  node.append(...kids)
  return node
}

// people: [{id,name,picture}], cities: [{name,label}], city and hero: the
// current ones, onHero(id): a hero was picked, onCity(name): Play in
// another city (the page reloads into it).
export function createTitle({people,cities,city,hero,onHero,onCity,root = document.body}) {
  let chosen = {hero,city}, settings = null, resolve = null, loaded = 0, open = true
  const sheet = el('div',{class:'title-sheet'})
  const page = el('section',{id:'title',role:'dialog','aria-modal':'true','aria-labelledby':'title-name'},sheet)
  const masthead = el('header',{class:'title-mast'},
    el('h1',{id:'title-name',text:'SpiderVerse'}),
    el('p',{text:'Swing through thirteen cities painted like a comic.'}))
  const tabs = el('nav',{class:'title-tabs',role:'tablist','aria-label':'Title pages'})
  const pages = el('div',{class:'title-pages'})
  const face = el('img',{alt:'',class:'title-face'})
  const pick = el('p',{class:'title-pick'})
  const play = el('button',{type:'button',class:'title-play',disabled:true})
  const footer = el('footer',{class:'title-go'},face,pick,play)
  sheet.append(masthead,tabs,pages,footer)

  const panels = {}
  for (const [id,label] of PAGES) {
    tabs.append(el('button',{type:'button',role:'tab',id:'tab-'+id,'aria-controls':'page-'+id,'data-tab':id,text:label}))
    panels[id] = el('div',{class:'title-page',role:'tabpanel',id:'page-'+id,'aria-labelledby':'tab-'+id,hidden:true})
    pages.append(panels[id])
  }

  // Heroes: a card each, the portrait over the name.
  const heroGrid = el('div',{class:'title-grid heroes'})
  for (const p of people) {
    const card = el('button',{type:'button',class:'title-card','data-hero':p.id,'aria-pressed':'false'},
      el('img',{src:p.picture,alt:'',loading:'lazy'}),el('span',{text:p.name}))
    card.onclick = () => { chosen.hero = p.id; onHero?.(p.id); paint() }
    heroGrid.append(card)
  }
  panels.heroes.append(heroGrid)

  // Cities: one button each; the city in memory is marked.
  const cityGrid = el('div',{class:'title-grid cities'})
  for (const c of cities) {
    const [place,part] = c.label.split(' — ')
    const card = el('button',{type:'button',class:'title-city','data-city':c.name,'aria-pressed':'false'},
      el('b',{text:place}),part ? el('span',{text:part}) : '')
    card.onclick = () => { chosen.city = c.name; paint() }
    cityGrid.append(card)
  }
  panels.cities.append(cityGrid)

  // Controls: the keyboard and a gamepad, side by side.
  const table = el('table',{class:'title-keys'},
    el('thead',{},el('tr',{},el('th',{scope:'col',text:'Action'}),el('th',{scope:'col',text:'Keyboard & mouse'}),el('th',{scope:'col',class:'pad',text:'Gamepad'}))),
    el('tbody',{},...CONTROLS.map(([what,keys,pad]) => el('tr',{},el('th',{scope:'row',text:what}),el('td',{text:keys}),el('td',{class:'pad',text:pad})))))
  panels.controls.append(table,el('p',{class:'title-note',text:'Connect a DualSense or Xbox controller at any time: the pad column lights up and the menu follows the stick.'}))

  const settingList = el('div',{class:'title-grid settings'})
  panels.settings.append(settingList,el('p',{class:'title-note',text:'Every setting is also in the pause menu.'}))

  function paintSettings() {
    settingList.replaceChildren()
    if (!settings) {
      settingList.append(el('p',{class:'title-note',text:'Settings open as soon as the city has loaded.'}))
      return
    }
    for (const s of settings) {
      const button = el('button',{type:'button',class:'title-setting'},el('span',{text:s.label}),el('b',{text:title(s.get())}))
      button.onclick = () => { s.run(); paintSettings(); button.focus?.() }
      settingList.append(button)
    }
  }

  function paint() {
    for (const card of heroGrid.children) card.setAttribute('aria-pressed',String(card.dataset.hero === chosen.hero))
    for (const card of cityGrid.children) card.setAttribute('aria-pressed',String(card.dataset.city === chosen.city))
    const who = people.find(p => p.id === chosen.hero), where = cities.find(c => c.name === chosen.city)
    face.src = who?.picture ?? ''
    pick.textContent = (who?.name ?? '')+' · '+(where?.label.split(' — ')[0] ?? '')
    const moving = chosen.city !== city
    play.disabled = !moving && !resolve
    play.textContent = moving ? 'Go to '+(where?.label.split(' — ')[0] ?? '') : resolve ? 'Play' : 'Loading '+Math.round(loaded*100)+'%'
  }

  // Pages turn like a comic's; with reduced motion they only fade.
  let current = null
  function show(id) {
    if (id === current) return
    const was = current && panels[current]
    current = id
    for (const t of tabs.children) {
      const on = t.dataset.tab === id
      t.setAttribute('aria-selected',String(on))
      t.tabIndex = on ? 0 : -1
    }
    if (was) {
      was.classList.add('leaving')
      setTimeout(() => { was.hidden = true; was.classList.remove('leaving') },280)
    }
    panels[id].hidden = false
    panels[id].classList.remove('arriving')
    void panels[id].offsetWidth
    panels[id].classList.add('arriving')
    if (id === 'settings') paintSettings()
  }
  tabs.onclick = e => { const t = e.target.closest('[data-tab]'); if (t) show(t.dataset.tab) }

  play.onclick = () => {
    if (chosen.city !== city) {
      try { sessionStorage.setItem(SKIP,'1') } catch { /* Shows again: harmless. */ }
      onCity?.(chosen.city)
      return
    }
    if (!resolve) return
    close()
  }

  function close() {
    open = false
    page.classList.add('closing')
    document.body.classList.remove('titled')
    removeEventListener('keydown',keys,true)
    setTimeout(() => page.remove(),420)
    resolve({hero:chosen.hero})
  }

  // Arrow keys and the pad move between the nearest controls on screen.
  function focusables() {
    return [...page.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent && !b.closest('[hidden]'))
  }
  function move(dx,dy) {
    const list = focusables(), from = document.activeElement
    if (!list.includes(from)) return list[0]?.focus()
    const a = from.getBoundingClientRect(), ax = a.x+a.width/2, ay = a.y+a.height/2
    let best = null, score = Infinity
    for (const b of list) {
      if (b === from) continue
      const r = b.getBoundingClientRect(), x = r.x+r.width/2-ax, y = r.y+r.height/2-ay
      const along = x*dx+y*dy
      if (along <= 1) continue
      const s = along+2*Math.abs(x*dy-y*dx)
      if (s < score) { score = s; best = b }
    }
    best?.focus()
  }
  // While the page is open the game hears no keys.
  function keys(e) {
    const step = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
    if (step) { e.preventDefault(); move(...step) }
    e.stopPropagation()
  }
  addEventListener('keydown',keys,true)
  addEventListener('keyup',e => { if (open) e.stopPropagation() },true)

  // A gamepad: the stick or the pad moves, × / A presses, ○ / B goes to
  // the heroes, Options / Menu plays; L1 · R1 turn the pages.
  let held = {}, connected = false
  function poll() {
    if (!open) return
    const pad = [...(navigator.getGamepads?.() ?? [])].find(Boolean)
    if (pad && !connected) { connected = true; page.dataset.pad = ''; if (!current || current === 'heroes') show('controls') }
    if (pad) {
      const b = i => pad.buttons[i]?.pressed, x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0
      const now = {left:b(14)||x < -.6, right:b(15)||x > .6, up:b(12)||y < -.6, down:b(13)||y > .6, a:b(0), b:b(1), start:b(9), l:b(4), r:b(5)}
      const fresh = k => now[k] && !held[k]
      if (fresh('left')) move(-1,0)
      if (fresh('right')) move(1,0)
      if (fresh('up')) move(0,-1)
      if (fresh('down')) move(0,1)
      if (fresh('a')) document.activeElement?.closest('#title') && document.activeElement.click()
      if (fresh('b')) show('heroes')
      if (fresh('start') && !play.disabled) play.click()
      const order = PAGES.map(p => p[0]), at = order.indexOf(current)
      if (fresh('l')) show(order[(at+order.length-1)%order.length])
      if (fresh('r')) show(order[(at+1)%order.length])
      held = now
    }
    requestAnimationFrame(poll)
  }
  requestAnimationFrame(poll)

  root.append(page)
  document.body.classList.add('titled')
  show('heroes')
  paint()
  play.focus?.()

  return {
    get open() { return open },
    progress(v) { loaded = Math.max(loaded,v); if (!resolve) paint() },
    // The city is in: Play can start it. settings: [{label,get,run}].
    ready(list) {
      settings = list
      if (current === 'settings') paintSettings()
      return new Promise(done => {
        resolve = done
        paint()
        if (document.activeElement === document.body || !document.activeElement) play.focus()
      })
    }
  }
}
