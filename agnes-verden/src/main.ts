import './style.css';
import { go, resetTime, scene, setSleep, setSpeed, size, speed, start, stats, toScreen, setHome } from './app';
import { audioState, loadMusic, loadVoice, music, spoken } from './engine/audio';
import { Title } from './scenes/title';
import { Hub } from './scenes/hub';
import { Bog } from './scenes/bog';
import { memory, nav } from './nav';
import { Sleep } from './scenes/sleep';
import type { Game } from './scenes/game';
import { getSong, store, type GameId } from './store';
import { HEM, fund } from './hemmeligheder';
import { GAVER } from './gaver';
import { setDefaultSong, setOnClose } from './parent';
import { Farver } from './games/farver';
import { Bjorne } from './games/bjorne';
import { Kage } from './games/kage';
import { Tog } from './games/tog';
import { Puslespil } from './games/puslespil';
import { Toj } from './games/toj';
import { Gaard } from './games/gaard';
import { Musik } from './games/musik';
import { Mal } from './games/mal';
import { Koekken } from './games/koekken';

const GAME: Record<GameId, new (w: number, h: number) => Game> = { farver: Farver, bjorne: Bjorne, kage: Kage, tog: Tog, puslespil: Puslespil, toj: Toj, gaard: Gaard, musik: Musik, mal: Mal, koekken: Koekken };
nav.hub = () => new Hub(size().w, size().h);
nav.game = (id) => { const make = () => { const g = new GAME[id](size().w, size().h); g.remake = make; return g; }; return make; };
nav.bog = () => new Bog(size().w, size().h);
const sleep = () => new Sleep(size().w, size().h, () => { resetTime(); go(nav.hub); });
setSleep(() => go(sleep, size().w / 2, size().h / 2, '#1f1d4d'));
setOnClose(() => { if (scene.name === 'sleep' && !store.asleepAt) go(nav.hub); });

const song = async () => { const r = await fetch('musik/agnes.mp3'); if (r.ok) await loadMusic(await r.arrayBuffer()); };
setDefaultSong(song);

async function boot() {
  const q = new URLSearchParams(location.search);
  void loadVoice().catch(() => {});
  void (async () => { const own = await getSong(); if (!own || !(await loadMusic(own.slice(0)))) await song(); })().catch(() => {});
  // Skrifttypen skal være klar, før bogstaverne tegnes på lærredet
  await Promise.race([Promise.all([document.fonts.load('700 40px Fredoka', 'Agnes 123æøåÆØÅ'), document.fonts.load('500 40px Fredoka')]), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
  const game = q.get('spil') as GameId | null;
  if (store.asleepAt && Date.now() - store.asleepAt > 60 * 60e3) resetTime();
  start(store.asleepAt ? sleep : game && GAME[game] ? nav.game(game) : q.has('bog') ? nav.bog : q.has('hub') ? nav.hub : () => new Title(size().w, size().h, nav.hub));
  setHome(nav.hub);
  document.getElementById('boot')?.remove();
  if (q.has('test')) {
    setSpeed(+(q.get('speed') ?? 1));
    (window as any).__agnes = {
      get scene() { return scene; }, get speed() { return speed; }, stats, store, spoken, memory, nav, go, toScreen, music, audioState,
      /** Til de automatiske tests: ting og mål i skærmkoordinater */
      nodes: () => scene.nodes.filter((n) => n.enabled && !n.dead && n.tag).map((n) => ({ tag: n.tag, ...toScreen(n.x, n.y + n.hitY * n.scale), w: n.hitW * n.scale, h: n.hitH * n.scale, drag: !!n.drag, targets: n.drag?.targets().filter((t) => !t.open || t.open()).map((t) => ({ ok: n.drag!.accepts(t), ...toScreen(t.x, t.y) })) })),
      /** Næste rigtige handling i skærmkoordinater */
      bot: () => { const m = (scene as Game).bot?.(), S = (p: { x: number; y: number }) => toScreen(p.x, p.y); if (!m) return null; const f = (o: any): any => ({ ...(o.tap && { tap: S(o.tap) }), ...(o.drag && { drag: o.drag.map(S) }), ...(o.path && { path: o.path.map(S) }), ...(o.wrong && { wrong: f(o.wrong) }) }); return f(m); },
      game: (id: GameId) => go(nav.game(id)), hub: () => go(nav.hub), bog: () => go(nav.bog), HEM, GAVER, fund: (id: string) => fund(scene, id, 500, 400),
    };
  }
  if ('serviceWorker' in navigator && import.meta.env.PROD) void navigator.serviceWorker.register('sw.js', { scope: './' });
  void navigator.storage?.persist?.();
}
void boot();
