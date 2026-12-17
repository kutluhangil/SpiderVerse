// Faz 12: rain and thunder are made from noise and wired without a recording.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createWeatherSound } from '../src/sound/weather.js'

// Just enough of a Web Audio context to follow the graph.
function fakeContext() {
  const made = {sources:0, started:0, stopped:0}
  const param = v => ({value:v, setTargetAtTime(x){ this.value = x }})
  const node = extra => ({connect(n){ return n }, disconnect(){}, ...extra})
  return {made, sampleRate:8000, currentTime:0,
    createBuffer(ch,len){ const data = Array.from({length:ch},() => new Float32Array(len)); return {getChannelData:c => data[c]} },
    createBufferSource(){ made.sources++; return node({start(){ made.started++ }, stop(){ made.stopped++ }}) },
    createBiquadFilter(){ return node({frequency:param(0), Q:param(1), type:''}) },
    createGain(){ return node({gain:param(1)}) }}
}

test('rain starts with the rain, follows how hard it falls and stops when dry', () => {
  const ctx = fakeContext(), out = {}, voice = createWeatherSound()
  voice.update(ctx,out,0)
  assert.equal(ctx.made.sources,0,'nothing is made while it is dry')
  voice.update(ctx,out,.8)
  assert.equal(ctx.made.started,2,'a hiss and a patter')
  voice.update(ctx,out,.8)
  assert.equal(ctx.made.sources,2,'made once')
  voice.update(ctx,{},.8)
  assert.equal(ctx.made.stopped,2,'a new output rebuilds it')
  voice.stop()
  assert.equal(ctx.made.stopped,4)
})

test('thunder is a rumble shaped once per strike', () => {
  const ctx = fakeContext(), voice = createWeatherSound()
  voice.thunder(ctx,{},() => .1)
  voice.thunder(ctx,{},() => .9)
  assert.equal(ctx.made.started,2)
})
