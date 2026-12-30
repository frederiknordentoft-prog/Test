// Ikon og opstartsbilleder tegnes af spillets egen grafik. Kør med dev-serveren åben: npm run dev -- --port 4316
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const base = process.env.URL ?? 'http://localhost:4316';
const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 1400 } });
await p.goto(base + '/sheet.html');
const shot = (kind, w, h) => p.evaluate(async ([kind, w, h]) => {
  const { Agnes } = await import('/src/art/agnes.ts'); const { hubBack, grad } = await import('/src/art/places.ts'); const { sun, flower, cloud } = await import('/src/art/things.ts');
  const f = new FontFace('Fredoka', 'url(/fonts/fredoka-700.woff2)', { weight: '700' }); document.fonts.add(await f.load());
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), at = (x, y, s, q) => { g.save(); g.translate(x, y); g.scale(s, s); q(); g.restore(); };
  const a = new Agnes(); a.pose = 'cheer'; a.t = 0; for (let i = 0; i < 30; i++) a.step(1 / 60); a.pose = 'wave'; a.hop = 0; a.open = 0.75; a.look = { x: 0, y: 0 }; a.t = 1; a.tilt = 0;
  if (kind === 'icon') {
    g.scale(w / 512, w / 512); grad(g, 512, 512, '#7fd0f7', '#d8f3fb', '#ffe9c7'); at(412, 96, 0.95, () => sun(g, 1, true)); at(90, 90, 0.75, () => cloud(g));
    g.fillStyle = '#8ed481'; g.beginPath(); g.ellipse(256, 540, 420, 150, 0, 0, 7); g.fill(); at(66, 480, 1.7, () => flower(g, 0, '#ff6258')); at(452, 486, 1.7, () => flower(g, 1, '#9b6bdf'));
    at(256, 690, 1.95, () => a.draw(g));
  } else {
    const L = w > h, W = L ? w : h, H = L ? h : w; if (!L) { g.translate(w, 0); g.rotate(Math.PI / 2); }
    const s = Math.min(W / 1180, H / 820); g.scale(s, s); const vw = W / s, vh = H / s; hubBack(g, vw, vh * 1.06, 'dag', false); at(vw * 0.87, vh * 0.17, 1, () => sun(g, 0)); a.pose = 'idle'; at(vw / 2, vh * 0.94, 1.25, () => a.draw(g));
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [t, y, px] of [['Agnes', 0.2, 150], ['Verden', 0.375, 128]]) { g.font = `700 ${px}px Fredoka`; g.strokeStyle = '#fffaf0'; g.lineWidth = px * 0.2; g.strokeText(t, vw / 2, vh * y); g.fillStyle = '#ff8fba'; g.fillText(t, vw / 2, vh * y); }
  }
  return c.toDataURL(kind === 'icon' ? 'image/png' : 'image/jpeg', 0.82).split(',')[1];
}, [kind, w, h]);
mkdirSync('public/icons', { recursive: true }); mkdirSync('public/splash', { recursive: true });
const out = {}; // skrives samlet til sidst: Vite genindlæser siden, når public/ ændrer sig
for (const s of [180, 192, 512]) out[`public/icons/icon-${s}.png`] = await shot('icon', s, s);
// Alle iPad-skærme siden 2017 (punkter; alle er 2x)
const pads = [[744, 1133], [768, 1024], [810, 1080], [820, 1180], [834, 1112], [834, 1194], [834, 1210], [1024, 1366], [1032, 1376]]; let html = '';
for (const [w, h] of pads) for (const o of ['portrait', 'landscape']) {
  const [x, y] = o === 'portrait' ? [w, h] : [h, w], f = `splash/${x}x${y}.jpg`; out['public/' + f] = await shot('splash', x * 2, y * 2);
  html += `<link rel="apple-touch-startup-image" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: 2) and (orientation: ${o})" href="./${f}">\n`;
}
await b.close();
for (const [f, d] of Object.entries(out)) writeFileSync(f, Buffer.from(d, 'base64'));
writeFileSync('splash.html', html);
