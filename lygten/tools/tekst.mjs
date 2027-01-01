// Does every page's text fit, at every size she can choose, on every screen? node tools/tekst.mjs
import { serve, launch, newPage } from './browser.mjs';
const s = await serve(), b = await launch(); let bad = 0;
try { const p = await newPage(b, { w: 1180, h: 820 }); await p.goto(s.url + '/'); await p.waitForFunction(() => window.lygten?.th.world, null, { timeout: 30000 }); await p.evaluate(() => { window.lygten.th.render = () => {}; });
  for (const [w, h] of [[1180, 820], [820, 1180], [1366, 1024], [744, 1133], [1024, 768], [390, 844], [844, 390], [375, 667]]) { await p.setViewportSize({ width: w, height: h });
    const r = await p.evaluate(async () => { const q = window.lygten, out = [], least = [99, 99, 99]; for (const b of Object.values(q.books)) { await q.begin(b, 0); const R = q.reader, lines = document.querySelector('.linjer'); for (let i = 0; i < b.sider.length; i++) { lines.replaceChildren(...b.sider[i].linjer.map((t) => q.line(t))); for (const z of [0, 1, 2]) { q.saved.settings.size = z; R.layout(); const f = parseFloat(lines.style.fontSize); least[z] = Math.min(least[z], f); const wide = [...lines.querySelectorAll('.ord')].some((e) => e.getBoundingClientRect().right > innerWidth - 4); if (lines.scrollHeight > lines.clientHeight + 1 || wide) out.push(`${b.nr}.${i + 1} str ${z} ${f}px`); } } } q.saved.settings.size = 1; return { out, least }; });
    console.log(`${w}x${h}`, 'mindste skrift', r.least.join('/'), r.out.length ? r.out : 'alt er der'); bad += r.out.length; }
  if (bad || p.errors.length) { console.log(p.errors); process.exitCode = 1; }
} finally { await b.close(); await s.close(); }
