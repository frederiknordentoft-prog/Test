import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx, heartPath } from '../engine/particles';
import { bell, say, sfx, tone, type Line } from '../engine/audio';
import { TAU, clamp, dark, ease, lerp, pick, rand, sample, seeded, shuffle } from '../engine/util';
import { box, circle, clay, fill, line, live, oval, path, shadow, sprite } from '../art/kit';
import { blobs, bloom, glow, land, lin, puff, softTree, sprinkle, tufts, wash } from '../art/envs';
import { flower } from '../art/things';
import { sprite2 } from '../art/places';
import { dyr } from '../art/dyr';
import { MAL, PLET, ensM, fuglKode, plet, sommerfugl, vinge, type Maling } from '../art/perler';
import { DrypTur } from './dryptur';
import { nod, quiet } from './rim';
import { opgave } from '../store';

// ---- Opgaverne ----
export const TYPER = { mal: [1, 5], find: [2, 6], soe: [3, 8], vend: [4, 8], klip: [5, 8], sne: [6, 8] } as const;
export type Type = keyof typeof TYPER;
type Moenster = (Maling | null)[];
/** Hullerne i et stykke papir: x tælles ud fra folden (0 = på folden), y ned ad papiret. */
export interface Hul { x: number; y: number; f: 'rund' | 'hjerte' | 'trekant' }
export interface Opgave {
  type: Type;
  /** Den malede side, og hvad der allerede er malet på den anden. Samme plads har samme nummer på begge sider. */ facit: Moenster; givet: boolean[]; vist: boolean[]; palet: Maling[];
  /** find: vingerne, man kan vælge imellem, og hvad der er galt med de forkerte. */ valg: { m: Moenster; galt: '' | 'side' | 'farve' }[];
  /** soe: søjlernes højde og antal. sne: pletterne i hver fjerdedel. */ n: number; hoej: number;
  /** klip: hullerne i det foldede papir, arkene at vælge imellem og antal fold. */ huller: Hul[]; ark: { h: Hul[]; galt: '' | 'side' | 'farve' }[]; fold: 1 | 2;
}
const tom = (type: Type): Opgave => ({ type, facit: [], givet: [], vist: [], palet: [], valg: [], n: 0, hoej: 0, huller: [], ark: [], fold: 1 });
const nm = (m: Moenster) => m.map((p) => (p ? `${p.c}.${p.f}` : '-')).join(), nh = (h: Hul[]) => h.map((q) => `${q.x},${q.y},${q.f}`).sort().join(' ');
const unik = (l: Maling[]) => l.filter((p, i) => l.findIndex((q) => ensM(p, q)) === i);
/** Tag med spidsen op ser omvendt ud i søen. */
export const iVand = (m: Maling): Maling => ({ c: m.c, f: m.f === 5 ? 6 : m.f === 6 ? 5 : m.f });
export function lav(type: Type, lv: number): Opgave {
  for (;;) {
    const o = tom(type), cs = shuffle([0, 1, 2, 3, 4, 5]).filter((c, _, l) => !(c === 1 && l.includes(2) && l.indexOf(2) < l.indexOf(1))); // orange og gul ligner hinanden: kun den ene
    if (type === 'mal' || type === 'vend' || type === 'find') {
      const n = type === 'mal' ? [3, 4, 5, 6, 7][lv - 1] : type === 'vend' ? [4, 5, 5, 6, 7][lv - 4] : lv < 4 ? 4 : lv < 6 ? 5 : 6, pl = sample([0, 1, 2, 3, 4, 5, 6], n); if (!pl.some((i) => i < 4) || !pl.some((i) => i > 3)) continue;
      const former = type === 'vend' ? [3, 4] : type === 'mal' && lv > 3 ? [0, 1, 2] : [0], antal = type === 'vend' ? (lv < 6 ? 1 : lv < 8 ? 2 : 3) : [3, 4, 4, 3, 3, 3][lv - 1], slags = shuffle(cs.slice(0, antal).flatMap((c) => former.map((f) => ({ c, f })))).slice(0, type === 'vend' ? 6 : Math.max(4, Math.min(lv + 1, 6)));
      o.facit = Array(7).fill(null); pl.forEach((i, j) => (o.facit[i] = j < slags.length && type !== 'find' ? slags[j] : pick(slags))); if (new Set(pl.map((i) => nm([o.facit[i]]))).size < Math.min(3, slags.length)) continue;
      if (type === 'vend' && lv < 6) { const e = cs[antal]; o.facit = o.facit.map((p, i) => (p && i % 3 === 1 ? { c: e, f: 0 } : p)); }
      o.givet = o.facit.map(() => false); o.vist = o.facit.map((p) => !!p || lv > 2); o.palet = shuffle(unik([...(o.facit.filter(Boolean) as Maling[]), ...(type === 'vend' ? slags : lv > 1 ? slags : [])])).slice(0, 7); if (o.facit.some((p) => p && !o.palet.some((q) => ensM(p, q)))) continue;
      if (type === 'find') {
        const by = (l: [number, number][]) => { const m = [...o.facit]; for (const [a, b] of l) [m[a], m[b]] = [m[b], m[a]]; return m; }, ombyt = () => { const [a, b] = sample(pl, 2); return by([[a, b]]); }, farve = () => { const m = [...o.facit], i = pick(pl); m[i] = pick(slags.filter((q) => !ensM(q, m[i]))); return m; };
        // Snyderne: på hovedet, skubbet i stedet for spejlet (inderst og yderst byttet), to pletter byttet, eller en anden farve
        const kan = shuffle([{ m: by([[0, 4], [2, 5], [1, 6]]), galt: 'side' as const }, { m: by([[0, 2], [4, 5]]), galt: 'side' as const }, { m: ombyt(), galt: 'side' as const }, { m: farve(), galt: 'farve' as const }, ...(lv < 4 ? [{ m: farve(), galt: 'farve' as const }] : [])]), ud = [{ m: o.facit, galt: '' as '' | 'side' | 'farve' }];
        for (const q of kan) if (ud.length < (lv < 4 ? 3 : 4) && !ud.some((r) => nm(r.m) === nm(q.m))) ud.push(q); if (ud.length < (lv < 4 ? 3 : 4)) continue; o.valg = shuffle(ud);
      }
      return o;
    }
    if (type === 'soe') {
      const n = lv < 5 ? 3 : lv < 7 ? 4 : 5, hoej = lv < 4 ? 2 : 3, tage = lv > 4, col = cs.slice(0, lv < 5 ? 3 : 4 - (tage ? 1 : 0)), t = tage ? cs[4] : 0; o.n = n; o.hoej = hoej; o.facit = Array(n * hoej).fill(null);
      const hs = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * hoej)); if (Math.max(...hs) < hoej || new Set(hs).size < 2) continue; let tagN = 0;
      hs.forEach((h, x) => { for (let y = 0; y < h; y++) { const tag = tage && y === h - 1 && h > 1 && Math.random() < 0.75; if (tag) tagN++; o.facit[y * n + x] = tag ? { c: t, f: 5 } : { c: pick(col), f: 7 }; } }); if (tage && !tagN) continue; const fyldt = o.facit.flatMap((p, i) => (p ? [i] : [])); if (new Set(fyldt.map((i) => o.facit[i]!.c)).size < 3) continue;
      const mal = Math.min(fyldt.length, [4, 5, 6, 7, 8, 10][lv - 3]), nye = new Set(sample(fyldt, mal)); o.givet = o.facit.map((p, i) => !!p && !nye.has(i)); o.vist = o.facit.map((p) => !!p || lv > 4);
      o.palet = shuffle(unik([...fyldt.map((i) => iVand(o.facit[i]!)), ...(tage ? [{ c: t, f: 5 }, { c: t, f: 6 }] : [])])); return o;
    }
    if (type === 'sne') {
      // Fire fjerdedele med hver fire pladser: én er malet, resten følger af den
      const n = lv < 8 ? 3 : 4, former = lv < 7 ? [0] : [0, 1, 2], q = [0, 1, 2, 3].map((i) => i < n), s = shuffle(cs.slice(0, lv < 7 ? 3 : 2).flatMap((c) => former.map((f) => ({ c, f })))).slice(0, 4), m = shuffle(q).map((v): Maling | null => (v ? pick(s) : null)); if (unik(m.filter(Boolean) as Maling[]).length < 3) continue;
      o.n = n; o.facit = [...m, ...m, ...m, ...m]; const fri = o.facit.flatMap((p, i) => (p && i > 3 ? [i] : [])), nye = new Set(sample(fri, [6, 7, 9][lv - 6])); if ([1, 2, 3].some((k) => ![0, 1, 2, 3].some((j) => nye.has(k * 4 + j)))) continue; o.givet = o.facit.map((p, i) => i < 4 || (!!p && !nye.has(i))); o.vist = o.facit.map(() => true); o.palet = shuffle(unik(s)); return o;
    }
    // Klip: papiret er foldet en eller to gange, og hullerne kommer igen på den anden side af folden
    const fold = (o.fold = lv < 7 ? 1 : 2), F = ['rund', 'hjerte', 'trekant'] as const, n = lv < 7 ? 2 : 3 - (lv < 8 ? 1 : 0), felter = shuffle(Array.from({ length: fold > 1 ? 4 : 6 }, (_, i) => ({ x: i % 2, y: Math.floor(i / 2) }))).slice(0, lv === 6 ? 3 : n); o.huller = felter.map((p) => ({ ...p, f: pick(p.x || fold > 1 ? (fold > 1 ? ['rund', 'hjerte'] : F) : F) as Hul['f'] })); if (!o.huller.some((h) => h.x)) continue;
    const maxY = fold > 1 ? 3 : 2, ud = (h: Hul[], hoejre: (q: Hul) => Hul | null = (q) => ({ ...q, x: -q.x }), ned: (q: Hul) => Hul | null = (q) => ({ ...q, y: maxY - q.y })) => { const a = [...h.map((q) => ({ ...q, x: -q.x })), ...(h.map((q) => hoejre({ ...q, x: -q.x })).filter(Boolean) as Hul[])], b = fold > 1 ? [...a, ...(a.map(ned).filter(Boolean) as Hul[])] : a; return b.filter((q, i) => b.findIndex((r) => r.x === q.x && r.y === q.y) === i); };
    const facit = ud(o.huller), kan = shuffle([{ h: ud(o.huller, () => null), galt: 'farve' as const }, { h: ud(o.huller, (q) => ({ ...q, x: -q.x, y: (fold > 1 ? 1 : 2) - q.y })), galt: 'side' as const }, { h: ud(o.huller.map((q) => ({ ...q, y: (fold > 1 ? 1 : 2) - q.y }))), galt: 'side' as const }, { h: ud(o.huller.map((q) => ({ ...q, x: 1 - q.x }))), galt: 'side' as const }, ...(fold > 1 ? [{ h: ud(o.huller, undefined, () => null), galt: 'farve' as const }, { h: ud(o.huller, undefined, (q) => ({ ...q, y: q.y + 2 })), galt: 'side' as const }] : [])]), res: Opgave['ark'] = [{ h: facit, galt: '' }];
    for (const q of kan) if (res.length < (lv < 6 ? 3 : 4) && !res.some((r) => nh(r.h) === nh(q.h))) res.push(q); if (res.length < (lv < 6 ? 3 : 4)) continue; o.ark = shuffle(res); return o;
  }
}

interface Plads { i: number; x: number; y: number; r: number; /** Den tilsvarende plads på den malede side. */ tvil: Pt; n: Node }

/** Sommerfuglens vinger: den ene side er malet, og den anden skal være dens spejlbillede. */
export class Spejl extends Game {
  id = 'perler' as const; maxLevel = 8; canTurn = true;
  private o!: Opgave; private malet: Moenster = []; private plet: number[] = []; private pladser: Plads[] = []; private poser: { m: Maling; n: Node }[] = []; private mine: Node[] = [];
  private valgt = -1; private busy = true; private wake: (() => void) | null = null; private kaede: number[] = []; private cx = 0; private cy = 0; private S = 1;
  private slags = 0; private flap = { v: 1, x: 0, y: 0, r: 0, s: 1 }; private glad = false; private vis: { a: Pt; b: Pt; t: number } | null = null; private kort: { n: Node; galt: '' | 'side' | 'farve' }[] = []; private tur: DrypTur | null = null; private faerdig = 0; private paa: Moenster | null = null; private snur = { v: 0 }; private foldet = { v: 0 }; private slagsListe: number[] = [];

  setup() { this.rounds = this.level > 4 ? 4 : 5; this.cx = (208 + this.w) / 2; this.slagsListe = shuffle([0, 1, 2, 3, 4]); }
  drawBack(g: G) { sprite2(g, 'spejl-bag', this.w, this.h, (q) => haven(q, this.w, this.h)); }

  async round(i: number) {
    const lv = this.level, type: Type = this.turn ? (lv < 6 ? (lv < 4 ? 'mal' : 'vend') : 'soe') : (opgave('perler.spejl', TYPER as never, lv) as Type), o = (this.o = lav(type, lv)); this.busy = true; this.valgt = -1; this.vis = null; this.kort = []; this.poser = []; this.pladser = []; this.faerdig = 0; this.glad = false; this.paa = null; this.snur.v = 0; this.foldet.v = 0;
    this.slags = this.slagsListe[i % 5]; this.flap = { v: 1, x: 0, y: 0, r: 0, s: 1 }; this.malet = o.facit.map((p, j) => (o.givet[j] ? p : null)); this.plet = o.facit.map(() => 1); this.treat = (['blomst', 'fe', 'svane', 'stjerne', 'hjerte'] as const)[i % 5];
    const done = new Promise<void>((r) => (this.wake = r)); if (type === 'klip') this.bygKlip(); else if (type === 'soe') this.bygSoe(); else if (type === 'sne') this.bygSne(); else this.bygFugl(); if (o.palet.length && type !== 'find') this.bygPalet();
    const linje = `spejl.${type}` as Line; if (this.turn) await this.dryps(linje); else { if (!i) void this.ask('spejl.velkommen', linje); else void this.ask(linje); await this.wait(type === 'klip' ? 2.2 : 0.6); this.busy = false; }
    this.hint = () => { const m = this.bot(); return m && ('tap' in m ? { from: m.tap } : 'drag' in m ? { from: m.drag[0], to: m.drag[1] } : null); };
    await done; this.wake = null; this.busy = true; this.hint = null; this.valgt = -1; this.vis = null;
    this.kaede.push(type === 'sne' ? 900 + (o.facit.find(Boolean)?.c ?? 0) : type === 'soe' ? 100 + [0, 2, 2, 3, 1, 1][o.facit.find(Boolean)!.c] + 4 : type === 'klip' ? 100 + 12 + (i % 4) + 16 : fuglKode(this.slags, o.facit)); this.making = { k: 'kaede', beads: this.kaede.length < 2 ? [...this.kaede, 2, ...this.kaede] : this.kaede };
    await this.fest(type); for (const n of this.mine) { n.enabled = false; void this.tween(n, { alpha: 0 }, 0.25).then(() => (n.dead = true)); } this.mine = []; this.poser = []; this.pladser = []; await this.wait(0.28);
  }
  private own(n: Node, s = n.scale, d = 0) { this.mine.push(n); n.scale = 0; void this.tween(n, { scale: s }, 0.45, ease.back, d); return n; }

  // ---- Lærrederne ----
  private plads(i: number, x: number, y: number, r: number, tvil: Pt) { const n = this.add(() => {}, { x, y, z: 25, hitW: Math.max(90, r * 2), hitH: Math.max(90, r * 2), tag: 'plads:' + i }); this.mine.push(n); const p: Plads = { i, x, y, r, tvil, n }; n.onDown = () => this.trykPaa(p); this.pladser.push(p); }
  /** En tom plads: hvid klat med stiplet kant. */
  private ring(g: G, i: number, r: number, form?: () => Path2D) {
    if (this.faerdig) return;
    const p = this.pladser.find((q) => q.i === i), near = p && this.maal.get(p)?.near, u = near ? 1.12 : 1 + Math.sin(this.t * 3 + i) * 0.02; g.save(); g.scale(u, u); const f = form?.() ?? circle(0, 0, r * 0.94); fill(g, f, near ? '#fff3b8' : 'rgba(255,255,255,.75)'); g.setLineDash([9, 8]); g.lineDashOffset = -this.t * 10; g.lineWidth = 4; g.strokeStyle = near ? '#ffb52e' : '#b59ad8'; g.stroke(f); g.setLineDash([]); g.restore();
  }
  private bygFugl() {
    const o = this.o, find = o.type === 'find'; this.S = Math.min(1.24, (this.h - (find ? 330 : 256)) / 410); this.cy = 92 + 206 * this.S + (find ? 0 : 6); const { S } = this;
    this.own(this.add((g) => {
      const f = this.flap, fl = f.v * (this.faerdig ? 1 : 1 - Math.abs(Math.sin(this.t * 1.1)) * 0.02); g.translate(f.x, f.y); g.rotate(f.r); g.scale(f.s * S, f.s * S); shadowBlad(g, this.faerdig);
      live(g, 'spejlfugl', 560, 460, (q) => { q.translate(0, 14); sommerfugl(q, this.slags, o.facit, find ? this.paa : this.malet, this.t, fl, this.glad, (i) => { if (o.vist[i]) this.ring(q, i, PLET[i][2]); }); if (find && !this.paa) { q.save(); q.globalAlpha = 0.6; q.setLineDash([13, 11]); line(q, '#b59ad8', 5, (v) => { v.moveTo(24, -60); v.bezierCurveTo(50, -150, 100, -196, 168, -196); v.bezierCurveTo(244, -192, 252, -110, 226, -56); v.bezierCurveTo(204, -10, 160, -2, 150, 2); v.bezierCurveTo(182, 24, 196, 70, 178, 118); v.bezierCurveTo(150, 176, 90, 180, 60, 140); v.bezierCurveTo(40, 110, 26, 70, 24, 50); }); q.setLineDash([]); q.restore(); } }, S);
    }, { x: this.cx, y: this.cy, z: 10 }));
    if (!find) { PLET.forEach(([x, y, r], i) => { if (o.vist[i] && !o.givet[i]) this.plads(i, this.cx + x * S, this.cy + y * S, r * S, { x: this.cx - x * S, y: this.cy + y * S }); }); return; }
    const n = o.valg.length, k = Math.min(0.5, (this.w - 260) / n / 290), dx = Math.min(232, (this.w - 236) / n), y = this.h - 118; this.kort = o.valg.map((v, j) => {
      const q = this.own(this.add((g) => { sprite(g, 'spejlkort' + Math.round(dx), dx + 20, 236, (c) => { const w = dx - 16; fill(c, box(-w / 2 + 2, -96, w, 206, 34), 'rgba(46,31,71,.2)'); clay(c, box(-w / 2, -104, w, 206, 34), '#ffffff', -104, 102, 6); }); g.translate(-124 * k, 8 * k); g.scale(k, k); vinge(g, this.slags, v.m); }, { x: this.cx + (j - (n - 1) / 2) * dx, y, z: 30 + j, hitW: dx - 14, hitH: 200, tag: 'vinge:' + j }), 1, 0.3 + j * 0.08); q.onDown = () => this.vaelger(j); return { n: q, galt: v.galt };
    });
  }
  /** Tårne ved søen: vandet er et vandret spejl. */
  private soeMaal() { const o = this.o, k = Math.min(94, (this.h - 260) / (o.hoej * 2 + 0.5)); return { k, W: k * o.n }; }
  private bygSoe() {
    const o = this.o, { k, W } = this.soeMaal(), H = k * o.hoej, bred = Math.max(560, W + 250), cy = 84 + (this.h - 254) / 2; this.cy = cy; this.S = k;
    this.own(this.add((g) => {
      const hj = (this.h - 250) / 2; sprite(g, `spejl-soe${Math.round(bred)}x${Math.round(hj)}`, bred + 60, hj * 2 + 60, (q) => soen(q, bred, hj)); const r = k * 0.47;
      const boelge = this.faerdig ? 1 : 0.3; for (let i = 0; i < o.facit.length; i++) { const x = ((i % o.n) - (o.n - 1) / 2) * k, y = (Math.floor(i / o.n) + 0.5) * k, p = o.facit[i]; if (p) { g.save(); g.translate(x, -y); plet(g, p, r); g.restore(); } const m = this.malet[i]; g.save(); g.translate(x + Math.sin(this.t * 2 + y * 0.04) * boelge * 3, y); g.scale(1, -1); if (m) { g.globalAlpha *= 0.86; const u = this.plet[i]; g.scale(u, u); plet(g, m, r); } else if (o.vist[i]) this.ring(g, i, r, () => box(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8, r * 0.3)); g.restore(); }
      g.save(); g.globalAlpha *= 0.55; for (let i = 0; i < 7; i++) { const y = 16 + i * (hj / 7.4), x = Math.sin(i * 2.3 + this.t * 0.5) * bred * 0.3, l = 24 + (i % 3) * 16; line(g, '#ffffff', 3.5, (q) => { q.moveTo(x - l, y); q.quadraticCurveTo(x, y + 4, x + l, y); }); } g.restore();
      if (this.faerdig) { g.save(); g.beginPath(); g.roundRect(-bred / 2, -hj, bred, hj * 2, 40); g.clip(); g.translate(lerp(-bred / 2 - 90, bred / 2 + 90, this.snur.v), H * 0.2 + 50); g.scale(0.8, 0.8); dyr(g, 'svane', { t: this.t, water: true, happy: true }); g.restore(); }
    }, { x: this.cx, y: cy, z: 10 }));
    o.facit.forEach((_, i) => { if (!o.vist[i] || o.givet[i]) return; const x = this.cx + ((i % o.n) - (o.n - 1) / 2) * k, y = (Math.floor(i / o.n) + 0.5) * k; this.plads(i, x, cy + y, k * 0.5, { x, y: cy - y }); });
  }
  /** Snefnugget: lodret og vandret spejl på én gang. */
  private bygSne() {
    const o = this.o, R = Math.min(286, (this.h - 250) / 2), k = R / 270, P = [[66, 66, 38], [166, 58, 36], [58, 166, 36], [152, 152, 34]].map((p) => p.map((v) => v * k)); this.cy = 84 + R; const F = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    this.own(this.add((g) => { g.rotate(this.snur.v * TAU); const z = 1 + Math.sin(this.snur.v * Math.PI) * 0.1; g.scale(z, z); sprite(g, 'spejl-fnug' + Math.round(R), R * 2 + 40, R * 2 + 50, (q) => fnug(q, R)); o.facit.forEach((_, i) => { const [sx, sy] = F[Math.floor(i / 4)], [x, y, r] = P[i % 4], m = this.malet[i]; g.save(); g.translate(sx * x, sy * y); if (m) { const u = this.plet[i]; g.scale(u, u); plet(g, m, r); } else if (i > 3) this.ring(g, i, r * 0.94); g.restore(); }); if (!this.faerdig) { const a = 0.5 + Math.sin(this.t * 3) * 0.2; g.globalAlpha *= a; line(g, '#ffd23f', 7, (q) => q.roundRect(-R * 0.93, -R * 0.93, R * 0.9, R * 0.9, 44)); } }, { x: this.cx, y: this.cy, z: 10 }));
    o.facit.forEach((_, i) => { if (o.givet[i]) return; const [sx, sy] = F[Math.floor(i / 4)], [x, y, r] = P[i % 4]; this.plads(i, this.cx + sx * x, this.cy + sy * y, r, { x: this.cx - x, y: this.cy - y }); });
  }
  private bygPalet() {
    const l = this.o.palet, n = l.length, dx = Math.min(122, (this.w - 270) / n), y = this.h - 82, W = dx * n + 40; this.own(this.add((g) => sprite(g, 'spejl-palet' + Math.round(W), W + 60, 190, (q) => { shadow(q, 0, 70, W * 0.52, 0.28); clay(q, box(-W / 2, -62, W, 128, 58), '#d9a066', -62, 66, 8); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * dx; clay(q, circle(x, 0, 49), '#fffaf4', -49, 49, 5); fill(q, circle(x, 2, 41), '#efe6f5'); } }), { x: this.cx, y, z: 20 }));
    this.poser = l.map((m, i) => {
      const hj = { x: this.cx + (i - (n - 1) / 2) * dx, y, scale: 1 }, node = this.own(this.add((g, q) => { if (this.valgt === i && !this.busy) { const u = 1 + Math.sin(this.t * 6) * 0.05; line(g, '#ffcb3a', 8, (v) => v.arc(0, 0, 45 * u, 0, TAU)); } if (q.scale > 1.05) fill(g, circle(0, 0, 41), 'rgba(255,255,255,.35)'); plet(g, m, 31); }, { x: hj.x, y, z: 32 + i, hitW: Math.min(104, dx), hitH: 118, tag: 'maling:' + i }), 1, 0.2 + i * 0.06);
      node.update = () => { if (this.valgt === i && !this.drags.size && !this.busy) node.y = hj.y - 8 - Math.abs(Math.sin(this.t * 3)) * 5; else if (!this.drags.size && this.valgt !== i && node.enabled && Math.abs(node.y - hj.y) < 16) node.y = hj.y; };
      const til = () => { Object.assign(node, { ...hj, rot: 0, scale: 0, enabled: true }); void this.tween(node, { scale: 1 }, 0.28, ease.back); }, find = (t: Target) => this.pladser.find((p) => this.maal.get(p) === t)!;
      node.drag = { home: hj, targets: () => (this.busy ? [] : this.pladser.filter((p) => !this.malet[p.i]).map((p) => { let t = this.maal.get(p); if (!t) this.maal.set(p, (t = { x: p.x, y: p.y, r: p.r * 1.35 })); return t; })), onPick: () => { this.valgt = i; }, accepts: (t) => ensM(this.lokal(m), this.o.facit[find(t).i]), onAccept: (t) => { const p = find(t); til(); this.maler(p, i); }, onReject: (t) => this.forkert(find(t), m) };
      return { m, n: node };
    });
  }
  private maal = new Map<Plads, Target>();
  /** Fra den måde, malingen vender på skærmen, til den måde, den vender på den malede side. */
  private lokal(m: Maling) { return this.o.type === 'soe' ? iVand(m) : m; }

  // ---- Fingre: vælg en farve, og tryk, eller træk den hen ----
  up(id: number, x: number, y: number, cancelled = false) {
    const d = this.drags.get(id), i = d ? this.poser.findIndex((p) => p.n === d.node) : -1;
    if (d && i >= 0 && !d.far) { this.drags.delete(id); d.node.z -= 1000; void this.sendHome(d.node, 0.15); this.idle = 0; if (!cancelled) { this.valgt = i; bell(523 + this.poser[i].m.c * 90, 0.25, 0, 0.5); } return; }
    super.up(id, x, y, cancelled);
  }
  private trykPaa(p: Plads) {
    if (this.busy || this.malet[p.i]) return; if (this.valgt < 0) { sfx.tick(); for (const q of this.poser) q.n.poke(6); return; } const m = this.poser[this.valgt].m; if (ensM(this.lokal(m), this.o.facit[p.i])) this.maler(p, this.valgt); else this.forkert(p, m);
  }
  private maler(p: Plads, i: number) {
    if (this.malet[p.i] || !this.wake) return; const m = this.o.facit[p.i]!; this.malet[p.i] = m; this.vis = null; this.idle = 0; p.n.enabled = false; const o = { v: 0.2 }, u = this.add(() => { this.plet[p.i] = o.v; }, { z: -1 }); void this.tween(o, { v: 1 }, 0.35, ease.back).then(() => { this.plet[p.i] = 1; u.dead = true; });
    sfx.plop(); bell([523, 587, 659, 698, 784, 880][m.c], 0.32, 0.03, 0.7); fx.sparkle(p.x, p.y, MAL[m.c], 9, 210); for (let j = 0; j < 5; j++) fx.emit({ x: p.x, y: p.y, vx: rand(150, -150), vy: rand(-40, -220), g: 700, life: 0.5, size: rand(15, 8), rot: 0, vr: 0, color: MAL[m.c], kind: 'drop' }); void i;
    if (this.pladser.every((q) => !this.o.facit[q.i] || this.malet[q.i])) { this.busy = true; this.right(p.x, p.y); void this.wait(0.3).then(() => this.wake?.()); }
  }
  /** Forkert: en stiplet streg over spejlet viser, hvilken plet der hører til. */
  private forkert(p: Plads, m: Maling) {
    const f = this.o.facit[p.i]; this.vis = { a: p.tvil, b: { x: p.x, y: p.y }, t: this.mistakes ? 3.4 : 2.2 }; tone(200, { to: 150, dur: 0.12, vol: 0.2 }); this.wrong(!f ? 'spejl.tom' : f.c === m.c && f.f !== this.lokal(m).f ? 'spejl.vej' : this.mistakes % 2 ? 'spejl.midt' : 'spejl.farve');
    if (this.mistakes > 1 && f) { const q = this.poser.find((r) => ensM(this.lokal(r.m), f)); if (q) void this.wait(0.8).then(() => { if (!this.busy) q.n.poke(9); }); }
  }

  // ---- Vælg den, der passer ----
  private bygKlip() {
    const o = this.o, s = Math.min(1.12, (this.h - 420) / 330), y0 = 92 + 160 * s; this.cy = y0; this.S = s; this.foldet.v = 0;
    // Dryp folder papiret og klipper; så er det op til hende at folde det ud i hovedet
    this.own(this.add((g) => { g.scale(s, s); sprite(g, 'klippebord', 560, 380, klippebord); foldeark(g, o.huller, o.fold, this.foldet.v); }, { x: this.cx, y: y0, z: 10 }), 1);
    void this.wait(0.55).then(async () => { sfx.whoosh(); await this.tween(this.foldet, { v: 1 }, 0.5, ease.inOut); if (o.fold > 1) { sfx.whoosh(); await this.tween(this.foldet, { v: 2 }, 0.5, ease.inOut); } for (let j = 0; j < o.huller.length; j++) { sfx.chop(); await this.tween(this.foldet, { v: 3 + j }, 0.12); await this.wait(0.14); } this.foldet.v = 9; });
    const n = o.ark.length, dx = Math.min(228, (this.w - 236) / n), k = Math.min(0.62, (dx - 34) / 300), y = this.h - 118; this.kort = o.ark.map((a, j) => { const q = this.own(this.add((g) => { fill(g, box(-dx / 2 + 10, -104 + 8, dx - 20, 206, 34), 'rgba(46,31,71,.18)'); clay(g, box(-dx / 2 + 8, -104, dx - 16, 206, 34), '#b7a3ea', -104, 102, 6); g.scale(k, k); ark(g, a.h, o.fold, 'a' + nh(a.h)); }, { x: this.cx + (j - (n - 1) / 2) * dx, y, z: 30 + j, hitW: dx - 14, hitH: 204, tag: 'ark:' + j }), 1, 0.9 + j * 0.1); q.onDown = () => this.vaelger(j); return { n: q, galt: a.galt }; });
  }
  private vaelger(j: number) {
    const c = this.kort[j], n = c.n; if (this.busy || !this.wake) return; const klip = this.o.type === 'klip';
    if (c.galt) { this.wrong(c.galt === 'farve' ? (klip ? 'spejl.antal' : 'spejl.farve') : this.mistakes % 2 ? 'spejl.midt' : 'spejl.drejet'); void this.tween(n, { rot: 0.07 }, 0.07).then(() => this.tween(n, { rot: -0.07 }, 0.12)).then(() => this.tween(n, { rot: 0 }, 0.08)); if (this.mistakes > 1) { n.enabled = false; void this.tween(n, { alpha: 0.35 }, 0.3, ease.out, 0.4); } return; }
    this.busy = true; for (const q of this.kort) { q.n.enabled = false; if (q !== c) void this.tween(q.n, { alpha: 0, y: this.h + 60 }, 0.4, ease.in, 0.2); } this.right(n.x, n.y - 40);
    if (klip) { void this.tween(n, { alpha: 0 }, 0.3); this.foldet.v = this.o.fold; void (async () => { this.faerdig = 1; await this.tween(this.foldet, { v: 0 }, 0.8, ease.inOut); sfx.magic(); this.wake?.(); })(); return; }
    n.z = 60; sfx.whoosh(); void this.tween(n, { x: this.cx + 124 * this.S, y: this.cy - 14, scale: 0.9, alpha: 0 }, 0.42, ease.inOut); void this.wait(0.36).then(() => { this.paa = this.o.facit; this.flap.v = 0.7; void this.tween(this.flap, { v: 1 }, 0.4, ease.back); sfx.snap(); fx.sparkle(this.cx + 130, this.cy, '#ffd75e', 18, 320); void this.wait(0.4).then(() => this.wake?.()); });
  }

  // ---- Når den er færdig ----
  private async fest(type: Type) {
    this.faerdig = 1; this.glad = true; sfx.magic();
    if (type === 'soe') { void this.after(say('spejl.vandfest')); await this.tween(this.snur, { v: 1 }, 2.4, ease.lin); return; }
    if (type === 'sne') { void this.after(say('spejl.snefest')); for (let i = 0; i < 26; i++) fx.emit({ x: this.cx + rand(260, -260), y: this.cy + rand(200, -260), vx: rand(60, -60), vy: rand(60, -20), life: rand(2, 1), size: rand(13, 6), color: '#ffffff', kind: 'snow' }); await this.tween(this.snur, { v: 1 }, 1.6, ease.inOut); await this.wait(0.3); return; }
    if (type === 'klip') { fx.sparkle(this.cx, this.cy, '#ff9ec4', 22, 380); await Promise.all([this.cheer(), this.wait(1)]); return; }
    // Vingerne folder sig sammen: de er helt ens. Så flyver den en runde og ud
    const f = this.flap, slaa = async (n: number, d: number) => { for (let i = 0; i < n; i++) { await this.tween(f, { v: 0.12 }, d, ease.inOut); await this.tween(f, { v: 1 }, d, ease.inOut); } };
    await this.tween(f, { v: 0.04 }, 0.4, ease.inOut); sfx.snap(); fx.sparkle(this.cx, this.cy - 60, '#ffd75e', 14, 260); await this.wait(0.25); await this.tween(f, { v: 1 }, 0.35, ease.back); void this.after(say(pick(['spejl.flyv', 'spejl.ens'] as const))); void slaa(9, 0.13); sfx.coo(); const s = pick([-1, 1]);
    await this.tween(f, { x: -s * 120, y: -30, r: -s * 0.16, s: 0.82 }, 0.55, ease.inOut); await this.tween(f, { x: s * 90, y: -70, r: s * 0.2, s: 0.66 }, 0.6, ease.inOut); for (let i = 0; i < 10; i++) fx.emit({ x: this.cx + f.x + rand(80, -80), y: this.cy + f.y + rand(60, -60), vy: 40, life: rand(1.3, 0.7), size: rand(15, 8), color: pick(MAL), kind: i % 2 ? 'star' : 'heart' }); await this.tween(f, { x: s * this.w * 0.62, y: -this.cy - 120, r: s * 0.5, s: 0.4 }, 0.8, ease.in); await quiet(this, 1.6);
  }

  // ---- Dryps tur: han maler én plet ----
  private async dryps(l: Line) {
    const ok = Math.random() < 0.38, p = pick(this.pladser.filter((q) => this.o.facit[q.i])), f = this.o.facit[p.i]!, i = ok ? this.poser.findIndex((q) => ensM(this.lokal(q.m), f)) : pick(this.poser.map((_, j) => j).filter((j) => !ensM(this.lokal(this.poser[j].m), f))), q = this.poser[i]; await this.wait(0.8); void this.ask('tur.nu', l); await this.wait(1); await quiet(this, 7); for (const r of this.poser) r.n.enabled = false; this.dryp.react('point', 2); this.valgt = i; sfx.pick();
    const n = this.add((g) => plet(g, q.m, 31), { x: q.n.x, y: q.n.y, z: 60 }); this.mine.push(n); await this.tween(n, { x: p.x, y: p.y, scale: p.r / 31 }, 0.55, ease.inOut); n.alpha = 0; this.malet[p.i] = this.lokal(q.m); this.plet[p.i] = 1; sfx.plop(); this.vis = { a: p.tvil, b: { x: p.x, y: p.y }, t: 4 };
    const d = (this.tur = new DrypTur(this, ok)); this.hint = nod(d); await d.judge(this.cx, this.h - 92); this.tur = this.hint = null; this.valgt = -1; for (const r of this.poser) r.n.enabled = true;
    if (ok) { p.n.enabled = false; this.pladser = this.pladser.filter((r) => r !== p); } else { this.malet[p.i] = null; sfx.pop(); fx.puff(p.x, p.y, MAL[q.m.c], 6); } this.busy = false; void this.ask(l);
  }

  update(dt: number) { if (this.busy && !this.tur) this.idle = 0; if (this.vis && (this.vis.t -= dt) <= 0) this.vis = null; }
  drawFront(g: G) {
    const v = this.vis; if (!v) return; const a = clamp(v.t * 2) * (0.7 + Math.sin(this.t * 7) * 0.3); g.save(); g.globalAlpha = a; g.setLineDash([4, 17]); g.lineDashOffset = -this.t * 40; line(g, '#ffb52e', 9, (q) => { q.moveTo(v.a.x, v.a.y); q.lineTo(v.b.x, v.b.y); }); g.setLineDash([]); for (const p of [v.a, v.b]) line(g, '#ffcb3a', 7, (q) => q.arc(p.x, p.y, 47, 0, TAU)); g.restore();
  }
  bot(): BotMove | null {
    if (this.tur) return this.tur.bot(); if (this.busy || !this.o || this.drags.size) return null; const P = (n: Node): Pt => ({ x: n.x, y: n.y }), klar = (n: Node) => n.enabled && n.scale > 0.85 && !this.tweens.some((t) => t.target === n);
    if (this.kort.length) { const a = this.kort.find((k) => !k.galt)!, b = this.kort.find((k) => k.galt && k.n.enabled); return klar(a.n) ? { tap: P(a.n), ...(b && { wrong: { tap: P(b.n) } }) } : null; }
    const p = this.pladser.find((q) => this.o.facit[q.i] && !this.malet[q.i]); if (!p) return null; const i = this.poser.findIndex((q) => ensM(this.lokal(q.m), this.o.facit[p.i])), a = this.poser[i], b = this.poser.find((q) => q !== a); if (!a || !klar(a.n)) return null;
    const w = b && klar(b.n) ? { wrong: { drag: [P(b.n), { x: p.x, y: p.y }] as [Pt, Pt] } } : {}; return this.valgt === i ? { tap: { x: p.x, y: p.y }, ...w } : p.i % 2 ? { tap: P(a.n), ...w } : { drag: [P(a.n), { x: p.x, y: p.y }], ...w };
  }
}
const shadowBlad = (g: G, f: number) => { if (!f) { g.save(); g.globalAlpha *= 0.12; fill(g, oval(0, 196, 190, 17), '#2e1f47'); g.restore(); } };

// ---- Papiret ----
const AP = 296, hulPath = (f: Hul['f'], r: number) => path((p) => { if (f === 'rund') p.arc(0, 0, r, 0, TAU); else if (f === 'hjerte') heartPath(p, r * 1.1); else { p.moveTo(0, -r * 1.05); p.lineTo(r * 1.02, r * 0.85); p.lineTo(-r * 1.02, r * 0.85); p.closePath(); } });
/** Hullets midte på et helt ark: folden er midt på. */
const hp = (h: Hul, fold: number): Pt => ({ x: h.x * 86, y: fold > 1 ? -108 + h.y * 72 : -92 + h.y * 92 });
function huller(g: G, l: Hul[], fold: number) { for (const h of l) { const p = hp(h, fold), r = fold > 1 ? 24 : 31; g.save(); g.translate(p.x, p.y); const f = new Path2D(); f.addPath(hulPath(h.f, r), new DOMMatrix([1, 0, 0, fold > 1 && h.y > 1 ? -1 : 1, 0, 0])); fill(g, f, '#8d78cf'); g.save(); g.clip(f); const s = new Path2D(); s.rect(-90, -90, 180, 180); s.addPath(f, new DOMMatrix([1, 0, 0, 1, 2, 6])); g.fillStyle = 'rgba(40,24,90,.4)'; g.fill(s, 'evenodd'); g.restore(); g.restore(); } }
function ark(g: G, l: Hul[], fold: number, key: string) { sprite(g, 'klip' + fold + key, AP + 30, AP + 36, (q) => { fill(q, box(-AP / 2 + 3, -AP / 2 + 9, AP, AP, 16), 'rgba(46,31,71,.25)'); clay(q, box(-AP / 2, -AP / 2, AP, AP, 16), '#ffd1e2', -AP / 2, AP / 2, 4); q.save(); q.setLineDash([10, 9]); line(q, 'rgba(214,96,146,.45)', 3, (v) => { v.moveTo(0, -AP / 2 + 6); v.lineTo(0, AP / 2 - 6); if (fold > 1) { v.moveTo(-AP / 2 + 6, 0); v.lineTo(AP / 2 - 6, 0); } }); q.restore(); huller(q, l, fold); }); }
/** Arket, mens det foldes: v 0 = fladt, 1 = foldet over midten, 2 = også foldet op, 3 og op = et hul mere for hvert klip. */
function foldeark(g: G, l: Hul[], fold: 1 | 2, v: number) {
  const vand = clamp(v), lod = fold > 1 ? clamp(v - 1) : 0, klippet = v > 2.9 ? Math.min(l.length, Math.floor(v) - 2) : v < 3 && v !== 0 ? 0 : 0, A = AP / 2, vist = l.slice(0, klippet), flad = v < 2.9 && v > 0;
  const side = (sx: number, sy: number) => { g.save(); g.scale(sx, sy); sprite(g, 'folde' + (sx > 0 ? 'h' : 'v') + (sy > 0 ? 'n' : 'o'), AP + 30, AP + 40, (q) => { q.save(); q.beginPath(); q.rect(-A - 14, -A - 14, A + 14, fold > 1 ? A + 14 : AP + 40); q.clip(); clay(q, box(-A, -A, AP, AP, 16), '#ffd1e2', -A, A, 4); q.restore(); }); g.restore(); };
  shadow(g, -A * 0.2 * vand, A * (1 - lod) + 10, 150 - 40 * vand, 0.25); const fx1 = Math.cos(vand * Math.PI), fy = Math.cos(lod * Math.PI);
  if (fold > 1) { side(1, -Math.max(-0.999, fy) || 0.01); if (Math.abs(fx1) > 0.02) side(-fx1, -fy || 0.01); } side(1, 1); if (Math.abs(fx1) > 0.02) { g.save(); if (vand > 0.5) g.globalAlpha *= 1; side(-fx1, 1); g.restore(); if (vand > 0.5) { g.save(); g.globalAlpha *= 0.25 * vand; fill(g, box(-A, -A, A, fold > 1 ? A : AP, [16, 0, 0, 16]), '#e3608f'); g.restore(); } }
  g.save(); if (vand > 0.98) { g.beginPath(); g.rect(-A - 5, -A - 5, A + 5, fold > 1 ? A + 5 : AP + 10); g.clip(); } const alle = vand > 0.98 ? vist.map((h) => ({ ...h, x: -h.x })) : !flad || v < 1.9 ? [] : []; huller(g, alle, fold); g.restore();
  if (vand > 0.98) { line(g, '#d6608f', 5, (q) => { q.moveTo(0, -A + 2); q.lineTo(0, fold > 1 ? -2 : A - 2); if (lod > 0.98) { q.moveTo(-A + 6, 0); q.lineTo(-2, 0); } }); }
}

/** Et grønt klippeunderlag med Dryps saks. */
function klippebord(g: G) {
  shadow(g, 0, 168, 250, 0.25); clay(g, box(-250, -166, 500, 332, 34), '#5cc2ae', -166, 166, 8); g.save(); g.globalAlpha = 0.3; for (let i = -4; i <= 4; i++) line(g, '#ffffff', 2, (q) => { q.moveTo(i * 50, -146); q.lineTo(i * 50, 146); if (Math.abs(i) < 3) { q.moveTo(-230, i * 56); q.lineTo(230, i * 56); } }); g.restore();
  g.translate(202, 60); for (const s of [-1, 1]) { g.save(); g.rotate(s * 0.2); clay(g, path((p) => { p.moveTo(-6, 0); p.lineTo(-2, -104); p.quadraticCurveTo(7, -108, 9, 0); p.closePath(); }), '#dfe6f2', -104, 0, 3); line(g, dark('#ff8a4a', 0.1), 12, (q) => q.ellipse(s * -4, 34, 15, 25, 0, 0, TAU)); line(g, '#ff9d5c', 7, (q) => q.ellipse(s * -4, 33, 15, 25, 0, 0, TAU)); g.restore(); } clay(g, circle(0, 0, 6), '#ffcb3a', -6, 6, 2);
}
// ---- Kulisserne ----
/** Haven: himmel, bløde bakker og store blomster. */
function haven(g: G, w: number, h: number) {
  wash(g, w, 0, h, '#a8def7', '#d9f2f4', '#fdf6dc'); glow(g, w * 0.8, h * 0.06, 260, '#fff6c4', 0.95); puff(g, w * 0.3, h * 0.13, 0.9); puff(g, w * 0.92, h * 0.24, 0.8); puff(g, 120, h * 0.27, 0.6); land(g, w, h, h * 0.56, 24, 2.2, 0.4, '#b4e3a0'); softTree(g, 60, h * 0.6, 0.9, '#7ccf86', 2); softTree(g, w - 40, h * 0.61, 1.05, '#6fc48a', 5); softTree(g, 176, h * 0.585, 0.6, '#8fd68c', 7); land(g, w, h, h * 0.7, 16, 1.6, 2, '#97d684'); tufts(g, w, h * 0.72, h, '#7cc46e', 60, 3); sprinkle(g, w, h * 0.74, h, ['#ffffff', '#ffe066', '#ffb3cc'], 46, 8); glow(g, (208 + w) / 2, h * 0.42, w * 0.4, '#ffffff', 0.75, 0.85);
  const r = seeded(4); for (let i = 0; i < 9; i++) { const x = i < 3 ? 26 + i * 74 : w - 20 - (i - 3) * 30, y = i < 3 ? h * 0.68 + r() * 20 : h * (0.75 + (i % 3) * 0.09); if (i >= 3 && x < w - 130) continue; g.save(); g.translate(x, y); flower(g, i, ['#ff8fba', '#ffcb3a', '#a877e6'][i % 3], 1.3 + r() * 0.5); g.restore(); } bloom(g, 12, h - 14, 12, '#ff9ec4');
}
/** Et maleri af en sø: himmel øverst og vand nederst. */
function soen(g: G, w: number, hj: number) {
  shadow(g, 0, hj + 16, w * 0.5, 0.25); clay(g, box(-w / 2 - 16, -hj - 16, w + 32, hj * 2 + 32, 52), '#ffffff', -hj - 16, hj + 16, 6); const p = box(-w / 2, -hj, w, hj * 2, 40); g.save(); g.clip(p); g.fillStyle = lin(g, -hj, 0, '#ffd9ea', '#fff1d6'); g.fillRect(-w / 2, -hj, w, hj); g.fillStyle = lin(g, 0, hj, '#8fd6f4', '#4fa9e6'); g.fillRect(-w / 2, 0, w, hj);
  for (const [s, a] of [[1, 1], [-1, 0.35]] as const) { g.save(); g.scale(1, s); g.globalAlpha = a; fill(g, blobs(-w * 0.42, -6, 70, -w * 0.3, 4, 60, w * 0.36, -2, 78, w * 0.48, 0, 60), '#bfe6b0'); g.save(); g.translate(-w * 0.43, -4); softTree(g, 0, 0, 0.75, '#7ccf86', 3); softTree(g, w * 0.87, 2, 0.85, '#6fc48a', 6); g.restore(); g.restore(); }
  fill(g, box(-w / 2, -7, w, 12, 0), '#e9d3a0'); fill(g, box(-w / 2, 4, w, 5, 0), 'rgba(255,255,255,.65)'); g.restore();
}
/** Et rundt, blåt vindue med frost og fire arme. */
function fnug(g: G, R: number) {
  shadow(g, 0, R + 8, R * 0.8, 0.28); const p = box(-R, -R, R * 2, R * 2, R * 0.34); clay(g, p, '#ffffff', -R, R, 8); const q = box(-R + 14, -R + 14, R * 2 - 28, R * 2 - 28, R * 0.29); g.save(); g.clip(q); g.fillStyle = lin(g, -R, R, '#6f86e8', '#a9b8f8'); g.fillRect(-R, -R, R * 2, R * 2); glow(g, 0, 0, R * 1.1, '#dfe6ff', 0.6);
  for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * TAU) / 4); line(g, 'rgba(255,255,255,.95)', 13, (v) => { v.moveTo(0, 0); v.lineTo(0, -R * 0.9); }); for (const y of [0.42, 0.68]) line(g, 'rgba(255,255,255,.95)', 9, (v) => { const s = R * 0.13; v.moveTo(-s, -R * y - s); v.lineTo(0, -R * y); v.lineTo(s, -R * y - s); }); g.restore(); } const r = seeded(6); for (let i = 0; i < 40; i++) fill(g, circle((r() - 0.5) * R * 2, (r() - 0.5) * R * 2, 1.5 + r() * 2.5), 'rgba(255,255,255,.55)'); g.restore(); clay(g, circle(0, 0, 21), '#ffffff', -21, 21, 3);
}
