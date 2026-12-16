// Demo flow: open hero market, tap Køb JA, open an account, buy JA, play the speech, see the payout, profile, simulate a week.
const { chromium } = require('playwright');
const out = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:4173/');
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/01-feed.png` });
  await p.click('.card.hero h3');
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/02-market.png` });
  await p.click('.dock .yes');
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/03a-signup.png` });
  await p.click('.onb .primary'); // Fortsæt med MitID
  await p.waitForTimeout(1000);
  await p.screenshot({ path: `${out}/03b-mitid.png` });
  await p.waitForTimeout(1800);
  await p.click('.onb .primary'); // Fortsæt
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/03c-limit.png` });
  await p.click('.onb .primary'); // Sæt grænse
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/03d-deposit.png` });
  await p.click('.onb .primary'); // Indbetal
  await p.waitForTimeout(2600);
  await p.screenshot({ path: `${out}/03e-done.png` });
  await p.click('.onb .primary'); // Fortsæt til dit køb
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/03-sheet.png` });
  const hold = p.locator('.hold');
  const box = await hold.boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down(); await p.waitForTimeout(900); await p.mouse.up();
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/04-receipt.png` });
  await p.click('.receipt .primary');
  await p.waitForTimeout(500);
  await p.click('.tabbar button:nth-child(2)');
  await p.waitForTimeout(500);
  await p.click('.livecard .primary');
  await p.waitForTimeout(20000);
  await p.screenshot({ path: `${out}/05-live.png` });
  await p.waitForSelector('.resolve', { timeout: 20000 });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/06-resolve.png` });
  await p.click('.resolve .primary');
  await p.click('.tabbar button:nth-child(4)');
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/07-profile.png` });
  await p.click('.pbtns .primary');
  await p.waitForTimeout(6000);
  await p.click('.tabbar button:nth-child(3)');
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/08-week-portfolio.png` });
  const kpi = await p.$$eval('.kpis div', (d) => d.map((x) => x.innerText.replace(/\n/g, ': ')));
  console.log(kpi.join(' | '));
  const guide = await p.$$eval('.guide li.ok', (d) => d.length);
  console.log('guide steps done:', guide);
  console.log(await p.$eval('.funnel', (e) => e.innerText).catch(() => 'no funnel line'));
  // phone width, no frame
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  m.on('pageerror', (e) => errs.push('mobile: ' + e.message));
  await m.goto('http://localhost:4173/');
  await m.waitForTimeout(1500);
  await m.screenshot({ path: `${out}/09-mobile.png` });
  console.log('mobile scrollWidth', await m.evaluate(() => document.documentElement.scrollWidth));
  console.log('errors:', errs);
  await b.close();
})();
