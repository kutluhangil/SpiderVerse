// The interface in English and Turkish (i18n/), and the keys a player can
// change (game/input/keys.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {en} from '../src/i18n/en.js'
import {tr} from '../src/i18n/tr.js'
import {chooseLang,translator} from '../src/i18n/index.js'
import {SETTINGS} from '../src/game/input/menu.js'
import {people} from '../src/player/people/index.js'
import {CITY_LIST} from '../src/cities/registry.js'
import {BINDINGS,DEFAULT_KEYS,KEYS_KEY,loadKeys,saveKeys,clashes,keyName,keyTables} from '../src/game/input/keys.js'

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8')
const toTr = translator(tr)

test('both dictionaries have the same keys, and every Turkish text is filled in',()=>{
  assert.deepEqual(Object.keys(tr).sort(),Object.keys(en).sort())
  for (const [key,value] of Object.entries(tr)) {
    assert(value.trim(),key)
    // The same blanks to fill, in both.
    assert.deepEqual((value.match(/\{\d\}/g)??[]).sort(),(key.match(/\{\d\}/g)??[]).sort(),key)
  }
})

test('the interface\'s own texts are all in the dictionary',()=>{
  const texts = new Set()
  // The pause menu: each setting's word and full name.
  for (const s of SETTINGS) { texts.add(s.name); if (s.label) texts.add(s.label) }
  // Buttons, labels and notes written into the markup of the title page,
  // the controls, the menu, the missions and the leaderboard.
  const files = ['src/title.js','src/game/input/overlay.js','src/game/input/menu.js','src/game/missions/index.js','src/game/routes/panel.js']
  for (const file of files) {
    const src = read(file)
    for (const m of src.matchAll(/text:'([^'${}]*[a-z][^'${}]*)'/g)) texts.add(m[1])
    for (const m of src.matchAll(/button\('[a-z]+','([^']+)'/g)) texts.add(m[1])
    for (const m of src.matchAll(/<span(?: [^>]*)?>(?:\$\{key\('[^']*'\)\} )?([A-Z][A-Za-z ·/]+)<\/span>/g)) texts.add(m[1].trim())
  }
  // The heroes' lines and every mission's title and brief.
  for (const p of people) texts.add(p.about)
  for (const c of CITY_LIST) {
    const src = read('src/cities/missions/'+c.name+'.js')
    for (const m of src.matchAll(/(?:title|brief):'((?:[^'\\]|\\.)*)'/g)) texts.add(m[1].replace(/\\'/g,"'"))
  }
  // The game's name, set in two halves on the title, stays as it is.
  for (const name of ['Spider','Verse']) texts.delete(name)
  const missing = [...texts].filter(t => toTr(t) == null)
  assert.deepEqual(missing,[])
  assert(texts.size > 130,'found '+texts.size)
})

test('a text with parts filled in is translated, its parts too',()=>{
  assert.equal(toTr('Missions 2 / 3'),'Görevler 2 / 3')
  assert.equal(toTr('Space in the air'),'Havada Boşluk')
  assert.equal(toTr('Baguette at Speed — done'),'Hızlı Baget — tamam')
  assert.equal(toTr('Weather: Storm'),'Hava: Fırtına')
  assert.equal(toTr('Paris'),null)
})

test('the language follows the browser until one is picked',()=>{
  const none = () => ({getItem:()=>null})
  assert.equal(chooseLang({storage:none,language:'tr-TR',search:''}),'tr')
  assert.equal(chooseLang({storage:none,language:'de-DE',search:''}),'en')
  assert.equal(chooseLang({storage:()=>({getItem:()=>'en'}),language:'tr-TR',search:''}),'en')
  assert.equal(chooseLang({storage:none,language:'en-US',search:'?lang=tr'}),'tr')
})

function storage() {
  const map = new Map()
  return () => ({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k),map})
}

test('a changed key is kept, and only what differs from the defaults',()=>{
  const s = storage()
  assert.deepEqual(loadKeys(s),DEFAULT_KEYS)
  saveKeys({...DEFAULT_KEYS,grip:'KeyJ',jump:'KeyK'},s)
  assert.deepEqual(JSON.parse(s().map.get(KEYS_KEY)),{grip:'KeyJ',jump:'KeyK'})
  // As after a reload.
  assert.equal(loadKeys(s).grip,'KeyJ')
  saveKeys({...DEFAULT_KEYS},s)
  assert.equal(s().map.has(KEYS_KEY),false)
  // The menu keys cannot be taken.
  s().setItem(KEYS_KEY,JSON.stringify({jump:'Escape'}))
  assert.equal(loadKeys(s).jump,'Space')
})

test('two actions on one key both show red, and the game reads the new keys',()=>{
  assert.deepEqual([...clashes({...DEFAULT_KEYS,dive:'KeyE'})].sort(),['dive','grip'])
  assert.equal(clashes(DEFAULT_KEYS).size,0)
  const {actions,shortcuts,directions} = keyTables({...DEFAULT_KEYS,grip:'KeyJ',forward:'KeyI',photo:'KeyO'})
  assert.equal(actions.KeyJ,'grip')
  assert.equal(actions.KeyE,undefined)
  assert(directions.has('KeyI') && !directions.has('KeyW'))
  assert.equal(shortcuts.KeyO,'photo')
  assert.equal(shortcuts.Escape,'togglePause')
  assert.equal(keyName('KeyW'),'W')
  assert.equal(keyName('ShiftLeft'),'Shift')
  assert.equal(BINDINGS.length,new Set(BINDINGS.map(b=>b.id)).size)
})
