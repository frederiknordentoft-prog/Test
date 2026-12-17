// Pool bets and the new categories: the crypto tab, a pool market, the stake sheet, the receipt, the portfolio, and the panel's legal frame.
const { chromium } = require('playwright');
const axe = require.resolve('axe-core/axe.min.js');
const out = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const run = async (name) => {
    await p.addScriptTag({ path: axe });
    const r = await p.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0].target}`));
    console.log(name, r.length ? r : 'ok');
  };
  await p.goto('http://localhost:4173/');
  await p.waitForTimeout(2000);
  for (const c of ['Videnskab', 'Krypto og aktier']) {
    await p.locator('.cats button', { hasText: c }).click();
    await p.waitForTimeout(700);
    await p.screenshot({ path: `${out}/p-${c.split(' ')[0]}.png` });
  }
  await run('krypto tab');
  await p.locator('.card h3', { hasText: 'Stiger bitcoin mere end ether' }).click();
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/p-market.png` });
  await run('pool market');
  await p.evaluate(() => document.querySelector('.scroll-y.market').scrollTo(0, 900));
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/p-market2.png` });
  await p.click('.dock .yes');
  await p.waitForTimeout(800);
  await p.click('.onb .primary'); await p.waitForTimeout(2800);
  await p.click('.onb .primary'); await p.waitForTimeout(700);
  await p.click('.onb .primary'); await p.waitForTimeout(700);
  await p.click('.onb .primary'); await p.waitForTimeout(2600);
  await p.click('.onb .primary'); await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/p-sheet.png` });
  await run('pool sheet');
  await p.locator('.hold').focus();
  await p.keyboard.press('Enter');
  await p.waitForTimeout(1000);
  await p.screenshot({ path: `${out}/p-receipt.png` });
  await p.keyboard.press('Escape'); await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelector('.scroll-y.market').scrollTo(0, 700));
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/p-position.png` });
  await p.locator('.tabbar button', { hasText: 'Portefølje' }).click();
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/p-portfolio.png` });
  await run('portfolio');
  const legal = p.locator('.legal-list');
  await legal.scrollIntoViewIfNeeded();
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/p-panel.png` });
  // a pool round in the fixed series: the electricity price
  await p.locator('.tabbar button', { hasText: 'Pulsen' }).click().catch(() => {});
  await p.waitForTimeout(700);
  await p.locator('.cats button', { hasText: 'Alle' }).click();
  await p.waitForTimeout(500);
  await p.locator('.rcard h3', { hasText: 'elpris' }).first().click().catch(async () => { await p.locator('.rcard').nth(1).locator('h3').click(); });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/p-elround.png` });
  console.log('errors', errs);
  await b.close();
})();
