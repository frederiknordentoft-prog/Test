/** Det, Elin selv har lavet i opgaverne, som levende ting i Legelandet. */
import { MH, MW, motivNu, tegnMotiv } from './motiv';
import { enGang, fuger } from './motiv-hjaelp';
import type { G } from '../engine/scene';
import type { Life } from './critters';
import { TAU, alpha, clamp, dark, lerp, light } from '../engine/util';
import { heartPath, starPath } from '../engine/particles';
import { store, type Env, type Made } from '../store';
import { WORDS, spell, type WordId } from '../words';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, poly, shadow, sprite } from './kit';
import { icon } from './icons';

/**
 * Opgavernes egne tegninger, så tingen er den samme som i opgaven. Spillene melder dem selv til (`motif.bead = bead`):
 * importerede vi spillene her, gik indlæsningen i ring (spil → game.ts → gave.ts → made.ts → spil).
 */
export const motif = {} as {
  bead: (g: G, k: number) => void;                             // perler: r = 40
  letter: (g: G, l: string, h: number, c: string) => void;     // lyd: stort bogstav, centreret
  wide: (l: string) => number;                                 // skriv: bogstavets bredde, når det er 100 højt
  sculpture: (g: G, w: WordId[]) => void;                      // rim: origo i bunden, 150 høj
  kitten: (g: G, f: number, l: Life) => void;                  // killing: origo ved poterne, 165 høj
  hero: (g: G, who: string, thing: string, c: string, l: { t: number; seed: number; happy?: boolean; open?: number }) => void; // helt
  hue: (c: string) => string;
  hug: (g: G, who: string) => void;                            // venner: billedet på kram-kortet, jorden ved y = 68
};

/** w/h = størrelse med origo ved bunden. worn = bæres om halsen. sky = bliver i luften. seat = her kan man stå. */
export interface MadeKind { w: number; h: number; env: Env; worn?: boolean; sky?: boolean; seat?: [number, number] }
export const MADE: Record<Made['k'], MadeKind> = {
  kaede: { w: 164, h: 124, env: 'slot', worn: true }, skilt: { w: 210, h: 196, env: 'gaard' }, is: { w: 180, h: 226, env: 'is' },
  ballon: { w: 130, h: 226, env: 'slot', sky: true }, sten: { w: 156, h: 98, env: 'gaard', seat: [0, -76] }, kurv: { w: 240, h: 186, env: 'gaard' },
  glas: { w: 124, h: 160, env: 'skov' }, signal: { w: 150, h: 150, env: 'by' }, foto: { w: 164, h: 200, env: 'slot' }, puslespil: { w: 212, h: 226, env: 'by' },
};
/** straale = hvor langt lyskasterens stråle når (i gavesalen er der lavere til loftet end i et rum). */
interface See { t: number; nat: boolean; on: boolean; straale?: number }
type Draw<K extends Made['k']> = (g: G, m: Extract<Made, { k: K }>, o: See) => void;

const GOLD = '#ffcb3a', W = '#fffaf0';
/** Statisk del med origo ved jorden: w bred, h høj og 16 enheder under origo. */
const still = (g: G, key: string, w: number, h: number, f: (q: G) => void, zoom = 1.4) => { g.save(); g.translate(0, 16 - h / 2); sprite(g, 'lav' + key, w, h, (q) => { q.translate(0, h / 2 - 16); f(q); }, zoom); g.restore(); };
const glow = (g: G, x: number, y: number, r: number, c: string, a: number) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, alpha(c, a)); q.addColorStop(0.45, alpha(c, a * 0.42)); q.addColorStop(1, alpha(c, 0)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
/** Firtakket glimt, der tændes og slukkes. */
const glint = (g: G, x: number, y: number, r: number, t: number, c = '#ffffff') => { const a = Math.max(0, Math.sin(t)) ** 4; if (a < 0.05) return; g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(a, a); g.beginPath(); starPath(g, r, 0.2, 4); g.fillStyle = c; g.fill(); g.restore(); };
const star = (g: G, x: number, y: number, r: number, c: string, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); starPath(g, r, 0.52); g.fillStyle = c; g.fill(); g.restore(); };
const tuft = (g: G, x: number, y: number, s: number, c = '#6cc46f') => clay(g, path((p) => { p.moveTo(x - 20 * s, y + 3); p.quadraticCurveTo(x - 24 * s, y - 13 * s, x - 13 * s, y - 24 * s); p.quadraticCurveTo(x - 9 * s, y - 13 * s, x - 5 * s, y - 11 * s); p.quadraticCurveTo(x - 4 * s, y - 26 * s, x + 4 * s, y - 36 * s); p.quadraticCurveTo(x + 6 * s, y - 20 * s, x + 7 * s, y - 11 * s); p.quadraticCurveTo(x + 11 * s, y - 20 * s, x + 21 * s, y - 24 * s); p.quadraticCurveTo(x + 24 * s, y - 8 * s, x + 20 * s, y + 3); p.closePath(); }), c, y - 36 * s, y + 3, 2);
const daisy = (g: G, x: number, y: number, r: number, c: string) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - 0.3; fill(g, circle(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.58, r * 0.47), c); } fill(g, circle(x, y, r * 0.36), c === GOLD ? W : GOLD); };
function bow(g: G, s: number, c: string) {
  g.save(); g.scale(s, s);
  for (const k of [-1, 1]) { clay(g, path((v) => { v.moveTo(k * 2, 4); v.quadraticCurveTo(k * 20, 18, k * 28, 40); v.lineTo(k * 17, 35); v.lineTo(k * 9, 43); v.quadraticCurveTo(k * 8, 20, 0, 6); v.closePath(); }), dark(c, 0.08), 0, 43, 2); clay(g, path((v) => { v.moveTo(0, 0); v.bezierCurveTo(k * 12, -28, k * 44, -30, k * 42, -2); v.bezierCurveTo(k * 44, 22, k * 12, 19, 0, 0); }), c, -26, 17, 4); }
  clay(g, circle(0, 0, 9.5), light(c, 0.25), -9, 9, 2); g.restore();
}
/** Perler på række langs en kurve. s = perlens størrelse i forhold til opgavens. */
function string(g: G, beads: number[], at: (u: number) => [number, number], s: number, t: number, hop = 0) {
  const n = beads.length;
  beads.forEach((k, i) => {
    const u = n > 1 ? i / (n - 1) : 0.5, [x, y] = at(u), [a, b] = at(u + 0.03), [c, d] = at(u - 0.03), h = hop ? Math.max(0, Math.sin(t * 9 - i * 0.9)) * hop : 0;
    g.save(); g.translate(x, y - h); g.rotate(Math.atan2(b - d, a - c)); g.scale(s, s); motif.bead(g, k); g.restore();
  });
}
/** Få perler samler sig midt på snoren, som de ville gøre i virkeligheden. */
const midt = (at: (u: number) => [number, number], k: number) => (u: number) => at(0.5 + (u - 0.5) * k);
/** Bogstavet i opgavernes egen streg. edge = mørk kant til broget bund. */
function letter(g: G, l: string, h: number, c: string, edge?: string) { if (edge) { g.save(); g.translate(0, h * 0.03); motif.letter(g, l, h, edge); g.restore(); } motif.letter(g, l, h, c); }

const TONES = ['#ffc987', '#9fdca4', '#9ccdfc', '#d3b4f7'], RAIN = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue];
const BALLOON = [PAL.pink, PAL.blue, PAL.orange, PAL.purple, PAL.green, PAL.red];

const DRAW: { [K in Made['k']]: Draw<K> } = {
  /** Kæden ligger på en buttet fløjlspude, som hun lagde den. */
  kaede(g, m, { t, on }) {
    still(g, 'pude', 210, 160, (q) => {
      shadow(q, 0, 2, 88, 0.3); const c = '#9d78e3', tass = (x: number, y: number, s: number) => { line(q, GOLD, 3, (v) => { for (const o of [-4, 0, 4]) { v.moveTo(x, y); v.lineTo(x + s * 6 + o, y + 16); } }); clay(q, circle(x, y, 6.5), GOLD, y - 6, y + 6, 1.5); };
      tass(-73, -110, -1); tass(73, -110, 1);
      clay(q, path((p) => { p.moveTo(-72, -112); p.quadraticCurveTo(0, -124, 72, -112); p.bezierCurveTo(68, -76, 70, -40, 80, -4); p.quadraticCurveTo(0, 14, -80, -4); p.bezierCurveTo(-70, -40, -68, -76, -72, -112); }), c, -120, 8, 10);
      q.setLineDash([1, 9]); line(q, '#ffe9a8', 3.6, (v) => { v.moveTo(-60, -102); v.quadraticCurveTo(0, -112, 60, -102); v.bezierCurveTo(57, -70, 58, -42, 66, -13); v.quadraticCurveTo(0, 0, -66, -13); v.bezierCurveTo(-58, -42, -57, -70, -60, -102); }); q.setLineDash([]);
      fill(q, oval(0, -50, 50, 38), alpha(dark(c, 0.5), 0.2)); tass(-78, -5, -1); tass(78, -5, 1);
    });
    const at = (u: number): [number, number] => { const a = (1 - u) * (Math.PI + 1) - 0.5; return [Math.cos(a) * 46, -62 + Math.sin(a) * (a > 0 && a < Math.PI ? 42 : 34)]; };
    line(g, '#ffd3ea', 3.4, (q) => { for (let i = -3; i <= 33; i++) { const [x, y] = at(i / 30); q.lineTo(x, y); } });
    const n = m.beads.length, s = clamp(2.05 / n, 0.19, 0.36); string(g, m.beads, midt(at, Math.min(1, ((n - 1) * 92 * s) / 181)), s, t, on ? 7 : 0);
    for (const u of [-0.1, 1.1]) { const [x, y] = at(u); g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.8 + u) * 0.06); sprite(g, 'lavsloejfe', 50, 50, (q) => { q.translate(0, -4); bow(q, 0.36, PAL.pink); }); g.restore(); }
    for (let i = 0; i < 3; i++) glint(g, [-46, 36, 6][i], [-64, -88, -20][i], 10, t * 1.7 + i * 2.1);
  },
  /** Ordet på et træskilt. Billedet på toppen, så det også kan læses uden at læse. */
  skilt(g, m, { t, on }) {
    const cs = [...m.text], c = ['#e2504e', '#2f86d8', '#3f9e55', '#9b5fd0', '#e8792a', '#e0589a'], wide = cs.reduce((s, l) => s + motif.wide(l) + 20, -20), s = Math.min(0.56, 164 / wide), w = WORDS.find((x) => spell(x).toUpperCase() === m.text);
    g.rotate(on ? Math.sin(t * 9) * 0.05 : Math.sin(t * 1.1) * 0.004);
    still(g, 'skilt' + m.text, 250, 236, (q) => {
      shadow(q, 4, 2, 62, 0.28);
      clay(q, path((p) => { p.moveTo(-13, 4); p.lineTo(-10, -186); p.quadraticCurveTo(0, -193, 10, -186); p.lineTo(13, 4); p.closePath(); }), '#a06a42', -190, 4, 4); for (const y of [-60, -34, -14]) line(q, 'rgba(80,45,25,.25)', 2.5, (v) => { v.moveTo(-6, y); v.quadraticCurveTo(0, y - 4, 7, y + 2); });
      // To let skæve brædder med årer og søm
      for (const [y, h, r, k, col] of [[-139, 46, -0.02, 101, '#d99c62'], [-96, 40, 0.014, 97, '#cc8d55']] as const) {
        q.save(); q.translate(0, y); q.rotate(r); const p = path((v) => { v.moveTo(-k + 9, -h / 2); v.lineTo(k - 12, -h / 2); v.quadraticCurveTo(k + 6, -h / 4, k - 3, 0); v.quadraticCurveTo(k + 5, h / 4, k - 9, h / 2); v.lineTo(-k + 7, h / 2); v.quadraticCurveTo(-k - 6, h / 4, -k + 3, 2); v.quadraticCurveTo(-k - 5, -h / 4, -k + 9, -h / 2); });
        clay(q, p, col, -h / 2, h / 2, 5); q.save(); q.clip(p); for (let i = 0; i < 4; i++) line(q, 'rgba(110,60,30,.16)', 2.6, (v) => { const a = -h / 2 + 9 + i * (h - 14) / 3; v.moveTo(-k, a); v.bezierCurveTo(-k * 0.4, a - 4, k * 0.3, a + 5, k, a - 1); }); q.restore();
        for (const a of [-k + 18, k - 18]) clay(q, circle(a, 0, 4), '#8d94a8', -4, 4, 1); q.restore();
      }
      let x = (-wide * s) / 2; q.translate(0, -118); cs.forEach((l, i) => { const k = motif.wide(l) * s; q.save(); q.translate(x + k / 2, i % 2 ? 1.5 : -1.5); q.rotate((i % 2 ? 1 : -1) * 0.025); letter(q, l, 100 * s, c[(i + cs.length) % 6], W); q.restore(); x += k + 20 * s; }); q.translate(0, 118);
      clay(q, circle(0, -182, 31), GOLD, -213, -151, 4); clay(q, circle(0, -182, 25), W, -207, -157, 1); q.save(); q.translate(0, -182); if (w) { q.scale(0.36, 0.36); icon(q, w); } else { const p = new Path2D(); heartPath(p, 16); clay(q, p, PAL.pink, -16, 16, 3); } q.restore();
      tuft(q, -20, 6, 0.85); tuft(q, 22, 6, 0.7, '#5db865'); daisy(q, -36, 0, 8, PAL.pink); daisy(q, 34, 2, 7, W); daisy(q, 4, 5, 7, GOLD);
    });
  },
  /** Isskulpturen fra Rimslottet på en sokkel af is og sne. */
  is(g, m, { t, nat, on }) {
    if (nat) glow(g, 0, -120, 170, '#9fe4ff', 0.6 + Math.sin(t * 2) * 0.06);
    still(g, 'issokkel', 230, 100, (q) => {
      shadow(q, 0, 2, 92, 0.24); clay(q, path((p) => { p.moveTo(-58, -46); p.lineTo(58, -46); p.lineTo(70, 2); p.quadraticCurveTo(0, 14, -70, 2); p.closePath(); }), '#a5dcf7', -46, 8, 5);
      for (const [a, b] of [[-46, 13], [-8, 9], [26, 15]]) fill(q, poly(a, -44, a + b, -44, a + b + 4, 6, a - 4, 6), 'rgba(255,255,255,.45)');
      clay(q, oval(0, -47, 66, 13), '#eaf8ff', -60, -34, 3); for (const x of [-56, -38, -20, 0, 20, 38, 56]) { const l = 9 + Math.abs(Math.sin(x)) * 13; fill(q, poly(x - 6, -40, x + 6, -40, x, -40 + l), '#f4fbff'); }
      for (const [x, y, r] of [[-70, 2, 15], [-52, 8, 12], [66, 4, 17], [46, 9, 11]]) clay(q, oval(x, y, r * 1.3, r * 0.8), '#f6fcff', y - r, y + r, 2);
    });
    g.save(); g.translate(0, -48); g.rotate(on ? Math.sin(t * 8) * 0.05 : 0); const z = m.words.length > 2 ? 0.94 : 1.08; g.scale(z, z); motif.sculpture(g, m.words); g.restore();
    for (let i = 0; i < 5; i++) glint(g, [-56, 48, 10, -26, 60][i], [-150, -176, -204, -84, -96][i], on ? 20 : 15, t * (on ? 5 : 1.5) + i * 1.9);
  },
  /** Ballonen med bogstavet vugger i sin snor. */
  ballon(g, m, { t, on }) {
    const c = BALLOON[(m.letter.charCodeAt(0) * 5 + m.letter.length) % 6], a = Math.sin(t * 1.3) * 0.05 + (on ? Math.sin(t * 9) * 0.12 : 0), X = a * 40 + Math.sin(t * 1.7) * 5;
    line(g, W, 3.2, (q) => { q.moveTo(0, 0); q.bezierCurveTo(16, -26, -18, -52, X, -84); });
    g.translate(X, -84); g.rotate(a); const p = 1 + (on ? Math.sin(t * 12) * 0.05 : 0); g.scale(2 - p, p);
    g.save(); g.translate(0, -72); sprite(g, 'lavballon' + m.letter, 160, 180, (q) => {
      q.translate(0, 72); clay(q, path((v) => { v.moveTo(-9, 7); v.quadraticCurveTo(-3, -1, -4, -6); v.lineTo(4, -6); v.quadraticCurveTo(3, -1, 9, 7); v.quadraticCurveTo(0, 10, -9, 7); }), dark(c, 0.1), -6, 9, 1.5);
      clay(q, path((v) => { v.moveTo(0, -3); v.bezierCurveTo(-30, -22, -61, -50, -61, -84); v.bezierCurveTo(-61, -120, -34, -141, 0, -141); v.bezierCurveTo(34, -141, 61, -120, 61, -84); v.bezierCurveTo(61, -50, 30, -22, 0, -3); }), c, -141, -3, 9);
      gloss(q, -30, -112, 9, 17, 0.6, 0.6); gloss(q, -40, -86, 4, 6, 0.4, 0.5); q.translate(2, -78); letter(q, m.letter, 74, W, dark(c, 0.3));
    }, 1.4); g.restore();
  },
  /** Et trin af regnbuestien, som man kan hoppe på. Den hviler på to skyer. */
  sten(g, m, { t, nat, on }) {
    const c = TONES[clamp(Math.floor((m.n - 1) / 5), 0, 3)], draw = (col: string, key: string) => still(g, 'sten' + m.n + key, 210, 140, (q) => {
      shadow(q, 0, 4, 88, 0.3); const top = -92, side = path((p) => { p.moveTo(-66, top + 17); p.lineTo(66, top + 17); p.quadraticCurveTo(72, -24, 60, -6); p.quadraticCurveTo(0, 13, -60, -6); p.quadraticCurveTo(-72, -24, -66, top + 17); }); clay(q, side, col, top, 8, 9);
      // Regnbuen begynder på toppen og løber ned ad forsiden som glasur
      const drip = path((p) => { p.moveTo(-67, top + 17); p.lineTo(67, top + 17); p.lineTo(68, top + 32); p.bezierCurveTo(60, top + 45, 48, top + 42, 42, top + 33); p.bezierCurveTo(34, top + 27, 24, top + 32, 14, top + 39); p.bezierCurveTo(2, top + 46, -10, top + 42, -18, top + 35); p.bezierCurveTo(-28, top + 27, -38, top + 34, -46, top + 41); p.bezierCurveTo(-56, top + 48, -66, top + 42, -68, top + 30); p.closePath(); });
      clay(q, drip, RAIN[4], top + 17, top + 46, 3); clay(q, oval(0, top + 16, 68, 19), light(col, 0.5), top - 3, top + 35, 3); q.save(); q.clip(oval(0, top + 14, 61, 15)); RAIN.forEach((k, i) => fill(q, box(-70, top - 2 + i * 6.2, 140, 7, 0), k)); fill(q, oval(-22, top + 6, 36, 4), 'rgba(255,255,255,.5)'); q.restore();
      q.font = '700 58px Fredoka, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = 10; q.strokeStyle = W; q.strokeText('' + m.n, 0, -18); q.fillStyle = '#3b2f4a'; q.fillText('' + m.n, 0, -18);
      for (const s of [-1, 1]) { const y = 2; for (const [x, r] of [[60, 14], [78, 10], [46, 9]]) clay(q, circle(s * x, y - r * 0.5, r), '#ffffff', y - r * 1.5, y + r * 0.5, 2); }
    });
    if (nat || on) glow(g, 0, -50, 130, '#ffe08a', on ? 0.8 : 0.35); draw(on ? '#ffc93c' : c, on ? 'b' : 'a');
    if (on) for (let i = 0; i < 4; i++) { const k = (t * 1.6 + i * 0.25) % 1; g.save(); g.globalAlpha *= 1 - k; star(g, (i - 1.5) * 34, -86 - k * 60, 9, RAIN[i + 1], t * 3); g.restore(); }
  },
  /** Kurven med netop de killinger, hun talte. */
  kurv(g, m, { t, on }) {
    const n = Math.min(10, m.furs.length), back = n > 5 ? Math.floor(n / 2) : 0, front = n - back, s = n < 4 ? 0.74 : 0.62;
    still(g, 'kurvbag', 290, 210, (q) => {
      shadow(q, 0, 4, 132, 0.3); const arc = (v: Pick<G, 'moveTo' | 'bezierCurveTo'>) => { v.moveTo(-92, -58); v.bezierCurveTo(-92, -206, 92, -206, 92, -58); }; line(q, dark('#d99e5f', 0.2), 15, arc); line(q, '#e0a868', 11, arc); q.setLineDash([9, 12]); line(q, 'rgba(255,240,214,.55)', 5, arc); q.setLineDash([]);
      clay(q, oval(0, -58, 112, 30), '#b27a45', -88, -28, 4); fill(q, oval(0, -54, 100, 23), '#8a5a35');
      q.save(); q.translate(76, -140); q.rotate(0.35); bow(q, 0.62, PAL.pink); q.restore();
    });
    const cat = (f: number, i: number, k: number, y: number, step: number) => { const x = (i - (k - 1) / 2) * step, j = on ? Math.abs(Math.sin(t * 7 + i * 1.3)) * 16 : 0; g.save(); g.translate(x, y - j); g.scale(s, s); motif.kitten(g, f, { t: t + i * 0.7, seed: i * 1.7 + f, happy: on, open: on ? 0.7 : 0, look: { x: Math.sin(t * 0.6 + i * 2 + f) * 0.8, y: Math.sin(t * 0.9 + i) * 0.4 } }); g.restore(); };
    g.save(); g.beginPath(); g.rect(-160, -260, 320, 232); g.clip();
    for (let i = 0; i < back; i++) cat(m.furs[i], i, back, -40, Math.min(48, 160 / back)); for (let i = 0; i < front; i++) cat(m.furs[back + i], i, front, back ? -6 : -16, Math.min(66, 178 / front)); g.restore();
    still(g, 'kurv', 290, 120, (q) => {
      const p = path((c) => { c.moveTo(-112, -58); c.bezierCurveTo(-84, -32, 84, -32, 112, -58); c.lineTo(92, -4); c.quadraticCurveTo(0, 16, -92, -4); c.closePath(); }); clay(q, p, '#d99e5f', -56, 8, 6);
      q.save(); q.clip(p); for (let r = 0; r < 4; r++) for (let i = -7; i < 8; i++) line(q, (i + r) % 2 ? 'rgba(122,82,50,.3)' : 'rgba(255,240,214,.45)', 5.5, (c) => { const x = i * 18 + (r % 2) * 9, y = -40 + r * 14 + 17 * (1 - (x / 112) ** 2); c.moveTo(x - 6.5, y); c.quadraticCurveTo(x, y + 4, x + 6.5, y); }); q.restore();
      line(q, dark('#d99e5f', 0.18), 14, (c) => { c.moveTo(-111, -59); c.bezierCurveTo(-84, -32, 84, -32, 111, -59); }); line(q, '#eebb80', 9, (c) => { c.moveTo(-111, -60); c.bezierCurveTo(-84, -34, 84, -34, 111, -60); });
    });
  },
  /** Stjernerne fra enhjørningens vej i et glas. Om natten er det en lampe. */
  glas(g, m, { t, nat, on }) {
    const lit = nat || on, n = clamp(m.stars, 1, 15), k = 1 + Math.sin(t * 2.1) * 0.05; if (lit) glow(g, 0, -66, (on ? 230 : 200) * k, '#ffe58a', 0.95);
    still(g, 'glas' + lit, 150, 196, (q) => {
      shadow(q, 0, 2, 62, 0.28); const p = path((v) => { v.moveTo(-36, -124); v.lineTo(36, -124); v.quadraticCurveTo(37, -108, 50, -98); v.quadraticCurveTo(57, -90, 57, -78); v.lineTo(55, -16); v.quadraticCurveTo(54, 4, 36, 5); v.quadraticCurveTo(0, 10, -36, 5); v.quadraticCurveTo(-54, 4, -55, -16); v.lineTo(-57, -78); v.quadraticCurveTo(-57, -90, -50, -98); v.quadraticCurveTo(-37, -108, -36, -124); });
      const gr = q.createLinearGradient(0, -124, 0, 8); (lit ? ['rgba(255,247,205,.75)', 'rgba(255,226,120,.8)'] : ['rgba(226,244,255,.72)', 'rgba(168,214,244,.62)']).forEach((c, i) => gr.addColorStop(i, c)); q.fillStyle = gr; q.fill(p); q.strokeStyle = 'rgba(255,255,255,.95)'; q.lineWidth = 4; q.stroke(p); q.strokeStyle = 'rgba(90,110,170,.3)'; q.lineWidth = 1.6; q.stroke(p);
    });
    g.save(); g.beginPath(); g.roundRect(-52, -100, 104, 102, 22); g.clip();
    // Hver stjerne svæver i sin egen lille bane; trykkes der, hvirvler de
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + t * (on ? 5 : 0.35) * (i % 2 ? 1 : 0.8), r = n < 2 ? 0 : (n > 9 ? 0.3 : 0.62) + (i % 3) * (n > 9 ? 0.36 : 0.2), x = Math.cos(a) * 30 * r, y = -48 + Math.sin(a) * 34 * r + Math.sin(t * 1.4 + i * 2) * 4, z = n > 9 ? 0.35 : n > 5 ? 0.42 : n > 2 ? 0.5 : 0.66; g.save(); g.translate(x, y); g.rotate(Math.sin(t + i) * 0.25); g.scale(z, z); jarStar(g); g.restore(); }
    g.restore();
    still(g, 'glasfor', 150, 196, (q) => {
      line(q, 'rgba(255,255,255,.75)', 7, (v) => { v.moveTo(-43, -82); v.lineTo(-42, -34); v.moveTo(-41, -20); v.lineTo(-41, -17); }); line(q, 'rgba(255,255,255,.4)', 4, (v) => { v.moveTo(44, -78); v.lineTo(43, -22); });
      clay(q, box(-42, -140, 84, 20, 8), GOLD, -140, -120, 3); clay(q, box(-34, -150, 68, 13, 6), '#ffdf73', -150, -137, 2); q.save(); q.translate(0, -112); bow(q, 0.56, '#8f7df0'); q.restore();
    });
    for (let i = 0; i < 3; i++) glint(g, [-60, 62, 16][i], [-110, -50, -152][i], lit ? 14 : 9, t * 1.6 + i * 2.3, lit ? '#fff3b0' : '#ffffff');
  },
  /** Lyskasteren. Tændt tegner den helten på himlen. */
  signal(g, m, { t, nat, on, straale = 372 }) {
    const lit = nat || on, c = motif.hue(m.c), sw = Math.sin(t * 0.7) * 0.05, a = 0.14 + sw + (on ? Math.sin(t * 6) * 0.05 : 0), X = Math.sin(a), Y = -Math.cos(a);
    if (lit) {
      const L = straale, cx = X * L, cy = -96 + Y * L, R = 88; g.save();
      const gr = g.createLinearGradient(0, -100, cx, cy); gr.addColorStop(0, 'rgba(255,226,110,.85)'); gr.addColorStop(1, 'rgba(255,214,90,.3)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-22, -100); g.lineTo(cx - R * 0.95, cy); g.lineTo(cx + R * 0.95, cy); g.lineTo(26, -100); g.fill();
      g.translate(cx, cy); g.rotate(sw); glow(g, 0, 0, R * 1.7, '#fff3b0', 0.55);
      sprite(g, `lavsignal${m.who}${m.thing}${m.c}`, 200, 200, (q) => {
        const p = circle(0, 0, 88), gd = q.createRadialGradient(0, 0, 10, 0, 0, 88); gd.addColorStop(0, '#fffbe0'); gd.addColorStop(0.75, '#fff0a0'); gd.addColorStop(1, '#ffdf6e'); q.fillStyle = gd; q.fill(p); q.save(); q.clip(p);
        q.fillStyle = alpha(c, 0.32); for (let i = 0; i < 12; i++) { q.rotate(TAU / 12); q.beginPath(); q.moveTo(0, 0); q.lineTo(-13, -100); q.lineTo(13, -100); q.fill(); }
        q.translate(0, 72); q.scale(0.74, 0.74); motif.hero(q, m.who, m.thing, m.c, { t: 0.6, seed: 0, happy: false }); q.restore(); q.strokeStyle = '#ffffff'; q.lineWidth = 5; q.stroke(p);
      }); g.restore();
    }
    still(g, 'kasterfod', 220, 180, (q) => {
      shadow(q, 0, 2, 76, 0.3); clay(q, path((p) => { p.moveTo(-54, 3); p.quadraticCurveTo(-50, -20, -30, -24); p.lineTo(30, -24); p.quadraticCurveTo(50, -20, 54, 3); p.quadraticCurveTo(0, 13, -54, 3); }), '#5563c8', -24, 9, 5); clay(q, box(-34, -30, 68, 11, 5), GOLD, -30, -19, 2); star(q, 0, -7, 9, W);
      for (const s of [-1, 1]) clay(q, path((p) => { p.moveTo(s * 30, -26); p.quadraticCurveTo(s * 62, -48, s * 54, -80); p.lineTo(s * 42, -80); p.quadraticCurveTo(s * 46, -52, s * 20, -30); p.closePath(); }), '#7f8df0', -80, -26, 3);
    });
    // Selve lampen drejer med strålen
    g.save(); g.translate(0, -78); g.rotate(a); sprite(g, 'lavlampe' + m.c + lit, 170, 170, (q) => {
      clay(q, path((p) => { p.moveTo(-52, -34); p.quadraticCurveTo(-48, 42, 0, 46); p.quadraticCurveTo(48, 42, 52, -34); p.closePath(); }), c, -34, 46, 8); clay(q, box(-60, -46, 120, 21, 10), light(c, 0.3), -46, -25, 4);
      q.save(); q.translate(0, -44); const p = oval(0, 0, 49, 13); fill(q, p, lit ? '#fffbe0' : '#cfe3f5'); if (lit) glow(q, 0, 0, 66, '#fff3b0', 0.95); else fill(q, oval(-14, -3, 19, 4), 'rgba(255,255,255,.85)'); q.restore();
      clay(q, circle(0, 6, 21), W, -15, 27, 2); star(q, 0, 7, 15, c);
      for (const s of [-1, 1]) clay(q, circle(s * 50, 2, 9), GOLD, -7, 11, 2);
    }, 1.4); g.restore();
  },
  /** Krammet i en guldramme. */
  foto(g, m, { t, on }) {
    g.rotate(on ? Math.sin(t * 8) * 0.04 : 0);
    still(g, `foto${m.who}${store.hair}${store.skin}${store.dress}${store.guli}`, 220, 240, (q) => {
      shadow(q, 6, 2, 80, 0.3); clay(q, poly(34, -8, 62, 3, 54, 5, 20, -40), '#a9714b', -40, 5, 2);
      clay(q, box(-78, -168, 156, 170, 24), '#f2b632', -168, 2, 8); clay(q, box(-68, -158, 136, 150, 17), '#ffd76a', -158, -8, 3);
      const p = box(-59, -149, 118, 132, 11); q.save(); q.clip(p); const gr = q.createLinearGradient(0, -149, 0, -20); gr.addColorStop(0, '#ffc6dd'); gr.addColorStop(0.7, '#ffeeda'); gr.addColorStop(1, '#ffeeda'); q.fillStyle = gr; q.fillRect(-70, -160, 140, 160);
      q.fillStyle = 'rgba(255,255,255,.4)'; q.save(); q.translate(0, -80); for (let i = 0; i < 14; i++) { q.rotate(TAU / 14); q.beginPath(); q.moveTo(0, 0); q.lineTo(-13, -140); q.lineTo(13, -140); q.fill(); } q.restore();
      clay(q, oval(0, -2, 90, 28), '#a9df8c', -30, 26, 3); q.translate(1, -66); q.scale(0.76, 0.76); motif.hug(q, m.who); q.restore();
      q.strokeStyle = 'rgba(120,70,20,.25)'; q.lineWidth = 3; q.stroke(p); fill(q, poly(-59, -88, 2, -149, 22, -149, -59, -66), 'rgba(255,255,255,.16)');
      q.translate(0, -172); const h = new Path2D(); heartPath(h, 25); clay(q, h, '#ff6b8e', -22, 24, 5); gloss(q, -11, -9, 5, 3.5, -0.7, 0.7);
    }, 1.5);
    for (let i = 0; i < 3; i++) { const k = (t * (on ? 0.7 : 0.22) + i * 0.33) % 1; g.save(); g.globalAlpha *= Math.sin(k * Math.PI) * (on ? 1 : 0.75); g.translate([-62, 58, 10][i] + Math.sin(t * 2 + i) * 6, -150 - k * 70); g.beginPath(); heartPath(g, on ? 11 : 8); g.fillStyle = '#ff8fba'; g.fill(); g.restore(); }
  },
  /** Puslespillet i en ramme på et staffeli. Motivet lever, når man trykker på det. */
  puslespil(g, m, { t, on }) {
    const B = 172, H = (B * MH) / MW, Y = -198, nu = motivNu(m.motiv), c = RAMME[[...m.motiv].reduce((s, l) => s + l.charCodeAt(0), m.n) % RAMME.length];
    const billedet = (q: G, tid: number) => { q.save(); q.translate(-B / 2, Y); q.beginPath(); q.roundRect(0, 0, B, H, 5); q.clip(); q.save(); q.scale(B / MW, B / MW); tegnMotiv(q, m.motiv, tid); q.restore(); q.restore(); };
    const over = (q: G) => { const p = fuger(m.n, m.m, B, H), r = box(0, 0, B, H, 5); q.save(); q.translate(-B / 2, Y); q.clip(r); q.lineJoin = 'round'; q.translate(0.5, 0.9); q.strokeStyle = 'rgba(255,255,255,.55)'; q.lineWidth = 1.3; q.stroke(p); q.translate(-0.5, -0.9); q.strokeStyle = 'rgba(59,47,74,.42)'; q.lineWidth = 1.1; q.stroke(p); q.strokeStyle = 'rgba(59,47,74,.22)'; q.lineWidth = 4; q.stroke(r); fill(q, poly(0, 62, 74, 0, 96, 0, 0, 84), 'rgba(255,255,255,.14)'); q.restore(); };
    const ramme = (q: G) => {
      shadow(q, 4, 2, 92, 0.28); line(q, '#8a5a3b', 9, (v) => { v.moveTo(0, -196); v.lineTo(16, -6); }); for (const s of [-1, 1]) { clay(q, path((p) => { p.moveTo(s * 24, -222); p.lineTo(s * 36, -222); p.lineTo(s * 88, -1); p.quadraticCurveTo(s * 82, 5, s * 74, 1); p.closePath(); }), '#c98a55', -222, 3, 3); }
      clay(q, box(-B / 2 - 15, Y - 15, B + 30, H + 30, 17), c, Y - 15, Y + H + 15, 7); clay(q, box(-B / 2 - 6, Y - 6, B + 12, H + 12, 10), light(c, 0.55), Y - 6, Y + H + 6, 2);
      clay(q, box(-96, Y + H + 11, 192, 14, 7), '#e0a868', Y + H + 11, Y + H + 25, 3);
      // En brik øverst fortæller, at det er et puslespil, og at hun selv samlede det
      q.save(); q.translate(0, Y - 15); q.rotate(0.12); const k = brik(13); q.lineJoin = 'round'; q.strokeStyle = W; q.lineWidth = 6; q.stroke(k); clay(q, k, GOLD, -19, 14, 2); gloss(q, -5, -7, 3.4, 2.2); q.restore();
    };
    if (on) g.rotate(Math.sin(t * 8) * 0.025);
    // Kun det, der hænger stille, gemmes; en tegning på vej fra lageret må ikke blive gemt som en tom plads
    if (on || nu === 'vent') { still(g, 'psramme' + c, 250, 260, ramme); billedet(g, on ? t : 1); still(g, `psfuger${m.n}x${m.m}`, 250, 260, over); if (on) for (let i = 0; i < 4; i++) glint(g, [-92, 90, -60, 74][i], [-190, -176, -70, -84][i], 15, t * 4 + i * 1.7, '#fff3b0'); return; }
    still(g, `ps${m.motiv}|${m.n}x${m.m}${nu}`, 250, 260, (q) => { ramme(q); enGang(() => billedet(q, 1)); over(q); });
  },
};

const RAMME = ['#f2b632', '#ff8f6b', '#5cb8d8', '#b48aec', '#6cc46f', '#ff8fba'];
/** En puslebrik med tap foroven og til højre og hak i de to andre sider. Halv side r, midt i (0, 0). */
export const brik = (r: number) => path((p) => { const a = r * 0.3, b = r * 0.42, h = r * 0.5; p.moveTo(-r, -r); p.lineTo(-a, -r); p.bezierCurveTo(-a * 0.3, -r - h * 0.3, -b * 1.5, -r - h * 1.3, 0, -r - h * 1.35); p.bezierCurveTo(b * 1.5, -r - h * 1.3, a * 0.3, -r - h * 0.3, a, -r); p.lineTo(r, -r); p.lineTo(r, -a); p.bezierCurveTo(r + h * 0.3, -a * 0.3, r + h * 1.3, -b * 1.5, r + h * 1.35, 0); p.bezierCurveTo(r + h * 1.3, b * 1.5, r + h * 0.3, a * 0.3, r, a); p.lineTo(r, r); p.lineTo(a, r); p.bezierCurveTo(a * 0.3, r - h * 0.3, b * 1.5, r - h * 1.3, 0, r - h * 1.35); p.bezierCurveTo(-b * 1.5, r - h * 1.3, -a * 0.3, r - h * 0.3, -a, r); p.lineTo(-r, r); p.lineTo(-r, a); p.bezierCurveTo(-r + h * 0.3, a * 0.3, -r + h * 1.3, b * 1.5, -r + h * 1.35, 0); p.bezierCurveTo(-r + h * 1.3, -b * 1.5, -r + h * 0.3, -a * 0.3, -r, -a); p.closePath(); });

/** Stjernen fra vejen, uden skygge og glød, så mange kan være sammen. */
function jarStar(g: G) { sprite(g, 'lavstj', 100, 100, (q) => { const p = path((c) => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 19 : 35; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }); q.lineJoin = 'round'; q.lineWidth = 9; q.strokeStyle = '#f2ae1c'; q.stroke(p); clay(q, p, '#ffcf3f', -36, 32, 4); gloss(q, -9, -9, 6, 4, -0.5, 0.8); }, 0.8); }

/** t = tid, nat = mørkt i rummet, on = tændt/aktiv (tryk). Origo ved bunden, midt på. */
export function drawMade(g: G, m: Made, o: See) { g.save(); (DRAW[m.k] as (g: G, m: Made, o: See) => void)(g, m, o); g.restore(); }

/** Kæden, som den hænger om halsen. Origo midt i halsudskæringen; w = halsens bredde. */
export function wearMade(g: G, m: Made, w: number) {
  if (m.k !== 'kaede') return;
  const n = m.beads.length, arc = (u: number): [number, number] => [(u - 0.5) * w, w * 0.62 * Math.max(0, 1 - (2 * u - 1) ** 2) ** 0.8];
  // Perlerne ligger lige tæt på hele buen, ikke på bredden: ellers klumper de sig i bunden
  const pts = Array.from({ length: 41 }, (_, i) => arc(i / 40)), run = [0]; for (let i = 1; i < 41; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = run[40], at = (u: number): [number, number] => { const d = clamp(u) * len, i = clamp(run.findIndex((r) => r >= d) - 1, 0, 39), k = (d - run[i]) / (run[i + 1] - run[i] || 1); return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; };
  g.save(); line(g, '#c98ad8', Math.max(2, w * 0.035), (q) => { for (const [x, y] of pts) q.lineTo(x, y); });
  const s = clamp((len * 0.92) / n / 92, 0.08, w * 0.0052); string(g, m.beads, midt(at, Math.min(0.88, ((n - 1) * 92 * s) / len)), s, 0); g.restore();
}
