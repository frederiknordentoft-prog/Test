import './style.css';
import { go, resetTime, scene, setSleep, setSpeed, size, speed, start, stats, toScreen, setHome } from './app';
import { audioState, loadMusic, loadVoice, music, spoken } from './engine/audio';
import type { Scene } from './engine/scene';
import { Title } from './scenes/title';
import { Hub } from './scenes/hub';
import { Sleep } from './scenes/sleep';
import type { Game } from './scenes/game';
import { ENVS, getSong, store, type Env, type GameId, type PlayId, shelf } from './store';
import { FIGS } from './art/figures';
import { WORDS } from './words';
import { setDefaultSong, setOnClose } from './parent';
import { memory, nav } from './nav';
import { Rim } from './games/rim';
import { Lyd } from './games/lyd';
import { Skriv } from './games/skriv';
import { Tal } from './games/tal';
import { Killing } from './games/killing';
import { Perler } from './games/perler';
import { Vej } from './games/vej';
import { Helt } from './games/helt';
import { Venner } from './games/venner';
import { Rum } from './play/rum';
import { Papir } from './play/papir';
import { Salon } from './play/pony';
import { RapScene } from './play/rap';
import { Bog } from './play/bog';

const GAME: Record<GameId, new (w: number, h: number) => Game> = { rim: Rim, lyd: Lyd, skriv: Skriv, tal: Tal, killing: Killing, perler: Perler, vej: Vej, helt: Helt, venner: Venner };
const PLAY: Record<Exclude<PlayId, 'leg'>, new (w: number, h: number) => Scene> = { papir: Papir, pony: Salon, rap: RapScene, bog: Bog };
nav.hub = () => new Hub(size().w, size().h);
nav.game = (id) => { const make = () => { const g = new GAME[id](size().w, size().h); g.remake = make; return g; }; return make; };
nav.room = (env, ref) => () => new Rum(size().w, size().h, env, ref);
nav.play = (id) => () => new PLAY[id](size().w, size().h);
const sleep = () => new Sleep(size().w, size().h, () => { resetTime(); go(nav.hub); });
setSleep(() => go(sleep, size().w / 2, size().h / 2, '#1f1d4d'));
setOnClose(() => { if (scene.name === 'sleep' && !store.asleepAt) go(nav.hub); });

const song = async () => { const r = await fetch('musik/elin.mp3'); if (r.ok) await loadMusic(await r.arrayBuffer()); };
setDefaultSong(song);

async function boot() {
  const q = new URLSearchParams(location.search);
  void loadVoice().catch(() => {});
  void (async () => { const own = await getSong(); if (!own || !(await loadMusic(own.slice(0)))) await song(); })().catch(() => {});
  // Skrifttypen skal være klar, før bogstaverne tegnes på lærredet
  await Promise.race([Promise.all([document.fonts.load('700 40px Fredoka', 'Elin 123æøåÆØÅ'), document.fonts.load('500 40px Fredoka')]), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
  // Gemte data kan være fra en anden udgave: ukendte figurer og ord ryddes væk
  store.figs = store.figs.filter((f) => FIGS[f]); store.fresh = store.fresh.filter((f) => FIGS[f]); store.stickers = store.stickers.filter((w) => WORDS.includes(w)); if (store.wish && !FIGS[store.wish]) store.wish = null;
  if (store.asleepAt && Date.now() - store.asleepAt > 60 * 60e3) resetTime();
  /** ?spil=rim, ?rum=gaard, ?sted=rap */
  const place = () => { const s = q.get('spil') as GameId, r = q.get('rum') as Env, p = q.get('sted') as 'rap'; return GAME[s] ? nav.game(s) : ENVS.includes(r) ? nav.room(r, q.get('ref') ?? undefined) : PLAY[p] ? nav.play(p) : null; };
  start(store.asleepAt ? sleep : place() ?? (q.has('hub') ? nav.hub : () => new Title(size().w, size().h, nav.hub)));
  setHome(nav.hub); document.getElementById('boot')?.remove();
  if (q.has('test')) {
    setSpeed(+(q.get('speed') ?? 1));
    (window as any).__elin = {
      get scene() { return scene; }, get speed() { return speed; }, stats, store, spoken, memory, nav, go, toScreen, music, audioState, shelf,
      /** Næste rigtige handling i skærmkoordinater */
      bot: () => { const m = (scene as Game).bot?.(), S = (p: { x: number; y: number }) => toScreen(p.x, p.y); if (!m) return null; const f = (o: any): any => ({ ...(o.tap && { tap: S(o.tap) }), ...(o.drag && { drag: o.drag.map(S) }), ...(o.path && { path: o.path.map(S) }), ...(o.wrong && { wrong: f(o.wrong) }) }); return f(m); },
      /** Til de automatiske tests: ting og mål i skærmkoordinater */
      nodes: () => scene.nodes.filter((n) => n.enabled && !n.dead && n.tag).map((n) => ({ tag: n.tag, ...toScreen(n.x, n.y + n.hitY * n.scale), w: n.hitW * n.scale, h: n.hitH * n.scale, drag: !!n.drag, targets: n.drag?.targets().filter((t) => !t.open || t.open()).map((t) => ({ ok: n.drag!.accepts(t), ...toScreen(t.x, t.y) })) })),
    };
  }
  if ('serviceWorker' in navigator && import.meta.env.PROD) void navigator.serviceWorker.register('sw.js', { scope: './' });
  void navigator.storage?.persist?.();
}
void boot();
