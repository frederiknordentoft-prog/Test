/** Legeskuffen forneden og kassen, der spiser det, man ikke vil have mere. Alt her er i skærmkoordinater: skuffen følger med, når rummet ruller. */
import type { G } from '../engine/scene';
import type { WordId } from '../words';
import { starPath } from '../engine/particles';
import { PAL, blinkAt, box, cheeks, circle, clay, eyes, fill, line, oval, path, shadow } from '../art/kit';
import { FIGS, type FigId } from '../art/figures';
import { sfx } from '../engine/audio';
import { clamp, dark, lerp } from '../engine/util';
import { store } from '../store';
import { billede, flade } from './lager';
import { PYNT_IDS, sticker } from './pynt';
import { mini } from './ting';
import type { Rum } from './rum';

export const DH = 142, TAB = 60, CELL = 128;
const TABS = [{ c: '#ff8fba', d: '#ffd6e6' }, { c: '#ffcb3a', d: '#fff0bf' }, { c: '#4fbf63', d: '#d2f2d4' }, { c: '#9b7be8', d: '#e6dcfb' }], FW = 142;
interface Scroll { id: number; sx: number; sy: number; x: number; i: number; from: number; mode: '' | 'rul'; lx: number; v: number }

export class Skuffe {
  tab = 0; roll = [0, 0, 0, 0]; open = true; dr = 1; /** Dukket ned, mens noget bæres. */ duck = 0; jaw = 0; jawY = 0;
  private v = 0; private sc: Scroll | null = null; private bump = [0, 0, 0, 0];
  constructor(private r: Rum) {}
  get tabs() { return store.made.length ? 4 : 3; }
  list(tab: number): string[] {
    if (tab === 1) return [...store.stickers].reverse().map((w) => 'ord:' + w);
    if (tab === 2) return PYNT_IDS.map((p) => 'pynt:' + p);
    if (tab === 3) return store.made.map((m) => 'lavet:' + m.id).reverse();
    const first: FigId[] = ['elin', 'guli', 'dryp', 'pony'], own = [...store.ponies.map((_, i) => 'pony:' + i).reverse(), ...this.r.tegninger()], rest = [...store.figs].reverse().filter((f) => !first.includes(f) && FIGS[f]);
    return [...rest.filter((f) => store.fresh.includes(f)), ...first].map((f) => 'fig:' + f).concat(own, rest.filter((f) => !store.fresh.includes(f)).map((f) => 'fig:' + f));
  }
  get y() { return this.r.h - (DH + TAB) * (1 - this.duck) * this.dr - TAB * (1 - this.duck) * (1 - this.dr) + this.duck * 30; }
  get busy() { return !!this.sc; }
  /** Så langt oppe er der frit, når skuffen er åben. */
  get fri() { return this.r.h - DH - TAB; }
  private bound(v: number, soft = false) { const max = Math.max(0, this.list(this.tab).length * CELL + 40 - this.r.w); if (!soft) return clamp(v, 0, max); return v < 0 ? v * 0.35 : v > max ? max + (v - max) * 0.35 : v; }
  down(id: number, x: number, y: number): boolean {
    const top = this.y; if (y < top || this.duck > 0.5) return false;
    if (y < top + TAB) {
      const i = Math.floor((x - 26) / FW);
      if (i >= 0 && i < this.tabs) { sfx.tap(); this.bump[i] = 1; if (this.open && this.tab === i) this.open = false; else { this.tab = i; this.open = true; } this.v = 0; return true; }
      if (x > this.r.w - 176) { sfx.whoosh(); this.open = !this.open; return true; }
      return false;
    }
    if (!this.open) return false;
    this.sc = { id, sx: x, sy: y, x, i: Math.floor((x - 20 + this.roll[this.tab]) / CELL), from: this.roll[this.tab], mode: '', lx: x, v: 0 }; this.v = 0; return true;
  }
  move(id: number, x: number, y: number) {
    const s = this.sc; if (s?.id !== id) return false; const dx = x - s.sx, dy = y - s.sy; s.x = x;
    // Vandret = rul, opad = tag tingen. Løftes fingeren over kanten midt i et rul, følger tingen også med.
    if ((!s.mode && -dy > 14 && -dy > Math.abs(dx) * 0.8) || (s.mode && y < this.y + TAB - 34)) { this.sc = null; const ref = this.list(this.tab)[s.i]; if (ref) this.r.pull(id, ref, x + this.r.camX, y); }
    else if (!s.mode && Math.abs(dx) > 14) s.mode = 'rul';
    if (this.sc && s.mode) this.roll[this.tab] = this.bound(s.from - dx, true);
    return true;
  }
  up(id: number) { const s = this.sc; if (s?.id !== id) return false; this.sc = null; if (s.mode) this.v = s.v; else { const ref = this.list(this.tab)[s.i]; if (ref) this.r.hopOp(ref, 20 + s.i * CELL + CELL / 2 - this.roll[this.tab]); } return true; }
  step(dt: number, any: boolean, box: boolean) {
    this.duck = lerp(this.duck, any ? 1 : 0, 1 - Math.exp(-(any ? 14 : 8) * dt)); this.jawY = lerp(this.jawY, any || this.jaw > 0 ? 1 : 0, 1 - Math.exp(-10 * dt)); this.jaw = Math.max(box ? 1 : 0, this.jaw - dt * 2.4);
    this.dr = lerp(this.dr, this.open && !this.r.count ? 1 : 0, 1 - Math.exp(-11 * dt)); for (let i = 0; i < 4; i++) this.bump[i] = Math.max(0, this.bump[i] - dt * 3);
    this.pegT = Math.max(0, this.pegT - dt); const s = this.sc; if (s) { s.v = lerp(s.v, (s.lx - s.x) / Math.max(dt, 0.004), 1 - Math.exp(-16 * dt)); s.lx = s.x; return; }
    const r = this.roll[this.tab] + this.v * dt, b = this.bound(r); this.v *= Math.exp(-2.6 * dt); if (Math.abs(this.v) < 8) this.v = 0;
    this.roll[this.tab] = r === b ? r : lerp(r, b, 1 - Math.exp(-12 * dt)); if (r !== b) this.v *= Math.exp(-14 * dt);
  }
  /** Åbner skuffen, så tingen ligger midt for. */
  vis(ref: string) { for (let t = 0; t < this.tabs; t++) { const i = this.list(t).indexOf(ref); if (i < 0) continue; sfx.whoosh(); this.tab = t; this.open = true; this.v = 0; this.roll[t] = this.bound(20 + i * CELL + CELL / 2 - this.r.w / 2); this.peg = i; this.pegT = 1.6; return; } }
  private peg = -1; private pegT = 0;
  inBox(x: number, y: number) { return this.duck > 0.4 && Math.hypot(x - this.r.w + 104, y - this.r.h + 64) < 112; }

  draw(g: G) {
    const top = this.y, { w, t } = this.r; if (this.duck > 0.98 || top > this.r.h) return;
    g.save(); g.translate(0, top);
    for (let i = 0; i < this.tabs; i++) {
      const c = TABS[i], on = this.tab === i && this.dr > 0.3, up = this.bump[i] * 8 + (on ? 6 : 0); g.save(); g.translate(26 + i * FW + FW / 2 - 2, TAB - up);
      billede(g, `fane${i}${on}`, 164, 180, (q) => { shadow(q, 0, 0, 74, 0.16); clay(q, box(-67, -58, 134, 134, 26), on ? c.c : dark(c.c, 0.08), -58, 76, 6); q.save(); q.beginPath(); q.rect(-70, -120, 140, 126); q.clip();
        if (i === 0) { q.translate(-22, 7); mini(q, 'fig:guli', 54); q.translate(44, 0); mini(q, 'fig:elin', 56); } else if (i === 1) { q.translate(-22, -28); q.rotate(-0.15); q.scale(0.46, 0.46); sticker(q, 'hjerte'); q.rotate(0.3); q.translate(100, 6); sticker(q, 'stjerne'); } else if (i === 2) { q.translate(-20, 6); mini(q, 'pynt:trae', 56); q.translate(42, 0); mini(q, 'pynt:telt', 48); }
        // Elins egne ting: en håndfuld farveblyanter i en kop med hjerte
        else { q.translate(0, 2); for (const [x, r, k] of [[-20, -0.34, PAL.red], [-7, -0.1, PAL.yellow], [7, 0.12, PAL.green], [20, 0.36, PAL.blue]] as const) { q.save(); q.translate(x * 0.55, -18); q.rotate(r); clay(q, box(-6, -34, 12, 40, 3), k, -34, 6, 2); clay(q, path((p) => { p.moveTo(-6, -33); p.lineTo(0, -46); p.lineTo(6, -33); p.closePath(); }), '#ffe6c4', -46, -33, 1); fill(q, circle(0, -43, 2.6), k); q.restore(); } clay(q, path((p) => { p.moveTo(-24, -24); p.lineTo(24, -24); p.lineTo(19, 6); p.lineTo(-19, 6); p.closePath(); }), '#fffaf0', -24, 6, 3); fill(q, path((p) => { p.moveTo(0, 0); p.bezierCurveTo(-15, -11, -6, -20, 0, -12); p.bezierCurveTo(6, -20, 15, -11, 0, 0); }), '#ff6b8e'); }
        q.restore(); });
      g.restore();
    }
    g.save(); g.translate(w - 88, TAB); billede(g, 'fold', 164, 180, (q) => { shadow(q, 0, 0, 74, 0.16); clay(q, box(-62, -54, 124, 134, 26), '#e2b483', -54, 80, 6); }); g.translate(0, -28); g.scale(1, this.open ? 1 : -1); line(g, '#fffaf0', 11, (q) => { q.moveTo(-20, -8); q.lineTo(0, 11); q.lineTo(20, -8); }); g.restore();
    if (this.dr > 0.02) {
      g.translate(0, TAB); const c = TABS[this.tab];
      flade(g, 'skuffe' + this.tab, w, DH + 8, (q) => { clay(q, box(-20, 0, w + 40, DH + 80, 30), c.c, 0, DH + 60, 8); fill(q, box(12, 14, w - 24, DH + 60, 24), c.d); const s = q.createLinearGradient(0, 14, 0, 44); s.addColorStop(0, 'rgba(90,60,90,.16)'); s.addColorStop(1, 'rgba(90,60,90,0)'); q.fillStyle = s; q.fill(box(12, 14, w - 24, 60, 24)); }, 0.6);
      g.save(); g.beginPath(); g.rect(12, 6, w - 24, DH + 40); g.clip();
      const l = this.list(this.tab), r = this.roll[this.tab], i0 = Math.max(0, Math.floor((r - 20) / CELL)), i1 = Math.min(l.length, Math.ceil((r + w) / CELL));
      for (let i = i0; i < i1; i++) {
        const ref = l[i], x = 20 + i * CELL + CELL / 2 - r, gone = this.r.taken(ref), press = this.sc && !this.sc.mode && this.sc.i === i ? 1.1 : this.pegT > 0 && this.peg === i ? 1.08 + Math.abs(Math.sin(this.pegT * 6)) * 0.16 : 1; g.save(); g.translate(x, DH - 14); g.scale(press, press);
        fill(g, oval(0, -2, 42, 8), 'rgba(90,60,90,.13)'); if (gone) g.globalAlpha = 0.22;
        if (this.tab === 1) { g.translate(0, -54); g.rotate(((i * 37) % 7 - 3) * 0.03); g.scale(0.84, 0.84); sticker(g, ref.slice(4) as WordId); } else { if (ref.startsWith('tegn:')) this.r.tegning(ref.slice(5)); mini(g, ref, 108, this.r.papers); }
        if (!gone && this.tab === 0 && store.fresh.includes(ref.slice(4) as FigId)) { g.save(); g.translate(40, -96); const p = 1 + Math.sin(t * 5) * 0.12; g.scale(p, p); g.beginPath(); starPath(g, 19); g.fillStyle = '#ffcb3a'; g.fill(); line(g, '#fffaf0', 3.5, (q) => starPath(q, 19)); g.restore(); }
        g.restore();
      }
      g.restore();
    }
    g.restore();
  }
  drawBox(g: G) {
    if (this.jawY < 0.02) return; const { w, h, t } = this.r, f = this.r.finger, fx = f ? f.x - this.r.camX : 0, o = clamp(this.jaw), y = h - 8 + (1 - this.jawY) * 190; g.save(); g.translate(w - 104, y); g.scale(1 + o * 0.06, 1 + o * 0.06);
    billede(g, 'mund', 230, 260, (q) => { shadow(q, 0, 6, 104, 0.25); clay(q, box(-88, -86, 176, 100, 24), '#e2a15f', -86, 14, 8); });
    const gap = 10 + o * 40; g.save(); fill(g, path((p) => { p.moveTo(-76, -78); p.quadraticCurveTo(0, -66 + o * 10, 76, -78); p.lineTo(76, -84 - gap); p.quadraticCurveTo(0, -84 - gap * 1.25, -76, -84 - gap); p.closePath(); }), '#7a3049'); g.restore();
    g.save(); g.beginPath(); g.rect(-76, -84 - gap, 152, gap + 16); g.clip(); fill(g, oval(0, -66, 40, 18), '#ff7f8f'); g.restore();
    g.save(); g.translate(0, -84 - gap); g.rotate(-o * 0.06); billede(g, 'laag', 230, 130, (q) => { clay(q, path((p) => { p.moveTo(-90, 6); p.quadraticCurveTo(-90, -44, -58, -46); p.lineTo(58, -46); p.quadraticCurveTo(90, -44, 90, 6); p.quadraticCurveTo(0, 16, -90, 6); }), '#f0b877', -46, 12, 6); for (let i = -3; i <= 3; i++) fill(q, path((p) => { p.moveTo(i * 22 - 8, 7); p.lineTo(i * 22 + 8, 7); p.lineTo(i * 22, 19); p.closePath(); }), '#fffaf0'); });
    eyes(g, 0, -22, 64, 12, { look: f ? { x: clamp((fx - w + 104) / 200, -1, 1), y: clamp((f.y - h + 180) / 200, -1, 1) } : undefined, blink: blinkAt(t, 3), happy: this.jaw > 1 }, true); g.restore(); cheeks(g, 0, -44, 124, 17); g.restore();
  }
}
