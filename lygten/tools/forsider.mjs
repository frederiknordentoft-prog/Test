// Draws the covers with the book's own engine: public/forsider/<nr>f.webp in colour and <nr>g.webp in pencil.
import { mkdirSync, writeFileSync } from 'node:fs';
import { serve, launch, newPage } from './browser.mjs';
// story: landscape, side, seconds, and what of the picture is seen: middle x and y of it (0..1) and its height (0..1).
const C = JSON.parse(process.env.C ?? 'null') ?? { 1: ['1b', 7, 3.5, 0.5, 0.52, 1], 2: ['2b', 6, 5, 0.53, 0.5, 0.94], 3: ['3b', 9, 4, 0.5, 0.52, 0.94], 4: ['4b', 8, 3.5, 0.5, 0.52, 1], 5: ['5a', 4, 5, 0.47, 0.5, 0.94], 6: ['6b', 5, 6, 0.5, 0.5, 1] }; const only = process.argv[2]?.split(',');
const s = await serve(), b = await launch(); mkdirSync('public/forsider', { recursive: true });
try { const W = 1200, H = 1600, p = await newPage(b, { w: W, h: H }); await p.goto(s.url + '/lab.html'); await p.waitForFunction(() => window.lab);
  for (const [nr, [id, side, t, x, y, k]] of Object.entries(C)) { if (only && !only.includes(nr)) continue;
    const pics = await p.evaluate(([id, side, t, x, y, k, W, H]) => window.lab.cover(id, side, t, x, y, k, W, H), [id, side, t, x, y, k, W, H]);
    for (const [q, d] of Object.entries(pics)) { const f = `public/forsider/${nr}${q}.webp`; writeFileSync(f, Buffer.from(d, 'base64')); console.log(f, Math.round(d.length * 0.75 / 1024), 'kB'); } }
} finally { await b.close(); await s.close(); }
