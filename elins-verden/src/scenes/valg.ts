import { Scene, type G, type Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, box, clay, fill, live, shadow, sprite } from '../art/kit';
import { Dryp } from '../art/dryp';
import { button, sprite2 } from '../art/places';
import { gameBack } from '../art/backs';
import { say, sfx, speaking } from '../engine/audio';
import { TAU, ease } from '../engine/util';
import { store, type GameId } from '../store';
import { LEGE, type Leg } from '../lege';
import { go } from '../app';
import { nav } from '../nav';

const KORT = 300, KANT: Record<GameId, string> = { rim: '#6cc4ef', lyd: '#ff9a3d', skriv: '#9b6bdf', tal: '#4fbf63', killing: '#ff8a4a', perler: '#ff8fba', vej: '#35c3b4', helt: '#3f9cf0', venner: '#4fbf63', pusle: '#35b5c9' };

/** Vælgeren: stedets spil som billeder. Dryp siger, hvad de hedder, men hun kan trykke med det samme. */
export class Valg extends Scene {
  private dryp = new Dryp(); private kort: Node[] = []; private gaar = false;
  constructor(w: number, h: number, private sted: GameId) { super(w, h); }
  enter() {
    this.name = 'valg'; const { w, h } = this, L = LEGE[this.sted], n = L.length, cy = h * 0.46;
    const s = Math.min(1.06, (w - 90) / (n * (KORT + 44))), dx = (KORT + 44) * s;
    const home = this.add((g) => sprite(g, 'btnhome' + PAL.purple, 140, 140, (q) => button(q, 'home', PAL.purple)), { x: 72, y: 72, z: 900, hitW: 116, hitH: 116, tag: 'btn-home' });
    home.onDown = () => sfx.tap(); home.onTap = () => go(nav.hub, 72, 72);
    const host = this.add((g) => live(g, 'vaert', 470, 400, (q) => { q.translate(0, 150); this.dryp.draw(q); }), { x: 118, y: h - 180, z: 50, scale: 0.86, hitW: 180, hitH: 300, tag: 'host' });
    host.onDown = () => { this.dryp.react('wave', 1.2); void this.navne(); };
    L.forEach((l, i) => {
      const k = this.add((g) => this.tegn(g, l, i), { x: w / 2 + (i - (n - 1) / 2) * dx, y: cy, z: 10 + i, scale: 0, hitW: KORT, hitH: KORT + 30, tag: 'kort:' + l.id });
      k.update = () => { k.rot = Math.sin(this.t * 0.9 + i * 2.1) * 0.014; };
      k.onDown = () => sfx.pick(); k.onTap = () => this.vaelg(k, l);
      this.kort.push(k); void this.tween(k, { scale: s }, 0.45, ease.back, 0.08 + i * 0.1);
    });
    this.dryp.react('point', 2.5); void this.start();
  }
  private async start() { await this.wait(0.5); for (let i = 0; i < 45 && speaking; i++) await this.wait(0.1); if (!this.gaar) await this.navne(); }
  /** "Hvad vil du lege?", og så hvert spil, mens kortet hopper. */
  private async navne() {
    await this.after(say('valg.hvad')); if (speaking) return;
    for (const [i, l] of LEGE[this.sted].entries()) { if (this.gaar) return; this.kort[i].poke(5); await this.after(say(l.navn)); if (speaking) return; await this.wait(0.12); }
  }
  private vaelg(k: Node, l: Leg) {
    if (this.gaar) return; this.gaar = true; sfx.yes(1); fx.sparkle(k.x, k.y, KANT[this.sted], 14, 300); this.dryp.react('cheer', 2); void say(l.navn);
    for (const o of this.kort) if (o !== k) void this.tween(o, { alpha: 0.25, scale: o.scale * 0.9 }, 0.3); else { k.z = 60; void this.tween(k, { scale: k.scale * 1.12 }, 0.35, ease.back); }
    void this.wait(0.5).then(() => go(nav.game(l.id), k.x, k.y));
  }
  private tegn(g: G, l: Leg, i: number) {
    const c = KANT[this.sted], R = KORT / 2, r = R - 15;
    sprite(g, 'vkort' + this.sted, KORT + 60, KORT + 80, (q) => { shadow(q, 0, R + 12, R * 0.86, 0.2); clay(q, box(-R, -R, KORT, KORT, 46), c, -R, R, 9); fill(q, box(-r, -r, r * 2, r * 2, 34), '#fffaf0'); fill(q, box(-r, -r, r * 2, r * 2, 34), c + '2e'); });
    live(g, 'vk' + l.id, r * 2 + 4, r * 2 + 4, (q) => { q.save(); q.beginPath(); q.roundRect(-r, -r, r * 2, r * 2, 34); q.clip(); l.kort(q, this.t + i * 1.3); q.restore(); });
    // Et spil, hun ikke har prøvet, har en stjerne på hjørnet
    if (!store.plays[l.id]) { g.save(); g.translate(R - 14, -R + 14); g.rotate(Math.sin(this.t * 2 + i) * 0.2); const p = 1 + Math.sin(this.t * 3.4 + i) * 0.07; g.scale(p, p); sprite(g, 'vstjerne', 100, 100, (q) => { q.beginPath(); starPath(q, 40, 0.55); q.fillStyle = '#fffaf0'; q.fill(); q.beginPath(); starPath(q, 31, 0.55); q.fillStyle = '#ffcb3a'; q.fill(); }); g.restore(); }
  }
  step(dt: number) { super.step(dt); this.dryp.step(dt); const f = this.finger; this.dryp.lookAt(f && this.t - f.t < 2.5 ? f.x - 118 : 260, f && this.t - f.t < 2.5 ? f.y - this.h + 260 : -170 + Math.sin(this.t * 0.4 * TAU) * 6); if (this.idle > 14 && !this.gaar && !speaking) { this.idle = 0; void this.navne(); } }
  drawBack(g: G) { sprite2(g, 'bg' + this.sted, this.w, this.h, (q) => gameBack(q, this.sted, this.w, this.h)); }
}
