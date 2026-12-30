import { Scene, type G, type Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, clay, path, circle, sprite } from '../art/kit';
import { Agnes } from '../art/agnes';
import { hand } from '../art/things';
import { button, gameBack, type Icon } from '../art/places';
import { say, sfx, type Line } from '../engine/audio';
import { clamp, ease, lerp, pick } from '../engine/util';
import { learn, levelOf, save, store, type GameId } from '../store';
import { go, timeUp } from '../app';
import { last } from './hub';
import { sprite2 } from './title';

export interface Pt { x: number; y: number }
/** Fælles ramme: opgaver, hjælp, feedback og fest. */
export abstract class Game extends Scene {
  abstract id: GameId;
  maxLevel = 4;
  rounds = 4;
  /** Fejlfri opgaver i træk før næste niveau. */
  need = 2;
  agnes = new Agnes();
  agnesNode!: Node;
  mistakes = 0;
  done = 0;
  finished = false;
  private prompt: Line[] = [];
  private hints = 0;
  private ghost = -1;
  /** Hvad den hjælpende hånd viser: træk fra → til, eller tryk på fra. */
  protected hint: (() => { from: Pt; to?: Pt } | null) | null = null;
  get level() { return clamp(levelOf(this.id), 1, this.maxLevel); }

  constructor(w: number, h: number, public home: () => Scene) { super(w, h); }
  enter() {
    this.name = this.id;
    this.agnesNode = this.add((g) => this.agnes.draw(g), { x: 104, y: this.h - 26, z: 50, scale: 0.78, hitW: 170, hitH: 330, hitY: -140 });
    this.agnesNode.onDown = () => { this.agnes.react('wave', 1.2); this.repeat(); };
    this.button('home', PAL.pink, 72, 72, () => this.exit());
    store.plays[this.id] = (store.plays[this.id] ?? 0) + 1; save();
    this.setup();
    void this.run();
  }
  setup() {}
  abstract round(i: number): Promise<void>;
  async intro() {}

  button(icon: Icon, color: string, x: number, y: number, f: () => void, s = 1) {
    const n = this.add((g) => sprite(g, 'btn' + icon, 140, 140, (q) => button(q, icon, color), s), { x, y, z: 900, scale: s, hitW: 116, hitH: 116, tag: 'btn-' + icon });
    n.onDown = () => sfx.tap(); n.onTap = f;
    return n;
  }
  exit() { go(this.home, 72, 72, '#a9dfa0'); }

  async run() {
    await this.wait(0.5);
    await this.intro();
    for (let i = 0; i < this.rounds; i++) {
      this.mistakes = 0; this.hints = 0; this.idle = 0;
      await this.round(i);
      this.hint = null;
      learn(this.id, this.mistakes + (this.hints ? 1 : 0), this.maxLevel, this.need); // hjælp tæller som "ikke helt klar endnu"
      this.done = i + 1;
      sfx.count(Math.min(5, i + 1));
      await this.wait(0.5);
    }
    await this.party();
  }
  async party() {
    this.finished = true; this.prompt = [];
    store.flowers++; last.bloom = true; save();
    const big = this.agnesNode; big.z = 1500;
    void this.tween(big, { x: this.w / 2, y: this.h * 0.8, scale: 1.35 }, 0.7, ease.back);
    this.agnes.react('cheer', 5); sfx.fanfare(); fx.confetti(this.w);
    await this.after(say(pick(['done1', 'done2', 'done3'] as const)));
    if (timeUp()) return this.exit(); // legetiden er slut: hjem, blomsten vokser, og Agnes går i seng
    if (Math.random() < 0.6) void say('again');
    const make = this.remake;
    const again = this.button('again', PAL.green, this.w * 0.24, this.h * 0.55, () => { store.plays[this.id]!--; go(make, again.x, again.y, '#fffaf0'); }, 1.7);
    const home = this.button('home', PAL.pink, this.w * 0.76, this.h * 0.55, () => go(this.home, home.x, home.y, '#a9dfa0'), 1.7);
    for (const b of [again, home]) { const s = b.scale; b.z = 1600; b.scale = 0; void this.tween(b, { scale: s }, 0.5, ease.back); }
    // Ingen vælger? Så går Agnes selv hjem og planter blomsten.
    await this.wait(16);
    if (this.idle > 12) this.exit();
  }
  remake!: () => Scene;

  // ---- Tale og feedback ----
  ask(...l: Line[]) { this.prompt = l; return this.after(say(...l)); }
  repeat() { if (this.prompt.length) void say(...this.prompt); }
  /** Rigtigt: lyd + drys + Agnes hepper. Altid ens, så signalet kan læres. */
  right(x: number, y: number, color = '#ffd75e', step = 0) { sfx.snap(); sfx.yes(step); fx.sparkle(x, y, color); this.agnes.react('cheer', 0.9); }
  /** Ikke rigtigt: rolig lyd og en forklaring. Ingen rød, ingen kryds. */
  wrong(...l: Line[]) { this.mistakes++; sfx.no(); this.agnes.react('think', 1.6); if (l.length) void say(...l); this.idle = Math.max(this.idle, this.mistakes >= 2 ? 3.5 : 0); }
  cheer() { return this.after(say(pick(['yes1', 'yes2', 'yes3', 'yes4', 'yes6'] as const))); }

  step(dt: number) {
    super.step(dt);
    this.agnes.step(dt);
    const f = this.finger;
    if (f && this.t - f.t < 2.5) this.agnes.lookAt(f.x - this.agnesNode.x, f.y - this.agnesNode.y + 160); else this.agnes.lookAt(150, -20);
    // Hjælp trappes op: først hånden, så opgaven igen. Højst tre gange, så det ikke bliver mas.
    if (this.hint && !this.finished && this.ghost < 0 && this.idle > (this.hints ? 9 : 5.5) && this.hints < 3 && this.drags.size === 0) {
      this.ghost = 0; this.hints++; this.idle = 0; this.repeat();
    }
    if (this.ghost >= 0) { this.ghost += dt / 2.1; if (this.ghost > 1 || this.drags.size) this.ghost = -1; }
  }
  drawBack(g: G) { sprite2(g, 'bg' + this.id, this.w, this.h, (q) => gameBack(q, this.id, this.w, this.h)); }
  render(g: G) { super.render(g); this.overlay(g); }
  private overlay(g: G) {
    if (!this.finished && this.rounds) {
      const n = this.rounds, x0 = this.w / 2 - (n - 1) * 27;
      for (let i = 0; i < n; i++) {
        const on = i < this.done; g.save(); g.translate(x0 + i * 54, 44);
        sprite(g, on ? 'dot1' : 'dot0', 60, 60, (q) => { clay(q, path((p) => p.addPath(circle(0, 0, 21))), on ? '#ffcb3a' : '#fffaf0', -21, 21, 3); q.beginPath(); starPath(q, 13); q.fillStyle = on ? '#fffaf0' : 'rgba(59,47,74,.12)'; q.fill(); });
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
