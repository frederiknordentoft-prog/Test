// The icon: Sif and her lantern, in front of the moon. node tools/ikon.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { serve, launch, newPage } from './browser.mjs';
const [id, side, t, x, y, k] = JSON.parse(process.env.C ?? '["1b",8,0.3,0.375,0.495,0.4]'), s = await serve(), b = await launch(); mkdirSync('public', { recursive: true });
try { const W = 2400, H = 1760, p = await newPage(b, { w: W, h: H }); await p.goto(s.url + '/lab.html'); await p.waitForFunction(() => window.lab);
  const pics = await p.evaluate(async ([id, side, t, x, y, k, W, H]) => { const { th } = window.lab, out = {}; window.lab.size(W, H); th.view.bleed = [200, 200, 200, 200]; await window.lab.open(id); th.seek(th.stations.findIndex((q) => q.side === side), t); th.f.doneX = th.f.drawnX = 1e6; th.render();
    const h = H * k; for (const n of [180, 192, 512]) { let c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(document.querySelector('canvas'), x * W - h / 2, y * H - h / 2, h, h, 0, 0, n, n); out[n] = c.toDataURL('image/png').split(',')[1]; } return out; }, [id, side, t, x, y, k, W, H]);
  for (const [n, d] of Object.entries(pics)) { writeFileSync(`public/ikon-${n}.png`, Buffer.from(d, 'base64')); console.log(n, Math.round(d.length * 0.75 / 1024), 'kB'); }
} finally { await b.close(); await s.close(); }
