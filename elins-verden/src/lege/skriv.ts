import type { Leg } from '.';
import { FIGURER, prikker, tegnFigur } from '../art/skriv';
import { box, circle, clay, fill, line, oval } from '../art/kit';
import { glow, lin } from '../art/envs';
import type { G } from '../engine/scene';
import { starPath } from '../engine/particles';
import { TAU, clamp, ease, lerp } from '../engine/util';
import { Skriv, GLYPHS } from '../games/skriv';
import { Prik } from '../games/skriv-prik';
import { Labyrint, ildflue } from '../games/skriv-labyrint';

type P = { x: number; y: number };
const stjerne = (g: G, x: number, y: number, r: number, c: string, a = 1, d = 0.45) => { g.save(); g.globalAlpha *= a; g.translate(x, y); starPath(g, r, d); g.fillStyle = c; g.fill(); g.restore(); };
/** Punktet, der ligger k (0–1) henne ad vejen, og alt det, der er gået. */
function gaaet(p: P[], k: number): P[] { const L = p.slice(1).map((q, i) => Math.hypot(q.x - p[i].x, q.y - p[i].y)); let left = clamp(k) * L.reduce((a, b) => a + b, 0); const r = [p[0]]; for (let i = 0; i < L.length; i++) { const u = Math.min(1, left / L[i]); r.push({ x: lerp(p[i].x, p[i + 1].x, u), y: lerp(p[i].y, p[i + 1].y, u) }); if (u < 1) break; left -= L[i]; } return r; }
const streg = (g: G, p: P[], c: string, w: number) => { g.lineCap = g.lineJoin = 'round'; line(g, c, w, (q) => p.forEach((v, i) => (i ? q.lineTo(v.x, v.y) : q.moveTo(v.x, v.y)))); };
const nat = (g: G) => { g.fillStyle = lin(g, -130, 130, '#2c2568', '#43378f', '#7a5cc0'); g.fillRect(-130, -130, 260, 260); for (let i = 0; i < 26; i++) stjerne(g, ((i * 0.618) % 1) * 250 - 125, ((i * 0.377) % 1) * 250 - 125, 2.4, '#fff', 0.6, 0.5); };

/** Tryllestaven skriver et stort bogstav i glitter. */
function skriver(g: G, t: number) {
  nat(g); const n = Math.floor(t / 4.4), ch = 'ABS'[n % 3], gl = GLYPHS[ch], u = (t % 4.4) / 3.1, S = 1.72, c = ['#ffd24a', '#ff8fc4', '#6fe0f2'][n % 3]; g.translate((-gl.w * S) / 2 - 8, -88); const s = gl.s.map((a) => a.map((p) => ({ x: p.x * S, y: p.y * S }))), N = s.length;
  for (const a of s) streg(g, a, '#5b4fa8', 32); for (const a of s) { g.save(); g.setLineDash([1, 13]); streg(g, a, 'rgba(255,250,240,.6)', 4); g.restore(); }
  let nu: P = s[0][0]; s.forEach((a, i) => { const k = clamp(u * N - i); if (k <= 0) return; const v = gaaet(a, ease.inOut(k)); streg(g, v, c, 23); g.save(); g.translate(-2, -3); streg(g, v, 'rgba(255,255,255,.55)', 7); g.restore(); nu = v[v.length - 1]; });
  if (u > 1) for (let i = 0; i < 9; i++) stjerne(g, ((i * 0.618) % 1) * 190 - 20, ((i * 0.377) % 1) * 190 - 10, 13, '#fff3b0', Math.max(0, Math.sin((u - 1) * 7 + i)), 0.35);
  g.translate(nu.x, nu.y); glow(g, 0, 0, 52, '#fff3b0', 0.9); g.save(); g.rotate(-0.62); clay(g, box(-5, 8, 10, 92, 5), '#ff8fc4', 8, 100, 2); g.restore(); g.rotate(Math.sin(t * 3) * 0.12); stjerne(g, 0, 0, 23, '#ffd24a', 1, 0.52); stjerne(g, 0, 0, 12, '#fff6d0', 1, 0.52);
}
const raket = FIGURER.find((f) => f.id === 'raket') ?? FIGURER[0], fisk = FIGURER.find((f) => f.id === 'fisk') ?? FIGURER[0], BILLEDER = [fisk, raket].map((f) => ({ f, ...prikker(f.o, 9) }));
/** Stjerner forbindes én efter én, og så lyser figuren op. */
function forbinder(g: G, t: number) {
  nat(g); const b = BILLEDER[Math.floor(t / 6) % 2], u = t % 6, P = b.idx.map((i) => b.kurve[i]), n = P.length, k = clamp(u / 3.4) * n, klar = clamp((u - 3.5) / 0.5) * clamp((6 - u) / 0.4), xs = b.kurve.map((p) => p.x), ys = b.kurve.map((p) => p.y), S = Math.min(212 / (Math.max(...xs) - Math.min(...xs)), 190 / (Math.max(...ys) - Math.min(...ys)));
  g.scale(S, S); g.translate(-(Math.max(...xs) + Math.min(...xs)) / 2, -(Math.max(...ys) + Math.min(...ys)) / 2); if (klar > 0) { g.save(); g.globalAlpha = klar; tegnFigur(g, b.f, t); g.restore(); } g.globalAlpha = 1 - klar;
  if (k > 0) streg(g, gaaet([...P, P[0]], k / n), '#8fe3ff', 8 / S); P.forEach((p, i) => { const paa = i <= k; if (paa) glow(g, p.x, p.y, 34 / S, '#fff0a8', 0.9); g.save(); g.translate(p.x, p.y); g.rotate(Math.sin(t * 2 + i) * 0.15); stjerne(g, 0, 0, (paa ? 17 : 13 + Math.sin(t * 5 + i) * 1.5) / S, paa ? '#ffd24a' : '#fffaf0'); g.restore(); });
}
const VEJ: P[] = [[-92, 88], [-92, 30], [-30, 30], [-30, -30], [-92, -30], [-92, -88], [30, -88], [30, -30], [92, -30], [92, 78]].map(([x, y]) => ({ x, y })), GREN: P[][] = [[[-30, 30], [-30, 88], [32, 88]], [[30, -30], [30, 34]], [[30, -88], [92, -88]]].map((a) => a.map(([x, y]) => ({ x, y })));
/** Ildfluen finder gennem havens gange til blomsten. */
function finder(g: G, t: number) {
  g.fillStyle = lin(g, -130, 130, '#1f5a52', '#2f7a5c', '#3c8f62'); g.fillRect(-130, -130, 260, 260); for (let i = 0; i < 60; i++) { const x = ((i * 0.618) % 1) * 270 - 135, y = ((i * 0.377) % 1) * 270 - 135; fill(g, circle(x, y, 13 + (i % 3) * 3), i % 2 ? '#35885f' : '#2a6e55'); }
  for (const [c, w, o] of [['#184c46', 47, 4], ['#cfe39a', 40, 0], ['#e4f1b4', 29, 0]] as const) { g.save(); g.translate(0, o); for (const a of [VEJ, ...GREN]) streg(g, a, c, w); g.restore(); }
  const u = (t % 5.6) / 4.3, v = gaaet(VEJ, ease.inOut(clamp(u))), p = v[v.length - 1], klar = u > 1; streg(g, v, 'rgba(255,200,70,.55)', 9); const B = VEJ[VEJ.length - 1];
  g.save(); g.translate(B.x, B.y); const s = klar ? 1.2 + Math.sin(t * 9) * 0.08 : 1; glow(g, 0, 0, 58, '#ffd0e4', klar ? 1 : 0.5); g.scale(s, s); for (let i = 0; i < 6; i++) { g.save(); g.rotate((i / 6) * TAU + t * 0.3); clay(g, oval(0, -17, 11, 14), '#ff8fba', -31, -3, 2); g.restore(); } clay(g, circle(0, 0, 11), '#ffcb3a', -11, 11, 2); g.restore();
  glow(g, p.x, p.y, 62, '#fff3a0', 0.95); g.save(); g.translate(p.x + (klar ? -8 : 0), p.y - (klar ? 34 : 0)); g.scale(0.62, 0.62); ildflue(g, t, klar, false); g.restore();
}

/** Stedets spil, i den rækkefølge de står i vælgeren. */
export const lege: Leg[] = [
  { id: 'skriv', spil: Skriv, navn: 'valg.skriv', oever: 'Skrive, bygge og læse ord', kort: skriver },
  { id: 'skriv.prik', spil: Prik, navn: 'valg.skriv.prik', oever: 'Rækkefølge i tal og alfabet', kort: forbinder },
  { id: 'skriv.labyrint', spil: Labyrint, navn: 'valg.skriv.labyrint', oever: 'Styre fingeren og finde vej', kort: finder },
];
