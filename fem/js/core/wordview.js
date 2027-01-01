// A word she can take apart: run a finger under it letter by letter, tap it to see its parts.
import { h } from './ui.js';
import { S } from './store.js';
import * as snd from './sound.js';
const ARC = '<svg class="arc" viewBox="0 0 100 14" preserveAspectRatio="none"><path d="M3 2 Q50 20 97 2"/></svg>';

export function wordView(o, { split = false } = {}) {
  const el = h('div', { class: 'word', lang: 'da', 'aria-label': o.w }), chars = [];
  o.s.forEach((p, i) => {
    const part = h('span', { class: 'part' + (i === o.t ? ' stress' : '') + (i === o.m ? ' join' : '') });
    for (const c of S.set.caps ? p.toLocaleUpperCase('da') : p) { const s = h('span', { class: 'ch' }, c); chars.push(s); part.append(s); }
    part.insertAdjacentHTML('beforeend', ARC); el.append(part);
  });
  const many = o.s.length > 1;
  const view = {
    el, many, chars,
    get split() { return el.classList.contains('split'); },
    set split(v) { el.classList.toggle('split', !!v && many); },
    /** A light that runs along the word once, as a finger would. */
    async sweep(ms = 150) { for (const c of chars) { c.classList.add('on'); setTimeout(() => c.classList.remove('on'), ms * 1.8); await new Promise((ok) => setTimeout(ok, ms)); } },
    /** Lights the letters that the other word did not have, one after another. All the same? Then run through them. */
    async mark(d) {
      if (!d.some(Boolean)) return this.sweep(170);
      for (const [i, c] of chars.entries()) if (d[i]) { c.classList.add('on'); await new Promise((ok) => setTimeout(ok, 130)); }
      setTimeout(() => chars.forEach((c) => c.classList.remove('on')), 1100);
    },
  };
  view.split = split;
  let id = null, moved = 0, x0 = 0, last = null;
  const at = (x) => { let b = null, d = 1e9; for (const c of chars) { const r = c.getBoundingClientRect(), m = Math.abs(x - (r.left + r.right) / 2); if (m < d) { d = m; b = c; } } return b; };
  const light = (c) => { if (c === last) return; last?.classList.remove('on'); last = c; if (c) { c.classList.add('on'); snd.tick(0.45, 1100 + chars.indexOf(c) * 70); } };
  const zone = h('div', { class: 'wordzone' }, el);
  zone.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; moved = 0; x0 = e.clientX; try { zone.setPointerCapture(id); } catch {} light(at(e.clientX)); });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; moved = Math.max(moved, Math.abs(e.clientX - x0)); light(at(e.clientX)); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; light(null); if (e.type === 'pointerup' && moved < 12 && many) { view.split = !view.split; view.onsplit?.(); } };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  view.zone = zone;
  return view;
}
