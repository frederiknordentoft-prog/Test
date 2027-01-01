// node tools/images.mjs <library dir>  Copies exactly the pictures the game uses into img/.
import fs from 'node:fs'; import path from 'node:path'; import url from 'node:url';
const R = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..'), lib = process.argv[2];
const { WORDS } = await import(path.join(R, 'data/words.js')), { SENTENCES } = await import(path.join(R, 'data/sentences.js'));
const use = new Set(['1f319', '1f3e0', '1f989']);
for (const w of WORDS) use.add(w.i); for (const s of SENTENCES) for (const c of [s.ok, ...s.no]) for (const p of c.p) use.add(p[0]);
fs.mkdirSync(path.join(R, 'img'), { recursive: true });
for (const f of fs.readdirSync(path.join(R, 'img'))) if (f.endsWith('.webp') && !f.startsWith('toy-') && f !== 'forside.webp' && !use.has(f.replace('.webp', ''))) fs.unlinkSync(path.join(R, 'img', f));
for (const c of use) fs.copyFileSync(path.join(lib, c + '.webp'), path.join(R, 'img', c + '.webp'));
console.log(use.size, 'pictures');
