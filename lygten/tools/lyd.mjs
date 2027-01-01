// Måler al lyd, for den kan ikke høres herfra.
//   node tools/lyd.mjs            hver lyd for sig: længde, peak, styrke, spektrum, kanter, sømme, CPU
//   node tools/lyd.mjs side [id]  hele sider gennem den rigtige motor i OfflineAudioContext (--wav <mappe> gemmer dem)
//   node tools/lyd.mjs navne      navne i src/stories og data, som motoren ikke kender
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { serve, launch, newPage } from './browser.mjs';
const [what = 'alt', pick] = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && all[i - 1] !== '--wav'), wav = process.argv.includes('--wav') ? process.argv[process.argv.indexOf('--wav') + 1] : null;
const pad = (v, n) => String(v).padStart(n), f1 = (v) => (Number.isFinite(v) ? v.toFixed(1) : '-');
const root = new URL('..', import.meta.url).pathname;

function spectrum(x, sr) { // mean power over 4096-point frames
  const N = 4096, P = new Float64Array(N / 2); let frames = 0;
  for (let s = 0; s === 0 || s + N <= x.length; s += N / 2) {
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = (x[s + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) [re[i], re[j]] = [re[j], re[i]]; }
    for (let L = 2; L <= N; L <<= 1) for (let k = 0; k < L / 2; k++) { const a = (-2 * Math.PI * k) / L, c = Math.cos(a), d = Math.sin(a); for (let i = k; i < N; i += L) { const j = i + L / 2, r = re[j] * c - im[j] * d, m = re[j] * d + im[j] * c; re[j] = re[i] - r; im[j] = im[i] - m; re[i] += r; im[i] += m; } }
    for (let i = 1; i < N / 2; i++) P[i] += re[i] ** 2 + im[i] ** 2;
    frames++;
  }
  const hz = sr / N, share = (a, b) => { let s = 0; for (let i = Math.max(1, Math.ceil(a / hz)); i < Math.min(N / 2, b / hz); i++) s += P[i]; return s; }, all = share(0, sr / 2);
  let c = 0; for (let i = 1; i < N / 2; i++) c += P[i] * i * hz;
  return { centroid: c / all, sub: share(0, 90) / all, low: share(0, 150) / all, belly: share(90, 250) / all, high: share(4000, sr / 2) / all };
}

async function each() {
  const vite = await import('vite'), s = await vite.createServer({ root, logLevel: 'error', configFile: false, cacheDir: `node_modules/.vite-${process.pid}`, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
  const cat = await s.ssrLoadModule('/src/audio/catalog.ts'), dsp = await s.ssrLoadModule('/src/audio/dsp.ts'), mus = await s.ssrLoadModule('/src/audio/music.ts'), tex = await s.ssrLoadModule('/src/audio/textures.ts');
  const pieces = Object.fromEntries(Object.keys(mus.PIECES).map((p) => [p, mus.notesOf(p)]));
  const ids = [...cat.ALWAYS, ...cat.ROOMS, ...Object.keys(tex.BEDS).map((b) => `bed/${b}`), ...new Set(Object.values(pieces).flat())];
  const cost = {}, bytes = {}, rows = {}; let bad = 0;
  for (const id of ids.slice(0, 12)) cat.renderSound(id); // warm
  for (const id of ids) {
    const t = performance.now(), c = cat.renderSound(id); cost[id] = performance.now() - t; bytes[id] = c.ch.length * c.ch[0].length * 4;
    let peak = 0, nan = 0, dc = 0; for (const ch of c.ch) for (const x of ch) { if (!Number.isFinite(x)) nan++; peak = Math.max(peak, Math.abs(x)); dc += x / ch.length / c.ch.length; }
    const x = c.ch[0], n = x.length, edge = Math.max(Math.abs(x[0]), Math.abs(x[n - 1]));
    // A seam is a step, or a bend, larger than any the material makes by itself.
    let step = 0; for (let i = 1; i < n; i++) step = Math.max(step, Math.abs(x[i] - x[i - 1]));
    const seam = c.loop ? Math.abs(x[0] - x[n - 1]) / step : 0;
    const around = (i) => { let e = 0; for (let k = 0; k < 2400; k++) e += x[(i + k + n) % n] ** 2; return Math.sqrt(e / 2400); }, jump = c.loop ? 20 * Math.log10(around(0) / around(-2400)) : 0;
    const small = { ...c, ch: c.ch.map((b) => { const a = new dsp.Svf(c.sr, 190, 0.54), z = new dsp.Svf(c.sr, 190, 1.3); return b.map((v) => z.run(a.run(v).hp).hp); }) };
    const key = id.startsWith('note') ? id.split('/').slice(0, 2).join('/') : id.replace(/\/\d+$/, '');
    const r = (rows[key] ??= { n: 0, s: 0, peak: 0, l: [], m: [], t: [], sp: spectrum(x, c.sr), flag: new Set() });
    r.n++; r.s = Math.max(r.s, n / c.sr); r.peak = Math.max(r.peak, peak); r.l.push(dsp.lufs(c, 0.1)); r.t.push(dsp.lufs(small, c.loop ? undefined : 0.4)); r.m.push(c.loop ? dsp.lufs(c) : dsp.lufs(c, 0.4));
    if (nan) r.flag.add('NaN'); if (!c.loop && edge > 1e-3) r.flag.add(`kant ${edge.toFixed(4)}`); if (seam > 1) r.flag.add(`søm ${seam.toFixed(2)}`); if (Math.abs(jump) > 8) r.flag.add(`spring ${jump.toFixed(1)} dB`); if (Math.abs(dc) > 0.002) r.flag.add(`dc ${dc.toFixed(4)}`); if (peak > (id.startsWith('note') ? 1.4 : 0.95)) r.flag.add('peak');
  }
  console.log(`${'lyd'.padEnd(20)} ant   sek   peak  0,1s  0,4s/hel  tavle  centroid  <150  90-250  >4k`);
  for (const [k, r] of Object.entries(rows)) { bad += r.flag.size; console.log(k.padEnd(20), pad(r.n, 3), pad(r.s.toFixed(2), 5), pad(r.peak.toFixed(2), 6), pad(f1(Math.max(...r.l)), 6), pad(f1(Math.max(...r.m)), 7), pad(f1(Math.max(...r.t)), 6), pad(r.sp.centroid.toFixed(0), 9), pad((100 * r.sp.low).toFixed(0), 6), pad((100 * r.sp.belly).toFixed(0), 6), pad((100 * r.sp.high).toFixed(0), 5), ' ', [...r.flag].join(', ')); }
  const sum = (o, l) => l.reduce((a, i) => a + o[i], 0), story = { 1: ['rod', 'skov'], 2: ['muld', 'mark', 'hule'], 3: ['slam', 'mose', 'skov'], 4: ['skab', 'mark', 'hus'], 5: ['dyb', 'hav', 'storm', 'hus'], 6: ['konge', 'bjerg', 'sal'] };
  console.log(`\naltid: ${(sum(cost, cat.ALWAYS) / 1000).toFixed(2)} s, ${(sum(bytes, cat.ALWAYS) / 1e6).toFixed(1)} MB`);
  for (const [n, [p, ...beds]] of Object.entries(story)) { const l = [...new Set([...cat.ALWAYS, 'room/musik', ...beds.flatMap((b) => [`bed/${b}`, `room/${tex.BEDS[b].room}`]), ...pieces[p], ...pieces.ro])]; console.log(`historie ${n}: ${(sum(cost, l) / 1000).toFixed(2)} s CPU, ${(sum(bytes, l) / 1e6).toFixed(1)} MB`); }
  console.log(Object.entries(pieces).map(([p, l]) => `${p} ${l.length} toner ${sum(cost, l).toFixed(0)} ms ${(sum(bytes, l) / 1e6).toFixed(1)} MB`).join('; '));
  console.log(Object.keys(tex.BEDS).map((b) => `${b} ${cost[`bed/${b}`].toFixed(0)} ms`).join(', '), '|', cat.ROOMS.map((b) => `${b.slice(5)} ${cost[b].toFixed(0)}`).join(', '));
  const per = {}; for (const [id, ms] of Object.entries(cost)) { const k = id.startsWith('note') ? id.split('/').slice(0, 2).join('/') : id.replace(/\/\d+$/, ''); per[k] = (per[k] ?? 0) + ms; }
  console.log('dyrest:', Object.entries(per).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', '));
  console.log(bad ? `${bad} anmærkninger` : 'ingen anmærkninger');
  await s.close(); const { rmSync } = await import('node:fs'); rmSync(`${root}node_modules/.vite-${process.pid}`, { recursive: true, force: true });
}

/** [sekund efter tryk, lyd, styrke] */
const PAGES = {
  '1-3 roden': { beds: [{ bed: 'skov' }], music: 'rod', step: 'loev', walk: [0.4, 2.2], cues: [[2.6, 'kravl'], [4.3, 'bump', 0.7]] },
  '1-9 munden': { beds: [{ bed: 'skov' }], music: 'rod', step: 'loev', walk: [0, 0], cues: [[0.5, 'kravl'], [1.6, 'svip'], [2.6, 'brag'], [3, 'sluk']] },
  '2-4 dunk': { beds: [{ bed: 'hule' }], music: 'muld', step: 'grus', walk: [0.2, 1.8], cues: [[2.6, 'dunk'], [2.7, 'ryst', 0.8], [4.2, 'dunk', 0.7]] },
  '2-10 hulen ringer': { beds: [{ bed: 'hule' }], music: 'muld', step: 'sten', walk: [3, 5], cues: [[0.3, 'svip'], [1.1, 'klang'], [1.3, 'klang', 0.8], [1.5, 'pling'], [1.7, 'klang', 0.7], [2.2, 'knurre'], [3, 'hop'], [3.2, 'hop']] },
  '3-4 stemmen': { beds: [{ bed: 'mose' }], music: 'slam', step: 'trae', walk: [0, 0], cues: [[0.8, 'stemme'], [2.8, 'ekko'], [4.5, 'mjav']] },
  '4-3 trappen': { beds: [{ bed: 'hus' }], music: 'skab', step: 'stoev', walk: [0.3, 1], cues: [[1, 'knirk'], [2.8, 'knirk', 0.8], [3.5, 'pote'], [4, 'tik'], [5, 'tik']] },
  '5-6 ruden': { beds: [{ bed: 'storm' }, { bed: 'hus', level: 0.6 }], music: 'dyb', step: 'sten', walk: [0.3, 2], cues: [[2.5, 'glasbrud'], [2.8, 'sus'], [3.5, 'plask'], [4.2, 'kravl']] },
  '6-8 porten': { beds: [{ bed: 'sal' }], music: 'konge', step: 'sten', walk: [0, 0], cues: [[0.5, 'brag'], [1.3, 'vinge'], [2, 'hop'], [2.2, 'hop'], [3.5, 'bump'], [4, 'suk']] },
  '1-11 slut': { beds: [{ bed: 'skov' }], music: 'ro', step: 'loev', walk: [0.5, 4], cues: [[0.4, 'taend', 0.6], [5.4, 'klang', 0.5]] },
  'alt på én gang': { beds: [{ bed: 'storm' }], music: 'dyb', step: 'sten', walk: [0, 4], cues: [...Array(10)].flatMap((_, i) => [[1 + i * 0.05, 'dunk'], [1 + i * 0.05, 'brag'], [1 + i * 0.05, 'glasbrud'], [1 + i * 0.05, 'klang']]) },
};
async function pages() {
  const s = await serve(), b = await launch();
  try {
    const p = await newPage(b); await p.goto(`${s.url}/lydlab.html`);
    console.log('side                 bund  læser  sker(0,4s maks)  top over bund  peak');
    for (const [name, o] of Object.entries(PAGES)) {
      if (pick && !name.includes(pick)) continue;
      const r = await p.evaluate(async ({ o, keep }) => {
        const [{ Engine }, { Bank }, { ALWAYS }, { lufs }] = await Promise.all(['engine', 'bank', 'catalog', 'dsp'].map((m) => import(`/src/audio/${m}.ts`)));
        // 0-5 the place alone; 5-11 she reads; 11-18 it happens.
        const run = async (mute) => {
          const ctx = new OfflineAudioContext(2, 48000 * 19, 48000), bank = (window.lager = Bank.now([...ALWAYS, ...Engine.parts(o).ids], window.lager)), e = new Engine(ctx, bank);
          bank.need = () => {}; e.scene({ beds: o.beds, music: null }); let k = 0, reading = false, steps = o.walk[0], done = new Set();
          const at = (t) => {
            if (t >= 4.9 && !reading && t < 10.9) { reading = true; e.scene({ beds: o.beds, music: o.music }); e.read(true); }
            if (t >= 10.99 && reading) { reading = false; e.read(false); e.ui('taend'); }
            if (t >= 11 && mute !== 'effekter') { o.cues.forEach((c, i) => { if (!done.has(i) && t - 11 >= c[0] - 1e-6) { done.add(i); e.cue(c[1], c[2]); } }); while (steps < o.walk[1] && t - 11 >= steps) { e.step('sif', o.step); steps += 0.45; } }
            if (k++ % 2 === 0) e.tick();
          };
          at(0); for (let t = 0.05; t < 18.9; t += 0.05) ctx.suspend(t).then(() => { at(t); ctx.resume(); });
          return ctx.startRendering();
        };
        const cut = (b, a, z) => ({ sr: 48000, loop: false, ch: [0, 1].map((c) => b.getChannelData(c).slice(a * 48000, z * 48000)) });
        const all = await run(), only = await run('effekter');
        // The same, as a tablet's small speaker lets it through.
        const { Svf } = await import('/src/audio/dsp.ts'), small = (c) => ({ ...c, ch: c.ch.map((b) => { const x = new Svf(48000, 190, 0.54), z = new Svf(48000, 190, 1.3); return b.map((v) => z.run(x.run(v).hp).hp); }) });
        let peak = 0, nan = 0; for (let c = 0; c < 2; c++) for (const x of all.getChannelData(c)) { peak = Math.max(peak, Math.abs(x)); if (!Number.isFinite(x)) nan++; }
        return { bed: lufs(cut(all, 2, 4.9)), read: lufs(cut(all, 7.5, 10.9)), top: lufs(cut(all, 11, 18.5), 0.4), whole: lufs(cut(all, 11, 18.5)), music: lufs(cut(only, 13, 18.5)), tab: [lufs(small(cut(all, 2, 4.9))), lufs(small(cut(only, 13, 18.5))), lufs(small(cut(all, 11, 18.5)), 0.4)], peak, nan, wav: keep ? [0, 1].map((c) => Array.from(all.getChannelData(c), (x) => Math.round(x * 32767))) : null };
      }, { o, keep: !!wav });
      console.log(name.padEnd(19), pad(f1(r.bed), 6), pad(f1(r.read), 6), pad(f1(r.top), 7), ` +${f1(r.top - r.bed)}`, ` bund+musik ${f1(r.music)}  hele handlingen ${f1(r.whole)}  peak ${r.peak.toFixed(2)}  tavle: bund ${f1(r.tab[0])} +musik ${f1(r.tab[1])} top ${f1(r.tab[2])}${r.nan ? ' NaN!' : ''}`);
      if (wav) { const n = r.wav[0].length, h = Buffer.alloc(44 + n * 4); h.write('RIFF', 0); h.writeUInt32LE(36 + n * 4, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(48000, 24); h.writeUInt32LE(192000, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) { h.writeInt16LE(r.wav[0][i], 44 + i * 4); h.writeInt16LE(r.wav[1][i], 46 + i * 4); } writeFileSync(`${wav}/${name.replace(/ /g, '-')}.wav`, h); }
    }
  } finally { await b.close(); await s.close(); }
}

function names() {
  const src = (f) => readFileSync(`${root}src/audio/${f}`, 'utf8'), keys = (t, a) => new Set([...t.slice(t.indexOf(a), t.indexOf('\n} satisfies', t.indexOf(a)) >>> 0 || undefined).matchAll(/^ {2}'?([a-z/ ]+)'?: /gm)].map((m) => m[1]));
  const have = { lyd: keys(src('foley.ts'), 'export const SHOTS'), step: keys(src('foley.ts'), 'export const STEPS'), music: keys(src('music.ts'), 'export const PIECES'), bed: new Set(['skov', 'mark', 'hule', 'mose', 'hus', 'storm', 'hav', 'bjerg', 'sal']) }, used = {};
  for (const f of readdirSync(`${root}src/stories`)) for (const line of readFileSync(`${root}src/stories/${f}`, 'utf8').split('\n')) for (const [kind, re] of [['lyd', /\blyd\([^'"]*['"]([^'"]+)['"]/g], ['bed', /\bbed: *['"]([^'"]+)['"]/g], ['step', /\bstep: *['"]([^'"]+)['"]/g], ['music', /\bmusic: *['"]([^'"]+)['"]/g]]) for (const m of line.matchAll(re)) { const k = `${kind} ${m[1]}`; (used[k] ??= new Set()).add(f); }
  for (const [k, f] of Object.entries(used).sort()) { const [kind, ...n] = k.split(' '); console.log(have[kind].has(n.join(' ')) ? '     ' : 'NY   ', k.padEnd(18), [...f].join(' ')); }
}
await ({ alt: each, side: pages, navne: names })[what]();
