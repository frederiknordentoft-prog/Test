// node tools/check-data.mjs [imgdir]  Checks the word bank and the sentences. Exits 1 on any error.
import fs from 'node:fs'; import path from 'node:path'; import url from 'node:url';
const R = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..'), img = process.argv[2] || path.join(R, 'img');
const E = [], W = [], load = async (f, k) => fs.existsSync(path.join(R, 'data', f)) ? (await import(path.join(R, 'data', f)))[k] : null;
const has = (c) => fs.existsSync(path.join(img, c + '.webp'));
const words = await load('words.js', 'WORDS'), sents = await load('sentences.js', 'SENTENCES');
if (words) {
  const by = new Map(), im = new Map(), K = 'dyr mad natur ting tøj hjem by krop leg musik folk følelser'.split(' '), n = {};
  for (const o of words) { if (by.has(o.w)) E.push('double word ' + o.w); by.set(o.w, o); if (im.has(o.i)) E.push(`picture ${o.i} used by ${im.get(o.i)} and ${o.w}`); im.set(o.i, o.w); }
  for (const o of words) {
    const e = (m) => E.push(`${o.w}: ${m}`);
    if (!/^[a-zæøå]{2,16}$/.test(o.w)) e('spelling'); if (o.s.join('') !== o.w) e('parts do not join'); if (!(o.t >= 0 && o.t < o.s.length)) e('stress');
    if (o.s.some((p) => !/[aeiouyæøå]/.test(p))) e('part without vowel'); if (!(o.l >= 1 && o.l <= 8)) e('level'); if (!has(o.i)) e('no picture ' + o.i); if (!K.includes(o.k)) e('theme ' + o.k);
    for (const x of o.x || []) { if (!by.has(x)) e('x unknown ' + x); if (x === o.w) e('x self'); }
    const d = o.d || []; if (d.length < 2) e('fewer than two d');
    for (const x of d) { if (!by.has(x)) e('d unknown ' + x); if (x === o.w) e('d self'); if ((o.x || []).includes(x) || (by.get(x)?.x || []).includes(o.w)) e(`d ${x} is also in x`); if (by.get(x) && by.get(x).l > o.l + 3) W.push(`${o.w}: d ${x} is much harder`); }
    n[o.l] = (n[o.l] || 0) + 1;
  }
  console.log(words.length, 'words, per level', JSON.stringify(n));
}
if (sents) {
  const ids = new Set(), ts = new Set(), n = {}, bgs = Object.keys(Function(fs.readFileSync(path.join(R, 'js/core/scene.js'), 'utf8').match(/export (const BACKDROPS[\s\S]*?\n};)/)[1] + 'return BACKDROPS')());
  for (const o of sents) {
    const e = (m) => E.push(`${o.id}: ${m}`);
    if (ids.has(o.id)) e('double id'); ids.add(o.id); if (ts.has(o.t)) e('double text'); ts.add(o.t); if (!(o.l >= 1 && o.l <= 6)) e('level'); if (o.no.length !== 3) e('needs three wrong');
    const all = [o.ok, ...o.no].map((s) => JSON.stringify(s)); if (new Set(all).size !== 4) e('two scenes are the same');
    for (const s of [o.ok, ...o.no]) { if (!bgs.includes(s.bg)) e('bg ' + s.bg); if (!s.p.length) e('empty scene'); for (const q of s.p) { if (!has(q[0])) e('no picture ' + q[0]); if (!q.slice(1, 4).every((v) => typeof v === 'number')) e('numbers'); } }
    n[o.l] = (n[o.l] || 0) + 1;
  }
  console.log(sents.length, 'sentences, per level', JSON.stringify(n));
}
if (W.length) console.log('warnings\n ' + W.join('\n ')); console.log(E.length ? 'ERRORS\n ' + E.join('\n ') : 'ok'); process.exit(E.length ? 1 : 0);
