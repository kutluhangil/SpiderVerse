// Each world city reads as itself: its own crown colours, facade districts,
// fire escapes and roofs, while Manhattan keeps the home map's exactly.
import test from 'node:test'
import assert from 'node:assert/strict'
import {configureCity,treeHues,cityDistrict,fireEscapes,cityRoofs} from '../src/island/theme.js'
import {hues} from '../src/world/trees.js'

test('Manhattan keeps its autumn, districts, escapes and attics',()=>{
  configureCity(null)
  assert.equal(treeHues(),null)
  for (const d of ['docks','opera','parade','exchange','park']) assert.equal(cityDistrict(d,7),d)
  assert.equal(fireEscapes(),1)
  assert.equal(cityRoofs(),null)
})

test('every world city palette fills the home map slots',()=>{
  for (const theme of ['istanbul','tokyo','paris','netherlands','germany','dubai','london','hongkong']) {
    configureCity({id:theme,theme})
    const own = treeHues()
    assert.equal(own.length,hues.length,theme)
    for (const c of own) assert(c.length === 3 && c.every(v => v > 0 && v < 1.5),theme)
  }
  configureCity({id:'chicago',theme:'chicago'})
  assert.equal(treeHues(),null)
  assert.equal(fireEscapes(),1)
})

test('Paris: stone and mansards, no fire escapes; Tokyo: no brick docks',()=>{
  configureCity({id:'paris',theme:'paris'})
  assert.equal(fireEscapes(),0)
  assert.equal(cityRoofs(),'mansard')
  for (let id = 0; id < 12; id++) assert.notEqual(cityDistrict('docks',id),'docks')
  configureCity({id:'tokyo',theme:'tokyo'})
  for (let id = 0; id < 12; id++) assert.notEqual(cityDistrict('docks',id),'docks')
  assert.equal(cityRoofs(),null)
  configureCity(null)
})
