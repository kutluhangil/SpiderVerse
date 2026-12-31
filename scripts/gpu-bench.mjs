// Frame rate on this machine's own GPU, city by city: the capture build
// played live (?proof&live, the frame loop and the quality governor as a
// player has them) while the view turns once around the player, then the
// figures ?hud shows, gathered over the whole turn. Each city is measured
// --repeat times in a row and the run with the median 1% low is kept, so
// one hitch from another program does not stand for the city. bench.mjs measures the
// main thread with nothing rasterized; this measures what reaches the
// screen. Writes out/bench/gpu-<label>.json and prints a Markdown table for
// docs/archive/olcumler-plan3.md.
//
//   npm run capture && npm run bench:gpu [-- label] [--cities manhattan,istanbul,tokyo]
//                                        [--quality auto] [--size 1440x900] [--seconds 12] [--repeat 3]
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { cities } from '../src/map.js'
import { modes } from '../src/quality.js'
import { serve, gpuChrome } from './chrome.mjs'

const {values,positionals} = parseArgs({allowPositionals:true,options:{
  cities:{type:'string',default:'manhattan,istanbul,tokyo'},quality:{type:'string',default:'auto'},
  size:{type:'string',default:'1440x900'},seconds:{type:'string',default:'12'},repeat:{type:'string',default:'3'},help:{type:'boolean'}}})
if (values.help) {
  console.log('Usage: npm run bench:gpu [-- label] [--cities a,b] [--quality auto|high|medium|low] [--size WxH] [--seconds 12] [--repeat 3]')
  process.exit(0)
}
const label = positionals[0] || 'gpu'
if (!/^[a-z0-9][-_.a-z0-9]*$/i.test(label)) throw Error('Invalid label')
const names = cities.map(c => c.name), chosen = values.cities.split(',')
for (const name of chosen) if (!names.includes(name)) throw Error(`Unknown city ${name}`)
if (!modes.includes(values.quality)) throw Error(`Unknown quality ${values.quality}`)
const [width,height] = values.size.split('x').map(Number)
const seconds = Number(values.seconds), repeat = Math.max(1,Number(values.repeat))

const server = await serve('out/capture',4179)
const browser = await gpuChrome()
const out = {label,size:values.size,quality:values.quality,seconds,repeat,at:new Date().toISOString(),cities:{}}
try {
  const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:2})
  const errors = []
  page.on('pageerror',e => errors.push(e.message))
  for (const city of chosen) {
    await page.goto(`${server.url}/?map=${city}&proof&live&hud&quality=${values.quality}`)
    await page.waitForFunction(() => window.study || document.querySelector('#dawn.error'),null,{timeout:300000})
    if (errors.length) throw Error(`${city}: ${errors.join('\n')}`)
    const runs = []
    for (let run = 0; run < repeat; run++) runs.push(await page.evaluate(async ({seconds,first}) => {
      const {ctx,game} = window.study, info = ctx.renderer.info.render
      const frame = () => new Promise(requestAnimationFrame)
      // Let the governor settle and a streamed city arrive before counting.
      for (let waited = 0; first && waited < 600 && (ctx.island?.pending > 0 || waited < 180); waited++) await frame()
      const ready = new Set(ctx.renderer.info.programs)
      const times = [], calls = [], triangles = []
      let last = await frame(), start = last
      while (last-start < seconds*1000) {
        const now = await frame()
        // One full turn of the view over the measured seconds.
        game.lens.look({dx:2*Math.PI*(now-last)/(seconds*1000),locked:true})
        times.push(now-last)
        calls.push(info.calls)
        triangles.push(info.triangles)
        last = now
      }
      const sorted = times.slice().sort((a,b) => a-b), mean = a => a.reduce((s,x) => s+x,0)/a.length
      const hud = document.getElementById('frame-hud')?.textContent.split('\n') ?? []
      // Programs still resident after this turn that were absent at its start.
      const newPrograms = ctx.renderer.info.programs.filter(p => !ready.has(p)).map(p => p.name || p.type)
      return {newPrograms,frames:times.length,fps:+(1000/mean(times)).toFixed(1),
        meanMs:+mean(times).toFixed(2),p95Ms:+sorted[Math.floor(sorted.length*.95)].toFixed(2),
        p99Ms:+sorted[Math.floor(sorted.length*.99)].toFixed(2),over25:times.filter(ms => ms>25).length,
        low1Fps:+(1000/mean(sorted.slice(Math.floor(sorted.length*.99)))).toFixed(1),
        maxMs:+sorted.at(-1).toFixed(2),calls:Math.round(mean(calls)),triangles:Math.round(mean(triangles)),
        // Main-thread milliseconds a frame over the last quarter second: the
        // headroom a display's refresh rate hides.
        cpuMs:Number(hud[1]?.match(/cpu\s*([\d.]+)/)?.[1] ?? NaN),
        // mode, level, render scale, drawing buffer and samples at the end
        quality:hud[3]?.trim() ?? ''}
    },{seconds,first:run === 0}))
    const trials = runs.slice()
    runs.sort((a,b) => a.low1Fps-b.low1Fps)
    out.cities[city] = {...runs[runs.length>>1],lows:runs.map(r => r.low1Fps),trials}
    if (errors.length) throw Error(`${city}: ${errors.join('\n')}`)
    console.error(`${city}: ${out.cities[city].fps} fps`)
  }
} finally {
  await browser.close()
  await server.close()
}
await mkdir('out/bench',{recursive:true})
await writeFile(join('out/bench',`gpu-${label}.json`),JSON.stringify(out,null,1))
console.log(`| City | FPS | 1% low | p95 ms | Max ms | CPU ms | Draws | Triangles | Quality at the end |\n|---|---|---|---|---|---|---|---|---|`)
for (const [city,r] of Object.entries(out.cities))
  console.log(`| ${city} | ${r.fps} | ${r.low1Fps} | ${r.p95Ms} | ${r.maxMs} | ${r.cpuMs} | ${r.calls} | ${(r.triangles/1000).toFixed(0)}k | ${r.quality} |`)
