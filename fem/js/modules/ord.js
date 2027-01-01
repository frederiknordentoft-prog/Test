// Read the word, find its picture.
import { h, picture, button, press, enter, shake, fit, wait, calm, ICON, SPRING } from '../core/ui.js';
import { S } from '../core/store.js';
import { lookalikes, shuffle, differing } from '../core/engine.js';
import { wordView } from '../core/wordview.js';
import { speak, canSpeak } from '../core/voice.js';
import { WORDS } from '../../data/words.js';
import * as snd from '../core/sound.js';

export default {
  id: 'ord', items: WORDS, key: (o) => o.w, label: (o) => o.w, pic: (o) => o.i, say: (o) => o.w,
  ask(stage, o, { onFly }) {
    return new Promise((done) => {
      // The first eight words of each length come divided. After that she meets them whole, and the parts show up if she gets stuck.
      const auto = S.set.split === 'auto', skilled = auto && WORDS.filter((w) => w.s.length === o.s.length && S.rec.ord[w.w]?.ok).length >= 8;
      const view = wordView(o, { split: S.set.split === 'altid' || (auto && !skilled) });
      const wrong = lookalikes(o, WORDS, 3), options = shuffle([o, ...wrong]);
      let misses = 0, helped = false, open = false, over = false;
      setTimeout(() => { open = true; }, 320); // a finger still resting from the last word must not answer this one
      if (skilled) setTimeout(() => { if (!over && view.el.isConnected) view.split = true; }, 5000);

      const cap = (p) => (S.set.caps ? p.toLocaleUpperCase('da') : p);
      const hear = canSpeak() && button('tool', ICON.hear + '<span>Hør</span>', () => { if (over) return; helped = true; hear.classList.add('used'); speak(o.w); view.sweep(90); }, { sound: false });
      const cut = view.many && button('tool', ICON.split + '<span>Del</span>', () => { view.split = !view.split; });
      const tiles = options.map((p) => {
        const t = h('button', { class: 'tile', type: 'button', 'aria-label': 'billede' }, h('div', { class: 'stand' }, picture(p.i)), h('span', { class: 'name' }));
        return press(t, async () => {
          if (!open || over || t.classList.contains('gone')) return;
          if (p === o) {
            over = true; snd.thud(0.25, 180);
            const result = misses > 1 ? 'guess' : misses ? 'miss' : helped ? 'help' : 'clean';
            tiles.forEach((x) => x !== t && x.classList.add('away')); t.classList.add('right'); view.split = false; view.el.classList.add('read');
            const talk = speak(o.w);
            t.querySelector('.pic').animate(calm ? [{}, {}] : [{ transform: 'scale(1)' }, { transform: 'scale(1.16) rotate(-3deg)', offset: 0.5 }, { transform: 'scale(1.08)' }], { duration: 420, easing: SPRING, fill: 'forwards' });
            onFly(t.querySelector('.pic'), result);
            await Promise.all([wait(1150), Promise.race([talk, wait(2200)])]);
            done(result);
          } else {
            misses++; open = false; right.classList.add('look'); setTimeout(() => { open = true; right.classList.remove('look'); }, 1500);
            snd.thud(0.5, 95); shake(t.querySelector('.stand'));
            // Show what that picture is called: the two words side by side teach more than a cross would.
            const d = differing(o.w, p.w);
            t.querySelector('.name').replaceChildren(...[...cap(p.w)].map((c, i) => h(d[i] ? 'b' : 'i', {}, c)));
            t.classList.add('gone'); view.split = true;
            if (misses === 1) view.mark(differing(p.w, o.w)); else { speak(o.w); view.sweep(120); }
          }
        }, { sound: false });
      });
      const left = h('div', { class: 'reading' }, view.zone, h('div', { class: 'tools' }, cut, hear)), right = h('div', { class: 'tiles' }, tiles);
      stage.replaceChildren(left, right); stage.className = 'stage two';
      const size = () => { const r = left.getBoundingClientRect(), was = view.split; view.el.classList.add('still'); view.split = view.many; fit(view.el, r.width * 0.86, r.height * 0.5, 190); view.split = was; view.el.offsetWidth; view.el.classList.remove('still'); };
      size(); stage.onresize = size;
      enter([view.el], { y: 0, scale: 0.9 }); enter(tiles.map((t) => t.querySelector('.stand')), { delay: 120, scale: 0.7 });
    });
  },
};
