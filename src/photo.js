// Photo mode: G draws the frame again at up to twice its size, at the best
// the device has (ctx.still in render/index.js), sets it in a comic-panel
// border with the city's name and the day, and saves it as a PNG. The canvas
// is read in the same task it was drawn in, so its buffer is still whole.
const INK = '#1b1030', PAPER = '#fff3dc', RED = '#e2384d'

// How many times larger than w by h a photo is drawn on each side: twice,
// unless its buffers would take more memory than is safe to ask for or be
// wider than the card allows. Never smaller than the picture on the screen.
const most = {high:3840*2160, low:3.2e6}
export const enlarged = (w,h,{low=false,side=4096}={}) =>
  Math.max(1,Math.min(2,Math.sqrt(most[low ? 'low' : 'high']/(w*h)),side/Math.max(w,h)))

export function photo(canvas, city) {
  const w = canvas.width, h = canvas.height
  const pad = Math.round(Math.min(w,h)*.035), foot = Math.round(pad*1.6)
  const out = document.createElement('canvas')
  out.width = w+pad*2
  out.height = h+pad+foot
  const g = out.getContext('2d')
  g.fillStyle = PAPER
  g.fillRect(0,0,out.width,out.height)
  g.drawImage(canvas,pad,pad)
  g.lineWidth = Math.max(3,pad*.18)
  g.strokeStyle = INK
  g.strokeRect(pad,pad,w,h)
  const size = Math.round(foot*.5), base = pad+h+foot*.68
  g.font = `italic 800 ${size}px 'Barlow Condensed', sans-serif`
  g.fillStyle = RED
  g.textBaseline = 'alphabetic'
  g.fillText('SPIDERVERSE',pad,base)
  const lead = g.measureText('SPIDERVERSE ').width
  g.fillStyle = INK
  g.fillText('· '+city.toUpperCase(),pad+lead,base)
  const day = new Date().toLocaleDateString('sv-SE')
  g.textAlign = 'right'
  g.fillText(day,pad+w,base)
  out.toBlob(blob => {
    if (!blob) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `spiderverse-${city.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-${Date.now()}.png`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href),4000)
  },'image/png')
}
