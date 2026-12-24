// The README's pictures, taken by the game itself: the capture build
// (npm run capture) in Chrome, a swing begun over a city's street and held
// to its best moment, and one photo as photo mode saves it. Written to
// docs/media/shot-<name>.webp.
//
//   node scripts/media.mjs [name ...]      (all pictures without names)
import sharp from 'sharp'
import { serve, gpuChrome, pictureOnly } from './chrome.mjs'
import { spots } from './lib/spots.mjs'

// Drawn larger than it is shown, so the ink and the dots stay clean.
const DRAWN = {width:1920,height:1080}, SHOWN = 1280
// `up` is the height the swing starts from, `turn` the degrees it heads off
// the street, `hold` the steps the rope is held for.
const swings = {
  manhattan:{time:'golden',up:30,turn:0,pitch:.02,hold:26},
  tokyo:{time:'night',up:30,turn:0,pitch:.02,hold:26},
  paris:{time:'golden',up:60,turn:84,pitch:-.02,hold:20},
  istanbul:{time:'golden',up:34,turn:0,pitch:0,hold:26},
  dubai:{time:'golden',up:40,turn:0,pitch:-.05,hold:48}
}
const names = process.argv.slice(2).length ? process.argv.slice(2) : [...Object.keys(swings),'photo']
for (const name of names) if (name !== 'photo' && !swings[name]) throw Error(`Unknown picture ${name}`)

async function swing(page,url,city) {
  const {time,up,turn,pitch,hold} = swings[city], [x,z,street] = spots[city].street
  await page.goto(`${url}/?map=${city}&proof&time=${time}&level=0`)
  await page.waitForFunction(() => window.study,null,{timeout:120000})
  await pictureOnly(page)
  await page.evaluate(({x,z,up,yaw,pitch,hold}) => {
    const {draw} = window.study
    draw({reset:true,steps:0,position:[x,up,z],heading:yaw,view:{yaw:yaw-Math.PI,pitch,zoom:5}})
    draw({steps:2,warp:[x,up,z],velocity:[Math.sin(yaw)*22,4,Math.cos(yaw)*22],input:{y:1}})
    for (let i = 0; i <= hold; i += 2) draw({steps:2,input:{y:1,grip:true}})
  },{x,z,up,yaw:street+turn*Math.PI/180,pitch,hold})
  return page.locator('#scene').screenshot({type:'png'})
}

// The player on Frankfurt's summit, by the photo key of the live game.
async function photo(page,url) {
  await page.addInitScript(() => {
    sessionStorage.setItem('swing-title-skip','1')
    localStorage.setItem('swing-photo','printed')
  })
  await page.goto(`${url}/?map=frankfurt&live`)
  await page.locator('#dawn').waitFor({state:'hidden',timeout:120000})
  await page.waitForTimeout(3000)
  const [saved] = await Promise.all([page.waitForEvent('download'),page.keyboard.press('KeyG')])
  return saved.path()
}

const server = await serve('out/capture',4179), browser = await gpuChrome()
try {
  for (const name of names) {
    const page = await browser.newPage({viewport:DRAWN,deviceScaleFactor:1})
    page.on('pageerror',e => console.error('page:',e.message))
    const picture = await (name === 'photo' ? photo : swing)(page,server.url,name)
    await sharp(picture).resize({width:SHOWN}).webp({quality:82,effort:6}).toFile(`docs/media/shot-${name}.webp`)
    console.log(name)
    await page.close()
  }
} finally {
  await browser.close()
  server.close()
}
