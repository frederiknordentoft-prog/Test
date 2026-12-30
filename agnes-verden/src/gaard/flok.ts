import type { G, Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { sfx } from '../engine/audio';
import { clamp, ease, rand } from '../engine/util';
import { PAL, box, clay, oval, path } from '../art/kit';
import { flok, liv, type Liv } from '../liv';
import type { Gaard } from '../games/gaard';
import { STR, TOP, levdyr, type GK } from './dyr';
import { stemme, ungeTil, varer } from './lyde';

/** Dybde på gården: jo længere nede på skærmen, jo tættere på. */
export const Z = (y: number) => 1 + y / 1000;
const hat = (g: G, k: GK) => { g.translate(0, -(TOP[k] ?? 164)); g.rotate(0.12); clay(g, oval(0, 2, 40, 10), PAL.yellow, -8, 12, 2); clay(g, path((p) => { p.moveTo(-24, 0); p.bezierCurveTo(-24, -34, 24, -34, 24, 0); p.closePath(); }), PAL.yellow, -28, 0, 3); clay(g, box(-24, -9, 48, 8, 2), PAL.red, -9, -1, 1); };

/** Et dyr, der går frit rundt på gården, når det ikke har noget med opgaven at gøre. */
export class Beboer {
  n: Liv; private maal: { x: number; y: number; saa?: () => void; t?: number } | null = null; private hvile = rand(3); private gaa = 0; private tal = 0; private hop = { v: 0, r: 0 }; private hatT = 0; sover = false;
  constructor(private s: Gaard, public k: GK, x: number, y: number, private pind = false) {
    const S = 0.56 * STR[k];
    this.n = liv(s, 'dyr-' + k, (g, n) => { g.translate(0, -this.hop.v * 90); g.rotate(this.hop.r); const vand = this.vand; if (vand) { g.save(); const p = new Path2D(); p.rect(-200, -400, 400, 382); g.clip(p); g.translate(0, 22 + Math.sin(s.t * 2.4) * 2); } levdyr(g, 'ga.' + k, k, { t: s.t, seed: k.length, happy: n.glad > 0 && this.tal <= 0, open: this.tal > 0 ? 0.35 + Math.abs(Math.sin(s.t * 13)) * 0.6 : 0, walk: this.gaa, asleep: this.sover, sit: vand }, 0.6); if (vand) { g.restore(); for (const i of [0, 1]) { g.strokeStyle = `rgba(255,255,255,${0.65 - i * 0.3})`; g.lineWidth = 5; g.beginPath(); g.ellipse(0, -18, 62 + i * 20, 11 + i * 5, 0, 0.1, Math.PI - 0.1); g.stroke(); } } if (this.hatT > 0) hat(g, k); }, { x, y, s: S, z: Z(y), w: 150, h: 170, hy: -78 }, [
      () => { this.sig(); },
      () => { this.sig(); void s.tween(this.hop, { v: 1 }, 0.3, ease.out).then(() => s.tween(this.hop, { v: 0 }, 0.35, ease.bounce)); },
      () => { sfx.slide(); void s.tween(this.hop, { r: Math.PI * 2 }, 0.6, ease.inOut).then(() => { this.hop.r = 0; this.sig(); }); },
      () => { this.sig(0.7); fx.hearts(this.n.x, this.n.y - 90, 4); const u = ungeTil(k); if (u && Math.random() < 0.6) unge(s, this.n, u); },
      () => this.saerligt(),
    ], () => { this.hatT = 12; sfx.magic(); fx.sparkle(this.n.x, this.n.y - 90, '#ffd75e', 12, 240); this.sig(); });
    const op = this.n.update!, ned = this.n.onDown!; this.n.update = (dt) => { op(dt); this.step(dt); }; this.n.onDown = () => { if (s.fang?.(k)) { this.n.tryk++; this.n.glad = 1; return; } ned(); s.haendt(k); };
  }
  get vand() { return (this.k === 'and' || this.k === 'gaas') && this.s.iDammen(this.n.x, this.n.y); }
  /** Siger sin lyd, og munden følger med. */
  sig(styrke = 0.75) { stemme(this.k, 0, styrke); this.tal = Math.min(1.4, varer(this.k)); this.s.kor(this.k); }
  /** Hver har sin egen lille skøre vane. */
  private saerligt() {
    const { s, n } = this, k = this.k; this.sig();
    if (k === 'hoene' || k === 'and' || k === 'gaas') { const a = s.add((g) => { clay(g, oval(0, -14, 13, 16), '#fff6e6', -30, 2, 3); }, { x: n.x + 26, y: n.y, z: n.z + 0.01, hitW: 80, hitH: 80, hitY: -14, bag: true }); a.poke(9); sfx.plop(); a.onDown = () => { sfx.pop(); a.dead = true; const u = ungeTil(k)!; unge(s, a, u); }; void s.wait(9).then(() => { if (!a.dead) a.onDown!(); }); }
    else if (k === 'gris') { sfx.splash(); for (let i = 0; i < 10; i++) fx.emit({ x: n.x + rand(40, -40), y: n.y, vx: rand(160, -160), vy: rand(-120, -300), g: 700, life: 0.8, size: rand(14, 8), color: '#8a5a3b' }); }
    else if (k === 'ko') { for (let i = 0; i < 3; i++) fx.emit({ x: n.x + 20, y: n.y - 60, vx: 50 + i * 20, vy: -60, life: 1, size: 9, color: '#ffffff', kind: 'smoke' }); flok(s, n.x, n.y - 80, 'sommerfugl', 2, 30); }
    else if (k === 'froe' || k === 'kanin') this.gaaTil(clamp(n.x + rand(260, -260), 260, s.w - 60), this.n.y);
    else if (k === 'ugle') sfx.night(); else if (k === 'faar') { for (let i = 0; i < 5; i++) fx.puff(n.x + rand(40, -40), n.y - 50, '#fffdf8', 3); } else flok(s, n.x, n.y - 80, k === 'mus' || k === 'kat' ? 'node' : 'blad', 3, 30);
  }
  /** Løber hen til et sted (fx efter et æble) og gør så noget. */
  gaaTil(x: number, y: number, saa?: () => void) { if (this.pind) return saa?.(); this.maal = { x, y: this.k === 'and' || this.k === 'gaas' ? y : this.s.bred(x, y), saa }; }
  private step(dt: number) {
    const { n, s } = this; this.tal -= dt; this.hatT -= dt; n.z = Z(this.pind ? 520 : n.y); if (this.sover || this.pind) { this.gaa = 0; return; }
    if (this.maal) { if ((this.maal.t = (this.maal.t ?? 0) + dt) > 9) { const m = this.maal; this.maal = null; if (Math.hypot(m.x - n.x, m.y - n.y) < 150) m.saa?.(); return; } const dx = this.maal.x - n.x, dy = this.maal.y - n.y, d = Math.hypot(dx, dy), v = this.maal.saa ? 210 : 62; this.gaa = this.vand ? 0 : 1; if (d < 6) { const f = this.maal.saa; this.maal = null; this.hvile = rand(6, 1.5); this.gaa = 0; f?.(); } else { n.x += (dx / d) * Math.min(d, v * dt); n.y += (dy / d) * Math.min(d, v * dt); if (this.k !== 'and' && this.k !== 'gaas') n.y = s.bred(n.x, n.y); } return; }
    this.gaa = 0; if ((this.hvile -= dt) < 0) { const p = s.frit(this.k); this.maal = p; }
  }
}
/** Ungen kommer pilende, siger sit og løber hjem igen. */
function unge(s: Gaard, fra: { x: number; y: number }, u: GK) {
  const st = { op: 0, tal: 0 }, S = 0.56 * STR[u], n: Node = s.add((g) => levdyr(g, 'gu.' + u, u, { t: s.t, walk: 1, open: st.tal > 0 ? 0.6 : 0, happy: st.op > 0 }, 0.4), { x: fra.x, y: fra.y + 6, z: Z(fra.y + 6), scale: 0.1, hitW: 170, hitH: 190, hitY: -80, bag: true });
  n.update = (dt) => { st.tal -= dt; st.op -= dt; }; n.onDown = () => { st.op = 1; stemme(u, 0, 0.7); fx.hearts(n.x, n.y - 50, 3); n.poke(9); }; const d = fra.x < s.w / 2 ? 1 : -1; stemme(u, 0.15, 0.6); st.tal = 0.7;
  void s.tween(n, { scale: S }, 0.3, ease.back).then(() => s.tween(n, { x: fra.x + d * 130 }, 1.4)).then(() => s.wait(0.6)).then(() => s.tween(n, { x: fra.x, scale: 0.1 }, 1.2)).then(() => { n.dead = true; });
}

/** Et dyr med en rolle i opgaven: stort, foran, og med styr på ansigtet. */
export class Spiller {
  n: Node; glad = 0; tal = 0; gaa = 0; sover = false; blik: { x: number; y: number } | undefined; skygge = 0; s0: number; sid = false; private m = 1;
  constructor(public s: Gaard, public k: GK, x: number, y: number, skala: number, z = 20 + y / 100, tag = 'dyr') {
    this.s0 = skala * STR[k]; const h = TOP[k] ?? 164, hit = Math.max(150, 128 / this.s0);
    this.n = s.add((g) => { g.scale(this.m, this.m); levdyr(g, 'gs.' + k, k, { t: s.t, seed: k.length * 1.3, happy: this.glad > 0 && this.tal <= 0, open: this.tal > 0 ? 0.3 + Math.abs(Math.sin(s.t * 13)) * 0.65 : 0, walk: this.gaa, asleep: this.sover, sit: this.sid, look: this.blik }, Math.min(1, this.s0 * 1.05)); }, { x, y, z, scale: this.s0, hitW: hit, hitH: Math.max(h + 12, hit), hitY: -h / 2, tag });
    this.n.update = (dt) => { this.glad -= dt; this.tal -= dt; }; s.spillere = [...s.spillere.filter((q) => !q.n.dead), this];
  }
  /** Siger sin lyd. Løftet indfries, når den er færdig. */
  sig(styrke = 1) { const d = stemme(this.k, 0, styrke); this.tal = d; this.n.poke(5); return this.s.wait(d + 0.08); }
  async gaaTil(x: number, y: number, sek = 0.9, skala?: number) { this.gaa = 1; this.hopNr++; this.hopTil = -1; await this.s.tween(this.n, { x, y, ...(skala && { scale: skala * STR[this.k] }) }, sek, ease.out); this.gaa = 0; this.n.z = 20 + y / 100; }
  /** Gør dyret klar til at blive båret: knudens egen skala bliver 1, så det ikke vokser voldsomt i hånden. */
  baer(ja = true) { const n = this.n, f = ja ? n.scale : 1 / this.m; if (ja !== (this.m === 1)) return; this.m = ja ? n.scale : 1; n.scale = ja ? 1 : 1 / f; n.hitW *= f; n.hitH *= f; n.hitY *= f; }
  /** Midten af dyret, så hånd og robot rammer. */
  get midt() { return { x: this.n.x, y: this.n.y + this.n.hitY * this.n.scale }; }
  private jord = 0; private hopTil = -1; private hopNr = 0;
  /** Hopper fra jorden, også når den allerede er i luften. Ellers ville hurtige tryk løfte den op i himlen. */
  hop(h = 40) { const y = this.s.t < this.hopTil ? this.jord : this.n.y, nr = ++this.hopNr; this.jord = y; this.hopTil = this.s.t + 0.45; void this.s.tween(this.n, { y: y - h }, 0.18, ease.out).then(() => { if (nr === this.hopNr && this.s.t < this.hopTil) void this.s.tween(this.n, { y }, 0.25, ease.bounce); }); }
}
