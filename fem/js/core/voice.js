// The Danish voice that lives on the device. iPad always has one; better ones can be downloaded in Settings.
import { S } from './store.js';
const synth = self.speechSynthesis;
const score = (v) => (/premium/i.test(v.voiceURI + v.name) ? 3 : /enhanced|forbedret/i.test(v.voiceURI + v.name) ? 2 : 1) + (v.localService ? 0.5 : 0);
export const danish = () => (synth ? synth.getVoices().filter((v) => /^da([-_]|$)/i.test(v.lang)).sort((a, b) => score(b) - score(a)) : []);
export const canSpeak = () => danish().length > 0;
if (synth) { synth.getVoices(); synth.addEventListener?.('voiceschanged', () => {}); }

let primed = false, current = 0;
/** iOS only lets speech start later if something was spoken inside a touch. */
export function prime() {
  if (primed || !synth) return;
  // Dropped silently when the event is not a gesture in WebKit's eyes, so only count it when the engine took it.
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'da-DK'; synth.speak(u); primed = synth.speaking || synth.pending; } catch {}
}
export function speak(text, rate = S.set.rate) {
  const v = danish(); if (!v.length) return Promise.resolve(false);
  const me = ++current;
  return new Promise((ok) => {
    let over = false; const done = (r) => { if (!over) { over = true; clearTimeout(t); ok(r); } };
    const t = setTimeout(() => done(false), 1600 + text.length * 140);
    const go = () => {
      if (me !== current) return done(false);
      const u = new SpeechSynthesisUtterance(text);
      u.voice = v.find((x) => x.voiceURI === S.set.voice) || v[0]; u.lang = u.voice.lang; u.rate = rate; u.volume = 1;
      u.onend = () => done(true); u.onerror = () => done(false);
      speak.keep = u; // Safari drops utterances nobody holds on to, and then onend never comes
      try { synth.speak(u); } catch { done(false); }
    };
    if (synth.speaking || synth.pending) { synth.cancel(); setTimeout(go, 60); } else go();
  });
}
export function hush() { current++; try { synth?.cancel(); } catch {} }
