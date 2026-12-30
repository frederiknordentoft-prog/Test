import { describe, expect, it } from 'vitest';
import type { Rig } from '../src/core/types';
import { catalog, noteId, renderSound } from '../src/audio/catalog';
import type { Clip } from '../src/audio/dsp';
import { nextTake } from '../src/audio/engine';
import { nearestSample, RANGE, type Instrument } from '../src/audio/instruments';
import { barSeconds, composeBar, cycleBars, degree, flourish, HOME, MOTIF, SCORES, type Note, type Place } from '../src/audio/score';
import { MOODS, renderVoice, voiceOf } from '../src/audio/voice';
import { rng } from '../src/core/rng';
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
