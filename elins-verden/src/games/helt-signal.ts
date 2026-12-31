import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx, heartPath, starPath } from '../engine/particles';
import { box, circle, clay, fill, gloss, line, live, oval, path, shadow, sprite } from '../art/kit';
import { glow, lin } from '../art/envs';
import { sprite2 } from '../art/places';
import { icon } from '../art/icons';
import { dyr, type DyrId } from '../art/dyr';
import { bell, say, sfx, speaking, tone, type Line } from '../engine/audio';
import { TAU, alpha, clamp, dark, ease, lerp, light, pick, rand, sample, seeded, shuffle } from '../engine/util';
import { nyt, opgave, store, type Typer } from '../store';
import { word, type WordId } from '../words';
import { DrypTur } from './dryptur';
import { nod, quiet } from './rim';

export type Slags = 'raek' | 'mangler' | 'hvor' | 'besked' | 'bagl' | 'byt';
export const TYPER: Typer<Slags> = { raek: [1, 8], mangler: [1, 5], hvor: [2, 7], besked: [3, 8], bagl: [4, 8], byt: [4, 8] };
/** Så meget skal huskes: [begynder med, ender med] for rækkerne, ellers antal ting. */
export const SVAER = {
  raek: [[2, 3], [2, 3], [3, 4], [3, 4], [3, 5], [4, 5], [4, 6], [5, 7]], bagl: [[2, 2], [2, 2], [2, 2], [2, 3], [2, 3], [3, 4], [3, 4], [4, 5]], knapper: [3, 4, 4, 4, 5, 5, 6, 6],
  mangler: [3, 4, 5, 6, 7, 7, 7, 7], byt: [4, 4, 4, 4, 5, 6, 7, 8], besked: [2, 2, 2, 3, 3, 4, 4, 5], doere: [3, 4, 4, 5, 6, 6, 6, 6],
};
/** En tilfældig række uden den samme knap tre gange i træk. */
export function lavRaek(n: number, knapper: number): number[] { const r: number[] = []; while (r.length < n) { const v = Math.floor(Math.random() * knapper); if (r.length > 1 && r[r.length - 1] === v && r[r.length - 2] === v) continue; if (r.length === 1 && n < 4 && r[0] === v) continue; r.push(v); } return r; }

const KNAP = [{ c: '#ff5f5f', f: 0, n: 262 }, { c: '#ffc62e', f: 1, n: 330 }, { c: '#45b95c', f: 2, n: 392 }, { c: '#3f8ef0', f: 3, n: 523 }, { c: '#b07cf0', f: 4, n: 659 }, { c: '#ff8f4a', f: 5, n: 784 }];
const TING: WordId[] = ['hat', 'is', 'bog', 'sol', 'krone', 'fisk', 'noegle', 'aeble', 'banan', 'ballon', 'blomst', 'ring', 'sko', 'gave', 'lampe', 'kugle', 'stjerne', 'hjerte', 'sok', 'robot', 'mus', 'tog', 'bus', 'krukke', 'dukke', 'svampe', 'maane', 'ugle', 'broed', 'stol'];
const VEN = ['kat', 'kanin', 'hund', 'robot'] as const, HELTE: DyrId[] = ['superkat', 'superkanin', 'superbamse'], FIG: Record<string, DyrId> = { kat: 'killing', kanin: 'kanin', hund: 'hund', robot: 'robot' };
interface Knap { i: number; node: Node; lys: number; tryk: number }
interface Tingen { w: WordId; node: Node; lys: number; hop: number; vaek: number }
interface Skab { ven: (typeof VEN)[number] | null; node: Node; aaben: number; plads: number; fundet: boolean; hop: number }

/** Signalrummet: husk lys og toner, ting på bordet, hvem der gemmer sig, og en besked midt i sæbeboblerne. */
export class Signal extends Game {
  id = 'helt' as const; rounds = 4; maxLevel = 8; need = 2; canTurn = true;
  private slags: Slags = 'raek'; private klar = false; private slut: (() => void) | null = null; private tur: DrypTur | null = null; private viser = false;
  private knapper: Knap[] = []; private raek: number[] = []; private laengde = 0; private nr = 0; private fejl = 0; private igen = false;
  private T: Tingen[] = []; private valg: Tingen[] = []; private facit: number[] = []; private moerkt = 0; private lister: { w: WordId; k: number }[] = []; private skabe: Skab[] = []; private soeg: (typeof VEN)[number] | null = null; private soegK = 0; private bobler: { x: number; y: number; r: number; k: number; f: number; c: string; node: Node }[] = [];
  private bakke: { y: number; w: number; h: number } | null = null; private bakkeK = 0;
  private helt: { id: DyrId; t: number } | null = null; private puls = 0;
  private get x0() { return 226; } private get mx() { return (this.x0 + this.w - 30) / 2; } private get gulv() { return this.h * 0.585; }

  setup() { this.add((g) => this.skaerm(g), { z: 8 }); this.add((g) => this.nat(g), { z: 300 }); }
  private ryd() { for (const n of [...this.knapper, ...this.T, ...this.valg, ...this.skabe, ...this.bobler].map((q) => q.node)) { n.enabled = false; void this.tween(n, { scale: 0 }, 0.22, ease.in).then(() => { n.dead = true; }); } this.knapper = []; this.T = []; this.valg = []; this.skabe = []; this.bobler = []; this.lister = []; this.soeg = null; this.facit = []; void this.tween(this, { bakkeK: 0 } as Partial<Record<keyof this, number>>, 0.2, ease.in); }
  /** Barnet må først svare, når det er vist færdigt. Så længe står hjælpens ur stille. */
  update(dt: number) {
    if (!this.klar && !this.tur) this.idle = 0; for (const k of this.knapper) { k.lys = Math.max(0, k.lys - dt * 2.6); k.tryk = Math.max(0, k.tryk - dt * 5); } for (const q of [...this.T, ...this.valg]) { q.hop = Math.max(0, q.hop - dt * 1.8); q.lys = Math.max(0, q.lys - dt * 0.7); } for (const s of this.skabe) s.hop = Math.max(0, s.hop - dt * 2); this.puls = Math.max(0, this.puls - dt);
    if (this.helt && (this.helt.t += dt * 0.42) > 1) this.helt = null;
    for (const b of this.bobler) { b.x += Math.sin(this.t * 0.9 + b.f) * 26 * dt; b.y += Math.cos(this.t * 0.7 + b.f * 2) * 20 * dt; b.node.x = b.x; b.node.y = b.y; }
  }
  async round(i: number) {
    const lv = this.level, s = (this.slags = this.turn ? 'raek' : opgave('helt.signal', TYPER, lv)); this.klar = false; this.fejl = 0; this.making = { k: 'signal', who: pick(VEN), thing: pick(['kappe', 'maske', 'krone']), c: pick(['roed', 'blaa', 'gul', 'groen']) }; this.treat = null; this.hint = () => { if (this.tur) return nod(this.tur)(); const m = this.bot(); return m && 'tap' in m ? { from: m.tap } : null; };
    const done = new Promise<void>((r) => (this.slut = r)), hej = !i && (store.plays['helt.signal'] ?? 1) <= 2; if (hej) { void say('helt.r.hej'); await this.wait(0.4); await quiet(this, 5); }
    if (s === 'raek' || s === 'bagl') await this.lysraek(s, lv); else if (s === 'mangler' || s === 'byt') await this.bordet(s, lv, 0); else if (s === 'hvor') await this.gemmeleg(lv); else await this.beskeden(lv);
    await done; this.klar = false; this.hint = null; await this.kommer(i);
  }
  /** Signalet når frem: en helt suser forbi vinduet. */
  private async kommer(i: number) { await this.wait(0.25); this.right(this.mx, this.gulv - 60); this.helt = { id: HELTE[(i + Math.floor(this.t)) % 3], t: 0 }; sfx.whoosh(); this.ryd(); void this.wait(0.7).then(() => sfx.fanfare()); await Promise.all([this.after(say(i % 2 ? pick(['yes1', 'yes3', 'yes4'] as const) : 'helt.r.sendt')), this.wait(1.9)]); }

  // ---- Lys og toner ----
  private async lysraek(s: 'raek' | 'bagl', lv: number) {
    const n = SVAER.knapper[lv - 1], [a, z] = this.turn ? [Math.min(4, 2 + Math.floor(lv / 3)), 0] : SVAER[s][lv - 1]; this.raek = lavRaek(this.turn ? a : z, n); this.laengde = a; const dx = Math.min(178, (this.w - this.x0 - 40) / n);
    this.knapper = Array.from({ length: n }, (_, i) => { const u = i - (n - 1) / 2, k: Knap = { i, node: null!, lys: 0, tryk: 0 }; k.node = this.add((g) => this.tegnKnap(g, k), { x: this.mx + u * dx, y: this.h * 0.775 + u * u * 9, z: 30, scale: 0, hitW: Math.min(150, dx - 4), hitH: 160, tag: 'knap:' + i }); k.node.onDown = () => this.trykKnap(k); void this.tween(k.node, { scale: Math.min(1, dx / 160) }, 0.4, ease.back, i * 0.07); return k; });
    await this.wait(0.55); if (this.turn) return this.drypsTur(); void say(s === 'bagl' ? 'helt.r.bag' : 'helt.r.raek'); await quiet(this, 5); await this.vis();
  }
  /** Spiller rækken. Efter fejl går det langsommere, og de rigtige bliver ved med at stå på skærmen. */
  private async vis(...foerst: Line[]) {
    this.klar = false; this.viser = true; this.nr = 0; if (foerst.length) { void say(...foerst); await quiet(this, 5); } await this.wait(0.3); const v = this.raek.slice(0, this.laengde), d = this.fejl ? 0.78 : 0.62;
    for (const [i, k] of v.entries()) { this.nr = i + 1; this.taend(this.knapper[k]); await this.wait(d); } await this.wait(0.15); this.nr = 0; this.viser = false; this.klar = true; if (!speaking) void this.ask(this.slags === 'bagl' ? 'helt.r.dinbag' : 'helt.r.din'); this.prompt = [this.slags === 'bagl' ? 'helt.r.dinbag' : 'helt.r.din'];
  }
  repeat() { if (!this.tur && (this.slags === 'raek' || this.slags === 'bagl') && this.knapper.length) { if (this.klar) void this.vis('helt.r.igen'); } else super.repeat(); }
  private taend(k: Knap) { k.lys = 1; k.tryk = 1; bell(KNAP[k.i].n, 0.5, 0, 0.7); fx.sparkle(k.node.x, k.node.y - 20, KNAP[k.i].c, 5, 150); }
  private get facitRaek() { const v = this.raek.slice(0, this.laengde); return this.slags === 'bagl' ? v.reverse() : v; }
  private trykKnap(k: Knap) {
    if (!this.klar) { if (!this.viser) k.tryk = 1; return; } const f = this.facitRaek; this.taend(k); this.idle = 0; if (speaking) void say();
    if (f[this.nr] !== k.i) { this.fejl++; this.nr = 0; this.klar = false; this.igen = true; void this.wait(0.45).then(() => { this.wrong(this.slags === 'bagl' ? 'helt.r.bagfejl' : 'helt.r.igen'); return quiet(this, 5); }).then(() => { if (this.mistakes > 2 && this.laengde > 2) this.laengde--; return this.vis(); }); return; }
    if (++this.nr < f.length) return; this.klar = false; const vid = this.slags === 'bagl' ? SVAER.bagl[this.level - 1]?.[1] ?? 3 : this.raek.length;
    if (this.laengde < Math.min(vid, this.raek.length) && !(this.igen && this.fejl > 2)) { this.laengde++; void this.wait(0.35).then(() => { sfx.yes(this.laengde); this.puls = 1; return this.wait(0.7); }).then(() => this.vis('helt.r.mere')); } else { this.igen = false; void this.wait(0.3).then(() => this.slut?.()); }
  }
  /** Dryps tur: han gentager rækken, tit med en fejl, og barnet dømmer. */
  private async drypsTur() {
    void say('tur.nu'); await quiet(this, 5); this.viser = true; for (const [i, k] of this.raek.entries()) { this.nr = i + 1; this.taend(this.knapper[k]); await this.wait(0.66); } this.nr = 0; await this.wait(0.7);
    const ok = Math.random() < 0.4, fejl = ok ? -1 : Math.floor(rand(this.raek.length)), svar = this.raek.map((v, i) => (i === fejl ? pick(this.knapper.map((q) => q.i).filter((q) => q !== v)) : v)); this.dryp.react('point', 3);
    for (const [i, k] of svar.entries()) { this.nr = i + 1; const n = this.knapper[k].node; fx.emit({ x: this.host.x + 40, y: this.host.y - 160, vx: (n.x - this.host.x - 40) / 0.35, vy: (n.y - this.host.y + 160) / 0.35, life: 0.36, size: 26, color: '#fffaf0', kind: 'star', drag: 1 }); await this.wait(0.34); this.taend(this.knapper[k]); await this.wait(0.5); } this.viser = false; this.nr = 0;
    this.tur = new DrypTur(this, ok); await this.tur.judge(this.mx, this.gulv - 130); this.tur = null; if (ok) { this.slut?.(); return; } this.laengde = this.raek.length; await this.vis();
  }

  // ---- Tingene på bordet ----
  private saet(w: WordId, x: number, y: number, s: number, i: number, tag: string, f: (q: Tingen) => void): Tingen { const q: Tingen = { w, node: null!, lys: 0, hop: 0, vaek: 0 }; q.node = this.add((g) => this.tegnTing(g, q, tag), { x, y, z: 30, scale: 0, hitW: 124, hitH: 130, tag: tag + ':' + w }); q.node.onDown = () => f(q); void this.tween(q.node, { scale: s }, 0.4, ease.back, i * 0.07); return q; }
  private pladser(n: number, y = this.gulv + (this.slags === 'byt' ? 92 : n > 5 ? 30 : 44)): Pt[] { const to = n > 5, A = to ? Math.ceil(n / 2) : n, b = this.w - this.x0 - 90; return Array.from({ length: n }, (_, i) => { const r = to && i >= A ? 1 : 0, c = r ? n - A : A, j = r ? i - A : i, dx = Math.min(166, b / c); return { x: this.mx + (j - (c - 1) / 2) * dx, y: y + (to ? (r ? 70 : -70) : 0) }; }); }
  private async bordet(s: 'mangler' | 'byt', lv: number, gang: number) {
    const n = SVAER[s][lv - 1] + (gang && s === 'mangler' ? 1 : 0), ws: WordId[] = []; while (ws.length < n + 3) { const w = nyt('helt.signal.ting', TING); if (!ws.includes(w)) ws.push(w); } const P = this.pladser(n), ys = P.map((p) => p.y), xs = P.map((p) => p.x); this.bakke = { y: (Math.min(...ys) + Math.max(...ys)) / 2, w: Math.round(Math.max(...xs) - Math.min(...xs) + 166), h: Math.round(Math.max(...ys) - Math.min(...ys) + 158) }; void this.tween(this, { bakkeK: 1 } as Partial<Record<keyof this, number>>, 0.35, ease.back);
    this.T = P.map((p, i) => this.saet(ws[i], p.x, p.y, n > 5 ? 0.92 : 1.02, i, 'ting', (q) => this.trykTing(q))); await this.wait(0.3); void say('helt.r.kig'); for (const q of this.T) { q.hop = 1; await this.wait(0.24); } await quiet(this, 4); await this.wait(0.9 + n * 0.3);
    sfx.night(); await this.tween(this, { moerkt: 1 } as Partial<Record<keyof this, number>>, 0.5); await this.wait(0.35);
    if (s === 'mangler') {
      const v = this.T.splice(Math.floor(Math.random() * n), 1)[0]; v.node.enabled = false; v.node.dead = true; if (lv > 3) { const ny = shuffle(this.pladser(n - 1)); this.T.forEach((q, i) => Object.assign(q.node, ny[i])); } this.vaekW = v.w; sfx.whoosh();
      const c = shuffle([v.w, ...ws.slice(n, n + (lv > 2 ? 2 : 1)), ...sample(this.T.map((q) => q.w), 1)]); await this.tween(this, { moerkt: 0 } as Partial<Record<keyof this, number>>, 0.5); this.valg = c.map((w, i) => this.saet(w, this.mx + (i - (c.length - 1) / 2) * 158, this.h - 92, 0.96, i, 'svar', (q) => void this.svar(q, v.w, P, gang))); await this.wait(0.35); this.klar = true; void this.ask('helt.r.mangler');
    } else {
      const [a, b] = sample(this.T.map((_, i) => i), 2), A = this.T[a].node, B = this.T[b].node, p = { x: A.x, y: A.y }; A.x = B.x; A.y = B.y; B.x = p.x; B.y = p.y; this.facit = [a, b]; sfx.whoosh(); await this.wait(0.3); await this.tween(this, { moerkt: 0 } as Partial<Record<keyof this, number>>, 0.5); this.klar = true; void this.ask('helt.r.byt');
    }
  }
  private async svar(q: Tingen, facit: WordId, P: Pt[], gang: number) {
    if (!this.klar) return;
    if (q.w !== facit) { q.hop = 1; const her = this.T.find((o) => o.w === q.w); if (her) { her.hop = 1; her.lys = 1; } this.wrong(her ? 'helt.r.her' : 'helt.r.aldrig'); q.node.enabled = false; void this.tween(q.node, { alpha: 0.35 }, 0.3); if (this.mistakes > 2) this.idle = 9; return; }
    this.klar = false; sfx.yes(gang * 2); fx.sparkle(q.node.x, q.node.y, '#ffe27a', 12, 240); const fri = P.find((p) => !this.T.some((o) => Math.hypot(o.node.x - p.x, o.node.y - p.y) < 40)) ?? P[0]; void say(word(q.w)); for (const o of this.valg) if (o !== q) void this.tween(o.node, { scale: 0 }, 0.25, ease.in).then(() => { o.node.dead = true; }); this.valg = []; q.node.z = 40; this.T.push(q); await this.tween(q.node, { x: fri.x, y: fri.y, rot: TAU }, 0.6, ease.inOut); q.node.rot = 0; for (const o of this.T) { o.hop = 1; await this.wait(0.06); } await this.wait(0.7);
    if (!gang) { const m = this.mistakes; this.ryd(); await this.wait(0.35); await this.bordet('mangler', this.level, 1); this.mistakes = m; } else this.slut?.();
  }
  private trykTing(q: Tingen) {
    q.hop = 1; if (!this.klar || this.slags !== 'byt') { if (this.klar) void say(word(q.w)); else sfx.tap(); return; } const i = this.T.indexOf(q); if (q.vaek) return;
    if (!this.facit.includes(i)) { this.wrong('helt.r.stod'); if (this.mistakes > 1) { const a = this.T[this.facit.find((f) => !this.T[f].vaek)!]; a.lys = 1; a.hop = 1; } if (this.mistakes > 2) this.idle = 9; return; }
    q.vaek = 1; sfx.pick(); q.lys = 9; fx.sparkle(q.node.x, q.node.y, '#ffe27a', 10, 200); void say(word(q.w)); if (this.facit.some((f) => !this.T[f].vaek)) return;
    this.klar = false; void (async () => { await this.wait(0.45); const [a, b] = this.facit.map((f) => this.T[f].node), pa = { x: a.x, y: a.y }, pb = { x: b.x, y: b.y }; sfx.whoosh(); a.z = 42; void this.tween(a, { ...pb, rot: TAU }, 0.6, ease.inOut); await this.tween(b, { ...pa, rot: -TAU }, 0.6, ease.inOut); a.rot = b.rot = 0; for (const o of this.T) o.hop = 1; await this.wait(0.5); this.slut?.(); })();
  }

  // ---- Skabene ----
  private async gemmeleg(lv: number) {
    const n = SVAER.doere[lv - 1], v = shuffle(VEN).slice(0, lv < 3 ? 2 : lv < 5 ? 3 : 4), dx = Math.min(170, (this.w - this.x0 - 40) / n), hos = sample(Array.from({ length: n }, (_, i) => i), v.length), X = (p: number) => this.mx + (p - (n - 1) / 2) * dx, y = this.h * 0.8;
    this.skabe = Array.from({ length: n }, (_, i) => { const s: Skab = { ven: hos.includes(i) ? v[hos.indexOf(i)] : null, node: null!, aaben: 0, plads: i, fundet: false, hop: 0 }; s.node = this.add((g) => this.tegnSkab(g, s, i), { x: X(i), y, z: 30 + i, scale: 0, hitW: Math.min(142, dx - 2), hitH: 270, hitY: -130, tag: 'skab:' + i }); s.node.onDown = () => void this.aabn(s); void this.tween(s.node, { scale: Math.min(1, dx / 152) }, 0.4, ease.back, i * 0.06); return s; });
    await this.wait(0.6); void say('helt.r.gem'); await quiet(this, 3); for (const i of hos) { const s = this.skabe[i]; sfx.creak(); await this.tween(s, { aaben: 1 }, 0.3, ease.back); s.hop = 1; await this.after(say(`helt.${s.ven}` as Line)); await this.wait(0.35); await this.tween(s, { aaben: 0 }, 0.25, ease.in); sfx.snap(); await this.wait(0.15); }
    // Fra femte niveau bytter skabene plads for øjnene af hende
    if (lv > 4) { void say('helt.r.flyt'); await quiet(this, 4); for (let b = 0; b < lv - 3; b++) { const [a, c] = b % 2 ? sample(this.skabe, 2) : [this.skabe[hos[b % hos.length]], pick(this.skabe.filter((s) => s !== this.skabe[hos[b % hos.length]]))], pa = a.plads, pc = c.plads; a.plads = pc; c.plads = pa; sfx.whoosh(); a.node.z = 60; const op = (s: Skab, r: number, fra: number, til: number) => this.tween({ k: 0 }, {}, 0.001).then(async () => { const o = { k: 0 }; const f = s.node.update; s.node.update = () => { s.node.x = lerp(X(fra), X(til), o.k); s.node.y = y + Math.sin(o.k * Math.PI) * r; }; await this.tween(o, { k: 1 }, 0.85, ease.inOut); s.node.x = X(til); s.node.y = y; s.node.update = f; }); await Promise.all([op(a, 40, pa, pc), op(c, -46, pc, pa)]); a.node.z = 31; await this.wait(0.15); } }
    await this.sporg();
  }
  private async sporg() { const f = this.skabe.filter((s) => s.ven && !s.fundet); if (!f.length || this.skabe.filter((s) => s.fundet).length >= (this.level < 3 ? 2 : 3)) { this.slut?.(); return; } this.soeg = pick(f).ven; this.soegK = 0; void this.tween(this, { soegK: 1 } as Partial<Record<keyof this, number>>, 0.35, ease.back); this.klar = true; void this.ask('helt.r.find', `helt.${this.soeg}` as Line); }
  private async aabn(s: Skab) {
    if (!this.klar || s.fundet) { s.hop = 1; sfx.tick(); return; } this.klar = false; sfx.creak(); await this.tween(s, { aaben: 1 }, 0.25, ease.back);
    if (s.ven === this.soeg) { s.fundet = true; s.hop = 1; sfx.yes(this.skabe.filter((q) => q.fundet).length * 2); fx.hearts(s.node.x, s.node.y - 170, 6); await this.wait(0.9); return this.sporg(); }
    s.hop = 1; this.wrong(...(s.ven ? ['helt.r.hov', `helt.${s.ven}`] as Line[] : ['helt.r.tom'] as Line[])); await this.wait(1.1); await this.tween(s, { aaben: 0 }, 0.25, ease.in); if (this.mistakes > 1) { const r = this.skabe.find((q) => q.ven === this.soeg)!; r.hop = 1; } if (this.mistakes > 2) this.idle = 9; this.klar = true;
  }

  // ---- Beskeden ----
  private async beskeden(lv: number) {
    const n = SVAER.besked[lv - 1], ws: WordId[] = [], m = Math.min(8, n + (lv < 4 ? 2 : 3)); while (ws.length < m) { const w = nyt('helt.signal.ting', TING); if (!ws.includes(w)) ws.push(w); } const b = ws.slice(0, n);
    void say('helt.r.besked'); await quiet(this, 5); for (const w of b) { const l = { w, k: 0 }; this.lister.push(l); sfx.pop(); void this.tween(l, { k: 1 }, 0.35, ease.back); await this.after(say(word(w))); await this.wait(0.45); } await this.wait(0.9); for (const l of this.lister) void this.tween(l, { k: 0 }, 0.3, ease.in); await this.wait(0.4); this.lister = [];
    // Noget sjovt imellem, så beskeden skal holdes i hovedet
    void this.ask('helt.r.bobler'); const cs = ['#ff9fc4', '#9fe0ff', '#fff0a0', '#c9b0ff', '#b0f0c0']; this.bobler = Array.from({ length: 4 + Math.min(4, lv - 2) }, (_, i) => { const o = { x: this.x0 + 60 + ((i * 0.618) % 1) * (this.w - this.x0 - 150), y: 170 + ((i * 0.37) % 1) * (this.h - 380), r: 52 + (i % 3) * 8, k: 0, f: i * 2, c: cs[i % 5], node: null! as Node }; o.node = this.add((g) => this.boble(g, o), { x: o.x, y: o.y, z: 200, scale: 0, hitW: 124, hitH: 124, tag: 'boble:' + i }); o.node.onDown = () => this.prik(o); void this.tween(o.node, { scale: 1 }, 0.5, ease.back, i * 0.1); return o; }); this.klar = true;
    await new Promise<void>((r) => (this.tomt = r)); this.klar = false; await this.wait(0.5); this.facit = b.map((_, i) => i); this.nr = 0; this.lister = b.map((w) => ({ w, k: 0 }));
    const P = this.pladser(m, this.h * 0.72); this.valg = shuffle(ws).map((w, i) => this.saet(w, P[i].x, P[i].y + 20, m > 5 ? 0.9 : 1, i, 'svar', (q) => this.husk(q, b))); await this.wait(0.4); this.klar = true; void this.ask('helt.r.hvad');
  }
  private tomt: (() => void) | null = null;
  private prik(o: Signal['bobler'][number]) { if (o.k) return; o.k = 1; sfx.pop(); tone(500 + this.bobler.filter((b) => b.k).length * 90, { dur: 0.15, vol: 0.2 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; fx.emit({ x: o.x + Math.cos(a) * o.r, y: o.y + Math.sin(a) * o.r, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, g: 200, life: 0.5, size: 16, color: o.c, kind: 'drop' }); } o.node.dead = true; if (this.bobler.every((b) => b.k)) { this.bobler = []; this.tomt?.(); this.tomt = null; } }
  private husk(q: Tingen, b: WordId[]) {
    if (!this.klar || q.vaek) return; const i = b.indexOf(q.w); q.hop = 1;
    if (i !== this.nr) { this.wrong(i < 0 ? 'helt.r.ikkemed' : 'helt.r.foer'); if (i < 0) { q.node.enabled = false; void this.tween(q.node, { alpha: 0.35 }, 0.3); } if (this.mistakes > 1) { const r = this.valg.find((o) => o.w === b[this.nr])!; r.lys = 1; r.hop = 1; } if (this.mistakes > 2) this.idle = 9; return; }
    q.vaek = 1; const l = this.lister[this.nr], p = this.listeplads(this.nr++), n = q.node; n.enabled = false; n.z = 210; sfx.yes(this.nr); void say(word(q.w)); void this.tween(n, { x: p.x, y: p.y, scale: 0.75 }, 0.42, ease.inOut).then(() => { l.k = 1; n.dead = true; fx.sparkle(p.x, p.y, '#ffe27a', 8, 160); }); if (this.nr < b.length) return; this.klar = false; void this.wait(1.1).then(() => this.slut?.());
  }
  private listeplads(i: number): Pt { const n = this.lister.length; return { x: this.mx + (i - (n - 1) / 2) * Math.min(138, 660 / n), y: this.h * 0.3 }; }

  // ---- Tegning ----
  drawBack(g: G) {
    sprite2(g, 'sibag', this.w, this.h, (q) => rummet(q, this.w, this.h, this.x0, this.mx, this.gulv)); const t = this.t;
    for (let i = 0; i < 7; i++) { const on = Math.sin(t * (1.4 + i * 0.3) + i * 2) > 0.2; if (on) glow(g, 44 + (i % 4) * 34, 232 + Math.floor(i / 4) * 44, 20, ['#ff7a7a', '#ffe27a', '#8ff0a0', '#8fd0ff'][i % 4], 0.9); }
    if (this.helt) { const h = this.helt, u = h.t, x = lerp(this.x0 - 60, this.w + 120, u), y = this.h * 0.3 - Math.sin(u * Math.PI) * 60 + Math.sin(t * 5) * 6; g.save(); g.beginPath(); g.roundRect(this.x0 + 24, 86, this.w - this.x0 - 78, this.h * 0.42 - 14, 40); g.clip(); for (let i = 1; i < 6; i++) { g.save(); g.globalAlpha = 0.5 - i * 0.08; g.translate(x - i * 34, y - 50); g.rotate(t * 3 + i); starPath(g, 20 - i * 2); g.fillStyle = '#ffe27a'; g.fill(); g.restore(); } g.translate(x, y); g.rotate(0.35); dyr(g, h.id, { t, happy: true, open: 0.6, air: true }); g.restore(); }
  }
  /** Det, der står på den store rude: rækkens lamper, beskeden, eller hvem hun leder efter. */
  private skaerm(g: G) {
    if (this.bakke) { const b = this.bakke, W = b.w, H = b.h; g.save(); g.translate(this.mx, b.y); g.scale(this.bakkeK, this.bakkeK); sprite(g, `sibakke${W}|${H}`, W + 60, H + 70, (q) => { shadow(q, 0, H / 2 + 6, W * 0.5, 0.35); clay(q, box(-W / 2, -H / 2, W, H, 44), '#ffcb3a', -H / 2, H / 2, 7); fill(q, box(-W / 2 + 13, -H / 2 + 13, W - 26, H - 26, 34), '#4a4fae'); }); g.restore(); }
    const s = this.slags, y = this.h * 0.3; if ((s === 'raek' || s === 'bagl') && this.knapper.length && !this.helt) {
      const n = this.laengde, dx = Math.min(74, 620 / n), bag = s === 'bagl', W = n * dx + 60; g.save(); g.translate(this.mx, y); fill(g, box(-W / 2, -46, W, 92, 46), 'rgba(16,20,58,.6)'); g.strokeStyle = this.viser ? '#ffe27a' : '#8fd0ff'; g.lineWidth = 4; g.stroke(box(-W / 2, -46, W, 92, 46));
      for (let i = 0; i < n; i++) { const j = this.viser || !bag ? i : n - 1 - i, on = this.viser ? i < this.nr : i < this.nr, x = (j - (n - 1) / 2) * dx, r = 19 + (this.puls && i === n - 1 ? Math.sin(this.puls * 12) * 4 : 0), k = this.viser ? this.raek[i] : this.facitRaek[i], hj = this.fejl > 1 && !this.viser && this.klar; if (on || hj) { glow(g, x, 0, 40, KNAP[k].c, on ? 0.8 : 0.3); g.save(); g.globalAlpha *= on ? 1 : 0.4; clay(g, circle(x, 0, r), KNAP[k].c, -r, r, 4); g.translate(x, 0); g.scale(0.36, 0.36); motiv(g, KNAP[k].f, '#fffaf0'); g.restore(); } else clay(g, circle(x, 0, r - 3), '#5a68b0', -r, r, 3); }
      // Pilen viser, hvilken vej der skal svares
      if (!this.viser) { const d = bag ? -1 : 1, m = Math.sin(this.t * 4) * 7; g.translate(d * (W / 2 + 40) + d * m, 0); g.scale(d, 1); clay(g, path((q) => { q.moveTo(-24, -13); q.lineTo(2, -13); q.lineTo(2, -30); q.lineTo(32, 0); q.lineTo(2, 30); q.lineTo(2, 13); q.lineTo(-24, 13); q.closePath(); }), bag ? '#ff8fba' : '#ffcb3a', -30, 30, 4); } g.restore();
    }
    if (s === 'besked') this.lister.forEach((l, i) => { const p = this.listeplads(i); g.save(); g.translate(p.x, p.y); sprite(g, 'siplads', 130, 130, (q) => { fill(q, box(-52, -52, 104, 104, 28), 'rgba(16,20,58,.6)'); q.setLineDash([9, 9]); q.strokeStyle = '#8fd0ff'; q.lineWidth = 4; q.stroke(box(-50, -50, 100, 100, 26)); }); if (l.k < 1 && this.klar && i === this.nr) { g.strokeStyle = '#ffe27a'; g.lineWidth = 6; g.stroke(box(-50, -50, 100, 100, 26)); } if (l.k > 0) { g.scale(l.k * 0.75, l.k * 0.75); brik(g, l.w); } g.restore(); });
    if (this.soeg && !this.helt) { g.save(); g.translate(this.mx, y); g.scale(this.soegK, this.soegK); glow(g, 0, 0, 150, '#fff0a8', 0.7); sprite(g, 'siplade', 190, 190, (q) => { shadow(q, 0, 78, 74, 0.3); clay(q, circle(0, 0, 80), '#ffcb3a', -80, 80, 7); fill(q, circle(0, 0, 69), '#dff0ff'); }); g.save(); g.beginPath(); g.arc(0, 0, 69, 0, TAU); g.clip(); g.translate(0, 96); g.scale(1.02, 1.02); dyr(g, FIG[this.soeg], { t: this.t, look: { x: Math.sin(this.t) * 0.7, y: 0.6 } }); g.restore(); g.restore(); }
  }
  private tegnKnap(g: G, k: Knap) {
    const c = KNAP[k.i], p = clamp(k.tryk) * 9, on = k.lys > 0.02; if (on) glow(g, 0, -10, 150 * (0.7 + k.lys * 0.5), c.c, 0.95 * k.lys);
    sprite(g, 'sisokkel', 180, 170, (q) => { shadow(q, 0, 46, 78, 0.35); clay(q, oval(0, 20, 74, 48), '#4b57b8', -28, 68, 7); fill(q, oval(0, 12, 64, 40), '#2f3a8c'); });
    g.save(); g.translate(0, p); sprite(g, 'siknap' + k.i + (on ? 'l' : ''), 170, 170, (q) => { const f = on ? light(c.c, 0.3) : c.c; clay(q, oval(0, 12, 60, 42), dark(f, 0.28), -30, 54, 3); clay(q, oval(0, -6, 60, 44), f, -50, 38, 8); q.save(); q.translate(0, -8); q.scale(1, 0.76); motiv(q, c.f, on ? '#ffffff' : 'rgba(255,250,240,.88)'); q.restore(); gloss(q, -26, -30, 15, 7); }); g.restore();
  }
  private tegnTing(g: G, q: Tingen, tag: string) { const h = Math.sin(clamp(q.hop) * Math.PI); if (q.lys) glow(g, 0, 0, 100, '#ffe27a', Math.min(1, q.lys)); if (tag === 'ting') sprite(g, 'sifod', 150, 60, (o) => { o.translate(0, -2); shadow(o, 0, 8, 60, 0.4); }, 1); g.translate(0, -h * 24); g.rotate(Math.sin(q.hop * 12) * 0.08 * q.hop); brik(g, q.w, tag === 'svar'); }
  private tegnSkab(g: G, s: Skab, i: number) {
    const a = clamp(s.aaben, 0, 1.2), h = Math.sin(clamp(s.hop) * Math.PI), c = ['#ff8a7a', '#ffc65a', '#7fcf8c', '#6fb4f5', '#b898f0', '#ff9fc4'][i % 6]; g.translate(Math.sin(s.hop * 24) * 3 * s.hop, 0); g.save(); g.translate(0, -130); sprite(g, 'siskab', 190, 320, (q) => { q.translate(0, 130); shadow(q, 0, 4, 78, 0.4); clay(q, box(-70, -262, 140, 264, 22), '#5563c8', -262, 2, 8); fill(q, box(-58, -250, 116, 240, 14), '#232a66'); fill(q, box(-58, -28, 116, 18, 6), '#3a4496'); }); g.restore();
    if (a > 0.02) { if (s.ven) { g.save(); g.beginPath(); g.rect(-58, -250, 116, 240); g.clip(); glow(g, 0, -120, 110, '#ffe9a8', 0.7); g.translate(0, -124 - h * 22); g.scale(0.86, 0.86); live(g, 'siven' + s.ven, 230, 260, (q) => { q.translate(0, 110); dyr(q, FIG[s.ven!], { t: this.t, happy: s.fundet || h > 0.2, open: h }); }); g.restore(); } else { g.save(); g.translate(0, -120); g.globalAlpha = 0.6; fill(g, circle(0, 0, 5), '#8f9bff'); line(g, 'rgba(190,200,255,.6)', 2, (q) => { q.moveTo(0, -128); q.lineTo(0, -6 + Math.sin(this.t * 3) * 4); }); g.restore(); } }
    // Lågen drejer om sin venstre kant
    g.save(); g.translate(-60, -130); const k = Math.cos(a * 1.95); g.scale(k, 1); g.translate(60, 0); sprite(g, 'sidoer' + c + (k < 0), 130, 260, (q) => { clay(q, box(-60, -121, 120, 242, 15), k < 0 ? dark(c, 0.2) : c, -121, 121, 7); if (k >= 0) { for (let j = 0; j < 3; j++) fill(q, box(-26, -96 + j * 15, 52, 7, 3), dark(c, 0.22)); starPath(q, 25); q.fillStyle = 'rgba(255,250,240,.85)'; q.fill(); clay(q, circle(43, 20, 9), '#ffcb3a', 11, 29, 2); } }); g.restore();
  }
  private boble(g: G, o: { r: number; c: string; f: number }) { const k = 1 + Math.sin(this.t * 3 + o.f) * 0.04; g.scale(k, 2 - k); sprite(g, 'sibob' + o.r + o.c, 150, 150, (q) => { const gr = q.createRadialGradient(-12, -16, 6, 0, 0, o.r); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(0.75, alpha(o.c, 0.3)); gr.addColorStop(1, alpha(o.c, 0.95)); q.fillStyle = gr; q.beginPath(); q.arc(0, 0, o.r, 0, TAU); q.fill(); gloss(q, -o.r * 0.4, -o.r * 0.45, o.r * 0.24, o.r * 0.13, -0.6, 0.9); gloss(q, o.r * 0.4, o.r * 0.45, o.r * 0.1, o.r * 0.06, -0.6, 0.6); }); }
  /** Lyset går: kun stjernerne udenfor og to nysgerrige øjne. */
  private nat(g: G) { if (this.moerkt < 0.01) return; g.save(); g.globalAlpha = this.moerkt; fill(g, box(0, 0, this.w, this.h, 0), '#0c1030'); for (let i = 0; i < 26; i++) { const a = Math.max(0, Math.sin(this.t * 2 + i * 1.7)); g.globalAlpha = this.moerkt * a * 0.8; g.save(); g.translate(((i * 0.618) % 1) * this.w, ((i * 0.377) % 1) * this.h); starPath(g, 7, 0.3, 4); g.fillStyle = '#ffe9a8'; g.fill(); g.restore(); } g.globalAlpha = this.moerkt; for (const s of [-1, 1]) fill(g, oval(this.mx + s * 20, this.h * 0.46, 9, 12 * (Math.sin(this.t * 5) > 0.92 ? 0.1 : 1)), '#ffffff'); g.restore(); }

  bot(): BotMove | null {
    if (this.tur) return this.tur.bot(); if (!this.klar || this.finished) return null; const at = (n: Node) => ({ x: n.x, y: n.y + n.hitY * n.scale }), M = (a?: Node, b?: Node): BotMove | null => (a && a.scale > 0.5 ? { tap: at(a), ...(b && { wrong: { tap: at(b) } }) } : null);
    if (this.bobler.length) { const b = this.bobler.find((q) => !q.k); return M(b?.node); }
    if (this.slags === 'raek' || this.slags === 'bagl') { const k = this.facitRaek[this.nr]; return M(this.knapper[k]?.node, this.knapper[(k + 1) % this.knapper.length]?.node); }
    if (this.slags === 'mangler') { const q = this.valg.find((o) => o.w === this.vaekW); return M(q?.node, this.valg.find((o) => o !== q && o.node.enabled)?.node); }
    if (this.slags === 'byt') { const i = this.facit.find((f) => !this.T[f].vaek); return i === undefined ? null : M(this.T[i].node, this.T.find((_, j) => !this.facit.includes(j))?.node); }
    if (this.slags === 'hvor') return M(this.skabe.find((s) => s.ven === this.soeg)?.node, this.skabe.find((s) => s.ven !== this.soeg && !s.fundet)?.node);
    const w = this.lister[this.nr]?.w; return M(this.valg.find((q) => q.w === w)?.node, this.valg.find((q) => q.w !== w && !q.vaek && q.node.enabled)?.node);
  }
  /** Tingen, der forsvandt, da lyset gik. */
  private vaekW: WordId | null = null;
}

// ---- Kunst ----
function motiv(g: G, f: number, c: string) {
  g.fillStyle = c; if (f === 0) { g.beginPath(); heartPath(g, 25); g.fill(); } else if (f === 1) { starPath(g, 31); g.fill(); } else if (f === 2) fill(g, path((p) => { p.moveTo(0, -28); p.lineTo(28, 20); p.lineTo(-28, 20); p.closePath(); }), c); else if (f === 3) fill(g, circle(0, 0, 24), c); else if (f === 4) fill(g, box(-22, -22, 44, 44, 9), c); else fill(g, path((p) => { p.arc(0, 0, 26, 0.6, TAU - 0.6 + 0.5); p.arc(10, -6, 20, TAU - 0.9, 0.9, true); p.closePath(); }), c);
}
/** En ting på sin runde brik. */
function brik(g: G, w: WordId, svar = false) { sprite(g, 'sibrik' + svar, 150, 150, (q) => { shadow(q, 0, 58, 56, 0.35); clay(q, box(-58, -58, 116, 116, 34), svar ? '#ffcb3a' : '#8fd0ff', -58, 58, 6); fill(q, box(-48, -48, 96, 96, 26), '#fffaf0'); }); g.save(); g.scale(0.86, 0.86); sprite(g, 'siikon' + w, 130, 130, (q) => icon(q, w)); g.restore(); }
/** Signalrummet om aftenen: en stor rude mod byen, et langt pultbord og en væg med lamper. */
function rummet(g: G, w: number, h: number, x0: number, mx: number, gulv: number) {
  g.fillStyle = lin(g, 0, h, '#3d3a86', '#5a55ad', '#7f79cc'); g.fillRect(0, 0, w, h); const r = seeded(17); for (let x = 0; x < w; x += 118) { line(g, 'rgba(255,255,255,.07)', 3, (q) => { q.moveTo(x, 0); q.lineTo(x, h * 0.62); }); for (const y of [30, h * 0.56]) fill(g, circle(x + 12, y, 4), 'rgba(255,255,255,.14)'); }
  // Ruden
  const a = x0 + 24, b = w - 54, c = 86, d = h * 0.42 + 72, p = box(a, c, b - a, d - c, 40); shadow(g, mx, d + 16, (b - a) * 0.5, 0.35); clay(g, box(a - 18, c - 18, b - a + 36, d - c + 36, 54), '#aab6ff', c - 18, d + 18, 9); g.save(); g.clip(p); g.fillStyle = lin(g, c, d, '#1c1f56', '#4a3f93', '#c07ab8'); g.fillRect(a, c, b - a, d - c); for (let i = 0; i < 90; i++) { g.globalAlpha = 0.3 + r() * 0.7; fill(g, circle(a + r() * (b - a), c + r() * (d - c) * 0.75, 0.8 + r() * 1.7), '#fff8dc'); } g.globalAlpha = 1; glow(g, b - 90, c + 74, 120, '#fff0b8', 0.6); clay(g, circle(b - 90, c + 74, 34), '#fff3c4', c + 40, c + 108, 5);
  for (const l of [0, 1]) { let x = a - 20; while (x < b) { const bw = 44 + r() * 46, bh = (l ? 50 : 96) + r() * (l ? 62 : 84); clay(g, box(x, d - bh, bw, bh + 20, [10, 10, 0, 0]), l ? '#38357c' : '#5a4f9e', d - bh, d, 4); for (let i = 0; i < Math.floor((bw - 12) / 17); i++) for (let j = 0; j < Math.floor((bh - 12) / 22); j++) if (r() > 0.35) fill(g, box(x + 9 + i * 17, d - bh + 12 + j * 22, 9, 12, 3), r() > 0.4 ? '#ffdf8a' : 'rgba(160,190,255,.5)'); x += bw + 3 + r() * 8; } }
  g.globalAlpha = 0.09; fill(g, path((q) => { q.moveTo(a + 60, c); q.lineTo(a + 200, c); q.lineTo(a + 20, d); q.lineTo(a - 120, d); q.closePath(); q.moveTo(a + 250, c); q.lineTo(a + 300, c); q.lineTo(a + 120, d); q.lineTo(a + 70, d); q.closePath(); }), '#fff'); g.globalAlpha = 1; g.restore();
  // Målere ved siden af
  clay(g, box(14, 196, 160, 140, 24), '#8b96e8', 196, 336, 6); fill(g, box(26, 208, 136, 116, 15), '#2c3280'); for (let i = 0; i < 7; i++) clay(g, circle(44 + (i % 4) * 34, 232 + Math.floor(i / 4) * 44, 11), ['#d8605f', '#d8b04f', '#5fae6c', '#5f96d8'][i % 4], 220 + Math.floor(i / 4) * 44, 244 + Math.floor(i / 4) * 44, 2); line(g, '#8ff0d0', 4, (q) => { q.moveTo(36, 308); for (let x = 36; x < 152; x += 6) q.lineTo(x, 304 + Math.sin(x * 0.3) * 7); });
  // Pultbordet
  const y = gulv + 40; shadow(g, mx, h - 4, (w - x0) * 0.6, 0.4); clay(g, box(x0 - 18, y - 34, w - x0 + 10, h - y + 120, [60, 60, 0, 0]), '#7f8df0', y - 34, y + 160, 10); clay(g, box(x0 - 2, y - 14, w - x0 - 22, h - y + 90, [48, 48, 0, 0]), '#aab6ff', y - 14, y + 200, 6); glow(g, mx, h * 0.76, 420, '#ffffff', 0.5, 0.45);
  for (const [x, c] of [[x0 + 24, '#ff8fba'], [w - 60, '#ffcb3a']] as const) { g.save(); g.translate(x + 8, h - 30); starPath(g, 15); g.fillStyle = c; g.fill(); g.restore(); }
}
