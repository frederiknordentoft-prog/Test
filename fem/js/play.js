// The dark room. Five beads are both the reward and the clock.
import { h, press, button, beads, enter, wait, calm, COLORS, OUT, ICON } from './core/ui.js';
import { S, save, today } from './core/store.js';
import * as snd from './core/sound.js';

export const TOYS = [['sand', 'Sand'], ['perler', 'Perler'], ['domino', 'Domino'], ['blaek', 'Blæk']];
const load = (id) => import(`./toys/${id}.js`).then((m) => m.default);
export const warm = () => { if (S.sets < 4) load(TOYS[S.sets][0]).catch(() => {}); };

/** From the fifth round on she chooses. The first four each show a new toy. */
function choose(room) {
  if (S.sets <= TOYS.length) return Promise.resolve(TOYS[S.sets - 1][0]);
  return new Promise((ok) => {
    const doors = TOYS.map(([id, name]) => press(h('button', { class: 'door', type: 'button', style: `background-image:url(./img/toy-${id}.webp)` }, h('span', {}, name)), () => { shelf.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).onfinish = () => shelf.remove(); ok(id); }));
    const shelf = h('div', { class: 'doors' }, doors); room.append(shelf); enter(doors, { y: 60, step: 70 });
  });
}

/** values: how full each bead is, 0..1. Resolves when the time is used. */
export async function play(app, values, token) {
  const thread = beads(), host = h('div', { class: 'host' }), room = h('section', { class: 'screen room' }, host, h('header', { class: 'bar' }, thread.el));
  app.replaceChildren(room); values.forEach((v, i) => thread.fill(i, v, true));
  const id = await choose(room); if (!token.alive) return;
  let toy;
  const make = async () => { const mod = await load(id); return mod.create(host, { saved: S.toys[id] ?? null, colors: COLORS, snd, calm }); };
  try { toy = await make(); toy.start(); } catch (e) { console.error(e); return; }
  const keep = () => { try { const s = toy.save(); if (s !== undefined) { S.toys[id] = s; save(); } } catch (e) { console.error(e); } };
  let left = values.map((v) => v * S.set.play), running = false, last = 0, raf = 0, hidden = document.hidden, stop, beat = -1;
  const over = new Promise((ok) => { stop = ok; });
  const begin = () => { if (!running) { running = true; last = performance.now(); } };
  host.addEventListener('pointerdown', begin, { once: true, capture: true }); const idle = setTimeout(begin, 5000);
  const loop = (t) => {
    raf = requestAnimationFrame(loop); if (!running || hidden) { last = t; return; }
    let dt = Math.min(0.25, Math.max(0, (t - last) / 1000)); last = t; today().play += dt;
    // The last bead on the thread goes out first.
    for (let i = left.length - 1; i >= 0 && dt > 0; i--) { const use = Math.min(left[i], dt); left[i] -= use; dt -= use; thread.fill(i, left[i] / S.set.play, true); }
    const rest = left.reduce((a, b) => a + b, 0), sec = Math.ceil(rest);
    if (rest < 4 && sec !== beat) { beat = sec; thread.el.classList.add('ending'); if (sec) snd.tick(0.5, 700 + sec * 60); }
    if (rest <= 0) stop();
  };
  raf = requestAnimationFrame(loop);
  const vis = () => { hidden = document.hidden; if (hidden) { toy.pause(); keep(); } else { last = performance.now(); toy.resume(); } }, size = () => toy.resize();
  document.addEventListener('visibilitychange', vis); addEventListener('resize', size);
  token.cleanup = () => { cancelAnimationFrame(raf); clearTimeout(idle); document.removeEventListener('visibilitychange', vis); removeEventListener('resize', size); try { toy.destroy(); } catch (e) { console.error(e); } token.cleanup = null; };
  self.__endPlay = stop; // for tests
  await over;
  cancelAnimationFrame(raf); host.style.pointerEvents = 'none';
  await Promise.race([toy.finish(), wait(3500)]).catch(() => {}); keep();
  await host.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm ? 150 : 600, easing: OUT, fill: 'forwards' }).finished.catch(() => {});
  token.cleanup?.();
}
