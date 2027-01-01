// Somebody impatient has got hold of it: taps everywhere, turns the tablet, leaves and comes back. node tools/uro.mjs [seed] [rounds]
import { serve, launch, newPage } from './browser.mjs';
let seed = +(process.argv[2] ?? 1); const n = +(process.argv[3] ?? 140), r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, s = await serve(process.env.DIST ? 'dist' : 'dev'), b = await launch(), t0 = Date.now();
try {
  const p = await newPage(b, { w: 700, h: 500 }), only = process.argv[4]; await p.goto(s.url + '/'); await p.waitForFunction(() => window.lygten?.th.world, null, { timeout: 30000 });
  await p.evaluate(() => { window.lygten.th.f.quality = 0; }); const seen = new Set(); let did = {};
  for (let i = 0; i < n && Date.now() - t0 < 55000; i++) {
    const k = r(), a = k < 0.62 ? 'main' : k < 0.8 ? 'tap' : k < 0.86 ? 'key' : k < 0.9 ? 'size' : k < 0.94 ? 'back' : k < 0.97 ? 'home' : 'word'; did[a] = (did[a] ?? 0) + 1;
    const v = await p.evaluate(({ r, only }) => { const q = window.lygten; for (let i = 0; i < 90; i++) q.th.update(1 / 30); q.reader?.tick(); const bad = [...document.querySelectorAll('.linjer')].some((e) => e.scrollHeight > e.clientHeight + 2); if (!q.reader && !document.querySelector('.ark')) { const l = document.querySelectorAll('.bog'); (only ? l[only - 1] : l[Math.floor(r * l.length)])?.click(); setTimeout(() => document.querySelector('.ark .stor')?.click(), 30); } return { bad, at: q.reader ? q.reader.book.nr + '.' + (q.reader.page + 1) : 'hjem' }; }, { r: r(), only }); seen.add(v.at); if (v.bad) { console.log('teksten løber over', v.at, await p.viewportSize()); process.exitCode = 1; }
    const z = p.viewportSize();
    if (a === 'main') await p.evaluate(() => (document.querySelector('.ark .stor') ?? document.querySelector('.bund .stor'))?.click()); else if (a === 'tap') await p.mouse.click(r() * z.width, r() * z.height); else if (a === 'key') await p.keyboard.press(['ArrowRight', 'Escape', ' '][Math.floor(r() * 3)]);
    else if (a === 'size') await p.setViewportSize([{ width: 700, height: 500 }, { width: 500, height: 700 }, { width: 844, height: 390 }, { width: 390, height: 844 }][Math.floor(r() * 4)]); else if (a === 'back') await p.evaluate(() => document.querySelector('.bund .knap')?.click()); else if (a === 'home') await p.evaluate(() => document.querySelector('.top .knap')?.click()); else await p.evaluate(() => document.querySelector('.linjer .ord')?.click());
    await p.waitForTimeout(15);
  }
  console.log(Math.round((Date.now() - t0) / 1000) + ' s', did, 'sider:', seen.size, p.errors.length ? p.errors : 'ingen fejl'); if (p.errors.length) process.exitCode = 1;
} finally { await b.close(); await s.close(); }
