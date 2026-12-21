// node --test
import test from 'node:test'
import assert from 'node:assert/strict'
import { round, seeded, secure, STAKE } from './rules.js'

test('known rounds stay the same', () => {
  for (const [seed, flames, table] of [[1, 0, 0], [39, 6, 0], [107, 13, 0], [53, 25, 1], [21506, 157, 2], [722, 254, 2]])
    assert.deepEqual([round(seeded(seed)).flames, round(seeded(seed)).table], [flames, table])
})

test('payback is 96 %, 31 % of rounds win, and every win beats the stake', () => {
  const N = 1e6, rnd = seeded(2026)
  let paid = 0, wins = 0
  for (let n = 0; n < N; n++) {
    const { flames } = round(rnd)
    paid += flames
    if (flames) { wins++; assert(flames > STAKE) }
  }
  const rtp = paid / N / STAKE, hit = wins / N
  console.log(`payback ${(rtp * 100).toFixed(2)} %, wins ${(hit * 100).toFixed(2)} %`)
  assert(Math.abs(rtp - .9603) < .008)                       // three standard errors at a million rounds
  assert(Math.abs(hit - .3065) < .0015)
})

test('the live generator is uniform', () => {
  for (const n of [2, 3, 4]) {
    const c = Array(n).fill(0)
    for (let i = 0; i < 3e5; i++) c[secure(n)]++
    for (const x of c) assert(Math.abs(x / 3e5 - 1 / n) < .005)
  }
})
