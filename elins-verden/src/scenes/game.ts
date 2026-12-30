import { Scene, type G, type Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, clay, path, circle, sprite, fill, line, shadow, oval } from '../art/kit';
import { Dryp } from '../art/dryp';
import { hand } from '../art/things';
import { icon } from '../art/icons';
import { button, sprite2, type Icon } from '../art/places';
import { gameBack } from '../art/backs';
import { FIGS, FINDS, figName, type FigId } from '../art/figures';
import { say, sfx, speaking, type Line } from '../engine/audio';
import { TAU, clamp, ease, lerp, pick, shuffle } from '../engine/util';
import { addFig, addSticker, learn, levelOf, save, store, type Env, type GameId } from '../store';
import type { WordId } from '../words';
import { go, timeUp } from '../app';
import { nav } from '../nav';

export interface Pt { x: number; y: number }
/** tap = tryk, drag = træk fra/til, path = følg med fingeren. wrong = et tryk/træk, der er forkert (valgfrit). */
export type BotMove = { tap: Pt; wrong?: { tap: Pt } | { drag: [Pt, Pt] } } | { drag: [Pt, Pt]; wrong?: { tap: Pt } | { drag: [Pt, Pt] } } | { path: Pt[] };
/** Hvilket miljø spillets gaver helst kommer fra. */
export const GIFT_ENV: Record<GameId, Env> = { rim: 'is', perler: 'is', lyd: 'slot', killing: 'gaard', tal: 'gaard', skriv: 'skov', vej: 'skov', helt: 'by', venner: 'slot' };
/** Vejen til en figur: spil, der giver figurer fra dens miljø. */
export const gamesFor = (f: FigId) => (Object.keys(GIFT_ENV) as GameId[]).filter((g) => GIFT_ENV[g] === FIGS[f].env);

/** Fælles ramme for de ni spil: opgaver, hjælp, feedback, klistermærker og gaver. */
export abstract class Game extends Scene {
  abstract id: GameId;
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
  private prompt: Line[] = [];
  /** Hjælpens trin: 1 = opgaven er gentaget, 2 og op = hånden har vist vej. */
  private hints = 0; private asking = 0;
  private ghost = -1;
  /** Hvad den hjælpende hånd viser: træk fra → til, eller tryk på fra. */
  protected hint: (() => { from: Pt; to?: Pt } | null) | null = null;
  get level() { return clamp(levelOf(this.id), 1, this.maxLevel); }

  enter() {
    this.name = this.id; this.tapTwice = true;
    this.host = this.add((g) => this.dryp.draw(g), { x: 104, y: this.h - 26, z: 50, scale: 0.78, hitW: 180, hitH: 300, hitY: -140, tag: 'host' });
    this.host.onDown = () => { this.dryp.react('wave', 1.2); this.repeat(); };
    this.button('home', PAL.purple, 72, 72, () => this.exit());
    store.plays[this.id] = (store.plays[this.id] ?? 0) + 1; save();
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
  exit() { go(nav.hub, 72, 72); }

  async run() {
    await this.wait(0.5);
    await this.intro();
    for (let i = 0; i < this.rounds; i++) {
      this.mistakes = 0; this.hints = 0; this.idle = 0; this.treat = null; this.turn = this.canTurn && i === 2 && (store.plays[this.id] ?? 0) > 1;
      await this.round(i);
      this.hint = null;
      if (!this.turn) learn(this.id, this.mistakes, this.maxLevel, this.need, this.hints > 1);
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

  async party() {
    this.finished = true; this.prompt = [];
    store.games++; save();
    this.host.z = 1500;
    void this.tween(this.host, { x: this.w * 0.13, y: this.h - 30, scale: 1 }, 0.6, ease.back);
    this.dryp.react('cheer', 5); sfx.fanfare(); fx.confetti(this.w);
    await this.after(say(pick(['done1', 'done2', 'done3'] as const)));
    const got = await this.gifts();
    if (timeUp()) return this.exit();
    this.after_(got);
  }

  /** Tre gaver med en skygge på mærkaten. Barnet vælger selv én. */
  private async gifts(): Promise<FigId | null> {
    const left = FINDS.filter((f) => !store.figs.includes(f));
    if (!left.length) { await this.after(say('alle')); return null; }
    const near = shuffle(left.filter((f) => FIGS[f].env === GIFT_ENV[this.id])), far = shuffle(left.filter((f) => !near.includes(f)));
    let three = [...near, ...far].slice(0, 3);
    if (store.wish && left.includes(store.wish) && !three.includes(store.wish)) three = [store.wish, ...three].slice(0, 3);
    three = shuffle(three);
    const veil = this.add((g) => fill(g, path((p) => p.rect(-9, -9, this.w + 18, this.h + 18)), 'rgba(46,31,71,.42)'), { z: 1400, alpha: 0 }); void this.tween(veil, { alpha: 1 }, 0.4);
    void say('gift');
    const chosen = await new Promise<{ f: FigId; n: Node }>((res) => {
      let open = true;
      const cs = shuffle([PAL.pink, PAL.blue, PAL.yellow, PAL.green, PAL.orange]);
      three.forEach((f, i) => {
        const x = this.w * 0.5 + (i - (three.length - 1) / 2) * 260 + 40, n = this.add((g) => present(g, f, cs[i], this.t + i), { x, y: this.h * 0.68, z: 1500, scale: 0, hitW: 210, hitH: 270, hitY: -110, tag: 'gift:' + f });
        void this.tween(n, { scale: 1 }, 0.5, ease.back, i * 0.12);
        n.onDown = () => { if (open) sfx.pick(); };
        n.onTap = () => { if (!open) return; open = false; for (const o of this.nodes) if (o.tag.startsWith('gift:') && o !== n) { o.enabled = false; void this.tween(o, { scale: 0 }, 0.3); } res({ f, n }); };
      });
    });
    const { f, n } = chosen; n.enabled = false; n.tag = '';
    void say('gift2');
    await this.tween(n, { x: this.w / 2 + 30, scale: 1.15 }, 0.45, ease.inOut);
    for (let i = 0; i < 3; i++) { n.poke(9); sfx.tick(); await this.wait(0.24); }
    n.dead = true; sfx.magic(); sfx.pop(); fx.sparkle(n.x, n.y - 90, '#ffd75e', 34, 520); fx.confetti(this.w, 70);
    addFig(f);
    const F = FIGS[f], s = 330 / F.h, big = this.add((g, q) => { rays(g, this.t, q.scale); F.draw(g, { t: this.t, happy: true, open: 0.6, look: { x: 0, y: 0 } }); }, { x: this.w / 2 + 30, y: this.h * 0.76, z: 1500, scale: 0.1, hitW: 200, hitH: F.h, hitY: -F.h / 2 });
    big.onDown = () => F.tap();
    void this.tween(big, { scale: s }, 0.8, ease.elastic); this.dryp.react('cheer', 2);
    await this.wait(0.35);
    await this.after(say(figName(f), 'nyven'));
    void this.tween(big, { y: this.h * 0.66, scale: s * 0.82 }, 0.5, ease.inOut);
    return f;
  }

  /** Bagefter: lege med figuren, spille igen eller hjem. */
  private after_(f: FigId | null) {
    void say(f ? 'leg' : 'igen');
    const y = this.h * 0.86, make = this.remake, bs: Node[] = [];
    if (f) { const b = this.button('play', PAL.green, this.w / 2 + 30, y, () => go(nav.room(FIGS[f].env, 'fig:' + f), b.x, b.y), 1.5); bs.push(b); }
    const again = this.button('again', PAL.yellow, this.w / 2 + 30 + (f ? 210 : -110), y, () => { store.plays[this.id]!--; go(make, again.x, again.y); }, f ? 1.1 : 1.6);
    const home = this.button('home', PAL.purple, this.w / 2 + 30 + (f ? -210 : 110), y, () => go(nav.hub, home.x, home.y), f ? 1.1 : 1.6);
    bs.push(again, home);
    for (const b of bs) { const s = b.scale; b.z = 1600; b.scale = 0; void this.tween(b, { scale: s }, 0.5, ease.back); }
  }
  remake!: () => Scene;

  // ---- Tale og feedback ----
  /** Siger opgaven og husker den, så den kan gentages. Lange opgaver må gerne afventes: await this.ask(...). */
  ask(...l: Line[]) { this.prompt = l; const n = ++this.asking; return this.after(say(...l)).then(() => { if (n === this.asking) this.asking = 0; }); }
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

/** Figuren som ensfarvet skygge (til gaver og samlebog). size = højden i designenheder. */
export function silhouette(g: G, f: FigId, size: number, color = '#5a4a7a') {
  sprite(g, `sil${f}${size}${color}`, size * 1.5, size * 1.25, (q) => {
    const F = FIGS[f], s = size / F.h; q.save(); q.translate(0, size * 0.5); q.scale(s, s); F.draw(q, { t: 0.6 }); q.restore();
    q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(-size, -size, size * 2, size * 2); q.globalCompositeOperation = 'source-over';
  });
}
function present(g: G, f: FigId, c: string, t: number) {
  const bob = Math.sin(t * 2.4) * 4; shadow(g, 0, 4, 110, 0.35); g.translate(0, bob * 0.4);
  sprite(g, 'gift' + c, 260, 340, (q) => {
    q.translate(0, 110);
    clay(q, path((p) => p.roundRect(-86, -130, 172, 130, 16)), c, -130, 0, 8); fill(q, path((p) => p.rect(-15, -130, 30, 128)), '#fffaf0');
    clay(q, path((p) => p.roundRect(-98, -166, 196, 46, 14)), c, -166, -120, 5); fill(q, path((p) => p.rect(-16, -166, 32, 45)), '#fffaf0');
    for (const s of [-1, 1]) { q.save(); q.translate(0, -166); q.scale(s, 1); clay(q, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(14, -58, 82, -60, 70, -16); p.bezierCurveTo(64, 4, 22, 6, 0, 0); }), '#fffaf0', -50, 6, 4); q.restore(); }
    clay(q, circle(0, -168, 14), '#fffaf0', -182, -154, 3);
  });
  g.save(); g.translate(0, -60); fill(g, oval(0, 0, 62, 56), 'rgba(255,250,240,.96)'); line(g, 'rgba(59,47,74,.12)', 3, (q) => q.ellipse(0, 0, 62, 56, 0, 0, TAU)); silhouette(g, f, 88); g.restore();
}
function rays(g: G, t: number, k: number) {
  g.save(); g.translate(0, -110); g.rotate(t * 0.35); g.globalAlpha *= 0.3 * clamp(k); g.fillStyle = '#fff3b0';
  for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(-34, -330); g.lineTo(34, -330); g.fill(); } g.restore();
}
