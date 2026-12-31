import type { Line } from './lines';
/**
 * Billedordene. Hvert ord har et ikon (art/icons.ts), en udtale (w.<id>), en rimfamilie og en forlyd.
 * De bruges i rim, forlyd, skrivning og rap, og de er også klistermærkerne i Legelandet.
 */
export const RHYMES = {
  at: ['kat', 'hat', 'skat', 'nat'], us: ['hus', 'mus'], is: ['is', 'gris'], and: ['and', 'mand', 'tand', 'vand'],
  ol: ['sol', 'stol'], og: ['tog', 'bog'], ane: ['hane', 'svane'], est: ['hest', 'fest', 'vest'], aal: ['baal', 'skaal', 'aal'],
  erne: ['stjerne', 'lanterne'], ugle: ['ugle', 'kugle'], oern: ['bjoern', 'oern'], in: ['kanin', 'delfin', 'rosin', 'appelsin'], o: ['ko', 'sko', 'bro'],
  oed: ['broed', 'groed'], ave: ['gave', 'mave'], ampe: ['lampe', 'svampe'], ukke: ['dukke', 'krukke'], ande: ['pande', 'spande'],
  il: ['bil', 'pil'], ost: ['ost', 'kost'], e: ['fe', 'ske', 'te'], ose: ['rose', 'pose'], ok: ['sok', 'kok'], y: ['sky', 'paraply'], ul: ['fugl', 'hjul', 'sommerfugl'], ejl: ['snegl', 'spejl'],
} as const;
const EXTRA = ['bus', 'fisk', 'maane', 'noegle', 'aeble', 'banan', 'ballon', 'loeve', 'raev', 'slange', 'blomst', 'robot', 'drage', 'krone', 'ring', 'hjerte', 'elefant', 'egern', 'aeg', 'telefon', 'krokodille', 'helikopter'] as const;
export type Rhyme = keyof typeof RHYMES;
export type WordId = (typeof RHYMES)[Rhyme][number] | (typeof EXTRA)[number];
export const WORDS = [...Object.values(RHYMES).flat(), ...EXTRA] as WordId[];
export const rhymeOf = (w: WordId) => (Object.keys(RHYMES) as Rhyme[]).find((r) => (RHYMES[r] as readonly string[]).includes(w));
/** Danske bogstaver: ae/oe/aa i nøglerne er æ/ø/å. */
export const spell = (w: WordId) => w.replace(/ae/g, 'æ').replace(/oe/g, 'ø').replace(/aa/g, 'å');
/** Første bogstav, fx 's' eller 'ae' (nøglen til b.<bogstav>). */
export const firstOf = (w: WordId) => (/^(ae|oe|aa)/.exec(w)?.[0] ?? w[0]);
export const word = (w: WordId) => `w.${w}` as Line;
export const letter = (l: string) => `b.${l}` as Line;
export const num = (n: number) => `n.${n}` as Line;
