// node tools/audio-render.mjs OUTDIR scene [scene ...]   ('all' for every scene in src/lab/audio.ts)
// Drives the real engine through an OfflineAudioContext in Chromium and writes what would reach the speaker.
import { mkdirSync, writeFileSync } from 'node:fs';
import { serve, launch, newPage } from './browser.mjs';
import { wav } from './audio-wav.mjs';
const [dir, ...names] = process.argv.slice(2);
const s = await serve(), b = await launch();
let code = 0;
try {
  const p = await newPage(b);
  await p.goto(`${s.url}/lab.html?lab=audio`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  mkdirSync(dir, { recursive: true });
  for (const n of names[0] === 'all' ? await p.evaluate(() => window.audioLab.names) : names) {
    const raw = Buffer.from(await p.evaluate((k) => window.audioLab.scene(k), n), 'base64'), f = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
    writeFileSync(`${dir}/${n}.wav`, wav([f.filter((_, i) => i % 2 === 0), f.filter((_, i) => i % 2 === 1)], 48000));
    console.log(n);
  }
  if (p.errors.length) code = 1;
} catch (e) { console.error(e); code = 1; }
await b.close(); await s.close();
process.exit(code);
