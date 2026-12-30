import { Scene, type G, type Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, box, clay, path, circle, sprite, live } from '../art/kit';
import { Agnes } from '../art/agnes';
import { hand } from '../art/things';
import { button, type Icon } from '../art/places';
import { say, sfx, speaking, type Line } from '../engine/audio';
import { clamp, ease, lerp, pick } from '../engine/util';
import { TOP, learn, levelOf, save, store, type GameId } from '../store';
import { go, timeUp } from '../app';
import { memory, nav } from '../nav';
import { naeste } from '../gaver';
import { tomt } from '../liv';

/** Gik hun hjem midt i et spil, fortsætter det, hvor hun slap, hvis hun er tilbage inden for tre minutter. */
let slap: { id: GameId; done: number; at: number } | null = null;

export interface Pt { x: number; y: number }
/** tap = tryk, drag = træk fra/til, path = følg med fingeren. wrong = et tryk/træk, der er forkert (valgfrit). */
export type BotMove = { tap: Pt; wrong?: { tap: Pt } | { drag: [Pt, Pt] } } | { drag: [Pt, Pt]; wrong?: { tap: Pt } | { drag: [Pt, Pt] } } | { path: Pt[] };

/** Fælles ramme for spillene: opgaver, otte trin, hjælp, feedback, levende kulisser og gaver. */
export abstract class Game extends Scene {
  abstract id: GameId;
  maxLevel = TOP;
  rounds = 5;
  /** Fejlfri opgaver i træk før næste trin, når opvarmningen er slut. */
  need = 2;
  agnes = new Agnes();
  agnesNode!: Node;
  mistakes = 0;
  /** Fejl i alt i dette besøg. Bestemmer, hvad der siges til festen. */
  private fejlIalt = 0;
  done = 0;
  finished = false;
  /** Under denne højde er der jord eller gulv: et tryk ud i det blå får noget til at gro. */
  jord = 9999;
  protected prompt: Line[] = [];
  /** Hjælpens trin: 1 = opgaven er gentaget, 2 og op = hånden har vist vej. */
  protected hints = 0; private asking = 0;
  private ghost = -1; private op = 0;
  /** Hvad den hjælpende hånd viser: træk fra → til, eller tryk på fra. */
  protected hint: (() => { from: Pt; to?: Pt } | null) | null = null;
  get level() { return clamp(levelOf(this.id), 1, this.maxLevel); }

  enter() {
    this.name = this.id; this.tapTwice = true;
    this.agnesNode = this.add((g) => { g.translate(0, -150); live(g, 'agnes', 360, 420, (q) => { q.translate(0, 150); this.agnes.draw(q); }, this.finished ? 1 : 0.8); }, { x: 104, y: this.h - 26, z: 50, scale: 0.78, hitW: 180, hitH: 330, hitY: -140, tag: 'host' });
    this.agnesNode.onDown = () => { this.agnes.react('wave', 1.2); this.repeat(); };
    this.button('home', PAL.pink, 72, 72, () => this.exit());
    store.plays[this.id] = (store.plays[this.id] ?? 0) + 1; save();
    this.kulisse(); this.setup();
    void this.run();
  }
  /** De levende kulisser (liv.ts). Mindst seks ting i hvert spil og mindst tre hemmeligheder. */
  kulisse() {}
  setup() {}
  /** Én opgave. Resolver, når den er løst. */
  abstract round(i: number): Promise<void>;
  /** Til robot-testen: næste rigtige handling i verdenskoordinater, eller null, mens spillet selv arbejder. */
  bot(): BotMove | null { return null; }
  /** Kort velkomst. Må ikke blokere: `void this.ask(...)` er nok. */
  async intro() {}

  button(icon: Icon, color: string, x: number, y: number, f: () => void, s = 1) {
    const n = this.add((g) => sprite(g, 'btn' + icon + color, 140, 140, (q) => button(q, icon, color), s), { x, y, z: 900, scale: s, hitW: 116, hitH: 116, tag: 'btn-' + icon });
    n.onDown = () => sfx.tap(); n.onTap = f;
    return n;
  }
  bevar() { slap = !this.finished && this.done ? { id: this.id, done: this.done, at: Date.now() } : null; }
  exit() { this.bevar(); go(nav.hub, 72, 72, '#a9dfa0'); }

  async run() {
    await this.wait(0.5); for (let i = 0; i < 15 && speaking; i++) await this.wait(0.1); // lad hubben tale ud
    await this.intro();
    if (slap?.id === this.id && Date.now() - slap.at < 180000 && slap.done < this.rounds) this.done = slap.done; slap = null;
    let talt = -9;
    for (let i = this.done; i < this.rounds; i++) {
      this.heard = false; this.mistakes = 0; this.hints = 0; this.idle = 0;
      try { await this.round(i); } catch (e) { console.error(e); this.bevar(); go(this.remake); return; } // hellere forfra end hængende
      this.hint = null; this.prompt = [];
      this.fejlIalt += this.mistakes; const d = learn(this.id, this.mistakes, this.maxLevel, this.need, this.hints > 1);
      this.done = i + 1;
      sfx.count(Math.min(5, i + 1));
      // Et trin op kan ses og høres, men siges højst hver anden gang
      if (d > 0 && i < this.rounds - 1) { this.op = 1; sfx.grow(); this.agnes.react('cheer', 1.6); fx.sparkle(this.w / 2, 60, '#ffd75e', 18, 300); if (i - talt > 1) { talt = i; await this.after(say(pick(this.level >= 6 ? (['op.2', 'op.3'] as const) : (['op.1', 'op.2'] as const)))); } }
      await this.wait(0.5);
    }
    await this.party();
  }

  /** Fest, en blomst til engen og en gave, der skal pakkes ud. */
  async party() {
    this.finished = true; this.prompt = [];
    store.flowers++; memory.bloom = true; save();
    const big = this.agnesNode; big.z = 1500;
    void this.tween(big, { x: this.w / 2, y: this.h * 0.86, scale: 1.3 }, 0.7, ease.back);
    this.agnes.react('cheer', 5); sfx.fanfare(); fx.confetti(this.w);
    await this.after(say(this.fejlIalt > 2 ? pick(['done1', 'done3'] as const) : pick(['done1', 'done2'] as const)));
    await this.gave();
    if (timeUp()) return this.exit(); // legetiden er slut: hjem, blomsten vokser, og Agnes går i seng
    if (Math.random() < 0.5) void say('again');
    const make = this.remake;
    const again = this.button('again', PAL.green, this.w * 0.22, this.h * 0.55, () => { store.plays[this.id]!--; go(make, again.x, again.y, '#fffaf0'); }, 1.7);
    const home = this.button('home', PAL.pink, this.w * 0.78, this.h * 0.55, () => go(nav.hub, home.x, home.y, '#a9dfa0'), 1.7);
    for (const b of [again, home]) { const s = b.scale; b.z = 1600; b.scale = 0; void this.tween(b, { scale: s }, 0.5, ease.back); }
    // Ingen vælger? Så går Agnes selv hjem og planter blomsten.
    await this.wait(20);
    if (this.idle > 15) this.exit();
  }
  /** Pakken falder ned, ryster, og åbnes med et tryk (eller af sig selv). Indholdet åbner noget nyt et sted i verdenen. */
  protected async gave() {
    const v = naeste(this.id); if (!v) return;
    let aaben = false; const cx = this.w / 2, y = this.h * 0.36, st = { laag: 0, op: 0 };
    const n = this.add((g) => {
      if (st.op > 0) { g.save(); g.translate(0, 40 - st.op * 130); g.scale(st.op * 1.25, st.op * 1.25); g.save(); g.rotate(this.t * 0.6); for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.fillStyle = 'rgba(255,240,170,.4)'; g.beginPath(); g.moveTo(-12, -60); g.lineTo(12, -60); g.lineTo(28, -170); g.lineTo(-28, -170); g.fill(); } g.restore(); v.tegn(g, this.t); g.restore(); }
      sprite(g, 'gavekasse', 220, 200, (q) => { clay(q, box(-80, -46, 160, 130, 14), PAL.purple, -46, 84, 8); clay(q, box(-16, -46, 32, 130, 0), PAL.yellow, -46, 84, 3); });
      g.save(); g.translate(0, -50 - st.laag * 190); g.rotate(st.laag * 1.4); g.globalAlpha *= 1 - st.laag; sprite(g, 'gavelaag', 240, 160, (q) => { clay(q, box(-92, -22, 184, 44, 12), '#b48cf0', -22, 22, 5); clay(q, box(-18, -22, 36, 44, 0), PAL.yellow, -22, 22, 2); for (const s of [-1, 1]) { q.save(); q.translate(0, -26); q.rotate(s * 0.75); clay(q, path((p) => p.ellipse(0, -24, 16, 27, 0, 0, 7)), PAL.yellow, -52, 2, 3); q.restore(); } clay(q, circle(0, -28, 12), '#ffb52e', -40, -16, 2); }); g.restore();
    }, { x: cx, y: -160, z: 1580, hitW: 260, hitH: 240, tag: 'gave' });
    n.update = () => { n.rot = st.laag ? 0 : Math.sin(this.t * 12) * 0.05 * (Math.sin(this.t * 2) > 0 ? 1 : 0); };
    await this.tween(n, { y }, 0.8, ease.bounce); sfx.snap();
    void say(pick(['gave.1', 'gave.2'] as const));
    await new Promise<void>((ok) => { n.onDown = () => { if (!aaben) { aaben = true; ok(); } }; void this.wait(9).then(() => n.onDown!()); });
    store.ting.push(v.id); save();
    sfx.magic(); fx.sparkle(cx, y - 40, '#ffd75e', 26, 460); this.agnes.react('cheer', 2.5);
    void this.tween(st, { laag: 1 }, 0.5, ease.out); void this.tween(st, { op: 1 }, 0.7, ease.back);
    await this.wait(0.45); await this.after(say(v.line)); await this.wait(0.7);
    await this.tween(n, { y: -240, scale: 0.4 }, 0.45, ease.in); n.dead = true;
  }
  remake!: () => Scene;

  // ---- Tale og feedback ----
  /** Siger opgaven og husker den, så den kan gentages. Lange opgaver må gerne afventes: await this.ask(...). */
  ask(...l: Line[]) { if (l.join() !== this.prompt.join()) this.heard = false; this.prompt = l; const n = ++this.asking; return this.after(say(...l)).then(() => { if (n === this.asking) { this.asking = 0; if (!speaking) this.heard = true; } }); }
  /** Siger navnet på den ting, hun tager. Har hun ikke hørt opgaven til ende, siges den igen bagefter, men kun én gang: et kvikt barn er allerede i gang. */
  protected card(l: Line) { const igen = !this.heard; this.heard = true; void say(l, ...(igen ? this.prompt : [])); }
  private heard = false;
  repeat() { if (this.prompt.length) void say(...this.prompt); }
  /** Rigtigt: lyd + drys + Agnes hepper. Altid ens, så signalet kan læres. */
  right(x: number, y: number, color = '#ffd75e', step = 0) { this.heard = true; sfx.snap(); sfx.yes(step); fx.sparkle(x, y, color); this.agnes.react('cheer', 0.9); }
  /** Ikke rigtigt: rolig lyd og en forklaring. Ingen rød, ingen kryds. Uden linjer siges en venlig "prøv igen". */
  wrong(...l: Line[]) { this.mistakes++; sfx.no(); this.agnes.react('think', 1.6); void say(...(l.length ? l : [pick(['try1', 'try2', 'try3'] as const)])); if (this.mistakes >= 2) { this.hints = Math.max(this.hints, 1); this.idle = Math.max(this.idle, 4); } }
  cheer() { return this.after(say(this.mistakes ? pick(['yes3', 'yes5', 'yes7'] as const) : this.level >= 6 && Math.random() < 0.4 ? 'yes8' : pick(['yes1', 'yes2', 'yes3', 'yes4', 'yes6'] as const))); }

  rawDown(_id: number, x: number, y: number) { tomt(this, x, y, this.jord); return false; }
  step(dt: number) {
    super.step(dt);
    this.agnes.step(dt);
    const f = this.finger;
    if (f && this.t - f.t < 2.5) this.agnes.lookAt(f.x - this.agnesNode.x, f.y - this.agnesNode.y + 160); else this.agnes.lookAt(150, -20);
    this.op = Math.max(0, this.op - dt * 0.7);
    // Betænkningstid begynder først, når opgaven er stillet færdig. Anden tale sætter uret i stå.
    if (this.asking && speaking) this.idle = 0; else if (speaking) this.idle = Math.max(0, this.idle - dt);
    // Hjælp trappes op: først opgaven igen, derefter hånden. Hånden kommer højst tre gange, så det ikke bliver mas.
    if (this.hint && !this.finished && this.ghost < 0 && this.idle > 10 && this.hints < 4 && this.drags.size === 0) {
      if (this.hints++) this.ghost = 0; this.idle = 0; if (this.hints !== 2) this.repeat();
    }
    if (this.ghost >= 0) { this.ghost += dt / 2.1; if (this.ghost > 1 || this.drags.size) this.ghost = -1; }
  }
  render(g: G) { super.render(g); this.overlay(g); }
  private overlay(g: G) {
    if (!this.finished && this.rounds) {
      const n = this.rounds, x0 = this.w / 2 - (n - 1) * 25;
      for (let i = 0; i < n; i++) {
        const on = i < this.done; g.save(); g.translate(x0 + i * 50, 40 - Math.max(0, Math.sin((1 - this.op) * 9 - i * 0.7)) * 16 * this.op);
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
