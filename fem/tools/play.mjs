// node tools/play.mjs <outdir> [WxH] [mode]  Plays the whole loop with a simulated finger and takes pictures on the way.
import { serve, launch } from './shoot.mjs'; import fs from 'node:fs'; import path from 'node:path';
const [out, size = '1180x820', mode = 'ord', lvl = ''] = process.argv.slice(2), [W, H] = size.split('x').map(Number); fs.mkdirSync(out, { recursive: true });
const s = await serve(process.env.ROOT || undefined), b = await launch(), ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, serviceWorkers: 'block' }), p = await ctx.newPage(), errs = [];
p.on('pageerror', (e) => errs.push(e.stack || String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('response', (r) => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
const shot = (n) => p.screenshot({ path: path.join(out, `${mode}${lvl}-${size}-${n}.png`) }), wait = (ms) => p.waitForTimeout(ms);
if (lvl) await ctx.addInitScript((l) => { if (!localStorage.getItem('fem.v1')) localStorage.setItem('fem.v1', JSON.stringify({ v: 1, level: { ord: +l, byg: +l, saet: +l }, sets: 6 })); }, lvl);
// A stand-in for the iPad's Danish voice, so the page looks and waits as it does there.
await ctx.addInitScript(() => { const v = { name: 'Sara', lang: 'da-DK', voiceURI: 'sara', localService: true }; self.__said = []; const syn = { speaking: false, pending: false, getVoices: () => [v], addEventListener() {}, cancel() { this.speaking = false; }, speak(u) { self.__said.push(u.text); this.speaking = true; setTimeout(() => { this.speaking = false; u.onend?.(); }, 350 + u.text.length * 40); } }; Object.defineProperty(self, 'speechSynthesis', { value: syn }); self.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } }; });
await p.goto(s.base + '/'); await wait(1300); await shot('0home');
const tap = async (sel) => { const r = await (typeof sel === 'string' ? p.locator(sel).first() : sel).boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await wait(40); await p.mouse.up(); };
await tap('.p-' + mode); await wait(1500);
const data = await p.evaluate(async () => { const w = (await import('./data/words.js')).WORDS, q = (await import('./data/sentences.js')).SENTENCES; return { w: Object.fromEntries(w.map((o) => [o.w, o])), q: Object.fromEntries(q.map((o) => [o.id, o])) }; });
const st = () => p.evaluate(() => JSON.parse(localStorage.getItem('fem.v1')));
for (let i = 0; i < 5; i++) {
  const key = (await st()).open[mode].keys[i]; await wait(500); await shot(`1q${i}`);
  if (mode === 'byg') { const o = data.w[key]; for (let g = 0; g < 20 && !(await p.$('.fused')); g++) { const t = await p.evaluate((parts) => { const n = document.querySelectorAll('.slot .piece').length, e = [...document.querySelectorAll('.nest .piece')].find((x) => x.p === (parts.length === document.querySelectorAll('.slot').length ? parts[n] : o[n])); if (e) e.dataset.go = 1; return !!e; }, document_parts(o, await p.locator('.slot').count())); if (!t) break; await tap('.nest .piece[data-go]'); await wait(330); } await wait(450); if (i < 2) await shot(`2a${i}`); }
  else {
    const right = mode === 'ord' ? await p.evaluate((c) => [...document.querySelectorAll('.tile')].findIndex((t) => t.querySelector('img').src.includes('/' + c + '.webp')), data.w[key].i) : await p.evaluate((ok) => [...document.querySelectorAll('.card')].findIndex((c) => { const im = [...c.querySelectorAll('img')]; return im.length === ok.p.length && im.every((m, j) => m.src.includes('/' + ok.p[j][0] + '.webp') && Math.abs(parseFloat(m.style.top) - ok.p[j][2]) < 0.01 && Math.abs(parseFloat(m.style.width) - ok.p[j][3]) < 0.01 && Math.abs(parseFloat(m.style.left) - (ok.p[j][1] - ok.p[j][3] / 2)) < 0.01 && /scaleX/.test(m.style.transform) === !!ok.p[j][4]?.f); }), data.q[key].ok);
    const sel = mode === 'ord' ? '.tile' : '.card', all = p.locator(sel), n = await all.count();
    if (i === 1) { await tap(all.nth((right + 1) % n)); await wait(900); await shot('2wrong'); await wait(1200); }
    await tap(all.nth(right)); await wait(430); if (i < 2) await shot(`3right${i}`);
  }
  for (let k = 0; k < 90 && (await p.evaluate((m) => JSON.parse(localStorage.getItem('fem.v1')).open[m]?.res.length ?? 9, mode)) <= i; k++) await wait(100);
  await wait(300);
}
function document_parts(o, n) { return n === o.s.length && n !== o.w.length ? o.s : [...o.w]; }
await wait(1900); await shot('4room');
if (await p.$('.door')) { await tap('.door:nth-child(2)'); await wait(700); }
await p.mouse.move(W * 0.4, H * 0.4); await p.mouse.down(); await p.mouse.move(W * 0.6, H * 0.5, { steps: 25 }); await wait(700); await p.mouse.up(); await wait(900); await shot('5play');
if (process.env.SKIP) { const t = Date.now(); await tap('.skip'); await p.waitForSelector('.summary'); console.log('skip to summary', Date.now() - t, 'ms'); } else await p.evaluate(() => self.__endPlay()); await p.waitForSelector('.summary', { timeout: 12000 }); await wait(1100); await shot('6sum');
await tap('.summary .icon'); await wait(1300); await shot('7home'); await tap('.shelf'); await wait(1100); await shot('8shelf'); await tap('.shelves .icon'); await wait(1000);
const g = await p.locator('.gear').boundingBox(); await p.mouse.move(g.x + 20, g.y + 20); await p.mouse.down(); await wait(1500); await p.mouse.up(); await wait(900); await shot('9grown');
console.log(size, mode, lvl, JSON.stringify((await st()).level), errs.length ? 'ERRORS\n' + [...new Set(errs)].join('\n') : 'no errors'); await b.close(); s.close();
