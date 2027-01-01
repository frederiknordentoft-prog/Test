import type { InkId, PageId, PigmentId } from './types';
export type RGB = [number, number, number];
export const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;

/** The faded world, before colour returns. */
export const FADED = { dark: hex('#4A4F5C'), mid: hex('#A9ABB0'), light: hex('#E3E3E0') };
export const SHORE = { dark: hex('#17324D'), mid: hex('#5B8FA8'), light: hex('#E9DFC7'), accent: hex('#E4572E') };
export const FOREST = { dark: hex('#10261F'), mid: hex('#3E6B52'), light: hex('#C9D8A6'), accent: hex('#F0A830') };
export const NIGHT = { dark: hex('#0B1026'), mid: hex('#2F3E7A'), light: hex('#A8B8E8'), accent: hex('#7CF2D0') };
/** Where everything has been rubbed out. */
export const WHITE = { dark: hex('#8E9198'), mid: hex('#D9DADD'), light: hex('#FAFAF8') };
export const PAPER = hex('#F4EEDF');

export const INK_COLOR: Record<InkId, RGB> = {
  ink: hex('#1B2333'), feather: hex('#F7F3E8'), graphite: hex('#565B66'), amber: hex('#C9781E'), glow: hex('#7CF2D0'),
};
export const INK_DENSITY: Record<InkId, number> = { ink: 1, feather: 0.35, graphite: 2.6, amber: 1.1, glow: 0.8 };
export const PIGMENT_COLOR: Record<PigmentId, RGB> = {
  coral: hex('#E4572E'), sea: hex('#2F7F9E'), ochre: hex('#D9A441'), dusk: hex('#8A5A83'),
  fir: hex('#3F7A5C'), russet: hex('#8E4B36'), leaf: hex('#A3B34C'), night: hex('#46508F'),
  moon: hex('#8FA4D8'), abyss: hex('#1F4E63'), dew: hex('#6FC2AE'), dawn: hex('#D98A8F'),
};
/** Restoring a page gives its pigment; the last one gives all of the land. */
export const PAGE_PIGMENT: Partial<Record<PageId, PigmentId>> = { shore: 'coral', chasm: 'sea', crevice: 'ochre', gale: 'dusk', pond: 'fir', lever: 'russet', trunk: 'leaf', sleeper: 'night', dark: 'moon', deep: 'abyss', thread: 'dew', hand: 'dawn' };
export const PAGE_ORDER: PageId[] = ['shore', 'chasm', 'crevice', 'gale', 'pond', 'lever', 'trunk', 'sleeper', 'dark', 'deep', 'thread', 'hand', 'white'];
