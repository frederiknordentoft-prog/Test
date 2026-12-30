// /lab.html?lab=rig                 contact sheet of every golden drawing as the rig reads it
// &only=cat,dog  pick some   &cols=4   &bend=35 rotate the legs   &mode=mesh|bones|both|weights
// &from=/some/dir/&pick=1/cat,2/fish:0.6   other drawings served by vite, optionally scaled (negative = mirrored)
import type { Drawing, LimbKind, Rig } from '../core/types';
import { SHEET_H, SHEET_W } from '../core/types';
import { strokeWidth } from '../ink/strokes';
import { buildRig } from '../rig/build';

const files = import.meta.glob<{ default: Drawing }>('../../fixtures/golden/*.json', { eager: true });
type Expected = { loco: string[]; legs: number[]; wings: number[]; eyes?: number[]; facing?: number };
const KIND: Record<LimbKind, string> = { leg: '#e4572e', wing: '#2f7f9e', arm: '#5a9e4b', tail: '#b07cc6', head: '#d9a441', horn: '#444' };

/** Forward kinematics for a test pose: each bone keeps its rest offset, plus an extra turn. Returns a 2x3 matrix per bone. */
export function pose(rig: Rig, turn: (bone: number) => number): Float64Array {
  const m = new Float64Array(rig.bones.length * 6);
  for (const b of rig.bones) {
    const a = turn(b.id), c = Math.cos(a), s = Math.sin(a), o = b.id * 6;
    const l = [c, s, -s, c, b.x - c * b.x + s * b.y, b.y - s * b.x - c * b.y];
    if (b.parent < 0) { m.set(l, o); continue; }
    const p = m.subarray(b.parent * 6, b.parent * 6 + 6);
    m.set([p[0]! * l[0]! + p[2]! * l[1]!, p[1]! * l[0]! + p[3]! * l[1]!, p[0]! * l[2]! + p[2]! * l[3]!, p[1]! * l[2]! + p[3]! * l[3]!, p[0]! * l[4]! + p[2]! * l[5]! + p[4]!, p[1]! * l[4]! + p[3]! * l[5]! + p[5]!], o);
  }
  return m;
}
export function skin(rig: Rig, m: Float64Array): Float32Array {
  const { pos, boneIdx, boneW } = rig.mesh, out = new Float32Array(pos.length);
  for (let v = 0; v < pos.length / 2; v++) for (let k = 0; k < 4; k++) {
    const w = boneW[4 * v + k]!, o = boneIdx[4 * v + k]! * 6, x = pos[2 * v]!, y = pos[2 * v + 1]!;
    out[2 * v]! += w * (m[o]! * x + m[o + 2]! * y + m[o + 4]!); out[2 * v + 1]! += w * (m[o + 1]! * x + m[o + 3]! * y + m[o + 5]!);
  }
  return out;
}

function ink(g: CanvasRenderingContext2D, d: Drawing) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const s of [...d.strokes].sort((a, b) => (a.tool === b.tool ? 0 : a.tool === 'wash' ? -1 : 1))) {
    g.strokeStyle = s.tool === 'wash' ? 'rgba(217,164,65,.35)' : '#1b2333';
    for (let i = 0; i < s.pts.length; i++) {
      const a = s.pts[Math.max(0, i - 1)]!, b = s.pts[i]!;
      g.lineWidth = strokeWidth(s.tool, b.p);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x + 1e-3, b.y); g.stroke();
    }
  }
}

function sdfLayer(rig: Rig): HTMLCanvasElement {
  const c = document.createElement('canvas'), { w, h, data } = rig.sdf;
  c.width = w; c.height = h;
  const g = c.getContext('2d')!, im = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const v = data[i]!, on = v > 0; im.data.set(on ? [205, 214 - v * 20, 190 - v * 40, 255] : v > -0.1 ? [255, 255, 255, 255] : [238, 234, 224, 255], i * 4); }
  g.putImageData(im, 0, 0);
  return c;
}

/** Draws the inked sheet warped by the mesh, triangle by triangle. */
function warped(g: CanvasRenderingContext2D, d: Drawing, rig: Rig, pos: Float32Array) {
  const K = 48, tex = document.createElement('canvas');
  tex.width = SHEET_W * K; tex.height = SHEET_H * K;
  const tg = tex.getContext('2d')!;
  tg.drawImage(sdfLayer(rig), 0, 0, tex.width, tex.height); tg.scale(K, K); ink(tg, d);
  const { idx, uv } = rig.mesh;
  for (let t = 0; t < idx.length; t += 3) {
    const q = [idx[t]!, idx[t + 1]!, idx[t + 2]!], [a, b, c] = q as [number, number, number];
    const u = (v: number) => uv[2 * v]! * tex.width, w = (v: number) => uv[2 * v + 1]! * tex.height;
    const x1 = u(b) - u(a), y1 = w(b) - w(a), x2 = u(c) - u(a), y2 = w(c) - w(a), det = x1 * y2 - x2 * y1;
    const X1 = pos[2 * b]! - pos[2 * a]!, Y1 = pos[2 * b + 1]! - pos[2 * a + 1]!, X2 = pos[2 * c]! - pos[2 * a]!, Y2 = pos[2 * c + 1]! - pos[2 * a + 1]!;
    const m0 = (X1 * y2 - X2 * y1) / det, m1 = (Y1 * y2 - Y2 * y1) / det, m2 = (X2 * x1 - X1 * x2) / det, m3 = (Y2 * x1 - Y1 * x2) / det;
    g.save(); g.beginPath();
    for (const v of q) g.lineTo(pos[2 * v]!, pos[2 * v + 1]!);
    g.clip(); g.transform(m0, m1, m2, m3, pos[2 * a]! - m0 * u(a) - m2 * w(a), pos[2 * a + 1]! - m1 * u(a) - m3 * w(a)); g.drawImage(tex, 0, 0); g.restore();
  }
}

function meshLines(g: CanvasRenderingContext2D, rig: Rig, pos: Float32Array) {
  g.lineWidth = 0.02; g.strokeStyle = 'rgba(30,90,160,.45)'; g.beginPath();
  const { idx } = rig.mesh;
  for (let t = 0; t < idx.length; t += 3) for (let q = 0; q <= 3; q++) { const v = idx[t + (q % 3)]!; if (q) g.lineTo(pos[2 * v]!, pos[2 * v + 1]!); else g.moveTo(pos[2 * v]!, pos[2 * v + 1]!); }
  g.stroke();
}

function weights(g: CanvasRenderingContext2D, rig: Rig) {
  const { pos, boneIdx, boneW } = rig.mesh;
  for (let v = 0; v < pos.length / 2; v++) { g.fillStyle = `hsl(${(boneIdx[4 * v]! * 137) % 360} 80% ${85 - 45 * boneW[4 * v]!}%)`; g.fillRect(pos[2 * v]! - 0.07, pos[2 * v + 1]! - 0.07, 0.14, 0.14); }
}

function skeleton(g: CanvasRenderingContext2D, rig: Rig) {
  for (const l of rig.limbs) for (const id of l.bones) {
    const b = rig.bones[id]!;
    g.strokeStyle = g.fillStyle = KIND[l.kind]; g.lineWidth = 0.1;
    g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x + Math.cos(b.angle) * b.len, b.y + Math.sin(b.angle) * b.len); g.stroke();
    g.beginPath(); g.arc(b.x, b.y, 0.11, 0, 7); g.fill();
  }
  g.lineWidth = 0.05; g.strokeStyle = '#1b2333';
  g.beginPath(); g.arc(rig.torso.x, rig.torso.y, 0.16, 0, 7); g.moveTo(rig.torso.x, rig.torso.y); g.lineTo(rig.torso.x + rig.facing * 0.9, rig.torso.y); g.stroke();
  g.strokeStyle = '#ff00aa';
  for (const e of rig.eyes) { g.beginPath(); g.arc(e.x, e.y, e.r + 0.08, 0, 7); g.stroke(); }
  g.fillStyle = '#ff00aa';
  for (const c of rig.contacts) g.fillRect(rig.origin.x + c - 0.05, rig.origin.y, 0.1, 0.35);
  g.fillStyle = '#1b2333'; g.fillRect(rig.origin.x - 0.15, rig.origin.y, 0.3, 0.12);
}

async function others(from: string, pick: string): Promise<{ name: string; d: Drawing }[]> {
  return Promise.all(pick.split(',').map(async (p) => {
    const [name, k = '1'] = p.split(':') as [string, string?];
    const d = (await (await fetch(`${from}${name}.json`)).json()) as Drawing;
    for (const s of d.strokes) for (const q of s.pts) { q.x = 8 + (q.x - 8) * +k; q.y = 6 + (q.y - 6) * Math.abs(+k); }
    return { name: p, d };
  }));
}

export default async (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const all = Object.entries(files).map(([f, m]) => ({ name: f.replace(/.*\/|\.json/g, ''), d: m.default }));
  const expected = all.find((e) => e.name === 'expected')!.d as unknown as Record<string, Expected>;
  const only = q.get('only')?.split(','), mode = q.get('mode') ?? 'both', bend = (+(q.get('bend') ?? 0) * Math.PI) / 180;
  const show = q.get('from') ? await others(q.get('from')!, q.get('pick')!) : all.filter((e) => e.name !== 'expected' && (!only || only.includes(e.name)));
  const cols = +(q.get('cols') ?? Math.ceil(Math.sqrt(show.length * 1.05))), rows = Math.ceil(show.length / cols), dpr = devicePixelRatio;
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  const g = canvas.getContext('2d')!, u = Math.min(canvas.width / cols / SHEET_W, canvas.height / rows / SHEET_H);
  show.forEach(({ name, d }, n) => {
    const t = performance.now(), rig = buildRig(d), ms = performance.now() - t, e = expected[name];
    g.setTransform(u, 0, 0, u, (n % cols) * SHEET_W * u, Math.floor(n / cols) * SHEET_H * u);
    g.save(); g.beginPath(); g.rect(0.05, 0.05, SHEET_W - 0.1, SHEET_H - 0.1); g.clip();
    g.fillStyle = '#eeeae0'; g.fillRect(0, 0, SHEET_W, SHEET_H);
    const leg = new Map(rig.limbs.flatMap((l, k) => (l.kind === 'leg' || l.kind === 'wing' ? l.bones.map((b, j) => [b, (k % 2 ? 1 : -1) * (j ? -1.3 : 1)] as const) : l.kind === 'tail' || l.kind === 'head' ? l.bones.map((b) => [b, 0.4] as const) : [])));
    const pos = bend ? skin(rig, pose(rig, (b) => bend * (leg.get(b) ?? 0))) : rig.mesh.pos;
    if (bend) warped(g, d, rig, pos); else { g.imageSmoothingEnabled = false; g.drawImage(sdfLayer(rig), 0, 0, SHEET_W, SHEET_H); ink(g, d); }
    if (mode === 'mesh' || mode === 'both') meshLines(g, rig, pos);
    if (mode === 'weights') weights(g, rig);
    if (!bend && mode !== 'mesh') skeleton(g, rig);
    const c = (k: LimbKind) => rig.limbs.filter((l) => l.kind === k).length;
    const ok = !e || (e.loco.includes(rig.locomotion) && c('leg') >= e.legs[0]! && c('leg') <= e.legs[1]! && c('wing') >= e.wings[0]! && c('wing') <= e.wings[1]!);
    g.fillStyle = ok ? '#1b2333' : '#d00'; g.font = '0.75px sans-serif';
    g.fillText(`${name}: ${rig.locomotion}`, 0.3, 0.9);
    g.font = '0.55px sans-serif';
    g.fillText(`leg ${c('leg')} wing ${c('wing')} arm ${c('arm')} tail ${c('tail')} head ${c('head')} horn ${c('horn')} eye ${rig.eyes.length} | v${rig.mesh.pos.length / 2} b${rig.bones.length} ${ms.toFixed(0)}ms`, 0.3, 11.7);
    g.restore();
  });
  (window as unknown as { __ready: boolean }).__ready = true;
};
