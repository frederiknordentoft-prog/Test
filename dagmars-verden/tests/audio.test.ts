import { describe, expect, it } from 'vitest';
import type { Rig } from '../src/core/types';
import { catalog, noteId, renderSound } from '../src/audio/catalog';
import type { Clip } from '../src/audio/dsp';
import type { Bank } from '../src/audio/bank';
import { Engine, nextTake } from '../src/audio/engine';
import { nearestSample, RANGE, type Instrument } from '../src/audio/instruments';
import { barSeconds, composeBar, cycleBars, degree, flourish, HOME, MOTIF, SCORES, type Note, type Place } from '../src/audio/score';
import { MOODS, renderVoice, voiceOf } from '../src/audio/voice';
import { rng } from '../src/core/rng';
import { PAGES } from '../src/pages';
import { SAMPLE_VOICES } from '../src/lab/audio-samples';

const PLACES = Object.keys(SCORES) as Place[];
const cycle = (p: Place, k: number, seed = 1): Note[] => Array.from({ length: cycleBars(p) }, (_, i) => composeBar(p, k * cycleBars(p) + i, seed)).flat();
const stats = (c: Clip) => {
  let peak = 0, sum = 0, n = 0, bad = 0;
  for (const ch of c.ch) for (const v of ch) { if (!Number.isFinite(v)) bad++; peak = Math.max(peak, Math.abs(v)); sum += v; n++; }
  return { peak, dc: Math.abs(sum / n), bad, first: Math.abs(c.ch[0]![0]!), last: Math.abs(c.ch[0]!.at(-1)!) };
};

describe('every rendered sound', () => {
  const ids = catalog().filter((id) => !id.startsWith('note/') || /\/(50|54|62|66|74)$/.test(id));
  it('is finite, has no DC, and starts and ends in silence or loops', () => {
    for (const id of ids) {
      const c = renderSound(id), s = stats(c);
      expect(s.bad, id).toBe(0);
      expect(s.dc, id).toBeLessThan(0.004);
      if (c.loop) continue;
      expect(s.first, id).toBeLessThan(0.002);
      expect(s.last, id).toBeLessThan(0.002);
      if (id.startsWith('shot/') || id.startsWith('step/')) expect(s.peak, id).toBeLessThan(0.96);
    }
  }, 60000);
  it('is the same every time', () => {
    for (const id of ['shot/pageTurn/1', 'step/sand/3', 'note/felt/62'] as const) expect(renderSound(id)).toEqual(renderSound(id));
    expect(renderSound('step/sand/3')).not.toEqual(renderSound('step/sand/4'));
  });
});

describe('footsteps', () => {
  it('never repeat a take', () => {
    const r = rng(4), seen = new Set<number>();
    for (let i = 0, last = -1; i < 500; i++) { const k = nextTake(r, 7, last); expect(k).not.toBe(last); expect(k).toBeGreaterThanOrEqual(0); expect(k).toBeLessThan(7); seen.add(k); last = k; }
    expect(seen.size).toBe(7);
  });
});

describe('score', () => {
  it('is deterministic and different between visits', () => {
    for (const p of PLACES) { expect(cycle(p, 0)).toEqual(cycle(p, 0)); expect(cycle(p, 1, 1)).not.toEqual(cycle(p, 1, 2)); }
  });
  it('states the motif first on the shore: in the faded world its last note does not get home', () => {
    const s = SCORES.shore, tune = (w: number) => composeBar('shore', 0, 1).filter((n) => n.layer === 'melody' && n.from <= w && w < n.to && n.vel > 0.5).map((n) => n.midi);
    const home = MOTIF.map((d) => degree(s, d));
    expect(home).toEqual([57, 62, 64, 68, 66]);
    expect(tune(1)).toEqual(home);
    expect(tune(0)).toEqual([57, 62, 64, 68, 64]);
  });
  it('mirrors the motif in the pond, and both pictures meet at the water line', () => {
    const s = SCORES.pond, tune = (bar: number) => s.phrases.find((p) => p.bar === bar)!.notes.map((n) => degree(s, n[0]));
    expect(tune(2)).toEqual(MOTIF.map((d) => degree(s, d)));
    expect(tune(0)).toEqual(MOTIF.map((d) => degree(s, 4 - d)));
    expect(tune(0).at(-1)).toBe(tune(2).at(-1));
  });
  it('gives each place a mode, a tempo and chords of its own', () => {
    const said = PLACES.map((p) => { const { scale, bpm, beats, chords } = SCORES[p]; return JSON.stringify([scale, bpm, beats, chords]); });
    expect(new Set(said).size).toBe(PLACES.length);
    expect(barSeconds('sleeper')).toBeCloseTo(PAGES.sleeper.sleeper!.breath, 6);
  });
  it('holds nothing in the forest that rubs by a semitone: not a chord in itself, not the end of a phrase against it', () => {
    for (const p of ['pond', 'lever', 'trunk', 'sleeper'] as const) for (const c of SCORES[p].chords) {
      const held = [...c.hollow.map((m) => m + (m < 54 ? 12 : 0)), c.bass, ...c.inner, c.top].sort((a, b) => a - b);
      expect(held.some((m, i) => m - held[i - 1]! === 1), `${p} ${held.join(' ')}`).toBe(false);
    }
    for (const p of ['pond', 'lever', 'trunk', 'sleeper'] as const) for (const ph of SCORES[p].phrases) {
      const s = SCORES[p], [deg, beat] = ph.notes.at(-1)!, chord = s.chords[Math.floor((ph.bar + Math.floor(beat / s.beats)) / s.barsPerChord) % s.chords.length]!;
      const rub = (m: number, over: readonly number[]) => over.some((c) => (m - c + 120) % 12 === 1);
      expect(rub(degree(s, deg), [...chord.hollow, chord.bass, ...chord.inner]), `${p} ${ph.bar} warm`).toBe(false);
      expect(rub(degree(s, ph.hollowEnd ?? deg), chord.hollow), `${p} ${ph.bar} faded`).toBe(false);
    }
  });
  it('has no strings, no bass and no thirds before the colour is back', () => {
    for (const p of PLACES) for (const n of cycle(p, 0).filter((x) => x.from === 0)) {
      expect(n.layer).not.toBe('warmth');
      expect(n.inst).not.toBe('bow');
      if (n.layer === 'room') expect(SCORES[p].chords.some((c) => c.hollow.some((h) => (n.midi - h) % 12 === 0))).toBe(true);
    }
  });
  it('lets warmth enter from the ground up', () => {
    for (const p of PLACES) {
      const w = composeBar(p, 0, 1).filter((n) => n.layer === 'warmth' && n.inst !== 'kalimba').sort((a, b) => a.from - b.from);
      expect(w[0]!.midi).toBe(Math.min(...w.map((n) => n.midi)));
      expect(w.at(-1)!.midi).toBe(Math.max(...w.map((n) => n.midi)));
      expect(w[0]!.from).toBeLessThan(HOME);
    }
  });
  it('stays in the sampled range, within a bar grid, and leaves silence', () => {
    for (const p of PLACES) {
      expect(barSeconds(p)).toBeGreaterThan(2);
      for (const n of [...cycle(p, 0), ...cycle(p, 1), ...flourish(p, 1)]) {
        const { step } = RANGE[n.inst];
        expect(Math.abs(nearestSample(n.inst, n.midi) - n.midi), `${p} ${n.inst} ${n.midi}`).toBeLessThanOrEqual(step === 3 ? 4 : 5);
        expect(n.beat).toBeGreaterThanOrEqual(0); expect(n.dur).toBeGreaterThan(0); expect(Math.abs(n.pan)).toBeLessThanOrEqual(1);
      }
      const quiet = Array.from({ length: 64 }, (_, i) => composeBar(p, i, 1)).filter((b) => !b.some((n) => n.layer === 'melody')).length;
      expect(quiet).toBeGreaterThan(24);
    }
  });
  it('only asks for notes that exist', () => {
    const have = new Set<string>(catalog());
    for (const i of Object.keys(RANGE) as Instrument[]) for (let m = 30; m < 100; m++) expect(have.has(noteId(i, m))).toBe(true);
  });
});

describe('the forest', () => {
  /** An engine on a clock of our own, that writes down what it plays instead of playing it. */
  function deaf(run: (e: Engine, t: number) => void, seconds: number) {
    const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
    const node = () => { const n = { gain: param(), pan: param(), frequency: param(), Q: param(), playbackRate: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), buffer: null, connect: (to: unknown) => to, disconnect() {}, start() {}, stop() {} }; return n; };
    const ctx = { currentTime: 0, sampleRate: 48000, destination: {}, createGain: node, createBiquadFilter: node, createWaveShaper: node, createDynamicsCompressor: node, createConvolver: node, createStereoPanner: node, createBufferSource: node };
    const bank = { get: (id: string) => ({ id, sampleRate: 48000, duration: 4, length: 1 }) } as unknown as Bank, e = new Engine(ctx as unknown as BaseAudioContext, bank);
    const heard: { id: string; at: number; beat: number }[] = [], music = (e as unknown as { score: { beat(t: number): { at: number } } }).score;
    e.mixer.shot = (b, _bus, o) => { heard.push({ id: (b as unknown as { id: string }).id, at: o.when, beat: music.beat(o.when).at }); };
    for (let i = 0; i < seconds * 60; i++) { ctx.currentTime = i / 60; run(e, i / 60); if (i % 6 === 0) e.tick(); }
    return { heard, music };
  }
  const listen = (warmth: number) => deaf((e) => { e.ambience({ wind: 0, sea: 0, leaves: 0.4 }); e.music({ place: 'lever', pulse: 0.5, melody: 1, warmth }); }, 1800).heard;
  it('is rarely heard, never twice the same running, and never on the beat', () => {
    const all = listen(1), kinds = all.map((h) => h.id.split('/')[1]);
    expect(all.length).toBeGreaterThan(40); expect(all.length).toBeLessThan(80);
    expect(new Set(kinds).size).toBe(4);
    for (let i = 1; i < all.length; i++) { expect(kinds[i]).not.toBe(kinds[i - 1]); expect(all[i]!.at - all[i - 1]!.at).toBeGreaterThan(15); }
    for (const h of all) expect(Math.min(h.beat, 1 - h.beat)).toBeGreaterThan(0.15);
  });
  it('has no pigeon before the colour is back, and nothing at all where there are no trees', () => {
    expect(listen(0).some((h) => h.id.includes('pigeon'))).toBe(false);
    expect(deaf((e) => e.ambience({ wind: 0.5, sea: 0.5 }), 300).heard).toEqual([]);
  });
  it('lets wood speak only while it moves, and higher the further it is bent', () => {
    const { heard } = deaf((e, t) => e.groan(t < 1 ? 0 : t < 3 ? (t - 1) / 2 : 1), 8);
    expect(heard.length).toBeGreaterThan(8);
    expect(heard.some((h) => h.id.includes('groan'))).toBe(true); expect(heard.some((h) => h.id.includes('tick'))).toBe(true);
    for (const h of heard) { expect(h.at).toBeGreaterThan(1); expect(h.at).toBeLessThanOrEqual(3.1); }
    expect(deaf((e) => e.groan(1), 3).heard).toEqual([]);
  });
  it('rocks the lullaby in time with the breath, whatever they started at', () => {
    const { music } = deaf((e, t) => { e.ambience({ wind: 0, sea: 0, breath: Math.sin(((t + 2.3) * 2 * Math.PI) / 6.4) }); e.music({ place: 'sleeper', pulse: 1, melody: 1, warmth: 0 }); }, 90);
    const off = (((music as unknown as { stage: { barAt: number } }).stage.barAt + 2.3) / 6.4) % 1;
    expect(Math.min(off, 1 - off) * 6.4).toBeLessThan(0.15);
  });
});

describe('voice', () => {
  const rig = (area: number, legs: number, leg: number): Rig => ({
    bones: [], limbs: Array.from({ length: legs }, () => ({ kind: 'leg' as const, bones: [], length: leg, area: 1, tipInk: 'ink' as const, confidence: 1, root: { x: 0, y: 0 }, tip: { x: 0, y: 0 } })), eyes: [],
    facing: 1, locomotion: legs ? 'legs' : 'hop', fallback: false, mesh: { pos: new Float32Array(), uv: new Float32Array(), idx: new Uint16Array(), boneIdx: new Uint8Array(), boneW: new Float32Array() },
    bounds: { w: Math.sqrt(area) * 1.3, h: Math.sqrt(area) + leg }, min: { x: 0, y: 0 }, origin: { x: 0, y: 0 }, torso: { x: 0, y: 0, r: Math.sqrt(area) / 2 }, contacts: [0], area, sdf: { w: 1, h: 1, data: new Float32Array(1) },
  });
  const a = { mass: 10, walkSpeed: 5, jumpHeight: 2, stepHeight: 1, wingLoading: null, flaps: 0 as const, flapHeight: 0, density: 1, footPressure: 1, windFactor: 1, climbs: false, lightRadius: 2, noise: 0 };
  const p = { heavy: 0.4, nervous: 0.4, proud: 0.5, curious: 0.5, lazy: 0.3, seed: 0.5 };
  it('is read from the shape', () => {
    const small = voiceOf(rig(3, 2, 1), a, p), big = voiceOf(rig(70, 2, 1), a, p), tall = voiceOf(rig(3, 2, 6), a, p), many = voiceOf(rig(3, 8, 1), a, p);
    expect(big.pitch).toBeLessThan(small.pitch / 2);
    expect(tall.length).toBeGreaterThan(small.length * 1.4);
    expect(many.clicks).toBeGreaterThan(0); expect(small.clicks).toBe(0);
    expect(voiceOf(rig(3, 2, 1), a, p)).toEqual(small);
  });
  it('survives a dot and a scribble the size of the sheet', () => {
    for (const area of [0, 0.02, 190]) for (const m of MOODS) expect(stats(renderVoice(voiceOf(rig(area, 0, 0), a, p), m, 0)).bad).toBe(0);
  });
  it('is short, clean, and never the same animal twice', () => {
    for (const v of Object.values(SAMPLE_VOICES)) for (const m of MOODS) {
      const c = renderVoice(v, m, 0), s = stats(c);
      expect(c.ch[0]!.length / c.sr).toBeLessThan(2.2);
      expect(s.last).toBeLessThan(0.002); expect(s.peak).toBeGreaterThan(0.03); expect(s.peak).toBeLessThan(0.96);
    }
    expect(renderVoice(SAMPLE_VOICES.mouse, 'happy', 0)).not.toEqual(renderVoice(SAMPLE_VOICES.mouse, 'happy', 1));
  });
});
