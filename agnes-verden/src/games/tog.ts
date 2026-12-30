import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { dark, ease, light, sample } from '../engine/util';
import { fx } from '../engine/particles';
import { sfx, type Line } from '../engine/audio';
import { nyt } from '../store';
import { har } from '../gaver';
import { sky } from '../liv';
import { LAND, tegnLand, type LandId } from '../tog/land';
import { BEBOERE, PLADS, fugle, himmellys, kuffert, signal, stationsur } from '../tog/ting';
import { aabning, bjerg, perron, skinner } from '../tog/tegn';
import { OPGAVER, type Opgave } from '../tog/opgaver';
import { Tur } from '../tog/tur';
import type { Stamme } from '../tog/stamme';

/** En vogn, hun har fyldt: den kommer med på køreturen til sidst. */
export interface Last { b: number; tegn: (g: G, a: number, t: number, glad: boolean) => void }

/**
 * Toget. Fem opgaver på fem stationer i hver sit landskab, og til sidst en køretur, hun selv styrer, med alt det, hun har læsset.
 * Skinnerne ligger i højden T. Over dem er landskabet, under dem perronen, hvor klodserne ligger.
 */
export class Tog extends Game {
  id = 'tog' as const;
  hint: (() => { from: Pt; to?: Pt } | null) | null = null;
  T = 0; land!: LandId; last: Last[] = []; tur: Tur | null = null;
  /** Opgavens egen robot og de ting, der drejer, når man trykker på dem. */
  robot: () => BotMove | null = () => null; drejer = new Map<Node, () => void>();
  /** Toget på stationen lige nu. */ tog: Stamme | null = null;
  private boere: { n: Node; fast: boolean }[] = []; private skift: { til: LandId; k: number; for: number } | null = null; private rul = 0;
  private lande: LandId[] = [];

  kulisse() {
    this.T = Math.round(this.h * 0.64); this.jord = this.T + 40;
    const valg = (Object.keys(LAND) as LandId[]).filter((k) => k !== 'rum' && (k !== 'vand' || har('tog.vand')));
    this.lande = Array.from({ length: this.rounds }, () => nyt('tog.land', valg, valg.length - 1)); this.land = this.lande[0]; this.boere = this.flyt_ind(this.land, 0);
  }
  /** Stiller landets beboere op. dx: så langt til højre for skærmen de begynder. */
  private flyt_ind(id: LandId, dx: number) {
    const foer = new Set(this.nodes), { w, T } = this, nat = !!LAND[id].moerk, faste = new Set<Node>(), plads = PLADS[id];
    BEBOERE[id].slice(0, plads.length).forEach((f, i) => f(this, w * plads[i], T));
    signal(this, w * (id === 'strand' ? 0.93 : 0.735), T); kuffert(this, w - 66, T + 104);
    if (id === 'mark' || id === 'by' || id === 'strand' || id === 'skov') fugle(this, w * 0.24, w * 0.7, Math.max(150, T - 372), T); else if (id !== 'vand' && id !== 'rum') stationsur(this, w * (id === 'nat' ? 0.27 : 0.6), T);
    if (id !== 'rum' && id !== 'vand') { faste.add(himmellys(this, w * 0.9, 104, nat)); if (!nat) faste.add(sky(this, w * 0.27, 104, 0.6)); }
    return this.nodes.filter((n) => !foer.has(n)).map((n) => { const fast = faste.has(n); if (fast && dx) { n.alpha = 0; void this.tween(n, { alpha: 1 }, 0.6, ease.lin, 1); } else n.x += dx; return { n, fast }; });
  }
  /** Verden ruller til den næste station, og et bjerg glider forbi og skjuler skiftet. */
  async videre(til: LandId, sek = 2.4) {
    const W = this.w + 720, gamle = this.boere; if (til === this.land) return;
    const nye = this.flyt_ind(til, W); this.boere = [...gamle, ...nye]; for (const b of gamle) if (b.fast) void this.tween(b.n, { alpha: 0 }, 0.6, ease.lin, 0.6);
    this.skift = { til, k: 0, for: 0 }; await this.tween(this.skift, { k: 1 }, sek, ease.inOut);
    this.skub(); this.skift = null; this.land = til; for (const b of gamle) b.n.dead = true; this.boere = nye;
  }
  private skub() { const s = this.skift; if (!s) return 0; const d = (s.k - s.for) * (this.w + 720); s.for = s.k; this.rul += d; for (const b of this.boere) if (!b.fast) b.n.x -= d; return d; }
  /** Næste land i denne omgang. */
  naesteLand() { return this.lande[(this.lande.indexOf(this.land) + 1) % this.lande.length]; }
  /** Til køreturen: alle beboere pakker sammen. */
  ryd() { for (const b of this.boere) b.n.dead = true; this.boere = []; }

  update(dt: number) { const d = this.skub(); if (this.tog) this.tog.rul = d / Math.max(dt, 0.001); this.tur?.step(dt); }

  async round(i: number) {
    const lv = this.level, ok = (Object.keys(OPGAVER) as Opgave[]).filter((k) => lv >= OPGAVER[k].fra), type = nyt('tog.type', ok, Math.min(5, ok.length - 1));
    this.drejer.clear(); this.robot = () => null;
    if (i === 0) void this.wait(0.2); await OPGAVER[type].f(this); this.robot = () => null; this.drejer.clear();
  }
  /** Toget kører ud, og er der flere opgaver, ruller verden videre imens. */
  async afgang(t: Stamme, ...sig: Line[]) {
    this.hint = null; this.robot = () => null; this.agnes.react('wave', 2.4); if (sig.length) void this.ask(...sig);
    const flere = this.done + 1 < this.rounds; await Promise.all([t.ud(), flere ? this.wait(0.7).then(() => this.videre(this.naesteLand())) : null]); if (this.tog === t) this.tog = null;
  }
  /** Siger noget kort. Har hun ikke hørt opgaven til ende, siges den igen bagefter. */
  sig(...l: Line[]) { this.card(l[0]); }
  bot() { return this.tur ? this.tur.bot() : this.robot(); }

  /** Først køreturen, så festen. */
  async party() { this.prompt = []; this.tur = new Tur(this, sample([...new Set(this.lande)], 2)); await this.tur.koer(); await super.party(); }

  /** Et tryk på en klods, der kan drejes, drejer den. Den er stadig valgt, så næste tryk på en vogn lægger den på plads. */
  up(id: number, x: number, y: number, cancelled = false) {
    const d = this.drags.get(id), f = d && !d.far && !cancelled ? this.drejer.get(d.node) : undefined; if (f) { f(); d!.again = false; }
    super.up(id, x, y, cancelled);
  }

  drawBack(g: G) {
    if (this.tur) return this.tur.bag(g);
    const { w, h, T } = this, s = this.skift, grense = s ? w + 360 - s.k * (w + 720) : w + 9999;
    const del = (id: LandId, a: number, b: number) => { if (b <= a) return; const L = LAND[id]; tegnLand(g, id, w, T, this.rul, a, b); g.save(); g.beginPath(); g.rect(a, 0, b - a, h); g.clip(); skinner(g, w, T, this.rul, { bund: L.bund, svelle: L.svelle }); perron(g, w, T + 34, h, this.rul, L.perron, L.kant); g.restore(); };
    del(this.land, 0, Math.min(w, grense)); if (s) { del(s.til, Math.max(0, grense), w); if (grense > -10 && grense < w + 10) { g.fillStyle = dark(LAND[s.til].perron, 0.2); g.fillRect(grense - 5, T + 50, 10, h); } }
  }
  /** Bjerget ligger foran toget, så det kører igennem. */
  drawFront(g: G) {
    const s = this.skift; if (!s || this.tur) return; const x = this.w + 360 - s.k * (this.w + 720), c = LAND[s.til].bjerg;
    g.save(); g.translate(x, this.T + 14); bjerg(g, 640, this.T - 70, c, c); for (const d of [-1, 1]) { g.save(); g.translate(d * 226, 14); g.scale(0.9, 1); aabning(g, 270, d); g.restore(); } g.restore();
  }
  /** En lille lyd og et kast med klodsen, når den lander. */
  land_paa(p: Pt) { sfx.tick(); fx.puff(p.x, p.y + 40, light(LAND[this.land].perron, 0.4), 3); }
  pladser(n: number, y0 = this.T + 60): Pt[] {
    const a = 232, b = this.w - 140, to = n > Math.floor((b - a) / 118) + 1, r1 = to ? Math.ceil(n / 2) : n, mid = (y0 + this.h - 8) / 2;
    return Array.from({ length: n }, (_, i) => { const r = i < r1 ? 0 : 1, m = r ? n - r1 : r1, j = r ? i - r1 : i, trin = Math.min(150, (b - a) / Math.max(1, m - 1)); return { x: (a + b) / 2 + (j - (m - 1) / 2) * trin + (to && r ? 20 : 0), y: to ? mid + (r ? 56 : -56) : mid + (j % 2 ? 14 : -10) }; });
  }
}
