// Every city as the capture build paints it, at three hours of a clear
// day, from two places: the race's summit looking out over the skyline,
// and the street where a player first stands. A set of pictures to compare a
// city's look before and after a change to the shaders or the quality
// ladder. Each run is kept in out/looks/<stamp>/ and compared with the run
// before it, picture by picture, as the mean absolute difference of the
// pixels (0 % is the same picture). Two runs with nothing changed in
// between must stay under 0.1 %: the capture build draws the same frame
// for the same input.
//
//   npm run capture && npm run looks [-- city ...] [--times noon,golden,night]
//                                    [--views summit,street] [--size 960x540] [--level 0]
import { mkdir, readdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import sharp from 'sharp'
import { cities } from '../src/map.js'
import { TIMES } from '../src/world/time.js'
import { serve, gpuChrome, pictureOnly } from './chrome.mjs'

const {values,positionals} = parseArgs({allowPositionals:true,options:{
  times:{type:'string',default:'noon,golden,night'},views:{type:'string',default:'summit,street'},size:{type:'string',default:'960x540'},
  level:{type:'string',default:'0'},help:{type:'boolean'}}})
if (values.help) {
  console.log('Usage: npm run looks [-- city ...] [--times noon,golden,night] [--views summit,street] [--size 960x540] [--level 0]')
  process.exit(0)
}
const names = cities.map(c => c.name)
const chosen = positionals.length ? positionals : names
const times = values.times.split(','), views = values.views.split(',')
for (const name of chosen) if (!names.includes(name)) throw Error(`Unknown city ${name}: ${names.join(', ')}`)
for (const time of times) if (!Object.hasOwn(TIMES,time) || time === 'cycle') throw Error(`Unknown hour ${time}`)
for (const view of views) if (!['summit','street'].includes(view)) throw Error(`Unknown view ${view}`)
const [width,height] = values.size.split('x').map(Number)
// The quality level is pinned, so the governor never picks another between runs.
const level = Number(values.level)

const base = 'out/looks'
await mkdir(base,{recursive:true})
const earlier = (await readdir(base)).filter(d => /^\d{8}-\d{6}$/.test(d)).sort().at(-1)
const stamp = new Date().toISOString().replace(/[-:]/g,'').replace('T','-').slice(0,15)
const dest = join(base,stamp)
await mkdir(dest)

// Mean absolute difference of two pictures of the same size, in percent.
async function difference(a,b) {
  const [x,y] = await Promise.all([a,b].map(f => sharp(f).removeAlpha().raw().toBuffer()))
  if (x.length !== y.length) return 100
  let sum = 0
  for (let i = 0; i < x.length; i++) sum += Math.abs(x[i]-y[i])
  return 100*sum/(x.length*255)
}

const server = await serve('out/capture',4178)
const browser = await gpuChrome()
const rows = []
try {
  const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
  const errors = []
  page.on('pageerror',e => errors.push(e.message))
  for (const city of chosen) for (const time of times) {
    await page.goto(`${server.url}/?map=${city}&proof&time=${time}&level=${level}`)
    await page.waitForFunction(() => window.study || document.querySelector('#dawn.error'),null,{timeout:300000})
    if (errors.length) throw Error(`${city}: ${errors.join('\n')}`)
    await pictureOnly(page)
    for (const view of views) {
      // A streamed city draws until every tile it was waiting for is in.
      await page.evaluate(async view => {
        const {draw,ctx} = window.study, s = ctx.summit
        const frame = view === 'street' ? {reset:true,steps:0} : {reset:true,steps:0,
          position:s?.position ?? [94,460,294],heading:Math.PI+(s?.yaw ?? 0),view:{yaw:s?.yaw ?? 0,pitch:.3,zoom:6.1}}
        draw(frame)
        for (let i = 0; i < 600 && ctx.island?.pending > 0; i++) {
          await new Promise(done => setTimeout(done,50))
          draw({steps:0})
        }
        draw(frame)
        ctx.renderer.getContext().finish()
      },view)
      const name = `${city}-${view}-${time}.png`, file = join(dest,name)
      await page.locator('#scene').screenshot({path:file,type:'png'})
      const before = earlier && join(base,earlier,name)
      const diff = before && existsSync(before) ? await difference(before,file) : null
      rows.push({city,view,time,diff})
      console.log(`${city.padEnd(10)} ${view.padEnd(7)} ${time.padEnd(8)} ${diff == null ? 'new' : diff.toFixed(3)+' %'}`)
    }
  }
} finally {
  await browser.close()
  await server.close()
}
await writeFile(join(dest,'report.json'),JSON.stringify({against:earlier ?? null,size:values.size,level,rows},null,1))
const compared = rows.filter(r => r.diff != null)
if (compared.length) {
  const worst = compared.reduce((a,b) => b.diff > a.diff ? b : a)
  console.log(`\n${dest} against ${earlier}: largest difference ${worst.diff.toFixed(3)} % (${worst.city} ${worst.view} ${worst.time})`)
} else console.log(`\n${dest}: first run, nothing to compare`)
