import { GOLDEN, living, type InkUse, type Living } from '../../tests/golden';
import { startLoop } from '../core/loop';
import { PAGE_ORDER } from '../core/palette';
import { attachPointers } from '../core/pointer';
import type { PageId } from '../core/types';
import { PAGES } from '../pages';
import { strokeWidth } from '../ink/strokes';
import { playPage } from '../sim/bot';
import { Gestures, type OnScreen } from '../sim/gesture';
import type { PageDef } from '../sim/page';
import { PageRun } from '../sim/run';

// ?lab=sim&page=chasm&body=bird[&ink=feather][&h=2.8][&w=6]   play with arrows, space, shift (glide) or fingers; e: next creature
// ?lab=sim&trace=1[&page=chasm][&body=bird,cat][&ink=][&stamp=20]  bot paths, one row per page; stamp: draw the creature every n ticks
type View = { x: number; y: number; k: number };
const CAST = ['stickman', 'stick-dog', 'giraffe', 'cat', 'spider', 'bird', 'butterfly', 'dragon', 'snake', 'ball', 'blob', 'giant', 'tiny-bug', 'dot'];

export default (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const dpr = devicePixelRatio, g = canvas.getContext('2d')!;
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  g.scale(dpr, dpr);
  if (q.get('trace')) traces(g, q); else play(g, canvas, q);
  (window as unknown as { __ready: boolean }).__ready = true;
};

const size = (q: URLSearchParams) => (q.get('h') || q.get('w') ? { ...(q.get('h') && { h: +q.get('h')! }), ...(q.get('w') && { w: +q.get('w')! }) } : undefined);
const creature = (name: string, q: URLSearchParams) => living(name, (q.get('ink') ?? 'ink') as InkUse, size(q));

function drawPage(g: CanvasRenderingContext2D, page: PageDef, v: View): void {
  const X = (x: number) => (x - v.x) * v.k, Y = (y: number) => (y - v.y) * v.k;
  const poly = (p: [number, number][], base: number) => {
    g.beginPath(); g.moveTo(X(p[0]![0]), Y(base));
    for (const [x, y] of p) g.lineTo(X(x), Y(y));
    g.lineTo(X(p.at(-1)![0]), Y(base)); g.fill();
  };
  for (const z of page.zones) {
    g.fillStyle = { wind: '#d3e2ea', topple: '#ecdcc4', water: '#9fc3c4', resin: '#e9b765' }[z.kind];
    g.fillRect(X(z.rect.x0), Y(z.rect.y0), (z.rect.x1 - z.rect.x0) * v.k, (z.rect.y1 - z.rect.y0) * v.k);
  }
  g.fillStyle = '#b9bbbf';
  poly(page.ground, 60);
  for (const l of page.ledges) g.fillRect(X(l.x0), Y(l.y), (l.x1 - l.x0) * v.k, 0.3 * v.k);
  for (const c of page.ceilings) poly(c, -60);
  g.strokeStyle = '#0001'; g.lineWidth = 1;
  g.beginPath();
  for (let x = 0; x <= page.width; x++) { g.moveTo(X(x), 0); g.lineTo(X(x), 2000); }
  for (let y = -26; y <= 6; y++) { g.moveTo(X(0), Y(y)); g.lineTo(X(page.width), Y(y)); }
  g.stroke();
  g.fillStyle = '#e4572e'; g.beginPath(); g.arc(X(page.goal.x), Y(page.goal.y - 0.4), Math.max(3, 0.4 * v.k), 0, 7); g.fill();
  g.fillStyle = '#17324d';
  for (const c of page.checkpoints) g.fillRect(X(c.x) - 1, Y(c.y) - 8, 2, 8);
}

/** The drawing itself, standing where the body stands. */
function drawBody(g: CanvasRenderingContext2D, c: Living, run: PageRun, v: View, colour: string): void {
  const b = run.body, o = c.rig.origin, mid = b.rig.locomotion === 'roll' ? b.shape.radius : 0;
  g.save();
  g.translate((b.x - v.x) * v.k, (b.y - v.y) * v.k); g.scale(v.k, v.k);
  g.translate(0, -mid); g.rotate(b.rig.locomotion === 'roll' ? b.roll : b.pitch); g.translate(0, mid);
  g.scale(b.facing * c.rig.facing, 1); g.translate(-o.x, -o.y);
  g.strokeStyle = colour; g.lineCap = g.lineJoin = 'round';
  for (const s of c.drawing.strokes) {
    g.lineWidth = strokeWidth(s.tool, 0.4); g.beginPath();
    for (const p of s.pts) g.lineTo(p.x, p.y);
    g.stroke();
  }
  g.restore();
}

function traces(g: CanvasRenderingContext2D, q: URLSearchParams): void {
  const pages = q.get('page') ? [q.get('page') as PageId] : PAGE_ORDER, names = q.get('body')?.split(',') ?? CAST, stamp = +(q.get('stamp') ?? 0);
  g.fillStyle = '#f4eedf'; g.fillRect(0, 0, innerWidth, innerHeight);
  const rowH = innerHeight / pages.length;
  pages.forEach((id, row) => {
    const page = PAGES[id], top = Math.min(-14, page.obstacle.rect.y0 - 7), tall = 7 - top, k = Math.min(innerWidth / page.width, rowH / tall), v = { x: 0, y: top, k };
    g.save(); g.translate(0, row * rowH); g.beginPath(); g.rect(0, 0, innerWidth, rowH - 3); g.clip();
    drawPage(g, page, v);
    names.forEach((n, i) => {
      const c = creature(n, q), colour = `hsl(${(i * 137.5) % 360} 70% 36%)`, path = new Path2D();
      let lifted = true, tick = 0;
      const r = playPage(page, c.rig, c.a, {
        seconds: +(q.get('seconds') ?? 60), seed: +(q.get('seed') ?? 1),
        onTick: (run) => {
          const b = run.body, x = (b.x - v.x) * k, y = (b.y - v.y) * k;
          if (b.mode === 'ink' || lifted) path.moveTo(x, y); else path.lineTo(x, y);
          lifted = b.mode === 'ink';
          if (stamp && !lifted && tick++ % stamp === 0) drawBody(g, c, run, v, `hsl(${(i * 137.5) % 360} 70% 36% / 0.35)`);
        },
      });
      g.strokeStyle = g.fillStyle = colour; g.lineWidth = 1.3; g.stroke(path);
      g.font = '11px sans-serif';
      g.fillText(`${n}: ${r.solved ? `${r.run.solution} ${r.seconds.toFixed(0)} s, ${r.attempts} forsøg` : '-'}`, 8 + 215 * Math.floor(i / 5), 14 + (i % 5) * 13);
    });
    g.restore();
  });
}

function play(g: CanvasRenderingContext2D, canvas: HTMLCanvasElement, q: URLSearchParams): void {
  const start = PAGES[(q.get('page') ?? 'shore') as PageId];
  let n = Math.max(0, GOLDEN.indexOf(q.get('body') ?? 'cat')), c = creature(GOLDEN[n]!, q);
  const run = new PageRun(start, c.rig, c.a), gestures = new Gestures(), keys = new Set<string>();
  const log: string[] = [], v: View = { x: 0, y: -14, k: innerWidth / 32 };
  let jump = false;
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ' && !e.repeat) jump = true;
    if (e.key === 'e') { n = (n + 1) % GOLDEN.length; c = creature(GOLDEN[n]!, q); run.replace(c.rig, c.a); }
    keys.add(e.key);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key));
  attachPointers(canvas, {
    down: (p) => gestures.down(p.id, p.x, p.y, p.t),
    move: (p, all) => { for (const s of all) gestures.move(p.id, s.x, s.y, s.t); },
    up: (p, cancelled) => gestures.up(p.id, p.t, cancelled),
  });
  const seen: OnScreen = { x: 0, y: 0, halfW: 0, height: 0, airborne: false };
  const step = () => {
    const b = run.body;
    seen.x = (b.x - v.x) * v.k; seen.y = (b.y - v.y) * v.k; seen.halfW = (b.rig.bounds.w / 2) * v.k; seen.height = b.shape.height * v.k;
    seen.airborne = b.mode === 'air';
    const i = gestures.read(performance.now(), seen);
    const key = +keys.has('ArrowRight') - +keys.has('ArrowLeft');
    if (key) i.move = key;
    if (jump) i.jump = true;
    if (keys.has('Shift') || keys.has(' ')) i.hold = true;
    jump = false;
    run.step(i);
    for (let k = 0; k < b.eventCount; k++) log.push(`${b.events[k]!.kind} ${b.events[k]!.value.toFixed(1)}`);
    for (let e = gestures.poll(); e; e = gestures.poll()) log.push(`creature: ${e}`);
    log.splice(0, log.length - 14);
  };
  startLoop(step, () => {
    const b = run.body;
    v.x += (b.x - innerWidth / v.k / 2.6 - v.x) * 0.08; v.y += (Math.min(b.y, 0) - 14 - v.y) * 0.08;
    g.fillStyle = '#f4eedf'; g.fillRect(0, 0, innerWidth, innerHeight);
    drawPage(g, run.page, v); drawBody(g, c, run, v, b.mode === 'ink' ? '#1b233366' : '#1b2333');
    b.contactX.forEach((x, i) => { g.fillStyle = b.contactOn[i] ? '#0a0' : '#a00'; g.fillRect((x - v.x) * v.k - 2, (b.contactY[i]! - v.y) * v.k - 2, 4, 4); });
    g.fillStyle = '#222'; g.font = '13px monospace';
    g.fillText(`${c.name} (e: next)  ${b.mode}  v ${b.vx.toFixed(1)},${b.vy.toFixed(1)}  wobble ${b.wobble.toFixed(2)}  attempts ${run.attempts}  hint ${run.hint}  ${run.solution ?? ''}`, 12, 20);
    log.forEach((l, i) => g.fillText(l, 12, 44 + i * 15));
  });
}
