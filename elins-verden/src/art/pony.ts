import type { G } from '../engine/scene';
import type { PonySpec } from '../store';
import type { Life } from './critters';
import { stub } from './stub';
export type PonyId = 'pony' | 'enhjoerning' | 'pegasus' | 'superpony' | 'ispony' | 'festpony';
export const PONIES: Record<PonyId, PonySpec> = {
  pony: { body: '#ffb3d1', mane: '#9b6bdf' }, enhjoerning: { body: '#fffaf0', mane: '#ff8fba', mane2: '#6cc4ef', horn: true }, pegasus: { body: '#bfe6fb', mane: '#ff9a3d', mane2: '#ffcb3a', wings: true },
  superpony: { body: '#ff8a7a', mane: '#3f9cf0', cape: '#ffcb3a' }, ispony: { body: '#dff3ff', mane: '#7fb8f5', pattern: 'stjerner', sparkle: true }, festpony: { body: '#ffe08a', mane: '#ff6258', mane2: '#4fbf63', bow: '#ff8fba' },
};
/** Rytterens sæde i ponyens koordinater. */
export const SADDLE: [number, number] = [-8, -108];
/** Pony fra siden, ser mod højre. Origo ved hovene, ca. 200 høj og 200 bred. */
export function pony(g: G, l: Life, s: PonySpec) { void l; stub(g, 'pony', 180, 180, s.body); }
