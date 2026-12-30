import type { G } from '../engine/scene';
import { fx } from '../engine/particles';
import { sfx, tone, type Line } from '../engine/audio';
import { alpha, ease, sample, shuffle } from '../engine/util';
import { PAL, box, clay, eyes, fill, line, mouth, shadow, sprite } from '../art/kit';
import { flok } from '../liv';
import { nyt } from '../store';
import type { Tog } from '../games/tog';
import { ENS, formSti, type Form } from './former';
import { brik, laeg, vendt, type Plads } from './brikker';
import { fladvogn, still } from './tegn';
import { Stamme } from './stamme';

/** Et stykke: form, midtpunkt (y = 0 er vognens lad, minus er opad), bredde, højde, farve og drejning i ottendedele. */
type Del = [f: Form, x: number, y: number, w: number, h: number, c: string, d?: number];
interface Motiv { line: Line; dele: Del[]; /** Hvor øjne og mund kommer, når det bliver levende. */ ansigt: [x: number, y: number, s: number]; liv: (s: Tog, x: number, y: number) => void }
const B = PAL, CREME = '#ffe9c0', TEGL = '#e2705a', TRAE = '#b97a4a';
export const MOTIVER = {
  hus: { line: 'tog.b.hus', ansigt: [34, -52, 0.8], liv: (s, x, y) => { sfx.dingdong(); for (let i = 0; i < 5; i++) void s.wait(i * 0.2).then(() => fx.puff(x + 60, y - 250, '#ffffff', 3)); }, dele: [['firkant', 0, -68, 180, 136, B.yellow], ['trekant', 0, -184, 226, 100, TEGL], ['rektangel', -46, -42, 48, 84, B.blue], ['cirkel', 0, -172, 44, 44, '#d8f1fb'], ['firkant', 34, -100, 46, 46, '#d8f1fb']] },
  kat: { line: 'tog.b.kat', ansigt: [0, -166, 1.25], liv: () => sfx.meow(), dele: [['oval', 0, -58, 170, 116, B.orange], ['draabe', 106, -74, 42, 120, B.orange], ['trekant', -44, -232, 62, 66, '#ff8a5e'], ['trekant', 44, -232, 62, 66, '#ff8a5e'], ['cirkel', 0, -164, 134, 128, B.orange], ['oval', 0, -44, 78, 66, CREME]] },
  raket: { line: 'tog.b.raket', ansigt: [0, -78, 0.9], liv: () => { sfx.blow(); sfx.whoosh(); }, dele: [['draabe', 0, -22, 50, 60, B.orange, 4], ['trekant', -62, -66, 60, 80, B.blue], ['trekant', 62, -66, 60, 80, B.blue], ['rektangel', 0, -112, 100, 136, '#fff6e6'], ['trekant', 0, -216, 108, 82, B.red], ['cirkel', 0, -134, 54, 54, B.yellow]] },
  fisk: { line: 'tog.b.fisk', ansigt: [-62, -108, 0.95], liv: (s, x, y) => { sfx.splash(); flok(s, x - 90, y - 140, 'boble', 5, 40); }, dele: [['trekant', 108, -106, 108, 96, '#ff7f5e', 6], ['trekant', 0, -196, 96, 58, '#ff7f5e'], ['oval', -24, -106, 222, 146, B.orange], ['maane', 14, -106, 40, 96, B.yellow, 4], ['halvcirkel', 6, -28, 84, 40, '#ff7f5e', 4]] },
  baad: { line: 'tog.b.baad', ansigt: [0, -52, 1], liv: () => { sfx.toot(); sfx.splash(); }, dele: [['halvcirkel', 0, -50, 268, 100, B.red, 4], ['rektangel', 0, -170, 20, 144, TRAE], ['trekant', 66, -166, 100, 124, B.yellow], ['trekant', -56, -152, 78, 96, B.pink], ['cirkel', -84, -62, 38, 38, '#d8f1fb'], ['cirkel', 84, -62, 38, 38, '#d8f1fb']] },
  gran: { line: 'tog.b.gran', ansigt: [0, -104, 1], liv: () => { sfx.magic(); [0, 4, 7, 12].forEach((k, i) => tone(660 * 2 ** (k / 12), { dur: 0.4, vol: 0.16, at: i * 0.18 })); }, dele: [['rektangel', 0, -22, 46, 46, TRAE], ['trekant', 0, -84, 222, 96, B.green], ['trekant', 0, -142, 176, 84, '#5fcf78'], ['trekant', 0, -194, 130, 74, B.green], ['stjerne', 0, -244, 62, 62, B.yellow], ['cirkel', -46, -62, 30, 30, B.red], ['cirkel', 46, -62, 30, 30, B.red]] },
  robot: { line: 'tog.b.robot', ansigt: [0, -194, 1.1], liv: () => { sfx.zap(); [0, 7, 3, 10].forEach((k, i) => tone(440 * 2 ** (k / 12), { type: 'square', dur: 0.1, vol: 0.06, at: 0.2 + i * 0.12 })); }, dele: [['rektangel', -34, -24, 38, 50, B.purple], ['rektangel', 34, -24, 38, 50, B.purple], ['firkant', 0, -98, 134, 104, '#7fc8e0'], ['cirkel', -88, -106, 44, 44, B.orange], ['cirkel', 88, -106, 44, 44, B.orange], ['rektangel', 0, -190, 118, 78, '#a5dcec'], ['hjerte', 0, -98, 50, 50, B.pink]] },
  sommerfugl: { line: 'tog.b.sommerfugl', ansigt: [0, -206, 0.7], liv: (s, x, y) => flok(s, x, y - 160, 'sommerfugl', 4, 40), dele: [['hjerte', -72, -164, 112, 118, B.pink, 2], ['hjerte', 72, -164, 112, 118, B.pink, 6], ['draabe', -54, -70, 62, 92, B.purple, 1], ['draabe', 54, -70, 62, 92, B.purple, 7], ['oval', 0, -110, 40, 160, B.yellow], ['cirkel', 0, -206, 62, 62, B.orange]] },
  slot: { line: 'tog.b.slot', ansigt: [0, -106, 0.9], liv: (s, x) => { sfx.fanfare(); fx.confetti(s.w, 30); void x; }, dele: [['rektangel', -94, -78, 72, 156, '#d9c2f5'], ['rektangel', 94, -78, 72, 156, '#d9c2f5'], ['firkant', 0, -66, 122, 132, '#c9aef0'], ['trekant', -94, -192, 92, 74, B.pink], ['trekant', 94, -192, 92, 74, B.pink], ['trekant', 0, -166, 134, 70, B.blue], ['halvcirkel', 0, -30, 60, 60, TRAE]] },
  is: { line: 'tog.b.is', ansigt: [0, -186, 1], liv: () => sfx.gulp(), dele: [['trekant', 0, -62, 112, 124, '#e0a56e', 4], ['cirkel', -42, -146, 92, 92, B.pink], ['cirkel', 42, -146, 92, 92, '#8a5a3b'], ['cirkel', 0, -194, 92, 92, CREME], ['hjerte', 0, -246, 40, 40, B.red]] },
  bil: { line: 'tog.b.bil', ansigt: [84, -78, 0.8], liv: () => { for (const at of [0, 0.2]) tone(330, { type: 'triangle', dur: 0.14, vol: 0.3, at }); }, dele: [['halvcirkel', -14, -144, 158, 88, '#8fd0f5'], ['rektangel', 0, -72, 268, 80, B.red], ['cirkel', -78, -32, 66, 66, '#5a4a63'], ['cirkel', 78, -32, 66, 66, '#5a4a63'], ['rombe', -20, -74, 32, 40, B.yellow]] },
  blomst: { line: 'tog.b.blomst', ansigt: [0, -190, 0.95], liv: (s, x, y) => flok(s, x, y - 190, 'bi', 3, 30), dele: [['rektangel', 0, -74, 24, 112, '#3f9e52'], ['draabe', -54, -76, 46, 88, B.green, 7], ['draabe', 54, -76, 46, 88, B.green, 1], ['trekant', 0, -24, 110, 48, TRAE, 4], ['blomst', 0, -190, 142, 142, B.pink], ['cirkel', 0, -190, 66, 66, B.yellow]] },
  kylling: { line: 'tog.b.kylling', ansigt: [36, -182, 0.95], liv: () => { sfx.squeak(); sfx.tweet(); }, dele: [['rektangel', -40, -16, 28, 50, B.orange], ['rektangel', 20, -16, 28, 50, B.orange], ['oval', -10, -84, 184, 118, B.yellow], ['cirkel', 40, -176, 104, 104, B.yellow], ['trekant', 110, -170, 54, 48, B.orange, 2], ['draabe', -36, -88, 58, 92, '#ffb52e', 2]] },
  snegl: { line: 'tog.b.snegl', ansigt: [102, -118, 0.7], liv: () => { sfx.slide(); }, dele: [['rektangel', 8, -22, 252, 44, '#f7b98a'], ['oval', 104, -84, 62, 118, '#f7b98a'], ['cirkel', -28, -108, 160, 160, B.purple], ['cirkel', -28, -108, 104, 104, B.pink], ['cirkel', -28, -108, 50, 50, B.yellow], ['blomst', -104, -196, 48, 48, B.red]] },
} satisfies Record<string, Motiv>;
export type MotivId = keyof typeof MOTIVER;

const del = (g: G, [f, x, y, w, h, c, d = 0]: Del, stil: 'fuld' | 'hul' | 'skygge' | 'kant', naer = false) => {
  g.save(); g.translate(x, y); g.rotate((d * Math.PI) / 4); const p = formSti(f, w, h);
  if (stil === 'fuld') clay(g, p, c, -h / 2, h / 2, Math.min(8, Math.min(w, h) * 0.09));
  else if (stil === 'kant') { g.strokeStyle = '#fffaf0'; g.lineWidth = 15; g.lineJoin = 'round'; g.stroke(p); }
  else if (stil === 'skygge') { fill(g, p, '#5a4a63'); g.strokeStyle = '#5a4a63'; g.lineWidth = 3; g.stroke(p); }
  else { fill(g, p, naer ? alpha('#ffe49a', 0.95) : alpha('#fffaf0', 0.8)); g.strokeStyle = '#8d86a8'; g.lineWidth = 3.5; g.setLineDash([10, 8]); g.stroke(p); g.setLineDash([]); }
  g.restore();
};
/** Hele figuren, samlet og levende. */
export function figur(g: G, id: MotivId, glad: boolean, t = 0) {
  const m: Motiv = MOTIVER[id]; still(g, 'fig' + id, 330, 320, (q) => { for (const d of m.dele) del(q, d, 'fuld'); }, 24);
  const [x, y, s] = m.ansigt; g.save(); g.translate(x, y); g.scale(s, s); eyes(g, 0, -8, 32, 7.5, { happy: glad, blink: Math.sin(t * 1.7) > 0.98 ? 1 : 0 }); mouth(g, 0, 7, 20, glad ? 0.7 : 0); g.restore();
}
/** Tavlen med billedet, som hun bygger efter. */
const tavle = (g: G, id: MotivId) => still(g, 'tavle' + id, 230, 330, (q) => {
  shadow(q, 0, 0, 80, 0.22); for (const d of [-1, 1]) line(q, '#a9714b', 11, (c) => { c.moveTo(d * 20, -250); c.lineTo(d * 70, -2); }); clay(q, box(-98, -262, 196, 190, 16), '#c98a55', -262, -72, 5); fill(q, box(-86, -250, 172, 166, 10), '#fdf6e6'); fill(q, box(-86, -112, 172, 28, [0, 0, 10, 10]), '#d9efcb'); clay(q, box(-104, -78, 208, 14, 6), '#a9714b', -78, -64, 2);
  q.save(); q.translate(0, -96); q.scale(0.54, 0.54); const m: Motiv = MOTIVER[id]; for (const d of m.dele) del(q, d, 'fuld'); q.translate(m.ansigt[0], m.ansigt[1]); q.scale(m.ansigt[2], m.ansigt[2]); eyes(q, 0, -8, 32, 7.5); mouth(q, 0, 7, 20, 0); q.restore();
});

/** Byg efter billedet. Trin 1–4 viser streger om hvert stykke, 5–6 kun skyggen, 7–8 ligger klodserne også forkert. */
export async function byg(s: Tog) {
  const lv = s.level, ids = (Object.keys(MOTIVER) as MotivId[]).filter((k) => lv >= 3 || MOTIVER[k].dele.length < 6), id = nyt('tog.motiv', ids), m: Motiv = MOTIVER[id], skygge = lv >= 5, drej = lv >= 7, lagt = m.dele.map(() => false), pladser: Plads[] = [], st = { op: 0, r: 0 }; let faerdig = false;
  const t = (s.tog = new Stamme(s, s.T, [350], (g, _j, a) => {
    fladvogn(g, 350, '#4fc2b4', a); g.translate(0, -80);
    if (faerdig) { g.translate(0, -st.op); g.rotate(Math.sin(s.t * 6) * 0.03 + st.r); figur(g, id, true, s.t); return; }
    if (skygge) { for (const stil of ['kant', 'skygge'] as const) m.dele.forEach((d, i) => { if (!lagt[i]) del(g, d, stil); }); } m.dele.forEach((d, i) => { if (lagt[i]) del(g, d, 'fuld'); else if (!skygge || pladser[i]?.near) { g.save(); if (skygge) g.globalAlpha *= 0.5; del(g, d, 'hul', pladser[i]?.near); g.restore(); } });
  }));
  const T1 = s.add((g) => tavle(g, id), { x: -160, y: s.T - 4, z: 13, scale: 1.02 }); T1.onDown = () => { T1.poke(5); void s.sig(m.line); }; T1.hitW = 200; T1.hitH = 220; T1.hitY = -160; void s.tween(T1, { x: 118 }, 1.4, ease.out);
  await t.ind();
  m.dele.forEach(([f, x, y, w, h, , d = 0], i) => pladser.push({ x: t.px(0) + x * t.skala, y: s.T + (y - 80) * t.skala, r: 92, fuld: false, skala: t.skala, node: t.vogne[0], snaever: true, ok: (b) => (b.form !== f ? 'tog.byg.nej' : Math.abs(b.w! - w) > 2 || Math.abs(b.h! - h) > 2 ? 'tog.byg.maal' : vendt(b, d)), fyld: () => { lagt[i] = true; } }));
  // Fra trin 6 ligger der en klods, som ikke skal bruges: samme form som en af de rigtige, men et andet mål
  const [ef, , , ew, eh, ec, ed = 0] = sample(m.dele.filter((d) => d[3] > 60), 1)[0], snyd: Del[] = lv >= 6 ? [[ef, 0, 0, ew * 0.62, eh * 0.62, ec, ed]] : [];
  const brikker = shuffle([...m.dele, ...snyd]).map(([f, , , w, h, c, d = 0]) => brik(f, c, { w, h, drej: drej && ENS[f] === 8 ? (d + 2 * (1 + Math.floor(Math.random() * 3))) % 8 : d }));
  void s.ask(m.line, drej ? 'tog.byg.drej' : 'tog.byg');
  await laeg(s, brikker, pladser, { trin: drej ? 2 : 0, tegn: (g, b) => { const k = `${b.form}${b.w}x${b.h}${b.farve}`, w = b.w!, h = b.h!, S = Math.max(w, h) + 24; sprite(g, 'tog.bk' + k, S, S, (q) => { clay(q, formSti(b.form, w, h), b.farve, -h / 2, h / 2, Math.min(8, Math.min(w, h) * 0.09)); }); } });
  faerdig = true; const x = t.px(0), y = s.T - 80; fx.sparkle(x, y - 110, '#ffe49a', 26, 420); sfx.magic(); m.liv(s, x, y); void s.cheer(); void s.tween(T1, { x: -180 }, 0.7, ease.in, 1).then(() => { T1.dead = true; });
  await s.tween(st, { op: id === 'raket' ? 190 : 40 }, 0.5, ease.out); await s.tween(st, { op: 0 }, 0.6, ease.bounce); if (id === 'fisk' || id === 'bil') { await s.tween(st, { r: 0.2 }, 0.2); await s.tween(st, { r: 0 }, 0.4, ease.elastic); }
  s.last.push({ b: 300, tegn: (g, a, tid, glad) => { fladvogn(g, 300, '#4fc2b4', a); g.save(); g.translate(0, -80); g.scale(0.84, 0.84); figur(g, id, glad, tid); g.restore(); } }); await s.afgang(t, 'tog.go1');
}
