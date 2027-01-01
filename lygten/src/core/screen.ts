// The size of the page. iPadOS reports it too early after a rotation, too small while the keyboard is open,
// and in an installed app it can stay too small when the keyboard has gone (bugs.webkit.org 254861, 313800).

const size = { w: 1, h: 1, dpr: 1 };
const typing = () => document.activeElement instanceof HTMLInputElement;

/** CSS px, and device px per CSS px. The keyboard does not count: it lies on top of the game. One object, reused. */
export function viewSize(): Readonly<typeof size> {
  if (!typing() || innerWidth !== size.w) { size.w = Math.max(1, innerWidth); size.h = Math.max(1, innerHeight); }
  size.dpr = Math.min(2, devicePixelRatio || 1);
  return size;
}

/** Looks at the page again until it has settled, and tells the game with an ordinary resize event. */
export function watchScreen(canvas: HTMLCanvasElement) {
  const tallest = new Map<number, number>();
  let waiting: number[] = [], typed = false;
  const fit = () => {
    if (!typing()) {
      if (scrollY || scrollX || window.visualViewport?.offsetTop) scrollTo(0, 0);
      // Only a new layout from the root makes it measure again.
      if (typed && innerHeight < (tallest.get(innerWidth) ?? 0) - 4) { document.body.style.display = 'none'; void document.body.offsetHeight; document.body.style.display = ''; }
      typed = false;
      tallest.set(innerWidth, Math.max(innerHeight, tallest.get(innerWidth) ?? 0));
    }
    dispatchEvent(new Event('resize'));
    // Never stretched: what is touched is what is drawn there.
    const { dpr } = viewSize();
    canvas.style.width = `${canvas.width / dpr}px`; canvas.style.height = `${canvas.height / dpr}px`;
  };
  const settle = () => { waiting.forEach(clearTimeout); waiting = [0, 140, 400, 900].map((ms) => window.setTimeout(fit, ms)); };
  addEventListener('resize', (e) => { if (e.isTrusted) settle(); });
  for (const t of ['orientationchange', 'pageshow']) addEventListener(t, settle);
  window.visualViewport?.addEventListener('resize', settle);
  document.addEventListener('focusout', () => { typed = true; settle(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) settle(); });
  settle();
}
