// Limits for a server that runs without the edge's own (the home server
// behind its tunnel): a token bucket per key, as the Worker's RACE_LIMIT
// binding answers it, and a byte-bounded cache that forgets what was used
// least recently.

// rate tokens every per milliseconds, up to burst saved; past cap keys the
// least recently seen are forgotten (a forgotten key starts full again).
export function limiter({rate = 10,per = 60_000,burst = rate,cap = 50_000,now = () => Date.now()} = {}) {
  const buckets = new Map()
  function take(key) {
    const t = now()
    let b = buckets.get(key)
    if (b) buckets.delete(key)
    else b = {tokens:burst,at:t}
    b.tokens = Math.min(burst,b.tokens+(t-b.at)*rate/per)
    b.at = t
    buckets.set(key,b)
    if (buckets.size > cap) buckets.delete(buckets.keys().next().value)
    if (b.tokens < 1) return false
    b.tokens -= 1
    return true
  }
  return {take,limit:async ({key}) => ({success:take(String(key))}),get size() { return buckets.size }}
}

// Values with a size in bytes, at most bytes in all.
export function lru(bytes) {
  const items = new Map()
  let used = 0
  return {
    get(key) {
      const item = items.get(key)
      if (!item) return undefined
      items.delete(key)
      items.set(key,item)
      return item.value
    },
    set(key,value,size) {
      if (size > bytes) return
      const old = items.get(key)
      if (old) { used -= old.size; items.delete(key) }
      items.set(key,{value,size})
      used += size
      for (const [k,item] of items) {
        if (used <= bytes) break
        items.delete(k)
        used -= item.size
      }
    },
    get used() { return used },
    get size() { return items.size }
  }
}
