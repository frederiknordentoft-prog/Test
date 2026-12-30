import type { G } from '../engine/scene';
import { TAU, dark, light } from '../engine/util';
import { INK, PAL, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow, type Color } from './kit';

export type Animal = 'ko' | 'gris' | 'faar' | 'and' | 'kat' | 'hund' | 'hane' | 'fro';
export const ANIMALS: Animal[] = ['ko', 'gris', 'faar', 'and', 'kat', 'hund', 'hane', 'fro'];
export interface Life {
  t: number; look?: { x: number; y: number }; /** Mund 0–1. */ open?: number; happy?: boolean; seed?: number;
  /** 0 = står stille, 1 = går/løber. Benene følger t. */ walk?: number;
  /** I luften (flyver) eller i vand (svømmer). */ air?: boolean; water?: boolean;
  /** Sidder på en pony. */ sit?: boolean; asleep?: boolean;
}

/** Dyr set forfra. Origo ved fødderne, ca. 190 høj, 160 bred. */
export function animal(g: G, k: Animal, l: Life) {
  const b = Math.sin(l.t * 2.2 + (l.seed ?? 0)) * 1.8, open = l.open ?? 0;
  const face = { look: l.look, blink: blinkAt(l.t, l.seed), happy: l.happy };
  if (!l.air && !l.sit) shadow(g, 0, 0, 72);
  const wag = Math.sin(l.t * (l.happy ? 14 : 3)) * 0.18;
  if (k === 'ko') {
    for (const s of [-1, 1]) { clay(g, box(s * 32 - 15, -34, 30, 34, 9), '#fffaf0', -34, 0, 3); clay(g, box(s * 32 - 16, -12, 32, 13, 6), '#6b5566', -12, 1, 2); }
    const body = oval(0, -56, 60, 42); clay(g, body, '#fffaf0', -98, -14, 6);
    g.save(); g.clip(body); fill(g, oval(-44, -70, 26, 22, 0.4), '#5a4a63'); fill(g, oval(46, -44, 22, 24, 0.2), '#5a4a63'); g.restore();
    g.translate(0, b);
    for (const s of [-1, 1]) { clay(g, path((p) => { p.moveTo(s * 30, -164); p.quadraticCurveTo(s * 52, -172, s * 46, -194); p.quadraticCurveTo(s * 28, -186, s * 22, -168); }), '#f3dfb8', -194, -164, 2); clay(g, oval(s * 66, -144, 23, 13, s * 0.35), s < 0 ? '#5a4a63' : '#fffaf0', -157, -131, 3); }
    const h = path((p) => p.roundRect(-52, -174, 104, 98, 46)); clay(g, h, '#fffaf0', -174, -76, 5);
    g.save(); g.clip(h); fill(g, oval(-36, -148, 30, 32), '#5a4a63'); g.restore();
    fill(g, oval(-25, -138, 14, 16), 'rgba(255,250,240,.96)');
    eyes(g, 0, -138, 50, 9.5, face);
    clay(g, oval(0, -96, 50, 26), '#ffb3bd', -122, -70, 4);
    for (const s of [-1, 1]) fill(g, oval(s * 19, -104, 5, 6.5), '#d97f8f');
    mouth(g, 0, -90, 24, open);
  } else if (k === 'gris') {
    line(g, '#f58fa3', 7, (c) => { c.moveTo(56, -62); c.bezierCurveTo(84, -58 + wag * 30, 66, -90, 80, -84 + wag * 20); });
    for (const s of [-1, 1]) clay(g, box(s * 30 - 14, -30, 28, 31, 9), '#f58fa3', -30, 1, 3);
    clay(g, oval(0, -56, 62, 44), '#ffabba', -100, -12, 6);
    g.translate(0, b);
    for (const s of [-1, 1]) clay(g, path((p) => { p.moveTo(s * 18, -166); p.quadraticCurveTo(s * 62, -196, s * 60, -142); p.closePath(); }), '#f58fa3', -186, -142, 4);
    clay(g, oval(0, -122, 60, 52), '#ffabba', -174, -70, 6);
    cheeks(g, 0, -106, 88, 17);
    eyes(g, 0, -136, 58, 9.5, face);
    clay(g, oval(0, -110, 25, 18), '#f58fa3', -128, -92, 3);
    for (const s of [-1, 1]) fill(g, oval(s * 8, -110, 4, 6.5), '#b8566c');
    mouth(g, 0, -87, 22, open);
  } else if (k === 'faar') {
    for (const s of [-1, 1]) clay(g, box(s * 26 - 9, -30, 18, 31, 7), '#6b5566', -30, 1, 2);
    const wool = path((p) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; p.moveTo(Math.cos(a) * 48 + 21, -62 + Math.sin(a) * 32); p.arc(Math.cos(a) * 48, -62 + Math.sin(a) * 32, 21, 0, TAU); } p.ellipse(0, -62, 50, 36, 0, 0, TAU); });
    fill(g, wool, '#fff8ea'); fill(g, oval(0, -40, 58, 20), 'rgba(59,47,74,.07)');
    g.translate(0, b);
    for (const s of [-1, 1]) clay(g, oval(s * 54, -128, 24, 12, s * 0.5), '#6b5566', -142, -114, 3);
    clay(g, path((p) => p.roundRect(-40, -160, 80, 88, 40)), '#7a6476', -160, -72, 5);
    const tuft = path((p) => { for (const [x, y, r] of [[-28, -156, 19], [0, -166, 23], [28, -156, 19]]) { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } });
    fill(g, tuft, '#fff8ea');
    eyes(g, 0, -122, 42, 8, face, true);
    fill(g, oval(0, -98, 9, 6), '#4f3f52');
    g.save(); mouth(g, 0, -90, 20, Math.max(open, 0.12)); g.restore();
  } else if (k === 'and') {
    for (const s of [-1, 1]) clay(g, oval(s * 22 + s * 4, -5, 20, 9), '#ff9a3d', -14, 4, 2);
    clay(g, path((p) => { p.moveTo(-62, -74); p.bezierCurveTo(-68, 18, 68, 18, 62, -74); p.bezierCurveTo(40, -92, -40, -92, -62, -74); }), '#ffd54d', -90, -4, 6);
    for (const s of [-1, 1]) { g.save(); g.translate(s * 54, -72); g.rotate(s * -(0.15 + (l.happy ? Math.abs(Math.sin(l.t * 14)) * 0.9 : 0))); clay(g, oval(s * 4, 18, 15, 28), '#f7bd2e', -10, 46, 4); g.restore(); }
    g.translate(0, b);
    clay(g, circle(0, -122, 49), '#ffd54d', -171, -73, 6);
    line(g, '#f7bd2e', 7, (c) => { c.moveTo(0, -169); c.quadraticCurveTo(-3, -186, -16, -186); c.moveTo(2, -169); c.quadraticCurveTo(6, -184, 14, -181); });
    cheeks(g, 0, -108, 78, 14); eyes(g, 0, -132, 44, 9.5, face);
    if (open > 0.08) clay(g, oval(0, -102 + open * 12, 21, 9 + open * 6), '#e07b22', -112, -84, 2);
    clay(g, path((p) => { p.moveTo(-31, -108); p.quadraticCurveTo(0, -132, 31, -108); p.quadraticCurveTo(0, -92, -31, -108); }), '#ff9a3d', -122, -96, 3);
  } else if (k === 'kat') {
    line(g, '#f08c3c', 15, (c) => { c.moveTo(44, -28); c.bezierCurveTo(96, -26, 70, -86 + wag * 40, 88 + wag * 40, -102); });
    clay(g, path((p) => { p.moveTo(-34, -104); p.bezierCurveTo(-64, -20, -52, 0, 0, 0); p.bezierCurveTo(52, 0, 64, -20, 34, -104); }), '#ffa552', -104, 0, 6);
    fill(g, oval(0, -38, 25, 32), '#fff1dc');
    for (const s of [-1, 1]) clay(g, oval(s * 21, -6, 19, 10), '#fff1dc', -16, 4, 2);
    g.translate(0, b);
    for (const s of [-1, 1]) { clay(g, path((p) => { p.moveTo(s * 14, -162); p.lineTo(s * 52, -192); p.lineTo(s * 57, -136); p.closePath(); }), '#ffa552', -192, -136, 4); fill(g, poly(s * 28, -162, s * 47, -178, s * 50, -146), '#ff9db0'); }
    clay(g, oval(0, -126, 60, 48), '#ffa552', -174, -78, 6);
    for (const x of [-15, 0, 15]) line(g, '#e07b2c', 6, (c) => { c.moveTo(x, -170 + Math.abs(x) * 0.25); c.lineTo(x * 0.8, -153); });
    fill(g, oval(0, -102, 27, 19), '#fff1dc');
    eyes(g, 0, -130, 56, 10, face);
    fill(g, path((p) => { p.moveTo(-8, -112); p.lineTo(8, -112); p.quadraticCurveTo(0, -101, -8, -112); }), '#ff7f8f');
    for (const s of [-1, 1]) for (const y of [-8, 2]) line(g, 'rgba(59,47,74,.35)', 2.5, (c) => { c.moveTo(s * 34, -104 + y * 0.5); c.lineTo(s * 66, -106 + y); });
    mouth(g, 0, -101, 20, open);
  } else if (k === 'hund') {
    line(g, '#a9714b', 14, (c) => { c.moveTo(42, -34); c.quadraticCurveTo(76, -44, 80 + wag * 50, -80); });
    clay(g, path((p) => { p.moveTo(-34, -104); p.bezierCurveTo(-62, -20, -50, 0, 0, 0); p.bezierCurveTo(50, 0, 62, -20, 34, -104); }), '#c98a5a', -104, 0, 6);
    fill(g, oval(0, -42, 26, 34), '#fff1dc');
    for (const s of [-1, 1]) clay(g, oval(s * 22, -6, 20, 11), '#c98a5a', -17, 5, 2);
    clay(g, box(-36, -94, 72, 14, 7), '#ff6258', -94, -80, 2); clay(g, circle(0, -76, 9), '#ffcb3a', -85, -67, 2);
    g.translate(0, b);
    clay(g, oval(0, -130, 55, 50), '#c98a5a', -180, -80, 6);
    fill(g, path((p) => { p.moveTo(-10, -178); p.quadraticCurveTo(0, -140, -17, -112); p.quadraticCurveTo(0, -84, 17, -112); p.quadraticCurveTo(0, -140, 10, -178); }), '#fff1dc');
    clay(g, oval(0, -104, 31, 23), '#fff1dc', -127, -81, 3);
    for (const s of [-1, 1]) { g.save(); g.translate(s * 44, -168); g.rotate(s * (-0.25 - wag * 0.4)); clay(g, oval(s * 9, 34, 18, 39, s * -0.1), '#8a5a3b', -5, 73, 5); g.restore(); }
    eyes(g, 0, -138, 50, 10, face);
    clay(g, oval(0, -115, 13, 9), '#4a3a4f', -124, -106, 2); gloss(g, -4, -118, 4, 2);
    mouth(g, 0, -101, 22, l.happy ? Math.max(open, 0.6) : open);
  } else if (k === 'hane') {
    for (let i = 0; i < 4; i++) line(g, ['#3f9cf0', '#4fbf63', '#ff9a3d', '#e2504e'][i], 14, (c) => { c.moveTo(34, -54); c.quadraticCurveTo(78 + i * 4, -120 + i * 22, 90 - i * 3, -86 + i * 24 + wag * 14); });
    for (const s of [-1, 1]) line(g, '#ff9a3d', 7, (c) => { c.moveTo(s * 17, -26); c.lineTo(s * 17, -4); c.moveTo(s * 17 - 13, 0); c.lineTo(s * 17, -5); c.lineTo(s * 17 + 13, 0); });
    clay(g, path((p) => { p.moveTo(-30, -112); p.bezierCurveTo(-74, -60, -56, -16, 0, -16); p.bezierCurveTo(56, -16, 74, -60, 30, -112); }), '#fff6e6', -112, -16, 6);
    for (const s of [-1, 1]) clay(g, oval(s * 48, -60, 15, 27, s * 0.25), '#f3d9b0', -88, -32, 4);
    g.translate(0, b);
    for (const [x, y, r] of [[-18, -170, 14], [20, -170, 13], [1, -179, 17]]) clay(g, circle(x, y, r), '#e2504e', y - r, y + r, 2);
    clay(g, circle(0, -128, 43), '#fff6e6', -171, -85, 5);
    for (const s of [-1, 1]) clay(g, oval(s * 7, -90, 9, 14), '#e2504e', -104, -76, 2);
    cheeks(g, 0, -116, 66, 12); eyes(g, 0, -136, 42, 9, face);
    if (open > 0.08) fill(g, poly(-13, -112, 13, -112, 0, -96 + open * 8), '#c96a18');
    clay(g, path((p) => { p.moveTo(-16, -118); p.quadraticCurveTo(0, -132, 16, -118); p.lineTo(0, -103); p.closePath(); }), '#ff9a3d', -127, -103, 2);
  } else {
    for (const s of [-1, 1]) { clay(g, oval(s * 46, -26, 27, 25), '#3fa653', -51, -1, 4); clay(g, oval(s * 45, -5, 27, 9), '#5fce74', -14, 4, 2); }
    clay(g, oval(0, -46, 54, 43), '#5fce74', -90, -3, 6); fill(g, oval(0, -36, 36, 29), '#d6f5c6');
    for (const s of [-1, 1]) clay(g, oval(s * 19, -5, 17, 8), '#5fce74', -13, 3, 2);
    g.translate(0, b);
    for (const s of [-1, 1]) clay(g, circle(s * 34, -142, 27), '#5fce74', -169, -115, 4);
    clay(g, oval(0, -106, 70, 40), '#5fce74', -146, -66, 6);
    fill(g, oval(-34, -142, 1, 1), INK); eyes(g, 0, -143, 68, 11.5, face, true);
    cheeks(g, 0, -100, 100, 16);
    mouth(g, 0, -101, 52, open);
  }
}

export type Size = 'lille' | 'mellem' | 'stor';
/** Bjørn i valgfri størrelse; origo ved fødderne, 250 høj ved scale 1. */
export function bear(g: G, l: Life, color: string, hatY?: (g: G) => void) {
  const b = Math.sin(l.t * 2 + (l.seed ?? 0)) * 2, f = { look: l.look, blink: blinkAt(l.t, l.seed), happy: l.happy };
  shadow(g, 0, 0, 86);
  for (const s of [-1, 1]) { clay(g, oval(s * 38, -16, 30, 21), color, -37, 5, 5); fill(g, oval(s * 41, -14, 15, 11), light(color, 0.55)); }
  clay(g, oval(0, -72, 66, 62), color, -134, -10, 8); fill(g, oval(0, -64, 41, 42), light(color, 0.55));
  for (const s of [-1, 1]) { g.save(); g.translate(s * 56, -108); g.rotate(-s * (l.happy ? 2.3 + Math.sin(l.t * 13) * 0.25 : 0.45)); clay(g, oval(0, 27, 18, 34), color, -7, 61, 5); g.restore(); }
  g.translate(0, b);
  for (const s of [-1, 1]) { clay(g, circle(s * 47, -218, 21), color, -239, -197, 4); fill(g, circle(s * 47, -217, 11), '#ffb3a0'); }
  clay(g, oval(0, -172, 67, 58), color, -230, -114, 8);
  clay(g, oval(0, -150, 32, 24), light(color, 0.6), -174, -126, 3);
  eyes(g, 0, -182, 58, 9.5, f); cheeks(g, 0, -158, 94, 16);
  clay(g, oval(0, -162, 13, 9), '#4a3a4f', -171, -153, 2); gloss(g, -4, -165, 4, 2);
  mouth(g, 0, -149, 20, l.open ?? 0);
  hatY?.(g);
}

/** Farvemonster. Origo midt i kroppen, ca. 200 bredt. open 0..1 åbner gabet. */
export function monster(g: G, c: Color, l: Life) {
  const col = PAL[c], open = l.open ?? 0, w = Math.sin(l.t * 2.4 + (l.seed ?? 0)) * 3, f = { look: l.look, blink: blinkAt(l.t, l.seed), happy: l.happy };
  shadow(g, 0, 92, 100, 0.24);
  const d = dark(col, 0.14);
  for (const s of [-1, 1]) clay(g, oval(s * 40, 84, 28, 14), d, 70, 98, 3);
  for (const s of [-1, 1]) { g.save(); g.translate(s * 88, 10); g.rotate(-s * (l.happy ? 2.2 + Math.sin(l.t * 14) * 0.3 : 0.5 + open * 0.9)); clay(g, oval(0, 25, 14, 32), d, -7, 57, 4); g.restore(); }
  if (c === 'red') for (const s of [-1, 1]) clay(g, path((p) => { p.moveTo(s * 30, -76); p.quadraticCurveTo(s * 40, -116, s * 66, -112); p.quadraticCurveTo(s * 62, -84, s * 56, -62); }), '#fff1dc', -114, -62, 4);
  if (c === 'blue') for (const x of [-34, 0, 34]) { line(g, d, 8, (q) => { q.moveTo(x, -78); q.quadraticCurveTo(x * 1.2, -98, x * 1.5 + w, -108); }); clay(g, circle(x * 1.5 + w, -112, 13), '#8fd0ff', -125, -99, 3); }
  if (c === 'yellow') for (let i = -3; i <= 3; i++) clay(g, path((p) => { const a = i * 0.34; p.moveTo(Math.sin(a - 0.13) * 88, -Math.cos(a - 0.13) * 82); p.lineTo(Math.sin(a) * 122, -Math.cos(a) * 114 + w); p.lineTo(Math.sin(a + 0.13) * 88, -Math.cos(a + 0.13) * 82); p.closePath(); }), '#ff9a3d', -116, -60, 2);
  if (c === 'green') for (const s of [-1, 1]) clay(g, oval(s * 58, -88, 17, 32, s * 0.5), col, -120, -58, 4);
  const body = c === 'red' ? box(-94, -88 + w, 188, 176, 72) : c === 'green' ? path((p) => { p.moveTo(0, -94 + w); p.bezierCurveTo(74, -94, 104, 88, 60, 88); p.lineTo(-60, 88); p.bezierCurveTo(-104, 88, -74, -94, 0, -94 + w); }) : oval(0, w / 2, 98, 88 - w / 2);
  clay(g, body, col, -92, 90, 11);
  g.save(); g.clip(body); g.fillStyle = light(col, 0.22);
  for (const [x, y, r] of [[-66, 46, 13], [-48, 68, 8], [68, 38, 11], [56, 62, 7], [-72, -22, 7]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  g.restore();
  if (c === 'yellow') eyes(g, 0, -34, 1, 21, f, true);
  else if (c === 'blue') { eyes(g, 0, -34, 72, 13, f, true); eyes(g, 0, -48, 0.5, 13, f, true); }
  else eyes(g, 0, -32, 66, 15, f, true);
  cheeks(g, 0, 4, 130, 20, dark(col, 0.1), 0.6);
  // Gabet
  const mw = 62 + open * 34, mh = 8 + open * 56, my = 16 - open * 8;
  if (open < 0.06) { mouth(g, 0, 18, 50, 0); return; }
  const m = path((p) => p.roundRect(-mw / 2, my, mw, mh, [Math.min(16, mh / 2), Math.min(16, mh / 2), Math.min(44, mh / 2), Math.min(44, mh / 2)]));
  fill(g, m, '#6d2440'); g.save(); g.clip(m);
  fill(g, oval(0, my + mh + 4, mw * 0.36, mh * 0.45), '#ff7f8f');
  for (const s of [-1, 1]) fill(g, box(s * mw * 0.22 - 8, my - 6, 16, 19, 5), '#fffaf0');
  g.restore();
}
