/** Et sted i kulissen, der er legetøj: en ladeport, en bus, en rutsjebane. Stedet er en Ting, som ikke kan flyttes, men som svarer og tager imod gæster. */
import type { G } from '../../engine/scene';
import type { Env } from '../../store';
import type { Rum } from '../rum';
import type { Ting } from '../ting';
import { hiss, sfx, tone } from '../../engine/audio';
import { ease, lerp, rand } from '../../engine/util';
import { billede } from '../lager';
import { vejret, weathered, type Look } from '../pynt';

export interface Saede { x: number; y: number; /** Gæstens størrelse. */ k: number; /** Står op i stedet for at sidde. */ staa?: boolean; /** Bag døren: klippes til hullet og er væk, når der er lukket. */ inde?: boolean }
export interface Sted {
  env: Env; w: number; h: number;
  at: (w: number, h: number) => readonly [number, number];
  /** Trykfeltet fra origo: x0, y0, x1, y1. */
  hit?: [number, number, number, number]; /** Hvor langt trykfeltet er fulgt med noget, der bevæger sig. */ skred?: (a: Ting) => readonly [number, number];
  /** Hvor meget længere fremme (eller tilbage) end origo stedet står. */
  z?: number;
  seats?: Saede[]; seatAt?: (a: Ting, i: number, t: number) => { x: number; y: number; rot: number };
  /** Åbningen, man kigger ind ad. */
  hul?: Path2D;
  /** Døren går op af sig selv, når en ven bæres hen til den. */
  doer?: boolean;
  lit?: boolean; n?: number; /** Hører til dagens lille nyhed (dag.ts) og står der ikke altid. */ dag?: boolean;
  draw: (g: G, a: Ting, o: Look) => void; /** Foran gæsterne. */ over?: (g: G, a: Ting, o: Look) => void;
  /** Tryk (kun i legen, aldrig i filmen). x og y fra origo. */
  tap: (r: Rum, a: Ting, x: number, y: number) => void;
  /** Noget, man kan tage med sig herfra. */
  grab?: (r: Rum, a: Ting, x: number, y: number) => string | null;
  /** Fingeren stryger hen over. */
  rub?: (r: Rum, a: Ting, x: number, y: number) => void;
  /** Lyd, drys og tilstand. Går gennem Rum.do, så filmen viser det samme. */
  ev?: (r: Rum, a: Ting, k: string, v: string) => void;
  /** Bevægelse, både i legen og i filmen. */
  step?: (r: Rum, a: Ting, dt: number) => void;
  /** Kun i legen. */
  live?: (r: Rum, a: Ting, dt: number) => void;
  seated?: (r: Rum, a: Ting, b: Ting, i: number) => void;
}

/** Stille del med eget udsnit (x0, y0, x1, y1) omkring origo, gemt med lys og sne. d er snelagets tykkelse. */
export function blok(g: G, key: string, [x0, y0, x1, y1]: readonly [number, number, number, number], o: Look, f: (q: G) => void, d = 0, zoom = 1) {
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; g.save(); g.translate(cx, cy);
  vejret(g, o, (v) => billede(g, `st${key}|${v.nat ? 'n' : ''}${v.sne && d ? 's' : ''}`, w, h, (q) => { q.save(); q.translate(-cx, -cy); f(q); q.restore(); weathered(q, q.getTransform().a, v.sne && d ? 1 : 0, v.nat, d, true); }, zoom)); g.restore();
}
/** En dørfløj, der svinger på sit hængsel i x. d = 1: den lukker mod højre, -1: mod venstre. */
export function floej(g: G, x: number, d: number, v: number, f: () => void) { g.save(); g.translate(x, 0); g.scale(d * (lerp(1, -0.76, ease.inOut(v)) || 0.01), 1); f(); g.restore(); }
export const knirk = (op = true) => { tone(op ? 190 : 260, { to: op ? 300 : 170, type: 'sawtooth', dur: 0.32, vol: 0.05, attack: 0.05 }); hiss(op ? 900 : 700, { to: op ? 1500 : 500, dur: 0.3, vol: 0.12, q: 3 }); };
export const gaester = (a: Ting) => a.load.filter((b): b is Ting => !!b);
/** Alle gæster gør noget, let forskudt. */
export const alle = (r: Rum, a: Ting, ev: string) => gaester(a).forEach((b, i) => void r.wait(0.12 + i * 0.14).then(() => b.on === a && r.do(b, ev)));
/** Åben og lukket dør. */
export const doer = (r: Rum, a: Ting) => { r.do(a, a.lit ? 'luk' : 'aabn'); if (a.lit) alle(r, a, 'hop'); };
export const doerEv = (a: Ting, k: string) => { if (k === 'aabn') { a.lit = true; knirk(); } else if (k === 'luk') { a.lit = false; knirk(false); bump(); } };
const bump = () => tone(120, { to: 70, dur: 0.12, vol: 0.4, at: 0.26 });
/** Blød overgang mod lit. */
export const mod = (a: Ting, dt: number, s = 5) => { a.v += ((a.lit ? 1 : 0) - a.v) * (1 - Math.exp(-s * dt)); };
/** Tænker et tal ned mod nul. */
export const sluk = (v: number, dt: number, s: number) => v * Math.exp(-s * dt);
export { rand, sfx };
