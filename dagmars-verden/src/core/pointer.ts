/** One normalised pointer stream for the whole game. Positions in CSS px. */
export type Ptr = { id: number; x: number; y: number; pressure: number; tilt: number; pen: boolean; t: number };
export type PtrHandler = {
  down?(p: Ptr): void;
  /** `samples`: every coalesced sample since last event, oldest first. */
  move?(p: Ptr, samples: Ptr[]): void;
  up?(p: Ptr, cancelled: boolean): void;
};
/** ms timestamp of the last pen contact; used for palm rejection on the sheet. */
export let lastPenAt = -1e9;

export function attachPointers(el: HTMLElement, h: PtrHandler) {
  const conv = (e: PointerEvent, id: number): Ptr => ({
    id, x: e.clientX, y: e.clientY, pressure: e.pressure,
    tilt: Math.hypot(e.tiltX || 0, e.tiltY || 0) / 90, pen: e.pointerType === 'pen', t: e.timeStamp,
  });
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    if (e.pointerType === 'pen') lastPenAt = e.timeStamp;
    h.down?.(conv(e, e.pointerId));
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'pen') lastPenAt = e.timeStamp;
    if (e.buttons === 0 && e.pointerType === 'mouse') return;
    // Safari: pointerId inside coalesced events is unreliable, so always use the parent's.
    const co = e.getCoalescedEvents?.() ?? [];
    h.move?.(conv(e, e.pointerId), (co.length ? co : [e]).map((c) => conv(c, e.pointerId)));
  });
  const end = (c: boolean) => (e: PointerEvent) => h.up?.(conv(e, e.pointerId), c);
  el.addEventListener('pointerup', end(false));
  el.addEventListener('pointercancel', end(true));
  // iPadOS: stop scroll, zoom, magnifier, callout and Scribble.
  for (const t of ['touchstart', 'touchmove', 'touchend', 'gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart'])
    el.addEventListener(t, (e) => e.preventDefault(), { passive: false });
}
