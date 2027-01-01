import type { Scene } from './engine/scene';
import { TAU } from './engine/util';
import { button } from './art/places';
import { sprite, line } from './art/kit';
import { hush, loadMusic, music } from './engine/audio';
import { GAMES, TOP, drawings, films, levelOf, raps, resetProgress, save, setSong, store, type GameId, type LegId } from './store';
import { LEGE } from './lege';
import { resetTime } from './app';
import { DATO, VERSION, skift, standTekst, tjek, udgave } from './version';

export let defaultSong: () => Promise<void> = async () => {};
export const setDefaultSong = (f: () => Promise<void>) => (defaultSong = f);
let onClose: () => void = () => {};
export const setOnClose = (f: () => void) => (onClose = f);

/** Lille tandhjul i hjørnet. Skal holdes nede i to sekunder, så børn ikke kommer ind ved et tilfælde. */
export function gear(s: Scene) {
  let held = 0;
  const n = s.add((g) => {
    g.globalAlpha *= 0.5 + held * 0.25;
    sprite(g, 'gear', 100, 100, (q) => { q.scale(0.8, 0.8); button(q, 'gear', '#8d86a8'); q.fillStyle = '#fffaf0'; for (let i = 0; i < 8; i++) { q.rotate(TAU / 8); q.fillRect(-5.5, -29, 11, 14); } q.beginPath(); q.arc(0, 0, 20, 0, TAU); q.fill(); q.fillStyle = '#8d86a8'; q.beginPath(); q.arc(0, 0, 8.5, 0, TAU); q.fill(); });
    if (held > 0) line(g, '#fffaf0', 7, (q) => q.arc(0, 0, 44, -Math.PI / 2, -Math.PI / 2 + (held / 2) * TAU));
  }, { x: s.w - 44, y: 44, z: 950, scale: 0.72, hitW: 90, hitH: 90, tag: 'gear' });
  n.onTap = () => {};
  n.update = (dt) => { held = s.held(n) ? held + dt : 0; if (held > 2) { held = 0; openPanel(); } };
}

const STED: Record<GameId, string> = { rim: 'Isslottet', lyd: 'Bogstavdragen', skriv: 'Tryllestaven', tal: 'Hoppestien', killing: 'Killingerne', perler: 'Smykkeskrinet', vej: 'Enhjørningens skov', helt: 'Superheltene', venner: 'Venneskoven', pusle: 'Puslebordet' };
const TAL = (l: LegId) => (store.tries[l] ? `${store.tries[l]} opgaver, ${Math.round((100 * (store.clean[l] ?? 0)) / store.tries[l]!)} % uden hjælp` : 'ikke prøvet');
const $ = <T extends HTMLElement>(q: string) => dlg.querySelector<T>(q)!;
let dlg: HTMLDialogElement;
const HAIR = ['#d9a35c', '#f0c76e', '#8a5a3b', '#4a332c', '#c8643c'], SKIN = ['#ffd9bd', '#f3c39c', '#d89e72', '#a56f4a', '#7a4e34'], DRESS = ['#ff6b8e', '#9b6bdf', '#3f9cf0', '#4fbf63', '#ff9a3d'];

export function openPanel() {
  if (dlg?.open) return;
  hush();
  dlg = document.createElement('dialog');
  const sw = (k: 'hair' | 'skin' | 'dress', cs: string[]) => cs.map((c) => `<button class="sw" data-k="${k}" data-c="${c}" style="background:${c}" aria-pressed="${store[k] === c}" aria-label="${c}"></button>`).join('');
  dlg.innerHTML = `
  <header><h1>Til de voksne</h1><button class="x" aria-label="Luk">Luk</button></header>
  <section><h2>Legetid</h2><p>Dryp bliver træt, når tiden er gået. Han afbryder aldrig midt i et spil.</p>
    <div class="row seg">${[0, 10, 15, 20, 30].map((m) => `<button data-limit="${m}" aria-pressed="${store.limit === m}">${m ? m + ' min' : 'Ingen'}</button>`).join('')}</div>
    <button class="btn" id="wake">Nulstil tiden og væk Dryp</button></section>
  <section><h2>Lyd</h2>
    <label class="row"><span>Titelsang</span><input type="checkbox" id="music" ${store.music ? 'checked' : ''}></label>
    <label class="row"><span>Oplæsning</span><input type="checkbox" id="voice" ${store.voice ? 'checked' : ''}></label>
    <label class="row"><span>Mikrofon til rap og film</span><input type="checkbox" id="mic" ${store.mic ? 'checked' : ''}></label>
    <div class="row"><label class="btn file">Vælg jeres egen sang<input type="file" id="song" accept="audio/*,.mp3,.m4a"></label><button class="btn quiet" id="nosong">Brug den oprindelige</button></div><p id="songmsg" role="status">Sangen gemmes kun på denne iPad.</p></section>
  <section><h2>Hvad øver Elin?</h2><p>Hvert spil har otte trin og følger barnet: opgaver uden fejl gør det sværere, mange fejl gør det lettere. Du kan også flytte det her. "Uden hjælp" er løst i første forsøg.</p>
    ${GAMES.map((g) => `<h3>${STED[g]}</h3>${LEGE[g].map((l) => `<div class="row"><span>${l.oever}<small>${TAL(l.id)}</small></span><div class="trin"><button data-trin="-1" data-g="${l.id}" aria-label="${l.oever}, lettere">−</button><b id="t-${l.id}">${levelOf(l.id)}</b><button data-trin="1" data-g="${l.id}" aria-label="${l.oever}, sværere">+</button></div></div>`).join('')}`).join('')}</section>
  <section><h2>Jeres egne ord</h2><p>Kommer med i Tryllestaven, hvor Elin skriver bogstaver. Fx navne på familien eller byen. Ordene bliver på iPad'en.</p>
    <input id="words" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="MOR, FAR" aria-label="Egne ord, adskilt med komma" value="${store.ownWords.join(', ')}"><p id="wordmsg" role="status">Op til 12 ord på højst 8 bogstaver, adskilt med komma.</p></section>
  <section><h2>Elin og Guli-bas</h2><div class="row"><span>Hår</span><div>${sw('hair', HAIR)}</div></div><div class="row"><span>Hud</span><div>${sw('skin', SKIN)}</div></div><div class="row"><span>Yndlingsfarve</span><div>${sw('dress', DRESS)}</div></div>
    <div class="row"><span>Guli-bas er en</span><div class="seg">${(['bamse', 'kanin', 'kat', 'and'] as const).map((k) => `<button data-guli="${k}" aria-pressed="${store.guli === k}">${k}</button>`).join('')}</div></div></section>
  <section><h2>Tegninger</h2><div id="draw"><p>Her er ingen tegninger endnu.</p></div></section>
  <section><h2>Optagelser</h2><p>Raps og film ligger kun på denne iPad.</p><button class="btn quiet" id="norec">Slet alle optagelser</button></section>
  <section><h2>Begynd forfra</h2><p>Spillene tilpasser sværhedsgraden efter barnet. ${store.figs.length} figurer er samlet.</p><button class="btn quiet" id="reset">Nulstil figurer, rum og niveauer</button></section>
  <section><h2>Version ${VERSION}</h2><p>Fra ${DATO}. <b id="stand"></b></p><button class="btn quiet" id="udgave"></button></section>
  <footer>Intet sendes ud af iPad'en. Stemmen er kunstig (CoRal Røst).</footer>`;
  document.body.append(dlg);
  dlg.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest('button'); if (!t) return;
    const d = t.dataset;
    if (d.limit) { store.limit = +d.limit; press('[data-limit]', t); }
    if (d.guli) { store.guli = d.guli as typeof store.guli; press('[data-guli]', t); }
    if (d.trin) { const l = d.g as LegId; store.level[l] = Math.min(TOP, Math.max(1, levelOf(l) + +d.trin)); store.streak[l] = 0; document.getElementById('t-' + l)!.textContent = String(store.level[l]); }
    if (d.k) { (store as unknown as Record<string, string>)[d.k] = d.c!; press(`[data-k=${d.k}]`, t); }
    if (t.id === 'wake') { resetTime(); t.textContent = 'Tiden er nulstillet'; }
    if (t.id === 'reset') { if (t.dataset.sure) { resetProgress(); t.textContent = 'Nulstillet'; } else { t.dataset.sure = '1'; t.textContent = 'Tryk igen for at nulstille'; } }
    if (t.id === 'norec') { if (d.sure) void Promise.all([raps, films].map(async (h) => { for (const r of await h.all()) await h.remove(r.key); })).then(() => (t.textContent = 'Slettet')); else { d.sure = '1'; t.textContent = 'Tryk igen for at slette'; } }
    if (t.id === 'udgave' && !skift(() => dlg.open)) void tjek(true);
    if (t.id === 'nosong') void setSong(null).then(() => defaultSong()).then(() => ($('#songmsg').textContent = 'Den oprindelige sang er valgt.'));
    save();
    if (t.classList.contains('x')) dlg.close();
  });
  const press = (q: string, on: Element) => dlg.querySelectorAll(q).forEach((b) => b.setAttribute('aria-pressed', String(b === on)));
  $<HTMLInputElement>('#music').onchange = (e) => { store.music = (e.target as HTMLInputElement).checked; save(); music.refresh(); };
  $<HTMLInputElement>('#voice').onchange = (e) => { store.voice = (e.target as HTMLInputElement).checked; save(); };
  $<HTMLInputElement>('#mic').onchange = (e) => { store.mic = (e.target as HTMLInputElement).checked; save(); };
  $<HTMLInputElement>('#words').onchange = (e) => {
    const all = (e.target as HTMLInputElement).value.toUpperCase().split(/[^A-ZÆØÅ]+/).filter(Boolean), ok = all.filter((w) => w.length > 1 && w.length <= 8).slice(0, 12);
    store.ownWords = ok; save(); $('#wordmsg').textContent = ok.length ? `Gemt: ${ok.join(', ')}.${ok.length < all.length ? ' Resten var for korte, for lange eller for mange.' : ''}` : 'Ingen egne ord.';
  };
  $<HTMLInputElement>('#song').onchange = async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0], m = $('#songmsg'); if (!f) return;
    m.textContent = 'Indlæser …'; const b = await f.arrayBuffer();
    // decodeAudioData tømmer bufferen, så gem en kopi
    if (await loadMusic(b.slice(0))) { await setSong(b); m.textContent = `"${f.name}" er nu titelsangen.`; } else m.textContent = 'Filen kunne ikke afspilles. Prøv en MP3 eller M4A.';
  };
  void drawings.all().then((list) => {
    if (!list.length) return; const box = $('#draw'); box.innerHTML = '';
    for (const { key, v } of list) {
      const blob = new Blob([v.png], { type: 'image/png' }), url = URL.createObjectURL(blob), fig = document.createElement('figure');
      fig.innerHTML = `<img src="${url}" alt="Tegning"><div><button class="btn">Del</button><button class="btn quiet">Slet</button></div>`;
      const [share, del] = fig.querySelectorAll('button');
      share.onclick = () => { const f = new File([blob], 'tegning.png', { type: 'image/png' }); if (navigator.canShare?.({ files: [f] })) void navigator.share({ files: [f] }).catch(() => {}); };
      del.onclick = () => { if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Tryk igen for at slette'; return; } void drawings.remove(key); URL.revokeObjectURL(url); fig.remove(); };
      box.append(fig);
    }
  });
  const visStand = () => { const klar = udgave.stand === 'klar'; $('#stand').textContent = klar ? 'En ny version er klar.' : standTekst() + (udgave.stand === 'nyeste' ? '.' : ''); $('#udgave').textContent = klar ? 'Skift til den nye version' : 'Se efter ny version'; }, ur = setInterval(visStand, 400); void tjek(true); visStand();
  dlg.addEventListener('close', () => { clearInterval(ur); dlg.remove(); onClose(); });
  dlg.showModal();
}
