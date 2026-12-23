// What a change to the picture costs on this machine's GPU: one still view
// drawn over and over in two builds, by turns, and the time from the first
// draw to the last pixel. gpu-bench.mjs measures play, which the display's
// refresh rate caps; this finds tenths of a millisecond.
//
//   node scripts/cost.mjs out/capture-before out/capture [--cities tokyo,manhattan]
//                         [--times golden,night] [--size 1920x1080] [--rounds 6]
//                         [--weather rain] [--level 0]
import { parseArgs } from 'node:util'
import { serve, gpuChrome } from './chrome.mjs'

const {values,positionals} = parseArgs({allowPositionals:true,options:{
  cities:{type:'string',default:'tokyo,manhattan'},times:{type:'string',default:'golden,night'},
  size:{type:'string',default:'1920x1080'},rounds:{type:'string',default:'6'},
  weather:{type:'string',default:'clear'},level:{type:'string',default:'0'}}})
if (positionals.length !== 2) throw Error('Name two builds: node scripts/cost.mjs <before> <after>')
const [width,height] = values.size.split('x').map(Number)
const median = a => a.slice().sort((x,y) => x-y)[a.length>>1]

const servers = await Promise.all(positionals.map((dir,i) => serve(dir,4191+i)))
const browser = await gpuChrome()
// Milliseconds a frame over 20 frames, the queue emptied before and after.
const time = page => page.evaluate(() => {
  const {draw,ctx} = window.study, gl = ctx.renderer.getContext(), one = new Uint8Array(4)
  const drain = () => gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,one)
  draw({steps:0})
  drain()
  const start = performance.now()
  for (let i = 0; i < 20; i++) draw({steps:0})
  drain()
  return (performance.now()-start)/20
})
try {
  console.log('| City | Hour | Before ms | After ms | Difference |\n|---|---|---|---|---|')
  for (const city of values.cities.split(',')) for (const hour of values.times.split(',')) {
    const pages = await Promise.all(servers.map(async ({url}) => {
      const page = await browser.newPage({viewport:{width,height}})
      await page.goto(`${url}/?map=${city}&proof&time=${hour}&weather=${values.weather}&level=${values.level}`)
      await page.waitForFunction(() => window.study,null,{timeout:300000})
      await page.evaluate(async () => {
        const {draw,ctx} = window.study
        const {position,yaw} = ctx.summit ?? {position:[94,460,294],yaw:0}
        const frame = {steps:1,position,velocity:[0,0,0],view:{yaw,pitch:.35,zoom:6.1}}
        draw(frame)
        for (let i = 0; i < 600 && ctx.island?.pending > 0; i++) {
          await new Promise(done => setTimeout(done,30))
          draw({steps:0})
        }
      })
      return page
    }))
    const runs = [[],[]]
    for (let r = 0; r < Number(values.rounds); r++) for (const i of r%2 ? [1,0] : [0,1]) runs[i].push(await time(pages[i]))
    const [a,b] = runs.map(median)
    console.log(`| ${city} | ${hour} | ${a.toFixed(2)} | ${b.toFixed(2)} | ${(b-a >= 0 ? '+' : '')+(b-a).toFixed(2)} |`)
    await Promise.all(pages.map(p => p.close()))
  }
} finally {
  await Promise.race([browser.close(),new Promise(done => setTimeout(done,5000))])
  servers.forEach(s => s.close())
}
process.exit(0)
