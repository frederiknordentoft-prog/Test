// bench
import { LayerBuilder } from '../paper/builder';
import type { SetDef } from '../stage/set';
import { hex } from '../core/palette';
import { KANIN, moveKanin } from '../cast/kanin';
import { MULD, moveMuld, muld, haand } from '../cast/muld';
const g = () => { const l = new LayerBuilder(1); l.sheet([[-30, 0, 1], [90, 0, 1], [90, 10, 1], [-30, 10, 1]], { paint: '#8a7a90', step: 1 }); return l; };
const set: SetDef = { id: '2c', ground: [[-30, 0], [90, 0]], scene: () => ({ sky: { top: hex('#6C7A9A'), mid: hex('#8A96B0'), low: hex('#C0C8D8'), band: hex('#888899'), sun: hex('#ffffff'), horizon: 0.7, sunAt: [0, 0, .3, .3], cloud: [.4, .5, .2, .3] }, far: [], ground: { paper: g(), par: 1, thick: .08 }, near: [], front: [], air: hex('#B0B8D0'), shade: hex('#222233'), sun: [0, 0, 0], cast: [-1, .2, .3], light: { x: -.5, y: -.86, color: [1, 1, 1] }, grade: { warm: [1, 1, 1], cool: [1, 1, 1], sun: [.5, .5] } }),
  cast: { muld: { def: MULD }, ...Object.fromEntries([1, 2, 3, 4, 5].map((i) => ['k' + i, { def: KANIN, order: 3 }])) },
  stations: [
    { side: 1, x: 0, sif: { x: -7 }, nat: { x: -4.5 }, dur: 5, play: (s) => { const m = s.p('muld'); moveMuld(m, s.now, s.t < 0 ? muld() : s.t < 1 ? muld({ F: haand(-1, { bue: -1 }), B: haand(6, { bue: 1 }), oereF: -1.2, oereB: -.9 }) : muld({ hals: .9, hoved: .9, F: haand(3, { bue: 1, y: -3, r: .9, tip: [3.6, 2.6, 1.6, .7, -1.4] }), B: haand(6.5, { bue: 1, y: -8, r: -1, greb: 1 }) })); } },
    { side: 2, x: 24, zoom: 3, y: 2, sif: null, dur: 5, play: (s) => { ['sid', 'lyt', 'ryst'].forEach((q, i) => { const k = s.p('k' + (i + 1)); k.x = 22 + i * 1.9; moveKanin(k, { pose: q as 'sid', now: s.now, graa: s.t < 1 ? 0 : 1 }); }); } },
    { side: 3, x: 40, zoom: 3, y: 2, sif: null, dur: 5, play: (s) => { const k = s.p('k4'), q = s.p('k5'); k.x = 37 + Math.max(0, s.t) * 1; q.x = 41 + Math.max(0, s.t); moveKanin(k, { pose: 'hop', now: s.now }); moveKanin(q, { pose: 'hop', now: s.now, graa: .5 }); } },
  ] };
export default set; void haand;
