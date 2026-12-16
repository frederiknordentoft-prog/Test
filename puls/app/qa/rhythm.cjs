// Fixed series: feed row, a round, buy, fast-forward to settlement, the next round, the panel. Usage: node qa/rhythm.cjs <out-dir>
const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:4173/');
  await p.waitForTimeout(2000);
  await p.locator('.rcard').first().scrollIntoViewIfNeeded();
  await p.evaluate(() => document.querySelector('.feed').scrollBy(0, 60));
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/r1-feed.png` });
  // the series that closes first, so fast-forward settles the round we buy into
  const first = await p.evaluate(() => {
    const cards = [...document.querySelectorAll('.rcard')];
    const secs = cards.map((c) => { const t = c.querySelector('.cd').textContent; const d = t.match(/(\d+) d (\d+) t/); if (d) return +d[1] * 86400 + +d[2] * 3600; const parts = t.split(':').map(Number); return parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + parts[1]; });
    return secs.indexOf(Math.min(...secs));
  });
  await p.locator('.rcard h3').nth(first).click();
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/r2-round.png` });
  await p.evaluate(() => document.querySelector('.market').scrollBy(0, 560));
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/r3-past.png` });
  // hover a bar
  const svg = p.locator('.rounds svg');
  const bb = await svg.boundingBox();
  await p.mouse.move(bb.x + bb.width * 0.6, bb.y + bb.height * 0.4);
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/r3b-hover.png` });
  // buy JA: account first
  await p.click('.dock .yes');
  await p.waitForTimeout(700);
  await p.click('.onb .primary'); await p.waitForTimeout(2900);
  await p.click('.onb .primary'); await p.waitForTimeout(700);
  await p.click('.onb .primary'); await p.waitForTimeout(700);
  await p.click('.onb .primary'); await p.waitForTimeout(2600);
  await p.click('.onb .primary'); await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/r4-sheet.png` });
  const hold = p.locator('.hold');
  const box = await hold.boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down(); await p.waitForTimeout(900); await p.mouse.up();
  await p.waitForTimeout(700);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(600);
  // fast-forward in the panel
  await p.getByRole('button', { name: 'Spol til næste afgørelse' }).click();
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/r5-settled.png` });
  const fort = p.getByRole('button', { name: 'Fortsæt' });
  if (await fort.count()) { await fort.first().click(); await p.waitForTimeout(600); }
  await p.evaluate(() => document.querySelector('.market').scrollTo(0, 0));
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/r6-next.png` });
  await p.click('.nextround');
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/r7-newround.png` });
  await p.evaluate(() => { const h = [...document.querySelectorAll('.panel h3')].find((x) => x.textContent === 'Fast rytme'); h.scrollIntoView(); });
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/r8-panel.png` });
  // mobile width
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  m.on('pageerror', (e) => errs.push(e.message));
  await m.goto('http://localhost:4173/');
  await m.waitForTimeout(1500);
  await m.locator('.rcard').first().scrollIntoViewIfNeeded();
  await m.screenshot({ path: `${out}/r9-mobile.png` });
  console.log('scrollWidth', await m.evaluate(() => document.documentElement.scrollWidth));
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
