// Somebody reads aloud: recorded lines where there are any, otherwise the voice of the device.
type Index = { linjer: Record<string, [start: number, length: number]> };
const found = import.meta.glob<Index>('../../data/stemme.json', { eager: true, import: 'default' }), index: Index = Object.values(found)[0] ?? { linjer: {} };
const base = './stemme/';
let ctx: AudioContext | null = null, playing: AudioBufferSourceNode | null = null, turn = 0;
export let volume = 1; export const setVolume = (v: number) => { volume = v; if (!v) hush(); };
export function hush() { turn++; try { playing?.stop(); } catch { /* not begun */ } playing = null; try { speechSynthesis?.cancel(); } catch { /* none here */ } }
const packs = new Map<string, Promise<ArrayBuffer>>(), kept = new Map<string, Promise<AudioBuffer | null>>();
/** All lines of a story lie in one file (tools/stemme/pak.mjs). Asked for when the book opens, so the voice is there when it is wanted. */
export function fetchVoice(book: string): Promise<ArrayBuffer> {
  let p = packs.get(book); if (!p) { p = fetch(`${base}${book}.bin`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText)))); p.catch(() => packs.delete(book)); packs.clear(); packs.set(book, p); } return p;
}
/** Through the same way as all other sound: a page read from the cache plays too, and the next line needs no new touch. */
function load(key: string): Promise<AudioBuffer | null> {
  let b = kept.get(key); if (!b) { const [a, n] = index.linjer[key]!; b = fetchVoice(key.split('-')[0]!).then((x) => ctx!.decodeAudioData(x.slice(a, a + n))).catch(() => { kept.delete(key); return null; }); kept.set(key, b); if (kept.size > 40) kept.delete(kept.keys().next().value!); }
  return b;
}
/** Has to be called in the touch itself. */
function wake() { try { ctx ??= new AudioContext(); if (ctx.state !== 'running') void ctx.resume().catch(() => {}); } catch { ctx = null; } }
async function clip(key: string, me: number): Promise<boolean> {
  if (!ctx) return false; const b = await load(key); if (!b) return false; if (me !== turn) return true; const c = ctx;
  return new Promise((done) => { const n = c.createBufferSource(); playing = n; n.buffer = b; n.connect(c.destination); const end = () => { clearTimeout(t); done(true); }, t = setTimeout(end, b.duration * 1000 + 1200); n.onended = end; n.start(); });
}
function device(text: string, rate: number): Promise<void> {
  return new Promise((done) => {
    if (!('speechSynthesis' in window)) { done(); return; }
    const u = new SpeechSynthesisUtterance(text), all = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('da'));
    u.lang = 'da-DK'; u.rate = rate; if (all[0]) u.voice = all.find((v) => /enhanced|premium|udvidet/i.test(v.name)) ?? all[0];
    const end = () => { clearTimeout(t); done(); }, t = setTimeout(end, 900 + text.length * 160); u.onend = u.onerror = end; speechSynthesis.speak(u);
  });
}
/** One word by itself. */
export async function say(word: string) { hush(); if (!volume) return; wake(); await device(word.toLowerCase(), 0.75); }
/** A whole page, line by line. */
export async function readAloud(key: string, lines: readonly string[], on: (i: number) => void): Promise<void> {
  hush(); wake(); const me = turn, src = (i: number) => `${key}-${i + 1}` in index.linjer ? `${key}-${i + 1}` : null;
  for (let i = 0; i < lines.length; i++) {
    on(i); const f = src(i), next = src(i + 1); if (next && ctx) void load(next);
    if (!f || !(await clip(f, me))) { if (me !== turn) return; await device(lines[i]!.replace('–', ''), 0.85); }
    if (me !== turn) return; await new Promise((r) => setTimeout(r, 320)); if (me !== turn) return;
  }
  on(-1);
}
