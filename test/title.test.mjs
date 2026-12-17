// Faz 14: when the title page shows.
import test from 'node:test'
import assert from 'node:assert/strict'

import { wantsTitle } from '../src/title.js'

const session = (start = {}) => { const m = new Map(Object.entries(start)); return () => ({getItem:k => m.get(k) ?? null, removeItem:k => m.delete(k)}) }

test('the title shows unless a link plays straight in', () => {
  assert.equal(wantsTitle({search:'',session:session()}),true)
  assert.equal(wantsTitle({search:'?map=paris',session:session()}),true)
  assert.equal(wantsTitle({search:'?map=paris&play',session:session()}),false)
  assert.equal(wantsTitle({search:'',linked:true,session:session()}),false)
})

test('a city picked on the title page opens straight into play, once', () => {
  const s = session({'swing-title-skip':'1'})
  assert.equal(wantsTitle({search:'',session:s}),false)
  assert.equal(wantsTitle({search:'',session:s}),true)
})
