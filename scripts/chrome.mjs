// A build served on the loopback and Chrome on the machine's own GPU
// (ANGLE on Metal): pictures and frame rates as a player's browser makes
// them, not the software rasterizer of the tests. Used by portraits.mjs,
// looks.mjs and gpu-bench.mjs.
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { chromium } from 'playwright-core'

const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2',
  '.woff':'font/woff','.mp3':'audio/mpeg','.json':'application/json','.png':'image/png','.webp':'image/webp',
  '.bin':'application/octet-stream'}

// Serves `dir` at http://127.0.0.1:port until close().
export async function serve(dir, port) {
  const root = resolve(dir)
  const server = http.createServer(async (req,res) => {
    const file = resolve(root,'.'+(new URL(req.url,'http://x').pathname.replace(/\/$/,'/index.html')))
    if (!file.startsWith(root+sep)) return res.writeHead(403).end()
    try {
      const body = await readFile(file)
      res.writeHead(200,{'content-type':types[extname(file)] ?? 'application/octet-stream'}).end(body)
    } catch { res.writeHead(404).end() }
  })
  await new Promise(done => server.listen(port,'127.0.0.1',done))
  return {url:`http://127.0.0.1:${port}`, close:() => new Promise(done => server.close(done))}
}

export const gpuChrome = () =>
  chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist']})

// Hides every overlay so a screenshot of #scene is only the picture.
export const pictureOnly = page => page.evaluate(() => {
  for (const el of document.querySelectorAll('body *')) el.style.visibility = 'hidden'
  document.getElementById('scene').style.visibility = 'visible'
})
