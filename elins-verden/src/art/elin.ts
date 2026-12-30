import type { G } from '../engine/scene';
import type { Life } from './critters';
import { clamp, dark, lerp, light } from '../engine/util';
import { store } from '../store';
import { blinkAt, box, circle, clay, fill, gloss, line, oval, path, sprite } from './kit';
import { ansigt, arm, badering, fodder, hovedsprite, mine, naa, opstil, roer, stilling, vedHovedet, type Aerme, type Face, type Maal, type Rig } from './folk';

export type Pose = 'idle' | 'wave' | 'cheer' | 'point' | 'think' | 'sleep' | 'dance' | 'walk';

/** Fjeder: bløde overgange med et lille efterslæb, så kroppen føles levende. */
export class Fjeder {
  v = 0;
  constructor(public x: number, private k = 130, private c = 15) {}
  til(maal: number, dt: number) { const n = Math.max(1, Math.ceil(dt / 0.017)), h = dt / n; for (let i = 0; i < n; i++) { this.v += ((maal - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; } return this.x; }
}

/** Storesøsters mål: længere ben og krop end lillesøsterens og et mindre hoved. */
const M: Maal = { hip: -84, neck: -176, sx: 31, sy: -160, l1: 32, l2: 32, hand: 12, lx: 18, lw: 23, hs: 0.86 };
type Hale = { r: number; b: number };

/** Elin. Origo ved fødderne, ca. 310 høj. Farver fra store.hair, store.skin og store.dress. */
export class Elin {
  pose: Pose = 'idle'; t = Math.random() * 9;
  private want = { x: 0, y: 0 }; private look = { x: 0, y: 0 };
  private until = 0; private pt = 0; private last: Pose = 'idle'; private up = 0;
  private aL = new Fjeder(0.45); private eL = new Fjeder(-0.4); private aR = new Fjeder(0.45); private eR = new Fjeder(-0.4);
  private tilt = new Fjeder(0, 90, 11); private lean = new Fjeder(0, 90, 11); private dx = new Fjeder(0, 90, 13); private open = new Fjeder(0, 300, 30); private gang = new Fjeder(0, 80, 16);
  private hale = new Fjeder(0, 60, 5); private hale2 = new Fjeder(0, 38, 4);

  /** Munden styret udefra (0–1), når hun rapper. */
  mund: number | null = null;
  /** Kort reaktion, derefter tilbage til idle. */
  react(p: Pose, s = 1.4) { this.pose = this.last = p; this.pt = 0; this.until = this.t + s; }
  lookAt(dx: number, dy: number) { const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160); this.want = { x: (dx / d) * k, y: (dy / d) * k }; }

  step(dt: number) {
    this.t += dt; this.pt += dt;
    if (this.until && this.t > this.until) { this.pose = 'idle'; this.until = 0; }
    if (this.pose !== this.last) { this.last = this.pose; this.pt = 0; }
    const { t, pt } = this, S = Math.sin, k = 1 - Math.exp(-9 * dt);
    let L = [0.42 + S(t * 1.7) * 0.05, -0.4], R = [0.42 + S(t * 1.7 + 0.5) * 0.05, -0.4], up = 0, tilt = S(t * 0.9) * 0.025, lean = 0, dx = 0, open = 0, gang = 0, w = this.want;
    switch (this.pose) {
      case 'wave': R = [2.15, 0.35 + S(pt * 11) * 0.5]; tilt = 0.08; L = [0.95, -1.7]; break;
      case 'cheer': { const h = Math.abs(S(pt * 6.3)); up = h * 40; L = [2.35 + S(pt * 13) * 0.2, 0.15]; R = [2.35 - S(pt * 13) * 0.2, 0.15]; open = 0.85; break; }
      case 'point': R = [1.62 + S(pt * 5) * 0.06, -0.03]; L = [0.95, -1.7]; tilt = 0.05; w = { x: 1, y: w.y * 0.4 }; break;
      case 'think': { R = [0.3, -2.96 + S(pt * 4) * 0.04]; L = [0.95, -1.7]; tilt = -0.09; w = { x: -0.5, y: -0.9 }; break; }
      case 'sleep': tilt = 0.17 + S(t * 1.3) * 0.02; L = R = [0.28, -0.15]; break;
      // Vug på hvert andet slag (ca. 100 slag i minuttet); armene skiftes, og hofterne trækker hovedet med
      case 'dance': { const b = pt * 5.2, s = S(b); dx = s * 11; lean = s * 0.05; tilt = -s * 0.1; up = Math.abs(S(b)) * 7; L = [1.55 - s * 0.75, 0.75 + S(b * 2) * 0.35]; R = [1.55 + s * 0.75, 0.75 - S(b * 2) * 0.35]; open = 0.35 + 0.25 * S(b * 2); break; }
      case 'walk': { const s = S(pt * 8.5); gang = 1; L = [0.4 - s * 0.45, -0.4]; R = [0.4 + s * 0.45, -0.4]; up = Math.abs(s) * 6; lean = s * 0.03; tilt = s * 0.03; break; }
    }
    this.aL.til(L[0], dt); this.eL.til(L[1], dt); this.aR.til(R[0], dt); this.eR.til(R[1], dt);
    this.tilt.til(tilt, dt); this.lean.til(lean, dt); this.dx.til(dx, dt); if (this.mund !== null) { this.open.x = this.mund * 0.9; this.open.v = 0; } else this.open.til(open, dt); this.gang.til(gang, dt);
    const foer = this.up; this.up = this.pose === 'cheer' ? up : lerp(this.up, up, 1 - Math.exp(-16 * dt));
    // Hestehalen er et pendul, der hænger efter hovedet
    this.hale.til(-this.tilt.x * 1.6 - this.dx.v * 0.004 - this.lean.x + S(t * 1.6) * 0.03, dt); this.hale2.til(-clamp((this.up - foer) / Math.max(dt, 0.004) / 700, -0.5, 0.5), dt);
    this.look.x = lerp(this.look.x, w.x, k); this.look.y = lerp(this.look.y, w.y, k);
  }

  draw(g: G) {
    const { t, up } = this, cheer = this.pose === 'cheer', w = this.gang.x;
    const r: Rig = { t, mode: 'staa', b: Math.sin(t * 2.1) * 1.6, up, sq: cheer && up < 10 ? 0.07 * (1 - up / 10) : -up * 0.0012, aL: this.aL.x, eL: this.eL.x, aR: this.aR.x, eR: this.eR.x, tilt: this.tilt.x, lean: this.lean.x, sway: this.hale.x * 14 + this.dx.x * 0.35, ph: this.pt * 8.5, walk: clamp(w), turn: w * 0.75, dx: this.dx.x * 0.9 };
    const f: Face = this.pose === 'sleep' ? { look: { x: 0, y: 0 }, blink: 1, happy: false, open: 0 } : { look: this.look, blink: blinkAt(t), happy: cheer || (this.pose === 'dance' && Math.sin(this.pt * 1.3) > 0.2), open: clamp(this.open.x) };
    figur(g, r, f, { r: this.hale.x, b: this.hale2.x });
  }
}

/** Elin som figur i Legelandet, ca. 240 høj. sit: origo er sædet. water: origo er vandoverfladen. */
export function drawElin(g: G, l: Life) {
  const r = stilling(l, l.air ? 'helt' : 'gaa'), S = Math.sin;
  if (r.mode !== 'luft' && l.happy) { r.aL += 0.15; r.aR += 0.15; r.up *= 1.3; }
  if (r.mode === 'vand' && !l.happy) { [r.aL, r.eL] = naa(M, -1, -64, -132 + S(r.t * 2.2) * 3); [r.aR, r.eR] = naa(M, 1, 64, -132 - S(r.t * 2.2) * 3); }
  g.save(); g.scale(0.775, 0.775);
  figur(g, r, mine(l, r.turn), { r: S(r.t * 1.6) * 0.05 - r.tilt + S(r.ph) * 0.1 * r.walk + (r.mode === 'luft' ? 0.35 + S(r.t * 6) * 0.1 : 0), b: r.mode === 'luft' ? 0.1 + S(r.t * 6 + 1) * 0.1 : r.walk * 0.12 * S(r.ph * 2) }, l.air && !l.look);
  g.restore();
}

/** Nederdel og strømper, der altid står til trøjen. */
const PAR: Record<string, string> = { '#ff9a3d': '#3f9cf0' };
function figur(g: G, r: Rig, f: Face, hale: Hale, frem = false) {
  const { skin, hair, dress } = store, rok = PAR[dress] ?? '#ffcb3a', flyver = r.mode === 'luft';
  const a: Aerme = { skin, c: dress, len: 0.37, sw: 24, w: 18, reach: flyver ? 0.75 : 0.32 };
  if (r.mode === 'vand') badering(g, r.t, 66, '#ff8fba', true);
  g.save(); opstil(g, M, r, 74);
  if (flyver) { g.translate(0, -140); g.rotate(1.02 + Math.sin(r.t * 1.8) * 0.05); g.translate(0, 140); r.tilt = -0.7; if (frem) f.look = { x: 0.5, y: -0.3 }; }
  vedHovedet(g, M, r, () => { hestehale(g, hair, hale); hovedsprite(g, 'el-bag' + hair, [76, -138, 6], (q) => clay(q, oval(0, -66, 70, 68), dark(hair, 0.1), -134, 2, 5)); });
  if (r.mode !== 'vand') benene(g, r, skin, dress, flyver);
  g.save(); g.translate(r.dx * 0.5, 0); g.rotate(-r.dx * 0.002);
  kroppen(g, r, skin, dress, rok);
  const oppe = (v: number) => v > 1.35;
  if (!oppe(r.aL)) arm(g, M, -1, r.aL, r.eL, a);
  const hage = r.eR < -2; // hånden ved hagen er foran ansigtet
  if (!oppe(r.aR) && !hage) arm(g, M, 1, r.aR, r.eR, a);
  g.restore();
  vedHovedet(g, M, r, () => hovedet(g, r, f, skin, hair));
  g.save(); g.translate(r.dx * 0.5, 0); g.rotate(-r.dx * 0.002);
  if (oppe(r.aL)) arm(g, M, -1, r.aL, r.eL, a);
  if (oppe(r.aR) || hage) arm(g, M, 1, r.aR, r.eR, a);
  g.restore(); g.restore();
  if (r.mode === 'vand') badering(g, r.t, 66, '#ff8fba', false);
}

function hestehale(g: G, hair: string, h: Hale) {
  g.save(); g.translate(10, -132); g.rotate(h.r);
  const b = h.b * 60, p = path((q) => {
    q.moveTo(-16, 8); q.bezierCurveTo(-14, -48 - b * 0.3, 60, -62 - b * 0.6, 90, -14 - b * 0.4); q.bezierCurveTo(112, 22 - b * 0.4, 106, 74 - b, 122, 104 - b * 1.3);
    q.bezierCurveTo(106, 116 - b * 1.3, 84, 116 - b * 1.2, 72, 100 - b); q.bezierCurveTo(74, 60 - b * 0.7, 62, 26, 18, 12); q.closePath();
  });
  clay(g, p, hair, -50, 112, 6);
  g.save(); g.clip(p); line(g, dark(hair, 0.18), 4, (q) => { q.moveTo(8, -8); q.bezierCurveTo(50, -30, 82, 0, 88, 50 - b * 0.7); q.quadraticCurveTo(90, 80 - b, 102, 106 - b); q.moveTo(30, 4); q.bezierCurveTo(58, 8, 74, 36, 78, 74 - b); }); g.restore();
  gloss(g, 52, -32 - b * 0.4, 20, 6, 0.32, 0.32);
  g.restore();
}
function benene(g: G, r: Rig, skin: string, dress: string, flyver: boolean) {
  const st = light(dress, 0.45);
  for (const b of fodder(M, r)) {
    const x = flyver ? b.s * 12 + Math.sin(r.t * 7 + b.s) * 3 : b.x + r.dx * 0.12, y = flyver ? -16 : b.y - 13, kx = flyver ? x : b.kx + r.dx * 0.3, ky = flyver ? -46 : b.ky, hx = b.hx + r.dx * 0.5;
    const ben = (q: G) => { q.moveTo(hx, b.hy); q.quadraticCurveTo(kx, ky, x, y); };
    roer(g, skin, M.lw - 2, ben);
    // Knælange strømpebukser: den øverste del af samme kurve
    const u = 0.62, ax = lerp(hx, kx, u), ay = lerp(b.hy, ky, u), px = lerp(ax, lerp(kx, x, u), u), py = lerp(ay, lerp(ky, y, u), u);
    roer(g, st, M.lw + 2, (q) => { q.moveTo(hx, b.hy); q.quadraticCurveTo(ax, ay, px, py); });
    g.save(); g.translate(x, y); g.rotate(flyver ? b.s * 0.1 : b.r); const d = r.walk > 0.2 ? 1 : b.s;
    clay(g, box(-13, -13, 26, 13, 5), '#fffaf0', -13, 0, 2);
    if (flyver) { clay(g, path((p) => { p.moveTo(-14, -4); p.lineTo(14, -4); p.bezierCurveTo(16, 18, 10, 34, 0, 34); p.bezierCurveTo(-10, 34, -16, 18, -14, -4); }), '#ff5a5f', -4, 34, 3); fill(g, oval(0, 27, 9, 7), '#fffaf0'); }
    else {
      clay(g, path((p) => { p.moveTo(-14 * 1, -5); p.lineTo(14, -5); p.bezierCurveTo(d > 0 ? 24 : 17, -4, d > 0 ? 32 : 17, 2, d > 0 ? 31 : 16, 12); p.lineTo(d > 0 ? -16 : -31, 12); p.bezierCurveTo(d > 0 ? -17 : -32, 2, d > 0 ? -17 : -24, -4, -14, -5); }), '#ff5a5f', -6, 12, 3);
      clay(g, box(d > 0 ? -17 : -33, 8, 50, 8, 4), '#fffaf0', 8, 16, 2); fill(g, path((p) => p.ellipse(d * 23, 7, 8.5, 6.5, 0, Math.PI, 0)), '#fffaf0');
      line(g, '#fffaf0', 3, (q) => { q.moveTo(d * 1, -2); q.lineTo(d * 9, 1); q.moveTo(d * 5, -5); q.lineTo(d * 13, -1); });
    }
    g.restore();
  }
}
function kroppen(g: G, r: Rig, skin: string, dress: string, rok: string) {
  const sid = r.mode === 'sid', x = r.sway * 0.9, b = r.b, hy = sid ? -68 : -58, hw = sid ? 54 : 53;
  clay(g, box(-11, -186 - b, 22, 24, 9), skin, -186, -162, 1);
  // Nederdel med læg
  const s = path((p) => { p.moveTo(-32, -112); p.bezierCurveTo(-38, -92, -hw + x, -78, -hw + x, hy); for (let i = 0; i < 4; i++) { const u = -hw + x + (i * hw) / 2; p.quadraticCurveTo(u + hw / 4, hy + 13, u + hw / 2, hy + (i < 3 ? 3 : 0)); } p.bezierCurveTo(hw + x, -78, 38, -92, 32, -112); p.closePath(); });
  clay(g, s, rok, -112, hy + 8, 5);
  g.save(); g.clip(s); line(g, dark(rok, 0.16), 3.5, (q) => { for (const k of [-0.5, 0, 0.5]) { q.moveTo(k * 40, -100); q.quadraticCurveTo(k * 46, -80, k * hw + x, hy + 4); } }); g.restore();
  // T-shirt
  const t = path((p) => { p.moveTo(-17, -176 - b); p.quadraticCurveTo(-33, -174 - b, -37, -160 - b); p.bezierCurveTo(-33, -140, -34, -122, -37, -103); p.quadraticCurveTo(0, -94, 37, -103); p.bezierCurveTo(34, -122, 33, -140, 37, -160 - b); p.quadraticCurveTo(33, -174 - b, 17, -176 - b); p.quadraticCurveTo(0, -160 - b, -17, -176 - b); });
  clay(g, t, dress, -176, -98, 6);
  line(g, light(dress, 0.5), 4.5, (q) => { q.moveTo(-17, -174 - b); q.quadraticCurveTo(0, -159 - b, 17, -174 - b); });
  g.save(); g.translate(1, -130 - b * 0.5); sprite(g, 'el-pony' + dress, 70, 70, ponyprint, 1.4); g.restore();
}
/** Ponyhovedet på trøjen. */
function ponyprint(g: G) {
  g.scale(1.06, 1.06);
  fill(g, path((p) => { p.moveTo(-15, 23); p.bezierCurveTo(-19, 4, -14, -13, -1, -17); p.lineTo(2, -27); p.lineTo(9, -16); p.bezierCurveTo(16, -12, 20, -2, 24, 5); p.bezierCurveTo(26, 13, 17, 17, 11, 12); p.bezierCurveTo(6, 11, 5, 16, 8, 23); p.closePath(); }), '#fffaf0');
  fill(g, path((p) => { p.moveTo(4, -21); p.bezierCurveTo(-8, -26, -16, -18, -15, -12); p.bezierCurveTo(-24, -10, -24, 0, -19, 3); p.bezierCurveTo(-27, 8, -25, 19, -17, 23); p.lineTo(-7, 23); p.bezierCurveTo(-12, 6, -6, -6, 3, -10); p.closePath(); }), '#ff8fba');
  fill(g, circle(8, -4, 2.7), '#3b2f4a'); fill(g, circle(19, 7, 1.5), '#c79a86');
}
function hovedet(g: G, r: Rig, f: Face, skin: string, hair: string) {
  ansigt(g, f, { skin, brow: dark(hair, 0.18), turn: r.turn, freckles: true, gap: true });
  // Skilning i siden, pandehår i ét sving og en løs lok ved hvert øre
  hovedsprite(g, 'el-for' + hair, [84, -132, -24], (g) => {
    const p = path((q) => {
      q.moveTo(-67, -30); q.bezierCurveTo(-88, -146, 88, -146, 67, -30); q.bezierCurveTo(63, -52, 60, -66, 50, -78);
      q.bezierCurveTo(38, -82, 32, -88, 28, -98); q.bezierCurveTo(8, -78, -26, -74, -49, -82); q.bezierCurveTo(-59, -68, -62, -46, -67, -30);
    });
    clay(g, p, hair, -128, -30, 5);
    line(g, dark(hair, 0.18), 3.6, (q) => { q.moveTo(26, -100); q.quadraticCurveTo(20, -118, 14, -126); q.moveTo(8, -94); q.quadraticCurveTo(-22, -90, -44, -97); q.moveTo(44, -94); q.quadraticCurveTo(50, -92, 56, -82); });
    gloss(g, -26, -110, 20, 6, -0.35, 0.32);
  });
  // Elastikken i regnbuefarver
  g.save(); g.translate(10, -133); g.rotate(0.16 + r.sway * 0.004);
  sprite(g, 'el-elastik', 80, 50, (q) => { const c = ['#ff6258', '#ff9a3d', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf']; c.forEach((k, i) => { const x = -25 + i * 10, h = 12 - Math.abs(i - 2.5) * 0.9; clay(q, box(x - 6.5, -h, 13, h * 2, 6.5), k, -h, h, 2.5); }); }, 1.4);
  g.restore();
}
