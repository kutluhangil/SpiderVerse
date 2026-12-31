import test from 'node:test'
import assert from 'node:assert/strict'
import {createHud} from '../src/hud.js'

test('the diagnostic HUD reports separate play minutes and interrupted runs',t=>{
  const reports=[],canvas=new EventTarget()
  t.mock.method(console,'info',(_,row)=>reports.push(JSON.parse(row)))
  const before=globalThis.document
  t.after(()=>{if(before===undefined)delete globalThis.document;else globalThis.document=before})
  globalThis.document={createElement:()=>({setAttribute(){},style:{}}),body:{append(){}}}
  const quality={name:'lean',scale:1}
  const hud=createHud(quality,{domElement:canvas,info:{render:{triangles:0}}},{peak:60})
  let time=0
  for(let minute=1;minute<=15;minute++){
    const rate=minute===15?30:60
    if(minute===15)Object.assign(quality,{name:'bare',scale:.75})
    for(let i=0;i<60*rate;i++)hud.frame(1/rate,time+=1000/rate)
  }
  assert.equal(reports.length,15)
  assert.equal(reports[0].fps,60)
  assert.deepEqual(reports[14],{minute:15,seconds:60,fps:30,quality:'bare',scale:.75,contextLost:false})
  canvas.dispatchEvent(new Event('webglcontextlost'))
  assert.equal(reports[15].contextLost,true)
  assert.equal(reports[15].fps,null)
})
