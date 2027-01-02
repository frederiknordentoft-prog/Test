import { Scene, type G } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, box, circle, clay, eyes, fill, gloss, line, mouth, path, sprite, type Color } from '../art/kit';
import { Agnes } from '../art/agnes';
import { cloud, flower, moon, sun, butterfly } from '../art/things';
import { dayPart, hubBack } from '../art/places';
import { bell, music, say, sfx, speaking, tone } from '../engine/audio';
import { TAU, clamp, ease, light, mix, pick, rand, seeded } from '../engine/util';
import { busk, flok, liv, titut, trae, voks, type Liv } from '../liv';
import { fund } from '../hemmeligheder';
import { idag } from '../hub/tid';
import { loev } from '../hub/land';
import { BUSK, RUND, snehat } from '../hub/skov';
import { go } from '../app';
import { gear } from '../parent';
import { DATO, VERSION, skift, standTekst, tjek, udgave } from '../version';

const COLORS: Color[] = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'];

/** Forsiden. Agnes, den store knap og engen fører ind; bogstaver, sol, skyer, træer og blomster svarer bare. */
export class Title extends Scene {
  name = 'title';
  a = new Agnes();
  get foraeldet() { return !this.leaving && idag().nr !== this.dag.nr; }
  private leaving = false; dag = idag(); private nat = dayPart() === 'nat';
  private tast: Liv[] = []; private navn = 0; private leg = 0; private knap = 0;
  constructor(w: number, h: number, private next: () => Scene) { super(w, h); }
  enter() {
    music.play();
    const { w, h } = this, o = { aar: this.dag.aarstid, sne: this.dag.sne }, L = (i: number) => mix(loev(o, i), '#2f4a7a', this.nat ? 0.42 : 0);
    this.add((g) => this.a.draw(g), { x: w / 2, y: h * 0.94, scale: 1.25, z: 5, hitW: 210, hitH: 320, hitY: -140, tag: 'agnes', onDown: () => this.begin() });
    this.add((g) => this.knappen(g), { x: w * 0.76, y: h * 0.72, z: 5, hitW: 190, hitH: 190, tag: 'start', onDown: () => { this.knap = 1; this.begin(); } });
    this.a.react('wave', 3);
    this.sol(); this.skyer(); for (const n of [trae(this, w * 0.075, h * 0.8, 1.32, { c: L(1), z: 1.5 }), trae(this, w * 0.945, h * 0.71, 1.05, { c: L(2), z: 1.4 })]) snehat(this, n, RUND); for (const n of [busk(this, w * 0.19, h * 0.985, 1.05, { c: L(0), z: 2.2, baer: PAL.pink }), busk(this, w * 0.93, h * 0.985, 1, { c: L(3), z: 2.2, baer: PAL.yellow })]) snehat(this, n, BUSK); this.blomster(); this.sommerfugle();
    this.word('Agnes', h * 0.2, 150, 0); this.word('Verden', h * 0.375, 128, 5);
    gear(this); this.version();
    // Leger hun med tingene her, fortæller Agnes, hvor man kommer ind
    for (const n of this.nodes) if (n.tag.startsWith('liv:')) { const f = n.onDown!; n.onDown = () => { if (this.leaving) return; f(); this.leg++; this.a.react(pick(['cheer', 'wave'] as const), 1.2); if (this.leg % 6 === 4) void this.wait(1).then(() => { if (this.leaving || speaking) return; this.a.react('wave', 2.4); void say('titel.tryk'); }); }; }
  }

  /** Til de voksne: udgaven, og om den er den nyeste. Er en ny hentet, tager et tryk den i brug. Bredden går lige til A'et på den mindste iPad. */
  private version() {
    const B = 292, H = 66, n = this.add((g) => {
      const s = udgave.stand, klar = s === 'klar'; if (klar) g.scale(1 + Math.sin(this.t * 4) * 0.02, 1 + Math.sin(this.t * 4) * 0.02);
      sprite(g, 'ttlver' + s + udgave.ny, B + 20, H + 20, (q) => {
        fill(q, box(-B / 2, -H / 2, B, H, 22), klar ? '#4fbf63' : 'rgba(255,250,240,.86)'); q.textBaseline = 'middle'; q.fillStyle = klar ? '#fffaf0' : '#3b2f4a';
        q.font = '700 21px Fredoka'; q.fillText(`Version ${VERSION}`, -B / 2 + 16, -13); const b = q.measureText(`Version ${VERSION}`).width; q.font = '500 16px Fredoka'; q.fillText(DATO, -B / 2 + 28 + b, -12);
        q.fillText(standTekst(), -B / 2 + (s === 'nyeste' ? 40 : 16), 14); if (s === 'nyeste') line(q, '#3a9d4e', 5, (c) => { c.moveTo(-B / 2 + 17, 13); c.lineTo(-B / 2 + 23, 19); c.lineTo(-B / 2 + 33, 6); });
      });
    }, { x: B / 2 + 16, y: H / 2 + 32, z: 940, hitW: B, hitH: H + 10, tag: 'version' });
    n.onDown = () => sfx.tap(); n.onTap = () => { if (!skift(() => !this.leaving)) void tjek(true); };
  }

  // ---- Bogstaverne: hver sin tone, og trykker hun A-g-n-e-s, danser hele navnet ----
  private word(s: string, y: number, px: number, off: number) {
    const m = document.createElement('canvas').getContext('2d')!; m.font = `700 ${px}px Fredoka`;
    const ws = [...s].map((c) => m.measureText(c).width + px * 0.035), tot = ws.reduce((a, b) => a + b, 0);
    let x = this.w / 2 - tot / 2;
    [...s].forEach((ch, i) => {
      const c = PAL[COLORS[(i + off) % 7]], size = px * 1.9, k = off + i, st = { r: 0, h: 0, o: 0 };
      const n: Liv = liv(this, 'bogstav', (g, l) => {
        g.translate(0, -st.h); g.rotate(st.r + Math.sin(this.t * 1.8 + i * 0.7) * 0.035);
        sprite(g, `ttl${k}`, size, size, (q) => {
          q.font = `700 ${px}px Fredoka`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round';
          q.shadowColor = 'rgba(46,31,71,.28)'; q.shadowBlur = 14; q.shadowOffsetY = 8;
          q.strokeStyle = '#fffaf0'; q.lineWidth = px * 0.2; q.strokeText(ch, 0, 0); q.shadowColor = 'transparent';
          q.fillStyle = c; q.fillText(ch, 0, 0);
          // Lys top på bogstavet
          q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(255,255,255,.16)'; q.fillRect(-size / 2, -px * 0.6, size, px * 0.56);
        });
        if (st.o > 0) { g.globalAlpha *= clamp(st.o * 4); eyes(g, 0, -px * 0.06, px * 0.2, px * 0.052, { happy: l.glad > 0.5 }, true); mouth(g, 0, px * 0.12, px * 0.16, clamp(st.o)); }
      }, { x: x + ws[i] / 2, y: y - 400, z: 4 + i * 0.01, w: ws[i], h: px * 0.95 }, [
        () => { sfx.boing(); void this.tween(st, { h: 70 }, 0.22, ease.out).then(() => this.tween(st, { h: 0 }, 0.45, ease.bounce)); },
        () => { sfx.whoosh(); void this.tween(st, { r: TAU }, 0.7, ease.inOut).then(() => { st.r = 0; }); },
        () => { st.o = 2.4; sfx.giggle(); },
        () => { titut(this, n.x, n.y - px * 0.22, pick(['hund', 'killing', 'kanin', 'egern'] as const), { s: 0.36, z: 3.9, op: 74 }); },
        () => { flok(this, n.x, n.y, pick(['sommerfugl', 'node', 'boble'] as const), 4, 30); sfx.magic(); },
      ]);
      n.bag = false; this.tast[k] = n; const f = n.onDown!;
      n.onDown = () => { f(); bell(523 * 2 ** ([0, 2, 4, 5, 7, 7, 5, 4, 2, 0, 12][k] / 12), 0.24); fx.sparkle(n.x, n.y, c, 8); this.navn = k === this.navn ? this.navn + 1 : k === 0 ? 1 : 0; if (this.navn === 5) { this.navn = 0; void this.wait(0.3).then(() => this.navnefest()); } };
      const u = n.update!; n.update = (dt) => { u(dt); st.o -= dt; };
      void this.tween(n, { y }, 0.9, ease.bounce, 0.15 + k * 0.07);
      x += ws[i];
    });
  }
  private navnefest() {
    [0, 4, 7, 12, 16, 12, 16, 19].forEach((m, i) => bell(523 * 2 ** (m / 12), 0.22, i * 0.13)); this.a.react('cheer', 4);
    this.tast.forEach((n, i) => { const y = n.y; for (const r of [0, 1]) void this.wait(i * 0.07 + r * 0.8).then(() => { n.poke(8); fx.sparkle(n.x, n.y, '#ffd75e', 8, 260); return this.tween(n, { y: y - 46 }, 0.2, ease.out); }).then(() => this.tween(n, { y }, 0.4, ease.bounce)); });
    fund(this, 'titel.navn', this.w / 2, this.h * 0.25);
  }

  // ---- Himlen ----
  private sol() {
    let T = 0, fart = 1, brille = 0; const st = { r: 0 }, n: Liv = liv(this, 'sol', (g, l) => {
      g.rotate(st.r); if (this.nat) { moon(g); if (l.glad > 0) mouth(g, 0, 12, 20, 0.6); } else sun(g, T, l.glad > 0);
      if (brille > 0) { for (const d of [-1, 1]) { clay(g, box(d * 20 - 18, -20, 36, 26, 10), '#4a3a5f', -20, 6, 3); gloss(g, d * 20 - 7, -13, 6, 3); } line(g, '#4a3a5f', 5, (q) => { q.moveTo(-6, -11); q.lineTo(6, -11); }); }
    }, { x: this.w * 0.87, y: this.h * 0.2, z: 1, w: 170, h: 170 }, [
      () => { fart = 14; sfx.giggle(); void this.wait(1.4).then(() => { fart = 1; }); }, () => { void this.tween(st, { r: TAU }, 0.9, ease.inOut).then(() => { st.r = 0; }); sfx.whoosh(); fx.sparkle(n.x, n.y, '#ffd75e', 18, 420); }, () => { n.poke(12); sfx.boing(); fx.hearts(n.x, n.y, 5); },
    ], () => { if (n.traek < 5) { sfx.magic(); fx.sparkle(n.x, n.y, '#ffd75e', 24, 460); return; } brille = 7; sfx.fanfare(); fund(this, 'titel.sol', n.x, n.y); });
    const u = n.update!; n.update = (dt) => { u(dt); T += dt * fart; brille -= dt; };
  }
  private skyer() {
    for (const [i, x, y, s] of [[0, 0.12, 0.2, 1], [1, 0.68, 0.07, 0.7], [2, 0.3, 0.06, 0.6]]) {
      let regn = 0; const c = this.nat ? '#8d88cf' : '#ffffff', n: Liv = liv(this, 'sky', (g, l) => { g.save(); g.globalAlpha *= 0.94; cloud(g, s, regn > 0 ? '#c3d2e8' : c); g.restore(); if (l.glad > 0 || regn > 0) { eyes(g, 0, -2, 40 * s, 7 * s, { happy: l.glad > 0.3 }); mouth(g, 0, 12 * s, 20 * s, l.glad * 0.6); } }, { x: x * (this.w + 300), y: y * this.h, z: 1.1 + i * 0.01, w: 190 * s, h: 110 * s }, [
        () => { regn = 2.2; sfx.splash(); void this.wait(1.2).then(() => { for (let j = 0; j < 2; j++) voks(this, clamp(n.x + rand(70, -70), 60, this.w - 60), this.h * rand(0.86, 0.62), 2); }); },
        () => { n.poke(12); sfx.boing(); }, () => { sfx.blow(); void this.tween(n, { x: n.x + rand(200, 120) }, 0.8, ease.out); }, () => { sfx.giggle(); flok(this, n.x, n.y + 10, pick(['fugl', 'node'] as const), 3, 30); },
      ]);
      const u = n.update!; n.update = (dt) => { u(dt); regn -= dt; n.x += (7 + i * 3) * dt; if (n.x > this.w + 150) n.x -= this.w + 300; if (regn > 0 && Math.random() < 0.6) fx.emit({ x: n.x + rand(64, -64) * s, y: n.y + 28 * s, vy: 300, g: 520, life: 1.1, kind: 'drop', size: 15, color: '#6cc4ef', drag: 1 }); };
    }
  }

  // ---- Engen ----
  private blomster() {
    const { w, h } = this, r = seeded(11), sat: [number, number][] = [];
    for (let i = 0; i < 160 && sat.length < 15; i++) {
      const x = r() * w, y = h * (0.74 + r() * 0.24), s = 0.9 + r() * 0.5; if (Math.abs(x - w / 2) < 150 || Math.hypot(x - w * 0.76, y - h * 0.72) < 150 || x < w * 0.17 || (y > h * 0.88 && (x < w * 0.27 || x > w * 0.85)) || sat.some(([a, b]) => Math.hypot(a - x, b - y) < 88)) continue; sat.push([x, y]);
      let f = PAL[COLORS[i % 7]]; const n: Liv = liv(this, 'blomst', (g, l) => { g.rotate(Math.sin(this.t * 1.5 + i) * 0.06 + Math.sin(l.t * 26) * 0.1 * l.glad); flower(g, i, f); if (l.glad > 0) { eyes(g, 0, -40, 8, 1.9, { happy: true }); mouth(g, 0, -36, 6, l.glad); } }, { x, y, s, z: 1.6 + (y / h) * 0.5, w: 62, h: 78, hy: -26 }, [
        () => { tone(392 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12), { dur: 0.3, vol: 0.18, type: 'triangle' }); flok(this, n.x, n.y - 50, 'node', 1, 8); }, () => { f = PAL[pick(COLORS)]; sfx.pop(); fx.sparkle(n.x, n.y - 40, f, 10, 200); }, () => { flok(this, n.x, n.y - 50, pick(['bi', 'sommerfugl', 'mariehoene'] as const), 1, 8); },
        () => { sfx.grow(); void this.tween(n, { scale: s * 1.8 }, 0.35, ease.back).then(() => this.wait(1)).then(() => this.tween(n, { scale: s }, 0.4)); },
      ]);
    }
  }
  private sommerfugle() {
    for (let i = 0; i < 3; i++) { const c = PAL[COLORS[(i * 3 + 5) % 7]], n: Liv = liv(this, 'sommerfugl', (g, l) => butterfly(g, l.t + i, c), { x: 0, y: 0, z: 4.5, w: 80, h: 80 }, [() => { sfx.giggle(); fx.sparkle(n.x, n.y, c, 9, 200); }, () => { flok(this, n.x, n.y, 'sommerfugl', 3, 20); sfx.magic(); }, () => { fx.hearts(n.x, n.y, 4); sfx.coo(); }]), u = n.update!; n.update = (dt) => { u(dt); n.x = this.w * (0.2 + i * 0.3) + Math.sin(this.t * 0.7 + i * 2) * 90; n.y = this.h * 0.6 + Math.sin(this.t * 1.3 + i) * 50; n.rot = Math.sin(this.t + i) * 0.3; }; }
  }
  drawBack(g: G) {
    const { w, h, dag } = this;
    sprite2(g, 'ttlb', w, h, (q) => {
      q.save(); q.translate(0, -h * 0.02); hubBack2(q, w, h, dag.sne === 1);
      q.restore();
    });
  }
  /** Afspil-knappen: det eneste, der pulserer. */
  private knappen(g: G) {
    const s = 1.35 * (1 + Math.sin(this.t * 3) * 0.05 + Math.max(0, this.leg > 3 ? Math.sin(this.t * 6) * 0.05 : 0)); g.scale(s, s);
    if (this.leg > 3 || this.idle > 6) { g.save(); g.rotate(this.t * 0.6); for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.save(); g.translate(0, -80 - Math.sin(this.t * 4) * 5); starPath(g, 9); g.fillStyle = '#ffe27a'; g.fill(); g.restore(); } g.restore(); }
    sprite(g, 'play', 150, 150, (q) => { const c = path((p) => p.arc(0, 0, 58, 0, 7)); q.shadowColor = 'rgba(46,31,71,.3)'; q.shadowBlur = 14; q.shadowOffsetY = 7; fill(q, c, '#4fbf63'); q.shadowColor = 'transparent'; clay(q, c, '#4fbf63', -58, 58, 9); q.lineJoin = 'round'; q.lineWidth = 14; q.strokeStyle = q.fillStyle = '#fffaf0'; const t = path((p) => { p.moveTo(-14, -24); p.lineTo(26, 0); p.lineTo(-14, 24); p.closePath(); }); q.fill(t); q.stroke(t); }, 1.35);
    if (this.knap > 0) { g.globalAlpha *= this.knap * 0.5; fill(g, circle(0, 0, 58), light(PAL.green, 0.6)); }
  }
  step(dt: number) {
    this.a.step(dt); this.knap = Math.max(0, this.knap - dt * 2);
    if (this.finger) this.a.lookAt(this.finger.x - this.w / 2, this.finger.y - this.h * 0.7);
    super.step(dt); if (this.dag.sne === 1 && Math.random() < dt * 6) fx.emit({ x: rand(this.w, 380), y: -10, vx: rand(26, -6), vy: rand(80, 50), life: 11, size: rand(13, 7), color: '#ffffff', kind: 'snow', drag: 1 });
    if (this.idle > 7 && !this.leaving) { this.idle = 0; this.a.react('wave', 2.4); }
  }
  /** Første berøring åbner for lyden, så sangen og velkomsten kan høres, før verdenen kommer. */
  rawDown() { this.begin(); return true; }
  begin() {
    if (this.leaving) return; this.leaving = true;
    this.a.react('cheer', 4); fx.hearts(this.w / 2, this.h * 0.55, 8);
    void this.wait(0.35).then(() => this.after(say('hello'))).then(() => this.wait(0.2)).then(() => go(this.next, this.w / 2, this.h * 0.7));
  }
}
function sprite2(g: G, k: string, w: number, h: number, f: (q: G) => void) { g.save(); g.translate(w / 2, h / 2); sprite(g, k, w, h, (q) => { q.translate(-w / 2, -h / 2); f(q); }); g.restore(); }
function hubBack2(q: G, w: number, h: number, sne: boolean) { q.save(); q.beginPath(); q.rect(0, -50, w, h + 100); q.clip(); hubBack(q, w, h * 1.06, dayPart(), sne); q.restore(); }
export { sprite2 };
