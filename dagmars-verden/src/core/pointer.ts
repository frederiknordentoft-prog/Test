/** One normalised pointer stream for the whole game. Positions in CSS px. */
export type Ptr = { id: number; x: number; y: number; pressure: number; tilt: number; pen: boolean; t: number };
export type PtrHandler = {
  down?(p: Ptr): void;
  /** `samples`: every coalesced sample since last event, oldest first. */
  move?(p: Ptr, samples: Ptr[]): void;
  /** Every down gets exactly one up. */
  up?(p: Ptr, cancelled: boolean): void;
};
/** ms timestamp of the last sign of the pen, hovering included; used for palm rejection on the sheet. */
export let lastPenAt = -1e9;

/** Event time on the clock of performance.now(). The two can drift apart while an iPad sleeps, and then every touch would look like a long one. */
let drift = 0;
function clock(stamp: number): number {
  const lag = performance.now() - (stamp + drift);
  if (lag < -20 || lag > 1000) drift += lag;
  return stamp + drift;
}
const conv = (e: PointerEvent, id: number, t: number): Ptr => ({
  id, x: e.clientX, y: e.clientY, pressure: e.pressure,
  tilt: Math.hypot(e.tiltX || 0, e.tiltY || 0) / 90, pen: e.pointerType === 'pen', t,
});

/** Samples of one move, from `since` (the event before it) to `t`. */
export function samplesOf(e: PointerEvent, since: number, t: number): Ptr[] {
  // Safari: pointerId inside coalesced events is unreliable, so always use the parent's.
  const co = e.getCoalescedEvents?.() ?? [], n = co.length;
  if (n < 2) return [conv(e, e.pointerId, t)];
  // Some versions stamp them all alike. Speed decides how thick the line is, so spread them out again.
  const alike = co[0]!.timeStamp === co[n - 1]!.timeStamp;
  return co.map((c, i) => conv(c, e.pointerId, alike ? since + ((t - since) * (i + 1)) / n : Math.min(t, c.timeStamp + drift)));
}

export function attachPointers(el: HTMLElement, h: PtrHandler) {
  /** Everything that is down, as it was last seen. */
  const held = new Map<number, Ptr & { touch: boolean }>();
  const see = (e: PointerEvent, t: number) => {
    if (e.pointerType === 'pen') lastPenAt = t;
    const p = conv(e, e.pointerId, t);
    held.set(e.pointerId, { ...p, touch: e.pointerType !== 'mouse' });
    return p;
  };
  // The system may take a pen away in the middle of a line, but nobody draws with a pen by accident: the line is kept.
  const drop = (which: (p: Ptr & { touch: boolean }) => boolean) => {
    for (const [id, p] of held) if (which(p)) { held.delete(id); h.up?.({ ...p, t: performance.now() }, !p.pen); }
  };
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    drop((p) => p.id === e.pointerId);
    h.down?.(see(e, clock(e.timeStamp)));
  });
  el.addEventListener('pointermove', (e) => {
    const t = clock(e.timeStamp), before = held.get(e.pointerId);
    // A hovering pen moves without touching.
    if (!before) { if (e.pointerType === 'pen') lastPenAt = t; return; }
    h.move?.(see(e, t), samplesOf(e, before.t, t));
  });
  const end = (cancelled: boolean) => (e: PointerEvent) => {
    const p = held.get(e.pointerId);
    if (!p) return;
    held.delete(e.pointerId);
    if (p.pen) lastPenAt = clock(e.timeStamp);
    // A cancel comes without a position.
    h.up?.(cancelled ? { ...p, t: clock(e.timeStamp) } : conv(e, e.pointerId, clock(e.timeStamp)), cancelled && !p.pen);
  };
  el.addEventListener('pointerup', end(false));
  el.addEventListener('pointercancel', end(true));

  // Home, a call or a system gesture can swallow the end of a touch. Without it the creature would walk on by itself.
  const all = () => drop(() => true);
  document.addEventListener('visibilitychange', all);
  window.addEventListener('blur', all);
  const lifted = (e: TouchEvent) => {
    if (e.touches.length) return;
    const now = performance.now();
    setTimeout(() => drop((p) => p.touch && p.t < now), 50);
  };
  el.addEventListener('touchend', lifted, { passive: true });
  el.addEventListener('touchcancel', lifted, { passive: true });

  // iPadOS: stop scroll, zoom, magnifier, callout and Scribble.
  for (const t of ['touchstart', 'touchmove', 'touchend', 'gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart'])
    el.addEventListener(t, (e) => e.preventDefault(), { passive: false });
}
