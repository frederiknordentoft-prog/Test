// The free page has a sky one can reach: the sun and the moon are led along their way by a finger, and a cloud is touched for other weather.
import type { Frame } from '../core/frame';
import type { Light } from './scene';

/** hour 0..24. The rest 0..1. The only thing that is saved. */
export type Weather = { hour: number; cloud: number; rain: number; snow: number; wind: number };
/** In the morning after the night, when Viskeren has just opened its eyes. */
export const MORNING: Weather = { hour: 8, cloud: 0.25, rain: 0, snow: 0, wind: 0.2 };

/** Owned by the World of a page with a giant. Nothing here is part of the rules, except that `now.wind` is heard. */
export class Heavens {
  /** What is seen now, on its way to what was asked for. */
  readonly now: Weather;
  constructor(was: Weather = MORNING) { this.now = { ...was }; }
  /** What lies under a finger, css px: the sun or the moon to be led, or a cloud to be touched. */
  hit(_f: Frame, _x: number, _y: number): 'sun' | 'cloud' | null { return null; }
  /** The sun follows the finger along its way. Lifted, it stays there. */
  lead(_f: Frame, _x: number, _y: number): void {}
  /** The next weather. */
  stir(): void {}
  /** 0 by day .. 1 in the middle of the night. */
  get night(): number { return 0; }
  light(out: Light): Light { return out; }
  update(_f: Frame): void {}
}
