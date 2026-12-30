import type { G } from '../engine/scene';
import type { Life } from './critters';
import { stub } from './stub';
export type DyrId = 'ko' | 'gris' | 'faar' | 'hane' | 'kanin' | 'killing' | 'hund' | 'svane' | 'raev' | 'pindsvin' | 'egern' | 'froe' | 'pingvin' | 'isbjoern' | 'sael' | 'rensdyr' | 'sneugle'
  | 'guli' | 'drage' | 'spoegelse' | 'robot' | 'rumvaesen' | 'superkat' | 'superkanin' | 'superbamse';
/** Dyr og væsner forfra. Origo ved fødderne, 130–200 høje. guli følger store.guli. */
export function dyr(g: G, id: DyrId, l: Life) { void l; stub(g, id, 130, 150, '#ffe08a'); }
