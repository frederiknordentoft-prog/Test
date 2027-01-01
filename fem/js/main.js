import { h, button, beads, wait, calm, ICON, COLORS, OUT, SPRING } from './core/ui.js';
import { S, load, save, today } from './core/store.js';
import { pickSet, record, adjust } from './core/engine.js';
import { prime, hush } from './core/voice.js';
import * as snd from './core/sound.js';
import { home, summary, shelf, grownups } from './screens.js';
import { play, warm } from './play.js';
import ord from './modules/ord.js';
import byg from './modules/byg.js';
import saet from './modules/saet.js';

const MODS = { ord, byg, saet }, app = document.getElementById('app'), veil = document.getElementById('veil');
load(); snd.setVolume(S.set.volume);
let token = { alive: true };
const leave = () => { token.alive = false; token.cleanup?.(); hush(); return (token = { alive: true }); };

/** A disc of the next room's colour grows from the middle (or from the finger), and the room is there when it has covered everything. */
let touch = [innerWidth / 2, innerHeight / 2];
async function into(color, change) {
  const [x, y] = touch; veil.style.cssText = `display:block;background:${color};clip-path:circle(0px at ${x}px ${y}px)`;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 10; snd.whoosh(0.5, 0.45);
  await veil.animate(calm ? [{ opacity: 0, clipPath: 'none' }, { opacity: 1, clipPath: 'none' }] : [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], { duration: calm ? 160 : 430, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished;
  const p = change(); await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => { veil.getAnimations().forEach((a) => a.cancel()); veil.style.display = 'none'; };
  return p;
}
const GROUND = { ord: '#FF8F73', byg: '#FFC65C', saet: '#E3A1D3', dark: '#1B0E18', shelf: '#2B1622', cream: '#FFF1E2' };
const front = () => { leave(); app.replaceChildren(home(go)); };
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
  let open = S.open, items = open?.mode === mod.id ? open.keys.map((k) => find.get(k)) : null;
  if (!items || items.some((o) => !o) || items.length !== 5 || !Array.isArray(open.res) || open.res.length > 4) { items = pickSet(mod.id, mod.items, S, mod.key); open = S.open = { mode: mod.id, keys: items.map(mod.key), res: [] }; save(); }
  const res = open.res, thread = beads(), stage = h('div', { class: 'stage' });
  app.replaceChildren(h('section', { class: `screen set ${mod.id}` }, h('header', { class: 'bar' }, button('icon', ICON.back, () => go('home'), { aria: 'Forside' }), thread.el), stage));
  const full = (r) => (r === 'clean' ? 1 : 0.5);
  res.forEach((r, i) => thread.fill(i, full(r), true));
  const size = () => stage.onresize?.(); addEventListener('resize', size); t.cleanup = () => removeEventListener('resize', size);

  for (let i = res.length; i < 5; i++) {
    thread.at(i); let clock = performance.now();
    const pause = () => { if (!document.hidden) clock = performance.now(); }; document.addEventListener('visibilitychange', pause);
    const r = await mod.ask(stage, items[i], { onFly: (el, result) => fly(el, thread, i, full(result)) });
    document.removeEventListener('visibilitychange', pause);
    if (!t.alive) return;
    record(mod.id, mod.key(items[i]), r, S); res.push(r);
    const d = today(); d.n++; if (r === 'clean') d.ok++; d.read += Math.min(90, (performance.now() - clock) / 1000);
    if (r === 'clean' && mod.id !== 'saet' && !S.got.includes(items[i].w)) S.got.push(items[i].w);
    if (i === 2) warm();
    save();
    if (i < 4) { await Promise.all([...stage.children].map((c) => c.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: calm ? 'none' : 'translateY(-18px)' }], { duration: 190, easing: 'ease-in', fill: 'forwards' }).finished)); if (!t.alive) return; }
  }
  t.cleanup?.(); t.cleanup = null; S.sets++; adjust(mod.id, S); S.open = null; save();
  // The five beads meet, the light goes out.
  thread.at(-1); [0, 1, 2, 3, 4].forEach((i) => { snd.bell(snd.note(i), 0.4, 0, i * 0.09); setTimeout(() => thread.pop(i), i * 90); });
  await wait(850); if (!t.alive) return;
  touch = [innerWidth / 2, 50];
  const used = await new Promise((ok) => into(GROUND.dark, () => { ok(play(app, res.map(full), t)); }));
  if (!t.alive) return; touch = [innerWidth / 2, innerHeight / 2];
  await into(GROUND[mod.id], () => app.replaceChildren(summary(mod, items, res, () => go(mod.id), () => go('home'))));
}

/** The picture leaves the page and becomes colour in the bead. */
function fly(el, thread, i, v) {
  const a = el.getBoundingClientRect(), b = thread.list[i].getBoundingClientRect(), c = el.cloneNode(true), s = b.width / a.width;
  Object.assign(c.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', margin: 0, zIndex: 50, pointerEvents: 'none' });
  const land = () => { c.remove(); thread.fill(i, v); thread.pop(i); snd.glass(snd.note(i) * 1, v === 1 ? 0.9 : 0.5); if (v === 1) snd.bell(snd.note(i), 0.45); };
  if (calm) return land();
  document.body.append(c); const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  c.animate([{ transform: 'none', opacity: 1, easing: 'ease-out' }, { transform: `translate(${dx * 0.25}px,${dy * 0.25 - 30}px) scale(.8)`, opacity: 1, offset: 0.4, easing: 'ease-in' }, { transform: `translate(${dx}px,${dy}px) scale(${s * 0.5})`, opacity: 0.5 }], { duration: 620, delay: 260 }).onfinish = land;
}

addEventListener('pointerdown', (e) => { touch = [e.clientX, e.clientY]; snd.unlock(); prime(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); hush(); snd.suspend(); } });
for (const e of ['gesturestart', 'contextmenu', 'dblclick']) addEventListener(e, (v) => v.preventDefault(), { passive: false });
addEventListener('touchmove', (e) => { if (!e.target.closest?.('.scroll')) e.preventDefault(); }, { passive: false });
addEventListener('pagehide', save);
navigator.storage?.persist?.().catch(() => {});
front(); document.fonts?.ready.then(() => document.body.classList.add('ready'));
