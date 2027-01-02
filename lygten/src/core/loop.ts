/** The clock advances in parts this small, so that a screen stamping its pictures 16 or 17 ms apart still gets even steps. Goes up in 60, 80 and 120 pictures a second. */
const GRAIN = 1 / 240;
const PROBE_FRAMES = 6;

/**
 * One step for every picture, as long as the picture is shown: with a fixed step a screen that is a little early gets the same picture twice, and then two steps at once.
 * late: the picture came much later than this screen is able to show them (low power mode shows 30 a second, and is not late).
 */
export function startLoop(step: (dt: number) => void, render: (late: boolean) => void) {
  let last = performance.now(), acc = 0, raf = 0, running = true, probe = PROBE_FRAMES, period = Infinity;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); // The first frame can be stamped before the loop began.
    last = now;
    // The first gaps still belong to pictures already on their way; the next are as quick as this screen gets.
    if (probe > 0) { if (--probe < PROBE_FRAMES - 2) period = Math.min(period, dt); return; }
    acc += dt; const n = Math.round(acc / GRAIN); if (n < 1) return;
    acc -= n * GRAIN; step(n * GRAIN); render(dt > Math.max(1 / 40, period * 1.5));
  };
  raf = requestAnimationFrame(tick);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); running = false; }
    else if (!running) { running = true; last = performance.now(); acc = 0; raf = requestAnimationFrame(tick); }
  });
}
