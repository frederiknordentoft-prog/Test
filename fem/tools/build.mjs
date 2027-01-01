// node tools/build.mjs  Copies what the game needs to dist/ and writes the offline list. There is nothing to compile.
import fs from 'node:fs'; import path from 'node:path'; import url from 'node:url'; import { createHash } from 'node:crypto';
const R = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..'), D = path.join(R, 'dist');
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D);
for (const f of ['css', 'js', 'data', 'img', 'fonts', 'icons', 'launch', 'vendor', 'index.html', 'manifest.webmanifest']) fs.cpSync(path.join(R, f), path.join(D, f), { recursive: true, filter: (p) => !p.endsWith('.md') });
const sizes = [[744, 1133], [768, 1024], [810, 1080], [820, 1180], [834, 1112], [834, 1194], [834, 1210], [1024, 1366], [1032, 1376]];
const links = sizes.flatMap(([w, h]) => [['portrait', w, h], ['landscape', h, w]].map(([o, a, b]) => `<link rel="apple-touch-startup-image" media="screen and (device-width:${w}px) and (device-height:${h}px) and (-webkit-device-pixel-ratio:2) and (orientation:${o})" href="./launch/${a * 2}x${b * 2}.png">`)).join('\n');
const page = path.join(D, 'index.html'); fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace('<!--launch-->', links));
const now = new Intl.DateTimeFormat('da-DK', { timeZone: 'Europe/Copenhagen', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()), at = (t) => now.find((p) => p.type === t).value;
const version = `${JSON.parse(fs.readFileSync(path.join(R, 'package.json'))).version} (${at('day')}/${at('month')} ${at('hour')}.${at('minute')})`;
fs.writeFileSync(path.join(D, 'js/version.js'), `export const VERSION = '${version}';\n`);
const files = [], walk = (d) => { for (const f of fs.readdirSync(d).sort()) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : files.push(path.relative(D, p)); } }; walk(D);
const need = files.filter((f) => !f.startsWith('launch/') && f !== 'index.html'), hash = createHash('sha256'); for (const f of files) hash.update(f).update(fs.readFileSync(path.join(D, f)));
const id = hash.digest('hex').slice(0, 10);
fs.writeFileSync(path.join(D, 'sw.js'), `// Everything is fetched at install and served from the cache. A new version waits until the page says 'begin' on the front page.
const CACHE = 'fem-${id}', MINE = CACHE + ' ' + self.registration.scope, OURS = (k) => k.startsWith('fem-') && k.endsWith(' ' + self.registration.scope);
const FILES = ${JSON.stringify(['./', ...need])};
// A few at a time: 500 requests at once make Safari drop some of them.
async function fill() { const c = await caches.open(MINE), q = FILES.slice(); await Promise.all(Array.from({ length: 8 }, async () => { for (let f; (f = q.shift()); ) { if (await c.match(f)) continue; const r = await fetch(new Request(f, { cache: 'reload' })); if (!r.ok) throw new Error(f); await c.put(f, r); } })); }
self.addEventListener('install', (e) => e.waitUntil(fill()));
self.addEventListener('message', (e) => { if (e.data === 'begin') self.skipWaiting(); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => OURS(k) && k !== MINE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(self.registration.scope)) return;
  const key = q.mode === 'navigate' ? './' : q;
  // Another app on this origin may have emptied every cache: then it is filled again behind the answer.
  e.respondWith(caches.open(MINE).then((c) => c.match(key, { ignoreSearch: true, ignoreVary: true })).then((r) => { if (!r && key === './') e.waitUntil(fill().catch(() => {})); return r || fetch(q); }));
});
`);
const mb = files.reduce((n, f) => n + fs.statSync(path.join(D, f)).size, 0) / 1e6; console.log(`dist/ ${files.length + 1} files, ${mb.toFixed(1)} MB, ${id}, version ${version}`);
