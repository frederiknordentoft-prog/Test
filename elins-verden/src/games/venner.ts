import { Game, type BotMove } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx, heartPath, starPath } from '../engine/particles';
import { bell, hiss, say, sfx, tone, type Line } from '../engine/audio';
import { TAU, clamp, dark, ease, lerp, light, mix, pick, rand, seeded, shuffle } from '../engine/util';
import { INK, PAL, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow, sprite, live } from '../art/kit';
import { dyr, guli, type DyrId } from '../art/dyr';
import { Elin, drawElin, type Pose } from '../art/elin';
import type { Life } from '../art/critters';
import { flame, flower } from '../art/things';
import { store } from '../store';
import { word, type WordId } from '../words';
import { DrypTur } from './dryptur';
import { quiet } from './tal';
import { motif } from '../art/made';

type Mood = 'glad' | 'ked' | 'vred' | 'bange';
const MOODS: Mood[] = ['glad', 'ked', 'vred', 'bange'];
type SitId = 'moerk' | 'taarn' | 'gynge' | 'alene' | 'is' | 'fange' | 'drage';
type Who = 'elin' | DyrId;
/** Flere svar er gode. "bad" er ikke forkert, men man ser, hvad det gør ved den anden. */
interface Sit { who: DyrId; feel: Mood[]; good: string[]; bad: string; treat: WordId }
const SITS: Record<SitId, Sit> = {
  moerk: { who: 'guli', feel: ['bange'], good: ['lanterne', 'kram'], bad: 'spand', treat: 'lanterne' },
  taarn: { who: 'killing', feel: ['ked'], good: ['byg', 'kram'], bad: 'gaa', treat: 'stjerne' },
  gynge: { who: 'egern', feel: ['vred', 'ked'], good: ['tur', 'sammen'], bad: 'skub', treat: 'hjerte' },
  alene: { who: 'pindsvin', feel: ['ked'], good: ['leg', 'vink'], bad: 'loeb', treat: 'blomst' },
  is: { who: 'gris', feel: ['ked'], good: ['del', 'kram'], bad: 'grin', treat: 'is' },
  fange: { who: 'hund', feel: ['ked'], good: ['vent', 'haand'], bad: 'loeb', treat: 'sko' },
  drage: { who: 'drage', feel: ['vred'], good: ['pust', 'tal'], bad: 'raab', treat: 'drage' },
};
interface Act { who: Who; node: Node; l: Life; mood: Mood | null; face: number; e: Elin | null; ride: number | null; hat: number; /** Elin råber: åben mund uden glade arme. */ loud?: boolean }
const still = () => ({ night: 0, lamp: 0, lx: 0, ly: 0, cold: 0, ring: 0, breath: 0, circle: 0, swing: 0, jerk: 0, tower: 0, split: 0, arm: 0, bubble: 0, shout: 0, calm: 0 });
interface Block { x: number; y: number; r: number; c: string }
let recent: SitId[] = [];

/** Det, kortet siger, når det bliver valgt. De andre hedder det samme som handlingen. */
const LABEL: Record<string, string> = { gaa: 'vaek', loeb: 'vaek', haand: 'sammen' };
/** Sådan har vennen det efter det mindre gode valg. */
const AFTER: Partial<Record<SitId, Mood>> = { moerk: 'bange', drage: 'vred' };
interface Card { key: string; node: Node; seen: boolean }

/** Venneskoven: se, hvordan en ven har det, og vælg noget, der hjælper. Første tryk siger valget højt, næste tryk gør det. Alt, hvad barnet vælger, sker. */
export class Venner extends Game {
  id = 'venner' as const;
  rounds = 3; canTurn = true;
  private bag: SitId[] = []; private sit: SitId = 'moerk';
  private acts: Act[] = []; private props: Node[] = []; private cards: Card[] = []; private faces: { m: Mood; node: Node }[] = [];
  private busy = true; private nr = 0; private fresh = true; private solved = false; private more!: Node; private onward: (() => void) | null = null; private felt: (() => void) | null = null;
  /** Det valgte kort og den grønne knap, der gør det. want: de følelser, der passer lige nu. nuAt: opgaven, hvor der spørges igen bagefter. */
  private sel: Card | null = null; private selAt = 0; private go!: Node; private want: Mood[] = []; private nuAt = Math.floor(rand(3)); private asked = false; private tur: DrypTur | null = null;
  /** Lys og stemning på scenen. */
  private air = still();
  private blocks: Block[] = []; private hug: [Act, Act] | null = null; private smoke = 0; private ball: { x: number; y: number } | null = null;
  private get gy() { return this.h - 252; }
  private get cx() { return this.w * 0.54; }

  setup() {
    this.bag = shuffle((Object.keys(SITS) as SitId[]).filter((s) => !recent.includes(s))).slice(0, 3); recent = [...this.bag];
    const top = this.gy - 90, H = this.h - top; this.add((g) => sprite(g, 'vebund', this.w, H, (q) => { q.translate(-this.w / 2, -H / 2 - top); ground(q, this.w, this.h, this.gy); }), { x: this.w / 2, y: top + H / 2, z: 1 });
    this.add((g) => this.drawSky(g), { z: 45 });
    this.add((g) => this.drawFrontStage(g), { z: 44 });
    this.more = this.button('right', PAL.green, this.w - 86, this.h - 306, () => { this.more.enabled = false; this.onward?.(); }, 1.25);
    this.go = this.button('play', PAL.green, 0, 0, () => { if (this.sel) this.tapCard(this.sel); });
    this.go.tag = 'goer'; this.go.enabled = false; this.go.alpha = 0; this.go.update = () => { const n = this.sel?.node; if (n) { this.go.x = n.x + 104 * n.scale; this.go.y = n.y - 92 * n.scale; } this.go.scale = 0.92 + Math.sin(this.t * 5) * 0.05; };
    this.more.tag = 'videre'; this.more.enabled = false; this.more.alpha = 0; this.more.update = () => { this.more.scale = 1.25 + Math.sin(this.t * 4.5) * 0.06; };
  }

  // ---- Runden ----
  async round(i: number) {
    const id = this.sit = this.bag[i], S = SITS[id]; this.busy = true; this.solved = false; this.treat = S.treat; this.build(id); this.lightUp(0.35);
    const lv = this.level, feel = !this.turn && (lv >= 3 || (i + lv) % 2 === 0);
    this.hint = () => { const m = this.bot(true); return m && 'tap' in m ? { from: m.tap } : null; };
    const keys = shuffle([...S.good, S.bad]); let bad = '';
    if (this.turn) bad = await this.drypSays(id, S); else if (feel) await this.feeling(S.feel, ...(i === 0 ? ['venner.velkommen' as const] : []), 'venner.hvordan');
    this.cards = keys.map((key, j) => this.deal(key, j));
    if (bad === '+') { const c = this.cards.find((o) => o.key === S.good[0])!; await this.wait(0.4); this.busy = false; void this.choose(c); }
    else if (bad) { await this.wait(0.4); this.busy = false; await this.choose(this.cards.find((c) => c.key === bad)!); if (!this.sel && !this.busy) void this.ask(`venner.${id}` as Line); }
    else { void this.ask(...(i === 0 && !feel ? ['venner.velkommen', `venner.${id}`] : [`venner.${id}`]) as Line[]); this.prompt = [`venner.${id}` as Line]; await this.wait(0.3); this.busy = false; }
    await new Promise<void>((r) => (this.onward = r));
    this.nr++; this.onward = null; this.hint = null; this.busy = true; this.select(null); void this.tween(this.more, { alpha: 0 }, 0.2);
    for (const c of this.cards) { c.node.enabled = false; void this.tween(c.node, { y: this.h + 150 }, 0.3, ease.in).then(() => { c.node.dead = true; }); }
    this.cards = []; this.lightUp(0.3, 0); await this.wait(0.3); this.clear();
  }
  /** Kortenes tre pladser: x for plads j, bredden og skalaen. */
  private slot(j: number) { const x0 = 218, W = (this.w - x0 - 18) / 3; return { x: x0 + (j + 0.5) * W, W, k: Math.min(1.06, (W - 14) / 270) }; }
  private deal(key: string, j: number) {
    const c: Card = { key, seen: false, node: null! as Node }, { x, k } = this.slot(j);
    c.node = this.add((g) => this.drawCard(g, c, j), { x, y: this.h + 152, z: 60, scale: k, hitW: 268, hitH: 188, tag: 'svar:' + key });
    c.node.onDown = () => sfx.tap(); c.node.onTap = () => this.tapCard(c); void this.tween(c.node, { y: this.h - 108 }, 0.45, ease.back, j * 0.08); return c;
  }
  /** Første tryk: kortet løfter sig og siger, hvad det er. Næste tryk (på kortet eller den grønne knap): det sker. */
  private tapCard(c: Card) {
    if (this.busy || this.t - this.selAt < 0.45) return;
    if (this.sel === c) { this.select(null); void this.choose(c); return; }
    this.select(c); void say(this.label(c.key));
  }
  private label(key: string) { return key === 'lanterne' ? word('lanterne') : (`venner.v.${LABEL[key] ?? key}` as Line); }
  private select(c: Card | null) {
    const old = this.sel; this.sel = c; if (c) this.selAt = this.t; this.go.enabled = !!c; this.go.alpha = c ? 1 : 0;
    if (old && old !== c && old.node.enabled) void this.tween(old.node, { y: this.h - 108 }, 0.2, ease.out);
    if (c) { c.node.poke(6); void this.tween(c.node, { y: this.h - 126 }, 0.25, ease.back); }
  }
  /** Kortene dykker ned, mens der spørges om noget andet, og kommer op igen. */
  private deck(up: boolean) { this.cards.forEach((c, j) => { c.node.enabled = up; void this.tween(c.node, { y: this.h + (up ? -108 : 152) }, 0.35, up ? ease.back : ease.in, j * 0.05); }); }

  /** Dryps tur: han foreslår noget (gerne noget fjollet), og barnet dømmer. Svarer med det dårlige kort, hvis barnet lod det gå igennem, '+' hvis Dryp havde ret. */
  private async drypSays(id: SitId, S: Sit) {
    void this.ask('tur.nu'); this.dryp.react('dance', 2); await quiet(this); await this.ask(`venner.${id}` as Line);
    const ok = Math.random() < 0.34, c = this.deal(ok ? S.good[0] : S.bad, 0); c.node.enabled = false; await this.wait(0.45); this.dryp.react('point', 2); c.node.poke(8); await this.after(say(this.label(c.key))); await this.wait(0.2);
    this.tur = new DrypTur(this, ok); const seen = await this.tur.judge((this.slot(1).x + this.slot(2).x) / 2, this.h - 108); this.tur = null;
    await this.tween(c.node, { y: this.h + 152 }, 0.25, ease.in); c.node.dead = true; return ok ? '+' : seen ? '' : c.key;
  }
  /** Først følelsen: fire ansigter. Et andet svar får navnet på den følelse, og så spørges der igen. */
  private async feeling(want: Mood[], ...lines: Line[]) {
    this.want = want; const ask = lines[lines.length - 1]; let miss = 0; void this.ask(...lines); this.prompt = [ask]; void this.tween(this.air, { ring: 1 }, 0.5, ease.out, 0.4);
    const x0 = 214, W = (this.w - x0 - 14) / 4, k = Math.min(1.12, W / 200);
    this.faces = shuffle(MOODS).map((m, j) => {
      const n = this.add((g) => drawFace(g, m, this.t + j), { x: x0 + (j + 0.5) * W, y: this.h - 104, z: 60, scale: 0, hitW: 170, hitH: 170, tag: 'foel:' + m }); void this.tween(n, { scale: k }, 0.45, ease.back, j * 0.07);
      n.onDown = () => sfx.tap();
      n.onTap = () => {
        if (this.busy) return; const name = `venner.${m}` as Line;
        if (!want.includes(m)) {
          // Først navnet på det valgte ansigt, så "kig lige igen" og færre ansigter, til sidst kun det rigtige
          void this.shake(n); this.wrong(name, ++miss === 2 ? 'try2' : ask); if (miss < 2) return;
          this.acts.find((a) => a.who === SITS[this.sit].who)!.node.poke(9); const out = this.faces.filter((f) => f.node === n || (miss > 2 && !want.includes(f.m))); this.faces = this.faces.filter((f) => !out.includes(f));
          for (const f of out) { f.node.enabled = false; void this.tween(f.node, { scale: 0 }, 0.3, ease.in, 0.3); } return;
        }
        this.busy = true; void say(name); this.right(n.x, n.y); n.poke(9);
        for (const f of this.faces) { f.node.enabled = false; void this.tween(f.node, f.node === n ? { scale: k * 1.25 } : { scale: 0 }, 0.3, ease.back); }
        void this.wait(0.75).then(() => this.tween(n, { scale: 0 }, 0.25, ease.in)).then(() => { all.forEach((f) => (f.node.dead = true)); this.faces = []; this.felt?.(); });
      };
      return { m, node: n };
    });
    const all = this.faces;
    await this.wait(0.35); this.busy = false;
    await new Promise<void>((r) => (this.felt = r)); this.felt = null; void this.tween(this.air, { ring: 0 }, 0.3);
  }
  private async shake(n: Node) { for (const r of [0.09, -0.08, 0.05, 0]) await this.tween(n, { rot: r }, 0.08, ease.inOut); }

  private async choose(c: Card) {
    if (this.busy) return; this.busy = true; const id = this.sit, S = SITS[id], good = S.good.includes(c.key), run = ++this.nr, on = `venner.${id}.${c.key}` as Line;
    c.node.poke(8); if (!this.fresh) { this.clear(); this.build(id); this.lightUp(0.2); }
    this.fresh = false; if (good) this.more.enabled = false;
    const said = this.after(say(on)); this.dryp.react(good ? 'point' : 'think', 1.6);
    if (!good && !this.solved) this.mistakes++;
    const nu = this.asked || this.turn || (good ? this.done !== this.nuAt : this.level < 3 || this.solved) ? null : good ? 'glad' : AFTER[id] ?? 'ked';
    await this.act(`${id}.${c.key}`);
    if (run !== this.nr) return;
    c.seen = true;
    if (good) {
      const n = this.acts.find((a) => a.who === S.who)!.node; const top = n.y - n.scale * (S.who === 'pindsvin' ? 130 : 178); this.right(n.x, top, '#ff8fba'); fx.hearts(n.x, top - 20, 7); this.solved = true; if (c.key === 'kram' || !this.making) this.making = { k: 'foto', who: S.who };
    }
    // En gang imellem: hvordan har vennen det nu?
    if (nu) { this.asked = true; await said; if (run !== this.nr) return; this.deck(false); await this.feeling([nu], 'venner.nu'); this.busy = true; this.deck(true); if (!good) void this.ask(`venner.${id}` as Line); }
    // Anden gang det samme ikke hjalp, falder det kort væk
    if (!good && !this.solved && this.mistakes > 1) { c.node.enabled = false; this.cards = this.cards.filter((o) => o !== c); void this.tween(c.node, { y: this.h + 170, rot: 0.3 }, 0.5, ease.in).then(() => { c.node.dead = true; }); }
    this.busy = false; if (this.solved) { this.more.enabled = true; void this.tween(this.more, { alpha: 1 }, 0.3); }
    // Efter et mindre godt valg går scenen tilbage, når linjen er sagt. Vælger barnet før, sker det med det samme.
    if (!good) { await said; if (!nu) await this.wait(0.35); if (run !== this.nr || this.busy) return; this.clear(); this.build(id); this.lightUp(0.3); this.fresh = true; }
  }
  bot(strict = false): BotMove | null {
    if (this.tur) return this.tur.bot();
    if (this.busy || this.finished || this.t - this.selAt < 0.45) return null; const at = (n: Node) => ({ x: n.x, y: n.y }), S = SITS[this.sit];
    if (this.faces.length) { const y = this.faces.find((f) => this.want.includes(f.m))!, n = this.faces.find((f) => !this.want.includes(f.m)); return { tap: at(y.node), wrong: strict || !n ? undefined : { tap: at(n.node) } }; }
    if (this.solved) return this.more.enabled ? { tap: at(this.more) } : null;
    const y = this.cards.filter((c) => S.good.includes(c.key))[this.done % 2], n = this.cards.find((c) => c.key === S.bad); return y ? { tap: at(strict && this.sel === y ? this.go : y.node), wrong: strict || !n ? undefined : { tap: at(n.node) } } : null;
  }

  // ---- Scenen ----
  private actor(who: Who, x: number, o: { y?: number; s?: number; face?: number; mood?: Mood; z?: number } = {}) {
    const a: Act = { who, node: null!, l: { t: 0, seed: this.acts.length * 1.3 + 0.4 }, mood: o.mood ?? null, face: o.face ?? 1, e: who === 'elin' ? new Elin() : null, ride: null, hat: 0 };
    a.node = this.add((g) => {
      const shaky = a.mood === 'bange' ? Math.sin(this.t * 38) * 1.6 : a.mood === 'vred' ? Math.sin(this.t * 30) * 1.1 : 0; g.translate(shaky, 0); g.scale(a.face, 1);
      if (a.loud) { g.scale(1.29, 1.29); drawElin(g, { t: this.t, open: 0.75 + Math.sin(this.t * 24) * 0.25, look: { x: 1, y: 0 } }); } else { g.save(); g.translate(0, -150); live(g, 've-' + a.who, 400, 440, (q) => { q.translate(0, 150); if (a.e) a.e.draw(q); else figure(q, a.who as DyrId, a.l, a.mood); }); g.restore(); } if (a.hat > 0) { g.save(); g.translate(0, -118 - (1 - a.hat) * 260); g.rotate(0.12 * (1 - a.hat)); bucket(g); g.restore(); }
    }, { x, y: o.y ?? this.gy, z: o.z ?? 24, scale: o.s ?? (who === 'elin' ? 0.92 : 1.45) });
    a.node.update = (dt) => {
      a.l.t = this.t; a.e?.step(dt); if (a.mood === 'ked') a.l.look = { x: 0, y: 0.9 };
      if (a.ride !== null) { const s = this.seat(a.ride); a.node.x = s.x; a.node.y = s.y + 10; a.node.rot = -this.angle; }
    };
    this.acts.push(a); return a;
  }
  private prop(draw: (g: G, n: Node) => void, init: Partial<Node>) { const n = this.add(draw, { z: 22, ...init }); this.props.push(n); return n; }
  private clear() { for (const n of [...this.acts.map((a) => a.node), ...this.props]) n.dead = true; this.acts = []; this.props = []; this.hug = null; this.blocks = []; this.ball = null; this.air = still(); }
  /** Bløder scenen ind (eller ud). */
  private lightUp(s: number, to = 1) { for (const n of [...this.acts.map((a) => a.node), ...this.props]) { if (to) n.alpha = 0; void this.tween(n, { alpha: to }, s); } }
  private feelGood(...a: Act[]) { for (const q of a) { q.mood = null; q.l.look = undefined; if (q.e) q.e.react('cheer', 99); else q.l.happy = true; q.node.poke(5); } }
  private calm(...a: Act[]) { for (const q of a) { q.mood = null; q.l.happy = false; q.l.look = undefined; if (q.e) q.e.react('idle', 99); } }
  private async walk(a: Act, x: number, s: number, e = ease.inOut) {
    a.face = x >= a.node.x ? 1 : -1; if (a.e) a.e.react('walk', 99); else a.l.walk = 1;
    await this.tween(a.node, { x }, s, e); if (a.e) a.e.react('idle', 99); a.l.walk = 0;
  }
  private async hop(a: Act, x: number, y: number, s: number, up = 90) {
    const n = a.node, y0 = n.y, p = { k: 0 }; void this.tween(n, { x, rot: 0 }, s, ease.lin); sfx.boing(); const old = n.update; n.update = (dt) => { old?.(dt); n.y = lerp(y0, y, p.k) - Math.sin(p.k * Math.PI) * up; };
    await this.tween(p, { k: 1 }, s, ease.lin); n.update = old; n.y = y; n.poke(5);
  }
  /** Et kram: a går hen til b, læner sig ind og lægger armen om. */
  private async embrace(a: Act, b: Act, s = 0.9) {
    const side = a.node.x < b.node.x ? 1 : -1, gap = a.e ? 126 : 116; await this.walk(a, b.node.x - side * gap, s); a.face = side; b.face = a.e || b.who === 'gris' || b.who === 'guli' ? b.face : -side; b.l.look = undefined;
    this.hug = [a, b]; void this.tween(a.node, { rot: side * 0.09 }, 0.3); void this.tween(b.node, { rot: -side * 0.09 }, 0.3); await this.tween(this.air, { arm: 1 }, 0.35, ease.back);
    b.mood = null; b.l.happy = true; if (!a.e) { a.mood = null; a.l.happy = true; } bell(660, 0.25); bell(880, 0.25, 0.12); fx.hearts(b.node.x, b.node.y - 210, 8); await this.wait(0.9);
  }
  private get angle() { const A = this.air; return Math.sin(this.t * 2.7) * A.swing + Math.sin(this.t * 9) * 0.05 * A.jerk; }
  private seat(ox = 0) { const a = this.angle, L = 268, px = this.cx, py = this.gy - 352; return { x: px + Math.sin(a) * L + Math.cos(a) * ox, y: py + Math.cos(a) * L - Math.sin(a) * ox }; }

  private build(id: SitId) {
    const x = this.cx, y = this.gy, A = this.air; this.fresh = true;
    if (id === 'moerk') {
      A.night = 1; this.actor('elin', x - 260); this.actor('guli', x + 60, { mood: 'bange' });
      this.prop((g) => this.drawOwl(g), { x: x + 300, y: y - 6, z: 20 });
      this.prop((g) => { if (A.lamp > 0) lantern(g, this.t, A.lamp); }, { x: x - 210, y: y - 88, z: 26, tag: 'lygte' });
    } else if (id === 'taarn') {
      this.actor('kanin', x - 230, { mood: 'bange' }); this.actor('killing', x + 235, { mood: 'ked' });
      const spots = [[-92, 31, 0.1], [-24, 30, 1.5], [44, 33, -0.24], [112, 30, 0.35], [2, 90, 0.5]]; this.blocks = spots.map(([a, b, r], i) => ({ x: x + a, y: y - b, r, c: [PAL.red, PAL.blue, PAL.yellow, PAL.green, PAL.purple][i] }));
      this.blocks.forEach((b, i) => this.prop((g) => { g.translate(b.x, b.y); g.rotate(b.r); block(g, b.c, i); }, { z: 21 + (i === 4 ? 0 : 1) }));
      this.prop((g) => { if (A.tower <= 0) return; g.scale(A.tower, A.tower); flag(g, this.t); }, { x, y: y - 5 * 62 + 2, z: 23 });
    } else if (id === 'gynge') {
      A.jerk = 1; this.prop((g) => swingFrame(g), { x, y, z: 18 });
      this.prop((g) => { const a = this.seat(-86), b = this.seat(86), m = this.seat(); line(g, '#c98f4f', 7, (q) => { q.moveTo(x - 86, y - 350); q.lineTo(a.x, a.y); q.moveTo(x + 86, y - 350); q.lineTo(b.x, b.y); }); g.translate(m.x, m.y); g.rotate(-this.angle); clay(g, box(-104, -6, 208, 22, 11), '#ff7a6b', -6, 16, 4); }, { z: 23 });
      this.actor('raev', x - 215, { mood: 'vred' }); this.actor('egern', x + 215, { mood: 'vred', face: -1 }); this.acts[0].l.look = { x: 0.9, y: 0 }; this.acts[1].l.look = { x: 0.9, y: 0 };
    } else if (id === 'alene') {
      this.actor('kanin', x - 330, { y: y - 34, s: 0.86, z: 18 }); this.actor('killing', x - 160, { y: y - 34, s: 0.86, z: 18 });
      const b = this.prop((g) => ball(g, this.t * 4), { x: x - 245, y: y - 80, z: 19, scale: 0.62 }); b.update = () => { if (this.ball) return; const k = (this.t * 0.7) % 2, p = k < 1 ? k : 2 - k; b.x = lerp(x - 290, x - 200, p); b.y = y - 60 - Math.sin(((this.t * 0.7) % 1) * Math.PI) * 90; };
      this.actor('elin', x - 20); this.actor('pindsvin', x + 280, { mood: 'ked', s: 1.6 }); this.acts[2].e!.lookAt(100, 10); this.acts[0].l.happy = this.acts[1].l.happy = true;
      this.prop((g) => { if (this.ball) { g.translate(this.ball.x, this.ball.y); ball(g, this.t * 6); } }, { z: 25 });
    } else if (id === 'is') {
      this.actor('elin', x - 175); this.actor('gris', x + 175, { mood: 'ked', s: 1.4 }); this.prop((g) => spilt(g), { x: x + 40, y: y + 16, z: 26 });
      this.prop((g) => this.drawPops(g), { z: 27 });
    } else if (id === 'fange') {
      this.actor('kanin', x + 330, { s: 1.2, z: 20, y: y - 14 }).l.happy = true; const e = this.actor('elin', x + 130), h = this.actor('hund', x - 290, { mood: 'ked' }); e.e!.react('walk', 99); h.l.walk = 0.45; this.acts[0].l.walk = 1;
      this.prop((g) => { for (let i = 0; i < 3; i++) { const k = (this.t * 1.6 + i * 0.33) % 1; line(g, `rgba(255,255,255,${0.7 * (1 - k)})`, 7, (q) => { q.moveTo(x + 60 - k * 90, y - 60 - i * 62); q.lineTo(x + 10 - k * 120, y - 60 - i * 62); }); } }, { z: 19, tag: 'fart' });
    } else {
      this.actor('elin', x - 250); this.actor('drage', x + 110, { mood: 'vred', s: 1.65 }); this.prop((g) => this.drawBreath(g), { x: x + 110, y: y - 130, z: 17 });
      this.prop((g) => { if (A.bubble <= 0) return; g.scale(A.bubble, A.bubble); speech(g, this.t); }, { x: x - 40, y: y - 345, z: 30 });
      this.prop((g) => { if (A.shout <= 0) return; shoutLines(g, this.t, A.shout); }, { x: x - 165, y: y - 200, z: 30 });
    }
  }

  // ---- Svarene, som de sker ----
  private async act(key: string) {
    const A = this.air, [a, b, c, d] = this.acts, x = this.cx, y = this.gy, dir = (n: Act, v: number) => (n.l.look = { x: v, y: 0 });
    switch (key) {
      case 'moerk.lanterne': {
        const l = this.props[1]; A.lx = l.x; A.ly = l.y; l.update = () => { l.x = a.node.x + 62; l.y = y - 92; A.lx = l.x; A.ly = l.y; }; sfx.strike(); void this.tween(A, { lamp: 1 }, 0.8, ease.out);
        await this.walk(a, x - 90, 0.9); void this.tween(A, { night: 0.55 }, 0.6); sfx.magic(); this.feelGood(b); await this.wait(0.5); sfx.hoot(); await this.wait(0.6); break;
      }
      case 'moerk.kram': void this.tween(A, { night: 0.62 }, 1.4); await this.embrace(a, b); break;
      case 'moerk.spand':
        a.e!.react('think', 3); sfx.whoosh(); await this.tween(b, { hat: 1 }, 0.4, ease.in); tone(320, { to: 180, dur: 0.3, vol: 0.4, type: 'triangle' }); tone(1100, { dur: 0.2, vol: 0.15 }); b.node.poke(10); void this.tween(A, { night: 1.16 }, 0.5);
        for (const o of [-34, 30, -20, 0]) { await this.tween(b.node, { x: x + 60 + o, rot: o * 0.004 }, 0.3, ease.inOut); } break;
      case 'taarn.byg':
        this.calm(a); void this.walk(a, x - 150, 0.6); void this.walk(b, x + 150, 0.6); await this.wait(0.45); this.calm(b); a.face = 1; b.face = -1;
        for (const [i, k] of [0, 1, 2, 3, 4].entries()) { const q = this.blocks[k]; (i % 2 ? b : a).node.poke(6); void this.tween(q, { x, y: y - 31 - i * 62, r: 0 }, 0.3, ease.inOut); await this.wait(0.3); sfx.snap(); sfx.count(i + 1); }
        await this.tween(A, { tower: 1 }, 0.35, ease.back); this.feelGood(a, b); fx.sparkle(x, y - 330, '#ffd75e', 16); await this.wait(0.5); break;
      case 'taarn.kram': this.calm(a); await this.embrace(a, b); break;
      case 'taarn.gaa':
        dir(a, -0.8); a.mood = null; void this.tween(A, { cold: 1 }, 1.2); await this.walk(a, -140, 1.5, ease.in); b.l.sit = true; await this.wait(0.7); break;
      case 'gynge.tur':
        A.jerk = 0; this.calm(a, b); void this.walk(b, x + 270, 0.4).then(() => { b.face = -1; }); await this.hop(a, x, this.seat().y + 10, 0.38); a.ride = 0; a.l.sit = true; a.l.happy = true;
        await this.tween(A, { swing: 0.42 }, 0.5, ease.out); sfx.whoosh(); await this.wait(0.8); await this.tween(A, { swing: 0 }, 0.35); a.ride = null; a.l.sit = false; void this.hop(a, x - 250, y, 0.36); await this.hop(b, x, this.seat().y + 10, 0.4); b.ride = 0; b.l.sit = true; this.feelGood(b); a.l.happy = true;
        await this.tween(A, { swing: 0.42 }, 0.5, ease.out); sfx.whoosh(); await this.wait(0.5); break;
      case 'gynge.sammen':
        A.jerk = 0; this.calm(a, b); void this.hop(a, x - 48, this.seat().y + 10, 0.42); await this.hop(b, x + 48, this.seat().y + 10, 0.42); for (const [q, o] of [[a, -48], [b, 48]] as const) { q.ride = o; q.l.sit = true; q.l.happy = true; q.face = 1; }
        fx.hearts(x, y - 320, 6); await this.tween(A, { swing: 0.4 }, 0.6, ease.out); sfx.whoosh(); await this.wait(0.7); sfx.giggle(); await this.wait(0.7); break;
      case 'gynge.skub':
        A.jerk = 0; await this.walk(a, x + 40, 0.4, ease.in); tone(180, { to: 90, dur: 0.18, vol: 0.5 }); fx.sparkle(x + 130, y - 120, '#fff0a8', 8, 220); b.mood = 'ked'; b.node.poke(8);
        await this.tween(b.node, { x: x + 250, rot: 1.2, y: y - 22 }, 0.35, ease.out); a.mood = 'bange'; void this.tween(a.node, { x: x - 60 }, 0.6); void this.tween(A, { cold: 0.7 }, 0.8); await this.wait(1.1); void this.tween(b.node, { rot: 0, y }, 0.4, ease.back); b.l.sit = true; await this.wait(0.6); break;
      case 'alene.leg': {
        void this.walk(c, x + 90, 0.8); await this.wait(0.75); this.calm(d); d.l.look = { x: -0.7, y: -0.3 }; this.ball = { x: x + 130, y: y - 60 }; const q = this.ball; sfx.pop(); this.feelGood(d); d.l.look = undefined;
        for (let i = 0; i < 3; i++) { const to = i % 2 ? x + 140 : x + 240, p = { k: 0 }, from = q.x; const n = this.tween(p, { k: 1 }, 0.42, ease.lin); const tick = this.props[1]; tick.update = () => { q.x = lerp(from, to, p.k); q.y = y - 60 - Math.sin(p.k * Math.PI) * 95; }; await n; tone(420, { to: 260, dur: 0.1, vol: 0.3 }); }
        c.e!.react('cheer', 9); break;
      }
      case 'alene.vink': c.e!.react('wave', 9); sfx.pop(); await this.wait(0.7); this.calm(d); d.l.look = { x: -0.8, y: -0.5 }; d.node.poke(6); await this.wait(0.3); d.l.happy = true; await this.wait(0.7); d.l.happy = false; await this.walk(d, x + 172, 0.9); this.feelGood(d); break;
      case 'alene.loeb': void this.tween(A, { cold: 1 }, 1.4); c.e!.react('walk', 9); await this.walk(c, -160, 1.4, ease.in); void this.tween(this.props[0], { alpha: 0 }, 0.4); void this.walk(a, -200, 0.9); await this.walk(b, -160, 1, ease.in); await this.wait(0.5); break;
      case 'is.del': await this.walk(a, x - 95, 0.5); a.e!.react('point', 9); await this.wait(0.35); sfx.tick(); tone(1500, { to: 700, dur: 0.06, vol: 0.4 }); hiss(3000, { dur: 0.05, vol: 0.3 }); await this.tween(A, { split: 1 }, 0.6, ease.back); this.calm(b); b.l.happy = true; a.e!.react('idle', 9); sfx.munch(); await this.wait(0.8); this.feelGood(b); break;
      case 'is.kram': void this.tween(A, { split: -1 }, 0.2); await this.embrace(a, b); break;
      case 'is.grin':
        a.e!.react('cheer', 2.4); sfx.giggle(); void this.tween(A, { cold: 0.8, shout: 1 }, 0.6); await this.wait(0.5); b.node.poke(-6); void this.tween(b.node, { x: x + 235 }, 0.8); await this.wait(0.5); sfx.giggle(); await this.wait(1.2); break;
      case 'fange.vent':
        this.noWind(); a.l.walk = 0; b.e!.react('wave', 9); b.face = -1; c.l.walk = 1; c.mood = null; await this.walk(c, x - 42, 1); c.l.happy = true; sfx.woof(); await this.wait(0.45); c.l.happy = false; b.face = 1; a.l.walk = 1; void this.walk(a, x + 390, 1); void this.walk(b, x + 215, 1); await this.walk(c, x + 45, 1); this.feelGood(b, c); break;
      case 'fange.haand':
        this.noWind(); await this.walk(b, x - 122, 0.8); b.face = 1; this.calm(c); c.l.look = { x: 0.7, y: -0.6 }; this.hug = [c, b]; await this.tween(A, { arm: 1 }, 0.25); sfx.woof(); fx.hearts(x - 205, y - 210, 6); a.l.walk = 1; b.e!.react('walk', 9); c.l.walk = 1;
        void this.tween(a.node, { x: x + 390 }, 1.1, ease.inOut); void this.tween(b.node, { x: x + 215 }, 1.1, ease.inOut); await this.tween(c.node, { x: x + 47 }, 1.1, ease.inOut); this.hug = null; this.feelGood(b, c); break;
      case 'fange.loeb': c.l.walk = 0; void this.walk(a, this.w + 200, 0.9, ease.in); await this.walk(b, this.w + 200, 1.1, ease.in); this.noWind(); c.l.sit = true; void this.tween(A, { cold: 1 }, 0.8); c.node.poke(6); await this.wait(1); break;
      case 'drage.pust': {
        // Rigtig åndedrætsøvelse: ind på ca. 2,4 s, ud på ca. 3 s, to gange
        a.e!.react('idle', 99); void this.tween(A, { circle: 1 }, 0.5);
        for (let i = 0; i < 2; i++) {
          hiss(380, { to: 1300, dur: 2.3, vol: 0.16, q: 0.8 }); b.l.look = { x: 0, y: -0.7 }; void this.tween(b.node, { scale: 1.65 * 1.14 }, 2.4, ease.inOut); void this.tween(a.node, { scale: 0.96 }, 2.4, ease.inOut); await this.tween(A, { breath: 1 }, 2.4, ease.inOut);
          await this.wait(0.25); hiss(1200, { to: 320, dur: 2.9, vol: 0.18, q: 0.7 }); b.l.open = 0.35; b.l.look = undefined; void this.tween(A, { calm: 0.5 + i * 0.5 }, 2.6); void this.tween(b.node, { scale: 1.65 }, 3, ease.inOut); void this.tween(a.node, { scale: 0.92 }, 3, ease.inOut); await this.tween(A, { breath: 0 }, 3, ease.inOut); b.l.open = 0; if (!i) { b.mood = null; await this.wait(0.2); }
        }
        void this.tween(A, { circle: 0 }, 0.5); this.feelGood(b, a); break;
      }
      case 'drage.tal': a.e!.react('think', 1.2); await this.tween(A, { bubble: 1 }, 0.45, ease.back); for (let i = 0; i < 4; i++) { b.l.open = 0.7; tone(rand(260, 200), { to: rand(300, 180), dur: 0.12, vol: 0.18, type: 'triangle' }); await this.wait(0.16); b.l.open = 0; await this.wait(0.12); void this.tween(A, { calm: (i + 1) / 4 }, 0.3); if (i === 1) b.mood = 'ked'; } await this.walk(a, x - 205, 0.4); this.calm(b); await this.wait(0.35); b.l.happy = true; break;
      case 'drage.raab':
        a.loud = true; void this.tween(a.node, { rot: 0.07 }, 0.2); void this.tween(A, { shout: 1 }, 0.25, ease.back); tone(420, { to: 520, type: 'sawtooth', dur: 0.5, vol: 0.12 }); await this.wait(0.7); this.smoke = -1; b.node.poke(5); hiss(300, { to: 900, dur: 0.8, vol: 0.5, q: 0.6 }); void this.tween(b.node, { scale: 1.85 }, 0.4, ease.back); void this.tween(A, { shout: 0 }, 0.4, ease.out, 0.5);
        await this.wait(0.7); a.loud = false; a.e!.react('think', 3); await this.tween(a.node, { x: x - 330, rot: 0 }, 0.4); await this.wait(0.7); this.smoke = 0; break;
    }
  }
  private noWind() { const p = this.props[0]; if (p) void this.tween(p, { alpha: 0 }, 0.2); }

  update(dt: number) {
    if (this.busy) this.idle = 0;
    // Når opgaven er løst, viser den grønne pil vejen. Bliver der helt stille, går vi selv videre.
    if (this.solved && this.onward && !this.faces.length) { this.hint = null; if (this.idle > 14 && !this.busy) this.onward(); }
    // Røg fra den vrede drage: mindre og mindre, efterhånden som den falder til ro
    const d = this.sit === 'drage' && this.acts[1]; if (!d || d.node.alpha < 0.9 || (d.l.happy)) return;
    this.smoke += dt * (this.smoke < 0 ? 0 : 1); const hot = this.smoke < 0, gap = hot ? 0 : 0.13 + this.air.calm * 0.5; if ((!hot && this.smoke < gap) || this.air.calm > 0.95) return; if (!hot) this.smoke = 0;
    const k = d.node.scale; for (const s of [-1, 1]) fx.emit({ x: d.node.x + s * 60 * k, y: d.node.y - 150 * k + rand(10, -10), vx: s * rand(90, 40), vy: rand(-60, -130), life: rand(1, 0.6), size: rand(hot ? 26 : 19, 9), color: hot ? pick(['#ffb45e', '#ff8a5c', '#c9c2d6']) : pick(['#d8d2e2', '#c2bbd0']), kind: 'smoke' });
  }

  // ---- Tegning ----
  private drawFrontStage(g: G) {
    const A = this.air, S = SITS[this.sit], w = this.acts.find((a) => a.who === S.who);
    if (A.arm > 0.02 && this.hug) { const [a, b] = this.hug, s = a.node.x < b.node.x ? 1 : -1; if (this.sit === 'fange') { const lx = b.node.x - 44, hx = a.node.x + 50, hy = this.gy - 92; line(g, FUR.hund!, 24, (q) => { q.moveTo(a.node.x + 40, this.gy - 98); q.lineTo(lerp(hx, (lx + hx) / 2, A.arm), hy + 8); }); clay(g, circle((lx + hx) / 2, hy + 6, 15), store.skin, hy - 9, hy + 21, 2); } else hugArm(g, a, b, s, A.arm); }
    if (A.ring > 0.02 && w) { const k = 0.5 + Math.sin(this.t * 4) * 0.5, n = w.node; g.save(); g.translate(n.x, n.y - n.scale * 175 - 56 + k * 9); g.globalAlpha *= A.ring; clay(g, path((p) => { p.moveTo(-24, -22); p.quadraticCurveTo(0, -32, 24, -22); p.quadraticCurveTo(16, 6, 0, 20); p.quadraticCurveTo(-16, 6, -24, -22); }), '#ffcb3a', -28, 20, 4); g.restore(); }
    if (this.sit === 'is' && A.shout > 0.02) { g.save(); g.translate(this.acts[0].node.x + 84, this.gy - 250); g.globalAlpha *= A.shout; for (let i = 0; i < 3; i++) line(g, '#ffcb3a', 7, (q) => { const a = -0.9 + i * 0.5, r = 14 + Math.sin(this.t * 14) * 5; q.moveTo(Math.cos(a) * r, Math.sin(a) * r); q.lineTo(Math.cos(a) * (r + 24), Math.sin(a) * (r + 24)); }); g.restore(); }
  }
  /** Nat, lygteskær og det kolde lys, når nogen bliver ked af det. Dækker ikke kortene og Dryp. */
  private drawSky(g: G) {
    const A = this.air, a = Math.max(...this.acts.map((q) => q.node.alpha), 0), H = this.h;
    if (A.night > 0.01) {
      // Multiplicér giver en rigtig nat: farverne bliver blå og dybe i stedet for tågede
      const n = clamp(A.night, 0, 1.25) * a, k = A.lamp, r = 360 + Math.sin(this.t * 7) * 6, gx = k > 0 ? A.lx : this.cx + 10, gy = k > 0 ? A.ly : this.gy - 110, deep = mix('#ffffff', '#3b3f96', clamp(n * 0.86, 0, 0.98));
      const gr = g.createRadialGradient(gx, gy, 20, gx, gy, k > 0 ? r + 320 * k : 520); gr.addColorStop(0, k > 0 ? mix(deep, '#fff6e0', k) : mix(deep, '#ffffff', 0.42 * clamp(2 - A.night))); if (k > 0) gr.addColorStop(0.45, mix(deep, '#ffe6b8', k * 0.75)); gr.addColorStop(1, deep);
      g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = gr; g.fillRect(0, 0, this.w, H); g.restore(); if (n > 0.7) { g.fillStyle = `rgba(22,20,66,${(n - 0.7) * 0.7 * (1 - k * 0.8)})`; g.fillRect(0, 0, this.w, H); }
      const rs = seeded(8); for (let i = 0; i < 34; i++) { const x = rs() * this.w, y = rs() * H * 0.36 + 20, s = 1.6 + rs() * 2.4; g.fillStyle = `rgba(255,248,214,${a * clamp(A.night) * (0.45 + Math.sin(this.t * 2 + i) * 0.3)})`; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); }
      if (k > 0) { const w = g.createRadialGradient(gx, gy, 0, gx, gy, r); w.addColorStop(0, `rgba(255,214,120,${0.34 * k * a})`); w.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = w; g.fillRect(gx - r, gy - r, r * 2, r * 2); }
      if (A.night > 1.02) return;
      // Øjnene i mørket: det var bare en ugle
      if (k < 0.6) { const b = 1 - blinkAt(this.t, 2.2); for (const s of [-1, 1]) { g.save(); g.translate(this.cx + 300 + s * 26, this.gy - 128); g.scale(1, b); fill(g, circle(0, 0, 15), `rgba(255,224,120,${a * (1 - k)})`); fill(g, circle(0, 0, 7), `rgba(40,30,80,${a})`); g.restore(); } }
    }
    if (A.cold > 0.01) { const gr = g.createRadialGradient(this.cx, this.gy - 120, 120, this.cx, this.gy - 120, this.w * 0.62); gr.addColorStop(0, 'rgba(70,84,150,0)'); gr.addColorStop(1, `rgba(70,84,150,${0.42 * A.cold})`); g.fillStyle = gr; g.fillRect(0, 0, this.w, H); }
  }
  private drawOwl(g: G) { const k = this.air.lamp, on = k > 0.5; clay(g, circle(-54, -34, 46), '#57b35f', -80, 12, 7); clay(g, circle(56, -30, 44), '#4fa95a', -74, 14, 7); if (k > 0.02) { g.save(); g.globalAlpha *= clamp(k * 1.6); g.translate(0, -14); g.scale(1.1, 1.1); dyr(g, 'sneugle', { t: this.t, happy: on, open: on ? 0.4 : 0 }); g.restore(); } clay(g, circle(-14, -16, 34), '#66c06a', -50, 18, 6); clay(g, circle(30, -12, 32), '#5db865', -44, 20, 6); }
  private drawPops(g: G) {
    const A = this.air, [a, b] = this.acts; if (!a || A.split < -0.95) return; const k = clamp(A.split), hx = a.node.x + (a.e!.pose === 'point' ? 104 : 56), hy = this.gy - (a.e!.pose === 'point' ? 150 : 104), al = A.split < 0 ? 1 + A.split : 1; g.globalAlpha *= al;
    if (k < 0.05) { g.translate(hx, hy); g.scale(1.1, 1.1); pops(g, 'begge'); return; }
    g.save(); g.translate(lerp(hx, a.node.x + 58, k), lerp(hy, this.gy - 112, k)); g.rotate(-0.1 * k); g.scale(1.1, 1.1); pops(g, 'v'); g.restore();
    g.save(); g.translate(lerp(hx + 8, b.node.x - 66, k), lerp(hy, this.gy - 116, k) - Math.sin(k * Math.PI) * 60); g.rotate(0.12 * k); g.scale(1.1, 1.1); pops(g, 'h'); g.restore();
  }
  /** Åndecirklen: vokser, når vi trækker vejret ind, og skrumper, når vi puster ud. */
  private drawBreath(g: G) {
    const A = this.air; if (A.circle <= 0) return; g.globalAlpha *= A.circle; const r = lerp(150, 275, A.breath);
    g.save(); g.setLineDash([4, 20]); line(g, 'rgba(255,255,255,.95)', 7, (q) => q.arc(0, 0, 282, 0, TAU)); g.restore();
    const gr = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(0.75, 'rgba(191,230,255,.8)'); gr.addColorStop(1, 'rgba(140,205,250,.75)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); line(g, '#ffffff', 9, (q) => q.arc(0, 0, r - 4, 0, TAU));
  }
  private drawCard(g: G, c: Card, j: number) {
    if (this.sel === c) line(g, '#ffffff', 10 + Math.sin(this.t * 5) * 2, (q) => q.roundRect(-137, -98, 274, 192, 38));
    const key = `${this.sit}.${c.key}`, good = SITS[this.sit].good.includes(c.key);
    sprite(g, 'vekort' + key + j, 310, 230, (q) => {
      q.save(); q.translate(0, 9); fill(q, box(-133, -94, 266, 184, 34), 'rgba(46,31,71,.22)'); q.restore(); clay(q, box(-133, -94, 266, 184, 34), ['#ffd466', '#8fd0ff', '#ffb0cd'][j], -94, 90, 8);
      const p = box(-121, -83, 242, 158, 25), night = this.sit === 'moerk'; q.save(); q.clip(p);
      const gr = q.createLinearGradient(0, -83, 0, 75); gr.addColorStop(0, night ? '#4b478f' : '#c5ecfb'); gr.addColorStop(1, night ? '#7d74bd' : '#fdf6e3'); q.fillStyle = gr; q.fillRect(-130, -90, 260, 180);
      if (night) { const r = seeded(4); for (let i = 0; i < 16; i++) fill(q, circle(-120 + r() * 240, -78 + r() * 80, 1.5 + r() * 1.5), 'rgba(255,248,214,.8)'); }
      fill(q, oval(0, 88, 210, 44), night ? '#5e8f86' : '#a9df8c'); cardArt(q, key); q.restore();
    });
    if (c.seen && good) { g.save(); g.translate(112, -78); sprite(g, 'vestj', 70, 70, (q) => { clay(q, circle(0, 0, 25), '#ffcb3a', -25, 25, 4); q.beginPath(); starPath(q, 16); q.fillStyle = '#fffaf0'; q.fill(); }); g.restore(); }
  }
}

// ---- Figurer med følelser ----
const FUR: Partial<Record<Who, string>> = { guli: '#ffd34a', killing: '#cfc7dc', kanin: '#f0d3b4', hund: '#f3c98f', raev: '#7a5058', egern: '#d9784a' };
/** Øjne (y, afstand, størrelse), mund-y, farven bag munden og evt. skala, så brynene og munden passer til figurerne i dyr.ts. */
const FACE: Partial<Record<Who, { eye: [number, number, number]; my: number; c: string; s?: number; w?: number }>> = {
  killing: { eye: [-105, 62, 15], my: -83, c: '#fffaf4', s: 0.9 }, kanin: { eye: [-108, 58, 11.5], my: -82, c: '#fff6ea' }, hund: { eye: [-108, 58, 11.5], my: -83, c: '#fff6e6' }, raev: { eye: [-108, 58, 11.5], my: -83, c: '#fff3e2' }, egern: { eye: [-108, 58, 11.5], my: -82, c: '#fff0da' },
  pindsvin: { eye: [-54, 46, 11], my: -30, c: '#ffe3c2' }, gris: { eye: [-136, 58, 9.5], my: -83, c: '#ffabba', w: 15 }, drage: { eye: [-117, 66, 12.5], my: -81, c: '#9adbb2', w: 19 }, guli: { eye: [-107, 56, 12], my: -84, c: '#fff0b8' },
};
/** En figur med ansigtsudtryk: bryn, mund, tårer og sved lægges oven på, og følger hovedets nik. */
function figure(g: G, who: DyrId, l: Life, mood: Mood | null) {
  const F = FACE[who], t = l.t + (l.seed ?? 0) * 0.8, w = l.walk ?? 0; g.save(); if (who === 'guli') guli(g, l, mood === 'bange'); else dyr(g, who, l); g.restore();
  if (!mood || mood === 'glad' || l.happy || !F) return;
  g.save(); if (w && who === 'hund') { g.translate(0, -Math.abs(Math.sin(t * 9)) * 6 * w); g.rotate(Math.sin(t * 9) * 0.07 * w); }
  if (F.s) g.scale(F.s, F.s); if (l.sit) g.translate(0, 5);
  if (who === 'gris') g.translate(0, Math.sin(l.t * 2.2 + (l.seed ?? 0)) * 1.8); else if (who === 'pindsvin') g.translate(0, Math.sin(t * 2.2) * 0.6);
  else { g.translate((l.look?.x ?? 0) * 2.5, -72 + Math.sin(t * 2.2) * 1.4 + (l.look?.y ?? 0) * 1.5); g.rotate(Math.sin(t * 1.3) * 0.03); g.translate(0, 72); }
  const [ey, gap, r] = F.eye, m = F.w ?? 10, br = '#5a3f55', bw = 4.8;
  for (const s of [-1, 1]) line(g, br, mood === 'vred' ? bw + 1.6 : bw, (q) => { const ix = s * (gap / 2 - r * 1.15), ox = s * (gap / 2 + r * 1.05); if (mood === 'vred') { q.moveTo(ix, ey - r * 0.95); q.quadraticCurveTo(s * gap / 2, ey - r * 1.55, ox, ey - r * 2.1); } else { q.moveTo(ix, ey - r * 2.35); q.quadraticCurveTo(s * gap / 2, ey - r * 2.1, ox, ey - r * 1.45); } });
  if (who !== 'guli') {
    fill(g, oval(0, F.my + 1, m + 5, 7.5), F.c);
    if (mood === 'bange') line(g, br, 3.6, (q) => { for (let i = 0; i <= 18; i++) q.lineTo(-m + (i * m) / 9, F.my + 1.5 + Math.sin(i * 0.87 + Math.sin(t * 9) * 0.5) * 2.4); }); else line(g, br, 3.6, (q) => { q.moveTo(-m, F.my + 5); q.quadraticCurveTo(0, F.my - 6, m, F.my + 5); });
  }
  if (mood === 'ked') for (const s of [-1, 1]) { const k = (t * 0.75 + (s > 0 ? 0.5 : 0)) % 1, x = s * (gap / 2 + r * 0.5 + k * 5), y = ey + r * 1.1 + k * k * 34, z = Math.min(1, k * 5) * 6.5; g.globalAlpha = Math.min(1, (1 - k) * 4); clay(g, path((p) => { p.moveTo(x, y - z * 1.5); p.quadraticCurveTo(x + z * 1.2, y, x, y + z); p.quadraticCurveTo(x - z * 1.2, y, x, y - z * 1.5); }), '#6bbcf5', y - z, y + z, 1.5); g.globalAlpha = 1; }
  if (mood === 'bange') for (const [x, o] of [[-1, 0], [1, 0.5]]) { const k = (t * 0.9 + o) % 1; fill(g, oval(x * (gap / 2 + r * 2.7), ey - r * 1.6 + k * 16, 4, 6.5), `rgba(107,188,245,${(1 - k) * 0.95})`); }
  if (mood === 'vred') cheeks(g, 0, ey + r * 1.9, gap + 32, 21, '#ff3b3b', 0.55);
  g.restore();
}
/** Armen om vennen, uden på begge. */
function hugArm(g: G, a: Act, b: Act, s: number, k: number) {
  const elin = a.e, c = elin ? store.dress : FUR[a.who] ?? '#ffffff', y = a.node.y, x0 = a.node.x + s * (elin ? 26 : 34), y0 = y - (elin ? 138 : 92), x1 = lerp(x0 + s * 40, b.node.x + s * 30, k), y1 = y - (b.who === 'pindsvin' ? 40 : 66), mx = lerp(x0, x1, 0.55);
  g.save(); if (elin) { line(g, store.skin, 19, (q) => { q.moveTo(x0, y0); q.quadraticCurveTo(mx, y1 + 22, x1, y1); }); line(g, dark(c, 0.06), 26, (q) => { q.moveTo(x0, y0); q.quadraticCurveTo(lerp(x0, mx, 0.4), lerp(y0, y1, 0.62), lerp(x0, mx, 0.62), lerp(y0, y1 + 10, 0.8)); }); clay(g, circle(x1, y1, 14), store.skin, y1 - 14, y1 + 14, 2); }
  else { line(g, dark(c, 0.12), 27, (q) => { q.moveTo(x0, y0); q.quadraticCurveTo(mx, y1 + 24, x1, y1 + 2); }); line(g, c, 23, (q) => { q.moveTo(x0, y0 - 1); q.quadraticCurveTo(mx, y1 + 22, x1, y1); }); }
  g.restore();
}
/** De fire følelser, store og tydelige. */
function drawFace(g: G, m: Mood, t: number) {
  const c = { glad: '#ffcf45', ked: '#79b2f2', vred: '#f4695f', bange: '#b49bf2' }[m]; shadow(g, 0, 78, 74, 0.25); if (m === 'bange') g.translate(Math.sin(t * 34) * 1.4, 0); else if (m === 'glad') g.translate(0, -Math.abs(Math.sin(t * 3)) * 5); else if (m === 'vred') g.translate(Math.sin(t * 28) * 0.9, 0);
  if (m === 'vred') for (const s of [-1, 1]) { const k = (t * 1.1 + (s > 0 ? 0.4 : 0)) % 1; g.fillStyle = `rgba(255,250,240,${0.9 * (1 - k)})`; for (const [a, b, r] of [[0, 0, 12], [12, -8, 10], [20, 4, 8]]) { g.beginPath(); g.arc(s * (70 + k * 18 + a), -40 - k * 16 + b, r * (0.6 + k * 0.7), 0, TAU); g.fill(); } }
  sprite(g, 'vefj' + m, 170, 170, (q) => { clay(q, circle(0, 0, 76), c, -76, 76, 11); gloss(q, -26, -56, 20, 8, -0.45, 0.4); });
  const b = 1 - blinkAt(t, 1.1), brow = dark(c, 0.62);
  if (m === 'glad') { cheeks(g, 0, 14, 104, 20, '#ff7a5c', 0.6); eyes(g, 0, -16, 58, 15, { happy: true }); mouth(g, 0, 12, 66, 1); }
  else if (m === 'ked') {
    eyes(g, 0, -4, 58, 14.5, { blink: 1 - b, look: { x: 0, y: 0.6 } }); for (const s of [-1, 1]) line(g, brow, 8, (q) => { q.moveTo(s * 14, -41); q.quadraticCurveTo(s * 30, -39, s * 47, -25); }); line(g, brow, 7.5, (q) => { q.moveTo(-24, 47); q.quadraticCurveTo(0, 22, 24, 47); });
    const k = (t * 0.6) % 1, y = 18 + k * 34, z = Math.min(1, k * 5) * 12; g.save(); g.globalAlpha *= Math.min(1, (1 - k) * 4); clay(g, path((p) => { p.moveTo(39, y - z * 1.6); p.quadraticCurveTo(39 + z * 1.25, y, 39, y + z); p.quadraticCurveTo(39 - z * 1.25, y, 39, y - z * 1.6); }), '#e4f5ff', y - z, y + z, 2); g.restore(); fill(g, oval(-37, 16, 7, 10), 'rgba(228,245,255,.9)');
  } else if (m === 'vred') {
    eyes(g, 0, -5, 58, 13.5, { blink: 1 - b }); for (const s of [-1, 1]) line(g, brow, 12, (q) => { q.moveTo(s * 10, -19); q.lineTo(s * 49, -41); }); cheeks(g, 0, 17, 108, 20, '#c21d1d', 0.4);
    const p = box(-29, 24, 58, 24, 11); fill(g, p, '#fffaf0'); line(g, brow, 5, (q) => { q.roundRect(-29, 24, 58, 24, 11); q.moveTo(-27, 36); q.lineTo(27, 36); for (const x of [-10, 10]) { q.moveTo(x, 26); q.lineTo(x, 46); } });
  } else {
    for (const s of [-1, 1]) { clay(g, oval(s * 28, -12, 20, 24 * b + 1), '#fffaf0', -36, 12, 2); if (b > 0.3) { fill(g, circle(s * 28, -10, 7), INK); fill(g, circle(s * 28 - 2, -13, 2.6), '#fff'); } line(g, brow, 7, (q) => { q.moveTo(s * 15, -53); q.quadraticCurveTo(s * 30, -53, s * 46, -40); }); }
    line(g, brow, 7, (q) => { for (let i = 0; i <= 6; i++) q.lineTo(-24 + i * 8, 36 + (i % 2 ? -6 : 6) + Math.sin(t * 24 + i) * 0.8); }); for (const s of [-1, 1]) clay(g, oval(s * 52, 34, 15, 19, s * 0.5), light(c, 0.3), 15, 53, 3);
    const k = (t * 0.8) % 1; fill(g, oval(62, -38 + k * 22, 6, 10), `rgba(228,245,255,${1 - k})`);
  }
}

// ---- Rekvisitter ----
function ground(g: G, w: number, h: number, y: number) {
  const p = path((q) => { q.moveTo(0, y - 40); q.bezierCurveTo(w * 0.3, y - 74, w * 0.7, y - 74, w, y - 34); q.lineTo(w, h); q.lineTo(0, h); q.closePath(); }), gr = g.createLinearGradient(0, y - 70, 0, h); gr.addColorStop(0, '#b4e695'); gr.addColorStop(0.35, '#93d67d'); gr.addColorStop(1, '#6fbd6b');
  g.fillStyle = gr; g.fill(p); fill(g, oval(w * 0.54, y + 12, w * 0.42, 34), 'rgba(255,250,220,.28)');
  const r = seeded(21); for (let i = 0; i < 26; i++) { const x = r() * w, yy = y - 26 + r() * 74; line(g, 'rgba(70,150,72,.4)', 3.5, (q) => { q.moveTo(x - 6, yy - 9); q.quadraticCurveTo(x - 2, yy - 3, x, yy); q.quadraticCurveTo(x + 1, yy - 7, x + 6, yy - 12); }); }
  for (const [x, k, c] of [[0.06, 0, PAL.pink], [0.17, 2, PAL.yellow], [0.93, 0, PAL.purple], [0.88, 1, PAL.red], [0.97, 2, PAL.pink]] as const) { g.save(); g.translate(w * x, y + 26); flower(g, k, c, 0.9); g.restore(); }
  for (const [x, s] of [[0.115, 1], [0.145, 0.65]]) { g.save(); g.translate(w * x, y + 8); g.scale(s, s); shadow(g, 0, 2, 30); clay(g, box(-9, -30, 18, 32, 8), '#fff3dc', -30, 2, 2); clay(g, path((q) => { q.moveTo(-32, -26); q.bezierCurveTo(-30, -66, 30, -66, 32, -26); q.quadraticCurveTo(0, -16, -32, -26); }), '#f2645c', -60, -20, 4); for (const [a, b, c] of [[-14, -40, 5], [6, -48, 6], [17, -34, 4]]) fill(g, oval(a, b, c, c * 0.8), '#fffaf0'); g.restore(); }
}
function lantern(g: G, t: number, k: number) {
  g.scale(1.15, 1.15); g.rotate(Math.sin(t * 3) * 0.05); line(g, '#8a6a3a', 6, (q) => q.arc(0, -40, 17, Math.PI, 0));
  clay(g, box(-22, -42, 44, 12, 6), '#e0a63a', -42, -30, 2); clay(g, box(-19, -31, 38, 50, 8), k > 0.2 ? '#fff0b0' : '#cfe0ee', -31, 19, 3); g.save(); g.translate(0, 8); if (k > 0) flame(g, t, 0.75 * k); g.restore(); for (const x of [-18, 0, 18]) line(g, '#c98f2c', 4, (q) => { q.moveTo(x, -30); q.lineTo(x, 18); }); clay(g, box(-25, 17, 50, 13, 6), '#e0a63a', 17, 30, 2);
}
function bucket(g: G) { clay(g, path((p) => { p.moveTo(-48, -72); p.lineTo(48, -72); p.lineTo(66, 34); p.quadraticCurveTo(0, 52, -66, 34); p.closePath(); }), '#5aa9f0', -72, 44, 8); clay(g, box(-54, -84, 108, 18, 9), '#4a93dc', -84, -66, 3); line(g, '#cfd8e6', 6, (q) => { q.moveTo(-62, 20); q.bezierCurveTo(-60, 74, 60, 74, 62, 20); }); gloss(g, -30, -34, 8, 22, 0.1, 0.4); }
function block(g: G, c: string, i: number) { sprite(g, 'veklods' + i, 90, 90, (q) => { clay(q, box(-31, -31, 62, 62, 13), c, -31, 31, 6); q.fillStyle = 'rgba(255,250,240,.85)'; q.save(); q.beginPath(); if (i % 3 === 0) starPath(q, 17); else if (i % 3 === 1) heartPath(q, 15); else q.arc(0, 0, 14, 0, TAU); q.fill(); q.restore(); }); }
function flag(g: G, t: number) { line(g, '#c98f4f', 6, (q) => { q.moveTo(0, 0); q.lineTo(0, -56); }); clay(g, path((p) => { p.moveTo(2, -58); p.quadraticCurveTo(26, -64 + Math.sin(t * 7) * 5, 52, -46 + Math.sin(t * 7 + 1) * 5); p.quadraticCurveTo(26, -34 + Math.sin(t * 7) * 4, 2, -28); p.closePath(); }), PAL.pink, -62, -28, 3); }
function swingFrame(g: G) { shadow(g, 0, 2, 270, 0.25); for (const s of [-1, 1]) { for (const o of [-46, 46]) { line(g, '#b97a45', 19, (q) => { q.moveTo(s * 178, -352); q.lineTo(s * (178 + 18) + o, 0); }); line(g, '#d99a5f', 11, (q) => { q.moveTo(s * 178 - 2, -352); q.lineTo(s * (178 + 18) + o - 2, -2); }); } } clay(g, box(-206, -372, 412, 28, 14), '#d99a5f', -372, -344, 5); for (const s of [-1, 1]) clay(g, circle(s * 86, -350, 10), '#ffcb3a', -360, -340, 2); }
function ball(g: G, a: number) { shadow(g, 0, 40, 30, 0.14); g.rotate(a); sprite(g, 'vebold', 100, 100, (q) => { const p = circle(0, 0, 38); clay(q, p, '#fffaf0', -38, 38, 6); q.save(); q.clip(p); for (const [i, c] of [PAL.red, PAL.blue, PAL.yellow].entries()) { q.save(); q.rotate((i * TAU) / 3); fill(q, path((o) => { o.moveTo(0, 0); o.quadraticCurveTo(20, -20, 12, -46); o.lineTo(46, -30); o.quadraticCurveTo(34, 4, 0, 0); }), c); q.restore(); } q.restore(); fill(q, circle(0, 0, 8), '#fffaf0'); gloss(q, -13, -20, 9, 5); }); }
/** Is på jorden: vaflen på hovedet i en smeltet klat. */
function spilt(g: G) { shadow(g, 0, 2, 80, 0.2); clay(g, path((p) => { p.moveTo(-74, 0); p.bezierCurveTo(-80, -22, -36, -20, -30, -28); p.bezierCurveTo(-10, -44, 30, -36, 38, -24); p.bezierCurveTo(70, -26, 84, 0, 62, 6); p.bezierCurveTo(30, 18, -50, 18, -74, 0); }), '#ffa9c6', -40, 14, 5); g.save(); g.translate(4, -28); g.rotate(0.24); const c = path((p) => { p.moveTo(-30, 6); p.lineTo(-3, -78); p.quadraticCurveTo(0, -84, 3, -78); p.lineTo(30, 6); p.quadraticCurveTo(0, 16, -30, 6); }); clay(g, c, '#eeb266', -80, 12, 5); g.save(); g.clip(c); for (let i = -3; i < 5; i++) line(g, 'rgba(160,96,36,.4)', 3, (q) => { q.moveTo(i * 16 - 30, 12); q.lineTo(i * 16 + 20, -84); q.moveTo(i * 16 + 20, 12); q.lineTo(i * 16 - 30, -84); }); g.restore(); g.restore(); }
/** Ispind med to pinde, som kan knækkes midt over. */
function pops(g: G, k: 'begge' | 'v' | 'h') {
  for (const s of k === 'begge' ? [-1, 1] : [k === 'v' ? -1 : 1]) { const o = k === 'begge' ? 0 : -s * 15; g.save(); g.translate(o, 0); clay(g, box(s * 15 - 6, 20, 12, 38, 6), '#eec48e', 20, 58, 2); clay(g, path((p) => p.roundRect(s > 0 ? 0 : -30, -52, 30, 82, s > 0 ? [4, 26, 12, 4] : [26, 4, 4, 12])), '#ff7f9f', -52, 30, 4); fill(g, path((p) => p.roundRect(s > 0 ? 0 : -30, -52, 30, 32, s > 0 ? [4, 26, 0, 0] : [26, 4, 0, 0])), '#ffd45e'); gloss(g, s * 15 - 5, -30, 4, 12, 0.1, 0.5); g.restore(); }
  if (k === 'begge') line(g, 'rgba(120,40,70,.25)', 3, (q) => { q.moveTo(0, -46); q.lineTo(0, 28); });
}
const bubblePath = () => path((p) => { p.ellipse(0, 0, 104, 74, 0, 0, TAU); p.moveTo(58, 50); p.quadraticCurveTo(76, 86, 108, 92); p.quadraticCurveTo(100, 62, 92, 30); });
/** Dragen fortæller: hjulet er faldet af dens bil. */
function speech(g: G, t: number) { g.save(); g.translate(0, 6); fill(g, bubblePath(), 'rgba(46,31,71,.18)'); g.restore(); fill(g, bubblePath(), '#ffffff'); g.save(); g.rotate(Math.sin(t * 2) * 0.03); brokenCar(g); g.restore(); }
function brokenCar(g: G) {
  const wheel = (x: number, y: number) => { clay(g, circle(x, y, 15), '#5a4a63', y - 15, y + 15, 2); fill(g, circle(x, y, 6.5), '#ffcb3a'); };
  g.save(); g.rotate(0.14); clay(g, path((p) => { p.moveTo(-34, -6); p.quadraticCurveTo(-28, -38, -4, -38); p.lineTo(8, -38); p.quadraticCurveTo(28, -36, 36, -6); p.closePath(); }), '#8fd0ff', -38, -6, 3); clay(g, box(-58, -12, 116, 32, 13), '#f2504b', -12, 20, 5); fill(g, circle(50, 2, 5), '#ffe08a'); wheel(-32, 20); fill(g, circle(30, 20, 11), '#c93f3b'); g.restore();
  wheel(64, 38); for (const [x, y] of [[44, 48], [80, 14]]) line(g, '#ffcb3a', 5, (q) => { q.moveTo(x, y); q.lineTo(x + (x > 60 ? 9 : -9), y + (x > 60 ? -7 : 4)); });
}
function shoutLines(g: G, t: number, k: number) { g.scale(k, k); for (let i = 0; i < 3; i++) { const a = -0.42 + i * 0.42, r = 46 + Math.sin(t * 22 + i) * 7; g.save(); g.rotate(a); line(g, '#ff5f55', 10, (q) => { q.moveTo(r, 0); q.lineTo(r + 22, -11); q.lineTo(r + 38, 9); q.lineTo(r + 64, -4); }); g.restore(); } }

// ---- Billedkortene: små øjebliksbilleder af det, der vil ske ----
const LIFE = (o: Partial<Life> = {}): Life => ({ t: 1.05, ...o });
function mini(g: G, who: DyrId, x: number, y: number, s: number, o: Partial<Life> = {}, mood: Mood | null = null, face = 1, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * face, s); figure(g, who, LIFE(o), mood); g.restore(); }
function me(g: G, p: Pose | 'aaben' | 'loeb', x: number, y: number, s: number, face = 1, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * face, s); if (p === 'aaben') { g.scale(1.29, 1.29); drawElin(g, LIFE({ open: 1, look: { x: 0.8, y: 0 } })); } else { const e = new Elin(); e.t = 1; e.react(p === 'loeb' ? 'walk' : p, 99); for (let i = 0; i < 44; i++) e.step(1 / 60); e.draw(g); } g.restore();
}
const zoom = (g: G, x: number, y: number, d: number) => { for (const o of [0, 26, 52]) line(g, 'rgba(255,255,255,.95)', 7, (q) => { q.moveTo(x, y - o); q.lineTo(x + d * (34 + (o === 26 ? 18 : 0)), y - o); }); };
function miniSwing(g: G) { g.save(); g.translate(0, 64); g.scale(0.41, 0.41); swingFrame(g); g.restore(); }
function armAcross(g: G, x0: number, y0: number, x1: number, y1: number, c: string, hand: string, w: number) { line(g, c, w, (q) => { q.moveTo(x0, y0); q.quadraticCurveTo((x0 + x1) / 2, y1 + w, x1, y1); }); clay(g, circle(x1, y1, w * 0.62), hand, y1 - w * 0.6, y1 + w * 0.6, 1); }
function hugCard(g: G, who: DyrId) { me(g, 'idle', -40, 68, 0.46, 1, 0.08); mini(g, who, 24, 68, 0.72, {}, null, 1, -0.08); armAcross(g, -28, 8, 36, 28, store.dress, store.skin, 13); }
/** Kortene viser kun handlingen. Ansigterne er rolige, og der er hverken hjerter eller tårer, så svaret ikke kan aflæses. */
function cardArt(g: G, key: string) {
  const [a, b] = key.split('.');
  if (b === 'kram') { if (a === 'taarn') { mini(g, 'kanin', -34, 68, 0.72, {}, null, 1, 0.08); mini(g, 'killing', 34, 68, 0.74, {}, null, -1, -0.08); armAcross(g, -16, 16, 46, 30, FUR.kanin!, FUR.kanin!, 14); } else hugCard(g, a === 'is' ? 'gris' : 'guli'); return; }
  switch (key) {
    case 'moerk.lanterne': { const gl = g.createRadialGradient(-52, 6, 6, -52, 6, 130); gl.addColorStop(0, 'rgba(255,226,130,.95)'); gl.addColorStop(1, 'rgba(255,214,120,0)'); g.fillStyle = gl; g.fillRect(-190, -130, 330, 270); g.save(); g.translate(-52, 26); g.scale(1.5, 1.5); lantern(g, 1, 1); g.restore(); mini(g, 'guli', 58, 68, 0.76); break; }
    case 'moerk.spand': mini(g, 'guli', 0, 76, 0.74); g.save(); g.translate(0, -26); g.rotate(-0.1); g.scale(0.72, 0.72); bucket(g); g.restore(); for (const s of [-1, 1]) for (const o of [0, 20]) line(g, 'rgba(255,255,255,.9)', 6, (p) => { p.moveTo(s * (66 + o), -52 + o); p.lineTo(s * (66 + o), -26 + o * 0.6); }); break;
    case 'taarn.byg': mini(g, 'kanin', -78, 68, 0.6); mini(g, 'killing', 78, 68, 0.62, {}, null, -1); for (let i = 0; i < 4; i++) { g.save(); g.translate(0, 46 - i * 33); g.scale(0.53, 0.53); if (i === 3) { g.translate(0, -12); g.rotate(0.12); } block(g, [PAL.red, PAL.blue, PAL.yellow, PAL.green][i], i); g.restore(); } break;
    case 'taarn.gaa': mini(g, 'kanin', -92, 64, 0.66, { t: 0.45, walk: 1, look: { x: 0.9, y: 0 } }, null, -1, -0.14); zoom(g, -36, 48, 1); mini(g, 'killing', 78, 68, 0.64); for (const [i, x] of [18, 42].entries()) { g.save(); g.translate(x, 60 - i * 3); g.rotate(i ? 0.5 : -0.2); g.scale(0.34, 0.34); block(g, PAL.blue, i + 1); g.restore(); } break;
    case 'gynge.tur': case 'gynge.sammen': {
      miniSwing(g); g.save(); g.translate(0, -80); g.rotate(-0.18); line(g, '#c98f4f', 4, (q) => { for (const s of [-36, 36]) { q.moveTo(s, 0); q.lineTo(s, 108); } }); clay(g, box(-44, 106, 88, 10, 5), '#ff7a6b', 106, 116, 2);
      if (b === 'tur') mini(g, 'raev', 0, 110, 0.56, { sit: true }); else { mini(g, 'raev', -24, 110, 0.5, { sit: true }); mini(g, 'egern', 25, 110, 0.5, { sit: true }); } g.restore();
      if (b === 'tur') { mini(g, 'egern', 92, 70, 0.48, {}, null, -1); for (const s of [0, 1]) { g.save(); g.translate(-88, 2); g.rotate(s * Math.PI); line(g, '#4fbf63', 9, (q) => q.arc(0, 0, 21, -2.7, -0.5)); fill(g, poly(8, -10, 32, -14, 24, 8), '#4fbf63'); g.restore(); } } break;
    }
    case 'gynge.skub': mini(g, 'raev', -52, 68, 0.68, { look: { x: 0.8, y: 0 } }); armAcross(g, -36, 26, 14, 20, FUR.raev!, FUR.raev!, 14); mini(g, 'egern', 62, 60, 0.64, {}, null, 1, 0.5); for (const [y, l] of [[-34, 22], [-12, 30], [10, 22]]) line(g, 'rgba(255,255,255,.95)', 7, (p) => { p.moveTo(22, y); p.lineTo(22 + l, y); }); break;
    case 'alene.leg': me(g, 'point', -78, 76, 0.42); mini(g, 'pindsvin', 74, 68, 0.8); g.save(); g.translate(8, 6); g.scale(0.66, 0.66); ball(g, 0.4); g.restore(); break;
    case 'alene.vink': me(g, 'wave', -42, 104, 0.64); for (const r of [20, 32]) line(g, '#ffcb3a', 6, (q) => q.arc(8, -22, r, -0.9, 0.5)); mini(g, 'pindsvin', 84, 68, 0.62); break;
    case 'alene.loeb': me(g, 'loeb', -70, 70, 0.46, -1); zoom(g, -24, 50, 1); mini(g, 'pindsvin', 80, 68, 0.7); break;
    case 'is.del': me(g, 'idle', -86, 74, 0.44); mini(g, 'gris', 88, 68, 0.6); for (const s of [-1, 1]) { g.save(); g.translate(s * 24, 4); g.rotate(s * 0.2); g.scale(1.05, 1.05); pops(g, s < 0 ? 'v' : 'h'); g.restore(); } for (const x of [-10, 0, 10]) line(g, '#ffcb3a', 5, (q) => { q.moveTo(x, -50); q.lineTo(x * 1.9, -66); }); break;
    case 'is.grin': me(g, 'cheer', -62, 84, 0.5); for (const k of [0, 1, 2]) line(g, '#ffcb3a', 6, (q) => { const v = -0.8 + k * 0.5; q.moveTo(-8 + Math.cos(v) * 6, -30 + Math.sin(v) * 6); q.lineTo(-8 + Math.cos(v) * 24, -30 + Math.sin(v) * 24); }); mini(g, 'gris', 72, 70, 0.68); break;
    case 'fange.vent': me(g, 'wave', 76, 76, 0.52, -1); mini(g, 'hund', -72, 66, 0.52, { t: 0.45, walk: 1, open: 0.6 }); zoom(g, -108, 50, -1); for (let i = 0; i < 4; i++) fill(g, circle(-22 + i * 17, 56 - Math.sin((i + 0.5) * 0.8) * 5, 5), '#fffaf0'); break;
    case 'fange.haand': me(g, 'loeb', 44, 72, 0.48); mini(g, 'hund', -44, 68, 0.72); line(g, FUR.hund!, 13, (q) => { q.moveTo(-26, 26); q.lineTo(6, 34); }); clay(g, circle(12, 34, 9), store.skin, 25, 43, 1); zoom(g, -88, 40, -1); break;
    case 'fange.loeb': me(g, 'loeb', 72, 70, 0.48); zoom(g, 26, 50, -1); mini(g, 'hund', -76, 70, 0.64); break;
    case 'drage.pust': for (const [r, o] of [[84, 0.35], [66, 0.5], [48, 0.7]]) fill(g, circle(-26, 2, r), `rgba(150,214,255,${o})`); mini(g, 'drage', -26, 68, 0.7, { t: 0.08, asleep: false }); for (const [y, l] of [[-22, 44], [0, 62], [22, 40]]) line(g, '#6bbcf5', 8, (q) => { q.moveTo(40, y); q.lineTo(40 + l - 14, y); q.arc(40 + l - 14, y - 9, 9, Math.PI / 2, -Math.PI * 0.7, true); }); break;
    case 'drage.tal': mini(g, 'drage', 62, 70, 0.68, { open: 0.5 }); me(g, 'idle', -84, 76, 0.44); g.save(); g.translate(-14, -34); g.scale(0.5, 0.5); fill(g, bubblePath(), '#ffffff'); brokenCar(g); g.restore(); break;
    case 'drage.raab': me(g, 'aaben', -74, 82, 0.48); g.save(); g.translate(-48, -4); g.scale(0.72, 0.72); shoutLines(g, 0.3, 1); g.restore(); mini(g, 'drage', 70, 70, 0.68); break;
  }
}
motif.hug = (g, who) => { me(g, 'idle', -42, 68, 0.5, 1, 0.08); mini(g, who as DyrId, 30, 68, who === 'pindsvin' ? 0.82 : 0.68, { happy: true }, null, 1, -0.08); armAcross(g, -28, 8, 34, who === 'pindsvin' ? 60 : 33, store.dress, store.skin, 13); };
