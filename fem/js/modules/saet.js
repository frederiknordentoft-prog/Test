// Read the sentence, find the one scene that fits all of it.
import { h, button, press, enter, shake, wait, ICON, calm, SPRING } from '../core/ui.js';
import { S } from '../core/store.js';
import { shuffle } from '../core/engine.js';
import { renderScene } from '../core/scene.js';
import { speak, canSpeak } from '../core/voice.js';
import { SENTENCES } from '../../data/sentences.js';
import * as snd from '../core/sound.js';

export default {
  id: 'saet', items: SENTENCES, key: (o) => o.id, label: (o) => o.t, scene: (o) => o.ok, say: (o) => o.t,
  ask(stage, o, { onFly }) {
    return new Promise((done) => {
      let misses = 0, words = 0, helped = false, open = false, over = false; setTimeout(() => { open = true; }, 600);
      const spans = o.t.split(' ').map((w) => h('span', { class: 'sw' }, S.set.caps ? w.toLocaleUpperCase('da') : w)), text = h('p', { class: 'sentence', lang: 'da' }, spans.flatMap((s, i) => (i ? [' ', s] : [s])));
      // A finger along the line follows the words. A tap on one word says that word: one is free, more count as help.
      let id = null, last = null, far = 0, x0 = 0, y0 = 0;
      const at = (x, y) => spans.find((s) => [...s.getClientRects()].some((r) => x > r.left - 6 && x < r.right + 6 && y > r.top - 10 && y < r.bottom + 14));
      const light = (s) => { if (s === last) return; last?.classList.remove('on'); last = s; if (s) { s.classList.add('on'); snd.tick(0.4, 1200 + spans.indexOf(s) * 40); } };
      text.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; far = 0; x0 = e.clientX; y0 = e.clientY; try { text.setPointerCapture(id); } catch {} light(at(e.clientX, e.clientY)); });
      text.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; far = Math.max(far, Math.hypot(e.clientX - x0, e.clientY - y0)); light(at(e.clientX, e.clientY) || last); });
      const end = (e) => { if (e.pointerId !== id) return; id = null; const s = last; light(null); if (e.type === 'pointerup' && far < 12 && s && !over && canSpeak()) { if (++words > (spans.length > 5 ? 1 : 0)) helped = true; speak(s.textContent.replace(/[.,?:]/g, '').toLocaleLowerCase('da')); } };
      text.addEventListener('pointerup', end); text.addEventListener('pointercancel', end);

      const hear = canSpeak() && button('tool', ICON.hear + '<span>Hør</span>', () => { if (over) return; helped = true; hear.classList.add('used'); speak(o.t); }, { sound: false });
      const cards = shuffle([o.ok, ...o.no]).map((sc) => {
        const c = h('button', { class: 'card', type: 'button', 'aria-label': 'billede' }, renderScene(sc));
        return press(c, async () => {
          if (!open || over || c.classList.contains('gone')) return;
          if (sc === o.ok) {
            over = true; snd.thud(0.25, 180); const result = misses > 1 ? 'guess' : misses ? 'miss' : helped ? 'help' : 'clean';
            cards.forEach((x) => x !== c && x.classList.add('away')); c.classList.add('right');
            c.animate(calm ? [{}, {}] : [{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }], { duration: 400, easing: SPRING, fill: 'forwards' });
            const talk = speak(o.t); onFly(c, result); await Promise.all([wait(1300), Promise.race([talk, wait(6000)])]); done(result);
          } else {
            misses++; open = false; grid.classList.add('look'); setTimeout(() => { open = true; grid.classList.remove('look'); }, 1800); snd.thud(0.5, 95); shake(c); c.classList.add('gone');
            if (misses === 1) for (const s of spans) { if (over || !s.isConnected) break; s.classList.add('on'); await wait(420); s.classList.remove('on'); } else speak(o.t);
          }
        }, { sound: false });
      });
      const top = h('div', { class: 'line' }, text, h('div', { class: 'tools' }, hear)), grid = h('div', { class: 'cards' }, cards);
      stage.replaceChildren(top, grid); stage.className = 'stage one';
      const size = () => {
        const r = stage.getBoundingClientRect(), wide = r.width > r.height * 1.05, gap = 14, head = Math.max(150, r.height * (wide ? 0.36 : 0.27));
        const side = wide ? Math.min((r.width - 48 - gap * 3) / 4, r.height - head - 30) : Math.min((r.width - 40 - gap) / 2, (r.height - head - gap - 24) / 2);
        grid.style.setProperty('--side', Math.floor(side) + 'px'); grid.classList.toggle('wide', wide);
        const n = o.t.length; text.style.fontSize = Math.max(26, Math.min(64, (r.width * (n > 48 ? (wide ? 2 : 2.7) : n > 26 ? (wide ? 1.5 : 1.8) : 1.1)) / n * 1.15)) + 'px';
      };
      size(); stage.onresize = size;
      enter(spans, { step: 60, y: 10, scale: 1, duration: 380 }); enter(cards, { delay: 200 });
    });
  },
};
