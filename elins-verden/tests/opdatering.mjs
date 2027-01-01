// Versionsfeltet på startskærmen hele vejen: nyeste → en ny lægges op → hentes → klar → tryk → den nye kører. Og uden net.
// node tests/opdatering.mjs (bygger først to udgaver i en midlertidig mappe)
import { execSync } from 'node:child_process'; import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, readdirSync, statSync } from 'node:fs'; import { createServer } from 'node:http'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { assert, browser, sleep } from './lib.mjs';
const T = mkdtempSync(join(tmpdir(), 'elin-')), A = join(T, 'a'), B = join(T, 'b'), type = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', woff2: 'font/woff2', png: 'image/png', mp3: 'audio/mpeg', webmanifest: 'application/json' };
execSync('npx vite build', { stdio: 'ignore' }); cpSync('dist', A, { recursive: true }); cpSync('dist', B, { recursive: true });
// Den "nye": samme spil med et andet nummer
const V = JSON.parse(readFileSync(join(A, 'version.json'))), walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
for (const f of walk(B).filter((f) => /\.js$/.test(f))) writeFileSync(f, readFileSync(f, 'utf8').replaceAll(`\`${V.version}\``, '`9.9`').replaceAll(`"${V.version}"`, '"9.9"').replaceAll(`ersion ${V.version}`, 'ersion 9.9')); // også dér, hvor nummeret er flettet ind i teksten
const NY = 'nynynynyny', maerk = (d, id, version) => { for (const f of ['sw.js', 'index.html']) writeFileSync(join(d, f), readFileSync(join(d, f), 'utf8').replace(V.id, id)); writeFileSync(join(d, 'version.json'), JSON.stringify({ ...V, id, version })); };
maerk(B, NY, '9.9'); const C = join(T, 'c'); cpSync('dist', C, { recursive: true }); maerk(C, 'sammenummer', V.version); // C: lagt op samme dag uden nyt nummer
let rod = A, langsom = 0, knaek = false; const srv = createServer(async (q, r) => { const p = join(rod, q.url.split('?')[0].replace(/\/$/, '/index.html')); try { const b = readFileSync(p); if (knaek && /voice/.test(p)) { r.writeHead(503); return void r.end(); } if (langsom && /voice/.test(p)) await sleep(langsom); r.writeHead(200, { 'content-type': type[p.split('.').pop()] ?? 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise((r) => srv.listen(0, r)); const U = `http://localhost:${srv.address().port}/?test`;
const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }), p = await ctx.newPage(); let indlaest = 0; p.on('load', () => indlaest++);
const stand = () => p.evaluate(() => ({ ...__elin.udgave })), vent = async (s, ms = 20000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(100)) { const o = await stand().catch(() => null); if (o?.stand === s) return o; } throw new Error(`kom aldrig til "${s}", men står på ${JSON.stringify(await stand())}`); }, billede = (n) => process.env.OUT && p.screenshot({ path: `${process.env.OUT}/version-${n}.png` });
const frem = () => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))), felt = async () => { const n = await p.evaluate(() => __elin.nodes().find((n) => n.tag === 'version')); await p.touchscreen.tap(n.x, n.y); };
let fejl = 0;
try {
  await p.goto(U); await vent('nyeste'); await p.evaluate(() => navigator.serviceWorker.ready); await sleep(500); await billede('nyeste'); console.log('✓ nyeste', V.version);
  await p.reload(); await vent('nyeste'); console.log('✓ stadig nyeste fra offline-lageret');
  knaek = true; rod = B; await frem(); await vent('fejl'); await billede('fejl'); console.log('✓ frem fra baggrunden: spørger igen, og en hentning, der knækker, siges højt');
  knaek = false; langsom = 2500; const h = await vent('henter', 30000); assert(h.ny === '9.9', 'forkert nyt nummer'); await sleep(300); await billede('henter'); console.log('✓ prøver selv igen og henter', h.ny);
  await vent('klar'); await sleep(300); await billede('klar'); const n0 = indlaest; console.log('✓ klar');
  await felt(); await sleep(1500); await vent('nyeste');
  assert((await p.evaluate(() => navigator.serviceWorker.controller && fetch('sw.js').then(() => 1))) && indlaest === n0 + 1, `genindlæst ${indlaest - n0} gange`); assert(await p.evaluate(() => __elin.scene.name === 'title'), 'spillet gik i gang ved trykket'); await billede('skiftet'); console.log('✓ et tryk skiftede til den nye, én genindlæsning');
  await sleep(2500); assert(indlaest === n0 + 1, 'bliver ved med at genindlæse'); console.log('✓ bliver stående');
  await ctx.setOffline(true); await p.reload(); await vent('net'); await billede('net'); console.log('✓ uden net: siger, at den ikke kan se efter');
  await ctx.setOffline(false); langsom = 0; await felt(); await vent('nyeste'); await ctx.setOffline(true); await felt(); await vent('net'); console.log('✓ et tryk uden net siger det også, når der før stod nyeste');
  await ctx.setOffline(false); rod = C; await frem(); await vent('klar'); console.log('✓ samme nummer, nyt indhold: opdaget');
} catch (e) { fejl = 1; console.log('✗', e.message); }
await browser.close(); srv.close(); rmSync(T, { recursive: true }); process.exit(fejl);
