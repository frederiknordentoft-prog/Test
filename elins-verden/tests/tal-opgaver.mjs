// Prøver talspillenes opgaver af: laver tusindvis på alle niveauer og løser dem med rå regnekraft. node tests/tal-opgaver.mjs (kræver en udviklingsserver på URL)
import { open, browser } from './lib.mjs';
const s = await open('?test&hub'), only = process.argv.slice(2);
const r = await s.A(async (only) => {
  const S = Storage.prototype.setItem; Storage.prototype.setItem = () => {}; const ud = {}, vil = (n) => !only.length || only.includes(n);
  const t = (n, f) => { ud[n] = f; }, ens = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const lev = (T, k) => { const [a, b] = T[k]; return Array.from({ length: b - a + 1 }, (_, i) => a + i); }, sum = (l) => l.reduce((a, b) => a + b, 0);
  const koer = async (navn, mod, tjek, N = 1500) => { if (!vil(navn)) return; const m = await import(/* @vite-ignore */ mod), fejl = [], set = {}; for (const k in m.TYPER) for (const lv of lev(m.TYPER, k)) { const u = (set[k + lv] = new Set()); for (let i = 0; i < N; i++) { const o = m.lav(k, lv), e = tjek(o, lv, m); u.add(JSON.stringify(o)); if (e) { fejl.push(`${k} ${lv}: ${e} ${JSON.stringify(o)}`); break; } } }
    const typ = {}; for (let l = 1; l <= 8; l++) typ[l] = Object.keys(m.TYPER).filter((k) => l >= m.TYPER[k][0] && l <= m.TYPER[k][1]); t(navn, { fejl, forskellige: Object.fromEntries(Object.entries(set).map(([k, v]) => [k, v.size])), typer: typ }); };
  await koer('butik', '/src/games/tal-butik.ts', (o, lv, m) => {
    if (o.k === 'laeg' || o.k === 'liste') return o.n.some((n) => n < 1) || sum(o.n) > 10 ? 'antal' : new Set([...o.varer, ...o.andre]).size !== o.varer.length + o.andre.length ? 'ens varer' : '';
    if (o.k === 'betal' || o.k === 'moent' || o.k === 'huller') { let n = 0; for (let b = 0; b < 1 << o.pung.length; b++) { const l = o.pung.filter((_, i) => b & (1 << i)); if (sum(l) === o.pris && (!o.huller || l.length === o.huller)) n++; } return !n ? 'kan ikke betales' : o.k === 'moent' && m.maader(o.pung, o.pris).length < 2 ? 'kun én måde' : sum(o.pung) <= o.pris && o.k !== 'huller' ? 'hele pungen' : o.pris > 20 ? 'stort' : ''; }
    if (o.k === 'sammen') return sum(o.priser) > 20 || o.priser.some((p) => p < 1) ? 'sum' : '';
    if (o.k === 'raad') return o.priser.filter((p) => p <= sum(o.penge)).length === 1 && new Set(o.priser).size === 3 ? '' : 'ikke netop én';
    if (o.k === 'par') { let n = 0; for (let i = 0; i < o.priser.length; i++) for (let j = 0; j < i; j++) if (o.priser[i] + o.priser[j] === sum(o.penge)) n++; return n === 1 && new Set(o.priser).size === o.priser.length ? '' : 'par ' + n; }
    return o.betaler - sum(o.priser) > 0 && o.betaler - sum(o.priser) <= 10 && o.priser.every((p) => p > 0) ? '' : 'tilbage';
  });
  Storage.prototype.setItem = S; return ud;
}, only);
let galt = 0; for (const [n, o] of Object.entries(r)) { galt += o.fejl.length; console.log(o.fejl.length ? '✗' : '✓', n, JSON.stringify(o.typer), '\n  forskellige opgaver:', JSON.stringify(o.forskellige)); for (const f of o.fejl) console.log('   ', f); }
await browser.close(); process.exit(galt ? 1 : 0);
