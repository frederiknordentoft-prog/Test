// All sound is synthesised here. One context, one bus, one room.
// Everything is safe to call before unlock(): it then does nothing.

let ctx = null, bus = null, wet = null, noiseBuf = null, volume = 0.9;

function impulse(seconds, decay) {
  const n = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
  }
  return b;
}

/** Call on every touch. For a finger, iOS counts only the release (pointerup, touchend, click) as a gesture, and it suspends the context on interruptions. */
export function unlock() {
  if (!ctx) {
    const AC = self.AudioContext || self.webkitAudioContext;
    if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ctx = new AC({ latencyHint: 'interactive' });
    bus = ctx.createGain(); bus.gain.value = volume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.16;
    // Measured, the toys lay 15-20 dB below the speaking voice: too quiet for an iPad's speakers. Lift first, then catch the peaks.
    const lift = ctx.createGain(); lift.gain.value = 2.6;
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -5; limit.knee.value = 2; limit.ratio.value = 20; limit.attack.value = 0.001; limit.release.value = 0.08;
    const trim = ctx.createGain(); trim.gain.value = 0.8;
    bus.connect(lift).connect(comp).connect(limit).connect(trim).connect(ctx.destination);
    // The speaking voice and phone calls take the sound away on iOS. Take it back without waiting for a touch.
    ctx.onstatechange = () => { if (ctx.state !== 'running' && !document.hidden) setTimeout(wake, 150); };
    const rev = ctx.createConvolver(); rev.buffer = impulse(2.2, 3.2);
    wet = ctx.createGain(); wet.gain.value = 0.34;
    wet.connect(rev).connect(bus);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

/** Resumes what was already unlocked. */
export function wake() { if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); }
export function setVolume(v) { volume = v; if (bus) bus.gain.setTargetAtTime(v, ctx.currentTime, 0.03); }
export function suspend() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }

const live = () => ctx && ctx.state === 'running';
// Voices are capped: a cascade of 200 dominoes must not choke the audio thread.
let voices = 0;
const MAX = 40;

function out(pan, send) {
  const g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (p) { p.pan.value = Math.max(-1, Math.min(1, pan || 0)); g.connect(p); p.connect(bus); if (send) { const s = ctx.createGain(); s.gain.value = send; p.connect(s).connect(wet); } }
  else g.connect(bus);
  return g;
}

/** One enveloped partial. */
function partial(freq, peak, attack, decay, type, dest, t, glide) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * glide), t + decay);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  o.connect(g).connect(dest); o.start(t); o.stop(t + attack + decay + 0.03);
  voices++; o.onended = () => { voices--; };
}

function burst(peak, decay, freq, q, type, dest, t) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(Math.max(0.0002, peak), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  s.connect(f).connect(g).connect(dest); s.start(t, Math.random() * 1.5, decay + 0.05);
  voices++; s.onended = () => { voices--; };
}

/** Frequencies of a soft pentatonic scale. n may be any integer, also negative. 0 = C5-ish. */
export function note(n) {
  const s = [0, 2, 4, 7, 9], o = Math.floor(n / 5);
  return 523.25 * Math.pow(2, (s[((n % 5) + 5) % 5] + 12 * o) / 12);
}

/** Glass bead touched: clear, short ring. */
export function glass(freq = 1046, vel = 0.5, pan = 0) {
  if (!live() || voices > MAX) return;
  const t = ctx.currentTime, d = out(pan, 0.5), v = 0.16 * vel;
  partial(freq, v, 0.002, 0.55, 'sine', d, t);
  partial(freq * 2.76, v * 0.38, 0.001, 0.22, 'sine', d, t);
  partial(freq * 5.4, v * 0.16, 0.001, 0.08, 'sine', d, t);
}

/** Small hard wooden/stone click, as a domino. */
export function wood(freq = 900, vel = 0.5, pan = 0) {
  if (!live() || voices > MAX) return;
  const t = ctx.currentTime, d = out(pan, 0.18);
  partial(freq, 0.2 * vel, 0.001, 0.06, 'sine', d, t, 0.8);
  partial(freq * 2.3, 0.08 * vel, 0.001, 0.03, 'triangle', d, t);
  burst(0.16 * vel, 0.02, freq * 3, 1.2, 'bandpass', d, t);
}

/** Very short tick for touches and letters. */
export function tick(vel = 0.4, freq = 1800) {
  if (!live() || voices > MAX) return;
  const t = ctx.currentTime, d = out(0, 0.05);
  partial(freq, 0.07 * vel, 0.001, 0.03, 'sine', d, t, 0.7);
  burst(0.05 * vel, 0.012, 3600, 0.8, 'bandpass', d, t);
}

/** Warm soft bell with a long tail. For something that matters. */
export function bell(freq = 523, vel = 0.5, pan = 0, delay = 0) {
  if (!live() || voices > MAX) return;
  const t = ctx.currentTime + delay, d = out(pan, 0.9), v = 0.15 * vel;
  partial(freq, v, 0.004, 1.5, 'sine', d, t);
  partial(freq * 2, v * 0.5, 0.003, 0.9, 'sine', d, t);
  partial(freq * 3.01, v * 0.22, 0.002, 0.5, 'sine', d, t);
  partial(freq * 0.5, v * 0.4, 0.01, 1.1, 'sine', d, t);
}

/** Low soft thud. */
export function thud(vel = 0.5, freq = 120, pan = 0) {
  if (!live() || voices > MAX) return;
  const t = ctx.currentTime, d = out(pan, 0.1);
  partial(freq, 0.35 * vel, 0.003, 0.16, 'sine', d, t, 0.45);
  burst(0.05 * vel, 0.05, 400, 0.7, 'lowpass', d, t);
}

/** A drop falling in water: a round tone that bends upwards. */
export function bloop(freq = 420, vel = 0.5, pan = 0) {
  if (!live() || voices > MAX) return;
  const t = ctx.currentTime, d = out(pan, 0.45);
  partial(freq, 0.3 * vel, 0.004, 0.13, 'sine', d, t, 2.3);
  partial(freq * 1.9, 0.09 * vel, 0.003, 0.07, 'sine', d, t + 0.05, 1.8);
}

/** Air moving: transitions. */
export function whoosh(vel = 0.4, seconds = 0.5, up = true) {
  if (!live()) return;
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 0.9;
  f.frequency.setValueAtTime(up ? 300 : 1600, t); f.frequency.exponentialRampToValueAtTime(up ? 1600 : 260, t + seconds);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11 * vel, t + seconds * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  s.connect(f).connect(g).connect(out(0, 0.3)); s.start(t, Math.random()); s.stop(t + seconds + 0.05);
}

/**
 * A continuous texture (sand, water, silk) whose loudness and brightness follow the hand.
 * const h = hiss(); h.set(level 0..1, freqHz, pan -1..1); h.stop();
 */
export function hiss({ type = 'bandpass', q = 0.7, freq = 3000 } = {}) {
  if (!ctx) return { set() {}, stop() {} };
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), d = out(0, 0.12);
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.value = freq; g.gain.value = 0;
  s.connect(f).connect(g).connect(d); s.start();
  return {
    set(level, hz) {
      const t = ctx.currentTime;
      g.gain.setTargetAtTime(Math.max(0, Math.min(1, level)) * 0.22, t, 0.04);
      if (hz) f.frequency.setTargetAtTime(hz, t, 0.05);
    },
    stop() { const t = ctx.currentTime; g.gain.setTargetAtTime(0, t, 0.06); try { s.stop(t + 0.5); } catch {} },
  };
}

/**
 * A continuous soft chord that swells with the hand.
 * const p = pad([freqs]); p.set(level 0..1, brightness 0..1); p.stop();
 */
export function pad(freqs = [196, 293.7, 392, 493.9]) {
  if (!ctx) return { set() {}, stop() {} };
  const f = ctx.createBiquadFilter(), g = ctx.createGain(), d = out(0, 0.8), os = [];
  f.type = 'lowpass'; f.frequency.value = 500; f.Q.value = 0.4; g.gain.value = 0;
  for (const hz of freqs) for (const det of [-5, 5]) {
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = hz; o.detune.value = det; og.gain.value = 0.5 / freqs.length;
    o.connect(og).connect(f); o.start(); os.push(o);
  }
  f.connect(g).connect(d);
  return {
    set(level, bright = 0.3) {
      const t = ctx.currentTime;
      g.gain.setTargetAtTime(Math.max(0, Math.min(1, level)) * 0.2, t, 0.18);
      f.frequency.setTargetAtTime(300 + bright * 2600, t, 0.15);
    },
    stop() { const t = ctx.currentTime; g.gain.setTargetAtTime(0, t, 0.25); for (const o of os) try { o.stop(t + 1.5); } catch {} },
  };
}

/** For toys that need their own graph. null until unlocked. */
export const raw = () => (ctx ? { ctx, bus, wet, noise: noiseBuf } : null);
