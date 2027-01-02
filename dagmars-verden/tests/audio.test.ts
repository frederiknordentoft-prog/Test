import { describe, expect, it } from 'vitest';
import type { Rig } from '../src/core/types';
import { catalog, chapterAt, chaptersOf, noteId, renderSound, type Chapter } from '../src/audio/catalog';
import type { Clip } from '../src/audio/dsp';
import { whiteAir } from '../src/audio/air';
import type { Ambience, AudioApi } from '../src/audio/api';
import type { Bank } from '../src/audio/bank';
import { Engine, nextTake } from '../src/audio/engine';
import { nearestSample, RANGE, type Instrument } from '../src/audio/instruments';
import { barSeconds, compose, composeBar, cycleBars, degree, flourish, HOME, MOTIF, pace, partTones, SCORES, TUTTI, VOICE_AT, weathered, type Note, type Part, type Place, type Sky } from '../src/audio/score';
import { MOODS, renderVoice, voiceOf } from '../src/audio/voice';
import { rng } from '../src/core/rng';
import { PAGES } from '../src/pages';
import { ACT } from '../src/sim/page';
import { SAMPLE_VOICES } from '../src/lab/audio-samples';

const PLACES = Object.keys(SCORES) as Place[], LATER = ['pond', 'lever', 'trunk', 'sleeper', 'dark', 'deep', 'thread', 'hand', 'white'] as const;
const cycle = (p: Place, k: number, seed = 1): Note[] => Array.from({ length: cycleBars(p) }, (_, i) => composeBar(p, k * cycleBars(p) + i, seed)).flat();
const stats = (c: Clip) => {
  let peak = 0, sum = 0, n = 0, bad = 0;
  for (const ch of c.ch) for (const v of ch) { if (!Number.isFinite(v)) bad++; peak = Math.max(peak, Math.abs(v)); sum += v; n++; }
  return { peak, dc: Math.abs(sum / n), bad, first: Math.abs(c.ch[0]![0]!), last: Math.abs(c.ch[0]!.at(-1)!) };
};

const mb = (c: Clip) => c.ch.reduce((a, x) => a + x.length * 4, 0) / 1e6, weight = new Map<string, number>();

describe('every rendered sound', () => {
  const ids = catalog().filter((id) => !id.startsWith('note/') || /\/(50|54|62|66|74)$/.test(id));
  it('is finite, has no DC, and starts and ends in silence or loops', () => {
    for (const id of ids) {
      const c = renderSound(id), s = stats(c);
      weight.set(id, mb(c));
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
  it('holds nothing in the forest or the night that rubs by a semitone: not a chord in itself, not the end of a phrase against it', () => {
    for (const p of LATER) for (const c of SCORES[p].chords) {
      const held = [...c.hollow.map((m) => m + (m < 54 ? 12 : 0)), c.bass, ...c.inner, c.top].sort((a, b) => a - b);
      expect(held.some((m, i) => m - held[i - 1]! === 1), `${p} ${held.join(' ')}`).toBe(false);
    }
    for (const p of LATER) for (const ph of SCORES[p].phrases) {
      const s = SCORES[p], scale = ph.scale ?? s.scale, [deg, beat] = ph.notes.at(-1)!, chord = s.chords[Math.floor((ph.bar + Math.floor(beat / s.beats)) / s.barsPerChord) % s.chords.length]!;
      const rub = (d: number, over: readonly number[]) => over.some((c) => (degree({ root: s.root, scale }, d) - c + 120) % 12 === 1);
      if (ph.only !== 'faded') expect(rub(deg, [...chord.hollow, chord.bass, ...chord.inner]), `${p} ${ph.bar} warm`).toBe(false);
      if (ph.only !== 'warm') expect(rub(ph.hollowEnd ?? deg, chord.hollow), `${p} ${ph.bar} faded`).toBe(false);
    }
    // What hums under the flight is in the chord above it, faded and warm.
    SCORES.hand.chased!.forEach((hum, i) => { const c = SCORES.hand.chords[i]!, all = [...c.hollow, c.bass, ...c.inner, c.top]; for (const [m] of hum) expect(all.some((x) => [1, 11].includes((m - x + 120) % 12)), `${i} ${m}`).toBe(false); });
  });
  it('states the same motif on every page of the night, and only in pieces while the hand is out', () => {
    for (const p of ['dark', 'deep', 'thread'] as const) expect(SCORES[p].phrases.find((f) => f.bar === 0)!.notes.map((n) => n[0]), p).toEqual([...MOTIF]);
    const tune = (w: number) => composeBar('hand', 0, 1).filter((n) => n.layer === 'melody' && n.from <= w && w < n.to).map((n) => n.midi);
    expect(tune(1)).toEqual([57, 62, 64, 68, 66]);
    for (const ph of SCORES.hand.phrases.filter((f) => f.only === 'faded')) expect(ph.notes.map((n) => n[0])).not.toEqual([...MOTIF]);
  });
  it('runs harder the closer the hand is, and loses notes with the limbs, but never the first beat', () => {
    const bars = Array.from({ length: 16 }, (_, i) => composeBar('hand', i, 1)).flat();
    const sounding = (drive: number, whole: number) => bars.filter((n) => (n.layer === 'pulse' ? drive : 0) >= n.from && n.from < HOME + 1 && n.layer !== 'warmth' && whole >= (n.need ?? 0));
    const count = (d: number, w: number) => sounding(d, w).length;
    expect(count(0.5, 1)).toBeGreaterThan(count(0, 1) * 1.5); expect(count(1, 1)).toBeGreaterThan(count(0.5, 1) * 1.25);
    expect(count(1, 0.5)).toBeLessThan(count(1, 1) * 0.75); expect(count(1, 0)).toBeLessThan(count(1, 0.5) * 0.7);
    expect(sounding(1, 0).filter((n) => n.inst === 'felt' && n.layer === 'pulse').length).toBe(16);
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

describe('what is in memory', () => {
  it('is at most 110 MB in any chapter', () => {
    const all = catalog().map((id) => [chaptersOf(id), weight.get(id) ?? mb(renderSound(id))] as const), sum = (c: Chapter) => all.reduce((a, [of, mb]) => a + (!of || of.includes(c) ? mb : 0), 0);
    for (const c of ['sea', 'forest', 'night'] as const) expect(sum(c), c).toBeLessThan(110);
    // And there are the calls of everybody who comes.
    expect(sum('white')).toBeLessThan(105);
  }, 60000);
  it('has every note a place asks for', () => {
    for (const p of PLACES) for (const n of [...cycle(p, 0), ...cycle(p, 1), ...flourish(p, 1)]) { const of = chaptersOf(noteId(n.inst, n.midi)); expect(!of || of.includes(chapterAt(p)!), `${p} ${n.inst}`).toBe(true); }
  });
});

/** An engine on a clock of our own, that writes down what it plays instead of playing it. */
function deaf(run: (e: Engine, t: number) => void, seconds: number) {
  const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = () => { const n = { gain: param(), pan: param(), frequency: param(), Q: param(), playbackRate: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), buffer: null, connect: (to: unknown) => to, disconnect() {}, start() {}, stop() {} }; return n; };
  const ctx = { currentTime: 0, sampleRate: 48000, destination: {}, createGain: node, createBiquadFilter: node, createWaveShaper: node, createDynamicsCompressor: node, createConvolver: node, createStereoPanner: node, createBufferSource: node };
  const bank = { get: (id: string) => ({ id, sampleRate: 48000, duration: 4, length: 1 }), herd() {} } as unknown as Bank, e = new Engine(ctx as unknown as BaseAudioContext, bank);
  const heard: { id: string; at: number; beat: number }[] = [], music = (e as unknown as { score: { beat(t: number): { at: number } } }).score;
  e.mixer.shot = (b, _bus, o) => { heard.push({ id: (b as unknown as { id: string }).id, at: o.when, beat: music.beat(o.when).at }); };
  for (let i = 0; i < seconds * 60; i++) { ctx.currentTime = i / 60; run(e, i / 60); if (i % 6 === 0) e.tick(); }
  return { heard, music };
}

describe('the forest and the night', () => {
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
  it('has far calls of its own in the night fields and under water, and is silent while the hand is content', () => {
    const kinds = (a: Partial<Ambience>) => new Set(deaf((e) => e.ambience({ wind: 0, sea: 0, ...a }), 900).heard.map((h) => h.id.split('/')[1]));
    expect(kinds({ crickets: 0.3 })).toEqual(new Set(['owl', 'drip', 'twig'])); expect(kinds({ deepwater: 0.6 })).toEqual(new Set(['bubbles', 'settle', 'drip']));
  });
  it('lets the thread speak while the strain grows, more often the nearer it is to giving way, and not at all when nobody is on it', () => {
    const held = (s: number) => deaf((e, t) => e.thread(t < 1 ? 0 : s), 21).heard;
    expect(held(0)).toEqual([]);
    expect(held(0.95).length).toBeGreaterThan(held(0.5).length + 8); expect(held(0.95).length).toBeLessThan(60);
    expect(deaf((e, t) => e.thread(t / 4), 4).heard.length).toBeGreaterThan(2);
  });
  it('tunes what has a pitch to the chord that is sounding', () => {
    for (const place of ['dark', 'thread', null] as const) {
      const rates: number[] = [];
      deaf((e, t) => {
        if (!t) { const shot = e.mixer.shot.bind(e.mixer); e.mixer.shot = (b, bus, o, p) => { rates.push(o.rate); shot(b, bus, o, p); }; }
        e.music({ place, pulse: 0, melody: 0, warmth: 0 });
        if (t >= 1 && Math.round(t * 60) % 20 === 0) e.play('pluck', { at: (t / 20) % 1 });
      }, 20);
      const hollow = place ? SCORES[place].chords.flatMap((c) => c.hollow.map((m) => m % 12)) : [2, 9, 4];
      expect(rates.length).toBeGreaterThan(40); expect(new Set(rates.map((x) => x.toFixed(3))).size).toBeGreaterThan(3);
      for (const x of rates) { const m = 81 + 12 * Math.log2(x); expect(Math.abs(m - Math.round(m))).toBeLessThan(1e-6); expect(hollow).toContain(((Math.round(m) % 12) + 12) % 12); }
    }
  });
  it('rocks the lullaby in time with the breath, whatever they started at', () => {
    const { music } = deaf((e, t) => { e.ambience({ wind: 0, sea: 0, breath: Math.sin(((t + 2.3) * 2 * Math.PI) / 6.4) }); e.music({ place: 'sleeper', pulse: 1, melody: 1, warmth: 0 }); }, 90);
    const off = (((music as unknown as { stage: { barAt: number } }).stage.barAt + 2.3) / 6.4) % 1;
    expect(Math.min(off, 1 - off) * 6.4).toBeLessThan(0.15);
  });
});

describe('the last page', () => {
  const CLEAR: Sky = { hour: 12, cloud: 0, rain: 0, snow: 0, wind: 0 }, SKIES: Record<string, Partial<Sky>> = { day: {}, dusk: { hour: 19 }, night: { hour: 0 }, rain: { rain: 1, cloud: 1 }, snow: { snow: 1 }, wind: { wind: 1 } };
  const bars = (p: Part, n: number, k: Partial<Sky> = {}) => Array.from({ length: n }, (_, b) => compose(p, b, 1, { ...CLEAR, ...k })), voices = Array.from({ length: 30 }, (_, i) => ({ ...SAMPLE_VOICES.mouse, pitch: 100 + 20 * i, seed: i }));
  /** What the score plays when: [second, pitch, instrument]. */
  const played = (at: (t: number) => Partial<Parameters<AudioApi['music']>[0]>, seconds: number, more?: (e: Engine, t: number) => void) => {
    const notes: { t: number; midi: number; inst: string }[] = [];
    const { heard } = deaf((e, t) => {
      if (!t) { const m = (e as unknown as { score: { play(n: Note, at: number, end: number, to: unknown): void } }).score, play = m.play.bind(m); m.play = (n, when, end, to) => { notes.push({ t: when, midi: n.midi, inst: n.inst }); play(n, when, end, to); }; }
      e.music({ place: 'white', pulse: 0.5, melody: 1, warmth: 0, ...at(t) }); more?.(e, t);
    }, seconds);
    return { notes, heard };
  };
  it('is silent but for one far note now and then, never two, and never the last of the tune', () => {
    const { notes } = played(() => ({ act: ACT.WAIT }), 200);
    expect(notes.length).toBeGreaterThan(6); expect(notes.length).toBeLessThan(13);
    for (let i = 1; i < notes.length; i++) { expect(notes[i]!.t - notes[i - 1]!.t).toBeGreaterThan(14); expect(notes[i]!.midi).not.toBe(notes[i - 1]!.midi); }
    for (const n of notes) expect(n.midi % 12).not.toBe(6);
    expect(played((t) => ({ act: t < 2 ? ACT.WAIT : ACT.SEEN }), 30).notes.filter((n) => n.t > 2.1)).toEqual([]);
  });
  it('is played by more the more have come: nobody before the first, three are a trio, forty are everybody; and it never gets home', () => {
    const who = (n: number) => new Set(bars('come', 16).flat().filter((x) => x.from <= n / 40).map((x) => x.inst));
    expect(who(0).size).toBe(0); expect(who(1)).toEqual(new Set(['felt'])); expect(who(3)).toEqual(new Set(['felt', 'log', 'kalimba'])); expect(who(40).size).toBe(6);
    const count = [1, 3, 8, 15, 25, 40].map((n) => bars('come', 16).flat().filter((x) => x.from <= n / 40).length);
    for (let i = 1; i < count.length; i++) expect(count[i]!).toBeGreaterThan(count[i - 1]!);
    // No thirds before the colour: no F sharp in the whole march.
    for (const n of bars('come', 16).flat().filter((x) => x.inst === 'felt')) expect(n.midi % 12).not.toBe(6);
  });
  it('makes one walk out of many', () => {
    const { heard } = played((t) => ({ act: ACT.COME, crowd: Math.min(1, t / 60) }), 30, (e, t) => e.crowd({ coming: 25, there: Math.floor(t / 2), voices })), steps = heard.filter((h) => h.id.startsWith('step/blank'));
    const off = (a: number, b: number) => { const q = steps.filter((h) => h.at > a && h.at <= b).map((h) => Math.abs(h.beat * 2 - Math.round(h.beat * 2)) * 2); return q.reduce((x, y) => x + y, 0) / q.length; };
    expect(off(1, 4)).toBeGreaterThan(0.3); expect(off(12, 30)).toBeLessThan(0.2);
    expect(steps.filter((h) => h.at < 2).length).toBeLessThan(steps.filter((h) => h.at > 12 && h.at < 14).length);
    expect(heard.filter((h) => h.id.includes('happy')).slice(0, 4).map((h) => h.id)).toEqual([0, 1, 2, 3].map((i) => `voice/${i}/happy/0`));
    for (let i = 1; i < steps.length; i++) expect(steps[i]!.id).not.toBe(steps[i - 1]!.id);
    expect(played(() => ({ act: ACT.FREE, warmth: 1 }), 5, (e) => e.crowd({ coming: 5, there: 20, voices })).heard).toEqual([]);
  });
  it('lets Viskeren sing the note the tune has been missing, and then everybody closes it', () => {
    const { notes, heard } = played((t) => ({ act: t < 1 ? ACT.FACE : t < 4.2 ? ACT.WAKE : t < 13 ? ACT.COLOUR : ACT.FREE, warmth: Math.min(1, Math.max(0, (t - 4.2) / 4)) }), 40), sung = heard.filter((h) => h.id.includes('giantVoice'));
    expect(sung.length).toBe(1); expect(sung[0]!.at - 1).toBeCloseTo(VOICE_AT, 0);
    expect(notes.filter((n) => n.t > 1 && n.t < 4).map((n) => n.midi)).toEqual([57, 62, 64, 68]);
    for (const inst of ['felt', 'kalimba', 'glass', 'log', 'bow']) {
      const line = notes.filter((n) => n.inst === inst && n.t > 6.8 && n.t < 11.5).map((n) => n.midi % 12), tune = [9, 2, 4, 8, 6];
      let k = 0;
      for (const m of line) if (m === tune[k]) k++;
      expect(k, inst).toBe(5);
    }
    // It goes straight on into the day.
    const gaps = notes.filter((n) => n.t > 6).map((n) => n.t).sort((a, b) => a - b); for (let i = 1; i < gaps.length; i++) expect(gaps[i]! - gaps[i - 1]!).toBeLessThan(4.2);
  });
  it('gets home ten seconds after the first colour, and even if the book is closed over it; then the table has the room', () => {
    for (const shut of [99, 7.5, 12.7]) {
      const { notes } = played((t) => (t < shut ? { act: t < 1 ? ACT.WAKE : ACT.COLOUR, warmth: Math.min(1, t / 5) } : { place: 'table', act: undefined }), 30), felt = notes.filter((n) => n.inst === 'felt' && n.midi >= 62 && n.t > 3.5 && n.t < 11.8).map((n) => n.midi % 12);
      expect(felt.join(), `shut at ${shut}`).toContain('4,8,6,9,6,4,2');
      expect(notes.some((n) => n.inst === 'felt' && n.midi === 62 && n.t > 11 && n.t < 11.7)).toBe(true);
      if (shut < 99) { const late = notes.filter((n) => n.t > 12 && n.inst === 'felt').map((n) => n.t); expect(Math.min(...late)).toBeGreaterThan(14); expect(late.length).toBeGreaterThan(3); }
    }
  });
  it('lets nobody walk or call while the book is held upright, and nobody catches up afterwards', () => {
    const { heard } = played(() => ({ act: ACT.COME, crowd: 0.1 }), 60, (e, t) => e.crowd({ coming: t > 10 && t < 45 ? 0 : 20, there: 4, voices })), within = (a: number, b: number, id: string) => heard.filter((h) => h.at > a && h.at < b && h.id.includes(id)).length;
    expect(within(10.5, 45, '')).toBe(0); expect(within(45, 48, 'happy')).toBeLessThan(7); expect(within(45, 48, 'step')).toBeGreaterThan(3);
  });
  it('is heard on waking even if the sheet has not gone yet', () => {
    expect(played((t) => ({ act: t < 1 ? ACT.FACE : ACT.WAKE }), 4, (e) => e.duck(1)).notes.length).toBe(4);
  });
  it('is the same piece by another light: in key, slower in the dark, thinner in the snow, and never without notes', () => {
    const all = Object.fromEntries(Object.entries(SKIES).map(([n, k]) => [n, bars('free', 32, k)])), key = new Set(SCORES.white.scale.map((s) => (s + SCORES.white.root) % 12));
    for (const [n, b] of Object.entries(all)) {
      for (const x of b.flat()) { expect(key.has(x.midi % 12), `${n} ${x.midi}`).toBe(true); expect(Math.abs(nearestSample(x.inst, x.midi) - x.midi), `${n} ${x.inst} ${x.midi}`).toBeLessThanOrEqual(5); expect(x.beat).toBeGreaterThanOrEqual(0); expect(x.beat).toBeLessThan(8); }
      expect(JSON.stringify(b) === JSON.stringify(all.day), n).toBe(n === 'day');
    }
    expect(all.night!.flat().length).toBeLessThan(all.day!.flat().length * 0.7); expect(all.snow!.flat().length).toBeLessThan(all.day!.flat().length * 0.85); expect(all.rain!.flat().length).toBeGreaterThan(all.day!.flat().length);
    const at = (k: Partial<Sky>) => pace({ ...CLEAR, ...k });
    expect(at({ hour: 0 })).toBeLessThan(at({ hour: 19 })); expect(at({ hour: 19 })).toBeLessThan(at({})); expect(at({ wind: 1 })).toBeGreaterThan(at({}));
    expect(weathered([], CLEAR, rng(1), [50, 57, 64])).toEqual([]);
  });
  it('only asks for sounds the page holds', () => {
    const parts: [Part, number][] = [['wait', 40], ['come', 16], ['rise', 2], ['wake', 2], ['home', TUTTI + 8], ['free', 16]];
    for (const [p, n] of parts) for (const k of Object.values(SKIES)) for (const x of bars(p, n, k).flat()) { const of = chaptersOf(noteId(x.inst, x.midi)); expect(!of || of.includes('white')).toBe(true); expect(Math.abs(nearestSample(x.inst, x.midi) - x.midi), `${p} ${x.inst} ${x.midi}`).toBeLessThanOrEqual(5); }
    for (let b = 0; b < 12; b++) expect(partTones('home', b).length).toBe(3);
  });
  it('has nothing in its air before the colour but room, and afterwards the sea on the left, leaves in the wood and crickets at night', () => {
    const w = { hour: 8, cloud: 0, rain: 0, snow: 0, wind: 0.2 }, { room, ...rest } = whiteAir(10, { ...w, rain: 1 }, 1, 0);
    expect(room).toBe(1); for (const v of Object.values(rest)) expect(v).toBe(0);
    expect(whiteAir(5, w, 0, 1).sea).toBeGreaterThan(0.5); expect(whiteAir(90, w, 0, 1).sea).toBe(0); expect(whiteAir(135, w, 0, 1).leaves).toBeGreaterThan(0.3); expect(whiteAir(20, w, 0, 1).leaves).toBe(0);
    expect(whiteAir(90, w, 1, 1).crickets).toBeGreaterThan(0.3); expect(whiteAir(90, w, 0, 1).crickets).toBe(0); expect(whiteAir(90, { ...w, rain: 1 }, 1, 1).crickets).toBeLessThan(0.12);
  });
  it('lets the sun sound only while it is led', () => {
    const level: number[] = [];
    deaf((e, t) => { if (!t) { const rim = (e as unknown as { weather: { rim: { tick(v: number, ...a: number[]): void } } }).weather.rim, tick = rim.tick.bind(rim); rim.tick = (v, ...a) => { level.push(v); tick(v, ...a); }; } if (t < 3) e.sun(t / 6); }, 6);
    expect(Math.max(...level.slice(2, 28))).toBeGreaterThan(0.2); expect(Math.max(...level.slice(32))).toBe(0);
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
