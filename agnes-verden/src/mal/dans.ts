import type { G, Scene } from '../engine/scene';
import { fx } from '../engine/particles';
import { PAL, clay, fill, line, oval, path, shadow } from '../art/kit';
import { bell, hiss, sfx, speaking, tone } from '../engine/audio';
import { TAU, clamp, dist, ease, lerp, pick, rand } from '../engine/util';
import { fund } from '../hemmeligheder';
import { Band, Ur, type Lag } from '../musik/lyd';
import { levende, type Figur, type Udklip } from './figur';

type Tilstand = 'ud' | 'dans' | 'holdt' | 'luft' | 'skaerm' | 'hjem';
interface Danser { f: Figur; k: number; x: number; y: number; vx: number; vy: number; rot: number; vr: number; bund: number; til: number; hvad: Tilstand; seed: number; nr: number; aabn: number; vend: number; stor: number; klem: number; snur: number; spor: { x: number; y: number; t: number }[]; ox: number; oy: number; t0: number; tryk: number; ny: boolean; /** Dens egen plads på gulvet, så ingen gemmer sig bag en anden. */ plads: number }
const HOLD: Lag[] = ['trommer', 'bas', 'rasler', 'harmonika'];

/** Dansegulvet: det, hun har tegnet, hopper ned fra papiret og danser. Alle kan trykkes på, gribes og kastes. */
export class Dans {
  folk: Danser[] = []; slør = 0; slut_ = false; private fingre = new Map<number, Danser>(); private t = 0; private ur = new Ur(); private band = new Band(this.ur); private smaa: { d: Danser; x: number; y: number; vx: number; vy: number; t: number }[] = [];
  constructor(private s: Scene, public ud: Udklip, private px: number, private py: number, gamle: Promise<Figur[]>) {
    const hoej = clamp(s.h * 0.4, 260, 340), k = Math.min(hoej / ud.h, (s.w * 0.36) / ud.w), d = this.ny(ud, k, true); d.x = px + ud.x + ud.w / 2; d.y = py + ud.y + ud.h; d.hvad = 'ud'; d.bund = s.h * 0.86; d.aabn = 0; void this.spring(d);
    void gamle.then((l) => { if (this.slut_) { for (const f of l) f.c.width = 0; return; } l.slice(0, 5).forEach((f, i) => { const q = this.ny(f, Math.min(168 / f.h, 190 / f.w), false); q.x = i % 2 ? s.w + 160 : -160; q.bund = q.y = s.h * [0.84, 0.84, 0.75, 0.75, 0.7][i]; q.plads = q.til = s.w * [0.12, 0.88, 0.27, 0.73, 0.2][i]; q.t0 = 1.6 + i * 0.45; }); });
  }
  private ny(f: Figur, k: number, ny: boolean): Danser { const d: Danser = { f, k, x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, bund: this.s.h * 0.84, til: this.s.w / 2, hvad: 'dans', seed: rand(9), nr: this.folk.length, aabn: 1, vend: 1, stor: 1, klem: 0, snur: 0, spor: [], ox: 0, oy: 0, t0: 0, tryk: 0, ny, plads: this.s.w / 2 }; this.folk.push(d); return d; }
  /** Ned fra papiret i en stor bue. Først når den lander, slår den øjnene op. */
  private async spring(d: Danser) {
    const { s } = this, x0 = d.x, y0 = d.y, k = d.k, o = { p: 0 }; d.k = 1; void s.tween(this as Dans, { slør: 1 }, 0.5); sfx.pop(); sfx.boing(); fx.sparkle(d.x, d.y - d.f.h / 2, '#ffd75e', 30, 480);
    const flyv = s.add(() => { d.x = lerp(x0, s.w / 2, o.p); d.y = lerp(y0, d.bund, o.p) - Math.sin(o.p * Math.PI) * 170; d.k = lerp(1, k, o.p); d.rot = Math.sin(o.p * Math.PI) * 0.35; }); await s.tween(o, { p: 1 }, 0.75, ease.lin); flyv.dead = true;
    d.x = s.w / 2; d.y = d.bund; d.k = k; d.rot = 0; d.klem = 9; sfx.snap(); fx.puff(d.x, d.y, '#fffaf0', 8); await s.wait(0.35); sfx.plop(); await s.tween(d, { aabn: 1 }, 0.4, ease.back); bell(880, 0.25); bell(1320, 0.2, 0.09); d.til = d.x; if (d.hvad === 'ud') d.hvad = 'dans'; this.band.start('samba'); HOLD.forEach((l, i) => void s.wait(i * 0.9).then(() => { if (!this.slut_) this.band.taend(l); }));
  }
  /** Den nyeste hopper op i papiret igen, og de andre vinker farvel. */
  async slut() {
    if (this.slut_) return; this.slut_ = true; this.band.stop(); this.fingre.clear(); sfx.whoosh(); const { s, ud } = this, jobs: Promise<void>[] = [];
    for (const d of this.folk) { d.hvad = 'hjem'; d.rot = 0; if (d.ny) { void s.tween(d, { aabn: 0 }, 0.35); jobs.push(s.tween(d, { x: this.px + ud.x + ud.w / 2, y: this.py + ud.y + ud.h, k: 1, stor: 1, vend: 1 }, 0.55, ease.inOut)); } else jobs.push(s.tween(d, { y: s.h + 260 }, 0.45, ease.in)); }
    jobs.push(s.tween(this as Dans, { slør: 0 }, 0.5)); await Promise.all(jobs); this.slip(); sfx.snap();
  }
  slip() { this.slut_ = true; this.band.stop(); for (const d of this.folk) d.f.c.width = 0; this.ud.hul.width = 0; this.folk = []; }

  // ---- Fingre ----
  private naer(x: number, y: number) { let b: Danser | null = null, bd = 1e9; for (const d of this.folk) { if (d.hvad === 'ud' || d.hvad === 'hjem' || d.hvad === 'holdt') continue; const w = d.f.w * d.k * d.stor, h = d.f.h * d.k * d.stor, ax = Math.max(0, Math.abs(x - d.x) - w / 2), ay = Math.max(0, d.y - h - y, y - d.y), q = Math.hypot(ax, ay) + dist(x, y, d.x, d.y - h / 2) * 0.05; if (Math.hypot(ax, ay) < 36 && q < bd) { bd = q; b = d; } } return b; }
  ned(id: number, x: number, y: number) {
    const d = this.naer(x, y); if (!d) { if (y > this.s.h * 0.55) { fx.sparkle(x, y, pick([PAL.pink, PAL.yellow, PAL.blue]), 7, 170); sfx.tick(); for (const q of this.folk) if (q.hvad === 'dans') this.gaa(q, x + (q.nr - this.folk.length / 2) * 120); } return; }
    this.fingre.set(id, d); d.hvad = 'holdt'; d.ox = d.x - x; d.oy = d.y - y; d.spor = [{ x, y, t: this.t }]; d.t0 = this.t; d.klem = -5; sfx.pick();
  }
  flyt(id: number, x: number, y: number) { const d = this.fingre.get(id); if (!d) return; d.spor.push({ x, y, t: this.t }); if (d.spor.length > 14) d.spor.shift(); }
  op(id: number) {
    const d = this.fingre.get(id); if (!d) return; this.fingre.delete(id); if (d.hvad !== 'holdt') return; const a = d.spor[0], z = d.spor.at(-1)!;
    if (this.t - d.t0 < 0.35 && dist(a.x, a.y, z.x, z.y) < 16) { d.hvad = 'luft'; d.vx = d.vy = d.vr = 0; this.trick(d); return; }
    const f = this.t - z.t < 0.16 ? d.spor.find((q) => z.t - q.t < 0.1)! : z, dt = Math.max(0.03, z.t - f.t); // farten regnes fra fingerens sidste bevægelse, ikke fra slippet
    d.vx = clamp((z.x - f.x) / dt, -1700, 1700); d.vy = clamp((z.y - f.y) / dt, -2100, 1200); d.vr = d.vx * 0.0045; d.hvad = 'luft'; if (Math.hypot(d.vx, d.vy) > 420) { hiss(500, { to: 2600, dur: 0.4, vol: 0.2 }); tone(500, { to: 1100, dur: 0.35, vol: 0.12 }); }
  }
  private gaa(d: Danser, x: number) { const m = (d.f.w * d.k) / 2 + 12; d.til = clamp(x, m, this.s.w - m); }
  /** Hver gang noget nyt: snurre, hoppe højt, blive til mange, blive stor eller synge. */
  private trick(d: Danser) {
    const h = d.f.h * d.k, k = (d.tryk++ + d.nr) % 5, p = 1.4 - Math.min(0.8, h / 420); fx.hearts(d.x, d.y - h, 3);
    if (k === 0) { d.snur = 1; sfx.whoosh(); sfx.giggle(); } else if (k === 1) { d.vy = -980; d.vr = pick([-TAU, TAU]) / 0.82; sfx.boing(); sfx.giggle(); }
    else if (k === 2) { sfx.pop(); [0, 4, 7, 12].forEach((n, i) => bell(660 * 2 ** (n / 12), 0.18, i * 0.06)); for (let i = 0; i < 5; i++) this.smaa.push({ d, x: d.x, y: d.y - h * 0.5, vx: (i - 2) * 150 + rand(30, -30), vy: rand(-420, -620), t: 0 }); }
    else if (k === 3) { sfx.grow(); void this.s.tween(d, { stor: 1.55 }, 0.35, ease.back).then(() => this.s.wait(0.6)).then(() => this.s.tween(d, { stor: 1 }, 0.4, ease.back)); }
    else { [0, 4, 2, 5, 7].forEach((n, i) => tone(330 * p * 2 ** (n / 12), { type: 'triangle', dur: 0.16, vol: 0.24, at: i * 0.15, attack: 0.02 })); for (let i = 0; i < 6; i++) fx.emit({ x: d.x + rand(40, -40), y: d.y - h, vx: rand(120, -120), vy: rand(-140, -260), life: 1.4, size: 30, color: pick([PAL.pink, PAL.yellow, PAL.blue, PAL.green]), kind: 'note', drag: 0.5 }); d.klem = 8; }
  }

  // ---- Tid ----
  step(dt: number) {
    this.t += dt; this.ur.step(dt); this.band.dæmp(speaking ? 0.35 : 0.8); this.band.step();
    for (let rest = dt; rest > 0; rest -= 1 / 60) for (const d of this.folk) this.et(d, Math.min(rest, 1 / 60));
    for (const m of this.smaa) { m.t += dt; m.vy += 1500 * dt; m.x += m.vx * dt; m.y += m.vy * dt; if (m.y > m.d.bund) { m.y = m.d.bund; m.vy *= -0.6; } } this.smaa = this.smaa.filter((m) => m.t < 1.8);
    this.folk.sort((a, b) => (a.hvad === 'holdt' ? 1e4 : a.bund) - (b.hvad === 'holdt' ? 1e4 : b.bund));
  }
  private et(d: Danser, dt: number) {
    const { s } = this, h = d.f.h * d.k * d.stor; d.klem -= d.klem * Math.min(1, dt * 7); if (d.snur > 0) d.snur = Math.max(0, d.snur - dt * 1.5); if (d.hvad === 'ud' || d.hvad === 'hjem') return;
    if (d.hvad === 'dans') {
      if (d.t0 > 0 && !d.ny) { d.t0 -= dt; return; } const slag = this.slag(d), foer = Math.floor((slag - dt * 2) / 8), nu = Math.floor(slag / 8); d.y += (d.bund - d.y) * Math.min(1, dt * 10); d.rot += (0 - d.rot) * Math.min(1, dt * 9);
      const dx = d.til - d.x; if (Math.abs(dx) > 6) d.x += clamp(dx, -1, 1) * 150 * dt; if (nu !== foer && Math.random() < 0.6) { if (Math.random() < 0.4) d.snur = 1; else if (d.ny || Math.random() < 0.6) this.gaa(d, d.plads + rand(50, -50)); else { const o = pick(this.folk.filter((q) => !q.ny && q.hvad === 'dans')); [d.plads, o.plads] = [o.plads, d.plads]; [d.bund, o.bund] = [o.bund, d.bund]; this.gaa(d, d.plads); this.gaa(o, o.plads); } } return;
    }
    if (d.hvad === 'holdt') { const f = d.spor.at(-1)!, X = f.x + d.ox, Y = f.y + d.oy, k = Math.min(1, dt * 22), vx = (X - d.x) * k; d.x += vx; d.y += (Y - d.y) * k; d.rot += (clamp(vx * 0.03, -0.5, 0.5) - d.rot) * Math.min(1, dt * 9); return; }
    if (d.hvad === 'skaerm') { d.vy = 150; d.x += Math.sin(this.t * 1.7) * 50 * dt; d.rot = Math.sin(this.t * 1.7) * 0.16; d.y += d.vy * dt; if (d.y >= d.bund) { d.y = d.bund; d.hvad = 'dans'; d.til = d.x; d.klem = 8; sfx.snap(); fx.puff(d.x, d.y, '#fffaf0', 7); } return; }
    // I luften: tyngde, vægge og hop
    d.vy += 2300 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; const m = 60; if (d.x < m || d.x > s.w - m) { d.x = clamp(d.x, m, s.w - m); d.vx *= -0.7; d.vr *= -0.8; sfx.plop(); d.klem = 6; }
    if (d.vy > 0 && d.y - h * 0.5 < -10) { d.hvad = 'skaerm'; d.vr = 0; d.rot = 0; d.y = -20; d.x = clamp(d.x, 140, s.w - 140); hiss(700, { to: 1500, dur: 0.5, vol: 0.25 }); sfx.magic(); fund(s, 'mal.skaerm', d.x, 60); return; }
    if (d.y >= d.bund && d.vy > 0) { d.y = d.bund; const v = d.vy; d.klem = Math.min(14, v * 0.011); fx.puff(d.x, d.y, '#fffaf0', 4); if (v > 330) { d.vy = -v * 0.5; d.vx *= 0.72; d.vr *= 0.6; sfx.boing(); } else { d.vy = d.vx = d.vr = 0; d.hvad = 'dans'; d.til = d.x; d.rot = ((((d.rot + Math.PI) % TAU) + TAU) % TAU) - Math.PI; sfx.snap(); } }
  }
  private slag(d: Danser) { return (this.band.spiller ? this.band.slag : this.t * 2) + d.nr; }

  // ---- Tegning ----
  tegn(g: G) {
    const { s } = this, a = this.slør; if (a > 0.01) {
      g.save(); g.globalAlpha *= a; const y = s.h * 0.83, gr = g.createLinearGradient(0, 0, 0, s.h); gr.addColorStop(0, 'rgba(52,36,92,.7)'); gr.addColorStop(0.5, 'rgba(52,36,92,.76)'); gr.addColorStop(0.74, 'rgba(58,40,102,.95)'); gr.addColorStop(1, 'rgba(46,31,82,.98)'); g.fillStyle = gr; g.fillRect(-9, -9, s.w + 18, s.h + 18);
      fill(g, oval(s.w / 2, y + 12, s.w * 0.485, s.h * 0.155), '#4a3480'); fill(g, oval(s.w / 2, y, s.w * 0.485, s.h * 0.155), '#7a5fc0'); fill(g, oval(s.w / 2, y, s.w * 0.43, s.h * 0.13), '#8d70d2'); fill(g, oval(s.w / 2, y, s.w * 0.3, s.h * 0.085), '#a084e0');
      [PAL.pink, PAL.blue, PAL.yellow, PAL.green].forEach((c, i) => { const x0 = s.w * (0.14 + i * 0.24), x1 = s.w / 2 + Math.sin(this.t * 0.9 + i * 1.7) * s.w * 0.34; g.save(); g.globalAlpha *= 0.13 + 0.05 * Math.sin(this.t * 6 + i); fill(g, path((p) => { p.moveTo(x0 - 12, -10); p.lineTo(x0 + 12, -10); p.lineTo(x1 + 92, y); p.lineTo(x1 - 92, y); p.closePath(); }), c); fill(g, oval(x1, y, 92, 26), c); g.restore(); }); g.restore();
    }
    for (const d of this.folk) this.en(g, d);
    for (const m of this.smaa) { g.save(); g.translate(m.x, m.y); g.globalAlpha *= clamp((1.8 - m.t) * 3); levende(g, m.d.f, (m.d.k * 0.3 * clamp(m.t * 6)) || 0.001, this.t + m.vx, 0, 1, false); g.restore(); }
  }
  private en(g: G, d: Danser) {
    if (d.hvad === 'dans' && d.t0 > 0 && !d.ny) return; const slag = this.slag(d), dans = d.hvad === 'dans' ? 1 : 0, h = d.f.h * d.k * d.stor, op = dans * Math.abs(Math.sin(slag * Math.PI)) * 20, fly = d.hvad === 'luft' || d.hvad === 'holdt' || d.hvad === 'skaerm';
    if (fly) shadow(g, d.x, d.bund + 2, Math.max(30, d.f.w * d.k * 0.4 * clamp(1.1 - (d.bund - d.y) / (this.s.h * 1.2), 0.35, 1)), 0.25);
    g.save(); g.translate(d.x, d.y - op); if (d.hvad === 'skaerm') skaerm(g, h);
    g.translate(0, -h / 2); g.rotate(d.rot); g.translate(0, h / 2); const kl = clamp(d.klem * 0.03, -0.3, 0.35); g.scale(d.stor * (1 + kl) * (d.snur > 0 ? Math.cos((1 - d.snur) * TAU) || 0.02 : 1), d.stor * (1 - kl)); levende(g, d.f, d.k, this.t + d.seed, dans * Math.sin(slag * Math.PI) * 0.55, d.aabn, !fly && d.hvad !== 'ud' && d.hvad !== 'hjem'); g.restore();
  }
}
/** En faldskærm i regnbuens farver. */
function skaerm(g: G, h: number) {
  g.save(); g.translate(0, -h - 96); for (const x of [-92, -46, 46, 92]) line(g, 'rgba(255,255,255,.7)', 3, (q) => { q.moveTo(x, 22); q.lineTo(x * 0.18, 110); });
  [PAL.red, PAL.yellow, PAL.green, PAL.blue, PAL.purple].forEach((c, i) => { const a = -110 + i * 44; clay(g, path((p) => { p.moveTo(0, -84); p.quadraticCurveTo(a * 1.05, -70, a, 26); p.quadraticCurveTo(a + 22, 8, a + 44, 26); p.quadraticCurveTo((a + 44) * 1.05, -70, 0, -84); p.closePath(); }), c, -84, 26, 3); }); g.restore();
}
