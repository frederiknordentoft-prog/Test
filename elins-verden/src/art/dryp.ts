import type { G } from '../engine/scene';
import type { Life } from './critters';
import { speaker, speaking } from '../engine/audio';
import { TAU, clamp, ease, lerp, light } from '../engine/util';
import { INK, blinkAt, box, cheeks, circle, clay, eyes, fill, line, oval, path, shadow, sprite } from './kit';
import { badering, buler, mund, naa, roer, type Maal } from './folk';
import { Fjeder } from './elin';

export type DrypPose = 'idle' | 'wave' | 'cheer' | 'point' | 'think' | 'sleep' | 'dance' | 'head' | 'nose';

const SNE = '#edf5ff', KVIST = '#8f6246', HUE = '#8a5ed6', STRIBE = '#ffcb3a', TOERKLAEDE = '#ff6258', VANTE = ['#4fbf63', '#ff8fba'] as const;
/** Armenes mål; hs, lx og lw bruges ikke, for han har ingen ben. */
const M: Maal = { hip: 0, neck: -124, sx: 62, sy: -100, l1: 37, l2: 37, hand: 17, lx: 0, lw: 0, hs: 1 };
/** Hvor lang tid et nummer tager, så det altid når at blive færdigt. */
const NUMMER: Partial<Record<DrypPose, number>> = { head: 1.7, nose: 2.6 };

/** Alt, der skal til for at tegne ham én gang. Klassen fylder det ud med fjedre, legetøjet ud fra t. */
interface Stand {
  t: number; mode: 'staa' | 'luft' | 'sid' | 'vand'; up: number; sq: number; lean: number; dx: number;
  hx: number; hy: number; hr: number; aL: number; eL: number; aR: number; eR: number;
  look: { x: number; y: number }; blink: number; happy: boolean; open: number; bryn: number; tail: number; kvast: number; drip: boolean;
  /** Næsens plads i kroppens koordinater, når den er faldet af. */ naese?: { x: number; y: number; r: number }; oh?: boolean;
}

/** Dryp, snemanden, der taler (munden følger `speaking`). Origo ved bunden, ca. 280 høj. */
export class Dryp {
  pose: DrypPose = 'idle'; t = Math.random() * 9;
  private until = 0; private pt = 0; private last: DrypPose = 'idle'; private up = 0; private talk = 0; private landed = false;
  private want = { x: 0, y: 0 }; private look = { x: 0, y: 0 };
  private aL = new Fjeder(0.8); private eL = new Fjeder(-0.4); private aR = new Fjeder(0.8); private eR = new Fjeder(-0.4);
  private hx = new Fjeder(0, 150, 9); private hy = new Fjeder(0, 190, 10); private hr = new Fjeder(0, 110, 9);
  private sq = new Fjeder(0, 260, 13); private lean = new Fjeder(0, 80, 9); private dx = new Fjeder(0, 90, 12);
  private tail = new Fjeder(0, 60, 5); private kvast = new Fjeder(0, 120, 6);

  /** Munden styret udefra (0–1), når lyden ikke kommer fra say(). */
  mund: number | null = null;
  /** Kort reaktion, derefter tilbage til idle. Hoved- og næsenummeret spiller altid færdigt. */
  react(p: DrypPose, s = 1.4) { this.pose = this.last = p; this.pt = 0; this.landed = false; this.until = this.t + Math.max(s, NUMMER[p] ?? 0); }
  lookAt(dx: number, dy: number) { const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160); this.want = { x: (dx / d) * k, y: (dy / d) * k }; }

  step(dt: number) {
    this.t += dt; this.pt += dt;
    if (this.until && this.t > this.until) { this.pose = 'idle'; this.until = 0; }
    if (this.pose !== this.last) { this.last = this.pose; this.pt = 0; this.landed = false; }
    const { t, pt } = this, S = Math.sin, k = 1 - Math.exp(-9 * dt);
    let L = [0.62 + S(t * 1.6) * 0.06, -0.3], R = [0.62 + S(t * 1.6 + 0.6) * 0.06, -0.3], up = 0, hr = S(t * 0.95) * 0.05, hx = S(t * 0.8) * 2, hy = S(t * 2) * 1.6, sq = S(t * 2) * 0.012, lean = S(t * 0.8) * 0.012, dx = 0, w = this.want;
    switch (this.pose) {
      case 'wave': R = [2.05, 0.35 + S(pt * 11) * 0.5]; hr = 0.13; lean = -0.03; break;
      // Hop med tryk på: klemmes sammen på jorden, og hovedet letter fra kroppen i toppen
      case 'cheer': { const h = Math.abs(S(pt * 6.2)); up = h * 38; sq = h < 0.32 ? 0.13 * (1 - h / 0.32) : -0.05 * h; hy = -h * h * 22; L = [2.3 + S(pt * 13) * 0.2, 0.2]; R = [2.3 - S(pt * 13) * 0.2, 0.2]; hr = S(pt * 6.2) * 0.12; break; }
      case 'point': R = [1.66 + S(pt * 5) * 0.07, 0]; L = [0.95, -1.5]; hr = 0.09; lean = 0.03; w = { x: 1, y: w.y * 0.5 }; break;
      case 'think': R = [2.35, 1.25 + S(pt * 14) * 0.13]; L = [0.95, -1.5]; hr = -0.13; w = { x: 0.7, y: -1 }; break;
      case 'sleep': L = R = [0.45, -0.3]; hr = 0.2 + S(t * 1.2) * 0.03; hy = 5 + S(t * 1.2) * 2; sq = 0.02 + S(t * 1.2) * 0.02; break;
      // Vug på hvert andet slag: kroppen til den ene side, hovedet bagefter, armene som en tegneserierapper
      case 'dance': { const b = pt * 5.2, s = S(b); dx = s * 9; lean = s * 0.09; hx = s * 12; hr = -s * 0.2; hy = -Math.abs(S(b)) * 5; sq = Math.abs(Math.cos(b)) * 0.06; L = [1.5 - s * 0.7, 0.8 + S(b * 2) * 0.4]; R = [1.5 + s * 0.7, 0.8 - S(b * 2) * 0.4]; break; }
      case 'head': L = pt < 1.35 ? [2.2 + S(pt * 22) * 0.16, 0.5] : [1.2, 0.9]; R = pt < 1.35 ? [2.2 - S(pt * 22) * 0.16, 0.5] : [1.2, 0.9]; hr = hx = 0; w = { x: 0, y: -0.4 }; sq = pt < 0.16 ? 0.1 : -0.02; break;
      case 'nose': { const n = naesen(pt); if (n) { R = naa(M, 1, n.hx, n.hy); w = { x: 0.1, y: n.ser }; hr = 0.06; } else if (pt < 0.3) hr = S(pt * 60) * 0.05; break; }
    }
    if (this.pose === 'head' && pt > 1.35 && !this.landed) { this.landed = true; this.hy.v = 260; this.sq.v = 2.6; this.hr.v = 2; }
    this.aL.til(L[0], dt); this.eL.til(L[1], dt); this.aR.til(R[0], dt); this.eR.til(R[1], dt);
    if (this.pose === 'nose' && naesen(pt)) { this.aR.x = lerp(this.aR.x, R[0], 0.5); this.eR.x = lerp(this.eR.x, R[1], 0.5); } // hånden skal ramme næsen
    this.hx.til(hx, dt); this.hy.til(hy - (this.talk > 0.05 ? this.talk * 4 : 0), dt); this.hr.til(hr, dt); this.sq.til(sq, dt); this.lean.til(lean, dt); this.dx.til(dx, dt);
    const foer = this.up; this.up = this.pose === 'cheer' ? up : lerp(this.up, up, 1 - Math.exp(-14 * dt));
    const fart = clamp((this.up - foer) / Math.max(dt, 0.004) / 260, -1, 1);
    this.tail.til(-this.lean.x * 2.4 - this.dx.v * 0.006 + S(t * 1.3) * 0.05 + Math.abs(fart) * 0.4, dt); this.kvast.til(-this.hr.x * 1.6 - this.hr.v * 0.05 + S(t * 1.7) * 0.05, dt);
    this.look.x = lerp(this.look.x, w.x, k); this.look.y = lerp(this.look.y, w.y, k);
    const talk = this.mund !== null ? this.mund : speaking && !speaker && this.pose !== 'sleep' ? 0.22 + 0.6 * Math.abs(S(t * 13) * S(t * 7.3 + 1)) : 0;
    this.talk = lerp(this.talk, talk, 1 - Math.exp(-22 * dt));
  }

  draw(g: G) {
    const { t, pt, pose } = this, s: Stand = {
      t, mode: 'staa', up: this.up, sq: this.sq.x, lean: this.lean.x, dx: this.dx.x, hx: this.hx.x, hy: this.hy.x, hr: this.hr.x, aL: this.aL.x, eL: this.eL.x, aR: this.aR.x, eR: this.eR.x,
      look: this.look, blink: pose === 'sleep' ? 1 : blinkAt(t), happy: pose === 'cheer' || (pose === 'dance' && Math.sin(pt * 1.3) > 0) || (pose === 'head' && pt > 1.4) || (pose === 'nose' && pt > 2),
      open: Math.max(this.talk, pose === 'cheer' ? 0.85 : 0, pose === 'dance' ? 0.3 + 0.3 * Math.sin(pt * 10.4) : 0, pose === 'nose' && pt > 2 ? 0.6 : 0), bryn: pose === 'think' ? 1 : this.talk * 0.8, tail: this.tail.x, kvast: this.kvast.x, drip: pose !== 'sleep' && pose !== 'cheer',
    };
    if (pose === 'head') {
      const u = clamp((pt - 0.16) / 1.19); s.hy += -Math.sin(u * Math.PI) * 74; s.hr += ease.inOut(u) * TAU;
      if (u > 0 && u < 1) { s.oh = true; s.bryn = 1; s.blink = 0; s.kvast = Math.sin(u * TAU) * 0.6; }
    }
    if (pose === 'nose') { const n = naesen(pt); if (n) { s.naese = { x: n.x, y: n.y, r: n.r }; s.oh = pt < 0.75; s.bryn = pt < 1.4 ? 1 : 0; s.blink = 0; } }
    tegn(g, s);
  }
}
/** Næsenummeret: falder af (0,3 s), gribes, bliver set på og sat på plads igen (2 s). Null = næsen sidder, hvor den skal. */
function naesen(p: number) {
  if (p < 0.3 || p > 2) return null;
  const top = { x: 7, y: -167 }, nede = { x: 34, y: -78 };
  if (p < 0.72) { const u = (p - 0.3) / 0.42, f = u * u; return { x: lerp(top.x, nede.x, u), y: lerp(top.y, nede.y, f) - Math.sin(u * Math.PI) * 18, r: u * 5.3, hx: nede.x + 14, hy: nede.y + 16, ser: lerp(-0.2, 0.9, u) }; }
  if (p < 1.45) { const j = Math.sin(p * 9) * 2; return { x: nede.x + j, y: nede.y + Math.max(0, 0.1 - (p - 0.72)) * 60, r: 5.3 + Math.sin(p * 5) * 0.25, hx: nede.x + j + 14, hy: nede.y + 16, ser: 0.95 }; }
  const u = ease.inOut(clamp((p - 1.45) / 0.45)), x = lerp(nede.x, top.x, u) - Math.sin(u * Math.PI) * 6, y = lerp(nede.y, top.y, u);
  return { x, y, r: lerp(5.3, TAU, u), hx: x + 14, hy: y + 16, ser: lerp(0.9, -0.1, u) };
}

/** Dryp som figur i Legelandet, ca. 220 høj. sit: origo er sædet. water: origo er vandoverfladen. */
export function drawDryp(g: G, l: Life) {
  const t = l.t + (l.seed ?? 0) * 0.7, S = Math.sin, mode = l.air ? 'luft' : l.sit ? 'sid' : l.water ? 'vand' : 'staa', w = mode === 'staa' ? (l.walk ?? 0) : 0, ph = t * 8.5, h = Math.abs(S(ph)), glad = l.happy ? Math.abs(S(t * 6.2)) : 0;
  // Han har ingen ben, så han hopper frem og vralter fra side til side
  const s: Stand = {
    t, mode, up: h * 15 * w + (mode === 'staa' ? glad * 26 : 0) + (mode === 'luft' ? S(t * 2.4) * 7 : 0), sq: (h < 0.35 ? 0.09 * (1 - h / 0.35) : -0.02) * w + (l.happy && glad < 0.3 ? 0.1 * (1 - glad / 0.3) : 0) + S(t * 2) * 0.012, lean: S(ph) * 0.07 * w + (mode === 'luft' ? 0.12 + S(t * 1.6) * 0.05 : mode === 'vand' ? S(t * 1.6) * 0.07 : 0), dx: 0,
    hx: S(ph - 0.7) * 5 * w + S(t * 0.8) * 2, hy: S(t * 2) * 1.6 - glad * 12 - h * 5 * w, hr: S(t * 0.95) * 0.05 - S(ph - 0.5) * 0.09 * w + (l.asleep ? 0.18 : 0),
    aL: 0.62 + S(t * 1.6) * 0.06 + S(ph) * 0.25 * w, eL: -0.3, aR: 0.62 + S(t * 1.6 + 0.6) * 0.06 - S(ph) * 0.25 * w, eR: -0.3,
    look: l.look ?? { x: S(t * 0.55) * 0.45 + w * 0.5, y: S(t * 0.37) * 0.2 }, blink: l.asleep ? 1 : blinkAt(l.t, l.seed), happy: !!l.happy && !l.asleep, open: l.asleep ? 0 : Math.max(l.open ?? 0, l.happy ? 0.6 : 0), bryn: l.open ? 0.6 : 0, tail: S(t * 1.3) * 0.05 - S(ph) * 0.3 * w, kvast: S(t * 1.7) * 0.06 - S(ph - 1) * 0.3 * w, drip: !l.asleep && mode === 'staa' && !w,
  };
  if (l.happy) { s.aL = 2.2 + S(t * 12) * 0.22; s.aR = 2.2 - S(t * 12) * 0.22; s.eL = s.eR = 0.25; }
  else if (mode === 'luft') { s.aL = 1.5 + S(t * 9) * 0.3; s.aR = 1.5 + S(t * 9) * 0.3; s.eL = s.eR = 0.15; }
  else if (mode === 'sid') { s.aL = s.aR = 0.7; s.eL = s.eR = -0.9; }
  else if (mode === 'vand') { s.aL = s.aR = 1.75 + S(t * 3) * 0.12; s.eL = s.eR = 0.3; }
  g.save(); g.scale(0.785, 0.785); tegn(g, s); g.restore();
}

function tegn(g: G, s: Stand) {
  const { t, mode } = s;
  if (mode === 'staa') {
    // Han smelter altid en lille smule
    shadow(g, 0, 1, 96 - s.up * 0.5, 0.22 - s.up * 0.002);
    fill(g, path((p) => { p.moveTo(-86, 2); p.bezierCurveTo(-88, -10, 78, -12, 88, 0); p.bezierCurveTo(98, 12, 52, 11, 34, 14); p.bezierCurveTo(4, 19, -84, 14, -86, 2); }), 'rgba(150,208,246,.6)'); fill(g, oval(-44, 6, 20, 2.6), 'rgba(255,255,255,.7)');
  }
  if (mode === 'vand') badering(g, t, 84, '#ffcb3a', true);
  g.save();
  if (mode === 'vand') { const p = new Path2D(); p.rect(-400, -600, 800, 602); g.clip(p); g.translate(0, 62 - Math.sin(t * 2.2) * 3); } else g.translate(s.dx, -s.up);
  if (s.lean) g.rotate(s.lean);
  if (mode === 'luft') vinger(g, t);
  g.save(); g.scale(1 + s.sq * 0.8, 1 - s.sq); krop(g); g.restore();
  const y = 1 - s.sq, frem = (a: number, e: number) => a > 1.35 || a + e < -0.6;
  g.save(); g.translate(0, (1 - y) * 60);
  if (!frem(s.aL, s.eL)) kvist(g, -1, s.aL, s.eL);
  if (!frem(s.aR, s.eR) && !s.naese) kvist(g, 1, s.aR, s.eR);
  g.restore();
  const neck = -122 * y;
  if (mode !== 'luft') halerne(g, s, neck);
  g.save(); g.translate(s.hx * 0.35, neck); toerklaede(g); g.restore();
  g.save(); g.translate(s.hx, neck - 50 + s.hy); g.rotate(s.hr); hoved(g, s); g.restore();
  g.save(); g.translate(0, (1 - y) * 60);
  if (frem(s.aL, s.eL)) kvist(g, -1, s.aL, s.eL);
  if (s.naese) { kvist(g, 1, s.aR, s.eR, false); g.save(); g.translate(s.naese.x, s.naese.y); g.rotate(s.naese.r); gulerod(g); g.restore(); }
  else if (frem(s.aR, s.eR)) kvist(g, 1, s.aR, s.eR);
  g.restore(); g.restore();
  if (s.drip) draabe(g, s, neck);
  if (mode === 'vand') badering(g, t, 84, '#ffcb3a', false);
}

const fast = (g: G, key: string, x: number, y: number, w: number, h: number, f: (g: G) => void) => { g.save(); g.translate(x, y); sprite(g, key, w, h, (q) => { q.translate(-x, -y); f(q); }, 1.25); g.restore(); };
const krop = (g: G) => fast(g, 'dr-krop', 0, -66, 180, 150, (q) => {
  const p = path((c) => { c.moveTo(0, -134); c.bezierCurveTo(52, -134, 82, -104, 82, -62); c.bezierCurveTo(82, -22, 52, 1, 0, 1); c.bezierCurveTo(-52, 1, -82, -22, -82, -62); c.bezierCurveTo(-82, -104, -52, -134, 0, -134); });
  clay(q, p, SNE, -134, 2, 9);
  // Spor af hænder, der har klappet sneen sammen
  line(q, 'rgba(150,185,228,.38)', 4, (c) => { for (const [x, y, r] of [[-54, -56, 8], [-44, -34, 7], [52, -74, 7], [56, -38, 8], [30, -16, 6], [-24, -14, 5]]) { c.moveTo(x - r, y); c.quadraticCurveTo(x, y + r * 0.75, x + r, y); } });
  const huller = (x: number, y: number, n: number) => { for (let i = 0; i < n; i++) { const a = (i * TAU) / n + 0.78; fill(q, circle(x + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4, 1.8), 'rgba(46,31,71,.55)'); } };
  clay(q, circle(1, -94, 10.5), '#3f9cf0', -105, -83, 3); huller(1, -94, 4);
  clay(q, box(-11, -71, 21, 20, 6), '#ff9a3d', -71, -51, 3); huller(-0.5, -61, 2);
  clay(q, circle(2, -27, 12), '#4fbf63', -39, -15, 3); huller(2, -27, 4);
});
function kvist(g: G, s: number, a: number, e: number, straek = true) {
  const k = straek ? 1 + 0.48 * clamp((a - 1.2) / 0.9) : 1, l1 = M.l1 * k, l2 = M.l2 * k, x0 = s * M.sx, y0 = M.sy, ex = x0 + s * Math.sin(a) * l1, ey = y0 + Math.cos(a) * l1, x = ex + s * Math.sin(a + e) * l2, y = ey + Math.cos(a + e) * l2, r = -s * (a + e);
  const cx = 2 * ex - (x0 + x) / 2, cy = 2 * ey - (y0 + y) / 2;
  roer(g, KVIST, 7, (q) => { q.moveTo(ex, ey); q.lineTo(ex + s * Math.sin(a + 0.95) * 17, ey + Math.cos(a + 0.95) * 17); });
  roer(g, KVIST, 10.5, (q) => { q.moveTo(x0 - s * 8, y0); q.quadraticCurveTo(cx, cy, x, y); });
  // Vanter i hver sin farve
  const c = VANTE[s < 0 ? 0 : 1]; g.save(); g.translate(x, y); g.rotate(r); if (s < 0) g.scale(-1, 1);
  fast(g, 'dr-vante' + c, 0, 14, 60, 56, (q) => {
    clay(q, path((p) => { p.moveTo(-11, 2); p.bezierCurveTo(-18, 16, -14, 36, 1, 36); p.bezierCurveTo(16, 36, 18, 16, 11, 2); p.closePath(); }), c, 2, 36, 4);
    clay(q, oval(-14, 14, 7, 11, 0.6), c, 3, 25, 2); clay(q, box(-14, -7, 28, 13, 6), light(c, 0.62), -7, 6, 2);
  });
  g.restore();
}
/** Det alt for lange halstørklædes to ender. Vajer efter kroppen. */
function halerne(g: G, s: Stand, neck: number) {
  for (const [x, len, d] of [[-26, 74, 0.1], [-47, 56, 0.34]] as const) { g.save(); g.translate(x + s.hx * 0.3, neck + 4); g.rotate(d + s.tail * (x < -30 ? 1.25 : 1)); ende(g, len); g.restore(); }
}
function ende(g: G, len: number) {
  sprite(g, 'dr-ende' + len, 60, len * 2 + 40, (q) => {
    for (const x of [-10, -3.3, 3.3, 10]) line(q, x % 2 ? TOERKLAEDE : STRIBE, 5, (c) => { c.moveTo(x, len - 3); c.lineTo(x * 1.12, len + 9); });
    const p = box(-14, -8, 28, len + 6, 7); clay(q, p, TOERKLAEDE, -8, len, 4); q.save(); q.clip(p); for (let y = 12; y < len; y += 23) fill(q, box(-20, y, 40, 11, 0), 'rgba(255,211,84,.95)'); q.restore();
  }, 1.4);
}
function toerklaede(g: G) {
  sprite(g, 'dr-hals', 160, 70, (q) => {
    const p = path((c) => { c.moveTo(-64, -10); c.bezierCurveTo(-68, 10, -44, 23, 0, 23); c.bezierCurveTo(44, 23, 68, 10, 64, -10); c.bezierCurveTo(56, -21, -56, -21, -64, -10); });
    clay(q, p, TOERKLAEDE, -20, 23, 5); q.save(); q.clip(p);
    for (const x of [-46, -14, 18, 50]) { q.save(); q.translate(x, 0); q.rotate(-x * 0.006); fill(q, box(-7, -40, 14, 80, 0), 'rgba(255,211,84,.95)'); q.restore(); }
    line(q, 'rgba(120,20,40,.16)', 4, (c) => { c.moveTo(-60, -2); c.quadraticCurveTo(0, 14, 60, -2); }); q.restore();
    clay(q, box(-45, -8, 32, 30, 11), light(TOERKLAEDE, 0.1), -8, 22, 4); // knuden
  }, 1.4);
}
/** I luften slår halstørklædet som vinger. Det undrer ham også. */
function vinger(g: G, t: number) {
  for (const s of [-1, 1]) { g.save(); g.translate(s * 46, -122); g.scale(s, 1); g.rotate(-0.15 + Math.sin(t * 13) * 0.55); 
    const p = path((q) => { q.moveTo(-8, -13); q.bezierCurveTo(30, -26, 66, -18, 108, -24); q.lineTo(112, 10); q.bezierCurveTo(70, 16, 34, 8, -8, 14); q.closePath(); });
    for (const y of [-16, -7, 2]) line(g, STRIBE, 5, (q) => { q.moveTo(106, y); q.lineTo(120, y); });
    clay(g, p, TOERKLAEDE, -24, 14, 4); g.save(); g.clip(p); for (const x of [14, 42, 70, 98]) fill(g, box(x - 6, -40, 12, 80, 0), 'rgba(255,211,84,.95)'); g.restore(); g.restore(); }
}
/** Hovedets origo er midt i snekuglen. */
function hoved(g: G, s: Stand) {
  fast(g, 'dr-hoved', 0, 0, 150, 130, (c) => {
    clay(c, path((q) => { q.moveTo(0, -56); q.bezierCurveTo(42, -56, 66, -32, 66, 0); q.bezierCurveTo(66, 34, 40, 55, 0, 55); q.bezierCurveTo(-40, 55, -66, 34, -66, 0); q.bezierCurveTo(-66, -32, -42, -56, 0, -56); }), SNE, -56, 55, 7);
    cheeks(c, 0, 18, 90, 20, '#ff8fb0', 0.5);
  });
  const lx = s.look.x * 5, ly = s.look.y * 4;
  eyes(g, lx, -4 + ly, 48, 11.5, { look: s.look, blink: s.blink, happy: s.happy });
  if (!s.happy) for (const k of [-1, 1]) roer(g, KVIST, 6, (q) => { const y = -27 + ly - s.bryn * 7 - (k > 0 ? s.bryn * 3 : 0); q.moveTo(lx + k * 15, y - 1 + k * 1.5); q.lineTo(lx + k * 34, y + 1 + k * 1.5); });
  if (s.oh) { fill(g, oval(lx, 34, 9, 11), '#8c2f45'); fill(g, oval(lx, 40, 6, 4), '#ff7f8f'); }
  else if (s.open < 0.08) { line(g, INK, 4.4, (q) => { q.moveTo(lx - 21, 26); q.quadraticCurveTo(lx, 44, lx + 21, 26); }); line(g, INK, 3.6, (q) => { q.moveTo(lx - 25, 28); q.lineTo(lx - 18, 24); q.moveTo(lx + 25, 28); q.lineTo(lx + 18, 24); }); }
  else mund(g, lx, 26, 42, s.open * 0.66);
  if (!s.naese) { g.save(); g.translate(lx * 1.3 + 1, 11 + ly * 1.2); gulerod(g); g.restore(); }
  else fill(g, oval(lx * 1.3 + 1, 11 + ly, 6, 5), 'rgba(140,178,224,.7)');
  hue(g, s);
}
/** En meget lille gulerod, sat lidt skævt i. */
function gulerod(g: G) {
  fast(g, 'dr-naese', 8, 2, 50, 36, (g) => {
  clay(g, path((p) => { p.moveTo(-6, -8); p.bezierCurveTo(6, -10, 20, -1, 27, 9); p.bezierCurveTo(28, 12, 25, 13, 22, 12); p.bezierCurveTo(8, 12, -6, 10, -9, 3); p.bezierCurveTo(-10, -2, -9, -6, -6, -8); }), '#ff8a2b', -9, 13, 3);
  line(g, 'rgba(176,72,10,.45)', 2.2, (q) => { q.moveTo(3, -7); q.lineTo(2, -2); q.moveTo(12, 9); q.lineTo(12, 5); });
  });
}
function hue(g: G, s: Stand) {
  g.save(); g.translate(3, -39); g.rotate(0.15);
  g.save(); g.translate(8, -56); g.rotate(s.kvast); fast(g, 'dr-kvast', 0, -13, 60, 60, (q) => clay(q, path((p) => { buler(p, Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * TAU; return [Math.cos(a) * 17, -13 + Math.sin(a) * 17] as [number, number]; }), 7, true); p.closePath(); }), STRIBE, -36, 10, 4)); g.restore();
  sprite(g, 'dr-hue', 170, 130, (q) => {
    const p = path((c) => { c.moveTo(-60, 2); c.bezierCurveTo(-60, -44, -30, -60, 8, -60); c.bezierCurveTo(44, -58, 60, -34, 60, 2); c.quadraticCurveTo(0, -14, -60, 2); });
    clay(q, p, HUE, -60, 2, 6); q.save(); q.clip(p);
    line(q, '#fff6e6', 7, (c) => { for (let i = 0; i <= 8; i++) { const x = -64 + i * 16, y = (i % 2 ? -37 : -22) - (1 - (x / 64) ** 2) * 8; if (i) c.lineTo(x, y); else c.moveTo(x, y); } });
    q.restore();
    clay(q, path((c) => { c.moveTo(-68, -8); c.quadraticCurveTo(0, -27, 68, -8); c.bezierCurveTo(76, 0, 74, 14, 66, 17); c.quadraticCurveTo(0, -3, -66, 17); c.bezierCurveTo(-74, 14, -76, 0, -68, -8); }), '#2fb5a8', -20, 17, 4);
    line(q, 'rgba(10,70,70,.22)', 3.4, (c) => { for (let i = -4; i <= 4; i++) { const x = i * 14, y = -17 + (x / 68) ** 2 * 9; c.moveTo(x, y + 4); c.lineTo(x * 0.99, y + 20); } });
  }, 1.4);
  g.restore();
}
/** Dråben: vokser under huen, løber ned ad kinden, hænger og falder ned i pytten. */
function draabe(g: G, s: Stand, neck: number) {
  const u = (s.t * 0.21) % 1, tegn = (x: number, y: number, r: number) => { fill(g, path((p) => { p.moveTo(x, y - r * 1.9); p.bezierCurveTo(x + r * 0.4, y - r, x + r, y - r * 0.5, x + r, y + r * 0.1); p.bezierCurveTo(x + r, y + r * 1.3, x - r, y + r * 1.3, x - r, y + r * 0.1); p.bezierCurveTo(x - r, y - r * 0.5, x - r * 0.4, y - r, x, y - r * 1.9); }), '#6fc0f5'); fill(g, circle(x - r * 0.3, y, r * 0.28), 'rgba(255,255,255,.9)'); };
  const kind = (v: number) => { const x = lerp(-50, -46, v) - Math.sin(v * Math.PI) * 5, y = lerp(-12, 34, v), c = Math.cos(s.hr), n = Math.sin(s.hr); return [s.hx + s.dx + x * c - y * n, neck - 50 + s.hy - s.up + x * n + y * c] as const; };
  if (u < 0.16) { const [x, y] = kind(0); tegn(x, y, 6 * ease.out(u / 0.16)); }
  else if (u < 0.58) { const [x, y] = kind(ease.inOut((u - 0.16) / 0.42)); tegn(x, y, 6.5); }
  else if (u < 0.66) { const [x, y] = kind(1); tegn(x, y + Math.sin(u * 160), 7); }
  else if (u < 0.78) { const [x, y] = kind(1), f = ((u - 0.66) / 0.12) ** 2; tegn(lerp(x, x - 30, (u - 0.66) / 0.12), lerp(y, 2, f), 6.5); }
  else if (u < 0.9) { const f = (u - 0.78) / 0.12, [x] = kind(1); line(g, `rgba(255,255,255,${0.9 * (1 - f)})`, 3, (q) => q.ellipse(x - 30, 5, 6 + f * 22, 2 + f * 5, 0, 0, TAU)); for (const k of [-1, 0, 1]) fill(g, circle(x - 30 + k * f * 16, 2 - Math.sin(f * Math.PI) * (16 - Math.abs(k) * 5), 2.6 * (1 - f)), '#6fc0f5'); }
}
