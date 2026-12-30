// node tools/icons.mjs - renders the home screen icons in public/ from the book itself.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, newPage, serve } from './browser.mjs';

const ICONS = [['icon-180', 180, false], ['icon-192', 192, false], ['icon-512', 512, false], ['icon-512-maskable', 512, true]];
const server = await serve(), browser = await launch();
try {
  mkdirSync('public', { recursive: true });
  for (const [name, size, mask] of ICONS) {
    const page = await newPage(browser, { w: 600, h: 600, dpr: 1 });
    await page.goto(`${server.url}/lab.html?lab=icon&size=${size}${mask ? '&mask=1' : ''}`);
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000, polling: 100 });
    writeFileSync(`public/${name}.png`, Buffer.from((await page.evaluate(() => window.icon)).split(',')[1], 'base64'));
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
