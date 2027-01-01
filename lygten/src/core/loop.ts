/** Fixed 60 Hz simulation, interpolated rendering. */
export const STEP = 1 / 60;

const PROBE_FRAMES = 6;
const probe = { left: 0, quickest: Infinity, done: (_period: number) => {} };
/**
 * How often does the display ask for a picture when there is nothing to do? Holds the game for six frames.
 * Low power mode shows itself this way: 30 pictures a second, however little is drawn. Seconds to `done`.
 */
export function probeDisplay(done: (period: number) => void) { probe.left = PROBE_FRAMES; probe.quickest = Infinity; probe.done = done; }

export function startLoop(step: () => void, render: (alpha: number, dt: number) => void) {
  let last = performance.now(), acc = 0, raf = 0, running = true;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); // The first frame can be stamped before the loop began.
    last = now;
    if (probe.left > 0) {
      // The first gaps still belong to pictures already on their way.
      if (--probe.left < PROBE_FRAMES - 2) probe.quickest = Math.min(probe.quickest, dt);
      if (probe.left === 0) probe.done(probe.quickest);
      return;
    }
    acc += dt;
    let n = 0;
    while (acc >= STEP && n++ < 6) { step(); acc -= STEP; }
    if (n > 6) acc = 0;
    render(acc / STEP, dt);
  };
  raf = requestAnimationFrame(tick);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); running = false; }
    else if (!running) { running = true; last = performance.now(); acc = 0; raf = requestAnimationFrame(tick); }
  });
}
