import type { Scene } from './engine/scene';
import { TAU } from './engine/util';
import { button } from './art/places';
import { sprite, line } from './art/kit';
import { hush, loadMusic, music } from './engine/audio';
import { GAMES, TOP, deleteDrawing, drawings, levelOf, resetProgress, save, setSong, store, type GameId } from './store';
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

const NAVN: Record<GameId, string> = { puslespil: 'Puslespil', gaard: 'Bondegården', tog: 'Formtoget', musik: 'Musik', farver: 'Farver', toj: 'Klæd på', bjorne: 'Bjørnene', mal: 'Tegn og mal', kage: 'Kagen', koekken: 'Køkkenet' };
/** Fri leg uden trin. */
const FRI: GameId[] = ['koekken', 'mal'];
const $ = <T extends HTMLElement>(q: string) => dlg.querySelector<T>(q)!;
let dlg: HTMLDialogElement;
const HAIR = ['#8a5a3b', '#4a332c', '#e8b75a', '#c8643c', '#2f2a35'], SKIN = ['#ffd9bd', '#f3c39c', '#d89e72', '#a56f4a', '#7a4e34'], DRESS = ['#ff6b8e', '#9b6bdf', '#3f9cf0', '#4fbf63', '#ff9a3d'];

export function openPanel() {
  if (dlg?.open) return;
  hush();
  dlg = document.createElement('dialog');
  const sw = (k: 'hair' | 'skin' | 'dress', cs: string[]) => cs.map((c) => `<button class="sw" data-k="${k}" data-c="${c}" style="background:${c}" aria-pressed="${store[k] === c}" aria-label="${c}"></button>`).join('');
  dlg.innerHTML = `
  <header><h1>Til de voksne</h1><button class="x" aria-label="Luk">Luk</button></header>
  <section><h2>Legetid</h2><p>Agnes bliver træt, når tiden er gået. Hun afbryder aldrig midt i et spil.</p>
    <div class="row seg">${[0, 10, 15, 20, 30].map((m) => `<button data-limit="${m}" aria-pressed="${store.limit === m}">${m ? m + ' min' : 'Ingen'}</button>`).join('')}</div>
    <button class="btn" id="wake">Nulstil tiden og væk Agnes</button></section>
  <section><h2>Lyd</h2>
    <label class="row"><span>Titelsang</span><input type="checkbox" id="music" ${store.music ? 'checked' : ''}></label>
    <label class="row"><span>Oplæsning</span><input type="checkbox" id="voice" ${store.voice ? 'checked' : ''}></label>
    <div class="row"><label class="btn file">Vælg jeres egen sang<input type="file" id="song" accept="audio/*,.mp3,.m4a"></label><button class="btn quiet" id="nosong">Brug den oprindelige</button></div><p id="songmsg" role="status">Sangen gemmes kun på denne iPad.</p></section>
  <section><h2>Agnes</h2><div class="row"><span>Hår</span><div>${sw('hair', HAIR)}</div></div><div class="row"><span>Hud</span><div>${sw('skin', SKIN)}</div></div><div class="row"><span>Kjole</span><div>${sw('dress', DRESS)}</div></div></section>
  <section><h2>Tegninger</h2><div id="draw"><p>Her er ingen tegninger endnu.</p></div></section>
  <section><h2>Sværhedsgrad</h2><p>Hvert spil har otte trin og følger selv barnet: fejlfri opgaver gør det sværere, mange fejl gør det lettere. Du kan også flytte det her.</p>
    ${GAMES.filter((g) => !FRI.includes(g)).map((g) => `<div class="row"><span>${NAVN[g]}</span><div class="trin"><button data-trin="-1" data-g="${g}" aria-label="${NAVN[g]} lettere">−</button><b id="t-${g}">${levelOf(g)}</b><button data-trin="1" data-g="${g}" aria-label="${NAVN[g]} sværere">+</button></div></div>`).join('')}</section>
  <section><h2>Begynd forfra</h2><p>${store.flowers} blomster, ${store.ting.length} gaver og ${store.hem.length} hemmeligheder er fundet.</p><button class="btn quiet" id="reset">Nulstil blomster, gaver, hemmeligheder og trin</button></section>
  <section><h2>Version ${VERSION}</h2><p>Fra ${DATO}. <b id="stand"></b></p><button class="btn quiet" id="udgave"></button></section>
  <footer>Intet sendes ud af iPad'en. Stemmen er kunstig (CoRal Røst).</footer>`;
  document.body.append(dlg);
  dlg.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest('button'); if (!t) return;
    const d = t.dataset;
    if (d.trin) { const g = d.g as GameId; store.level[g] = Math.min(TOP, Math.max(1, levelOf(g) + +d.trin)); store.streak[g] = 0; $('#t-' + g).textContent = String(store.level[g]); }
    if (d.limit) { store.limit = +d.limit; press('[data-limit]', t); }
    if (d.k) { (store as unknown as Record<string, string>)[d.k] = d.c!; press(`[data-k=${d.k}]`, t); }
    if (t.id === 'wake') { resetTime(); t.textContent = 'Tiden er nulstillet'; }
    if (t.id === 'reset') { if (t.dataset.sure) { resetProgress(); t.textContent = 'Nulstillet'; dlg.querySelectorAll('[id^=t-]').forEach((b) => { b.textContent = String(levelOf(b.id.slice(2) as GameId)); }); } else { t.dataset.sure = '1'; t.textContent = 'Tryk igen for at nulstille'; } }
    if (t.id === 'udgave' && !skift(() => dlg.open)) void tjek(true);
    if (t.id === 'nosong') void setSong(null).then(() => defaultSong()).then(() => ($('#songmsg').textContent = 'Den oprindelige sang er valgt.'));
    save();
    if (t.classList.contains('x')) dlg.close();
  });
  const press = (q: string, on: Element) => dlg.querySelectorAll(q).forEach((b) => b.setAttribute('aria-pressed', String(b === on)));
  $<HTMLInputElement>('#music').onchange = (e) => { store.music = (e.target as HTMLInputElement).checked; save(); music.refresh(); };
  $<HTMLInputElement>('#voice').onchange = (e) => { store.voice = (e.target as HTMLInputElement).checked; save(); };
  $<HTMLInputElement>('#song').onchange = async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0], m = $('#songmsg'); if (!f) return;
    m.textContent = 'Indlæser …'; const b = await f.arrayBuffer();
    // decodeAudioData tømmer bufferen, så gem en kopi
    if (await loadMusic(b.slice(0))) { await setSong(b); m.textContent = `"${f.name}" er nu titelsangen.`; } else m.textContent = 'Filen kunne ikke afspilles. Prøv en MP3 eller M4A.';
  };
  void drawings().then((list) => {
    if (!list.length) return; const box = $('#draw'); box.innerHTML = '';
    for (const { key, data } of list) {
      const blob = new Blob([data], { type: 'image/jpeg' }), url = URL.createObjectURL(blob), fig = document.createElement('figure');
      fig.innerHTML = `<img src="${url}" alt="Tegning"><div><button class="btn">Del</button><button class="btn quiet">Slet</button></div>`;
      const [share, del] = fig.querySelectorAll('button');
      share.onclick = () => { const f = new File([blob], 'tegning.jpg', { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [f] })) void navigator.share({ files: [f] }).catch(() => {}); };
      del.onclick = () => { void deleteDrawing(key); URL.revokeObjectURL(url); fig.remove(); };
      box.append(fig);
    }
  });
  const visStand = () => { const klar = udgave.stand === 'klar'; $('#stand').textContent = klar ? 'En ny version er klar.' : standTekst() + (udgave.stand === 'nyeste' ? '.' : ''); $('#udgave').textContent = klar ? 'Skift til den nye version' : 'Se efter ny version'; }, ur = setInterval(visStand, 400); void tjek(true); visStand();
  dlg.addEventListener('close', () => { clearInterval(ur); dlg.remove(); onClose(); });
  dlg.showModal();
}
