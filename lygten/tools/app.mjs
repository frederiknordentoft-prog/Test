// Walk through the real app and photograph it: node tools/app.mjs out.jpg 1180x820[@phone] step step ...
// steps: hjem | bog:N | side:N.P | tryk | vent:ms | slut | ord:tekst | ark | klik:selector | aften
import { writeFileSync } from 'node:fs';
import { serve, launch, newPage } from './browser.mjs';
const [out, size, ...steps] = process.argv.slice(2), [w, h] = size.split('x').map(Number), s = await serve(process.env.DIST ? 'dist' : 'dev'), b = await launch(), pics = [];
try {
  const p = await newPage(b, { w, h, dpr: 1 }); await p.goto(s.url + '/'); await p.waitForFunction(() => window.lygten?.th.world, null, { timeout: 30000 });
  // Software rendering is slow: time is driven by hand, so a second is a second.
  const run = (sec) => p.evaluate((sec) => { const { th } = window.lygten; for (let i = 0; i < sec * 30; i++) th.update(1 / 30); window.lygten.reader?.tick(); }, sec);
  const ready = async () => { for (let i = 0; i < 60; i++) { await run(0.5); if (await p.evaluate(() => !window.lygten.reader || (!window.lygten.reader.busy && !window.lygten.th.walking))) return; await p.waitForTimeout(120); } };
  const snap = async (n) => { await p.waitForTimeout(600); await p.evaluate(() => window.lygten.th.render()); pics.push({ n, b: (await p.screenshot({ type: 'jpeg', quality: 90 })).toString('base64') }); };
  for (const q of steps) {
    const [k, v] = q.split(/:(.*)/s);
    if (k === 'hjem') { await p.evaluate(() => window.lygten.goHome()); await run(1); } else if (k === 'bog') { await p.locator('.bog').nth(+v - 1).evaluate((e) => e.click()); } else if (k === 'ark') { await p.locator('.top .knap, .hjem .knap').last().evaluate((e) => e.click()); }
    else if (k === 'side') { const [n, i] = v.split('.').map(Number); await p.evaluate(async ([n, i]) => { const b = Object.values(window.lygten.books).find((q) => q.nr === n); await window.lygten.begin(b, i - 1); }, [n, i]); await ready(); }
    else if (k === 'tryk') { await p.evaluate(() => window.lygten.reader.press()); await run(0.05); } else if (k === 'vent') { await run(+v / 1000); continue; } else if (k === 'naeste') { await run(12); await p.evaluate(() => window.lygten.reader.press()); await ready(); }
    else if (k === 'ord') await p.locator(`[data-ord="${v}"]`).first().evaluate((e) => e.click()); else if (k === 'aften') { await p.locator('.skift').nth(2).locator('button').nth(1).evaluate((e) => e.click()); } else if (k === 'klik') await p.locator(v).first().evaluate((e) => e.click()); else if (k === 'laest') { await p.evaluate((v) => { const s = window.lygten.saved; for (const q of v.split(',')) { const [n, i] = q.split('.').map(Number); s.pages[n] = i; s.mark[n] = i < 11 ? i : 0; if (i > 10) s.done[n] = 1; s.words += i * 24; } }, v); continue; }
    await snap(q);
  }
  const k = Math.min(1, 1900 / (Math.min(pics.length, 3) * w)), c = Math.min(pics.length, 3), W = Math.round(w * k), H = Math.round(h * k), p2 = await newPage(b, { w: c * (W + 8), h: Math.ceil(pics.length / c) * (H + 8) });
  await p2.setContent(`<body style="margin:0;background:#888;display:grid;gap:8px;grid-template-columns:repeat(${c},${W}px)">${pics.map((q) => `<img style="width:${W}px;height:${H}px" src="data:image/jpeg;base64,${q.b}">`).join('')}`);
  writeFileSync(out, await p2.screenshot({ type: 'jpeg', quality: 90 })); console.log(out, p.errors.length ? p.errors : 'ingen fejl');
} finally { await b.close(); await s.close(); }
