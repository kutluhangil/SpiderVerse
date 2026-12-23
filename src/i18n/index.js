// The interface in English or Turkish. The game writes its interface in
// English; in Turkish, every text it puts on the page (text and the
// aria-label, title and placeholder a screen reader hears) is swapped for
// its translation where it lands, now and whenever it changes. The choice
// follows the browser's language until one is picked (swing-lang, ?lang=).
import { en } from './en.js'
import { tr } from './tr.js'

export const LANGS = { en, tr }
export const LANG_KEY = 'swing-lang'
export const LANG_NAMES = { en: 'English', tr: 'Türkçe' }
const ATTRIBUTES = ['aria-label', 'title', 'placeholder']

export function chooseLang({ storage = () => globalThis.localStorage, language = globalThis.navigator?.language,
  search = globalThis.location?.search } = {}) {
  const asked = new URLSearchParams(search ?? '').get('lang')
  if (asked in LANGS) return asked
  try {
    const kept = storage()?.getItem(LANG_KEY)
    if (kept in LANGS) return kept
  } catch { /* No storage: the browser's language. */ }
  return /^tr\b/i.test(language ?? '') ? 'tr' : 'en'
}

export function keepLang(lang, storage = () => globalThis.localStorage) {
  try { storage().setItem(LANG_KEY, lang) } catch { /* This page only. */ }
}

const escape = text => text.replace(/[.*+?^$()|[\]\\]/g, '\\$&')

// text → its translation, or null when the dictionary has none. A key with
// {0}, {1} … matches any filling; the fillings are translated in turn.
export function translator(dict) {
  const exact = new Map(), patterns = []
  for (const [key, value] of Object.entries(dict)) {
    if (!/\{\d\}/.test(key)) { exact.set(key, value); continue }
    const order = [...key.matchAll(/\{(\d)\}/g)].map(m => +m[1])
    const pattern = new RegExp('^' + escape(key).replace(/\\?\{\d\\?\}/g, '(.+?)') + '$')
    patterns.push({ pattern, order, value })
  }
  function translate(text, depth = 0) {
    if (exact.has(text)) return exact.get(text)
    if (depth > 2) return null
    for (const { pattern, order, value } of patterns) {
      const found = pattern.exec(text)
      if (!found) continue
      const parts = order.map((_, i) => found[i + 1])
      return value.replace(/\{(\d)\}/g, (_, n) => {
        const part = parts[order.indexOf(+n)]
        return translate(part, depth + 1) ?? part
      })
    }
    return null
  }
  return translate
}

// One text node or one element's spoken attributes, in place.
function swapText(node, translate) {
  const raw = node.nodeValue, text = raw.trim()
  if (!text || !/[A-Za-z]/.test(text)) return
  const out = translate(text)
  if (out != null && out !== text) node.nodeValue = raw.replace(text, out)
}
function swapAttributes(el, translate) {
  for (const name of ATTRIBUTES) {
    const value = el.getAttribute?.(name)
    if (!value) continue
    const out = translate(value.trim())
    if (out != null && out !== value) el.setAttribute(name, out)
  }
}
function swapAll(root, translate) {
  if (root.nodeType === 3) return swapText(root, translate)
  if (root.nodeType !== 1) return
  if (/^(SCRIPT|STYLE|TEXTAREA)$/.test(root.tagName)) return
  swapAttributes(root, translate)
  for (const el of root.querySelectorAll('*')) swapAttributes(el, translate)
  const doc = root.ownerDocument
  const walker = doc.createTreeWalker(root, 4, {
    acceptNode: n => /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentElement?.tagName) ? 2 : 1
  })
  while (walker.nextNode()) swapText(walker.currentNode, translate)
}

// Translates root now, then watches it. English needs nothing.
export function localize(root, lang) {
  const dict = LANGS[lang]
  if (!root || lang === 'en' || !dict) return null
  const translate = translator(dict)
  swapAll(root, translate)
  root.ownerDocument.documentElement.lang = lang
  const watch = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') swapText(record.target, translate)
      else if (record.type === 'attributes') swapAttributes(record.target, translate)
      else for (const node of record.addedNodes) swapAll(node, translate)
    }
  })
  watch.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTES })
  return { translate, stop: () => watch.disconnect() }
}
