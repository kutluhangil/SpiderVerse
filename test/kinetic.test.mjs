// What moves in the picture (Plan 4, phase 38): the slingshot's lines, the
// marks of the feet and the strokes of a chain. They watch the motor and
// never write to it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3,Vector4,Scene,DstAlphaFactor,OneFactor} from 'three'
import {createSling} from '../src/game/fiber/sling.js'
import {createNib} from '../src/game/fiber/nib.js'
import {createScuffs} from '../src/player/scuff.js'
import {look} from '../src/render/look.js'

const frozen=action=>new Proxy(action,{set(){throw Error('the action is only read')}})
const motorOf=(action,extra={})=>({position:new Vector3(0,10,0),velocity:new Vector3(),action:frozen(action),
  cast:(a,b)=>a.distanceTo(b),...extra})

function rig(){
  const lines=[],splashes=[]
  let line
  const nib={begin(){line=[]},point(p,radius){line.push({p:p.clone(),radius})},end(){lines.push(line)}}
  const marks={splash:at=>splashes.push(at.clone()),flick(){}}
  const camera=new PerspectiveCamera()
  camera.position.set(0,11,5)
  camera.lookAt(0,11,0)
  camera.updateMatrixWorld()
  return {lines,splashes,camera,sling:createSling(nib,marks),
    player:{wrists:[new Vector3(.3,11,0),new Vector3(-.3,11,0)]}}
}
const thickest=line=>Math.max(...line.map(p=>p.radius))

test('the slingshot draws two lines that thin and straighten as it is drawn',()=>{
  const {lines,splashes,camera,sling,player}=rig()
  // A street eight metres wide on either side.
  const cast=(a,b)=>{
    const l=a.distanceTo(b),x=Math.abs(b.x-a.x)
    return x>8?l*8/x:l
  }
  sling.step(0,1/60,motorOf({sling:0},{cast}),player,camera,[1,1,1])
  assert.equal(lines.length,0,'nothing is drawn before it is pulled')
  let first
  for(let i=1;i<=48;i++){
    lines.length=0
    sling.step(i/60,1/60,motorOf({sling:i/48},{cast}),player,camera,[1,1,1])
    if(i===10)first=lines.map(thickest)
  }
  assert.equal(lines.length,2,'one line from each hand')
  assert.equal(splashes.length,2,'each hold is splashed once')
  assert.ok(splashes[0].x*splashes[1].x<0,'the holds are on the two sides')
  lines.forEach((l,i)=>assert.ok(thickest(l)<.6*first[i],'thinner when it is ready'))
  const mid=lines[0][18].p,ends=lines[0][0].p.clone().add(lines[0].at(-1).p).multiplyScalar(.5)
  assert.ok(mid.distanceTo(ends)<.05,'and straight')
  // Let go, the lines are gone within a quarter of a second.
  for(let i=0;i<15;i++){lines.length=0;sling.step(1+i/60,1/60,motorOf({sling:0},{cast}),player,camera,[1,1,1])}
  assert.equal(lines.length,0)
})

function ground(gain=1){
  const scene=new Scene(),v=value=>({value})
  const u={time:v(0),night:v(0),dusk:v(0),paint:v(1),weather:v(new Vector4()),kinetic:v(new Vector4(1,gain,1,1))}
  const scuffs=createScuffs({scene,u}),mesh=scene.children[0]
  const made=()=>{const s=mesh.geometry.attributes.span.array;let n=0;for(let i=1;i<s.length;i+=2)if(s[i]>0)n++;return n}
  return {scuffs,mesh,made,actor:{feet:[new Vector3(),new Vector3()]}}
}

test('a hard landing leaves a ring and dust, a soft one nothing',()=>{
  const soft=ground(),hard=ground(),none=ground(0)
  for(const [g,impact] of [[soft,2],[hard,30],[none,30]]){
    g.scuffs.update(1,1/60,motorOf({mode:'air',impact:0}),g.actor)
    g.scuffs.update(1.02,1/60,motorOf({mode:'land',impact}),g.actor)
  }
  assert.equal(soft.made(),0)
  assert.ok(hard.made()>5)
  assert.ok(hard.mesh.visible)
  assert.equal(none.made(),0,'a gain of 0 leaves nothing')
  assert.equal(none.mesh.visible,false)
  hard.scuffs.update(4,1/60,motorOf({mode:'ground',impact:0}),hard.actor)
  assert.equal(hard.mesh.visible,false,'and it is not drawn once it has dried')
})

test('the strokes of a chain follow the multiplier, and calm motion has none',()=>{
  const ticks=[],camera=new PerspectiveCamera(44,16/9,.1,100)
  camera.position.set(0,1,6)
  camera.updateMatrixWorld()
  const ctx={low:false,camera,u:{time:{value:0},paint:{value:1}},tick:fn=>ticks.push(fn),
    actor:{root:{position:new Vector3()}}}
  const style=look(ctx),frame=t=>{ctx.u.time.value=t;for(const fn of ticks)fn(t,1/60,camera)}
  frame(1)
  style.climb(1)
  frame(1.1)
  assert.equal(ctx.u.chain.value.w,0,'one move is no chain')
  style.climb(4)
  frame(1.2)
  assert.equal(ctx.u.extra.value.y,4)
  assert.ok(ctx.u.chain.value.w>0)
  style.cut()
  assert.equal(style.comfortable,false)
  style.calm(true)
  assert.equal(style.comfortable,true)
  style.climb(5)
  frame(1.3)
  assert.equal(ctx.u.chain.value.w,0)
})

test('a filament protects its coverage without filling the player mask',()=>{
  const ctx={scene:new Scene(),u:{paint:{value:1}},tick(){}}
  look(ctx)
  createNib(ctx)
  const {material}=ctx.scene.getObjectByName('Silverpoint')
  assert.equal(material.blendSrcAlpha,DstAlphaFactor)
  assert.equal(material.blendDstAlpha,OneFactor)
  assert.equal(material.depthWrite,false)
})
