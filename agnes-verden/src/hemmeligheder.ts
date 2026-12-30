import type { G, Scene } from './engine/scene';
import { fx, starPath } from './engine/particles';
import { bell, say, sfx, speaking } from './engine/audio';
import { PAL, circle, clay, sprite } from './art/kit';
import { ease } from './engine/util';
import { save, store, type GameId } from './store';

/**
 * Hemmeligheder (easter eggs). Hvert sted lægger sine i src/hemmeligheder/<sted>.ts med `export default [...]`.
 * Når barnet finder en, kaldes fund(scene, id, x, y). Bogen i hubben viser alle, de ufundne som skygger.
 */
export interface Hem { id: string; sted: GameId | 'hub' | 'titel'; /** Tegner den omkring (0, 0), ca. 150 × 150. */ tegn: (g: G, t: number) => void }
const filer = import.meta.glob('./hemmeligheder/*.ts', { eager: true, import: 'default' }) as Record<string, Hem[]>;
export const HEM: Hem[] = Object.values(filer).flat();
export const fundet = (id: string) => store.hem.includes(id);

/** Første gang: en medalje med billedet, en fanfare og en replik. Senere kun et lille glimt. Returnerer true første gang. */
export function fund(s: Scene, id: string, x: number, y: number): boolean {
  if (fundet(id)) { fx.sparkle(x, y, '#ffd75e', 6, 160); return false; }
  store.hem.push(id); save(); const h = HEM.find((q) => q.id === id); if (!h) return true;
  const cx = s.camX + s.w / 2, n = s.add((g) => {
    g.save(); g.rotate(s.t * 0.7); sprite(g, 'hemstraaler', 420, 420, (q) => { for (let i = 0; i < 12; i++) { q.rotate(Math.PI / 6); q.fillStyle = 'rgba(255,240,170,.55)'; q.beginPath(); q.moveTo(-16, -70); q.lineTo(16, -70); q.lineTo(34, -205); q.lineTo(-34, -205); q.fill(); } }); g.restore();
    sprite(g, 'hemmedalje', 260, 260, (q) => { clay(q, circle(0, 0, 112), PAL.yellow, -112, 112, 9); clay(q, circle(0, 0, 92), '#fffaf0', -92, 92, 4); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; q.save(); q.translate(Math.cos(a) * 102, Math.sin(a) * 102); starPath(q, 7); q.fillStyle = '#fffaf0'; q.fill(); q.restore(); } });
    h.tegn(g, s.t);
  }, { x, y, z: 3000, scale: 0 });
  sfx.fanfare(); [0, 4, 7, 12, 16].forEach((k, i) => bell(660 * 2 ** (k / 12), 0.25, i * 0.07)); fx.sparkle(x, y, '#ffd75e', 26, 460);
  void s.tween(n, { x: cx, y: s.h * 0.42, scale: 1.15 }, 0.55, ease.back).then(() => { fx.sparkle(cx, s.h * 0.42, '#ffffff', 16, 380); if (!speaking) void say('hem.ny'); return s.wait(1.5); }).then(() => s.tween(n, { x: s.camX + s.w - 70, y: -90, scale: 0.3 }, 0.5, ease.in)).then(() => { n.dead = true; });
  return true;
}
