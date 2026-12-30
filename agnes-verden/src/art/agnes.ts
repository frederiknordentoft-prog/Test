import type { G } from '../engine/scene';
import { TAU, dark, lerp, light } from '../engine/util';
import { speaking } from '../engine/audio';
import { store } from '../store';
import { blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, shadow } from './kit';
import { starPath } from '../engine/particles';

export type Pose = 'idle' | 'wave' | 'cheer' | 'point' | 'think' | 'sleep';
export type Wear = 'regnjakke' | 'gummistovler' | 'regnhat' | 'vinterjakke' | 'hue' | 'halstorklaede' | 'vinterstovler' | 'solhat' | 'solbriller' | 'sommerkjole' | 'sandaler';
export const SLOT: Record<Wear, 'torso' | 'feet' | 'head' | 'neck' | 'eyes'> = {
  regnjakke: 'torso', vinterjakke: 'torso', sommerkjole: 'torso', gummistovler: 'feet', vinterstovler: 'feet', sandaler: 'feet',
  regnhat: 'head', hue: 'head', solhat: 'head', halstorklaede: 'neck', solbriller: 'eyes',
};
export type Outfit = Partial<Record<'torso' | 'feet' | 'head' | 'neck' | 'eyes', Wear>>;

/** Agnes. Origo ved fødderne, ca. 300 høj. Al bevægelse er fjedre, så poser glider ind i hinanden. */
export class Agnes {
  pose: Pose = 'idle';
  t = Math.random() * 9;
  look = { x: 0, y: 0 };
  protected want = { x: 0, y: 0 };
  protected aL = 0.25; protected aR = 0.25; protected hop = 0; protected open = 0; protected tilt = 0;
  protected until = 0;
  outfit: Outfit = {};
  /** Åben mund: over 0 gaber hun så meget (0–1), fx efter mad. */
  gab = 0;
  underwear = false;

  /** Kort reaktion, derefter tilbage til idle. */
  react(p: Pose, s = 1.4) { this.pose = p; this.until = this.t + s; }
  lookAt(dx: number, dy: number) { const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160); this.want = { x: (dx / d) * k, y: (dy / d) * k }; }
  step(dt: number) {
    this.t += dt;
    if (this.until && this.t > this.until) { this.pose = 'idle'; this.until = 0; }
    const k = 1 - Math.exp(-9 * dt), t = this.t;
    let L = 0.28 + Math.sin(t * 1.7) * 0.04, R = 0.28 + Math.sin(t * 1.7 + 0.4) * 0.04, hop = 0, tilt = Math.sin(t * 0.9) * 0.02;
    if (this.pose === 'wave') { R = 2.2 + Math.sin(t * 11) * 0.3; tilt = 0.05; }
    if (this.pose === 'cheer') { L = 2.25 + Math.sin(t * 13) * 0.2; R = 2.25 - Math.sin(t * 13) * 0.2; hop = Math.abs(Math.sin(t * 6.5)) * 34; }
    if (this.pose === 'point') { R = 1.62 + Math.sin(t * 5) * 0.05; tilt = 0.04; }
    if (this.pose === 'think') { tilt = -0.1; }
    if (this.pose === 'sleep') { L = R = 0.2; tilt = 0.12 + Math.sin(t) * 0.02; }
    this.aL = lerp(this.aL, L, k); this.aR = lerp(this.aR, R, k); this.tilt = lerp(this.tilt, tilt, k);
    this.hop = this.pose === 'cheer' ? hop : lerp(this.hop, 0, k);
    this.look.x = lerp(this.look.x, this.want.x, k); this.look.y = lerp(this.look.y, this.want.y, k);
    const talk = this.gab > 0 ? this.gab : speaking ? 0.25 + 0.5 * Math.abs(Math.sin(t * 13) * Math.sin(t * 7.3 + 1)) : this.pose === 'cheer' ? 0.85 : 0;
    this.open = lerp(this.open, talk, 1 - Math.exp(-22 * dt));
  }

  draw(g: G) {
    const { t, hop } = this, o = this.outfit;
    const breathe = Math.sin(t * 2.1) * 1.6, up = -hop;
    const skin = store.skin, hair = store.hair, dress = store.dress;
    shadow(g, 0, 2, 74 - hop * 0.5, 0.22 - hop * 0.002);
    g.save(); g.translate(0, up);
    if (hop > 0) g.scale(1 - hop * 0.0012, 1 + hop * 0.0016);

    // Rottehaler bag hovedet
    const sway = Math.sin(t * 2.3) * 0.05 + this.tilt * 0.8 - hop * 0.012;
    for (const s of [-1, 1]) {
      g.save(); g.translate(s * 62, -212); g.rotate(s * (0.42 + sway * s) );
      const p = path((q) => { q.moveTo(-8 * s, -14); q.bezierCurveTo(s * 40, -26, s * 46, 40, s * 12, 72); q.bezierCurveTo(s * 2, 52, -s * 12, 22, -8 * s, -14); });
      clay(g, p, hair, -20, 72, 5); g.restore();
    }
    // Ben
    for (const s of [-1, 1]) {
      const x = s * 21;
      clay(g, box(x - 12, -62, 24, 56, 11), o.torso === 'vinterjakke' ? '#4f6fb5' : skin, -62, -6, 3);
      this.foot(g, x, s, o.feet);
    }
    // Venstre arm bag kroppen
    if (this.aL < 1.3) this.arm(g, -1, this.aL, skin, o);
    this.torso(g, breathe, dress, o);
    if (this.aR < 1.3) this.arm(g, 1, this.aR, skin, o);
    if (o.neck) this.scarf(g);

    // Hoved
    g.save(); g.translate(0, -148 - breathe); g.rotate(this.tilt);
    this.head(g, skin, hair, o);
    g.restore();
    // Løftede arme ligger foran hovedet, ellers forsvinder de bag håret
    if (this.aL >= 1.3) this.arm(g, -1, this.aL, skin, o);
    if (this.aR >= 1.3) this.arm(g, 1, this.aR, skin, o);
    g.restore();
  }

  protected foot(g: G, x: number, s: number, w?: Wear, empty = false) {
    if (w === 'gummistovler' || w === 'vinterstovler') {
      const c = w === 'gummistovler' ? '#ffcb3a' : '#b0744c';
      const q = s; // én sammenhængende kontur: skaft + snude
      clay(g, path((p) => { p.moveTo(x - 16, -48); p.lineTo(x + 16, -48); p.lineTo(x + 16, -20); p.quadraticCurveTo(x + (q > 0 ? 33 : 18), -17, x + (q > 0 ? 32 : 17), -5); p.quadraticCurveTo(x + (q > 0 ? 31 : 16), 4, x + 8, 4); p.lineTo(x - 8, 4); p.quadraticCurveTo(x - (q > 0 ? 16 : 31), 4, x - (q > 0 ? 17 : 32), -5); p.quadraticCurveTo(x - (q > 0 ? 18 : 33), -17, x - 16, -20); p.closePath(); }), c, -48, 5, 4);
      if (w === 'vinterstovler') clay(g, box(x - 20, -54, 39, 15, 8), '#fff6e6', -54, -39, 2);
      else fill(g, box(x - 17, -40, 33, 6, 3), 'rgba(255,255,255,.5)');
    } else if (w === 'sandaler') {
      clay(g, oval(x + s * 5, -5, 22, 9), '#c98a55', -14, 4, 2);
      if (!empty) clay(g, oval(x + s * 4, -11, 17, 10), store.skin, -20, -2, 2);
      line(g, '#ff8fba', 6, (c) => { c.moveTo(x - 9 + s * 5, -13); c.quadraticCurveTo(x + s * 5, -25, x + 11 + s * 5, -12); });
    } else if (this.underwear) clay(g, oval(x + s * 5, -8, 20, 11), store.skin, -19, 3, 2);
    else { clay(g, oval(x + s * 6, -8, 23, 13), '#e2504e', -21, 5, 3); fill(g, box(x - 12, -26, 24, 10, 4), '#fffaf0'); }
  }

  protected torso(g: G, b: number, dress: string, o: Outfit) {
    const w = o.torso;
    if (!w) {
      if (this.underwear) {
        clay(g, path((p) => { p.moveTo(-28, -142); p.quadraticCurveTo(-36, -80, -34, -52); p.quadraticCurveTo(0, -40, 34, -52); p.quadraticCurveTo(36, -80, 28, -142); p.closePath(); }), '#fffaf0', -145 - b, -42, 5);
        g.save(); g.translate(0, -92); g.beginPath(); starPath(g, 9); g.fillStyle = '#ff8fba'; g.fill(); g.restore();
        return;
      }
      const p = path((q) => { q.moveTo(-27, -146 - b); q.bezierCurveTo(-36, -110, -58, -74, -60, -52); q.quadraticCurveTo(0, -34, 60, -52); q.bezierCurveTo(58, -74, 36, -110, 27, -146 - b); q.closePath(); });
      clay(g, p, dress, -148, -40, 7);
      g.save(); g.clip(p);
      g.fillStyle = light(dress, 0.55);
      for (const [x, y] of [[-30, -72], [-4, -88], [24, -70], [4, -58], [-14, -112], [18, -106], [44, -56], [-46, -54]]) { g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.fill(); }
      g.restore();
      fill(g, path((q) => { q.ellipse(-13, -141 - b, 15, 9, 0.25, 0, TAU); q.ellipse(13, -141 - b, 15, 9, -0.25, 0, TAU); }), '#fffaf0');
      return;
    }
    if (w === 'sommerkjole') {
      const p = path((q) => { q.moveTo(-24, -140); q.bezierCurveTo(-34, -108, -64, -70, -66, -50); q.quadraticCurveTo(-44, -40, -22, -49); q.quadraticCurveTo(0, -38, 22, -49); q.quadraticCurveTo(44, -40, 66, -50); q.bezierCurveTo(64, -70, 34, -108, 24, -140); q.closePath(); });
      line(g, '#ffcb3a', 8, (c) => { c.moveTo(-18, -138); c.lineTo(-16, -152); c.moveTo(18, -138); c.lineTo(16, -152); });
      clay(g, p, '#ffcb3a', -142, -40, 6);
      for (const [x, y] of [[-28, -76], [4, -96], [30, -72], [0, -62]]) { for (let i = 0; i < 5; i++) fill(g, circle(x + Math.cos(i * 1.257) * 6, y + Math.sin(i * 1.257) * 6, 4.4), '#fffaf0'); fill(g, circle(x, y, 3.6), '#ff9a3d'); }
      return;
    }
    const c = w === 'regnjakke' ? '#ffcb3a' : '#5b86e0', puffy = w === 'vinterjakke';
    clay(g, box(-46, -146 - b, 92, 98, [30, 30, 24, 24]), c, -146, -46, 8);
    if (puffy) for (const y of [-116, -88, -64]) line(g, dark(c, 0.18), 3.5, (q) => { q.moveTo(-44, y); q.quadraticCurveTo(0, y + 9, 44, y); });
    line(g, puffy ? '#fff6e6' : '#fffaf0', 5, (q) => { q.moveTo(0, -138); q.lineTo(0, -52); });
    if (!puffy) for (const y of [-118, -92, -66]) clay(g, circle(10, y, 6), '#e2504e', y - 6, y + 6, 1);
    clay(g, box(-32, -152 - b, 64, 18, 9), puffy ? '#fff6e6' : '#f2b41f', -152, -134, 2);
  }

  protected arm(g: G, s: number, a: number, skin: string | null, o: Outfit) {
    const w = o.torso, jacket = w === 'regnjakke' || w === 'vinterjakke';
    const sleeve = jacket ? (w === 'regnjakke' ? '#ffcb3a' : '#5b86e0') : w === 'sommerkjole' || (this.underwear && !w) ? skin! : store.dress;
    const up = Math.min(1, Math.max(0, a - 1) / 0.6);
    g.save(); g.translate(s * (30 + up * 14), -132 - up * 4); g.rotate(-s * a); g.scale(1, 1 + up * 0.25);
    if (skin) clay(g, box(-10, -6, 20, 66, 10), skin, -6, 60, 3);
    clay(g, box(jacket ? -14 : -12, -10, jacket ? 28 : 24, jacket ? 54 : 30, 13), sleeve, -10, jacket ? 44 : 20, 3);
    if (skin) clay(g, circle(0, 60, 12.5), w === 'vinterjakke' ? '#e2504e' : skin, 48, 72, 2);
    g.restore();
  }

  protected scarf(g: G) {
    clay(g, box(14, -146, 23, 62, 9), '#e2504e', -146, -84, 3);
    for (const y of [-116, -98]) fill(g, box(14, y, 23, 7, 2), '#fff6e6');
    clay(g, box(-42, -160, 84, 28, 14), '#e2504e', -160, -132, 4);
    for (const x of [-26, -4, 18]) fill(g, box(x, -159, 8, 26, 3), 'rgba(255,246,230,.9)');
  }

  protected head(g: G, skin: string, hair: string, o: Outfit) {
    const f = this.pose === 'sleep' ? { blink: 1 } : { look: this.look, blink: blinkAt(this.t), happy: this.pose === 'cheer' };
    // Baghår, ører, ansigt
    clay(g, oval(0, -66, 73, 72), hair, -138, 6, 6);
    for (const s of [-1, 1]) clay(g, oval(s * 66, -50, 12, 15), skin, -65, -35, 2);
    const face = path((p) => { p.moveTo(-64, -62); p.bezierCurveTo(-66, -14, -34, 5, 0, 5); p.bezierCurveTo(34, 5, 66, -14, 64, -62); p.bezierCurveTo(60, -118, -60, -118, -64, -62); });
    clay(g, face, skin, -112, 6, 4);
    cheeks(g, 0, -28, 84, 19);
    const lx = this.look.x * 4, ly = this.look.y * 3;
    eyes(g, lx, -48 + ly, 52, 10.5, f);
    if (this.pose !== 'cheer') for (const s of [-1, 1]) line(g, dark(hair, 0.15), 4, (c) => { c.moveTo(lx + s * 18, -70 + ly); c.quadraticCurveTo(lx + s * 27, -75 + ly, lx + s * 35, -69 + ly); });
    line(g, dark(skin, 0.22), 3.6, (c) => { c.moveTo(lx * 1.4 - 4, -32 + ly); c.quadraticCurveTo(lx * 1.4, -28 + ly, lx * 1.4 + 4, -32 + ly); });
    mouth(g, lx, -19 + ly, 25, this.open);
    // Pandehår
    clay(g, path((p) => {
      p.moveTo(-70, -52); p.bezierCurveTo(-82, -148, 82, -148, 70, -52);
      p.bezierCurveTo(62, -74, 52, -84, 40, -88); p.bezierCurveTo(30, -76, 12, -74, 2, -86);
      p.bezierCurveTo(-10, -72, -34, -72, -44, -86); p.bezierCurveTo(-56, -80, -64, -70, -70, -52);
    }), hair, -128, -52, 5);
    gloss(g, -22, -108, 22, 7, -0.28, 0.28);
    if (!o.head) for (const s of [-1, 1]) this.bow(g, s * 66, -92, s);
    if (o.eyes) glasses(g, lx, -46 + ly, 27);
    if (o.head) hat(g, o.head);
  }
  protected bow(g: G, x: number, y: number, s: number) {
    g.save(); g.translate(x, y); g.rotate(s * 0.35);
    for (const q of [-1, 1]) clay(g, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(q * 10, -20, q * 28, -18, q * 25, 0); p.bezierCurveTo(q * 28, 18, q * 10, 20, 0, 0); }), store.dress, -16, 16, 3);
    clay(g, circle(0, 0, 7), light(store.dress, 0.25), -7, 7, 1);
    g.restore();
  }
}

function hat(g: G, w: Wear) {
  if (w === 'hue') {
    clay(g, path((p) => { p.moveTo(-74, -82); p.bezierCurveTo(-72, -164, 72, -164, 74, -82); p.closePath(); }), '#e2504e', -146, -80, 5);
    clay(g, box(-80, -98, 160, 30, 15), '#fff6e6', -98, -68, 4);
    for (let i = -3; i <= 3; i++) line(g, 'rgba(59,47,74,.12)', 3, (c) => { c.moveTo(i * 21, -92); c.lineTo(i * 21, -74); });
    clay(g, circle(0, -150, 19), '#fff6e6', -169, -131, 4);
  } else if (w === 'regnhat') {
    clay(g, path((p) => { p.moveTo(-62, -88); p.bezierCurveTo(-58, -160, 58, -160, 62, -88); p.closePath(); }), '#ffcb3a', -145, -86, 5);
    clay(g, path((p) => { p.moveTo(-92, -74); p.quadraticCurveTo(0, -112, 92, -74); p.quadraticCurveTo(84, -60, 62, -68); p.quadraticCurveTo(0, -92, -62, -68); p.quadraticCurveTo(-84, -60, -92, -74); }), '#f2b41f', -100, -62, 4);
  } else if (w === 'solhat') {
    clay(g, oval(0, -88, 104, 24), '#f3d38b', -112, -64, 5);
    clay(g, path((p) => { p.moveTo(-58, -92); p.bezierCurveTo(-54, -156, 54, -156, 58, -92); p.quadraticCurveTo(0, -78, -58, -92); }), '#f8dfa4', -142, -84, 4);
    line(g, '#ff8fba', 13, (c) => { c.moveTo(-56, -98); c.quadraticCurveTo(0, -83, 56, -98); });
  }
}
function glasses(g: G, x: number, y: number, gap: number) {
  line(g, '#ff6258', 6, (c) => { c.moveTo(-62, y - 6); c.lineTo(62, y - 6); });
  for (const s of [-1, 1]) {
    clay(g, circle(x + s * gap, y, 24), '#ff6258', y - 24, y + 24, 2);
    fill(g, circle(x + s * gap, y, 17.5), '#4a3a63');
    gloss(g, x + s * gap - 6, y - 7, 6, 3.5, -0.6, 0.6);
  }
}

const HAT_Y: Partial<Record<Wear, number>> = { hue: 116, regnhat: 104, solhat: 104 };
/** Et stykke tøj alene, centreret om (0,0), ca. 130 stort. */
export function drawWear(g: G, w: Wear) {
  const a = new Agnes() as any, slot = SLOT[w], o: Outfit = { [slot]: w };
  if (slot === 'torso') {
    const arms = w !== 'sommerkjole';
    g.scale(1.12, 1.12); g.translate(0, 98);
    if (arms) a.arm(g, -1, 0.35, null, o);
    a.torso(g, 0, store.dress, o);
    if (arms) a.arm(g, 1, 0.35, null, o);
  } else if (slot === 'feet') { g.scale(1.55, 1.55); g.translate(0, 24); a.foot(g, -26, -1, w, true); a.foot(g, 26, 1, w, true); }
  else if (slot === 'neck') { g.scale(1.45, 1.45); g.translate(0, 122); a.scarf(g); }
  else if (slot === 'eyes') { g.scale(1.25, 1.25); glasses(g, 0, 0, 28); }
  else { g.scale(w === 'solhat' ? 0.78 : 0.95, w === 'solhat' ? 0.78 : 0.95); g.translate(0, HAT_Y[w]!); hat(g, w); }
}
