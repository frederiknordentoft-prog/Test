import { Scene, type G, type Node } from '../engine/scene';
import { fx } from '../engine/particles';
import { PAL, circle, fill, line, quality, type Color } from '../art/kit';
import { Agnes } from '../art/agnes';
import { animal } from '../art/critters';
import { balloonRide, butterfly, cloud, flower, moon, sun } from '../art/things';
import { AGNES_SPOT, SPOTS, dayPart, hubBack, landmark } from '../art/places';
import { music, say, sfx, type Line } from '../engine/audio';
import { clamp, dist, ease, pick, rand, seeded } from '../engine/util';
import { GAMES, drawings, store, type GameId } from '../store';
import { go, sleepIfTired } from '../app';
import { gear } from '../parent';
import { sprite2 } from './title';

export const last = { game: null as GameId | null, bloom: false };
const COL: Color[] = ['pink', 'red', 'yellow', 'purple', 'orange', 'blue'];
export const TINT: Record<GameId, string> = { puslespil: '#cdeccd', gaard: '#8fd6f5', tog: '#9fdcf6', musik: '#a57fd0', farver: '#c9b8f2', toj: '#ffd9e6', bjorne: '#ffe2bd', mal: '#ffe9c7', kage: '#bfe6fb' };

/** Blomsterpladser: faste, spredte og aldrig oven i stier, steder eller dam. */
function beds(w: number, h: number) {
  const r = seeded(21), out: { x: number; y: number }[] = [];
  for (let i = 0; i < 6000 && out.length < 60; i++) {
    const x = 30 + r() * (w - 60), y = h * (0.45 + r() * 0.53);
    if (Object.values(SPOTS).some(([a, b]) => Math.abs(x - a * w) < 118 && y - b * h > -165 && y - b * h < 36)) continue;
    if (Math.abs(x - AGNES_SPOT[0] * w) < 125 && y > h * 0.36 && y < h * 0.76) continue;
    if (Math.abs(x - w * 0.265) < 105 && Math.abs(y - h * 0.6) < 62) continue;
    if (out.some((o) => dist(o.x, o.y, x, y) < 44)) continue;
    out.push({ x, y });
  }
  return out;
}

export class Hub extends Scene {
  name = 'hub';
  a = new Agnes();
  private part = dayPart();
  private beds: { x: number; y: number }[];
  grow = 1;
  private easel: HTMLCanvasElement | null = null;
  private sunHappy = 0;
  rainbow = 0;
  private asked = 0;
  private spotNodes = new Map<GameId, Node>();
  constructor(w: number, h: number, private open: (id: GameId) => () => Scene) { super(w, h); this.beds = beds(w, h); }

  enter() {
    const { w, h } = this;
    music.play();
    gear(this);
    for (const id of GAMES) {
      const [fx_, fy] = SPOTS[id], n = this.add((g) => this.showMark(g, id, n.x), { x: fx_ * w, y: fy * h, z: fy * 100, hitW: 196, hitH: 186, hitY: -78, scale: 0, tag: id });
      this.tween(n, { scale: 1.02 }, 0.6, ease.back, 0.1 + GAMES.indexOf(id) * 0.05);
      n.onDown = () => sfx.tap();
      n.onTap = () => this.visit(id, n);
      this.spotNodes.set(id, n);
    }
    // Himlen er også legetøj
    const s = this.add((g) => (this.part === 'nat' ? moon(g) : sun(g, this.t * (this.sunHappy > 0 ? 9 : 1), this.sunHappy > 0)), { x: w * 0.86, y: h * 0.12, z: 0, scale: 0.86, hitW: 150, hitH: 150 });
    s.onDown = () => { this.sunHappy = 2; sfx.giggle(); fx.sparkle(s.x, s.y); };
    [[0.2, 0.11, 0.95], [0.42, 0.075, 0.7], [0.64, 0.13, 0.8]].forEach(([x, y, sc], i) => {
      let rain = 0;
      const c = this.add((g) => cloud(g, 1, this.part === 'nat' ? '#8d88cf' : rain > 0 ? '#c9d8ea' : '#ffffff'), { x: x * w, y: y * h, z: 0.1, scale: sc, hitW: 190, hitH: 120, alpha: 0.95 });
      c.onDown = () => { rain = 1.6; sfx.splash(); };
      c.update = (dt) => { c.x += (5 + i * 3) * dt; if (c.x > w + 140) c.x = -140; if ((rain -= dt) > 0 && Math.random() < 0.5) fx.emit({ x: c.x + rand(60, -60), y: c.y + 25, vy: 260, g: 500, life: 0.75, kind: 'drop', size: 14, color: '#6cc4ef', drag: 1 }); };
    });
    // Anden i dammen
    const duck = this.add((g) => { g.beginPath(); g.rect(-90, -220, 180, 178); g.clip(); animal(g, 'and', { t: this.t, happy: hop > 0, open: hop > 0 ? 0.7 : 0 }); }, { x: w * 0.265, y: h * 0.62, z: 60.5, scale: 0.44, hitW: 260, hitH: 250, hitY: -90 });
    let hop = 0;
    duck.update = (dt) => { hop -= dt; duck.x = w * 0.265 + Math.sin(this.t * 0.4) * 30; duck.y = h * 0.62 + Math.sin(this.t * 2) * 1.5; };
    duck.onDown = () => { hop = 1; sfx.quack(); fx.puff(duck.x, duck.y - 20, '#9fe0f7', 5); };
    // Belønninger, der bliver i verdenen
    const n = store.flowers;
    for (let i = 0; i < Math.min(5, Math.floor(n / 3)); i++) {
      const b = this.add((g) => butterfly(g, this.t + i, PAL[COL[(i * 2 + 1) % 6]]), { z: 200, scale: 0.85, hitW: 110, hitH: 110 }); let sp = 1;
      b.update = (dt) => { sp = Math.max(1, sp - dt * 3); const t = this.t * 0.32 + i * 9; b.x = w * (0.5 + 0.42 * Math.sin(t * 1.1 + i * 2)); b.y = h * (0.6 + 0.24 * Math.sin(t * 1.7 + i)); b.rot = Math.sin(t * 3) * 0.3; };
      b.onDown = () => { sfx.giggle(); fx.sparkle(b.x, b.y, PAL[COL[(i * 2 + 1) % 6]], 8, 200); };
    }
    if (n >= 8) { const b = this.add(balloonRide, { z: 0.2, scale: 0.8, hitW: 150, hitH: 210 }); let up = 0; b.update = (dt) => { up = Math.max(0, up - dt * 12); b.x = w * 0.06 + ((this.t * 6 + 60) % (w * 0.9)); b.y = h * 0.17 + Math.sin(this.t * 0.6) * 12 - up; }; b.onDown = () => { up = 40; sfx.blow(); }; }
    if (n >= 5) this.rainbow = 1;

    const an = this.add((g) => this.a.draw(g), { x: AGNES_SPOT[0] * w, y: AGNES_SPOT[1] * h, z: AGNES_SPOT[1] * 100, scale: 0.74, hitW: 170, hitH: 320, hitY: -140 });
    an.onDown = () => { this.a.react(pick(['wave', 'cheer'] as const), 1.6); sfx.giggle(); fx.hearts(an.x, an.y - 200, 4); void say('pick'); };

    void drawings().then((d) => { if (d[0]) { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 272; c.height = 192; c.getContext('2d')!.drawImage(im, 0, 0, 272, 192); this.easel = c; URL.revokeObjectURL(im.src); }; im.src = URL.createObjectURL(new Blob([d[0].data], { type: 'image/jpeg' })); } });
    void this.greet();
  }
  /** Vartegnene er tunge at tegne, så de fornyes på skift: 3 pr. billede, dvs. 20 gange i sekundet. */
  private marks = new Map<GameId, HTMLCanvasElement>();
  private turn = 0;
  private showMark(g: G, id: GameId, seed: number) {
    const W = 270, H = 300, q = quality * 1.05; let c = this.marks.get(id);
    const fresh = !c || c.width !== Math.ceil(W * q);
    if (!c) this.marks.set(id, (c = document.createElement('canvas')));
    if (fresh) { c.width = Math.ceil(W * q); c.height = Math.ceil(H * q); }
    if (fresh || GAMES.indexOf(id) % 3 === this.turn) {
      const m = c.getContext('2d')!; m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, c.width, c.height);
      m.setTransform(q, 0, 0, q, (W / 2) * q, (H - 40) * q); landmark(m, id, this.t + seed, id === 'mal' ? this.easel : null);
    }
    g.drawImage(c, -W / 2, -(H - 40), W, H);
  }
  leave() { for (const c of this.marks.values()) c.width = c.height = 0; }
  private async greet() {
    if (last.bloom) {
      last.bloom = false; this.grow = 0;
      const n = store.flowers, b = this.beds[(n - 1) % this.beds.length];
      await this.wait(0.9);
      this.a.lookAt(b.x - this.w / 2, b.y - this.h * 0.5); this.a.react('point', 2); sfx.grow(); fx.sparkle(b.x, b.y - 30, '#ffd75e', 14, 220);
      await this.tween(this as { grow: number }, { grow: 1 }, 0.9, ease.elastic);
      if (n === 5) { this.rainbow = 0; void this.tween(this as { rainbow: number }, { rainbow: 1 }, 2); await this.after(say('flower', 'rainbow')); }
      else await this.after(n === 8 ? say('flower', 'balloon') : say('flower'));
      if (sleepIfTired()) return;
    } else { if (sleepIfTired()) return; await this.wait(0.7); this.a.react('wave', 1.6); }
    void say('pick');
  }
  private visit(id: GameId, n: Node) {
    for (const o of this.spotNodes.values()) o.enabled = false;
    this.a.react('cheer', 1.5); n.poke(10); sfx.yes(); music.pause(); last.game = id;
    fx.sparkle(n.x, n.y - 80);
    void say(`g.${id}` as Line);
    void this.wait(0.55).then(() => go(this.open(id), n.x, n.y - 80, TINT[id]));
  }
  update(dt: number) {
    this.a.step(dt); this.sunHappy -= dt;
    if (this.finger && this.t - this.finger.t < 3) this.a.lookAt(this.finger.x - this.w * AGNES_SPOT[0], this.finger.y - this.h * 0.45);
    else this.a.lookAt(Math.sin(this.t * 0.5) * 90, 10);
    // Invitér: et mindre besøgt sted hopper lidt. Kun ét ad gangen, så øjet ved hvorhen.
    if (this.idle > 5 && this.t - this.asked > 4) {
      this.asked = this.t; const least = [...GAMES].sort((a, b) => (store.plays[a] ?? 0) - (store.plays[b] ?? 0)).slice(0, 3);
      const n = this.spotNodes.get(pick(least))!; n.poke(5); this.a.lookAt(n.x - this.w / 2, n.y - this.h * 0.6);
    }
  }
  drawBack(g: G) {
    const { w, h, t } = this;
    this.turn = (this.turn + 1) % 3;
    sprite2(g, 'hub' + this.part, w, h, (q) => hubBack(q, w, h, this.part));
    if (this.rainbow > 0 && this.part !== 'nat') { g.save(); g.globalAlpha = 0.5; const e = Math.PI + Math.PI * this.rainbow; ['#ff6258', '#ff9a3d', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf'].forEach((c, i) => line(g, c, 13, (q) => q.arc(w * 0.5, h * 0.33, 300 - i * 13, Math.PI, e))); g.restore(); }
    const n = Math.min(store.flowers, this.beds.length);
    for (let i = 0; i < n; i++) {
      const b = this.beds[i], s = i === (store.flowers - 1) % this.beds.length ? this.grow : 1; if (s <= 0) continue;
      g.save(); g.translate(b.x, b.y); g.rotate(Math.sin(t * 1.4 + i) * 0.06); flower(g, i, PAL[COL[i % 6]], (0.95 + (i % 4) * 0.09) * s); g.restore();
    }
  }
  drawFront(g: G) {
    if (this.part === 'dag') return;
    // Aften- og nattelys lægges over alt, og vinduer/ildfluer lyser
    const { w, h, t } = this;
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = this.part === 'nat' ? '#c9c4f2' : '#ffe3cf'; g.fillRect(0, 0, w, h); g.restore();
    if (this.part === 'nat') for (let i = 0; i < 16; i++) { const x = w * (0.5 + 0.47 * Math.sin(i * 7.3 + t * 0.11)), y = h * (0.66 + 0.28 * Math.sin(i * 3.1 + t * 0.17)); g.globalAlpha = clamp(0.5 + Math.sin(t * 2 + i * 2) * 0.5); fill(g, circle(x, y, 11), 'rgba(255,240,150,.25)'); fill(g, circle(x, y, 4), '#fff6b8'); } g.globalAlpha = 1;
  }
}
