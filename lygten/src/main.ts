import './ui/style.css';
import { startLoop, STEP } from './core/loop';
import { viewSize, watchScreen } from './core/screen';
import type { Quality } from './core/types';
import { prepare } from './stage/prepare';
import { Theatre } from './stage/theatre';
import { reddet } from './stories/reddet';
import { BOOKS, type Book } from './ui/books';
import { backCover, home, settingsSheet, theEnd } from './ui/home';
import { nextBook, Reader } from './ui/reader';
import { sound } from './ui/sound';
import { save, saved } from './ui/store';
import { setVolume } from './ui/voice';
import { line } from './ui/words';

const canvas = document.querySelector<HTMLCanvasElement>('#billede')!, ui = document.querySelector<HTMLElement>('#bog')!;
// The safe areas as numbers, for what is laid out by hand.
const probe = document.createElement('style'); probe.textContent = ':root{--st:env(safe-area-inset-top,0px);--sr:env(safe-area-inset-right,0px);--sb:env(safe-area-inset-bottom,0px);--sl:env(safe-area-inset-left,0px)}'; document.head.append(probe);
const th = new Theatre(canvas);
th.f.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
th.onCue = (n, g, p) => sound.cue(n, g, p); th.onStep = (w, k) => sound.step(w, k);
let reader: Reader | null = null, shelf: HTMLElement | null = null, sheet: HTMLElement | null = null;

const settle = () => {
  const s = saved.settings, r = document.documentElement; r.classList.toggle('aften', s.evening); th.page = s.evening ? [0.102, 0.114, 0.161] : [0.957, 0.933, 0.875];
  document.querySelector('meta[name=theme-color]')!.setAttribute('content', s.evening ? '#1A1D29' : '#F4EEDF'); sound.volume(s.sound); setVolume(s.sound); reader?.layout();
};
const drop = () => { sheet?.remove(); sheet = null; }, lay = (e: HTMLElement) => { drop(); sheet = e; ui.append(e); }, settings = () => { sound.ui('tryk'); lay(settingsSheet(() => { settle(); size(); }, drop)); };
function size() {
  const { w, h, dpr } = viewSize(); th.resize(w, h, dpr); canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
  if (reader) reader.layout(); else { const k = shelf?.querySelector('.hylde')?.getBoundingClientRect(), low = k && k.height ? k.top - 6 : h * 0.55; th.view = { x: 0, y: 0, w, h: Math.max(120, Math.min(h * 0.72, low)), bleed: [90, 90, 90, 0] }; }
}
const HOME = 'hjem';
async function goHome() {
  reddet.clear(); for (const n of BOOKS) if (saved.done[n.nr]) reddet.add(n.nr);
  reader?.close(); reader = null; drop(); shelf?.remove(); shelf = home((b) => { lay(backCover(b, (p) => { void begin(b, p); }, drop)); void prepare(`${b.nr}${b.sider[saved.mark[b.nr] ?? 0]!.sted[0]}`); }, settings); ui.append(shelf); size(); sound.reading(false); 
  const r = await prepare(HOME); if (reader) return; sound.scene({ beds: r.def.sound ?? [], music: r.def.music ?? null }); th.open(r.def, r.baked, 0, true, false); size();
}
async function begin(b: Book, page: number) {
  sound.ui('bog'); drop(); shelf?.remove(); shelf = null; reader?.close();
  reader = new Reader(th, b, page, { close: () => { void goHome(); }, settings, end: () => {
    saved.done[b.nr] = (saved.done[b.nr] ?? 0) + 1; saved.mark[b.nr] = 0; save(); const n = nextBook(b);
    lay(theEnd(b, n, { again: () => { void begin(b, 0); }, home: () => { void goHome(); }, next: (q) => { void begin(q, 0); } }));
  } });
  ui.append(reader.root); size();
}

watchScreen(canvas); addEventListener('resize', size);
addEventListener('pointerdown', () => sound.unlock(), { capture: true, passive: true });
window.addEventListener('keydown', (e: KeyboardEvent) => { if (e.key === 'Escape') { if (sheet) drop(); else if (reader) void goHome(); } if (!reader || sheet) return; if (['ArrowRight', ' ', 'Enter'].includes(e.key) && !(e.target as HTMLElement).closest('button')) { e.preventDefault(); reader.press(); } });
document.addEventListener('visibilitychange', () => (document.hidden ? sound.suspend() : sound.resume()));
for (const t of ['gesturestart', 'dblclick'] as const) document.addEventListener(t, (e) => e.preventDefault());
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => location.reload(), 400); });

// Slower machines paint fewer points; nothing else changes.
let slow = 0, quick = 0;
startLoop(() => { th.update(STEP); reader?.tick(); }, (_a, dt) => {
  th.render(); if (dt > 1 / 40) slow++; else quick++;
  if (slow + quick >= 120) { if (slow > 50 && th.f.quality > 0 && !document.hidden) th.f.quality = (th.f.quality - 1) as Quality; slow = quick = 0; }
});
settle(); void document.fonts.ready.then(size); void goHome();
// For the tools.
Object.assign(window, { lygten: { th, line, books: BOOKS, begin, goHome, saved, get reader() { return reader; } } });
// A newer book takes over while nobody is reading.
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => {
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reader) location.reload(); });
  navigator.serviceWorker.register('./sw.js').then((r) => { if (!reader) r.waiting?.postMessage('begin'); }).catch(() => {});
});
