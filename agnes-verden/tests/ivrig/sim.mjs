// Virtuel tid + tegneattrap: hele spil på få sekunder, uden rasterisering
process.env.URL ??= 'http://localhost:4317/'; const lib = await import('../lib.mjs');
export const { browser, sleep } = lib;
export const INIT = () => {
  let now = 1000; const T0 = Date.now(); window.__now = () => now;
  performance.now = () => now; const D = Date; Date.now = () => T0 + now;
  let raf = [], timers = [], tid = 1;
  const rST = window.setTimeout.bind(window); window.__realTimeout = rST;
  window.requestAnimationFrame = (f) => { raf.push(f); return raf.length; };
  window.setTimeout = (f, ms = 0, ...a) => { const id = tid++; timers.push({ id, at: now + (ms || 0), f: () => typeof f === 'function' && f(...a) }); return id; };
  window.clearTimeout = (id) => { timers = timers.filter((t) => t.id !== id); };
  const mc = new MessageChannel(); let res = []; mc.port1.onmessage = () => { const r = res; res = []; r.forEach((f) => f()); };
  const flush = () => new Promise((r) => { res.push(r); mc.port2.postMessage(0); });
  window.__flush = flush; window.__timers = () => timers.length;
  window.__tick = async (n = 1, ms = 33) => { while (n-- > 0) { now += ms; const due = timers.filter((t) => t.at <= now); timers = timers.filter((t) => t.at > now); for (const t of due) t.f(); const c = raf; raf = []; for (const f of c) f(now); await flush(); } };
  // tegneattrap
  if (!window.__realCanvas) {
    const grad = { addColorStop() {} };
    const noop = () => {};
    const make = (canvas) => { const st = { canvas, globalAlpha: 1, lineWidth: 1, font: '10px x', fillStyle: '#000', strokeStyle: '#000' }; const stack = []; return new Proxy(st, { get(t, k) { if (k === 'save') return () => stack.push(t.globalAlpha); if (k === 'restore') return () => { if (stack.length) t.globalAlpha = stack.pop(); }; if (k in t) return t[k]; if (k === 'measureText') return (s) => ({ width: String(s).length * 20 }); if (k === 'getImageData' || k === 'createImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * Math.max(1, (w | 0) * (h | 0) || (x | 0) * (y | 0))) }); if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createConicGradient') return () => grad; if (k === 'createPattern') return () => ({}); if (k === 'getTransform') return () => new DOMMatrix(); if (k === 'isPointInPath') return () => false; return noop; }, set(t, k, v) { t[k] = v; return true; } }); };
    const m = new WeakMap(); const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (...a) { if (window.__CW && this.width === window.__CW && this.height === window.__CW) return real.apply(this, a); if (!m.has(this)) m.set(this, make(this)); return m.get(this); };
    HTMLCanvasElement.prototype.toBlob = function (cb) { cb(new Blob(['x'], { type: 'image/jpeg' })); };
    HTMLCanvasElement.prototype.toDataURL = function () { return 'data:image/jpeg;base64,AA=='; };
    window.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
  }
  window.__CW = 110; /* tøjets masker måles på rigtige lærreder i den størrelse */ window.__cerr = []; const ce = console.error.bind(console); console.error = (...a) => { window.__cerr.push(a.map((x) => x?.stack ?? String(x)).join(' ')); };
  window.addEventListener('unhandledrejection', (e) => window.__cerr.push('UR ' + (e.reason?.stack ?? e.reason)));
};
export async function page(query, { ls, w = 1180, h = 820, real = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, serviceWorkers: 'block' });
  if (ls) await ctx.addInitScript((v) => { if (!localStorage.getItem('agnes-verden-v1')) localStorage.setItem('agnes-verden-v1', v); }, JSON.stringify(ls));
  if (real) await ctx.addInitScript(() => { window.__realCanvas = true; });
  await ctx.addInitScript(INIT);
  const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await p.goto(process.env.URL + query);
  await p.evaluate(async () => { for (let i = 0; i < 400 && !window.__agnes?.scene; i++) await __tick(1); if (!window.__agnes) throw new Error('kom ikke i gang'); });
  return { ctx, p };
}
