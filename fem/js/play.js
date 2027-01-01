// The dark room. Five beads are both the reward and the clock.
import { h, press, button, beads, enter, wait, calm, COLORS, OUT, ICON } from './core/ui.js';
import { S, save, today } from './core/store.js';
import * as snd from './core/sound.js';

export const TOYS = [['sand', 'Sand og vand'], ['perler', 'Perler'], ['domino', 'Domino'], ['blaek', 'Blæk']];
const load = (id) => import(`./toys/${id}.js`).then((m) => m.default);
export const warm = () => { if (S.sets < 4) load(TOYS[S.sets][0]).catch(() => {}); };

/** From the fifth round on she chooses. The first four each show a new toy. */
function choose(room) {
  if (S.sets <= TOYS.length) return Promise.resolve({ id: TOYS[Math.max(0, S.sets - 1)][0] });
  return new Promise((ok) => {
    let taken = false;
    const doors = TOYS.map(([id, name]) => {
      const d = press(h('button', { class: 'door', type: 'button', style: `background-image:url(./img/toy-${id}.webp)` }, h('span', {}, name)), async () => {
        if (taken) return; taken = true; snd.whoosh(0.4, 0.4);
        // The chosen door opens over the others, and stays until the toy itself is there.
        const r = d.getBoundingClientRect(), full = h('div', { class: 'opened', style: d.getAttribute('style') }); shelf.append(full);
        await full.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ clipPath: `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px)` }, { clipPath: 'inset(0px 0px 0px 0px)' }], { duration: 460, easing: OUT }).finished.catch(() => {});
        ok({ id, reveal: () => { shelf.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' }).onfinish = () => shelf.remove(); } });
      });
      d.addEventListener('pointerdown', () => load(id).catch(() => {})); return d;
    });
    const shelf = h('div', { class: 'doors' }, doors); room.append(shelf); enter(doors, { y: 60, step: 70 });
  });
}

/** values: how full each bead is, 0..1. Resolves when the time is used. */
export async function play(app, values, token) {
  const thread = beads(), host = h('div', { class: 'host' }), room = h('section', { class: 'screen room' }, host);
  let stop, leave, quick = false; const over = new Promise((ok) => { stop = ok; });
  room.append(h('header', { class: 'bar' }, thread.el, button('skip', '<span>Videre</span>' + ICON.next, () => { quick = true; stop(); leave?.(); }, { aria: 'Videre' })));
  snd.wake();
  app.replaceChildren(room); values.forEach((v, i) => thread.fill(i, v, true));
  const picked = await Promise.race([choose(room), over]); if (!token.alive || !picked) return;
  const { id, reveal } = picked;
  let toy;
  const make = async () => { const mod = await load(id); return mod.create(host, { saved: S.toys[id] ?? null, colors: COLORS, snd, calm }); };
  try { toy = await make(); if (!token.alive) { toy.destroy(); return; } toy.start(); } catch (e) { console.error(e); try { toy?.destroy(); } catch {} return; }
  if (reveal) requestAnimationFrame(() => requestAnimationFrame(reveal));
  let left = values.map((v) => v * S.set.play);
  // What is left of the time is hers, also if the iPad closes the app in the meantime.
  const keep = () => { try { const s = toy.save(); if (s !== undefined) S.toys[id] = s; } catch (e) { console.error(e); } S.owed = left.some((x) => x > 1) ? left.map((x) => x / S.set.play) : null; save(); };
  let running = false, last = 0, raf = 0, hidden = document.hidden, beat = -1;
  const begin = () => { if (!running) { running = true; last = performance.now(); } };
  host.addEventListener('pointerdown', begin, { once: true, capture: true }); const idle = setTimeout(begin, 5000);
  const loop = (t) => {
    raf = requestAnimationFrame(loop); if (!running || hidden) { last = t; return; }
    let dt = Math.min(0.25, Math.max(0, (t - last) / 1000)); last = t; today().play += dt;
    // The last bead on the thread goes out first.
    for (let i = left.length - 1; i >= 0 && dt > 0; i--) { const use = Math.min(left[i], dt); left[i] -= use; dt -= use; thread.fill(i, left[i] / S.set.play, true); }
    const rest = left.reduce((a, b) => a + b, 0), sec = Math.ceil(rest);
    if (rest < 4 && sec !== beat) { beat = sec; thread.el.classList.add('ending'); if (sec) snd.glass(snd.note(sec - 1), 0.4); }
    if (rest <= 0) stop();
  };
  raf = requestAnimationFrame(loop);
  const vis = () => { hidden = document.hidden; if (hidden) { toy.pause(); keep(); } else { last = performance.now(); toy.resume(); } }, size = () => toy.resize();
  document.addEventListener('visibilitychange', vis); addEventListener('resize', size);
  token.cleanup = () => { cancelAnimationFrame(raf); clearTimeout(idle); document.removeEventListener('visibilitychange', vis); removeEventListener('resize', size); try { toy.destroy(); } catch (e) { console.error(e); } token.cleanup = null; };
  self.__endPlay = stop; // for tests
  await over; left.fill(0);
  cancelAnimationFrame(raf); host.style.pointerEvents = 'none';
  if (!quick) await Promise.race([(async () => toy.finish())(), new Promise((ok) => { leave = ok; }), wait(3500)]).catch((e) => console.error(e));
  keep();
  await host.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm || quick ? 130 : 600, easing: OUT, fill: 'forwards' }).finished.catch(() => {});
  token.cleanup?.();
}
