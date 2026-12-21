/** Walks the demo in a browser: npm run build && npm run preview, then npm run e2e. Needs a global Playwright. */
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const assert = require('node:assert');

const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const errors = [];

async function open(browser, viewport = { width: 390, height: 844 }) {
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('http://localhost:4174/');
  await page.waitForSelector('.poster');
  return page;
}

async function check(page, where) {
  await page.waitForTimeout(900); // springs at rest
  await page.evaluate(AXE);
  const found = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }));
  for (const v of found.violations)
    errors.push(`${where}: ${v.id} ${v.nodes.map((n) => n.target + ' ' + n.failureSummary.slice(0, 160)).slice(0, 3)}`);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where} scrolls sideways`);
}

const type = async (page, digits) => {
  for (const d of digits) await page.click(`.keypad button[aria-label="${d}"]`);
};

async function signUp(page) {
  await page.click('text=Fortsæt med MitID');
  assert(await page.isDisabled('text=Sæt grænsen'), 'the limit must not be suggested (§ 15)');
  await type(page, '3000');
  await page.click('text=Sæt grænsen');
  await type(page, '2000');
  await page.click('text=Indbetal (simuleret)');
}

async function slide(page) {
  await page.waitForTimeout(500);
  const knob = await page.locator('.slide i').boundingBox();
  await page.mouse.move(knob.x + 20, knob.y + 20);
  await page.mouse.down();
  await page.mouse.move(knob.x + 330, knob.y + 20, { steps: 10 });
  await page.mouse.up();
  await page.waitForSelector('.receipt');
}

const flows = {
  async single(b) {
    const page = await open(b);
    await check(page, 'feed');
    await page.click('.poster .face');
    await check(page, 'market');
    await page.click('.buybar .nej');
    await check(page, 'ticket');
    await page.click('text=Opret konto for at købe');
    await check(page, 'account');
    await signUp(page);
    await slide(page);
    await check(page, 'receipt');
    await page.click('text=Se kuponen');
    await check(page, 'coupons');
    await page.click('.cash');
    await page.waitForSelector('.bet.ended');
    await page.click('.tabs button:nth-child(4)');
    await page.click('.toggle');
    await check(page, 'me');
    await page.click('text=Åbn');
    await check(page, 'desk sheet');
  },
  async combo(b) {
    const page = await open(b);
    await page.click('.daily button');
    await check(page, 'combo');
    await page.click('text=Opret konto for at købe');
    await signUp(page);
    await slide(page);
    await page.click('text=Se kuponen');
    assert.equal(await page.locator('.bet.combo li').count(), 3);
    await page.click('.find');
    await page.keyboard.type('bitcoin');
    await page.waitForFunction(() => document.querySelectorAll('.search .row').length < 12);
    assert.equal(await page.inputValue('input[type=search]'), 'bitcoin');
    await check(page, 'search');
    await page.keyboard.press('Escape');
  },
  async keyboard(b) {
    const page = await open(b);
    await page.locator('.row .pill').first().focus();
    await page.keyboard.press('Enter');
    await page.keyboard.type('5000');
    await page.waitForSelector('text=Højst 1.000 kr pr. køb');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.sheet', { state: 'detached' });
    assert(await page.evaluate(() => document.activeElement.matches('.pill')), 'focus returns');
  },
  async speech(b) {
    const page = await open(b);
    await page.click('.tabs button:nth-child(2)');
    await check(page, 'live');
    await page.click('.big');
    await page.waitForSelector('.word.said', { timeout: 15000 });
    await check(page, 'speech');
  },
  async desk(b) {
    const page = await open(b, { width: 1440, height: 900 });
    await check(page, 'desktop');
    const deck = await page.locator('.deck').boundingBox();
    await page.mouse.move(deck.x + 300, deck.y + 200);
    await page.mouse.down();
    await page.mouse.move(deck.x + 60, deck.y + 200, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(900);
    assert(await page.evaluate(() => document.querySelector('.deck').scrollLeft > 250), 'a mouse can pull the deck');
    assert((await page.locator('.page').count()) === 0, 'a pull is not a tap');
    await page.click('text=Simulér en uge');
    await page.click('text=Afgør næste');
    await page.click('.next');
    await check(page, 'round');
    const hold = await page.locator('.split div').first().locator('b').innerText();
    assert(parseFloat(hold.replace(',', '.')) > 95 && parseFloat(hold.replace(',', '.')) < 97, `customers get ${hold}`);
  },
};

(async () => {
  const browser = await chromium.launch();
  const results = await Promise.allSettled(
    Object.entries(flows).map(([name, run]) => run(browser).catch((e) => errors.push(`${name}: ${e.message}`))),
  );
  await browser.close();
  console.log(errors.length ? errors.join('\n') : `${results.length} flows ok`);
  process.exit(errors.length ? 1 : 0);
})();
