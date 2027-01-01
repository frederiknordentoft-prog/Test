// node tools/icons.mjs  Draws the app icon and the plain launch pictures.
import { launch, ROOT } from './shoot.mjs'; import fs from 'node:fs'; import path from 'node:path';
const C = ['#F2603C', '#F5B84B', '#4FB99F', '#4E8FD0', '#D07FBE'], b = await launch(), p = await b.newPage(); fs.mkdirSync(path.join(ROOT, 'launch'), { recursive: true });
const draw = (size, inset) => p.evaluate(([S, C, inset]) => {
  const k = document.createElement('canvas'); k.width = k.height = S; const x = k.getContext('2d'), u = S / 100;
  const g = x.createRadialGradient(34 * u, 24 * u, 4 * u, 50 * u, 50 * u, 82 * u); g.addColorStop(0, '#4a2639'); g.addColorStop(1, '#1b0e18'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  const s = 1 - inset * 2, at = (i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return [50 + Math.cos(a) * 25 * s, 51.5 + Math.sin(a) * 25 * s]; }, r = 14.2 * s;
  C.forEach((c, i) => {
    const [cx, cy] = at(i).map((v) => v * u), R = r * u; x.save();
    x.fillStyle = 'rgba(10,3,8,.5)'; x.filter = `blur(${2 * u}px)`; x.beginPath(); x.ellipse(cx + 1.6 * u, cy + 3.4 * u, R, R, 0, 0, 7); x.fill(); x.filter = 'none';
    x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip(); const d = x.createRadialGradient(cx - R * .25, cy - R * .35, R * .1, cx, cy, R * 1.05); d.addColorStop(0, c); d.addColorStop(.62, c); d.addColorStop(1, '#2b1622'); x.fillStyle = d; x.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    const l = x.createRadialGradient(cx + R * .32, cy + R * .5, 0, cx + R * .32, cy + R * .5, R * .75); l.addColorStop(0, 'rgba(255,255,255,.62)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    x.translate(cx - R * .36, cy - R * .46); x.rotate(-.55); x.filter = `blur(${.5 * u}px)`; x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.ellipse(0, 0, R * .3, R * .17, 0, 0, 7); x.fill(); x.restore();
  });
  return k.toDataURL('image/png');
}, [size, C, inset]);
const put = (f, d) => fs.writeFileSync(path.join(ROOT, f), Buffer.from(d.split(',')[1], 'base64'));
put('icons/icon-180.png', await draw(180, 0)); put('icons/icon-192.png', await draw(192, 0)); put('icons/icon-512.png', await draw(512, 0)); put('icons/icon-512-maskable.png', await draw(512, 0.1));
for (const [w, h] of [[744, 1133], [768, 1024], [810, 1080], [820, 1180], [834, 1112], [834, 1194], [834, 1210], [1024, 1366], [1032, 1376]]) for (const [a, c] of [[w * 2, h * 2], [h * 2, w * 2]]) put(`launch/${a}x${c}.png`, await p.evaluate(([a, c]) => { const k = document.createElement('canvas'); k.width = a; k.height = c; const x = k.getContext('2d'); x.fillStyle = '#2b1622'; x.fillRect(0, 0, a, c); return k.toDataURL('image/png'); }, [a, c]));
await b.close();
