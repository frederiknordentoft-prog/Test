import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { say, sfx, tone, type Line } from '../engine/audio';
import { TAU, clamp, dark, ease, lerp, light, pick, rand, sample, seeded, shuffle } from '../engine/util';
import { blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, shadow, sprite, live } from '../art/kit';
import { dyr, type DyrId } from '../art/dyr';
import { animal } from '../art/critters';
import { cloud, moon, sun } from '../art/things';
import { motif } from '../art/made';
import { opgave, type Typer } from '../store';
import { DrypTur } from './dryptur';
import { quiet } from './tal';

const WHO = ['kat', 'kanin', 'hund', 'robot'] as const, THINGS = ['kappe', 'maske', 'krone'] as const, COLS = ['roed', 'blaa', 'gul', 'groen'] as const;
type Who = (typeof WHO)[number]; type Thing = (typeof THINGS)[number]; type Col = (typeof COLS)[number];
export interface Gear { k: Thing; c: Col }
/** som: hvad beskeden kræver af tingen. Uden som skal det være netop den. */
export interface Part extends Gear { who: Who; ok: boolean; som?: 'noget' | 'ej' }
interface Friend { who: Who; gear: { it: Gear; on: number }[]; node: Node; happy: number; lit: number }
type Mode = 'giv' | 'raekke' | 'ikke' | 'foerst';
export type Slags = 'en' | 'noget' | 'to' | 'ikke' | 'tre' | 'ej' | 'raekke' | 'foerst' | 'fire';
/** noget: noget rødt. ej: noget, der ikke er rødt. foerst: den, der nævnes sidst, skal have først. */
export const TYPER: Typer<Slags> = { en: [1, 2], noget: [1, 4], to: [2, 4], ikke: [3, 7], tre: [4, 6], ej: [5, 8], raekke: [5, 8], foerst: [6, 8], fire: [7, 8] };
type Trip = 'is' | 'trae' | 'maane' | 'hval';
type Spot = Target & { f: Friend };

const HUE: Record<Col, string> = { roed: '#f2504b', blaa: '#3f8ef0', gul: '#ffc62e', groen: '#45b95c' }, GOLD = '#ffd45e';
const FIG: Record<Who, DyrId> = { kat: 'killing', kanin: 'kanin', hund: 'hund', robot: 'robot' };
/** Hvor udstyret sidder på hver figur: øjne (y, afstand, størrelse), isse (y, bredde) og hals (y, halv bredde). */
const FIT: Record<Who, { eye: [number, number, number]; top: [number, number]; neck: [number, number] }> = {
  kat: { eye: [-105, 62, 15], top: [-149, 50], neck: [-64, 32] }, kanin: { eye: [-108, 58, 11.5], top: [-151, 50], neck: [-64, 32] },
  hund: { eye: [-108, 58, 11.5], top: [-152, 54], neck: [-65, 32] }, robot: { eye: [-121, 46, 11.5], top: [-156, 62], neck: [-74, 40] },
};
const same = (a: Gear, b: Gear) => a.k === b.k && a.c === b.c;
/** Passer tingen til det, beskeden siger? */
export const passer = (p: Part, it: Gear) => (p.som === 'noget' ? it.c === p.c : p.som === 'ej' ? it.c !== p.c : same(p, it));
const ALL: Gear[] = THINGS.flatMap((k) => COLS.map((c) => ({ k, c })));

export interface Opg { mode: Mode; plain: boolean; parts: Part[]; uden: Who[]; bord: Gear[] }
/** En besked og det, der ligger på bordet. parts står i den rækkefølge, de skal gøres i. */
export function lavOpg(sl: Slags, lv: number): Opg {
  const mode: Mode = sl === 'ikke' || sl === 'raekke' || sl === 'foerst' ? sl : 'giv', n = { en: 1, noget: lv < 3 ? 1 : 2, to: 2, ikke: lv < 6 ? 3 : 2, tre: 3, ej: lv < 6 ? 1 : lv < 8 ? 2 : 3, raekke: lv < 7 ? 2 : 3, foerst: lv < 8 ? 2 : 3, fire: 4 }[sl], plain = (sl === 'en' && lv < 2) || (sl === 'to' && lv < 3) || (sl === 'tre' && lv < 5);
  const cs = shuffle(COLS), who = sample(WHO, n), g: Gear[] = plain ? sample(THINGS, n).map((k, i) => ({ k, c: cs[i] })) : sl === 'noget' || sl === 'ej' ? Array.from({ length: n }, (_, i) => ({ k: pick(THINGS), c: cs[i] })) : sample(ALL, n), uden = mode === 'ikke' ? sample(WHO, 4 - n) : [];
  // I "ej" er der også en, der skal have noget i en farve. Så skal hun gemme den farve til ham.
  const parts: Part[] = who.map((w, i) => ({ who: w, ...g[i], ok: false, ...(sl === 'noget' && { som: 'noget' as const }), ...(sl === 'ej' && { som: i || n === 1 ? ('ej' as const) : ('noget' as const) }) })); if (sl === 'ej' && n > 1) { if (Math.random() < 0.5) parts[1].c = parts[0].c; if (Math.random() < 0.5) parts.reverse(); }
  return { mode, plain, parts, uden, bord: bordet(mode, plain, parts, uden) };
}
/** Tingene på bordet med lokkekort: samme ting i en anden farve og samme farve i en anden ting. */
function bordet(mode: Mode, plain: boolean, parts: Part[], uden: Who[]): Gear[] {
  const n = parts.length, rest = shuffle(ALL), som = parts.some((p) => p.som);
  if (som) { // nok af hver farve til, at intet rigtigt valg kan spærre for det næste
    const out: Gear[] = [], hold = (f: (g: Gear) => boolean, m: number) => { for (const g of rest) if (out.filter(f).length < m && f(g) && !out.some((o) => same(o, g))) out.push(g); }; for (const p of [...parts].sort((x) => (x.som === 'noget' ? -1 : 1))) hold((g) => (p.som === 'ej' ? g.c !== p.c : g.c === p.c), n); for (const p of parts) if (p.som === 'ej') hold((g) => g.c === p.c, 2); hold(() => true, n < 2 ? 5 : 6); return shuffle(out);
  }
  const out: Gear[] = mode === 'ikke' ? sample(ALL, uden.length > 1 ? 4 : 5) : parts.map(({ k, c }) => ({ k, c })), size = mode === 'ikke' ? out.length : plain ? 3 : n > 2 ? 7 : 6, add = (g?: Gear) => { if (g && out.length < size && !out.some((o) => same(o, g))) out.push(g); };
  // Uden farve i beskeden ligger der præcis én af hver, så der ikke er tvivl
  if (plain) for (const k of THINGS) if (!out.some((o) => o.k === k)) add(rest.find((g) => g.k === k && !out.some((o) => o.c === g.c)));
  if (!plain && mode !== 'ikke') for (const p of parts) { add(rest.find((g) => g.k === p.k && g.c !== p.c && !out.some((o) => same(o, g)))); add(rest.find((g) => g.c === p.c && g.k !== p.k && !out.some((o) => same(o, g)))); }
  for (const g of rest) add(g); return shuffle(out);
}

/** Superheltenes hule: lyt til hele beskeden, husk den, og gør holdet klar. */
export class Helt extends Game {
  id = 'helt' as const;
  rounds = 4; canTurn = true; maxLevel = 8;
  private friends: Friend[] = []; private spots: Spot[] = []; private items: { it: Gear; node: Node }[] = [];
  private parts: Part[] = []; private mode: Mode = 'giv'; private uden: Who[] = []; private bord: Gear[] = [];
  private dome!: Node; private shut = false; private warned = false; private telling = 0; private listening = false; private busy = true;
  /** plain: tingene nævnes uden farve. one: efter anden fejl siges der kun én del ad gangen. */
  private plain = false; private one = false; private tur: DrypTur | null = null;
  private solved: (() => void) | null = null; private trips = shuffle<Trip>(['is', 'trae', 'maane', 'hval']); private last = '';
  private trip: { k: Trip; t: number; open: number; team: Friend[]; away: Who | null } | null = null; private seen = -1;
  private get left() { return 214; }
  private get tableY() { return this.h - 118; }

  setup() {
    const y = this.h * 0.555;
    WHO.forEach((who, i) => {
      const x = lerp(this.left + 46, this.w - 128, i / 3), f: Friend = { who, gear: [], node: null!, happy: 0, lit: 0 };
      f.node = this.add((g) => this.drawFriend(g, f, i), { x, y, z: 20, scale: 1.24, hitW: 176, hitH: 210, hitY: -90, tag: 'ven:' + who });
      f.node.onDown = () => { if (!this.listening && !this.busy) { f.happy = 0.7; void say(`helt.${who}` as Line); } };
      f.node.update = (dt) => { f.happy = Math.max(0, f.happy - dt); const on = !!s.near || f.lit > this.t; f.node.squash += on ? Math.sin(this.t * 12) * 0.002 : 0; };
      const s: Spot = { x, y: y - 100, r: 128, f, node: f.node, open: () => !f.gear.length };
      this.friends.push(f); this.spots.push(s);
    });
    this.add((g) => this.drawTable(g), { z: 30 });
    this.dome = this.add((g) => this.drawDome(g), { x: (this.left + this.w - 22) / 2, y: this.tableY + 60, z: 300, alpha: 0, enabled: false, hitW: this.w - 22 - this.left, hitH: 190, hitY: -90, tag: 'kuppel' });
    this.dome.onDown = () => this.early();
    this.add((g) => this.drawTrip(g), { z: 880 });
  }

  /** Hjælpehånden må ikke komme, mens barnet lytter eller ser på. */
  update() { if (!this.tur && (this.shut || this.listening || this.busy)) this.idle = 0; }

  // ---- Beskeden ----
  private message(): Line[] {
    const o = this.one && this.nextPair(); if (o) return [`helt.giv.${o[1].f.who}`, this.named(o[0].it)] as Line[];
    if (this.mode === 'ikke') return ['helt.ikke', ...this.uden.map((w, i) => `helt.${i ? 'ogsaa.' : ''}${w}` as Line)];
    if (this.mode === 'foerst') { const [f, ...r] = this.parts; return [...r.flatMap((q, i) => [`helt.${i ? 'og' : 'giv'}.${q.who}` as Line, this.named(q)]), `helt.foerst.${f.who}` as Line, this.named(f)]; }
    const p = this.parts.flatMap((q, i) => [`helt.${i ? 'og' : 'giv'}.${q.who}` as Line, this.named(q)]);
    return this.mode === 'raekke' ? ['helt.raekke', ...p] : p;
  }
  /** "kappen" eller "den røde kappe". */
  private named(g: Gear & { som?: Part['som'] }) { return (g.som ? `helt.${g.som}.${g.c}` : this.plain ? `helt.${g.k}` : `helt.${g.c}.${g.k}`) as Line; }
  /** Siger beskeden led for led. False, hvis noget andet afbrød den. */
  private async tell(...first: Line[]) {
    const id = ++this.telling; this.listening = true;
    for (const l of [...first, ...this.message()]) {
      // Niveau 1–2: den ven, der bliver nævnt, hopper lidt. Derefter må øret klare det alene.
      const f = this.level <= 2 || this.one ? this.friends.find((v) => l.endsWith('.' + v.who)) : null; if (f && l !== first[0]) { f.lit = this.t + 1; f.node.poke(4); }
      this.dryp.react('point', 0.8);
      await this.after(say(l)); if (id !== this.telling) return false;
    }
    this.listening = false; return true;
  }
  repeat() { if (this.tur) return super.repeat(); if (this.trip || this.busy || this.shut) return; void this.tell(); }
  /** For tidligt: kuplen vipper venligt. Kun første gang siges der noget, og så begynder beskeden forfra. */
  private early() {
    if (!this.shut) return; sfx.ice(); void this.tween(this.dome, { rot: 0.03 }, 0.07).then(() => this.tween(this.dome, { rot: -0.025 }, 0.1)).then(() => this.tween(this.dome, { rot: 0 }, 0.12));
    if (this.warned) return; this.warned = true; this.telling++; this.dryp.react('wave', 1.2); void this.listen('helt.vent');
  }
  private async listen(...first: Line[]) {
    if (!(await this.tell(...first))) return;
    if (!this.shut) return;
    const id = this.telling; await this.after(say('helt.nu')); if (id !== this.telling) return;
    this.open();
  }
  private open() {
    this.shut = false; this.dome.enabled = false; sfx.magic(); sfx.pop();
    void this.tween(this.dome, { y: this.dome.y - 330, alpha: 0 }, 0.5, ease.in); this.items.forEach((q, i) => { void this.wait(i * 0.04).then(() => q.node.poke(6)); });
  }

  async round(i: number) {
    const lv = this.level; this.busy = true; this.one = false; this.plan(lv);
    for (const f of this.friends) { f.gear = []; f.happy = 0; f.node.alpha = 1; }
    this.treat = ({ is: 'is', trae: 'kat', maane: 'maane', hval: 'fisk' } as const)[this.nextTrip(i)];
    this.shut = lv > 1 && !this.turn; this.lay();
    if (this.shut) { Object.assign(this.dome, { y: this.tableY - 200, alpha: 0, enabled: true, rot: 0 }); void this.tween(this.dome, { y: this.tableY + 60, alpha: 1 }, 0.4, ease.out, 0.25).then(() => { this.dome.poke(3); tone(1300, { dur: 0.3, vol: 0.12 }); }); }
    this.hint = () => { if (this.tur) { const m = this.tur.bot(); return m && 'tap' in m ? { from: m.tap } : null; } const p = this.shut || this.busy ? null : this.nextPair(); return p && { from: p[0].node, to: { x: p[1].x, y: p[1].y } }; };
    const done = new Promise<void>((r) => (this.solved = r));
    if (this.turn) await this.drypGives(); else { this.busy = false; void this.listen(...(i === 0 ? ['helt.velkommen' as const] : [])); }
    await done; await this.fly();
  }
  private plan(lv: number) {
    const sl: Slags = this.turn ? (lv < 4 ? 'en' : lv < 7 ? 'to' : 'tre') : opgave('helt', TYPER, lv); let sig = '';
    for (let k = 0; k < 20 && (!sig || sig === this.last); k++) { const o = lavOpg(sl, this.turn ? Math.max(5, lv) : lv); this.mode = o.mode; this.plain = o.plain; this.parts = o.parts; this.uden = o.uden; this.bord = o.bord; sig = this.message().join(); }
    this.last = sig;
  }
  private lay() {
    const out = this.bord, a = this.left + 74, z = this.w - 96, gap = Math.min(out.length < 4 ? 210 : 150, (z - a) / (out.length - 1)), x0 = (a + z) / 2 - (gap * (out.length - 1)) / 2;
    this.items = out.map((it, i) => this.place(it, { x: x0 + i * gap, y: this.tableY }, i, Math.min(gap - 4, 132)));
  }
  private place(it: Gear, at: Pt, i: number, w: number) {
    const n = this.add((g) => drawGear(g, it), { ...at, z: 100 + i, scale: 0, hitW: w, hitH: 128, tag: `ting:${it.c}.${it.k}` }), q = { it, node: n };
    n.drag = { home: at, targets: () => (this.shut || this.busy ? [] : this.spots), accepts: (t) => this.fits(it, (t as Spot).f), onAccept: (t) => void this.dress(q, (t as Spot).f), onReject: (t) => this.nope(it, (t as Spot).f) };
    void this.tween(n, { scale: 1 }, 0.4, ease.back, 0.05 * i); return q;
  }
  private get next() { return this.mode === 'raekke' || this.mode === 'foerst' ? this.parts.filter((p) => !p.ok).slice(0, 1) : this.parts.filter((p) => !p.ok); }
  private fits(it: Gear, f: Friend) { return !f.gear.length && (this.mode === 'ikke' ? !this.uden.includes(f.who) : this.next.some((p) => p.who === f.who && passer(p, it))); }

  // ---- Give udstyr på ----
  private async dress(q: { it: Gear; node: Node }, f: Friend) {
    this.items = this.items.filter((o) => o !== q); q.node.dead = true; this.telling++; this.listening = false;
    const p = this.parts.find((o) => (this.mode === 'ikke' ? !o.ok : o.who === f.who)); if (p) p.ok = true;
    this.making = { k: 'signal', who: f.who, thing: q.it.k, c: q.it.c }; this.putOn(f, q.it); this.right(f.node.x, f.node.y - 110, HUE[q.it.c], this.parts.filter((o) => o.ok).length * 2 - 2);
    if (this.parts.every((o) => o.ok)) return this.finish();
    // Har der været fejl, kommer næste del af sig selv
    if (this.one) { this.clearUp(); await this.wait(0.7); void this.tell(); }
  }
  private async finish() {
    this.busy = true; this.hint = null; this.clearUp();
    await this.wait(0.45);
    // Resten af holdet hopper selv i det, der er tilbage
    void say('helt.klar'); const bare = this.friends.filter((o) => !o.gear.length && !this.uden.includes(o.who));
    for (const [i, o] of this.items.entries()) {
      o.node.enabled = false; const v = bare[i];
      if (v) void this.tween(o.node, { x: v.node.x, y: v.node.y - 110, rot: TAU }, 0.38, ease.inOut, i * 0.12).then(() => { o.node.dead = true; this.putOn(v, o.it); sfx.pop(); });
      else void this.tween(o.node, { scale: 0 }, 0.25, ease.in, i * 0.04).then(() => { o.node.dead = true; });
    }
    // Er der ikke nok på bordet, finder de selv noget frem
    bare.slice(this.items.length).forEach((v, i) => void this.wait(0.3 + i * 0.14).then(() => { this.putOn(v, pick(ALL)); sfx.pop(); fx.sparkle(v.node.x, v.node.y - 110, GOLD, 8, 200); }));
    this.items = [];
    await this.wait(0.55 + bare.length * 0.12);
    this.solved?.();
  }
  private putOn(f: Friend, it: Gear) { const g = { it, on: 0 }; f.gear = [g]; f.happy = 1.6; f.node.poke(9); void this.tween(g, { on: 1 }, 0.6, ease.elastic); sfx.whoosh(); }
  private nope(it: Gear, f: Friend) {
    this.telling++; this.listening = false;
    const n = f.node; void (async () => { for (const r of [0.09, -0.08, 0.05, 0]) await this.tween(n, { rot: r }, 0.09, ease.inOut); })();
    // Hjælpen bliver stærkere: hele beskeden (eller et skub), så én del ad gangen, så kun de vigtige ord og færre ting på bordet, så hånden
    const m = this.mistakes + (this.parts.length === 1 && this.mode === 'giv' ? 1 : 0), early = (this.mode === 'raekke' || this.mode === 'foerst') && this.parts.some((p) => !p.ok && p.who === f.who && passer(p, it));
    if (!m) return this.wrong(...(this.mode === 'ikke' ? this.message() : [early ? 'helt.raekke' as const : 'helt.huske' as const]));
    this.one = true; const [q, s] = this.nextPair()!; s.f.lit = this.t + (m > 1 ? 99 : 2.5); s.node!.poke(5); void this.wait(1).then(() => { if (!q.node.dead) q.node.poke(9); });
    this.wrong(...(m > 2 ? [] : m > 1 ? [`helt.${s.f.who}` as Line, this.named(q.it)] : this.message())); if (m > 2) this.idle = 8; if (m < 2) return;
    if (this.mode === 'ikke') { for (const x of this.friends) if (this.uden.includes(x.who)) void this.tween(x.node, { alpha: 0.35 }, 0.3); return; }
    const keep = this.items.find((o) => o !== q); for (const o of this.items) if (o !== q && o !== keep) { o.node.enabled = false; void this.tween(o.node, { alpha: 0.25 }, 0.3); }
  }
  /** Tager hjælpen væk igen, når delen er på plads. */
  private clearUp() { for (const f of this.friends) { f.lit = 0; if (!this.busy) void this.tween(f.node, { alpha: 1 }, 0.3); } for (const o of this.items) { o.node.enabled = true; o.node.alpha = 1; } }

  /** Dryps tur: han læser beskeden højt og giver tingene væk – til den forkerte, eller til sig selv. Barnet dømmer og retter ham. */
  private async drypGives() {
    this.busy = true; void this.ask('tur.nu'); this.dryp.react('dance', 2); await this.wait(0.8); await quiet(this);
    await this.tell(); this.listening = false; await this.wait(0.3);
    const ok = Math.random() < 0.34, slip = ok ? -1 : Math.floor(rand(this.parts.length)), host = this.host; let worn: Node | null = null, bad: { q: { it: Gear; node: Node }; f?: Friend } | null = null;
    this.dryp.react('point', 2);
    for (const [i, p] of this.parts.entries()) {
      const right = this.items.find((o) => same(o.it, p))!, how = i === slip ? pick(['ven', 'ting', 'selv', 'selv'] as const) : '', others = this.items.filter((o) => !this.parts.some((x) => same(x, o.it)));
      const q = how === 'ting' && others.length ? pick(others) : right, f = how === 'ven' ? pick(this.friends.filter((o) => !this.parts.some((x) => x.who === o.who))) : this.friends.find((o) => o.who === p.who)!;
      this.items = this.items.filter((o) => o !== q); q.node.enabled = false; q.node.z += 600; sfx.whoosh();
      if (how === 'selv') {
        // Kronen på hatten, masken på næsen, kappen på ryggen
        const at = { kappe: { x: host.x, y: host.y - 78, scale: 1.75, z: 49 }, maske: { x: host.x, y: host.y - 146, scale: 0.98, z: 51 }, krone: { x: host.x + 6, y: host.y - 222, scale: 0.8, z: 51 } }[q.it.k];
        await this.tween(q.node, { x: at.x, y: at.y, scale: at.scale, rot: TAU }, 0.6, ease.inOut); q.node.z = at.z; q.node.rot = 0; worn = q.node; sfx.pop(); this.dryp.react('cheer', 1.2); host.poke(6); fx.sparkle(at.x, at.y, GOLD, 10, 220); bad = { q };
      } else { await this.tween(q.node, { x: f.node.x, y: f.node.y - 110, rot: TAU }, 0.6, ease.inOut); q.node.dead = true; this.putOn(f, q.it); if (how) bad = { q, f }; }
      await this.wait(0.45);
    }
    // Bordet ryddes, så knapperne har plads
    for (const o of this.items) { o.node.enabled = false; void this.tween(o.node, { scale: 0 }, 0.2); }
    this.tur = new DrypTur(this, ok); await this.tur.judge((this.left + this.w - 22) / 2, this.tableY); this.tur = null;
    this.parts.forEach((p, i) => { p.ok = i !== slip; }); // først nu, ellers røber lamperne på bordet svaret
    if (!bad) { this.items.forEach((o) => { o.node.scale = 1; }); this.right(this.w * 0.56, this.h * 0.4); return void this.finish(); }
    if (bad.f) { bad.f.gear = []; bad.f.node.poke(8); } if (worn) worn.dead = true;
    // Tingen kommer tilbage på bordet, og nu er det barnets tur
    bad.q.node.dead = true; this.items.push(this.place(bad.q.it, bad.q.node.drag!.home, 0, bad.q.node.hitW)); for (const o of this.items) { o.node.enabled = true; void this.tween(o.node, { scale: 1 }, 0.35, ease.back); }
    this.busy = false; this.one = true; void this.tell();
  }

  // ---- Missionen ----
  private nextTrip(i: number): Trip { if (this.uden.length) { const k = this.trips.indexOf('trae'); if (k > i) [this.trips[i], this.trips[k]] = [this.trips[k], this.trips[i]]; } return this.trips[i % 4]; }
  private hurtig = false;
  down(id: number, x: number, y: number) { if (this.trip && this.trip.t > 0.5) this.hurtig = true; super.down(id, x, y); }
  private async fly() {
    const tr = this.trip = { k: this.nextTrip(this.done), t: 0, open: 0, team: this.friends.filter((f) => !this.uden.includes(f.who)), away: this.uden[0] ?? null }; this.seen = -1;
    sfx.whoosh(); sfx.boing();
    await this.tween(tr, { open: 1 }, 0.42, ease.in);
    // Første tur ses i ro, de næste er korte, og et tryk skynder på
    const fart = this.done ? 2 : 1; if (!this.done || this.done === this.rounds - 1) void this.wait(1.9 / fart).then(() => say('helt.byen'));
    while (tr.t < 3.3) { const a = this.t; await this.wait(0.01); tr.t = Math.min(3.3, tr.t + (this.t - a) * (this.hurtig ? 5 : fart)); } this.hurtig = false;
    await this.tween(tr, { open: 0 }, 0.35, ease.out); this.trip = null;
  }

  // ---- Hjælp og robot ----
  private nextPair(): [{ it: Gear; node: Node }, Spot, Part?] | null {
    if (this.mode === 'ikke') { const s = this.spots.find((o) => !o.f.gear.length && !this.uden.includes(o.f.who)), q = this.items[0]; return s && q ? [q, s] : null; }
    const p = this.next[0], q = p && this.items.find((o) => passer(p, o.it)), s = p && this.spots.find((o) => o.f.who === p.who); return q && s ? [q, s] : null;
  }
  bot(): BotMove | null {
    if (this.tur) return this.tur.bot();
    if (this.shut || this.busy || this.trip) return null; const p = this.nextPair(); if (!p || p[0].node.scale < 0.95) return null;
    const at = (n: Pt) => ({ x: n.x, y: n.y }), off = this.mode === 'ikke' ? this.spots.find((s) => this.uden.includes(s.f.who)) : this.spots.find((s) => s !== p[1] && !s.f.gear.length), nu = this.next[0], other = this.items.find((o) => o !== p[0] && !(nu && passer(nu, o.it)));
    return { drag: [at(p[0].node), at(p[1])], wrong: this.done % 2 && other && this.mode !== 'ikke' ? { drag: [at(other.node), at(p[1])] } : off && { drag: [at(p[0].node), at(off)] } };
  }

  // ---- Tegning ----
  private drawFriend(g: G, f: Friend, i: number) {
    const s = this.spots[i], near = s.near;
    sprite(g, 'helpod', 230, 110, (q) => { shadow(q, 0, 24, 104, 0.3); clay(q, oval(0, 14, 88, 27), '#4b57b8', -13, 41, 7); clay(q, oval(0, 2, 88, 26), '#7f8df0', -24, 28, 5); fill(q, oval(0, 1, 70, 19), '#a9b6ff'); q.save(); q.translate(0, 2); q.scale(1, 0.32); q.beginPath(); starPath(q, 40); q.fillStyle = 'rgba(255,250,240,.55)'; q.fill(); q.restore(); });
    if (near || f.lit > this.t) { const gr = g.createLinearGradient(0, -230, 0, 8); gr.addColorStop(0, 'rgba(255,246,190,0)'); gr.addColorStop(1, 'rgba(255,240,160,.75)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-104, -230); g.lineTo(104, -230); g.lineTo(76, 4); g.quadraticCurveTo(0, 26, -76, 4); g.fill(); }
    if (this.trip && this.trip.open > 0.98) return;
    g.save(); g.translate(0, -130); live(g, 'he-ven' + i, 340, 380, (q) => { q.translate(0, 130); hero(q, f, { t: this.t, seed: i * 1.7, happy: f.happy > 0, open: near ? 0.5 : 0 }); }); g.restore();
  }
  private drawTable(g: G) {
    const a = this.left, w = this.w - 22 - a, y = this.tableY;
    flat(g, 'helbord', 0, y - 70, this.w, 220, 1, (q) => {
      shadow(q, a + w / 2, this.h - 6, w * 0.55, 0.3);
      clay(q, box(a + 16, y + 40, w - 32, 90, [10, 10, 40, 40]), '#4b57b8', y + 40, y + 130, 8);
      clay(q, box(a, y - 58, w, 122, 44), '#aab6ff', y - 58, y + 64, 9); fill(q, box(a + 16, y - 46, w - 32, 90, 34), 'rgba(255,250,240,.28)');
      for (const s of [0, 1]) { q.save(); q.translate(a + 46 + s * (w - 92), y + 92); q.beginPath(); starPath(q, 17); q.fillStyle = GOLD; q.fill(); q.restore(); }
    });
    // Én lampe pr. ting, holdet mangler. I "husk rækkefølgen" har de tal.
    this.parts.forEach((p, i) => {
      g.save(); g.translate(a + w / 2 + (i - (this.parts.length - 1) / 2) * 62, y + 90);
      sprite(g, `hellys${p.ok}${this.mode === 'raekke' ? i : ''}`, 64, 64, (q) => {
        if (p.ok) { const gl = q.createRadialGradient(0, 0, 8, 0, 0, 31); gl.addColorStop(0, 'rgba(255,230,120,.9)'); gl.addColorStop(1, 'rgba(255,230,120,0)'); q.fillStyle = gl; q.beginPath(); q.arc(0, 0, 31, 0, TAU); q.fill(); }
        clay(q, circle(0, 0, 21), p.ok ? '#ffcb3a' : '#7f8df0', -21, 21, 4); if (this.mode === 'raekke') { q.fillStyle = p.ok ? '#7a4d10' : '#fffaf0'; q.font = '700 27px Fredoka'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('' + (i + 1), 0, 2); } else gloss(q, -6, -9, 7, 4);
      });
      g.restore();
    });
  }
  private drawDome(g: G) {
    const w = this.w - 40 - this.left; g.save(); g.translate(0, -80);
    sprite(g, 'helkup', w + 40, 270, (q) => {
      const p = box(-w / 2, -92, w, 176, [88, 88, 26, 26]), gr = q.createLinearGradient(0, -92, 0, 84); gr.addColorStop(0, 'rgba(214,240,255,.62)'); gr.addColorStop(0.5, 'rgba(200,230,255,.26)'); gr.addColorStop(1, 'rgba(190,220,255,.4)');
      clay(q, circle(0, -108, 19), GOLD, -127, -89, 4); clay(q, box(-34, -98, 68, 16, 8), GOLD, -98, -82, 3); q.fillStyle = gr; q.fill(p); q.strokeStyle = 'rgba(255,255,255,.85)'; q.lineWidth = 5; q.stroke(p);
      line(q, 'rgba(255,255,255,.75)', 13, (c) => { c.moveTo(-w / 2 + 26, -8); c.quadraticCurveTo(-w / 2 + 30, -62, -w / 2 + 88, -68); }); line(q, 'rgba(255,255,255,.5)', 9, (c) => { c.moveTo(-w / 2 + 112, -69); c.lineTo(-w / 2 + 150, -69); });
      line(q, 'rgba(255,255,255,.35)', 26, (c) => { c.moveTo(w * 0.12, 60); c.lineTo(w * 0.2, -60); c.moveTo(w * 0.17, 60); c.lineTo(w * 0.25, -60); });
    });
    g.restore();
  }
  private drawTrip(g: G) {
    const T = this.trip; if (!T || T.open <= 0) return; const w = this.w, h = this.h, t = T.t;
    g.save(); if (T.open < 1) { const c = new Path2D(); c.arc(w / 2, h * 0.46, T.open * Math.hypot(w, h) * 0.56, 0, TAU); g.clip(c); }
    const go = ease.out(clamp(t / 1.2)), act = clamp((t - 1.15) / 1), done = clamp((t - 2.1) / 0.4), cx = w * 0.64, ground = h * 0.9, night = T.k === 'maane';
    city(g, w, h, night, (1 - go) * 460);
    const beat = (n: number, f: () => void) => { if (this.seen < n) { this.seen = n; f(); } };
    // Hvor helten nr. i svæver, når de er fremme
    const seat = (i: number, n: number): [number, number] => { const a = -2.7 + (i / Math.max(1, n - 1)) * (T.k === 'is' ? 1.2 : 2.3); return T.k === 'is' ? [cx - 390 + (i % 2) * 150, h * 0.3 + i * 104] : [cx + Math.cos(a) * 250, Math.max(150, prize.y - 40 + Math.sin(a) * 130)]; };
    const prize = { x: cx, y: h * 0.5 };
    if (T.k === 'is') {
      g.save(); g.translate(w * 0.86, h * 0.17); sun(g, this.t, done > 0); g.restore();
      g.save(); g.translate(cx, ground); iceCream(g, this.t, 1 - act, done > 0); g.restore();
      if (t > 1.15) beat(1, () => { sfx.blow(); sfx.ice(); });
      if (act > 0 && act < 1) for (let i = 0; i < 2; i++) fx.emit({ x: cx - rand(300, 200), y: h * rand(0.68, 0.32), vx: rand(620, 420), vy: rand(30, -30), life: 0.6, size: rand(16, 8), color: pick(['#ffffff', '#cfeeff']), kind: 'snow' });
    } else if (T.k === 'trae') {
      prize.y = lerp(h * 0.36, ground - 10, ease.inOut(act)); prize.x = cx + Math.sin(act * Math.PI) * -120 - act * 150; bigTree(g, cx + 40, ground, this.t);
      g.save(); g.translate(prize.x, prize.y + (act > 0 && act < 1 ? 0 : Math.abs(Math.sin(this.t * (done ? 9 : 22))) * (done ? -22 : -3))); g.scale(0.95, 0.95); const l = { t: this.t, happy: act > 0, open: act > 0 ? 0.6 : 0.9, look: { x: -0.6, y: 0.8 } }; if (T.away) dyr(g, FIG[T.away], l); else animal(g, 'kat', l); g.restore();
      if (t > 0.5) beat(1, () => sfx.meow()); if (t > 1.15) beat(2, () => sfx.whoosh());
    } else if (T.k === 'maane') {
      prize.y = lerp(ground - 96, h * 0.25, ease.inOut(act)); prize.x = lerp(cx - 40, cx + 60, act);
      if (act < 0.12) shadow(g, prize.x, ground, 190, 0.35);
      g.save(); g.translate(prize.x, prize.y); g.rotate((1 - act) * 0.5); g.scale(2.1, 2.1); moon(g); g.restore(); if (t > 1.15) beat(1, () => sfx.night());
    } else {
      const sea = cx + 140; prize.y = act < 0.7 ? lerp(ground - 60, h * 0.42, ease.inOut(act / 0.7)) : lerp(h * 0.42, ground + 6, ease.in((act - 0.7) / 0.3)); prize.x = lerp(cx - 200, sea, ease.inOut(act));
      if (act < 0.1) shadow(g, prize.x, ground + 2, 190, 0.3);
      if (act >= 1) beat(1, () => { sfx.splash(); for (let i = 0; i < 26; i++) fx.emit({ x: sea + rand(120, -120), y: ground, vx: rand(260, -260), vy: rand(-240, -640), g: 1000, life: 1, size: rand(28, 13), vr: 0, rot: 0, color: pick(['#8fd8f7', '#d4f2fd']), kind: 'drop' }); });
      g.save(); g.translate(prize.x, prize.y - (done ? Math.sin(this.t * 5) * 6 : 0)); whale(g, this.t, act > 0, done); g.restore(); sea_(g, sea, ground, w, h, this.t);
    }
    if (T.k !== 'is') prize.y -= T.k === 'trae' ? 120 : T.k === 'hval' ? 70 : 60;
    const back = ease.inOut(clamp((t - 2.15) / 0.5));
    T.team.forEach((f, i) => {
      const n = T.team.length, [sx, sy] = seat(i, n), hx = w * 0.12 + (i * w * 0.36) / Math.max(1, n - 1), hy = h * (0.42 + (i % 2) * 0.13), k = ease.out(clamp((t - i * 0.09) / 1.15));
      const x = lerp(lerp(-320 - i * 110, sx, k), hx, back), y = lerp(lerp(h * (0.3 + i * 0.12), sy, k), hy, back) + Math.sin(this.t * 4 + i * 1.9) * 9, sp = 1 - k;
      if (sp > 0.1) for (const o of [-60, -110]) line(g, `rgba(255,255,255,${sp * 0.6})`, 7, (q) => { q.moveTo(x - 110, y + o + 20); q.lineTo(x - 230 - sp * 160, y + o + 34); });
      g.save(); g.translate(x, y + 90); g.translate(0, -90); g.rotate(0.12 + sp * 0.5); g.translate(0, 90); g.scale(0.86, 0.86); hero(g, f, { t: this.t, seed: i, happy: true, open: 0.6, air: true, look: { x: 0.6, y: 0 } }, 1); g.restore();
    });
    if (done) beat(9, () => { sfx.fanfare(); fx.hearts(prize.x, prize.y, 8); fx.sparkle(prize.x, prize.y, GOLD, 22, 480); });
    g.restore();
  }
}

// ---- Heltene ----
interface Pose { t: number; seed: number; happy?: boolean; open?: number; air?: boolean; look?: { x: number; y: number } }
/** Samme hop og nik som figurerne i dyr.ts, så udstyret sidder fast. */
function follow(g: G, who: Who, l: Pose, head: boolean) {
  const t = l.t + l.seed * 0.8, lx = l.look?.x ?? 0, ly = l.look?.y ?? 0;
  if (l.air) { g.translate(0, -6 + Math.sin(t * 3) * 5); g.rotate(Math.sin(t * 2.1) * 0.05); } else if (l.happy) g.translate(0, -Math.abs(Math.sin(t * 6)) * 8);
  if (who === 'kat') g.scale(0.9, 0.9);
  if (!head) return;
  if (who === 'robot') { g.translate(lx * 2, Math.sin(t * 2.2) * 1.5); g.rotate(Math.sin(t * 1.5) * 0.03); }
  else { g.translate(lx * 2.5, -72 + Math.sin(t * 2.2) * 1.4 + ly * 1.5); g.rotate(Math.sin(t * 1.3) * 0.03 + (l.happy ? Math.sin(t * 7) * 0.05 : 0)); g.translate(0, 72); }
}
function hero(g: G, f: Friend, l: Pose, fly = 0) {
  const F = FIT[f.who], q = f.gear[0], on = q?.on ?? 0, c = q && HUE[q.it.c];
  if (q?.it.k === 'kappe') { g.save(); follow(g, f.who, l, false); cape(g, c, l.t, F.neck, on, fly); g.restore(); }
  g.save(); dyr(g, FIG[f.who], l); g.restore();
  if (!q) return;
  g.save(); follow(g, f.who, l, q.it.k !== 'kappe');
  if (q.it.k === 'kappe') { g.translate(0, F.neck[0]); g.scale(on, on); clay(g, path((p) => { const w = F.neck[1] + 7; p.moveTo(-w, -8); p.quadraticCurveTo(0, 6, w, -8); p.lineTo(w - 2, 5); p.quadraticCurveTo(0, 22, -w + 2, 5); p.closePath(); }), c, -8, 14, 3); g.translate(0, 9); clay(g, circle(0, 0, 11), GOLD, -11, 11, 2); g.beginPath(); starPath(g, 7); g.fillStyle = '#fffaf0'; g.fill(); }
  else if (q.it.k === 'maske') { g.translate(0, F.eye[0]); g.scale(on, on); mask(g, c, F.eye[1], F.eye[2] * 1.12 + 3.5, f.who === 'robot' ? 98 : 112); }
  else { g.translate(0, F.top[0] + (1 - on) * -60); g.scale(F.top[1] / 60, F.top[1] / 60); crown(g, c); }
  g.restore();
}
motif.hue = (c) => HUE[c as Col]; motif.hero = (g, who, k, c, l) => hero(g, { who, gear: [{ it: { k, c }, on: 1 }] } as unknown as Friend, l);
function cape(g: G, c: string, t: number, [ny, nw]: [number, number], on: number, fly: number) {
  const s = (k: number) => Math.sin(t * (fly ? 9 : 2.6) + k) * (fly ? 13 : 5), low = lerp(ny, -4, on), out = 40 * on + fly * 18, dx = -fly * 62;
  const p = path((q) => { q.moveTo(-nw, ny - 6); q.bezierCurveTo(-nw - 26, ny + 22, -nw - out + dx * 0.6, low - 44, -nw - out + dx + s(0), low + s(1)); q.quadraticCurveTo(-nw + dx * 0.7, low - 12 + s(2), dx * 0.6, low + 3 + s(1.4)); q.quadraticCurveTo(nw + dx * 0.4, low - 11 + s(0.6), nw + out + dx * 0.4 + s(3), low - fly * 12 + s(2.2)); q.bezierCurveTo(nw + out * 0.9, low - 44, nw + 26, ny + 22, nw, ny - 6); q.closePath(); });
  clay(g, p, dark(c, 0.06), ny, 4, 6); g.save(); g.clip(p); for (const x of [-0.75, -0.25, 0.3, 0.8]) line(g, 'rgba(46,31,71,.13)', 6, (q) => { q.moveTo(x * nw, ny); q.quadraticCurveTo(x * nw * 1.4, ny / 2, x * (nw + out) + dx * 0.7, low); }); g.restore();
}
/** Maske med huller, så figurens egne øjne stadig kigger og blinker. gap = afstand mellem øjnene, r = hullets størrelse, w = hele bredden. */
function mask(g: G, c: string, gap: number, r: number, w: number) {
  const W = w / 2, T = r + 15, B = r + 9, ex = gap / 2, half = (p: Path2D, s: number) => { p.bezierCurveTo(s * ex * 0.45, -T * 0.95, s * W * 0.62, -T * 1.12, s * (W + 13), -T * 0.98); p.bezierCurveTo(s * (W + 9), -r * 0.1, s * W * 0.86, B, s * ex * 0.95, B); };
  const p = path((q) => {
    q.moveTo(0, -T * 0.52); half(q, 1); q.bezierCurveTo(ex * 0.45, B * 0.96, ex * 0.24, r * 0.5, 0, r * 0.5); q.bezierCurveTo(-ex * 0.24, r * 0.5, -ex * 0.45, B * 0.96, -ex * 0.95, B);
    q.bezierCurveTo(-W * 0.86, B, -(W + 9), -r * 0.1, -(W + 13), -T * 0.98); q.bezierCurveTo(-W * 0.62, -T * 1.12, -ex * 0.45, -T * 0.95, 0, -T * 0.52); q.closePath();
    for (const s of [-1, 1]) { q.moveTo(s * ex + r, 0); q.ellipse(s * ex, 0, r, r * 1.02, 0, 0, TAU, true); }
  });
  g.save(); g.translate(0, 4); g.fillStyle = dark(c, 0.3); g.fill(p, 'evenodd'); g.restore();
  const gr = g.createLinearGradient(0, -T, 0, B); gr.addColorStop(0, light(c, 0.24)); gr.addColorStop(0.55, c); gr.addColorStop(1, dark(c, 0.08)); g.fillStyle = gr; g.fill(p, 'evenodd');
  for (const s of [-1, 1]) line(g, 'rgba(255,255,255,.55)', 4, (q) => { q.moveTo(s * W * 0.5, -T * 0.82); q.quadraticCurveTo(s * W * 0.76, -T * 0.92, s * W * 0.98, -T * 0.8); });
}
/** Krone, origo i underkanten, ca. 100 bred. */
function crown(g: G, c: string) {
  const p = path((q) => { q.moveTo(-46, 4); q.lineTo(-54, -44); q.quadraticCurveTo(-40, -30, -29, -25); q.quadraticCurveTo(-12, -40, 0, -62); q.quadraticCurveTo(12, -40, 29, -25); q.quadraticCurveTo(40, -30, 54, -44); q.lineTo(46, 4); q.quadraticCurveTo(0, 18, -46, 4); q.closePath(); });
  g.lineJoin = 'round'; clay(g, p, c, -62, 12, 6); line(g, dark(c, 0.22), 7, (q) => { q.moveTo(-44, -4); q.quadraticCurveTo(0, 9, 44, -4); });
  for (const [x, y, r] of [[-54, -46, 8], [0, -64, 9.5], [54, -46, 8]]) clay(g, circle(x, y, r), '#fffaf0', y - r, y + r, 2);
  for (const x of [-25, 0, 25]) fill(g, circle(x, -9 + (x ? 0 : 3), 5.5), '#fffaf0');
}
/** Tingene på bordet, centreret, ca. 105 store. */
function drawGear(g: G, { k, c }: Gear) {
  sprite(g, 'helt' + k + c, 160, 150, (q) => {
    const col = HUE[c]; shadow(q, 0, 50, 52, 0.28);
    if (k === 'kappe') {
      const p = path((o) => { o.moveTo(-23, -47); o.quadraticCurveTo(0, -34, 23, -47); o.bezierCurveTo(33, -14, 46, 14, 55, 38); o.quadraticCurveTo(43, 56, 28, 43); o.quadraticCurveTo(14, 58, 0, 45); o.quadraticCurveTo(-14, 58, -28, 43); o.quadraticCurveTo(-43, 56, -55, 38); o.bezierCurveTo(-46, 14, -33, -14, -23, -47); o.closePath(); });
      clay(q, p, col, -47, 54, 7); for (const s of [-1, 1]) line(q, 'rgba(46,31,71,.14)', 5, (o) => { o.moveTo(s * 9, -20); o.quadraticCurveTo(s * 16, 10, s * 27, 36); });
      clay(q, box(-30, -56, 60, 19, 9), dark(col, 0.12), -56, -37, 3); clay(q, circle(0, -45, 11), GOLD, -56, -34, 2); q.save(); q.translate(0, 8); q.beginPath(); starPath(q, 17); q.fillStyle = 'rgba(255,250,240,.92)'; q.fill(); q.restore();
    } else if (k === 'maske') { q.translate(0, 6); mask(q, col, 50, 13, 92); }
    else { q.translate(0, 38); crown(q, col); }
  });
}

// ---- Missionernes verden ----
/** Forhåndstegnet udsnit med øverste venstre hjørne i (x, y). zoom < 1 sparer hukommelse på bløde baggrunde. */
function flat(g: G, key: string, x: number, y: number, w: number, h: number, zoom: number, f: (q: G) => void) { g.save(); g.translate(x + w / 2, y + h / 2); sprite(g, key, w, h, (q) => { q.translate(-x - w / 2, -y - h / 2); f(q); }, zoom); g.restore(); }
function city(g: G, w: number, h: number, night: boolean, dx: number) {
  const W = w + 520, gr = g.createLinearGradient(0, 0, 0, h); (night ? ['#262462', '#4d489c', '#9a88cf'] : ['#5fb9f2', '#a8defa', '#fff0cf']).forEach((c, i) => gr.addColorStop(i / 2, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (night) { const r = seeded(5); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,248,214,${0.4 + r() * 0.6})`; g.beginPath(); g.arc(r() * w, r() * h * 0.6, 1.5 + r() * 2.6, 0, TAU); g.fill(); } }
  if (!night) for (const [x, y, s] of [[0.15, 0.16, 1], [0.5, 0.1, 0.75], [0.36, 0.3, 0.6]]) { g.save(); g.translate(w * x + dx * 0.25, h * y); g.globalAlpha *= 0.9; cloud(g, s); g.restore(); }
  for (const lay of [0, 1]) {
    g.save(); g.translate(-260 + dx * (lay ? 1 : 0.5), 0);
    flat(g, `helby${lay}${night}`, 0, h * 0.3, W, h * 0.7, lay ? 0.75 : 0.5, (q) => {
      const r = seeded(11 + lay * 7); let x = -30;
      while (x < W) {
        const bw = 90 + r() * 80, bh = (lay ? 120 : 230) + r() * (lay ? 110 : 190), y = h * 0.9 - bh, cs = night ? ['#4a4a94', '#5b4f9e', '#3f4588'] : lay ? ['#ff9d86', '#ffd27a', '#8fd0c4', '#f7a8c6', '#9db4f5'] : ['#b9d3f0', '#c9c4f0', '#b3dbe6'], c = cs[Math.floor(r() * cs.length)], top = Math.floor(r() * 3);
        if (top === 1) clay(q, path((p) => { p.moveTo(x - 6, y + 4); p.lineTo(x + bw / 2, y - 46); p.lineTo(x + bw + 6, y + 4); p.closePath(); }), dark(c, 0.2), y - 46, y, 3); if (top === 2) { clay(q, box(x + bw / 2 - 5, y - 44, 10, 48, 4), dark(c, 0.2), y - 44, y, 1); fill(q, circle(x + bw / 2, y - 46, 8), night ? '#ffe08a' : '#ff6258'); }
        clay(q, box(x, y, bw, bh + 20, [16, 16, 0, 0]), c, y, h * 0.9, 6);
        const nx = Math.floor((bw - 20) / 32), ox = (bw - nx * 32) / 2 + 6; for (let i = 0; i < nx; i++) for (let j = 0; j < Math.floor((bh - 20) / 42); j++) fill(q, box(x + ox + i * 32, y + 20 + j * 42, 20, 26, 7), night ? (r() > 0.4 ? '#ffe39a' : 'rgba(20,16,60,.35)') : r() > 0.25 ? 'rgba(255,250,240,.75)' : '#8ad0f5');
        x += bw + 4 + r() * 16;
      }
      if (lay) { const gr = q.createLinearGradient(0, h * 0.88, 0, h); gr.addColorStop(0, night ? '#4f6fa3' : '#9adf86'); gr.addColorStop(1, night ? '#37497f' : '#6fc46a'); q.fillStyle = gr; q.beginPath(); q.moveTo(0, h * 0.885); q.quadraticCurveTo(W / 2, h * 0.865, W, h * 0.885); q.lineTo(W, h); q.lineTo(0, h); q.fill(); }
    });
    g.restore();
  }
}
/** Kæmpe is på torvet. melt 1 = drypper og hænger, 0 = frisk. */
function iceCream(g: G, t: number, melt: number, ok: boolean) {
  shadow(g, 0, 2, 150, 0.3); g.rotate(Math.sin(t * 3) * 0.015 * (1 + melt * 2) + melt * 0.05);
  if (melt > 0.05) clay(g, oval(8, 4, 150 * melt, 20 * melt), '#ffb7cf', -14, 24, 3);
  const cone = path((p) => { p.moveTo(-92, -238); p.lineTo(-14, -12); p.quadraticCurveTo(0, 6, 14, -12); p.lineTo(92, -238); p.closePath(); }); clay(g, cone, '#eeb266', -238, 0, 9);
  g.save(); g.clip(cone); for (let i = -6; i < 7; i++) line(g, 'rgba(160,96,36,.35)', 6, (q) => { q.moveTo(i * 38 - 90, -240); q.lineTo(i * 38 + 60, 0); q.moveTo(i * 38 + 90, -240); q.lineTo(i * 38 - 60, 0); }); g.restore();
  const d = melt * 34; clay(g, circle(0, -400 + d, 74), '#b98a6a', -474 + d, -326 + d, 10); clay(g, circle(-52, -308 + d * 0.6, 78), '#ffa9c6', -386, -230, 11); clay(g, circle(54, -304 + d * 0.6, 78), '#fff1c9', -382, -226, 11);
  clay(g, path((p) => { p.moveTo(-112, -262); let x = -112; for (let i = 0; i < 6; i++) { const L = 26 + (i % 2) * 14 + melt * (40 + Math.sin(t * 3 + i * 2) * 14); p.bezierCurveTo(x, -240 + L, x + 37, -240 + L, x + 37, -250); x += 37; } p.quadraticCurveTo(0, -300, -112, -262); }), '#ffc4d8', -290, -190, 6);
  g.save(); g.translate(0, -492 + d * 1.4); g.rotate(melt * 0.5); clay(g, circle(0, 0, 26), '#f04a55', -26, 26, 5); line(g, '#5fae58', 6, (q) => { q.moveTo(2, -22); q.quadraticCurveTo(8, -48, 28, -52); }); g.restore();
  eyes(g, 0, -322 + d * 0.6, 74, 15, { blink: blinkAt(t), happy: ok }, true); cheeks(g, 0, -292 + d * 0.6, 118, 20); if (ok) mouth(g, 0, -290, 46, 0.8); else line(g, '#3b2f4a', 6, (q) => { q.moveTo(-18, -276 + d * 0.6); q.quadraticCurveTo(0, -294 + d * 0.6, 18, -276 + d * 0.6); });
  if (melt > 0.1) for (let i = 0; i < 3; i++) { const k = (t * 0.9 + i * 0.37) % 1; fill(g, oval(-70 + i * 66, -170 + k * 165, 8, 12), `rgba(255,183,207,${1 - k * 0.6})`); }
}
function bigTree(g: G, x: number, y: number, t: number) {
  g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.4) * 0.008); g.translate(0, -230);
  sprite(g, 'heltrae', 480, 620, (q) => {
    q.translate(0, 230); shadow(q, 0, 0, 150, 0.3); clay(q, path((p) => { p.moveTo(-32, 2); p.quadraticCurveTo(-20, -130, -30, -260); p.lineTo(30, -260); p.quadraticCurveTo(20, -130, 36, 2); p.closePath(); }), '#a9714b', -260, 2, 8);
    line(q, '#a9714b', 26, (o) => { o.moveTo(-8, -180); o.quadraticCurveTo(-80, -210, -150, -250); }); for (const [a, b, r] of [[-108, -290, 78], [104, -286, 82], [0, -276, 86], [-60, -390, 84], [72, -388, 80], [6, -450, 74]]) clay(q, circle(a, b, r), b < -350 ? '#66c271' : '#54b262', b - r, b + r, 11);
    for (const [a, b] of [[-120, -262], [60, -262], [128, -320], [-20, -330], [-84, -400], [70, -430]]) { clay(q, circle(a, b, 13), '#f2545b', b - 13, b + 13, 3); }
  });
  g.restore();
}
function whale(g: G, t: number, happy: boolean, wet: number) {
  if (wet) for (const s of [-1, 1]) line(g, 'rgba(190,232,252,.95)', 11, (q) => { q.moveTo(-20, -108); q.quadraticCurveTo(-20 + s * 6, -150 - wet * 34, -20 + s * 36, -140 - wet * 24 + Math.sin(t * 9) * 5); });
  const f = Math.sin(t * (happy ? 7 : 2)) * 8; clay(g, path((p) => { p.moveTo(118, -36); p.quadraticCurveTo(170, -50, 176, -100 + f); p.quadraticCurveTo(204, -88 + f, 206, -108 + f); p.quadraticCurveTo(238, -96 + f, 216, -58 + f); p.quadraticCurveTo(190, 4, 112, 12); p.closePath(); }), '#3f7fd4', -110, 10, 6);
  clay(g, path((p) => { p.moveTo(-160, -36); p.bezierCurveTo(-160, -116, -60, -126, 10, -112); p.bezierCurveTo(90, -98, 140, -50, 150, -20); p.bezierCurveTo(120, 22, -120, 30, -160, -36); }), '#5a9df0', -120, 16, 11);
  clay(g, path((p) => { p.moveTo(-157, -28); p.bezierCurveTo(-90, -14, 20, -10, 120, -6); p.bezierCurveTo(80, 26, -120, 26, -157, -28); }), '#e6f3ff', -28, 18, 5); for (const x of [-104, -72, -40]) line(g, 'rgba(90,130,180,.35)', 4, (q) => { q.moveTo(x, -14); q.quadraticCurveTo(x + 6, 0, x + 18, 11); });
  clay(g, oval(18, 4, 38, 17, 0.5), '#3f7fd4', -14, 24, 4); eyes(g, -92, -52, 0.5, 13, { blink: blinkAt(t), happy }, true); cheeks(g, -66, -30, 1, 17); if (happy) mouth(g, -124, -34, 30, 0.6); gloss(g, -60, -96, 34, 8, -0.12, 0.4);
}
/** Havnen, hvalen hører hjemme i. */
function sea_(g: G, x: number, y: number, w: number, h: number, t: number) {
  const p = path((q) => { q.moveTo(x - 230, h); q.quadraticCurveTo(x - 220, y - 4, x - 150, y + 2); for (let i = 0; i <= 14; i++) q.lineTo(x - 150 + i * 46, y + 2 + Math.sin(t * 3 + i) * 5); q.lineTo(w + 60, h); q.closePath(); }); clay(g, p, '#4db1ee', y, h, 8);
  for (let i = 0; i < 4; i++) line(g, 'rgba(255,255,255,.5)', 5, (q) => { const a = x - 110 + i * 120 + Math.sin(t + i) * 14, b = y + 26 + (i % 2) * 20; q.moveTo(a, b); q.quadraticCurveTo(a + 18, b - 8, a + 36, b); });
}
