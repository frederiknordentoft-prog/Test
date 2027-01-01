import type { G } from '../engine/scene';
import { TAU, clamp, dark, light, seeded } from '../engine/util';
import { heartPath, starPath } from '../engine/particles';
import { ENVS, store, type Env, type PlaceId } from '../store';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, poly, quality, shadow, sprite } from './kit';
import { dyr } from './dyr';
import { folk } from './folk';
import { PONIES, pony } from './pony';
import { FIGS, type FigId } from './figures';
import { tree } from './places';
import { brik } from './motiv-hjaelp';

/** Vartegnene i Elins verden. Origo ved jorden, ca. 200 × 190. Stillestående dele tegnes én gang; figurer og småting er levende. */
const W = '#fffaf0', GOLD = '#ffcb3a';
type F = (g: G) => void;
const paint = (g: G, p: Path2D, c: CanvasGradient) => { g.fillStyle = c; g.fill(p); };
const at = (g: G, x: number, y: number, s: number, f: F, r = 0) => { g.save(); g.translate(x, y); if (r) g.rotate(r); g.scale(s, s); f(g); g.restore(); };
const cone = (g: G, x: number, y: number, w: number, h: number, c: string) => clay(g, path((p) => { p.moveTo(x - w / 2, y); p.quadraticCurveTo(x - w * 0.14, y - h * 0.45, x, y - h); p.quadraticCurveTo(x + w * 0.14, y - h * 0.45, x + w / 2, y); p.quadraticCurveTo(x, y + w * 0.17, x - w / 2, y); }), c, y - h, y + w * 0.09, 4);
const wall = (g: G, x: number, y: number, w: number, h: number, c: string, r: number | number[] = [5, 5, 3, 3]) => clay(g, box(x - w / 2, y - h, w, h, r), c, y - h, y, 5);
/** Murtinder langs overkanten. */
const crenels = (g: G, x: number, y: number, w: number, n: number, c: string) => { const s = w / (n * 2 - 1); for (let i = 0; i < n; i++) clay(g, box(x - w / 2 + i * s * 2, y - s * 0.95, s, s * 1.1, 3), c, y - s, y, 2); };
const win = (g: G, x: number, y: number, w: number, h: number, c = '#ffe49a') => { fill(g, box(x - w / 2 - 3, y - h - 3, w + 6, h + 6, [w, w, 5, 5]), 'rgba(255,250,240,.75)'); fill(g, box(x - w / 2, y - h, w, h, [w, w, 3, 3]), c); };
const star = (g: G, x: number, y: number, r: number, c: string, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); starPath(g, r, 0.52); g.fillStyle = c; g.fill(); g.restore(); };
const heart = (g: G, x: number, y: number, r: number, c: string) => { g.save(); g.translate(x, y); g.beginPath(); heartPath(g, r); g.fillStyle = c; g.fill(); g.restore(); };
/** Firtakket glimt, der tændes og slukkes. */
const glint = (g: G, x: number, y: number, r: number, t: number, c = '#ffffff') => { const a = Math.sin(t * 2.3) ** 6; if (a < 0.05) return; g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(a, a); starPath(g, r, 0.22, 4); g.fillStyle = c; g.fill(); g.restore(); };
const pennant = (g: G, x: number, y: number, h: number, t: number, c: string) => {
  const a = Math.sin(t * 3.2) * 4, b = Math.sin(t * 3.2 - 1.2) * 5;
  line(g, '#c98a55', 3.5, (q) => { q.moveTo(x, y); q.lineTo(x, y - h); });
  fill(g, path((p) => { p.moveTo(x + 1, y - h); p.quadraticCurveTo(x + 16, y - h + a, x + 32, y - h + 9 + b); p.quadraticCurveTo(x + 16, y - h + 15 + a, x + 1, y - h + 19); p.closePath(); }), c); fill(g, circle(x, y - h, 4), GOLD);
};
const text = (g: G, s: string, x: number, y: number, px: number, c: string) => { g.font = `700 ${px}px Fredoka`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); };
/**
 * Beboerne er dyre at tegne (ca. 100 streger hver). I hubben har de derfor hver sit lille lærred, som fornyes ca. 10 gange i sekundet
 * som i en modellervoksfilm, mens bevægelserne er glatte. `cast.left` er, hvor mange der må fornyes i dette billede; uden for hubben tegnes alt direkte.
 */
export const cast = { on: false, tick: 0, left: 0, who: new Map<string, { c: HTMLCanvasElement; at: number }>(), clear() { this.on = false; for (const e of this.who.values()) e.c.width = e.c.height = 0; this.who.clear(); } };
let mark = '';
function actor(g: G, key: string, x: number, y: number, s: number, f: F, rot = 0) {
  if (!cast.on) return at(g, x, y, s, f, rot);
  const k = mark + key, q = quality * s * 1.15, w = Math.ceil(330 * q), h = Math.ceil(350 * q); let e = cast.who.get(k);
  if (!e) cast.who.set(k, (e = { c: document.createElement('canvas'), at: -99 }));
  const ny = e.c.width !== w; if (ny) { e.c.width = w; e.c.height = h; }
  if (ny || (cast.left > 0 && cast.tick - e.at >= 6)) { cast.left--; e.at = cast.tick; const m = e.c.getContext('2d')!; m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, w, h); m.setTransform(q, 0, 0, q, w / 2, h * 0.8); m.save(); f(m); m.restore(); }
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(s, s); g.drawImage(e.c, -165, -280, 330, 350); g.restore();
}
const jolt = (t: number, every: number, len = 0.8) => { const p = t % every; return p < len ? Math.sin((p / len) * Math.PI) : 0; };

export function landmark(g: G, id: PlaceId | Env, t: number) {
  mark = id; shadow(g, 0, 0, 104, 0.22);
  const still = (k: string, f: F) => { g.save(); g.translate(0, -100); sprite(g, 'mk' + id + k, 270, 270, (q) => { q.translate(0, 100); f(q); }, 1.05); g.restore(); };
  if ((ENVS as readonly string[]).includes(id)) globe(g, id as Env, t, still);
  else MARKS[id as Exclude<PlaceId, 'leg'>]?.(g, t, still);
}
type Mark = (g: G, t: number, still: (k: string, f: F) => void) => void;

const MARKS: Record<Exclude<PlaceId, 'leg'>, Mark> = {
  /** Puslebordet. */
  pusle(g, t, still) {
    const R = 37, Y = -116, B = (q: G, x: number, y: number, c: string, s: number[]) => { q.save(); q.translate(x, y); const p = brik(R, s); q.lineJoin = 'round'; q.strokeStyle = W; q.lineWidth = 7; q.stroke(p); q.restore(); return () => { q.save(); q.translate(x, y); clay(q, p, c, -R * 1.5, R * 1.1, 6); gloss(q, -R * 0.55, -R * 0.62, 8, 4.5, -0.5, 0.55); q.restore(); }; };
    still('', (q) => {
      // Et rundt bord på én fod; billedet af fire store brikker står oven på det
      clay(q, path((p) => { p.moveTo(-16, -30); p.lineTo(16, -30); p.quadraticCurveTo(16, -8, 50, 3); p.quadraticCurveTo(0, 14, -50, 3); p.quadraticCurveTo(-16, -8, -16, -30); }), '#b97a45', -30, 9, 4); clay(q, oval(0, -33, 98, 22), '#b97a45', -55, -9, 3); clay(q, oval(0, -40, 98, 22), '#eeb777', -62, -18, 4); for (const k of [0.72, 0.42]) line(q, 'rgba(150,90,40,.22)', 2.5, (o) => o.ellipse(0, -41, 98 * k, 22 * k, 0, 0, TAU));
      fill(q, oval(4, -40, 78, 9), 'rgba(90,50,30,.25)'); [B(q, -R, Y - R, PAL.red, [0, 1, -1, 0]), B(q, -R, Y + R, PAL.yellow, [1, -1, 0, 0]), B(q, R, Y + R, PAL.blue, [1, 0, 0, 1])].forEach((f) => f());
      heart(q, -R + 1, Y - R + 4, 12, W); star(q, -R + 2, Y + R + 3, 14, W); q.save(); q.translate(R + 2, Y + R + 5); for (let i = 0; i < 5; i++) fill(q, circle(Math.cos(i * 1.257 - 1.57) * 8, Math.sin(i * 1.257 - 1.57) * 8, 5.4), W); fill(q, circle(0, 0, 4.4), GOLD); q.restore();
    });
    // Den sidste brik hopper på plads, bliver siddende lidt og hopper ud igen
    const p = (t % 4.6) / 4.6, ud = p < 0.34 ? 1 - Math.max(0, (p - 0.16) / 0.18) ** 2.2 : p > 0.9 ? (p - 0.9) / 0.1 : 0, inde = p > 0.34 && p < 0.46 ? Math.sin(((p - 0.34) / 0.12) * Math.PI) : 0;
    g.save(); g.translate(R + ud * 30, Y - R - ud * (30 + Math.sin(t * 3) * 4)); g.rotate(ud * 0.3); g.scale(1 + ud * 0.06 + inde * 0.08, 1 + ud * 0.06 - inde * 0.06); sprite(g, 'mkbrik', 140, 140, (q) => { B(q, 0, 0, PAL.green, [0, 0, -1, -1])(); q.save(); q.translate(1, 3); line(q, W, 6, (o) => { o.arc(0, -3, 13, 0.25, Math.PI - 0.25); }); for (const s of [-1, 1]) fill(q, circle(s * 8, -7, 3.4), W); q.restore(); }, 1.15); g.restore();
    if (inde > 0) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, r = 50 + inde * 22; star(g, R + Math.cos(a) * r, Y - R + Math.sin(a) * r, 7 * inde, GOLD, a); }
    actor(g, 'n', -84, 8 + (inde ? -inde * 14 : 0), 0.44, (q) => dyr(q, 'raev', { t, seed: 2, happy: p > 0.34 && p < 0.72, look: { x: 0.8, y: -0.6 } }));
    still('d', (q) => { q.save(); q.translate(74, -6); q.rotate(-0.24); const k = brik(15, [1, -1, 0, 1]); q.lineJoin = 'round'; q.strokeStyle = W; q.lineWidth = 5; q.stroke(k); clay(q, k, PAL.purple, -22, 16, 3); q.restore(); q.save(); q.translate(103, 0); q.rotate(0.3); const o = brik(11, [0, 1, 1, -1]); q.strokeStyle = W; q.lineWidth = 4; q.lineJoin = 'round'; q.stroke(o); clay(q, o, PAL.orange, -11, 16, 2); q.restore(); });
  },
  /** Isslottet: krystaltårne, istapper og de to søstre. */
  rim(g, t, still) {
    pennant(g, 0, -178, 26, t, PAL.pink);
    still('', (q) => {
      const ice = '#bfe3fb', deep = '#7fb4f2';
      wall(q, 0, 0, 52, 134, ice); cone(q, 0, -130, 70, 56, deep);
      for (const s of [-1, 1]) { wall(q, s * 60, 0, 40, 92, '#d3ecfd'); cone(q, s * 60, -89, 56, 50, '#93c2f7'); }
      wall(q, 0, 0, 108, 66, '#dcf1ff'); crenels(q, 0, -64, 104, 5, '#dcf1ff');
      // Facetter, der fanger lyset
      for (const [x, y, w2, h] of [[-20, -128, 16, 62], [-76, -88, 11, 78], [44, -88, 11, 78]]) fill(q, poly(x, y, x + w2, y, x + w2 - 5, y + h, x, y + h * 0.8), 'rgba(255,255,255,.42)');
      win(q, 0, -88, 18, 26); for (const s of [-1, 1]) win(q, s * 60, -54, 13, 20);
      fill(q, box(-24, -50, 48, 50, [24, 24, 0, 0]), W); fill(q, box(-18, -44, 36, 44, [18, 18, 0, 0]), '#4f7fd0'); fill(q, box(-18, -44, 18, 44, [18, 0, 0, 0]), '#5e90de'); fill(q, circle(-4, -20, 2.6), GOLD); fill(q, circle(5, -20, 2.6), GOLD);
      for (let i = 0; i < 9; i++) { const x = -48 + i * 12, h = 9 + (i * 7) % 11; fill(q, poly(x - 4, -56, x + 4, -56, x, -56 + h), '#ffffff'); }
      fill(q, path((p) => { p.moveTo(-104, 4); p.quadraticCurveTo(-92, -18, -66, -9); p.quadraticCurveTo(-46, -22, -30, -4); p.lineTo(30, -4); p.quadraticCurveTo(48, -20, 68, -9); p.quadraticCurveTo(94, -18, 104, 4); p.quadraticCurveTo(0, 20, -104, 4); }), '#ffffff');
      fill(q, oval(0, -136, 27, 6), 'rgba(255,255,255,.9)'); for (const s of [-1, 1]) fill(q, oval(s * 60, -93, 21, 5), 'rgba(255,255,255,.9)');
    });
    actor(g, 'b', -72, 6, 0.37, (q) => folk(q, 'rim', { t, seed: 1, happy: t % 7 < 1.6 })); actor(g, 'c', 72, 6, 0.37, (q) => folk(q, 'sol', { t: t + 2, seed: 2, happy: (t + 3) % 7 < 1.6 }));
    glint(g, -20, -166, 13, t); glint(g, 58, -112, 11, t + 1); glint(g, -62, -74, 10, t + 2.2); glint(g, 28, -36, 9, t + 0.6);
  },
  /** Drageborgen: dragen kigger op bag muren og snapper et bogstav. */
  lyd(g, t, still) {
    const p = (t % 4.2) / 4.2, near = p > 0.42 && p < 0.62;
    pennant(g, -68, -146, 24, t, PAL.green); pennant(g, 68, -146, 24, t + 1, PAL.green);
    still('', (q) => { for (const s of [-1, 1]) { wall(q, s * 68, 0, 46, 118, '#efcf9f'); crenels(q, s * 68, -116, 54, 3, '#efcf9f'); cone(q, s * 68, -116, 44, 34, '#e2604f'); win(q, s * 68, -74, 14, 22, '#6b4a3a'); for (const [x, y] of [[-12, -46], [8, -34], [-6, -98]]) fill(q, box(s * 68 + x, y, 13, 6, 3), 'rgba(150,95,50,.22)'); } });
    actor(g, 'd', 0, -34, 0.74, (q) => dyr(q, 'drage', { t, open: near ? 1 : 0.1, happy: p > 0.62 && p < 0.86, look: { x: 0.8, y: -0.4 } }));
    still('d', (q) => {
      wall(q, 0, 0, 112, 60, '#f7dcae'); crenels(q, 0, -58, 112, 5, '#f7dcae');
      for (const [x, y] of [[-44, -44], [-30, -30], [32, -46], [40, -18], [-46, -14]]) fill(q, box(x - 6, y, 14, 6, 3), 'rgba(150,95,50,.2)');
      fill(q, box(-25, -48, 50, 48, [25, 25, 0, 0]), '#c98a55'); clay(q, box(-20, -43, 40, 43, [20, 20, 0, 0]), '#8a5a3b', -43, 0, 2); for (const x of [-7, 7]) line(q, 'rgba(60,30,20,.35)', 2.5, (c) => { c.moveTo(x, -40); c.lineTo(x, -2); }); fill(q, circle(10, -20, 3), GOLD);
      ([['A', -40, PAL.red], ['B', 40, PAL.blue]] as const).forEach(([s, x, c]) => { fill(q, path((o) => { o.moveTo(x - 13, -46); o.lineTo(x + 13, -46); o.lineTo(x + 13, -26); o.quadraticCurveTo(x, -10, x - 13, -26); o.closePath(); }), c); text(q, s, x, -33, 19, W); });
    });
    if (p < 0.5) { const k = clamp(p / 0.5), x = 96 - k * 86, y = -176 + Math.sin(k * Math.PI) * -26 + k * 46; g.save(); g.translate(x, y); g.rotate(k * 3); g.globalAlpha *= clamp(p * 9); const s = 1 - Math.max(0, k - 0.75) * 2.6; g.scale(s, s); sprite(g, 'mkS', 60, 60, (q) => { clay(q, circle(0, 0, 21), PAL.yellow, -21, 21, 4); text(q, 'S', 0, 2, 27, W); }); g.restore(); }
  },
  /** Stjernetårnet med den store tryllestav, der skriver i luften. */
  skriv(g, t, still) {
    still('', (q) => {
      clay(q, path((p) => { p.moveTo(-30, -112); p.lineTo(30, -112); p.quadraticCurveTo(31, -40, 46, 0); p.lineTo(-46, 0); p.quadraticCurveTo(-31, -40, -30, -112); }), '#b79bf0', -112, 0, 6);
      for (const [x, y] of [[-20, -92], [14, -78], [-26, -30], [24, -40]]) fill(q, box(x - 6, y, 13, 6, 3), 'rgba(90,60,160,.2)');
      clay(q, box(-42, -122, 84, 15, 7), '#fff1d6', -122, -107, 2); cone(q, 0, -119, 94, 70, '#5e50c8');
      for (const [x, y, r] of [[-15, -132, 6], [14, -140, 7], [-3, -160, 5], [26, -126, 4.5]]) star(q, x, y, r, '#ffe49a', x);
      win(q, 0, -66, 24, 30); star(q, 0, -80, 7, '#f0a93a'); fill(q, box(-15, -36, 30, 36, [15, 15, 0, 0]), W); fill(q, box(-11, -32, 22, 32, [11, 11, 0, 0]), '#7a56c8'); fill(q, circle(5, -15, 2.4), GOLD);
      for (const [x, r, c] of [[-60, 17, '#6fc873'], [-82, 12, '#5cb865'], [44, 12, '#6fc873']] as const) clay(q, circle(x, -r * 0.7, r), c, -r * 1.7, r * 0.3, 3);
    });
    star(g, 0, -196, 11 + Math.sin(t * 3) * 1.2, GOLD, Math.sin(t) * 0.2);
    // Det skrevne: et "e", der bliver til, mens staven bevæger sig
    const k = (t * 0.32) % 1, a = clamp(k / 0.62), show = k < 0.85 ? 1 : (1 - k) / 0.15, X = 74, Y = -138, e = (u: number): [number, number] => (u < 0.24 ? [X - 21 + (u / 0.24) * 42, Y] : (() => { const v = (u - 0.24) / 0.76, r = -v * 5.3; return [X + Math.cos(r) * 21, Y + Math.sin(r) * 21] as [number, number]; })());
    g.save(); g.globalAlpha *= show; for (const [w2, c] of [[13, 'rgba(255,214,102,.4)'], [6, '#fff3b0']] as const) line(g, c, w2, (q) => { q.moveTo(...e(0)); for (let u = 0.04; u <= a; u += 0.04) q.lineTo(...e(u)); }); g.restore();
    const [tx, ty] = e(a), rest = clamp((k - 0.62) * 6);
    at(g, tx + rest * 5, ty + rest * 8, 1, (q) => { line(q, '#5e50c8', 9, (c) => { c.moveTo(4, 8); c.lineTo(22, 84); }); line(q, W, 9, (c) => { c.moveTo(20.5, 77); c.lineTo(22, 84); }); star(q, 0, 0, 19, GOLD, t * 0.6); star(q, 0, 0, 9, '#fff3b0', t * 0.6); }, 0.1);
    actor(g, 'e', -68, -48 + Math.sin(t * 2) * 6, 0.4, (q) => folk(q, 'blomsterfe', { t, air: true, happy: k > 0.62, look: { x: 0.8, y: -0.5 } }));
  },
  /** Hoppestien: talrækken vokser, og en kanin hopper fra 1 til 5. */
  tal(g, t, still) {
    const X = (i: number) => -84 + i * 42, H = (i: number) => 34 + i * 13;
    still('', (q) => {
      line(q, '#c98a55', 5, (c) => { c.moveTo(94, -80); c.lineTo(94, -168); }); fill(q, circle(94, -170, 6), GOLD);
      [PAL.red, PAL.orange, '#f7b92e', PAL.green, PAL.blue].forEach((c, i) => { const x = X(i), h = H(i); clay(q, box(x - 20, -h, 40, h, 11), c, -h, 0, 4); fill(q, oval(x, -h + 5, 16, 4), 'rgba(255,255,255,.4)'); text(q, String(i + 1), x, -h / 2 + 3, 29, W); });
      for (const [x, y, c] of [[-108, -2, PAL.pink], [112, -1, PAL.yellow]] as const) { for (let i = 0; i < 5; i++) fill(q, circle(x + Math.cos(i * 1.257) * 6, y - 8 + Math.sin(i * 1.257) * 6, 5), c); fill(q, circle(x, y - 8, 4), W); }
    });
    const f = Math.sin(t * 3) * 4; g.save(); fill(g, path((p) => { p.moveTo(92, -166); p.quadraticCurveTo(74, -162 + f, 52, -160 - f); p.lineTo(52, -132 - f); p.quadraticCurveTo(74, -134 + f, 92, -138); p.closePath(); }), PAL.red); star(g, 72, -149 + f * 0.4, 9, W); g.restore();
    const s = (t * 1.15) % 7, i = Math.min(4, Math.floor(s)), u = s < 4 ? clamp((s - i) * 1.7 - 0.7) : 0, x = X(i) + 42 * u, y = -H(i) - 13 * u - Math.sin(u * Math.PI) * 32;
    g.save(); g.globalAlpha *= s > 6.6 ? (7 - s) / 0.4 : clamp(s * 4); actor(g, 'a', x, y + 2, 0.4, (q) => dyr(q, 'kanin', { t, happy: s > 4 && s < 6.6, air: u > 0 && u < 1, look: { x: 0.8, y: 0 } })); g.restore();
  },
  /** Kattehuset: killingerne leger titte-bøh. */
  killing(g, t, still) {
    const a = jolt(t, 3.4, 1.9), b = jolt(t + 1.7, 3.4, 1.9);
    actor(g, 'f', -74, -34 - a * 40, 0.42, (q) => dyr(q, 'killing', { t, happy: a > 0.7 }), -0.12);
    still('', (q) => {
      const c = '#ffb36b';
      for (const s of [-1, 1]) { clay(q, path((p) => { p.moveTo(s * 18, -148); p.quadraticCurveTo(s * 48, -190, s * 66, -188); p.quadraticCurveTo(s * 82, -160, s * 74, -112); p.closePath(); }), c, -190, -112, 5); fill(q, path((p) => { p.moveTo(s * 38, -152); p.quadraticCurveTo(s * 54, -172, s * 62, -172); p.quadraticCurveTo(s * 70, -154, s * 66, -132); p.closePath(); }), '#ff9db0'); }
      clay(q, path((p) => { p.moveTo(-84, 0); p.bezierCurveTo(-104, -118, -58, -164, 0, -164); p.bezierCurveTo(58, -164, 104, -118, 84, 0); p.closePath(); }), c, -164, 0, 8);
      for (const x of [-17, 0, 17]) line(q, '#ec8a3c', 8, (o) => { o.moveTo(x, -162 + Math.abs(x) * 0.12); o.lineTo(x * 0.8, -140); });
      for (const s of [-1, 1]) { line(q, '#5a3d3a', 5.5, (o) => o.arc(s * 38, -104, 12, 0.15 * Math.PI, 0.85 * Math.PI)); line(q, 'rgba(90,61,58,.4)', 3, (o) => { o.moveTo(s * 56, -84); o.lineTo(s * 82, -88); o.moveTo(s * 56, -76); o.lineTo(s * 82, -72); }); }
      fill(q, path((p) => { p.moveTo(-9, -96); p.lineTo(9, -96); p.quadraticCurveTo(0, -84, -9, -96); }), '#ff7f8f'); fill(q, box(-41, -82, 82, 82, [41, 41, 0, 0]), '#fff1dc'); fill(q, box(-34, -75, 68, 75, [34, 34, 0, 0]), '#7a4a52');
    });
    g.save(); g.beginPath(); g.roundRect(-34, -75, 68, 75, [34, 34, 0, 0]); g.clip(); actor(g, 'g', 0, 8 + (1 - b) * 20, 0.42, (q) => dyr(q, 'killing', { t: t + 1, seed: 4, happy: b > 0.8 })); g.restore();
    still('d', (q) => {
      clay(q, path((p) => { p.moveTo(-116, -38); p.quadraticCurveTo(-74, -28, -32, -38); p.quadraticCurveTo(-38, -4, -48, 4); p.quadraticCurveTo(-74, 10, -100, 4); p.quadraticCurveTo(-110, -4, -116, -38); }), '#d79a5c', -38, 8, 3);
      for (const y of [-24, -12]) line(q, 'rgba(110,60,20,.28)', 3, (o) => { o.moveTo(-112, y); o.quadraticCurveTo(-74, y + 9, -36, y); }); for (let x = -104; x < -40; x += 13) line(q, 'rgba(110,60,20,.2)', 3, (o) => { o.moveTo(x, -34); o.lineTo(x + (x + 74) * -0.14, 3); }); line(q, '#edb87a', 9, (o) => { o.moveTo(-114, -38); o.quadraticCurveTo(-74, -28, -34, -38); });
      line(q, PAL.pink, 4, (o) => { o.moveTo(58, 2); o.bezierCurveTo(34, 12, 26, 0, 8, 7); }); clay(q, circle(76, -20, 23), PAL.pink, -43, 3, 4); for (const r of [-0.5, 0.1, 0.7]) line(q, 'rgba(160,50,100,.3)', 3, (o) => o.ellipse(76, -20, 20, 8, r, 0.2, 2.9));
    });
  },
  /** Smykkeskrinet: låg med spejl og en perlekæde i mønster. */
  perler(g, t, still) {
    still('', (q) => {
      const c = '#9b6bdf';
      clay(q, path((p) => { p.moveTo(-80, -66); p.lineTo(-72, -140); p.quadraticCurveTo(-68, -166, -40, -166); p.lineTo(40, -166); p.quadraticCurveTo(68, -166, 72, -140); p.lineTo(80, -66); p.closePath(); }), c, -166, -66, 6);
      fill(q, path((p) => { p.moveTo(-66, -70); p.lineTo(-60, -138); p.quadraticCurveTo(-56, -154, -38, -154); p.lineTo(38, -154); p.quadraticCurveTo(56, -154, 60, -138); p.lineTo(66, -70); p.closePath(); }), '#ffc3da');
      clay(q, oval(0, -110, 36, 32), GOLD, -142, -78, 3); fill(q, oval(0, -110, 29, 25), '#d8f1fb'); fill(q, poly(-16, -92, 2, -132, 12, -131, -6, -88), 'rgba(255,255,255,.7)');
      fill(q, oval(0, -66, 76, 13), '#6b45a8');
      // Skatte, der titter op
      for (const [x, y, r, k] of [[-50, -72, 13, PAL.red], [-28, -76, 11, PAL.blue], [50, -73, 13, PAL.green], [26, -78, 10, PAL.yellow]] as const) { clay(q, poly(x - r, y, x - r * 0.55, y - r, x + r * 0.55, y - r, x + r, y, x, y + r * 1.2), k, y - r, y + r, 2); fill(q, poly(x - r * 0.5, y - r * 0.9, x + r * 0.4, y - r * 0.9, x, y), 'rgba(255,255,255,.5)'); }
      wall(q, 0, 0, 160, 64, c, [8, 8, 14, 14]); clay(q, box(-84, -68, 168, 14, 7), GOLD, -68, -54, 2); for (const s of [-1, 1]) clay(q, box(s * 66 - 11, -56, 22, 56, 5), GOLD, -56, 0, 2);
      clay(q, box(-15, -46, 30, 30, 9), GOLD, -46, -16, 3); heart(q, 0, -31, 9, '#c9468a');
    });
    const cs = [PAL.pink, '#6cc4ef', PAL.pink, '#6cc4ef', PAL.pink, '#6cc4ef', PAL.pink, '#6cc4ef', PAL.pink, '#6cc4ef', PAL.pink], n = cs.length;
    line(g, 'rgba(255,250,240,.9)', 3, (q) => { q.moveTo(-64, -62); q.quadraticCurveTo(0, 22, 64, -62); });
    cs.forEach((c, i) => { const u = (i + 0.5) / n, x = -64 + 128 * u, y = -62 + 4 * u * (1 - u) * 42; at(g, x, y + Math.sin(t * 2.4 + i * 0.6) * 1.4, 1, (q) => sprite(q, 'mkb' + c, 26, 26, (o) => { clay(o, circle(0, 0, 9.5), c, -10, 10, 2); gloss(o, -3, -4, 3, 2); }, 1.2)); });
    at(g, 0, -182 + Math.sin(t * 1.8) * 5, 1, (q) => sprite(q, 'mkcr', 70, 50, (o) => { clay(o, path((p) => { p.moveTo(-24, 14); p.lineTo(-28, -12); p.lineTo(-12, 0); p.lineTo(0, -19); p.lineTo(12, 0); p.lineTo(28, -12); p.lineTo(24, 14); p.closePath(); }), GOLD, -19, 14, 3); for (const [x, y, c] of [[-28, -13, PAL.red], [0, -19, PAL.blue], [28, -13, PAL.red]] as const) fill(o, circle(x, y, 4.5), c); }));
    glint(g, -46, -84, 13, t); glint(g, 30, -120, 11, t + 1.1); glint(g, 56, -80, 12, t + 1.9); glint(g, 24, -192, 9, t + 0.5);
  },
  /** Enhjørningen under regnbuen, med en sti af pile. */
  vej(g, t, still) {
    still('', (q) => {
      ['#ff6258', '#ff9a3d', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf'].forEach((c, i) => line(q, c, 11.5, (o) => o.arc(0, -72, 100 - i * 11, Math.PI * 1.02, Math.PI * 1.98)));
      line(q, 'rgba(255,255,255,.35)', 5, (o) => o.arc(0, -72, 104, Math.PI * 1.1, Math.PI * 1.6));
      for (const [s, k] of [[-1, 1], [1, 0.95]]) for (const [x, y, r] of [[-72, -52, 21], [-94, -46, 15], [-52, -45, 15], [-74, -40, 18]]) fill(q, circle(x * s, y, r * k), W);
      for (const [x, y, r] of [[-70, -2, 0], [0, 4, 0], [70, -2, 0]]) { clay(q, box(x - 27, y - 13, 54, 17, 8), '#ffe3b0', y - 13, y + 4, 3); q.save(); q.translate(x, y - 6); q.rotate(r); q.scale(1, 0.55); fill(q, poly(-9, -4, 2, -4, 2, -10, 13, 0, 2, 10, 2, 4, -9, 4), PAL.pink); q.restore(); }
    });
    actor(g, 'h', 0, -4 - Math.abs(Math.sin(t * 2.2)) * 5, 0.66, (q) => pony(q, { t, happy: t % 6 < 2, look: { x: 0.4, y: 0 }, seed: 5 }, PONIES.enhjoerning));
    glint(g, 54, -132, 13, t); glint(g, -34, -150, 10, t + 1.2); glint(g, -84, -92, 11, t + 2);
  },
  /** Superheltenes tårn med lyskegle og stjerne på himlen. */
  helt(g, t, still) {
    const a = -0.5 + Math.sin(t * 0.8) * 0.28;
    at(g, 0, -170, 1, (q) => { const gr = q.createLinearGradient(0, 0, 0, -78); gr.addColorStop(0, 'rgba(255,240,150,.75)'); gr.addColorStop(1, 'rgba(255,240,150,0)'); paint(q, poly(-7, 0, -26, -78, 26, -78, 7, 0), gr); }, a);
    still('', (q) => {
      // Klippen med hulen
      clay(q, path((p) => { p.moveTo(-108, 4); p.quadraticCurveTo(-112, -48, -76, -66); p.quadraticCurveTo(-44, -88, -6, -70); p.lineTo(34, -70); p.quadraticCurveTo(92, -74, 106, 4); p.closePath(); }), '#8f86ad', -84, 4, 6);
      for (const [x, y, r] of [[-86, -34, 9], [80, -30, 11], [88, -10, 7]]) fill(q, oval(x, y, r, r * 0.6), 'rgba(255,255,255,.16)');
      wall(q, 6, -56, 82, 96, '#4a8cf0', [10, 10, 0, 0]); for (const y of [-128, -100]) for (const x of [-22, 6, 34]) fill(q, box(x - 9, y, 18, 17, 5), '#ffe49a');
      clay(q, path((p) => { p.moveTo(-40, -148); p.quadraticCurveTo(-34, -178, 6, -180); p.quadraticCurveTo(46, -178, 52, -148); p.closePath(); }), PAL.red, -180, -148, 4); clay(q, box(-44, -156, 100, 13, 6), W, -156, -143, 2);
      fill(q, box(-42, -58, 84, 60, [42, 42, 0, 0]), '#6a5f8c'); fill(q, box(-34, -50, 68, 52, [34, 34, 0, 0]), '#3b3260');
      const gl = q.createRadialGradient(0, 0, 0, 0, 0, 44); gl.addColorStop(0, 'rgba(255,214,102,.75)'); gl.addColorStop(1, 'rgba(255,214,102,0)'); q.save(); q.clip(box(-34, -50, 68, 52, [34, 34, 0, 0])); paint(q, circle(0, 0, 44), gl); q.restore();
      clay(q, circle(0, -66, 22), GOLD, -88, -44, 4); star(q, 0, -65, 15, PAL.red);
    });
    actor(g, 'i', 0, 2, 0.32, (q) => dyr(q, 'superkat', { t, seed: 3, happy: t % 5 > 3.6 }));
    actor(g, 'j', 70, -84 + Math.sin(t * 1.9) * 9, 0.4, (q) => folk(q, 'superpige', { t, air: true, happy: t % 6 < 2 }), 0.08); actor(g, 'k', -66, -64 + Math.sin(t * 1.9 + 2) * 7, 0.36, (q) => folk(q, 'superdreng', { t: t + 1, air: true, seed: 2 }), -0.08);
  },
  /** Venneskoven: vippen med Guli-bas og kaninen. */
  venner(g, t, still) {
    const a = Math.sin(t * 1.5) * 0.17;
    still('', (q) => {
      tree(q, -70, -4, 1.22, '#5cb865'); tree(q, 70, -4, 1.28, '#6cc46f');
      for (const [x, y, c] of [[-92, -84, PAL.red], [-52, -108, PAL.red], [-76, -68, PAL.red], [56, -92, PAL.orange], [94, -82, PAL.orange], [72, -122, PAL.orange]] as const) clay(q, circle(x, y, 6.5), c, y - 6, y + 6, 1);
      // Guirlande med hjerter mellem træerne
      line(q, W, 3.5, (o) => { o.moveTo(-56, -132); o.quadraticCurveTo(0, -112, 56, -138); }); [[-32, -126, PAL.pink], [0, -123, PAL.yellow], [32, -128, PAL.pink]].forEach(([x, y, c]) => heart(q, x as number, (y as number) + 9, 12, c as string));
    });
    clay(g, poly(-20, 0, 20, 0, 0, -36), '#ff9a3d', -36, 0, 4);
    g.save(); g.translate(0, -36); g.rotate(a);
    actor(g, 'l', -66, -4, 0.42, (q) => dyr(q, 'guli', { t, happy: a > 0.08 })); actor(g, 'm', 66, -4, 0.42, (q) => dyr(q, 'kanin', { t: t + 1, happy: a < -0.08, seed: 2 }));
    clay(g, box(-94, -8, 188, 13, 6.5), PAL.blue, -8, 5, 3); for (const s of [-1, 1]) line(g, W, 5, (q) => { q.moveTo(s * 42, -8); q.lineTo(s * 42, -22); });
    g.restore(); fill(g, circle(0, -35, 6), W);
  },
  /** Et helt nyt stykke papir: en farvekridt tegner, og tegningen hopper ud. */
  papir(g, t, still) {
    const k = (t * 0.17) % 1, d = clamp(k / 0.55);
    still('', (q) => {
      const crayon = (x: number, c: string, r: number) => at(q, x, 0, 1, (o) => { clay(o, box(-13, -150, 26, 152, 6), c, -150, 2, 4); fill(o, box(-13, -132, 26, 9, 0), 'rgba(255,255,255,.55)'); fill(o, box(-13, -34, 26, 9, 0), 'rgba(255,255,255,.55)'); clay(o, poly(-11, -150, 11, -150, 4, -174, -4, -174), dark(c, 0.06), -174, -150, 2); }, r);
      crayon(-82, PAL.red, -0.05); crayon(82, PAL.blue, 0.05);
      q.save(); q.translate(0, -84); q.rotate(-0.035); fill(q, box(-74, -68, 156, 146, 6), 'rgba(46,31,71,.16)');
      fill(q, path((p) => { p.moveTo(-78, -72); p.lineTo(78, -72); p.lineTo(78, 44); p.lineTo(48, 74); p.lineTo(-78, 74); p.closePath(); }), '#fffdf8'); fill(q, path((p) => { p.moveTo(78, 44); p.quadraticCurveTo(54, 42, 52, 46); p.quadraticCurveTo(54, 60, 48, 74); p.closePath(); }), '#e6dcf2');
      for (const s of [-1, 1]) { q.save(); q.translate(s * 70, -70); q.rotate(s * 0.7); fill(q, box(-20, -8, 40, 16, 2), s < 0 ? 'rgba(255,203,58,.85)' : 'rgba(255,143,186,.85)'); q.restore(); }
      q.restore();
    });
    // Motivet: en lille sol, et hus og en blomst i én streg ad gangen
    g.save(); g.translate(-6, -84); g.rotate(-0.035); g.globalAlpha *= k > 0.92 ? (1 - k) / 0.08 : 1;
    const S: [string, number, (q: G) => void, number][] = [[PAL.orange, 6, (q) => q.arc(-42, -36, 15, 0, TAU), 95], [PAL.purple, 6, (q) => { q.moveTo(-28, 40); q.lineTo(-28, 2); q.lineTo(2, -24); q.lineTo(32, 2); q.lineTo(32, 40); q.lineTo(-28, 40); }, 254], [PAL.red, 6, (q) => { q.moveTo(-6, 40); q.lineTo(-6, 18); q.lineTo(10, 18); q.lineTo(10, 40); }, 60], [PAL.green, 6, (q) => { q.moveTo(-58, 44); q.quadraticCurveTo(-56, 26, -54, 14); }, 32]];
    let left = d * 441; for (const [c, w2, f, len] of S) { if (left <= 0) break; g.setLineDash(left < len ? [left, 999] : []); line(g, c, w2, f); left -= len; } g.setLineDash([]); g.restore();
    // Papirstjernen, der er klippet ud
    const h = Math.abs(Math.sin(t * 3)) * 16;
    at(g, 62, -20 - h, 1, (q) => { sprite(q, 'mkps', 96, 96, (o) => { o.shadowColor = 'rgba(46,31,71,.25)'; o.shadowBlur = 6; o.shadowOffsetY = 3; star(o, 0, 0, 34, '#fffdf8'); o.shadowColor = 'transparent'; star(o, 0, 0, 25, GOLD); for (const s of [-1, 1]) fill(o, circle(s * 6, -3, 2.8), '#3b2f4a'); line(o, '#3b2f4a', 2.6, (c) => c.arc(0, 2, 6, 0.3, 2.8)); }); }, Math.sin(t * 3) * 0.16);
  },
  /** Ponysalonen: markise, spejl og en pony, der prøver nye manker. */
  pony(g, t, still) {
    still('', (q) => {
      wall(q, 0, 0, 176, 118, '#ffd3e3', [10, 10, 8, 8]); for (let x = -80; x < 80; x += 32) fill(q, box(x, -112, 16, 106, 0), 'rgba(255,255,255,.35)');
      clay(q, oval(34, -62, 40, 48), GOLD, -110, -14, 4); fill(q, oval(34, -62, 32, 40), '#d6f0fb'); fill(q, poly(14, -44, 36, -98, 48, -97, 24, -34), 'rgba(255,255,255,.65)');
      // Hylde med flasker og børste
      clay(q, box(-80, -66, 46, 8, 4), '#c98a55', -66, -58, 1); for (const [x, c] of [[-70, PAL.blue], [-56, PAL.yellow], [-43, PAL.purple]] as const) { clay(q, box(x - 6, -86, 12, 20, 4), c, -86, -66, 1); fill(q, box(x - 3, -92, 6, 7, 2), W); }
      const n = 7, w2 = 200 / n; for (let i = 0; i < n; i++) { const x = -100 + i * w2; clay(q, path((p) => { p.moveTo(x + (i - 3) * -1.6 + 3, -146); p.lineTo(x + w2 + (i - 2) * -1.6 + 1, -146); p.lineTo(x + w2, -108); p.arc(x + w2 / 2, -108, w2 / 2, 0, Math.PI); p.closePath(); }), i % 2 ? W : '#ff6fa3', -146, -94, 3); }
      clay(q, box(-52, -182, 104, 42, 18), '#9b6bdf', -182, -140, 4);
      // Skilt: saks og kam
      line(q, W, 5, (o) => { o.moveTo(-34, -174); o.lineTo(-12, -150); o.moveTo(-34, -150); o.lineTo(-12, -174); }); for (const y of [-174, -150]) line(q, W, 4, (o) => o.arc(-36, y, 5, 0, TAU)); fill(q, box(4, -172, 34, 9, 3), W); for (let i = 0; i < 6; i++) fill(q, box(5 + i * 5.7, -166, 3.4, 15, 1.5), W);
    });
    const M: [string, string][] = [['#9b6bdf', '#ffcb3a'], ['#3f9cf0', '#8be0c8'], ['#ff6258', '#ff9a3d'], ['#4fbf63', '#ffcb3a']], i = Math.floor(t / 2.2) % 4, u = (t / 2.2) % 1;
    actor(g, 'n', 4, 2, 0.68, (q) => pony(q, { t, happy: u < 0.45, seed: 2 }, { ...PONIES.pony, mane: M[i][0], mane2: M[i][1], bow: i % 2 ? PAL.yellow : undefined, style: (['boelge', 'fletning', 'lang', 'kort'] as const)[i] }));
    if (u < 0.3) for (let j = 0; j < 6; j++) { const a2 = j * 1.05, r = 40 + u * 130; g.save(); g.globalAlpha *= 1 - u / 0.3; star(g, 30 + Math.cos(a2) * r, -84 + Math.sin(a2) * r * 0.8, 9, j % 2 ? GOLD : W, t); g.restore(); }
    for (let j = 0; j < 4; j++) { const p = (t * 0.28 + j / 4) % 1; g.save(); g.globalAlpha *= Math.sin(p * Math.PI) * 0.8; line(g, W, 2.5, (q) => q.arc(-62 + Math.sin(p * 7 + j) * 10, -96 - p * 100, 6 + j, 0, TAU)); g.restore(); }
  },
  /** Rapscenen: tæppe, spot, højttalere, der pumper, og en mikrofon. */
  rap(g, t, still) {
    const beat = Math.max(0, Math.sin(t * 7.2)) ** 3, bc = [PAL.pink, PAL.yellow, '#6cc4ef'];
    still('', (q) => {
      clay(q, box(-94, -172, 188, 160, [30, 30, 0, 0]), '#5b4a9e', -172, -12, 6); const r = seeded(4); for (let i = 0; i < 22; i++) fill(q, circle(-80 + r() * 160, -150 + r() * 90, 1.4 + r() * 1.8), 'rgba(255,243,196,.8)');
      for (const s of [-1, 1]) for (let i = 0; i < 2; i++) clay(q, path((p) => { p.moveTo(s * (94 - i * 24), -166); p.lineTo(s * (62 - i * 24), -166); p.bezierCurveTo(s * (66 - i * 24), -110, s * (84 - i * 6), -84, s * (80 - i * 10), -14); p.lineTo(s * 96, -14); p.closePath(); }), i ? '#ee5f68' : '#d8404f', -166, -14, 4);
      for (let i = 0; i < 7; i++) clay(q, circle(-84 + i * 28, -168, 18), i % 2 ? '#ee5f68' : '#d8404f', -186, -150, 3);
      clay(q, path((p) => { p.moveTo(-108, -18); p.quadraticCurveTo(0, -34, 108, -18); p.lineTo(108, -4); p.quadraticCurveTo(0, 20, -108, -4); p.closePath(); }), '#e0a56e', -30, 10, 5); for (let i = 0; i < 9; i++) fill(q, circle(-92 + i * 23, 1 + (1 - ((i - 4) / 4) ** 2) * 6, 4), i % 2 ? GOLD : W);
    });
    bc.forEach((c, i) => { const a = (i - 1) * 0.42 + Math.sin(t * 1.4 + i * 2) * 0.22; g.save(); g.globalAlpha *= 0.3; g.translate((i - 1) * 40, -156); g.rotate(a); fill(g, poly(-5, 0, 5, 0, 28, 132, -28, 132), c); g.restore(); });
    for (const s of [-1, 1]) at(g, s * 72, -10, 1, (q) => { sprite(q, 'mksp', 66, 170, (o) => { clay(o, box(-25, -76, 50, 76, 9), '#4a3f63', -76, 0, 4); }); for (const [y, r] of [[-54, 11], [-24, 17]]) { fill(q, circle(0, y, r), '#2f2745'); fill(q, circle(0, y, r * (0.62 + beat * 0.25)), '#8d7fb8'); fill(q, circle(0, y, r * 0.26), W); } });
    at(g, 0, -20, 1, (q) => { line(q, '#d9d3ea', 5, (o) => { o.moveTo(0, 0); o.lineTo(0, -62); o.lineTo(12, -76); }); line(q, '#d9d3ea', 6, (o) => { o.moveTo(-17, 2); o.lineTo(17, 2); }); q.translate(15, -84 - beat * 3); q.rotate(0.7); clay(q, box(-6, 4, 12, 28, 5), '#4a3f63', 4, 32, 2); clay(q, circle(0, 0, 15), GOLD, -15, 15, 3); line(q, 'rgba(120,70,0,.35)', 2, (o) => { o.moveTo(-13, -4); o.lineTo(13, -4); o.moveTo(-13, 4); o.lineTo(13, 4); o.moveTo(-4, -13); o.lineTo(-4, 13); o.moveTo(5, -13); o.lineTo(5, 13); }); });
    for (let j = 0; j < 3; j++) { const p = (t * 0.4 + j / 3) % 1; at(g, -34 + j * 30 + Math.sin(p * 6 + j) * 9, -96 - p * 66, 0.8 + p * 0.4, (q) => { q.globalAlpha *= Math.sin(p * Math.PI); q.fillStyle = bc[j]; q.beginPath(); q.ellipse(-5, 8, 7, 5, -0.4, 0, TAU); q.fill(); q.fillRect(0, -16, 3, 24); q.beginPath(); q.moveTo(1, -16); q.quadraticCurveTo(13, -12, 9, 0); q.quadraticCurveTo(9, -7, 1, -8); q.fill(); }); }
  },
  /** Samlebogen: stor, åben, og med de nyeste venner oppe på siderne. */
  bog(g, t, still) {
    still('', (q) => {
      clay(q, path((p) => { p.moveTo(-104, -18); p.lineTo(-96, -128); p.quadraticCurveTo(-50, -146, 0, -124); p.quadraticCurveTo(50, -146, 96, -128); p.lineTo(104, -18); p.quadraticCurveTo(52, -26, 0, -2); p.quadraticCurveTo(-52, -26, -104, -18); }), '#d8487a', -140, 0, 6);
      for (const s of [-1, 1]) {
        fill(q, path((p) => { p.moveTo(0, -12); p.quadraticCurveTo(s * 50, -36, s * 96, -26); p.lineTo(s * 89, -132); p.quadraticCurveTo(s * 48, -144, 0, -120); p.closePath(); }), '#e9dcc4');
        const g1 = q.createLinearGradient(0, 0, s * 90, 0); g1.addColorStop(0, '#ecdfca'); g1.addColorStop(0.22, '#fffdf6'); g1.addColorStop(1, '#fff6e6'); q.fillStyle = g1; q.fill(path((p) => { p.moveTo(0, -17); p.quadraticCurveTo(s * 50, -42, s * 93, -32); p.lineTo(s * 87, -137); p.quadraticCurveTo(s * 48, -149, 0, -125); p.closePath(); }));
        for (let i = 0; i < 4; i++) { const x = s * (26 + (i % 2) * 36), y = -108 + Math.floor(i / 2) * 42; q.save(); q.translate(x, y); q.rotate(s * -0.06); fill(q, box(-15, -17, 30, 34, 8), ['#ffd3e3', '#d3ecfd', '#dff3d0', '#ffe9b8'][(i + (s > 0 ? 2 : 0)) % 4]); if ((i + s) % 3) heart(q, 0, 0, 9, PAL.pink); else star(q, 0, 0, 10, GOLD); q.restore(); }
      }
      clay(q, path((p) => { p.moveTo(18, -128); p.lineTo(34, -133); p.lineTo(34, -92); p.lineTo(26, -101); p.lineTo(18, -90); p.closePath(); }), PAL.purple, -133, -90, 2);
    });
    // De to nyeste venner danser på bogryggen
    const L = store.figs.slice(-2); L.forEach((f, i) => { const F2 = FIGS[f], s = 78 / F2.h; actor(g, 'o' + i, L.length > 1 ? (i ? 42 : -42) : 0, -128 - Math.abs(Math.sin(t * 2.6 + i * 1.3)) * 9, s, (q) => F2.draw(q, { t: t + i, happy: (t + i * 2) % 6 < 2, seed: i }), Math.sin(t * 2.6 + i) * 0.05); });
    glint(g, -70, -150, 12, t); glint(g, 76, -146, 11, t + 1.4);
  },
};

// ---- Legelandets fem små verdener under glas ----
const R = 88, CY = -112;
const G_SKY: Record<Env, [string, string]> = { gaard: ['#8fd6f5', '#fdf3dc'], slot: ['#ffc3dd', '#fff0dc'], is: ['#8fb8f2', '#e4f4ff'], skov: ['#7fd0c0', '#e9f8d2'], by: ['#8f86e0', '#ffc9b0'] };
const G_LAND: Record<Env, string> = { gaard: '#8ed481', slot: '#b5e08e', is: '#ffffff', skov: '#5fbf74', by: '#9aa0c4' };
const G_FOOT: Record<Env, string> = { gaard: '#e2604f', slot: '#ff8fba', is: '#6fa8f0', skov: '#4fae6a', by: '#f0a93a' };
function globe(g: G, e: Env, t: number, still: (k: string, f: F) => void) {
  still('', (q) => {
    const c = G_FOOT[e];
    clay(q, path((p) => { p.moveTo(-66, 2); p.quadraticCurveTo(-62, -30, -46, -40); p.lineTo(46, -40); p.quadraticCurveTo(62, -30, 66, 2); p.quadraticCurveTo(0, 14, -66, 2); }), c, -40, 8, 5); clay(q, box(-54, -46, 108, 14, 7), GOLD, -46, -32, 3);
    for (const x of [-34, 0, 34]) star(q, x, -13, 9, W);
    q.save(); q.beginPath(); q.arc(0, CY, R, 0, TAU); q.clip();
    const gr = q.createLinearGradient(0, CY - R, 0, CY + R * 0.5); gr.addColorStop(0, G_SKY[e][0]); gr.addColorStop(1, G_SKY[e][1]); q.fillStyle = gr; q.fillRect(-R, CY - R, R * 2, R * 2);
    q.translate(0, CY); inside(q, e); q.restore();
  });
  // Beboerne: de figurer, barnet har fundet til netop denne verden
  const own = store.figs.filter((f) => FIGS[f].env === e && !store.fresh.includes(f)).slice(-2), nye = store.fresh.filter((f) => FIGS[f].env === e).at(-1);
  g.save(); g.beginPath(); g.arc(0, CY, R - 2, 0, TAU); g.clip();
  if (e === 'slot') { for (let i = 0; i < 3; i++) heart(g, -40 + i * 38, CY - 46 - ((t * 9 + i * 24) % 60) + 30, 5, 'rgba(255,111,163,.55)'); }
  own.forEach((f, i) => resident(g, f, t + i * 1.7, own.length > 1 ? (i ? 34 : -36) : 24, CY + 58 + i * 4, 62));
  if (e === 'is') for (let i = 0; i < 12; i++) { const p = (t * 0.11 + i * 0.083) % 1; fill(g, circle(-78 + ((i * 53) % 156) + Math.sin(t + i) * 6, CY - R + p * R * 1.9, 2.6), '#ffffff'); }
  if (e === 'skov') for (let i = 0; i < 5; i++) { const a = Math.sin(t * 1.6 + i * 2); g.save(); g.globalAlpha *= 0.4 + a * 0.4; fill(g, circle(Math.sin(t * 0.4 + i * 1.9) * 62, CY - 8 + Math.cos(t * 0.5 + i * 2.4) * 44, 4), '#fff6a8'); g.restore(); }
  if (e === 'gaard') { const x = ((t * 7) % 230) - 115; for (const [a, b, r] of [[-12, 0, 9], [0, -6, 12], [13, 0, 8]]) fill(g, circle(x + a, CY - 56 + b, r), 'rgba(255,255,255,.9)'); }
  g.restore();
  if (e === 'by') { const u = (t * 0.22) % 1, a = Math.PI * (1 + u); at(g, Math.cos(a) * 62, CY - 4 + Math.sin(a) * 60, 1, (q) => { q.globalAlpha *= Math.sin(u * Math.PI); star(q, 0, 0, 8, GOLD, t * 3); line(q, 'rgba(255,240,170,.6)', 4, (o) => { o.moveTo(-6, 3); o.lineTo(-22, 10); }); }, a + Math.PI / 2); }
  still('g', (q) => {
    // Glasset: kant, genskin og et stort højlys
    const gr = q.createRadialGradient(-20, CY - 24, R * 0.4, 0, CY, R); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.8, 'rgba(255,255,255,.06)'); gr.addColorStop(1, 'rgba(255,255,255,.5)'); paint(q, circle(0, CY, R), gr);
    line(q, 'rgba(255,255,255,.85)', 4.5, (o) => o.arc(0, CY, R - 1, 0, TAU)); line(q, 'rgba(90,70,140,.22)', 3, (o) => o.arc(0, CY, R + 2, 0.15, 2.9));
    line(q, 'rgba(255,255,255,.8)', 9, (o) => o.arc(0, CY, R - 15, Math.PI * 1.1, Math.PI * 1.36)); line(q, 'rgba(255,255,255,.8)', 9, (o) => o.arc(0, CY, R - 15, Math.PI * 1.43, Math.PI * 1.46)); line(q, 'rgba(255,255,255,.4)', 6, (o) => o.arc(0, CY, R - 11, 0.2, 0.62));
  });
  // En helt ny ven er hoppet ud foran kuglen og vinker
  if (nye) { const h = Math.abs(Math.sin(t * 4)) * 14; shadow(g, -64, 12, 40 - h, 0.25); actor(g, 'ny' + nye, -64, 12 - h, 96 / FIGS[nye].h, (q) => FIGS[nye].draw(q, { t, happy: true, open: 0.6 }), Math.sin(t * 4) * 0.1); star(g, -112, -72 - h * 0.5, 10, GOLD, t); star(g, -24, -98 - h * 0.6, 12, PAL.pink, -t); star(g, -92, -112 - h * 0.4, 7, W, t); }
}
function resident(g: G, f: FigId, t: number, x: number, y: number, size: number) {
  const F2 = FIGS[f], fly = F2.mode === 'flyv'; actor(g, f, x, y - (fly ? 34 + Math.sin(t * 1.7) * 7 : Math.abs(Math.sin(t * 1.4)) * 3), size / F2.h, (q) => F2.draw(q, { t, happy: t % 7 < 1.5, air: fly }));
}
/** Den stillestående miniature, origo midt i kuglen. */
function inside(q: G, e: Env) {
  const c = G_LAND[e], land = (y: number, a: number, k: string, x = 0) => clay(q, path((p) => { p.moveTo(-R, R); p.lineTo(-R, y + a); p.quadraticCurveTo(x, y - a, R, y + a); p.lineTo(R, R); p.closePath(); }), k, y - a, R, 3);
  if (e === 'gaard') {
    fill(q, circle(-50, -46, 13), '#ffd75e'); land(16, 10, light(c, 0.2), -20);
    wall(q, 20, 30, 74, 52, '#e2504e'); clay(q, poly(-28, -18, -14, -44, 20, -60, 54, -44, 68, -18, 56, -16, 20, -16, -16, -16), '#6b5566', -60, -16, 3); clay(q, circle(20, -36, 8), W, -44, -28, 1); fill(q, circle(20, -36, 5), '#5a4a63');
    clay(q, box(5, -8, 30, 38, 3), W, -8, 30, 1); line(q, '#e2504e', 4, (o) => { o.moveTo(9, -4); o.lineTo(31, 26); o.moveTo(31, -4); o.lineTo(9, 26); });
    clay(q, box(-66, -18, 26, 48, [13, 13, 2, 2]), '#dfe6ee', -18, 30, 3); land(28, 6, c); for (let x = -84; x < 90; x += 19) fill(q, box(x, 36, 7, 22, 3), W); fill(q, box(-88, 42, 176, 5, 2), W);
  } else if (e === 'slot') {
    land(14, 8, light(c, 0.25)); for (const s of [-1, 1]) { wall(q, s * 38, 30, 26, 62, '#ffd9e9'); cone(q, s * 38, -30, 36, 34, '#9b6bdf'); win(q, s * 38, -4, 8, 13, '#a866c8'); }
    wall(q, 0, 30, 34, 82, '#ffe6f0'); cone(q, 0, -50, 46, 40, '#ff6fa3'); win(q, 0, -20, 11, 18, '#a866c8'); wall(q, 0, 30, 64, 32, '#fff0f6'); crenels(q, 0, 0, 62, 5, '#fff0f6'); fill(q, box(-11, 6, 22, 24, [11, 11, 0, 0]), '#a866c8');
    for (const s of [-38, 0, 38]) fill(q, circle(s, s ? -66 : -92, 3.5), GOLD); land(28, 6, c); fill(q, path((p) => { p.moveTo(-9, 28); p.lineTo(9, 28); p.quadraticCurveTo(14, 56, 34, 90); p.lineTo(-34, 90); p.quadraticCurveTo(-14, 56, -9, 28); }), '#ffe9c7');
    for (const [x, y] of [[-62, 40], [-48, 52], [56, 44], [70, 34]]) { fill(q, circle(x, y, 6), '#ff8fba'); fill(q, circle(x, y, 2.5), GOLD); }
  } else if (e === 'is') {
    for (const [x, y, w2] of [[-52, 24, 72], [42, 24, 88], [0, 26, 58]]) { clay(q, poly(x - w2 / 2, y, x, y - w2 * 0.86, x + w2 / 2, y), '#a9c6f5', y - w2, y, 3); fill(q, poly(x - w2 * 0.18, y - w2 * 0.55, x, y - w2 * 0.86, x + w2 * 0.18, y - w2 * 0.55, x + w2 * 0.06, y - w2 * 0.62, x - w2 * 0.05, y - w2 * 0.5), '#ffffff'); }
    clay(q, circle(-34, -58, 9), '#fff3c4', -67, -49, 1); land(22, 6, '#e9f5ff');
    clay(q, path((p) => { p.moveTo(-22, 34); p.arc(18, 34, 40, Math.PI, 0); p.closePath(); }), '#f4fbff', -6, 34, 4); line(q, 'rgba(110,160,220,.45)', 2.5, (o) => { o.moveTo(-18, 18); o.lineTo(54, 18); o.moveTo(-8, 4); o.lineTo(44, 4); for (const [x, y] of [[-4, 18], [20, 18], [44, 18], [8, 4], [30, 4]]) { o.moveTo(x, y); o.lineTo(x, y + 14); } });
    clay(q, path((p) => { p.moveTo(-2, 36); p.arc(18, 36, 20, Math.PI, 0); p.closePath(); }), '#ffffff', 16, 36, 2); fill(q, path((p) => { p.moveTo(6, 36); p.arc(18, 36, 12, Math.PI, 0); p.closePath(); }), '#4f7fd0'); land(36, 5, '#ffffff'); fill(q, oval(-42, 60, 26, 9), '#8fd0f5');
  } else if (e === 'skov') {
    land(8, 10, light(c, 0.25), 30); tree(q, -58, 22, 0.62, '#4fae6a', true); tree(q, 60, 18, 0.7, '#6cc46f'); tree(q, -30, 16, 0.48, '#6cc46f');
    // Feens svampehus
    clay(q, path((p) => { p.moveTo(-16, -8); p.quadraticCurveTo(-14, 18, -22, 38); p.lineTo(26, 38); p.quadraticCurveTo(18, 18, 20, -8); p.closePath(); }), '#fff1dc', -8, 38, 3); clay(q, path((p) => { p.moveTo(-44, -4); p.bezierCurveTo(-40, -62, 44, -62, 48, -4); p.quadraticCurveTo(2, 14, -44, -4); }), '#ff6258', -50, 4, 5);
    for (const [x, y, r] of [[-20, -24, 7], [6, -34, 8], [28, -18, 6], [2, -8, 5]]) fill(q, circle(x, y, r), W); fill(q, box(-6, 16, 17, 22, [9, 9, 0, 0]), '#a9714b'); fill(q, circle(16, 10, 5), '#ffe49a');
    land(34, 6, c); for (const [x, y, k] of [[-66, 44, PAL.pink], [-46, 56, PAL.yellow], [60, 46, PAL.purple], [44, 60, PAL.pink]] as const) { for (let i = 0; i < 5; i++) fill(q, circle(x + Math.cos(i * 1.257) * 4, y + Math.sin(i * 1.257) * 4, 3.4), k); fill(q, circle(x, y, 2.6), W); }
  } else {
    for (const [x, w2, h, k] of [[-62, 34, 62, '#6d7fd8'], [-28, 30, 92, '#ff8a7a'], [6, 32, 70, '#5fb8e8'], [38, 28, 104, '#9b6bdf'], [68, 30, 66, '#f0a93a']] as const) { wall(q, x, 40, w2, h, k); for (let y = 40 - h + 10; y < 26; y += 15) for (const d of [-1, 1]) fill(q, box(x + d * w2 * 0.22 - 3.5, y, 7, 8, 2), 'rgba(255,240,170,.9)'); }
    clay(q, circle(38, -70, 12), GOLD, -82, -58, 2); star(q, 38, -70, 8, PAL.red); line(q, '#5a4a63', 2.5, (o) => { o.moveTo(-28, -52); o.lineTo(-28, -68); }); fill(q, circle(-28, -69, 3.5), PAL.red);
    land(38, 3, c); fill(q, box(-90, 50, 180, 24, 0), '#6b6890'); for (let x = -80; x < 90; x += 26) fill(q, box(x, 60, 14, 4, 2), W);
  }
}
