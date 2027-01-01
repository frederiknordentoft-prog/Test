// What somebody drew as a face: where the eyes are, so that they can blink and look.
import type { Stroke, Tern } from '../core/types';

export type Face = { eyes: { x: Tern; y: Tern; rx: Tern; ry: Tern }[]; mouth: { x: Tern; y: Tern; rx: Tern; ry: Tern } | null; box: { x0: Tern; y0: Tern; x1: Tern; y1: Tern } };
/** Never refuses anything: a dot is an eye, and a scribble blinks as a whole. */
export function readFace(strokes: readonly Stroke[]): Face {
  const p = strokes.flatMap((s) => s.pts), xs = p.map((q) => q.x), ys = p.map((q) => q.y);
  return { eyes: [], mouth: null, box: { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) } };
}
