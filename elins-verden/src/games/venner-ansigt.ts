import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { bell, hiss, say, sfx, tone, type Line } from '../engine/audio';
import { TAU, clamp, dark, ease, light, pick, rand, sample, seeded, shuffle } from '../engine/util';
import { PAL, box, circle, clay, fill, gloss, line, live, oval, path, shadow, sprite } from '../art/kit';
import { BRYN, DELE, FOELELSER, HOVED, Mimik, MUND, OEJNE, PERSONER, REN, SITUATIONER, delTegning, foeler, fotoKode, kugle, portraet, situation, type Ansigt, type Del, type Foel, type Person, type Situation } from '../art/venner-ansigt';
import { sprite2 } from '../art/places';
import { nyt, opgave, type Typer } from '../store';
import type { WordId } from '../words';
import { DrypTur } from './dryptur';
import { quiet } from './tal';

export type AType = 'spejl' | 'lav' | 'par' | 'naar' | 'aendret' | 'kun' | 'skjult';
export const TYPER: Typer<AType> = { spejl: [1, 3], lav: [1, 6], par: [2, 6], naar: [2, 8], aendret: [3, 7], kun: [5, 8], skjult: [6, 8] };
type Valg = Partial<{ [K in Del]: Ansigt[K][] }>;
/** Byg et ansigt: valg er knapperne pr. del, maal de følelser, der godtages, facit én løsning. ens: skal være præcis som billedet. kun: så mange dele må skiftes. */
export interface Byg { type: 'spejl' | 'lav' | 'naar' | 'kun'; person: Person; start: Ansigt; valg: Valg; maal: Foel[]; facit: Ansigt; ens?: Person; kun?: number; sit?: Situation }
export interface Find { type: 'par' | 'aendret' | 'skjult'; hvem: { person: Person; a: Ansigt }[]; /** Numrene (par, skjult) eller delene (aendret), der skal findes. */ svar: number[]; dele: Del[]; efter?: Ansigt; sand?: Foel }
export type Plan = Byg | Find;

const ALLE_A: Ansigt[] = BRYN.flatMap((b) => OEJNE.flatMap((e) => MUND.flatMap((m) => HOVED.map((h) => ({ b, e, m, h })))));
/** Ansigter, der kun kan betyde én ting. */
const KLAR = ALLE_A.map((a) => ({ a, f: foeler(a) })).filter((x) => x.f.length === 1 && (x.a.h === 'lige' || x.f[0] === 'genert'));
const klart = (f: Foel, lige = true) => { const l = KLAR.filter((x) => x.f[0] === f && (!lige || x.a.h === 'lige')); return l.length ? pick(l).a : REN[f]; };
export const afstand = (a: Ansigt, b: Ansigt) => (Object.keys(DELE) as Del[]).filter((d) => a[d] !== b[d]);
const kan = (p: Byg): Ansigt[] => { const v = (d: Del) => (p.valg[d] ? [...new Set([...p.valg[d]!, p.start[d]])] : [p.start[d]]) as any[]; return v('b').flatMap((b) => v('e').flatMap((e) => v('m').flatMap((m) => v('h').map((h) => ({ b, e, m, h }) as Ansigt)))); };
export const loest = (p: Byg, a: Ansigt) => (p.ens ? !afstand(a, p.facit).length : foeler(a).some((f) => p.maal.includes(f)) && (!p.kun || afstand(a, p.start).length <= p.kun));
const FEM: Foel[] = ['glad', 'ked', 'vred', 'bange', 'overrasket'];

/** Laver én opgave. Uden for klassen, så prøven kan lave tusindvis. */
export function lav(type: AType, lv: number, vaelg: <T extends string>(navn: string, l: readonly T[]) => T = (_n, l) => pick(l)): Plan {
  const person = vaelg('hvem', PERSONER), andre = (n: number) => sample(PERSONER.filter((x) => x !== person), n);
  if (type === 'par') {
    const n = lv < 4 ? 3 : lv < 6 ? 4 : 5, f = vaelg('par', lv >= 5 ? [...FEM, 'genert'] as const : FEM), rest = sample((lv >= 5 ? [...FEM, 'genert'] as Foel[] : FEM).filter((x) => x !== f), n - 2), hvem = [person, ...andre(n - 1)], F = [f, f, ...rest];
    const l = shuffle(hvem.map((p, i) => ({ person: p, a: lv < 3 ? REN[F[i]] : klart(F[i], F[i] !== 'genert'), f: F[i] }))); return { type, hvem: l.map(({ person: p, a }) => ({ person: p, a })), svar: l.flatMap((x, i) => (x.f === f ? [i] : [])), dele: [] };
  }
  if (type === 'aendret') {
    const n = lv >= 6 ? 2 : 1, K = KLAR.filter((x) => x.a.h === 'lige'); for (;;) { const x = pick(K), y = pick(K), d = afstand(x.a, y.a); if (d.length !== n || x.f[0] === y.f[0]) continue; return { type, hvem: [{ person, a: x.a }], efter: y.a, dele: d, svar: [] }; }
  }
  if (type === 'skjult') {
    const sand = vaelg('skjult', ['ked', 'bange', 'vred'] as const), falsk: Ansigt = { ...{ ked: { b: 'skraa', e: 'ned' }, bange: { b: 'skraa', e: 'store' }, vred: { b: 'ned', e: 'aabne' } }[sand] as Pick<Ansigt, 'b' | 'e'>, m: 'smil', h: 'lige' }, n = lv >= 8 ? 4 : 3;
    const glade: Ansigt[] = [{ b: 'rolig', e: 'aabne', m: 'smil', h: 'lige' }, { b: 'op', e: 'aabne', m: 'smil', h: 'lige' }, { b: 'rolig', e: 'glade', m: 'smil', h: 'lige' }], hvem = [person, ...andre(n - 1)], l = shuffle(hvem.map((p, i) => ({ person: p, a: i ? glade[(i - 1) % 3] : falsk })));
    return { type, hvem: l, svar: [l.findIndex((x) => x.person === person)], dele: [], sand };
  }
  const h = lv >= 5, dele: Del[] = lv < 3 ? ['b', 'm'] : h && type !== 'spejl' ? ['b', 'e', 'm', 'h'] : ['b', 'e', 'm'], ant = lv < 3 ? 3 : 4;
  /** Knapperne: facits og startens del, og andre oveni. */
  const knapper = (facit: Ansigt, start: Ansigt): Valg => Object.fromEntries(dele.map((d) => {
    const alle = DELE[d] as readonly string[], med = [...new Set<string>([facit[d], ...(type === 'kun' ? [start[d]] : [])])], med2 = [...med, ...sample(alle.filter((y) => !med.includes(y)), Math.min(ant, alle.length) - med.length)]; return [d, alle.filter((x) => med2.includes(x))];
  })) as Valg;
  const rens = (a: Ansigt): Ansigt => ({ b: a.b, e: dele.includes('e') ? a.e : 'aabne', m: a.m, h: dele.includes('h') ? a.h : 'lige' });
  if (type === 'kun') for (;;) {
    const n = lv >= 7 ? 2 : 1, x = pick(KLAR), f = vaelg('kun', FOELELSER.filter((q) => q !== x.f[0])), maal = [f], cand = ALLE_A.filter((a) => foeler(a).includes(f) && afstand(a, x.a).length === n); if (!cand.length) continue;
    const facit = pick(cand), p: Byg = { type, person, start: x.a, facit, maal, kun: n, valg: knapper(facit, x.a) }; if (kan(p).some((a) => afstand(a, p.start).length < n && foeler(a).includes(f))) continue; return p;
  }
  let maal: Foel[], facit: Ansigt, sit: Situation | undefined;
  if (type === 'naar') { sit = vaelg('naar', Object.keys(SITUATIONER) as Situation[]); maal = SITUATIONER[sit]; facit = rens(REN[pick(maal.filter((f) => foeler(rens(REN[f])).includes(f)))]); }
  else { const f = vaelg('lav', type === 'lav' && h ? FOELELSER : FEM); maal = [f]; facit = type === 'spejl' && lv > 1 && dele.includes('e') ? klart(f) : rens(REN[f]); }
  const start: Ansigt = { b: 'rolig', e: 'aabne', m: 'boelge', h: 'lige' }; if (dele.every((d) => facit[d] === start[d])) start.m = 'sur';
  // Højst halvdelen af de ansigter, man kan lave, må være rigtige
  for (;;) { const p: Byg = { type, person, start, facit, maal, sit, ens: type === 'spejl' ? andre(1)[0] : undefined, valg: knapper(facit, start) }, l = kan(p); if (l.filter((a) => loest(p, a)).length <= l.length / 2) return p; }
}
const TREAT: Partial<Record<Person, WordId>> = { rim: 'krone', konge: 'krone', kanin: 'kanin', raev: 'raev', killing: 'kat', drage: 'drage', bjoern: 'bjoern', sol: 'sol', robot: 'robot', elin: 'hjerte' };
const BUND: Record<Foel, string> = { glad: '#ffe9a8', ked: '#c5daf7', vred: '#ffc9bd', bange: '#ddd0fa', overrasket: '#ffdcae', stolt: '#cdebb8', genert: '#ffd3e2' };
interface Knap { d: Del; v: string; n: Node }
interface Ramme { n: Node; m: Mimik; person: Person; i: number; valgt: boolean; c: string }

/** Ansigtsspejlet: skift bryn, øjne, mund og hoved, og se figuren føle det. */
export class Ansigter extends Game {
  id = 'venner' as const;
  maxLevel = 8; rounds = 5; canTurn = true;
  plan!: Plan;
  private m: Mimik | null = null; private person: Person = 'elin'; private spejl!: Node; private knapper: Knap[] = []; private tjek!: Node; private rammer: Ramme[] = []; private felter: { d: Del; n: Node; fundet: boolean }[] = []; private kugler: { f: Foel; n: Node; m: Mimik }[] = [];
  private busy = true; private klar: (() => void) | null = null; private tur: DrypTur | null = null; private o = { boble: 0, gardin: 1, damp: 0, lys: 0, tavle: 0, stor: 0 }; private bobleM: Mimik | null = null; private boble!: Node; private kig = 0; private siger = false;
  /** Spejlets plads og skala. Midt på, når der ingen knapper er. */
  private get sp() { const alene = this.o.stor, s = Math.min((this.h - 168) / 588, 1.3), y = 66 + (this.h - 166) / 2, px = this.px; return { x: (218 + px - 14) / 2 * (1 - alene) + (218 + this.w - 20) / 2 * alene, y, s: Math.min(s, (px - 226) / 430) * (1 - alene) + s * alene }; }
  /** Knapperækkernes venstre kant og afstand. */
  private get kd() { return Math.min(122, (this.w * 0.4) / 4); }
  private get px() { return this.w - 26 - this.kd * 4 - 20; }

  setup() {
    this.add((g) => { if (this.o.tavle > 0) this.tegnTavle(g); }, { z: 12 });
    this.spejl = this.add((g) => this.tegnSpejl(g), { x: this.sp.x, y: this.sp.y, z: 14, hitW: 300, hitH: 330, tag: 'spejl', enabled: false }); this.spejl.update = () => { const s = this.sp; this.spejl.x = s.x; this.spejl.y = s.y; this.spejl.scale = s.s * (this.m ? 1 : 0); if (this.m) { this.m.step(1 / 60); const f = this.finger; this.m.blik = f && this.t - f.t < 2 ? { x: clamp((f.x - s.x) / 260, -1, 1), y: clamp((f.y - s.y) / 260, -1, 1) } : { x: Math.sin(this.t * 0.6) * 0.4, y: 0 }; } };
    this.spejl.onDown = () => this.rykAnsigt();
    this.boble = this.add((g) => this.tegnBoble(g), { x: 122, y: (128 + this.h - 336) / 2 + 4, z: 55, hitW: 210, hitH: 190, tag: 'boble', enabled: false }); this.boble.onDown = () => { sfx.tap(); if (this.plan.type === 'lav' || this.plan.type === 'kun') this.aabn(2.2); else this.repeat(); };
    this.tjek = this.button('check', PAL.green, this.px + this.kd * 2 + 4, this.h - 82, () => void this.svar(), 1.2); this.tjek.tag = 'tjek'; this.tjek.enabled = false; this.tjek.alpha = 0; this.tjek.update = () => { this.tjek.scale = this.tjek.alpha * (1.2 + Math.sin(this.t * 4) * 0.05); };
  }
  private aabn(s: number) { this.kig = Math.max(this.kig, s); }

  async round() {
    const lv = this.level, type: AType = this.turn ? 'lav' : opgave(this.leg, TYPER, lv), p = this.plan = lav(type, lv, (n, l) => nyt('venner.ansigt.' + n, l)); this.busy = true; this.hint = () => this.vis();
    if ('hvem' in p) { this.treat = TREAT[p.hvem[p.svar[0] ?? 0].person] ?? null; await (p.type === 'aendret' ? this.aendret(p) : p.type === 'par' ? this.par(p) : this.skjult(p)); } else { this.treat = TREAT[p.person] ?? null; await this.byg(p); }
    this.hint = null;
  }

  // ---- Byg et ansigt ----
  private async byg(p: Byg) {
    this.person = p.person; this.m = new Mimik(p.start); this.o.stor = 0; this.o.lys = 0; this.spejl.alpha = 0; void this.tween(this.spejl, { alpha: 1 }, 0.35); this.spejl.poke(6);
    this.bobleM = p.type === 'spejl' ? new Mimik(p.facit) : p.sit ? null : new Mimik(REN[p.maal[0]]); this.o.gardin = 1; void this.tween(this.o, { boble: 1 }, 0.45, ease.back); this.boble.enabled = true; this.aabn(p.type === 'lav' && this.level > 2 && !this.turn ? 3.4 : 1e9); if (p.type === 'kun') this.kig = 4;
    const sp: Line[] = p.type === 'spejl' ? ['ansigt.spejl'] : p.sit ? [`ansigt.naar.${p.sit}`] : p.kun ? [`ansigt.lav.${p.maal[0]}`, p.kun === 1 ? 'ansigt.kun.en' : 'ansigt.kun.to'] : [`ansigt.lav.${p.maal[0]}`];
    if (this.turn) {
      void this.ask('tur.nu'); this.dryp.react('dance', 2); await quiet(this); await this.ask(...sp); const ret = Math.random() < 0.4, A = ret ? p.facit : REN[pick(FEM.filter((f) => !p.maal.includes(f)))];
      for (const d of ['b', 'e', 'm', 'h'] as Del[]) if (this.m.nu[d] !== A[d]) { this.m.saet(d, A[d]); sfx.pop(); await this.wait(0.45); }
      this.tur = new DrypTur(this, ret); await this.tur.judge(this.px + this.kd * 2, this.h * 0.45); this.tur = null; if (ret) { await this.fest(p); return; }
      // Dryps ansigt bliver stående, så hun kan rette det
      for (const d of Object.keys(p.valg) as Del[]) if (!(p.valg[d] as string[]).includes(this.m.nu[d])) this.m.saet(d, p.start[d]);
    }
    void this.ask(...sp); this.prompt = sp; await this.tavle(p); this.busy = false; await new Promise<void>((r) => (this.klar = r)); this.klar = null; await this.fest(p);
  }
  /** Tavlens top og bund og afstanden mellem rækkerne. */
  private raekker(p: Byg) { const top = 100, bund = this.h - (p.kun ? 50 : 158); return [top, bund, Math.min(124, (bund - top) / Object.keys(p.valg).length)] as const; }
  private async tavle(p: Byg) {
    const D = Object.keys(p.valg) as Del[], R = D.length, [top, bund, dy] = this.raekker(p), y0 = (top + bund) / 2; let j = 0;
    void this.tween(this.o, { tavle: 1 }, 0.35, ease.out);
    D.forEach((d, r) => { const V = p.valg[d] as string[]; V.forEach((v, i) => {
      const x = this.px + this.kd * (2 + i - (V.length - 1) / 2), y = y0 + (r - (R - 1) / 2) * dy, s = Math.min(1, dy / 112, this.kd / 108), k: Knap = { d, v, n: null! as Node };
      k.n = this.add((g) => this.tegnKnap(g, k), { x, y, z: 20, scale: 0, hitW: 104, hitH: 104, tag: `${d}:${v}` }); k.n.onDown = () => this.tryk(k); void this.tween(k.n, { scale: s }, 0.35, ease.back, j++ * 0.03); this.knapper.push(k);
    }); });
    if (!p.kun) { this.tjek.enabled = true; void this.tween(this.tjek, { alpha: 1 }, 0.4, ease.out, 0.3); } this.spejl.enabled = true; await this.wait(0.35);
  }
  private tryk(k: Knap) {
    if (this.busy || !this.m) return; const p = this.plan as Byg, d = k.d; if (this.m.nu[d] === k.v) { sfx.tick(); return; }
    this.m.saet(d, k.v as never); this.lyd(d); this.spejl.poke(4); const s = this.sp; fx.sparkle(s.x, s.y + { b: -70, e: -20, m: 90, h: -120 }[d] * s.s, '#ffffff', 5, 160);
    if (p.kun && afstand(this.m.nu, p.start).length >= p.kun) { this.busy = true; void this.wait(0.7).then(() => this.svar(true)); }
  }
  private lyd(d: Del) { if (d === 'm') sfx.plop(); else if (d === 'b') tone(340, { to: 520, dur: 0.12, vol: 0.28, type: 'triangle' }); else if (d === 'e') sfx.pop(); else sfx.boing(); }
  /** Et tryk på selve ansigtet skifter den del, hun rører ved, til den næste slags. */
  private rykAnsigt() {
    const p = this.plan as Byg, f = this.finger; if (this.busy || !this.m || !f || !this.knapper.length) return; const y = (f.y - this.sp.y) / this.sp.s, d: Del = y < -56 && p.valg.h ? 'h' : y < 4 ? 'b' : y < 58 && p.valg.e ? 'e' : 'm', V = this.knapper.filter((k) => k.d === d); if (!V.length) return;
    this.tryk(V[(V.findIndex((k) => k.v === this.m!.nu[d]) + 1) % V.length]);
  }
  private async svar(auto = false) {
    if ((this.busy && !auto) || !this.klar || !this.m) return; this.busy = true; const p = this.plan as Byg, m = this.m, F = foeler(m.nu);
    if (loest(p, m.nu)) { const s = this.sp; this.right(s.x, s.y - 120); this.klar(); return; }
    // Forkert er også et ansigt: figuren føler det, hun lavede, et øjeblik
    if (F.length && !p.ens) { m.foel = F[0]; void this.tween(m, { spil: 0.8 }, 0.3); this.foelLyd(F[0]); }
    if (p.kun) this.wrong('ansigt.kun.nej', `ansigt.lav.${p.maal[0]}`); else if (p.ens) this.wrong('ansigt.spejl.nej'); else if (F.length) this.wrong(`ansigt.t.${F[0]}`, this.prompt[0]); else this.wrong('ansigt.hm');
    await this.wait(p.ens ? 0.6 : 1.5); if (!this.klar) return; void this.tween(m, { spil: 0 }, 0.3); this.aabn(3);
    if (p.kun) for (const d of afstand(m.nu, p.start)) { m.saet(d, p.start[d]); sfx.tick(); }
    // Anden gang: færre knapper. Tredje gang: kun de rigtige er tilbage
    if (this.mistakes >= 2) for (const d of Object.keys(p.valg) as Del[]) { const uden = this.knapper.filter((k) => k.d === d && k.v !== p.facit[d] && (!p.kun || k.v !== p.start[d])), vaek = this.mistakes >= 3 ? uden : uden.slice(0, Math.max(0, uden.length - 1)); for (const k of vaek) { k.n.enabled = false; void this.tween(k.n, { scale: 0 }, 0.25, ease.in).then(() => { k.n.dead = true; }); } this.knapper = this.knapper.filter((k) => !vaek.includes(k)); }
    await this.wait(0.2); this.busy = false;
  }
  private foelLyd(f: Foel) {
    if (f === 'glad') sfx.giggle(); else if (f === 'ked') { tone(520, { to: 330, dur: 0.5, vol: 0.2, attack: 0.05 }); tone(440, { to: 260, dur: 0.7, vol: 0.2, at: 0.45, attack: 0.05 }); } else if (f === 'vred') hiss(320, { to: 1000, dur: 0.8, vol: 0.4, q: 0.6 });
    else if (f === 'bange') for (let i = 0; i < 10; i++) tone(i % 2 ? 620 : 560, { dur: 0.06, vol: 0.12, at: i * 0.07 }); else if (f === 'overrasket') { sfx.slide(true); bell(1318, 0.3, 0.35); } else if (f === 'stolt') sfx.grow(); else sfx.coo();
  }
  /** Figuren lever med følelsen, og Dryp siger, hvad der viste den. De svære følelser får et hjerte bagefter. */
  private async fest(p: Byg) {
    const m = this.m!, F = foeler(m.nu), f = F.find((x) => p.maal.includes(x)) ?? F[0]; this.busy = true; this.tjek.enabled = false; void this.tween(this.tjek, { alpha: 0 }, 0.2); this.spejl.enabled = false; this.making = { k: 'foto', who: fotoKode(p.person, m.nu) };
    for (const k of this.knapper) { k.n.enabled = false; void this.tween(k.n, { scale: 0 }, 0.25, ease.in, rand(0.12)).then(() => { k.n.dead = true; }); } this.knapper = []; void this.tween(this.o, { tavle: 0, boble: 0 }, 0.3); this.boble.enabled = false;
    void this.tween(this.o, { stor: 1, lys: 1 }, 0.6, ease.inOut); m.foel = f; void this.tween(m, { spil: 1 }, 0.4, ease.out, 0.2); this.foelLyd(f); await this.wait(0.35); await this.after(say(`ansigt.t.${f}`)); await this.wait(0.5);
    if (f === 'ked' || f === 'bange' || f === 'vred') { const s = this.sp; sfx.coo(); for (let i = 0; i < 5; i++) { const n = this.add((g) => sprite(g, 'vahjerte', 80, 80, (q) => { q.fillStyle = '#ff7fa6'; q.beginPath(); q.moveTo(0, 28); q.bezierCurveTo(-44, -3, -25, -34, 0, -12); q.bezierCurveTo(25, -34, 44, -3, 0, 28); q.fill(); }), { x: 150, y: this.h - 190, z: 60, scale: 0.4 }); void this.tween(n, { x: s.x + (i - 2) * 26, y: s.y + 20, scale: 1, rot: rand(0.4, -0.4) }, 0.7, ease.inOut, i * 0.09).then(() => { n.dead = true; }); } await this.wait(0.9); void this.tween(m, { spil: 0 }, 0.2); m.saet('b', 'rolig'); m.saet('m', 'smil'); m.saet('e', 'glade'); m.saet('h', 'lige'); fx.hearts(s.x, s.y - 40, 7); await this.wait(0.9); }
    await this.tween(this.spejl, { alpha: 0 }, 0.25); this.m = null; this.o.lys = 0;
  }

  // ---- Hvad er forandret? ----
  private async aendret(p: Find) {
    const { person, a } = p.hvem[0], m = this.m = new Mimik(a); this.person = person; this.o.stor = 1; this.o.lys = 0.4; this.spejl.alpha = 0; void this.tween(this.spejl, { alpha: 1 }, 0.35);
    await this.ask('ansigt.aendret.a'); await this.wait(1.6); await this.dug(() => this.vend(m, p.efter!)); const sp: Line[] = p.dele.length > 1 ? ['ansigt.aendret.b', 'ansigt.aendret.to'] : ['ansigt.aendret.b']; void this.ask(...sp); this.prompt = sp;
    for (const [d, y, h] of [['b', -48, 62], ['e', 14, 70], ['m', 100, 84]] as const) {
      const f = { d, fundet: false, n: null! as Node }; f.n = this.add((g) => { const on = f.fundet, k = this.sp.s, puls = 0.35 + Math.sin(this.t * 3 + y) * 0.15; g.save(); g.setLineDash(on ? [] : [12, 12]); line(g, on ? '#ffcb3a' : `rgba(255,250,240,${puls + 0.35})`, on ? 8 : 5, (q) => q.roundRect(-128 * k, (-h / 2) * k, 256 * k, h * k, 30)); g.restore(); }, { x: this.sp.x, y: this.sp.y + y * this.sp.s, z: 30, hitW: 264 * this.sp.s, hitH: h * this.sp.s, alpha: 0, tag: 'del:' + d });
      void this.tween(f.n, { alpha: 1 }, 0.4); f.n.onDown = () => void this.fandt(f, p); this.felter.push(f);
    }
    await this.wait(0.3); this.busy = false; await new Promise<void>((r) => (this.klar = r)); this.klar = null; this.busy = true;
    for (const f of this.felter) { f.n.enabled = false; void this.tween(f.n, { alpha: 0 }, 0.3).then(() => { f.n.dead = true; }); } this.felter = [];
    // Frem og tilbage en gang, så forandringen kan ses, og så siges det, hvad den betyder
    this.vend(m, a); sfx.tick(); await this.wait(0.7); this.vend(m, p.efter!); sfx.pop(); await this.wait(0.4); await this.fest({ type: 'lav', person, start: a, valg: {}, maal: foeler(p.efter!), facit: p.efter! });
  }
  private vend(m: Mimik, a: Ansigt) { for (const d of Object.keys(DELE) as Del[]) m.saet(d, a[d]); }
  /** Spejlet dugger til, og når det er klart igen, er der sket noget. */
  private async dug(midt: () => void) { hiss(500, { to: 1500, dur: 0.7, vol: 0.25, q: 0.7 }); await this.tween(this.o, { damp: 1 }, 0.45, ease.out); midt(); await this.wait(0.35); sfx.squeak(); await this.tween(this.o, { damp: 0 }, 0.6, ease.in); }
  private async fandt(f: { d: Del; n: Node; fundet: boolean }, p: Find) {
    if (this.busy || f.fundet) return; if (p.dele.includes(f.d)) { f.fundet = true; this.right(f.n.x, f.n.y); this.m!.pop[f.d] = 1; if (this.felter.filter((x) => x.fundet).length === p.dele.length) this.klar?.(); return; }
    this.busy = true; this.wrong('ansigt.aendret.nej'); f.n.poke(4); await this.wait(0.8); const m = this.m!, nu = p.efter!; // vis det gamle ansigt igen
    await this.dug(() => this.vend(m, p.hvem[0].a)); await this.wait(1.3); await this.dug(() => this.vend(m, nu)); if (this.mistakes >= 2) { f.n.enabled = false; void this.tween(f.n, { alpha: 0 }, 0.3); } this.busy = false;
  }

  // ---- Portrætter på væggen ----
  private haeng(p: Find) {
    const n = p.hvem.length, x0 = 222, W = this.w - x0 - 14, skj = p.type === 'skjult', top = skj ? 190 : 78, H = this.h - top - 14, rk = n > 3 ? 2 : 1, kol = Math.ceil(n / rk), s = Math.min((W / kol - 22) / 300, (H / rk - (skj && rk > 1 ? 70 : 16)) / 330, 1.12), C = shuffle(['#ffd9e6', '#cdeaf7', '#fff0bf', '#d8f0cf', '#e4d9fa']);
    this.rammer = p.hvem.map((x, i) => {
      const r = Math.floor(i / kol), ant = r === rk - 1 ? n - r * kol : kol, f: Ramme = { m: new Mimik(x.a), person: x.person, i, valgt: false, c: C[i], n: null! as Node };
      f.n = this.add((g) => this.tegnRamme(g, f, skj), { x: x0 + W / 2 + (i - r * kol - (ant - 1) / 2) * (W / kol), y: top + (r + 0.5) * (H / rk), z: 20, scale: 0, hitW: 288, hitH: 316, tag: 'portraet:' + i }); f.n.update = () => { f.m.step(1 / 60); const q = this.finger; f.m.blik = q && this.t - q.t < 2 ? { x: clamp((q.x - f.n.x) / 300, -1, 1), y: clamp((q.y - f.n.y) / 300, -1, 1) } : { x: Math.sin(this.t * 0.5 + i * 2) * 0.5, y: 0 }; };
      void this.tween(f.n, { scale: s }, 0.45, ease.back, i * 0.08); return f;
    });
  }
  private async ned() { for (const f of this.rammer) { f.n.enabled = false; void this.tween(f.n, { scale: 0 }, 0.3, ease.in).then(() => { f.n.dead = true; }); } await this.wait(0.3); this.rammer = []; }
  private async par(p: Find) {
    this.haeng(p); void this.ask('ansigt.par'); await this.wait(0.6); for (const f of this.rammer) f.n.onDown = () => void this.vaelgPar(f, p); this.busy = false; await new Promise<void>((r) => (this.klar = r)); this.klar = null; this.busy = true;
    const l = this.rammer.filter((f) => p.svar.includes(f.i)), foel = foeler(l[0].m.nu)[0]; this.making = { k: 'foto', who: fotoKode(l[0].person, l[0].m.nu) };
    for (const f of this.rammer) if (!l.includes(f)) void this.tween(f.n, { scale: 0 }, 0.3, ease.in); const x0 = 222 + (this.w - 236) / 2; l.forEach((f, i) => { f.valgt = false; f.m.foel = foel; void this.tween(f.m, { spil: 1 }, 0.4); void this.tween(f.n, { x: x0 + (i ? 1 : -1) * Math.min(230, (this.w - 236) / 4), y: this.h * 0.5, scale: 1.2 }, 0.6, ease.inOut); });
    this.foelLyd(foel); await this.wait(0.4); await this.after(say(`ansigt.t.${foel}`)); fx.hearts(x0, this.h * 0.4, 8); await this.wait(0.6); await this.ned();
  }
  private async vaelgPar(f: Ramme, p: Find) {
    if (this.busy) return; f.valgt = !f.valgt; f.n.poke(5); if (f.valgt) sfx.pick(); else sfx.tick(); const v = this.rammer.filter((r) => r.valgt); if (v.length < 2) return; this.busy = true; await this.wait(0.25);
    if (v.every((r) => p.svar.includes(r.i))) { for (const r of v) this.right(r.n.x, r.n.y); this.klar?.(); return; }
    this.wrong('ansigt.par.nej'); for (const r of v) { r.m.foel = foeler(r.m.nu)[0]; void this.tween(r.m, { spil: 0.7 }, 0.3); } await this.wait(1.7); for (const r of v) { r.valgt = false; void this.tween(r.m, { spil: 0 }, 0.3); }
    if (this.mistakes >= 2) { const ud = this.rammer.find((r) => !p.svar.includes(r.i) && r.n.enabled); if (ud && this.rammer.filter((r) => r.n.enabled).length > (this.mistakes > 2 ? 2 : 3)) { ud.n.enabled = false; void this.tween(ud.n, { scale: 0 }, 0.4, ease.in); } } this.busy = false;
  }
  private async skjult(p: Find) {
    this.siger = true; this.haeng(p); void this.ask('ansigt.skjult'); await this.wait(0.6); for (const f of this.rammer) f.n.onDown = () => this.gaet(f, p); this.busy = false; await new Promise<void>((r) => (this.klar = r)); this.klar = null; this.busy = true;
    // Hun fandt den. Hvad føler den så i virkeligheden?
    const f = this.rammer.find((r) => p.svar.includes(r.i))!, x0 = 222 + (this.w - 236) / 2; for (const r of this.rammer) { r.n.enabled = false; if (r !== f) void this.tween(r.n, { scale: 0 }, 0.3, ease.in); } this.siger = false; void this.tween(f.n, { x: x0, y: 96 + (this.h - 330) / 2 + 14, scale: Math.min(1.25, (this.h - 330) / 330) }, 0.55, ease.inOut);
    this.kugler = shuffle(['ked', 'bange', 'vred'] as Foel[]).map((k, i) => { const q = { f: k, m: new Mimik(REN[k]), n: null! as Node }; q.n = this.add((g) => { live(g, 'vakug' + i, 250, 260, (c) => kugle(c, q.f, q.m)); }, { x: x0 + (i - 1) * 210, y: this.h - 112, z: 40, scale: 0, hitW: 210, hitH: 220, tag: 'kugle:' + k }); q.n.update = () => q.m.step(1 / 60); void this.tween(q.n, { scale: 0.74 }, 0.4, ease.back, 0.3 + i * 0.08); q.n.onDown = () => this.navngiv(q, p); return q; });
    void this.ask('ansigt.skjult.hvad'); await this.wait(0.7); this.busy = false; await new Promise<void>((r) => (this.klar = r)); this.klar = null; this.busy = true;
    for (const k of this.kugler) { k.n.enabled = false; void this.tween(k.n, { scale: 0 }, 0.3, ease.in).then(() => { k.n.dead = true; }); } this.kugler = []; const s = p.sand!; this.vend(f.m, REN[s]); f.m.foel = s; void this.tween(f.m, { spil: 1 }, 0.4); this.foelLyd(s); await this.wait(0.4); await this.after(say(`ansigt.t.${s}`));
    this.making = { k: 'foto', who: fotoKode(f.person, REN.glad) }; await this.after(say('ansigt.skjult.tak')); void this.tween(f.m, { spil: 0 }, 0.2); this.vend(f.m, { b: 'rolig', e: 'glade', m: 'grin', h: 'lige' }); fx.hearts(f.n.x, f.n.y - 60, 12); sfx.coo(); await this.wait(1.1); await this.ned();
  }
  private gaet(f: Ramme, p: Find) {
    if (this.busy) return; if (p.svar.includes(f.i)) { this.right(f.n.x, f.n.y); this.klar?.(); return; }
    this.wrong('ansigt.skjult.nej'); f.m.foel = 'glad'; void this.tween(f.m, { spil: 1 }, 0.3).then(() => this.wait(1.2)).then(() => this.tween(f.m, { spil: 0 }, 0.3)); f.n.poke(5); if (this.mistakes >= 2) { f.n.enabled = false; void this.tween(f.n, { alpha: 0.45 }, 0.4); }
  }
  private navngiv(q: { f: Foel; n: Node }, p: Find) {
    if (this.busy) return; q.n.poke(6); if (q.f === p.sand) { this.right(q.n.x, q.n.y); this.klar?.(); return; }
    this.wrong(`ansigt.t.${q.f}`, 'ansigt.skjult.hvad'); if (this.mistakes >= 2) { q.n.enabled = false; void this.tween(q.n, { scale: 0 }, 0.3, ease.in); }
  }

  // ---- Hjælp og robot ----
  private mangler(): Node | null {
    const p = this.plan; if (!('hvem' in p)) { if (!this.m) return null; if (loest(p, this.m.nu)) return p.kun ? null : this.tjek; const d = (Object.keys(p.valg) as Del[]).find((x) => this.m!.nu[x] !== p.facit[x]); return this.knapper.find((k) => k.d === d && k.v === p.facit[d!])?.n ?? null; }
    if (p.type === 'aendret') return this.felter.find((f) => !f.fundet && p.dele.includes(f.d))?.n ?? null; if (this.kugler.length) return this.kugler.find((k) => k.f === p.sand)!.n;
    const galt = this.rammer.find((f) => f.valgt && !p.svar.includes(f.i)); return (galt ?? this.rammer.find((f) => p.svar.includes(f.i) && !f.valgt))?.n ?? null;
  }
  private vis(): { from: Pt } | null { const n = this.busy ? null : this.mangler(); return n && { from: { x: n.x, y: n.y } }; }
  bot(): BotMove | null {
    if (this.tur) return this.tur.bot(); if (this.busy || !this.klar) return null; const n = this.mangler(); if (!n?.enabled) return null; const p = this.plan, at = (x: Node) => ({ x: x.x, y: x.y }); let f: Node | undefined;
    if (!('hvem' in p)) f = p.kun ? this.knapper.find((k) => k.v !== this.m!.nu[k.d] && !loest(p, { ...this.m!.nu, [k.d]: k.v }))?.n : !loest(p, this.m!.nu) ? this.tjek : undefined;
    else if (p.type === 'aendret') f = this.felter.find((x) => !p.dele.includes(x.d) && x.n.enabled)?.n; else if (this.kugler.length) f = this.kugler.find((k) => k.f !== p.sand && k.n.enabled)?.n; else f = this.rammer.find((x) => !p.svar.includes(x.i) && x.n.enabled && !x.valgt)?.n;
    return { tap: at(n), wrong: f && { tap: at(f) } };
  }
  update(dt: number) {
    if (this.busy) this.idle = 0; this.kig = Math.max(0, this.kig - dt); const g = this.kig > 0 ? 0 : 1; this.o.gardin += (g - this.o.gardin) * (1 - Math.exp(-9 * dt)); if (this.bobleM) this.bobleM.step(dt);
  }

  // ---- Tegning ----
  private tegnSpejl(g: G) {
    const m = this.m; if (!m) return; const f = m.foel && m.spil > 0.02 ? m.foel : null;
    live(g, 'vaspejl', 460, 520, (q) => {
      const p = oval(0, 0, 206, 246); q.save(); q.clip(p); const c = f ? BUND[f] : '#d5ecf5', gr = q.createLinearGradient(0, -246, 0, 246); gr.addColorStop(0, light(c, 0.55)); gr.addColorStop(1, c); q.fillStyle = gr; q.fillRect(-210, -250, 420, 500);
      q.save(); q.translate(0, 34); q.scale(1.2, 1.2); portraet(q, this.person, m); q.restore();
      q.fillStyle = 'rgba(255,255,255,.14)'; q.beginPath(); q.moveTo(-206, 40); q.lineTo(-40, -250); q.lineTo(30, -250); q.lineTo(-206, 150); q.fill();
      if (this.o.damp > 0) { q.globalAlpha = this.o.damp; const r = seeded(5); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 200, R = 74 + Math.sin(this.t * 3 + i) * 6; const x = Math.cos(a) * d, y = Math.sin(a) * d * 1.2, w = q.createRadialGradient(x, y, 0, x, y, R); w.addColorStop(0, 'rgba(255,255,255,1)'); w.addColorStop(1, 'rgba(240,248,255,0)'); q.fillStyle = w; q.fillRect(x - R, y - R, R * 2, R * 2); } }
      q.restore();
    });
    sprite(g, 'varamme', 540, 610, (q) => {
      const ring = path((p) => { p.ellipse(0, 0, 238, 278, 0, 0, TAU); p.ellipse(0, 0, 204, 244, 0, 0, TAU, true); }); clay(q, ring, '#f0b740', -278, 278, 9); q.strokeStyle = 'rgba(140,80,10,.3)'; q.lineWidth = 4; q.beginPath(); q.ellipse(0, 0, 205, 245, 0, 0, TAU); q.stroke();
      for (const s of [-1, 1]) { q.save(); q.scale(s, 1); clay(q, path((p) => { p.moveTo(0, -284); p.bezierCurveTo(30, -318, 78, -300, 74, -270); p.bezierCurveTo(70, -250, 44, -252, 46, -268); p.bezierCurveTo(30, -262, 10, -262, 0, -258); p.closePath(); }), '#ffcf5a', -305, -255, 5); q.restore(); } clay(q, circle(0, -276, 17), '#ff6b8e', -293, -259, 4); gloss(q, -5, -282, 5, 3);
    });
    // Pærerne om spejlet tænder, når hun har løst opgaven
    for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + ((i + 0.5) / 14) * TAU, x = Math.cos(a) * 221, y = Math.sin(a) * 261, on = this.o.lys * (0.75 + Math.sin(this.t * 8 + i * 1.6) * 0.25); if (on > 0.05) { const r = g.createRadialGradient(x, y, 0, x, y, 40); r.addColorStop(0, `rgba(255,240,170,${on * 0.9})`); r.addColorStop(1, 'rgba(255,230,150,0)'); g.fillStyle = r; g.fillRect(x - 40, y - 40, 80, 80); } fill(g, circle(x, y, 10.5), on > 0.3 ? '#fffbe0' : '#fff0c0'); fill(g, circle(x - 3, y - 3, 3), '#ffffff'); }
  }
  private tegnTavle(g: G) {
    const p = this.plan as Byg, x = this.px - 12, w = this.kd * 4 + 24, [top, bund, dy] = this.raekker(p), R = Object.keys(p.valg).length, h = R * dy + 30 + (p.kun ? 14 : 0), y = (top + bund) / 2 - h / 2 - (p.kun ? 7 : 0); g.save(); g.globalAlpha *= this.o.tavle; g.translate((1 - this.o.tavle) * 60, 0);
    sprite2(g, 'vatavle' + Math.round(h) + Math.round(w), this.w, this.h, (q) => { fill(q, box(x, y + 9, w, h, 40), 'rgba(80,30,70,.22)'); clay(q, box(x, y, w, h, 40), '#fff3e0', y, y + h, 7); });
    // De små lamper viser, hvor mange ting der må skiftes
    if (p.kun && this.m) { const brugt = afstand(this.m.nu, p.start).length; for (let i = 0; i < p.kun; i++) { const on = i >= brugt, cx = x + w / 2 + (i - (p.kun - 1) / 2) * 58; clay(g, circle(cx, y - 2, 22), on ? '#ffcb3a' : '#d8cfe2', y - 24, y + 20, 4); if (on) { g.save(); g.globalAlpha *= 0.35 + Math.sin(this.t * 4) * 0.15; fill(g, circle(cx, y - 2, 33), '#ffe27a'); g.restore(); } gloss(g, cx - 7, y - 10, 5, 3); } }
    g.restore();
  }
  private tegnKnap(g: G, k: Knap) {
    const paa = this.m?.nu[k.d] === k.v, c = { b: '#ffe1a6', e: '#c9e8fb', m: '#ffd0dc', h: '#dccff7' }[k.d]; if (paa) line(g, '#8f5bd6', 8 + Math.sin(this.t * 5) * 1.5, (q) => q.roundRect(-51, -51, 102, 102, 31));
    sprite(g, 'vaknap' + k.d + k.v, 130, 130, (q) => { fill(q, box(-48, -43, 96, 98, 28), 'rgba(80,30,70,.2)'); clay(q, box(-48, -50, 96, 98, 28), c, -50, 48, 6); q.save(); const z = { b: 0.68, e: 0.7, m: 0.95, h: 0.92 }[k.d]; q.scale(z, z); if (k.d === 'h') q.translate(k.v === 'lige' ? 0 : -11, -3); delTegning(q, k.d, k.v, 1); q.restore(); });
  }
  private tegnRamme(g: G, f: Ramme, bobler: boolean) {
    sprite(g, 'vapramme', 330, 360, (q) => { fill(q, box(-144, -146, 288, 316, 44), 'rgba(80,30,70,.22)'); clay(q, box(-144, -158, 288, 316, 44), '#f0b740', -158, 158, 8); });
    if (f.valgt) line(g, '#ffffff', 11 + Math.sin(this.t * 6) * 2, (q) => q.roundRect(-150, -164, 300, 328, 48));
    live(g, 'vap' + f.i, 262, 292, (q) => { q.save(); q.beginPath(); q.roundRect(-128, -142, 256, 284, 32); q.clip(); fill(q, box(-130, -145, 260, 290, 0), f.m.foel && f.m.spil > 0.1 ? BUND[f.m.foel] : f.c); q.translate(0, 34); q.scale(0.86, 0.86); portraet(q, f.person, f.m); q.restore(); });
    // Alle siger "alt er godt": en boble med et stort smil
    if (bobler && this.siger) { g.save(); g.translate(72, -196 + Math.sin(this.t * 2 + f.i) * 4); sprite(g, 'vabob', 170, 150, (q) => { const p = path((c) => { c.ellipse(0, -6, 66, 50, 0, 0, TAU); c.moveTo(-34, 32); c.quadraticCurveTo(-40, 58, -58, 66); c.quadraticCurveTo(-18, 62, -6, 40); }); q.save(); q.translate(0, 6); fill(q, p, 'rgba(80,30,70,.2)'); q.restore(); fill(q, p, '#ffffff'); q.translate(0, -6); q.scale(0.34, 0.34); kugle(q, 'glad', new Mimik({ b: 'op', e: 'glade', m: 'grin', h: 'lige' })); }); g.restore(); }
  }
  private tegnBoble(g: G) {
    const k = this.o.boble; if (k <= 0.01) return; const p = this.plan as Byg; g.scale(k, k);
    sprite(g, 'vaboble', 250, 290, (q) => { const c = path((r) => { r.roundRect(-108, -96, 216, 184, 46); r.moveTo(-16, 80); r.quadraticCurveTo(-8, 112, -26, 126); r.quadraticCurveTo(20, 120, 30, 80); }); q.save(); q.translate(0, 7); fill(q, c, 'rgba(80,30,70,.22)'); q.restore(); fill(q, c, '#ffffff'); });
    live(g, 'vabil', 200, 172, (q) => {
      q.save(); q.beginPath(); q.roundRect(-97, -84, 194, 162, 36); q.clip();
      if (p.sit) situation(q, p.sit, this.t); else if (p.ens && this.bobleM) { fill(q, box(-100, -90, 200, 180, 0), '#ffe9c2'); q.translate(0, 14); q.scale(0.6, 0.6); portraet(q, p.ens, this.bobleM); }
      else if (this.bobleM) { fill(q, box(-100, -90, 200, 180, 0), light(BUND[p.maal[0]], 0.3)); q.save(); q.translate(0, -4); q.scale(0.64, 0.64); kugle(q, p.maal[0], this.bobleM); q.restore(); const u = this.o.gardin; if (u > 0.02) for (const s of [-1, 1]) { const w = 100 * u; clay(q, box(s > 0 ? 100 - w : -100, -92, w + 1, 184, 0), '#e2507a', -92, 92, 0); line(q, 'rgba(120,10,50,.28)', 5, (c) => { for (let i = 1; i < 4; i++) { const x = s * (100 - w * (i / 4)); c.moveTo(x, -90); c.lineTo(x, 90); } }); fill(q, box(s > 0 ? 100 - w : -100 + w - 6, -92, 6, 184, 0), '#ffcb3a'); } if (u > 0.6) { q.globalAlpha = (u - 0.6) * 2.5; const y = Math.sin(this.t * 3) * 3; fill(q, circle(0, y - 4, 25), '#fffaf0'); fill(q, oval(0, y - 4, 15, 10), dark('#e2507a', 0.5)); fill(q, circle(0, y - 4, 5), '#fffaf0'); } }
      q.restore();
    });
  }
  drawBack(g: G) { sprite2(g, 'bgvenneransigt', this.w, this.h, (q) => garderobe(q, this.w, this.h)); }
}
/** Udklædningsværelset bag scenen: stribet tapet, tæppe, hatte og et sminkebord. */
function garderobe(g: G, w: number, h: number) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6a9c0'); gr.addColorStop(1, '#ffd2c2'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let x = -20; x < w; x += 76) fill(g, box(x, 0, 36, h, 0), 'rgba(255,255,255,.17)'); const r = seeded(3); for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h * 0.8; fill(g, path((p) => { for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU, q = j % 2 ? 3 : 8; p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); }), 'rgba(255,255,255,.35)'); }
  // Forhænget i siderne
  for (const s of [0, 1]) { g.save(); if (s) { g.translate(w, 0); g.scale(-1, 1); } clay(g, path((p) => { p.moveTo(-10, 0); p.lineTo(176, 0); p.bezierCurveTo(150, h * 0.18, 70, h * 0.32, 26, h * 0.46); p.lineTo(-10, h * 0.46); p.closePath(); }), '#c8406e', 0, h * 0.46, 7); for (const x of [30, 72, 116]) line(g, 'rgba(110,10,50,.25)', 7, (q) => { q.moveTo(x, 0); q.quadraticCurveTo(x * 0.8, h * 0.2, x * 0.24 + 8, h * 0.4); }); clay(g, box(-12, h * 0.44, 46, 18, 9), '#ffcb3a', h * 0.44, h * 0.44 + 18, 3); g.restore(); }
  // Bordet med børster, pudder og hatte
  const y = h - 132; clay(g, box(-30, y, w + 60, 200, 24), '#e89a86', y, h + 40, 8); fill(g, box(-30, y + 26, w + 60, 7, 3), 'rgba(140,50,50,.22)');
  const at = (x: number, yy: number, s: number, f: () => void) => { g.save(); g.translate(x, yy); g.scale(s, s); f(); g.restore(); };
  at(w * 0.27, y + 6, 1, () => { shadow(g, 0, 2, 40); clay(g, box(-28, -44, 56, 46, 12), '#8fd0f0', -44, 2, 5); for (const [x, a, c] of [[-14, -0.25, PAL.yellow], [2, 0.05, PAL.pink], [16, 0.3, PAL.purple]] as const) { g.save(); g.translate(x, -40); g.rotate(a); clay(g, box(-4, -46, 8, 50, 4), '#c98a55', -46, 4, 1); clay(g, oval(0, -54, 9, 15), c, -69, -39, 3); g.restore(); } });
  at(w * 0.955, y + 6, 0.9, () => { shadow(g, 0, 2, 50); clay(g, oval(0, -8, 48, 14), '#ffffff', -22, 6, 4); clay(g, oval(0, -26, 38, 22), '#ffc2d8', -48, -4, 5); });
}
/** Kortet i vælgeren: et ansigt, der skifter følelse, mens knapperne trykkes. */
const KORT = new Mimik(REN.glad); let kortT = -1;
export function kortAnsigt(g: G, t: number) {
  const f = (['glad', 'overrasket', 'vred', 'genert'] as const)[Math.floor(t / 2.1) % 4], u = (t % 2.1) / 2.1; for (const d of Object.keys(DELE) as Del[]) KORT.saet(d, REN[f][d]); const dt = kortT < 0 ? 0 : clamp(t - kortT, 0, 0.1); kortT = t; KORT.step(dt); KORT.foel = f; KORT.spil = clamp((u - 0.25) * 4) * clamp((1 - u) * 8);
  g.fillStyle = '#f9b6c6'; g.fillRect(-140, -140, 280, 280); for (let x = -140; x < 140; x += 44) fill(g, box(x, -140, 20, 280, 0), 'rgba(255,255,255,.2)');
  g.save(); g.translate(0, -18); g.save(); const p = oval(0, 0, 90, 104); g.clip(p); fill(g, p, BUND[f]); g.translate(0, 14); g.scale(0.56, 0.56); portraet(g, 'kanin', KORT); g.restore(); clay(g, path((q) => { q.ellipse(0, 0, 102, 116, 0, 0, TAU); q.ellipse(0, 0, 88, 102, 0, 0, TAU, true); }), '#f0b740', -116, 116, 4); for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU; fill(g, circle(Math.cos(a) * 95, Math.sin(a) * 109, 5), '#fffbe0'); } g.restore();
  (['b', 'e', 'm'] as const).forEach((d, i) => { const ned = u < 0.12 && Math.floor(t / 2.1) % 3 === i; g.save(); g.translate((i - 1) * 78, 98 + (ned ? 4 : 0)); clay(g, box(-34, -28, 68, 56, 18), ['#ffe1a6', '#c9e8fb', '#ffd0dc'][i], -28, 28, 4); const z = d === 'm' ? 0.62 : 0.46; g.scale(z, z); delTegning(g, d, REN[f][d], t); g.restore(); });
}
