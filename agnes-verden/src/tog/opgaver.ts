import type { G, Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { bell, sfx, type Line } from '../engine/audio';
import { ease, pick, sample, shuffle } from '../engine/util';
import { PAL, box, circle, clay, eyes, fill, line, oval, path, sprite } from '../art/kit';
import { icon } from '../art/icons';
import { tree } from '../art/places';
import type { DyrId } from '../art/dyr';
import { dyret } from '../liv';
import { nyt } from '../store';
import type { Tog } from '../games/tog';
import { DREJER, ENS, FORMER, FORM_FARVE, LIGNER, klods, moenstret, omrids, type Form, type Moenster } from './former';
import { brik, laeg, vendt, type Brik, type Plads } from './brikker';
import { VOGN, VOGNFARVER, bjerg, aabning, boble, gaestevogn, kassevogn, stangskilt, still } from './tegn';
import { LAND, type LandId } from './land';
import { Stamme } from './stamme';
import { byg } from './byg';
import { skinnespil } from './skinner';

export type Opgave = 'hul' | 'farve' | 'moenster' | 'byg' | 'pas' | 'tunnel' | 'skinner' | 'kort';
const FEM = [PAL.red, PAL.yellow, PAL.green, PAL.blue, PAL.purple], hel = (a: number) => Math.floor(Math.random() * a);
const vognfarve = (() => { let i = 0; return () => VOGNFARVER[i++ % VOGNFARVER.length]; })();
/** Klods i et hul i en vogn, i vognens egne mål. */
const iHul = (g: G, b: Brik, r: number, glad: boolean) => { g.save(); g.translate(0, -122); g.rotate((b.drej * Math.PI) / 4); still0(g, `${b.form}${b.farve}${b.m}${r}${glad}`, r, (q) => klods(q, b.form, r, b.farve, { m: b.m, glad })); g.restore(); };
const still0 = (g: G, key: string, r: number, f: (q: G) => void) => sprite(g, 'tog.ih' + key, r * 2.7, r * 2.7, f);

/** En tom plads oven på en vogn. */
const tom = (g: G, y: number, naer: boolean) => { fill(g, circle(0, y, naer ? 50 : 46), `rgba(255,250,240,${naer ? 0.75 : 0.4})`); g.setLineDash([13, 10]); g.strokeStyle = '#8d86a8'; g.lineWidth = 5; g.stroke(circle(0, y, naer ? 50 : 46)); g.setLineDash([]); };
/** Former, der ligner hinanden, så hun skal kigge godt efter. */
function vaelgFormer(lv: number, n: number): Form[] {
  if (lv < 3) return sample(['cirkel', 'firkant', 'trekant', 'stjerne', 'hjerte', 'maane'] as Form[], n);
  const g = pick(LIGNER), l = sample(g, Math.min(n, lv >= 4 ? 3 : 2)); return shuffle([...l, ...sample(FORMER.filter((f) => !l.includes(f)), n - l.length)]);
}

// ---- 1. Form i hul, senere drejet ----
async function former(s: Tog) {
  const lv = s.level, n = [2, 3, 4, 4, 4, 5, 5, 5][lv - 1], drejes = lv >= 5, fine = lv >= 7;
  let keys = vaelgFormer(lv, n); if (drejes) { const d = sample(DREJER.filter((f) => ENS[f] === 8), 2), e = sample(DREJER.filter((f) => !d.includes(f)), 1); keys = shuffle([...new Set([...d, ...e, ...keys])].slice(0, n)); }
  const huller = keys.map((k) => (fine && DREJER.includes(k) ? 1 + hel(7) : 0)), fuld: (Brik | null)[] = keys.map(() => null), F = keys.map(vognfarve), pladser: Plads[] = [];
  const t = (s.tog = new Stamme(s, s.T, keys.map(() => VOGN), (g, j, a) => { kassevogn(g, F[j], a, { form: keys[j], naer: pladser[j]?.near, drej: huller[j] }); if (fuld[j]) iHul(g, fuld[j]!, 54, t.glad); }));
  await t.ind();
  keys.forEach((k, j) => pladser.push({ x: t.px(j), y: s.T - 122 * t.skala, r: 104, fuld: false, skala: t.skala * 0.96, node: t.vogne[j], ok: (b) => (b.form !== k ? 'tog.nej' : vendt(b, huller[j])), fyld: (b) => { fuld[j] = b; } }));
  const snyd = lv >= 6 ? 2 : lv >= 4 ? 1 : 0, ekstra = sample(FORMER.filter((f) => !keys.includes(f)), snyd), trin = fine ? 1 : 2;
  const brikker = shuffle([...keys, ...ekstra]).map((k) => { const j = keys.indexOf(k), maaDreje = drejes && DREJER.includes(k); let d = maaDreje ? (fine ? hel(8) : hel(4) * 2) : 0; if (maaDreje && j >= 0 && ENS[k] === 8 && d === huller[j]) d += trin * 2; return brik(k, FORM_FARVE[k], { drej: d }); });
  void s.ask(drejes ? 'tog.drej' : 'tog.hul'); await laeg(s, brikker, pladser, { trin: drejes ? trin : 0, navne: !drejes });
  gem(s, t, F[0], fuld[0]!); if (n > 3) gem(s, t, F[1], fuld[1]!); await t.bolge(); await s.afgang(t, 'tog.go1');
}
/** Gemmer en fyldt vogn til køreturen. */
function gem(s: Tog, _t: Stamme, farve: string, b: Brik) { s.last.push({ b: VOGN, tegn: (g, a, _s, glad) => { kassevogn(g, farve, a, { form: b.form, drej: b.drej }); iHul(g, b, 54, glad); } }); }

// ---- 2. Farve og form på én gang; fra trin 6 lukkes lemmene, så hun skal huske ----
async function farveform(s: Tog) {
  const lv = s.level, n = [2, 2, 3, 4, 4, 3, 4, 4][lv - 1], husk = lv >= 6, former = sample(pick(LIGNER), 2), farver = sample(FEM, lv < 6 ? 2 : 3);
  const alle = shuffle(former.flatMap((f) => farver.map((c) => ({ f, c })))), M = alle.slice(0, n); if (new Set(M.map((m) => m.f)).size < 2) M[n - 1] = { f: former.find((f) => f !== M[0].f)!, c: M[0].c };
  const fuld: (Brik | null)[] = M.map(() => null), lem = M.map(() => ({ v: 0 })), pladser: Plads[] = []; let lukket = false; const kig = (j: number) => { sfx.tap(); if (!lukket || fuld[j]) { t.vogne[j].poke(5); return; } sfx.slide(); void s.tween(lem[j], { v: 0 }, 0.25).then(() => s.wait(1.1)).then(() => { if (!fuld[j]) return s.tween(lem[j], { v: 1 }, 0.25); }); };
  const t = (s.tog = new Stamme(s, s.T, M.map(() => VOGN), (g, j, a) => {
    kassevogn(g, '#f3e6d2', a, { form: M[j].f, ring: M[j].c, naer: pladser[j]?.near }); if (fuld[j]) iHul(g, fuld[j]!, 54, t.glad);
    if (lem[j].v > 0.01) { g.save(); const p = box(-92, -190, 184, 132, 18); g.clip(p); g.translate(0, (lem[j].v - 1) * 140); still(g, 'lem', 200, 150, (q) => { q.translate(0, -58); clay(q, box(-94, -134, 188, 136, 10), '#8fa9c9', -134, 2, 4); for (let i = 0; i < 6; i++) line(q, 'rgba(60,80,120,.25)', 4, (c) => { c.moveTo(-90, -118 + i * 21); c.lineTo(90, -118 + i * 21); }); q.save(); q.translate(0, -66); clay(q, oval(0, 0, 34, 25), '#fffaf0', -25, 25, 3); eyes(q, 0, 0, 1, 13, {}); q.restore(); }, 0); g.restore(); }
  }, kig));
  await t.ind();
  M.forEach((m, j) => pladser.push({ x: t.px(j), y: s.T - 122 * t.skala, r: 104, fuld: false, skala: t.skala * 0.96, node: t.vogne[j], ok: (b) => (b.form === m.f ? (b.farve === m.c ? true : 'tog.farve.farve') : b.farve === m.c ? 'tog.farve.form' : 'tog.nej'), fyld: (b) => { fuld[j] = b; lem[j].v = 0; } }));
  if (husk) { await s.ask('tog.husk'); await s.wait(1.6); for (const l of lem) { sfx.slide(false); await s.tween(l, { v: 1 }, 0.35, ease.bounce); } lukket = true; void s.ask('tog.husk.kig'); } else void s.ask('tog.farve');
  const rest = alle.filter((a) => !M.includes(a)), snyd = rest.slice(0, lv < 3 ? 0 : lv < 5 ? 1 : 2);
  await laeg(s, shuffle([...M, ...snyd]).map((m) => brik(m.f, m.c)), pladser); gem(s, t, '#f3e6d2', fuld[0]!); if (n > 3) gem(s, t, '#f3e6d2', fuld[1]!); await t.bolge(); await s.afgang(t, 'tog.go2');
}

// ---- 3. Mønster: vognene spiller det som en lille melodi ----
type Tegn = { f: Form; c: string };
const MOENSTRE: Record<number, string[]> = { 1: ['ab'], 2: ['ab'], 3: ['ab', 'abc'], 4: ['abc', 'aab', 'abb'], 5: ['aab', 'abb', 'aabb', 'abc'], 6: ['aabb', 'abac', 'abcb', 'aabc'], 7: ['x23', 'abac', 'abbc'], 8: ['x23', 'voks', 'abcb'] };
async function moenster(s: Tog) {
  const lv = s.level, slags = nyt('tog.moenster', MOENSTRE[lv]), N = lv < 4 ? 6 : 7, f = sample(FORMER.filter((q) => q !== 'oval' && q !== 'rektangel'), 3), c = sample(FEM, 3);
  // x23: formen skifter for hver anden og farven for hver tredje. voks: en a, to a'er, tre a'er med b imellem.
  const nr = (i: number): [number, number] => { if (slags === 'x23') return [i % 2, i % 3]; if (slags === 'voks') { const k = [0, 1, 0, 0, 1, 0, 0][i]; return [k, k]; } const k = slags.charCodeAt(i % slags.length) - 97; return [k, k]; };
  const raekke: Tegn[] = Array.from({ length: N }, (_, i) => { const [a, b] = nr(i); return { f: f[a], c: c[b] }; }), navne = [...new Set(raekke.map((r) => r.f + r.c))], tone = (r: Tegn) => [0, 4, 7, 9, 12, 14][navne.indexOf(r.f + r.c) % 6];
  // Fra trin 6 er der også huller inde i rækken. Hver plads i mønstret skal stå synligt mindst ét sted, ellers er det gætteri
  const p = slags.length, midt = (k: number) => { for (let i = 0; i < 200; i++) { const h = [...sample(Array.from({ length: N - 2 }, (_, q) => q + 1), k - 1), N - 1].sort((a, b) => a - b); if (h[0] < N - k && h.every((q) => raekke.some((_, j) => j % p === q % p && !h.includes(j)))) return h; } return [N - 2, N - 1]; };
  const huller = lv < 3 ? [N - 1] : lv < 6 || slags === 'x23' || slags === 'voks' ? [N - 2, N - 1] : midt(lv === 6 ? 2 : 3);
  const fuld = raekke.map((r, i) => (huller.includes(i) ? null : brik(r.f, r.c))), pladser: Plads[] = [], F = VOGNFARVER[hel(6)];
  const spil = (j: number) => { const b = fuld[j]; if (!b) { sfx.tap(); return; } t.vogne[j].poke(7); bell(523.25 * 2 ** (tone(raekke[j]) / 12), 0.4); };
  const t = (s.tog = new Stamme(s, s.T, raekke.map(() => 142), (g, j, a) => {
    still(g, 'mv' + F, 210, 220, (q) => { clay(q, box(-71, -180, 142, 134, 26), F, -180, -46, 7); fill(q, circle(0, -114, 56), '#fffaf0'); clay(q, box(-77, -58, 154, 22, 9), '#5a4a63', -58, -36, 3); line(q, '#5a4a63', 10, (c) => { c.moveTo(71, -46); c.lineTo(92, -46); }); }); hjul(g, a);
    g.save(); g.translate(0, -114); const b = fuld[j]; if (b) still0(g, `m${b.form}${b.farve}${t.glad}`, 45, (q) => klods(q, b.form, 45, b.farve, { glad: t.glad })); else { fill(g, circle(0, 0, pladser.find((p) => p.node === t.vogne[j])?.near ? 52 : 47), '#5a4a63'); g.strokeStyle = '#ffe49a'; g.lineWidth = 6; g.setLineDash([13, 12]); g.lineDashOffset = -s.t * 22; g.beginPath(); g.arc(0, 0, 45, 0, 7); g.stroke(); g.setLineDash([]); } g.restore();
  }, spil));
  await t.ind();
  huller.forEach((j) => pladser.push({ x: t.px(j), y: s.T - 114 * t.skala, r: 88, fuld: false, skala: t.skala * 0.8, node: t.vogne[j], ok: (b) => (b.form === raekke[j].f && b.farve === raekke[j].c ? true : 'tog.moenster.nej'), fyld: (b) => { fuld[j] = b; bell(523.25 * 2 ** (tone(raekke[j]) / 12), 0.4, 0.1); } }));
  // Vognene spiller det, man allerede kan se, så mønsteret både kan ses og høres
  void s.ask(huller[0] < N - 2 ? 'tog.moenster.midt' : 'tog.moenster'); void (async () => { await s.wait(0.6); for (let j = 0; j < N; j++) if (fuld[j]) { spil(j); await s.wait(0.24); } else await s.wait(0.24); })();
  const rigtige = huller.map((j) => raekke[j]), id = (r: Tegn) => r.f + r.c, andre: Tegn[] = shuffle([...f.flatMap((x) => c.map((y) => ({ f: x, c: y })))]).sort((a, b) => +navne.includes(id(b)) - +navne.includes(id(a))).filter((r) => !rigtige.some((q) => id(q) === id(r)));
  const snyd = andre.slice(0, lv < 3 ? 1 : lv < 5 ? 2 : 3); await laeg(s, shuffle([...rigtige, ...snyd]).map((r) => brik(r.f, r.c)), pladser);
  t.glad = true; await t.bolge(spil); void s.cheer(); const v = fuld[0]!; s.last.push({ b: VOGN, tegn: (g, a, _s, glad) => { kassevogn(g, F, a, { form: v.form }); iHul(g, v, 54, glad); } }); await s.wait(0.5); await s.afgang(t);
}
const hjul = (g: G, a: number) => { for (const x of [-38, 38]) { g.save(); g.translate(x, -25); g.rotate(a); still(g, 'lhjul', 60, 60, (q) => { q.translate(0, -10); clay(q, circle(0, 0, 25), '#5a4a63', -25, 25, 0); fill(q, circle(0, 0, 16), '#ffcb3a'); for (let i = 0; i < 4; i++) { q.rotate(Math.PI / 2); fill(q, box(-2.5, 0, 5, 15, 2), '#e09a1c'); } fill(q, circle(0, 0, 5.5), '#fff6e6'); }); g.restore(); } };

// ---- 4. Tre egenskaber på et skilt; på de sidste trin med "ikke" ----
interface Kort { f?: Form; c?: string; m?: Moenster; ikke?: 'f' | 'c' | 'm' }
const passer = (k: Kort, b: { f: Form; c: string; m: Moenster }) => (['f', 'c', 'm'] as const).every((e) => k[e] === undefined || (b[e] === k[e]) !== (k.ikke === e));
const klat = path((p) => { p.moveTo(-22, -6); p.bezierCurveTo(-26, -26, -4, -30, 4, -22); p.bezierCurveTo(16, -32, 32, -16, 24, -2); p.bezierCurveTo(34, 14, 14, 30, 2, 22); p.bezierCurveTo(-12, 32, -32, 16, -22, -6); });
async function kort(s: Tog) {
  const lv = s.level, n = lv < 6 ? 3 : lv < 8 ? 3 : 4, M: Moenster[] = ['glat', 'stribet', 'prikket']; let K: Kort[] = [], B: { f: Form; c: string; m: Moenster }[] = [];
  for (let proev = 0; proev < 400; proev++) { // indtil hver vogn har præcis én klods, der passer, og hver klods højst passer ét sted
    const f = sample(['cirkel', 'firkant', 'trekant', 'stjerne', 'hjerte', 'blomst'] as Form[], 3), c = sample(FEM, 3), r = () => ({ f: pick(f), c: pick(c), m: pick(M) }), m = Array.from({ length: n }, r); const id = (b: { f: Form; c: string; m: Moenster }) => b.f + b.c + b.m;
    K = m.map((b, i) => { const ikke = lv >= 7 && i < n - 1 ? pick(['c', 'm', 'f'] as const) : undefined, k: Kort = { ...b, ikke }; if (ikke === 'c') k.c = pick(c.filter((x) => x !== b.c)); if (ikke === 'm') k.m = pick(M.filter((x) => x !== b.m)); if (ikke === 'f') k.f = pick(f.filter((x) => x !== b.f)); return k; });
    // Snydeklodserne afviger i én ting ad gangen, så alle tre skal med
    const snyd = shuffle(m.flatMap((b) => [{ ...b, c: pick(c.filter((x) => x !== b.c)) }, { ...b, m: pick(M.filter((x) => x !== b.m)) }, { ...b, f: pick(f.filter((x) => x !== b.f)) }])); B = [...m]; for (const x of snyd) if (B.length < n + (lv < 6 ? 2 : 3) && !B.some((y) => id(y) === id(x)) && !K.some((k) => passer(k, x))) B.push(x);
    if (new Set(m.map(id)).size === n && K.every((k, i) => B.every((b, j) => passer(k, b) === (i === j))) && B.length >= n + 2) break;
  }
  const inde: (Brik | null)[] = K.map(() => null), pladser: Plads[] = [], F = K.map(vognfarve);
  const t = (s.tog = new Stamme(s, s.T, K.map(() => 236), (g, j, a) => {
    gaestevogn(g, F[j], a, (q) => { const b = inde[j]; if (b) { q.save(); q.translate(0, -172); still0(q, `k${b.form}${b.farve}${b.m}${t.glad}`, 52, (r) => klods(r, b.form, 52, b.farve, { m: b.m, glad: t.glad })); q.restore(); } else tom(q, -172, !!pladser[j]?.near); }, { b: 236 });
    skilt(g, K[j], j);
  }));
  const skilt = (g: G, k: Kort, j: number) => still(g, `kort${j}${k.f}${k.c}${k.m}${k.ikke}`, 240, 170, (q) => {
    q.translate(0, -84); clay(q, box(-108, -36, 216, 72, 18), '#fffaf0', -36, 36, 3); const slot = (x: number, e: 'f' | 'c' | 'm', d: () => void) => { q.save(); q.translate(x, 0); d(); if (k.ikke === e) { line(q, '#fffaf0', 15, (c) => { c.moveTo(-27, 27); c.lineTo(27, -27); }); line(q, '#5a4a63', 8, (c) => { c.moveTo(-27, 27); c.lineTo(27, -27); }); } q.restore(); };
    slot(-70, 'c', () => clay(q, klat, k.c!, -28, 28, 4)); slot(0, 'f', () => omrids(q, k.f!, 27, '#5a4a63', 6)); slot(70, 'm', () => { const p = box(-27, -27, 54, 54, 12); fill(q, p, '#c9c2d6'); moenstret(q, p, k.m!, '#a89fc0', 42); q.strokeStyle = '#a89fc0'; q.lineWidth = 3; q.stroke(p); });
  });
  await t.ind(); K.forEach((k, j) => pladser.push({ x: t.px(j), y: s.T - 172 * t.skala, r: 116, fuld: false, skala: t.skala * 0.92, node: t.vogne[j], ok: (b) => (passer(k, { f: b.form, c: b.farve, m: b.m }) ? true : 'tog.kort.nej'), fyld: (b) => { inde[j] = b; } }));
  void s.ask(...(lv >= 7 ? ['tog.kort', 'tog.kort.ikke'] as Line[] : ['tog.kort'] as Line[])); await laeg(s, shuffle(B).map((b) => brik(b.f, b.c, { m: b.m })), pladser); const v = inde[0]!; gem(s, t, F[0], v); await t.bolge(); await s.afgang(t, 'tog.go1');
}

// ---- 5. Passagerer: hvem skal af hvor? ----
export const GAESTER: DyrId[] = ['kanin', 'killing', 'hund', 'raev', 'pindsvin', 'egern', 'froe', 'pingvin', 'isbjoern', 'sneugle', 'robot', 'drage', 'guli', 'rumvaesen', 'superkat', 'gris'];
/** Stedets billede på billetten og skiltet, ca. 80 × 80. */
export function stedbillede(g: G, id: LandId) {
  if (id === 'skov') { tree(g, -16, 34, 0.55, '#4f9f74', true); tree(g, 18, 36, 0.5, '#5cb865'); } else if (id === 'by') { g.scale(0.72, 0.72); icon(g, 'hus'); } else if (id === 'nat') { g.scale(0.68, 0.68); icon(g, 'maane'); } else if (id === 'mark') { g.scale(0.7, 0.7); icon(g, 'ko'); } else if (id === 'vand') { g.scale(0.7, 0.7); icon(g, 'fisk'); } else if (id === 'rum') { g.scale(0.7, 0.7); icon(g, 'stjerne'); }
  else if (id === 'strand') { line(g, '#a9714b', 6, (q) => { q.moveTo(4, -28); q.lineTo(-6, 36); }); const p = path((q) => { q.moveTo(-36, -2); q.bezierCurveTo(-30, -46, 36, -48, 40, 4); q.quadraticCurveTo(27, -8, 14, 0); q.quadraticCurveTo(2, -10, -11, -3); q.quadraticCurveTo(-24, -10, -36, -2); }); clay(g, p, PAL.red, -38, 4, 3); g.save(); g.clip(p); fill(g, path((q) => { q.moveTo(4, -40); q.quadraticCurveTo(-16, -20, -12, 6); q.lineTo(14, 6); q.quadraticCurveTo(14, -20, 4, -40); }), '#fffaf0'); g.restore(); fill(g, oval(0, 37, 36, 6), '#f0cf8c'); }
  else { for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); line(g, '#6fb4ea', 7, (q) => { q.moveTo(0, 0); q.lineTo(0, -34); q.moveTo(-10, -30); q.lineTo(0, -20); q.lineTo(10, -30); }); } }
}
const billet = (g: G, id: LandId, s = 1) => { g.save(); g.scale(s, s); still(g, 'billet' + id, 150, 170, (q) => { q.translate(0, -4); boble(q, 116, 116); q.save(); q.translate(0, -58); stedbillede(q, id); q.restore(); }, 44); g.restore(); };
async function passagerer(s: Tog) {
  const lv = s.level, n = [2, 3, 3, 4, 4, 4, 5, 5][lv - 1], st = lv >= 7 ? 3 : Math.min(3, n), husk = lv >= 4, steder = sample((['skov', 'by', 'strand', 'sne', 'nat', 'mark'] as LandId[]).filter((k) => k !== s.land), st), hvem = sample(GAESTER, n);
  const til = shuffle([...steder, ...Array.from({ length: n - st }, () => pick(steder))]), inde: boolean[] = hvem.map(() => false), af: boolean[] = hvem.map(() => false), vis = hvem.map(() => 0), F = hvem.map(vognfarve); let spoerg: LandId | null = null, tjek: (() => void) | null = null;
  const t = (s.tog = new Stamme(s, s.T, hvem.map(() => VOGN), (g, j, a) => { gaestevogn(g, F[j], a, (q) => { if (!inde[j] || af[j]) return; q.translate(0, -88); q.scale(0.86, 0.86); dyret(q, 'tog.p' + hvem[j], hvem[j], { t: s.t + j, sit: true, happy: t.glad || t.vogne[j].squash > 0.05, open: 0 }, 0.6); }); if (inde[j] && !af[j] && (!husk || vis[j] > 0)) { g.save(); g.translate(0, -242); g.globalAlpha *= husk ? Math.min(1, vis[j] * 4) : 1; billet(g, til[j], 0.86); g.restore(); } }, (j) => tryk(j)));
  s.tog.lok.enabled = true; const P = s.pladser(n, s.T + 96), dyr: Node[] = hvem.map((k, j) => { const d = s.add((g) => { g.save(); g.translate(0, -132); billet(g, til[j], 0.92); g.restore(); g.scale(0.66, 0.66); dyret(g, 'tog.p' + k, k, { t: s.t + j, walk: d.hitW ? 0 : 1 }, 0.6); }, { x: s.w + 120 + j * 90, y: s.h - 46 - (j % 2) * 16, z: 30 + (j % 2 ? 0 : 1), tag: 'gaest' }); return d; });
  void s.ask('tog.pas'); await Promise.all([t.ind(), ...dyr.map((d, j) => s.tween(d, { x: P[j].x }, 1.8, ease.out, j * 0.1))]);
  function tryk(j: number) { // et tryk på en gæst i toget. Kan komme, allerede mens toget kører ind
    if (af[j] || !inde[j]) { sfx.tap(); return; } t.vogne[j].poke(5); if (!spoerg) { sfx.giggle(); return; }
    if (til[j] === spoerg) { af[j] = true; const d = s.add((g) => { g.scale(0.72, 0.72); dyret(g, 'tog.p' + hvem[j], hvem[j], { t: s.t + j, happy: true, open: 0.5 }, 0.6); }, { x: t.px(j), y: s.T - 60, z: 31 }); s.right(t.px(j), s.T - 150); fx.hearts(t.px(j), s.T - 190, 4); void s.tween(d, { y: s.h - 70, x: t.px(j) + 40 }, 0.6, ease.bounce).then(() => s.wait(1)).then(() => s.tween(d, { x: s.w + 200 }, 1.5, ease.in)).then(() => { d.dead = true; }); tjek?.(); }
    else { vis[j] = 1; const o = { v: 1 }; vis[j] = 1; void s.tween(o, { v: 0 }, 2.4).then(() => { vis[j] = 0; }); s.wrong('tog.pas.nej'); }
  }
  // Ombord: hun hjælper dem ind én for én og når at se hver billet
  await new Promise<void>((ok) => {
    dyr.forEach((d, j) => { d.hitW = 124; d.hitH = 200; d.hitY = -100; d.onDown = async () => { d.enabled = false; d.onDown = undefined; sfx.boing(); await s.tween(d, { x: t.px(j), y: s.T - 90, scale: 1.1 }, 0.5, ease.out); d.dead = true; inde[j] = true; vis[j] = 0; t.vogne[j].poke(8); sfx.snap(); if (inde.every(Boolean)) ok(); }; });
    const f = () => { const j = inde.findIndex((_, i) => dyr[i].enabled && !dyr[i].dead); return j < 0 ? null : { x: dyr[j].x, y: dyr[j].y - 100 }; }; s.hint = () => { const p = f(); return p && { from: p }; }; s.robot = () => { const p = f(); return p && { tap: p }; };
  });
  s.hint = null; s.robot = () => null; await s.wait(0.5); t.dyt();
  for (const [i, sted] of steder.entries()) {
    const skilt = s.add((g) => stangskilt(g, sted, PAL.blue, (q) => stedbillede(q, sted), 96), { x: s.w + 700, y: s.T + 128, z: 29, scale: 1.05 }); await s.wait(0.3); void s.tween(skilt, { x: 268 }, 2.4, ease.inOut); await s.videre(sted); sfx.ding(); sfx.ding();
    spoerg = sted; const rest = () => hvem.map((_, j) => j).filter((j) => !af[j] && til[j] === sted), mid = (j: number) => ({ x: t.px(j), y: s.T - 130 * t.skala }); void s.ask(`tog.st.${sted}` as Line);
    await new Promise<void>((ok) => {
      tjek = () => { if (!rest().length) ok(); else void s.ask('tog.pas.flere'); };
      s.hint = () => { const j = rest()[0]; return j === undefined ? null : { from: mid(j) }; };
      s.robot = () => { const j = rest()[0]; if (j === undefined) return null; const f = hvem.findIndex((_, q) => !af[q] && til[q] !== sted); return { tap: mid(j), ...(f >= 0 && { wrong: { tap: mid(f) } }) }; };
    });
    spoerg = null; tjek = null; s.hint = null; s.robot = () => null; await s.cheer(); void s.tween(skilt, { y: s.h + 260 }, 0.4, ease.in).then(() => { skilt.dead = true; }); if (i < steder.length - 1) { t.dyt(); await s.wait(0.3); }
  }
  const k = hvem[0]; s.last.push({ b: VOGN, tegn: (g, a, tid, glad) => gaestevogn(g, F[0], a, (q) => { q.translate(0, -88); q.scale(0.86, 0.86); dyret(q, 'tog.p' + k, k, { t: tid, sit: true, happy: glad, open: glad ? 0.6 : 0 }, 0.6); }) }); await s.afgang(t);
}

// ---- 6. Tunnelen: hvad er faldet af? ----
async function tunnel(s: Tog) {
  const lv = s.level, n = [3, 3, 3, 4, 4, 5, 5, 5][lv - 1], vaek = lv >= 7 ? 2 : 1, c = shuffle([...FEM, PAL.orange, PAL.pink]), ens = lv >= 6 ? pick(LIGNER) : sample(FORMER, n), T0 = Array.from({ length: n }, (_, i) => brik(ens[i % ens.length], c[i % c.length])), inde: (Brik | null)[] = [...T0], F = T0.map(vognfarve), pladser: Plads[] = [];
  const t = (s.tog = new Stamme(s, s.T, T0.map(() => VOGN), (g, j, a) => gaestevogn(g, F[j], a, (q) => { const b = inde[j]; q.save(); q.translate(0, -170); if (b) still0(q, `t${b.form}${b.farve}${t.glad}`, 60, (r) => klods(r, b.form, 60, b.farve, { glad: t.glad })); else { const p = pladser.find((x) => x.node === t.vogne[j]); if (p) tom(q, 0, !!p.near); } q.restore(); }), (j) => { sfx.giggle(); t.vogne[j].poke(9); }));
  await t.ind(); await s.ask('tog.tunnel'); await s.wait(lv < 5 ? 1.2 : 0.6);
  // To bjerge: ind til højre, ud til venstre
  const c1 = LAND[s.land].bjerg, B = [-1, 1].map((d) => s.add((g) => { bjerg(g, 520, s.T - 110, c1, 't' + c1); g.save(); g.translate(d * -150, 0); aabning(g, 262, d); g.restore(); }, { x: d < 0 ? -340 : s.w + 340, y: s.T + 12, z: 14 }));
  await Promise.all(B.map((b, i) => s.tween(b, { x: i ? s.w - 40 : 40 }, 0.7, ease.out))); t.dyt(); await s.tween(t, { x: s.w * 1.1 }, 2, ease.in); const hvem = sample(T0.map((_, j) => j), vaek); for (const j of hvem) inde[j] = null; sfx.hoot(); await s.wait(0.5); t.x = -s.w * 1.1; sfx.slide(false); sfx.pop(); await s.tween(t, { x: 0 }, 2, ease.out);
  void Promise.all(B.map((b, i) => s.tween(b, { x: i ? s.w + 340 : -340 }, 0.6, ease.in).then(() => { b.dead = true; }))); t.dyt();
  hvem.forEach((j) => pladser.push({ x: t.px(j), y: s.T - 170 * t.skala, r: 112, fuld: false, skala: t.skala, node: t.vogne[j], ok: (b) => (b.form === T0[j].form && b.farve === T0[j].farve ? true : inde.some((q) => q?.form === b.form && q.farve === b.farve) ? 'tog.tunnel.nej' : vaek > 1 && hvem.some((q) => T0[q].form === b.form && T0[q].farve === b.farve) ? 'tog.tunnel.byt' : 'tog.tunnel.nej2'), fyld: (b) => { inde[j] = b; } }));
  // Svarene: den, der mangler, én, der stadig er der, og nogle, der ligner
  const M = hvem.map((j) => T0[j]), der = sample(T0.filter((b) => !M.includes(b)), 1), nye = M.flatMap((b) => [brik(b.form, pick(c.filter((q) => q !== b.farve && !T0.some((x) => x.form === b.form && x.farve === q)))), brik(pick(FORMER.filter((f) => !T0.some((x) => x.form === f))), b.farve)]).slice(0, lv < 5 ? 2 : 3);
  void s.ask(vaek > 1 ? 'tog.tunnel.to' : 'tog.tunnel.en'); await laeg(s, shuffle([...M, ...der, ...nye]).map((b) => brik(b.form, b.farve)), pladser); await t.bolge(); const v = T0[0]; s.last.push({ b: VOGN, tegn: (g, a, _t, glad) => gaestevogn(g, F[0], a, (q) => { q.save(); q.translate(0, -170); still0(q, `t${v.form}${v.farve}${glad}`, 60, (r) => klods(r, v.form, 60, v.farve, { glad })); q.restore(); }) }); await s.afgang(t, 'tog.go2');
}

export const OPGAVER: Record<Opgave, { fra: number; f: (s: Tog) => Promise<void> }> = { hul: { fra: 1, f: former }, farve: { fra: 1, f: farveform }, moenster: { fra: 2, f: moenster }, byg: { fra: 1, f: byg }, pas: { fra: 3, f: passagerer }, tunnel: { fra: 2, f: tunnel }, skinner: { fra: 3, f: skinnespil }, kort: { fra: 5, f: kort } };
