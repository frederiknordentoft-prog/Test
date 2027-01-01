import type { G } from '../engine/scene';
import { clamp, ease } from '../engine/util';
import { box, fill } from '../art/kit';
import { brik, levende, midt, silhuet } from '../art/pusle-form';
import { FIGUR, laes } from '../games/pusle-form-geo';

/** Kortet i vælgeren: klodserne flyver ind og bliver til en kat, som vågner. */
const KAT = laes('K0.0.1 t0.0.0 t3.1.0 K0.0.3 T0.2.3 p1.4.3'), FRA = [[-90, -40], [-60, -120], [150, -120], [-120, 90], [200, 60], [190, -60]], U = 42;
export function kort(g: G, t: number) {
  const k = (t + 0.5) % 7.5, ud = clamp((k - 7.1) / 0.4); fill(g, box(-135, -135, 270, 270, 0), '#dff3f1'); g.translate(-102, -103); g.save(); silhuet(g, FIGUR.kat.dele, U, '#7d8db0'); g.restore(); g.globalAlpha *= 1 - ud;
  if (k > 3.2) return levende(g, { fig: 'kat', dele: KAT }, U, k - 3.2, { rolig: true, vaagen: clamp((k - 3.2) * 3) });
  KAT.forEach((l, i) => { const v = ease.inOut(clamp((k - 0.1 - i * 0.45) / 0.6)), m = midt(l, U); if (!v) return; g.save(); g.globalAlpha *= clamp(v * 3); g.translate(m.x + FRA[i][0] * (1 - v), m.y + FRA[i][1] * (1 - v)); g.rotate((1 - v) * (i % 2 ? 1.2 : -1.2)); brik(g, l.k, l.r, U); g.restore(); });
}
