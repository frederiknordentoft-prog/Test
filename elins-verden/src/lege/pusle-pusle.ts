import type { G } from '../engine/scene';
import { clamp, ease, lerp } from '../engine/util';
import { box, clay, fill, sprite } from '../art/kit';
import { MH, MW, tegnMotiv } from '../art/motiv';
import { brikSti, midte, snit } from '../art/pusle-brik';

const Z = snit(2, 2, 12), S = 0.3;
const brik = (g: G, i: number) => sprite(g, 'kort-pusle' + i, 190, 160, (q) => { q.scale(S, S); const p = brikSti(Z, i), m = midte(Z, i); q.save(); q.translate(0, 14); fill(q, p, '#b98d62'); q.restore(); q.save(); q.clip(p); q.translate(-m.x, -m.y); tegnMotiv(q, 'kanin', 1); q.restore(); q.strokeStyle = '#fffaf0'; q.lineWidth = 7; q.stroke(p); });
/** Den sidste brik flyver på plads, fugerne forsvinder, og billedet bliver levende. */
export function kort(g: G, t: number) {
  const u = t % 6, ind = ease.inOut(clamp((u - 0.7) / 0.9)), klik = clamp((u - 1.6) / 0.3), liv = clamp((u - 2.1) / 0.4) * (1 - clamp((u - 5.5) / 0.4));
  sprite(g, 'kort-pusle-bag', 270, 270, (q) => { const l = q.createLinearGradient(0, -130, 0, 130); l.addColorStop(0, '#f8e2bd'); l.addColorStop(1, '#e9c491'); q.fillStyle = l; q.fillRect(-135, -135, 270, 270); clay(q, box(-119, -106, 238, 184, 16), '#fffaf0', -106, 78, 5); fill(q, box(-MW * S / 2, -14 - MH * S / 2, MW * S, MH * S, 3), '#e6d5bb'); });
  g.translate(0, -14); for (const i of [0, 1, 2, 3]) {
    const m = midte(Z, i), x = (m.x - MW / 2) * S, y = (m.y - MH / 2) * S; g.save();
    if (i === 3) { g.translate(lerp(62, x, ind), lerp(112, y, ind) - Math.sin(ind * Math.PI) * 24); g.rotate(lerp(0.35, 0, ind)); const k = 1 + Math.sin(ind * Math.PI) * 0.16; g.scale(k, k); } else { const k = Math.sin(klik * Math.PI) * 4; g.translate(x + (i === 2 ? -k : 0), y - (i === 1 ? k : 0)); }
    brik(g, i); g.restore();
  }
  if (liv > 0) { g.save(); g.globalAlpha *= liv; g.scale(S, S); g.translate(-MW / 2, -MH / 2); tegnMotiv(g, 'kanin', t); g.restore(); }
}
