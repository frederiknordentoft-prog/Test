import type { Shape } from '../sim/level';

// Authoring helpers. Rect y is the ground row: walkers stand at y - 1.
export const R = (x: number, y: number, w: number, h: number, r?: number): Shape => ({ k: 'rect', x, y, w, h, r });
export const ST = (x: number, y: number, w: number, h: number): Shape => ({ k: 'rect', x, y, w, h, m: 'steel' });
export const STP = (...p: number[]): Shape => ({ k: 'poly', p, m: 'steel' });
export const P = (...p: number[]): Shape => ({ k: 'poly', p, r: 2 });
// Smooth-faced rock for walls that climbers must scale (noise would add overhangs).
export const PW = (...p: number[]): Shape => ({ k: 'poly', p, r: 0 });
export const E = (x: number, y: number, rx: number, ry: number, r?: number): Shape => ({ k: 'ell', x, y, rx, ry, r });
export const CUT = (s: Shape): Shape => ({ ...s, op: 'cut' });
export const sk = (o: Partial<Record<'climb' | 'float' | 'jump' | 'block' | 'build' | 'bash' | 'mine' | 'dig', number>>) => [
  o.climb ?? 0, o.float ?? 0, o.jump ?? 0, o.block ?? 0, o.build ?? 0, o.bash ?? 0, o.mine ?? 0, o.dig ?? 0,
];
// Cave shell: walls left and right, a ceiling crust.
export const shell = (w: number, h: number): Shape[] => [R(0, 0, w, 26, 5), R(0, 0, 24, h, 2), R(w - 24, 0, 24, h, 2)];
// Bedrock inside the side walls, so a Borer or Skråborer sent the wrong way clangs instead of leaving the world.
export const guard = (w: number, h: number): Shape[] => [ST(0, 26, 10, h - 26), ST(w - 10, 26, 10, h - 26)];
