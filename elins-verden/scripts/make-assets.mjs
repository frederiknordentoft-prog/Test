// Ikon og opstartsbilleder tegnes af spillets egen grafik. Kør med dev-serveren åben (npm run dev, port 4326): npm run assets
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const base = process.env.URL ?? 'http://localhost:4326', out = process.env.OUT ?? 'public';
const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 400, height: 300 } });
await p.goto(base + '/ark.html?m=ikoner');
const shot = (kind, w, h) => p.evaluate(async ([kind, w, h]) => {
  const { Elin } = await import('/src/art/elin.ts'), { pony, PONIES } = await import('/src/art/pony.ts'), { grad, hill, tree } = await import('/src/art/places.ts'), { flower, cloud, butterfly } = await import('/src/art/things.ts'), { PAL } = await import('/src/art/kit.ts'), { seeded } = await import('/src/engine/util.ts');
  const f = new FontFace('Fredoka', 'url(/fonts/fredoka-700.woff2)', { weight: '700' }); document.fonts.add(await f.load());
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), at = (x, y, s, q, flip) => { g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); q(); g.restore(); };
  const glow = (x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,250,240,${a})`); q.addColorStop(1, 'rgba(255,250,240,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const glimt = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - r); for (const [a, b] of [[r, 0], [0, r], [-r, 0], [0, -r]]) g.quadraticCurveTo(x, y, x + a, y + b); g.fill(); };
  const rainbow = (x, y, r, k) => ['#ff97a6', '#ffbd8a', '#ffe28f', '#a9e4b4', '#a6d0fb'].forEach((q, i) => { g.strokeStyle = q; g.lineWidth = k + 0.6; g.beginPath(); g.arc(x, y, r - i * k, Math.PI, Math.PI * 2); g.stroke(); });
  // Et stille øjeblik uden blink
  const life = { t: 1, look: { x: 0.2, y: 0 }, seed: 0 };
  if (kind === 'icon') {
    g.scale(w / 512, h / 512); grad(g, 512, 512, '#9d7df0', '#c3a9fa', '#f1dcff'); glow(262, 270, 330, 1); glow(262, 270, 240, 0.8);
    for (const [x, y, r] of [[62, 74, 34], [452, 72, 26], [450, 440, 30], [118, 34, 14]]) glimt(x, y, r, '#ffe27a');
    at(214, 622, 2.6, () => pony(g, life, PONIES.pony));
  } else {
    const L = w > h, W = L ? w : h, H = L ? h : w; if (!L) { g.translate(w, 0); g.rotate(Math.PI / 2); }
    const s = Math.min(W / 1180, H / 820); g.scale(s, s); const vw = W / s, vh = H / s, m = vw / 2, a = new Elin(); a.pose = 'wave'; a.t = 1; for (let i = 0; i < 38; i++) a.step(1 / 60);
    grad(g, vw, vh, '#a58af0', '#cdb8fa', '#f6dcf3'); g.save(); g.globalAlpha = 0.85; rainbow(m, vh * 0.74, 540, 24); g.restore(); glow(m, vh * 0.55, 460, 0.55);
    for (const [x, y, q] of [[0.1, 0.16, 1], [0.9, 0.13, 1.1], [0.77, 0.36, 0.6], [0.2, 0.4, 0.55]]) { g.globalAlpha = 0.92; at(vw * x, vh * y, q, () => cloud(g)); } g.globalAlpha = 1;
    hill(g, vw, vh, vh * 0.66, 22, 3, 0.6, '#b7a5ee'); for (const [x, y, q] of [[0.07, 0.71, 0.75], [0.15, 0.7, 0.55], [0.92, 0.72, 0.8], [0.84, 0.7, 0.55]]) tree(g, vw * x, vh * y, q, '#8fc9b0', true);
    hill(g, vw, vh, vh * 0.75, 16, 2, 2, '#9ad8a4'); hill(g, vw, vh, vh * 0.86, 10, 2.4, 0.4, '#84cd8d');
    const r = seeded(11), K = [PAL.pink, PAL.purple, PAL.yellow, '#fffaf0', PAL.red]; for (let i = 0; i < 26; i++) { const x = r() * vw, y = vh * (0.79 + r() * 0.2), q = 0.8 + r() * 0.5; if (Math.abs(x - m) > 320) at(x, y, q, () => flower(g, i, K[i % 5])); }
    at(m + 128, vh * 0.94, 1.5, () => pony(g, life, PONIES.pony), true); at(m - 192, vh * 0.945, 1.25, () => a.draw(g)); at(m + 330, vh * 0.55, 1.1, () => butterfly(g, 1, PAL.pink));
    for (const [x, y, q] of [[-430, 0.27, 20], [420, 0.24, 24], [-350, 0.56, 14]]) glimt(m + x, vh * y, q, '#fff6c9');
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [t, y, px] of [['Elins', 0.16, 140], ['Verden', 0.33, 122]]) { g.font = `700 ${px}px Fredoka`; g.save(); g.shadowColor = 'rgba(46,31,71,.28)'; g.shadowBlur = 14 * s; g.shadowOffsetY = 8 * s; g.strokeStyle = '#fffaf0'; for (const k of [0.24, 0.17, 0.1]) { g.lineWidth = px * k; g.strokeText(t, m, vh * y); g.shadowColor = 'transparent'; } g.restore(); g.fillStyle = PAL.purple; g.fillText(t, m, vh * y); }
  }
  return c.toDataURL(kind === 'icon' ? 'image/png' : 'image/jpeg', 0.82).split(',')[1];
}, [kind, w, h]);
mkdirSync(out + '/icons', { recursive: true }); mkdirSync(out + '/splash', { recursive: true });
const files = {}; // skrives samlet til sidst: Vite genindlæser siden, når public/ ændrer sig
for (const s of [180, 192, 512]) files[`icons/icon-${s}.png`] = await shot('icon', s, s);
// Alle iPad-skærme siden 2017 (punkter; alle er 2x)
const pads = [[744, 1133], [768, 1024], [810, 1080], [820, 1180], [834, 1112], [834, 1194], [834, 1210], [1024, 1366], [1032, 1376]]; let html = '';
for (const [w, h] of pads) for (const o of ['portrait', 'landscape']) {
  const [x, y] = o === 'portrait' ? [w, h] : [h, w], f = `splash/${x}x${y}.jpg`; files[f] = await shot('splash', x * 2, y * 2);
  html += `<link rel="apple-touch-startup-image" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: 2) and (orientation: ${o})" href="./${f}">\n`;
}
await b.close();
for (const [f, d] of Object.entries(files)) writeFileSync(`${out}/${f}`, Buffer.from(d, 'base64'));
if (out === 'public') writeFileSync('splash.html', html);
