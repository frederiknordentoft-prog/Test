// Somebody reads aloud: recorded lines where there are any, otherwise the voice of the device.
type Index = { linjer: Record<string, number>; ord: Record<string, string> };
const found = import.meta.glob<Index>('../../data/stemme.json', { eager: true, import: 'default' }), index: Index = Object.values(found)[0] ?? { linjer: {}, ord: {} };
const base = './stemme/';
let ctx: AudioContext | null = null, playing: AudioBufferSourceNode | null = null, turn = 0;
export let volume = 1; export const setVolume = (v: number) => { volume = v; if (!v) hush(); };
export function hush() { turn++; try { playing?.stop(); } catch { /* not begun */ } playing = null; try { speechSynthesis?.cancel(); } catch { /* none here */ } }
const kept = new Map<string, Promise<AudioBuffer | null>>();
/** Through the same way as all other sound: a page read from the cache plays too, and the next line needs no new touch. */
function load(src: string): Promise<AudioBuffer | null> {
  let b = kept.get(src); if (!b) { b = fetch(src).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((x) => ctx!.decodeAudioData(x)).catch(() => { kept.delete(src); return null; }); kept.set(src, b); if (kept.size > 40) kept.delete(kept.keys().next().value!); }
  return b;
}
/** Has to be called in the touch itself. */
function wake() { try { ctx ??= new AudioContext(); if (ctx.state !== 'running') void ctx.resume().catch(() => {}); } catch { ctx = null; } }
async function clip(src: string, me: number): Promise<boolean> {
  if (!ctx) return false; const b = await load(src); if (!b) return false; if (me !== turn) return true; const c = ctx;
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
export async function say(word: string) { hush(); if (!volume) return; wake(); const me = turn, f = index.ord[word.toLowerCase()]; if (!f || !(await clip(`${base}ord/${f}.m4a`, me))) { if (me === turn) await device(word.toLowerCase(), 0.75); } }
/** A whole page, line by line. */
export async function readAloud(key: string, lines: readonly string[], on: (i: number) => void): Promise<void> {
  hush(); wake(); const me = turn, src = (i: number) => `${key}-${i + 1}` in index.linjer ? `${base}${key}-${i + 1}.m4a` : null;
  for (let i = 0; i < lines.length; i++) {
    on(i); const f = src(i), next = src(i + 1); if (next && ctx) void load(next);
    if (!f || !(await clip(f, me))) { if (me !== turn) return; await device(lines[i]!.replace('–', ''), 0.85); }
    if (me !== turn) return; await new Promise((r) => setTimeout(r, 320)); if (me !== turn) return;
  }
  on(-1);
}
