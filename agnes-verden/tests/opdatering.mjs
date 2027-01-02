// Versionsfeltet på startskærmen hele vejen: nyeste → en ny lægges op → hentes → klar → tryk → den nye kører. Og alt det, der kan gå galt undervejs.
// node tests/opdatering.mjs [prøve …]  (bygger først udgaverne i en midlertidig mappe)
import { execSync } from 'node:child_process'; import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, readdirSync, renameSync, existsSync, statSync } from 'node:fs'; import { createServer } from 'node:http'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { assert, browser, sleep } from './lib.mjs';
const T = mkdtempSync(join(tmpdir(), 'agnes-')), [A, B, C, D] = ['a', 'b', 'c', 'd'].map((d) => join(T, d)), type = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', woff2: 'font/woff2', png: 'image/png', mp3: 'audio/mpeg', webmanifest: 'application/json' };
execSync('npx vite build', { stdio: 'ignore' }); for (const d of [A, B, C, D]) cpSync('dist', d, { recursive: true });
const V = JSON.parse(readFileSync(join(A, 'version.json'))), walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
// B er "den nye" med et andet nummer, også dér hvor det er flettet ind i teksten. C er lagt op samme dag uden nyt nummer
for (const f of walk(B).filter((f) => /\.js$/.test(f))) writeFileSync(f, readFileSync(f, 'utf8').replaceAll(`\`${V.version}\``, '`9.9`').replaceAll(`"${V.version}"`, '"9.9"').replaceAll(`ersion ${V.version}`, 'ersion 9.9'));
const maerk = (d, id, version) => { for (const f of ['sw.js', 'index.html']) writeFileSync(join(d, f), readFileSync(join(d, f), 'utf8').replaceAll(V.id, id)); writeFileSync(join(d, 'version.json'), JSON.stringify({ ...V, id, version })); };
maerk(B, 'nynynynyny', '9.9'); maerk(C, 'sammenummer', V.version);
// D er som dem fra før versionsfeltet: uden mærke i siden
maerk(D, 'gammelgamm', '2.0'); writeFileSync(join(D, 'index.html'), readFileSync(join(D, 'index.html'), 'utf8').replace(/<meta name="udgave"[^>]*>/, '')); writeFileSync(join(D, 'sw.js'), readFileSync(join(D, 'sw.js'), 'utf8').replace(/if \(!\(await \(await c\.match.*\n/, '\n'));

// E er den udgave, der lå på nettet, da versionsfeltet kom til (hentet fra git): den, der sidder fast på iPads i dag
const E = join(T, 'e'), PAA_NETTET = 'e07ec466f7f3'; try { execSync(`git archive --format=tar ${PAA_NETTET} agnes-verden | tar -x -C ${T}`, { cwd: execSync('git rev-parse --show-toplevel').toString().trim(), stdio: 'ignore', shell: '/bin/bash' }); renameSync(join(T, 'agnes-verden'), E); } catch { /* ikke i dette klon: prøverne springes over */ }

// Serveren: rod = den udgave, der ligger på nettet. saer[fil] = { rod, status, vent, haeng, max }
let rod = A, saer = {}, spurgt = {};
const srv = createServer(async (q, r) => {
  const f = q.url.split('?')[0].replace(/^\//, '') || 'index.html', s = saer[f] ?? {}; spurgt[f] = (spurgt[f] ?? 0) + 1; if (s.haeng) return; if (s.vent) await sleep(s.vent);
  if (s.status) { r.writeHead(s.status, { 'content-type': 'application/json' }); return void r.end('{"message":"fejl"}'); }
  try { const b = readFileSync(join(s.rod ?? rod, f)); r.writeHead(200, { 'content-type': type[f.split('.').pop()] ?? 'application/octet-stream', 'cache-control': s.max ? `max-age=${s.max}` : 'no-store' }); r.end(b); } catch { r.writeHead(404); r.end(); }
});
await new Promise((r) => srv.listen(0, r)); const U = `http://localhost:${srv.address().port}/?test`;
const side = async (ctx) => {
  const p = await ctx.newPage(), s = { p, n: 0 }; p.on('load', () => s.n++);
  s.nu = () => p.evaluate(() => ({ ...__agnes.udgave, id: document.querySelector('meta[name=udgave]').content, scene: __agnes.scene.name })).catch(() => ({}));
  s.vent = async (st, ms = 15000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(80)) { const o = await s.nu(); if (o.stand === st) return o; } throw new Error(`kom aldrig til "${st}", men står på ${JSON.stringify(await s.nu())}`); };
  s.aldrig = async (st, ms) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(60)) assert((await s.nu()).stand !== st, `siger "${st}"`); };
  s.frem = () => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  s.felt = async () => { const n = await p.evaluate(() => __agnes.nodes().find((n) => n.tag === 'version')); await p.touchscreen.tap(n.x, n.y); };
  s.aabn = async () => { await p.goto(U); await p.waitForFunction(() => window.__agnes?.scene, null, { timeout: 15000 }); }; s.lager = () => p.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  s.skud = async (n) => { if (process.env.OUT) { await sleep(250); await p.screenshot({ path: `${process.env.OUT}/version-${n}.png` }); } };
  s.skiftet = async (id, n = 1) => { const f = s.n; await s.felt(); for (let i = 0; i < 150 && s.n === f; i++) await sleep(80); const o = await s.vent('nyeste'); assert(o.id === id && o.scene === 'title', `kører ${JSON.stringify(o)}`); await sleep(1200); assert(s.n === f + n, `genindlæst ${s.n - f} gange`); };
  return s;
};
const klarA = async (s) => { rod = A; await s.aabn(); await s.vent('nyeste'); await s.lager(); await sleep(300); };
/** Lægger et barns ting i den gamle udgaves lager, og efterser dem efter skiftet. */
const GEMT = { flowers: 23, hair: '#2f2a35', level: { kage: 7, tog: 5 }, hem: ['titel.navn', 'titel.sol'], ver: 2 };
const gem = (s) => s.p.evaluate(async (g) => {
  localStorage.setItem('agnes-verden-v1', JSON.stringify(Object.assign(__agnes.store, g))); // også i spillet selv, som gemmer, når siden lukkes
  const db = await new Promise((ok, no) => { const r = indexedDB.open('agnes-verden', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('drawings', { autoIncrement: true }); }; r.onsuccess = () => ok(r.result); r.onerror = no; });
  const t = db.transaction(['kv', 'drawings'], 'readwrite'); t.objectStore('kv').put(new Uint8Array(200000).fill(7).buffer, 'song'); for (const n of [11, 12]) t.objectStore('drawings').add(new Uint8Array(90000).fill(n).buffer); await new Promise((ok) => { t.oncomplete = ok; }); db.close();
}, GEMT);
const efterse = async (s) => {
  const o = await s.p.evaluate(async (ks) => {
    const ls = JSON.parse(localStorage.getItem('agnes-verden-v1')), db = await new Promise((ok) => { const r = indexedDB.open('agnes-verden', 1); r.onsuccess = () => ok(r.result); }), alt = (n) => new Promise((ok) => { const r = db.transaction(n).objectStore(n).getAll(); r.onsuccess = () => ok(r.result.map((b) => { const a = new Uint8Array(b); return [a.length, a[0], a.every((x) => x === a[0])].join(); })); }), v = (q) => Object.fromEntries(ks.map((k) => [k, q[k]]));
    return { ls: v(ls), spil: v(__agnes.store), kv: await alt('kv'), tegn: await alt('drawings') };
  }, Object.keys(GEMT));
  for (const k of ['ls', 'spil']) assert(JSON.stringify(o[k]) === JSON.stringify(GEMT), `${k} ændret: ${JSON.stringify(o[k])}`);
  assert(o.kv.join('|') === '200000,7,true' && o.tegn.join('|') === '90000,11,true|90000,12,true', `IndexedDB ændret: ${JSON.stringify([o.kv, o.tegn])}`);
};
const gammelPaaNettet = async (s) => { rod = E; await s.aabn(); await s.lager(); await sleep(500); await gem(s); await s.p.reload(); await s.p.waitForFunction(() => window.__agnes?.scene); assert(!(await s.p.$('meta[name=udgave]')), 'det er ikke den gamle'); await s.skud('gammel'); };
const nyKoerer = async (s, f) => { for (let i = 0; i < 250 && s.n === f; i++) await sleep(80); const o = await s.vent('nyeste'); assert(o.id === V.id, `kører ${JSON.stringify(o)}`); await sleep(1500); assert(s.n === f + 1, `genindlæst ${s.n - f} gange`); const k = await s.p.evaluate(() => caches.keys()); assert(k.join() === 'agnes-verden-' + V.id, 'lageret: ' + k); await efterse(s); };
const PR = {
  async 'hele vejen'(s) { await klarA(s); await s.skud('nyeste'); await s.p.reload(); await s.vent('nyeste'); rod = B; saer['voice.bin'] = { vent: 1500 }; await s.frem(); const h = await s.vent('henter'), n0 = s.n; assert(h.ny === '9.9', 'forkert nummer'); await s.skud('henter'); await s.vent('klar'); await s.skud('klar'); await sleep(1500); assert(s.n === n0, 'genindlæste uden tryk'); await s.skiftet('nynynynyny'); await s.skud('skiftet'); },
  async 'uden net'(s, ctx) { await klarA(s); await ctx.setOffline(true); await s.p.reload(); await s.vent('net'); await s.skud('net'); await ctx.setOffline(false); await s.vent('nyeste'); await ctx.setOffline(true); await s.felt(); await s.vent('net'); },
  async 'samme nummer, nyt indhold'(s) { await klarA(s); rod = C; await s.frem(); await s.vent('klar'); await s.skiftet('sammenummer'); },
  async 'en fil kan ikke hentes'(s) { await klarA(s); rod = B; saer['voice.bin'] = { status: 503 }; await s.frem(); await s.vent('fejl'); await s.skud('fejl'); saer = {}; await s.vent('klar', 30000); },
  async 'blandede filer fra et mellemlager'(s) { await klarA(s); rod = B; saer['index.html'] = { rod: A }; await s.frem(); await s.vent('fejl'); await s.aldrig('klar', 1500); assert((await s.p.evaluate(() => caches.keys())).length === 1, 'den blandede udgave blev gemt'); saer = {}; await s.felt(); await s.vent('klar'); await s.skiftet('nynynynyny'); },
  async 'to faner'(s, ctx) { await klarA(s); const s2 = await side(ctx); await s2.aabn(); await s2.vent('nyeste'); rod = B; await s.p.bringToFront(); await s.frem(); await s.vent('klar'); await s2.frem(); await s2.vent('klar'); await s.skiftet('nynynynyny'); await s2.p.bringToFront(); assert(s2.n === 1, 'den anden fane blev genindlæst'); await sleep(600); await s2.vent('klar'); await s2.skiftet('nynynynyny'); },
  async 'langsomt svar'(s) { await klarA(s); rod = B; saer['version.json'] = { haeng: 1 }; await s.frem(); await sleep(900); await s.aldrig('nyeste', 2000); saer = {}; await s.frem(); await s.vent('klar'); },
  async 'version.json halter bagefter'(s) { await klarA(s); rod = B; saer['version.json'] = { rod: A }; await s.frem(); await s.vent('klar'); await s.felt(); await sleep(3000); assert((await s.nu()).id === 'nynynynyny', 'skiftede ikke'); },
  async 'sw.js halter bagefter'(s) { await klarA(s); rod = B; saer['sw.js'] = { rod: A }; await s.frem(); await s.vent('henter'); await s.aldrig('nyeste', 1000); saer = {}; await s.vent('klar', 30000); },
  async 'fejlsvar'(s) { await klarA(s); saer['version.json'] = { status: 500 }; await s.felt(); await s.vent('net'); saer = {}; await s.vent('nyeste', 30000); },
  async 'første hentning knækker'(s) { rod = A; saer['voice.bin'] = { status: 503 }; await s.aabn(); await s.vent('nyeste'); await sleep(800); saer = {}; await s.frem(); await s.lager(); rod = B; await sleep(500); await s.frem(); await s.vent('klar'); await s.skiftet('nynynynyny'); },
  async 'første besøg med gammel side'(s) { rod = B; saer['index.html'] = { rod: A }; for (const f of walk(A).filter((f) => /\.(js|css)$/.test(f) && !/sw\.js$/.test(f)).map((f) => f.slice(A.length + 1))) saer[f] = { rod: A }; await s.aabn(); await s.aldrig('nyeste', 1500); saer = {}; await s.vent('klar', 30000); await s.skiftet('nynynynyny'); },
  async 'fra før versionsfeltet'(s) { rod = D; await s.p.goto(U); await s.p.waitForFunction(() => window.__agnes?.scene); await s.lager(); await sleep(500); rod = B; const f = s.n; await s.p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update())); for (let i = 0; i < 100 && s.n === f; i++) await sleep(80); const o = await s.vent('nyeste'); assert(o.id === 'nynynynyny', 'tog ikke selv over'); await sleep(1500); assert(s.n === f + 1, `genindlæst ${s.n - f} gange`); assert((await s.p.evaluate(() => caches.keys())).length === 1, 'den gamle ligger der endnu'); },
  async 'fra den på nettet: luk og åbn'(s, ctx) { await gammelPaaNettet(s); await s.p.close(); rod = A; const s2 = await side(ctx); await s2.aabn(); await nyKoerer(s2, 1); await s2.skud('afloest'); await ctx.setOffline(true); await s2.p.reload(); await s2.vent('net'); await efterse(s2); },
  async 'fra den på nettet: mens den er åben'(s) { await gammelPaaNettet(s); rod = A; const f = s.n; await s.p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update())); await nyKoerer(s, f); },
  async 'fra den nye til den næste'(s) { await klarA(s); await gem(s); await s.p.reload(); await s.vent('nyeste'); rod = B; await s.frem(); await s.vent('klar'); await s.skiftet('nynynynyny'); await efterse(s); },
  async 'barnet når at gå i gang'(s) { await klarA(s); rod = B; await s.frem(); await s.vent('klar'); await s.p.evaluate(() => { navigator.serviceWorker.addEventListener('controllerchange', () => 0); __agnes.scene.begin(); }); const f = s.n; await s.p.evaluate(() => __agnes.scene.nodes.find((n) => n.tag === 'version').onTap()); await sleep(4000); assert(s.n === f, 'afbrød barnet'); assert((await s.nu()).scene === 'hub', 'ikke i hubben'); },
  async 'forældrepanelet'(s) { await klarA(s); rod = B; await s.p.evaluate(() => { const n = __agnes.nodes().find((n) => n.tag === 'gear'); window.__g = { x: n.x, y: n.y }; }); const g = await s.p.evaluate(() => __g), cdp = await s.p.context().newCDPSession(s.p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [g] }); await s.p.waitForSelector('#udgave', { state: 'attached' }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await s.vent('klar'); await sleep(600); assert((await s.p.textContent('#udgave')) === 'Skift til den nye version', 'panelet siger det ikke'); const f = s.n; await s.p.evaluate(() => document.querySelector('#udgave').click()); await sleep(3000); assert(s.n === f + 1 && (await s.nu()).id === 'nynynynyny', 'skiftede ikke'); },
};
let fejl = 0; const vil = process.argv.slice(2);
for (const [navn, f] of Object.entries(PR)) {
  if (vil.length && !vil.includes(navn)) continue; if (navn.startsWith('fra den på nettet') && !existsSync(E)) { console.log(`– ${navn}: den gamle udgave er ikke i dette klon`); continue; } rod = A; saer = {}; spurgt = {};
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }), t = Date.now(); try { await f(await side(ctx), ctx); console.log(`✓ ${navn} (${((Date.now() - t) / 1000).toFixed(0)} s)`); } catch (e) { fejl++; console.log(`✗ ${navn}: ${e.message}`); } await ctx.close();
}
await browser.close(); srv.closeAllConnections?.(); srv.close(); rmSync(T, { recursive: true }); process.exit(fejl ? 1 : 0);
