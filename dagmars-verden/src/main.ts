import { watchScreen } from './core/screen';
import { Game } from './game';
import { VersionLine } from './version';

const canvas = document.getElementById('c') as HTMLCanvasElement, lamp = document.getElementById('lamp'), q = new URLSearchParams(location.search);
const rest = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });

/** The last way out: a line of text, and a new try when it is touched. */
function giveUp(why: unknown) {
  console.error(why);
  const p = document.createElement('div');
  p.id = 'word'; p.textContent = 'Bogen kan ikke åbnes lige nu. Rør for at prøve igen.';
  p.addEventListener('click', () => location.reload());
  document.body.append(p);
}

/** A newer version that was fetched last time is taken into use now, before anything has begun. Never under a running game. */
async function renewed(): Promise<boolean> {
  const sw = navigator.serviceWorker, next = (await sw?.getRegistration().catch(() => undefined))?.waiting;
  if (!next) return false;
  const taken = new Promise<boolean>((r) => { sw.addEventListener('controllerchange', () => r(true), { once: true }); });
  next.postMessage('begin');
  return Promise.race([taken, rest(4000).then(() => false)]);
}

/**
 * iPadOS takes the graphics away from apps in the background, and does not always give them back.
 * Everything is saved, so the page is loaded again and the game goes on where it was.
 */
function guard(game: Game) {
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (game.mode !== 'table' && game.book) sessionStorage.setItem('resume', game.book.id);
    const now = Date.now(), lost = (JSON.parse(sessionStorage.getItem('lost') ?? '[]') as number[]).filter((t) => now - t < 60_000);
    sessionStorage.setItem('lost', JSON.stringify([...lost, now]));
    if (lost.length >= 3) { giveUp('context lost again and again'); return; }
    const again = () => { if (!document.hidden) void rest(600).then(() => location.reload()); };
    document.addEventListener('visibilitychange', again);
    again();
  });
}

const version = new VersionLine(() => location.reload());

async function launch() {
  if (import.meta.env.PROD && await renewed()) { location.reload(); return; }
  // Missing on plain http, which is how the game is tried out on a home network.
  crypto.randomUUID ??= () => [...crypto.getRandomValues(new Uint8Array(16))].map((b, i) => (i === 4 || i === 6 || i === 8 || i === 10 ? '-' : '') + b.toString(16).padStart(2, '0')).join('') as ReturnType<Crypto['randomUUID']>;
  const game = new Game(canvas);
  // Off to the graphics process, so that it compiles while fonts and books are being fetched.
  game.gl.flush();
  guard(game);
  game.onTable = (on) => version.show(on);
  await game.start();
  watchScreen(canvas);
  requestAnimationFrame(() => requestAnimationFrame(() => { if (lamp) { lamp.style.opacity = '0'; setTimeout(() => lamp.remove(), 1000); } }));
  if (q.has('diag')) (await import('./debug/diag')).diagnose(game);
  // For the automated play-through.
  if (q.has('test')) Object.assign(window, { __game: game });
  Object.assign(window, { __ready: true });
}

void launch().catch(giveUp).finally(() => { if (import.meta.env.PROD) void navigator.serviceWorker?.register('./sw.js').then((r) => version.follow(r), () => undefined); });
