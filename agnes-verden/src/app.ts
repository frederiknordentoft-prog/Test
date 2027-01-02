import { Scene, type G } from './engine/scene';
import { fx, starPath } from './engine/particles';
import { TAU, clamp, ease, mix } from './engine/util';
import { hush, music, sfx, setTimeScale, unlock } from './engine/audio';
import { clearSprites, nextFrame, setPace, setQuality } from './art/kit';
import { save, store } from './store';

/** Skærmen: højden er altid ca. 820 enheder; bredden følger iPad'ens format. */
const canvas = document.getElementById('c') as HTMLCanvasElement;
const g = canvas.getContext('2d', { alpha: false }) as G;
const MIN_W = 1080, MIN_H = 800;
let scale = 1, rotated = false, W = 1180, H = 820, offX = 0, offY = 0;
export let speed = 1;
export const setSpeed = (v: number) => { speed = v; setTimeScale(v); };
/** Målet for den næste scene. Den, der er i gang, beholder sit eget mål, også når vinduet skifter størrelse. */
let nextW = W, nextH = H;
export const size = () => ({ w: nextW, h: nextH });

let vw = 0, vh = 0;
/** Ældre iPads: hakker det, sænkes opløsningen én gang. Hjælper det ikke (fx strømbesparelse = fast 30 Hz), sættes den tilbage. */
let sharp = 2, pace = 16, paceT = 0, before = 0, tried = 0, calm = 0;
function adapt(raw: number) {
  // Et enkelt langt billede eller en scene, der lige er bygget, siger ikke noget om iPad'en
  if (raw > 100 || performance.now() < calm) return; pace += (raw - pace) * 0.03; paceT += raw; setPace(pace > 21 ? 3 : 2);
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
  const cw = Math.round(w * dpr), ch = Math.round(h * dpr); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  let s = Math.min(aw / MIN_W, ah / MIN_H);
  nextW = Math.min(aw / s, 1330); nextH = Math.min(ah / s, 860); W = scene?.w ?? nextW; H = scene?.h ?? nextH;
  const changed = Math.abs(nextW - W) > 2 || Math.abs(nextH - H) > 2; if (changed) s = Math.min(aw / W, ah / H); else { W = nextW; H = nextH; }
  scale = s * dpr;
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

// ---- Navigation: papirklip-iris, og ind gennem glaskuglen til Legelandet ----
type Make = () => Scene;
export let scene: Scene;
/** Vejen til den næste scene. (x, y) = det, barnet trykkede på, r = glaskuglens radius. glas = gennem kuglen, snap = det sted, hun kom fra. */
interface Way { make: Make; next: Scene; x: number; y: number; r: number; color: string; glas: boolean; snap: HTMLCanvasElement | null; tones: string[] }
let make: Make, iris = 1, way: Way | null = null, going = false;
const PUSH = 1.4;
/** r = 0: skift i samme billede uden overgang (bag et fortæppe). */
export function go(m: Make, x = W / 2, y = H / 2, color = '#ff8fba', r = 78) {
  if (going) return;
  // Scenen laves nu, men begynder først ved skiftet: så den er klar, når papiret lukker
  const next = m(); going = true; way = { make: m, next, x, y, r, color, glas: false, snap: null, tones: [mix(color, '#fffaf0', 0.55), mix(color, '#fffaf0', 0.2), color] };
  if (r) sfx.whoosh(); else iris = 0;
}
export const busy = () => going || iris < 0.6;
function swap(m: Make, next = m(), keep = false) {
  if (scene) { scene.alive = false; scene.leave(); }
  if (!keep) fx.clear();
  clearSprites(); make = m; scene = next; vw = 0; layout(); calm = performance.now() + 2500; scene.enter();
}
/** Slut på overgangen. Safari frigiver først lærredet, når det er tomt. */
function arrive() { if (way?.snap) way.snap.width = way.snap.height = 0; way = null; going = false; iris = 1; }
function travel(dt: number) {
  const v = way!;
  if (!going) { iris += dt * (v.glas ? 1.35 : 2.2); if (iris >= 1) arrive(); return; }
  iris -= dt * (v.glas ? 3 : 2.6); if (iris > 0) return;
  iris = 0; going = false;
  if (v.glas) { const c = (v.snap = document.createElement('canvas')); c.width = Math.ceil(canvas.width * 0.6); c.height = Math.ceil(canvas.height * 0.6); c.getContext('2d')!.drawImage(canvas, 0, 0, c.width, c.height); }
  swap(v.make, v.next.w === nextW && v.next.h === nextH ? v.next : undefined, !v.r);
  if (!v.r) arrive(); else if (!v.glas) { v.x = W / 2; v.y = H / 2; }
}
/** Tegner scenen skaleret om (x, y). */
function world(k = 1, x = 0, y = 0) { g.save(); if (k !== 1) { g.translate(x, y); g.scale(k, k); g.translate(-x, -y); } scene.render(g); g.save(); g.translate(-scene.camX, 0); fx.render(g); g.restore(); g.restore(); }
/** Snetågen i glaskuglen: lys i midten, med stjerner, der hvirvler. Dækker det øjeblik, hvor rummet bygges. */
function mist(x: number, y: number, r: number, a: number) {
  if (a <= 0) return; const t = way!.tones, q = g.createRadialGradient(x, y - r * 0.2, 0, x, y, r); q.addColorStop(0, '#ffffff'); q.addColorStop(0.55, t[0]); q.addColorStop(1, t[1]);
  g.save(); g.globalAlpha = Math.min(1, a); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  for (let i = 0; i < 14; i++) { const b = i * 2.4 + iris * (i % 2 ? 3 : 2), d = r * (0.25 + ((i * 0.618) % 1) * 0.6); g.save(); g.translate(x + Math.cos(b) * d, y + Math.sin(b) * d); g.rotate(b); g.fillStyle = i % 3 ? '#ffffff' : t[2]; starPath(g, r * (0.045 + (i % 4) * 0.014), 0.5); g.fill(); g.restore(); }
  g.restore();
}
function passage() {
  const v = way!, { x, y } = v, far = Math.hypot(W, H);
  if (v.glas) {
    if (going) { const k = ease.inOut(1 - iris), z = 1 + (PUSH - 1) * k; world(z, x, y); mist(x, y, v.r * z, k); return; }
    // Hun er på vej ind: det gamle sted glider forbi, og den lille verden i kuglen vokser til fuld størrelse
    const k = clamp(iris), e = ease.inOut(k), R = v.r * PUSH + (far - v.r * PUSH) * e ** 1.5, z = 1 + e * 2.4, p = rotated ? [canvas.width - offY - y * scale, x * scale + offX] : [x * scale + offX, y * scale + offY], s = Math.min(1, (R * 1.02) / Math.max(60, Math.min(x, W - x, y, H - y)));
    g.save(); g.setTransform(z, 0, 0, z, p[0] * (1 - z), p[1] * (1 - z)); g.drawImage(v.snap!, 0, 0, canvas.width, canvas.height); g.restore();
    // s: lige netop så lille, at rummets kant aldrig ses inde i kuglen
    g.save(); g.beginPath(); g.arc(x, y, R, 0, TAU); g.clip(); world(s, x, y); g.restore();
    mist(x, y, R, 1 - k * 2.6);
    if (R < far * 0.9) { g.save(); g.globalAlpha = clamp((1 - k) * 2); g.lineCap = 'round'; g.strokeStyle = '#ffffff'; g.lineWidth = 7 + R * 0.03; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke(); g.globalAlpha *= 0.65; g.lineWidth = 6 + R * 0.05; g.beginPath(); g.arc(x, y, R * 0.86, Math.PI * 1.1, Math.PI * 1.38); g.stroke(); g.restore(); }
    return;
  }
  // Tre lag udklippet papir med tunget kant
  const k = clamp(iris) ** 1.35, z = 1 + (1 - k) * 0.06, R = k * (far + 100) - 96; world(z, x, y);
  for (let i = 0; i < 3; i++) {
    const r = Math.max(0, R + i * 46), n = 16, a0 = iris * (i % 2 ? -0.7 : 0.7), b = r * Math.sin(Math.PI / n);
    g.fillStyle = v.tones[i]; g.beginPath(); g.rect(-10, -10, W + 20, H + 20);
    if (r > 2) { const q = r * Math.cos(Math.PI / n); g.moveTo(x + Math.cos(a0 - Math.PI / n) * r, y + Math.sin(a0 - Math.PI / n) * r); for (let j = 0; j < n; j++) { const a = a0 + (j / n) * TAU; g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, b, a - Math.PI / 2, a + Math.PI / 2); } g.closePath(); }
    g.fill('evenodd');
  }
  g.fillStyle = v.tones[1]; for (let i = 0; i < 26; i++) { const sx = ((i * 0.7549) % 1) * W, sy = ((i * 0.5698 + 0.07) % 1) * H; if (Math.hypot(sx - x, sy - y) < R + 92 + 40) continue; g.save(); g.translate(sx, sy); g.rotate(i + iris); starPath(g, 12 + (i % 3) * 5, 0.5); g.fill(); g.restore(); }
}
export function start(m: Make) { layout(); swap(m); requestAnimationFrame(frame); }

// ---- Løkken ----
let last = 0, errors = 0, lastError = 0, grown = 0, home: Make | null = null;
/** Hertil flygter appen, hvis en scene bliver ved med at fejle. */
export const setHome = (m: Make) => (home = m);
export const stats = { frames: 0, slow: 0, worst: 0, errors: [] as string[] };
function frame(now: number) {
  requestAnimationFrame(frame);
  const raw = now - last; last = now;
  if (document.hidden) return;
  const dt = Math.min(raw / 1000, 0.05) * speed;
  adapt(raw);
  nextFrame();
  // Ny vinduesstørrelse: scenen skaleres, så et spil aldrig begynder forfra. Titel, hub og søvn bygges om, når målet står stille.
  if (layout() && !going) grown = now + 300;
  if (grown && now > grown && !way) { grown = 0; if (['title', 'hub', 'sleep', 'bog'].includes(scene.name)) swap(make); }
  const t0 = performance.now();
  try {
    if (way) travel(dt);
    scene.step(dt); fx.step(dt); clock(dt);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#2e2450'; g.fillRect(0, 0, canvas.width, canvas.height);
    transform();
    if (offX > 1 || offY > 1) { g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); }
    if (way) passage(); else world();
    if (offX > 1 || offY > 1) g.restore();
  } catch (e) {
    // En tegnefejl må aldrig efterlade barnet med en frossen skærm: log, og byg scenen igen.
    stats.errors.push(String((e as Error)?.stack ?? e)); console.error(e);
    if (now - lastError > 8000) errors = 0; lastError = now;
    canvas.width = canvas.width; scene.bevar(); arrive(); // nulstiller også et glemt clip
    if (++errors < 4) swap(make); else if (errors < 8 && home) swap(home);
  }
  const cost = performance.now() - t0;
  stats.frames++; stats.worst = Math.max(stats.worst, cost); if (cost > 16) stats.slow++;
}

// ---- Tidsgrænse ----
// Den brugte tid gemmes hvert halve minut, så en genstart ikke giver ny legetid
let played = Date.now() - store.spillet.at < 45 * 60e3 ? store.spillet.sek : 0, lastPlay = Date.now(), onSleep: () => void = () => {};
export const setSleep = (f: () => void) => (onSleep = f);
export const resetTime = () => { played = 0; store.asleepAt = 0; store.spillet = { sek: 0, at: 0 }; save(); };
export const timeUp = () => store.limit > 0 && played >= store.limit * 60;
function clock(dt: number) {
  if (Date.now() - lastPlay > 45 * 60e3) played = 0; // lang pause = ny legetid
  lastPlay = Date.now();
  if (!store.asleepAt) played += dt;
  if (store.limit && Math.abs(played - store.spillet.sek) > 30) { store.spillet = { sek: Math.round(played), at: Date.now() }; save(); }
}
/** Til steder uden runder: sandt, når tiden er gået, og hånden har hvilet lidt. Så stopper det aldrig midt i en streg. */
export const traet = (s: Scene) => timeUp() && !s.drags.size && s.t - (s.finger?.t ?? 0) > 12;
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
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); for (const id of [...ids]) { ids.delete(id); scene.up(id, -9999, -9999, true); } save(); } else if (scene?.foraeldet && !way) swap(make); });
export { music };
