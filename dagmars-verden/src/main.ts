import { Game } from './game';

const canvas = document.getElementById('c') as HTMLCanvasElement, q = new URLSearchParams(location.search);
const game = new Game(canvas);
void game.start().then(async () => {
  if (q.has('diag')) (await import('./debug/diag')).diagnose(game);
  // For the automated play-through.
  if (q.has('test')) Object.assign(window, { __game: game });
  Object.assign(window, { __ready: true });
});
if (import.meta.env.PROD) void navigator.serviceWorker?.register('./sw.js');
