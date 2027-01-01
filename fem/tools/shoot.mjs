// node tools/shoot.mjs --toy sand --out /some/dir [--size 1180x820] [--secs 12] [--script file.mjs]
// Plays a toy with a simulated finger and saves pictures. The script may export default async ({page, down, move, up, wait, shot, W, H}) => {}.
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import url from 'node:url';
const require = createRequire('/opt/node22/lib/node_modules/');
let pw; try { pw = require('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); }
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
export const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
export function serve(root = ROOT, port = 0) {
  return new Promise((ok) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r); }); s.listen(port, '127.0.0.1', () => ok({ close: () => s.close(), base: `http://127.0.0.1:${s.address().port}` })); });
}
export const launch = () => pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
if (process.argv[1] && import.meta.url === url.pathToFileURL(path.resolve(process.argv[1])).href) {
  const toy = arg('toy'), out = arg('out', '.'), [W, H] = arg('size', '1180x820').split('x').map(Number), secs = +arg('secs', 12);
  fs.mkdirSync(out, { recursive: true });
  const s = await serve(), b = await launch(), page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true });
  const errs = []; page.on('pageerror', (e) => errs.push('pageerror ' + (e.stack || e))); page.on('console', (m) => m.type() === 'error' && errs.push('console ' + m.text()));
  await page.goto(`${s.base}/dev/toy.html?toy=${toy}&secs=999&fresh=1`);
  const wait = (ms) => page.waitForTimeout(ms), m = page.mouse;
  const api = { page, W, H, wait, down: async (x, y) => { await m.move(x, y); await m.down(); }, move: (x, y, steps = 12) => m.move(x, y, { steps }), up: () => m.up(), shot: async (n) => { await page.screenshot({ path: path.join(out, `${toy}-${W}x${H}-${n}.png`) }); } };
  const t0 = Date.now();
  const f = arg('script');
  if (f) await (await import(url.pathToFileURL(path.resolve(f)).href)).default(api);
  else {
    await wait(700); await api.shot('0-start');
    let n = 1;
    while (Date.now() - t0 < secs * 1000) { const x = W * (0.25 + Math.random() * 0.5), y = H * (0.3 + Math.random() * 0.3); await api.down(x, y); await api.move(W * (0.25 + Math.random() * 0.5), H * (0.3 + Math.random() * 0.4), 20); await wait(900); await api.up(); await wait(300); if (n < 5) await api.shot(String(n++)); }
    await page.evaluate(() => self.__finish()); await api.shot('9-end');
  }
  console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'no errors', '·', ((Date.now() - t0) / 1000).toFixed(1) + 's'); await b.close(); s.close();
}
