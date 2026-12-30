import type { Sound } from '../store';
/** Mikrofon og afspilning. Midlertidig: ejes af rap-modulet. */
export const recorder = {
  /** Beder om mikrofonen. SKAL kaldes direkte fra en berøring (onTap). false = nej tak eller findes ikke. */
  async open(): Promise<boolean> { return false; },
  /** Starter optagelsen. Returnerer AudioContext-tiden for første sample. */
  start(): number { return 0; },
  stop(): Sound | null { return null; },
  /** 0–1, til en levende måler. */
  level(): number { return 0; },
  /** Slipper mikrofonen og gør lyden klar igen. Kald den altid, når scenen forlades. */
  close() {},
};
/** Afspiller en optagelse. at = AudioContext-tid. Returnerer en stopfunktion. */
export function playSound(s: Sound, fx = 'ren', at?: number): { stop(): void; dur: number } { void [fx, at]; return { stop() {}, dur: s.pcm.byteLength / 2 / s.rate }; }
