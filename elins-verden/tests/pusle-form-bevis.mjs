// Beviser formpuslespillets opgaver: hver figur går op, alle gyldige måder godtages, og der er altid en vej ud af en blindgyde.
// URL=… node tests/pusle-form-bevis.mjs [antal pr. type og niveau] (kræver en udviklingsserver på URL)
import { open, browser } from './lib.mjs';
const s = await open('?test&hub'), N = +(process.argv[2] ?? 120); let galt = 0;
const figurer = await s.A(async () => {
  const M = await import('/src/games/pusle-form-geo.ts'), ud = [];
  for (const id of M.FIGURER) {
    const f = M.FIGUR[id], felter = M.daekAlt(f.dele), fejl = [], lager = M.tael(f.dele), o = { type: 'tom', w: f.w, h: f.h, maal: f.dele, fast: [], hoejst: 0, facit: f.dele };
    if (f.dele.flatMap(M.daek).length !== felter.size) fejl.push('klodser overlapper'); if (!f.dele.every(M.iNet)) fejl.push('uden for nettet');
    const x = f.net === 'k' ? f.w - f.x0 : (f.w - f.x0) / 2, y = f.net === 'k' ? f.h : f.h * 0.866; if (x > 5 || y > 5) fejl.push('for stor: ' + x + ' x ' + y);
    const maader = M.alle(felter, lager, 99, 200), navn = (l) => M.skriv([...l].sort((a, b) => a.y - b.y || a.x - b.x)); if (!maader.length) fejl.push('kan ikke løses'); if (!maader.every((l) => M.fyldt(o, l))) fejl.push('en gyldig dækning blev afvist');
    // Ens klodser byttet om er samme svar, og en klods for lidt eller et sted forkert er det ikke
    if (!M.fyldt(o, [...f.dele].reverse()) || M.fyldt(o, f.dele.slice(1))) fejl.push('fyldt() tager fejl');
    const andre = new Set(); for (let i = 0; i < 12; i++) { const d = M.del(felter, f.net, 1, 14); if (d) { andre.add(navn(d)); if (!M.fyldt(o, d)) fejl.push('andre klodser blev afvist'); } }
    if (f.ens) { const m = M.daekAlt(f.dele.map((l) => M.spejl(l, f.x0 + f.w))); if (m.size !== felter.size || [...m].some((n) => !felter.has(n))) fejl.push('er ikke ens på begge sider'); }
    ud.push({ id, fejl, maader: new Set(maader.map(navn)).size, andre: andre.size });
  } return ud;
});
console.log(`${figurer.length} figurer. Måder at lægge figurens egne klodser på (højst 200) / tilfældige andre sæt klodser, der også blev godtaget:`); console.log(' ', figurer.map((f) => `${f.id} ${f.maader}/${f.andre}`).join(', '));
for (const f of figurer) for (const e of f.fejl) { galt++; console.log('✗', f.id, e); }
const typer = await s.A(async () => (await import('/src/games/pusle-form-geo.ts')).TYPER);
for (const [type, [a, b]] of Object.entries(typer)) for (let lv = a; lv <= b; lv++) {
  const r = await s.A(async ([type, lv, N]) => {
    const M = await import('/src/games/pusle-form-geo.ts'), fejl = [], set = new Set(), figs = new Set(), tab = { fald: 0, blind: 0, langsomst: 0, lav: 0, flest: 0, faerrest: 99 }, t0 = performance.now(); let spil = 0;
    for (let i = 0; i < N && performance.now() - t0 < 9000; i++) {
      const q0 = performance.now(), o = M.lav(type, lv); tab.lav = Math.max(tab.lav, performance.now() - q0); const F = M.mangler(o), fej = (m) => fejl.push(m + ' ' + JSON.stringify(o)); if (o.type !== type) { tab.fald++; continue; } spil++; set.add(JSON.stringify([o.fig, M.skriv(o.fast), o.lager.map((l) => l.k).sort()])); figs.add(o.fig);
      tab.flest = Math.max(tab.flest, o.lager.length); tab.faerrest = Math.min(tab.faerrest, o.lager.length); if (o.lager.length > 10) fej('for mange klodser'); if (!M.fyldt(o, o.facit)) fej('facit passer ikke'); const har = M.tael(o.lager); if (Object.entries(M.tael(o.facit)).some(([k, n]) => (har[k] ?? 0) < n)) fej('klodserne mangler'); if (!M.loesning(F, har, { hoejst: o.hoejst || undefined })) fej('ingen løsning');
      if (type === 'ekstra' && o.lager.length <= o.facit.length) fej('ingen til overs'); if (type === 'faerre' && (o.model.length <= o.hoejst || M.daekAlt(o.model).size !== F.size)) fej('model'); if (type === 'andre' && M.daekAlt(o.model).size !== F.size) fej('model');
      if (type === 'to') { const l = M.alle(F, har); if (!l.length || l.some((q) => q.length !== 2)) fej('ikke netop to klodser'); } if (type === 'hul' && M.alle(F, har).some((l) => l.length < 1)) fej('hul');
      // Et barn, der lægger klodser på må og få, til intet kan ligge. Derefter følges hjælpen, og figuren skal blive fyldt
      const lagt = [], rest = [...o.lager]; for (let k = 0; k < 14 && rest.length && !M.fyldt(o, lagt, F); k++) { const j = Math.floor(Math.random() * rest.length), v = Array.from({ length: M.trin(rest[j].k) }, (_, r) => M.maaLigge(o, rest[j].k, r, lagt, F)).flat(); if (v.length) { lagt.push(v[Math.floor(Math.random() * v.length)]); rest.splice(j, 1); } }
      if (M.fyldt(o, lagt, F)) continue; const q = performance.now(), p = M.plan(o, lagt, rest, F); tab.langsomst = Math.max(tab.langsomst, performance.now() - q); if (p.vaek.length) tab.blind++;
      const nu = [...lagt.filter((_, i) => !p.vaek.includes(i)), ...p.resten], brugt = M.tael(nu); if (!M.fyldt(o, nu, F) || Object.entries(brugt).some(([k, n]) => (har[k] ?? 0) < n)) fej('hjælpen fører ikke til målet');
      const P2 = M.plan(o, lagt.filter((_, i) => !p.vaek.includes(i)), [...rest, ...p.vaek.map((i) => lagt[i])], F); if (P2.vaek.length) fej('hjælpen skifter mening');
    }
    for (const k of ['langsomst', 'lav']) tab[k] = Math.round(tab[k]); return { fejl: fejl.slice(0, 3), n: fejl.length, spil, forskellige: set.size, figurer: figs.size, ...tab };
  }, [type, lv, N]);
  galt += r.n; console.log(r.n ? '✗' : '✓', type, lv, JSON.stringify({ ...r, fejl: undefined })); for (const f of r.fejl) console.log('   ', f.slice(0, 700));
}
await browser.close(); console.log(galt ? galt + ' fejl' : 'Alt går op.'); process.exit(galt ? 1 : 0);
