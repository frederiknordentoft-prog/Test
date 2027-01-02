import { h, button, beads, wait, calm, ICON, BEADS, FULL, SPRING } from './core/ui.js';
import { S, load, save, today } from './core/store.js';
import { pickSet, record, adjust, carry, SET } from './core/engine.js';
import { prime, hush } from './core/voice.js';
import * as snd from './core/sound.js';
import { home, summary, shelf, grownups } from './screens.js';
import { play, warm, TOYS } from './play.js';
import ord from './modules/ord.js';
import byg from './modules/byg.js';
import saet from './modules/saet.js';

const MODS = { ord, byg, saet }, app = document.getElementById('app'), veil = document.getElementById('veil');
load(); snd.setVolume(S.set.volume);
let token = { alive: true };
const leave = () => { token.alive = false; token.cleanup?.(); hush(); return (token = { alive: true }); };

/** A disc of the next room's colour grows from the middle (or from the finger), and the room is there when it has covered everything. */
let touch = [innerWidth / 2, innerHeight / 2];
let turn = 0;
async function into(color, change) {
  const me = ++turn, [x, y] = touch; veil.getAnimations().forEach((a) => a.cancel());
  veil.style.cssText = `display:block;background:${color};clip-path:circle(0px at ${x}px ${y}px)`;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 10; snd.whoosh(0.5, 0.45);
  await veil.animate(calm ? [{ opacity: 0, clipPath: 'none' }, { opacity: 1, clipPath: 'none' }] : [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], { duration: calm ? 160 : 430, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished.catch(() => {});
  if (me !== turn) return; // a later curtain has taken over
  change(); await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  if (me === turn) veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => { veil.getAnimations().forEach((a) => a.cancel()); veil.style.display = 'none'; };
}
const GROUND = { ord: '#FF8F73', byg: '#FFC65C', saet: '#E3A1D3', dark: '#1B0E18', shelf: '#2B1622', cream: '#FFF1E2' };
const front = () => { leave(); app.replaceChildren(home(go)); dispatchEvent(new Event('front')); };
let moving = false;
async function go(where) {
  if (moving) return; moving = true; leave();
  try {
    if (where === 'home') await into(GROUND.shelf, front);
    else if (where === 'hylde') await into(GROUND.shelf, () => app.replaceChildren(shelf(() => go('home'))));
    else if (where === 'voksen') await into(GROUND.cream, () => app.replaceChildren(grownups(() => go('home'), front)));
    else { const t = token; await into(GROUND[where], () => { runSet(MODS[where], t).catch((e) => { console.error(e); front(); }); }); }
  } finally { moving = false; }
}

async function runSet(mod, t) {
  const find = new Map(mod.items.map((o) => [mod.key(o), o]));
  let open = S.open[mod.id], items = open?.keys.map((k) => find.get(k));
  if (!items || items.some((o) => !o) || items.length !== SET) { carry(mod.id, S); items = pickSet(mod.id, mod.items, S, mod.key); open = S.open[mod.id] = { keys: items.map(mod.key), res: [] }; save(); }
  const before = S.got.length;
  const res = open.res, thread = beads(), stage = h('div', { class: 'stage' });
  app.replaceChildren(h('section', { class: `screen set ${mod.id}` }, h('header', { class: 'bar' }, button('icon', ICON.back, () => go('home'), { aria: 'Forside' }), thread.el), stage));
  const full = (r) => FULL[r] ?? 0.5;
  res.forEach((r, i) => thread.fill(i, full(r), true));
  const size = () => stage.onresize?.(); addEventListener('resize', size); t.cleanup = () => removeEventListener('resize', size);

  for (let i = res.length; i < SET; i++) {
    thread.at(i); let clock = performance.now();
    const pause = () => { if (!document.hidden) clock = performance.now(); }; document.addEventListener('visibilitychange', pause);
    const r = await mod.ask(stage, items[i], { onFly: (el, result) => fly(el, thread, i, full(result)), alive: () => t.alive });
    document.removeEventListener('visibilitychange', pause);
    if (!t.alive) return;
    record(mod.id, mod.key(items[i]), r, S); res.push(r);
    const d = today(); d.n++; if (r === 'clean') d.ok++; d.read += Math.min(90, (performance.now() - clock) / 1000);
    if (r === 'clean' && mod.id !== 'saet' && !S.got.includes(items[i].w)) S.got.push(items[i].w);
    if (i === SET - 3) warm();
    save();
    if (i < SET - 1) { await clear(stage); if (!t.alive) return; }
  }
  t.cleanup?.(); t.cleanup = null; S.sets++; adjust(mod.id, S); S.open[mod.id] = null; S.owed = res.map(full); save();
  // The beads meet, the light goes out.
  thread.at(-1); BEADS.forEach((_, i) => { snd.bell(snd.note(i), 0.4, 0, i * 0.09); setTimeout(() => thread.pop(i), i * 90); });
  await wait(620); if (!t.alive) return;
  clear(stage);
  if (!calm) await thread.el.animate([{ transform: 'translate(-50%, -50%)' }, { transform: `translate(-50%, calc(-50% + ${innerHeight / 2 - 42}px)) scale(${Math.min(2.2, (innerWidth - 60) / thread.el.offsetWidth)})` }], { duration: 640, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished.catch(() => {});
  if (!t.alive) return; touch = [innerWidth / 2, innerHeight / 2];
  moving = true; await new Promise((ok) => into(GROUND.dark, () => ok(play(app, res.map(full), t))).finally(() => { moving = false; }));
  S.owed = null; save();
  if (!t.alive) return; touch = [innerWidth / 2, innerHeight / 2];
  await into(GROUND[mod.id], () => app.replaceChildren(summary(mod, items, res, () => go(mod.id), () => go('home'), { added: S.got.length - before, open: () => go('hylde') })));
}

/** The task leaves, the room stays. */
function clear(stage) {
  stage.querySelectorAll('.tile').forEach((x) => x.classList.remove('right', 'gone'));
  return Promise.all([...stage.querySelectorAll('.word, .tools, .stand, .name, .slots, .bank, .sentence, .card')].map((c) => c.animate([{ opacity: 0, transform: calm ? 'none' : 'translateY(-18px)' }], { duration: 190, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {})));
}

/** A drop of the bead's own colour rises from the picture and lands in the bead. */
function fly(el, thread, i, v) {
  const land = () => { thread.fill(i, v); thread.pop(i); snd.glass(snd.note(i), v === 1 ? 0.9 : 0.5); if (v === 1) snd.bell(snd.note(i), 0.45); };
  if (calm) return land();
  const a = el.getBoundingClientRect(), b = thread.list[i].getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height * 0.12;
  const c = h('div', { class: 'drop', style: `--c:${BEADS[i]};left:${x - 17}px;top:${y - 17}px` }), dx = b.left + b.width / 2 - x, dy = b.top + b.height / 2 - y; document.body.append(c);
  c.animate([{ transform: 'scale(.2)', opacity: 0, easing: SPRING }, { transform: 'scale(1.9)', opacity: 1, offset: 0.35, easing: 'ease-in' }, { transform: `translate(${dx}px,${dy}px) scale(1)`, opacity: 1 }], { duration: 700, delay: 160, fill: 'backwards' }).onfinish = () => { c.remove(); land(); };
}

addEventListener('pointerdown', (e) => { touch = [e.clientX, e.clientY]; }, true);
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => { snd.unlock(); prime(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); hush(); snd.suspend(); } else snd.wake(); });
for (const e of ['gesturestart', 'contextmenu', 'dblclick']) addEventListener(e, (v) => v.preventDefault(), { passive: false });
addEventListener('touchmove', (e) => { if (!e.target.closest?.('.scroll')) e.preventDefault(); }, { passive: false });
addEventListener('pagehide', save);
navigator.storage?.persist?.().catch(() => {});
// ?leg=kemi opens one toy straight away, for showing it.
const show = new URLSearchParams(location.search).get('leg'); if (TOYS.includes(show)) { S.owed ||= Array(SET).fill(1); S.toy = show; history.replaceState(null, '', './'); }
if (S.owed) { const t = token; play(app, S.owed, t).catch(console.error).then(() => { S.owed = null; save(); if (t.alive) front(); }); } else front();
