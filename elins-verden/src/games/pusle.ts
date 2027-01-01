import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx } from '../engine/particles';
import { bell, hiss, say, sfx, tone, type Line } from '../engine/audio';
import { clamp, dist, ease, lerp, pick, rand, seeded, shuffle } from '../engine/util';
import { box, fill, line, live, quality, sprite } from '../art/kit';
import { sprite2 } from '../art/places';
import { MH, MOTIVER, MW, egne, klar, slipMotiv, tegnMotiv } from '../art/motiv';
import { aeskeBund, bord, brikSti, dug, gavepapir, kortramme, laag, laerred, lige, maatte, midte, omfang, omrids, ramme, skaer, slip, snit, tegnBrik, traebrik, type Ark, type Klip, type Snit } from '../art/pusle-brik';
import { nyt, opgave, save, store, type Store } from '../store';

// ---- Opgaverne ----
/** svag: billedet ses svagt under brikkerne. ramme: kun rammen, billedet er på æsken. gaest: fremmede brikker skal sorteres fra. drej: brikker, der vender forkert. kant: kanten først. skjult: ingen ved, hvad det bliver. mangler: de sidste brikker skal vælges blandt næsten ens. */
export const TYPER = { svag: [1, 3], ramme: [1, 6], gaest: [2, 8], drej: [3, 8], kant: [4, 8], skjult: [5, 8], mangler: [5, 8] } as const;
export type Type = keyof typeof TYPER;
/** Et puslespil, som det gemmes: resten (snit, rækkefølge, drejning) følger af frøet. */
export type Plan = NonNullable<Store['pusle']> & { type: Type };
const STORE: [number, number][] = [[2, 2], [3, 2], [3, 3], [4, 3], [4, 3], [4, 4], [5, 4], [6, 4]];
/** Hvor mange brikker? De små trin har flere små puslespil, de store ét stort og et lille. */
export function stoerrelse(niveau: number, runde: number, type: Type): [number, number] {
  if (type === 'mangler') return niveau > 7 ? [6, 4] : [4, 3];
  const k = niveau < 3 ? Math.min(niveau - 1 + (runde > 1 ? 1 : 0), 2) : niveau === 3 ? 2 + Math.min(runde, 1) : niveau > 5 && runde ? 3 : niveau - 1; return STORE[k];
}
export function lavPlan(type: Type, niveau: number, runde: number, motiv: string, gm: string, froe: number): Plan {
  const [n, m] = stoerrelse(niveau, runde, type), N = n * m;
  return { dag: new Date().toDateString(), motiv, type, n, m, froe, spor: type === 'svag' || niveau < 5, gaester: type !== 'gaest' ? 0 : niveau < 4 ? 1 : 2, gm, vend: type === 'drej' ? (niveau < 4 ? 2 : Math.ceil(N * (niveau < 6 ? 0.5 : 0.8))) : type === 'gaest' && niveau > 6 ? 3 : 0, runde, fast: [] };
}
/** Hullerne i 'mangler' og det, man kan vælge imellem. */
const huller = (niveau: number) => ({ n: niveau < 6 ? 2 : 3, valg: niveau < 7 ? 2 : 3 });

/** ægte brikker har deres egen plads; gæster og lokkebrikker har −1. */
interface Brik { nr: number; plads: number; n: Node; sti: Path2D; ark: number; fast: boolean; /** I æsken, endnu ikke på bordet. */ gemt: boolean; drej: number; vis: number; galt: '' | 'form' | 'billede' | 'gaest'; hul: number; fejl: number; maal: Maal[]; lys: number; op: number; afvist: number; skaev: number; kant: number; /** Størrelse på måtten, og hvor langt brikkens synlige midte er fra pladsens. */ s: number; mx: number; my: number }
interface Maal extends Target { felt: number }
const PYNTFARVE = ['#ffcb3a', '#6cc4ef', '#ff8fba', '#8fd07a', '#b99bf0'], GAEST = -2, FARVER = ['#9b6bdf', '#ff8a4a', '#3f9cf0', '#4fbf63', '#ff6f91'];
/** Sat, når scenen bygges om midt i det hele: så fortsætter hun uden at skulle vælge igen. */
let direkte = 0;

/** Det rigtige puslespil: brikkerne trækkes på plads og klikker, og til sidst bliver billedet levende. */
export class Puslespil extends Game {
  id = 'pusle' as const; maxLevel = 8; rounds = 3;
  private pl: Plan | null = null; private z: Snit | null = null; private brikker: Brik[] = []; private ark: Ark | null = null; private kilde: HTMLCanvasElement | null = null; private kilde2: HTMLCanvasElement | null = null; private klip: Klip[] = [];
  private s = 1; private felter: Pt[] = []; private dx = 150; private spiller = false; private loest: (() => void) | null = null; private ting: Node[] = [];
  private fejl = 0; private hjulpet = 0; private gaver = 0; private sidst: Brik | null = null; private raekke = 0; private drypLagt = false; private drypHer: Brik | null = null; private midtLukket = false; private talt = false;
  private aeske: Node | null = null; private kig = 0; private kurv: Node | null = null; private valg: Node[] = []; private valgt: ((i: number) => void) | null = null; private vaelgNr = 0; /** Hele puslespil lagt i dette besøg: det store kommer altid, også når de manglende brikker kom først. */ private hele = 0; /** Billederne fra dette besøg: de kommer ikke igen med det samme. */ private lagt: string[] = []; private raad = 0;
  // ---- Bordet ----
  private get bx() { return this.w - 22 - MW / 2; }
  private get by() { return 74 + MH / 2 + (this.h - 800) * 0.35; }
  /** Måtterne: til venstre for billedet og nedenunder. */
  private get matter(): [number, number, number, number][] { const { w, h } = this, b = this.by + MH / 2 + 20; return [[14, 156, w - 22 - MW - 14 - 14 - 12, h - 340 - 156], [206, b, w - 220, h - 8 - b]]; }

  setup() {
    this.rounds = this.level < 3 ? 3 : 2; const g = store.pusle; if (g && g.dag !== new Date().toDateString()) { store.pusle = null; save(); }
    if (g && Date.now() - direkte < 8000) this.done = Math.min(g.runde, this.rounds - 1);
  }
  bevar() { direkte = Date.now(); this.gem(); }
  leave() { this.ryd(); if (!this.finished) slipMotiv(); } // gavesalen viser straks hendes billede, så det bliver liggende
  drawBack(g: G) { sprite2(g, 'pusle-bord', this.w, this.h, (q) => bord(q, this.w, this.h)); }
  private ryd() {
    for (const b of this.brikker) b.n.dead = true; for (const n of this.ting) n.dead = true; this.brikker = []; this.ting = []; this.aeske = this.kurv = null; this.drypHer = this.sidst = null;
    slip(this.ark?.c); slip(this.kilde); slip(this.kilde2); this.ark = this.kilde = this.kilde2 = null; this.klip = []; this.z = null;
  }

  // ---- Valget ----
  private async motiver(halv = ''): Promise<string[]> {
    const l = this.level, max = l < 3 ? 1 : l < 5 ? 2 : 3, alle = MOTIVER.map((m) => m.id), let_ = MOTIVER.filter((m) => m.svaer <= max && (l < 6 || m.svaer > 1)).map((m) => m.id), fra = let_.length > 4 ? let_ : alle, ud: string[] = [];
    if (halv) ud.push(halv);
    // Ét af hendes egne. Kun det valgte hentes frem: tegninger fylder
    for (let mine = (await this.after(egne())).filter((k) => k !== halv && !this.lagt.includes(k)); mine.length && ud.length < (halv ? 2 : 1);) { const id = nyt('pusle.egen', mine); if (await this.after(klar(id))) ud.push(id); mine = mine.filter((k) => k !== id); }
    for (let g = 0; ud.length < 3 && g < 30; g++) { const fri = fra.filter((k) => !ud.includes(k) && !this.lagt.includes(k)), id = nyt('pusle.motiv', fri.length ? fri : alle, Math.max(3, Math.floor(fra.length * 0.6))); if (!ud.includes(id) && await this.after(klar(id))) ud.push(id); }
    const l3 = shuffle(ud.slice(halv ? 1 : 0)); if (halv) l3.splice(1, 0, halv); return l3; // det halve puslespil ligger i midten
  }
  /** Tre billeder (eller tre lukkede æsker) at vælge imellem. Ligger der et halvt puslespil fra tidligere i dag, er det det ene. */
  private async vaelg(i: number): Promise<{ pl: Plan; kort: Node | null }> {
    slipMotiv(); const g = store.pusle as Plan | null, gl = g && g.type in TYPER && await this.after(klar(g.motiv)) && (!g.gm || await this.after(klar(g.gm))) ? g : null; if (gl && Date.now() - direkte < 8000) { direkte = 0; this.vaelgNr = 1; return { pl: gl, kort: null }; }
    const type = opgave('pusle', TYPER as unknown as Record<Type, [number, number]>, this.level), halv = this.vaelgNr++ ? null : gl, ids = await this.motiver(halv?.motiv), hem = type === 'skjult'; if (i && this.vaelgNr === 1) { this.hele = i; if (this.making?.k === 'puslespil') this.lagt.push(this.making.motiv); } // hun var hjemme midt i besøget
    const N = ids.length, bred = Math.min(326, (this.w - 50) / N), zoom = Math.min(1, (bred - 22) / 308), c0 = Math.floor(rand(5)), hz = halv && snit(halv.n, halv.m, halv.froe);
    const kort = ids.map((id, j) => {
      const lukket = hem && !(halv && j === 1), x = this.w / 2 + (j - (N - 1) / 2) * bred, y = this.h * 0.4, farve = FARVER[(c0 + j) % 5];
      const n = this.add((q) => {
        if (lukket) { const r = Math.sin(this.t * 2.2 + j * 2) > 0.86 ? Math.sin(this.t * 34) * 0.025 : 0; q.rotate(r); sprite(q, 'pusle-hem' + farve, 320, 290, (p) => { aeskeBundStor(p, farve); gavepapir(p, farve, 290, 218); }); return; }
        sprite(q, 'pusle-kort' + farve, 330, 290, (p) => kortramme(p, farve));
        live(q, 'pusle-motiv' + j, 282, 212, (p) => { p.scale(280 / MW, 280 / MW); p.translate(-MW / 2, -MH / 2); if (halv && hz && j === 1) { fill(p, box(0, 0, MW, MH, 3), '#efe3cf'); p.save(); p.translate(MW / 2, MH / 2); omrids(p, hz, 'rgba(140,100,80,.5)', 5); p.restore(); const s = new Path2D(); for (const f of halv.fast) if (f < halv.n * halv.m) { const m = midte(hz, f); s.addPath(brikSti(hz, f), new DOMMatrix([1, 0, 0, 1, m.x, m.y])); } p.clip(s); } tegnMotiv(p, id, this.t + j); });
      }, { x, y: y + 500, z: 20 + j, scale: zoom, hitW: 300, hitH: 234, tag: 'valg:' + j });
      n.update = () => { n.rot = Math.sin(this.t * 1.1 + j * 2.1) * 0.018; }; void this.tween(n, { y }, 0.6, ease.back, 0.05 + j * 0.1); n.onDown = () => sfx.pick(); n.onTap = () => this.valgt?.(j); return n;
    });
    // Løse træbrikker på bordet, mens hun vælger. De hopper, når man rører dem
    const pynt = [0, 1, 2, 3, 4].map((j) => { const x = lerp(300, this.w - 110, j / 4), y = this.h - 118 + (j % 2) * 34, n = this.add((g) => sprite(g, 'pusle-pynt' + j, 200, 180, (q) => traebrik(q, PYNTFARVE[j], j)), { x, y, z: 5, rot: Math.sin(j * 2.3) * 0.4, scale: 0, hitW: 130, hitH: 120, bag: true, tag: 'pynt' }); void this.tween(n, { scale: 1 }, 0.35, ease.back, 0.3 + j * 0.06); n.onDown = () => { sfx.boing(); void this.tween(n, { y: y - 70, rot: n.rot + 1.2 }, 0.22).then(() => this.tween(n, { y }, 0.35, ease.bounce)); }; return n; });
    this.valg = kort; void this.ask(halv ? 'pusle.videre' : hem ? 'pusle.aeske' : 'pusle.vaelg'); await this.wait(0.35); this.hints = this.idle = 0; this.hint = () => ({ from: kort[Math.min(1, N - 1)] });
    const j = await new Promise<number>((r) => { this.valgt = r; }); this.valgt = null; this.hint = null; this.hints = this.idle = 0; this.valg = []; this.prompt = []; sfx.yes(1); const v = kort[j]; fx.sparkle(v.x, v.y, '#ffd75e', 14, 320); this.dryp.react('cheer', 1);
    for (const n of pynt) { n.enabled = false; void this.tween(n, { scale: 0 }, 0.3, ease.in).then(() => { n.dead = true; }); } for (const n of kort) { n.enabled = false; n.update = undefined; if (n !== v) void this.tween(n, { y: this.h + 260, rot: rand(0.4, -0.4) }, 0.45, ease.in).then(() => { n.dead = true; }); } void this.tween(v, { rot: 0 }, 0.2);
    let gm = ''; if (type === 'gaest') { const l = MOTIVER.map((m) => m.id).filter((k) => k !== ids[j]); gm = pick(l); await this.after(klar(gm)); }
    if (halv && j === 1) { halv.runde = i; return { pl: halv, kort: v }; }
    return { pl: { ...lavPlan(type, this.level, this.level > 5 ? this.hele : i, ids[j], gm, Math.floor(rand(1e9))), runde: i }, kort: v };
  }

  // ---- En runde ----
  async round(i: number) {
    const { pl, kort } = await this.vaelg(i); const hem = pl.type === 'skjult', frisk = !pl.fast.length; this.pl = pl; this.fejl = this.hjulpet = this.gaver = this.raekke = this.raad = 0; this.midtLukket = false;
    if (kort && !hem) { kort.z = 15; sfx.whoosh(); void this.tween(kort, { scale: MW / 280 }, 0.55, ease.inOut); await this.tween(kort, { x: this.bx, y: this.by }, 0.55, ease.inOut); }
    this.byg(pl, !!kort && !hem && frisk); if (kort) { if (hem) { sfx.whoosh(); const a = this.aeskeHjem; kort.z = 41; void this.tween(kort, { ...a, scale: 0.56 }, 0.55, ease.inOut).then(() => { kort.dead = true; }); await this.wait(0.5); } else kort.dead = true; }
    await this.delUd(pl, !!kort && !hem && frisk);
    const faerdig = new Promise<void>((r) => { this.loest = r; }); void this.ask(...this.linjer()); this.hint = () => this.hjaelp(); this.spiller = true; if (this.faerdig()) this.loest!();
    await faerdig; this.spiller = false; this.loest = null; this.hint = null; this.prompt = [];
    if (store.pusle === pl) { store.pusle = null; save(); } // et andet halvt puslespil bliver liggende
    // Et par skæve forsøg hører med til at lægge puslespil; kun mange tæller
    const taal = pl.type === 'mangler' ? 2 : Math.ceil((pl.n * pl.m) / 4) + 1; this.mistakes = this.fejl <= taal ? 0 : this.fejl <= taal * 2.5 ? 1 : 3; this.hints = this.hjulpet > (pl.type === 'mangler' ? 0 : 1 + pl.n * pl.m * 0.2) ? 2 : 1; // i 'mangler' er hver brik en hel opgave
    const m = this.making; if (!m || m.k !== 'puslespil' || m.n * m.m <= pl.n * pl.m) this.making = { k: 'puslespil', motiv: pl.motiv, n: pl.n, m: pl.m };
    if (pl.type !== 'mangler') this.hele++; this.lagt.push(pl.motiv); await this.levende(pl); this.ryd(); this.pl = null;
  }
  /** Opgaven, som den er lige nu: når gæsterne er sorteret fra, eller alt vender rigtigt, skal Dryp ikke blive ved med at sige det. */
  private linjer(): Line[] {
    const ty = this.pl!.type, l: Line[] = []; if (ty === 'svag') return ['pusle.saml']; if (ty === 'skjult') return ['pusle.skjult']; if (ty === 'mangler') return ['pusle.mangler']; if (this.midtLukket) return ['pusle.kantfoerst'];
    if (this.brikker.some((b) => b.galt === 'gaest' && !b.fast)) l.push('pusle.gaest'); if (this.brikker.some((b) => b.drej && !b.fast)) l.push('pusle.drej'); return l.length ? l : ['pusle.ramme'];
  }
  private get aeskeHjem() { const v = this.matter[0]; return { x: clamp((146 + v[0] + v[2]) / 2, 232, 300), y: 90 }; }

  /** Skærer brikkerne og stiller bordet op. */
  private byg(pl: Plan, hel: boolean) {
    const z = (this.z = snit(pl.n, pl.m, pl.froe)), R = seeded(pl.froe + 1), N = pl.n * pl.m, q = Math.min(quality, 2), pad = Math.ceil(z.tap) + 6, { bx, by } = this; this.klip = []; this.brikker = [];
    this.kilde = laerred(q, (g) => tegnMotiv(g, pl.motiv, 1)); this.midtLukket = pl.type === 'kant';
    const ny = (b: Partial<Brik> & { sti: Path2D }, k: { x: number; y: number; kilde: HTMLCanvasElement }) => {
      const nr = this.brikker.length, n = this.add((g) => this.tegn(g, o), { x: bx, y: by, z: 30 + nr * 0.01, alpha: 0, enabled: false, hitW: z.cw * 1.06, hitH: z.ch * 1.06, tag: 'brik' + nr });
      const o: Brik = { nr, plads: -1, n, ark: this.klip.length, fast: false, gemt: true, drej: 0, vis: 0, galt: '', hul: -1, fejl: 0, maal: [], lys: 0, op: 0, afvist: -9, skaev: 0, kant: 0, s: 1, mx: 0, my: 0, ...b }; this.klip.push({ sti: b.sti, ...k }); this.brikker.push(o);
      n.update = (dt) => { const oppe = n.z >= 1000; o.op += ((oppe ? 1 : 0) - o.op) * (1 - Math.exp(-16 * dt)); o.lys = Math.max(0, o.lys - dt * 1.9); o.vis += (Math.round(o.vis + shortest(o.vis, o.drej)) - o.vis) * (1 - Math.exp(-15 * dt)); }; return o;
    };
    // På måtten vises brikkerne så store, der er plads til: helst mindst 1,8 cm på den mindste iPad. Dem med tapper op og ned lidt mindre
    const s = (this.s = Math.min(0.92, 168 / (z.ch + z.tap * (pl.m > 2 ? 1.05 : 0.92)))), maal = (q: Snit, i: number) => { const o = omfang(q, i); return pl.vend ? { s: s * 0.92 } : { s: clamp(168 / o.h, s * 0.86, s), mx: o.x, my: o.y }; };
    for (let i = 0; i < N; i++) { const p = midte(z, i); ny({ plads: i, sti: brikSti(z, i), kant: lige(z, i), ...maal(z, i) }, { ...p, kilde: this.kilde }); }
    if (pl.gaester) { // gæsterne er skåret af et andet billede med et andet snit, og aldrig et hjørne: så ville formen røbe for lidt
      const z2 = snit(pl.n, pl.m, pl.froe + 77), k2 = (this.kilde2 = laerred(q, (g) => tegnMotiv(g, pl.gm, 1))), l = Array.from({ length: N }, (_, i) => i).filter((i) => lige(z2, i) < 2 || N < 9).sort(() => R() - 0.5), ulig = ulighed(z, this.kilde, k2);
      // … og den skal kunne kendes på billedet: vælg blandt dem, der ligner puslespillets egne brikker mindst
      const u = new Map(l.map((i) => [i, Math.min(...Array.from({ length: N }, (_, j) => ulig(midte(z, j), midte(z2, i))))])); l.sort((a, b) => u.get(b)! - u.get(a)!).splice(pl.gaester + 2); l.sort(() => R() - 0.5);
      for (const i of l.slice(0, pl.gaester)) ny({ sti: brikSti(z2, i), galt: 'gaest', kant: lige(z2, i), ...maal(z2, i) }, { ...midte(z2, i), kilde: k2 });
    }
    if (pl.type === 'mangler') this.lokkere(z, R, ny);
    this.ark = skaer(this.klip, z.cw + pad * 2, z.ch + pad * 2, q);
    // Hvem vender forkert? Gæsterne aldrig: de skal kendes på billedet
    const k = this.brikker.filter((b) => b.plads >= 0).sort(() => R() - 0.5); for (const b of k.slice(0, pl.vend)) b.vis = b.drej = z.cw === z.ch || R() < 0.5 ? 1 + Math.floor(R() * 3) : 2;
    for (const b of this.brikker) { b.maal = this.maal(b); if (pl.fast.includes(b.nr) || b.hul === -3) { if (b.plads < 0) { b.fast = true; b.gemt = false; b.n.dead = true; continue; } this.sid(b); } }
    if (pl.type === 'mangler') for (const b of this.brikker) if (b.plads >= 0 && b.hul < 0) this.sid(b);
    if (this.midtLukket && this.brikker.every((b) => b.fast || b.kant === 0)) this.midtLukket = false;
    // Rammen, dugen, æsken og gæsternes æske
    const T = (n: Node) => { this.ting.push(n); return n; };
    this.matterNoder = []; const r = T(this.add((g) => this.tegnRamme(g, pl, z), { x: bx, y: by, z: 3, alpha: hel ? 1 : 0 })); if (!hel) void this.tween(r, { alpha: 1 }, 0.3);
    for (const [x, y, b, h] of this.matter) { const k = T(this.add((g) => sprite(g, 'pusle-matte' + Math.round(b), b + 20, h + 20, (p) => maatte(p, b, h)), { x: x + b / 2, y: y + h / 2, z: 1, alpha: 0 })); this.matterNoder.push(k); void this.tween(k, { alpha: 1 }, 0.35); }
    if (this.midtLukket) { const b = (z.n - 2) * z.cw, h = (z.m - 2) * z.ch, d = T(this.add((g) => sprite(g, `pusle-dug${b | 0}x${h | 0}`, b + 40, h + 40, (p) => dug(p, b, h)), { x: bx, y: by, z: 6, scale: 0 })); d.tag = ''; this.dug = d; void this.tween(d, { scale: 1 }, 0.4, ease.back, 0.3); }
    const a = (this.aeske = T(this.add((g) => this.tegnAeske(g, pl), { ...this.aeskeHjem, z: 40, scale: 0, hitW: 176, hitH: 140, tag: 'aeske' }))); void this.tween(a, { scale: 0.94 }, 0.4, ease.back, pl.type === 'skjult' ? 0.5 : 0.1);
    a.onDown = () => { sfx.pop(); fx.puff(a.x, a.y - 50, '#fffaf0', 3); }; a.onTap = () => {}; // hold: billedet kigges frem (update)
    if (pl.gaester) { const v = this.matter[0], n = (this.kurv = T(this.add((g) => this.tegnKurv(g), { x: v[0] + v[2] - 78, y: v[1] + v[3] - 66, z: 8, scale: 0 }))); void this.tween(n, { scale: 1 }, 0.4, ease.back, 0.2); }
    this.pladser(z);
  }
  private dug: Node | null = null; private matterNoder: Node[] = [];
  /** Hvor store er brikkerne på måtten, og hvor er der plads? */
  private pladser(z: Snit) {
    const s = this.s, dx = (this.dx = z.cw * s + z.tap * s * 0.85 + 5), dy = 152; this.felter = []; let mangler = this.brikker.filter((b) => !b.fast && !b.n.dead).length;
    for (const [x, y, b, h] of this.matter) { const m = Math.max(1, Math.floor((h + 6) / dy)), n = Math.min(Math.max(0, Math.floor((b - 4) / dx + 0.13)), m > 1 ? 9 : Math.max(3, mangler)); /* få brikker fordeles over hele måtten */
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = { x: x + (b * (i + 0.5)) / n, y: y + (h * (j + 0.5)) / m - (m < 2 ? 6 : 0) }; if (!this.kurv || Math.abs(p.x - this.kurv.x) > 74 + dx / 2 - 8 || Math.abs(p.y - this.kurv.y) > 120) this.felter.push(p); } mangler -= this.felter.length;
    }
    this.felter.reverse(); // nederst først: dér er der kortest op til billedet
  }
  /** Lokkebrikkerne: enten rigtigt billede med en forkert tap eller rigtig form med et andet stykke af billedet. */
  private lokkere(z: Snit, R: () => number, ny: (b: Partial<Brik> & { sti: Path2D }, k: { x: number; y: number; kilde: HTMLCanvasElement }) => Brik) {
    const h = huller(this.level), N = z.n * z.m, l = Array.from({ length: N }, (_, i) => i).sort(() => R() - 0.5), hul = [l[0]];
    // Sider, hvor naboen ligger fast. Kun dér må en lokkebrik være forkert: ellers kunne to lokkebrikker passe til hinanden
    const faste = (i: number, H: number[]) => [0, 1, 2, 3].filter((j) => [i >= z.n, i % z.n < z.n - 1, i < N - z.n, i % z.n > 0][j] && !H.includes(i + [-z.n, 1, z.n, -1][j])), kan = (i: number) => !hul.includes(i) && [...hul, i].every((o) => faste(o, [...hul, i]).length >= h.valg - 1);
    // På øverste trin ligger hullerne op ad hinanden, så naboerne ikke røber så meget
    for (const i of l.slice(1)) if (hul.length < h.n && kan(i) && (this.level < 7 || hul.some((o) => dist(i % z.n, (i / z.n) | 0, o % z.n, (o / z.n) | 0) === 1))) hul.push(i); for (const i of l) if (hul.length < h.n && kan(i)) hul.push(i);
    const ulig = ulighed(z, this.kilde!, this.kilde!);
    for (const i of hul) {
      const b = this.brikker[i], p = midte(z, i); b.hul = i; const inde = faste(i, hul).sort(() => R() - 0.5);
      const andre = Array.from({ length: N }, (_, j) => j).filter((j) => j !== i).map((j) => ({ ...midte(z, j), u: ulig(p, midte(z, j)) })).filter((o) => o.u > 0.25).sort((a, c) => a.u - c.u);
      for (let v = 0; v < h.valg - 1; v++) { const o = (v + i) % 2 === 0 ? andre[Math.floor(R() * Math.min(4, andre.length))] : undefined; if (o) ny({ sti: b.sti, galt: 'billede', hul: i, kant: b.kant, s: b.s, mx: b.mx, my: b.my }, { x: o.x, y: o.y, kilde: this.kilde! }); else ny({ sti: brikSti(z, i, inde[v % inde.length]), galt: 'form', hul: i, kant: b.kant, s: b.s, mx: b.mx, my: b.my }, { ...p, kilde: this.kilde! }); }
    }
  }
  /** Alle pladser er mål hele tiden, så et forkert sted også er et svar. Den rigtige griber lidt længere ud. */
  private maal(b: Brik): Maal[] {
    const z = this.z!, r = Math.min(z.cw, z.ch), l: Maal[] = [];
    for (let i = 0; i < z.n * z.m; i++) { const p = midte(z, i); l.push({ felt: i, x: this.bx - MW / 2 + p.x, y: this.by - MH / 2 + p.y, r: r * (i === b.plads || i === b.hul ? 0.62 : 0.38), open: () => !this.brikker[i]?.fast }); }
    if (this.pl!.gaester) { const v = this.matter[0]; l.push({ felt: GAEST, x: v[0] + v[2] - 78, y: v[1] + v[3] - 66, r: 84 }); } return l;
  }
  private skaermPlads(i: number) { const p = midte(this.z!, i); return { x: this.bx - MW / 2 + p.x, y: this.by - MH / 2 + p.y }; }
  /** Lægger brikken fast uden ståhej (når noget hentes frem igen). */
  private sid(b: Brik) { const p = this.skaermPlads(b.plads); Object.assign(b.n, { ...p, z: 10, alpha: 1, scale: 1, enabled: true, drag: undefined, bag: true }); b.fast = true; b.gemt = false; b.drej = b.vis = 0; b.n.onDown = () => { b.n.poke(-2); b.lys = 0.5; sfx.tick(); }; }

  /** Billedet slår revner, brikkerne hopper ned på måtten, og resten ryger i æsken. */
  private async delUd(pl: Plan, hel: boolean) {
    const R = seeded(pl.froe + 2), N = pl.n * pl.m, loese = this.brikker.filter((b) => !b.fast && !b.n.dead);
    // Hjørner og kanter kommer lidt før midten, så der altid er en brik, der kan begyndes med
    const tal = new Map(loese.map((b) => [b, pl.type === 'mangler' ? R() : pl.type === 'kant' ? R() + (b.kant ? 0 : 1) : b.galt ? R() * 0.7 : R() * 0.9 + (b.kant === 2 ? 0 : b.kant ? 0.2 : 0.55)])); if (pl.type === 'kant') loese.filter((b) => !b.kant).sort((a, b) => tal.get(a)! - tal.get(b)!).slice(0, N > 12 ? 3 : 2).forEach((b) => tal.set(b, R() * 0.5));
    this.bunke = loese.sort((a, b) => tal.get(a)! - tal.get(b)!);
    if (hel) { // hun ser hele billedet et øjeblik, før det falder fra hinanden
      for (const b of loese) if (b.plads >= 0) { Object.assign(b.n, this.skaermPlads(b.plads), { alpha: 1, scale: 1 }); b.vis = 0; }
      const d = this.brikker.map((b) => b.drej); for (const b of this.brikker) b.drej = 0; await this.wait(0.45); hiss(1400, { dur: 0.08, vol: 0.3 }); for (let i = 0; i < 4; i++) tone(260 - i * 30, { to: 120, dur: 0.06, vol: 0.3, at: i * 0.05 }); for (const b of loese) { b.n.poke(rand(4, 2)); b.lys = 0.7; } await this.wait(0.35); this.brikker.forEach((b, i) => { b.drej = d[i]; });
    }
    const fremme = this.bunke.splice(0, this.felter.length), a = this.aeskeHjem;
    if (hel) this.bunke.forEach((b, i) => { void this.tween(b.n, { ...a, scale: 0.16 }, 0.5, ease.inOut, 0.02 * i).then(() => { b.n.alpha = 0; }); }); else for (const b of this.bunke) Object.assign(b.n, { ...a, alpha: 0, scale: 0.16 });
    await Promise.all(fremme.map((b, i) => this.frem(b, hel, 0.05 * i))); await this.wait(0.1);
  }
  private bunke: Brik[] = [];
  /** En brik kommer ud på måtten, fra billedet eller op af æsken. */
  private async frem(b: Brik, herfra = false, vent = 0) {
    const a = this.aeskeHjem, n = b.n, h = this.ledig(b); b.gemt = false; if (!herfra || b.plads < 0) Object.assign(n, { ...a, scale: 0.16, alpha: 1 }); n.alpha = 1; this.tag(b, h);
    n.z = 60 + b.nr * 0.01; void this.tween(n, { scale: b.s }, 0.5, ease.back, vent); await this.tween(n, h, 0.5, ease.inOut, vent); if (n.dead || b.fast) return; n.z = 30 + b.nr * 0.01; n.enabled = true; n.poke(4); tone(rand(330, 260), { to: 180, dur: 0.05, vol: 0.12 });
  }
  /** Gør brikken til noget, man kan tage. */
  private tag(b: Brik, h: Pt) {
    const own = (t: Target) => (t as Maal).felt;
    b.n.drag = {
      home: { ...h, scale: b.s }, targets: () => b.maal,
      accepts: (t) => (b.galt === 'gaest' ? own(t) === GAEST : b.plads >= 0 && own(t) === b.plads && b.drej % 4 === 0 && !(this.midtLukket && !b.kant)),
      onPick: () => { this.sidst = b; b.skaev = 0; if (this.drypHer === b) { this.drypHer = null; b.n.drag!.home = { ...this.ledig(b), scale: b.s }; void say('tur.fejl'); } },
      onAccept: () => (b.galt === 'gaest' ? this.iKurv(b) : this.laeg(b)), onReject: (t) => this.nej(b, own(t)),
    };
  }
  /** Et frit sted på måtten: et felt uden andre brikker, helst tæt på (x, y). */
  private ledig(b: Brik, ved?: Pt): Pt {
    const andre = this.brikker.filter((o) => o !== b && !o.fast && !o.gemt && o.n.drag && this.drypHer !== o).map((o) => { const h = o.n.drag!.home; return { x: h.x + o.mx * o.s, y: h.y + o.my * o.s }; }), hjem = (p: Pt) => ({ x: p.x - b.mx * b.s, y: p.y - b.my * b.s }), set = ved && { x: ved.x + b.mx * b.s, y: ved.y + b.my * b.s }, fri = (p: Pt) => andre.every((o) => Math.abs(o.x - p.x) > this.dx * 0.78 || Math.abs(o.y - p.y) > 104);
    const l = [...(set ? [set] : []), ...this.felter].filter(fri); if (l.length) return hjem(set ? l.sort((p, q) => dist(p.x, p.y, set.x, set.y) - dist(q.x, q.y, set.x, set.y))[0] : l[0]);
    let bedst = this.felter[0], m = -1; for (let i = 0; i < 60; i++) { const [x, y, w, h] = pick(this.matter), p = { x: x + rand(w - 60, 60), y: y + rand(h - 60, 60) }, d = Math.min(...andre.map((o) => dist(o.x, o.y, p.x, p.y)), 999); if (d > m) { m = d; bedst = p; } } return hjem(bedst);
  }

  // ---- Fingeren ----
  up(id: number, x: number, y: number, cancelled = false) {
    const d = this.drags.get(id), b = d && this.brikker.find((o) => o.n === d.node), hjem = b?.n.drag?.home; super.up(id, x, y, cancelled);
    if (!d || !b || b.fast || !b.n.drag || b.n.dead || !b.n.enabled) return;
    if (!d.far) { if (this.pl?.vend && !cancelled) { this.selected = null; this.drejDen(b); } return; }
    if (b.afvist === this.t || cancelled || !hjem) return;
    // Sluppet ude på bordet: dér må den godt ligge. Ellers glider den hjem
    const r = this.s * 0.5, p = this.matter.map(([mx, my, mw, mh]) => ({ x: clamp(b.n.x, mx + this.z!.cw * r, mx + mw - this.z!.cw * r), y: clamp(b.n.y, my + Math.min(mh / 2, this.z!.ch * r), my + mh - Math.min(mh / 2, this.z!.ch * r)) })).sort((a, c) => dist(a.x, a.y, b.n.x, b.n.y) - dist(c.x, c.y, b.n.x, b.n.y))[0];
    if (b.galt === 'gaest' && this.kurv && dist(p.x, p.y, this.aeskeHjem.x, this.aeskeHjem.y) < 110) { this.kurv.poke(12); void say('pusle.gaest'); } // den forkerte af de to æsker
    if (dist(p.x, p.y, b.n.x, b.n.y) < 90 && !(this.kurv && dist(p.x, p.y, this.kurv.x, this.kurv.y) < 120)) b.n.drag.home = { ...this.ledig(b, p), scale: b.s }; void this.sendHome(b.n, 0.35); tone(200, { to: 150, dur: 0.05, vol: 0.14 });
  }
  private drejDen(b: Brik) { b.drej = (b.drej + 1) % 4; b.n.poke(5); tone(420, { to: 640, dur: 0.09, vol: 0.24 }); hiss(1800, { dur: 0.04, vol: 0.1 }); if (b.drej === 0 && b.plads >= 0) b.lys = 0.6; }

  /** Klik! Brikken sidder, hopper en anelse, og naboerne giver sig. */
  private laeg(b: Brik, dryp = false) {
    const p = this.skaermPlads(b.plads), n = b.n, pl = this.pl!, z = this.z!; n.drag = undefined; n.enabled = false; b.fast = true; n.z = 12; this.raekke++; b.skaev = 0; if (this.drypHer === b) this.drypHer = null;
    void this.tween(n, p, 0.1, ease.out).then(() => { b.lys = 1; sfx.snap(); bell(392 * 2 ** ([0, 2, 4, 7, 9][this.raekke % 5] / 12) * (this.raekke % 10 > 4 ? 2 : 1), 0.26, 0.03, 0.6); fx.sparkle(p.x, p.y, '#fff2b8', 7, 210); n.poke(-5); this.naboer(b); });
    void this.tween(n, { scale: 1.13 }, 0.09).then(() => this.tween(n, { scale: 1, rot: 0 }, 0.28, ease.back)).then(() => { n.z = 10; n.bag = true; n.enabled = this.spiller; n.onDown = () => { n.poke(-2); b.lys = 0.5; sfx.tick(); }; });
    if (!dryp) { this.gaver = 0; this.dryp.react('cheer', 0.7); } this.hints = 1; this.idle = 0;
    const oven = this.drypHer; if (oven && oven.skaev && dist(oven.n.x, oven.n.y, p.x, p.y) < 40) { this.drypHer = null; oven.skaev = 0; oven.n.drag!.home = { ...this.ledig(oven), scale: oven.s }; void this.sendHome(oven.n, 0.6); }
    if (pl.type === 'mangler') for (const o of this.brikker) if (o.galt && o.hul === b.plads) this.vaek(o);
    pl.fast.push(b.nr); this.gem();
    if (this.midtLukket && this.brikker.every((o) => o.fast || !o.kant)) { this.midtLukket = false; void this.aabnMidten(); }
    this.efter(z.n * z.m);
  }
  private naboer(b: Brik) { const z = this.z; if (!z) return; for (const o of this.brikker) { const dx = (o.plads % z.n) - (b.plads % z.n), dy = ((o.plads / z.n) | 0) - ((b.plads / z.n) | 0); if (!o.fast || Math.abs(dx) + Math.abs(dy) !== 1) continue; const p = this.skaermPlads(o.plads); void this.tween(o.n, { x: p.x + dx * 6, y: p.y + dy * 6 }, 0.07).then(() => this.tween(o.n, p, 0.3, ease.back)); } }
  private async aabnMidten() { const d = this.dug; this.dug = null; if (!d) return; await this.wait(0.35); sfx.whoosh(); sfx.yes(2); void this.ask('pusle.midten'); void this.tween(d, { rot: 0.25, scale: 1.15, alpha: 0 }, 0.6, ease.in); await this.tween(d, { y: d.y - 260 }, 0.6, ease.in); d.dead = true; }
  private iKurv(b: Brik) {
    const k = this.kurv!; b.fast = true; b.n.drag = undefined; b.n.enabled = false; this.pl!.fast.push(b.nr); this.gem(); void this.tween(b.n, { x: k.x, y: k.y - 8, scale: b.s * 0.3, alpha: 0 }, 0.25, ease.in).then(() => { b.n.dead = true; k.poke(8); this.right(k.x, k.y - 20, '#ffd75e', 2); }); this.hints = 1; this.efter(1e9);
  }
  /** Efter hvert træk: nye brikker op af æsken, Dryps hjælp, eller måske var det den sidste. */
  private efter(N: number) {
    if (this.faerdig()) { this.loest?.(); return; } if (this.pl!.type === 'gaest' || this.pl!.type === 'drej') this.prompt = this.linjer();
    const ude = this.brikker.filter((b) => !b.fast && !b.gemt).length; if (ude < this.felter.length && this.bunke.length) void this.frem(this.bunke.shift()!, false, 0.25);
    const lagt = this.brikker.filter((b) => b.fast && b.plads >= 0).length; if (!this.drypLagt && N > 5 && N < 1e8 && (store.plays[this.leg] ?? 0) > 1 && this.pl!.type !== 'mangler' && !this.pl!.vend && !this.midtLukket && lagt >= N / 2) void this.drypsTur();
  }
  private faerdig() { return this.brikker.every((b) => b.fast || b.n.dead || (b.galt && b.galt !== 'gaest')); }
  private vaek(o: Brik) { if (o.n.dead) return; o.n.enabled = false; o.n.drag = undefined; o.fast = true; this.bunke = this.bunke.filter((b) => b !== o); void this.tween(o.n, { ...this.aeskeHjem, scale: 0.16 }, 0.5, ease.in, 0.15).then(() => { o.n.dead = true; }); }

  /** Ikke dér. Brikken glider roligt ud igen, og hver anden gang siger Dryp noget, hun kan bruge. */
  private nej(b: Brik, felt: number) {
    b.afvist = this.t; if (this.drypHer === b) this.drypHer = null; const say_ = (l: Line) => { void say(l); this.dryp.react('think', 1.5); }; tone(250, { to: 190, dur: 0.13, vol: 0.2, type: 'triangle' });
    if (felt === b.plads && b.drej) { say_('pusle.raaddrej'); b.n.poke(6); return; }
    if (felt === b.plads && this.midtLukket) { say_('pusle.kantfoerst'); return; }
    this.fejl++; b.fejl++; this.raekke = 0;
    if (b.galt === 'form' || b.galt === 'billede') { if (felt === b.hul) { say_(b.galt === 'form' ? 'pusle.raadform' : 'pusle.raadbillede'); if (b.fejl > 1) this.vaek(b); } else if (b.fejl > 1) say_('try2'); return; }
    if (b.fejl > 2) { this.sidst = b; this.hints = 1; this.idle = 11; } // tredje gang: hånden viser det
    else if (++this.raad % 2 === 0 || b.fejl === 2) say_(b.galt === 'gaest' ? 'pusle.fremmed' : felt === GAEST ? 'try2' : b.drej || b.kant === lige(this.z!, felt) ? 'pusle.raadfarve' : b.kant === 2 ? 'pusle.raadhjoerne' : b.kant ? 'pusle.raadkant' : 'pusle.raadfarve');
  }
  private gem() { const p = this.pl; if (!p || !this.spiller && !p.fast.length || p.type === 'mangler' || this.faerdig()) return; if (p.fast.length) { store.pusle = p; save(); } }

  // ---- Hjælp ----
  /** Brikken, der er nemmest at hjælpe med: den, hun selv har haft fat i, ellers en, der har en nabo på bordet. */
  private naeste(): Brik | null {
    const z = this.z; if (!z) return null; const kan = (b: Brik) => !b.fast && !b.gemt && b.n.enabled && !!b.n.drag && (b.plads >= 0 || b.galt === 'gaest') && !(this.midtLukket && !b.kant);
    if (this.drypHer && kan(this.drypHer)) return this.drypHer; if (this.sidst && kan(this.sidst)) return this.sidst;
    const nabo = (b: Brik) => b.kant * 0.5 + this.brikker.filter((o) => o.fast && o.plads >= 0 && Math.abs((o.plads % z.n) - (b.plads % z.n)) + Math.abs(((o.plads / z.n) | 0) - ((b.plads / z.n) | 0)) === 1).length;
    return this.brikker.filter(kan).sort((a, b) => nabo(b) - nabo(a))[0] ?? null;
  }
  private til(b: Brik): Pt { return b.galt === 'gaest' ? this.kurv! : this.skaermPlads(b.plads); }
  private hjaelp(): { from: Pt; to?: Pt } | null { const b = this.naeste(); if (!b) return null; const from = { x: b.n.x, y: b.n.y }; return b.drej ? { from } : { from, to: this.til(b) }; }
  /** Hånden har vist vej, og hun tøver stadig: Dryp lægger én brik. Højst tre, før hun selv har lagt en. */
  private async drypHjaelper() {
    const b = this.naeste(); if (!b || this.gaver >= 3 || [...this.drags.values()].some((d) => d.node === b.n)) { this.hints = 4; return; } this.gaver++; this.hjulpet++; this.hints = 1; this.idle = 0; b.n.enabled = false; b.n.drag = undefined; b.drej = 0; this.selected = null; this.dryp.react('point', 1.6); if (this.drypHer === b) this.drypHer = null; b.skaev = 0; b.n.z = 1000; sfx.magic();
    void this.tween(b.n, { scale: b.galt ? b.s : 1.1 }, 0.5); await this.tween(b.n, this.til(b), 0.9, ease.inOut); if (!this.spiller || b.n.dead) return; if (b.galt) this.iKurv(b); else this.laeg(b, true);
  }
  /** Dryps tur: han lægger en brik forkert, og hun retter ham. */
  private async drypsTur() {
    const z = this.z!, aaben = Array.from({ length: z.n * z.m }, (_, i) => i).filter((i) => !this.brikker[i].fast), l = this.brikker.filter((b) => b.plads >= 0 && !b.fast && !b.gemt && b.n.enabled && ![...this.drags.values()].some((d) => d.node === b.n)); if (aaben.length < 3 || l.length < 2) return;
    // Den skal ses at være forkert: helst en lige side, der vender ind mod midten, eller omvendt
    const par = shuffle(l).flatMap((b) => aaben.filter((i) => i !== b.plads).map((i) => ({ b, i, d: Math.abs(b.kant - lige(z, i)) }))).sort((a, c) => c.d - a.d)[0]; if (!par) return; this.drypLagt = true; const { b, i } = par, p = this.skaermPlads(i); b.n.enabled = false; this.dryp.react('point', 1.8);
    b.n.z = 700; void this.tween(b.n, { scale: 1 }, 0.5); await this.tween(b.n, p, 0.9, ease.inOut, 0.5); if (b.fast || b.n.dead || !b.n.drag || !this.spiller) return; b.n.z = 30; b.skaev = 0.1; b.n.enabled = true; b.n.poke(5); tone(190, { to: 130, dur: 0.08, vol: 0.3 });
    if (this.brikker[i].fast) { b.skaev = 0; void this.sendHome(b.n); return; } b.n.drag.home = { ...p, scale: 1 }; this.drypHer = b; void say('pusle.dryp');
  }
  update(dt: number) {
    if (this.level > 3) this.idle = Math.max(0, this.idle - dt * 0.35); // store puslespil kræver betænkningstid
    if (this.spiller && this.hints >= 3 && this.idle > 7 && !this.drags.size) void this.drypHjaelper();
    const a = this.aeske; if (a) { const k = this.held(a) ? 1 : 0; this.kig += (k - this.kig) * (1 - Math.exp(-12 * dt)); const h = this.aeskeHjem; if (this.kig > 0.01) { a.x = lerp(h.x, 356, this.kig); a.y = lerp(h.y, 186, this.kig); a.scale = lerp(0.94, 2.3, this.kig); a.z = 800; if (k) this.idle = 0; } else if (a.z > 40) { a.z = 40; a.x = h.x; a.y = h.y; a.scale = 0.94; } }
    // Skifter skærmens opløsning, skæres brikkerne om
    if (this.ark && this.kilde && Math.abs(Math.min(quality, 2) - this.ark.q) > 0.01 && this.pl) { const q = Math.min(quality, 2), { w, h } = this.ark, g = [this.kilde, this.kilde2], n = [laerred(q, (c) => tegnMotiv(c, this.pl!.motiv, 1)), this.kilde2 && laerred(q, (c) => tegnMotiv(c, this.pl!.gm, 1))]; for (const k of this.klip) k.kilde = n[g.indexOf(k.kilde as HTMLCanvasElement)]!; slip(this.ark.c); this.ark = skaer(this.klip, w, h, q); g.forEach(slip); this.kilde = n[0]; this.kilde2 = n[1]; }
  }

  // ---- Tegning ----
  private tegn(g: G, b: Brik) {
    const a = this.ark; if (!a) return; const op = b.op, loes = !b.fast || b.n.z === 12, v = (b.vis * Math.PI) / 2 + b.skaev;
    if (loes) { g.save(); g.translate(3 + op * 9, 8 + op * 18); g.rotate(v); fill(g, b.sti, `rgba(58,30,40,${0.24 - op * 0.04})`); g.restore(); g.save(); g.translate(0, 4.5); g.rotate(v); fill(g, b.sti, '#b98d62'); g.restore(); }
    g.save(); g.rotate(v); tegnBrik(g, a, b.ark); if (b.lys > 0) { g.globalAlpha *= b.lys; g.strokeStyle = '#fffbe6'; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(b.sti); } g.restore();
  }
  private tegnRamme(g: G, pl: Plan, z: Snit) {
    sprite(g, 'pusle-ramme' + pl.froe, MW + 60, MH + 70, (q) => ramme(q, z, pl.spor && pl.type !== 'svag'));
    if (pl.type === 'svag' && this.kilde) { g.save(); g.globalAlpha *= 0.34; g.drawImage(this.kilde, -MW / 2, -MH / 2, MW, MH); g.restore(); sprite(g, 'pusle-spor' + pl.froe, MW + 8, MH + 8, (q) => omrids(q, z, 'rgba(110,76,84,.5)', 2.4)); }
    // Pladsen under en brik, der holdes tæt på, lyser svagt: også den forkerte, så den ikke røber noget
    for (const d of this.drags.values()) { const t = d.near as Maal | undefined; if (t && t.felt >= 0) { const p = midte(z, t.felt), q = box(p.x - MW / 2 - z.cw / 2 + 5, p.y - MH / 2 - z.ch / 2 + 5, z.cw - 10, z.ch - 10, 16); fill(g, q, 'rgba(255,255,255,.42)'); line(g, 'rgba(255,203,58,.8)', 4, (c) => c.roundRect(p.x - MW / 2 - z.cw / 2 + 5, p.y - MH / 2 - z.ch / 2 + 5, z.cw - 10, z.ch - 10, 16)); } }
  }
  /** Æsken: billedet på låget, eller gavepapir, der bliver gennemsigtigt, mens hun holder på den. */
  private tegnAeske(g: G, pl: Plan) {
    const n = Math.min(4, this.bunke.length), k = this.kig, c = '#3f9cf0'; sprite(g, 'pusle-aeske' + n, 240, 250, (q) => aeskeBund(q, c, n)); g.save(); if (n) { g.translate(0, 9); g.rotate(-0.03); } sprite(g, 'pusle-laag', 200, 160, (q) => laag(q, c));
    if (this.kilde && (pl.type !== 'skjult' || k > 0.02 || !this.brikker.length)) g.drawImage(this.kilde, -80, -60, 160, 120); if (pl.type === 'skjult' && k < 0.98) { g.globalAlpha *= 1 - k; sprite(g, 'pusle-papir', 170, 140, (q) => gavepapir(q, '#9b6bdf'), 1.5); } g.restore();
  }
  private tegnKurv(g: G) {
    const naer = [...this.drags.values()].some((d) => (d.near as Maal | undefined)?.felt === GAEST), s = naer ? 1.1 : 1; g.scale(s * 0.82, s * 0.82); sprite(g, 'pusle-kurv', 240, 250, (q) => { aeskeBund(q, '#ff8a4a', 0); laag(q, '#ff8a4a'); }); if (this.kilde2) g.drawImage(this.kilde2, -80, -60, 160, 120);
  }

  // ---- Til sidst ----
  /** Fugerne falder væk, og billedet lever. Hun må røre ved det, så længe hun har lyst (men ikke for evigt). */
  private async levende(pl: Plan) {
    await this.wait(0.45); this.selected = null; for (const b of this.brikker) b.n.enabled = false; for (const n of [this.aeske, this.kurv]) if (n) { n.enabled = false; void this.tween(n, { scale: 0 }, 0.3, ease.in); }
    const z = this.z!; for (const b of this.brikker) if (b.plads >= 0) void this.wait(((b.plads % z.n) + ((b.plads / z.n) | 0)) * 0.06).then(() => { b.lys = 1; b.n.poke(3); }); sfx.grow(); await this.wait(0.55);
    let fart = 1, t = 1, glimt = 0; const n = this.add((g) => { live(g, 'pusle-levende', MW, MH, (q) => { q.translate(-MW / 2, -MH / 2); tegnMotiv(q, pl.motiv, t); }); if (glimt < 1) { g.save(); g.beginPath(); g.rect(-MW / 2, -MH / 2, MW, MH); g.clip(); const x = lerp(-MW, MW, glimt), gr = g.createLinearGradient(x - 120, 0, x + 120, 60); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-MW / 2, -MH / 2, MW, MH); g.restore(); } }, { x: this.bx, y: this.by, z: 14, alpha: 0, hitW: MW, hitH: MH, tag: 'billede' });
    let roert = this.t, kys = 0; n.update = (dt) => { fart += (1 - fart) * Math.min(1, dt * 1.6); t += dt * fart; glimt = Math.min(1.01, glimt + dt * 1.1); };
    n.onDown = () => { const f = this.finger!; roert = this.t; fart = 3; kys++; fx.hearts(f.x, f.y, 4); fx.sparkle(f.x, f.y, pick(['#ffd75e', '#ff8fba', '#8fe0ff']), 9, 260); [sfx.giggle, sfx.boing, sfx.coo, sfx.squeak][kys % 4](); this.dryp.react('cheer', 1); };
    this.ting.push(n); sfx.fanfare(); void this.tween(n, { alpha: 1 }, 0.5).then(() => { for (const b of this.brikker) b.n.dead = true; slip(this.ark?.c); this.ark = null; slip(this.kilde2); this.kilde2 = null;
      // Måtterne er tomme nu: billedet rykker ind midt på bordet
      for (const k of this.matterNoder) void this.tween(k, { alpha: 0 }, 0.3); for (const k of [this.ting[0], n]) if (k && !k.dead) void this.tween(k, { x: this.w / 2 + 66, y: this.h / 2 + 18, scale: 1.14 }, 0.6, ease.inOut);
    }); fx.confetti(this.w, 60); this.dryp.react('cheer', 3); const t0 = this.t;
    await this.cheer(); if (!this.talt) { this.talt = true; await this.after(say('pusle.levende')); }
    while (this.t - t0 < 3.5 || (this.t - roert < 2.2 && this.t - t0 < 14)) await this.wait(0.2);
    n.enabled = false; sfx.whoosh(); const r = this.ting[0]; if (r) void this.tween(r, { y: -400, scale: 0.5 }, 0.5, ease.in); await this.tween(n, { y: -400, scale: 0.5 }, 0.5, ease.in);
  }

  // ---- Robotten ----
  bot(): BotMove | null {
    if (this.valgt) { const n = this.valg[Math.floor(this.t * 3) % this.valg.length]; return n && Math.abs(n.y - this.h * 0.4) < 3 ? { tap: { x: n.x, y: n.y } } : null; }
    if (!this.spiller || !this.z) return null; const ro = (b: Brik) => b.n.enabled && !!b.n.drag && dist(b.n.x, b.n.y, b.n.drag.home.x, b.n.drag.home.y) < 3, oeverst = (b: Brik) => !this.brikker.some((o) => o !== b && o.n.enabled && !o.fast && o.n.z > b.n.z && o.n.hits(b.n.x, b.n.y));
    const l = this.brikker.filter((b) => ro(b) && oeverst(b) && (b.plads >= 0 || b.galt === 'gaest') && !(this.midtLukket && !b.kant)), b = this.drypHer && l.includes(this.drypHer) ? this.drypHer : l[0]; if (!b) return null;
    const fra = { x: b.n.x, y: b.n.y }; if (b.drej) return { tap: fra };
    const aabne = this.brikker.filter((o) => o.plads >= 0 && !o.fast && o !== b), lok = this.brikker.find((o) => o.galt && o.galt !== 'gaest' && ro(o) && oeverst(o) && o.hul === b.plads), m: BotMove = { drag: [fra, { ...this.til(b) } as Pt] }; m.drag[1] = { x: m.drag[1].x, y: m.drag[1].y };
    if (lok) m.wrong = { drag: [{ x: lok.n.x, y: lok.n.y }, this.skaermPlads(b.plads)] }; else if (aabne.length) m.wrong = { drag: [fra, this.skaermPlads(pick(aabne).plads)] }; return m;
  }
}
/** Korteste vej fra en vinkel til en anden, målt i kvarte omgange. */
const shortest = (fra: number, til: number) => { let d = (til - fra) % 4; if (d > 2) d -= 4; if (d < -2) d += 4; return d; };
/** Den store æskes underkant, når tre lukkede æsker står på bordet. */
function aeskeBundStor(g: G, c: string) { fill(g, box(-150, -96, 300, 222, 16), 'rgba(92,52,30,.24)'); fill(g, box(-145, -90, 290, 212, 14), c); fill(g, box(-145, -90, 290, 212, 14), 'rgba(46,31,71,.28)'); }
/** Måler, hvor forskellige to udsnit ser ud (0–1): andelen af brikkens krop, hvor farven tydeligt er en anden. */
function ulighed(z: Snit, a: HTMLCanvasElement, b: HTMLCanvasElement) {
  const c = document.createElement('canvas'); c.width = 180; c.height = 135; const g = c.getContext('2d', { willReadFrequently: true })!, laes = (k: HTMLCanvasElement) => { g.clearRect(0, 0, 180, 135); try { g.drawImage(k, 0, 0, 180, 135); } catch { /* uden billede er alt ens */ } return g.getImageData(0, 0, 180, 135).data; };
  const A = laes(a), B = a === b ? A : laes(b), W = Math.round(z.cw / 4) - 4, H = Math.round(z.ch / 4) - 4; slip(c);
  return (p: Pt, q: Pt) => { let n = 0, d = 0; for (let y = -H >> 1; y < H / 2; y += 2) for (let x = -W >> 1; x < W / 2; x += 2) { const i = ((Math.round(p.y / 4) + y) * 180 + Math.round(p.x / 4) + x) * 4, j = ((Math.round(q.y / 4) + y) * 180 + Math.round(q.x / 4) + x) * 4; n++; if (Math.abs(A[i] - B[j]) + Math.abs(A[i + 1] - B[j + 1]) + Math.abs(A[i + 2] - B[j + 2]) > 90) d++; } return d / n; };
}
