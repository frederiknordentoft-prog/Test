// One file per story instead of 347: fewer things to fetch before the book works without a network.
// node tools/stemme/pak.mjs        public/stemme/*.mp3 -> public/stemme/<story>.mp3, places in data/stemme.json as [start, length]
// node tools/stemme/pak.mjs ud     and back again, for tjek.py and for replacing single lines
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const dir = new URL('../../public/stemme/', import.meta.url), at = new URL('../../data/stemme.json', import.meta.url), index = JSON.parse(readFileSync(at, 'utf8')), book = (k) => k.replace('titel-', '').split('-')[0];
if (process.argv[2] === 'ud') { for (const [k, [a, n]] of Object.entries(index.linjer)) writeFileSync(new URL(`${k}.mp3`, dir), readFileSync(new URL(`${book(k)}.mp3`, dir)).subarray(a, a + n)); }
else {
  const all = readdirSync(dir).filter((f) => f.endsWith('.mp3') && f.includes('-')).map((f) => f.slice(0, -4)).sort(new Intl.Collator('da', { numeric: true }).compare), missing = Object.keys(index.linjer).filter((k) => !all.includes(k));
  if (missing.length) throw new Error('Mangler: ' + missing.join(', ') + ' (kør først: pak.mjs ud)');
  const packs = {}, linjer = {}; for (const k of all) { const b = readFileSync(new URL(`${k}.mp3`, dir)), p = (packs[book(k)] ??= { n: 0, parts: [] }); linjer[k] = [p.n, b.length]; p.n += b.length; p.parts.push(b); }
  for (const [n, p] of Object.entries(packs)) { writeFileSync(new URL(`${n}.mp3`, dir), Buffer.concat(p.parts)); console.log(n, p.parts.length, p.n); }
  writeFileSync(at, JSON.stringify({ linjer })); for (const k of all) rmSync(new URL(`${k}.mp3`, dir));
}
