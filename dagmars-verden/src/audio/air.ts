// What is in the air of the last page, from one end of the land to the other.
import { smooth } from '../core/math';
import type { Weather } from '../world/weather';
import type { Ambience } from './api';

const at = (x: number, x0: number, x1: number, far: number) => 1 - smooth(0, far, Math.max(x0 - x, x - x1));
/** x: where one stands. night, warmth 0..1. Before the colour there is nothing but room. */
export function whiteAir(x: number, sky: Weather, night: number, warmth: number): Ambience {
  const on = smooth(0.2, 1, warmth), wood = at(x, 126, 144, 26), dry = 1 - 0.8 * Math.max(sky.rain, sky.snow), loud = on * (1 - 0.55 * sky.snow);
  return {
    wind: loud * (0.12 + 0.75 * sky.wind) * (1 - 0.3 * wood), sea: 0.65 * loud * at(x, -20, 16, 46), leaves: loud * wood * (0.3 + 0.6 * sky.wind), water: 0.5 * loud * at(x, 105, 129, 14),
    rain: on * sky.rain, snow: on * sky.snow, crickets: 0.4 * on * night * dry * (1 - 0.6 * sky.wind) * smooth(10, 50, x), room: 1 - on,
  };
}
