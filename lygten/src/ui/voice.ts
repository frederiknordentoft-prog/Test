// Somebody reads aloud: recorded lines where there are any, otherwise the voice of the device.
type Index = { linjer: Record<string, number>; ord: Record<string, string> };
const found = import.meta.glob<Index>('../../data/stemme.json', { eager: true, import: 'default' }), index: Index = Object.values(found)[0] ?? { linjer: {}, ord: {} };
const base = './stemme/';
let player: HTMLAudioElement | null = null, turn = 0;
export let volume = 1; export const setVolume = (v: number) => { volume = v; };
export function hush() { turn++; if (player) { player.pause(); player = null; } try { speechSynthesis?.cancel(); } catch { /* none here */ } }
function clip(src: string): Promise<boolean> {
  return new Promise((done) => { const a = (player = new Audio(src)); a.volume = volume ? 1 : 0; a.onended = () => done(true); a.onerror = () => done(false); a.onpause = () => done(true); a.play().catch(() => done(false)); });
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
export async function say(word: string) { hush(); const f = index.ord[word.toLowerCase()]; if (!f || !(await clip(`${base}ord/${f}.m4a`))) await device(word.toLowerCase(), 0.75); }
/** A whole page, line by line. */
export async function readAloud(key: string, lines: readonly string[], on: (i: number) => void): Promise<void> {
  hush(); const me = turn;
  for (let i = 0; i < lines.length; i++) { if (me !== turn) return; on(i); const k = `${key}-${i + 1}`; if (!(k in index.linjer) || !(await clip(`${base}${k}.m4a`))) { if (me !== turn) return; await device(lines[i]!.replace('–', ''), 0.85); } if (me !== turn) return; await new Promise((r) => setTimeout(r, 260)); }
  if (me === turn) on(-1);
}
