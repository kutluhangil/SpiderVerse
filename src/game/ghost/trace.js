// A race run's path, small enough for localStorage: where the player was
// and which way they faced, 20 times a second. The first sample is kept
// whole; each after it as the step from the one before, in 2 cm and 1°
// steps, four int16 to a sample (8 bytes). Each step is taken from where
// the decoded path already is, so rounding never adds up along the run.
export const RATE = 20
export const UNIT = .02
const DEG = Math.PI/180
const MAX = 32767

// samples: [x, y, z, yaw] each, yaw in radians. Returns base64 text.
export function encodeTrace(samples) {
  if (!samples.length) return ''
  const head = new Float32Array(samples[0])
  const body = new Int16Array((samples.length-1)*4)
  let [x,y,z,yaw] = head
  for (let i = 1; i < samples.length; i++) {
    const s = samples[i], k = (i-1)*4
    const step = v => Math.max(-MAX,Math.min(MAX,Math.round(v)))
    body[k] = step((s[0]-x)/UNIT); x += body[k]*UNIT
    body[k+1] = step((s[1]-y)/UNIT); y += body[k+1]*UNIT
    body[k+2] = step((s[2]-z)/UNIT); z += body[k+2]*UNIT
    // The shorter way round.
    const turn = Math.atan2(Math.sin(s[3]-yaw),Math.cos(s[3]-yaw))
    body[k+3] = step(turn/DEG); yaw += body[k+3]*DEG
  }
  const bytes = new Uint8Array(16+body.byteLength)
  bytes.set(new Uint8Array(head.buffer),0)
  bytes.set(new Uint8Array(body.buffer),16)
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i,i+0x8000))
  return btoa(text)
}

// The samples back, as a Float32Array of x, y, z, yaw for each.
export function decodeTrace(text) {
  if (!text) return new Float32Array(0)
  const raw = atob(text), bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  const head = new Float32Array(bytes.buffer.slice(0,16))
  const body = new Int16Array(bytes.buffer.slice(16))
  const out = new Float32Array(4+body.length)
  out.set(head)
  let [x,y,z,yaw] = head
  for (let k = 0; k < body.length; k += 4) {
    x += body[k]*UNIT; y += body[k+1]*UNIT; z += body[k+2]*UNIT; yaw += body[k+3]*DEG
    out.set([x,y,z,yaw],k+4)
  }
  return out
}

// Where the trace is at time t (s) into the run, between its samples.
export function traceAt(trace,t,into = {x:0,y:0,z:0,yaw:0}) {
  const n = trace.length/4
  if (!n) return null
  const f = Math.max(0,Math.min(n-1,t*RATE)), i = Math.min(n-2,Math.floor(f)), k = n > 1 ? f-i : 0
  const a = Math.max(0,i)*4, b = Math.min(n-1,i+1)*4
  into.x = trace[a]+(trace[b]-trace[a])*k
  into.y = trace[a+1]+(trace[b+1]-trace[a+1])*k
  into.z = trace[a+2]+(trace[b+2]-trace[a+2])*k
  into.yaw = trace[a+3]+(trace[b+3]-trace[a+3])*k
  return into
}
