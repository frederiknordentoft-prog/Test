import type { SetDef } from '../stage/set';
import base from './1a';
import { SKAB, SKABARM, moveArm, moveSkab } from '../cast/skab';
export default { ...base, id: '4b', cast: { s: { def: SKAB, order: 2 }, a: { def: SKABARM, order: 1 }, b: { def: SKABARM, order: 3 } }, weather: [], stations: [0, 1, 2].map((i) => ({ side: i + 1, x: 21, zoom: 1.15, y: 0, sif: { x: 15.3 }, nat: null, dur: 1, play: (s) => { const q = s.p('s'); q.x = 21; q.y = 0.1; moveSkab(q, [{}, { aaben: 0.5, vaagen: 0.5 }, { aaben: 1, vaagen: 1, katte: 3, blik: [-0.9, 0.5] as [number, number] }][i]!);
  for (const [n, d] of [['a', -1], ['b', 1]] as const) moveArm(s.p(n), { x: 21 + d * 1.7, y: -5.6, size: 1, side: d, tx: 21 + d * [2.6, 3.4, 2.2][i]!, ty: [-1.4, -3, -2][i]!, knaek: 1, krum: [0.15, 0.05, 0.6][i]! , vrid: i === 2 ? 2.4 : i ? 0.6 : 1.5 }); } })) } satisfies SetDef;
