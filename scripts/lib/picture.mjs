// A picture in numbers, so a change to the shaders can be judged by more
// than the eye. Pixels are 8-bit RGB, three bytes each, rows from the top.
//
//   mean   mean luminance, 0 to 255
//   dark   % of the picture too dark to read (luminance under 20)
//   blown  % burnt to white
//   blue   % stuck on the pure blue the tone curve clips to
//   warm   % of warm light: lit windows, lamps, sunlit walls
export const luma = (r,g,b) => .2126*r+.7152*g+.0722*b

export function measure(data) {
  const n = data.length/3
  let sum = 0, dark = 0, blown = 0, blue = 0, warm = 0
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i], g = data[i+1], b = data[i+2], y = luma(r,g,b)
    sum += y
    if (y < 20) dark++
    if (r > 247 && g > 247 && b > 240) blown++
    if (b > 150 && r < 45 && g < 60) blue++
    if (r > 170 && r > 1.25*b) warm++
  }
  const share = k => 100*k/n
  return {mean:sum/n,dark:share(dark),blown:share(blown),blue:share(blue),warm:share(warm)}
}

// Mean absolute difference of two pictures of the same size, in percent;
// null when their sizes differ, which is no difference to report.
export function difference(a,b) {
  if (a.length !== b.length) return null
  let sum = 0
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i]-b[i])
  return 100*sum/(a.length*255)
}

// The seam where the painted far air meets the sky: an edge that runs the
// whole width shows as a jump between the mean colors of two neighbouring
// rows, where a skyline, uneven as it is, averages out. The largest jump
// (0 to 255) between rows `from` and `to`.
export function seam(data,width,from,to) {
  const row = y => {
    const c = [0,0,0]
    for (let x = 0, i = y*width*3; x < width; x++, i += 3) { c[0] += data[i]; c[1] += data[i+1]; c[2] += data[i+2] }
    return c.map(v => v/width)
  }
  const last = Math.min(Math.floor(to),data.length/3/width-1)
  let y = Math.max(0,Math.ceil(from)), before = row(y), most = 0, at = y
  while (++y <= last) {
    const c = row(y), jump = Math.hypot(c[0]-before[0],c[1]-before[1],c[2]-before[2])
    if (jump > most) { most = jump; at = y }
    before = c
  }
  return {jump:most,row:at}
}

// How far the player stands off from what is behind them. figure holds one
// byte a pixel, nonzero where the player is drawn. At every pixel of their
// outline the luminance just inside is set against the luminance just
// outside, each the mean over a few pixels round it. Returns the mean of
// that difference along the outline (0 to 255) and the share of the outline
// that is all but lost, under 8, in percent. Null when no outline is seen.
export function silhouette(data,figure,width,reach = 3) {
  const height = figure.length/width
  let sum = 0, lost = 0, n = 0
  for (let y = 1; y < height-1; y++) for (let x = 1; x < width-1; x++) {
    const i = y*width+x
    if (!figure[i] || figure[i-1] && figure[i+1] && figure[i-width] && figure[i+width]) continue
    const side = [0,0], count = [0,0]
    for (let v = Math.max(0,y-reach); v <= Math.min(height-1,y+reach); v++)
      for (let u = Math.max(0,x-reach); u <= Math.min(width-1,x+reach); u++) {
        const k = v*width+u, own = figure[k] ? 1 : 0
        side[own] += luma(data[3*k],data[3*k+1],data[3*k+2])
        count[own]++
      }
    const apart = Math.abs(side[1]/count[1]-side[0]/count[0])
    sum += apart
    if (apart < 8) lost++
    n++
  }
  return n ? {apart:sum/n,lost:100*lost/n} : null
}

// How much a still scene shimmers while the view turns slowly. Each frame is
// one byte of luminance a pixel and lies `shift` pixels to the side of the
// one before; laid over each other, a steady picture leaves nothing. The
// mean difference that remains, 0 to 255.
export function flicker(frames,width,shift) {
  let sum = 0, n = 0
  for (let k = 1; k < frames.length; k++) {
    const a = frames[k-1], b = frames[k]
    for (let row = 0; row < a.length; row += width)
      for (let x = Math.max(0,-shift); x < width-Math.max(0,shift); x++) {
        sum += Math.abs(a[row+x+shift]-b[row+x])
        n++
      }
  }
  return n ? sum/n : 0
}
