import { Scene, type G } from './engine/scene';
import { fx } from './engine/particles';
import { TAU, clamp, ease } from './engine/util';
import { hush, music, sfx, setTimeScale, unlock } from './engine/audio';
import { clearSprites, setQuality } from './art/kit';
import { save, store } from './store';

/** Skærmen: højden er altid ca. 820 enheder; bredden følger iPad'ens format. */
const canvas = document.getElementById('c') as HTMLCanvasElement;
const g = canvas.getContext('2d', { alpha: false }) as G;
const MIN_W = 1080, MIN_H = 800;
let scale = 1, rotated = false, W = 1180, H = 820, offX = 0, offY = 0;
export let speed = 1;
export const setSpeed = (v: number) => { speed = v; setTimeScale(v); };
export const size = () => ({ w: W, h: H });

let vw = 0, vh = 0;
/** Ældre iPads: hakker det, sænkes opløsningen én gang. Hjælper det ikke (fx strømbesparelse = fast 30 Hz), sættes den tilbage. */
let sharp = 2, pace = 16, paceT = 0, before = 0, tried = 0;
function adapt(raw: number) {
  if (raw > 250) return; pace += (raw - pace) * 0.03; paceT += raw;
  if (paceT < 3000 || tried > 1) return;
  if (!tried && pace > 23) { tried = 1; before = pace; sharp = 1.5; paceT = 0; vw = 0; }
  else if (tried === 1) { tried = 2; if (pace > before * 0.88) { sharp = 2; vw = 0; } }
}
function layout() {
  const w = innerWidth, h = innerHeight;
  if (w === vw && h === vh) return false;
  vw = w; vh = h;
  rotated = h > w; // stående iPad: hele scenen drejes, så barnet blot drejer iPad'en
  const [aw, ah] = rotated ? [h, w] : [w, h];
  const dpr = Math.min(devicePixelRatio || 1, sharp);
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const s = Math.min(aw / MIN_W, ah / MIN_H);
  const nw = Math.min(aw / s, 1330), nh = Math.min(ah / s, 860);
  const changed = Math.abs(nw - W) > 2 || Math.abs(nh - H) > 2;
  W = nw; H = nh; scale = s * dpr;
  offX = (aw * dpr - W * scale) / 2; offY = (ah * dpr - H * scale) / 2;
  setQuality(scale);
  return changed;
}
function transform() {
  if (rotated) g.setTransform(0, scale, -scale, 0, canvas.width - offY, offX);
  else g.setTransform(scale, 0, 0, scale, offX, offY);
}
function toStage(e: { clientX: number; clientY: number }) {
  const dpr = canvas.width / vw, x = e.clientX * dpr, y = e.clientY * dpr, cam = scene.camX;
  return rotated ? { x: (y - offX) / scale + cam, y: (canvas.width - offY - x) / scale } : { x: (x - offX) / scale + cam, y: (y - offY) / scale };
}
export function toScreen(x: number, y: number) {
  const dpr = canvas.width / vw; x -= scene.camX;
  return rotated ? { x: (canvas.width - offY - y * scale) / dpr, y: (x * scale + offX) / dpr } : { x: (x * scale + offX) / dpr, y: (y * scale + offY) / dpr };
}

// ---- Navigation med iris-overgang ----
type Make = () => Scene;
export let scene: Scene;
let make: Make, iris = 1, irisX = 0, irisY = 0, going: Make | null = null, irisColor = '#b9a3f0';
export function go(m: Make, x = W / 2, y = H / 2, color = '#b9a3f0') {
  if (going) return;
  going = m; irisX = x; irisY = y; irisColor = color; sfx.whoosh();
}
export const busy = () => !!going || iris < 0.6;
function swap(m: Make) {
  if (scene) { scene.alive = false; scene.leave(); }
  fx.clear(); clearSprites();
  make = m; scene = m(); scene.enter();
}
export function start(m: Make) { layout(); swap(m); requestAnimationFrame(frame); }

// ---- Løkken ----
let last = 0, errors = 0;
export const stats = { frames: 0, slow: 0, worst: 0, errors: [] as string[] };
function frame(now: number) {
  requestAnimationFrame(frame);
  const raw = now - last; last = now;
  if (document.hidden) return;
  const dt = Math.min(raw / 1000, 0.05) * speed;
  adapt(raw);
  if (layout() && !going) swap(make);
  const t0 = performance.now();
  try {
    if (going) { iris -= dt * 2.6; if (iris <= 0) { iris = 0; const m = going; going = null; swap(m); irisX = W / 2; irisY = H / 2; } }
    else if (iris < 1) iris = Math.min(1, iris + dt * 2.2);
    scene.step(dt); fx.step(dt); clock(dt);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#2e2450'; g.fillRect(0, 0, canvas.width, canvas.height);
    transform();
    if (offX > 1 || offY > 1) { g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); }
    scene.render(g); g.save(); g.translate(-scene.camX, 0); fx.render(g); g.restore();
    if (iris < 1) {
      const r = ease.inOut(clamp(iris)) * Math.hypot(W, H);
      g.fillStyle = irisColor; g.beginPath(); g.rect(-10, -10, W + 20, H + 20); g.arc(irisX, irisY, r, 0, TAU, true); g.fill();
    }
    if (offX > 1 || offY > 1) g.restore();
  } catch (e) {
    // En tegnefejl må aldrig efterlade barnet med en frossen skærm: log, og byg scenen igen.
    stats.errors.push(String((e as Error)?.stack ?? e)); console.error(e);
    if (++errors < 5) { going = null; iris = 1; g.reset?.(); swap(make); }
  }
  const cost = performance.now() - t0;
  stats.frames++; stats.worst = Math.max(stats.worst, cost); if (cost > 16) stats.slow++;
}

// ---- Tidsgrænse ----
let played = 0, lastPlay = Date.now(), onSleep: () => void = () => {};
export const setSleep = (f: () => void) => (onSleep = f);
export const resetTime = () => { played = 0; store.asleepAt = 0; save(); };
export const timeUp = () => store.limit > 0 && played >= store.limit * 60;
function clock(dt: number) {
  if (Date.now() - lastPlay > 45 * 60e3) played = 0; // lang pause = ny legetid
  lastPlay = Date.now();
  if (!store.asleepAt) played += dt;
}
/** Kaldes kun ved naturlige pauser, aldrig midt i en opgave. */
export function sleepIfTired() { if (!timeUp()) return false; onSleep(); return true; }

// ---- Fingre ----
const opt = { passive: false } as const;
const ids = new Set<number>();
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (busy()) return;
  ids.add(e.pointerId); try { canvas.setPointerCapture(e.pointerId); } catch { /* finger allerede løftet */ }
  const p = toStage(e); scene.down(e.pointerId, p.x, p.y);
}, opt);
canvas.addEventListener('pointermove', (e) => {
  if (!ids.has(e.pointerId)) return;
  // Sammenlagte punkter giver bløde streger ved hurtig tegning
  for (const c of e.getCoalescedEvents?.() ?? []) { const p = toStage(c); scene.rawMove(e.pointerId, p.x, p.y); }
  const p = toStage(e); scene.move(e.pointerId, p.x, p.y);
}, opt);
const end = (cancel: boolean) => (e: PointerEvent) => {
  unlock();
  if (!ids.delete(e.pointerId)) return;
  const p = toStage(e); scene.up(e.pointerId, p.x, p.y, cancel);
};
canvas.addEventListener('pointerup', end(false), opt);
canvas.addEventListener('pointercancel', end(true), opt);
canvas.addEventListener('touchend', unlock);
for (const t of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick', 'selectstart'] as const) {
  document.addEventListener(t, (e) => { if (e.cancelable && !(e.target as HTMLElement).closest?.('dialog')) e.preventDefault(); }, opt);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); for (const id of [...ids]) { ids.delete(id); scene.up(id, -9999, -9999, true); } save(); } });
export { music };
