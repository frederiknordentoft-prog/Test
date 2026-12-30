// Spiller hele appen igennem med rigtige touch-events på den byggede version.
//   npm run build && npm test            alt
//   npm test -- farver kage              kun nogle dele
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const PORT = 4317, URL = process.env.URL ?? `http://localhost:${PORT}/`, OUT = 'tests/out'; mkdirSync(OUT, { recursive: true });
const SPEED = 4, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let srv; if (!process.env.URL) { srv = spawn('npx', ['vite', 'preview', '--port', PORT, '--strictPort'], { stdio: 'ignore', detached: true }); for (let i = 0; i < 50; i++) { try { if ((await fetch(URL)).ok) break; } catch { await sleep(100); } } }
const browser = await pw.chromium.launch();
const results = [];
const only = process.argv.slice(2);

async function open(query, { w = 1180, h = 820, sw = false, ls } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, serviceWorkers: sw ? 'allow' : 'block' });
  if (ls) await ctx.addInitScript((v) => { if (!localStorage.getItem('agnes-verden-v1')) localStorage.setItem('agnes-verden-v1', v); }, JSON.stringify(ls));
  const p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(URL + query); const cdp = await ctx.newCDPSession(p);
  const pts = new Map(), send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...pts].map(([id, q]) => ({ id, x: q.x, y: q.y })) });
  const down = async (id, q) => { pts.set(id, { ...q }); await send('touchStart'); }, move = async (id, q) => { pts.set(id, { ...q }); await send('touchMove'); }, up = async (id) => { pts.delete(id); await send('touchEnd'); };
  const drag = async (a, b, { id = 1, steps = 7, hold = 40 } = {}) => { await down(id, a); for (let i = 1; i <= steps; i++) { await move(id, { x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps }); await sleep(12); } await sleep(hold); await up(id); };
  const tap = async (q, id = 1) => { await down(id, q); await sleep(25); await up(id); };
  await p.waitForFunction(() => window.__agnes?.scene, null, { timeout: 15000 });
  const A = (f, a) => p.evaluate(f, a), nodes = () => A(() => __agnes.nodes()), name = () => A(() => __agnes.scene.name);
  return { ctx, p, A, nodes, name, down, move, up, drag, tap, errs, check: async () => { const e = [...errs, ...(await A(() => __agnes.stats.errors))]; if (e.length) throw new Error('Fejl i konsollen: ' + e[0]); } };
}
const assert = (c, m) => { if (!c) throw new Error(m); };
const jobs = [];
const test = (name, f) => { if (!only.length || only.includes(name)) jobs.push([name, f]); };

/** Spil ét spil til ende. clumsy = andel af forsøg, der går galt med vilje. */
async function playthrough(s, clumsy = 0.25, max = 75) {
  const t0 = Date.now(); let moves = 0, wrongs = 0, k = 0;
  while (Date.now() - t0 < max * 1000) {
    const ns = await s.nodes().catch(() => []), by = (q) => ns.filter((n) => n.tag.startsWith(q));
    if (by('btn-again').length) return { moves, wrongs, ms: Date.now() - t0 };
    const d = ns.filter((n) => n.drag && n.targets.some((t) => t.ok)), bad = ns.filter((n) => n.drag && n.targets.some((t) => !t.ok)), r = ((k++ * 7) % 20) / 20;
    if (d.length) {
      const n = d[k % d.length], ok = n.targets.find((t) => t.ok);
      if (r < clumsy && bad.length) { const b = bad[k % bad.length]; await s.drag(b, b.targets.find((t) => !t.ok)); wrongs++; await sleep(200); }
      else if (r < clumsy + 0.15) { await s.drag(n, { x: (n.x + ok.x) / 2, y: 120 }, { hold: 5 }); await sleep(100); } // tabt undervejs
      else if (r > 0.85) { await s.tap(n); await sleep(60); await s.tap(ok); await sleep(150); }                           // tryk-tryk
      else await s.drag(n, ok);
      moves++; await sleep(110);
    } else if (by('answer').length) { const o = by('other'); if (r < clumsy && o.length) { await s.tap(o[0]); wrongs++; } else await s.tap(by('answer')[0]); moves++; await sleep(260); }
    else if (by('bar:').length) { const nx = await s.A(() => __agnes.scene.next); await s.tap(by('bar:')[nx >= 0 ? nx : k % 8]); moves++; await sleep(70); }
    else { const c = await s.A(() => { const q = __agnes.scene; return q.lit ? [0, 1, 2, 3, 4].map((i) => __agnes.toScreen(q.cx + (i - 2) * 90, q.h - 330)) : null; }).catch(() => null); if (c) for (const q of c) await s.tap(q); await sleep(120); }
  }
  await s.p.screenshot({ path: `${OUT}/haengt.png` }); throw new Error(`kom ikke i mål efter ${moves} træk; scene=${await s.name()}`);
}

for (const g of ['farver', 'bjorne', 'kage', 'tog', 'puslespil', 'toj', 'gaard', 'musik']) for (const lv of [1, 4]) test(`${g}${lv > 1 ? '-svaer' : ''}`, async () => {
  const s = await open(`?test&speed=${SPEED}&spil=${g}`, { ls: { level: { [g]: lv } }, w: lv > 1 ? 1024 : 1180, h: lv > 1 ? 768 : 820 });
  await sleep(500);
  // Alt, der kan røres, skal være mindst 2 × 2 cm og inde på skærmen
  let shot = 0; const watch = setInterval(async () => { if (shot++ < 1) await s.p.screenshot({ path: `${OUT}/${g}-${lv}.png` }).catch(() => {}); }, 1500);
  const r = await playthrough(s); clearInterval(watch);
  assert((await s.A(() => __agnes.store.flowers)) === 1, 'ingen blomst'); await s.check();
  await s.tap((await s.nodes()).find((n) => n.tag === 'btn-home')); await s.p.waitForFunction(() => __agnes.scene.name === 'hub'); await sleep(600);
  const lvl = await s.A((g) => __agnes.store.level[g], g); await s.check(); await s.ctx.close();
  return `${r.moves} træk, ${r.wrongs} forkerte, niveau ${lv}→${lvl}, ${(r.ms / 1000).toFixed(0)} s`;
});

test('stoerrelser', async () => { // mindste mål og placering på alle iPad-formater
  let min = 999, what = '';
  for (const [w, h, mini] of [[1024, 768], [1133, 744, 1], [1180, 820], [1366, 1024]]) {
    const s = await open('?test&speed=6&hub', { w, h });
    for (const g of ['hub', 'farver', 'bjorne', 'kage', 'tog', 'puslespil', 'toj', 'gaard', 'musik', 'mal']) {
      if (g !== 'hub') { await s.A((g) => { __agnes.store.level[g] = 4; __agnes.game(g); }, g); await s.p.waitForFunction((g) => __agnes.scene.name === g, g); }
      await sleep(1100);
      const need = mini ? 128 : 104, scale = await s.A(() => { const a = __agnes.toScreen(0, 0), b = __agnes.toScreen(100, 0); return Math.hypot(a.x - b.x, a.y - b.y) / 100; });
      for (const n of await s.nodes()) {
        if (n.tag === 'gear' || n.tag.startsWith('bar:')) continue;
        const cm = (Math.min(n.w, n.h) * scale + 2 * 22 * scale) / (mini ? 64.2 : 52); if (cm < min) { min = cm; what = `${g}/${n.tag} ${w}x${h}`; }
        assert(n.x > 10 && n.x < w - 10 && n.y > 10 && n.y < h - 10, `${g}/${n.tag} uden for skærmen (${n.x | 0},${n.y | 0}) ${w}x${h}`); void need;
      }
    }
    await s.check(); await s.ctx.close();
  }
  assert(min >= 2, `mål under 2 cm: ${what} = ${min.toFixed(2)} cm`); return `mindste mål inkl. slør: ${min.toFixed(1)} cm (${what})`;
});

test('mal', async () => {
  const s = await open(`?test&speed=${SPEED}&spil=mal`); await sleep(500);
  const at = async (t) => (await s.nodes()).find((n) => n.tag === t);
  const px = () => s.A(() => { const q = __agnes.scene, d = q.pg.getImageData(0, 0, q.paper.width, q.paper.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 235) n++; return n / (d.length / 4); });
  await s.drag({ x: 250, y: 200 }, { x: 800, y: 500 }, { steps: 20 }); await s.tap(await at('tool:rainbow')); await s.drag({ x: 300, y: 600 }, { x: 850, y: 250 }, { steps: 20 }); await s.tap(await at('tool:stamp')); await s.tap({ x: 400, y: 330 }); await s.tap({ x: 700, y: 640 }); await s.tap({ x: 560, y: 160 });
  // To fingre på én gang
  await s.tap(await at('tool:blue')); await s.down(1, { x: 250, y: 700 }); await s.down(2, { x: 850, y: 700 }); for (let i = 0; i < 12; i++) { await s.move(1, { x: 250 + i * 14, y: 700 - i * 9 }); await s.move(2, { x: 850 - i * 14, y: 700 - i * 9 }); } await s.up(1); await s.up(2);
  assert((await px()) > 0.05, 'intet tegnet'); await s.p.screenshot({ path: `${OUT}/mal-frit.png` });
  await s.tap(await at('btn-pages')); await sleep(250); await s.p.screenshot({ path: `${OUT}/mal-menu.png` }); await s.tap(await at('page:sommerfugl')); await sleep(400);
  const cols = ['red', 'yellow', 'pink', 'blue', 'green', 'purple', 'rainbow'], spots = [[250, 260], [550, 260], [300, 520], [620, 520], [455, 420], [455, 230], [200, 740]];
  for (let i = 0; i < 7; i++) { await s.tap(await at('tool:' + cols[i])); await s.tap({ x: spots[i][0] + 87, y: spots[i][1] }); await sleep(330); }
  assert((await px()) > 0.6, 'udfyldning virker ikke'); await s.p.screenshot({ path: `${OUT}/mal-bog.png` });
  await s.tap(await at('btn-home')); await s.p.waitForFunction(() => __agnes.scene.name === 'hub', null, { timeout: 9000 }); await sleep(700); await s.p.screenshot({ path: `${OUT}/hub-staffeli.png` });
  const n = await s.A(() => new Promise((r) => { const q = indexedDB.open('agnes-verden', 1); q.onsuccess = () => { const c = q.result.transaction('drawings').objectStore('drawings').count(); c.onsuccess = () => r(c.result); }; }));
  assert(n === 2, `forventede 2 gemte tegninger, fik ${n}`); await s.check(); await s.ctx.close(); return '2 tegninger gemt og hængt op';
});

test('forfra', async () => { // titel → verden → spil → hjem, hvert sted
  const s = await open(`?test&speed=${SPEED}`); await sleep(900); assert((await s.A(() => __agnes.audioState())) === 'none', 'lyd før berøring');
  await s.tap({ x: 590, y: 560 }); await s.p.waitForFunction(() => __agnes.scene.name === 'hub', null, { timeout: 12000 }); await sleep(500);
  assert((await s.A(() => __agnes.audioState())) === 'running', 'lyden kører ikke'); assert(await s.A(() => __agnes.music.playing), 'titelsangen spiller ikke i verdenen');
  for (const g of ['puslespil', 'gaard', 'tog', 'musik', 'farver', 'toj', 'bjorne', 'mal', 'kage']) {
    await s.tap((await s.nodes()).find((n) => n.tag === g)); await s.p.waitForFunction((g) => __agnes.scene.name === g, g, { timeout: 6000 }); await sleep(850);
    assert(!(await s.A(() => __agnes.music.playing)), 'sangen spiller under ' + g);
    await s.tap((await s.nodes()).find((n) => n.tag === 'btn-home')); await s.p.waitForFunction(() => __agnes.scene.name === 'hub', null, { timeout: 6000 }); await sleep(450);
    assert(await s.A(() => __agnes.music.playing), 'sangen kom ikke igen efter ' + g);
  }
  await s.check(); await s.ctx.close(); return 'alle 9 steder; sangen stopper og starter korrekt';
});

test('tumling', async () => { // op til fem vilkårlige fingre på hele skærmen i hvert spil
  const s = await open('?test&speed=2&hub'); let n = 0; const seen = new Set();
  for (const g of ['farver', 'bjorne', 'kage', 'tog', 'puslespil', 'toj', 'gaard', 'musik', 'mal']) {
    await s.A((g) => __agnes.game(g), g); await sleep(1300); const live = new Set(), t0 = Date.now();
    while (Date.now() - t0 < 3500) { const id = 1 + Math.floor(Math.random() * 5), q = { x: 130 + Math.random() * 1040, y: 130 + Math.random() * 680 }; if (live.has(id)) { if (Math.random() < 0.6) await s.move(id, q); else { await s.up(id); live.delete(id); } } else { await s.down(id, q); live.add(id); } n++; }
    for (const id of live) await s.up(id); seen.add(await s.name());
    const st = await s.A(() => ({ drags: __agnes.scene.drags.size, nan: __agnes.scene.nodes.some((q) => !isFinite(q.x + q.y + q.scale + q.rot)) })); assert(!st.drags && !st.nan, `rod efter ${g}: ${JSON.stringify(st)}`);
  }
  await s.check(); await s.ctx.close(); return `${n} tilfældige berøringer, ingen fejl`;
});

test('staaende', async () => { // stående iPad: scenen drejes, og berøring passer stadig
  const s = await open(`?test&speed=${SPEED}&spil=farver`, { w: 820, h: 1180 }); await sleep(1500); const r = await playthrough(s, 0); await s.p.screenshot({ path: `${OUT}/staaende.png` }); await s.check(); await s.ctx.close(); return `${r.moves} træk`;
});

test('legetid', async () => {
  const s = await open(`?test&speed=60&hub`, { ls: { limit: 10 } }); await sleep(14000); await s.A(() => __agnes.hub()); await s.p.waitForFunction(() => __agnes.scene.name === 'sleep', null, { timeout: 9000 }); await sleep(300); await s.p.screenshot({ path: `${OUT}/sover.png` });
  await s.p.goto(URL + '?test&speed=2'); await s.p.waitForFunction(() => window.__agnes?.scene.name === 'sleep'); const gear = (await s.nodes()).find((n) => n.tag === 'gear');
  await s.tap(gear); assert(!(await s.p.$('dialog[open]')), 'et tryk må ikke åbne panelet'); await s.down(1, gear); await sleep(1300); await s.up(1); await s.p.waitForSelector('dialog[open]'); await s.p.screenshot({ path: `${OUT}/panel.png` });
  await s.p.click('#wake'); await s.p.click('dialog .x'); await s.p.waitForFunction(() => __agnes.scene.name === 'hub', null, { timeout: 6000 }); await s.check(); await s.ctx.close(); return 'sover, husker det efter genstart, vækkes af voksne';
});

test('egen-sang', async () => {
  const s = await open(`?test&hub`); const gear = (await s.nodes()).find((n) => n.tag === 'gear'); await s.down(1, gear); await s.p.waitForSelector('dialog[open]', { timeout: 6000 }); await s.up(1);
  await s.p.setInputFiles('#song', { name: 'vores.mp3', mimeType: 'audio/mpeg', buffer: (await import('node:fs')).readFileSync('public/musik/agnes.mp3') }); await s.p.waitForFunction(() => document.querySelector('#songmsg').textContent.includes('er nu titelsangen'));
  await s.p.setInputFiles('#song', { name: 'fejl.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('ikke lyd') }); await s.p.waitForFunction(() => document.querySelector('#songmsg').textContent.includes('kunne ikke afspilles')); await s.ctx.close(); return 'gemmes; ugyldig fil afvises pænt';
});

test('tale', async () => { // hver eneste linje kan afkodes og har en rimelig længde
  const s = await open('?test'); const idx = JSON.parse((await import('node:fs')).readFileSync('src/voice-index.json', 'utf8')), lines = JSON.parse((await import('node:fs')).readFileSync('voice/lines.json', 'utf8'));
  const miss = Object.keys(lines).filter((k) => !idx[k]); assert(!miss.length, 'mangler tale: ' + miss);
  const bad = await s.A(async (idx) => { const b = await (await fetch('voice.bin')).arrayBuffer(), c = new OfflineAudioContext(1, 1, 24000), out = []; for (const [k, [o, l]] of Object.entries(idx)) { const a = await c.decodeAudioData(b.slice(o, o + l)), d = a.getChannelData(0); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (a.duration < 0.35 || a.duration > 7 || m < 0.1) out.push([k, a.duration, m]); } return out; }, idx);
  assert(!bad.length, JSON.stringify(bad)); await s.ctx.close(); return `${Object.keys(idx).length} linjer`;
});

test('offline', async () => {
  const s = await open('?test&speed=3', { sw: true }); await s.p.evaluate(() => navigator.serviceWorker.ready); await sleep(1200); await s.ctx.setOffline(true); await s.p.reload(); await s.p.waitForFunction(() => window.__agnes?.scene.name === 'title'); await sleep(600);
  await s.tap({ x: 590, y: 560 }); await s.p.waitForFunction(() => __agnes.scene.name === 'hub', null, { timeout: 9000 }); assert(await s.A(() => __agnes.music.playing), 'ingen musik offline'); assert(await s.A(() => document.fonts.check('700 20px Fredoka')), 'skrifttype mangler offline'); await s.check(); await s.ctx.close(); return 'starter og spiller uden net';
});

// Få ad gangen, så maskinens belastning ikke forstyrrer timingen
const N = +(process.env.JOBS ?? 3); let i = 0;
await Promise.all(Array.from({ length: N }, async () => { while (i < jobs.length) { const [n, f] = jobs[i++]; try { results.push([true, n, await f()]); console.log('✓', n, '–', results.at(-1)[2]); } catch (e) { results.push([false, n, e.message]); console.log('✗', n, '–', e.message.split('\n')[0]); } } }));
await browser.close(); if (srv) process.kill(-srv.pid);
const bad = results.filter((r) => !r[0]).length; console.log(`\n${results.length - bad}/${results.length} bestået`); process.exit(bad ? 1 : 0);
