import { Scene, type G, type Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, clay, line, path, quality, shadow, sprite, type Color } from '../art/kit';
import { Agnes } from '../art/agnes';
import { flower } from '../art/things';
import { AGNES_SPOT, PLADS, SPOTS, STED_K, dayPart, grad, landmark, plads } from '../art/places';
import { music, say, sfx, speaking, type Line } from '../engine/audio';
import { alpha, clamp, dist, ease, lerp, mix, pick, rand } from '../engine/util';
import { GAMES, nyesteTegning, save, store, type GameId } from '../store';
import { go, sleepIfTired, traet } from '../app';
import { gear } from '../parent';
import { memory, nav } from '../nav';
import { flok, Liv, tomt } from '../liv';
import { fund, HEM } from '../hemmeligheder';
import { BRED, FJERN, PR_BED, SOE, TOP, bede, dis, dyb, fjernt, iSoe, kant, land, type Kasse } from '../hub/land';
import { idag } from '../hub/tid';
import { Stempel, Z, gem, gemt, gloed, husk, mere } from '../hub/faelles';
import { himmel } from '../hub/himmel';
import { skov } from '../hub/skov';
import { eng } from '../hub/eng';
import { soe } from '../hub/soe';
import { bakke } from '../hub/bakke';
import { dage } from '../hub/dage';
import { bogknap, krone, vinger } from '../hub/kunst';

const COL: Color[] = ['pink', 'red', 'yellow', 'purple', 'orange', 'blue'];
export const TINT: Record<GameId, string> = { puslespil: '#cdeccd', gaard: '#8fd6f5', tog: '#9fdcf6', musik: '#a57fd0', farver: '#c9b8f2', toj: '#ffd9e6', bjorne: '#ffe2bd', mal: '#ffe9c7', kage: '#bfe6fb', koekken: '#ffe2bd' };
const HIMMEL = [['#7fd0f4', '#c4ebf8', '#fdf3dc'], ['#7f7fd6', '#ffad96', '#ffe0a6'], ['#2b2a72', '#5450a8', '#a08ad8']];
/** Aften og nat lægges over dagens billede, så intet skal tegnes om, når solen går ned. */
const SKUMRING = [['#ffffff', '#ffffff'], ['#fff0ea', '#ffd9c0'], ['#dcd8ff', '#8f8ede']];
/** Orange lys gør sne til sand. Om vinteren er aftenen rosa og blå. */
const SKUMRING_SNE = [SKUMRING[0], ['#ffeaf2', '#d3d0f6'], SKUMRING[2]];
type Pt = { x: number; y: number };
/** De bredeste vartegn gøres lidt mindre, så de står helt inde på deres plads. */
const SMAL: Partial<Record<GameId, number>> = { kage: 0.85, farver: 0.8, toj: 0.92 };

/** Her står Agnes på hver af de fem skærme: på den åbne eng mellem to spil. */
const STAA: [number, number][] = [[0.555, 0.865], AGNES_SPOT, [2.475, 0.865], [3.48, 0.865], [4.463, 0.865]];
/** Står så tæt, at hun ville dække for naboen. Dem og søen ser hun til fra sin egen plads. */
const KLYNGE = ['snemand', 'blomst', 'svamp', 'faar'];
/** Flyver eller ligger fladt, så de er ikke i vejen for nogen. */
const LUFTIG = ['sommerfugl', 'hund', 'soe', 'pyt'];
export class Hub extends Scene {
  name = 'hub';
  worldW: number; dag = idag();
  /** 0 = dag, 1 = aften, 2 = nat. Glider mod maal; et tryk på solen kan lave nat midt om dagen. */
  lys = 0; maal = 0;
  takt = 0; leaving = false; private del = dayPart();
  /** Skærmen med det spil, hun er på vej ind i: dér kommer hun hjem til. */
  private hjemme: number | null = null;
  a = new Agnes(); an!: Node;
  /** Lamper, der lyser om aftenen. */
  lamper: { x: number; y: number; r: number }[] = [];
  marks = new Map<GameId, Node>(); private stempler: { n: Node; s: Stempel; b: number }[] = [];
  beds: Pt[] = []; private bed: number[] = []; grow = 1; private sving = new Map<number, number>();
  private easel: HTMLCanvasElement | null = null;
  cam = 0; goal = 0; private vel = 0; private soft = 40;
  private pan: { id: number; x: number; y: number; cam: number; maal: number; on: boolean; hist: { x: number; t: number }[] } | null = null;
  private moved = new Set<number>(); private venter: { id: number; n: Node | null; x: number; y: number; t: number } | null = null; private lag = 0;
  constructor(w: number, h: number) { super(w, h); this.worldW = BRED * w; }
  get nat() { return this.lys > 1.45; }
  /** 0 om dagen, 1 om natten: hvor meget lamper og stjerner lyser. */
  get moerkt() { return clamp(this.lys / 2) ** 1.3; }

  enter() {
    const { w } = this; music.play();
    this.maal = this.lys = { dag: 0, aften: 1, nat: 2 }[this.del];
    this.cam = this.goal = this.camX = clamp(memory.skaerm < 0 ? 1 : Math.round(memory.skaerm), 0, BRED - 1) * w;
    this.landskab(); this.steder(); this.agnes();
    himmel(this); skov(this); eng(this); soe(this); bakke(this); dage(this);
    for (const n of this.nodes) if (n instanceof Liv && n.z > 1.1) { const f = n.onDown!; n.onDown = () => { f(); this.hen(n); }; }
    this.have(); this.knapper(); if (this.kom) this.hjem();
    void nyesteTegning().then((d) => { if (!d || !this.alive) return; const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 272; c.height = 192; c.getContext('2d')!.drawImage(im, 0, 0, 272, 192); this.easel = c; URL.revokeObjectURL(im.src); }; im.src = URL.createObjectURL(new Blob([d], { type: 'image/jpeg' })); });
    void this.greet();
  }
  /** Væk siden i går? Så skal dagens gæst, fest og lys med. */
  get foraeldet() { return !this.leaving && (idag().nr !== this.dag.nr || dayPart() !== this.del); }
  leave() { memory.skaerm = this.hjemme ?? this.cam / this.w; for (const { s } of this.stempler) s.slip(); if (this.easel) this.easel.width = 0; }
  seen(x: number, luft = 170) { return x > this.camX - luft && x < this.camX + this.w + luft; }
  /** En levende figur med mange streger: fornyes højst 30 gange i sekundet, og lærredet slippes uden for skærmen. */
  stempel(n: () => Node, b: number, op: number, ned: number, f: (g: G) => void, hver = () => 3, zoom = 1) { const s = new Stempel(b, op, ned, hver, f, zoom); let e: { n: Node; s: Stempel; b: number } | null = null; return (g: G) => { if (!e) this.stempler.push((e = { n: n(), s, b })); s.tegn(g, this.takt); }; }

  // ---- Landskab og steder ----
  private landskab() {
    const { w, h } = this, o = { aar: this.dag.aarstid, sne: this.dag.sne }, k = o.aar + o.sne, N = 8, B = this.worldW / N, FW = w * (1 + (BRED - 1) * FJERN);
    const lag = (z: number, f: (g: G) => void) => { const n = this.add(f, { z }); n.update = () => { n.x = this.camX; }; n.x = this.camX; };
    lag(0.35, (g) => { g.translate(-this.camX * FJERN + FW / 2, h * 0.27); sprite(g, 'hub.fjernt' + k, FW, h * 0.34, (q) => { q.translate(-FW / 2, -h * 0.27); fjernt(q, w, h, o); }, 0.55); });
    lag(0.7, (g) => {
      g.translate(-this.camX, 0);
      // De skiver, der kan ses, og i ny og næ naboen, så den er klar, når hun ruller derhen
      for (let i = 0; i < N; i++) { const x = i * B - 2, b = B + 4; if ((x > this.camX + w || x + b < this.camX) && (x > this.camX + w + b || x + b * 2 < this.camX || this.t < 0.6 || Math.floor(this.takt / 9) % N !== i)) continue; g.save(); g.translate(x + b / 2, h * (TOP + 1) / 2); sprite(g, 'hub.land' + i + k, b, h * (1 - TOP) + 4, (q) => { q.translate(-x - b / 2, (-h * (TOP + 1)) / 2); land(q, w, h, o); }, 0.72); g.restore(); }
    });
    // Let dis over alt bag spillene, så de sjove ting er roligere i farven end spillene foran
    const c0 = dis(o); lag(Z(0.62 * h, h), (g) => { const gr = g.createLinearGradient(0, h * 0.18, 0, h * 0.6); for (const [p, a] of [[0, 0], [0.45, 0.3], [0.85, 0.26], [1, 0]]) gr.addColorStop(p, alpha(c0, o.sne === 1 ? a * 0.7 : a)); g.fillStyle = gr; g.fillRect(-2, h * 0.18, w + 4, h * 0.42); });
    // Skumringen ligger over verdenen, men under knapper og medaljer
    const m = this.add((g) => {
      if (this.lys < 0.02) return; const i = Math.min(1, Math.floor(this.lys)), f = this.lys - i, S = this.dag.sne ? SKUMRING_SNE : SKUMRING, c = [0, 1].map((j) => mix(S[i][j], S[i + 1][j], f)), gr = g.createLinearGradient(0, h * 0.18, 0, h * 0.42); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]);
      g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = gr; g.fillRect(-2, -2, w + 4, h + 4); g.restore();
      const a = this.moerkt; g.translate(-this.camX, 0); for (const l of this.lamper) if (this.seen(l.x, l.r)) gloed(g, l.x, l.y, l.r, a * (0.62 + Math.sin(this.t * 2 + l.x) * 0.05));
      if (this.nat) for (let j = 0; j < 14; j++) gloed(g, this.camX + w * (0.5 + 0.48 * Math.sin(j * 7.3 + this.t * 0.11)), h * (0.68 + 0.26 * Math.sin(j * 3.1 + this.t * 0.17)), 15, a * clamp(0.5 + Math.sin(this.t * 2 + j * 2) * 0.5));
    }, { z: 880 }); m.update = () => { m.x = this.camX; };
  }
  private steder() {
    const { w, h } = this, P = this.add((g) => { g.translate(-P.x, 0); for (const id of GAMES) { const [u, v] = SPOTS[id], k = STED_K(id) * dyb(v); if (!this.seen(u * w)) continue; g.save(); g.translate(u * w, v * h - 2); g.scale(k, k); sprite(g, 'hub.plads', 250, 130, plads, 1.3); g.restore(); } }, { z: 0.74 }); P.update = () => { P.x = this.camX; }; P.x = this.camX;
    GAMES.forEach((id, i) => {
      const [u, v] = SPOTS[id], y = v * h, k = dyb(v) * STED_K(id), seed = i * 1.7;
      const tegn = this.stempel(() => n, 292, id === 'koekken' ? 300 : 210, 40, (g) => { const s = SMAL[id] ?? 1; g.scale(s, s); landmark(g, id, this.t + seed, id === 'mal' ? this.easel : null); }), n: Node = this.add((g) => { if (this.seen(n.x, 200)) tegn(g); }, { x: u * w, y, z: Z(y, h), hitW: 196, hitH: id === 'koekken' ? 210 : 186, hitY: id === 'koekken' ? -100 : -78, scale: 0, tag: id });
      void this.tween(n, { scale: k }, 0.6, ease.back, 0.1 + (i % 5) * 0.06);
      n.onDown = () => sfx.tap(); n.onTap = () => this.visit(id, n); this.marks.set(id, n);
      this.lamper.push({ x: n.x, y: y - 60 * k, r: id === 'koekken' ? 150 : 104 });
    });
  }
  private visit(id: GameId, n: Node) {
    if (this.leaving) return; this.leaving = true; this.slip();
    n.poke(9); sfx.yes(); music.pause(); memory.last = id; this.hjemme = Math.floor(SPOTS[id][0]); fx.sparkle(n.x, n.y - 90); void say(`g.${id}` as Line);
    // Agnes løber derhen og ind
    const e = this.an; this.rute = []; this.goal = this.cam; this.vel = 0; if (!this.seen(e.x, -60)) { e.x = this.camX + (n.x > this.camX + this.w / 2 ? -60 : this.w + 60); e.y = n.y; }
    this.side = n.x < e.x ? -1 : 1; this.a.react('cheer', 2); e.z = 870; e.rot = 0;
    void this.tween(e, { x: n.x, y: n.y + 8 }, 0.42, ease.inOut).then(() => { sfx.pop(); void this.tween(e, { scale: 0.25, alpha: 0 }, 0.16, ease.in); });
    void this.wait(0.55).then(() => go(nav.game(id), n.x - this.camX, n.y - 90, TINT[id]));
  }

  // ---- Agnes ----
  private rute: Pt[] = []; private fart = 400; private efter: (() => void) | null = null; side = 1;
  /** Hun er med i noget (gynger, glider, hopper), og kan ikke gå imens. */
  optagetAf: ((dt: number) => void) | null = null;
  private agnes() {
    const { w, h } = this, s = memory.last && memory.skaerm >= 0 ? SPOTS[memory.last] : null, [u, v] = s ?? AGNES_SPOT, p = { x: u * w, y: v * h }; this.kom = !!s;
    if (this.dag.sne === 1) this.a.outfit = { head: 'hue', neck: 'halstorklaede' }; else if (this.dag.aarstid === 'sommer') this.a.outfit = { head: 'solhat' };
    const paa = gemt<Record<string, boolean>>('paa', {}), tegn = this.stempel(() => n, 330, 390, 40, (g) => { if (paa.vinger) vinger(g, this.t); this.a.draw(g); if (paa.krone) { g.translate(0, -278 - this.a['hop']); g.rotate(this.a['tilt']); krone(g, 1.05); } }, () => 2, 0.74);
    const n = this.an = this.add((g) => { g.scale(this.side < 0 && this.rute.length ? -1 : 1, 1); tegn(g); }, { ...p, z: Z(p.y, h), scale: 0.66 * dyb(p.y / h), hitW: 150, hitH: 320, hitY: -150, tag: 'agnes' });
    let traek = 0, sidst = -9;
    n.onTap = () => {
      if (this.leaving) return; if (this.optagetAf) { fx.hearts(n.x, n.y - 190, 2); if (this.medTryk) this.medTryk(); else sfx.giggle(); return; } traek = this.t - sidst < 2.5 ? traek + 1 : 1; sidst = this.t; this.slip(); fx.hearts(n.x, n.y - 190, 4); sfx.giggle();
      if (traek >= 5) { traek = 0; this.a.react('cheer', 2.2); void this.tween(n, { rot: Math.PI * 2 * (Math.random() < 0.5 ? 1 : -1) }, 0.9, ease.inOut).then(() => { n.rot = 0; }); void this.tween(n, { y: n.y - 90 }, 0.42, ease.out).then(() => this.tween(n, { y: n.y + 90 }, 0.42, ease.in)); void say('hub.kildre'); fund(this, 'hub.kildre', n.x, n.y - 160); return; }
      this.a.react(pick(['wave', 'cheer'] as const), 1.6); if (traek === 1) void say('pick'); else if (traek === 3) void say('hub.hihi');
    };
    if (paa.glimt) mere(n, () => { if (this.rute.length && Math.random() < 0.35) fx.emit({ x: n.x + rand(20, -20), y: n.y - rand(60), vy: -20, life: 0.9, size: 14, color: pick(['#ffd75e', '#ff8fba', '#8fd6f5']), kind: 'star' }); });
  }
  /** Hun kommer ud fra et spil og går hen på sin plads ved siden af. */
  private kom = false;
  private hjem() { const [x, y] = this.hvil(); this.gaa(x, y, () => this.a.react('wave', 1)); }
  /** Hendes egen plads på den skærm, verdenen står på eller ruller hen til. */
  private hvil(): [number, number] { const { w, h } = this, [u, v] = STAA[Math.round(this.goal / w)]; return [this.ledig(u * w, v * h), v * h]; }
  /** Kasser om alt, der står på jorden: spillene med deres plads og de sjove ting. */
  private kasser(): Kasse[] {
    const { w, h } = this, l = GAMES.map((id): Kasse => { const [u, v] = SPOTS[id], k = STED_K(id) * dyb(v); return [u * w - PLADS * k - 16, v * h - (id === 'koekken' ? 210 : 165) * k, u * w + PLADS * k + 16, v * h + 42 * k]; });
    for (const n of this.nodes) if (n instanceof Liv && n.enabled && n.z >= 1.2 && n.z < 2 && !LUFTIG.includes(n.tag.slice(4))) { const b = (n.hitW * n.scale) / 2, y = n.y + n.hitY * n.scale, d = (n.hitH * n.scale) / 2; l.push([n.x - b, y - d, n.x + b, Math.max(n.y, y + d)]); }
    return l;
  }
  /** Kan noget, der er 2b bredt og H højt, stå med fødderne i (x, y) uden at dække et spil, stå oven i en ting eller i vandet? */
  frit(x: number, y: number, b: number, H: number, K = this.kasser()) { const { w, h } = this, pil = y < h * 0.62 ? 112 : 0, c0 = this.camX; return x > c0 + b + (c0 > 30 ? pil : 0) && x < c0 + w - b - (c0 < this.worldW - w - 30 ? pil : 0) && !iSoe(x / w, y / h, 1.14) && !K.some(([a, t, c, d]) => x + b > a && x - b < c && y > t && y - H < d); }
  /** Det nærmeste x, hvor der er plads til Agnes. */
  private ledig(x: number, y: number) { const k = dyb(y / this.h), K = this.kasser(); for (let d = 0; d < this.w; d += 6) for (const s of [1, -1]) if (this.frit(x + s * d, y, 62 * k, 185 * k, K)) return x + s * d; return x; }
  /** En tom plads til noget nyt i nærheden af x: helst forrest, ellers bagved. Agnes' egne pladser er ikke tomme. */
  tomPlads(x: number): [number, number] {
    const { w, h } = this, K = this.kasser(); for (const [u, v] of STAA) K.push([u * w - 60, v * h - 190, u * w + 60, v * h]); for (const { x, y } of this.beds) K.push([x - 19, y - 42, x + 19, y]);
    for (const v of [0.865, 0.56]) for (let d = 0; d < w * 0.6; d += 16) for (const q of [x + d, x - d]) if (this.frit(q, v * h, 62 * dyb(v), 170 * dyb(v), K)) return [q / w, v];
    return [Math.round(this.goal / w) + 0.063, 0.93]; // forrest i hjørnet
  }
  /** Går Agnes til (x, y), uden om søen, og gør så noget. */
  gaa(x: number, y: number, efter: (() => void) | null = null, sek = 1.1) {
    if (this.leaving || this.optagetAf) return; const n = this.an, { w, h } = this, r: Pt[] = [];
    x = clamp(x, 40, this.worldW - 40); y = clamp(y, h * 0.45, h * 0.985); if (iSoe(x / w, y / h, 1.12)) y = h * 0.61;
    // Er hun langt væk, dukker hun op i kanten af billedet
    if (!this.seen(n.x, 60)) { n.x = this.camX + (n.x < this.camX ? -60 : this.w + 60); n.y = clamp(iSoe(n.x / w, n.y / h, 1.2) ? h * 0.62 : n.y, h * 0.5, h * 0.95); }
    for (let i = 1; i < 12; i++) if (iSoe((n.x + ((x - n.x) * i) / 12) / w, (n.y + ((y - n.y) * i) / 12) / h, 1.05)) { for (const u of [SOE.u - 0.37, SOE.u, SOE.u + 0.37]) if ((u * w - n.x) * (u * w - x) < 0) r.push({ x: u * w, y: h * 0.615 }); r.sort((a, b) => (a.x - b.x) * Math.sign(x - n.x)); break; }
    r.push({ x, y }); let d = 0, p: Pt = n; for (const q of r) { d += dist(p.x, p.y, q.x, q.y); p = q; }
    this.rute = r; this.fart = Math.max(330, d / sek); this.efter = efter; this.side = r[0].x < n.x ? -1 : 1;
  }
  /** Hun ser på noget fra sin egen plads og bliver glad. */
  private se(p: Pt) { const [x, y] = this.hvil(); this.gaa(x, y, () => { this.a.lookAt(p.x - this.an.x, p.y - this.an.y); this.a.react('cheer', 1.3); }, 0.7); }
  /** Hen til en ting, og så en reaktion, når hun er der. */
  hen(n: Node) {
    const e = this.an, { w, h } = this; if (KLYNGE.includes(n.tag.slice(4)) || iSoe(n.x / w, n.y / h, 1.3)) { this.se(n); return; }
    const y = clamp(n.y + 8, h * 0.46, h * 0.97), b = (n.hitW * n.scale) / 2 + 60 * dyb(y / h), x = [-1, 1].map((s) => [this.ledig(n.x + s * b, y), n.x + s * b]).sort((p, q) => Math.abs(p[0] - p[1]) - Math.abs(q[0] - q[1]) || Math.abs(p[0] - e.x) - Math.abs(q[0] - e.x))[0][0];
    if (!this.frit(x, y, 62 * dyb(y / h), 185 * dyb(y / h))) { this.se(n); return; } // ingen plads ved siden af
    this.gaa(x, y, () => { this.a.lookAt((n.x - e.x) * 2, -20); this.a.react(pick(['cheer', 'wave', 'point', 'cheer'] as const), 1.3); if (Math.random() < 0.14 && !speaking) void say(pick(['hub.ih', 'hub.se', 'hub.sjovt'] as const)); });
  }
  /** Agnes er med i legen: styr får et kald pr. billede, til slut kommer hun ned på jorden igen. */
  private medTryk: (() => void) | null = null;
  med(styr: (dt: number) => boolean, slut?: () => void, tryk: (() => void) | null = null) { this.medTryk = tryk; this.rute = []; this.efter = null; this.optagetAf = (dt) => { if (styr(dt)) { this.optagetAf = null; this.an.rot = 0; slut?.(); void this.wait(1.4).then(() => { if (!this.rute.length && !this.optagetAf) this.hjem(); }); } }; } // og hjem igen, så hun ikke bliver stående oven i tingen
  private slip() { this.optagetAf = null; if (this.an) this.an.rot = 0; }
  private skridt(dt: number) {
    const n = this.an, h = this.h; if (this.optagetAf) { this.optagetAf(dt); return; } if (this.leaving) return;
    let left = this.fart * dt; const gik = this.rute.length > 0;
    while (left > 0 && this.rute.length) { const p = this.rute[0], d = dist(n.x, n.y, p.x, p.y); if (Math.abs(p.x - n.x) > 2) this.side = p.x < n.x ? -1 : 1; if (d <= left) { n.x = p.x; n.y = p.y; left -= d; this.rute.shift(); } else { n.x += ((p.x - n.x) / d) * left; n.y += ((p.y - n.y) / d) * left; left = 0; } }
    if (gik) { n.rot = Math.sin(this.t * 15) * 0.07; n.z = Z(n.y, h); n.scale = lerp(n.scale, 0.66 * dyb(n.y / h), Math.min(1, dt * 9)); if (!this.rute.length) { n.rot = 0; const f = this.efter; this.efter = null; f?.(); } }
    // Ruller hun verdenen, løber Agnes med
    else if (!this.pan && Math.abs(this.vel) < 90 && !this.seen(n.x, -70)) this.hjem();
  }

  // ---- Blomster: én for hvert spil. De gror der, hvor hun er, og bliver stående ----
  private have() {
    const { w, h } = this; this.beds = bede(w, h); const midt = this.camX + w / 2;
    // De første bliver små totter i alle bedene, før bedene vokser. Den nyeste kommer der, hvor hun er
    const N = Math.min(store.flowers, this.beds.length), b = (this.bed = gemt<number[]>('bed', []).filter((i, k, l) => i < this.beds.length && l.indexOf(i) === k).slice(0, N));
    while (b.length < N) { const pris = (i: number) => { const s = i % PR_BED, n = Math.floor(i / PR_BED); return b.length === N - 1 ? Math.abs(this.beds[i - s].x - midt) + s : Math.floor(s / 3) * 1000 + n * 10 + s; }; b.push(this.beds.map((_, i) => i).filter((i) => !b.includes(i)).sort((i, j) => pris(i) - pris(j))[0]); }
    // Er alle bede fulde, gror den nærmeste om, så belønningen stadig kan ses
    if (memory.bloom && store.flowers > N) { const k = b.reduce((m, i, j) => (Math.abs(this.beds[i].x - midt) < Math.abs(this.beds[b[m]].x - midt) ? j : m), 0); b.push(...b.splice(k, 1)); }
    gem('bed', b); save();
    const n = this.add((g) => {
      g.translate(-this.camX, 0);
      b.forEach((i, k) => {
        const p = this.beds[i], hop = this.sving.get(i) ?? 0, s = (k === N - 1 ? this.grow : 1) * 0.6 * dyb(p.y / h) * (1 + hop * 0.35); if (s <= 0 || !this.seen(p.x, 40)) return;
        g.save(); g.translate(p.x, p.y); g.rotate(Math.sin(this.t * 1.4 + i) * 0.06 + Math.sin(this.t * 22) * 0.2 * hop); g.scale(s, s); g.translate(0, -30); const c = Math.floor(i / PR_BED) + i; sprite(g, 'hub.fl' + (c % 6) + (c % 3), 76, 84, (q) => { q.translate(0, 30); flower(q, c, PAL[COL[c % 6]], 1.12); }); g.restore();
      });
    }, { z: 0.75 }); n.update = (dt) => { n.x = this.camX; for (const [i, v] of this.sving) if (v - dt <= 0) this.sving.delete(i); else this.sving.set(i, v - dt); };
  }
  /** Et tryk ved siden af det hele: en blomst synger, stjerner på himlen glimter, og på jorden går Agnes derhen. */
  private tomt(x: number, y: number) {
    const { h } = this, afst = (k: number) => Math.hypot(this.beds[k].x - x, this.beds[k].y - 24 - y), i = this.bed.filter((k) => afst(k) < 46).sort((p, q) => afst(p) - afst(q))[0] as number | undefined;
    if (i !== undefined) { this.sving.set(i, 1); sfx.count(1 + (i % 5)); fx.sparkle(this.beds[i].x, this.beds[i].y - 46, PAL[COL[i % 6]], 9, 200); if (Math.random() < 0.35) flok(this, this.beds[i].x, this.beds[i].y - 40, pick(['bi', 'sommerfugl', 'mariehoene'] as const), 1, 5); this.se(this.beds[i]); return; }
    if (y < h * (kant(x / this.w) - 0.01)) { this.paaHimmel(x, y); this.a.lookAt(x - this.an.x, y - this.an.y + 160); return; }
    tomt(this, x, y, h * 0.4); if (!iSoe(x / this.w, y / h, 1)) this.gaa(this.ledig(x, y + 10), y + 10, () => this.a.react('cheer', 0.9));
  }
  /** Udskiftes af himlen (stjerner om natten, fyrværkeri til nytår). */
  paaHimmel: (x: number, y: number) => void = (x, y) => { if (Math.random() < 0.5) flok(this, x, y, 'boble', 2, 20); else { sfx.tick(); fx.sparkle(x, y, '#fff3c4', 8, 160); } };

  // ---- Knapper, der følger skærmen ----
  /** Holder noget fast på skærmen, mens verdenen ruller. */
  fast(n: Node, x: number) { mere(n, () => { n.x = this.camX + x; }); n.x = this.camX + x; return n; }
  private knapper() {
    const { w, h } = this; gear(this); this.fast(this.nodes.at(-1)!, w - 44);
    let glad = 0; const nye = () => HEM.filter((q) => store.hem.includes(q.id)).length > gemt('set', 0);
    const b = this.add((g) => { const s = nye() ? 1 + Math.abs(Math.sin(this.t * 4)) * 0.08 : 1; g.scale(s, s); sprite(g, 'hub.bogknap', 150, 150, bogknap); if (nye()) { g.translate(40, -38); g.rotate(this.t * 0.8); starPath(g, 20); g.fillStyle = '#ffd75e'; g.fill(); } }, { y: 62, z: 940, hitW: 122, hitH: 122, tag: 'bog' });
    this.fast(b, w - 142); mere(b, (dt) => { glad -= dt; }); b.onDown = () => sfx.tap();
    b.onTap = () => { if (this.leaving) return; this.leaving = true; music.pause(); memory.last = null; void say('bog.aabn'); go(nav.bog, b.x - this.camX, b.y, '#ffd3e3'); };
    for (const s of [0, 1]) {
      const n = this.add((g) => { g.translate((s ? 1 : -1) * (this.idle > 7 ? Math.abs(Math.sin(this.t * 4)) * 9 : Math.sin(this.t * 2) * 3), 0); g.scale(s ? 1 : -1, 1); sprite(g, 'hub.pil', 120, 130, (q) => { shadow(q, 0, 48, 44, 0.2); clay(q, path((p) => { p.moveTo(-36, -40); p.lineTo(6, -40); p.quadraticCurveTo(16, -40, 22, -32); p.lineTo(44, -6); p.quadraticCurveTo(48, 0, 44, 6); p.lineTo(22, 32); p.quadraticCurveTo(16, 40, 6, 40); p.lineTo(-36, 40); p.quadraticCurveTo(-46, 40, -46, 30); p.lineTo(-46, -30); p.quadraticCurveTo(-46, -40, -36, -40); }), '#ffb35c', -40, 40, 7); line(q, '#fffaf0', 12, (p) => { p.moveTo(-10, -18); p.lineTo(12, 0); p.lineTo(-10, 18); }); }); }, { y: h * 0.4, z: 930, hitW: 104, hitH: 116, tag: s ? 'btn-right' : 'btn-left' });
      this.fast(n, s ? w - 58 : 58); mere(n, (dt) => { const on = s ? this.goal < this.worldW - w - 30 : this.goal > 30; n.enabled = on && !this.leaving; n.alpha = clamp(n.alpha + (on ? 4 : -7) * dt); });
      n.alpha = 0; n.onDown = () => sfx.tap(); n.onTap = () => { sfx.whoosh(); this.rul((Math.round(this.goal / w) + (s ? 1 : -1)) * w, 26); };
    }
  }

  // ---- Kamera: fingeren trækker, og en fjeder bærer verdenen videre ----
  rul(til: number, soft = 40) { this.goal = clamp(til, 0, this.worldW - this.w); this.soft = soft; }
  down(id: number, x: number, y: number) {
    const fixed = this.nodes.some((n) => n.z > 900 && n.enabled && (n.onDown || n.onTap) && n.hits(x, y, 6)), sx = x - this.camX, fart = this.vel;
    // Ruller verdenen, rammer fingeren det, der var dér et øjeblik før
    this.lag = fixed || Math.abs(fart) < 120 ? 0 : clamp(fart * 0.09, -80, 80); const X = x - this.lag;
    if (!this.pan && !fixed) { this.pan = { id, x: sx, y, cam: this.cam, maal: this.goal, on: false, hist: [{ x: sx, t: this.t }] }; this.vel = 0; this.goal = this.cam; }
    // Det, fingeren rammer præcist, går forud for sløret: en sommerfugl tæt på et spil må ikke åbne spillet
    const n = this['at'](X, y, 0) ?? this['at'](X, y, 0, true) ?? this['at'](X, y, 22) ?? this['at'](X, y, 14, true);
    if (n && !n.bag) { super.down(id, X, y); return; }
    // Kulisserne svarer først, når det er et tryk og ikke begyndelsen på et træk
    this.idle = 0; this.finger = { x, y, t: this.t }; if (this.venter) this.svar(); this.venter = { id, n: n ?? null, x: X, y, t: this.t };
  }
  private svar() { const v = this.venter; this.venter = null; if (!v || this.leaving) return; if (v.n && !v.n.dead) { v.n.poke(6); v.n.onDown?.(); if (v.n.onTap) v.n.onTap(); } else if (!v.n) this.tomt(v.x, v.y); }
  move(id: number, x: number, y: number) {
    super.move(id, x, y); const p = this.pan; if (!p || p.id !== id || this.leaving) return; const sx = x - this.camX, d = sx - p.x;
    // Små fingre ryster: først over 22 enheder er det et træk og ikke et tryk
    if (!p.on) { if (Math.abs(d) < 22 && Math.abs(y - p.y) < 60) return; this.moved.add(id); if (this.venter?.id === id) this.venter = null; if (Math.abs(d) < 22) return; p.on = true; p.x = sx; p.cam = this.cam; }
    const max = this.worldW - this.w, raw = p.cam - (sx - p.x), over = raw < 0 ? raw : raw > max ? raw - max : 0; this.cam = this.goal = raw - over + Math.sign(over) * 110 * (1 - Math.exp(-Math.abs(over) / 240)); // gummikant
    p.hist.push({ x: sx, t: this.t }); while (p.hist.length > 2 && this.t - p.hist[0].t > 0.09) p.hist.shift();
  }
  up(id: number, x: number, y: number, cancelled = false) {
    const p = this.pan, dragged = this.moved.delete(id); if (this.venter?.id === id) { if (cancelled) this.venter = null; else this.svar(); }
    if (dragged) super.up(id, -9999, -9999, true); else super.up(id, x - this.lag, y, cancelled);
    if (p?.id !== id) return; this.pan = null;
    // Et tryk, mens verdenen ruller, standser den kun et øjeblik. Har trykket selv sat et nyt mål, gælder det
    if (!p.on) { if (!this.leaving && this.goal === p.cam) this.rul(Math.round(p.maal / this.w) * this.w, 34); return; }
    const a = p.hist[0], b = p.hist.at(-1)!, v = this.t - b.t > 0.08 || cancelled ? 0 : -(b.x - a.x) / Math.max(0.016, b.t - a.t); this.vel = clamp(v, -4200, 4200); 
    // Verdenen falder altid til ro på en hel skærm, så intet spil bliver skåret over. Et lille svirp er nok til at komme videre
    const c = this.cam / this.w, side = Math.round(c + (this.vel * 0.34) / this.w); this.rul((this.vel > 250 ? Math.max(side, Math.ceil(c)) : this.vel < -250 ? Math.min(side, Math.floor(c)) : side) * this.w, 34);
  }
  private stepCam(dt: number) {
    if (!this.pan) { const o = Math.sqrt(this.soft), d = this.cam - this.goal, e = Math.exp(-o * dt), k = (this.vel + o * d) * dt; this.cam = this.goal + (d + k) * e; this.vel = (this.vel - o * k) * e; if (Math.abs(this.cam - this.goal) < 0.3 && Math.abs(this.vel) < 4) { this.cam = this.goal; this.vel = 0; } }
    this.camX = Math.round((this.cam + this.vip) * quality) / quality; // hele billedpunkter, så verdenen står skarpt
  }
  /** Et svagt vip til siden viser, at verdenen er større end skærmen. */
  private vip = 0; private vippet = 0;
  step(dt: number) { this.stepCam(dt); super.step(dt); }

  // ---- Fortælling ----
  private async greet() {
    if (memory.bloom) {
      memory.bloom = false; this.grow = 0; const n = store.flowers, b = this.beds[this.bed.at(-1) ?? 0] ?? this.an;
      await this.wait(0.8); this.a.lookAt(b.x - this.an.x, b.y - this.an.y + 100); this.a.react('point', 2); sfx.grow(); fx.sparkle(b.x, b.y - 30, '#ffd75e', 14, 220); await this.tween(this as { grow: number }, { grow: 1 }, 0.9, ease.elastic);
      const nyt = ({ 5: 'rainbow', 8: 'balloon', 12: 'hub.svane', 16: 'hub.karrusel', 20: 'hub.enhjoerning', 30: 'hub.raket' } as Record<number, Line>)[n]; await this.after(nyt ? say('flower', nyt) : say('flower'));
      if (nyt) this.vis(n); if (sleepIfTired()) return; if (nyt) return;
    } else { if (sleepIfTired()) return; await this.wait(0.7); this.a.react('wave', 1.6); }
    if (this.leaving) return; if (husk.hilst !== this.dag.nr) { husk.hilst = this.dag.nr; const l = this.hilsen(); if (l) { void say(l); return; } } void say('pick');
  }
  /** Dagens første hilsen. Sættes af dage.ts, når der er fest eller besøg. */
  hilsen: () => Line | null = () => null;
  /** Kører hen til det nye, der lige er kommet i verdenen. */
  private vis(n: number) { const u = { 12: 3.5, 16: 2.5, 20: 4.5, 30: 4.5 }[n]; if (u) this.rul(u * this.w - this.w / 2, 5); }

  update(dt: number) {
    if (traet(this) && !this.leaving) { this.leaving = true; sleepIfTired(); }
    this.takt++; this.a.step(dt); this.lys += clamp(this.maal - this.lys, -dt * 0.9, dt * 0.9); this.skridt(dt); const n = this.an;
    if (this.venter && this.t - this.venter.t > 0.15) this.svar();
    for (const s of this.stempler) if (this.takt % 40 === 0 && (s.n.dead || !this.seen(s.n.x, this.w * 0.45))) s.s.slip();
    if (!this.optagetAf) { if (this.finger && this.t - this.finger.t < 3) this.a.lookAt(this.finger.x - n.x, this.finger.y - n.y + 140); else if (this.idle > 1.5) this.a.lookAt(Math.sin(this.t * 0.5) * 90, 10); }
    // Indbydelse: et af de mindst besøgte steder på skærmen hopper lidt. Kun ét ad gangen, så øjet ved hvorhen
    if (this.idle > 5 && this.t - this.asked > 4 && !this.leaving) { this.asked = this.t; const l = GAMES.filter((g) => this.seen(this.marks.get(g)!.x, -90)).sort((a, b) => (store.plays[a] ?? 0) - (store.plays[b] ?? 0)).slice(0, 3); if (l.length) this.marks.get(pick(l))!.poke(5); }
    if (this.idle > 9 && this.vippet < 3 && !this.pan) { this.vippet++; this.idle = 3; const s = this.cam > this.worldW - this.w - 90 ? -1 : 1; void this.tween(this as unknown as { vip: number }, { vip: s * 70 }, 0.7, ease.inOut).then(() => this.tween(this as unknown as { vip: number }, { vip: 0 }, 0.8, ease.inOut)); }
  }
  private asked = 0;
  drawBack(g: G) {
    const i = Math.min(1, Math.floor(this.lys)), f = this.lys - i; g.save(); g.translate(this.camX, 0); grad(g, this.w, this.h * 0.44, ...HIMMEL[i].map((c, j) => mix(c, HIMMEL[i + 1][j], f))); g.restore();
  }
}
