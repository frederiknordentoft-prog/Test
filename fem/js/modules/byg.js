// See the picture, hear the word, put it together from its letters or parts.
import { h, picture, button, enter, shake, wait, calm, ICON, SPRING } from '../core/ui.js';
import { S } from '../core/store.js';
import { tilesFor } from '../core/engine.js';
import { speak, canSpeak } from '../core/voice.js';
import { WORDS } from '../../data/words.js';
import * as snd from '../core/sound.js';

export default {
  id: 'byg', items: WORDS, key: (o) => o.w, label: (o) => o.w, pic: (o) => o.i, say: (o) => o.w,
  ask(stage, o, { onFly, alive = () => true }) {
    return new Promise((done) => {
      const { parts, tiles, whole } = tilesFor(o, WORDS), cap = (p) => (S.set.caps ? p.toLocaleUpperCase('da') : p);
      const n = whole ? Math.max(...tiles.map((p) => p.length)) * 0.42 + 0.6 : 1; // all alike: the width must not give the answer away
      let misses = 0, over = false, open = false; setTimeout(() => { open = true; }, 420); const filled = parts.map(() => null);
      const pic = picture(o.i), say = () => speak(o.w);
      const slots = parts.map(() => h('div', { class: 'slot', style: `--n:${n}` }));
      const row = h('div', { class: 'slots' }, slots), bank = h('div', { class: 'bank' });
      const pieces = tiles.map((p) => { const e = h('button', { class: 'piece', type: 'button', style: `--n:${n}` }, h('span', {}, cap(p))); e.p = p; drag(e); return e; });
      const homes = pieces.map((e) => h('div', { class: 'nest', style: e.getAttribute('style') }, e)); bank.append(...homes);

      function place(e, i) {
        if (over) return false;
        if (parts[i] !== e.p || filled[i]) {
          if (!filled[i]) { misses++; snd.thud(0.45, 95); slots[i].classList.add('no'); setTimeout(() => slots[i].classList.remove('no'), 380); if (misses === 3) { speak(o.w, S.set.rate * 0.8); hint(); } }
          return false;
        }
        filled[i] = e; const from = e.getBoundingClientRect(); slots[i].append(e); e.classList.add('set'); e.style.transform = '';
        const to = e.getBoundingClientRect();
        e.animate([{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(1.06)` }, { transform: 'none' }], { duration: calm ? 1 : 260, easing: SPRING });
        snd.wood(520 + 60 * filled.filter(Boolean).length, 0.7); snd.glass(snd.note(filled.filter(Boolean).length - 4), 0.35);
        if (filled.every(Boolean)) finish(); return true;
      }
      const next = () => filled.findIndex((x) => !x);
      function hint() { const i = next(), e = pieces.find((x) => x.p === parts[i] && !x.classList.contains('set')); e?.classList.add('hint'); setTimeout(() => e?.classList.remove('hint'), 1600); }
      async function finish() {
        over = true; const result = misses === 0 ? 'clean' : misses === 1 ? 'help' : misses < 4 ? 'miss' : 'guess';
        await wait(240); if (!alive()) return; pieces.forEach((e) => e.parentNode.classList.contains('slot') && (e.parentNode.style.width = e.firstChild.getBoundingClientRect().width + 'px')); row.classList.add('fused'); bank.classList.add('away'); snd.thud(0.3, 170);
        const talk = say(); onFly(pic, result); await Promise.all([wait(1150), Promise.race([talk, wait(2200)])]); done(result);
      }
      function drag(e) {
        let id = null, x0, y0, far;
        e.addEventListener('pointerdown', (v) => { if (!open || id !== null || over || e.classList.contains('set')) return; id = v.pointerId; x0 = v.clientX; y0 = v.clientY; far = 0; e.setPointerCapture(id); e.classList.add('held'); snd.tick(0.6, 1500); });
        e.addEventListener('pointermove', (v) => { if (v.pointerId !== id) return; const dx = v.clientX - x0, dy = v.clientY - y0; far = Math.max(far, Math.hypot(dx, dy)); e.style.transform = `translate(${dx}px,${dy}px) scale(1.1) rotate(${Math.max(-8, Math.min(8, dx * 0.03))}deg)`; });
        const up = (v) => {
          if (v.pointerId !== id) return; id = null; e.classList.remove('held');
          let i = -1;
          if (v.type === 'pointerup') {
            if (far < 12) i = next();
            else { const c = e.getBoundingClientRect(), cx = (c.left + c.right) / 2, cy = (c.top + c.bottom) / 2; let best = Math.max(90, c.height * 1.1); slots.forEach((s, j) => { if (filled[j]) return; const r = s.getBoundingClientRect(), d = Math.hypot(cx - (r.left + r.right) / 2, cy - (r.top + r.bottom) / 2); if (d < best) { best = d; i = j; } }); }
          }
          if (i >= 0 && place(e, i)) return;
          const from = e.style.transform; e.style.transform = '';
          if (from) e.animate([{ transform: from }, { transform: 'none' }], { duration: 420, easing: SPRING }); if (i >= 0) shake(e.firstChild);
        };
        e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
        e.addEventListener('keydown', (v) => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); place(e, next()); } });
      }
      const hear = canSpeak() && button('tool', ICON.hear + '<span>Hør</span>', () => !over && speak(o.w, S.set.rate * 0.85), { sound: false });
      const left = h('div', { class: 'reading' }, h('div', { class: 'stand big' }, pic), h('div', { class: 'tools' }, hear)), right = h('div', { class: 'build' }, row, bank);
      stage.replaceChildren(left, right); stage.className = 'stage two';
      const size = () => {
        const r = right.getBoundingClientRect(), w = r.width * 0.9, rows = (k, u) => Math.ceil(k / Math.max(1, Math.floor((w + 0.18 * u) / ((n + 0.18) * u))));
        const best = (most) => { let u = 150; while (u > 30 && (rows(parts.length, u) > most || (rows(parts.length, u) + rows(tiles.length, u)) * 1.3 * u + 0.8 * u > r.height * 0.86)) u -= 2; return u; };
        const one = best(1), two = best(2), u = whole && two > one * 1.3 ? two : one; // two rows only when that makes the tiles clearly bigger
        right.style.setProperty('--u', u + 'px');
      };
      size(); stage.onresize = size;
      enter([pic], { scale: 0.7 }); enter(slots, { delay: 100, y: 0 }); enter(homes, { delay: 220 }); setTimeout(() => !over && alive() && say(), 420);
    });
  },
};
