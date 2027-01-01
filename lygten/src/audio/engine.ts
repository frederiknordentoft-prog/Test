// Everything that makes sound, on any context: live, or offline in the lab. The owner calls tick() about ten times a second.
import { clamp, lerp } from '../core/math';
import { rng } from '../core/rng';
import type { Bank } from './bank';
import { shotOf, stepOf, type SoundId } from './catalog';
import { between, dbGain } from './dsp';
import { SHOT_NAMES, STEPS, type Ground, type Shot } from './foley';
import { Fader, Mixer, type Priority } from './mixer';
import { Music, notesOf, PIECES, type Piece } from './music';
import { BEDS, type Bed, type Room } from './textures';

export type Scene = { beds: { bed: string; level?: number }[]; music: string | null };
/** What is heard now and then from far off. Never while she is reading, and never in the middle of what happens. */
const FAR: Record<Bed, readonly Shot[]> = {
  skov: ['fjern/kvist', 'fjern/giver sig', 'fjern/hul'], mark: ['fjern/hul'], hule: ['fjern/sten', 'dryp', 'fjern/giver sig'], mose: ['fjern/bobler', 'fjern/hul', 'dryp'],
  hus: ['fjern/giver sig', 'fjern/kvist'], storm: [], hav: ['fjern/giver sig'], bjerg: ['fjern/sten', 'fjern/hul'], sal: ['fjern/giver sig', 'fjern/hul'],
};
/** The closest wall wins. */
const ENCLOSED: readonly Room[] = ['stue', 'klippe', 'hal', 'stammer', 'ude'];
/** While she reads: the place is still there, but behind a door. */
const READ = { gain: dbGain(-13), hz: 1500 }, OPEN_HZ = 6500, OUTSIDE_HZ = 850;

/** What a name means when it is not one of ours. Danish words an illustrator might reach for. */
const ALIKE: Record<string, string> = {
  trin: 'skridt', fod: 'skridt', stoevle: 'skridt', doer: 'knirk', trae: 'knirk', smaek: 'brag', torden: 'brag', lyn: 'brag', bank: 'bump', banke: 'bump', fald: 'bump', land: 'bump', slag: 'bump', rumle: 'brum', rumlen: 'brum', mave: 'brum', rystelse: 'ryst', klokke: 'klang',
  blaes: 'vind', storm: 'vind', stoev: 'sus', fart: 'sus', blafre: 'vinge', flyv: 'vinge', fugl: 'vinge', fjer: 'vinge', aande: 'suk', aandedraet: 'suk', snorke: 'suk', gab: 'suk', boble: 'svup', bobler: 'svup', slim: 'svup', vand: 'plask', boelge: 'plask', regn: 'dryp', krystal: 'klang', lys: 'klang', gloed: 'klang', farve: 'klang', ring: 'klang', sten: 'bump',
  flamme: 'taend', ild: 'taend', glimt: 'pling', rude: 'glasbrud', splint: 'glasbrud', ur: 'tik', tak: 'tik', mjau: 'mjav', miav: 'mjav', miau: 'mjav', kat: 'mjav', broel: 'knurre', hvisken: 'stemme', raab: 'ekko', kald: 'stemme', rod: 'kravl', gren: 'svip', pisk: 'svip', blad: 'kravl', straa: 'kravl', slik: 'svup', hale: 'svip',
};
const soft = (s: string) => s.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa').trim();
/** Edits between two words. */
function apart(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1]! + 1, row[j]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length]!;
}
const known = new Map<string, string>();
/** The name itself, or what comes closest to it. */
function nearest<T extends string>(kind: string, name: string, all: readonly T[]): T {
  const key = `${kind}/${name}`, had = known.get(key);
  if (had) return had as T;
  const s = soft(name), list = all.filter((n) => !n.includes('/')), hit = list.find((n) => n === s) ?? list.find((n) => n === ALIKE[s]) ?? list.find((n) => s.split(/[^a-z]+/).some((w) => n === ALIKE[Object.keys(ALIKE).find((k) => k.length > 2 && w.startsWith(k)) ?? '']))
    ?? list.find((n) => n.length > 2 && (s.includes(n) || n.includes(s))) ?? list.reduce((a, b) => (apart(s, b) < apart(s, a) ? b : a));
  known.set(key, hit);
  if (import.meta.env?.DEV && hit !== s) console.warn(`lyd: ${kind} "${name}" findes ikke, bruger "${hit}"`);
  return hit;
}
/** A new number in 0..n-1, never the previous one. */
function nextTake(r: () => number, n: number, prev: number): number {
  if (n < 2) return 0;
  const k = Math.floor(r() * (prev < 0 ? n : n - 1));
  return prev >= 0 && k >= prev ? k + 1 : k;
}

/** One place that never ends, and only runs while it can be heard. */
class Place {
  private src: AudioBufferSourceNode | null = null; private tone: BiquadFilterNode; private out: GainNode; private gain: Fader; private hz: Fader; private quiet = 0;
  constructor(private ctx: BaseAudioContext, private bank: Bank, readonly bed: Bed, to: AudioNode) {
    this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.Q.value = 0.3; this.out = ctx.createGain(); this.tone.connect(this.out).connect(to);
    this.gain = new Fader(this.out.gain, 0); this.hz = new Fader(this.tone.frequency, READ.hz);
  }
  /** False when it has been silent long enough to be forgotten. */
  tick(level: number, hz: number, now: number, tau: number): boolean {
    const b = this.bank.get(`bed/${this.bed}`);
    if (level > 0 && !this.src && b) { this.src = this.ctx.createBufferSource(); this.src.buffer = b; this.src.loop = true; this.src.connect(this.tone); this.src.start(now, b.duration * 0.3); }
    if (level > 0) this.quiet = now;
    this.gain.to(this.src ? level : 0, now, tau); this.hz.to(hz, now, tau);
    if (level > 0 || now - this.quiet < 5) return true;
    this.src?.stop(); this.src?.disconnect(); this.out.disconnect();
    return false;
  }
}

export class Engine {
  readonly mixer: Mixer;
  private score: Music; private places: Place[] = []; private want: { bed: Bed; level: number }[] = []; private room: Room = 'ude'; private inside = false;
  private r = rng(0x5eed); private lastTake = new Map<string, number>(); private lastAt = new Map<string, number>();
  private reading = false; private ducked = 0; private tau = 0.55; private farAt = Infinity; private farLast = ''; private busy = 0;

  constructor(readonly ctx: BaseAudioContext, readonly bank: Bank) { this.mixer = new Mixer(ctx); this.score = new Music(ctx, bank, this.mixer.music); }

  /** What a scene needs rendered. */
  static parts(o: Scene) {
    const beds = o.beds.map((b) => ({ bed: nearest('bed', b.bed, Object.keys(BEDS) as Bed[]), level: clamp(b.level ?? 1, 0, 2) })), music = o.music ? nearest('music', o.music, Object.keys(PIECES) as Piece[]) : null;
    const room = ENCLOSED.find((r) => beds.some((b) => BEDS[b.bed].room === r)) ?? 'ude';
    return { beds, music, room, ids: [...beds.map((b): SoundId => `bed/${b.bed}`), `room/${room}`, 'room/musik', ...(music ? notesOf(music) : [])] as SoundId[] };
  }
  scene(o: Scene) {
    const p = Engine.parts(o);
    this.want = p.beds; this.room = p.room; this.inside = p.beds.some((b) => BEDS[b.bed].inside); this.tau = 0.55; this.score.set(p.music);
    this.bank.need(p.ids); this.later(6, 14);
  }
  read(on: boolean) { if (on === this.reading) return; this.reading = on; this.tau = on ? 0.45 : 0.3; this.score.read(on); this.later(8, 15); }
  duck(v: number) { this.ducked = clamp(v, 0, 1); this.score.duck(this.ducked); }

  tick() {
    const now = this.ctx.currentTime, { mixer: m, bank } = this;
    if (!m.hallReady) { const hall = bank.get('room/musik'); if (hall) m.setHall(hall); }
    if (m.room !== this.room) { const b = bank.get(`room/${this.room}`); if (b) m.setRoom(this.room, b, now); }
    m.tick(now);
    for (const w of this.want) if (!this.places.some((p) => p.bed === w.bed)) this.places.push(new Place(this.ctx, bank, w.bed, m.bed));
    const open = (this.reading ? READ.gain : 1) * (1 - 0.7 * this.ducked);
    this.places = this.places.filter((p) => {
      const w = this.want.find((x) => x.bed === p.bed), top = this.inside && !BEDS[p.bed].inside ? OUTSIDE_HZ : OPEN_HZ;
      return p.tick(w ? w.level * open : 0, this.reading ? Math.min(READ.hz, top) : top, now, this.tau);
    });
    m.back.to(now < this.busy ? 0.66 : 1, now, now < this.busy ? 0.1 : 0.7);
    this.score.tick(now);
    this.far(now);
  }

  cue(name: string, gain = 1, pan = 0) { this.busy = this.ctx.currentTime + 0.8; this.shot(nearest('lyd', name, SHOT_NAMES), gain, pan); }
  ui(name: 'tryk' | 'blad' | 'bog' | 'ord' | 'taend') { this.shot(`ui/${name}`, 1, 0); }
  step(who: 'sif' | 'nat', kind: string) {
    const k: Ground = who === 'nat' ? 'pote' : nearest('step', kind, Object.keys(STEPS) as Ground[]), r = this.r;
    this.shoot(`step/${k}`, stepOf(k).takes, lerp(0.75, 1, r()) * (1 - 0.5 * this.ducked), between(r, -0.08, 0.08), lerp(0.94, 1.06, r()), 0.15, 0);
  }

  private shot(name: Shot, gain: number, pan: number) {
    const recipe = shotOf(name), now = this.ctx.currentTime, since = now - (this.lastAt.get(name) ?? -9);
    // Twice within a blink is one thing reported twice. Ten roots at once are a crowd, not ten times as loud.
    if (since < 0.04) return;
    this.lastAt.set(name, now);
    let rate = lerp(0.965, 1.035, this.r());
    if (recipe.tune) { const t = nextTake(this.r, recipe.tune.length, this.lastTake.get(`${name}~`) ?? -1); this.lastTake.set(`${name}~`, t); rate = 2 ** (recipe.tune[t]! / 12); }
    this.shoot(`shot/${name}`, recipe.takes, clamp(gain, 0, 1.5) * (since < 0.5 ? 0.72 : 1) * (1 - 0.5 * this.ducked), pan, rate, recipe.far ?? 0, recipe.takes < 3 ? 2 : 1);
  }
  private later(a: number, b: number) { this.farAt = this.ctx.currentTime + between(this.r, a, b); }
  /** Something far off, a few times a minute, never the same twice running. */
  private far(now: number) {
    if (this.reading || now < this.farAt) return;
    this.later(9, 22);
    const all = this.want.flatMap((w) => FAR[w.bed]).filter((k) => k !== this.farLast), k = all[Math.floor(this.r() * all.length)];
    if (!k) return;
    this.farLast = k;
    this.shoot(`shot/${k}`, shotOf(k).takes, between(this.r, 0.6, 1) * (1 - 0.6 * this.ducked), between(this.r, -0.85, 0.85), between(this.r, 0.92, 1.05), 1, 0);
  }
  private shoot(key: string, takes: number, gain: number, pan: number, rate: number, far: number, priority: Priority) {
    let t = nextTake(this.r, takes, this.lastTake.get(key) ?? -1);
    // The first take of everything is rendered first: better that one again than nothing.
    if (!this.bank.get(`${key}/${t}`)) t = 0;
    const b = this.bank.get(`${key}/${t}`);
    this.lastTake.set(key, t);
    if (b) this.mixer.shot(b, { gain, pan: clamp(pan, -1, 1), rate, when: this.ctx.currentTime, far }, priority);
  }
}
