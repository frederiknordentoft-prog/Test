import type { G } from '../engine/scene';
import { INK, box, fill, line, oval, shadow } from '../art/kit';
import { clamp, lerp } from '../engine/util';
import { save, store } from '../store';
import { omrids } from '../art/pages';
import { afstande, kanter, kasser, laerred, oversvoem, pen, type Boks } from './ark';
import type { Tegner } from './tegner';
import { oeje } from './stempler';

/** Ét øje: x fra midten i andele af bredden, y fra fødderne i andele af højden, s i andele af højden. bagt = er allerede en del af tegningen. */
interface Oeje { x: number; y: number; s: number; laag: string; bagt: boolean }
/** En tegning, der er klippet ud og kan leve. w og h er dens størrelse på papiret. */
export interface Figur { c: HTMLCanvasElement; w: number; h: number; oejne: Oeje[] }
/** Et friskt udklip: hvor det lå på arket (øverste venstre hjørne) og hullet, det efterlader. */
export interface Udklip extends Figur { x: number; y: number; hul: HTMLCanvasElement }
const KANT = 12, LUFT = 26;

const udsnit = (d: Uint8ClampedArray, w: number, h: number, gr: number): Boks | null => { let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0; for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > gr) { n++; const x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return n < 60 ? null : [x0, y0, x1, y1]; };

/** Klipper tegningen ud langs kanten med en hvid klistermærkekant. null, hvis der ikke er noget at klippe ud. */
export function klipUd(t: Tegner): Udklip | null { t.roligNu(); return t.side ? motivet(t) : frit(t); }

/** Frit papir: klip langs det tegnede. Lukkede (og næsten lukkede) former fyldes med papir, så et ansigt ikke får huller. */
function frit(t: Tegner): Udklip | null {
  const { ark } = t, f = 0.5, w0 = Math.round(ark.w * f), h0 = Math.round(ark.h * f), lo = laerred(w0, h0), lg = lo.getContext('2d', { willReadFrequently: true })!; lg.drawImage(ark.c, 0, 0, w0, h0);
  const b = udsnit(lg.getImageData(0, 0, w0, h0).data, w0, h0, 40); lo.width = 0; if (!b) return null;
  const bx = b[0] / f - LUFT - 2, by = b[1] / f - LUFT - 2, bw = (b[2] - b[0] + 1) / f + 2 * LUFT + 4, bh = (b[3] - b[1] + 1) / f + 2 * LUFT + 4, k = Math.min(1.6, 460 / (Math.max(bw, bh) - 2 * (LUFT - KANT))), W = Math.round(bw * k), H = Math.round(bh * k), c = laerred(W, H), g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(ark.c, -bx * k, -by * k, ark.w * k, ark.h * k);
  const im = g.getImageData(0, 0, W, H), p = im.data, D = afstande((i) => p[i * 4 + 3] > 90, W, H), r1 = KANT * k, r2 = LUFT * k, E0 = kanter(W, H), ude = oversvoem(W, H, (i) => D[i] > 1, E0), out = oversvoem(W, H, (i) => D[i] > r2, E0), E = afstande((i) => D[i] > r2 && !out[i], W, H), hul = laerred(W, H), hg = pen(hul), hi = hg.createImageData(W, H), M = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const rim = clamp(r1 - D[i] + 0.5), inde = clamp(r2 - E[i] + 0.5), m = ude[i] ? Math.max(rim, inde) : 1, o = i * 4, a = p[o + 3] / 255, l = inde > 0.99 || !ude[i] ? 0 : clamp(D[i] - r1 + 2.6 * k, 0, 1) * 0.16; if (m > 0.5) M[i] = 1;
    p[o] = p[o] * a + lerp(255, 120, l) * (1 - a); p[o + 1] = p[o + 1] * a + lerp(253, 100, l) * (1 - a); p[o + 2] = p[o + 2] * a + lerp(250, 150, l) * (1 - a); p[o + 3] = m * 255; hi.data[o + 3] = m * 255;
  }
  g.putImageData(im, 0, 0); hg.putImageData(hi, 0, 0);
  const oejne = t.oejne.flatMap((e) => [-1, 1].map((s) => ({ x: (e.x + ark.w / 2 - bx + s * 24 * e.s) * k, y: (e.y + ark.h / 2 - by) * k, s: e.s * k, bagt: true })));
  if (!oejne.length) { // Ingen øjne endnu: de sættes der, hvor der er bedst plads, helst højt oppe og midtfor
    const I = afstande((i) => !M[i], W, H); let bedst = -1e9, bi = 0; for (let y = 2; y < H; y += 3) for (let x = 2; x < W; x += 3) { const i = y * W + x, v = Math.min(I[i], 0.16 * Math.max(W, H)) * 1.7 - Math.abs(x - W / 2) * 0.12 - Math.max(0, y - H * 0.32) * 0.34; if (I[i] > 4 && v > bedst) { bedst = v; bi = i; } }
    const s = clamp(I[bi] / 52, 0.42 * k, 1.5 * k); for (const q of [-1, 1]) oejne.push({ x: (bi % W) + q * 23 * s, y: (bi / W) | 0, s, bagt: false });
  }
  return faerdig(c, hul, bx, by, k, oejne);
}
/** Et motiv fra malebogen: figuren uden sin baggrund, med stregerne på. */
function motivet(t: Tegner): Udklip | null {
  const { ark, sk } = t, side = t.side!, bag = new Set(side.bag ?? []), K = kasser(side), b: Boks = [1e9, 1e9, -1e9, -1e9]; K.forEach((q, i) => { if (bag.has(i)) return; b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[2]); b[3] = Math.max(b[3], q[3]); });
  const X0 = Math.max(-ark.w / 2, b[0] * sk - 44), Y0 = Math.max(-ark.h / 2, b[1] * sk - 44), X1 = Math.min(ark.w / 2, b[2] * sk + 44), Y1 = Math.min(ark.h / 2, b[3] * sk + 34), k = Math.min(1.6, 480 / Math.max(X1 - X0, Y1 - Y0)), c = laerred((X1 - X0) * k, (Y1 - Y0) * k), g = pen(c);
  const med = (f: () => void) => { g.save(); g.setTransform(k * sk, 0, 0, k * sk, -X0 * k, -Y0 * k); f(); g.restore(); }, dele = side.parts.filter((_, i) => !bag.has(i));
  med(() => { for (const d of dele) fill(g, d, '#fffdf8'); }); g.globalCompositeOperation = 'source-atop'; g.drawImage(ark.c, (-ark.w / 2 - X0) * k, (-ark.h / 2 - Y0) * k, ark.w * k, ark.h * k); g.globalCompositeOperation = 'source-over'; med(() => omrids(g, side, 8, '#4a3f5c', bag));
  g.globalCompositeOperation = 'destination-over'; med(() => { g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#fffdf8'; g.lineWidth = 26; for (const d of [...dele, ...side.ink]) g.stroke(d); }); g.globalCompositeOperation = 'source-over';
  const hul = laerred(c.width, c.height); pen(hul).drawImage(c, 0, 0); const oejne: Omit<Oeje, 'laag'>[] = []; if (side.oje) { const [x, y, z, gap = 46 * z] = side.oje; for (const s of [-1, 1]) oejne.push({ x: ((x + (s * gap) / 2) * sk - X0) * k, y: (y * sk - Y0) * k, s: z * sk * k * 0.95, bagt: false }); }
  return faerdig(c, hul, X0 + ark.w / 2, Y0 + ark.h / 2, k, oejne);
}
/** Beskærer til det, der kan ses, og regner øjnene om til andele. */
function faerdig(c: HTMLCanvasElement, hul: HTMLCanvasElement, bx: number, by: number, k: number, oejne: Omit<Oeje, 'laag'>[]): Udklip | null {
  const g = pen(c), b = udsnit(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, 24); if (!b) return null; const w = b[2] - b[0] + 1, h = b[3] - b[1] + 1, snit = (q: HTMLCanvasElement) => { const r = laerred(w, h); pen(r).drawImage(q, -b[0], -b[1]); q.width = 0; return r; }, fin = snit(c), h2 = snit(hul), hg = pen(h2); hg.globalCompositeOperation = 'source-in'; hg.fillStyle = '#c39a6b'; hg.fillRect(0, 0, w, h);
  const fg = pen(fin), oe = oejne.map((e) => { const x = e.x - b[0], y = e.y - b[1], q = fg.getImageData(clamp(Math.round(x), 0, w - 1), clamp(Math.round(y - 31 * e.s), 0, h - 1), 1, 1).data; return { ...e, x: x / w - 0.5, y: y / h - 1, s: e.s / h, laag: q[3] > 100 ? `rgb(${q[0]},${q[1]},${q[2]})` : '#ffe9c7' }; });
  return { c: fin, hul: h2, x: bx + b[0] / k, y: by + b[1] / k, w: w / k, h: h / k, oejne: oe };
}

/** Tegner figuren med fødderne i (0, 0): den svajer blødt i strimler, og øjnene blinker. aabn = øjnene popper frem, 0–1. */
export function levende(g: G, f: Figur, k: number, t: number, laen: number, aabn = 1, skygge = true) {
  const w = f.w * k, h = f.h * k; if (skygge) shadow(g, 0, 2, Math.max(34, w * 0.42), 0.3);
  const n = 26, H = f.c.height / n, dh = h / n, sving = (v: number) => (Math.sin(t * 5 + v * 1.8) * 0.045 + Math.sin(t * 10) * 0.012 + laen * 0.2) * (1 - v) * h, op = Math.abs(Math.sin(t * 5)) * 0.03;
  g.save(); g.scale(1 - op * 0.5, 1 + op); for (let i = 0; i < n; i++) { const v = (i + 0.5) / n; g.drawImage(f.c, 0, i * H, f.c.width, Math.min(H + 1, f.c.height - i * H), -w / 2 + sving(v), -h + i * dh, w, dh + 0.8); }
  const p = (t % 3.1) / 0.2; for (const e of f.oejne) { const s = e.s * h, x = w * e.x + sving(1 + e.y), y = h * e.y; if (!e.bagt && aabn > 0.01) oeje(g, x, y, s * aabn); if (p < 1 && aabn > 0.9) { const q = Math.sin(p * Math.PI); g.save(); g.translate(x, y); g.scale(s, s); g.save(); g.clip(oval(0, 0, 23, 27)); fill(g, box(-24, -28, 48, 56 * q, 0), e.laag); g.restore(); if (q > 0.6) line(g, INK, 4.5, (c) => { c.moveTo(-15, 12); c.quadraticCurveTo(0, 20, 15, 12); }); g.restore(); } }
  g.restore();
}

// ---- Ud i verdenen ----
export const FIGURER = 'mal.figurer';
/** De seks nyeste levende tegninger, nyeste først: små PNG-billeder med gennemsigtig baggrund (højst 240 på den lange led), øjnene er med. */
export const figurer = () => (store.eget[FIGURER] as string[] | undefined) ?? [];
export function gemFigur(f: Figur): string {
  const k = Math.min(1, 240 / Math.max(f.c.width, f.c.height)), c = laerred(f.c.width * k, f.c.height * k), g = pen(c); g.imageSmoothingQuality = 'high'; g.drawImage(f.c, 0, 0, c.width, c.height);
  for (const e of f.oejne) if (!e.bagt) oeje(g, (e.x + 0.5) * c.width, (e.y + 1) * c.height, e.s * c.height); const u = c.toDataURL('image/png'); c.width = 0; store.eget[FIGURER] = [u, ...figurer()].slice(0, 6); save(); return u;
}
export async function hentFigurer(uden?: string): Promise<Figur[]> {
  const r = await Promise.all(figurer().filter((u) => u !== uden).map((u) => new Promise<Figur | null>((ok) => { const i = new Image(); i.onload = () => { const c = laerred(i.width, i.height); pen(c).drawImage(i, 0, 0); ok({ c, w: i.width, h: i.height, oejne: [] }); }; i.onerror = () => ok(null); i.src = u; }))); return r.filter((f): f is Figur => !!f);
}
