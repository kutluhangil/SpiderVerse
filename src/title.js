// The title page: the game's own cover, over the city while it loads.
// Four pages of a comic: the heroes, the cities, the controls and the
// settings, turned like pages; Play starts the game once the city is in.
// A link straight into play (?play, a course link) and a capture build
// pass it by, as does the reload after a city is picked here. Its look is
// title.css, brought in by screen.css.
import {createGlobe} from './globe.js'
import {turntable} from './turntable.js'
import {missionStore} from './game/missions/machine.js'
import {BINDINGS,DEFAULT_KEYS,loadKeys,saveKeys,clashes,fixed,keyName} from './game/input/keys.js'

const SKIP = 'swing-title-skip'
const PAGES = [['heroes','Heroes'],['cities','Cities'],['controls','Controls'],['settings','Settings']]
// The keyboard column from the player's keys (game/input/keys.js).
const CONTROLS = k => [
  ['Move',[k.forward,k.left,k.back,k.right].map(keyName).join(' '),'Left stick'],
  ['Look','Mouse or arrow keys','Right stick'],
  ['Swing',`${keyName(k.grip)} (hold)`,'R2 / RT (hold)'],
  ['Sprint',keyName(k.run),'R2 / RT on the ground'],
  ['Jump · wall kick',keyName(k.jump),'× / A'],
  ['Zip to point',`${keyName(k.jump)} in the air`,'L2 + R2 / LT + RT'],
  ['Glide',`${keyName(k.jump)} held, falling`,'Hold × / A'],
  ['Slingshot',`${keyName(k.grip)} + ${keyName(k.back)} on a roof`,'R2 / RT + stick back'],
  ['Dive',`${keyName(k.dive)} or Ctrl`,'L3 or ○ / LS or B'],
  ['Next checkpoint',`${keyName(k.face)} or T`,'R3 / RS'],
  ['Zoom','Mouse wheel','L1 · R1 / LB · RB'],
  ['Photo · hide HUD',`${keyName(k.photo)} · ${keyName(k.hide)}`,''],
  ['Restart',keyName(k.reset),'Create / View'],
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

// The misprint: the name's two colour plates and the hero's panel follow
// the pointer. A fast move pulls the plates apart along it, like a press
// running out of register, and they settle back once the pointer rests;
// now and then the press slips on its own. With reduced motion they hold.
function misprint(page) {
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  let vx = 0, vy = 0, ox = 0, oy = 0, tx = 0, ty = 0, px = 0, py = 0, last = null, prev = 0, next = 2.5, live = !still, timer = 0
  const clamp = (v,m) => Math.max(-m,Math.min(m,v))
  function moved(e) {
    if (last) {
      const dt = Math.max(8,e.timeStamp-last.t)
      vx += (e.clientX-last.x)/dt*9
      vy += (e.clientY-last.y)/dt*9
    }
    last = {x:e.clientX,y:e.clientY,t:e.timeStamp}
    px = e.clientX/innerWidth-.5
    py = e.clientY/innerHeight-.5
  }
  function kick(strength = 1) {
    if (still) return
    page.style.setProperty('--slip',strength)
    page.classList.remove('slip')
    void page.offsetWidth
    page.classList.add('slip')
    clearTimeout(timer)
    timer = setTimeout(() => page.classList.remove('slip'),260)
  }
  function tick(now) {
    if (!live) return
    const dt = prev ? Math.min(.05,(now-prev)/1000) : 0
    prev = now
    const fade = Math.exp(-dt*7), ease = 1-Math.exp(-dt*12), drift = 1-Math.exp(-dt*4)
    vx *= fade; vy *= fade
    ox += (clamp(vx,26)-ox)*ease
    oy += (clamp(vy,26)-oy)*ease
    tx += (px-tx)*drift
    ty += (py-ty)*drift
    page.style.setProperty('--cx',ox.toFixed(2)+'px')
    page.style.setProperty('--cy',oy.toFixed(2)+'px')
    page.style.setProperty('--tx',tx.toFixed(3))
    page.style.setProperty('--ty',ty.toFixed(3))
    next -= dt
    if (next < 0) { kick(.6); next = 3+4*Math.random() }
    requestAnimationFrame(tick)
  }
  if (live) {
    page.addEventListener('pointermove',moved)
    requestAnimationFrame(tick)
  }
  return {kick, stop() { live = false; clearTimeout(timer) }}
}

// people: [{id,name,picture,about}], cities: [{name,label}], city and
// hero: the current ones, onHero(id): a hero was picked, onCity(name): Play
// in another city (the page reloads into it).
// calm(): the player asked for calmer motion (Motion comfort).
export function createTitle({people,cities,city,hero,onHero,onCity,calm = () => false,root = document.body}) {
  let chosen = {hero,city}, settings = null, resolve = null, loaded = 0, open = true
  const stage = el('div',{class:'title-stage'})
  const page = el('section',{id:'title',role:'dialog','aria-modal':'true','aria-labelledby':'title-name'},stage)
  // The name is printed three times, ink over two misregistered plates
  // that shift with the pointer's speed (chroma below).
  const masthead = el('header',{class:'title-mast'},
    // The name keeps its own casing in any language (i18n/: lang="tr" would
    // capitalise its i with a dot).
    el('h1',{id:'title-name','aria-label':'SpiderVerse',lang:'en'},
      el('span',{class:'chroma','data-text':'Spider','aria-hidden':'true',text:'Spider'}),
      el('span',{class:'chroma','data-text':'Verse','aria-hidden':'true',text:'Verse'})),
    el('p',{text:'Swing through thirteen cities painted like a comic, from sunrise to a stormy night.'}))
  const tabs = el('nav',{class:'title-tabs',role:'tablist','aria-label':'Title pages'})
  const pages = el('div',{class:'title-pages'})
  const side = el('div',{class:'title-side'},masthead,tabs,pages)

  // The hero in a panel of their own, tilting with the pointer.
  const face = el('img',{alt:'',class:'title-face'})
  const nameplate = el('span',{class:'chroma title-who'})
  const about = el('p',{class:'title-about'})
  const frame = el('figure',{class:'title-frame'},face,el('figcaption',{},nameplate,about))
  const pick = el('p',{class:'title-pick'})
  const play = el('button',{type:'button',class:'title-play',disabled:true})
  const footer = el('footer',{class:'title-go'},pick,play)
  stage.append(side,el('aside',{class:'title-hero'},frame,footer))
  const chroma = misprint(page)
  const still = () => calm() || matchMedia('(prefers-reduced-motion: reduce)').matches
  const turning = turntable(frame,face,{still})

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
    // The city's missions done in this browser (game/missions).
    const done = missionStore().done(c.name,[1,2,3].map(i => `${c.name}-${i}`))
    const card = el('button',{type:'button',class:'title-city','data-city':c.name,'aria-pressed':'false'},
      el('b',{text:place}),part ? el('span',{text:part}) : '',el('i',{class:'title-missions',text:`Missions ${done} / 3`}))
    card.onclick = () => { chosen.city = c.name; paint() }
    cityGrid.append(card)
  }
  // The globe above the list, for the pointer; the list stays for keys
  // and screen readers.
  const sphere = el('canvas',{class:'title-globe','aria-hidden':'true'})
  const globe = createGlobe(sphere,cities,{still:still(),onPick:name => { chosen.city = name; paint() }})
  panels.cities.append(sphere,cityGrid)

  // Controls: the keyboard and a gamepad, side by side.
  const rows = el('tbody')
  const table = el('table',{class:'title-keys'},
    el('thead',{},el('tr',{},el('th',{scope:'col',text:'Action'}),el('th',{scope:'col',text:'Keyboard & mouse'}),el('th',{scope:'col',class:'pad',text:'Gamepad'}))),
    rows)
  // The main keys, each a button: press it, then the new key. Two actions
  // on one key both light up red until one moves (title.css .clash).
  let bound = loadKeys(), waiting = null
  const rebind = el('div',{class:'title-rebind'})
  const back = el('button',{type:'button',class:'title-rebind-reset',text:'Default keys'})
  function paintKeys() {
    rows.replaceChildren(...CONTROLS(bound).map(([what,keys,pad]) =>
      el('tr',{},el('th',{scope:'row',text:what}),el('td',{text:keys}),el('td',{class:'pad',text:pad}))))
    const red = clashes(bound)
    rebind.replaceChildren(...BINDINGS.map(b => {
      const key = el('button',{type:'button',class:'title-key'+(red.has(b.id)?' clash':''),
        'aria-label':`Change the key for ${b.name}`,text:waiting === b.id ? 'Press a key…' : keyName(bound[b.id])})
      key.onclick = () => { waiting = b.id; paintKeys(); rebind.querySelectorAll('.title-key')[BINDINGS.indexOf(b)]?.focus() }
      return el('label',{class:'title-bind'},el('span',{text:b.name}),key)
    }))
    back.disabled = BINDINGS.every(b => bound[b.id] === DEFAULT_KEYS[b.id])
  }
  function keep(next) {
    bound = next
    saveKeys(bound)
    // The game's controls read them again (game/controls.js).
    window.dispatchEvent(new Event('swing-keys'))
    paintKeys()
  }
  window.addEventListener('keydown',e => {
    if (!waiting) return
    e.preventDefault()
    e.stopImmediatePropagation()
    const id = waiting
    waiting = null
    if (e.code === 'Escape' || fixed(e.code)) return paintKeys()
    keep({...bound,[id]:e.code})
  },{capture:true})
  back.onclick = () => { waiting = null; keep({...DEFAULT_KEYS}) }
  paintKeys()
  panels.controls.append(table,
    el('p',{class:'title-note',text:'Click a key to change it. Two actions on one key light up red.'}),rebind,back,
    el('p',{class:'title-note',text:'Connect a DualSense or Xbox controller at any time: the pad column lights up and the menu follows the stick.'}))

  const settingList = el('div',{class:'title-grid settings'})
  panels.settings.append(settingList,el('p',{class:'title-note',text:'Every setting is also in the pause menu.'}))

  function paintSettings() {
    settingList.replaceChildren()
    if (!settings) {
      settingList.append(el('p',{class:'title-note',text:'Settings open as soon as the city has loaded.'}))
      return
    }
    // Two groups, each under its own small heading: Display, then Game.
    let group = null
    for (const s of settings) {
      if (s.group && s.group !== group) {
        group = s.group
        settingList.append(el('h3',{class:'title-group',text:group}))
      }
      const value = el('b',{text:title(s.get())})
      const button = el('button',{type:'button',class:'title-setting'},el('span',{text:s.label}),value)
      // A new value comes in with a short misprint slip (title.css).
      button.onclick = () => {
        s.run()
        value.textContent = title(s.get())
        value.classList.remove('slip')
        void value.offsetWidth
        value.classList.add('slip')
      }
      settingList.append(button)
    }
  }

  function paint() {
    for (const card of heroGrid.children) card.setAttribute('aria-pressed',String(card.dataset.hero === chosen.hero))
    for (const card of cityGrid.children) card.setAttribute('aria-pressed',String(card.dataset.city === chosen.city))
    const who = people.find(p => p.id === chosen.hero), where = cities.find(c => c.name === chosen.city)
    const place = where?.label.split(' — ')[0] ?? ''
    if (who && frame.dataset.hero !== who.id) {
      frame.dataset.hero = who.id
      face.src = who.picture
      turning.show(who.turn)
      nameplate.textContent = nameplate.dataset.text = who.name
      about.textContent = who.about ?? ''
      chroma.kick(1)
      frame.classList.remove('swap')
      void frame.offsetWidth
      frame.classList.add('swap')
    }
    if (globe.chosen !== chosen.city) globe.select(chosen.city,{animate:globe.chosen !== undefined})
    pick.textContent = place
    const moving = chosen.city !== city
    play.disabled = !moving && !resolve
    play.textContent = moving ? 'Go to '+place : resolve ? 'Play' : 'Loading '+Math.round(loaded*100)+'%'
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
    chroma.stop()
    globe.stop()
    turning.stop()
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
