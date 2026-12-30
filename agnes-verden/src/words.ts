/**
 * Billedordene. Hvert ord har et ikon (art/icons.ts).
 * Kommer fra Elins Verden og kan bruges frit som billeder i spillene.
 */
export const RHYMES = {
  at: ['kat', 'hat', 'skat', 'nat'], us: ['hus', 'mus'], is: ['is', 'gris'], and: ['and', 'mand', 'tand', 'vand'],
  ol: ['sol', 'stol'], og: ['tog', 'bog'], ane: ['hane', 'svane'], est: ['hest', 'fest', 'vest'], aal: ['baal', 'skaal', 'aal'],
  erne: ['stjerne', 'lanterne'], ugle: ['ugle', 'kugle'], oern: ['bjoern', 'oern'], in: ['kanin', 'delfin', 'rosin'], o: ['ko', 'sko', 'bro'],
  oed: ['broed', 'groed'], ave: ['gave', 'mave'], ampe: ['lampe', 'svampe'], ukke: ['dukke', 'krukke'], ande: ['pande', 'spande'],
} as const;
const EXTRA = ['bus', 'fisk', 'maane', 'noegle', 'aeble', 'banan', 'ballon', 'loeve', 'raev', 'slange', 'blomst', 'fe', 'robot', 'drage', 'krone', 'ring', 'hjerte', 'sok', 'elefant', 'egern'] as const;
export type Rhyme = keyof typeof RHYMES;
export type WordId = (typeof RHYMES)[Rhyme][number] | (typeof EXTRA)[number];
