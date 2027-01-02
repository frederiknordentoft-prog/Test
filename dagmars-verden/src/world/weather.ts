// The free page has a sky one can reach: the sun and the moon are led along their way by a finger, and a cloud is touched for other weather.
import type { Frame } from '../core/frame';
import { clamp, damp, lerp, smooth } from '../core/math';
import type { RGB } from '../core/palette';
import { atHour, height, MOON, moonWay, newHour, shines, SUN, sunWay, toward } from './light';
import type { Light } from './scene';

/** hour 0..24. The rest 0..1. The only thing that is saved. */
export type Weather = { hour: number; cloud: number; rain: number; snow: number; wind: number };
/** In the morning after the night, when Viskeren has just opened its eyes. */
export const MORNING: Weather = { hour: 8, cloud: 0.25, rain: 0, snow: 0, wind: 0.2 };

type Air = Omit<Weather, 'hour'>;
/** One after the other, when a cloud is touched. */
export const KINDS = ['clear', 'cloud', 'rain', 'snow', 'wind'] as const;
export type KindOfWeather = (typeof KINDS)[number];
const AIRS: Record<KindOfWeather, Air> = {
  clear: { cloud: 0.15, rain: 0, snow: 0, wind: 0.2 }, cloud: { cloud: 0.7, rain: 0, snow: 0, wind: 0.32 }, rain: { cloud: 0.95, rain: 0.85, snow: 0, wind: 0.36 },
  snow: { cloud: 0.85, rain: 0, snow: 0.85, wind: 0.14 }, wind: { cloud: 0.42, rain: 0, snow: 0, wind: 1 },
};
const PARTS = ['cloud', 'rain', 'snow', 'wind'] as const;
/** What grey is by day and by night. */
const DAY: RGB = [1, 1.005, 1.03], DEEP: RGB = [0.84, 0.97, 1.3];
const GREY: RGB = [0.80, 0.84, 0.90], WET: RGB = [0.69, 0.76, 0.86], PALE: RGB = [0.95, 0.975, 1.02], MIST: RGB = [0.93, 0.945, 0.96];

/** A cut cloud. u: where it is across the sky, 0..1 of its round; v: how far down, in parts of the picture; w: how wide, of 40; from: how cloudy it must be for it to come. */
export type Cloud = { u: number; readonly v: number; readonly w: number; readonly h: number; readonly from: number; /** How much of it is there. */ k: number; /** Seconds since it was touched, or moved by itself. */ nod: number; pressed: boolean; x: number; y: number };
const cloud = (u: number, v: number, w: number, h: number, from: number): Cloud => ({ u, v, w, h, from, k: from < 0 ? 1 : 0, nod: 9, pressed: false, x: 0, y: 0 });
/** Half the width of the way of the sun, in halves of the picture, and where it is highest, from the top. */
const WIDE = 0.78, TOP = 0.17;
/** Css px that a finger may be off. */
const REACH = 48;
/** Seconds between two times something up there stirs by itself: until both a cloud and the sun have been touched once, and afterwards. */
const NODS = [9, 50] as const;

/** Owned by the World of a page with a giant. Nothing here is part of the rules, except that `now.wind` is heard. */
export class Heavens {
  /** What is seen now, on its way to what was asked for. */
  readonly now: Weather;
  /** Colours of this hour in this weather. */
  readonly tone = newHour();
  /** Snow that lies, and how wet everything is: both come slowly and stay for a while. */
  lies = 0; wet = 0;
  /** 0..1 on a clear noon: how strong the sun or the moon is. */
  lit = 1;
  /** From the middle of the picture, in halves of its width and, downwards, of its height; r in halves of the width. */
  readonly sun = { x: 0, y: 0, r: 0.052, lit: 0 }; readonly moon = { x: 0, y: 0, r: 0.046, lit: 0 };
  /** Far ones first. Some are always there: something must be left to touch. */
  readonly clouds: readonly Cloud[] = [
    cloud(0.50, 0.30, 11, 2.3, 0.28), cloud(0.84, 0.42, 9, 1.5, 0.45), cloud(0.20, 0.40, 10, 1.7, 0.38), cloud(0.67, 0.15, 15, 3.2, 0.52), cloud(0.03, 0.14, 15, 3.0, 0.62), cloud(0.37, 0.09, 16, 3.4, 0.72),
    cloud(0.95, 0.27, 12, 2.6, 0.35), cloud(0.29, 0.22, 8.5, 2.5, -1), cloud(0.74, 0.31, 7.5, 2.1, -1),
  ];
  /** What the sky is on its way to: this is what to save. */
  readonly want: Weather; private kind = 0; private led: 'sun' | 'moon' | null = null; private next = 5; private static known = false; private static moved = false;
  /** Seconds since the sun or the moon tugged at its way by itself; and whose turn it is. */
  private tug = 9; private turn = false;
  /** Where the horizon is in the picture, 0 top .. 1 bottom: set by whoever knows the land. */
  skyline = 0.7;
  constructor(was: Weather = MORNING) { this.now = { ...was }; this.want = { ...was }; this.set(was); }
  /** As it was left. */
  set(was: Weather): void {
    Object.assign(this.now, was); Object.assign(this.want, was);
    const off = (k: KindOfWeather) => PARTS.reduce((s, p) => s + Math.abs(AIRS[k][p] - was[p]), 0);
    this.kind = KINDS.indexOf(KINDS.reduce((a, b) => (off(b) < off(a) ? b : a)));
    this.lies = was.snow; this.wet = was.rain;
    for (const c of this.clouds) c.k = this.share(c);
    this.colours();
  }
  /** What was asked for last. */
  get weather(): KindOfWeather { return KINDS[this.kind]!; }
  private share(c: Cloud) { return c.from < 0 ? 1 : smooth(c.from - 0.12, c.from + 0.08, this.now.cloud); }

  /** What lies under a finger, css px: the sun or the moon to be led, or a cloud to be touched. */
  hit(f: Frame, x: number, y: number): 'sun' | 'cloud' | null {
    const w = f.resX / f.dpr / 2, h = f.resY / f.dpr / 2, { sun, moon, clouds } = this, near = (b: { x: number; y: number; r: number }) => b.y < 1.05 ? Math.hypot(x - w - b.x * w, y - h - b.y * h) - b.r * w : 1e9;
    if (Math.min(near(sun), near(moon)) < REACH) return 'sun';
    let best = -1, at = 1;
    clouds.forEach((c, i) => {
      if (c.k < 0.5) return;
      const q = Math.max(Math.abs(x - w - c.x * w) / (((c.w * 0.5) / 20) * w + 14), Math.abs(y - h - c.y * h) / (((c.h * 0.55) / 20) * w + 20));
      if (q < at) { at = q; best = i; }
    });
    clouds.forEach((c, i) => { c.pressed = i === best; });
    return best < 0 ? null : 'cloud';
  }
  /** The sun follows the finger along its way. Lifted, it stays there. */
  lead(f: Frame, x: number, y: number): void {
    const { want, sun, moon } = this, w = f.resX / f.dpr / 2, h = f.resY / f.dpr / 2, u = x / w - 1;
    Heavens.moved = true; this.tug = 9;
    this.led ??= Math.hypot(x - w - sun.x * w, y - h - sun.y * h) < Math.hypot(x - w - moon.x * w, y - h - moon.y * h) ? 'sun' : 'moon';
    const { from, hours } = this.led === 'sun' ? SUN : MOON;
    want.hour = (from + clamp((u / WIDE + 1) / 2, -0.07, 1.07) * hours) % 24;
  }
  /** Let go. There is always one of the two to get hold of again: whoever was led all the way down gives the sky to the other. */
  let(): void {
    const { want } = this, h = want.hour;
    this.led = null;
    if (h > 19.5 && h < 20.5) want.hour = h < 19.75 ? 19.5 : 20.5; else if (h > 5.3 && h < 6.2) want.hour = h < 5.7 ? 5.3 : 6.2;
  }
  /** The next weather. */
  stir(): void {
    this.kind = (this.kind + 1) % KINDS.length; Object.assign(this.want, AIRS[this.weather]); Heavens.known = true; this.next = NODS[Heavens.moved ? 1 : 0];
    for (const c of this.clouds) if (c.pressed) { c.nod = 0; c.pressed = false; }
  }
  /** 0 by day .. 1 in the middle of the night. */
  get night(): number { return this.tone.night; }
  /** What white paper looks like now. */
  get tint(): RGB { return this.tone.tint; }
  light(out: Light): Light {
    const { sun, moon, tone } = this, x = sun.x * sun.lit + moon.x * moon.lit, y = -0.5 - 0.55 * (height(sunWay(this.now.hour)) * sun.lit + height(moonWay(this.now.hour)) * moon.lit), l = Math.hypot(x, y);
    out.x = x / l; out.y = y / l;
    for (const i of [0, 1, 2] as const) out.color[i] = lerp(0.86 - 0.26 * tone.night, tone.light[i], this.lit);
    return out;
  }
  update(f: Frame): void {
    const { now, want, clouds } = this, { dt } = f;
    // The short way round, and with some weight.
    const off = ((want.hour - now.hour + 36) % 24) - 12;
    now.hour = (now.hour + off * (1 - Math.exp(-5 * dt)) + 24) % 24;
    for (const p of PARTS) { const d = want[p] - now[p]; now[p] += clamp(d, -0.45 * dt, 0.45 * dt) * 0.6 + d * (1 - Math.exp(-0.9 * dt)) * 0.4; }
    this.tug += dt;
    this.wet = damp(this.wet, Math.max(now.rain, 0.3 * (this.lies > 0.02 && now.snow < 0.1 ? 1 : 0)), now.rain > this.wet ? 0.4 : 0.07, dt);
    this.lies = damp(this.lies, now.snow > 0.3 ? 1 : 0, now.snow > 0.3 ? 0.14 * now.snow : 0.05 + 0.25 * now.rain, dt);
    if (f.revealR >= 0 && (this.next -= dt) < 0) {
      const seen = clouds.filter((c) => c.k > 0.7 && Math.abs(c.x) < 0.8);
      // One after the other they show that they can be touched, and whoever has been is done.
      this.turn = !Heavens.moved && (Heavens.known || !this.turn);
      if (this.turn) this.tug = 0; else if (seen.length) seen[Math.floor(f.time) % seen.length]!.nod = 0;
      this.next = NODS[Heavens.known && Heavens.moved ? 1 : 0];
    }
    const wind = (0.0016 + 0.02 * now.wind * now.wind) * (f.reducedMotion ? 0.3 : 1);
    for (const c of clouds) {
      c.k = this.share(c); c.nod += dt;
      // Nearer ones are quicker. Their round is wider than the picture, so that nobody sees them come from nowhere.
      c.u = (c.u + wind * dt * (0.5 + c.w / 16)) % 1;
      c.x = (c.u * 1.5 - 0.75) * 2; c.y = c.v * 2 - 1;
    }
    f.windX = 0.6 + 2 * now.wind;
    this.place(); this.colours();
    f.lightColor = this.beam.color; this.light(this.beam); f.lightX = this.beam.x; f.lightY = this.beam.y;
  }
  private readonly beam: Light = { x: 0, y: -1, color: [1, 1, 1] };

  private place(): void {
    const { now: { hour }, sun, moon, skyline, tug } = this, pull = tug < 2.4 ? 0.035 * Math.sin(tug * 5.2) * Math.exp(-tug * 1.3) : 0, low = clamp(skyline, 0.45, 0.9) + 0.03;
    for (const [b, way] of [[sun, sunWay(hour) + pull], [moon, moonWay(hour) + pull]] as const) { const up = height(way); b.x = (clamp(way, -0.5, 1.5) * 2 - 1) * WIDE; b.y = (low + (TOP - low) * up) * 2 - 1; b.lit = shines(way); }
  }
  private colours(): void {
    const { now, tone: t } = this, { cloud, rain, snow } = now, over = smooth(0.35, 0.95, cloud);
    atHour(now.hour, t);
    this.place();
    this.lit = Math.max(this.sun.lit, this.moon.lit) * (1 - 0.85 * over);
    const grey = (c: RGB, k: number) => { const l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; for (const i of [0, 1, 2] as const) c[i] = lerp(c[i], l * lerp(DAY[i], DEEP[i], t.night), k); };
    grey(t.tint, 0.55 * over);
    for (const i of [0, 1, 2] as const) { t.tint[i] *= lerp(1, GREY[i], over); t.tint[i] *= lerp(1, WET[i] / GREY[i], rain); t.tint[i] *= lerp(1, PALE[i] / GREY[i], snow); }
    for (const c of [t.top, t.mid, t.low, t.band, t.halo, t.light, t.bare]) grey(c, 0.75 * over + 0.15 * rain);
    for (const i of [0, 1, 2] as const) { t.top[i] = lerp(t.top[i], t.mid[i], 0.55 * over) * (1 - 0.14 * rain); t.mid[i] *= 1 - 0.13 * rain; t.low[i] *= 1 - 0.1 * over - 0.1 * rain; t.bare[i] *= 1 - 0.1 * over - 0.13 * rain; }
    toward(t.air, MIST, 0.5 * over);
  }
}
