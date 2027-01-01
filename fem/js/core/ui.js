// Small DOM helpers, the beads, and the feel of pressing things.
import * as snd from './sound.js';
export const COLORS = ['#F2603C', '#F5B84B', '#4FB99F', '#4E8FD0', '#D07FBE'];
/** One for each task in a set (SET in engine.js). */
export const BEADS = ['#F2603C', '#F5B84B', '#A3C259', '#4FB99F', '#4E8FD0', '#8A7AD4', '#D07FBE', '#E4587C'];
/** How full a bead gets. Asking for help pays better than guessing. */
export const FULL = { clean: 1, help: 0.7, miss: 0.5, guess: 0.3 };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
export const img = (code) => `./img/${code}.webp`;

export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false)); return e;
}
export const picture = (code, cls = 'pic') => h('img', { class: cls, src: img(code), alt: '', draggable: 'false' });

export const ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="M14.5 5 7.5 12l7 7"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="m9.5 5 7 7-7 7"/></svg>',
  hear: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/></svg>',
  split: '<svg viewBox="0 0 24 24"><path d="M3.5 9c1.5 5 5.5 5 7 0M13.5 9c1.5 5 5.5 5 7 0"/><path d="M12 15.5v3"/></svg>',
  grown: '<svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/></svg>',
};

/** A control that answers on touch-down and acts on release inside it. */
export function press(el, act, { sound = true, slop = 24 } = {}) {
  let id = null;
  el.addEventListener('pointerdown', (e) => { if (id !== null || el.disabled) return; id = e.pointerId; el.classList.add('down'); if (sound) snd.tick(0.5); try { el.setPointerCapture(id); } catch {} });
  const end = (e, ok) => {
    if (e.pointerId !== id) return; id = null; el.classList.remove('down');
    if (!ok || el.disabled) return;
    const r = el.getBoundingClientRect();
    if (e.clientX > r.left - slop && e.clientX < r.right + slop && e.clientY > r.top - slop && e.clientY < r.bottom + slop) act(e);
  };
  el.addEventListener('pointerup', (e) => end(e, true)); el.addEventListener('pointercancel', (e) => end(e, false));
  el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !el.disabled) { e.preventDefault(); act(e); } });
  return el;
}
export const button = (cls, label, act, opt) => press(h('button', { class: cls, type: 'button', ...(opt?.aria ? { 'aria-label': opt.aria } : {}), html: label }), act, opt);

/** The beads on their thread. fill(i, 0..1) pours colour into bead i. */
export function beads() {
  const el = h('div', { class: 'beads', 'aria-hidden': 'true' }, BEADS.map((c) => h('i', { style: `--c:${c}` }, h('b'), h('u'))));
  const list = [...el.children];
  return {
    el, list,
    fill(i, v, now) { const b = list[i]; if (!b) return; b.style.setProperty('--v', v); b.classList.toggle('now-still', !!now); b.classList.toggle('lit', v > 0.02); },
    at(i) { list.forEach((b, j) => b.classList.toggle('turn', j === i)); },
    pop(i) { if (!calm) list[i]?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)', offset: 0.35 }, { transform: 'scale(.92)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' }); },
  };
}

export const SPRING = 'cubic-bezier(.3,1.5,.5,1)', OUT = 'cubic-bezier(.16,1,.3,1)';
export function enter(els, { y = 26, step = 55, duration = 520, delay = 0, scale = 0.94 } = {}) {
  [...els].forEach((e, i) => e.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: `translateY(${y}px) scale(${scale})` }, { opacity: 1, transform: 'none' }], { duration: calm ? 200 : duration, delay: delay + i * step, easing: OUT, fill: 'backwards' }));
}
export const shake = (el) => el.animate(calm ? [{ opacity: 0.5 }, { opacity: 1 }] : [0, -9, 7, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 340, easing: 'ease-out' });

/** Biggest font size at which the element's text stays on one line in the given box. */
export function fit(el, width, height, max) {
  el.style.fontSize = '100px';
  const w = el.scrollWidth || 1, s = Math.floor(Math.min(max, height, (100 * width) / w));
  el.style.fontSize = s + 'px'; return s;
}
