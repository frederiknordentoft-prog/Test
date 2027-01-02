// Front page, her shelf of words, and the page for grown-ups.
import { h, picture, press, button, beads, enter, ICON, calm, SPRING, OUT, BEADS, FULL } from './core/ui.js';
import { S, save, reset, today, pack, unpack } from './core/store.js';
import { TOP, SET } from './core/engine.js';
import { danish, speak, canSpeak } from './core/voice.js';
import { renderScene } from './core/scene.js';
import { WORDS } from '../data/words.js';
import * as snd from './core/sound.js';

const BY = new Map(WORDS.map((w) => [w.w, w]));
const THEMES = { dyr: 'Dyr', natur: 'Natur', mad: 'Mad', hjem: 'Hjemme', ting: 'Ting', tøj: 'Tøj', by: 'Ude', leg: 'Leg', musik: 'Musik', krop: 'Krop', folk: 'Folk', følelser: 'Følelser' };
const owner = (n) => n + (/[sxz]$/i.test(n) ? "'" : 's');
const mine = () => S.got.map((w) => BY.get(w)).filter(Boolean);

export function home(go) {
  const got = mine(), thread = beads(), open = S.open;
  BEADS.forEach((_, i) => thread.fill(i, 1, true));
  const art = {
    ord: h('div', { class: 'art a-ord' }, picture('forside')),
    byg: h('div', { class: 'art a-byg' }, h('i', {}, 'b'), h('i', {}, 'y'), h('i', {}, 'g')),
    saet: h('div', { class: 'art a-saet' }, renderScene({ bg: 'nat', p: [['1f319', 74, 22, 24], ['1f3e0', 47, 56, 62], ['1f989', 50, 18.5, 27]] })),
  };
  const door = (id, name) => press(h('button', { class: `panel p-${id}`, type: 'button' }, art[id], h('span', { class: 'title' }, name), open[id]?.res.length > 0 && h('span', { class: 'left' }, `${SET - open[id].res.length} tilbage`)), () => go(id));
  const panels = [door('ord', 'Ord'), door('byg', 'Byg'), door('saet', 'Sætninger')];
  const shelf = press(h('button', { class: 'shelf', type: 'button', 'aria-label': 'Mine ord' },
    h('span', { class: 'count' }, h('b', {}, String(got.length)), h('span', {}, S.set.name ? `ord på ${owner(S.set.name)} hylde` : 'ord på hylden')),
    h('span', { class: 'row' }, got.length ? got.slice(-14).reverse().map((o) => picture(o.i)) : WORDS.filter((w) => w.l === 2).slice(0, 7).map((o) => picture(o.i, 'pic ghost')))), () => go('hylde'));
  const gear = button('icon gear', ICON.grown, () => {}, { aria: 'For voksne: hold inde' });
  let t; gear.addEventListener('pointerdown', () => { gear.classList.add('hold'); t = setTimeout(() => gear.isConnected && go('voksen'), 1300); });
  for (const e of ['pointerup', 'pointercancel']) gear.addEventListener(e, () => { clearTimeout(t); gear.classList.remove('hold'); });
  gear.addEventListener('keydown', (e) => { if (e.key === 'Enter') go('voksen'); });
  const el = h('section', { class: 'screen home' }, h('header', { class: 'bar' }, h('h1', { class: 'logo' }, 'læs og leg'), thread.el, gear), h('div', { class: 'panels' }, panels), shelf);
  requestAnimationFrame(() => { enter(panels.map((p) => p.querySelector('.art')), { step: 90, y: 50, duration: 700 }); enter(shelf.querySelectorAll('img'), { step: 25, delay: 300, y: 20 }); });
  return el;
}

/** What she read in this set. */
export function summary(mod, items, res, next, out, { added = 0, open } = {}) {
  const cards = items.map((o, i) => {
    const p = mod.scene ? h('div', { class: 'mini' }, renderScene(mod.scene(o))) : picture(mod.pic(o));
    return press(h('button', { class: `done${mod.scene ? ' wide' : ''}`, type: 'button', style: `--c:${BEADS[i]};--v:${FULL[res[i]] ?? 0.5}` }, h('em', { class: 'pearl' }), p, h('span', {}, S.set.caps ? mod.label(o).toLocaleUpperCase('da') : mod.label(o))), () => { speak(mod.say(o)); p.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 400, easing: SPRING }); }, { sound: false });
  });
  const n = h('b', {}, String(S.got.length - added)), tally = press(h('button', { class: 'tally', type: 'button' }, n, h('span', {}, 'ord på hylden')), () => open());
  for (let i = 1; i <= added; i++) setTimeout(() => { if (!n.isConnected) return; n.textContent = S.got.length - added + i; snd.glass(snd.note(i), 0.5); if (!calm) n.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 260, easing: OUT }); }, 900 + i * 170);
  const el = h('section', { class: `screen set ${mod.id} summary` }, h('header', { class: 'bar' }, button('icon', ICON.back, out, { aria: 'Forside' })),
    h('h2', {}, mod.scene ? 'Dem læste du' : mod.id === 'byg' ? 'Dem byggede du' : 'Dem læste du'), h('div', { class: 'dones' }, cards), added > 0 && tally, button('go', mod.scene ? 'Otte nye sætninger' : 'Otte nye ord', next));
  requestAnimationFrame(() => enter(cards, { step: 80 })); return el;
}

export function shelf(out) {
  const got = mine(), el = h('section', { class: 'screen shelves' }, h('header', { class: 'bar' }, button('icon', ICON.back, out, { aria: 'Forside' }), h('h2', {}, 'Mine ord'), h('span', { class: 'num' }, `${got.length} af ${WORDS.length}`)));
  const body = h('div', { class: 'scroll' }); el.append(body);
  if (!got.length) body.append(h('p', { class: 'empty' }, 'Her står de ord, du har klaret selv.'), h('div', { class: 'things' }, WORDS.filter((w) => w.k === 'dyr' && w.l > 3).slice(0, 14).map((o) => h('div', { class: 'thing' }, picture(o.i, 'pic ghost'), h('span', {}, '?')))));
  for (const [k, name] of Object.entries(THEMES)) {
    const all = WORDS.filter((w) => w.k === k), have = got.filter((w) => w.k === k); if (!have.length) continue;
    body.append(h('div', { class: 'theme' }, h('h3', {}, name, h('small', {}, `${have.length} af ${all.length}`)), h('div', { class: 'things' }, have.map((o) => {
      const e = h('button', { class: 'thing', type: 'button' }, picture(o.i), h('span', {}, S.set.caps ? o.w.toLocaleUpperCase('da') : o.w));
      e.addEventListener('click', () => { snd.tick(0.5); speak(o.w); e.firstChild.animate(calm ? [{}, {}] : [{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.08)' }, { transform: 'none' }], { duration: 460, easing: SPRING }); }); return e;
    }))));
  }
  return el;
}

export function grownups(out, again) {
  const pick = (label, val, opts, set, note) => {
    const row = h('div', { class: 'seg', role: 'group', 'aria-label': label }, opts.map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(v === val) }, n)));
    [...row.children].forEach((b, i) => b.addEventListener('click', () => { set(opts[i][0]); save(); [...row.children].forEach((c) => c.setAttribute('aria-pressed', String(c === b))); }));
    return h('div', { class: 'opt' }, h('div', {}, h('b', {}, label), note && h('small', {}, note)), row);
  };
  const step = (mode, name, what) => {
    const n = h('output', {}, `${S.level[mode]} af ${TOP[mode]}`), set = (d) => () => { S.level[mode] = Math.max(1, Math.min(TOP[mode], S.level[mode] + d)); S.placing[mode] = false; S.hist[mode] = []; n.textContent = `${S.level[mode]} af ${TOP[mode]}`; w.textContent = what[S.level[mode] - 1]; save(); }, w = h('small', {}, what[S.level[mode] - 1]);
    return h('div', { class: 'opt' }, h('div', {}, h('b', {}, name), w), h('div', { class: 'stepper' }, h('button', { type: 'button', 'aria-label': 'Lettere', onclick: set(-1) }, '−'), n, h('button', { type: 'button', 'aria-label': 'Sværere', onclick: set(1) }, '+')));
  };
  const LV = ['Lydrette ord: is, sol, bil', 'Korte ord: fisk, hest, løg', 'Klynger: træ, skib, flag', 'To stavelser: måne, banan', 'Drilske: hund, hjul, brød', 'Sammensatte: fodbold, regnbue', 'Tre stavelser: elefant', 'Lange: helikopter, sommerfugl'];
  const LS = ['En rød bil', 'Kort sætning med handling', 'På, under, bag, foran', 'To ting skal passe', 'Gåder', 'Længere, med ikke og men'];
  const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; days.push(['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'][d.getDay()], S.days[k] || { n: 0, ok: 0, read: 0, play: 0 }); }
  const list = []; for (let i = 0; i < 14; i += 2) list.push([days[i], days[i + 1]]);
  const max = Math.max(10, ...list.map(([, d]) => d.n)), sum = (k) => list.reduce((a, [, d]) => a + (d[k] || 0), 0), min = (s) => Math.round(s / 60);
  const hard = Object.entries(S.rec.ord).concat(Object.entries(S.rec.byg)).filter(([w, r]) => r.miss && BY.has(w) && r.box < 3).sort((a, b) => b[1].miss - a[1].miss).map(([w]) => w).filter((w, i, a) => a.indexOf(w) === i).slice(0, 14);
  const voices = danish(), sel = h('select', { id: 'voice', 'aria-label': 'Stemme' }, voices.map((v) => h('option', { value: v.voiceURI, selected: v.voiceURI === S.set.voice }, v.name)));
  sel.addEventListener('change', () => { S.set.voice = sel.value; save(); speak('En ræv sover under træet.'); });
  const name = h('input', { id: 'name', type: 'text', maxlength: '20', value: S.set.name, autocomplete: 'off', placeholder: 'Navn' }); name.addEventListener('input', () => { S.set.name = name.value.trim(); save(); });
  const wipe = h('button', { class: 'plain', type: 'button' }, 'Nulstil alt'); let sure = false;
  wipe.addEventListener('click', () => { if (!sure) { sure = true; wipe.textContent = 'Tryk igen for at slette alle fremskridt'; setTimeout(() => { sure = false; wipe.textContent = 'Nulstil alt'; }, 4000); } else { reset(); again(); } });
  // Taking the icon off the home screen also takes her progress with it, so it can be carried over as text.
  const out1 = h('button', { class: 'plain', type: 'button' }, 'Kopiér fremskridt'), in1 = h('button', { class: 'plain', type: 'button' }, 'Sæt ind'), box = h('textarea', { 'aria-label': 'Fremskridt som tekst', rows: '3', hidden: true });
  const tell = (b, t) => { const was = b.dataset.t ||= b.textContent; b.textContent = t; setTimeout(() => { b.textContent = was; }, 3000); };
  const take = (t) => { if (unpack(t)) { snd.setVolume(S.set.volume); again(); } else { box.hidden = false; box.value = ''; box.placeholder = 'Sæt teksten ind her'; tell(in1, 'Ikke fundet'); } };
  out1.addEventListener('click', () => navigator.clipboard.writeText(pack()).then(() => tell(out1, 'Kopieret'), () => { box.hidden = false; box.value = pack(); box.select(); tell(out1, 'Kopiér selv teksten'); }));
  in1.addEventListener('click', () => { if (!box.hidden && box.value.trim()) take(box.value); else navigator.clipboard.readText().then(take, () => take('')); });
  return h('section', { class: 'screen grown' }, h('header', { class: 'bar' }, button('icon', ICON.back, out, { aria: 'Forside' }), h('h2', {}, 'For voksne')), h('div', { class: 'scroll' }, h('div', { class: 'cols' },
    h('div', {},
      h('h3', {}, 'De sidste syv dage'),
      h('div', { class: 'week' }, list.map(([n, d]) => h('div', {}, h('em', {}, d.n || ''), h('i', { style: `height:${Math.round((d.n / max) * 100)}%` }, h('u', { style: `height:${d.n ? Math.round((d.ok / d.n) * 100) : 0}%` })), h('span', {}, n)))),
      h('p', {}, `${sum('n')} opgaver, ${sum('n') ? Math.round((100 * sum('ok')) / sum('n')) : 0} % klaret alene i første forsøg (mørkt felt). ${min(sum('read'))} min. læsning, ${min(sum('play'))} min. leg.`),
      h('h3', {}, 'Ord, der driller'), h('p', { class: 'hard' }, hard.length ? hard.join(', ') : 'Ingen endnu. De kommer her, når hun har valgt forkert, og spillet giver hende dem igen af sig selv.'),
      h('h3', {}, 'Sværhed'), h('p', {}, 'Flytter sig selv. Ret kun, hvis den rammer forkert.'), step('ord', 'Ord', LV), step('byg', 'Byg', LV), step('saet', 'Sætninger', LS)),
    h('div', {},
      h('h3', {}, 'Indstillinger'),
      pick('Legetid', S.set.play, [[6, 'Kort'], [10, 'Mellem'], [16, 'Lang']], (v) => { S.set.play = v; }, 'Højst 30, 50 eller 80 sekunder efter otte opgaver'),
      pick('Del lange ord', S.set.split, [['auto', 'Efter behov'], ['altid', 'Altid'], ['aldrig', 'Aldrig']], (v) => { S.set.split = v; }, 'Efter behov: først delt, siden hele og kun delt, hvis hun går i stå. Den tykke bue har trykket'),
      pick('Bogstaver', S.set.caps, [[false, 'små'], [true, 'STORE']], (v) => { S.set.caps = v; }),
      pick('Lyd', S.set.volume, [[0, 'Fra'], [0.4, 'Lav'], [0.9, 'Fuld']], (v) => { S.set.volume = v; snd.setVolume(v); }),
      voices.length ? [h('div', { class: 'opt' }, h('div', {}, h('b', {}, 'Stemme')), h('div', { class: 'voice' }, sel, h('button', { class: 'plain', type: 'button', onclick: () => speak('En ræv sover under træet.') }, 'Prøv'))), pick('Tempo', S.set.rate, [[0.7, 'Langsom'], [0.85, 'Rolig'], [1, 'Normal']], (v) => { S.set.rate = v; speak('En ræv sover under træet.'); }),
        h('p', {}, 'En bedre dansk stemme kan hentes gratis på iPad: Indstillinger, Tilgængelighed, Oplæst indhold, Stemmer, Dansk.')] : h('p', { class: 'warn' }, 'Enheden har ingen dansk stemme. Spillet virker uden, men ordene bliver ikke læst op.'),
      h('div', { class: 'opt' }, h('div', {}, h('b', {}, 'Navn'), h('small', {}, 'Vises på forsiden. Bliver på denne iPad.')), name),
      h('h3', {}, 'Flyt fremskridt'), h('p', {}, 'Til en anden iPad, eller hvis ikonet på hjemmeskærmen skal lægges på igen. Slettes ikonet, slettes ordene også. Kopiér derfor først, og gem teksten i fx Noter. Åbn så det nye, og tryk Sæt ind.'), h('div', { class: 'voice wide' }, out1, in1), box,
      h('h3', {}, 'Om'), h('p', {}, 'Alt gemmes kun på denne iPad. Ingen konto, ingen reklamer, ingen data ud af huset. Billeder: Fluent Emoji, Microsoft (MIT). Skrift: Lexend (OFL).'), wipe))));
}
