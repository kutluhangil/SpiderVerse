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
