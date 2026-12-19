import test from 'node:test'
import assert from 'node:assert/strict'
import {fpsCounter} from '../src/fps.js'

// A stand-in for the page: a body that takes one element, and a storage.
function page(saved){
  const items=new Map(saved?[['swing-fps',saved]]:[])
  const storage=()=>({getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v)})
  const body={children:[],append(el){this.children.push(el)}}
  const doc={body,createElement:()=>({hidden:false,textContent:'',setAttribute(){}})}
  return {items,storage,doc,body}
}

test('the FPS counter is off by default and adds nothing to the page',()=>{
  const p=page()
  const fps=fpsCounter(p)
  assert.equal(fps.on,false)
  fps.frame(1/60)
  assert.equal(p.body.children.length,0)
})

test('turned on, it shows the rate of drawn frames and is kept',()=>{
  const p=page()
  const fps=fpsCounter(p)
  fps.toggle()
  assert.equal(p.items.get('swing-fps'),'on')
  for(let i=0;i<31;i++)fps.frame(1/60)
  assert.equal(fps.text,'60 FPS')
  fps.toggle()
  assert.equal(p.body.children[0].hidden,true)
  assert.equal(fpsCounter(page('on')).on,true)
})
