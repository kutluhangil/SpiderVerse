import assert from 'node:assert/strict'
import test from 'node:test'
import {DynamicDrawUsage,MeshBasicMaterial,PerspectiveCamera,Scene} from 'three'
import {corners,WALK} from '../src/world/manhattan/roads/pavement.js'

test('both crossing levels have their final colour layout before first visibility',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(60,1,.1,500)
  let draw
  corners({scene,solid(){},tick(fn){draw=fn}},new MeshBasicMaterial(),[[0,0,0,0xff0000]])
  const colors=scene.children.map(mesh=>mesh.instanceColor)
  for(const attr of colors)assert.equal(attr.usage,DynamicDrawUsage)
  for(const [level,z] of [20,200,20].entries()){
    camera.position.set(2,WALK+2,z)
    camera.updateMatrixWorld()
    draw(0,0,camera)
    const at=level%2,mesh=scene.children[at]
    assert.equal(mesh.count,1)
    assert.equal(scene.children[1-at].count,0)
    assert.equal(mesh.instanceColor,colors[at])
    assert.deepEqual([...mesh.instanceColor.array],[1,0,0])
  }
})
