// Comic sound words over the picture: a web caught at speed, a hard
// landing, the start of a dive. Each pops at its place on screen, holds for
// a moment and fades. One word at a time, never more than one a second,
// and none while the print's flourishes are off (render/look.js).
import {Vector3} from 'three'

const LIFE=650
const GAP=1000
const SAYS={
  web:['THWIP!','THWIP!','THWIP!','FWIP!'],
  land:['THUD!','THUD!','WHUMP!'],
  slam:['WHAM!','KRAK!','BOOM!'],
  dive:['WHOOSH!','FWOOSH!'],
  // A chain of moves at its third, fifth, seventh and tenth multiplier.
  chain:['ZING!','POW!','KAPOW!','BLAZE!']
}

// words(camera): say(kind, position, seed) draws one; position is in the
// world, or nothing for the middle of the view.
export function words(camera){
  if(typeof document==='undefined')return ()=>{}
  const layer=document.createElement('div')
  layer.className='sfx-layer'
  layer.setAttribute('aria-hidden','true')
  document.body.append(layer)
  const at=new Vector3()
  let last=-Infinity,count=0
  return function say(kind,position,seed=count){
    const now=performance.now()
    const list=SAYS[kind]
    if(!list||now-last<GAP)return
    if(position)at.copy(position).project(camera)
    else at.set(0,.1,0)
    if(at.z>1||Math.abs(at.x)>.95||Math.abs(at.y)>.95)return
    last=now
    count++
    const word=document.createElement('span')
    word.textContent=list[seed%list.length]
    word.className='sfx '+kind
    // Off the point a little, up and away from the middle, tilted.
    const x=Math.min(.82,Math.max(-.82,at.x+(at.x<0?-.08:.08)))
    const y=Math.min(.82,Math.max(-.82,at.y+.12))
    word.style.left=(x*.5+.5)*100+'%'
    word.style.top=(.5-y*.5)*100+'%'
    word.style.setProperty('--tilt',((seed*37)%17-8)+'deg')
    layer.append(word)
    setTimeout(()=>word.remove(),LIFE)
  }
}
