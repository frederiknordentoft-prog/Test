// A scripted child: real pointer events, golden drawings, and the game's own clock run by hand (software WebGL is far too slow for real time).
import { readdirSync, readFileSync } from 'node:fs';
import { serve, launch, newPage } from './browser.mjs';

export const golden = (n) => JSON.parse(readFileSync(new URL(`../fixtures/golden/${n}.json`, import.meta.url), 'utf8'));

/** Every golden drawing, in a fixed order. */
const ALL = readdirSync(new URL('../fixtures/golden/', import.meta.url)).map((n) => n.slice(0, -5)).filter((n) => n !== 'expected').sort();

export const PAGES = ['shore', 'chasm', 'crevice', 'gale', 'pond', 'lever', 'trunk', 'sleeper', 'dark', 'deep', 'thread', 'hand', 'white'];
export const PIGMENTS = ['coral', 'sea', 'ochre', 'dusk', 'fir', 'russet', 'leaf', 'night', 'moon', 'abyss', 'dew', 'dawn'];

export async function start({ w = 1180, h = 820, dpr = 1, mode = 'dev', query = '', page: reuse } = {}) {
  const s = reuse ? null : await serve(mode), b = reuse ? null : await launch(), p = reuse ?? await newPage(b, { w, h, dpr });
  // The game's own loop never starts: software WebGL would spend all the time on pictures nobody looks at.
  await p.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
    // What lives on the GPU: made minus deleted.
    const live = (window.__live = {}), P = WebGL2RenderingContext.prototype;
    for (const k of ['Texture', 'Framebuffer', 'Renderbuffer', 'Buffer', 'VertexArray', 'Program']) {
      const make = P[`create${k}`], drop = P[`delete${k}`], gone = new WeakSet();
      live[k] = 0;
      P[`create${k}`] = function () { live[k]++; return make.call(this); };
      P[`delete${k}`] = function (o) { if (o && !gone.has(o)) { gone.add(o); live[k]--; } return drop.call(this, o); };
    }
  });
  // GLTRACE=1 names the call behind a WebGL error. Slow: it asks after every single call.
  if (process.env.GLTRACE) await p.addInitScript(() => {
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
  const cdp = await p.context().newCDPSession(p), fingers = new Map();
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers].map(([id, [x, y]]) => ({ id, x, y, radiusX: 8, radiusY: 8, force: 0.5 })) });
  const g = {
    page: p, url: s?.url, cdp,
    /** Real touches, any number at once. */
    async press(x, y, id = 1) { fingers.set(id, [x, y]); await send('touchStart'); },
    async slide(x, y, id = 1) { fingers.set(id, [x, y]); await send('touchMove'); },
    async lift(id = 1) { fingers.delete(id); await send('touchEnd'); },
    async cancel() { fingers.clear(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); },
    async load() {
      await p.goto(`${s.url}/?test=1${query}`);
      await p.waitForFunction(() => window.__ready === true, null, { timeout: 90000, polling: 100 });
      // Touch needs one picture first: what is hit is what was seen.
      await p.evaluate(() => { window.__game.manual = true; window.__game.picture(); document.getElementById('lamp')?.remove(); });
    },
    /** Start inside a saved book: page, golden drawing of the one who is there, and which pages have their colour. */
    async seed({ page = 'shore', hero = 'cat', done = [], others = [], map = (q) => q, ink = null, old = false, everybody = 0, face = null, sketch = null, ended = null } = {}) {
      // done: 'before' means every page before this one. ink: the material the one who is there is drawn in. old: a finished book from when there were only so many pages.
      // everybody: so many golden drawings more, over all the pages. face: Viskeren has this golden one, and the page is done; sketch: it lies half drawn on its sheet. ended: an ISO date.
      const order = PAGES.slice(0, old || PAGES.length);
      if (done === 'before') done = order.slice(0, order.indexOf(page));
      if (old) done = order;
      if (face) done = [...done, 'white'];
      others = [...others, ...Array.from({ length: everybody }, (_, i) => [ALL[(i * 7 + 2) % ALL.length], order[Math.floor(12 * i / everybody)]])];
      const at = (i) => new Date(1.7e12 + i * 1000).toISOString();
      const mk = (name, i, pageId) => { const d = golden(name); return { ...d, id: `d${i}`, bookId: 'b', createdAt: at(i), pageId, strokes: d.strokes.map((q) => ({ ...q, ink: ink && i === 99 ? ink : q.ink, pts: q.pts.map((t) => ({ ...t, ...map(t) })) })) }; };
      const drawings = [...others.map(([n, pg], i) => mk(n, i, pg)), ...(hero ? [mk(hero, 99, page)] : [])];
      const book = { id: 'b', name: 'Dagmar', coverStrokes: golden('letter-a').strokes, pages: order.map((q) => ({ pageId: q, restored: done.includes(q), found: done.includes(q) ? ['over'] : [], attempts: 0 })), inks: done.includes('crevice') ? ['ink', 'feather'] : ['ink'], pigments: PIGMENTS.filter((_, i) => done.includes(order[i])), finished: done.length === order.length, version: 1, createdAt: at(0), ...(face && { face: golden(face).strokes }), ...(ended && { ended }) };
      // Same origin, but not the game: the save is in place before it starts.
      await p.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '' }));
      await p.goto(`${s.url}/blank`);
      await p.evaluate(async ({ book, drawings, place, sketch }) => {
        const db = await new Promise((r) => {
          const q = indexedDB.open('dagmars-verden', 1);
          q.onupgradeneeded = () => { q.result.createObjectStore('books', { keyPath: 'id' }); q.result.createObjectStore('drawings', { keyPath: 'id' }).createIndex('book', 'bookId'); q.result.createObjectStore('kv'); };
          q.onsuccess = () => r(q.result);
        });
        const t = db.transaction(['books', 'drawings', 'kv'], 'readwrite');
        t.objectStore('books').put(book); for (const d of drawings) t.objectStore('drawings').put(d);
        t.objectStore('kv').put(place, 'place:b'); t.objectStore('kv').put('b', 'last'); if (sketch) t.objectStore('kv').put(sketch, 'face:b');
        await new Promise((r) => { t.oncomplete = r; });
        db.close();
      }, { book, drawings, place: { page, hero: hero ? 'd99' : null }, sketch: sketch && golden(sketch).strokes });
      await g.load();
      await g.run(1.5); await g.tap(...await p.evaluate(() => [innerWidth / 2, innerHeight * 0.525]));
      for (let i = 0; i < 400 && !(await p.evaluate(() => !!window.__game.stage)); i++) await p.waitForTimeout(50);
      await g.until(() => window.__game.mode === 'page', 12); await g.run(0.8);
    },
    /** Seconds of game time. The machine that runs this is far slower than the game: what is being built meanwhile is waited for. */
    async run(seconds) { for (let t = 0; t < seconds; t += 0.25) { await g.idle(); await p.evaluate((d) => { window.__game.advance(d); }, Math.min(0.25, seconds - t)); } },
    idle: () => p.waitForFunction(() => !window.__game.busy, null, { timeout: 90000, polling: 20 }),
    /** step: how closely it looks, for moments that pass quickly. */
    async until(cond, limit = 30, step = 0.25) {
      for (let t = 0; t < limit; t += step) { if (await p.evaluate(cond)) return t; await g.run(step); await p.waitForTimeout(5); }
      throw new Error(`waited ${limit} s for ${cond}: ${JSON.stringify(await g.state())}`);
    },
    state: () => p.evaluate(() => { const g = window.__game, r = g.stage?.run; return { mode: g.mode, scene: g.scene.mode, page: g.stage?.page.id, x: r?.body.x, y: r?.body.y, bodyMode: r?.body.mode, restored: r?.restored, attempts: r?.attempts, hint: r?.hint, sheet: g.sheet.isOpen, awake: g.stage?.awake }; }),
    live: () => p.evaluate(() => ({ ...window.__live })),
    /** WebGL errors stick until somebody asks. */
    async glCheck() { const e = await p.evaluate(() => window.__game.gl.getError()); if (e) { p.errors.push(`GL ${e}`); console.error('GL', e, JSON.stringify(await g.state())); } },
    async shot(path) { await p.evaluate(() => window.__game.picture()); await g.glCheck(); await p.screenshot({ path, timeout: 120000 }); },
    async stroke(pts) { await g.press(...pts[0]); for (const q of pts.slice(1)) await g.slide(...q); await g.lift(); },
    async tap(x, y) { await g.press(x, y); await g.lift(); },
    /** Tern on the open sheet to css px. */
    async onSheet(x, y) { const r = await p.evaluate(() => ({ ...window.__game.sheet.rect })); return [r.x + x * r.ppt, r.y + y * r.ppt]; },
    /** Draw a golden on the open sheet with a finger. map: optional change of each point. */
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
      await g.tap(...await g.onSheet(15.4, 11.4));
      for (let i = 0; i < 100 && !(await g.state()).awake; i++) await p.waitForTimeout(50);
    },
    async nameBook(name = 'Test') {
      await g.run(2);
      await g.tap(590, 430); await g.run(1.6);
      await g.stroke([[440, 380], [440, 470], [500, 425], [445, 390]]); await g.stroke([[520, 420], [540, 460], [560, 420]]);
      await p.fill('input', name); await p.evaluate(() => document.activeElement?.blur()); await g.run(1);
    },
    /** The slip beside the cover: without it nothing happens. */
    async okay() {
      await g.tap(...await p.evaluate(() => { const { scene: s } = window.__game; window.__game.picture(); const m = s.slip.model, q = s.lens.project(m[12], m[13], 0); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]; }));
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
