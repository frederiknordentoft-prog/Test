import type { G } from '../engine/scene';
import { starPath } from '../engine/particles';
import { INK, PAL, box, circle, clay, fill, gloss, line, mouth, oval, path, poly, shadow, sprite } from '../art/kit';
import { TAU, alpha, dark, light } from '../engine/util';
import { store } from '../store';
import type { Beat } from './beats';

/** Rapscenens ting: ghettoblastere, mikrofoner, kassetter, publikum og knapper. */

const FACE: Record<Beat['id'], { c: string; cone: string; glow: string }> = {
  boombap: { c: '#ff9a3d', cone: '#5a3a63', glow: '#ffe08a' }, disko: { c: '#ff6fae', cone: '#5b2f7a', glow: '#8ff0ff' }, pony: { c: '#c48a5c', cone: '#6b4152', glow: '#ffd98a' }, is: { c: '#74c8f2', cone: '#3f5a9c', glow: '#ffffff' },
};
/** En ghettoblaster med ansigt: højttalerne er øjne, og kassettelågen er munden. Origo ved bunden, 210 × 250. on 0–1, kick/snare 0–1. */
export function blaster(g: G, k: Beat['id'], t: number, on: number, kick: number, snare: number) {
  const f = FACE[k]; shadow(g, 0, 2, 118, 0.42);
  if (on > 0.02) { g.save(); g.globalAlpha *= on * (0.35 + kick * 0.35); const gr = g.createRadialGradient(0, -90, 30, 0, -90, 190); gr.addColorStop(0, alpha(f.glow, 0.9)); gr.addColorStop(1, alpha(f.glow, 0)); g.fillStyle = gr; g.fillRect(-190, -280, 380, 380); g.restore(); }
  sprite(g, 'rap-boks' + k, 300, 520, (q) => {
    if (k === 'is') for (const [x, r, h, c] of [[-70, -0.35, 52, '#bfeaff'], [-46, -0.12, 76, '#e6f7ff'], [66, 0.32, 58, '#d4c8ff'], [44, 0.1, 80, '#bfeaff']] as const) { q.save(); q.translate(x, -168); q.rotate(r); clay(q, poly(-14, 10, -15, -h * 0.66, 0, -h, 15, -h * 0.66, 14, 10), c, -h, 10, 4); fill(q, poly(-5, 6, -6, -h * 0.6, 0, -h * 0.85, 0, 6), 'rgba(255,255,255,.6)'); q.restore(); }
    if (k === 'pony') for (const s of [-1, 1]) { q.save(); q.translate(s * 60, -170); q.rotate(s * 0.22); clay(q, path((p) => { p.moveTo(-18, 10); p.bezierCurveTo(-22, -20, -10, -44, 0, -50); p.bezierCurveTo(12, -42, 22, -18, 18, 10); }), f.c, -50, 10, 4); fill(q, path((p) => { p.moveTo(-9, 6); p.bezierCurveTo(-12, -14, -4, -28, 0, -34); p.bezierCurveTo(6, -26, 12, -12, 9, 6); }), '#ffb3bd'); q.restore(); }
    // Håndtag
    if (k !== 'pony') line(q, dark(f.c, 0.28), 15, (p) => { p.moveTo(-58, -160); p.lineTo(-52, -196); p.quadraticCurveTo(-50, -206, -38, -206); p.lineTo(38, -206); p.quadraticCurveTo(50, -206, 52, -196); p.lineTo(58, -160); });
    for (const s of [-1, 1]) clay(q, box(s * 74 - 17, -14, 34, 18, 7), dark(f.c, 0.32), -14, 4, 3);
    clay(q, box(-105, -172, 210, 166, 30), f.c, -172, -6, 9); fill(q, box(-92, -160, 184, 142, 22), alpha(dark(f.c, 0.3), 0.18));
    if (k === 'boombap') { fill(q, path((p) => { p.moveTo(-105, -60); p.lineTo(-40, -172); p.lineTo(-10, -172); p.lineTo(-95, -24); p.quadraticCurveTo(-105, -30, -105, -60); }), 'rgba(255,224,138,.45)');
      clay(q, path((p) => { p.moveTo(-56, -176); p.bezierCurveTo(-56, -250, 48, -254, 54, -180); p.closePath(); }), '#4f86e8', -246, -176, 6); clay(q, path((p) => { p.moveTo(-50, -184); p.bezierCurveTo(-90, -190, -112, -178, -116, -166); p.quadraticCurveTo(-78, -168, -40, -174); p.closePath(); }), '#3567c8', -190, -166, 3); fill(q, circle(0, -236, 6), '#3567c8'); q.save(); q.translate(4, -206); q.beginPath(); starPath(q, 15); q.fillStyle = '#ffcb3a'; q.fill(); q.restore(); }
    if (k === 'pony') { for (const [x, y, r, c] of [[-38, -176, 23, '#9b6bdf'], [-10, -188, 26, '#c59bff'], [20, -186, 24, '#9b6bdf'], [44, -174, 19, '#c59bff']] as const) clay(q, circle(x, y, r), c, y - r, y + r, 4); clay(q, oval(4, -160, 30, 20), '#c59bff', -180, -140, 4); }
    if (k === 'is') { clay(q, path((p) => { p.moveTo(-108, -150); p.bezierCurveTo(-110, -186, -60, -184, -40, -178); p.bezierCurveTo(-10, -190, 30, -186, 48, -178); p.bezierCurveTo(90, -186, 110, -176, 107, -150); p.bezierCurveTo(98, -138, 88, -142, 84, -152); p.bezierCurveTo(70, -140, 54, -144, 48, -154); p.bezierCurveTo(20, -146, -4, -146, -18, -156); p.bezierCurveTo(-40, -138, -62, -146, -70, -154); p.bezierCurveTo(-82, -136, -100, -138, -108, -150); }), '#ffffff', -186, -138, 5); }
    if (k === 'disko') { for (let i = 0; i < 9; i++) { q.save(); q.translate(-88 + i * 22, -16 - (i % 2) * 3); q.beginPath(); starPath(q, 7); q.fillStyle = i % 2 ? '#ffe08a' : '#8ff0ff'; q.fill(); q.restore(); } }
  });
  // Diskokuglen drejer rundt på håndtaget
  if (k === 'disko') { g.save(); g.translate(0, -232); clay(g, circle(0, 0, 40), '#cfd6f2', -40, 40, 6); g.save(); g.clip(circle(0, 0, 40)); for (let r = -3; r <= 3; r++) for (let i = -4; i < 5; i++) { const a = (i / 9) * Math.PI + (((t * (0.4 + on)) % 1) * Math.PI) / 9, y = r * 12, w = Math.sqrt(Math.max(0, 1600 - y * y)), x = Math.sin(a) * w; g.fillStyle = `hsla(${(i * 53 + r * 71 + 720 + t * 40 * on) % 360},85%,${72 + ((i * i + r) % 3) * 8}%,.75)`; g.fillRect(x - Math.cos(a) * 6, y - 5, Math.cos(a) * 11, 10); } g.restore(); gloss(g, -14, -16, 9, 6, -0.6, 0.8); g.restore(); }
  const eye = 1 + kick * 0.16 * on;
  for (const s of [-1, 1]) {
    g.save(); g.translate(s * 54, -100); g.scale(eye, eye);
    clay(g, circle(0, 0, 42), f.cone, -42, 42, 5); clay(g, circle(0, 0, 33), '#fffaf0', -33, 33, 4);
    const lx = Math.sin(t * 0.8) * 6, ly = on > 0.5 ? -kick * 5 : Math.sin(t * 0.5) * 3, bl = (t + (k.length * 0.9)) % 4.1 < 0.14;
    if (bl) line(g, INK, 6, (q) => { q.moveTo(-18, 2); q.quadraticCurveTo(0, 12, 18, 2); }); else { fill(g, circle(lx, ly, 16), INK); fill(g, circle(lx - 5, ly - 6, 5.5), '#fff'); fill(g, circle(lx + 5, ly + 6, 2.6), 'rgba(255,255,255,.8)'); }
    g.restore();
  }
  mouth(g, 0, -50, 46, on * (0.15 + snare * 0.85));
}

/** Rund lille knap med eget billede. */
export function disc(g: G, key: string, c: string, r: number, f: (g: G) => void) { sprite(g, 'rap-k' + key, r * 2 + 40, r * 2 + 40, (q) => { shadow(q, 0, r + 2, r * 1.05, 0.35); clay(q, circle(0, 0, r), c, -r, r, r * 0.14); f(q); gloss(q, -r * 0.38, -r * 0.64, r * 0.27, r * 0.1, -0.4, 0.4); }); }
export const W = '#fffaf0';
export function micHead(g: G, s = 1) {
  g.save(); g.scale(s, s); clay(g, box(-9, 14, 18, 62, 8), '#4a3d78', 14, 76, 3); clay(g, box(-13, 10, 26, 13, 5), '#ffcb3a', 10, 23, 2); const h = oval(0, -6, 21, 23); clay(g, h, '#cfd3e6', -29, 17, 5);
  g.save(); g.clip(h); for (let i = -4; i < 5; i++) { line(g, 'rgba(70,60,110,.35)', 1.8, (q) => { q.moveTo(i * 8 - 24, -32); q.lineTo(i * 8 + 24, 20); q.moveTo(i * 8 + 24, -32); q.lineTo(i * 8 - 24, 20); }); } g.restore(); gloss(g, -8, -15, 5, 7, 0.4, 0.75); g.restore();
}
/** Mikrofon på stativ. Origo ved foden, h høj. */
export function micStand(g: G, h: number) { sprite(g, 'rap-stativ' + h, 160, h * 2 + 80, (q) => { shadow(q, 0, 0, 44, 0.35); clay(q, oval(0, -4, 36, 11), '#4a3d78', -15, 7, 4); clay(q, box(-5, -h + 40, 10, h - 44, 5), '#8d84b8', -h + 40, -4, 3); q.save(); q.translate(0, -h + 24); q.rotate(-0.3); micHead(q, 1.1); q.restore(); }); }
/** Mikrofonen i Elins hånd (hendes "tænke"-stilling har hånden ved hagen). Tegnes oven på Elin, i hendes koordinater. */
export function micInHand(g: G) { g.save(); g.translate(5, -186); g.rotate(-0.72); micHead(g, 0.86); g.restore(); clay(g, circle(22, -168, 12.5), store.skin, -181, -156, 3); for (const [x, y] of [[13, -173], [16, -164]]) line(g, dark(store.skin, 0.12), 2.2, (q) => { q.moveTo(x, y); q.lineTo(x + 9, y + 3); }); }

const HEAD = ['bjoern', 'kanin', 'kat', 'pony', 'krone', 'horn', 'hue', 'fe', 'mus'] as const;
/** Publikum bagfra: runde hoveder med ører, kroner og horn. Hopper i takt og rækker hænderne op. */
export function crowd(g: G, w: number, y: number, beat: number, joy: number, t: number) {
  const n = Math.round(w / 104);
  for (const row of [1, 0]) for (let i = 0; i < n + row; i++) {
    const k = HEAD[(i * 4 + row * 3 + 1) % 9], ph = (i * 0.37 + row * 0.5) % 1, hop = Math.abs(Math.sin((beat + ph * 0.16) * Math.PI)) * (7 + joy * 20), x = (i + 0.5 - row * 0.5) * (w / n) + Math.sin(t * 0.7 + i * 2) * 4, c = row ? '#43307f' : '#2f2160', s = (row ? 0.86 : 1) * (0.92 + ph * 0.2);
    g.save(); g.translate(x, y - row * 34 - hop); g.scale(s, s);
    const up = Math.max(0, Math.sin(beat * Math.PI + i * 1.9)) * 0.35 + joy;
    if (up > 0.15) for (const d of [-1, 1]) { const a = Math.min(1, up) * (0.8 + 0.2 * Math.sin(beat * Math.PI * 2 + i + d)); line(g, c, 17, (q) => { q.moveTo(d * 40, 34); q.quadraticCurveTo(d * 62, 0, d * (54 + 6 * Math.sin(t * 6 + i)), 34 - a * 112); }); fill(g, circle(d * (54 + 6 * Math.sin(t * 6 + i)), 28 - a * 112, 12), light(c, 0.1)); }
    sprite(g, 'rap-hoved' + k + row, 150, 190, (q) => {
      const L = light(c, 0.13), cl = (p: Path2D, y0: number, y1: number, d = 3) => clay(q, p, c, y0, y1, d); q.translate(0, 20);
      if (k === 'bjoern' || k === 'mus') for (const d of [-1, 1]) cl(circle(d * 31, -40, k === 'mus' ? 23 : 16), -60, -20, 3);
      if (k === 'kanin') for (const d of [-1, 1]) { q.save(); q.translate(d * 17, -44); q.rotate(d * 0.16); cl(oval(0, -26, 11, 34), -60, 8, 3); q.restore(); }
      if (k === 'kat') for (const d of [-1, 1]) cl(poly(d * 8, -44, d * 40, -72, d * 42, -20), -72, -20, 3);
      if (k === 'krone') clay(q, path((p) => { p.moveTo(-26, -40); p.lineTo(-30, -72); p.lineTo(-14, -56); p.lineTo(0, -80); p.lineTo(14, -56); p.lineTo(30, -72); p.lineTo(26, -40); p.closePath(); }), '#c98f2e', -78, -40, 3);
      if (k === 'horn') { clay(q, poly(-8, -42, 0, -90, 8, -42), '#c98f2e', -90, -42, 2); for (const d of [-1, 1]) cl(poly(d * 20, -42, d * 34, -66, d * 40, -30), -66, -30, 2); }
      if (k === 'pony') { for (const d of [-1, 1]) cl(poly(d * 18, -44, d * 30, -72, d * 40, -30), -72, -30, 2); }
      if (k === 'fe') for (const d of [-1, 1]) { line(q, c, 4, (p) => { p.moveTo(d * 8, -44); p.quadraticCurveTo(d * 10, -70, d * 24, -76); }); clay(q, circle(d * 26, -77, 7), '#c98f2e', -84, -70, 2); }
      cl(box(-52, 26, 104, 70, 34), 26, 96, 5); cl(circle(0, -8, 43), -51, 35, 5);
      if (k === 'hue') { clay(q, path((p) => { p.moveTo(-44, -10); p.bezierCurveTo(-46, -66, 46, -66, 44, -10); p.closePath(); }), '#5a3f9c', -56, -10, 4); clay(q, circle(0, -58, 12), L, -70, -46, 2); }
      if (k === 'pony' || k === 'horn') clay(q, path((p) => { p.moveTo(-16, -50); p.bezierCurveTo(22, -58, 26, -10, 12, 40); p.bezierCurveTo(2, 58, -20, 40, -14, 10); p.closePath(); }), '#6a4bb0', -52, 50, 4);
      // Lyset fra scenen på issen
      q.save(); q.globalAlpha = 0.5; line(q, '#c79bff', 4, (p) => p.arc(0, -8, 40, Math.PI * 1.2, Math.PI * 1.8)); q.restore();
    });
    g.restore();
  }
}

/** Kassettebånd 150 × 98. spin drejer hjulene. */
export function tape(g: G, c: string, spin: number, label: (g: G) => void) {
  shadow(g, 0, 50, 76, 0.3); clay(g, box(-75, -49, 150, 98, 14), c, -49, 49, 6); fill(g, box(-64, -40, 128, 54, 9), W); label(g);
  clay(g, box(-42, 14, 84, 26, 13), '#4a3d78', 14, 40, 3); for (const s of [-1, 1]) { g.save(); g.translate(s * 25, 27); g.rotate(spin); fill(g, circle(0, 0, 10), W); g.fillStyle = '#4a3d78'; for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.fillRect(-1.8, 3, 3.6, 7); } g.restore(); }
  for (const s of [-1, 1]) fill(g, circle(s * 65, 39, 3.5), 'rgba(46,31,71,.35)');
}

// ---- Billeder på knapperne ----
export const PAD: Record<'scratch' | 'klap' | 'klokke' | 'horn' | 'yeah', { c: string; f: (g: G) => void }> = {
  scratch: { c: '#ff6fae', f: (g) => { clay(g, circle(0, 0, 33), '#372b63', -33, 33, 4); for (const r of [27, 21]) { g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; g.stroke(circle(0, 0, r)); } fill(g, circle(0, 0, 12), '#ffcb3a'); fill(g, circle(0, 0, 3.5), '#372b63'); fill(g, path((p) => { p.moveTo(0, 0); p.arc(0, 0, 31, -0.95, -0.5); }), 'rgba(255,255,255,.25)'); line(g, W, 6, (q) => { q.arc(0, 0, 41, -0.5, 0.5); }); } },
  klap: { c: '#ffb02e', f: (g) => { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.translate(7, 6); g.rotate(0.32); const h = path((p) => { p.moveTo(-6, 26); p.bezierCurveTo(-12, 6, -10, -8, -8, -28); p.bezierCurveTo(-7, -36, 2, -36, 3, -28); p.lineTo(5, -32); p.bezierCurveTo(8, -38, 15, -35, 15, -28); p.lineTo(16, -22); p.bezierCurveTo(20, -26, 26, -23, 25, -16); p.lineTo(22, 12); p.quadraticCurveTo(18, 30, 6, 30); p.closePath(); }); clay(g, h, s < 0 ? '#ffd9bd' : '#ffe6d2', -36, 30, 4); g.restore(); } for (const a of [-2.1, -1.57, -1.04]) line(g, W, 5, (q) => { q.moveTo(Math.cos(a) * 36, Math.sin(a) * 34); q.lineTo(Math.cos(a) * 45, Math.sin(a) * 43); }); } },
  klokke: { c: '#4fbf8a', f: (g) => { g.save(); g.rotate(0.18); line(g, '#c98f2e', 7, (q) => q.arc(0, -28, 9, Math.PI, 0)); clay(g, path((p) => { p.moveTo(-15, -28); p.lineTo(15, -28); p.lineTo(27, 26); p.quadraticCurveTo(0, 36, -27, 26); p.closePath(); }), '#ffcb3a', -28, 32, 6); fill(g, oval(0, 28, 22, 5), '#a86f1f'); fill(g, circle(3, 33, 6), '#7a5420'); gloss(g, -10, -4, 4, 14, 0.2, 0.6); g.restore(); } },
  horn: { c: '#4f9cf0', f: (g) => { g.save(); g.rotate(-0.22); clay(g, box(-40, -9, 20, 18, 7), '#ff6258', -9, 9, 3); clay(g, path((p) => { p.moveTo(-22, -8); p.bezierCurveTo(0, -9, 14, -16, 30, -32); p.quadraticCurveTo(40, 0, 30, 32); p.bezierCurveTo(14, 16, 0, 9, -22, 8); p.closePath(); }), '#ffcb3a', -32, 32, 5); clay(g, oval(31, 0, 8, 32), '#f0a92c', -32, 32, 3); g.restore(); } },
  yeah: { c: '#9b6bdf', f: (g) => { fill(g, path((p) => { p.roundRect(-34, -30, 68, 50, 20); p.moveTo(-14, 16); p.lineTo(-20, 36); p.lineTo(6, 18); p.closePath(); }), W); g.save(); g.translate(0, -5); g.beginPath(); starPath(g, 17); g.fillStyle = PAL.pink; g.fill(); g.restore(); } },
};
