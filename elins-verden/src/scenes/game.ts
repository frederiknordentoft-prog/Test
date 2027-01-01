import { Scene, type G, type Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, clay, path, circle, sprite, live } from '../art/kit';
import { Dryp } from '../art/dryp';
import { hand } from '../art/things';
import { icon } from '../art/icons';
import { button, sprite2, type Icon } from '../art/places';
import { gameBack } from '../art/backs';
import { FIGS, type FigId } from '../art/figures';
import { fortaeppe } from '../art/sal';
import { say, sfx, speaking, type Line } from '../engine/audio';
import { clamp, ease, lerp, pick } from '../engine/util';
import { addSticker, learn, levelOf, save, store, type Env, type GameId, type LegId, type Making } from '../store';
import type { WordId } from '../words';
import { go, size } from '../app';
import { nav } from '../nav';
import { Gave, VAERT, type Show } from './gave';

/** Gik hun hjem midt i et spil, fortsætter det, hvor hun slap, hvis hun er tilbage inden for tre minutter. */
let slap: { leg: LegId; done: number; making: Making | null; at: number } | null = null;

export { silhouette } from '../art/skygge';

export interface Pt { x: number; y: number }
/** tap = tryk, drag = træk fra/til, path = følg med fingeren. wrong = et tryk/træk, der er forkert (valgfrit). */
export type BotMove = { tap: Pt; wrong?: { tap: Pt } | { drag: [Pt, Pt] } } | { drag: [Pt, Pt]; wrong?: { tap: Pt } | { drag: [Pt, Pt] } } | { path: Pt[] };
/** Hvilket miljø spillets gaver helst kommer fra. */
export const GIFT_ENV: Record<GameId, Env> = { rim: 'is', perler: 'is', lyd: 'slot', killing: 'gaard', tal: 'gaard', skriv: 'skov', vej: 'skov', helt: 'by', venner: 'slot', pusle: 'by' };
/** Vejen til en figur: spil, der giver figurer fra dens miljø. */
export const gamesFor = (f: FigId) => (Object.keys(GIFT_ENV) as GameId[]).filter((g) => GIFT_ENV[g] === FIGS[f].env);

/** Fælles ramme for alle opgavespil: opgaver, hjælp, feedback, klistermærker og gaver. */
export abstract class Game extends Scene {
  /** Stedet. */
  abstract id: GameId;
  /** Hvilket af stedets spil. Niveau og besøg tælles for hvert. Sættes af main.ts. */
  leg!: LegId;
  maxLevel = 5;
  rounds = 5;
  /** Fejlfri opgaver i træk før næste niveau. */
  need = 2;
  /** Dryp er værten i alle spil og siger alle linjer uden egen stemme. Tryk på ham gentager opgaven. */
  dryp = new Dryp();
  host!: Node;
  mistakes = 0;
  done = 0;
  finished = false;
  /** Dryps tur (games/dryptur.ts): spillet sætter canTurn, og i tredje runde fra andet besøg er turn sand. Så svarer Dryp, og barnet dømmer. */
  canTurn = false; turn = false;
  /** Ordet, der bliver til et klistermærke, når runden er løst. Sættes i round(). */
  treat: WordId | null = null;
  /** Det, barnet har lavet i løbet af spillet. Spillet sætter den, og bagefter flytter den ind i Legelandet. */
  making: Making | null = null;
  protected prompt: Line[] = [];
  /** Hjælpens trin: 1 = opgaven er gentaget, 2 og op = hånden har vist vej. */
  protected hints = 0; private asking = 0;
  private ghost = -1;
  /** Hvad den hjælpende hånd viser: træk fra → til, eller tryk på fra. */
  protected hint: (() => { from: Pt; to?: Pt } | null) | null = null;
  get level() { return clamp(levelOf(this.leg), 1, this.maxLevel); }

  enter() {
    this.name = this.id; this.tapTwice = true;
    this.host = this.add((g) => { g.translate(0, -150); live(g, 'vaert', 360, 400, (q) => { q.translate(0, 150); this.dryp.draw(q); }, this.finished ? 1 : 0.8); }, { x: 104, y: this.h - 26, z: 50, scale: 0.78, hitW: 180, hitH: 300, hitY: -140, tag: 'host' });
    this.host.onDown = () => { this.dryp.react('wave', 1.2); this.repeat(); };
    this.button('home', PAL.purple, 72, 72, () => this.exit());
    store.plays[this.leg] = (store.plays[this.leg] ?? 0) + 1; save();
    this.setup();
    void this.run();
  }
  setup() {}
  /** Én opgave. Resolver, når den er løst. */
  abstract round(i: number): Promise<void>;
  /** Til robot-testen: næste rigtige handling i verdenskoordinater, eller null, mens spillet selv arbejder. */
  abstract bot(): BotMove | null;
  /** Kort velkomst. Må ikke blokere: `void this.ask(...)` er nok. */
  async intro() {}

  button(icon: Icon, color: string, x: number, y: number, f: () => void, s = 1) {
    const n = this.add((g) => sprite(g, 'btn' + icon + color, 140, 140, (q) => button(q, icon, color), s), { x, y, z: 900, scale: s, hitW: 116, hitH: 116, tag: 'btn-' + icon });
    n.onDown = () => sfx.tap(); n.onTap = f;
    return n;
  }
  exit() { slap = !this.finished && this.done ? { leg: this.leg, done: this.done, making: this.making, at: Date.now() } : null; go(nav.hub, 72, 72); }

  async run() {
    await this.wait(0.5); for (let i = 0; i < 15 && speaking; i++) await this.wait(0.1); // lad hubben tale ud
    await this.intro();
    if (slap?.leg === this.leg && Date.now() - slap.at < 180000 && slap.done < this.rounds) { this.done = slap.done; this.making = slap.making; } slap = null;
    for (let i = this.done; i < this.rounds; i++) {
      this.heard = false; this.mistakes = 0; this.hints = 0; this.idle = 0; this.treat = null; this.turn = this.canTurn && i === 2 && (store.plays[this.leg] ?? 0) > 1;
      try { await this.round(i); } catch (e) { console.error(e); go(this.remake); return; } // hellere forfra end hængende
      this.hint = null;
      if (!this.turn) learn(this.leg, this.mistakes, this.maxLevel, this.need, this.hints > 1);
      this.done = i + 1;
      sfx.count(Math.min(5, i + 1));
      if (this.treat && addSticker(this.treat)) this.showSticker(this.treat);
      await this.wait(0.5);
    }
    await this.party();
  }
  /** Et nyt klistermærke popper op i hjørnet og smutter i bogen. Aldrig lovet på forhånd, og aldrig oven i næste opgave. */
  private showSticker(w: WordId) {
    const n = this.add((g) => sprite(g, 'st' + w, 150, 150, (q) => { q.fillStyle = '#fffaf0'; q.beginPath(); q.roundRect(-66, -66, 132, 132, 34); q.fill(); icon(q, w); }), { x: this.w - 88, y: 92, z: 1700, scale: 0, rot: -0.12 });
    sfx.pop(); fx.sparkle(n.x, n.y, '#ffd75e', 8, 180);
    void this.tween(n, { scale: 0.9 }, 0.35, ease.back).then(() => this.wait(0.8)).then(() => this.tween(n, { x: this.w + 60, y: -40, scale: 0.4 }, 0.4, ease.in)).then(() => { n.dead = true; });
  }

  /**
   * Fortæppet går for, og resten sker i gavesalen (gave.ts): det, hun lavede, flytter ind i Legelandet.
   * Hver anden gang, og altid de to første, er der også tre gaver, så samlingen varer ved.
   */
  async party() {
    this.finished = true; this.prompt = [];
    const n = ++store.games; save();
    this.host.z = 1500; void this.tween(this.host, VAERT(this.w, this.h), 0.6, ease.back);
    this.dryp.react('cheer', 5); sfx.fanfare(); fx.confetti(this.w);
    const show: Show = { id: this.id, making: this.making, gifts: !this.making || n < 3 || n % 2 === 0, env: GIFT_ENV[this.id], step: 0, talk: say(pick(['done1', 'done2', 'done3'] as const)) };
    const c = { k: -1 }; this.add((g) => fortaeppe(g, this.w, this.h, c.k, this.t, Math.max(0, c.k) * 0.55), { z: 1450 });
    await this.tween(c, { k: 0 }, 0.45, ease.out); sfx.whoosh(); await this.tween(c, { k: 1 }, 0.75, ease.inOut); await this.wait(0.08);
    go(() => new Gave(size().w, size().h, show), 0, 0, '', 0);
  }
  remake!: () => Scene;

  // ---- Tale og feedback ----
  /** Siger opgaven og husker den, så den kan gentages. Lange opgaver må gerne afventes: await this.ask(...). */
  ask(...l: Line[]) { this.prompt = l; const n = ++this.asking; return this.after(say(...l)).then(() => { if (n === this.asking) { this.asking = 0; if (!speaking) this.heard = true; } }); }
  /** Siger navnet på kortet, hun tager. Har hun ikke hørt opgaven til ende, siges den igen bagefter. */
  protected card(l: Line) { void this.after(say(l, ...(this.heard ? [] : this.prompt))).then(() => { if (!speaking) this.heard = true; }); }
  private heard = false;
  repeat() { if (this.prompt.length) void say(...this.prompt); }
  /** Rigtigt: lyd + drys + Dryp hepper. Altid ens, så signalet kan læres. */
  right(x: number, y: number, color = '#ffd75e', step = 0) { sfx.snap(); sfx.yes(step); fx.sparkle(x, y, color); this.dryp.react('cheer', 0.9); }
  /** Ikke rigtigt: rolig lyd og en forklaring. Ingen rød, ingen kryds. Uden linjer siges en venlig "prøv igen". */
  wrong(...l: Line[]) { this.mistakes++; sfx.no(); this.dryp.react('think', 1.6); void say(...(l.length ? l : [pick(['try1', 'try2', 'try3'] as const)])); if (this.mistakes >= 2) { this.hints = Math.max(this.hints, 1); this.idle = Math.max(this.idle, 4); } }
  cheer() { return this.after(say(this.mistakes ? pick(['yes5', 'yes6'] as const) : pick(['yes1', 'yes2', 'yes3', 'yes4', 'yes5'] as const))); }

  step(dt: number) {
    super.step(dt);
    this.dryp.step(dt);
    const f = this.finger;
    if (f && this.t - f.t < 2.5) this.dryp.lookAt(f.x - this.host.x, f.y - this.host.y + 170); else this.dryp.lookAt(150, -20);
    // Betænkningstid begynder først, når opgaven er stillet færdig. Anden tale sætter uret i stå.
    if (this.asking && speaking) this.idle = 0; else if (speaking) this.idle = Math.max(0, this.idle - dt);
    // Hjælp trappes op: først opgaven igen, derefter hånden. Hånden kommer højst tre gange, så det ikke bliver mas.
    if (this.hint && !this.finished && this.ghost < 0 && this.idle > 10 && this.hints < 4 && this.drags.size === 0) {
      if (this.hints++) this.ghost = 0; this.idle = 0; if (this.hints !== 2) this.repeat();
    }
    if (this.ghost >= 0) { this.ghost += dt / 2.1; if (this.ghost > 1 || this.drags.size) this.ghost = -1; }
  }
  drawBack(g: G) { sprite2(g, 'bg' + this.id, this.w, this.h, (q) => gameBack(q, this.id, this.w, this.h)); }
  render(g: G) { super.render(g); this.overlay(g); }
  private overlay(g: G) {
    if (!this.finished && this.rounds) {
      const n = this.rounds, x0 = this.w / 2 - (n - 1) * 25;
      for (let i = 0; i < n; i++) {
        const on = i < this.done; g.save(); g.translate(x0 + i * 50, 40);
        sprite(g, on ? 'dot1' : 'dot0', 60, 60, (q) => { clay(q, path((p) => p.addPath(circle(0, 0, 19))), on ? '#ffcb3a' : '#fffaf0', -19, 19, 3); q.beginPath(); starPath(q, 12); q.fillStyle = on ? '#fffaf0' : 'rgba(59,47,74,.12)'; q.fill(); });
        g.restore();
      }
    }
    const h = this.ghost >= 0 ? this.hint?.() : null;
    if (h) {
      const t = this.ghost, a = clamp(Math.min(t * 6, (1 - t) * 6)), k = h.to ? ease.inOut(clamp((t - 0.22) / 0.5)) : 0;
      const x = lerp(h.from.x, h.to?.x ?? h.from.x, k), y = lerp(h.from.y, h.to?.y ?? h.from.y, k), press = h.to ? (t > 0.15 && t < 0.78 ? 0.9 : 1.08) : 1 + Math.sin(t * 19) * 0.1;
      g.save(); g.globalAlpha = a * 0.95; g.translate(x + 6, y + 8); g.scale(press, press); sprite(g, 'hand', 200, 260, hand); g.restore();
    }
  }
}
