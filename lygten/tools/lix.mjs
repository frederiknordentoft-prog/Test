// LIX for a story file: node tools/lix.mjs data/historier/*.json
// LIX = words per sentence + 100 * (words longer than six letters) / words. A sentence ends at . ! ? or :
import { readFileSync } from 'node:fs';
export const words = (s) => s.match(/[\p{L}]+(?:[-'’][\p{L}]+)*/gu) ?? [];
export const sentences = (s) => s.split(/[.!?:]+/).filter((q) => words(q).length);
export function lix(text) {
  const w = words(text), s = sentences(text), long = w.filter((q) => q.length > 6);
  return { lix: w.length / s.length + (100 * long.length) / w.length, words: w.length, sentences: s.length, long, longest: Math.max(...s.map((q) => words(q).length)) };
}
export const storyText = (h) => h.sider.map((p) => p.linjer.join('\n')).join('\n');
if (process.argv[1]?.endsWith('lix.mjs')) {
  let bad = 0;
  for (const f of process.argv.slice(2)) {
    const h = JSON.parse(readFileSync(f, 'utf8')), r = lix(storyText(h)), off = Math.abs(r.lix - h.lix), fail = [];
    if (off > 0.3) fail.push(`LIX ${r.lix.toFixed(2)} skal være ${h.lix} ± 0,3`);
    if (r.longest > h.lix + 4) fail.push(`længste sætning er ${r.longest} ord, højst ${h.lix + 4}`);
    if (h.lix <= 5 && r.long.length) fail.push(`ord over 6 bogstaver: ${r.long.join(', ')}`);
    if (h.lix > 5 && r.long.length > 4) fail.push(`for mange lange ord: ${r.long.join(', ')}`);
    h.sider.forEach((p, i) => {
      if (p.linjer.length < 3 || p.linjer.length > 5) fail.push(`side ${i + 1}: ${p.linjer.length} linjer, skal være 3-5`);
      for (const l of p.linjer) if (l.length > 46) fail.push(`side ${i + 1}: linje på ${l.length} tegn, højst 46: ${l}`);
    });
    const uniq = new Set(words(storyText(h)).map((q) => q.toLowerCase()));
    console.log(`${fail.length ? 'FEJL' : 'ok  '} ${h.titel} · LIX ${r.lix.toFixed(2)} (mål ${h.lix}) · ${r.words} ord, ${uniq.size} forskellige · ${r.sentences} sætninger · ${h.sider.length} sider`);
    for (const q of fail) console.log('     - ' + q);
    bad += fail.length;
  }
  process.exitCode = bad ? 1 : 0;
}
