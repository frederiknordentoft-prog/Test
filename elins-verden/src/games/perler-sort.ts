import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx } from '../engine/particles';
import { bell, say, sfx, tone, type Line } from '../engine/audio';
import { TAU, clamp, ease, pick, sample, seeded, shuffle } from '../engine/util';
import { PAL, box, circle, clay, fill, gloss, line, live, oval, path, shadow, sprite } from '../art/kit';
import { crystal, glow, lin, wash } from '../art/envs';
import { sprite2 } from '../art/places';
import { ANTAL, KISTER, kisteBag, kisteFor, kode, passer, skilt, sten, traek, type Kiste, type Regel, type Sten, type Traek } from '../art/perler';
import { DrypTur } from './dryptur';
import { brings, nod, quiet } from './rim';
import { nyt, opgave } from '../store';

// ---- Opgaverne ----
const T: Traek[] = ['c', 's', 'z', 'm'], v4 = (a: Traek) => shuffle(Array.from({ length: ANTAL[a] }, (_, i) => i)), ens = (a: Sten, b: Sten) => kode(a) === kode(b);
export const TYPER = { to: [1, 3], ens: [1, 6], tre: [2, 5], skema: [3, 8], gaet: [4, 8], begge: [5, 8], ringe: [7, 8] } as const;
export type Type = keyof typeof TYPER;
/** Et sted, stenene kan lægges. */
interface Zone { regel?: Regel; ok: (s: Sten) => boolean }
export interface Opgave {
  type: Type; sten: Sten[]; zoner: Zone[];
  /** ens: stenen, der ikke hører til, og hvorfor. */ ulige?: { i: number; a: Traek; hvorfor: Traek[] };
  /** skema: rækkernes og søjlernes træk, alle felter (null = tomt) og skilte langs kanten. */ skema?: { felter: (Sten | null)[]; n: number; m: number; raek?: Regel[]; soej?: Regel[] };
  /** gaet: den hemmelige regel og skiltene at vælge imellem. */ hemmelig?: Regel; skilte?: Regel[];
  /** ringe: stenene, der ligger der i forvejen (zone, sten). */ ligger?: [number, Sten][]; skjult?: boolean; udenfor?: boolean;
}
/** Tilfældig sten, hvor kun de nævnte træk skifter; resten er faste. */
const stenMed = (fast: Sten, skift: Traek[], krav: Partial<Sten> = {}): Sten => { const s = { ...fast }; for (const a of skift) s[a] = Math.floor(Math.random() * ANTAL[a]); return { ...s, ...krav }; };
/** n forskellige sten, der opfylder kravet. */
function mange(n: number, lav: () => Sten, ok: (s: Sten) => boolean, taget: Sten[] = []) { const ud: Sten[] = []; for (let k = 0; k < 500 && ud.length < n; k++) { const s = lav(); if (ok(s) && ![...ud, ...taget].some((q) => ens(q, s))) ud.push(s); } return ud.length === n ? ud : null; }
/** Træk, hvor alle på nær én er ens: [den ene, trækket]. Et andet træk må heller ikke have en enlig svane, for så er der to gode svar. */
export function ulige(l: Sten[]): [number, Traek][] { return T.flatMap((a) => { const n = new Map<number, number[]>(); l.forEach((s, i) => n.set(s[a], [...(n.get(s[a]) ?? []), i])); return n.size < 2 ? [] : [...n.values()].filter((v) => v.length === 1).map((v): [number, Traek] => [v[0], a]); }); }
const omraade = (s: Sten, a: Regel, b: Regel) => (passer(s, a) ? (passer(s, b) ? 1 : 0) : passer(s, b) ? 2 : 3);
/** "Uden mønster" er svær at vise på et skilt, så den bruges kun, hvor den står over for et mønster. */
const tydelig = (r: Regel): boolean => !(r.a === 'm' && !r.v);
const ENKLE: Regel[] = T.flatMap((a) => Array.from({ length: ANTAL[a] }, (_, v) => ({ a, v })));

export function lav(type: Type, lv: number, foerst: Traek = pick(T)): Opgave {
  for (let k = 0; ; k++) {
    const fast: Sten = { c: pick([0, 1, 2, 3]), s: pick([0, 1, 2, 3]), z: 1, m: 0 }, a = k < 40 ? foerst : pick(T), andre = shuffle(T.filter((t) => t !== a));
    if (type === 'to') {
      const skift = lv < 2 ? andre.filter((t) => t === 'c' || t === 's').slice(0, 1) : andre.slice(0, 2), [x, y] = v4(a), R: Regel[] = lv > 2 ? [{ a, v: x }, { a, v: x, ikke: true }] : [{ a, v: x }, { a, v: y }];
      const l = R.map((r) => mange(3, () => stenMed(fast, [...skift, a]), (s) => passer(s, r))); if (!l[0] || !l[1]) continue; const alle = [...l[0], ...l[1]]; if (skift.some((t) => new Set(alle.map((s) => s[t])).size < 2)) continue; return { type, sten: shuffle(alle), zoner: R.map((regel) => ({ regel, ok: (s) => passer(s, regel) })) };
    }
    if (type === 'tre') {
      if (lv < 4 && ANTAL[a] < 3) { foerst = pick(['c', 's', 'm'] as const); continue; } if (lv > 3) { if (a === 'z') { foerst = pick(['c', 's', 'm'] as const); continue; } } const b = lv > 3 ? andre.find((t) => t !== 'z')! : andre[0], vv = (t: Traek) => v4(t).filter((v) => lv < 4 || t !== 'm' || v), [x, y, z] = vv(a), [p, q] = vv(b);
      const R: Regel[] = lv < 4 ? [x, y, z].map((v) => ({ a, v })) : [{ a, v: x, og: { a: b, v: p } }, { a, v: x, og: { a: b, v: q } }, { a, v: y, og: { a: b, v: p } }], skift = [...(lv < 4 ? andre.slice(0, lv) : andre), a, b];
      const l = R.map((r, i) => mange(i ? 2 : lv > 2 ? 3 : 2, () => stenMed(fast, skift), (s) => passer(s, r))); if (l.some((q) => !q)) continue; return { type, sten: shuffle(l.flat() as Sten[]), zoner: R.map((regel) => ({ regel, ok: (s) => passer(s, regel) })) };
    }
    if (type === 'ens') {
      const n = lv < 3 ? 4 : 5, skift = andre.slice(0, lv < 2 ? 0 : lv < 4 ? 1 : lv < 6 ? 2 : 3), [x, y] = v4(a), l = Array.from({ length: n - 1 }, () => stenMed(fast, skift, { [a]: x })), o = stenMed(fast, skift, { [a]: y }), alle = shuffle([...l, o]), i = alle.indexOf(o);
      const u = ulige(alle); if (u.length !== 1 || skift.some((t) => new Set(alle.map((s) => s[t])).size < 2)) continue; return { type, sten: alle, zoner: [], ulige: { i, a, hvorfor: lv < 4 ? [] : lv < 6 ? shuffle([a, ...andre.slice(0, 2)]) : shuffle(T) } };
    }
    if (type === 'skema') {
      const n = lv < 4 ? 2 : 3, m = lv < 4 ? pick([2, 3]) : 3, kan = shuffle((['c', 's', 'm'] as Traek[]).concat(lv < 4 ? ['z'] : [])), ra = kan[0], sa = kan[1], r = v4(ra).slice(0, n), s = v4(sa).slice(0, m), t3 = kan[2], w = v4(t3); if (r.length < n || s.length < m) continue;
      // På de to højeste trin skifter også det tredje træk, så hver slags er én gang i hver række og søjle
      const f = Array.from({ length: n * m }, (_, i): Sten => { const y = Math.floor(i / m), x = i % m; return { ...fast, z: 1, [ra]: r[y], [sa]: s[x], ...(lv > 6 ? { [t3]: w[(x + y) % 3] } : {}) }; }), tomme = sample(f.map((_, i) => i), lv === 5 || lv === 7 ? 1 : 2); if (tomme.length > 1 && lv > 4 && (Math.floor(tomme[0] / m) === Math.floor(tomme[1] / m) || tomme[0] % m === tomme[1] % m)) continue;
      const rigtige = tomme.map((i) => f[i]), loes: Sten[] = [], naer = shuffle(f.flatMap((q) => T.filter((q) => q !== 'z' || lv < 4).flatMap((t) => v4(t).map((v) => ({ ...q, [t]: v }))))); // snydere, der kun er forkerte på ét træk
      const kun = [ra, sa, ...(lv > 6 ? [t3] : [])]; naer.sort((p, q) => Math.min(...rigtige.map((g) => T.filter((t) => g[t] !== p[t]).length)) - Math.min(...rigtige.map((g) => T.filter((t) => g[t] !== q[t]).length))); for (const q of naer) if (loes.length < (lv < 5 ? 3 : 5) - (tomme.length - 1) + (lv > 6 ? 1 : 0) && ![...rigtige, ...loes].some((g) => ens(g, q)) && T.every((t) => kun.includes(t) || q[t] === f[0][t])) loes.push(q); if (loes.length < 2) continue;
      return { type, sten: shuffle([...rigtige, ...loes]), zoner: tomme.map((i) => ({ ok: (q) => ens(q, f[i]) })), skema: { felter: f.map((q, i) => (tomme.includes(i) ? null : q)), n, m, ...(lv < 5 && { raek: r.map((v) => ({ a: ra, v })), soej: s.map((v) => ({ a: sa, v })) }) } };
    }
    if (type === 'gaet') {
      const skift: Traek[] = lv < 5 ? ['c', 's', pick(['z', 'm'] as const)] : T, h: Regel = lv > 6 && Math.random() < 0.6 ? { a, v: v4(a)[0], og: { a: andre[0], v: v4(andre[0])[0] } } : { a, v: v4(a)[0], ...(lv > 5 && Math.random() < 0.4 && ANTAL[a] > 2 && { ikke: true }) }; if (!skift.includes(a) || !tydelig(h) || (h.og && (!tydelig(h.og) || h.a === 'z' || h.og.a === 'z'))) continue;
      const ja = mange(4, () => stenMed(fast, skift), (s) => passer(s, h)), nej = mange(4, () => stenMed(fast, skift), (s) => !passer(s, h)); if (!ja || !nej) continue; const alle = shuffle([...ja, ...nej]);
      const pulje = [...ENKLE.filter((r) => skift.includes(r.a) && tydelig(r)), ...(lv > 5 ? ENKLE.filter((r) => ANTAL[r.a] > 2 && tydelig(r)).map((r) => ({ ...r, ikke: true })) : []), ...(lv > 6 ? ENKLE.filter((r) => r.a !== 'z' && tydelig(r)).flatMap((r) => ENKLE.filter((q) => q.a !== 'z' && tydelig(q) && T.indexOf(q.a) > T.indexOf(r.a)).map((q) => ({ ...r, og: q }))) : [])];
      // Et forkert skilt skal passe på nogle af dem, skrinet kan lide, og mindst én sten skal kunne modbevise det
      const falske = shuffle(pulje).filter((r) => alle.some((s) => passer(s, r) !== passer(s, h)) && ja.filter((s) => passer(s, r)).length >= (lv > 6 ? 2 : 1)), ud: Regel[] = [h]; for (const r of falske) if (ud.length < (lv < 6 ? 3 : 4) && ud.every((q) => alle.some((s) => passer(s, q) !== passer(s, r)))) ud.push(r); if (ud.length < 3) continue; return { type, sten: alle, zoner: [], hemmelig: h, skilte: shuffle(ud) };
    }
    // To ringe, der overlapper. På "ringe" er skiltene væk, og man må regne dem ud af de sten, der allerede ligger der
    const b = andre[0], A: Regel = { a, v: v4(a)[0] }, B: Regel = { a: b, v: v4(b)[0] }, uden = lv > 6 && type === 'begge' || (type === 'ringe' && lv > 7), skift = [a, b, ...andre.slice(1, lv > 6 ? 3 : 2)], ligger: [number, Sten][] = [], alle: Sten[] = []; if (!tydelig(A) || !tydelig(B)) continue; const i4 = uden ? [0, 1, 2, 3] : [0, 1, 2]; let ok = true;
    if (type === 'ringe') for (const o of i4) { const l = mange(2, () => stenMed(fast, skift), (s) => omraade(s, A, B) === o, ligger.map(([, s]) => s)); if (!l) { ok = false; break; } ligger.push(...l.map((s): [number, Sten] => [o, s])); } if (!ok) continue;
    for (const o of i4) { const l = mange(type === 'ringe' ? 1 : o === 1 ? 2 : lv > 5 && o !== 3 ? 2 : o === 3 ? 1 : lv > 5 ? 2 : 1, () => stenMed(fast, skift), (s) => omraade(s, A, B) === o, [...alle, ...ligger.map(([, s]) => s)]); if (!l) { ok = false; break; } alle.push(...l); } if (!ok) continue;
    if (type === 'ringe' && !entydig(ligger, alle, i4)) continue;
    return { type, sten: shuffle(alle), zoner: i4.map((o) => ({ regel: o === 0 ? A : o === 2 ? B : undefined, ok: (s) => omraade(s, A, B) === o })), ligger, skjult: type === 'ringe', udenfor: uden };
  }
}
/** Ligger de nye sten samme sted, uanset hvilke to regler der passer på dem, der ligger der? */
export function entydig(ligger: [number, Sten][], nye: Sten[], omr: number[]) {
  let foer = ''; for (const A of ENKLE) for (const B of ENKLE) if (A.a !== B.a && ligger.every(([o, s]) => omraade(s, A, B) === o)) { const nu = nye.map((s) => omraade(s, A, B)).join(); if (nye.some((s) => !omr.includes(omraade(s, A, B)))) continue; if (foer && foer !== nu) return false; foer = nu; } return !!foer;
}

const navn = (r: Regel): Line[] => [...(r.ikke ? ['sort.ikke' as const] : []), `sort.${r.a}${r.v}` as Line, ...(r.og ? [`sort.${r.og.a}${r.og.v}` as Line] : [])];
interface Sted extends Target { nr: number; s: number; spots: Pt[]; laa: number; regel?: Regel; ok: (s: Sten) => boolean; kiste?: Kiste }
interface Loes { s: Sten; n: Node; sted: Sted | null }

/** Skattekammeret: ædelsten med farve, form, størrelse og mønster skal på plads efter en regel. */
export class Sort extends Game {
  id = 'perler' as const; maxLevel = 8; canTurn = true;
  private o!: Opgave; private loese: Loes[] = []; private steder: Sted[] = []; private mine: Node[] = []; private busy = true; private wake: (() => void) | null = null; private kaede: number[] = [];
  private lys: Sted | null = null; private tur: DrypTur | null = null; private farver: string[] = [];
  // Den hemmelige regel
  private svar: { s: Sten; ja: boolean; n: Node }[] = []; private valg: { r: Regel; n: Node; ude?: boolean }[] = []; private vaelg = false; private cx = 0;
  // Den, der ikke hører til
  private stande: Node[] = []; private hvorfor: { a: Traek; n: Node }[] = [];

  setup() { this.rounds = 5; this.cx = (208 + this.w) / 2; }
  drawBack(g: G) { sprite2(g, 'sort-bag', this.w, this.h, (q) => kammeret(q, this.w, this.h)); }

  // ---- Runden ----
  async round(i: number) {
    const lv = this.level; let type = opgave('perler.sort', TYPER as never, lv) as Type; if (this.turn) type = lv < 3 ? 'to' : lv < 5 ? 'tre' : 'skema';
    const o = (this.o = lav(type, lv, nyt('perler.sort.' + type, T, 2))); this.busy = true; this.steder = []; this.svar = []; this.valg = []; this.vaelg = false; this.lys = null; this.farver = shuffle(KISTER); this.treat = (['ring', 'krone', 'hjerte', 'stjerne', 'noegle'] as const)[i % 5]; const done = new Promise<void>((r) => (this.wake = r));
    if (type === 'ens') this.bygEns(); else if (type === 'skema') this.bygSkema(); else if (type === 'gaet') this.bygGaet(); else if (type === 'to' || type === 'tre') this.bygKister(); else this.bygRinge();
    if (type !== 'ens') this.bakke(type === 'gaet' ? 0.86 : 1);
    const linje: Line = type === 'to' || type === 'tre' ? 'sort.laeg' : type === 'begge' ? 'sort.begge' : `sort.${type}`, mere: Line[] = o.udenfor && type === 'begge' ? ['sort.uden'] : [];
    if (this.turn) await this.dryps(linje); else { if (!i) void this.ask('sort.velkommen', linje, ...mere); else void this.ask(linje, ...mere); await this.wait(0.5); this.busy = false; }
    this.hint = () => { const m = this.bot(); return m && ('tap' in m ? { from: m.tap } : 'drag' in m ? { from: m.drag[0], to: m.drag[1] } : null); };
    await done; this.wake = null; this.busy = true; this.hint = null; const l = o.sten.filter((s) => (type === 'gaet' ? passer(s, o.hemmelig!) : type !== 'skema' || o.zoner.some((z) => z.ok(s)))); this.kaede.push(...sample(l, 2).map(kode)); this.making = { k: 'kaede', beads: this.kaede.slice(-9) };
    if (o.skjult) { for (const z of this.steder) if (z.regel) z.node?.poke(7); void this.after(say(...navn(o.zoner[0].regel!), ...navn(o.zoner[2].regel!))); await this.wait(0.3); await quiet(this, 5); } else await this.cheer();
    await this.wait(0.35); for (const n of this.mine) { n.enabled = false; void this.tween(n, { alpha: 0, scale: n.scale * 0.9 }, 0.25).then(() => (n.dead = true)); } this.mine = []; this.loese = []; await this.wait(0.28);
  }
  private own(n: Node, s = n.scale, d = 0) { this.mine.push(n); n.scale = 0; void this.tween(n, { scale: s }, 0.4, ease.back, d); return n; }

  // ---- Kister, ringe og skema ----
  private kiste(nr: number, x: number, y: number, z: Zone | null, s = 1): Sted {
    const c = this.farver[nr], l: Kiste = { t: 0, aaben: 0.55, seed: nr * 1.7, look: { x: 0, y: 0.5 } }, sted: Sted = { nr, x, y: y - 6, r: 128 * s, s: 0.58 * s, laa: 0, regel: z?.regel, ok: z?.ok ?? (() => true), kiste: l, spots: [-46, 0, 46, -24, 24, 0].map((dx, i) => ({ x: x + dx * s, y: y - (i < 3 ? 22 : 44) * s })) };
    const bag = this.own(this.add((g) => { l.t = this.t; const p = this.loese.find((q) => this.held(q.n) || this.drags.size) ? this.finger : null; l.look = p ? { x: clamp((p.x - x) / 200, -1, 1), y: clamp((p.y - y) / 200, -1, 1) } : { x: Math.sin(this.t * 0.6 + nr) * 0.5, y: 0.5 }; if (this.lys === sted) glow(g, 0, 10, 190, '#ffe58a', 0.55 + Math.sin(this.t * 6) * 0.2); g.save(); g.translate(0, -20); live(g, 'sortkiste' + nr, 250, 300, (q) => { q.translate(0, 20); kisteBag(q, c, l); }); g.restore(); }, { x, y, z: 10, scale: s, tag: 'kiste:' + nr, hitW: 210, hitH: 250, hitY: -20 }), s, nr * 0.08);
    const for_ = this.own(this.add((g) => { kisteFor(g, c); if (z?.regel) { g.translate(0, 54); g.rotate(Math.sin(this.t * 1.4 + nr) * 0.02); g.scale(0.86, 0.86); skilt(g, z.regel, this.lys === sted); } }, { x, y, z: 14, scale: s }), s, nr * 0.08); for_.update = () => { for_.squash = bag.squash; const t = sted.near ? 1 : l.glad ? 0.75 : 0.55; if (!l.ryst) l.aaben += (t - l.aaben) * 0.2; l.ryst = Math.max(0, (l.ryst ?? 0) - 0.03); };
    bag.onDown = () => { sfx.creak(); if (z?.regel && !this.busy) void say(...navn(z.regel)); }; sted.node = bag; return sted;
  }
  private bygKister() { const n = this.o.zoner.length, dx = n < 3 ? 320 : Math.min(262, (this.w - 250) / 3), y = this.h * 0.42; this.steder = this.o.zoner.map((z, i) => this.kiste(i, this.cx + (i - (n - 1) / 2) * dx, y, z, n < 3 ? 1.24 : 1.08)); }
  private bygRinge() {
    const o = this.o, R = Math.min(204, (this.h - 330) / 2.3), d = R * 0.6, cx = this.cx - (o.udenfor ? 74 : 0), cy = 92 + R + (this.h - 330 - R * 2) / 2, H = [PAL.purple, '#ff9a3d'];
    this.own(this.add((g) => { for (const [i, x] of [-d, d].entries()) { g.save(); g.translate(x, 0); fill(g, circle(0, 0, R), i ? 'rgba(255,214,150,.5)' : 'rgba(214,190,255,.5)'); g.restore(); } const L = this.lys; if (L && L.nr < 3) glow(g, L.x - cx, L.y - cy, 90, '#fff3a8', 0.8 + Math.sin(this.t * 6) * 0.2); sprite(g, 'sort-ringe' + Math.round(R), (d + R) * 2 + 40, R * 2 + 50, (q) => { for (const [i, x] of [-d, d].entries()) { q.strokeStyle = 'rgba(46,31,71,.2)'; q.lineWidth = 15; q.beginPath(); q.arc(x, 6, R, 0, TAU); q.stroke(); q.strokeStyle = H[i]; q.lineWidth = 15; q.beginPath(); q.arc(x, 0, R, 0, TAU); q.stroke(); q.strokeStyle = 'rgba(255,255,255,.55)'; q.lineWidth = 4; q.beginPath(); q.arc(x, -2, R + 1, 0, TAU); q.stroke(); } }); }, { x: cx, y: cy, z: 5 }));
    const S = 0.74, kol = (x: number): Pt[] => [{ x, y: cy }, { x, y: cy - 76 }, { x, y: cy + 76 }, { x, y: cy - 38 }], blok = (x: number): Pt[] => [{ x: x - 38, y: cy - 42 }, { x: x + 38, y: cy - 42 }, { x: x - 38, y: cy + 42 }, { x: x + 38, y: cy + 42 }];
    const xs = [cx - d - R * 0.42, cx, cx + d + R * 0.42]; o.zoner.forEach((z, i) => { const ude = i === 3, x = ude ? this.w - 92 : xs[i]; this.steder.push({ nr: i, x, y: ude ? cy + 40 : cy, r: i === 1 ? R * 0.42 : R * 0.62, s: S, spots: ude ? [{ x, y: cy + 4 }, { x, y: cy + 80 }, { x: x - 30, y: cy + 42 }] : i === 1 ? kol(x) : blok(x), laa: 0, ok: z.ok, regel: z.regel }); });
    if (o.udenfor) { const z = this.steder[3]; this.own(this.add((g) => { if (this.lys === z) glow(g, 0, 0, 120, '#fff3a8', 0.8); const n = z.near ? 1.05 : 1; g.scale(n, n); sprite(g, 'sort-ude', 170, 270, (q) => { shadow(q, 0, 112, 70, 0.3); clay(q, box(-72, -108, 144, 222, 40), '#f6d9b2', -108, 114, 8); q.setLineDash([12, 11]); line(q, '#c79a62', 4.5, (v) => v.roundRect(-59, -94, 118, 192, 30)); q.setLineDash([]); }); }, { x: z.x, y: z.y + 2, z: 5 }), 1, 0.15); }
    // Skiltene hænger på ringene. Er de hemmelige, står der spørgsmålstegn, til ringene er fyldt
    for (const i of [0, 2]) { const z = this.steder[i], x = cx + (i ? 1 : -1) * (d + R * 0.72), y = cy - R * 0.8, n = this.own(this.add((g) => { g.rotate(Math.sin(this.t * 1.5 + i) * 0.03); if (!o.skjult || !this.wake) skilt(g, z.regel!, this.lys === z); else { sprite(g, 'sort-hvad', 130, 134, (q) => { fill(q, box(-51, -46, 102, 104, 24), 'rgba(46,31,71,.22)'); clay(q, box(-52, -53, 104, 104, 24), '#f3b93a', -53, 51, 5); clay(q, box(-44, -45, 88, 88, 18), '#fffaf0', -45, 43, 2); q.fillStyle = '#9b7fd6'; q.font = '700 66px Fredoka, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('?', 0, 3); }); } }, { x, y, z: 9, scale: 0.98, hitW: 110, hitH: 110, tag: 'skilt:' + i }), 0.98, 0.2); n.onDown = () => { sfx.tap(); if (!o.skjult && z.regel) void say(...navn(z.regel)); }; z.node = n; }
    for (const [i, s] of o.ligger ?? []) { const z = this.steder[i], p = z.spots[z.laa++]; this.own(this.add((g) => sten(g, s), { x: p.x, y: p.y, z: 8 }), z.s, 0.3 + Math.random() * 0.3); }
  }
  private bygSkema() {
    const { felter, n, m, raek, soej } = this.o.skema!, hd = raek ? 96 : 0, k = Math.min(134, (this.h - 260 - hd) / n), W = k * m, H = k * n, x0 = this.cx - W / 2 + hd / 2, y0 = 84 + hd + (this.h - 260 - hd - H) / 2;
    this.own(this.add((g) => sprite(g, `sort-skema${n}${m}x${Math.round(k)}`, W + 90, H + 90, (q) => { shadow(q, 0, H / 2 + 22, W * 0.62, 0.3); clay(q, box(-W / 2 - 18, -H / 2 - 18, W + 36, H + 38, 34), '#a87be0', -H / 2 - 18, H / 2 + 20, 9); for (let i = 0; i < n * m; i++) { const x = -W / 2 + (i % m) * k, y = -H / 2 + Math.floor(i / m) * k; clay(q, box(x + 4, y + 4, k - 8, k - 8, 20), '#fff4e6', y, y + k, 4); } }), { x: x0 + W / 2, y: y0 + H / 2, z: 5 }));
    let j = 0; felter.forEach((s, i) => { const x = x0 + ((i % m) + 0.5) * k, y = y0 + (Math.floor(i / m) + 0.5) * k; if (s) { const q = this.own(this.add((g) => sten(g, s), { x, y, z: 8, hitW: 90, hitH: 90 }), 0.98, 0.1 + i * 0.03); q.onDown = () => { sfx.ding(); }; return; } const nr = j++, z: Sted = { nr, x, y, r: k * 0.72, s: 0.98, spots: [{ x, y }], laa: 0, ok: this.o.zoner[nr].ok }; z.open = () => !z.laa; this.steder.push(z); this.own(this.add((g) => { if (z.laa) return; if (this.lys === z) glow(g, 0, 0, 90, '#fff3a8', 0.9); const u = z.near ? 1.08 : 1 + Math.sin(this.t * 3 + nr) * 0.02; g.scale(u, u); fill(g, box(-k * 0.36, -k * 0.36, k * 0.72, k * 0.72, 18), z.near ? '#fff3b8' : 'rgba(180,139,234,.2)'); g.setLineDash([11, 9]); g.lineDashOffset = -this.t * 12; line(g, z.near ? '#ffcb3a' : '#a87be0', 5, (q) => q.roundRect(-k * 0.36, -k * 0.36, k * 0.72, k * 0.72, 18)); g.setLineDash([]); g.fillStyle = '#a87be0'; g.font = '700 50px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 3); }, { x, y, z: 7 }), 1, 0.3); });
    const hang = (r: Regel, x: number, y: number, d: number) => { const q = this.own(this.add((g) => skilt(g, r), { x, y, z: 8, hitW: 90, hitH: 90 }), 0.76, d); q.onDown = () => { sfx.tap(); void say(...navn(r)); }; }; raek?.forEach((r, i) => hang(r, x0 - 66, y0 + (i + 0.5) * k, 0.15 + i * 0.05)); soej?.forEach((r, i) => hang(r, x0 + (i + 0.5) * k, y0 - 66, 0.15 + i * 0.05));
  }
  /** Fløjlspuden med de løse sten. */
  private bakke(s: number) {
    const l = this.o.sten, n = l.length, y = this.h - 92, x0 = 224, W = Math.min(this.w - x0 - 22, n * 122 + 50), cx = Math.max(this.cx, x0 + W / 2), dx = (W - 44) / n; this.own(this.add((g) => sprite(g, 'sort-pude' + Math.round(W), W + 60, 210, (q) => { shadow(q, 0, 78, W * 0.52, 0.32); clay(q, box(-W / 2, -72, W, 146, 48), '#c2407f', -72, 74, 9); clay(q, box(-W / 2 + 14, -62, W - 28, 118, 38), '#ee74a8', -62, 56, 6); q.setLineDash([3, 11]); line(q, '#ffd873', 4, (v) => v.roundRect(-W / 2 + 25, -52, W - 50, 98, 30)); q.setLineDash([]); for (const e of [-1, 1]) clay(q, circle(e * (W / 2 - 6), 60, 13), '#ffcf4a', 47, 73, 3); }), { x: cx, y, z: 4 }));
    this.loese = l.map((q, i) => {
      const hj = { x: cx + (i - (n - 1) / 2) * dx, y: y - 4, scale: s }, e: Loes = { s: q, n: null!, sted: null }, node = (e.n = this.own(this.add((g) => sten(g, q), { x: hj.x, y: hj.y, z: 30 + i, scale: s, hitW: Math.min(112, dx / s), hitH: 116, tag: `sten:${kode(q)}` }), s, 0.25 + i * 0.05));
      node.drag = { home: hj, targets: () => (this.busy ? [] : this.steder.filter((z) => !z.open || z.open())), accepts: (t) => this.o.type === 'gaet' || (t as Sted).ok(q), onPick: () => bell([523, 587, 659, 784][q.c], 0.22, 0, 0.4), onAccept: (t) => (this.o.type === 'gaet' ? void this.proev(e) : this.laeg(e, t as Sted)), onReject: (t) => this.nej(e, t as Sted) }; return e;
    });
  }
  private laeg(e: Loes, z: Sted) {
    const p = z.spots[Math.min(z.laa++, z.spots.length - 1)], n = e.n; e.sted = z; n.drag = undefined; n.enabled = false; n.z = z.kiste ? 11 : 12 + z.laa; this.lys = null; this.idle = 0; sfx.snap(); void this.tween(n, { x: p.x, y: p.y, scale: z.s, rot: z.kiste ? (z.laa % 2 ? 0.2 : -0.2) : 0 }, 0.24, ease.back).then(() => fx.sparkle(p.x, p.y, '#ffd75e', 7, 180)); bell(523 * 1.12 ** Math.min(7, this.loese.filter((q) => q.sted).length), 0.3);
    if (z.kiste) { const k = z.kiste; k.aaben = 0; k.glad = true; z.node?.poke(6); void this.wait(1).then(() => (k.glad = false)); } if (this.mistakes < 1) this.dryp.react('cheer', 0.6);
    if (this.o.type === 'skema' ? this.steder.every((q) => q.laa) : this.loese.every((q) => q.sted)) { this.busy = true; for (const q of this.loese) q.n.drag = undefined; this.right(p.x, p.y - 20); for (const q of this.steder) if (q.kiste) { q.kiste.glad = true; q.node?.poke(5); } void this.wait(0.35).then(() => this.wake?.()); }
  }
  /** Forkert plads: først reglen for det sted, så lyser den rigtige plads, og til sidst er der kun de rigtige tilbage. */
  private nej(e: Loes, z: Sted) {
    if (z.kiste) z.kiste.ryst = 1; z.node?.poke(-4); const ret = this.steder.find((q) => q.ok(e.s) && (!q.open || q.open())), t = this.o.type;
    if (t === 'skema') { this.wrong(this.mistakes % 2 ? 'sort.kryds' : 'sort.raekke'); if (this.mistakes > 1) { const ud = this.loese.filter((q) => !q.sted && !this.steder.some((s) => !s.laa && s.ok(q.s))).slice(0, this.mistakes > 2 ? 9 : 1); for (const q of ud) { q.n.drag = undefined; q.n.enabled = false; void this.tween(q.n, { y: this.h + 80, rot: 2 }, 0.5, ease.in, 0.5).then(() => (q.n.dead = true)); } this.loese = this.loese.filter((q) => !ud.includes(q)); } return; }
    if (z.regel && !this.o.skjult) this.wrong('sort.se', ...navn(z.regel)); else this.wrong(this.o.skjult ? 'sort.ringe2' : z.nr === 1 ? 'sort.begge' : 'try2'); if (this.mistakes > 1 && ret) { this.lys = ret; ret.node?.poke(6); }
  }

  // ---- Den, der ikke hører til ----
  private bygEns() {
    const l = this.o.sten, n = l.length, dx = Math.min(184, (this.w - 250) / n), y = this.h * (this.o.ulige!.hvorfor.length ? 0.43 : 0.5); this.hvorfor = []; this.stande = l.map((s, i) => {
      const x = this.cx + (i - (n - 1) / 2) * dx, h = Math.abs(i - (n - 1) / 2) * 16; this.own(this.add((g) => sprite(g, 'sort-stand', 190, 190, (q) => { shadow(q, 0, 66, 70, 0.32); clay(q, path((p) => { p.moveTo(-22, -20); p.quadraticCurveTo(-10, 20, -46, 60); p.quadraticCurveTo(0, 76, 46, 60); p.quadraticCurveTo(10, 20, 22, -20); p.closePath(); }), '#ffc83d', -20, 70, 5); clay(q, oval(0, -22, 74, 21), '#c2407f', -44, 0, 4); clay(q, oval(0, -28, 68, 18), '#ee74a8', -46, -10, 3); }), { x, y: y + 96 + h, z: 6 }), 1, i * 0.06);
      const n1 = this.own(this.add((g) => sten(g, s), { x, y: y + h, z: 20 + i, hitW: Math.min(120, dx / 1.42), hitH: 130, tag: 'valg:' + i }), 1.42, 0.15 + i * 0.07); n1.update = () => { if (n1.tag) n1.rot = Math.sin(this.t * 1.6 + i * 1.3) * 0.05; }; n1.onDown = () => this.tryk(i); return n1;
    });
  }
  private tryk(i: number) {
    const u = this.o.ulige!, n = this.stande[i]; if (this.busy || this.hvorfor.length) return; if (i !== u.i) { this.wrong(this.mistakes ? 'sort.ens3' : 'sort.ens2'); void this.tween(n, { x: n.x + 9 }, 0.07).then(() => this.tween(n, { x: n.x - 18 }, 0.1)).then(() => this.tween(n, { x: n.x + 9 }, 0.07)); if (this.mistakes > 1) this.stande.forEach((q, j) => { if (j !== u.i && j !== i && this.mistakes > 2) { q.enabled = false; void this.tween(q, { alpha: 0.4 }, 0.3); } }); if (this.mistakes === 2) { n.enabled = false; void this.tween(n, { alpha: 0.4 }, 0.3); } return; }
    n.enabled = false; for (const q of this.stande) q.enabled = false; sfx.yes(); fx.sparkle(n.x, n.y, '#ffd75e', 16, 300); this.dryp.react('cheer', 1); const y = n.y; void this.tween(n, { y: y - 74, scale: 1.75, rot: 0 }, 0.35, ease.back);
    if (!u.hvorfor.length) { this.busy = true; this.right(n.x, n.y - 60); this.stande.forEach((q, j) => { if (j !== i) void this.wait(j * 0.06).then(() => q.poke(6)); }); void this.wait(0.7).then(() => this.wake?.()); return; }
    this.busy = true; void this.ask('sort.hvorfor'); const m = u.hvorfor.length, dx = Math.min(170, (this.w - 260) / m); this.hvorfor = u.hvorfor.map((a, j) => { const q = this.own(this.add((g) => traek(g, a), { x: this.cx + (j - (m - 1) / 2) * dx, y: this.h - 112, z: 40, hitW: 126, hitH: 130, tag: 'traek:' + a }), 1.1, 0.25 + j * 0.08); q.onDown = () => this.grund(a, q); return { a, n: q }; }); void this.wait(0.6).then(() => { this.busy = false; });
  }
  private grund(a: Traek, n: Node) {
    if (this.busy) return; const u = this.o.ulige!; if (a !== u.a) { this.wrong('sort.hvorfor2'); n.enabled = false; void this.tween(n, { alpha: 0.35, scale: 0.95 }, 0.3); return; }
    this.busy = true; this.right(n.x, n.y); void this.tween(n, { scale: 1.3 }, 0.3, ease.back); this.stande.forEach((q, j) => void this.wait(j * 0.07).then(() => q.poke(6))); void this.wait(0.6).then(() => this.wake?.());
  }

  // ---- Den hemmelige regel ----
  private bygGaet() {
    const y = this.h * 0.31, z = this.kiste(0, this.cx, y, null, 1.06); z.y = y; z.r = 175; this.steder = [z];
    // Til venstre dem, kisten kunne lide; til højre dem, den ikke ville have
    for (const ja of [true, false]) { const x = this.cx + (ja ? -1 : 1) * Math.min(292, (this.w - 208) / 2 - 134); this.own(this.add((g) => sprite(g, 'sort-svar' + ja, 270, 250, (q) => { shadow(q, 0, 92, 118, 0.28); clay(q, box(-118, -92, 236, 186, 40), ja ? '#7fd08c' : '#b9b2cf', -92, 94, 8); clay(q, box(-104, -80, 208, 158, 30), ja ? '#e5f8df' : '#efecf7', -80, 78, 3); q.translate(0, -88); clay(q, circle(0, 0, 27), ja ? '#4fbf63' : '#9a90b8', -27, 27, 4); if (ja) line(q, '#fffaf0', 7, (v) => { v.moveTo(-11, 1); v.lineTo(-3, 9); v.lineTo(12, -8); }); else line(q, '#fffaf0', 7, (v) => { v.moveTo(-11, 0); v.lineTo(11, 0); }); }), { x, y: y + 10, z: 5 }), 1, 0.15); }
    // Skiltene står der fra begyndelsen, så man kan tænke, mens man prøver. Man vælger først, når man har set noget
    const l = this.o.skilte!, m = l.length, dx = Math.min(166, (this.w - 250) / m); this.valg = l.map((r, j) => { const e = { r, n: null! as Node, ude: false }; e.n = this.own(this.add((g) => { g.rotate(Math.sin(this.t * 1.7 + j) * (this.vaelg ? 0.04 : 0.01)); skilt(g, r); }, { x: this.cx + (j - (m - 1) / 2) * dx, y: this.h * 0.61, z: 40, alpha: 0.6, hitW: 112, hitH: 116, tag: 'regel:' + j }), 1, 0.3 + j * 0.08); e.n.onDown = () => this.svarer(e); return e; });
  }
  private plads(ja: boolean): Pt { const n = this.svar.filter((q) => q.ja === ja).length, x = this.cx + (ja ? -1 : 1) * Math.min(292, (this.w - 208) / 2 - 134), r = Math.floor(n / 2); return { x: x + ((n % 2) - 0.5) * 92, y: this.h * 0.31 - 26 + r * 74 }; }
  private async proev(e: Loes) {
    const h = this.o.hemmelig!, ja = passer(e.s, h), z = this.steder[0], k = z.kiste!, n = e.n, p = this.plads(ja); e.sted = z; n.drag = undefined; n.enabled = false; this.svar.push({ s: e.s, ja, n }); this.loese = this.loese.filter((q) => q !== e); this.idle = 0; n.z = 11;
    await this.tween(n, { x: z.x, y: z.y - 22, scale: 0.7 }, 0.16, ease.out); k.aaben = 0; n.alpha = 0; z.node?.poke(7); sfx.munch(); await this.wait(0.42); n.alpha = 1;
    if (ja) { k.glad = true; bell(784, 0.4); bell(1047, 0.35, 0.1); fx.hearts(z.x, z.y - 110, 3); void this.wait(1).then(() => (k.glad = false)); } else { k.ryst = 1; tone(320, { to: 230, dur: 0.16, vol: 0.25, type: 'triangle' }); k.aaben = 1; }
    n.z = 22; const y0 = n.y; await Promise.all([this.tween(n, { x: p.x, scale: 0.76 }, 0.38, ease.lin), this.tween(n, { y: Math.min(y0, p.y) - 90 }, 0.19, ease.out).then(() => this.tween(n, { y: p.y }, 0.19, ease.in))]); sfx.tick();
    const t = this.svar; if (!this.vaelg && this.wake && (!this.loese.length || (t.length > 2 && t.some((q) => q.ja) && t.some((q) => !q.ja)))) this.visValg();
  }
  private visValg() {
    this.vaelg = true; void this.ask('sort.vaelg'); this.valg.forEach((q, j) => { void this.tween(q.n, { alpha: 1, scale: 1.18 }, 0.4, ease.back, j * 0.08); });
  }
  private svarer(e: { r: Regel; n: Node; ude?: boolean }) {
    if (this.busy || e.ude) return; if (!this.vaelg) { sfx.tick(); void say(...navn(e.r)); return; } const h = this.o.hemmelig!, z = this.steder[0], p = e.n;
    if (e.r === h) { this.busy = true; for (const q of this.loese) if (q.n.drag) { q.n.drag = undefined; q.n.enabled = false; } this.right(p.x, p.y); z.kiste!.glad = true; z.node?.poke(9); p.enabled = false; p.z = 60; for (const q of this.valg) if (q !== e) { q.n.enabled = false; void this.tween(q.n, { alpha: 0 }, 0.25); } void this.tween(p, { x: z.x, y: z.y + 58, scale: 0.92 }, 0.45, ease.inOut).then(() => { sfx.snap(); fx.sparkle(z.x, z.y + 50); let i = 0; for (const q of this.loese) if (passer(q.s, h)) { q.n.z = 9; void this.tween(q.n, { x: z.x, y: z.y - 20, scale: 0.6 }, 0.35, ease.inOut, i++ * 0.12).then(() => { q.n.alpha = 0; sfx.gulp(); z.node?.poke(4); }); } void Promise.all([this.after(say(...navn(h))), this.wait(0.8)]).then(() => this.wake?.()); }); return; }
    // En sten, der modbeviser skiltet: helst en, hun allerede har prøvet
    e.ude = true; p.enabled = false; void this.tween(p, { alpha: 0.32, scale: 1 }, 0.35); this.wrong('sort.passer'); const mod = this.svar.find((q) => passer(q.s, e.r) !== q.ja), ny = this.loese.find((q) => q.n.drag && passer(q.s, e.r) !== passer(q.s, h)); if (mod) { const n = mod.n, y = n.y; void this.tween(n, { scale: 1.15, y: y - 20 }, 0.3, ease.back, 0.3).then(() => this.wait(1.3)).then(() => this.tween(n, { scale: 0.76, y }, 0.3)); } else if (ny) void this.proev(ny);
  }

  // ---- Dryps tur ----
  private async dryps(l: Line) {
    const ok = Math.random() < 0.38, par = shuffle(this.loese.flatMap((e) => this.steder.map((z) => ({ e, z })))).find(({ e, z }) => z.ok(e.s) === ok)!, { e, z } = par, n = e.n, h = n.drag!.home; await this.wait(0.7); this.host.enabled = false; for (const q of this.loese) q.n.enabled = false;
    await this.after(say('tur.nu')); void say(l); const p = z.spots[0]; await brings(this, n, p); n.z = z.kiste ? 11 : 30; await this.tween(n, { scale: z.s }, 0.15); if (z.kiste) z.kiste.aaben = 0.9; sfx.snap(); this.host.enabled = true;
    const d = (this.tur = new DrypTur(this, ok)); this.hint = nod(d); await d.judge(this.cx, this.h - 96); this.tur = this.hint = null; for (const q of this.loese) q.n.enabled = true;
    if (ok) { this.busy = false; this.laeg(e, z); if (this.wake && !this.busy) void this.ask(l); return; }
    n.enabled = false; n.z = 40; sfx.boing(); if (z.kiste) z.kiste.ryst = 1; await this.tween(n, { x: h.x, y: h.y, scale: h.scale ?? 1, rot: 0 }, 0.45, ease.back); n.enabled = true; this.busy = false; void this.ask(l);
  }

  bot(): BotMove | null {
    if (this.tur) return this.tur.bot(); if (this.busy || !this.o || this.drags.size) return null; const o = this.o, P = (n: Node): Pt => ({ x: n.x, y: n.y }), klar = (n: Node) => n.enabled && n.scale > 0.55 && !this.tweens.some((t) => t.target === n);
    if (o.ulige) { const l = this.hvorfor.length ? this.hvorfor.map((q) => ({ n: q.n, ok: q.a === o.ulige!.a })) : this.stande.map((n, i) => ({ n, ok: i === o.ulige!.i })), a = l.find((q) => q.ok)!, b = l.find((q) => !q.ok && q.n.enabled); return klar(a.n) ? { tap: P(a.n), ...(b && { wrong: { tap: P(b.n) } }) } : null; }
    if (o.type === 'gaet') { if (this.vaelg) { const a = this.valg.find((q) => q.r === o.hemmelig)!, b = this.valg.find((q) => q.r !== o.hemmelig && !q.ude); return klar(a.n) ? { tap: P(a.n), ...(b && { wrong: { tap: P(b.n) } }) } : null; } const e = this.loese.find((q) => q.n.drag && klar(q.n)); return e ? { drag: [P(e.n), { x: this.steder[0].x, y: this.steder[0].y }] } : null; }
    for (const e of this.loese) if (!e.sted && klar(e.n)) { const z = this.steder.find((q) => q.ok(e.s) && (!q.open || q.open())); if (!z) continue; const x = this.steder.find((q) => q !== z && !q.ok(e.s) && (!q.open || q.open())), f = this.loese.find((q) => !q.sted && !z.ok(q.s) && klar(q.n)); return { drag: [P(e.n), { x: z.x, y: z.y }], ...(o.type !== 'skema' && x ? { wrong: { drag: [P(e.n), { x: x.x, y: x.y }] as [Pt, Pt] } } : o.type === 'skema' && f ? { wrong: { drag: [P(f.n), { x: z.x, y: z.y }] as [Pt, Pt] } } : {}) }; }
    return null;
  }
  update() { if (this.busy && !this.tur) this.idle = 0; }
}

// ---- Kulissen ----
/** En hule fuld af skatte: violet sten, krystaller i væggen og guldmønter langs kanten. */
function kammeret(g: G, w: number, h: number) {
  const r = seeded(17), f = h * 0.7; wash(g, w, 0, h, '#6a57b4', '#8f7bd0'); for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * f, s = 50 + r() * 60; g.save(); g.globalAlpha = 0.5; clay(g, box(x - s, y - s * 0.4, s * 2, s * 0.86, 28), i % 2 ? '#7462bd' : '#6250a8', y - s * 0.4, y + s * 0.46, 5); g.restore(); }
  // Den lyse buegang bag opgaven
  const m = (w + 208) / 2, b = (k: number) => path((p) => { const a = w - 214 - k * 2; p.moveTo(m - a / 2, h + 9); p.lineTo(m - a / 2, h * 0.36); p.bezierCurveTo(m - a / 2, -h * 0.13 + k, m + a / 2, -h * 0.13 + k, m + a / 2, h * 0.36); p.lineTo(m + a / 2, h + 9); p.closePath(); }); fill(g, b(-16), 'rgba(46,31,90,.32)'); clay(g, b(-6), '#a08be0', 0, h, 9); g.save(); g.clip(b(16)); g.fillStyle = lin(g, 0, h, '#cdbdf5', '#f1dff3', '#ffe9cf'); g.fillRect(0, 0, w, h); glow(g, m, h * 0.4, w * 0.4, '#fffdf5', 0.95, 0.85); g.fillStyle = lin(g, h * 0.74, h, '#e8c39a', '#d9a87a'); g.fillRect(0, h * 0.74, w, h); g.fillStyle = 'rgba(120,70,50,.14)'; g.fillRect(0, h * 0.74, w, 8); g.restore();
  crystal(g, 34, h * 0.34, 34, 92, '#7fd8f0', -0.25); crystal(g, 72, h * 0.35, 28, 66, '#ff9ac6', 0.2); crystal(g, 150, h * 0.43, 26, 58, '#9ff0c0', 0.1); crystal(g, 14, h * 0.5, 30, 70, '#ffd673', -0.1);
    const guld = (x: number, y: number, n: number, s: number) => { for (let i = 0; i < n; i++) { const u = (i / n) * 2 - 1 + (r() - 0.5) * 0.3, top = (1 - u * u) * s * 0.42, a = x + u * s, c = y - r() * top; clay(g, oval(a, c, 17, 11), i % 3 ? '#ffcb3a' : '#f3b02a', c - 11, c + 11, 3); fill(g, oval(a, c - 1, 9, 5), '#ffe28a'); } }; guld(w - 20, h + 2, 40, 96); guld(110, h + 14, 60, 170); guld(226, h + 10, 22, 70); for (const [x, y, c] of [[w - 60, h - 34, '#ff6f9c'], [w - 16, h - 46, '#5fc6f5'], [30, h - 60, '#8fe08f']] as const) { clay(g, circle(x, y, 13), c, y - 13, y + 13, 4); gloss(g, x - 4, y - 5, 4, 3); }
}
