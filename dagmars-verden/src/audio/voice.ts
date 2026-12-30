// A creature's voice, read from its shape: big bodies are deep, long legs draw the tones out, many legs click.
import { clamp, lerp, smooth } from '../core/math';
import { hash, rng } from '../core/rng';
import type { Abilities, Personality, Rig } from '../core/types';
import type { AudioApi, Voice } from './api';
import { between, clean, level, mono, seconds, strike, Svf, SR, wander, white, type Clip } from './dsp';

export type Mood = Parameters<AudioApi['speak']>[1];
export const MOODS: readonly Mood[] = ['wake', 'touch', 'curious', 'effort', 'happy', 'worry'];
export const VOICE_TAKES = 2;

export function voiceOf(rig: Rig, a: Abilities, p: Personality): Voice {
  const legs = rig.limbs.filter((l) => l.kind === 'leg'), reach = legs.length ? legs.reduce((s, l) => s + l.length, 0) / legs.length : 0;
  const size = Math.sqrt(Math.max(0.2, rig.area)), tall = rig.bounds.h / Math.max(0.5, rig.bounds.w);
  const wings = rig.limbs.some((l) => l.kind === 'wing');
  const id = [rig.area, rig.bounds.w, rig.bounds.h, rig.torso.r, reach, rig.limbs.length, a.mass, p.seed].map((v) => v.toFixed(3)).join('|');
  return {
    pitch: clamp(560 * (size / 2) ** -1.05 * lerp(0.86, 1.2, p.nervous) * (wings ? 1.15 : 1), 82, 780),
    length: clamp(0.7 + 0.2 * reach + 0.25 * p.lazy + (rig.locomotion === 'slither' ? 0.35 : 0), 0.65, 2.3),
    formant: clamp(1.75 * Math.max(0.35, rig.torso.r) ** -0.42 * clamp(tall, 0.6, 1.8) ** -0.18, 0.62, 2.1),
    roughness: clamp(0.08 + 0.45 * p.heavy + 0.16 * Math.log2(Math.max(1, a.density)) + (rig.locomotion === 'hop' ? 0.12 : 0), 0.05, 0.85),
    clicks: legs.length >= 4 ? Math.min(26, 5 + legs.length * 1.8) : 0,
    seed: hash(id),
  };
}

/** One syllable: seconds, pitch at start/middle/end (x base), vowel at start/end (index into VOWELS), loudness, silence after. */
type Syl = readonly [dur: number, p0: number, p1: number, p2: number, v0: number, v1: number, amp: number, gap: number];
// Closed hum, u, o, a, e: first three formants of a throat about the size of a cat's.
const VOWELS = [[300, 900, 2300], [420, 980, 2500], [610, 1150, 2600], [930, 1550, 2900], [640, 2150, 3200]] as const;
const CALL: Record<Mood, readonly Syl[]> = {
  wake: [[0.3, 0.72, 0.78, 0.9, 0, 1, 0.6, 0.05], [0.42, 0.86, 1.22, 1.06, 1, 3.4, 1, 0]],
  touch: [[0.13, 1.1, 1.5, 1.32, 1.4, 3, 1, 0.045], [0.17, 1.18, 1.1, 0.92, 2, 0, 0.6, 0]],
  curious: [[0.15, 0.95, 1.0, 1.06, 0, 1.5, 0.7, 0.09], [0.3, 1.0, 1.2, 1.66, 1, 3.8, 1, 0]],
  effort: [[0.2, 0.86, 0.98, 0.76, 2.6, 0.6, 1, 0]],
  happy: [[0.1, 1.15, 1.42, 1.3, 1.5, 3.4, 0.85, 0.04], [0.09, 1.3, 1.6, 1.46, 2, 4, 0.9, 0.045], [0.24, 1.45, 1.78, 1.18, 2.4, 0.8, 1, 0]],
  worry: [[0.24, 1.2, 1.16, 1.0, 1.6, 0.4, 0.8, 0.08], [0.36, 1.08, 1.0, 0.78, 1.2, 0, 0.75, 0]],
};
const DB: Record<Mood, number> = { wake: -25, touch: -27, curious: -28, effort: -28, happy: -26, worry: -29 };
const vowel = (v: number, k: 0 | 1 | 2) => { const i = clamp(Math.floor(v), 0, 3); return lerp(VOWELS[i]![k], VOWELS[i + 1]![k], clamp(v - i, 0, 1)); };

export function renderVoice(v: Voice, mood: Mood, take: number): Clip {
  const r = rng(hash(`${v.seed}/${mood}/${take}`)), id = rng(v.seed);
  // Traits of the individual, the same in every call it ever makes.
  const ratio = [1, 1, 2, 0.5][Math.floor(id() * 4)]!, index = between(id, 1.3, 2.8), trill = between(id, 17, 31), trillA = id() < 0.4 ? between(id, 0.3, 0.75) : 0;
  const breath = between(id, 0.08, 0.24), bias = between(id, -0.5, 0.5), lilt = between(id, 0.9, 1.2), quaver = between(id, 0.004, 0.03), quaverHz = between(id, 4.5, 8), cracks = id() < 0.35;
  const detail = between(r, 0.95, 1.06);
  // Moods with short syllables stretch less, or a long-legged creature could never be startled.
  const syl = CALL[mood], stretch = v.length ** (mood === 'touch' || mood === 'effort' || mood === 'happy' ? 0.55 : 1);
  const total = syl.reduce((s, y) => s + (y[0] + y[7]) * stretch, 0), out = seconds(total + 0.22);
  const f = [new Svf(SR), new Svf(SR), new Svf(SR)] as const, lips = new Svf(SR, 1000, 0.7), jit = wander(r, 11), drift = wander(r, 3.5), flutter = wander(r, 38), gust = wander(r, 20);
  let t0 = 0.004, ph = 0, sub = 0, glide = -1;
  for (const [d, p0, p1, p2, v0, v1, amp, gap] of syl) {
    const dur = d * stretch, n = Math.round(dur * SR), at = Math.round(t0 * SR), att = Math.min(0.04, dur * 0.22), peak = between(r, 0.36, 0.56);
    for (let i = 0; i < n; i++) {
      const u = i / n, t = i / SR, aim = u < peak ? lerp(p0, p1, smooth(0, 1, u / peak)) : lerp(p1, p2, ((u - peak) / (1 - peak)) ** 1.3);
      glide = glide < 0 ? aim * 0.8 : glide + (aim - glide) * 0.0011;
      // A young voice breaks upwards at the top of a call.
      const crack = cracks && p1 > 1.15 && u > peak && u < peak + 0.12 ? 1.42 : 1;
      const hz = v.pitch * detail * crack * (1 + (glide - 1) * lilt) * (1 + 0.014 * jit() + 0.022 * drift() + 0.03 * v.roughness * flutter() + quaver * smooth(0.1, 0.35, t) * Math.sin(6.2831853 * quaverHz * t));
      ph += hz / SR; sub += (hz * 0.5) / SR;
      const w = 6.2831853 * ph, env = smooth(0, att, t) * Math.min(1, (dur - t) / (0.38 * dur)) ** 1.6, open = env * amp * (0.85 + 0.2 * gust());
      // Vocal folds as FM: more push gives a brighter edge. Subharmonics give gravel.
      let s = Math.sin(w + index * (0.4 + 0.8 * open) * Math.sin(w * ratio + 0.4));
      s = s * 0.7 + 0.45 * Math.sin(2 * w + 1.5 * s);
      s *= 1 - v.roughness * 0.6 * (0.5 + 0.5 * Math.sin(6.2831853 * sub)) - trillA * 0.5 * (0.5 + 0.5 * Math.sin(6.2831853 * trill * t));
      // Air gets out before the voice does, and after it.
      const x = s * smooth(0, 0.05, t + 0.012) + white(r) * (breath * (1 + 1.6 * Math.exp(-t / 0.025) + 1.2 * u * u) + 0.25 * v.roughness) * (0.55 + 0.45 * Math.sin(w));
      if ((i & 31) === 0) {
        const vow = clamp(lerp(v0, v1, smooth(0, 0.8, u)) + bias, 0, 4), mouth = smooth(0, 0.07, t) * (1 - 0.8 * smooth(0.7, 1, u));
        // The first formant follows a high voice upwards; otherwise small creatures would lose their body.
        f[0].tune(Math.max(vowel(vow, 0) * v.formant, hz * 1.05), 4); f[1].tune(vowel(vow, 1) * v.formant, 6.5); f[2].tune(vowel(vow, 2) * v.formant, 7);
        lips.tune(lerp(Math.max(520, hz * 1.4), 7800, mouth), 0.7);
      }
      const y = f[0].run(x).bp + f[1].run(x).bp * 1.05 + f[2].run(x).bp * 0.85 + x * 0.1;
      out[at + i]! += lips.run(y).lp * open;
    }
    t0 += dur + gap * stretch;
  }
  if (v.clicks) {
    const every = 1 / v.clicks, tone = 1500 * v.formant ** 0.6 * between(id, 0.85, 1.2);
    for (let t = 0.01; t < total; t += every * between(r, 0.7, 1.35))
      strike(out, r, [[tone, 0.014, 0.7], [tone * 1.83, 0.009, 0.5], [tone * 0.43, 0.02, 0.4]], { t, gain: 0.2 * between(r, 0.35, 1), hit: 0.0003, loose: 0.08 });
  }
  return level(mono(clean(out, SR, 70, 0.002, 0.03)), DB[mood]);
}
