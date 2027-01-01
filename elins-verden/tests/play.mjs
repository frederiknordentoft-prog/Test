// Spiller hele appen igennem med rigtige touch-events på den byggede version.
//   npm run build && npm test            alt
//   npm test -- rim lyd-svaer            kun nogle dele      URL=… mod en anden adresse, JOBS=n parallelt
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
process.env.URL ??= 'http://localhost:4327/';
let srv; if (process.env.URL.includes(':4327')) { srv = spawn('npx', ['vite', 'preview'], { stdio: 'ignore', detached: true }); for (let i = 0; i < 60; i++) { try { if ((await fetch(process.env.URL)).ok) break; } catch { await new Promise((r) => setTimeout(r, 100)); } } }
const { open, playthrough, assert, browser, sleep, OUT } = await import('./lib.mjs');
const only = process.argv.slice(2), jobs = [], results = [];
const test = (name, f) => { if (!only.length || only.includes(name)) jobs.push([name, f]); };
const GAMES = ['rim', 'lyd', 'skriv', 'tal', 'killing', 'perler', 'vej', 'helt', 'venner', 'pusle'], ENVS = ['gaard', 'slot', 'is', 'skov', 'by'], PLAYS = ['papir', 'pony', 'rap', 'bog'];
const NYE = ['rim.vers', 'rim.par', 'lyd.klap', 'lyd.stav', 'skriv.prik', 'skriv.labyrint', 'tal.butik', 'tal.vaegt', 'killing.bus', 'killing.del', 'perler.sort', 'perler.spejl', 'vej.stald', 'vej.vand', 'helt.hvem', 'helt.signal', 'venner.historie', 'venner.ansigt', 'pusle.form', 'pusle.byt'], LEGE = [...GAMES, ...NYE];
const START = ['elin', 'guli', 'dryp', 'pony'], ALL = [...START, 'kanin', 'killing', 'enhjoerning', 'rim', 'sol', 'drage', 'superkat', 'pingvin', 'blomsterfe', 'robot', 'superpige', 'raev'];
const until = (s, f, a, ms = 15000) => s.p.waitForFunction(f, a, { timeout: ms });
const find = async (s, tag) => { const n = (await s.nodes()).find((x) => x.tag === tag); assert(n, `mangler ${tag} i ${await s.name()}`); return n; };

for (const g of LEGE) for (const [suffix, lv, w, h] of [['', 1, 1180, 820], ['-mellem', 3, 1366, 1024], ['-femte', 5, 1024, 768], ['-svaer', 8, 1133, 744]]) test(g + suffix, async () => {
  const s = await open(`?test&speed=4&spil=${g}`, { ls: { level: { [g]: lv }, games: lv >= 5 ? 2 : 0 }, w, h });
  const r = await playthrough(s, { max: 100, name: `${g}-${lv}`, shots: 1 });
  // Gavesalen: det, hun lavede, og (de to første gange og så hver anden) en gave. Gå med ind i Legelandet, og hjem igen
  await until(s, () => __elin.scene.name === 'gave'); const has = (t) => s.A((t) => __elin.nodes().some((n) => n.tag.startsWith(t)), t); let got = '';
  for (let i = 0; i < 160 && !(await has('btn-play')); i++) { const gift = (await s.nodes()).find((n) => n.tag.startsWith('gift:')); if (gift && !got) { await sleep(250); await s.tap(gift); if (!(await has('gift:'))) got = gift.tag.slice(5); } await sleep(120); }
  assert(await has('btn-play'), 'gavesalen gik i stå'); assert(lv >= 5 || got, 'ingen gave'); assert(await s.A(() => __elin.store.made.length === 1), 'tingen blev ikke gemt'); if (got) assert(await s.A((f) => __elin.store.figs.includes(f), got), 'figuren kom ikke i bogen');
  await sleep(300); await s.tap(await find(s, 'btn-play')); await until(s, () => __elin.scene.name === 'leg'); await sleep(1500); await s.shot(`${g}-${lv}-rum`);
  await s.tap(await find(s, 'btn-home')); await until(s, () => __elin.scene.name === 'hub'); await sleep(500);
  assert(await s.A((r) => Object.values(__elin.store.rooms).some((q) => q.items.some((i) => i.ref.startsWith(r))), got ? 'fig:' + got : 'lavet:'), 'den kom ikke med ind i rummet');
  const l = await s.A((g) => __elin.store.level[g], g); await s.check(); await s.ctx.close();
  return `${r.moves} handlinger, ${r.wrongs} forkerte, niveau ${lv}→${l}, ${(r.ms / 1000).toFixed(0)} s, fik ${got || 'kun sin egen ting'}`;
});

test('forfra', async () => { // titel → hub → hvert sted og hjem igen; sangen stopper og starter
  const s = await open('?test&speed=5'); await until(s, () => __elin.scene.name === 'title'); await sleep(400);
  await s.tap({ x: 590, y: 560 }); await until(s, () => __elin.scene.name === 'hub'); await sleep(900);
  assert(await s.A(() => __elin.music.playing), 'sangen spiller ikke i hubben');
  for (const id of [...GAMES, ...ENVS, ...PLAYS]) {
    await s.A((id) => { const n = __elin.scene.nodes.find((n) => n.tag === id); if (!n) throw new Error('intet vartegn for ' + id); __elin.scene.cam = __elin.scene.goal = Math.max(0, Math.min(n.x - __elin.scene.w / 2, (__elin.scene.worldW ?? __elin.scene.w * 2) - __elin.scene.w)); }, id);
    await sleep(350); const n = await find(s, id); await s.tap(n); const want = ENVS.includes(id) ? 'leg' : id;
    if (GAMES.includes(id)) { await until(s, () => __elin.scene.name === 'valg'); await sleep(700); await s.tap(await find(s, 'kort:' + id)); }
    await until(s, (n) => __elin.scene.name === n, want).catch(() => { throw new Error(`${id} åbnede ikke`); }); await sleep(900);
    assert(!(await s.A(() => __elin.music.playing)), `sangen spiller i ${id}`);
    await s.tap(await find(s, 'btn-home')); await until(s, () => __elin.scene.name === 'hub'); await sleep(800); assert(await s.A(() => __elin.music.playing), `sangen kom ikke igen efter ${id}`);
  }
  await s.check(); await s.ctx.close(); return 'alle 19 steder; sangen stopper og starter korrekt';
});

const seeds = [['a', GAMES.slice(0, 5)], ['b', [...GAMES.slice(5), 'hub']], ['e', NYE.slice(0, 9)], ['f', NYE.slice(9)], ['c', ENVS.map((e) => 'rum:' + e)], ['d', PLAYS.map((p) => 'sted:' + p)]];
for (const [n, list] of seeds) test('tumling-' + n, async () => { // op til fem vilkårlige fingre på hele skærmen
  let c = 0;
  for (const g of list) {
    const q = g.startsWith('rum:') ? 'rum=' + g.slice(4) : g.startsWith('sted:') ? g.replace(':', '=') : g === 'hub' ? 'hub' : 'spil=' + g;
    const s = await open(`?test&speed=3&${q}`, { ls: { figs: ALL } }); await sleep(500); let r = 7;
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, at = () => ({ x: 130 + rnd() * 1040, y: 120 + rnd() * 690 });
    for (let i = 0; i < 60; i++) { const id = 1 + Math.floor(rnd() * 5), k = rnd(); if (k < 0.4) await s.down(id, at()); else if (k < 0.75) await s.move(id, at()).catch(() => {}); else await s.up(id); if (i % 6 === 0) await sleep(40); c++; }
    for (let id = 1; id <= 5; id++) await s.up(id); await sleep(400); try { await s.check(); } catch (e) { throw new Error(`${g}: ${e.message}`); } await s.ctx.close();
  }
  return `${c} vilkårlige berøringer uden fejl`;
});

for (const [w, h, mini] of [[1024, 768, 0], [1133, 744, 1], [1366, 1024, 0]]) test('maal-' + w, async () => { // mindste trykmål, og alt inde på skærmen
  let min = 999, what = ''; const cm = mini ? 2.54 / 163 : 2.54 / 132;
  for (const q of ['hub', ...LEGE.map((g) => 'spil=' + g), ...GAMES.map((g) => 'valg=' + g), ...ENVS.slice(0, 2).map((e) => 'rum=' + e), ...PLAYS.map((p) => 'sted=' + p)]) {
    const s = await open('?test&speed=5&' + q, { w, h, ls: { figs: ALL } }); await sleep(1300); const k = await s.A(() => { const a = __elin.toScreen(0, 0), b = __elin.toScreen(100, 0); return Math.hypot(a.x - b.x, a.y - b.y) / 100; });
    for (const n of await s.nodes()) { if (n.tag === 'gear' || !n.w || n.x < -20 || n.x > w + 20) continue; // tandhjulet er til de voksne; uden trykflade er det kun til at se på
      const m = (Math.min(n.w, n.h) + 44) * k * cm; if (m < min) { min = m; what = `${q}/${n.tag}`; } assert(n.y > -10 && n.y < h + 10, `${q}/${n.tag} ligger uden for skærmen (${Math.round(n.x)},${Math.round(n.y)})`); }
    await s.ctx.close();
  }
  assert(min >= 1.8, `for lille: ${what} ${min.toFixed(1)} cm`); return `mindste mål ${min.toFixed(1)} cm (${what}, inkl. slør)`;
});

test('hukommelse', async () => { // iPadOS lukker siden, når lærrederne fylder for meget. Største iPad, skarp skærm, 25 figurer
  const items = ALL.slice(0, 25).map((f, i) => ({ ref: 'fig:' + f, x: 120 + (i % 13) * 165, y: 560 + (i % 3) * 60, s: 1, flip: false })); let top = 0, hvor = ''; const out = [];
  for (const q of ['hub', 'rum=gaard', 'rum=by', 'sted=papir', 'sted=bog', 'spil=lyd', 'spil=rim']) {
    const s = await open('?test&' + q, { w: 1366, h: 1024, dpr: 2, mem: true, ls: { figs: ALL, rooms: { gaard: { time: 'dag', weather: 'sol', items }, by: { time: 'nat', weather: 'sne', items } } } }); await sleep(3500);
    const cdp = await s.ctx.newCDPSession(s.p); await cdp.send('HeapProfiler.collectGarbage'); const n = await s.A(() => __mp()); out.push(`${q.split('=').at(-1)} ${n.toFixed(0)}`); if (n > top) { top = n; hvor = q; } await s.ctx.close();
  }
  assert(top <= 60, `${hvor} fylder ${top.toFixed(0)} mio. billedpunkter`); return out.join(', ') + ' mio. billedpunkter';
});

test('staaende', async () => { const s = await open('?test&speed=3&spil=rim', { w: 820, h: 1180 }); const r = await playthrough(s, { max: 80, name: 'staaende', shots: 1 }); await s.check(); await s.ctx.close(); return `spillet igennem drejet, ${r.moves} handlinger`; });

test('gemt', async () => { // en ufærdig tegning og pony overlever, at iPad'en lukker appen; terningen kan fortrydes; hjerter beskytter
  let s = await open('?test&sted=papir'); await sleep(1000);
  await s.path(Array.from({ length: 36 }, (_, i) => ({ x: 500 + Math.cos(i / 5) * 120, y: 350 + Math.sin(i / 5) * 120 }))); await sleep(250);
  await s.A(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(900);
  await s.p.reload(); await until(s, () => window.__elin?.scene?.name === 'papir'); await until(s, () => !__elin.scene.blank()); await s.check(); await s.ctx.close();
  s = await open('?test&sted=pony'); await sleep(1100); const spec = () => s.A(() => JSON.stringify(__elin.scene.spec));
  await s.tap(await find(s, 'terning')); await sleep(1100); const a = await spec(); await s.tap(await find(s, 'terning')); await sleep(1100); const b = await spec(); assert(a !== b, 'terningen gjorde intet'); await s.tap(await find(s, 'btn-undo')); await sleep(300); assert(a === await spec(), 'fortryd virker ikke');
  await s.p.reload(); await until(s, () => window.__elin?.scene?.name === 'pony'); assert(a === await spec(), 'ponyen blev glemt'); await s.check();
  const keys = await s.A(async () => { const h = __elin.shelf('film', 3); await h.add({ fav: true, n: 0 }); for (let i = 1; i < 7; i++) await h.add({ n: i }); return (await h.all()).map((x) => x.v.n); });
  assert(keys.join() === '6,5,0', 'hylden ryddede forkert: ' + keys); await s.ctx.close(); return 'tegning, pony, fortryd og hjerter';
});

test('legetid', async () => {
  const s = await open('?test&speed=2&hub', { ls: { limit: 10, asleepAt: 0 } }); await sleep(400);
  await s.A(() => { __elin.store.limit = 0.0005; }); await sleep(300); await s.A(() => __elin.go(__elin.nav.hub)); await until(s, () => __elin.scene.name === 'sleep');
  await s.p.reload(); await until(s, () => window.__elin?.scene?.name === 'sleep');
  await s.A(() => { __elin.store.asleepAt = Date.now() - 61 * 60e3; }); await until(s, () => __elin.scene.name === 'hub'); await s.check(); await s.ctx.close(); return 'Dryp sover, sover efter genstart og vågner efter en time';
});

test('egen-sang', async () => {
  const s = await open('?test&hub'); await sleep(500); const n = await find(s, 'gear'); await s.down(1, n); await s.p.waitForSelector('dialog[open]', { timeout: 6000 }); await s.up(1);
  await s.p.setInputFiles('#song', { name: 'x.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('ikke lyd') }); await until(s, () => /kunne ikke/.test(document.querySelector('#songmsg').textContent));
  const rate = 8000, wav = Buffer.alloc(44 + rate * 2); wav.write('RIFF', 0); wav.writeUInt32LE(36 + rate * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(rate * 2, 40);
  await s.p.setInputFiles('#song', { name: 'vores.wav', mimeType: 'audio/wav', buffer: wav }); await until(s, () => /er nu titelsangen/.test(document.querySelector('#songmsg').textContent));
  await s.ctx.close(); return 'gemmes; ugyldig fil afvises pænt';
});

test('tale', async () => { // hver eneste replik kan afkodes og har en rimelig længde
  const s = await open('?test&hub'), idx = JSON.parse(readFileSync('src/voice-index.json', 'utf8'));
  const bad = await s.A(async (idx) => { const b = await (await fetch('voice.bin')).arrayBuffer(), c = new OfflineAudioContext(1, 1, 24000), out = []; for (const [k, [o, l]] of Object.entries(idx)) { const a = await c.decodeAudioData(b.slice(o, o + l)), d = a.getChannelData(0); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (a.duration < 0.25 || a.duration > 9 || m < 0.1) out.push([k, a.duration, m]); } return out; }, idx);
  assert(!bad.length, 'dårlige klip: ' + JSON.stringify(bad.slice(0, 5))); await s.ctx.close(); return `${Object.keys(idx).length} replikker`;
});

test('offline', async () => {
  const s = await open('?test', { sw: true }); await s.A(() => navigator.serviceWorker.ready); await until(s, () => navigator.serviceWorker.controller || true); await sleep(3500);
  await s.ctx.setOffline(true); await s.p.reload(); await until(s, () => window.__elin?.scene?.name === 'title'); await sleep(300); await s.tap({ x: 590, y: 560 }); await until(s, () => __elin.scene.name === 'hub'); await sleep(800);
  assert(await s.A(() => __elin.music.playing), 'sangen spiller ikke offline'); await until(s, () => __elin.voiceState().hentet === 1); await until(s, () => __elin.voiceState().sagt > 0); await s.A(() => __elin.go(__elin.nav.game('perler'))); await until(s, () => __elin.scene.name === 'perler'); await s.A(() => __elin.go(__elin.nav.play('rap'))); await until(s, () => __elin.scene.name === 'rap'); await sleep(500); await s.ctx.close(); return 'starter, spiller sangen og åbner spil og rapscene uden net';
});

test('langsomt-net', async () => { // 1 MB/s: Dryp skal tale, længe før alle 21 MB er hentet
  const s = await open('?test', { net: 1e6 }); await until(s, () => __elin.scene.name === 'title'); await sleep(3000); await s.tap({ x: 590, y: 560 }); await until(s, () => __elin.scene.name === 'hub');
  await until(s, () => __elin.voiceState().sagt > 0, null, 12000); const v = await s.A(() => __elin.voiceState()); assert(v.hentet < 0.9, 'testen var ikke langsom nok'); await s.check(); await s.ctx.close(); return `talte, da ${Math.round(v.hentet * 100)} % var hentet`;
});

const N = +(process.env.JOBS ?? 2); let i = 0;
await Promise.all(Array.from({ length: N }, async () => { while (i < jobs.length) { const [n, f] = jobs[i++]; try { results.push([true, n, await f()]); console.log('✓', n, '–', results.at(-1)[2]); } catch (e) { results.push([false, n, e.message]); console.log('✗', n, '–', e.message.split('\n')[0]); } } }));
console.log(`\n${results.filter((r) => r[0]).length}/${results.length} bestået. Billeder: ${OUT}`);
await browser.close(); if (srv) try { process.kill(-srv.pid); } catch { /* væk */ }
process.exit(results.every((r) => r[0]) ? 0 : 1);
