// Spiller hele appen igennem med rigtige touch-events på den byggede version.
//   npm run build && npm test            alt
//   npm test -- toj kage-svaer           kun nogle dele      URL=… mod en anden adresse, JOBS=n parallelt
import { execFile, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
process.env.URL ??= 'http://localhost:4317/';
let srv; if (process.env.URL.includes(':4317')) { srv = spawn('npx', ['vite', 'preview', '--port', '4317', '--strictPort'], { stdio: 'ignore', detached: true }); for (let i = 0; i < 60; i++) { try { if ((await fetch(process.env.URL)).ok) break; } catch { await new Promise((r) => setTimeout(r, 100)); } } }
const { open, playthrough, assert, browser, sleep, OUT } = await import('./lib.mjs');
const only = process.argv.slice(2), jobs = [], results = [];
const test = (name, f) => { if (!only.length || only.includes(name)) jobs.push([name, f]); };
/** Spil med opgaver. De frie steder (koekken, mal) har egne tests. */
const GAMES = ['puslespil', 'gaard', 'tog', 'musik', 'farver', 'toj', 'bjorne', 'kage'], ALLE = [...GAMES, 'mal', 'koekken'];
const until = (s, f, a, ms = 15000) => s.p.waitForFunction(f, a, { timeout: ms });
const find = async (s, tag) => { const n = (await s.nodes()).find((x) => x.tag === tag); assert(n, `mangler ${tag} i ${await s.name()}`); return n; };
const rnd = (seed) => { let r = seed; return () => (r = (r * 16807) % 2147483647) / 2147483647; };

for (const g of GAMES) for (const lv of [1, 2, 3, 4, 5, 6, 7, 8]) test(`${g}-${lv}`, async () => {
  const [w, h] = lv === 8 ? [1024, 768] : lv === 5 ? [1366, 1024] : [1180, 820];
  const s = await open(`?test&speed=4&spil=${g}`, { ls: { ver: 2, level: { [g]: lv }, varm: { [g]: true } }, w, h });
  const r = await playthrough(s, { max: 110, name: `${g}-${lv}`, shots: 2 });
  // Gaven pakkes ud, og blomsten vokser i hubben
  await until(s, () => __agnes.nodes().some((n) => n.tag === 'gave' && n.y > 200)); await sleep(300); await s.tap(await find(s, 'gave'));
  await until(s, () => __agnes.nodes().some((n) => n.tag === 'btn-again'), null, 20000); assert(await s.A(() => __agnes.store.ting.length === 1 && __agnes.store.flowers === 1), 'gave eller blomst mangler');
  await sleep(300); await s.tap(await find(s, 'btn-home')); await until(s, () => __agnes.scene.name === 'hub'); await sleep(600);
  const l = await s.A((g) => __agnes.store.level[g], g); await s.check(); await s.ctx.close();
  return `${r.moves} handlinger, ${r.wrongs} forkerte, trin ${lv}→${l}, ${(r.ms / 1000).toFixed(0)} s`;
});

test('opvarmning', async () => { // fejlfri fra start: hun stiger hver gang, og den første fejl skruer ned for tempoet
  const s = await open('?test&speed=6&spil=kage'); await playthrough(s, { clumsy: 0, max: 90, name: 'opvarmning' });
  const l = await s.A(() => __agnes.store.level.kage); assert(l === 6, 'trin ' + l + ', ventede 6'); await s.check(); await s.ctx.close(); return `trin 3→${l} på ét fejlfrit spil`;
});

for (const [n, list] of [['a', ['hub', 'koekken', 'puslespil']], ['b', ['toj', 'gaard', 'tog']], ['c', ['musik', 'farver', 'bjorne']], ['d', ['kage', 'mal']]]) test('levende-' + n, async () => { // alt i kulisserne svarer på hvert tryk
  const out = [];
  for (const g of list) {
    const s = await open('?test&speed=2&' + (g === 'hub' ? 'hub' : 'spil=' + g), { ls: { ver: 2, flowers: 9 } }); await sleep(1800); const seen = new Map();
    for (const side of g === 'hub' ? [0, 0.25, 0.5, 0.75, 1] : [0]) {
      if (g === 'hub') { await s.A((k) => { const q = __agnes.scene; if (q.worldW) q.cam = q.goal = k * (q.worldW - q.w); }, side); await sleep(700); }
      const L = await s.A(() => { for (const n of __agnes.scene.nodes) n.nr = -1; return __agnes.scene.nodes.filter((n) => n.bag && n.tag.startsWith('liv:')).map((n, i) => { n.nr = i; return i; }); });
      for (const i of L) for (let k = 0; k < 6; k++) {
        const r = await s.A((i) => { const q = __agnes.scene, n = q.nodes.find((n) => n.nr === i); if (!n || n.dead || !n.enabled || !n.onDown || n.x < q.camX || n.x > q.camX + q.w) return null; const a = q.nodes.length, p = n.tryk; n.onDown(); return { tag: n.tag, ok: n.tryk > p, ny: q.nodes.length - a }; }, i);
        if (!r) break; assert(r.ok, r.tag + ' svarede ikke'); seen.set(r.tag, (seen.get(r.tag) ?? 0) + 1); await sleep(70);
      }
    }
    // Hvor stor en del af skærmen gemmer på noget?
    const del = await s.A(() => { const q = __agnes.scene; let a = 0, b = 0; for (let x = 20; x < q.w; x += 40) for (let y = 20; y < q.h; y += 40) { b++; if (q.nodes.some((n) => n.enabled && (n.onDown || n.onTap || n.drag) && n.hits(q.camX + x, y, 14))) a++; } return a / b; });
    await sleep(600); try { await s.check(); } catch (e) { throw new Error(`${g}: ${e.message}`); } assert(seen.size >= (g === 'hub' ? 25 : 6), `${g} har kun ${seen.size} levende ting`); await s.ctx.close(); out.push(`${g} ${seen.size} ting, ${(del * 100).toFixed(0)} %`);
  }
  return out.join('; ');
});

test('hemmeligheder', async () => { // alle kan findes i bogen, og de har billeder uden fejl
  const s = await open('?test&speed=6&hub'); await sleep(500); const n = await s.A(() => __agnes.HEM.length); assert(n >= 24, `kun ${n} hemmeligheder`);
  const ids = await s.A(() => __agnes.HEM.map((h) => h.id)); assert(new Set(ids).size === n, 'to hemmeligheder har samme navn');
  await s.A(() => __agnes.fund(__agnes.HEM[0].id)); await sleep(700); await s.A(() => { __agnes.store.hem = __agnes.HEM.slice(0, 9).map((h) => h.id); __agnes.bog(); }); await until(s, () => __agnes.scene.name === 'bog'); await sleep(900); await s.shot('bog');
  await s.check(); await s.ctx.close(); return `${n} hemmeligheder, bogen åbner`;
});

// Hver hemmelighed i verdenen findes med rigtige tryk: hvilke ting skal der trykkes på, og i hvilken rækkefølge?
const FIND = { pindsvin: ['aebletrae', 'aeble', 'pindsvin'], ekko: ['hule'], fe: ['svamp'], melodi: ['blomst'], gynge: ['gynge'], boenne: ['boenne'], krone: ['and'], guldfisk: ['fiskestang'], froekor: ['froe'], flaskepost: ['flaske', 'kort', 'kryds'], regnbue: ['skat'], faar: ['faar'], moelle: ['moelle'], drage: ['drage'], vaek: ['vaek'], stille: ['stille'], kildre: ['agnes'], snemand: ['sky'], nat: ['sol'], ugle: ['ugle'], stjerneskud: ['stjerneskud'], ufo: ['ufo'] };
for (const [n, l] of Object.entries(FIND).reduce((a, [id]) => { const k = ['snemand', 'nat', 'ugle', 'stjerneskud', 'ufo'].includes(id) ? 2 : Object.keys(FIND).indexOf(id) < 10 ? 0 : 1; a[k][1].push(id); return a; }, [['a', []], ['b', []], ['c', []]])) test('fund-' + n, async () => {
  const s = await open('?test&speed=3&hub', { ls: { ver: 2, flowers: 9 } }); await sleep(900); const tid = [];
  for (const id of l) {
    const t0 = Date.now(); for (let i = 0; ; i++) {
      if (await s.A((id) => __agnes.store.hem.includes('hub.' + id), id)) break; assert(Date.now() - t0 < 100e3, `${id} blev ikke fundet`);
      const q = await s.A(({ tags, id, i }) => {
        const c = __agnes.scene; if (id === 'ugle' || id === 'stjerneskud') c.maal = 2; // et tryk for meget på månen gør det til dag igen
        const l = c.nodes.filter((n) => !n.dead && n.enabled && (n.onDown || n.onTap) && tags.includes(n.tag.replace('liv:', ''))).sort((a, b) => a.x - b.x); if (!l.length) return null; const k = c.nodes.find((n) => n.tag === 'kort') ?? l.find((n) => n.tag === 'liv:kryds'), n = k ?? l[id === 'faar' ? 0 : i % l.length]; // fårene springer fra venstre mod højre
        if (n.x < c.camX + 50 || n.x > c.camX + c.w - 50) { c.cam = c.goal = Math.max(0, Math.min(c.worldW - c.w, Math.floor(n.x / c.w) * c.w)); return null; } return { ...__agnes.toScreen(n.x, n.y + n.hitY * n.scale) };
      }, { tags: FIND[id], id, i }); if (q) await s.tap(q); await sleep(q ? (id === 'kildre' ? 60 : 170) : 250);
    }
    tid.push(`${id} ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  await s.check(); await s.ctx.close(); return tid.join(', ');
});

for (const n of ['koekken', 'mal']) test(n, () => new Promise((ok, no) => execFile('node', [`tests/${n}.mjs`], { env: process.env, timeout: 900e3 }, (e, ud) => { const l = ud.trim().split('\n'), galt = l.filter((x) => x.startsWith('✗')); if (e || galt.length) no(new Error(galt.join(' | ') || String(e?.message ?? e))); else ok(`${l.filter((x) => x.startsWith('✓')).length} dele bestået`); }))); // de frie steder har egne prøver

test('forfra', async () => { // titel → hub → hvert sted og hjem igen; sangen stopper og starter
  const s = await open('?test&speed=5'); await until(s, () => __agnes.scene.name === 'title'); await sleep(400); assert((await s.A(() => __agnes.audioState())) === 'none', 'lyd før berøring');
  await s.tap({ x: 590, y: 560 }); await until(s, () => __agnes.scene.name === 'hub'); await sleep(900); assert(await s.A(() => __agnes.music.playing), 'sangen spiller ikke i hubben');
  for (const id of ALLE) {
    await s.A((id) => { const q = __agnes.scene, n = q.nodes.find((n) => n.tag === id); if (!n) throw new Error('intet vartegn for ' + id); if (q.worldW) q.cam = q.goal = Math.max(0, Math.min(n.x - q.w / 2, q.worldW - q.w)); }, id);
    await sleep(350); await s.tap(await find(s, id)); await until(s, (n) => __agnes.scene.name === n, id).catch(() => { throw new Error(`${id} åbnede ikke`); }); await sleep(900);
    assert(!(await s.A(() => __agnes.music.playing)), `sangen spiller i ${id}`);
    await s.tap(await find(s, 'btn-home')); await until(s, () => __agnes.scene.name === 'hub'); await sleep(800); assert(await s.A(() => __agnes.music.playing), `sangen kom ikke igen efter ${id}`);
  }
  await s.check(); await s.ctx.close(); return `alle ${ALLE.length} steder; sangen stopper og starter korrekt`;
});

for (const [n, list] of [['a', ['hub', 'koekken', 'puslespil', 'toj']], ['b', ['gaard', 'tog', 'musik', 'farver']], ['c', ['bjorne', 'kage', 'mal', 'bog']]]) test('tumling-' + n, async () => { // op til fem vilkårlige fingre på hele skærmen
  let c = 0;
  for (const g of list) {
    const s = await open('?test&speed=3&' + (g === 'hub' || g === 'bog' ? g : 'spil=' + g), { ls: { ver: 2, flowers: 12, hem: [], level: { [g]: 7 } } }); await sleep(500); const r = rnd(7), at = () => ({ x: 130 + r() * 1040, y: 120 + r() * 690 });
    for (let i = 0; i < 70; i++) { const id = 1 + Math.floor(r() * 5), k = r(); if (k < 0.4) await s.down(id, at()); else if (k < 0.75) await s.move(id, at()).catch(() => {}); else await s.up(id); if (i % 6 === 0) await sleep(40); c++; }
    for (let id = 1; id <= 5; id++) await s.up(id); await sleep(400); try { await s.check(); } catch (e) { throw new Error(`${g}: ${e.message}`); } await s.ctx.close();
  }
  return `${c} vilkårlige berøringer uden fejl`;
});

for (const [w, h, mini] of [[1024, 768, 0], [1133, 744, 1], [1366, 1024, 0]]) test('maal-' + w, async () => { // mindste trykmål i spillene, og alt inde på skærmen
  let min = 999, what = ''; const cm = mini ? 2.54 / 163 : 2.54 / 132;
  for (const [q, lv] of [['hub', 3], ...ALLE.flatMap((g) => (g === 'mal' || g === 'koekken' ? [['spil=' + g, 3]] : [['spil=' + g, 3], ['spil=' + g, 8]]))]) {
    const s = await open('?test&speed=5&' + q, { w, h, ls: { ver: 2, level: Object.fromEntries(GAMES.map((g) => [g, lv])) } }); await sleep(1500); const k = await s.A(() => { const a = __agnes.toScreen(0, 0), b = __agnes.toScreen(100, 0); return Math.hypot(a.x - b.x, a.y - b.y) / 100; });
    for (const n of await s.nodes()) { if (n.tag === 'gear' || n.tag.startsWith('liv:') || n.tag === 'titut' || !n.w || n.x < -20 || n.x > w + 20) continue; // tandhjulet er til de voksne; kulisser er kun til sjov
      const m = (Math.min(n.w, n.h) + 44) * k * cm; if (m < min) { min = m; what = `${q}/${n.tag} trin ${lv}`; } assert(n.y > -10 && n.y < h + 10, `${q}/${n.tag} ligger uden for skærmen (${Math.round(n.x)},${Math.round(n.y)})`); }
    if (q === 'hub') for (const [tag, m] of await s.A((ALLE) => __agnes.scene.nodes.filter((n) => n.enabled && (ALLE.includes(n.tag) || (n.bag && n.tag.startsWith('liv:')))).map((n) => [n.tag, Math.min(n.hitW, n.hitH) * n.scale]), ALLE)) { const spil = ALLE.includes(tag), c = (m + (spil ? 44 : 28)) * k * cm; assert(c >= (spil ? 2.5 : 1.8), `verden: ${tag} er kun ${c.toFixed(2)} cm`); }
    await s.ctx.close();
  }
  assert(min >= 1.8, `for lille: ${what} ${min.toFixed(1)} cm`); return `mindste mål ${min.toFixed(1)} cm (${what}, inkl. slør)`;
});

for (const [n, list] of [['a', ['hub', 'spil=koekken', 'spil=puslespil', 'spil=toj', 'bog']], ['b', ['spil=gaard', 'spil=tog', 'spil=musik', 'spil=farver', 'spil=bjorne', 'spil=kage', 'spil=mal']]]) test('hukommelse-' + n, async () => { // iPadOS lukker siden, når lærrederne fylder for meget. Største iPad, skarp skærm
  let top = 0, hvor = ''; const out = [];
  for (const q of list) {
    const s = await open('?test&' + q, { w: 1366, h: 1024, dpr: 2, mem: true, ls: { ver: 2, flowers: 20, level: Object.fromEntries(GAMES.map((g) => [g, 8])) } }); await sleep(3500);
    const cdp = await s.ctx.newCDPSession(s.p); await cdp.send('HeapProfiler.collectGarbage'); const v = await s.A(() => __mp()); out.push(`${q.split('=').at(-1)} ${v.toFixed(0)}`); if (v > top) { top = v; hvor = q; } await s.ctx.close();
  }
  assert(top <= 60, `${hvor} fylder ${top.toFixed(0)} mio. billedpunkter`); return out.join(', ') + ' mio. billedpunkter';
});

test('staaende', async () => { const s = await open('?test&speed=3&spil=toj', { w: 820, h: 1180 }); const r = await playthrough(s, { max: 90, name: 'staaende', shots: 1 }); await s.check(); await s.ctx.close(); return `spillet igennem drejet, ${r.moves} handlinger`; });

test('hele-skaerme', async () => { // tryk, mens verdenen ruller: den falder altid til ro på en hel skærm, og hun kommer hjem til det spil, hun var i
  const s = await open('?test&hub', { ls: { ver: 2, flowers: 30 } }), R = { x: 1122, y: 328 }, V = { x: 58, y: 328 }; await sleep(900);
  for (const [fra, pil, ekstra, ms] of [[3, R, R, 250], [3, R, R, 450], [1, V, V, 250], [1, V, V, 500], [0, R, { x: 560, y: 560 }, 300], [2, R, { x: 560, y: 60 }, 300], [1, R, R, 200]]) {
    await s.A((i) => { const c = __agnes.scene; c.cam = c.goal = i * c.w; }, fra); await sleep(700); await s.tap(pil); await sleep(ms); await s.tap(ekstra); await sleep(2600);
    const c = await s.A(() => __agnes.scene.cam / __agnes.scene.w); assert(Math.abs(c - Math.round(c)) < 0.01, `står midt imellem: ${c.toFixed(2)} efter ${JSON.stringify([fra, ms])}`);
  }
  await s.A(() => { const c = __agnes.scene; c.cam = 0.66 * c.w; c.visit('puslespil', c.marks.get('puslespil')); }); await until(s, () => __agnes.scene.name === 'puslespil'); await sleep(900); await s.A(() => __agnes.hub()); await until(s, () => __agnes.scene.name === 'hub'); assert((await s.A(() => __agnes.scene.cam)) === 0, 'kom ikke hjem til puslespillets skærm');
  await s.check(); await s.ctx.close(); return '7 afbrudte ture ender på en hel skærm';
});
test('gemt', async () => { // gamle data flyttes til de nye trin, og intet går tabt ved genstart
  const s = await open('?test&hub', { ls: { flowers: 7, level: { kage: 4, tog: 1 }, plays: { kage: 3 }, hair: '#4a332c' } }); await sleep(400);
  let v = await s.A(() => ({ f: __agnes.store.flowers, l: __agnes.store.level, h: __agnes.store.hair })); assert(v.f === 7 && v.l.kage === 6 && v.l.tog === 3 && v.h === '#4a332c', 'flyttet forkert: ' + JSON.stringify(v));
  await s.A(() => { __agnes.store.hem.push('x'); __agnes.store.level.kage = 7; document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(200);
  await s.p.reload(); await until(s, () => window.__agnes?.scene?.name === 'hub'); v = await s.A(() => ({ l: __agnes.store.level.kage, h: __agnes.store.hem })); assert(v.l === 7 && v.h.includes('x'), 'glemt: ' + JSON.stringify(v)); await s.ctx.close(); return 'blomster, farver og trin fra den gamle udgave bevares';
});

test('legetid', async () => {
  const s = await open('?test&speed=2&hub', { ls: { ver: 2, limit: 10, asleepAt: 0 } }); await sleep(400);
  await s.A(() => { __agnes.store.limit = 0.0005; }); await sleep(300); await s.A(() => __agnes.go(__agnes.nav.hub)); await until(s, () => __agnes.scene.name === 'sleep');
  await s.p.reload(); await until(s, () => window.__agnes?.scene?.name === 'sleep');
  await s.A(() => { __agnes.store.asleepAt = Date.now() - 61 * 60e3; }); await until(s, () => __agnes.scene.name === 'hub'); await s.check(); await s.ctx.close(); return 'Agnes sover, sover efter genstart og vågner efter en time';
});

test('traet', async () => { // tiden er brugt op før en genstart: også steder uden runder slutter, når hånden hviler
  for (const q of ['spil=mal', 'bog', 'hub']) {
    const s = await open('?test&speed=4&' + q, { ls: { ver: 2, limit: 1, asleepAt: 0 } }); await s.A(() => { __agnes.store.limit = 0.0005; }); const foer = await s.name();
    if (q === 'spil=mal') { await s.path(Array.from({ length: 12 }, (_, i) => ({ x: 300 + i * 40, y: 400 + (i % 2) * 60 }))); await sleep(400); assert((await s.name()) === 'mal', 'smidt ud, mens hun tegner'); }
    await until(s, () => __agnes.scene.name === 'sleep', null, 30000).catch(() => { throw new Error(`${q} (${foer}) slutter ikke, når tiden er gået`); }); await s.check(); await s.ctx.close();
  }
  return 'tegnerum, bog og verden går i seng af sig selv';
});

test('voksne', async () => { // egen sang og trin i panelet
  const s = await open('?test&hub'); await sleep(500); const n = await find(s, 'gear'); await s.down(1, n); await s.p.waitForSelector('dialog[open]', { timeout: 6000 }); await s.up(1);
  await s.p.click('[data-g=kage][data-trin="1"]'); assert((await s.A(() => __agnes.store.level.kage)) === 4, 'trinnet flyttede sig ikke'); await s.shot('voksne');
  await s.p.setInputFiles('#song', { name: 'x.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('ikke lyd') }); await until(s, () => /kunne ikke/.test(document.querySelector('#songmsg').textContent));
  const rate = 8000, wav = Buffer.alloc(44 + rate * 2); wav.write('RIFF', 0); wav.writeUInt32LE(36 + rate * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(rate * 2, 40);
  await s.p.setInputFiles('#song', { name: 'vores.wav', mimeType: 'audio/wav', buffer: wav }); await until(s, () => /er nu titelsangen/.test(document.querySelector('#songmsg').textContent));
  await s.ctx.close(); return 'trin kan flyttes; egen sang gemmes; ugyldig fil afvises pænt';
});

test('tale', async () => { // hver eneste replik findes, kan afkodes og har en rimelig længde
  const s = await open('?test&hub'), idx = JSON.parse(readFileSync('src/voice-index.json', 'utf8'));
  const { readdirSync } = await import('node:fs'), alle = readdirSync('voice/lines').flatMap((f) => Object.keys(JSON.parse(readFileSync('voice/lines/' + f, 'utf8')))), mangler = alle.filter((k) => !idx[k]); assert(!mangler.length, `${mangler.length} replikker er ikke indtalt: ${mangler.slice(0, 5)}`);
  const bad = await s.A(async (idx) => { const b = await (await fetch('voice.bin')).arrayBuffer(), c = new OfflineAudioContext(1, 1, 24000), out = []; for (const [k, [o, l]] of Object.entries(idx)) { const a = await c.decodeAudioData(b.slice(o, o + l)), d = a.getChannelData(0); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (a.duration < 0.2 || a.duration > 9 || m < 0.1) out.push([k, a.duration, m]); } return out; }, idx);
  assert(!bad.length, 'dårlige klip: ' + JSON.stringify(bad.slice(0, 5))); await s.ctx.close(); return `${Object.keys(idx).length} replikker`;
});

test('offline', async () => {
  const s = await open('?test', { sw: true }); await s.A(() => navigator.serviceWorker.ready); await sleep(3500);
  await s.ctx.setOffline(true); await s.p.reload(); await until(s, () => window.__agnes?.scene?.name === 'title'); await sleep(300); await s.tap({ x: 590, y: 560 }); await until(s, () => __agnes.scene.name === 'hub'); await sleep(800);
  assert(await s.A(() => __agnes.music.playing), 'sangen spiller ikke offline'); await s.A(() => __agnes.game('koekken')); await until(s, () => __agnes.scene.name === 'koekken'); await sleep(500); await s.ctx.close(); return 'starter og spiller uden net';
});

const N = +(process.env.JOBS ?? 2); let i = 0;
await Promise.all(Array.from({ length: N }, async () => { while (i < jobs.length) { const [n, f] = jobs[i++]; try { results.push([true, n, await f()]); console.log('✓', n, '–', results.at(-1)[2]); } catch (e) { results.push([false, n, e.message]); console.log('✗', n, '–', e.message.split('\n')[0]); } } }));
console.log(`\n${results.filter((r) => r[0]).length}/${results.length} bestået. Billeder: ${OUT}`);
await browser.close(); if (srv) try { process.kill(-srv.pid); } catch { /* væk */ }
process.exit(results.every((r) => r[0]) ? 0 : 1);
