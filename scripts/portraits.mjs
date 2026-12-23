// Paint every person's portrait with the game itself: the capture build
// (npm run capture) in Chrome, each person in their own outfit, framed
// head and shoulders three-quarters on against the sunset, written to
// art/people/<id>.webp for the title page and the Character panel.
//
//   node scripts/portraits.mjs [id ...]      (all people without ids)
//   node scripts/portraits.mjs --turn [id ...]  instead, each turning full
//                                            round in 24 frames, idling, as
//                                            one strip: art/people/<id>-turn.webp
//   QA=dir node scripts/portraits.mjs         also keeps a front and a back
//                                            view of each, full length, in dir
import { writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { people } from '../src/player/people/index.js'
import { serve, gpuChrome, pictureOnly } from './chrome.mjs'

const SIZE = [480, 600], TURN = [288, 360], FRAMES = 24
const turn = process.argv.includes('--turn')
const named = process.argv.slice(2).filter(a => a !== '--turn')
const ids = named.length ? named : people.map(p => p.id)
const qa = process.env.QA
const server = await serve('out/capture',4177)
if (qa) await mkdir(qa,{recursive:true})

const browser = await gpuChrome()
try {
  const page = await browser.newPage({viewport:{width:768,height:960}})
  page.on('pageerror',e => console.error('page:',e.message))
  for (const id of ids) {
    await page.goto(`${server.url}/?map=chicago&proof&live`)
    await page.evaluate(who => localStorage.setItem('swing-character',JSON.stringify({person:who})),id)
    await page.reload()
    await page.waitForFunction(who => window.study?.game?.playing === who && window.study.game.actor,id,{timeout:120000})
    await page.waitForTimeout(600)
    await pictureOnly(page)
    await page.evaluate(() => {
      const {game} = window.study
      game.state.paused = true
      // Turned half towards the low sun, with the open sky behind.
      game.motor.yaw = game.actor.root.rotation.y = 2.3
      game.actor.update(game.t,0,0,true,game.motor.action)
    })
    const shot = view => page.evaluate(view => {
      const {ctx,game} = window.study, {camera} = ctx, root = game.actor.root, o = root.position, yaw = view.yaw ?? root.rotation.y
      camera.fov = view.fov
      camera.updateProjectionMatrix()
      camera.position.set(o.x+Math.sin(yaw)*view.dist+Math.cos(yaw)*view.right,o.y+view.up,o.z+Math.cos(yaw)*view.dist-Math.sin(yaw)*view.right)
      camera.lookAt(o.x,o.y+view.at,o.z)
      camera.updateMatrixWorld(true)
      ctx.render(game.t,0,o,game.actor)
    },view).then(() => page.locator('#scene').screenshot({type:'png'}))
    // The camera stays where the portrait's is; in a turn the hero turns.
    const view = {dist:1.24,right:.26,up:1.62,at:1.53,fov:30,yaw:2.3}
    if (turn) {
      // Turned on the spot 15° a frame, breathing as they idle.
      const frames = []
      for (let k = 0; k < FRAMES; k++) {
        await page.evaluate(k => {
          const {game} = window.study
          game.motor.yaw = game.actor.root.rotation.y = 2.3+k*2*Math.PI/24
          game.actor.update(game.t+k*.11,.11,0,true,game.motor.action)
        },k)
        frames.push(await sharp(await shot(view)).resize(...TURN,{fit:'cover',position:'north'}).toBuffer())
      }
      await sharp({create:{width:TURN[0]*FRAMES,height:TURN[1],channels:3,background:'#000'}})
        .composite(frames.map((input,k) => ({input,left:k*TURN[0],top:0})))
        .webp({quality:44,effort:6}).toFile(`art/people/${id}-turn.webp`)
      console.log('turned',id)
      continue
    }
    const face = await shot(view)
    await sharp(face).resize(...SIZE,{fit:'cover',position:'north'}).webp({quality:80,effort:6}).toFile(`art/people/${id}.webp`)
    if (qa) {
      await writeFile(join(qa,id+'-face.png'),face)
      await writeFile(join(qa,id+'-front.png'),await shot({dist:2.55,right:.65,up:1.05,at:.95,fov:40}))
      await writeFile(join(qa,id+'-back.png'),await shot({dist:-2.45,right:-.7,up:1.08,at:.98,fov:40}))
    }
    console.log('painted',id)
  }
} finally {
  await browser.close()
  server.close()
}
