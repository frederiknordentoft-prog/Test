import type { G } from '../engine/scene';
import { TAU, alpha, clamp, dark, lerp, light, mix } from '../engine/util';
import { heartPath, starPath } from '../engine/particles';
import { INK, box, circle, clay, fill, gloss, line, oval, path, poly, sprite } from '../art/kit';
import { krus, roer } from '../art/folk';
import { RO, ansigt, type Blik, type Fjaes, type Mimik, type Oeje } from './ansigt';

/**
 * Gæsterne, set forfra bag disken. (0, 0) er midt på diskens bagkant; hovedet er ca. 200 bredt og sidder omkring y = -200.
 * Alt fast er sprites, så kun ansigt, arme og det, der bevæger sig, tegnes på ny.
 */
export type GaestId = 'monster' | 'prinsesse' | 'enhjoerning' | 'trold' | 'snemand' | 'mus' | 'drage' | 'robot' | 'pirat';
export const GAESTER: GaestId[] = ['monster', 'prinsesse', 'enhjoerning', 'trold', 'snemand', 'mus', 'drage', 'robot', 'pirat'];

export interface Stand {
  t: number; m: Mimik; blik: Blik; slags: Oeje; blink: number; tale: number; tyg: number;
  /** Krop: flyt, drej og klem. */ dx: number; dy: number; rot: number; sx: number; sy: number;
  /** Hoved for sig. */ hx: number; hy: number; hrot: number; hs: number;
  /** Arme: 0 = på disken, 1 = i vejret. mund: hånden op til munden. */ armL: number; armR: number; mundL: number; mundR: number;
  /** Maven vokser, når de har spist. */ mave: number;
  /** Gæstens egen ting: kronen hopper, hornet lyser, vingerne basker, hatten letter. */ egen: number;
  /** Regnbue i håret, 0–1. */ regnbue: number;
  /** Klatter i ansigtet: farve, plads, størrelse. */ klat: { x: number; y: number; r: number; c: string }[];
}
export const stand = (t = 0): Stand => ({ t, m: { ...RO }, blik: { x: 0, y: 0 }, slags: 'norm', blink: 0, tale: 0, tyg: 0, dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, hx: 0, hy: 0, hrot: 0, hs: 1, armL: 0, armR: 0, mundL: 0, mundR: 0, mave: 0, egen: 0, regnbue: 0, klat: [] });

/** Steder, der kan prikkes til. navn styrer svaret. */
export interface Prik { navn: string; x: number; y: number; r: number }
interface Look {
  fjaes: Fjaes; /** Halsen, som hovedet drejer om. */ hals: [number, number]; tint: { x: number; y: number; r: number };
  /** Skuldre og hænder. */ skulder: [number, number]; hvile: [number, number]; arm: string; ærme?: string; haand: string; tyk: number; haandR: number;
  bag?: (g: G, s: Stand) => void; krop: (g: G, s: Stand) => void; hoved: (g: G, s: Stand) => void; foran?: (g: G, s: Stand) => void;
  prik: Prik[];
}
const REGN = ['#ff6258', '#ff9a3d', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf'];
const sp = (g: G, k: string, x: number, y: number, w: number, h: number, f: (g: G) => void) => { g.save(); g.translate(x, y); sprite(g, 'koek' + k, w, h, (q) => { q.translate(-x, -y); f(q); }); g.restore(); };
const two = (f: (s: number) => void) => { f(-1); f(1); };
const kron = (g: G, w: number, h: number, sten: string) => { clay(g, path((p) => { p.moveTo(-w * 0.9, 6); p.lineTo(-w, -h * 0.7); p.quadraticCurveTo(-w * 0.7, -h * 0.1, -w * 0.5, -h * 0.85); p.quadraticCurveTo(-w * 0.25, -h * 0.1, 0, -h); p.quadraticCurveTo(w * 0.25, -h * 0.1, w * 0.5, -h * 0.85); p.quadraticCurveTo(w * 0.7, -h * 0.1, w, -h * 0.7); p.lineTo(w * 0.9, 6); p.quadraticCurveTo(0, 20, -w * 0.9, 6); }), '#ffc531', -h, 14, 4); for (const [x, y] of [[-w, -h * 0.72], [-w * 0.5, -h * 0.87], [0, -h * 1.02], [w * 0.5, -h * 0.87], [w, -h * 0.72]]) clay(g, circle(x, y, 6), '#fff1c9', y - 6, y + 6, 1); clay(g, path((p) => heartPath(p, 10)), sten, -10, 10, 2); two((s) => clay(g, circle(s * w * 0.55, 2, 5.5), light(sten, 0.4), -4, 8, 1)); };

export const LOOK: Record<GaestId, Look> = {
  // Lidt ulækkert: savl, slim ned ad hovedet, skæve tænder, vorter og et øje på stilk
  monster: {
    fjaes: { oejne: [{ x: -50, y: -206, r: 39 }, { x: 14, y: -309, r: 17 }, { x: 48, y: -212, r: 30 }], iris: '#7ac943', laag: '#8b5fcb', bryn: '#5f3d96', mund: { x: 0, y: -118, w: 138 }, taender: 'monster', svaelg: '#4b1b52', laebe: '#5f3d96', kinder: { y: -146, gab: 78, r: 26 } },
    hals: [0, -20], tint: { x: 0, y: -170, r: 170 }, skulder: [104, -104], hvile: [112, -4], arm: '#9a6fd6', haand: '#9a6fd6', tyk: 32, haandR: 23,
    bag(g, s) { const w = Math.sin(s.t * 1.7) * 5; roer(g, '#9a6fd6', 15, (q) => { q.moveTo(6, -262); q.quadraticCurveTo(20 + w, -285, 14 + w, -306); }); fill(g, circle(14 + w * 0.8, -309, 24), '#8b5fcb'); },
    krop() {},
    hoved(g, s) {
      sp(g, 'mo', 0, -146, 290, 330, (q) => {
        two((d) => clay(q, path((p) => { p.moveTo(d * 58, -258); p.quadraticCurveTo(d * 66, -300, d * 96, -300); p.quadraticCurveTo(d * 98, -262, d * 88, -238); p.closePath(); }), '#ffe3ae', -300, -240, 4));
        const k = path((p) => { p.moveTo(-134, 14); p.bezierCurveTo(-146, -70, -132, -110, -124, -150); p.bezierCurveTo(-124, -220, -104, -276, -40, -272); p.bezierCurveTo(-24, -286, 18, -288, 34, -272); p.bezierCurveTo(98, -276, 124, -226, 122, -156); p.bezierCurveTo(132, -104, 146, -70, 134, 14); p.closePath(); });
        clay(q, k, '#9a6fd6', -284, 14, 13); q.save(); q.clip(k);
        fill(q, oval(0, 6, 92, 70), '#b795ea'); for (const [x, y, r] of [[-104, -92, 15], [-84, -62, 8], [106, -120, 12], [92, -84, 18], [-108, -190, 9], [100, -226, 10], [70, -66, 7]]) fill(q, circle(x, y, r), '#7e52bd');
        for (const [x, y, r] of [[-92, -124, 7], [108, -168, 8], [84, -40, 6]]) clay(q, circle(x, y, r), '#c6a4f2', y - r, y + r, 1.5); q.restore();
        // Slimen løber ned fra issen
        const sl = path((p) => { p.moveTo(-74, -262); p.bezierCurveTo(-50, -300, 40, -302, 74, -262); p.quadraticCurveTo(84, -246, 80, -226); p.quadraticCurveTo(72, -214, 66, -232); p.quadraticCurveTo(56, -252, 44, -248); p.quadraticCurveTo(34, -246, 32, -230); p.quadraticCurveTo(24, -218, 18, -234); p.quadraticCurveTo(10, -252, -8, -250); p.quadraticCurveTo(-54, -258, -74, -262); });
        clay(q, sl, '#a8dc3f', -296, -216, 5); gloss(q, -20, -276, 22, 6, -0.12, 0.6); fill(q, circle(40, -268, 5), 'rgba(255,255,255,.5)');
      });
      const l = (s.t * 0.33) % 1; g.save(); g.globalAlpha *= Math.min(1, (1 - l) * 5); fill(g, oval(76, -222 + l * l * 200, 6, 9 + l * 5), '#a8dc3f'); g.restore();
    },
    prik: [{ navn: 'stilk', x: 14, y: -309, r: 34 }, { navn: 'naese', x: 0, y: -165, r: 28 }, { navn: 'mave', x: 0, y: -38, r: 62 }],
  },
  prinsesse: {
    fjaes: { oejne: [{ x: -38, y: -200, r: 27 }, { x: 38, y: -200, r: 27 }], iris: '#8a5230', laag: '#8d5a3c', vipper: true, bryn: '#33232f', brynW: 5, mund: { x: 0, y: -146, w: 56 }, taender: 'boern', laebe: '#a8344f', kinder: { y: -160, gab: 56, r: 24 } },
    hals: [0, -112], tint: { x: 0, y: -190, r: 110 }, skulder: [60, -92], hvile: [92, -4], arm: '#8d5a3c', ærme: '#ff8fba', haand: '#fffaf4', tyk: 20, haandR: 15,
    bag(g, s) { sp(g, 'pr1', 0, -200, 230, 200, (q) => clay(q, krus(0, -206, 88, 78, 14, 13, 0.2), '#3a2836', -292, -112, 8)); const w = Math.sin(s.t * 2.1) * 4; two((d) => { for (let i = 0; i < 5; i++) { const x = d * (84 + i * 5) + w * i * 0.3, y = -172 + i * 25; fill(g, oval(x, y, 18 - i, 16), i % 2 ? '#3a2836' : '#46323f'); gloss(g, x - 5, y - 5, 6, 3, -0.5, 0.18); } sp(g, 'prs' + d, d * 106, -48, 60, 44, (q) => { q.translate(d * 106, -48); two((k) => clay(q, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(k * 8, -20, k * 28, -18, k * 25, 0); p.bezierCurveTo(k * 28, 18, k * 8, 20, 0, 0); }), '#ff5f98', -16, 16, 3)); clay(q, circle(0, 0, 7), '#ff9cc0', -7, 7, 1); }); }); },
    krop(g, s) { g.save(); g.scale(1 + s.mave * 0.16, 1); sp(g, 'pr2', 0, -56, 230, 130, (q) => {
      clay(q, box(-15, -126, 30, 40, 12), '#7d4d32', -126, -90, 3);
      clay(q, path((p) => { p.moveTo(-56, -106); p.quadraticCurveTo(0, -84, 56, -106); p.bezierCurveTo(70, -70, 58, -50, 84, 6); p.lineTo(-84, 6); p.bezierCurveTo(-58, -50, -70, -70, -56, -106); }), '#ff8fba', -108, 6, 7);
      two((d) => clay(q, krus(d * 66, -92, 26, 21, 8, 6), '#ffb3d0', -118, -66, 4)); fill(q, path((p) => { p.moveTo(-34, -102); p.quadraticCurveTo(0, -64, 34, -102); p.quadraticCurveTo(0, -86, -34, -102); }), '#fff3f8');
      line(q, '#ffc531', 7, (c) => { c.moveTo(-55, -40); c.quadraticCurveTo(0, -28, 55, -40); }); clay(q, path((p) => { p.addPath(path((r) => heartPath(r, 11)), new DOMMatrix([1, 0, 0, 1, 0, -35])); }), '#ff4f7b', -46, -22, 2); for (const [x, y] of [[-46, -14], [-16, -8], [18, -10], [50, -16]]) fill(q, circle(x, y, 4), '#ffd6e6');
    }); g.restore(); },
    hoved(g) { sp(g, 'pr3', 0, -184, 220, 170, (q) => {
      two((d) => { clay(q, oval(d * 82, -182, 13, 17), '#8d5a3c', -199, -165, 2); clay(q, circle(d * 84, -160, 6), '#ffc531', -166, -154, 1); });
      const f = path((p) => { p.moveTo(-82, -204); p.bezierCurveTo(-86, -140, -48, -108, 0, -108); p.bezierCurveTo(48, -108, 86, -140, 82, -204); p.bezierCurveTo(78, -268, -78, -268, -82, -204); }); clay(q, f, '#a06a48', -256, -108, 6);
      clay(q, path((p) => { p.moveTo(-87, -192); p.bezierCurveTo(-98, -290, 98, -290, 87, -192); p.bezierCurveTo(80, -224, 60, -246, 0, -252); p.bezierCurveTo(-60, -246, -80, -224, -87, -192); }), '#46323f', -268, -192, 5); gloss(q, -30, -254, 26, 6, -0.25, 0.3);
      line(q, '#7d4d32', 4, (c) => { c.moveTo(-6, -168); c.quadraticCurveTo(0, -163, 6, -168); });
    }); },
    foran(g, s) { g.save(); g.translate(0, -258 - s.egen * 70); g.rotate(s.egen * TAU * (s.egen < 1 ? 1 : 0) * 0.99); sp(g, 'prk', 0, -22, 140, 100, (q) => kron(q, 50, 46, '#ff4f7b')); g.restore(); },
    prik: [{ navn: 'krone', x: 0, y: -284, r: 50 }, { navn: 'naese', x: 0, y: -170, r: 24 }, { navn: 'mave', x: 0, y: -46, r: 54 }],
  },
  enhjoerning: {
    fjaes: { oejne: [{ x: -52, y: -206, r: 28 }, { x: 52, y: -206, r: 28 }], iris: '#4b86d8', laag: '#f3e4ee', vipper: true, bryn: '#d7a9c6', brynW: 5, mund: { x: 0, y: -116, w: 78 }, taender: 'hest', laebe: '#b8607f', kinder: { y: -162, gab: 74, r: 24 } },
    hals: [0, -80], tint: { x: 0, y: -180, r: 130 }, skulder: [58, -70], hvile: [94, -6], arm: '#fff8f4', haand: '#d9a3c9', tyk: 28, haandR: 18,
    bag(g, s) { const w = Math.sin(s.t * 1.8) * 6 + s.egen * Math.sin(s.t * 9) * 8; [-3, -2, -1, 0, 1, 2, 3].forEach((i) => { const c = s.regnbue > 0.05 ? REGN[(i + 3) % 6] : i % 2 ? '#7fd0f7' : '#ff9cc4'; roer(g, c, 34, (q) => { q.moveTo(i * 13, -262 + Math.abs(i) * 8); q.bezierCurveTo(i * 40 + w * 0.4, -240, i * 44 + w, -140, i * 38 + w * 1.6, -58 + Math.abs(i) * 6); }); }); },
    krop(g, s) { g.save(); g.scale(1 + s.mave * 0.16, 1); sp(g, 'en1', 0, -56, 220, 140, (q) => { clay(q, path((p) => { p.moveTo(-44, -120); p.bezierCurveTo(-54, -80, -86, -62, -88, 8); p.lineTo(88, 8); p.bezierCurveTo(86, -62, 54, -80, 44, -120); p.closePath(); }), '#fff8f4', -120, 8, 7); fill(q, oval(0, 0, 50, 50), '#ffeaf2'); clay(q, path((p) => { p.addPath(path((r) => heartPath(r, 13)), new DOMMatrix([1, 0, 0, 1, 0, -34])); }), '#ff8fba', -46, -20, 2); }); g.restore(); },
    hoved(g, s) {
      two((d) => { g.save(); g.translate(d * 60, -262); g.rotate(d * (0.38 + Math.sin(s.t * 1.3 + d) * 0.05 + s.m.rynk * 0.5)); sp(g, 'eno' + d, 0, -20, 60, 80, (q) => { clay(q, path((p) => { p.moveTo(-18, 14); p.quadraticCurveTo(-26, -34, 0, -56); p.quadraticCurveTo(26, -34, 18, 14); p.closePath(); }), '#fff8f4', -56, 14, 4); fill(q, path((p) => { p.moveTo(-9, 8); p.quadraticCurveTo(-13, -24, 0, -40); p.quadraticCurveTo(13, -24, 9, 8); p.closePath(); }), '#ffc4da'); }); g.restore(); });
      if (s.egen > 0.02) { g.save(); g.globalAlpha *= clamp(s.egen) * 0.8; const gr = g.createRadialGradient(0, -312, 4, 0, -312, 62); gr.addColorStop(0, '#fff3b0'); gr.addColorStop(1, 'rgba(255,243,176,0)'); g.fillStyle = gr; g.fillRect(-70, -376, 140, 130); g.restore(); }
      sp(g, 'enh', 0, -312, 60, 104, (q) => { const h = path((p) => { p.moveTo(-18, -268); p.quadraticCurveTo(-6, -330, 2, -358); p.quadraticCurveTo(12, -326, 18, -268); p.closePath(); }); clay(q, h, '#ffd257', -358, -268, 4); q.save(); q.clip(h); for (let i = 0; i < 5; i++) line(q, 'rgba(222,140,30,.55)', 4, (c) => { c.moveTo(-22, -272 - i * 19); c.quadraticCurveTo(2, -272 - i * 19 + 5, 22, -290 - i * 19); }); q.restore(); });
      sp(g, 'en2', 0, -180, 230, 210, (q) => { clay(q, path((p) => { p.moveTo(0, -280); p.bezierCurveTo(70, -280, 98, -240, 92, -190); p.bezierCurveTo(90, -160, 76, -146, 72, -126); p.bezierCurveTo(66, -92, 34, -82, 0, -82); p.bezierCurveTo(-34, -82, -66, -92, -72, -126); p.bezierCurveTo(-76, -146, -90, -160, -92, -190); p.bezierCurveTo(-98, -240, -70, -280, 0, -280); }), '#fff8f4', -280, -82, 9); clay(q, path((p) => { p.moveTo(0, -164); p.bezierCurveTo(46, -164, 74, -144, 70, -120); p.bezierCurveTo(64, -90, 34, -82, 0, -82); p.bezierCurveTo(-34, -82, -64, -90, -70, -120); p.bezierCurveTo(-74, -144, -46, -164, 0, -164); }), '#ffd3e3', -164, -82, 5); two((d) => fill(q, oval(d * 26, -146, 6.5, 8.5, d * 0.3), '#d98aa8')); });
    },
    foran(g, s) { const w = Math.sin(s.t * 1.8) * 3; [[-14, -34, 20], [6, -8, 24], [24, 26, 18]].forEach(([x, x2, b], i) => roer(g, s.regnbue > 0.05 ? REGN[(i * 2 + Math.floor(s.t * 5)) % 6] : i % 2 ? '#7fd0f7' : '#ff9cc4', b, (q) => { q.moveTo(x * 0.5, -270); q.quadraticCurveTo(x2 + w, -262, x2 + w, -240 + i * 2); })); },
    prik: [{ navn: 'horn', x: 0, y: -318, r: 44 }, { navn: 'naese', x: 0, y: -148, r: 34 }, { navn: 'mave', x: 0, y: -34, r: 54 }],
  },
  trold: {
    fjaes: { oejne: [{ x: -36, y: -204, r: 23 }, { x: 36, y: -204, r: 23 }], iris: '#c9782a', laag: '#8fa35c', bryn: '#4f3a2a', brynW: 11, mund: { x: 0, y: -116, w: 96 }, taender: 'trold', laebe: '#5e6d38', kinder: { y: -146, gab: 74, r: 24 } },
    hals: [0, -80], tint: { x: 0, y: -170, r: 130 }, skulder: [84, -76], hvile: [104, -4], arm: '#a3b86c', ærme: '#a9714b', haand: '#a3b86c', tyk: 34, haandR: 24,
    bag(g, s) { sp(g, 'tr1', 0, -200, 300, 230, (q) => { clay(q, krus(0, -214, 104, 82, 11, 22, 0.3), '#6b4a34', -318, -110, 8); two((d) => { clay(q, path((p) => { p.moveTo(d * 84, -214); p.quadraticCurveTo(d * 128, -252, d * 146, -228); p.quadraticCurveTo(d * 142, -174, d * 86, -166); p.closePath(); }), '#a3b86c', -240, -166, 5); fill(q, path((p) => { p.moveTo(d * 92, -204); p.quadraticCurveTo(d * 122, -230, d * 132, -218); p.quadraticCurveTo(d * 128, -184, d * 94, -178); p.closePath(); }), '#86994f'); }); }); void s; },
    krop(g, s) { g.save(); g.scale(1 + s.mave * 0.14, 1); sp(g, 'tr2', 0, -50, 260, 130, (q) => { clay(q, path((p) => { p.moveTo(-64, -108); p.bezierCurveTo(-112, -88, -110, -30, -104, 8); p.lineTo(104, 8); p.bezierCurveTo(110, -30, 112, -88, 64, -108); p.closePath(); }), '#a9714b', -108, 8, 8); fill(q, oval(0, 2, 58, 56), '#c98f5f'); for (const y of [-70, -44]) line(q, '#7d5136', 4, (c) => { c.moveTo(-8, y); c.lineTo(8, y + 8); c.moveTo(8, y); c.lineTo(-8, y + 8); }); fill(q, box(48, -66, 30, 28, 4), '#7fae5a'); line(q, '#fff1dc', 2.5, (c) => { c.setLineDash([5, 4]); c.rect(51, -63, 24, 22); }); q.setLineDash([]); }); g.restore(); },
    hoved(g, s) {
      sp(g, 'tr3', 0, -170, 230, 200, (q) => { clay(q, path((p) => { p.moveTo(-92, -196); p.bezierCurveTo(-104, -120, -72, -76, 0, -76); p.bezierCurveTo(72, -76, 104, -120, 92, -196); p.bezierCurveTo(88, -272, -88, -272, -92, -196); }), '#a3b86c', -256, -76, 9); for (const [x, y, r] of [[-72, -176, 6], [70, -110, 7], [-60, -104, 5]]) clay(q, circle(x, y, r), '#8a9e54', y - r, y + r, 1); clay(q, path((p) => { p.moveTo(-94, -194); p.bezierCurveTo(-104, -296, 104, -296, 94, -194); p.quadraticCurveTo(82, -226, 60, -222); p.quadraticCurveTo(46, -248, 22, -230); p.quadraticCurveTo(0, -252, -22, -230); p.quadraticCurveTo(-44, -250, -60, -224); p.quadraticCurveTo(-82, -226, -94, -194); }), '#7a563c', -272, -194, 6); });
      // Svampe og blade gror i håret
      sp(g, 'tr4', 30, -286, 120, 70, (q) => { q.save(); q.translate(44, -272); q.rotate(0.25); clay(q, box(-6, -18, 12, 24, 5), '#fff1dc', -18, 6, 2); clay(q, path((p) => { p.moveTo(-22, -14); p.bezierCurveTo(-20, -44, 20, -44, 22, -14); p.quadraticCurveTo(0, -6, -22, -14); }), '#ee4f44', -38, -10, 3); for (const [x, y] of [[-8, -24], [6, -30], [12, -18]]) fill(q, circle(x, y, 3.4), '#fff'); q.restore(); for (const [x, r] of [[2, -0.5], [14, 0.4]]) { q.save(); q.translate(x, -276); q.rotate(r); clay(q, path((p) => { p.moveTo(0, 6); p.quadraticCurveTo(-13, -10, 0, -28); p.quadraticCurveTo(13, -10, 0, 6); }), '#6cc46a', -28, 6, 2); q.restore(); } }); void s;
    },
    foran(g, s) { g.save(); g.translate(0, -164); g.scale(1 + s.m.rynk * 0.1, 1 - s.m.rynk * 0.12 + s.egen * 0.2); sp(g, 'trn', 0, 0, 90, 76, (q) => { clay(q, path((p) => { p.moveTo(-14, -30); p.bezierCurveTo(-46, 0, -38, 30, 0, 30); p.bezierCurveTo(38, 30, 46, 0, 14, -30); p.closePath(); }), '#b9cc80', -30, 30, 6); two((d) => fill(q, oval(d * 17, 20, 7, 5), '#7f9049')); clay(q, circle(14, -6, 5), '#8a9e54', -11, -1, 1); }); g.restore(); },
    prik: [{ navn: 'naese', x: 0, y: -160, r: 40 }, { navn: 'svamp', x: 44, y: -288, r: 40 }, { navn: 'mave', x: 0, y: -34, r: 58 }],
  },
  snemand: {
    fjaes: { oejne: [{ x: -38, y: -206, r: 24 }, { x: 38, y: -206, r: 24 }], iris: '#3a5f8f', laag: '#dfeaf6', bryn: '#3b4358', brynW: 7, mund: { x: 0, y: -126, w: 82 }, taender: 'kul', svaelg: '#41566f', laebe: '#3b4358', kinder: { y: -158, gab: 66, r: 24 } },
    hals: [0, -92], tint: { x: 0, y: -170, r: 130 }, skulder: [84, -66], hvile: [108, -4], arm: '#8a6042', haand: '#8a6042', tyk: 11, haandR: 8,
    krop(g, s) { g.save(); g.scale(1 + s.mave * 0.14, 1); sp(g, 'sn1', 0, -44, 250, 120, (q) => { clay(q, path((p) => { p.moveTo(-62, -98); p.bezierCurveTo(-116, -84, -118, -24, -106, 8); p.lineTo(106, 8); p.bezierCurveTo(118, -24, 116, -84, 62, -98); p.closePath(); }), '#f4f9ff', -98, 8, 9); for (const y of [-50, -18]) clay(q, circle(0, y, 9), '#3b4358', y - 9, y + 9, 2); }); g.restore(); },
    hoved(g, s) { sp(g, 'sn2', 0, -176, 230, 200, (q) => { clay(q, path((p) => { p.moveTo(-94, -182); p.bezierCurveTo(-96, -118, -58, -84, 0, -84); p.bezierCurveTo(58, -84, 96, -118, 94, -182); p.bezierCurveTo(92, -272, -92, -272, -94, -182); }), '#f4f9ff', -252, -84, 9); fill(q, oval(-44, -228, 20, 9, -0.6), 'rgba(255,255,255,.9)'); }); void s; },
    foran(g, s) {
      g.save(); g.translate(0, -168); g.rotate(Math.sin(s.t * 1.1) * 0.03 + s.m.rynk * 0.2); sp(g, 'snn', 26, 2, 90, 50, (q) => { clay(q, path((p) => { p.moveTo(-10, -13); p.quadraticCurveTo(20, -13, 62, 6); p.quadraticCurveTo(18, 18, -10, 13); p.quadraticCurveTo(-18, 0, -10, -13); }), '#ff8c32', -13, 15, 4); for (const x of [6, 24]) line(q, 'rgba(190,80,10,.45)', 2.6, (c) => { c.moveTo(x, -9); c.lineTo(x + 3, 0); }); }); g.restore();
      sp(g, 'snt', 0, -78, 210, 70, (q) => { clay(q, box(36, -84, 28, 50, 8), '#e2504e', -84, -34, 3); fill(q, box(36, -52, 28, 7, 2), '#fff6e6'); clay(q, path((p) => { p.moveTo(-76, -98); p.quadraticCurveTo(0, -70, 76, -98); p.quadraticCurveTo(88, -82, 74, -70); p.quadraticCurveTo(0, -46, -74, -70); p.quadraticCurveTo(-88, -82, -76, -98); }), '#e2504e', -98, -56, 5); for (const x of [-52, -22, 12, 48]) line(q, '#fff6e6', 7, (c) => { c.moveTo(x, -86 + Math.abs(x) * -0.1 + 4); c.lineTo(x - 3, -62 - Math.abs(x) * 0.1); }); });
      g.save(); g.translate(0, -244 - s.egen * 64); g.rotate(-0.07 + s.egen * 0.6); sp(g, 'snh', 0, -30, 200, 110, (q) => { clay(q, path((p) => { p.moveTo(-52, -66); p.quadraticCurveTo(0, -80, 52, -66); p.lineTo(47, 2); p.lineTo(-47, 2); p.closePath(); }), '#4a4668', -74, 2, 6); fill(q, path((p) => { p.moveTo(-49, -26); p.lineTo(49, -26); p.lineTo(47, 0); p.lineTo(-47, 0); p.closePath(); }), '#ff6258'); clay(q, oval(0, 4, 82, 14), '#4a4668', -10, 18, 4); gloss(q, -30, -48, 7, 14, 0.1, 0.28); }); g.restore();
    },
    prik: [{ navn: 'naese', x: 24, y: -166, r: 36 }, { navn: 'hat', x: 0, y: -284, r: 48 }, { navn: 'mave', x: 0, y: -30, r: 56 }],
  },
  mus: {
    fjaes: { oejne: [{ x: -40, y: -192, r: 27 }, { x: 40, y: -192, r: 27 }], iris: '#5a3b2a', laag: '#a49db8', bryn: '#7a7392', brynW: 5, mund: { x: 0, y: -122, w: 58 }, taender: 'mus', kinder: { y: -146, gab: 66, r: 24 } },
    hals: [0, -92], tint: { x: 0, y: -170, r: 120 }, skulder: [56, -70], hvile: [82, -4], arm: '#b9b2cb', haand: '#ffc4d2', tyk: 20, haandR: 15,
    bag(g, s) { two((d) => { g.save(); g.translate(d * 78, -244); g.rotate(d * (0.12 + Math.sin(s.t * 2 + d) * 0.05 + s.egen * Math.sin(s.t * 18) * 0.35)); sp(g, 'muo' + d, d * 16, -20, 130, 130, (q) => { clay(q, circle(d * 16, -20, 54), '#b9b2cb', -74, 34, 7); fill(q, circle(d * 18, -14, 37), '#ffc4d2'); }); g.restore(); }); },
    krop(g, s) { g.save(); g.scale(1 + s.mave * 0.2, 1); sp(g, 'mu1', 0, -46, 200, 130, (q) => { clay(q, path((p) => { p.moveTo(-42, -108); p.bezierCurveTo(-84, -80, -84, -20, -74, 8); p.lineTo(74, 8); p.bezierCurveTo(84, -20, 84, -80, 42, -108); p.closePath(); }), '#b9b2cb', -108, 8, 7); const b = path((p) => { p.moveTo(-48, -94); p.quadraticCurveTo(0, -72, 48, -94); p.quadraticCurveTo(38, -26, 0, -8); p.quadraticCurveTo(-38, -26, -48, -94); }); clay(q, b, '#fffaf4', -94, -8, 3); q.save(); q.clip(b); for (let i = -3; i < 4; i++) { fill(q, box(i * 18 - 5, -100, 9, 100, 0), 'rgba(255,98,88,.55)'); fill(q, box(-60, -92 + (i + 3) * 18, 120, 9, 0), 'rgba(255,98,88,.45)'); } q.restore(); }); g.restore(); },
    hoved(g) { sp(g, 'mu2', 0, -168, 220, 180, (q) => { clay(q, path((p) => { p.moveTo(-86, -190); p.bezierCurveTo(-88, -128, -50, -90, 0, -90); p.bezierCurveTo(50, -90, 88, -128, 86, -190); p.bezierCurveTo(82, -262, -82, -262, -86, -190); }), '#b9b2cb', -246, -90, 7); fill(q, oval(-19, -132, 27, 21), '#efeaf6'); fill(q, oval(19, -132, 27, 21), '#efeaf6'); fill(q, oval(0, -112, 24, 15), '#efeaf6'); }); },
    foran(g, s) { const w = Math.sin(s.t * 14) * 2 * (0.3 + s.m.rynk); two((d) => { for (const y of [-6, 6]) line(g, 'rgba(90,80,110,.55)', 3, (q) => { q.moveTo(d * 42, -136 + y); q.quadraticCurveTo(d * 72, -142 + y * 1.6 + w, d * 100, -138 + y * 3 + w); }); }); clay(g, oval(0, -152 + w * 0.5, 13, 10), '#ff7f9d', -162, -142, 2); gloss(g, -4, -156 + w * 0.5, 4, 2.6); },
    prik: [{ navn: 'naese', x: 0, y: -152, r: 28 }, { navn: 'oere', x: -92, y: -264, r: 46 }, { navn: 'oere', x: 92, y: -264, r: 46 }, { navn: 'mave', x: 0, y: -44, r: 52 }],
  },
  drage: {
    fjaes: { oejne: [{ x: -46, y: -214, r: 29 }, { x: 46, y: -214, r: 29 }], iris: '#f2a01e', laag: '#4fae82', bryn: '#2f7a5c', brynW: 8, mund: { x: 0, y: -120, w: 104 }, taender: 'hugtand', laebe: '#2f7a5c', svaelg: '#7a2430', kinder: { y: -158, gab: 82, r: 22 } },
    hals: [0, -80], tint: { x: 0, y: -170, r: 130 }, skulder: [66, -72], hvile: [98, -4], arm: '#62c698', haand: '#62c698', tyk: 28, haandR: 20,
    bag(g, s) { two((d) => { g.save(); g.translate(d * 64, -84); g.rotate(d * (-0.1 - s.egen * (0.35 + Math.sin(s.t * 20) * 0.4) + Math.sin(s.t * 1.6) * 0.04)); sp(g, 'drv' + d, d * 46, -46, 120, 130, (q) => clay(q, path((p) => { p.moveTo(0, 0); p.quadraticCurveTo(d * 14, -84, d * 92, -100); p.quadraticCurveTo(d * 82, -72, d * 94, -52); p.quadraticCurveTo(d * 70, -46, d * 68, -20); p.quadraticCurveTo(d * 42, -26, 0, 14); p.closePath(); }), '#a77be0', -100, 14, 6)); g.restore(); }); },
    krop(g, s) { g.save(); g.scale(1 + s.mave * 0.16, 1); sp(g, 'dr1', 0, -46, 220, 130, (q) => { const k = path((p) => { p.moveTo(-48, -106); p.bezierCurveTo(-92, -76, -90, -20, -84, 8); p.lineTo(84, 8); p.bezierCurveTo(90, -20, 92, -76, 48, -106); p.closePath(); }); clay(q, k, '#62c698', -106, 8, 7); const m = oval(0, -20, 50, 70); q.save(); q.clip(k); fill(q, m, '#fff0c4'); q.clip(m); for (const y of [-62, -38, -14]) line(q, 'rgba(214,160,70,.4)', 4, (c) => { c.moveTo(-52, y); c.quadraticCurveTo(0, y + 12, 52, y); }); q.restore(); }); g.restore(); },
    hoved(g) { sp(g, 'dr2', 0, -196, 270, 280, (q) => {
      two((d) => { clay(q, path((p) => { p.moveTo(d * 40, -264); p.quadraticCurveTo(d * 48, -308, d * 78, -316); p.quadraticCurveTo(d * 86, -282, d * 74, -250); p.closePath(); }), '#ffe3ae', -316, -250, 4); clay(q, path((p) => { p.moveTo(d * 84, -222); p.quadraticCurveTo(d * 126, -244, d * 122, -206); p.quadraticCurveTo(d * 112, -178, d * 84, -188); p.closePath(); }), '#4fae82', -236, -180, 4); });
      for (const [x, h] of [[-20, 26], [0, 34], [20, 26]]) clay(q, path((p) => { p.moveTo(x - 14, -262); p.quadraticCurveTo(x - 2, -270 - h, x + 4, -272 - h); p.quadraticCurveTo(x + 14, -276, x + 14, -262); p.closePath(); }), '#ff9a3d', -306, -262, 3);
      clay(q, path((p) => { p.moveTo(0, -274); p.bezierCurveTo(72, -274, 100, -240, 92, -188); p.bezierCurveTo(90, -160, 92, -148, 88, -128); p.bezierCurveTo(80, -90, 42, -80, 0, -80); p.bezierCurveTo(-42, -80, -80, -90, -88, -128); p.bezierCurveTo(-92, -148, -90, -160, -92, -188); p.bezierCurveTo(-100, -240, -72, -274, 0, -274); }), '#62c698', -274, -80, 9);
      clay(q, path((p) => { p.moveTo(0, -170); p.bezierCurveTo(56, -170, 90, -150, 86, -122); p.bezierCurveTo(78, -90, 40, -82, 0, -82); p.bezierCurveTo(-40, -82, -78, -90, -86, -122); p.bezierCurveTo(-90, -150, -56, -170, 0, -170); }), '#86d9b0', -170, -82, 5); two((d) => fill(q, oval(d * 24, -152, 8, 6, d * 0.4), '#3a8f6a')); for (const [x, y, r] of [[-66, -236, 7], [66, -240, 6], [-78, -186, 5]]) fill(q, circle(x, y, r), '#4fae82');
    }); },
    prik: [{ navn: 'horn', x: -62, y: -290, r: 34 }, { navn: 'horn', x: 62, y: -290, r: 34 }, { navn: 'naese', x: 0, y: -152, r: 34 }, { navn: 'mave', x: 0, y: -34, r: 54 }],
  },
  robot: {
    fjaes: { oejne: [{ x: -40, y: -204, r: 25 }, { x: 40, y: -204, r: 25 }], iris: '#6fe3f2', laag: '#26344e', bryn: '#6fe3f2', brynW: 6, brynY: -4, mund: { x: 0, y: -140, w: 72 }, taender: 'ingen', svaelg: '#0f1a2c', skaerm: '#74ecf7', kinder: { y: -160, gab: 60, r: 18 } },
    hals: [0, -98], tint: { x: 0, y: -170, r: 130 }, skulder: [78, -70], hvile: [106, -4], arm: '#a9b8cc', haand: '#ff9a6b', tyk: 16, haandR: 18,
    bag(g, s) { const w = Math.sin(s.t * 2.4) * 4 + s.egen * Math.sin(s.t * 22) * 9; line(g, '#93a3ba', 9, (q) => { q.moveTo(0, -264); q.quadraticCurveTo(0, -286, w, -298); }); const on = s.egen > 0.1 || s.t % 1.6 < 0.8; clay(g, circle(w, -306, 14), on ? '#ff6258' : '#ffa39c', -320, -292, 3); },
    krop(g, s) { sp(g, 'ro1', 0, -48, 220, 130, (q) => { clay(q, box(-20, -108, 40, 26, 6), '#8b9bb3', -108, -82, 3); clay(q, path((p) => p.roundRect(-84, -92, 168, 110, 26)), '#4fb9c6', -92, 12, 8); clay(q, box(-52, -74, 104, 60, 12), '#fffaf4', -74, -14, 3); for (const x of [-72, 72]) for (const y of [-78, -8]) fill(q, circle(x, y, 4), '#2f8f9c'); }); const n = Math.min(3, Math.floor(s.mave * 6)); for (let i = 0; i < 3; i++) clay(g, circle(-28 + i * 28, -56, 8), i < n ? '#9be35a' : '#d5dde8', -64, -48, 1); line(g, '#ff6f9c', 4, (q) => { q.moveTo(-40, -30); for (let i = 0; i <= 16; i++) { const u = i / 16, p = (s.t * 1.1) % 1, d = Math.abs(u - p); q.lineTo(-40 + u * 80, -30 - (d < 0.07 ? 14 : d < 0.14 ? -8 : 0)); } }); },
    hoved(g) { sp(g, 'ro2', 0, -180, 250, 190, (q) => { two((d) => clay(q, box(d * 100 - 14, -206, 28, 52, 9), '#ff9a6b', -206, -154, 4)); clay(q, box(-98, -264, 196, 168, 40), '#5fcbd8', -264, -96, 10); clay(q, box(-80, -244, 160, 130, 28), '#2f4060', -244, -114, 4); fill(q, path((p) => { p.moveTo(-66, -228); p.lineTo(-20, -234); p.lineTo(-58, -170); p.closePath(); }), 'rgba(255,255,255,.07)'); }); },
    prik: [{ navn: 'antenne', x: 0, y: -306, r: 36 }, { navn: 'naese', x: 0, y: -172, r: 26 }, { navn: 'mave', x: 0, y: -44, r: 58 }],
  },
  pirat: {
    fjaes: { oejne: [{ x: -38, y: -196, r: 25 }, { x: 38, y: -196, r: 25 }], iris: '#3f8f6a', laag: '#e0a87e', bryn: '#a8431f', brynW: 11, klap: 1, mund: { x: 0, y: -128, w: 74 }, taender: 'guld', laebe: '#8f3520', kinder: { y: -160, gab: 62, r: 22 } },
    hals: [0, -92], tint: { x: 0, y: -170, r: 120 }, skulder: [74, -78], hvile: [100, -4], arm: '#f0ba90', ærme: '#fffaf4', haand: '#f0ba90', tyk: 26, haandR: 18,
    krop(g, s) { g.save(); g.scale(1 + s.mave * 0.16, 1); sp(g, 'pi1', 0, -46, 230, 130, (q) => { const k = path((p) => { p.moveTo(-60, -104); p.bezierCurveTo(-98, -88, -94, -20, -92, 8); p.lineTo(92, 8); p.bezierCurveTo(94, -20, 98, -88, 60, -104); p.closePath(); }); clay(q, k, '#fffaf4', -104, 8, 7); q.save(); q.clip(k); for (let i = 0; i < 4; i++) fill(q, box(-110, -92 + i * 28, 220, 13, 0), '#e2504e'); q.restore(); two((d) => clay(q, path((p) => { p.moveTo(d * 62, -106); p.bezierCurveTo(d * 104, -92, d * 98, -20, d * 96, 8); p.lineTo(d * 46, 8); p.quadraticCurveTo(d * 60, -50, d * 40, -106); p.closePath(); }), '#3a5a9a', -106, 8, 5)); }); g.restore(); },
    hoved(g) { sp(g, 'pi2', 0, -170, 230, 190, (q) => {
      two((d) => clay(q, oval(d * 82, -182, 14, 18), '#f0ba90', -200, -164, 2)); line(q, '#ffc531', 5, (c) => c.arc(-86, -156, 10, 0, TAU));
      clay(q, path((p) => { p.moveTo(-82, -196); p.bezierCurveTo(-84, -130, -46, -100, 0, -100); p.bezierCurveTo(46, -100, 84, -130, 82, -196); p.bezierCurveTo(78, -258, -78, -258, -82, -196); }), '#f0ba90', -246, -100, 6);
      clay(q, path((p) => { p.moveTo(-86, -186); p.bezierCurveTo(-78, -160, -62, -154, -46, -154); p.quadraticCurveTo(0, -172, 46, -154); p.bezierCurveTo(62, -154, 78, -160, 86, -186); p.bezierCurveTo(98, -120, 72, -92, 50, -92); p.quadraticCurveTo(36, -68, 20, -80); p.quadraticCurveTo(0, -56, -20, -80); p.quadraticCurveTo(-36, -68, -50, -92); p.bezierCurveTo(-72, -92, -98, -120, -86, -186); }), '#cf5a2c', -186, -60, 6); fill(q, oval(0, -126, 46, 22), '#e8a47a');
    }); },
    foran(g, s) {
      clay(g, path((p) => { p.moveTo(0, -150); p.bezierCurveTo(-18, -164, -52, -158, -60, -140); p.bezierCurveTo(-42, -136, -14, -134, 0, -146); p.bezierCurveTo(14, -134, 42, -136, 60, -140); p.bezierCurveTo(52, -158, 18, -164, 0, -150); }), '#e06a38', -162, -134, 3); clay(g, oval(0, -164, 14, 12), '#e89a72', -176, -152, 3);
      const op = clamp(s.egen * 2); g.save(); g.translate(38, -196); if (op > 0.3) { g.save(); g.translate(-38, 196); ansigtOeje(g, s); g.restore(); } g.translate(0, -op * 40); line(g, '#3b2f4a', 6, (q) => { q.moveTo(-112, -34 + op * 40); q.lineTo(-20, -12); q.moveTo(20, -14); q.lineTo(48, -24 + op * 30); }); clay(g, path((p) => { p.moveTo(-28, -20); p.quadraticCurveTo(0, -30, 28, -20); p.quadraticCurveTo(28, 24, 0, 28); p.quadraticCurveTo(-28, 24, -28, -20); }), '#3b2f4a', -26, 28, 3); fill(g, path((p) => heartPath(p, 9)), '#ff8fba'); g.restore();
      g.save(); g.translate(0, -238 - s.egen * 26); g.rotate(s.egen * 0.12); sp(g, 'pih', 0, -30, 250, 130, (q) => { clay(q, path((p) => { p.moveTo(-108, 10); p.bezierCurveTo(-126, -34, -92, -46, -74, -34); p.bezierCurveTo(-58, -92, 58, -92, 74, -34); p.bezierCurveTo(92, -46, 126, -34, 108, 10); p.quadraticCurveTo(0, -30, -108, 10); }), '#4a4668', -80, 10, 7); line(q, '#ffc531', 6, (c) => { c.moveTo(-104, 6); c.quadraticCurveTo(0, -34, 104, 6); }); q.save(); q.translate(0, -48); fill(q, circle(0, 0, 21), '#fffaf4'); q.rotate(0.6); for (const r of [0, -1.2]) { q.save(); q.rotate(r); line(q, '#4a4668', 4.6, (c) => { c.moveTo(0, -13); c.lineTo(0, 14); }); if (r) fill(q, oval(0, -10, 5, 7), '#4a4668'); else line(q, '#4a4668', 2.4, (c) => { for (const x of [-4.5, 0, 4.5]) { c.moveTo(x, -15); c.lineTo(x, -7); } c.moveTo(-4.5, -7); c.lineTo(4.5, -7); }); q.restore(); } q.restore(); }); g.restore();
    },
    prik: [{ navn: 'klap', x: 38, y: -196, r: 34 }, { navn: 'naese', x: 0, y: -164, r: 22 }, { navn: 'hat', x: 0, y: -290, r: 46 }, { navn: 'mave', x: 0, y: -36, r: 56 }],
  },
};
/** Det skjulte øje bag piratens klap. */
function ansigtOeje(g: G, s: Stand) { const f = LOOK.pirat.fjaes; ansigt(g, { ...f, klap: 0, kinder: { ...f.kinder, r: 0.1 }, mund: { ...f.mund, x: 9999 } }, { ...RO, aaben: s.m.aaben, smil: s.m.smil, roed: 0, bryn: s.m.bryn }, { blik: s.blik, slags: s.slags, blink: s.blink, t: s.t, tale: 0, tyg: 0 }); }

/** Arm fra skulder til hånd: på disken, i vejret eller ved munden. */
function arme(g: G, l: Look, s: Stand, over: boolean) {
  for (const d of [-1, 1]) {
    const op = clamp(d < 0 ? s.armL : s.armR), mu = clamp(d < 0 ? s.mundL : s.mundR); if ((op > 0.35 || mu > 0.35) !== over) continue;
    const [hx, hy] = l.hvile, X = lerp(lerp(d * hx, d * (hx + 26), op), d * 34 + s.hx, mu), Y = lerp(lerp(hy, -232 + Math.sin(s.t * 12 + d) * 14, op), l.fjaes.mund.y + 34 + s.hy, mu), sx = d * l.skulder[0], sy = l.skulder[1];
    const ex = (sx + X) / 2 + d * (16 + op * 22 + mu * 46), ey = (sy + Y) / 2 + (op ? 16 : 10) + mu * 30;
    roer(g, l.arm, l.tyk, (q) => { q.moveTo(sx, sy); q.quadraticCurveTo(ex, ey, X, Y); });
    if (l.ærme) roer(g, l.ærme, l.tyk * 1.35, (q) => { q.moveTo(sx, sy); q.quadraticCurveTo(lerp(sx, ex, 0.4), lerp(sy, ey, 0.4), lerp(sx, ex, 0.62), lerp(sy, ey, 0.62)); });
    if (l === LOOK.snemand) line(g, l.haand, 6, (q) => { for (const a of [-0.7, 0, 0.7]) { q.moveTo(X, Y); q.lineTo(X + Math.sin(a + d * 0.3) * 17, Y + (op > 0.3 || mu > 0.3 ? -1 : 0.4) * Math.cos(a) * 17); } });
    else { clay(g, oval(X, Y, l.haandR * 1.08, l.haandR * (op > 0.3 ? 1 : 0.84)), l.haand, Y - l.haandR, Y + l.haandR, 3); if (l.haandR > 16) for (const a of [-0.33, 0.33]) line(g, alpha(dark(l.haand, 0.4), 0.4), 2.4, (q) => { q.moveTo(X + a * l.haandR, Y + l.haandR * 0.2); q.lineTo(X + a * l.haandR * 1.1, Y + l.haandR * 0.62); }); }
  }
}

/** Kaldes inde i live(): (0, 0) er diskens bagkant. Alt under disken skjules, undtagen hænderne. */
export function tegnGaest(g: G, id: GaestId, s: Stand) {
  const l = LOOK[id], [nx, ny] = l.hals;
  const hoved = (f: () => void) => { g.save(); g.translate(nx + s.hx, ny + s.hy); g.rotate(s.hrot); g.scale(s.hs, s.hs); g.translate(-nx, -ny); f(); g.restore(); };
  const krop = () => { g.translate(s.dx, s.dy); g.rotate(s.rot); g.scale(s.sx, s.sy); };
  g.save(); g.beginPath(); g.rect(-240, -460, 480, 460); g.clip(); krop();
  if (s.regnbue > 0.02) { g.save(); g.globalAlpha *= clamp(s.regnbue) * 0.95; REGN.forEach((c, i) => line(g, c, 11, (q) => q.arc(0, -120, 176 - i * 10, Math.PI, Math.PI * (1 + clamp(s.regnbue * 1.6))))); g.restore(); }
  hoved(() => l.bag?.(g, s)); arme(g, l, s, false);
  l.krop(g, s);
  if (s.dy < -1 || Math.abs(s.rot) > 0.02) { g.save(); g.beginPath(); g.rect(-220, -2, 440, 110); g.clip(); g.translate(0, 70); g.scale(1, 12); l.krop(g, s); g.restore(); } // hopper den, trækkes kroppens nederste kant ned bag disken
  hoved(() => l.hoved(g, s));
  // Kulør i ansigtet: grøn af væmmelse, rød af chili, blå af is
  for (const [v, c] of [[s.m.groen * 1.25, '#8be01f'], [s.m.hot, '#ff3f2e'], [s.m.kold, '#5fb4ff']] as const) if (v > 0.02) { const x = l.tint.x + s.hx, y = l.tint.y + s.hy, gr = g.createRadialGradient(x, y - 10, 0, x, y - 10, l.tint.r); gr.addColorStop(0, alpha(c, Math.min(0.85, 0.62 * v))); gr.addColorStop(0.7, alpha(c, 0.45 * v)); gr.addColorStop(1, alpha(c, 0)); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(-240, -460, 480, 460); g.restore(); }
  hoved(() => {
    ansigt(g, l.fjaes, s.m, s);
    if (s.m.kind > 0.05) for (const d of [-1, 1]) { const r = 21 * Math.min(1.2, s.m.kind) * (1 + (s.tyg ? Math.sin(s.t * 15 + d) * 0.16 : 0)) * (l.fjaes.mund.w > 90 ? 1.2 : 1), x = l.fjaes.mund.x + d * (l.fjaes.mund.w * 0.42 + 13), y = l.fjaes.mund.y - 3; const kc = s.m.groen > 0.05 ? mix(KIND[id], '#9ad63a', 0.7 * Math.min(1, s.m.groen)) : s.m.hot > 0.1 ? mix(KIND[id], '#ff5a48', 0.6 * s.m.hot) : KIND[id]; fill(g, circle(x, y, r), kc); fill(g, oval(x - r * 0.25, y - r * 0.4, r * 0.4, r * 0.22, -0.4), 'rgba(255,255,255,.32)'); line(g, alpha(dark(kc, 0.5), 0.35), 3, (q) => q.arc(x, y, r, d > 0 ? -0.9 : Math.PI - 1.1, d > 0 ? 1.1 : Math.PI + 0.9)); }
    l.foran?.(g, s);
    for (const k of s.klat) { clay(g, path((p) => { p.moveTo(k.x - k.r, k.y); p.bezierCurveTo(k.x - k.r, k.y - k.r * 1.2, k.x + k.r * 1.1, k.y - k.r, k.x + k.r, k.y); p.quadraticCurveTo(k.x + k.r * 0.9, k.y + k.r * 0.8, k.x + k.r * 0.45, k.y + k.r * 0.6); p.lineTo(k.x + k.r * 0.35, k.y + k.r * 1.5); p.quadraticCurveTo(k.x + k.r * 0.15, k.y + k.r * 1.8, k.x, k.y + k.r * 1.4); p.quadraticCurveTo(k.x - k.r * 0.1, k.y + k.r * 0.7, k.x - k.r * 0.6, k.y + k.r * 0.7); p.closePath(); }), k.c, k.y - k.r, k.y + k.r * 1.5, 3); gloss(g, k.x - k.r * 0.35, k.y - k.r * 0.35, k.r * 0.24, k.r * 0.14); }
  });
  g.restore();
  g.save(); g.beginPath(); g.rect(-240, -460, 480, 460 + (s.dy > 30 ? 0 : 40)); g.clip(); krop(); arme(g, l, s, true); g.restore();
  // Hænder i hvile hviler oven på disken
  if (s.dy < 30) { g.save(); g.beginPath(); g.rect(-240, -8, 480, 60); g.clip(); krop(); arme(g, l, s, false); g.restore(); }
}
const KIND: Record<GaestId, string> = { monster: '#a27bdc', prinsesse: '#a56e4b', enhjoerning: '#ffd3e3', trold: '#b3c77c', snemand: '#f8fbff', mus: '#e2dcec', drage: '#86d9b0', robot: '#3a4d72', pirat: '#e8a47a' };
/** Et lille stjerneskud til robotten og andre: bruges i portrætterne og bogen. */
export const stjerne = (g: G, x: number, y: number, r: number, c = '#ffc531') => { g.save(); g.translate(x, y); g.beginPath(); starPath(g, r); g.fillStyle = c; g.fill(); g.restore(); };
/** Portræt til rammerne på væggen og til gaverne. Kan ligge i et sprite. */
export function portraet(g: G, id: GaestId, s: Partial<Stand> = {}) { tegnGaest(g, id, { ...stand(1), ...s }); }
void poly; void INK;
