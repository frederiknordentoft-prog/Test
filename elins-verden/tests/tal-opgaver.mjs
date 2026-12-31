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
  const kombi = (l, k, n) => (k ? l.flatMap((v, i) => kombi(l.slice(i + 1), k - 1, n - v)) : [n]).filter((x) => k || x === 0);
  await koer('vaegt', '/src/games/tal-vaegt.ts', (o) => {
    if (o.k === 'flest') return o.a !== o.b && Math.min(o.a, o.b) > 0 && Math.max(o.a, o.b) <= 10 ? '' : 'lige mange';
    if (o.k === 'lige') return o.n > o.har && o.n <= 10 && o.har >= 0 ? '' : 'intet at gøre';
    if (o.k === 'mangler') return sum(o.venstre) === sum(o.hoejre) + o.ret && o.valg.filter((v) => sum(o.hoejre) + v === sum(o.venstre)).length === 1 && new Set(o.valg).size === o.valg.length && o.valg.length > 2 && [...o.venstre, ...o.hoejre, ...o.valg].every((v) => v > 0 && v <= 20) ? '' : 'mangler';
    if (o.k === 'raekke') return new Set(o.tal).size === o.tal.length && o.tal.some((v, i) => i && v < o.tal[i - 1]) ? '' : 'ens eller allerede ordnet';
    if (o.k === 'byg') { const n = kombi(o.klodser, o.antal, o.n).length; return n > 1 && !o.klodser.includes(o.n) && new Set(o.klodser).size === o.klodser.length ? '' : 'måder ' + n; }
    if (o.k === 'dyr') return o.antal * o.ret + sum(o.med) + (o.kendt?.v ?? 0) === sum(o.mod) && o.mod.every((v) => v > 0 && v <= 10) && o.valg.filter((v) => v * o.antal + sum(o.med) + (o.kendt?.v ?? 0) === sum(o.mod)).length === 1 && o.valg.length > 2 && o.kendt?.dyr !== o.dyr ? '' : 'ligning';
    return new Set(o.vaegt).size === o.vaegt.length ? '' : 'ens gaver';
  });
  await koer('bus', '/src/games/killing-bus.ts', (o, lv) => {
    let nu = o.start; for (const d of o.trin.flat()) { nu += d; if (!d || nu < 0 || nu > 10) return 'uden for bussen'; } if (nu !== o.slut && o.k !== 'styr') return 'slut';
    if (o.k === 'styr') return o.maal !== nu && o.maal > 0 && o.maal <= 10 ? '' : 'intet at gøre'; if (o.k === 'fyld' && lv < 3) return o.start < o.maal ? '' : 'fuld';
    const ret = o.k === 'skjult' ? Math.abs(o.slut - o.start) : o.k === 'foer' ? o.start : o.k === 'fyld' ? 10 - o.start : nu; return ret === o.ret && ret > 0 && new Set(o.valg).size === o.valg.length && o.valg.filter((v) => v === ret).length === 1 && o.valg.length > 2 && o.valg.every((v) => v > 0 && v <= 10) ? '' : 'svar';
  });
  await koer('del', '/src/games/killing-del.ts', (o, lv) => {
    // Rå prøve: er der netop ét antal, som går op?
    const l = o.start, svar = o.k === 'gaet' ? [...Array(30).keys()].filter((v) => v * o.n === o.fad) : o.k === 'rest' ? [o.fad % o.n] : o.k === 'ialt' ? [sum(l)] : o.k === 'sokker' ? [(4 * o.n - sum(l)) / (o.form === 'par' ? 2 : 1)] : o.k === 'dobbelt' ? [o.form === 'halv' ? o.fad / 2 : 2 * l[0]] : null;
    if (svar) return svar.length === 1 && svar[0] === o.ret && Number.isInteger(o.ret) && o.ret > 0 && o.ret <= 20 && new Set(o.valg).size === o.valg.length && o.valg.length > 2 && o.valg.every((v) => v > 0 && v <= 20) && o.valg.includes(o.ret) && !l.some((v) => v > 10) && o.fad <= 20 ? '' : 'svar';
    if (o.k === 'en') return o.fad === o.n * o.q && o.q > 0 && o.fad <= 16 ? '' : 'går ikke op'; if (sum(l) !== o.n * o.q || l.some((v) => v < 0 || v > 5)) return 'går ikke op'; if (o.k === 'fair') return o.ret === +l.every((v) => v === l[0]) ? '' : 'retfærdigt?';
    // flyt: bredde først, færrest flytninger
    let lag = [l], set = new Set([l.join()]), d = 0; while (!lag.some((q) => q.every((v) => v === o.q))) { d++; const ny = []; for (const q of lag) for (let a = 0; a < o.n; a++) for (let b = 0; b < o.n; b++) if (a !== b && q[a]) { const r = [...q]; r[a]--; r[b]++; if (!set.has(r.join())) { set.add(r.join()); ny.push(r); } } lag = ny; } return d === o.maks ? '' : 'flytninger ' + d;
  }, 500);
  await koer('killing', '/src/games/killing.ts', (o, lv) => {
    const { k, n, a, b, ret } = o; if (ret < 1 || ret > 10 || a < 0) return 'svar'; if (k === 'taelt') return n === ret ? '' : 'tælt'; if (k === 'gemt') return a + ret === n && a > 0 && b === ret ? '' : 'gemt'; if (k === 'kommer') return a + b === ret && a > 0 && b > 0 ? '' : 'plus'; if (k === 'gaar') return n - b === ret && b > 0 ? '' : 'minus';
    if (k === 'lav') return a + b === n && b && a <= 10 && n <= 10 && (!o.led.length || (sum(o.led) === n && o.led.every((v) => v > 0))) ? '' : 'kurv'; if (k === 'mangler') return a + ret === n * o.hver && a > 0 && n <= 10 && (lv < 7) === (o.hver === 1) ? '' : 'garn';
    return a + b + ret === n && n <= 20 && (o.kurve[0] ? o.kurve[0] === b : b === ret) && b <= 5 ? '' : 'kurve';
  });
  Storage.prototype.setItem = S; return ud;
}, only);
let galt = 0; for (const [n, o] of Object.entries(r)) { galt += o.fejl.length; console.log(o.fejl.length ? '✗' : '✓', n, JSON.stringify(o.typer), '\n  forskellige opgaver:', JSON.stringify(o.forskellige)); for (const f of o.fejl) console.log('   ', f); }
await browser.close(); process.exit(galt ? 1 : 0);
