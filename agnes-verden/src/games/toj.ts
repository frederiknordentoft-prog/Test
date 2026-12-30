import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx } from '../engine/particles';
import { PAL, box, circle, clay, fill, live, line, path, sprite, dropSprites } from '../art/kit';
import { say, sfx } from '../engine/audio';
import { clamp, ease, lerp, pick } from '../engine/util';
import { nyt } from '../store';
import type { Line } from '../lines';
import { Dukke, HVEM, forstoer, maal, tegnToej } from '../toj/dukke';
import { toej } from '../toj/garderobe';
import { GULV, SH, SW, type Leg, type Sted, type Ting, type Ude } from '../toj/steder';
import { TYPER, karneval, type Slags } from '../toj/opgaver';
import { rummet, tegnRum } from '../toj/rum';

export interface Kort { id: string; ok: boolean; grund?: Line }
const smooth = (k: number) => k * k * (3 - 2 * k);
/** Klæd på: skabet til højre, figuren i midten og en dør til venstre, der fører ud i det sted, tøjet er til. */
export class Toj extends Game {
  id = 'toj' as const;
  d = new Dukke(); fig!: Node;
  /** Flere figurer på én gang (sorter). */ flere: Dukke[] = [];
  plan: Slags[] = [];
  /** Stedet bag døren. null = døren er lukket. */ sted: Sted | null = null;
  dr = { x: 0, y: 0, w: 0, h: 0 }; sk = { x: 0, y: 0, w: 0, h: 0 }; fs = 1.6;
  robot: (() => BotMove | null) | null = null;
  /** Et tryk på et stykke tøj uden at trække det (makker). */ tryk2: ((n: Node) => void) | null = null;
  private ude = { a: 0 }; private raekker = 3; private leg: Leg | null = null;

  kulisse() {
    const { w, h } = this, sw = w < 1130 ? 330 : 356, H = Math.min(h, 860); this.jord = h - 118; this.sk = { x: w - sw - 22, y: h - H + 96, w: sw, h: H - 96 - 132 }; this.dr = { x: 26, y: h - H + 150, w: 236, h: H - 150 - 100 };
    this.fig = this.add((g) => { g.translate(0, -170); live(g, 'toj-fig', 430, 490, (q) => { q.translate(0, 170); this.d.draw(q); }, 1.3); }, { x: (262 + this.sk.x) / 2, y: h - 44, z: 10, scale: this.fs, hitW: 130, hitH: 270, hitY: -140, tag: 'figur' });
    this.fig.onDown = () => { this.d.react('wave', 1); sfx.giggle(); this.repeat(); }; Object.assign(this.agnesNode, { x: 66, y: h - 12, scale: 0.52, hitW: 170 });
    this.add((g) => this.stedet(g, this.dr, 0), { x: 0, y: 0, z: 1 }); this.add((g) => { if (this.ude.a > 0) this.stedet(g, this.dr, this.ude.a); }, { z: 600 }); this.add((g) => { if (this.ude.a > 0 && this.sted?.foran) this.klip(g, () => this.sted!.foran!(g, this.t)); }, { z: 645 });
    this.add((g) => skab(g, this.sk, this.raekker), { z: 0.6 }); rummet(this);
  }
  setup() { const mulig = (Object.keys(TYPER) as Slags[]).filter((k) => TYPER[k].fra <= this.level); while (this.plan.length < 4) { const k = nyt('toj.slags', mulig); if (!this.plan.includes(k)) this.plan.push(k); } this.rounds = this.plan.length; this.nyFigur(); }
  drawBack(g: G) { tegnRum(g, this.w, this.h, this.jord); }
  update(dt: number) { this.d.step(dt); for (const d of this.flere) d.step(dt); const f = this.finger, d = this.d, F = this.fig; if (f && this.t - f.t < 2.5) d.lookAt(f.x - F.x, f.y - F.y + 200 * F.scale); else d.lookAt(80, -10); }
  leave() { dropSprites('toj-sted'); }
  bot(): BotMove | null { return this.robot?.() ?? null; }
  up(id: number, x: number, y: number, c = false) { const d = this.drags.get(id), n = d && !d.far && !c ? d.node : null; super.up(id, x, y, c); if (n && !n.dead && n.enabled) this.tryk2?.(n); }
  visHint(f: (() => { from: Pt; to?: Pt } | null) | null) { this.hint = f; }
  hjaelp() { this.hints = Math.max(this.hints, 2); }
  navn(id: string) { const n = toej(id).navn; if (n) this.card(n); }
  right(x: number, y: number, c?: string, step?: number) { super.right(x, y, c, step); this.d.react('cheer', 0.9); for (const d of this.flere) d.react('cheer', 0.7); }
  wrong(...l: Line[]) { super.wrong(...l); this.d.react('think', 1.2); }

  async round(i: number) {
    this.nyFigur(); this.robot = null;
    await TYPER[this.plan[i]].spil(this); this.robot = null; this.hint = null; this.prompt = [];
    if (i === this.rounds - 1) await karneval(this); this.flere = [];
  }
  nyFigur() { this.d = new Dukke(nyt('toj.hvem', HVEM, 3)); const F = this.fig, ag = this.d.hvem === 'agnes'; F.alpha = 1; F.enabled = true; F.scale = this.fs; F.rot = 0; F.x = (262 + this.sk.x) / 2; F.y = this.h - 44; this.agnesNode.alpha = ag ? 0 : 1; this.agnesNode.enabled = !ag; this.sted = null; }
  async party() { this.fig.enabled = false; void this.tween(this.fig, { x: this.w * 0.24, scale: 0 }, 0.4, ease.in); this.agnesNode.alpha = 1; this.agnesNode.enabled = true; await super.party(); }

  // ---- Skabet ----
  /** n pladser på hylderne og størrelsen på tøjet. */
  hylder(n: number): { p: Pt[]; s: number } {
    const kol = n <= 6 ? 2 : 3, r = Math.max(3, Math.ceil(n / kol)), { x, y, w, h } = this.sk, a = w / kol, b = h / r; this.raekker = r; return { p: Array.from({ length: n }, (_, i) => ({ x: x + a * ((i % kol) + 0.5), y: y + b * (Math.floor(i / kol) + 0.5) - 3 })), s: Math.min(1.05, (a - 8) / 146, (b - 20) / 146) };
  }
  stykke(id: string, p: Pt, s: number, tag: string, i = 0) { const n = this.add((g) => tegnToej(g, id, s > 0.85 ? 1.3 : 1), { ...p, z: 20, scale: 0, hitW: Math.max(150, 96 / s), hitH: Math.max(150, 96 / s), tag }); void this.tween(n, { scale: s }, 0.4, ease.back, 0.05 + i * 0.05); return n; }
  /** Tøjet flyver hen på kroppen, præcis hvor det skal sidde. */
  async tagPaa(n: Node, id: string, d = this.d, F = this.fig) { const m = maal(id), k = F.scale; await this.tween(n, { x: F.x + m.x * k, y: F.y + m.y * k, rot: 0, scale: k / forstoer(id) }, 0.18); n.dead = true; d.tag(id); F.poke(5); }
  /**
   * Tøj på hylderne, der skal over på figuren. nej(id) giver grunden, hvis det ikke må komme på endnu.
   * Er færdig, når alt det rigtige er på. antal = så mange rigtige skal der til (ellers alle).
   */
  async paaklaed(kort: Kort[], nej: (id: string) => Line | null = () => null) {
    const { p, s } = this.hylder(kort.length), F = this.fig, t: Target = { get x() { return F.x; }, y: F.y - 150 * F.scale, r: 200, node: F }, st = new Map<Node, Kort>(); let trin = 0;
    await new Promise<void>((ok) => {
      kort.forEach((k, i) => { const n = this.stykke(k.id, p[i], s, (k.ok ? 'good:' : 'bad:') + k.id, i); st.set(n, k);
        n.drag = { home: { ...p[i], scale: s }, targets: () => [t], accepts: () => k.ok && !nej(k.id), onPick: () => this.navn(k.id), onReject: () => { this.wrong(k.ok ? nej(k.id)! : k.grund ?? 'toj.duer'); F.poke(-3); void this.tween(F, { rot: 0.05 }, 0.07).then(() => this.tween(F, { rot: -0.05 }, 0.1)).then(() => this.tween(F, { rot: 0 }, 0.1)); },
          onAccept: async () => { st.delete(n); await this.tagPaa(n, k.id); const m = maal(k.id); this.right(F.x + m.x * F.scale, F.y + m.y * F.scale, '#ffd75e', Math.min(7, trin++)); if (![...st.values()].some((q) => q.ok)) ok(); } }; });
      const god = () => [...st].find(([n, k]) => k.ok && !nej(k.id) && n.scale > s * 0.95)?.[0], ond = () => [...st].find(([, k]) => !k.ok || nej(k.id))?.[0];
      this.hint = () => { const n = god(); return n ? { from: n, to: t } : null; }; this.robot = () => { const n = god(), o = ond(), T = { x: t.x, y: t.y }; return n ? { drag: [{ x: n.x, y: n.y }, T], ...(o ? { wrong: { drag: [{ x: o.x, y: o.y }, T] as [Pt, Pt] } } : {}) } : null; };
    });
    this.robot = null; this.hint = null; for (const n of st.keys()) { n.enabled = false; void this.tween(n, { scale: 0 }, 0.25, ease.in).then(() => { n.dead = true; }); }
  }

  // ---- Stedet bag døren, og turen derud ----
  private get K() { return Math.max(this.w / SW, this.h / SH); }
  private klip(g: G, f: () => void) { const { w, h } = this, D = this.dr, a = smooth(clamp(this.ude.a)), K = this.K, k0 = (D.h / SH) * 1.02, k = lerp(k0, K, a), ox = lerp(D.x + D.w / 2 - 700 * k0, w / 2 - 700 * K, a), oy = lerp(D.y + D.h - SH * k0, h - SH * K, a), x = lerp(D.x, 0, a), y = lerp(D.y, 0, a), W = lerp(D.w, w, a), H = lerp(D.h, h, a), r = (1 - a) * D.w * 0.5; g.save(); g.beginPath(); g.roundRect(x, y, W, H, [r, r, 0, 0]); g.clip(); g.translate(ox, oy); g.scale(k, k); f(); g.restore(); }
  private stedet(g: G, D: { x: number; y: number; w: number; h: number }, a: number) {
    const s = this.sted; if (!a) karm(g, D); if (!s) { if (!a) lukket(g, D); return; } if (!a && this.ude.a > 0.9) return;
    const v = this.ude.a; if (!a) this.ude.a = 0; this.klip(g, () => { g.save(); g.translate(SW / 2, SH / 2); sprite(g, 'toj-sted' + s.id, SW, SH, (q) => { q.translate(-SW / 2, -SH / 2); s.bag(q); }, this.K); g.restore(); s.liv?.(g, this.t); const syn = 1 - v * 3; if (s.vis && syn > 0) { g.save(); g.globalAlpha *= syn; s.vis(g, this.t); g.restore(); } if (!a) s.foran?.(g, this.t); }); this.ude.a = v;
  }
  aabn(s: Sted) { if (this.sted !== s) dropSprites('toj-sted'); this.sted = s; sfx.creak(); }
  /** Figuren går ud ad døren, stedet fylder hele skærmen, og der kan leges, til hun er færdig. */
  async ud(s: Sted, sek = 7) {
    const F = this.fig, { w, h } = this, K = this.K, ag = this.agnesNode, X = (x: number) => w / 2 + (x - 700) * K, Y = (y: number) => h + (y - SH) * K, ting: Node[] = [], d = this.d; this.prompt = []; if (this.sted !== s) this.aabn(s);
    void this.after(say(pick(['toj.klar1', 'toj.klar2'] as const))); await this.wait(0.5); F.enabled = false; F.z = 620; const agn = ag.alpha; void this.tween(ag, { alpha: 0 }, 0.3); d.react('cheer', 1.4); sfx.whoosh();
    void this.tween(F, { x: X(700), y: Y(GULV), scale: 1.5 * K }, 0.8, ease.inOut); await this.tween(this.ude, { a: 1 }, 0.8, ease.lin); sfx.magic();
    const u: Ude = { s: this, d, fig: F, k: K, X, Y, hen: async (x, y = GULV, dur = 0.5) => { const o = { k: 0 }, x0 = F.x, y0 = F.y, x1 = clamp(X(x), 90, w - 90), y1 = Y(y), top = y === GULV && y0 === y1 ? 60 * K : 0; F.update = () => { F.x = lerp(x0, x1, o.k); F.y = lerp(y0, y1, o.k) - Math.sin(o.k * Math.PI) * top; }; const nu = F.update; await this.tween(o, { k: 1 }, dur, ease.inOut); if (F.update === nu) { F.x = x1; F.y = y1; F.update = undefined; } },
      ting: (x, y, tw, th, tegn, tryk, z = 9) => { const n = this.add((g) => tegn(g, n), { x: X(x), y: Y(y), z: 610 + z, scale: K, hitW: tw, hitH: th, hitY: 0, tag: 'ude' }) as Ting; Object.assign(n, { t: Math.random() * 6, glad: 0, n: 0, v: 0 }); n.update = (dt) => { n.t += dt; n.glad = Math.max(0, n.glad - dt); }; if (tryk) n.onDown = () => { n.glad = 1; n.n++; rort = true; tryk(n); }; ting.push(n); return n; }, drys: (x, y, c = '#ffd75e', n = 16) => fx.sparkle(X(x), Y(y), c, n, 380) };
    let rort = false, frem = false; const flade = this.add(() => {}, { x: w / 2, y: h / 2, z: 606, hitW: w, hitH: h, tag: 'udeluft' }); flade.poke = () => {}; ting.push(flade); this.leg = s.leg(u); flade.onDown = () => { rort = true; const f = this.finger!; this.leg?.tryk?.(700 + (f.x - w / 2) / K, SH + (f.y - h) / K); };
    this.idle = 0; const t0 = this.t; await this.wait(1.7); const ok = this.button('check', PAL.green, w - 66, h - 62, () => { frem = true; }, 1); ok.scale = 0; void this.tween(ok, { scale: 1.05 }, 0.4, ease.back); if (!rort) this.leg.auto?.(); this.robot = () => (frem ? null : { tap: { x: ok.x, y: ok.y } });
    while (!frem) { await this.wait(0.2); const t = this.t - t0; if (t > 100 || (rort ? this.idle > 8 && t > sek : t > sek + 5)) break; }
    this.robot = null; ok.dead = true; this.leg = null; for (const n of ting) n.dead = true; for (const n of this.nodes) if (n.tag === 'ude') n.dead = true; F.update = undefined; d.dreje = 1; void this.tween(ag, { alpha: agn }, 0.3); void this.tween(F, { x: (262 + this.sk.x) / 2, y: h - 44, scale: this.fs, rot: 0 }, 0.6, ease.inOut); await this.tween(this.ude, { a: 0 }, 0.6, ease.lin); F.z = 10; F.enabled = true; this.sted = null; dropSprites('toj-sted');
  }
}
/** Dørkarmen med en lille trappe. */
function karm(g: G, D: { x: number; y: number; w: number; h: number }) { g.save(); g.translate(D.x + D.w / 2, D.y + D.h / 2); sprite(g, 'toj-karm' + (D.h | 0), D.w + 60, D.h + 80, (q) => { const { w, h } = D, r = w / 2 + 16; clay(q, path((p) => { p.moveTo(-r, h / 2 + 4); p.lineTo(-r, -h / 2 + w / 2); p.arc(0, -h / 2 + w / 2, r, Math.PI, 0); p.lineTo(r, h / 2 + 4); p.closePath(); }), '#fffaf0', -h / 2 - 16, h / 2, 8); clay(q, box(-r - 8, h / 2 - 4, r * 2 + 16, 24, 8), '#e8cfa8', h / 2 - 4, h / 2 + 20, 4); }); g.restore(); }
function lukket(g: G, D: { x: number; y: number; w: number; h: number }) { g.save(); g.translate(D.x + D.w / 2, D.y + D.h / 2); sprite(g, 'toj-lukket' + (D.h | 0), D.w + 8, D.h + 8, (q) => { const { w, h } = D, r = w / 2, p = path((p) => { p.moveTo(-r, h / 2); p.lineTo(-r, -h / 2 + r); p.arc(0, -h / 2 + r, r, Math.PI, 0); p.lineTo(r, h / 2); p.closePath(); }); clay(q, p, '#8f7fd0', -h / 2, h / 2, 8); for (const s of [-1, 1]) clay(q, box(s * 50 - 38, -h / 2 + 128, 76, h - 168, 14), '#a393e0', -h / 2 + 128, h / 2 - 40, 5); for (let i = 0; i < 5; i++) { q.save(); q.translate(0, -h / 2 + r); q.rotate(-1.2 + i * 0.6); fill(q, box(-7, -88, 14, 52, 7), ['#ff8fba', '#ffcb3a', '#7fd0f7', '#8fdc8a', '#ff9a5c'][i]); q.restore(); } clay(q, circle(78, 40, 13), '#ffd24a', 27, 53, 3); }); g.restore(); }
function skab(g: G, S: { x: number; y: number; w: number; h: number }, r: number) {
  g.save(); g.translate(S.x + S.w / 2, S.y + S.h / 2); sprite(g, `toj-skab${r}-${S.w | 0}-${S.h | 0}`, S.w + 60, S.h + 70, (q) => { const { w, h } = S; clay(q, box(-w / 2 - 14, -h / 2 - 16, w + 28, h + 32, 22), '#e0a56e', -h / 2 - 16, h / 2 + 16, 8); fill(q, box(-w / 2, -h / 2, w, h, 12), '#a9d0da'); fill(q, box(-w / 2, -h / 2, w, 16, [12, 12, 0, 0]), 'rgba(50,70,110,.18)'); for (let i = 1; i <= r; i++) { const y = -h / 2 + (h / r) * i - 9; if (i < r) { clay(q, box(-w / 2, y, w, 14, 4), '#e0a56e', y, y + 14, 3); fill(q, box(-w / 2, y + 14, w, 9, 0), 'rgba(50,70,110,.15)'); } } line(q, 'rgba(255,255,255,.35)', 4, (p) => { p.moveTo(-w / 2 - 6, -h / 2); p.lineTo(-w / 2 - 6, h / 2); }); }); g.restore();
}
