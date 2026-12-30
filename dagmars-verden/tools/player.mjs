// A scripted child: real pointer events, golden drawings, and the game's own clock run by hand (software WebGL is far too slow for real time).
import { readFileSync } from 'node:fs';
import { serve, launch, newPage } from './browser.mjs';

export const golden = (n) => JSON.parse(readFileSync(new URL(`../fixtures/golden/${n}.json`, import.meta.url), 'utf8'));

export async function start({ w = 1180, h = 820, dpr = 1, mode = 'dev', query = '', page: reuse } = {}) {
  const s = reuse ? null : await serve(mode), b = reuse ? null : await launch(), p = reuse ?? await newPage(b, { w, h, dpr });
  // Any WebGL error becomes a page error with the call that made it.
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...a) {
      const gl = get.call(this, kind, ...a);
      if (kind !== 'webgl2' || !gl || gl.__checked) return gl;
      gl.__checked = true;
      for (const k in gl) {
        if (typeof gl[k] !== 'function' || k === 'getError' || k === 'isContextLost') continue;
        const fn = gl[k].bind(gl);
        gl[k] = (...x) => { const r = fn(...x), e = gl.getError(); if (e && !gl.__told) { gl.__told = true; console.error(`GL ${e} in ${k}(${x.slice(0, 6).join(', ')})`, new Error().stack); } return r; };
      }
      return gl;
    };
  });
  const g = {
    page: p, url: s?.url,
    async load() {
      await p.goto(`${s.url}/?test=1${query}`);
      await p.waitForFunction(() => window.__ready === true, null, { timeout: 90000, polling: 100 });
      await p.evaluate(() => { window.__game.manual = true; });
    },
    /** Start inside a saved book: page, golden drawing of the one who is there, and which pages have their colour. */
    async seed({ page = 'shore', hero = 'cat', done = [], others = [], width, map = (q) => q } = {}) {
      await p.goto(`${s.url}/?test=1${query}`);
      await p.waitForFunction(() => window.__ready === true, null, { timeout: 90000, polling: 100 });
      const at = (i) => new Date(1.7e12 + i * 1000).toISOString();
      const mk = (name, i, pageId) => { const d = golden(name); return { ...d, id: `d${i}`, bookId: 'b', createdAt: at(i), pageId, strokes: d.strokes.map((q) => ({ ...q, pts: q.pts.map((t) => ({ ...t, ...map(t) })) })) }; };
      const order = ['shore', 'chasm', 'crevice', 'gale'], pig = ['coral', 'sea', 'ochre', 'dusk'];
      const drawings = [...others.map(([n, pg], i) => mk(n, i, pg)), ...(hero ? [mk(hero, 99, page)] : [])];
      const book = { id: 'b', name: 'Dagmar', coverStrokes: golden('letter-a').strokes, pages: order.map((q) => ({ pageId: q, restored: done.includes(q), found: done.includes(q) ? ['over'] : [], attempts: 0 })), inks: done.includes('crevice') ? ['ink', 'feather'] : ['ink'], pigments: pig.filter((_, i) => done.includes(order[i])), finished: done.length === 4, version: 1, createdAt: at(0) };
      await p.evaluate(async ({ book, drawings, place }) => {
        const db = await new Promise((r) => { const q = indexedDB.open('dagmars-verden', 1); q.onsuccess = () => r(q.result); });
        const t = db.transaction(['books', 'drawings', 'kv'], 'readwrite');
        t.objectStore('books').put(book); for (const d of drawings) t.objectStore('drawings').put(d);
        t.objectStore('kv').put(place, 'place:b'); t.objectStore('kv').put('b', 'last');
        await new Promise((r) => { t.oncomplete = r; });
        db.close();
      }, { book, drawings, place: { page, hero: hero ? 'd99' : null } });
      await g.load();
      await g.run(1.5); await g.tap(590, 430);
      for (let i = 0; i < 400 && !(await p.evaluate(() => !!window.__game.stage)); i++) await p.waitForTimeout(50);
      await g.until(() => window.__game.mode === 'page', 12); await g.run(0.8);
    },
    /** Seconds of game time; yields in between so workers and storage can answer. */
    async run(seconds) { for (let t = 0; t < seconds; t += 0.25) await p.evaluate((d) => { window.__game.advance(d); }, Math.min(0.25, seconds - t)); },
    async until(cond, limit = 30) {
      for (let t = 0; t < limit; t += 0.25) { if (await p.evaluate(cond)) return t; await g.run(0.25); await p.waitForTimeout(5); }
      throw new Error(`waited ${limit} s for ${cond}: ${JSON.stringify(await g.state())}`);
    },
    state: () => p.evaluate(() => { const g = window.__game, r = g.stage?.run; return { mode: g.mode, scene: g.scene.mode, page: g.stage?.page.id, x: r?.body.x, y: r?.body.y, bodyMode: r?.body.mode, restored: r?.restored, attempts: r?.attempts, hint: r?.hint, sheet: g.sheet.isOpen, awake: g.stage?.awake }; }),
    async shot(path) { await p.evaluate(() => window.__game.picture()); await p.screenshot({ path, timeout: 120000 }); },
    async stroke(pts) {
      await p.mouse.move(pts[0][0], pts[0][1]); await p.mouse.down();
      for (const q of pts.slice(1)) await p.mouse.move(q[0], q[1]);
      await p.mouse.up();
    },
    async tap(x, y) { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.up(); },
    /** Draw a golden on the open sheet with the mouse. map: optional change of each point. */
    async draw(name, map = (q) => q) {
      const r = await p.evaluate(() => ({ ...window.__game.sheet.rect }));
      const d = golden(name);
      for (const s of d.strokes) {
        const step = Math.max(1, Math.floor(s.pts.length / 40)), pts = s.pts.filter((_, i) => i % step === 0 || i === s.pts.length - 1).map(map);
        await g.stroke(pts.map((q) => [r.x + q.x * r.ppt, r.y + q.y * r.ppt]));
      }
    },
    async wake() {
      await g.run(2.4); // the pen rests, the corner curls
      const r = await p.evaluate(() => ({ ...window.__game.sheet.rect }));
      await g.tap(r.x + 15.4 * r.ppt, r.y + 11.4 * r.ppt);
      for (let i = 0; i < 100 && !(await g.state()).awake; i++) await p.waitForTimeout(50);
    },
    async nameBook(name = 'Test') {
      await g.run(2);
      await g.tap(590, 430); await g.run(1.6);
      await g.stroke([[440, 380], [440, 470], [500, 425], [445, 390]]); await g.stroke([[520, 420], [540, 460], [560, 420]]);
      await p.fill('input', name); await p.evaluate(() => document.activeElement?.blur());
    },
    /** Finger far to the right until cond, jumping when `jump` says so. */
    async hold(dir, cond, { limit = 40, jump } = {}) {
      const { w: W, h: H } = await p.evaluate(() => ({ w: innerWidth, h: innerHeight }));
      await p.keyboard.down(dir > 0 ? 'ArrowRight' : 'ArrowLeft');
      try {
        for (let t = 0; t < limit; t += 0.1) {
          if (await p.evaluate(cond)) return t;
          if (jump && await p.evaluate(jump)) { await p.keyboard.down('Space'); await g.run(0.1); await p.keyboard.up('Space'); } else await g.run(0.1);
        }
      } finally { await p.keyboard.up(dir > 0 ? 'ArrowRight' : 'ArrowLeft'); }
      throw new Error(`held ${limit} s for ${cond}: ${JSON.stringify(await g.state())} ${W}x${H}`);
    },
    close: async () => { await b?.close(); await s?.close(); },
  };
  return g;
}
