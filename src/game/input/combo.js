// The style chain on screen (game/combo.js): while a chain runs, its
// multiplier, its points and its last moves at the lower left; when it is
// banked, the score pops and, if it beats the city's best, says so. The
// best chain of each city is kept in this browser.
const KEY = 'swing-best-combo'

function bests() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} }
}

export function comboHud(city) {
  const root = document.createElement('aside')
  root.className = 'ink-combo'
  root.setAttribute('aria-live', 'polite')
  root.innerHTML = '<b class="mult"></b><span class="points"></span><span class="moves"></span><span class="banked"></span>'
  document.body.append(root)
  const [mult, points, moves, banked] = root.children
  let shown = '', timer = 0

  return {
    // chain: the running combo; hidden: the game's own UI is off or paused.
    show(chain, hidden) {
      const live = chain.moves > 0 && !hidden
      root.classList.toggle('live', live)
      if (!live) return
      const text = chain.mult+'|'+chain.points+'|'+chain.last.join()
      if (text === shown) return
      shown = text
      mult.textContent = '×'+chain.mult
      points.textContent = chain.points.toLocaleString('en-US')
      moves.textContent = chain.last.join(' · ')
    },
    bank({score}) {
      const all = bests()
      const best = score > (all[city] ?? 0)
      if (best) {
        all[city] = score
        try { localStorage.setItem(KEY, JSON.stringify(all)) } catch {}
      }
      flash('+'+score.toLocaleString('en-US')+(best ? ' · CITY BEST' : ''))
    },
    // A line of its own in the same place, such as a page found.
    note(text) {
      flash(text)
    },
    best: () => bests()[city] ?? 0
  }

  function flash(text) {
    banked.textContent = text
    root.classList.remove('bank')
    void root.offsetWidth
    root.classList.add('bank')
    clearTimeout(timer)
    timer = setTimeout(() => root.classList.remove('bank'), 1600)
    shown = ''
  }
}
