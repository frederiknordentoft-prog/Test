/** Elins egne billeder som puslespil: ponyer fra salonen, tegninger fra papiret og rum, hun har indrettet. */
import type { G } from '../engine/scene';
import type { WordId } from '../words';
import { ENVS, drawings, store, type Env } from '../store';
import { clamp, lerp, seeded } from '../engine/util';
import { ENV_GROUND } from './envs';
import { FIGS, type FigId } from './figures';
import { SADDLE, pony } from './pony';
import { drawMade } from './made';
import { butterfly, flower, sun } from './things';
import { PYNT, dieCut, thing, type Pynt } from '../play/pynt';
import { dropSprites, shadow } from './kit';
import { bloom, land, puff, snowPine, toadstool, tufts, wash } from './envs';
import { FARVER, MH, MW, PAL, TAU, at, ballon, box, clay, drys, fig, fill, glimt, hjerte, hop, ik, kulisse, lag, light, line, oval, path, straaler, vinddrage } from './motiv-hjaelp';

const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

// ---- Papirets tegninger: hentes fra lageret, når de skal bruges, og slippes igen ----
/** c mangler: tegningen findes ikke mere. holdt: et puslespil er i gang med den. */
interface Papir { c: HTMLCanvasElement | null; w: number; h: number; brugt: number; holdt: number }
const papir = new Map<string, Papir>(), henter = new Map<string, Promise<boolean>>();
/** Så store bliver tegningerne på billedet, så mange må være fremme ad gangen, og så længe (ms) ligger en, ingen kigger på. */
const STOR = 400, PLADS = 10, LIGGER = 15000;
let ur = 0, nr = 0;
const slip = (k: string) => { const p = papir.get(k); if (p?.c) p.c.width = p.c.height = 0; papir.delete(k); };
function ryd() {
  const t = performance.now(); for (const [k, p] of [...papir]) if (!p.holdt && t - p.brugt > LIGGER) slip(k);
  const l = [...papir].filter(([, p]) => p.c); if (l.length > PLADS) for (const [k, p] of l.sort((a, b) => a[1].holdt - b[1].holdt || a[1].brugt - b[1].brugt).slice(0, l.length - PLADS)) if (t - p.brugt > 2000) slip(k);
  if (!papir.size) { clearInterval(ur); ur = 0; }
}
async function klip(k: string): Promise<boolean> {
  const d = await drawings.get(+k); ur ||= window.setInterval(ryd, 3000);
  const vaek = () => { papir.set(k, { c: null, w: 0, h: 0, brugt: performance.now(), holdt: 0 }); return false; };
  if (!d?.png) return vaek(); const im = new Image(), url = URL.createObjectURL(new Blob([d.png], { type: 'image/png' })); im.src = url;
  try { await im.decode(); } catch { return vaek(); } finally { URL.revokeObjectURL(url); }
  const z = Math.min((STOR * 1.16) / Math.max(1, d.w), STOR / Math.max(1, d.h)), w = d.w * z, h = d.h * z, q = 1.5, c = document.createElement('canvas'); c.width = Math.ceil((w + 44) * q); c.height = Math.ceil((h + 44) * q);
  const g = c.getContext('2d'); if (!g) return false; g.setTransform(q, 0, 0, q, c.width / 2, c.height / 2); dieCut(g, 9, (r) => r.drawImage(im, -w / 2, -h / 2, w, h));
  papir.set(k, { c, w: c.width / q, h: c.height / q, brugt: performance.now(), holdt: 0 }); return true;
}
function hent(k: string) { const p = papir.get(k); if (p) return Promise.resolve(!!p.c); let h = henter.get(k); if (!h) { h = klip(k).catch(() => false).finally(() => henter.delete(k)); henter.set(k, h); } return h; }
/** Tegningen, hvis den er fremme. undefined: den er på vej, null: den er væk. */
function ark(k: string) { const p = papir.get(k); if (!p) { void hent(k); return undefined; } p.brugt = performance.now(); return p.c ? p : null; }

// ---- Hvad findes? ----
const rum = (id: string) => store.rooms[id.slice(4) as Env];
const levende = (r: string) => /^(fig|pony|tegn):/.test(r);
const ting = (id: string) => (rum(id)?.items ?? []).filter((p) => !p.ref.startsWith('fig:') || p.ref.slice(4) in FIGS);
const tegnet = (id: string) => ting(id).filter((p) => p.ref.startsWith('tegn:')).map((p) => p.ref.slice(5));
/** Et rum er kun et billede værd, når der bor nogen. */
const beboet = (id: string) => (ENVS as readonly string[]).includes(id.slice(4)) && ting(id).some((p) => levende(p.ref)) && ting(id).length > 1;
export async function egneMotiver(): Promise<string[]> {
  const T = (await drawings.all()).filter((o) => o.v?.png).slice(0, 12).map((o) => 'tegn:' + o.key), P = store.ponies.map((_, i) => 'pony:' + i).reverse().slice(0, 12), R = ENVS.map((e) => 'rum:' + e).filter(beboet), ud: string[] = [];
  // På skift, så der er noget af hver slags øverst
  for (let i = 0; i < 12; i++) for (const l of [T, P, R]) if (l[i]) ud.push(l[i]); return ud;
}
/** Henter det, motivet skal bruge, og holder det fremme, mens der pusles. */
export async function klarEget(id: string): Promise<boolean> {
  const [k, v] = id.split(':'); if (k === 'pony') return !!store.ponies[+v]; if (k === 'rum') { if (!beboet(id)) return false; await Promise.all(tegnet(id).map(hent)); for (const t of tegnet(id)) hold(t); return true; }
  if (k !== 'tegn' || !(await hent(v))) return false; hold(v); return true;
}
function hold(k: string) { const p = papir.get(k); if (p) p.holdt = ++nr; }
/** Slipper det, der blev holdt fremme, og baggrundene. Kaldes det ikke, rydder lageret selv op lidt efter lidt. */
export function slipMotiv() { for (const p of papir.values()) p.holdt = 0; for (const [k, p] of [...papir]) if (performance.now() - p.brugt > 500) slip(k); dropSprites('motiv'); }
/** Kan motivet tegnes lige nu? 'vent' betyder, at tegningen er på vej; 'vaek', at der er brug for et andet billede. */
export function eget(id: string): 'klar' | 'vent' | 'vaek' {
  const [k, v] = id.split(':'); if (k === 'pony') return store.ponies[+v] ? 'klar' : 'vaek';
  if (k === 'tegn') { const a = ark(v); return a ? 'klar' : a === null ? 'vaek' : 'vent'; }
  if (k === 'rum') return !beboet(id) ? 'vaek' : tegnet(id).some((t) => ark(t) === undefined) ? 'vent' : 'klar'; return 'vaek';
}

// ---- Baggrunde med noget nyt i hvert hjørne ----
type Bag = { bag: (g: G) => void; liv: (g: G, t: number) => void };
const BAG: Bag[] = [
  { bag: (g) => { // Regnbueengen
    wash(g, MW, 0, MH, '#7fcdf6', '#d6f0fb', '#fff0d8'); FARVER.slice(0, 6).forEach((c, i) => line(g, c, 26, (q) => q.arc(360, 420, 372 - i * 25, Math.PI, 0))); puff(g, 52, 408, 0.9); puff(g, 660, 408, 0.9); land(g, MW, MH, 424, 10, 2, 0.6, '#a8e090', '#63b964'); tufts(g, MW, 440, 535, '#67b75f', 30, 4);
    for (const [x, k, c, s] of [[34, 0, PAL.pink, 1.6], [82, 1, PAL.purple, 1.3], [126, 2, PAL.yellow, 1.1], [600, 2, PAL.yellow, 1.1]] as const) at(g, x, 534, s, () => flower(g, k, c)); toadstool(g, 664, 528, 1.55, '#ff6258'); toadstool(g, 708, 538, 1, '#ffb347');
  }, liv: (g, t) => { at(g, 70, 70, 0.78, () => sun(g, t, true)); ballon(g, 648, 84, 1.05, PAL.purple, t); at(g, 84 + Math.sin(t) * 12, 250 + Math.cos(t * 1.3) * 12, 1.5, () => butterfly(g, t * 0.5, PAL.orange), 0.2); at(g, 640 + Math.sin(t * 0.8) * 12, 276 + Math.cos(t * 1.2) * 12, 1.4, () => butterfly(g, t * 0.5 + 1, PAL.pink), -0.2); } },
  { bag: (g) => { // Stjernefesten
    wash(g, MW, 0, MH, '#5a4bb0', '#8f6fd0', '#e79ad0'); straaler(g, 360, 270, 18, 'rgba(255,255,255,.09)'); for (let i = 0; i < 60; i++) fill(g, path((p) => p.arc((i * 137.5) % 720, (i * 89.3) % 540, 1.4 + (i % 4), 0, TAU)), i % 3 ? 'rgba(255,255,255,.7)' : '#ffe9a0');
    for (const x of [70, 640]) shadow(g, x, 528, 90); ik(g, 'gave', 84, 472, 1.1, -0.06); ik(g, 'kugle', 636, 470, 1.02); for (const [x, y, s] of [[168, 510, 0.5], [548, 512, 0.5]]) ik(g, 'stjerne', x, y, s, 0.2); clay(g, oval(360, 560, 420, 40), '#ffb3d6', 520, 600, 0); ik(g, 'maane', 76, 78, 1);
  }, liv: (g, t) => { ballon(g, 604, 92, 0.95, PAL.red, t); ballon(g, 666, 122, 0.95, PAL.yellow, t + 1); drys(g, t, 18, 30, (q, i) => (i % 2 ? fill(q, box(-7, -4, 14, 8, 2), FARVER[i % 7]) : hjerte(q, 0, 0, 8, FARVER[i % 7]))); for (let i = 0; i < 9; i++) glimt(g, [40, 660, 120, 620, 46, 684, 200, 520, 360][i], [210, 260, 320, 380, 400, 190, 40, 30, 24][i], 12 + (i % 3) * 5, t * 1.8 + i * 1.9, '#fff3b0'); } },
  { bag: (g) => { // Stranden
    wash(g, MW, 0, 300, '#63c4f4', '#d2f1fb'); puff(g, 520, 60, 0.6); wash(g, MW, 290, 430, '#39b4df', '#8fe0ec'); for (let i = 0; i < 14; i++) { const x = (i * 173) % 730, y = 306 + i * 7; line(g, 'rgba(255,255,255,.6)', 4, (q) => { q.moveTo(x - 20, y); q.quadraticCurveTo(x, y - 7, x + 20, y); }); } land(g, MW, MH, 414, 12, 2, 2.4, '#fbe0a6', '#efc27e');
    ik(g, 'spande', 84, 478, 1.05); at(g, 640, 532, 1.05, () => PYNT.bold.draw(g, { t: 0.4, on: false, zoom: 1, nat: false, wob: 0 })); bloom(g, 196, 520, 18, '#ff9a6a', '#ffd166'); ik(g, 'snegl', 560, 500, 0.5); at(g, 640, 300, 1, () => { clay(g, path((p) => { p.moveTo(-54, -14); p.lineTo(54, -14); p.quadraticCurveTo(44, 20, 26, 20); p.lineTo(-28, 20); p.quadraticCurveTo(-46, 18, -54, -14); }), PAL.red, -14, 20, 4); line(g, '#a9714b', 6, (q) => { q.moveTo(0, -14); q.lineTo(0, -104); }); fill(g, path((p) => { p.moveTo(7, -102); p.lineTo(7, -24); p.lineTo(54, -24); p.closePath(); }), '#fffaf0'); fill(g, path((p) => { p.moveTo(-7, -90); p.lineTo(-7, -24); p.lineTo(-42, -24); p.closePath(); }), PAL.yellow); });
  }, liv: (g, t) => { at(g, 660, 70, 0.72, () => sun(g, t, true)); vinddrage(g, 84, 78, 1, t); ik(g, 'delfin', 70, 300 - Math.abs(Math.sin(t * 1.2)) * 14, 0.72); } },
  { bag: (g) => { // Skovlysningen
    kulisse(g, 'skov', 360, 40, 0.84, false, 1080, 820); tufts(g, MW, 460, 538, '#5cb85c', 20, 3); for (const [x, k, c] of [[30, 0, PAL.pink], [688, 1, PAL.purple], [640, 2, PAL.yellow]] as const) at(g, x, 536, 1.5, () => flower(g, k, c));
  }, liv: (g, t) => { ik(g, 'fugl', 80 + Math.sin(t) * 8, 90 + Math.sin(t * 2) * 5, 0.86, 0, true); ik(g, 'ugle', 640, 86 + Math.sin(t * 1.6) * 3, 0.8); fig(g, 'pindsvin', 96, 526, 0.9, t, 0, { look: { x: 0.8, y: -0.3 } }); fig(g, 'froe', 606, 524 + hop(t, 1, 12), 0.66, t, 2, { look: { x: -0.8, y: -0.3 } }); at(g, 60 + Math.sin(t) * 12, 260 + Math.cos(t * 1.3) * 12, 1.4, () => butterfly(g, t * 0.5, PAL.blue)); } },
];
const grund = (g: G, n: number, t: number) => { const b = BAG[n % BAG.length]; lag(g, 'E' + (n % BAG.length), b.bag); b.liv(g, t); };

// ---- Motiverne ----
function tegning(g: G, k: string, t: number) {
  grund(g, hash('t' + k), t); const a = ark(k); at(g, 360, 272 + Math.sin(t * 1.4) * 4, 1, () => {
    // På vej fra lageret: en stjerne venter på pladsen
    if (!a?.c) { ik(g, 'stjerne', 0, 0, 2 + Math.sin(t * 3) * 0.08, Math.sin(t * 2) * 0.12); return; } g.drawImage(a.c, -a.w / 2, -a.h / 2, a.w, a.h);
  }, Math.sin(t * 1.1) * 0.025);
}
function minPony(g: G, n: number, t: number) {
  const s = store.ponies[n]; grund(g, n * 3 + 1, t); shadow(g, 352, 512, 210, 0.2); at(g, 352, 510 + (s.wings ? Math.sin(t * 2) * 5 : 0), 1.86, () => pony(g, { t, seed: 1, happy: Math.sin(t * 0.9) < 0, look: { x: 0.3, y: 0 } }, s));
  for (let i = 0; i < 3; i++) { const k = (t * 0.22 + i / 3 + 0.2) % 1; g.save(); g.globalAlpha *= Math.sin(k * Math.PI); hjerte(g, [250, 556, 590][i] + Math.sin(k * 6 + i) * 10, 190 - k * 120, 12 + i * 3, light(s.mane, 0.15)); g.restore(); }
}
/** Skærmens mål, som Legelandet bruger dem, for pladserne er gemt i dem. */
function skaerm() { const a = Math.max(innerWidth, innerHeight), b = Math.min(innerWidth, innerHeight), s = Math.min(a / 1080, b / 800); return { w: Math.min(a / s, 1330), h: Math.min(b / s, 860) }; }
function rummet(g: G, id: string, t: number) {
  const e = id.slice(4) as Env, r = rum(id)!, { w, h } = skaerm(), gy = h * ENV_GROUND[e], nat = r.time === 'nat', depth = (y: number) => lerp(0.6, 0.9, clamp((y - gy) / (h - gy)));
  const l = ting(id).map((p) => ({ p, x: clamp(p.x, 0, w * 2), y: clamp(p.y, 20, h) })); let ch = Math.min(h, 620), cw = (ch * 4) / 3;
  // Udsnittet, hvor der bor flest: venner tæller mere end ting
  let bx = 0, by = h - ch, bs = -1, flok = l; for (const o of l) { const x = clamp(o.x - cw / 2, 0, w * 2 - cw), ind = l.filter((q) => q.x > x + 50 && q.x < x + cw - 50), s = ind.reduce((n, q) => n + (levende(q.p.ref) ? 3 : 1), 0); if (s > bs) { bs = s; flok = ind.length ? ind : [o]; } }
  // … og så tæt på, at de fylder billedet
  { const X = flok.map((q) => q.x), top = Math.min(...flok.map((q) => q.y - (levende(q.p.ref) ? 250 : 170) * depth(q.y) * q.p.s)), bund = Math.min(h, Math.max(...flok.map((q) => q.y)) + 46), a = Math.min(...X) - 120, b = Math.max(...X) + 120; ch = clamp(Math.max(bund - top, (b - a) * 0.75, (bund - gy) / 0.64), 340, ch); cw = (ch * 4) / 3; bx = clamp((a + b) / 2 - cw / 2, 0, w * 2 - cw); by = clamp(Math.min(bund - ch, gy - ch * 0.34), 0, h - ch); }
  const k = MW / cw; lag(g, `R${e}${nat}${r.weather}${Math.round(bx)},${Math.round(by)}`, (q) => { q.save(); q.scale(k, k); q.translate(-bx, -by); kulisse(q, e, 0, 0, 1, nat, w, h, r.weather, bx, bx + cw); q.restore(); if (e === 'is' || r.weather === 'sne') { for (const [x, s] of [[14, 1.5], [704, 1.7]]) snowPine(q, x, 548, s); } else for (const [x, f, c, s] of [[26, 0, PAL.pink, 1.7], [72, 1, PAL.purple, 1.35], [694, 2, PAL.yellow, 1.7], [650, 0, PAL.red, 1.35]] as const) at(q, x, 542, s, () => flower(q, f, c)); });
  g.save(); g.scale(k, k); g.translate(-bx, -by);
  const pons = l.filter((o) => o.p.ref.startsWith('pony:') || FIGS[o.p.ref.slice(4) as FigId]?.kind === 'pony');
  for (const [i, o] of l.sort((a, b) => a.y - b.y).entries()) {
    const { p } = o; if (o.x < bx - 200 || o.x > bx + cw + 200) continue; const [kind, v] = [p.ref.slice(0, p.ref.indexOf(':')), p.ref.slice(p.ref.indexOf(':') + 1)], dur = levende(p.ref);
    // Sad hun på en pony, gør hun det også på billedet
    const pon = dur ? pons.find((q) => { const s = depth(q.y) * q.p.s; return q !== o && Math.abs(q.x + SADDLE[0] * s * (q.p.flip ? -1 : 1) - o.x) < 12 && Math.abs(q.y + SADDLE[1] * s - o.y) < 12; }) : undefined, s = pon ? depth(pon.y) * pon.p.s * 0.8 * p.s : depth(o.y) * p.s, fly = dur && !pon && o.y < gy - 4, L = { t: t + i * 1.3, seed: i, sit: !!pon, air: fly, happy: Math.sin(t * 0.9 + i * 2) > 0.5 };
    at(g, o.x, o.y + (fly ? Math.sin(t * 1.6 + i) * 6 : 0), s, () => {
      if (kind === 'fig') FIGS[v as FigId]?.draw(g, L); else if (kind === 'pony') { if (store.ponies[+v]) pony(g, L, store.ponies[+v]); } else if (kind === 'ord') { g.translate(0, -62); thing(g, v as WordId); } else if (kind === 'pynt') (PYNT as Record<string, Pynt>)[v]?.draw(g, { t, on: false, zoom: 1, nat, wob: 0 });
      else if (kind === 'tegn') { const a = ark(v); if (a?.c) { const z = 215 / Math.max(a.w - 44, a.h - 44); g.drawImage(a.c, (-a.w * z) / 2, (-a.h + 22) * z, a.w * z, a.h * z); } } else if (kind === 'lavet') { const m = store.made.find((q) => q.id === +v); if (m) drawMade(g, m, { t, nat, on: false }); }
    }, 0, p.flip && kind !== 'lavet');
  }
  if (r.weather === 'sne') { const s = seeded(4); for (let i = 0; i < 40; i++) { const x = s() * cw + bx, y = by + ((s() * ch + t * 40 * (0.6 + s())) % ch); fill(g, path((q) => q.arc(x, y, 2 + s() * 3, 0, TAU)), 'rgba(255,255,255,.9)'); } } g.restore();
}
/** Tegner et af hendes egne. Kalder kun, når eget(id) ikke er 'vaek'. */
export function tegnEget(g: G, id: string, t: number) { const [k, v] = id.split(':'); if (k === 'tegn') tegning(g, v, t); else if (k === 'pony') minPony(g, +v, t); else rummet(g, id, t); }
export { grund as egenGrund };
