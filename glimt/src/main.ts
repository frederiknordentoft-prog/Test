import './style.css';
import { createAudio } from './audio/audio';
import { Game } from './game';
import { LEVELS } from './levels/levels';
import { Renderer } from './render/renderer';
import { load } from './save';
import type { PlanStep } from './sim/level';
import { planTick } from './sim/plan';
import { UI } from './ui/ui';

const canvas = document.getElementById('view') as HTMLCanvasElement;
const uiRoot = document.getElementById('ui') as HTMLElement;

function fatal(msg: string): void {
  uiRoot.innerHTML = `<div class="err"><div>${msg}</div></div>`;
}

function boot(): void {
  let renderer: Renderer;
  try {
    renderer = new Renderer(canvas);
  } catch (e) {
    console.error(e);
    fatal('Glimt kræver WebGL2. Prøv en nyere Safari, Chrome eller Firefox.');
    return;
  }
  const audio = createAudio();
  const save = load();
  const game = new Game(renderer, audio);
  const ui = new UI(uiRoot, game, audio, save);
  ui.applySound();

  // ---- sizing ----
  const fit = () => {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const hgt = Math.max(1, Math.round(r.height));
    renderer.resize(w, hgt, Math.min(window.devicePixelRatio || 1, 2));
    game.insets = hgt <= 500 ? { top: 58, bottom: 72, left: 8, right: 8 } : { top: 76, bottom: 108, left: 12, right: 12 };
    game.resize(w, hgt);
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  // ---- input ----
  const unlock = () => audio.unlock();
  window.addEventListener('pointerdown', unlock, { capture: true });
  window.addEventListener('keydown', unlock, { capture: true });

  const pos = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = pos(e);
    game.pointerDown(e.pointerId, x, y, e.pointerType, e.button);
  });
  canvas.addEventListener('pointermove', (e) => {
    const [x, y] = pos(e);
    game.pointerMove(e.pointerId, x, y, e.pointerType, e.buttons);
  });
  canvas.addEventListener('pointerup', (e) => game.pointerUp(e.pointerId));
  canvas.addEventListener('pointercancel', (e) => game.pointerCancel(e.pointerId));
  canvas.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') game.pointerLeave();
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const [x, y] = pos(e as unknown as PointerEvent);
      if (e.ctrlKey || Math.abs(e.deltaY) > Math.abs(e.deltaX)) game.zoomAt(x, y, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)));
      else game.pan(e.deltaX, 0);
    },
    { passive: false },
  );
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  // iOS: stop page bounce and double-tap zoom from stealing gestures
  document.addEventListener(
    'touchmove',
    (e) => {
      if (!(e.target as Element).closest?.('.worlds, .card')) e.preventDefault();
    },
    { passive: false },
  );
  document.addEventListener('dblclick', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  document.addEventListener('visibilitychange', () => {
    const hidden = document.hidden;
    audio.setPaused(hidden);
    if (hidden && game.phase === 'play' && !game.paused) game.togglePause();
  });

  // ---- start: live demo behind the title ----
  game.load(LEVELS.find((l) => l.id === '2-3') ?? LEVELS[0], 'demo');
  audio.startMusic(0);
  ui.showTitle();

  let last = performance.now();
  const loop = (now: number) => {
    const dt = (now - last) / 1000;
    last = now;
    game.frame(dt);
    ui.update(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // debugging/QA handle
  let qaPlan: PlanStep[] | null = null;
  const advance = (n: number, solve: boolean) => {
    if (solve && !qaPlan) qaPlan = (game.def.solution ?? []).slice();
    for (let i = 0; i < n && !game.sim.done; i++) {
      if (solve && qaPlan) planTick(game.sim, qaPlan);
      game.sim.step();
    }
  };
  (window as unknown as { glimt: unknown }).glimt = { game, ui, renderer, audio, LEVELS, advance, resetPlan: () => (qaPlan = null) };
}

boot();
