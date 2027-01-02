// Which words come next, and how hard. Pure functions over the saved state: no DOM, no clock.
/** Tasks in a set, and beads on the thread. */
export const SET = 8;
export const TOP = { ord: 8, byg: 8, saet: 6 };
const REST = [1, 3, 8, 16, 32, 64]; // sets until a word comes back, by box

export const shuffle = (a, rnd = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** The items for the next set. Opens with something safe, mixes in what was hard last time, may end with a stretch. */
export function pickSet(mode, items, S, keyOf, rnd = Math.random) {
  const L = S.level[mode], rec = S.rec[mode], now = S.sets, out = [], used = new Set();
  const take = (o) => { if (o && !used.has(keyOf(o))) { used.add(keyOf(o)); out.push(o); return true; } return false; };
  const seen = (o) => rec[keyOf(o)];
  const resting = (o) => { const r = seen(o); return r && r.due > now; };
  const due = items.filter((o) => seen(o) && !resting(o) && o.l <= L + 1);
  const missed = shuffle(due.filter((o) => seen(o).box === 0), rnd), old = shuffle(due.filter((o) => seen(o).box > 0), rnd).sort((a, b) => seen(a).due - seen(b).due);
  const freshAt = (l) => shuffle(items.filter((o) => o.l === l && !seen(o)), rnd);
  const h = S.hist[mode], strong = h.length >= 5 && h.slice(-5).every(Boolean) && L < TOP[mode];

  for (const o of missed.slice(0, 3)) take(o);
  for (const o of old.slice(0, 2)) take(o);
  const stretch = strong ? freshAt(L + 1)[0] : null, room = SET - (stretch ? 1 : 0);
  for (const o of freshAt(L)) if (out.length < room) take(o);
  // The level is used up: older words, then neighbours, and at last anything at all.
  for (const o of [...missed, ...old]) if (out.length < room) take(o);
  for (let d = 1; d < 8 && out.length < room; d++) for (const l of [L - d, L + d]) for (const o of freshAt(l)) if (out.length < room) take(o);
  for (const o of shuffle(items, rnd).sort((a, b) => (seen(a)?.due || 0) - (seen(b)?.due || 0))) if (out.length < room) take(o);
  const s = (o) => o.l * 10 + (o.w || o.t).length;
  const easy = out.reduce((a, b) => (s(b) < s(a) ? b : a));
  const rest = shuffle(out.filter((o) => o !== easy), rnd);
  return [easy, ...rest, ...(stretch && !used.has(keyOf(stretch)) ? [stretch] : [])].slice(0, SET);
}

/** result: 'clean' (read alone, first try), 'help' (heard it), 'miss' (one wrong) or 'guess' (more). */
export function record(mode, key, result, S) {
  const r = (S.rec[mode][key] ||= { n: 0, ok: 0, miss: 0, box: 0, due: 0 });
  r.n++;
  if (result === 'clean') { r.ok++; r.box = Math.min(5, r.box + 1); } else { r.box = 0; if (result === 'miss' || result === 'guess') r.miss++; }
  r.due = S.sets + REST[r.box];
  const h = S.hist[mode]; h.push(result === 'clean' ? 1 : 0); if (h.length > 20) h.shift();
  return r;
}

/** The first time in a module: start from what the words already showed. */
export function carry(mode, S) {
  if (mode === 'ord' || !S.placing[mode] || Object.keys(S.rec[mode]).length || !Object.keys(S.rec.ord).length) return;
  S.level[mode] = Math.max(S.level[mode], Math.min(TOP[mode], S.level.ord - (mode === 'byg' ? 2 : 1)));
}

/** After a set. Returns how the level moved. Aims at eight to nine right out of ten. */
export function adjust(mode, S) {
  const h = S.hist[mode], one = h.slice(-SET), two = h.slice(-2 * SET), sum = (a) => a.reduce((x, y) => x + y, 0);
  let step = 0;
  if (S.placing[mode]) { if (one.length === SET && sum(one) >= SET - 1) step = 2; else S.placing[mode] = false; }
  if (!step && one.length === SET && sum(one) === SET) step = 1;
  if (!step && two.length === 2 * SET && sum(two) >= 14) step = 1;
  if (!step && one.length === SET && sum(one) <= 3) step = -1;
  if (!step && two.length === 2 * SET && sum(two) <= 10) step = -1;
  const to = Math.max(1, Math.min(TOP[mode], S.level[mode] + step));
  step = to - S.level[mode];
  if (step) { S.level[mode] = to; S.hist[mode] = []; }
  return step;
}

/** Whose turn it is among the toys: a shuffled pack, so chance decides, but all come before any comes again and never the same twice in a row. */
export function turn(ids, S, rnd = Math.random) {
  S.bag = S.bag.filter((id, i, a) => ids.includes(id) && a.indexOf(id) === i);
  if (!S.bag.length) { S.bag = shuffle(ids, rnd); if (S.bag[0] === S.last) S.bag.push(S.bag.shift()); }
  // A toy that came with a new version goes into the pack she is halfway through.
  for (const id of ids) if (!(id in S.toys) && !S.bag.includes(id)) S.bag.splice(Math.floor(rnd() * (S.bag.length + 1)), 0, id);
  return S.bag[0];
}

/** Edit distance. */
export function distance(a, b) {
  const p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let q = p[0]; p[0] = i; for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, q + (a[i - 1] === b[j - 1] ? 0 : 1)); q = t; } }
  return p[b.length];
}

/** Wrong pictures whose words look like the right one, so the first letter is not enough. */
export function lookalikes(o, words, n, rnd = Math.random) {
  const by = new Map(words.map((w) => [w.w, w])), bad = (p) => p.w === o.w || (o.x || []).includes(p.w) || (p.x || []).includes(o.w);
  const out = shuffle((o.d || []).map((w) => by.get(w)).filter((p) => p && !bad(p)), rnd).slice(0, n);
  if (out.length < n) {
    const near = words.filter((p) => !bad(p) && !out.includes(p)).map((p) => [distance(o.w, p.w) - (p.w[0] === o.w[0] ? 1.5 : 0) + Math.abs(p.l - o.l) * 0.3 + rnd() * 0.8, p]).sort((a, b) => a[0] - b[0]);
    for (const [, p] of near) { if (out.length >= n) break; out.push(p); }
  }
  return out;
}

/** Marks the letters of b that are not in step with a (longest common subsequence). */
export function differing(a, b) {
  const m = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) m[i][j] = a[i] === b[j] ? 1 + m[i + 1][j + 1] : Math.max(m[i + 1][j], m[i][j + 1]);
  const out = new Array(b.length).fill(true); let i = 0, j = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { out[j] = false; i++; j++; } else if (m[i + 1][j] >= m[i][j + 1]) i++; else j++; }
  return out;
}

const TWINS = { b: 'pd', p: 'bd', d: 'tb', t: 'dk', g: 'kj', k: 'gt', f: 'vs', v: 'fb', s: 'fv', m: 'n', n: 'm', l: 'r', r: 'l', j: 'gi', h: 'n', a: 'eæ', e: 'æi', i: 'ey', o: 'åu', u: 'oy', y: 'øi', æ: 'eø', ø: 'yæ', å: 'oa' };
/** A spelling a child might believe in: hjul → jul, hvid → vid, bold → bol. */
const SLIPS = [[/^hj/, 'j'], [/^hv/, 'v'], [/nd$/, 'n'], [/ld$/, 'l'], [/d$/, 't'], [/æ/, 'e'], [/ø/, 'y'], [/å/, 'o'], [/e/, 'æ'], [/o/, 'å'], [/y/, 'ø']];
const slip = (p, not) => SLIPS.filter(([r]) => r.test(p)).map(([r, t]) => p.replace(r, t)).find((q) => q && !not.includes(q));
/** Tiles for building a word: its own pieces and two that are easily mistaken for them. */
export function tilesFor(o, words, rnd = Math.random) {
  const whole = o.s.length > 1 && (o.l >= 6 || o.w.length > 6), parts = whole ? o.s.slice() : [...o.w], extra = [];
  if (whole) {
    for (const p of shuffle(parts, rnd)) { const q = slip(p, parts); if (q) { extra.push(q); break; } }
    const pool = shuffle([...new Set(words.flatMap((w) => (w.s.length > 1 ? w.s : [])))].filter((p) => !parts.includes(p)), rnd).map((p) => [Math.min(...parts.map((q) => distance(p, q) - (p[0] === q[0] ? 0.5 : 0) + Math.abs(p.length - q.length) * 0.3)), p]).sort((a, b) => a[0] - b[0]);
    for (const [, p] of pool) { if (extra.length >= 2) break; if (!extra.includes(p)) extra.push(p); }
  } else {
    for (const c of shuffle([...new Set(parts)], rnd)) { const t = [...(TWINS[c] || '')].find((x) => !parts.includes(x) && !extra.includes(x)); if (t) extra.push(t); if (extra.length >= 2) break; }
  }
  return { parts, tiles: shuffle([...parts, ...extra], rnd), whole };
}
