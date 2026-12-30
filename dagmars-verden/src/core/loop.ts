/** Fixed 60 Hz simulation, interpolated rendering. */
export const STEP = 1 / 60;
export function startLoop(step: () => void, render: (alpha: number, dt: number) => void) {
  let last = performance.now(), acc = 0, raf = 0, running = true;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); // The first frame can be stamped before the loop began.
    last = now;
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
