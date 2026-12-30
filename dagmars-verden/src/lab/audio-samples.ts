// Four very different animals, for the lab, the tools and the tests.
import type { Voice } from '../audio/api';
export const SAMPLE_VOICES: Record<'mouse' | 'giraffe' | 'beetle' | 'whale', Voice> = {
  mouse: { pitch: 610, length: 0.75, formant: 1.75, roughness: 0.08, clicks: 0, seed: 11 },
  giraffe: { pitch: 190, length: 1.7, formant: 1.05, roughness: 0.2, clicks: 0, seed: 29 },
  beetle: { pitch: 300, length: 0.95, formant: 1.35, roughness: 0.3, clicks: 16, seed: 57 },
  whale: { pitch: 88, length: 1.4, formant: 0.68, roughness: 0.6, clicks: 0, seed: 83 },
};
