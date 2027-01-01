import type { SetDef } from '../stage/set';
import base from './1a';
import { SLAM, moveSlam, LYGTEMAEND, moveLygtemaend, ringDef, moveRinge } from '../cast/slam';
export default { ...base, id: '3b', cast: { a: { def: SLAM }, b: { def: LYGTEMAEND }, r: { def: ringDef(false), order: 5 }, q: { def: ringDef(true), order: 5 } }, weather: [], stations: [0, 1].map((i) => ({ side: i + 1, x: 24, sif: { x: 19 }, nat: null, dur: 5, play: (s) => {
  if (!s.live) return; const a = s.p('a'), b = s.p('b'); a.x = 27; b.x = 24; a.shown = i === 0; b.shown = i === 1;
  if (i === 0) moveSlam(a, { now: s.now, laen: s.k(0, 1), gab: s.k(2, 3), slit: 1 }); else moveLygtemaend(b, { now: s.now, slit: s.k(2, 3), tyk: s.k(2, 3) });
  const r = s.p('r'), q = s.p('q'); r.x = 20; r.y = -3.5; q.x = 30; q.y = -3; q.flip = -1; moveRinge(r, s.t, { til: 8 }); moveRinge(q, s.t, { til: 8 }); if (i === 0) r.shown = q.shown = false;
} })) } satisfies SetDef;
