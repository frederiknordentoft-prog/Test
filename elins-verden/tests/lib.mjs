// Fælles værktøj til testene: en iPad med rigtige touch-events.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
export const URL = process.env.URL ?? 'http://localhost:4326/', OUT = process.env.OUT ?? 'tests/out';
mkdirSync(OUT, { recursive: true });
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const assert = (c, m) => { if (!c) throw new Error(m); };
export const browser = await pw.chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
export async function open(query, { w = 1180, h = 820, sw = false, ls, dpr = 1, mic = true, mem = false, net = 0 } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: dpr, serviceWorkers: sw ? 'allow' : 'block', permissions: mic ? ['microphone'] : [] });
  if (ls) await ctx.addInitScript((v) => { if (!localStorage.getItem('elins-verden-v1')) localStorage.setItem('elins-verden-v1', v); }, JSON.stringify(ls));
  if (mem) await ctx.addInitScript(() => { // hvert lærred i spillet, så billedhukommelsen kan måles. Slip lærreder, der er væk
    const all = new Set(), make = document.createElement.bind(document); document.createElement = (t, ...r) => { const e = make(t, ...r); if (t === 'canvas') all.add(new WeakRef(e)); return e; };
    window.__mp = () => { let n = 0; for (const c of document.querySelectorAll('canvas')) if (![...all].some((r) => r.deref() === c)) n += c.width * c.height; for (const r of all) { const c = r.deref(); if (c) n += c.width * c.height; else all.delete(r); } return n / 1e6; };
  });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const cdp = await ctx.newCDPSession(p);
  if (net) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: net, uploadThroughput: net }); } // byte pr. sekund
  await p.goto(URL + query);
  const pts = new Map(), send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...pts].map(([id, q]) => ({ id, x: q.x, y: q.y })) });
  const down = async (id, q) => { if (pts.has(id)) await up(id); pts.set(id, { ...q }); await send('touchStart'); }, move = async (id, q) => { if (!pts.has(id)) return; pts.set(id, { ...q }); await send('touchMove'); }, up = async (id) => { const q = pts.get(id); if (!q) return; pts.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: pts.size && q ? [{ id, x: q.x, y: q.y }] : [] }); }; // kun den løftede finger
  const drag = async (a, b, { id = 1, steps = 8, hold = 40 } = {}) => { await down(id, a); for (let i = 1; i <= steps; i++) { await move(id, { x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps }); await sleep(12); } await sleep(hold); await up(id); };
  const path = async (q, id = 1) => { await down(id, q[0]); for (const r of q.slice(1)) { await move(id, r); await sleep(8); } await sleep(30); await up(id); };
  const tap = async (q, id = 1) => { await down(id, q); await sleep(25); await up(id); };
  await p.waitForFunction(() => !!window.__elin?.scene, null, { timeout: 15000 });
  const A = (f, a) => p.evaluate(f, a), nodes = () => A(() => __elin.nodes()), name = () => A(() => __elin.scene.name);
  const s = { ctx, p, A, nodes, name, down, move, up, drag, tap, path, errs, shot: (f) => p.screenshot({ path: `${OUT}/${f}.png` }), check: async () => { const e = [...errs, ...(await A(() => __elin.stats.errors))]; assert(!e.length, 'Fejl i konsollen: ' + e[0]); } };
  s.do = (m) => (m.tap ? tap(m.tap) : m.drag ? drag(...m.drag) : path(m.path));
  return s;
}
/** Spiller med scenens egen bot(). clumsy = andel af forsøg, der går galt med vilje. shots = antal skærmbilleder undervejs. */
export async function playthrough(s, { clumsy = 0.2, max = 80, shots = 0, name = 'spil' } = {}) {
  const t0 = Date.now(); let moves = 0, wrongs = 0, taken = 0, done = 0, k = 3;
  while (Date.now() - t0 < max * 1000) {
    const st = await s.A(() => ({ fin: __elin.scene.finished, done: __elin.scene.done, gift: __elin.nodes().find((n) => n.tag.startsWith('gift:')) })).catch(() => ({}));
    if (st.gift || st.fin) return { moves, wrongs, ms: Date.now() - t0, gift: st.gift };
    const m = await s.A(() => __elin.bot()).catch(() => null);
    if (!m) { await sleep(70); continue; }
    if (taken < shots && (taken === 0 || st.done > done)) { done = st.done; await s.shot(`${name}-${taken++}`); }
    if (m.wrong && ((k = (k * 7 + 5) % 31) / 31) < clumsy) { await s.do(m.wrong); wrongs++; await sleep(160); }
    else await s.do(m);
    moves++; await sleep(90);
  }
  await s.shot('haengt-' + name); throw new Error(`kom ikke i mål efter ${moves} handlinger; scene=${await s.name()}, runde=${await s.A(() => __elin.scene.done)}`);
}
