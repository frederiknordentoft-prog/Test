// node tools/audio-sounds.mjs OUTDIR [filter]   Renders every pre-rendered sound (and a set of sample voices) to WAV, in node. No browser.
import { mkdirSync, writeFileSync } from 'node:fs';
import { wav } from './audio-wav.mjs';
const [dir, filter = ''] = process.argv.slice(2);
if (!dir) throw new Error('usage: node tools/audio-sounds.mjs OUTDIR [filter]');
const { createServer } = await import('vite');
const s = await createServer({ root: new URL('..', import.meta.url).pathname, logLevel: 'error', cacheDir: `node_modules/.vite-${process.pid}`, server: { middlewareMode: true, watch: null, ws: false }, optimizeDeps: { noDiscovery: true } });
const { catalog, renderSound } = await s.ssrLoadModule('/src/audio/catalog.ts');
const { MOODS, renderVoice } = await s.ssrLoadModule('/src/audio/voice.ts');
const { SAMPLE_VOICES } = await s.ssrLoadModule('/src/lab/audio-samples.ts');
mkdirSync(dir, { recursive: true });
const cost = {};
const out = (id, render) => {
  if (!id.includes(filter)) return;
  const t = performance.now(), c = render(), ms = performance.now() - t, kind = id.split('/').slice(0, 2).join('/');
  cost[kind] = (cost[kind] ?? 0) + ms;
  writeFileSync(`${dir}/${id.replaceAll('/', '-')}.wav`, wav(c.ch, c.sr));
};
for (const id of catalog()) out(id, () => renderSound(id));
for (const [name, v] of Object.entries(SAMPLE_VOICES)) for (const m of MOODS) out(`voice/${name}/${m}`, () => renderVoice(v, m, 0));
console.log(Object.entries(cost).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(0)}ms`).join('  '), '| total', Object.values(cost).reduce((a, b) => a + b, 0).toFixed(0), 'ms');
await s.close();
process.exit(0);
