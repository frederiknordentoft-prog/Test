// Accessibility check with axe-core on the feed, a market page and the buy sheet.
const { chromium } = require('playwright');
const axe = require.resolve('axe-core/axe.min.js');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto('http://localhost:4173/');
  await p.waitForTimeout(1500);
  const run = async (name) => {
    await p.addScriptTag({ path: axe });
    const r = await p.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0].target}`));
    console.log(name, r.length ? r : 'ok');
  };
  await run('feed');
  await p.click('.card.hero h3'); await p.waitForTimeout(800); await run('market');
  await p.click('.dock .yes'); await p.waitForTimeout(800); await run('sheet');
  await b.close();
})();
