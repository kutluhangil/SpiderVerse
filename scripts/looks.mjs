// Every city as the capture build paints it, at three hours of a clear day,
// from the places a player sees it: looking out from the race's summit,
// falling off it, on a swing, standing in a street, close up, and over the
// water where the city has some. A set of pictures to compare a city's look
// before and after a change to the shaders or the quality ladder. Each run
// is kept in out/looks/<stamp>/ and compared with the last run of the same
// size and level, picture by picture, as the mean absolute difference of the
// pixels (0 % is the same picture). Two runs with nothing changed in between
// must stay under 0.1 %: the capture build draws the same frame for the same
// input. Each picture is also put in numbers (lib/picture.mjs).
//
//   npm run capture && npm run looks [-- city ...] [--times noon,golden,night]
//     [--views summit,fall,swing,street,close,water] [--size 960x540] [--level 0]
//     [--against 20261223-101500] [--label word] [--pages 6]
//     [--build out/capture] [--port 4178]   (another build, or two runs at once)
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import sharp from 'sharp'
import { cities } from '../src/map.js'
import { TIMES } from '../src/world/time.js'
import { serve, gpuChrome, pictureOnly } from './chrome.mjs'
import { KINDS } from '../src/world/weather.js'
import { difference, flicker, measure, seam, silhouette } from './lib/picture.mjs'
import { STREET, spots } from './lib/spots.mjs'

const VIEWS = ['summit','fall','swing','street','close','water']
const usage = `Usage: npm run looks [-- city ...] [--times noon,golden,night] [--views ${VIEWS}]
  [--size 960x540] [--level 0] [--weather clear] [--against stamp] [--label word] [--pages 6] [--build out/capture] [--port 4178]`
const {values,positionals} = parseArgs({allowPositionals:true,options:{
  times:{type:'string',default:'noon,golden,night'},views:{type:'string',default:VIEWS.join()},size:{type:'string',default:'960x540'},
  level:{type:'string',default:'0'},weather:{type:'string',default:'clear'},against:{type:'string'},build:{type:'string',default:'out/capture'},port:{type:'string',default:'4178'},label:{type:'string'},pages:{type:'string',default:'6'},help:{type:'boolean'}}})
if (values.help) { console.log(usage); process.exit(0) }
const names = cities.map(c => c.name)
const chosen = positionals.length ? positionals : names
const times = values.times.split(','), views = values.views.split(',')
for (const name of chosen) if (!names.includes(name)) throw Error(`Unknown city ${name}: ${names.join(', ')}`)
for (const time of times) if (!Object.hasOwn(TIMES,time) || time === 'cycle') throw Error(`Unknown hour ${time}`)
if (!Object.hasOwn(KINDS,values.weather)) throw Error(`Unknown weather ${values.weather}`)
for (const view of views) if (!VIEWS.includes(view)) throw Error(`Unknown view ${view}: ${VIEWS.join(', ')}`)
if (values.label && !/^[a-z0-9-]+$/i.test(values.label)) throw Error('Invalid label')
const [width,height] = values.size.split('x').map(Number)
// The quality level is pinned, so the governor never picks another between runs.
const level = Number(values.level)

// What the player does before each picture; the summit's yaw is the view's.
function frames(city,view,summit) {
  const stand = ([x,z,yaw],more) => ({reset:true,steps:0,position:[x,STREET,z],heading:yaw,view:{yaw:yaw-Math.PI,pitch:.04,zoom:5.2},...more})
  const top = pitch => ({reset:true,steps:0,position:summit.position,heading:Math.PI+summit.yaw,view:{yaw:summit.yaw,pitch,zoom:6.1}})
  const leap = [top(.1),{steps:30,input:{y:1,run:true}},{steps:2,input:{y:1,jump:true}},{steps:150,input:{y:1}}]
  const {street,water} = spots[city]
  if (view === 'summit') return [top(.3)]
  if (view === 'fall') return leap
  if (view === 'swing') return [...leap,{steps:70,input:{y:1,grip:true}},{steps:30,input:{y:1}},{steps:70,input:{y:1,grip:true}}]
  if (view === 'street') return [stand(street)]
  // The face, a step to one side of it.
  if (view === 'close') return [stand(street,{view:{yaw:street[2]+.5,pitch:.02,zoom:2.4}})]
  if (!water) return null
  // Thirty metres out and as high, looking down on the river.
  const [x,z,yaw] = water
  return [stand(water,{position:[x+30*Math.sin(yaw),STREET+30,z+30*Math.cos(yaw)],view:{yaw:yaw-Math.PI,pitch:.22,zoom:6.1}})]
}

const base = 'out/looks'
await mkdir(base,{recursive:true})
const report = async dir => JSON.parse(await readFile(join(base,dir,'report.json'),'utf8').catch(() => 'null'))
let earlier = values.against ?? null
if (earlier) {
  const r = await report(earlier)
  if (!r) throw Error(`No run ${earlier} in ${base}`)
  if (r.size !== values.size || r.level !== level) throw Error(`${earlier} is ${r.size} at level ${r.level}, not ${values.size} at level ${level}`)
} else for (const dir of (await readdir(base)).filter(d => /^\d{8}-\d{6}/.test(d)).sort().reverse()) {
  const r = await report(dir)
  if (r?.size === values.size && r.level === level) { earlier = dir; break }
  console.log(`${dir} is not compared: ${r ? `${r.size} at level ${r.level}` : 'it did not finish'}`)
}
const stamp = new Date().toISOString().replace(/[-:]/g,'').replace('T','-').slice(0,15)+(values.label ? '-'+values.label : '')
const dest = join(base,stamp)
await mkdir(dest)
const pixels = file => sharp(file).removeAlpha().raw().toBuffer()

// Steps the game through `list`, waits until a streamed city has every tile
// it asked for, and paints the last frame again with them in. Tells what
// stands between the camera and the player, and where the horizon lies.
const act = (page,list) => page.evaluate(async list => {
  const {draw,ctx,game} = window.study, {motor} = game, V = motor.position.constructor
  for (const frame of list) {
    draw(frame)
    for (let i = 0; i < 600 && ctx.island?.pending > 0; i++) {
      await new Promise(done => setTimeout(done,30))
      draw({steps:0})
    }
  }
  if (list.length === 1) draw(list[0])
  ctx.renderer.getContext().finish()
  const {camera} = ctx, chest = motor.position.clone().setY(motor.position.y+1.25)
  const look = camera.getWorldDirection(new V()), focal = 1/Math.tan(camera.fov*Math.PI/360)
  return {hidden:camera.position.distanceTo(chest)-motor.cast(chest,camera.position,.04,false),
    // The horizon's height in the picture, 0 at the top and 1 at the bottom.
    horizon:.5+.5*focal*look.y/Math.hypot(look.x,look.z)}
},list)

// Where the player is drawn: the scene buffer keeps nothing in its alpha
// there (src/player/layers.js). The buffer is the first target of a frame
// that carries depths. One byte a pixel, rows from the top.
const figure = page => page.evaluate(() => {
  const {draw,ctx:{renderer}} = window.study, bind = renderer.setRenderTarget
  let film = null
  renderer.setRenderTarget = function(target,...rest) {
    if (target?.depthTexture && target.width === renderer.domElement.width) film ??= target
    return bind.call(this,target,...rest)
  }
  draw({steps:0})
  renderer.setRenderTarget = bind
  const {width,height} = film, half = new Uint16Array(width*height*4)
  renderer.readRenderTargetPixels(film,0,0,width,height,half)
  let text = ''
  // Under .5 as a half float: every bit pattern below 0x3800.
  for (let y = height-1; y >= 0; y--) for (let x = 0; x < width; x++) text += half[4*(y*width+x)+3] < 0x3800 ? '\x01' : '\0'
  return btoa(text)
}).then(text => Buffer.from(text,'base64'))

// The middle of the picture over 24 steps of half a pixel, in luminance.
const turning = (page,frame,crop) => page.evaluate(({frame,crop}) => {
  const {draw,ctx} = window.study, gl = ctx.renderer.getContext()
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, bytes = new Uint8Array(crop.w*crop.h*4)
  const step = 1/(h/2/Math.tan(ctx.camera.fov*Math.PI/360))/Math.cos(frame.view.pitch), out = []
  for (let k = 0; k < 24; k++) {
    if (k === 0) draw(frame)
    else draw({steps:1,input:{dx:step/2}})
    gl.readPixels((w-crop.w)>>1,(h-crop.h)>>1,crop.w,crop.h,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
    let text = ''
    for (let i = 0; i < bytes.length; i += 4)
      text += String.fromCharCode(Math.round(.2126*bytes[i]+.7152*bytes[i+1]+.0722*bytes[i+2]))
    out.push(btoa(text))
  }
  return out
},{frame,crop})
async function shimmer(page,frame) {
  const crop = {w:Math.min(400,width),h:Math.min(260,height)}
  const all = (await turning(page,frame,crop)).map(t => Buffer.from(t,'base64'))
  // Two steps make one pixel: the even and the odd frames apart.
  const halves = [0,1].map(odd => all.filter((_,i) => i%2 === odd))
  const by = shift => halves.reduce((s,f) => s+flicker(f,crop.w,shift),0)/2
  return Math.min(by(1),by(-1))
}

const server = await serve(values.build,Number(values.port))
const browser = await gpuChrome()
const rows = [], faults = [], queue = chosen.flatMap(city => times.map(time => ({city,time})))
async function worker() {
  const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
  const errors = []
  page.on('pageerror',e => errors.push(e.message))
  for (let job; (job = queue.shift());) {
    const {city,time} = job
    await page.goto(`${server.url}/?map=${city}&proof&time=${time}&level=${level}&weather=${values.weather}`)
    await page.waitForFunction(() => window.study || document.querySelector('#dawn.error'),null,{timeout:300000})
    if (errors.length) throw Error(`${city}: ${errors.join('\n')}`)
    await pictureOnly(page)
    const summit = await page.evaluate(() => ({position:window.study.ctx.summit?.position ?? [94,460,294],yaw:window.study.ctx.summit?.yaw ?? 0}))
    for (const view of views) {
      const list = frames(city,view,summit)
      if (!list) continue
      const name = `${city}-${view}-${time}`, file = join(dest,name+'.png')
      const {hidden,horizon} = await act(page,list)
      if (hidden > .7) faults.push(`${name}: something stands ${hidden.toFixed(1)} m in front of the camera`)
      await page.locator('#scene').screenshot({path:file,type:'png'})
      const data = await pixels(file), before = earlier && join(base,earlier,name+'.png')
      const row = {city,view,time,diff:before && existsSync(before) ? difference(await pixels(before),data) : null,...measure(data)}
      if (view === 'summit') row.seam = seam(data,width,(horizon-.03)*height,(horizon+.12)*height).jump
      Object.assign(row,silhouette(data,await figure(page),width))
      if (view === 'summit' || view === 'street') row.flicker = await shimmer(page,list[0])
      rows.push(row)
      console.log(`${name.padEnd(26)} ${row.diff == null ? 'new' : row.diff.toFixed(3)+' %'}`)
    }
    if (errors.length) throw Error(`${city}: ${errors.join('\n')}`)
  }
}
try {
  await Promise.all(Array.from({length:Math.max(1,Math.min(8,Number(values.pages)))},worker))
} finally {
  // Chrome sometimes leaves without telling: the run does not wait for it.
  await Promise.race([browser.close(),new Promise(done => setTimeout(done,5000))])
  server.close()
}
const order = r => chosen.indexOf(r.city)*100+views.indexOf(r.view)*10+times.indexOf(r.time)
rows.sort((a,b) => order(a)-order(b))
for (const row of rows) for (const [k,v] of Object.entries(row)) if (typeof v === 'number') row[k] = +v.toFixed(3)
await writeFile(join(dest,'report.json'),JSON.stringify({against:earlier,size:values.size,level,weather:values.weather,rows},null,1))

// Each hour and view over all the cities: the mean, and the worst city.
const mean = a => a.reduce((s,x) => s+x,0)/a.length
console.log('\n| View | Hour | Mean | Dark % | Blown % | Blue % | Warm % | Seam | Flicker | Outline | Lost % |\n|---|---|---|---|---|---|---|---|---|---|---|')
for (const view of views) for (const time of times) {
  const some = rows.filter(r => r.view === view && r.time === time)
  if (!some.length) continue
  const cell = key => {
    const own = some.filter(r => r[key] != null)
    if (!own.length) return '–'
    const top = own.reduce((a,b) => b[key] > a[key] ? b : a)
    return `${mean(own.map(r => r[key])).toFixed(2)} (${top[key].toFixed(1)} ${top.city})`
  }
  console.log(`| ${view} | ${time} | ${['mean','dark','blown','blue','warm','seam','flicker','apart','lost'].map(cell).join(' | ')} |`)
}
const compared = rows.filter(r => r.diff != null)
if (compared.length) {
  const worst = compared.reduce((a,b) => b.diff > a.diff ? b : a)
  console.log(`\n${dest} against ${earlier}: largest difference ${worst.diff.toFixed(3)} % (${worst.city} ${worst.view} ${worst.time})`)
} else console.log(`\n${dest}: nothing of the same size and level to compare`)
if (faults.length) {
  console.error('\n'+faults.join('\n'))
}
process.exit(faults.length ? 1 : 0)
