import test from 'node:test'; import assert from 'node:assert/strict';
import { pickSet, record, adjust, lookalikes, differing, tilesFor, distance, turn, TOP, SET } from '../js/core/engine.js';
import { WORDS } from '../data/words.js'; import { SENTENCES } from '../data/sentences.js';
const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const fresh = (l = 1) => ({ sets: 0, level: { ord: l, byg: l, saet: l }, placing: { ord: true, byg: true, saet: true }, hist: { ord: [], byg: [], saet: [] }, rec: { ord: {}, byg: {}, saet: {} } });
const key = (o) => o.w;
/** A child who reads words up to `skill` well, and harder ones worse and worse; guesses 1 of 4. */
function child(skill, sets, seed, mode = 'ord', items = WORDS, k = key) {
  const S = fresh(), r = rng(seed), seen = [], lv = [];
  for (let s = 0; s < sets; s++) {
    const set = pickSet(mode, items, S, k, r); assert.equal(set.length, SET); assert.equal(new Set(set.map(k)).size, SET);
    for (const o of set) { const p = Math.max(0.25, Math.min(0.97, 0.95 - (o.l - skill) * 0.22)); record(mode, k(o), r() < p ? 'clean' : 'miss', S); seen.push(o); }
    S.sets++; adjust(mode, S); lv.push(S.level[mode]);
  }
  return { S, seen, lv };
}
test('a beginner stays low, a good reader gets up fast', () => {
  const end = (k) => { const a = []; for (let i = 0; i < 40; i++) { const { lv } = child(k, 40, i + 1); a.push(lv.slice(-20).reduce((x, y) => x + y) / 20); } return a.reduce((x, y) => x + y) / 40; };
  const low = end(1), mid = end(4), high = end(8); console.log('mean level after 20-40 sets: skill 1 →', low.toFixed(1), '· 4 →', mid.toFixed(1), '· 8 →', high.toFixed(1));
  assert.ok(low < 3.2, 'low ' + low); assert.ok(mid > 3 && mid < 6.5, 'mid ' + mid); assert.ok(high > 6.8, 'high ' + high);
});
test('variation: few repeats, hard words come back', () => {
  const { seen, S } = child(4, 30, 7), uniq = new Set(seen.map(key)).size; console.log(uniq, 'different words in', seen.length);
  assert.ok(uniq > 75); const missed = Object.values(S.rec.ord).filter((r) => r.miss && r.due < S.sets - 6 && r.box === 0); assert.ok(missed.length <= 12, 'forgotten ' + missed.length);
});
test('a word never comes twice in a row of two sets unless it was missed', () => {
  for (let i = 0; i < 30; i++) { const { seen } = child(6, 20, 100 + i); for (let s = 1; s < 20; s++) { const a = new Set(seen.slice(s * SET - SET, s * SET).map(key)); const same = seen.slice(s * SET, s * SET + SET).filter((o) => a.has(key(o))).length; assert.ok(same <= 3, `${same} repeats`); } }
});
test('goes on for ever without running dry', () => { child(9, 400, 3); child(6, 200, 5, 'saet', SENTENCES, (o) => o.id); });
test('wrong pictures look like the word and can never also be right', () => {
  let first = 0, n = 0; for (const o of WORDS) for (let i = 0; i < 4; i++) { const l = lookalikes(o, WORDS, 3, rng(i)); assert.equal(l.length, 3, o.w); assert.equal(new Set(l.map(key)).size, 3); for (const p of l) { assert.ok(p !== o && !(o.x || []).includes(p.w) && !(p.x || []).includes(o.w), `${o.w}/${p.w}`); n++; if (p.w[0] === o.w[0]) first++; } }
  console.log(Math.round((100 * first) / n) + ' % of the wrong answers start with the same letter');
});
test('tiles can always build the word, and the extra ones are no use', () => {
  for (const o of WORDS) { const t = tilesFor(o, WORDS, rng(4)); assert.equal(t.parts.join(''), o.w); const left = t.tiles.slice(); for (const p of t.parts) { const i = left.indexOf(p); assert.ok(i >= 0, o.w); left.splice(i, 1); } assert.ok(left.length >= 1, o.w + ' has no extra'); for (const p of left) assert.ok(!t.parts.includes(p)); assert.ok(t.tiles.length <= 9, o.w + ' ' + t.tiles.length); }
});
test('differing letters', () => { assert.deepEqual(differing('ben', 'bus'), [false, true, true]); assert.deepEqual(differing('fjernsyn', 'fjer'), [false, false, false, false]); assert.equal(distance('hus', 'mus'), 1); });
test('top level holds', () => { const S = fresh(8); S.hist.ord = Array(16).fill(1); assert.equal(adjust('ord', S), 0); assert.equal(S.level.ord, TOP.ord); });
test('the toys come by chance, all before any comes again', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], first = {}, draw = (S, r) => { const id = turn(ids, S, r); assert.equal(turn(ids, S, r), id); S.bag = S.bag.filter((x) => x !== id); S.last = id; S.toys[id] ??= null; return id; };
  for (let k = 1; k <= 400; k++) { const S = { bag: [], last: '', toys: {} }, r = rng(k), seen = Array.from({ length: 40 }, () => draw(S, r)); first[seen[0]] = (first[seen[0]] || 0) + 1; for (let i = 1; i < 40; i++) assert.notEqual(seen[i], seen[i - 1]); for (let i = 0; i < 40; i += 8) assert.equal(new Set(seen.slice(i, i + 8)).size, 8); }
  for (const id of ids) assert.ok(first[id] > 25, `${id} first ${first[id]} of 400`);
  // One that came with an update is mixed into the rest of the pack.
  const at = new Set(); for (let k = 1; k <= 60; k++) { const S = { bag: ['b', 'c', 'x'], last: 'd', toys: { b: 1, c: 1, d: 1, e: 1, f: 1, g: 1, h: 1 } }, r = rng(k); at.add([draw(S, r), draw(S, r), draw(S, r)].indexOf('a')); } assert.deepEqual([...at].sort(), [0, 1, 2]);
});
test('progress can be carried over as text', async () => {
  const box = {}; globalThis.localStorage = { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = v; } };
  const st = await import('../js/core/store.js'); st.load(); st.S.got.push('sol'); st.S.level.ord = 4; st.S.toys.sand = { v: 1 }; const text = st.pack(); st.reset(); assert.equal(st.S.got.length, 0);
  for (const bad of ['', 'hej', '{}', '{"v":1}', 'null', '[1]']) assert.equal(st.unpack(bad), false); assert.ok(st.unpack(` ${text}\n`)); assert.deepEqual(st.S.got, ['sol']); assert.equal(st.S.level.ord, 4); assert.deepEqual(st.S.toys, {}); assert.match(box['fem.v1'], /sol/);
});
