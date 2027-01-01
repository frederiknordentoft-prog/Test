// Beviser for byttepuslespillet: aldrig løst fra starten, altid løseligt med netop det antal skridt, spillet regner med, og aldrig to brikker,
// der ser ens ud, hvor den ene plads bliver dømt forkert (måles på billedpunkterne i de rigtige motiver).
// URL=http://localhost:4326/ node tests/pusle-byt-bevis.mjs [antal pr. type og niveau]
import { open, browser } from './lib.mjs';
const s = await open('?test&hub'), N = +(process.argv[2] ?? 150);
const r = await s.A(async (N) => {
  const [B, K, M] = await Promise.all(['games/pusle-byt', 'art/pusle-byt', 'art/motiv'].map((f) => import(`/src/${f}.ts`))), fejl = {}, tal = {}, soem = {}, afvist = {}, skridt = {}, F = (k, v) => { (fejl[k] ??= []).length < 3 && fejl[k].push(JSON.stringify(v).slice(0, 260)); };
  const ren = (s) => ({ type: s.type, n: s.n, m: s.m, hold: s.hold, plads: s.plads, rot: s.rot, fast: s.fast.map((f) => +f).join(''), ens: s.ens });
  const er = (a) => [...a].sort((x, y) => x - y).every((v, i) => v === i);
  // Brættet tegnet i felter: hvad står der på hver plads, sammenlignet med det færdige billede?
  const afstand = (s, f) => s.plads.map((id, p) => (s.type === 'skub' && id === s.plads.length - 1 ? (p === id ? 0 : 99) : K.forskel(f[p], f[id], s.rot[id])));
  const ids = M.MOTIVER.map((m) => m.id), egne = ['pony:0']; __elin.store.ponies.push({ body: '#ffffff', mane: '#ff8fba' }); for (const e of egne) if (await M.klar(e)) ids.push(e);
  const cache = new Map(), maal = (id, g) => { const k = id + JSON.stringify(g.u) + g.n + g.m; let f = cache.get(k); if (!f) cache.set(k, (f = K.felter((q, t) => M.tegnMotiv(q, id, t), g.u, g.n, g.m))); return f; };
  const pick = (l) => l[Math.floor(Math.random() * l.length)]; let brikker = 0;
  for (const [type, [fra, til]] of Object.entries(B.TYPER)) { if (type === 'frit') continue; for (let lv = fra; lv <= til; lv++) for (let i = 0; i < N; i++) for (const g of B.gitre(type, lv)) {
    let f = null, fast, ens; const C = g.n * g.m * g.hold, hvem = [];
    if (type === 'tosse') fast = Array(C).fill(false);
    else if (type === 'historie') { const H = g.u.h / g.m; while (hvem.length < g.m) { const h = pick(K.HISTORIER); if (!hvem.includes(h)) hvem.push(h); } const k = hvem.join() + H + lv; f = cache.get(k); if (!f) cache.set(k, (f = K.felter((q, t) => hvem.forEach((h, r) => { q.save(); q.translate(0, r * H); K.historie(q, h, H, t, lv < 5); q.restore(); }), g.u, g.n, g.m))); fast = Array(C).fill(false); if (g.m > 1) fast[0] = fast[g.n] = true; for (let a = 0; a < C; a++) for (let b = 0; b < a; b++) if (K.forskel(f[a], f[b] ) < 20) F('historie: to strimler ligner hinanden', [hvem, a, b, K.forskel(f[a], f[b])]); }
    else { while (hvem.length < g.hold) { const h = pick(ids); if (!hvem.includes(h)) hvem.push(h); } f = hvem.flatMap((h) => maal(h, g)); const k = hvem.join('+') + type + g.n + g.m;
      if (type === 'skub') { const q = (k + 'kl'), e = cache.has(q) ? cache.get(q) : B.klasser(f); cache.set(q, e); if (!e) { (afvist[type] ??= new Set()).add(hvem + ' ' + g.n + '×' + g.m); continue; } ens = e; fast = Array(C).fill(false); }
      else { const q = k + 'fa'; fast = cache.get(q); if (!fast) cache.set(q, (fast = B.maalFast(type, f))); fast = [...fast]; if (type === 'bunke') for (let b = 0; b < 2; b++) if (!fast.slice(b * C / 2, (b + 1) * C / 2).some(Boolean)) fast[b * C / 2 + Math.floor(Math.random() * C / 2)] = true; if (fast.filter((v) => !v).length < Math.max(3, C * (type === 'vendt' ? 0.4 : 0.6))) { (afvist[type] ??= new Set()).add(hvem + ' ' + g.n + '×' + g.m); continue; } } }
    const s = B.bland(type, lv, g, fast, ens); tal[type] = (tal[type] ?? 0) + 1; brikker += C; soem[type] = (soem[type] ?? 0) + s.fast.filter(Boolean).length / C;
    if (!er(s.plads)) F(type + ': brikkerne er ikke en ombytning', ren(s)); if (s.plads.some((id, p) => s.fast[id] && id !== p)) F(type + ': en fastsømmet brik er flyttet', ren(s)); if (s.rot.some((v, id) => v && s.fast[id])) F(type + ': en fastsømmet brik er drejet', ren(s));
    const r0 = B.rest(s); if (r0 < 1 || B.loest(s)) F(`${type} ${lv}: løst fra starten`, ren(s)); if (type === 'skub' && r0 === 255) F('skub uløselig', ren(s)); (skridt[type + ' ' + lv] ??= []).push(r0);
    // Den skal også SE uløst ud
    if (f) { const d = afstand(s, f), g0 = K.ENS; if (!d.some((v) => v >= g0)) F(type + ': ser løst ud fra starten', ren(s)); if (type !== 'skub') s.plads.forEach((id, p) => { if ((id !== p || s.rot[id]) && d[p] < g0) F(`${type}: en brik ser rigtig ud, men er det ikke`, [hvem, p, id, s.rot[id], d[p], ren(s)]); }); }
    // Løs den med spillets egne træk: hvert skridt skal hjælpe, og til sidst skal billedet se rigtigt ud
    const t = { ...s, plads: [...s.plads], rot: [...s.rot] }; let k = 0;
    while (B.rest(t) > 0 && k++ < 80) {
      const d = t.plads.findIndex((id) => t.rot[id]), foer = B.rest(t);
      if (type === 'skub') { const p = B.bedsteSkub(t), h = t.plads.indexOf(C - 1); if (p < 0) { F('skub: intet næste skridt', ren(t)); break; } t.plads[h] = t.plads[p]; t.plads[p] = C - 1; }
      else if (d >= 0) t.rot[t.plads[d]] = type === 'vendt' ? 0 : (t.rot[t.plads[d]] + 1) % 4;
      else { let bedst = null, nr = 0; const S = type === 'tosse' ? B.soejler(t).hvor : null; t.plads.forEach((id, p) => { const h = S ? p - (p % t.n) + S[id % t.n] : id; if (h === p) return; const q = B.gruppe(t, p).length; if (q > nr) { const ny = B.flyt(t, p, h); if (ny) { nr = q; bedst = ny; } } }); if (!bedst) { F(type + ': intet næste træk', ren(t)); break; } if (!er(bedst)) F(type + ': et flyt taber en brik', ren(t)); t.plads = bedst; }
      if (B.rest(t) >= foer) { F(type + ': skridtet hjalp ikke', [foer, B.rest(t), ren(t)]); break; }
    }
    if (B.rest(t)) F(type + ': blev ikke løst', ren(t)); if (k > r0) F(type + ': der var en kortere vej end den korteste', [k, r0]);
    if (f) { const d = afstand(t, f); if (d.some((v) => v >= (type === 'skub' ? K.ENS * 2 : 1))) F(type + ': løst, men ser forkert ud', [hvem, d, ren(t)]); } else if (type === 'tosse' && t.plads.some((id, p) => id % t.n !== t.plads[p % t.n] % t.n)) F('tosse: en figur er stadig blandet', ren(t));
    // Vilkårlige træk må aldrig tabe en brik, rykke et søm eller skjule en løsning: er alt på plads at se til, er det også løst
    const u = { ...s, plads: [...s.plads], rot: [...s.rot] }; if (!['vendt', 'drej', 'skub'].includes(type)) for (let j = 0; j < 12; j++) { const a = Math.floor(Math.random() * C), b = Math.floor(Math.random() * C), ny = B.flyt(u, a, b); if (!ny) continue; if (!er(ny)) { F(type + ': et vilkårligt træk taber en brik', [a, b, ren(u)]); break; } if (!B.gruppe(u, a).some((p) => u.plads[p] === ny[b])) F(type + ': brikken kom ikke derhen, hvor hun slap den', [a, b, ren(u)]); u.plads = ny; if (u.plads.some((id, p) => u.fast[id] && id !== p)) { F(type + ': et søm blev flyttet', ren(u)); break; } if (type === 'tosse' && u.plads.some((id, p) => Math.floor(id / u.n) !== Math.floor(p / u.n))) F('tosse: et ben blev til et hoved', ren(u)); if (f && !u.rot.some(Boolean) && afstand(u, f).every((v) => v < K.ENS) && !B.loest(u)) F(type + ': ser løst ud, men er det ikke', ren(u)); }
  } }
  // Tossefigurerne: hvor mange par er for ens til at stå sammen?
  const par = []; K.TOSSER.forEach((a, i) => K.TOSSER.slice(i + 1).forEach((b) => { if (!B.tydelige([a, b])) par.push(a + '/' + b); })); if (par.length > K.TOSSER.length * 3) F('for mange ens figurer', par.length);
  for (const [a, b] of [[1, 2], [5, 5], [11, 12]]) if (B.skridtFejl(a, b) !== 0) F('fejl tælles for strengt', [a, b]); if (B.skridtFejl(60, 4) !== 3) F('niveauet kan ikke falde', 0);
  const t0 = performance.now(); B.skubbeTabel(3, 3, [0, 0, 2, 3, 4, 5, 6, 7, 8]); const ms = performance.now() - t0;
  return { tal, fejl, brikker, motiver: ids.length, par: par.length + ' af ' + (K.TOSSER.length * (K.TOSSER.length - 1)) / 2 + ': ' + par.slice(0, 12).join(' '), ms: Math.round(ms), soem: Object.fromEntries(Object.entries(soem).map(([k, v]) => [k, Math.round((100 * v) / tal[k]) + ' %'])), afvist: Object.fromEntries(Object.entries(afvist).map(([k, v]) => [k, [...v].slice(0, 14)])), skridt: Object.entries(skridt).map(([k, l]) => `${k}: ${Math.min(...l)}–${Math.max(...l)} (${(l.reduce((a, b) => a + b, 0) / l.length).toFixed(1)})`).join(', ') };
}, N);
console.log(r.tal, `${r.brikker} brikker, ${r.motiver} motiver`); console.log('sømmet fast:', r.soem); console.log('motiver, der ikke bruges til en type:', r.afvist); console.log('færrest skridt:', r.skridt); console.log('figurpar, der holdes adskilt:', r.par, `| tabel til 3×3: ${r.ms} ms`);
const e = Object.entries(r.fejl); for (const [k, l] of e) console.log('FEJL', k, l); console.log(e.length ? `${e.length} slags fejl` : 'Alt holder'); await browser.close(); process.exit(e.length ? 1 : 0);
