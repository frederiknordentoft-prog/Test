import { Game, type BotMove } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, box, circle, clay, fill, gloss, line, live, oval, path, shadow, sprite } from '../art/kit';
import { glow, lin } from '../art/envs';
import { sprite2 } from '../art/places';
import { icon } from '../art/icons';
import { cake } from '../art/things';
import { DYR, FARVER, HVEM, TROEJE, person, tegnet, type Person, type Tegn } from '../art/helt';
import { say, sfx, speaking, tone, type Line } from '../engine/audio';
import { TAU, clamp, ease, pick, rand, sample, seeded, shuffle } from '../engine/util';
import { nyt, opgave, store, type Typer } from '../store';
import { quiet } from './rim';

// ---- Sagen (ren logik, prøvet af i tests) ----
export type Slags = 'spor' | 'direkte' | 'ikke' | 'to' | 'plads' | 'vaelg';
export const TYPER: Typer<Slags> = { spor: [1, 4], direkte: [1, 8], ikke: [3, 6], to: [4, 8], plads: [5, 8], vaelg: [6, 8] };
export interface Led { k: Tegn; nej?: boolean }
export type Spor = Led[];
export interface Sag { slags: Slags; folk: Person[]; tyv: number; /** Hvert trin: de spor, der ligger fremme, og hvilket der er det bedste (kun 'vaelg' har flere). */ trin: { spor: Spor[]; bedst: number }[] }
/** Passer leddet på nummer i i rækken? */
export function passer(l: Led, folk: Person[], i: number): boolean {
  const p = folk[i], dyr = (q?: Person) => !!q && DYR.includes(q.hvem), a = folk[i - 1], b = folk[i + 1];
  const v = l.k === 'hat' ? p.hat : l.k === 'briller' ? p.briller : l.k === 'dyr' ? dyr(p) : l.k === 'menneske' ? !dyr(p) : l.k === 'sur' ? p.sur : l.k === 'glad' ? !p.sur : l.k === 'yderst' ? !a || !b : l.k === 'ved.hat' ? !!(a?.hat || b?.hat) : l.k === 'ved.briller' ? !!(a?.briller || b?.briller) : l.k === 'ved.sur' ? !!(a?.sur || b?.sur) : l.k === 'mellem.dyr' ? dyr(a) && dyr(b) : p.farve === l.k;
  return v !== !!l.nej;
}
export const alt = (s: Spor, folk: Person[], i: number) => s.every((l) => passer(l, folk, i));
const PLADS: Tegn[] = ['yderst', 'ved.hat', 'ved.briller', 'ved.sur', 'mellem.dyr'];
/** Alt, hvad der kan siges sandt om nummer i. */
function sandt(folk: Person[], i: number, nej: 'aldrig' | 'gerne' | 'kun'): Led[] {
  const r: Led[] = []; for (const k of ['hat', 'briller', 'dyr', 'menneske', 'glad', 'sur', ...FARVER] as Tegn[]) if (passer({ k }, folk, i)) { if (nej !== 'kun') r.push({ k }); } else if (nej !== 'aldrig' && (k === 'hat' || k === 'briller' || k in TROEJE)) r.push({ k, nej: true }); return r;
}
export const antal = (slags: Slags, lv: number) => (slags === 'plads' ? (lv < 7 ? 6 : 7) : slags === 'direkte' ? [6, 6, 8, 8, 10, 10, 12, 12][lv - 1] : [6, 6, 8, 8, 8, 10, 10, 12][lv - 1]);
export function lavSag(slags: Slags, lv: number): Sag {
  const n = antal(slags, lv), maal = slags === 'direkte' ? (lv < 4 ? 2 : 3) : slags === 'vaelg' ? (lv < 8 ? 2 : 3) : slags === 'plads' ? 3 : slags === 'to' ? 2 + (lv > 6 ? 1 : 0) : lv < 2 ? 2 : 3;
  for (;;) {
    const nd = Math.round(n / 2), folk: Person[] = shuffle([...sample(DYR, Math.min(6, nd)), ...sample(HVEM.filter((h) => !DYR.includes(h)), n - Math.min(6, nd))]).map((hvem) => ({ hvem, hat: Math.random() < 0.5, briller: Math.random() < 0.5, sur: Math.random() < 0.5, farve: pick(FARVER) }));
    const tyv = Math.floor(Math.random() * n), nej = slags === 'ikke' ? 'gerne' : lv >= 6 ? 'gerne' : 'aldrig', L = sandt(folk, tyv, nej), brugt = new Set<string>(); let staar = folk.map((_, i) => i); const trin: Sag['trin'] = [];
    const lagt = (s: Spor) => staar.filter((i) => !alt(s, folk, i)).length, fri = (l: Led) => !brugt.has(l.k); let godt = true, harNej = false;
    for (let t = 0; t < maal && godt; t++) {
      const sidst = t === maal - 1; let kand: Spor[];
      if (slags === 'plads' && t === 0) kand = PLADS.filter((k) => passer({ k }, folk, tyv)).map((k) => [{ k }]);
      else if (slags === 'to') { const f = L.filter(fri); kand = f.flatMap((a, i) => f.slice(i + 1).map((b) => [a, b])).filter(([a, b]) => lagt([a]) > 0 && lagt([b]) > 0 && lagt([a, b]) > Math.max(lagt([a]), lagt([b])) && !(a.k in TROEJE && b.k in TROEJE)); }
      else kand = L.filter(fri).map((l) => [l]);
      if (slags === 'ikke' && t === 0) kand = kand.filter((s) => s[0].nej);
      kand = shuffle(kand).filter((s) => { const v = lagt(s), rest = staar.length - v; return v > 0 && (sidst ? rest === 1 : rest > 1 && rest >= maal - t); });
      if (slags === 'vaelg') {
        const f = shuffle(L.filter(fri)).map((l) => [l]), b = kand[0], v = b ? lagt(b) : 0, daar = f.filter((s) => s[0].k !== b?.[0].k && lagt(s) > 0 && lagt(s) <= v - 2).slice(0, 2); if (!b || !daar.length) { godt = false; break; }
        const alle = shuffle([b, ...daar]); trin.push({ spor: alle, bedst: alle.indexOf(b) }); brugt.add(b[0].k); staar = staar.filter((i) => alt(b, folk, i)); continue;
      }
      const s = kand[0]; if (!s) { godt = false; break; } for (const l of s) { brugt.add(l.k); if (l.nej) harNej = true; if (l.k in TROEJE && !l.nej) for (const c of FARVER) brugt.add(c); if (l.k === 'dyr' || l.k === 'menneske') { brugt.add('dyr'); brugt.add('menneske'); } if (l.k === 'glad' || l.k === 'sur') { brugt.add('glad'); brugt.add('sur'); } } trin.push({ spor: [s], bedst: 0 }); staar = staar.filter((i) => alt(s, folk, i));
    }
    if (!godt || staar.length !== 1 || (slags === 'ikke' && !harNej)) continue;
    // Alle spor på én gang: kun én passer på dem alle, og intet spor er overflødigt
    if (slags === 'direkte') { const S = trin.map((t) => t.spor[0]); if (S.some((_, j) => folk.filter((_, i) => S.every((s, k) => k === j || alt(s, folk, i))).length < 2)) continue; }
    return { slags, folk, tyv, trin };
  }
}

type Sted = 'kage' | 'krone' | 'gave' | 'ballon'; const TING: Sted[] = ['kage', 'krone', 'gave', 'ballon'];
interface Mand { p: Person; i: number; node: Node; ligger: number; hop: number; vip: number; lys: number; x: number; y: number; s: number }

/** Detektiven: læg dem ned, der ikke passer med sporet, til der kun er én tilbage. */
export class Hvem extends Game {
  id = 'helt' as const; rounds = 4; maxLevel = 8; need = 2;
  private sag!: Sag; private M: Mand[] = []; private trin = 0; private fund: Spor[] = []; private valgt: Spor | null = null; private kort: Node[] = []; private klar = false; private slut: (() => void) | null = null;
  private ting: Sted = 'kage'; private tingK = 0; private helt = -1; private lys = 0; private kage: { x: number; y: number; k: number } | null = null; private nyt = 0;
  private get bundY() { return this.h - 84; }
  private get x0() { return 222; }

  setup() { this.add((g) => this.panel(g), { z: 60 }); this.add((g) => this.spotlys(g), { z: 8 }); }
  async round(i: number) {
    const lv = this.level, slags = opgave('helt.hvem', TYPER, lv), S = (this.sag = lavSag(slags, lv)); this.klar = false; this.trin = 0; this.fund = []; this.valgt = null; this.helt = -1; this.kage = null; this.tingK = 0; for (const m of this.M) m.node.dead = true; for (const k of this.kort) k.dead = true; this.kort = [];
    this.ting = nyt('helt.hvem.ting', TING, 2); this.treat = this.ting === 'kage' ? null : this.ting; const t = S.folk[S.tyv], W = { kat: 'kat', hund: 'hund', kanin: 'kanin' } as Record<string, string>; this.making = { k: 'signal', who: W[t.hvem] ?? pick(['robot', 'kat', 'hund', 'kanin']), thing: this.ting === 'krone' ? 'krone' : pick(['maske', 'kappe']), c: t.farve };
    this.opstil(); void this.tween(this, { tingK: 1 } as Partial<Record<keyof this, number>>, 0.6, ease.back); sfx.whoosh(); this.dryp.react('think', 2);
    this.hint = () => { const m = this.bot(); return m && 'tap' in m ? { from: m.tap } : null; };
    void say(`helt.h.${this.ting}` as Line); await this.wait(0.6 + this.M.length * 0.05); await quiet(this, 4); const done = new Promise<void>((r) => (this.slut = r));
    if (slags === 'direkte') { for (const v of S.trin) { this.fund.push(v.spor[0]); this.nyt = 1; sfx.pop(); void this.tween(this, { nyt: 0 } as Partial<Record<keyof this, number>>, 0.5); void say(...this.sig(v.spor[0])); await this.wait(0.5); await quiet(this, 4); } this.klar = true; void this.ask(...S.trin.flatMap((v) => this.sig(v.spor[0])), 'helt.h.hvem'); }
    else void this.naeste(!i && (store.plays['helt.hvem'] ?? 1) <= 2);
    await done; this.hint = null; await this.afsloer(i);
  }
  /** En række, når der er plads (og altid, når pladsen betyder noget), ellers to trin. */
  private opstil() {
    const n = this.sag.folk.length, to = n > 7, A = to ? Math.ceil(n / 2) : n, bw = this.w - this.x0 - 30, top = 96, H = this.h - 168 - top;
    this.M = this.sag.folk.map((p, i) => {
      const r = to && i >= A ? 1 : 0, c = r ? n - A : A, j = r ? i - A : i, dx = Math.min(to ? 168 : 176, bw / c), s = Math.min(1.42, (dx - 4) / 124, (H / (to ? 2 : 1)) / 236), x = this.x0 + bw / 2 + (j - (c - 1) / 2) * dx, y = to ? top + H * (r ? 0.985 : 0.5) : top + H * 0.86;
      const m: Mand = { p, i, node: null!, ligger: 0, hop: 0, vip: 0, lys: 0, x, y, s };
      m.node = this.add((g) => this.tegnMand(g, m), { x, y, z: 12 + r * 14 + j * 0.01, scale: 0, hitW: 124, hitH: 208, hitY: -100, tag: 'person:' + i }); m.node.onDown = () => this.tryk(m); void this.tween(m.node, { scale: s }, 0.45, ease.back, 0.1 + i * 0.05); return m;
    });
  }
  private sig(s: Spor): Line[] { return s.map((l) => `helt.s.${l.nej ? 'ikke.' : ''}${l.k}` as Line); }
  private get staar() { return this.M.filter((m) => !m.ligger); }
  private forkerte(s = this.valgt) { return s ? this.staar.filter((m) => !alt(s, this.sag.folk, m.i)) : []; }

  /** Næste spor kommer frem. I "vaelg" ligger der flere, og barnet tager det, der hjælper mest. */
  private async naeste(hej = false) {
    this.klar = false; this.valgt = null; const t = this.sag.trin[this.trin]; for (const k of this.kort) k.dead = true; this.kort = [];
    if (t.spor.length > 1) {
      const n = t.spor.length, cx = (this.x0 + this.w - 30) / 2; t.spor.forEach((s, j) => { const k = this.add((g) => this.sporkort(g, s, true), { x: cx + (j - (n - 1) / 2) * 156, y: this.bundY - 8, z: 80, scale: 0, hitW: 132, hitH: 132, tag: 'spor:' + j }); k.onDown = () => this.tag(j, k); k.update = () => { k.rot = Math.sin(this.t * 2 + j * 2) * 0.03; }; this.kort.push(k); void this.tween(k, { scale: 1.04 }, 0.4, ease.back, j * 0.12); });
      this.klar = true; void this.ask('helt.h.vaelg'); return;
    }
    await this.frem(t.spor[0]); this.klar = true; const mere: Line[] = this.trin === 0 ? ['helt.h.laeg'] : []; void this.ask(...(hej ? ['helt.h.hej'] as Line[] : []), ...(t.spor[0].length > 1 && this.trin === 0 ? ['helt.h.to'] as Line[] : []), ...this.sig(t.spor[0]), ...mere); this.prompt = [...this.sig(t.spor[0]), 'helt.h.laeg'];
  }
  private async frem(s: Spor) { this.fund.push(s); this.valgt = s; this.nyt = 1; sfx.pop(); await this.tween(this, { nyt: 0 } as Partial<Record<keyof this, number>>, 0.45, ease.out); }
  private tag(j: number, k: Node) {
    if (!this.klar || this.valgt) return; const t = this.sag.trin[this.trin], s = t.spor[j];
    if (j !== t.bedst) { // sporet er sandt, men det lægger kun få ned: det vises ved, at netop de hopper
      const f = this.forkerte(s); for (const m of f) m.hop = 1; void (async () => { for (const r of [0.12, -0.1, 0.06, 0]) await this.tween(k, { rot: r }, 0.08); })(); this.wrong(...((this.mistakes ? ['helt.h.lidt2'] : ['helt.h.lidt']) as Line[])); if (this.mistakes > 1) { k.enabled = false; void this.tween(k, { alpha: 0.35, scale: 0.85 }, 0.3); } if (this.mistakes > 2) this.idle = 9; return; }
    this.klar = false; sfx.yes(); fx.sparkle(k.x, k.y, '#ffd75e', 10, 220); for (const o of this.kort) { o.enabled = false; void this.tween(o, { scale: 0 }, 0.25, ease.in, o === k ? 0.25 : 0).then(() => { o.dead = true; }); }
    void this.wait(0.35).then(() => this.frem(s)).then(() => { this.klar = true; void this.ask(...this.sig(s), 'helt.h.laeg'); });
  }

  private tryk(m: Mand) {
    if (m.ligger) { m.vip = 1; sfx.squeak(); return; } if (!this.klar) { if (this.helt < 0) m.hop = 0.7; return; }
    if (this.sag.slags === 'direkte') { if (m.i === this.sag.tyv) return this.fundet(m); const b = this.fund.findIndex((s) => !alt(s, this.sag.folk, m.i)); return this.nej(m, b); }
    if (this.staar.length === 1) return this.fundet(m); if (!this.valgt) { m.hop = 0.7; return; }
    if (alt(this.valgt, this.sag.folk, m.i)) return this.nej(m, this.fund.length - 1);
    // Ikke den: læg den ned i en blød lur
    m.ligger = 0.001; sfx.slide(false); fx.puff(m.x, m.y, '#fffaf0', 5); void this.tween(m, { ligger: 1 }, 0.5, ease.bounce); tone(392 * 2 ** (((this.M.length - this.staar.length) * 2) / 12), { dur: 0.2, vol: 0.16, at: 0.25 }); for (const o of this.M) o.lys = 0;
    if (this.forkerte().length) return; this.klar = false; void this.wait(0.55).then(async () => {
      this.trin++; if (this.staar.length === 1) { this.klar = true; this.lys = 0; void this.tween(this, { lys: 1 } as Partial<Record<keyof this, number>>, 0.6); sfx.magic(); void this.ask('helt.h.en'); return; }
      sfx.yes(this.trin * 2); for (const o of this.staar) o.hop = 0.6; await this.wait(0.7); await this.naeste();
    });
  }
  private vist = -1;
  private nej(m: Mand, spor: number) {
    m.vip = 1; m.hop = 0.5; this.vist = spor; void this.wait(1.6).then(() => { this.vist = -1; }); const dir = this.sag.slags === 'direkte', k = this.mistakes;
    this.wrong(...((dir ? [k ? 'helt.h.passer2' : 'helt.h.passer', ...this.sig(this.fund[spor])] : [k ? 'helt.h.staa2' : 'helt.h.staa', ...this.sig(this.fund[spor])]) as Line[]));
    if (this.mistakes === 2) { if (dir) for (const o of shuffle(this.staar.filter((q) => q.i !== this.sag.tyv)).slice(0, Math.floor(this.M.length / 2))) { void this.tween(o, { ligger: 1 }, 0.5, ease.bounce); } else for (const o of this.forkerte()) o.lys = 1; } if (this.mistakes > 2) this.idle = 9;
  }
  private fundet(m: Mand) { this.klar = false; this.helt = m.i; this.slut?.(); }

  /** Den skyldige er altid en venlig overraskelse, og alle rejser sig og er med. */
  private async afsloer(i: number) {
    const m = this.M[this.sag.tyv]; this.fund = []; for (const o of this.M) if (o !== m) void this.tween(o, { ligger: 0 }, 0.4, ease.back, rand(0.5)); this.right(m.x, m.y - 120); if (!this.lys) void this.tween(this, { lys: 1 } as Partial<Record<keyof this, number>>, 0.4);
    m.node.z = 50; const til = { x: (this.x0 + this.w) / 2, y: this.h - 178 }; await this.tween(m.node, { x: til.x, y: til.y, scale: Math.max(m.s, Math.min(1.7, m.s * 1.45)) }, 0.6, ease.back); m.hop = 1; sfx.boing(); this.kage = { x: til.x, y: til.y - m.node.scale * 222, k: 0 }; void this.tween(this.kage, { k: 1 }, 0.6, ease.elastic); fx.confetti(this.w, 40);
    for (const o of this.M) { o.hop = 1; } await Promise.all([this.after(say(`helt.g.${this.ting}` as Line)), this.wait(2)]); sfx.giggle(); fx.hearts(til.x, til.y - 200, 8); await this.wait(0.6);
    if (i < this.rounds - 1) { for (const o of this.M) void this.tween(o.node, { scale: 0 }, 0.3, ease.in, rand(0.15)); void this.tween(this.kage, { k: 0 }, 0.25); void this.tween(this, { lys: 0 } as Partial<Record<keyof this, number>>, 0.3); await this.wait(0.45); }
  }

  update(dt: number) { for (const m of this.M) { m.hop = Math.max(0, m.hop - dt * 1.7); m.vip = Math.max(0, m.vip - dt * 2); } if (!this.klar) this.idle = 0; if (speaking && this.klar && this.idle > 5) this.idle = 5; }

  // ---- Tegning ----
  drawBack(g: G) { sprite2(g, 'hvbag' + (this.sag ? +(this.M.length > 7) : 0), this.w, this.h, (q) => kontor(q, this.w, this.h, this.M.length > 7)); }
  private spotlys(g: G) { if (this.lys <= 0) return; const m = this.M[this.sag.tyv], x = m.node.x, y = m.node.y; g.save(); g.globalAlpha = this.lys * 0.42; fill(g, box(0, 0, this.w, this.h, 0), '#142a4a'); g.globalAlpha = this.lys; const gr = g.createLinearGradient(0, 0, 0, y); gr.addColorStop(0, 'rgba(255,248,205,.15)'); gr.addColorStop(1, 'rgba(255,240,170,.7)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 30, -10); g.lineTo(x + 30, -10); g.lineTo(x + 130, y); g.quadraticCurveTo(x, y + 44, x - 130, y); g.fill(); g.restore(); }
  private tegnMand(g: G, m: Mand) {
    const l = m.ligger, h = Math.sin(clamp(m.hop) * Math.PI), glad = this.helt >= 0 && !l; if (l < 0.5) sprite(g, 'hvsok', 150, 50, (q) => { shadow(q, 0, 8, 66, 0.35); clay(q, oval(0, 5, 58, 15), '#c98a4e', -10, 20, 4); fill(q, oval(0, 1, 50, 11), '#eec07e'); });
    if (m.lys && !l) glow(g, 0, -100, 120 + Math.sin(this.t * 6) * 10, '#ffe27a', 0.9);
    g.save(); g.translate(Math.sin(m.vip * 26) * 6 * m.vip, -h * 26); if (l > 0) { g.translate(-l * 4, -l * 34); g.rotate(-l * Math.PI / 2); const s = 1 - l * 0.42; g.scale(s, s); g.translate(0, l * 104); g.globalAlpha *= 1 - l * 0.32; }
    g.translate(0, -112); const f = this.finger, k = f && this.t - f.t < 2 ? { x: clamp((f.x - m.x) / 240, -1, 1), y: clamp((f.y - m.y + 130) / 240, -1, 1) } : { x: Math.sin(this.t * 0.6 + m.i) * 0.6, y: 0 };
    live(g, 'hvp' + m.i, 230, 290, (q) => { q.translate(0, 112); person(q, m.p, { t: this.t, seed: m.i, glad, sover: l > 0.5, blik: k }); }, Math.min(1.4, m.s)); g.restore();
    if (l > 0.9) for (let i = 0; i < 2; i++) { const u = (this.t * 0.4 + i * 0.5 + m.i * 0.3) % 1; g.save(); g.globalAlpha = Math.sin(u * 3.14) * 0.8; g.translate(-44 - u * 16, -62 - u * 44); g.scale(0.6 + u * 0.5, 0.6 + u * 0.5); line(g, '#fffaf0', 5, (q) => { q.moveTo(-8, -8); q.lineTo(8, -8); q.lineTo(-8, 8); q.lineTo(8, 8); }); g.restore(); }
  }
  /** Et spor som billede. "Ikke" er et lilla bånd hen over. */
  private sporkort(g: G, s: Spor, stor = false) {
    const W = s.length > 1 ? 210 : 112; sprite(g, 'hvk' + s.map((l) => l.k + !!l.nej).join() + stor, W + 40, 156, (q) => { shadow(q, 0, 58, W * 0.5, 0.3); clay(q, box(-W / 2, -56, W, 112, 26), stor ? '#ffcb3a' : '#8fb7e8', -56, 56, 5); fill(q, box(-W / 2 + 8, -48, W - 16, 96, 19), '#fffaf0'); s.forEach((l, i) => { q.save(); q.translate((i - (s.length - 1) / 2) * 98, 0); q.beginPath(); q.rect(-48, -47, 96, 94); q.clip(); if (l.nej) q.globalAlpha = 0.75; tegnet(q, l.k); q.globalAlpha = 1; if (l.nej) { line(q, 'rgba(255,250,240,.9)', 17, (v) => { v.moveTo(-36, 36); v.lineTo(36, -36); }); line(q, '#8a4fd0', 9, (v) => { v.arc(0, 0, 41, 0, TAU); v.moveTo(-29, 29); v.lineTo(29, -29); }); } q.restore(); if (i) line(q, '#c9d6ea', 4, (v) => { v.moveTo(0, -30); v.lineTo(0, 30); }); }); });
  }
  /** Detektivens bord: billedet af det, der er væk, og sporene, som de er fundet. */
  private panel(g: G) {
    const y = this.bundY, a = this.x0, w = this.w - 30 - a; sprite2(g, 'hvbord' + this.w, this.w, this.h, (q) => { shadow(q, a + w / 2, this.h - 2, w * 0.54, 0.4); clay(q, box(a, y - 72, w, 146, 34), '#8a5a3c', y - 72, y + 74, 8); fill(q, box(a + 11, y - 61, w - 22, 122, 25), '#a9734c'); for (let i = 0; i < 6; i++) line(q, 'rgba(90,50,30,.16)', 4, (v) => { const yy = y - 46 + i * 19; v.moveTo(a + 24, yy); v.bezierCurveTo(a + w * 0.3, yy - 6, a + w * 0.6, yy + 7, a + w - 24, yy); }); });
    // Det, der mangler
    g.save(); g.translate(a + 78, y - 4); g.rotate(-0.06); g.scale(this.tingK, this.tingK); sprite(g, 'hvfoto', 150, 160, (q) => { shadow(q, 0, 66, 58, 0.35); clay(q, box(-54, -60, 108, 122, 10), '#fffaf0', -60, 62, 4); fill(q, box(-45, -51, 90, 88, 6), '#cfe6f5'); }); g.save(); g.translate(0, -8); g.globalAlpha *= 0.55 + Math.sin(this.t * 3) * 0.12; this.tingen(g, 0.68); g.restore(); g.save(); g.translate(36, 38); if (this.helt >= 0) g.scale(0, 0); g.rotate(Math.sin(this.t * 2.4) * 0.16); sprite(g, 'hvspm', 70, 80, (q) => { clay(q, circle(0, 0, 25), PAL.purple, -25, 25, 4); line(q, '#fffaf0', 7, (v) => { v.moveTo(-8, -7); v.bezierCurveTo(-8, -18, 9, -18, 8, -6); v.quadraticCurveTo(6, 0, 0, 4); }); fill(q, circle(0, 13, 4.4), '#fffaf0'); }); g.restore(); g.restore();
    const n = this.fund.length; let x = a + 160; this.fund.forEach((s, i) => { const W = s.length > 1 ? 210 : 112, ny = i === n - 1 && this.sag.slags !== 'direkte', k = ny ? this.nyt : i === n - 1 ? this.nyt : 0, st = (ny || this.sag.slags === 'direkte' ? 1 : 0.82) * (1 + k * 0.6) + (this.vist === i ? Math.sin(this.t * 12) * 0.06 + 0.06 : 0); x += (W * (ny || this.sag.slags === 'direkte' ? 1 : 0.82)) / 2; g.save(); g.translate(x, y - 2 - k * 220); g.scale(st, st); g.globalAlpha *= (1 - k * 0.6) * (ny || this.sag.slags === 'direkte' ? 1 : 0.62); this.sporkort(g, s, ny || this.sag.slags === 'direkte'); g.restore(); x += (W * (ny || this.sag.slags === 'direkte' ? 1 : 0.82)) / 2 + 14; });
    // Prikker for de spor, der mangler
    if (this.sag && this.sag.slags !== 'vaelg' && this.helt < 0) for (let i = n; i < this.sag.trin.length; i++) { g.save(); g.translate(x + 26 + (i - n) * 52, y); sprite(g, 'hvtom', 60, 60, (q) => { q.setLineDash([7, 8]); line(q, 'rgba(255,250,240,.6)', 4, (v) => v.roundRect(-20, -22, 40, 44, 10)); q.setLineDash([]); }); g.restore(); }
    const K = this.kage; if (K && K.k > 0.01) { g.save(); g.translate(K.x, K.y - 10 + Math.sin(this.t * 4) * 5); glow(g, 0, 0, 150, '#fff0a8', 0.8 * K.k); g.save(); g.rotate(this.t * 0.5); for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); g.fillStyle = 'rgba(255,240,170,.5)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-16, -120 * K.k); g.lineTo(16, -120 * K.k); g.fill(); } g.restore(); g.scale(K.k * 1.1, K.k * 1.1); this.tingen(g, 1); g.restore(); }
  }
  private tingen(g: G, s: number) { g.save(); g.scale(s, s); if (this.ting === 'kage') sprite(g, 'hvkage', 200, 200, (q) => { q.translate(0, 40); q.scale(0.36, 0.36); cake(q); }); else { const w = this.ting; sprite(g, 'hvt' + w, 130, 130, (q) => icon(q, w)); } g.restore(); }

  bot(): BotMove | null {
    if (!this.klar || this.finished) return null; const at = (m: Mand) => ({ x: m.node.x, y: m.node.y - 90 * m.node.scale }), T = this.sag.trin[this.trin];
    if (!this.valgt && this.kort.length && T) { const a = this.kort[T.bedst], b = this.kort.find((k, i) => i !== T.bedst && k.enabled); return a.scale > 0.9 ? { tap: { x: a.x, y: a.y }, ...(b && { wrong: { tap: { x: b.x, y: b.y } } }) } : null; }
    const f = this.sag.slags === 'direkte' ? [this.M[this.sag.tyv]] : this.staar.length === 1 ? this.staar : this.forkerte(), a = f[0]; if (!a) return null; const b = this.sag.slags === 'direkte' ? this.staar.find((m) => m.i !== this.sag.tyv) : this.staar.length > 1 ? this.staar.find((m) => !f.includes(m)) : undefined; return { tap: at(a), ...(b && { wrong: { tap: at(b) } }) };
  }
}

/** Detektivkontoret om aftenen: opslagstavle, reoler, vindue mod byen og en scene af træ. */
function kontor(g: G, w: number, h: number, to: boolean) {
  g.fillStyle = lin(g, 0, h, '#2b6f86', '#4a9aa6', '#7cc0b8'); g.fillRect(0, 0, w, h); const r = seeded(13); g.save(); g.globalAlpha = 0.1; for (let y = 0; y < h; y += 58) for (let x = (y / 58) % 2 ? 0 : 36; x < w; x += 72) { g.save(); g.translate(x, y); starPath(g, 11, 0.5, 4); g.fillStyle = '#fff'; g.fill(); g.restore(); } g.restore(); glow(g, w * 0.56, h * 0.36, w * 0.5, '#fff3c4', 0.6, 0.7);
  // Opslagstavlen med snore mellem billederne
  const T = (x: number, y: number, b: number, c: number, f: () => void) => { shadow(g, x, y + c / 2 + 8, b * 0.52, 0.18); clay(g, box(x - b / 2, y - c / 2, b, c, 14), '#a86f45', y - c / 2, y + c / 2, 5); f(); };
  T(102, 262, 168, 176, () => { fill(g, box(28, 184, 148, 156, 8), '#dcb27c'); for (let i = 0; i < 40; i++) fill(g, circle(32 + r() * 140, 188 + r() * 148, 1.6), 'rgba(140,90,50,.35)'); const P = [[60, 218], [140, 232], [74, 300], [142, 306]]; for (const [x, y] of P) { fill(g, box(x - 20, y - 18, 40, 38, 4), '#fffaf0'); } line(g, '#f2504b', 3, (q) => { q.moveTo(60, 204); q.lineTo(140, 218); q.lineTo(74, 286); q.lineTo(142, 292); }); g.save(); g.translate(60, 222); g.scale(0.26, 0.26); tegnet(g, 'hat'); g.restore(); g.save(); g.translate(140, 234); g.scale(0.3, 0.3); tegnet(g, 'briller'); g.restore(); g.save(); g.translate(74, 302); g.scale(0.3, 0.3); tegnet(g, 'dyr'); g.restore(); g.save(); g.translate(142, 308); g.scale(0.28, 0.28); tegnet(g, 'glad'); g.restore(); for (const [x, y] of P) clay(g, circle(x, y - 14, 5), '#f2504b', y - 19, y - 9, 1); });
  // Lampe og gardin i siden
  for (const s of [0, 1]) { g.save(); if (s) { g.translate(w, 0); g.scale(-1, 1); } for (let i = 0; i < 3; i++) clay(g, path((q) => { const a = i * 17 - 10; q.moveTo(a, -10); q.lineTo(a + 20, -10); q.bezierCurveTo(a + 18, h * 0.2, a * 0.5 + 8, h * 0.34, a * 0.4, h * 0.42); q.lineTo(-10, h * 0.42); q.lineTo(-10, -10); q.closePath(); }), i % 2 ? '#e2605f' : '#cf4b52', -10, h * 0.42, 5); g.restore(); } clay(g, box(-10, -14, w + 20, 26, 6), '#8a5a3c', -14, 12, 4);
  // Scenen: et eller to trin
  const top = 96, H = h - 168 - top, trin = (y: number, c: string) => { const a = 196, b = w - 8; shadow(g, (a + b) / 2, y + 44, (b - a) * 0.52, 0.3); clay(g, box(a, y - 26, b - a, h - y + 60, [26, 26, 0, 0]), c, y - 26, y + 90, 7); fill(g, box(a + 10, y - 18, b - a - 20, 42, 18), 'rgba(255,240,205,.4)'); for (let x = a + 60; x < b; x += 92) line(g, 'rgba(110,60,30,.2)', 3, (q) => { q.moveTo(x, y + 30); q.lineTo(x, h); }); };
  g.fillStyle = lin(g, h * 0.8, h, '#5a3d5c', '#46304f'); g.fillRect(0, h * 0.82, w, h * 0.2); fill(g, box(0, h * 0.815, w, 10, 0), '#fff0d0'); if (to) { trin(top + H * 0.5, '#d99a5c'); trin(top + H * 0.985, '#c98549'); } else { trin(top + H * 0.86, '#d99a5c'); } gloss(g, w * 0.3, top + H * (to ? 0.5 : 0.86) - 14, 90, 5, 0, 0.3);
}
