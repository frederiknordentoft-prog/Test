import { CLOSED, THICK } from '../book/model';
import type { XY } from '../book/pencil';
import { Room } from '../book/room';
import { distFor, Lens } from '../book/space';
import { loadFonts, Typesetter } from '../book/text';
import { TitlePlate } from '../book/titles';
import { makeFrame } from '../core/frame';
import { createGL } from '../core/gl';
import { hex } from '../core/palette';
import { InkRenderer } from '../ink/renderer';
import { penStyle } from '../ink/strokes';
import { hand } from './ink';

// /lab.html?lab=icon&size=512&mask=1 - the picture on the home screen. tools/icons.mjs saves it to public/.
const FULL = 1024;
const CREATURE: XY[][] = [
  [[6.6, 9.2], [4.2, 9.6], [3.3, 11.2], [4.4, 12.8], [7.4, 13.2], [10.3, 12.8], [11.3, 11.2], [10.4, 9.7], [8.6, 9.2], [6.4, 9.2]],
  [[9.6, 9.6], [10.0, 7.6], [10.1, 5.6]], [[11.0, 10.2], [11.4, 8.2], [11.5, 6.7]],
  [[10.0, 5.8], [9.7, 4.4], [10.7, 3.5], [12.2, 3.8], [13.6, 4.9], [13.4, 6.0], [11.9, 6.5], [10.5, 6.3]],
  [[10.1, 3.9], [9.5, 2.5]], [[11.2, 3.5], [11.3, 2.0]], [[11.4, 4.75], [11.5, 4.8]],
  [[4.6, 12.7], [4.2, 15.2], [4.4, 17.6], [3.8, 17.9]], [[6.2, 13.1], [6.5, 15.4], [6.1, 17.7], [5.6, 17.9]],
  [[8.7, 13.1], [8.5, 15.4], [8.9, 17.7], [8.4, 17.9]], [[10.3, 12.7], [10.9, 15.0], [10.6, 17.6], [10.1, 17.9]],
  [[3.4, 11.0], [2.0, 10.0], [1.9, 8.2], [3.1, 7.7], [3.4, 8.8]],
];

export default async (canvas: HTMLCanvasElement, q: URLSearchParams) => {
  const size = Number(q.get('size') ?? 512), f = makeFrame();
  f.dpr = 2; f.resX = f.resY = canvas.width = canvas.height = FULL; f.time = 12;
  const gl = createGL(canvas), ink = new InkRenderer(gl), type = new Typesetter(gl, ink.grain), room = new Room(gl, ink.grain), plate = new TitlePlate(gl, ink, type), lens = new Lens();
  await loadFonts();
  plate.write(CREATURE.map((s, i) => hand(penStyle('ink'), s.map(([x, y]) => [x, y]), () => 5, i * 5 + 2, false, 0.02).finish()).map((s) => ({ ...s, pts: s.pts.map((p) => ({ ...p, x: p.x + 0.9, y: p.y + 1.0, p: 1 })) })), '', 0, 0);
  const look = { cloth: hex('#2B5272'), title: plate.cover.tex, spine: null, wet: 0 };
  lens.aim({ x: 0, y: 0, z: THICK, dist: distFor(q.has('mask') ? 27.5 : 23.5), pitch: 0.10, roll: 0, shiftY: 0 }, 1);
  const view = { lens, books: [{ pose: { x: -8, y: 0.3, z: 0, yaw: -0.07 }, look, open: CLOSED }], pen: null, under: null, over: null, strewn: [], stones: [], lamp: 1.12, flicker: 1, revision: 0, flat: 0 };
  room.draw(view, f);
  let from: HTMLCanvasElement = canvas;
  for (let w = FULL; w > size;) {
    w = Math.max(size, w / 2);
    const c = document.createElement('canvas'), g = c.getContext('2d', { alpha: false })!;
    c.width = c.height = w; g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, w, w);
    from = c;
  }
  Object.assign(window, { icon: from.toDataURL('image/png'), __ready: gl.getError() === 0 });
};
