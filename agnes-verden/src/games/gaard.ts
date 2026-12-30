import { Game, type BotMove, type Pt } from '../scenes/game';
import { sprite2 } from '../scenes/title';
import type { G, Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { hush, sfx, tone, hiss } from '../engine/audio';
import { ease, rand, sample, shuffle } from '../engine/util';
import { box, circle, clay, fill, line, sprite } from '../art/kit';
import { nyt } from '../store';
import { har } from '../gaver';
import { fund } from '../hemmeligheder';
import type { Liv } from '../liv';
import { iVinduet } from '../tog/tegn';
import { STR, UNGER, VOKSNE, type GK, type Voksen } from '../gaard/dyr';
import { HJUL, ansigt, bagland, steder, traktor, traktorhjul, type Steder } from '../gaard/landskab';
import { Beboer, Spiller } from '../gaard/flok';
import { byg, still } from '../gaard/ting';
import { stemme, varer } from '../gaard/lyde';
import { OPGAVER, type Opgave } from '../gaard/opgaver';

/**
 * Bondegården. Én levende gård, hvor dyrene går rundt, og hvor opgaverne foregår på engen foran.
 * Dyr, der skal være med i en opgave, kommer gående derfra, hvor de var, og går hjem igen bagefter.
 */
export class Gaard extends Game {
  id = 'gaard' as const;
  hint: (() => { from: Pt; to?: Pt } | null) | null = null;
  S!: Steder; ting: Record<string, Liv> = {}; flok = new Map<GK, Beboer>();
  /** Opgavens egen robot. */ robot: () => BotMove | null = () => null;
  /** Får første ret til et tryk på en ting eller et dyr på gården. Sand: så svarer tingen ikke selv. */ fang: ((id: string) => boolean) | null = null;
  /** Kaldes, når noget på gården er blevet trykket på. */ vedTryk: ((id: string) => void) | null = null;
  /** Siger opgaven igen med lyde og det hele. */ igen: (() => void) | null = null;
  /** Her må dyrene på gården ikke stille sig lige nu. */ spaerret: [number, number] | null = null;
  /** Opgaven har to rækker, så gårdens dyr trækker op mod husene. */ private hoejt = false;
  /** 0 = dag, 1 = aften. */ aften = { v: 0 };
  private skiltNode!: Node; private skiltTegn: ((g: G) => void) | null = null; private skiltB = 300; private hoert: { k: GK; t: number }[] = []; private spilNr = 0; private set: GK[] = []; private i_optog = false;

  kulisse() {
    this.S = steder(this.w, this.h); this.jord = this.h * 0.7; byg(this);
    const fast = (['alpaka', 'paafugl'] as Voksen[]).filter((k) => har('gaard.' + k)), rundt = sample((['ko', 'gris', 'faar', 'ged', 'hund', 'kat', 'kanin', 'mus', 'hoene', 'froe'] as Voksen[]), 4); for (const k of [...rundt, ...fast]) this.saet(k);
    this.saet(Math.random() < 0.5 ? 'and' : 'gaas'); const S = this.S; if (Math.random() < 0.5) this.flok.set('ugle', new Beboer(this, 'ugle', S.stald.x - 78, S.stald.y - 226 * S.stald.s, true)); else this.flok.set('hane', new Beboer(this, 'hane', S.hoensehus.x + 4, S.hoensehus.y - 244 * S.hoensehus.s, true));
    // Aftenen lægger sig over gården, men ikke over opgaven foran
    const sl = this.add((g) => {
      const a = this.aften.v; if (a <= 0.01) return; const { w, h, S } = this; g.save(); g.globalCompositeOperation = 'multiply'; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgba(66,64,150,${a * 0.95})`); gr.addColorStop(1, `rgba(120,116,200,${a * 0.85})`); g.fillStyle = gr; g.fillRect(-5, -5, w + 10, h + 10); g.restore();
      g.globalAlpha *= a; for (let i = 0; i < 40; i++) { const x = (i * 377) % w, y = ((i * 131) % 230) + 8; g.globalAlpha = a * (0.4 + 0.5 * Math.abs(Math.sin(this.t * 1.3 + i))); fill(g, circle(x, y, 1.4 + (i % 3) * 0.7), '#fff6d8'); } g.globalAlpha = a;
      for (const [x, y, r] of [[S.lade.x, S.lade.y - 238 * S.lade.s, 60], [S.hoensehus.x + 38, S.hoensehus.y - 73, 46], [S.stald.x, S.stald.y - 60, 96], [S.moelle.x, S.moelle.y - 56, 26]]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,214,110,.75)'); q.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
      // Månen skubber solen væk
      g.save(); g.translate(w * 0.925, 96); const q = g.createRadialGradient(0, 0, 50, 0, 0, 104); q.addColorStop(0, '#3a3d92'); q.addColorStop(0.45, '#3a3d92'); q.addColorStop(1, 'rgba(58,61,146,0)'); g.fillStyle = q; g.fillRect(-104, -96, 208, 200); sprite(g, 'gd.nattemaane', 150, 150, (c) => { clay(c, circle(0, 0, 56), '#fff0b8', -56, 56, 5); for (const [x, y, r] of [[-30, -26, 9], [28, 26, 11], [34, -20, 6], [-18, 36, 6]]) fill(c, circle(x, y, r), 'rgba(222,190,110,.45)'); ansigt(c, 0, 2, 1); }); g.restore();
    }, { z: 5 }); sl.enabled = false;
    this.skiltNode = this.add((g) => this.tegnSkilt(g), { x: this.w / 2, y: -230, z: 44, hitW: 300, hitH: 130, hitY: 66, tag: '' }); this.skiltNode.onDown = () => { this.skiltNode.poke(5); sfx.tap(); if (this.vedSkilt && this.finger) this.vedSkilt(this.finger.x); this.repeat(); };
  }

  // ---- Flokken ----
  /** Et frit sted på gården, hvor dyret kan gå hen. Ænder og gæs bliver i dammen. */
  frit(k: GK): Pt {
    const { w, h } = this, D = this.S.dam; if (k === 'and' || k === 'gaas') return { x: D.x + rand(w * 0.075, -w * 0.075), y: D.y + rand(h * 0.022, -h * 0.004) };
    if (this.hoejt) return { x: rand(w * 0.7, w * 0.33), y: rand(h * 0.6, h * 0.565) };
    let x = rand(w - 70, 250); const sp = this.spaerret; if (sp && x > sp[0] && x < sp[1]) x = Math.random() < 0.3 ? sp[0] - 20 : rand(w - 70, sp[1] + 30); return { x, y: x < w * 0.335 ? h * 0.7 : x > w * 0.7 ? h * 0.7 : rand(h * 0.675, h * 0.61) };
  }
  iDammen(x: number, y: number) { const D = this.S.dam; return Math.abs(x - D.x) < this.w * 0.115 && Math.abs(y - D.y) < this.h * 0.04; }
  /** Dammens nederste kant ved x, så landdyrene går udenom. */
  bred(x: number, y: number) { const D = this.S.dam, u = (x - D.x) / (this.w * 0.128), r = this.h * 0.07; if (Math.abs(u) >= 1) return y; const k = r * Math.sqrt(1 - u * u); return y > D.y ? Math.max(y, D.y + k) : Math.min(y, D.y - k); }
  saet(k: GK, ved?: Pt) { const g = this.flok.get(k); if (g) return g; const p = ved ?? this.frit(k), b = new Beboer(this, k, p.x, p.y); this.flok.set(k, b); return b; }
  /** Sørger for, at dyret går rundt på gården, så hun kan finde det. */
  hav(k: GK) { if (this.flok.has(k)) return this.flok.get(k)!; if (this.flok.size > 7) { const v = [...this.flok.keys()].find((q) => !['ugle', 'hane', 'and', 'gaas'].includes(q)); if (v) { this.flok.get(v)!.n.dead = true; this.flok.delete(v); } } const b = this.saet(k, { x: this.w + 60, y: this.h * 0.7 }); b.gaaTil(rand(this.w * 0.66, this.w * 0.4), this.h * 0.66, () => {}); return b; }
  haendt(id: string) { this.vedTryk?.(id); }
  /** Hemmeligheden om det store dyrekor: otte forskellige stemmer på tyve sekunder. */
  kor(k: GK) { this.hoert = this.hoert.filter((q) => this.t - q.t < 20 && q.k !== k); this.hoert.push({ k, t: this.t }); if (this.hoert.length >= 8) { fund(this, 'gaard.orkester', this.w / 2, this.h * 0.5); const l = this.hoert.map((q) => q.k); this.hoert = []; l.forEach((q, i) => { stemme(q, 0.5 + i * 0.26, 0.6); void this.wait(0.5 + i * 0.26).then(() => { const b = this.flok.get(q); if (b) { b.n.glad = 1.5; b.n.poke(12); } }); }); } }

  /** n pladser på engen foran. */
  rk(n: number, y = this.h * 0.93, a = 232, b = this.w - 40): (Pt & { s: number })[] { const br = (b - a) / n, s = Math.min(1, br / 178); return Array.from({ length: n }, (_, i) => ({ x: a + br * (i + 0.5), y: y - (n > 3 && i % 2 ? 16 : 0), s })); }
  /** Dyrene kommer frem til opgaven: derfra, hvor de gik, eller ind fra siden. */
  async ind(ks: GK[], P: (Pt & { s: number })[], z?: number): Promise<Spiller[]> {
    const l = ks.map((k, i) => { const b = this.flok.get(k), fra = b ? { x: b.n.x, y: b.n.y } : { x: i < ks.length / 2 ? -110 : this.w + 110, y: P[i].y }; if (b) { b.n.dead = true; this.flok.delete(k); } if (!this.set.includes(k)) this.set.push(k); const q = new Spiller(this, k, fra.x, fra.y, P[i].s, z !== undefined ? z + i * 0.01 : undefined); if (b) q.n.scale = 0.56 * STR[k]; q.n.enabled = false; return q; });
    await Promise.all(l.map(async (q, i) => { await this.wait(i * 0.08); await q.gaaTil(P[i].x, P[i].y, 0.95, P[i].s); if (z !== undefined) q.n.z = z + i * 0.01; q.n.enabled = true; })); return l;
  }
  /** Og går hjem igen. Nogle bliver på gården, resten smutter ud ad siden. */
  ud(l: Spiller[]) { l.forEach((q, i) => { const n = q.n; if (n.dead) return; q.baer(false); n.enabled = false; n.onDown = undefined; n.drag = undefined; n.tag = ''; q.sover = q.sid = false; q.gaa = 1; const k = q.k, bliv = !(UNGER as GK[]).includes(k) && !['ugle', 'hane', 'hest', 'aesel', 'and', 'gaas'].includes(k) && this.flok.size + i < 7 && !this.flok.has(k) && !this.iBrug(k), m = bliv ? this.frit(k) : { x: n.x < this.w / 2 ? -160 : this.w + 160, y: n.y }; void this.wait(i * 0.06).then(() => this.tween(n, { ...m, ...(bliv && { scale: 0.56 * STR[k] }) }, 0.9, ease.inOut)).then(() => { n.dead = true; if (bliv && !this.flok.has(k) && !this.iBrug(k)) this.saet(k, m); }); }); }
  /** Er dyret med i en opgave lige nu? Så må der ikke også gå et magen til på engen. */
  private iBrug(k: GK) { return this.spillere.some((q) => q.k === k && !q.n.dead && q.n.tag !== ''); }
  spillere: Spiller[] = [];
  /** Hvad et tryk på skiltet gør ud over at gentage opgaven. */
  vedSkilt: ((x: number) => void) | null = null;

  // ---- Skiltet ----
  /** Et træskilt i to reb med billeder af opgaven, så den også kan forstås uden lyd. */
  skilt(b: number, tegn: ((g: G) => void) | null) { if (tegn) { this.skiltTegn = tegn; this.skiltB = b; this.skiltNode.hitW = b + 20; this.skiltNode.tag = 'skilt'; sfx.creak(); void this.tween(this.skiltNode, { y: 72 }, 0.6, ease.back); } else { this.skiltNode.tag = ''; void this.tween(this.skiltNode, { y: -230 }, 0.35, ease.in); } }
  private tegnSkilt(g: G) {
    const b = this.skiltB; g.rotate(Math.sin(this.t * 1.4) * 0.006); for (const d of [-1, 1]) line(g, '#c9a878', 5, (q) => { q.moveTo(d * b * 0.36, -260); q.lineTo(d * b * 0.36, 8); });
    still(g, 'skilt' + b, b + 30, 160, 150, (q) => { clay(q, box(-b / 2, 2, b, 128, 20), '#c98a55', 2, 130, 6); fill(q, box(-b / 2 + 11, 13, b - 22, 106, 13), '#fdf6e6'); for (const d of [-1, 1]) fill(q, circle(d * b * 0.36, 8, 4), '#8f5d3c'); }); g.translate(0, 66); this.skiltTegn?.(g);
  }

  // ---- Lyd ----
  /** Spiller en række stemmer. ved kaldes, når hver begynder. Et nyt kald afbryder det gamle. */
  async spil(ks: GK[], ved?: (i: number) => void, luft = 0.28) { const nr = ++this.spilNr; for (const [i, k] of ks.entries()) { if (nr !== this.spilNr) return false; ved?.(i); this.idle = 0; stemme(k); await this.wait(varer(k) + luft); } return nr === this.spilNr; }
  stop() { this.spilNr++; }
  repeat() { if (this.igen) this.igen(); else super.repeat(); }

  async round(i: number) {
    const lv = this.level, ok = (Object.keys(OPGAVER) as Opgave[]).filter((k) => lv >= OPGAVER[k].fra && lv <= (OPGAVER[k].til ?? 8)), type = nyt('gaard.type', ok, Math.min(5, ok.length - 1));
    this.robot = () => null; this.igen = null; if (!i) await this.wait(0.15); this.hoejt = !!OPGAVER[type].hoejt; if (this.hoejt) for (const [k, b] of this.flok) if (!['and', 'gaas', 'ugle', 'hane'].includes(k)) { const p = this.frit(k); b.gaaTil(p.x, p.y, () => {}); }
    await OPGAVER[type].f(this); this.hoejt = false; this.skilt(0, null); this.robot = () => null; this.igen = null; this.fang = null; this.vedTryk = null; this.vedSkilt = null; this.spaerret = null; this.hint = null; this.stop();
    if (this.aften.v > 0) { stemme('hane', 0.3, 0.7); void this.tween(this.aften, { v: 0 }, 1.6); }
  }
  bot() { return this.i_optog ? null : this.robot(); }

  /** Optog: Agnes kører traktoren, og alle dem, hun har leget med, marcherer bagefter. */
  async party() {
    this.prompt = []; this.i_optog = true; const { w, h } = this, ag = this.agnesNode, y = h * 0.93; ag.enabled = false; const holder = this.ting.traktor; holder.enabled = false; void this.tween(holder, { x: w + 200 }, 1.4, ease.in); await this.tween(ag, { x: -140 }, 0.5, ease.in);
    const ks = [...new Set([...shuffle(this.set.filter((k) => (VOKSNE as GK[]).includes(k))), 'ko', 'faar', 'gris', 'hund'] as GK[])].slice(0, 6), o = { x: -200 }, tr = { a: 0 }, l: Spiller[] = []; let foer = o.x, slut = false;
    const c = har('gaard.regnbuetraktor'), T = this.add((g) => { const f = c ? ['#ff6f7d', '#ffb04d', '#ffd84d', '#6fd08c', '#5bb8f0', '#b18cf0'][Math.floor(this.t * 2) % 6] : '#4a9fe8'; g.translate(0, Math.sin(this.t * 40) * 0.8); if (c) traktor(g, f, false); else still(g, 'traktor', 270, 200, 20, (q) => traktor(q, '#4a9fe8', false)); iVinduet(g, this.agnes, box(-69, -138, 61, 56, 6), -39, -100, 0.33); for (const [x, r] of HJUL) traktorhjul(g, x, r, tr.a); }, { x: o.x, y, z: 30, scale: 1.12, hitW: 230, hitH: 180, hitY: -80 });
    T.onDown = () => { T.poke(6); for (const at of [0, 0.24]) tone(311, { type: 'triangle', dur: 0.18, vol: 0.32, at }); for (const q of l) q.hop(30); }; ks.forEach((k, i) => { const b = this.flok.get(k); if (b) { b.n.dead = true; this.flok.delete(k); } const q = new Spiller(this, k, -200, y, 0.78, 29 - i * 0.1); q.gaa = 1; q.n.onDown = () => { const v = Math.floor(rand(3)); q.sig(0.7); fx.hearts(q.n.x, q.n.y - 120, 3); if (v === 0) q.hop(70); else if (v === 1) void this.tween(q.n, { rot: Math.PI * 2 }, 0.6).then(() => { q.n.rot = 0; }); else { q.glad = 1.5; fx.sparkle(q.n.x, q.n.y - 90, '#ffd75e', 10, 220); } }; l.push(q); });
    T.update = (dt) => { tr.a += (o.x - foer) / 52; foer = o.x; T.x = o.x; l.forEach((q, i) => { q.n.x = o.x - 190 - i * 128; }); if (Math.random() < dt * 5) fx.emit({ x: T.x + 48, y: T.y - 158, vx: -30, vy: -70, life: 1, size: 22, color: '#ffffff', kind: 'smoke' }); };
    // En lille march
    const mel = [0, 0, 4, 7, 7, 4, 5, 2, 0, 0, 4, 7, 12, 11, 7, 7], takt = async () => { for (let i = 0; !slut; i++) { const k = mel[i % 16]; tone(392 * 2 ** (k / 12), { type: 'triangle', dur: 0.2, vol: 0.18 }); tone(784 * 2 ** (k / 12), { dur: 0.16, vol: 0.07 }); if (i % 2 === 0) tone(98 * 2 ** ((i % 4 ? 7 : 0) / 12), { type: 'triangle', dur: 0.22, vol: 0.28 }); else hiss(2600, { dur: 0.05, vol: 0.14 }); if (i % 4 === 0) l[(i / 4) % l.length]?.hop(22); await this.wait(0.3); } };
    hush(); void this.ask('gaard.optog'); void takt(); sfx.fanfare(); await this.tween(o, { x: w * 0.8 }, 3.6, ease.out); fx.confetti(w, 40); await this.tween(o, { x: w * 0.8 + 60 }, 4.6, ease.lin); await this.tween(o, { x: w + 1100 }, 3.2, ease.in);
    slut = true; T.dead = true; for (const q of l) q.n.dead = true; ag.x = -140; ag.enabled = true; holder.enabled = true; void this.tween(holder, { x: this.S.traktor.x }, 1.6, ease.out); this.i_optog = false; await super.party();
  }
  drawBack(g: G) { sprite2(g, 'gd.bagland', this.w, this.h, (q) => bagland(q, this.w, this.h)); }
}
