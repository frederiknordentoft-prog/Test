// Shared by all tools: a private vite server (or a static dist server) and a Chromium page with software WebGL.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(`${execSync('npm root -g').toString().trim()}/playwright`); }

export async function serve(mode = 'dev') {
  const vite = await import('vite');
  const root = new URL('..', import.meta.url).pathname;
  if (mode === 'dist') {
    const s = await vite.preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
    return { url: s.resolvedUrls.local[0].replace(/\/$/, ''), close: () => s.close() };
  }
  const s = await vite.createServer({ root, logLevel: 'error', cacheDir: `node_modules/.vite-${process.pid}`, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
  await s.listen();
  return { url: `http://127.0.0.1:${s.httpServer.address().port}`, close: async () => { await s.close(); execSync(`rm -rf node_modules/.vite-${process.pid}`, { cwd: root }); } };
}
export async function launch() {
  return pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
}
/** iPad 11" landscape by default. */
export async function newPage(browser, { w = 1180, h = 820, dpr = 1, touch = true, ...ctx } = {}) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, ...ctx });
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => { page.errors.push(String(e.stack || e)); console.error('PAGE ERROR', e.stack || e); });
  page.on('console', (m) => { if (m.type() === 'error') { page.errors.push(m.text()); console.error('CONSOLE', m.text()); } });
  return page;
}
