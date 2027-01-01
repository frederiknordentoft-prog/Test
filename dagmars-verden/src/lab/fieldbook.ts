import type { AudioApi } from '../audio/api';
import { FieldBook } from '../book/fieldbook';
import type { Entry } from '../book/notes';
import { PageTurn } from '../book/pageturn';
import { loadFonts, Typesetter } from '../book/text';
import { makeFrame } from '../core/frame';
import { createGL, Target } from '../core/gl';
import type { Abilities, Drawing, PageId, SolutionTag } from '../core/types';
import { InkRenderer } from '../ink/renderer';
import { FACE } from './book';
import { buildRig } from '../rig/build';

// /lab.html?lab=fieldbook&page=shore&found=over,light&who=cat,spider&t=0..9&face=1&turn=0..1&back=1&play=1
const silent = new Proxy({}, { get: () => () => {} }) as AudioApi;
const golden = import.meta.glob<{ default: Drawing }>('../../fixtures/golden/*.json');

export default async (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const f = makeFrame(), num = (k: string, d: number) => Number(q.get(k) ?? d);
  f.dpr = devicePixelRatio; f.resX = canvas.width = innerWidth * f.dpr; f.resY = canvas.height = innerHeight * f.dpr;
  const gl = createGL(canvas), ink = new InkRenderer(gl), type = new Typesetter(gl, ink.grain), book = new FieldBook(gl, ink, type, silent);
  await loadFonts();
  const creatures: Entry[] = [];
  for (const who of (q.get('who') ?? 'spider,cat').split(',').filter(Boolean)) {
    const drawing = (await golden[`../../fixtures/golden/${who}.json`]!()).default, rig = buildRig(drawing), mass = rig.area;
    const abilities: Abilities = { mass, walkSpeed: 5, jumpHeight: 2.5, stepHeight: 1, wingLoading: null, flaps: 0, flapHeight: 0, density: 1, footPressure: mass / Math.max(1, rig.contacts.length), windFactor: 0.6, climbs: false, lightRadius: 0, noise: 0.4 };
    creatures.push({ drawing, rig, abilities });
  }
  const page = (q.get('page') ?? 'shore') as PageId, found = (q.get('found') ?? 'over').split(',').filter(Boolean) as SolutionTag[];
  book.open({ page, found, creatures, restored: !q.has('faded'), fresh: true, ...(q.has('face') ? { face: FACE } : {}) });
  let t = num('t', 9);
  book.draw(f);
  for (; t > 0; t -= 1 / 30) { book.update(1 / 30); if (t % 0.5 < 1 / 30) book.draw(f); }
  if (q.has('turn')) {
    const snap = (p: PageId, who: Entry[]) => { const s = new Target(gl, f.resX, f.resY); book.open({ page: p, found, creatures: who, restored: true, fresh: false }); book.draw(f, s); return s.tex; };
    const a = snap(page, creatures), b = snap('gale', creatures.slice(0, 1));
    const turn = (u: number) => new PageTurn(gl, ink.grain).draw(a, b, u, f, q.has('back'));
    turn(num('turn', 0.5));
    Object.assign(window, { a, b, gl, turn });
  } else book.draw(f);
  Object.assign(window, { book, f, gl, __ready: gl.getError() === 0 });
};
