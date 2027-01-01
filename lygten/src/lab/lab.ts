// The drawing sheet: any station of any landscape at any moment, for tools/shot.mjs.
import { Theatre } from '../stage/theatre';
import { bakeSet } from '../stage/set';
import { loadSet, SET_IDS } from '../stories';

const canvas = document.querySelector('canvas')!, th = new Theatre(canvas);
const lab = {
  ids: SET_IDS, th, ms: 0,
  size(w: number, h: number, dpr = 1) { canvas.style.width = `${w}px`; canvas.style.height = `${h}px`; th.resize(w, h, dpr); th.view = { x: 0, y: 0, w, h, bleed: [60, 60, 60, 60] }; },
  async open(id: string) { const d = await loadSet(id), a = performance.now(), b = bakeSet(d); this.ms = Math.round(performance.now() - a); th.open(d, b, 0, false, false); return { ms: this.ms, sides: d.stations.map((s) => s.side), dur: d.stations.map((s) => s.dur), ...th.world!.stats }; },
  /** walk: how far (0..1) she has come on her way here from the station before. */
  async pic(i: number, t: number, walk = -1, q = 0.9) { if (walk >= 0 && i) { th.seek(i - 1, 99); th.go(i); for (let k = 0; k < 400 && th.progress < walk; k++) th.update(1 / 30); } else th.seek(i, t); th.render(); const b = await new Promise<Blob>((r) => canvas.toBlob((x) => r(x!), 'image/jpeg', q)); return new Promise<string>((r) => { const f = new FileReader(); f.onload = () => r((f.result as string).split(',')[1]!); f.readAsDataURL(b); }); },
  /** A cover, 3:4, cut out of the picture: x, y its middle and k its height, in parts of the picture. f: in colour, g: in pencil. */
  async cover(id: string, side: number, t: number, x: number, y: number, k: number, W: number, H: number) {
    this.size(W, H); th.view.bleed = [200, 200, 200, 200]; await this.open(id); const i = th.stations.findIndex((s) => s.side === side), out: Record<string, string> = {}, h = H * k, w = h * 0.75, c = document.createElement('canvas'); c.width = 480; c.height = 640;
    for (const q of ['f', 'g']) { th.seek(i, t); if (q === 'f') { th.f.doneX = 1e6; } else { th.f.revealR = 0; th.f.doneX = -1e6; for (const [n, p] of th.world!.puppets) { if (n.startsWith('graa')) { p.shown = true; p.alpha = 1; for (const q of p.def.parts) p.joint(q.name).a = 1; } else if (id === '4b' && !/sif|nat|spejl/i.test(n)) p.colour = false; } } th.f.drawnX = 1e6; th.render(); c.getContext('2d')!.drawImage(canvas, Math.min(W - w, Math.max(0, x * W - w / 2)), Math.min(H - h, Math.max(0, y * H - h / 2)), w, h, 0, 0, 480, 640); out[q] = c.toDataURL('image/webp', 0.84).split(',')[1]!; }
    return out;
  },
  hjem: async () => (await import('../stories/reddet')).reddet,
  stats: () => th.world?.stats,
};
declare global { interface Window { lab: typeof lab } }
window.lab = lab;
