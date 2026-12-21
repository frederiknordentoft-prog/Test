// The whole maths of the game. The stake is 5 candles; the win is the number of flames.
// round() returns the finished round as a list of waves. Animation only plays it back.
export const TABLES = [[4, 7, 4], [4, 11, 3], [14, 21, 2]]  // [columns, rows, kinds of candle]
export const STAKE = 5, GROUP = 6

// Squares live in one flat array, W wide with a margin, so neighbours are plain offsets. Row 0 is the front edge.
export const W = 16, row = i => (i / W | 0) - 1, column = i => i % W - 6
const near = i => [i - 1, i + 1, i - W, i + W]
const level = new Int8Array(W * 23).fill(9)                  // the first table each square belongs to
for (let t = 2; t >= 0; t--) for (let y = 0, [w, h] = TABLES[t]; y < h; y++)
  for (let x = 0; x < w; x++) level[(y + 1) * W + x - (w - 4) / 2 + 6] = t
const START = [...level.keys()].filter(i => level[i] === 0)

export function round(rnd) {                                 // rnd(n): uniform integer 0..n-1
  const kind = {}, lit = new Set, count = [0, 0, 0, 0], waves = []
  let table = 0, kinds = [0, 1, 2, 3], drawn = START
  for (;;) {
    for (const i of drawn) kind[i] = kinds[rnd(kinds.length)]
    const wave = { table, kinds, drawn: drawn.map(i => [i, kind[i]]), lit: [] }
    waves.push(wave)

    // A dark group catches if it has six members, or touches a burning candle of its own kind.
    const seen = new Set
    for (const a of drawn) {
      if (seen.has(a)) continue
      seen.add(a)
      const group = [a]
      let hot = false
      for (const i of group) for (const j of near(i)) if (kind[j] === kind[a]) {
        if (lit.has(j)) hot = true
        else if (!seen.has(j)) { seen.add(j); group.push(j) }
      }
      if (hot || group.length >= GROUP) wave.lit.push(...group)
    }
    if (!wave.lit.length) return { flames: lit.size, table, waves }
    for (const i of wave.lit) { lit.add(i); count[kind[i]]++ }

    // An unbroken chain of flames from front edge to back edge opens a larger table with one kind fewer.
    const chain = [...lit].filter(i => row(i) === 0), on = new Set(chain)
    for (const i of chain) for (const j of near(i)) if (lit.has(j) && !on.has(j)) { on.add(j); chain.push(j) }
    const opens = table < 2 && chain.some(i => row(i) === TABLES[table][1] - 1)
    if (opens) {
      wave.chain = chain
      table++
      kinds = [...kinds].sort((a, b) => count[b] - count[a]).slice(0, TABLES[table][2])
    }

    // New flames melt their dark neighbours, which are drawn again. An opened table also fills beside every flame.
    const next = new Set, fresh = new Set(wave.lit)
    for (const i of opens ? lit : fresh) for (const j of near(i))
      if (!lit.has(j) && (opens && level[j] === table || level[j] <= table && fresh.has(i))) next.add(j)
    drawn = [...next]
  }
}

// Outcomes come from the browser's cryptographic generator, with rejection so every kind is exactly equally likely.
const pool = new Uint32Array(1024)
let used = pool.length
export function secure(n) {
  for (;;) {
    if (used === pool.length) { crypto.getRandomValues(pool); used = 0 }
    const v = pool[used++]
    if (v < 4294967296 - 4294967296 % n) return v % n
  }
}
// Repeatable generator for the example round and for tests (mulberry32).
export const seeded = s => n => {
  s = s + 0x6D2B79F5 | 0
  let t = Math.imul(s ^ s >>> 15, 1 | s)
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
  return ((t ^ t >>> 14) >>> 0) / 4294967296 * n | 0
}
