import type { SetDef } from '../stage/set';
import base from './1a';
import { armDef, arm, DYB, moveDyb } from '../cast/dyb';
import { moveSael, SAEL, SAELUNGE } from '../cast/sael';
export default { ...base, id: '5c', weather: [], cast: { dyb: { def: DYB, order: -3 }, a: { def: armDef(11, 0.62) }, b: { def: armDef(7, 0.4, 16) }, s1: { def: SAEL, order: 3 }, u1: { def: SAELUNGE, order: 3 }, s2: { def: SAEL, order: 3 }, u2: { def: SAELUNGE, order: 3 }, s3: { def: SAEL, order: 3 }, u3: { def: SAELUNGE, order: 3 } },
  stations: [
    { side: 1, x: 10, zoom: 1.3, y: 1.4, sif: { x: 16.5, pose: 'op' }, dur: 1, play: (s) => { const q = (n: string, x: number, y: number) => { const p = s.p(n); p.x = x; p.y = y; return p; };
      moveSael(q('s1', 6, 0), { pose: 'lig', now: s.now }); moveSael(q('u1', 11, 0), { pose: 'lig', now: s.now }); moveSael(q('s2', 6, -3), { pose: 'op', now: s.now }); moveSael(q('u2', 11, -3), { pose: 'op', now: s.now }); moveSael(q('s3', 6, -6), { pose: 'hop', now: s.now, fase: 1 }); moveSael(q('u3', 11, -6), { pose: 'hop', now: s.now, fase: 4 }); s.lamp(10, -3, 12, 1, [1, 1, 1]); } },
    { side: 2, x: 48, sif: { x: 41, pose: 'bange' }, dur: 1, play: (s) => { const p = s.p('dyb'); p.x = 49; p.y = 0; moveDyb(p, { aaben: 1, now: s.now, se: [-0.9, 0.6], foss: 0.8 }); s.lamp(48, -4, 14, 1, [1, 1, 1]);
      const a = s.p('a'); a.x = 42; a.y = 2; arm(a, (t) => t === 0 ? -1.6 : 0.16 * t + 0.1 * Math.sin(t * 7)); const b = s.p('b'); b.x = 56; b.y = 1; b.flip = -1; arm(b, (t) => t === 0 ? -1.2 : -0.35 * t ** 2); } },
    { side: 3, x: 72, sif: { x: 65, pose: 'bange' }, dur: 1, play: (s) => { if (s.live) { const p = s.p('dyb'); p.x = 73; moveDyb(p, { aaben: s.t < 0 ? 0 : 0.5, now: s.now }); s.lamp(72, -4, 14, 1, [1, 1, 1]); } } },
  ] } satisfies SetDef;
