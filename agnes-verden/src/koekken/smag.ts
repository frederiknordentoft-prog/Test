import type { Line } from '../lines';
import type { GaestId } from './gaester';
import { del, erRegnbue, form, ret, TING, type Del, type MadId, type Ret, type Smag, type SovsId } from './mad';

/**
 * Smagen er en ren funktion af maden: samme ret giver altid samme svar, så hun kan lære gæsterne at kende.
 * Hver gæst har et tal for hver egenskab (sød, stinker, kød …), for tilberedningen og for sovsen.
 */
type Tilb = 'raa' | 'stegt' | 'braendt' | 'kogt' | 'smaat' | 'hel' | 'blendet';
interface Gane { smag: Partial<Record<Smag, number>>; tilb: Partial<Record<Tilb, number>>; sovs: Partial<Record<SovsId, number>>; id?: Partial<Record<MadId, number>> }
export const GANE: Record<GaestId, Gane> = {
  monster: { smag: { stinker: 1.5, orm: 1.3, slim: 1.3, fisk: 0.9, jord: 1, loeg: 0.9, stof: 1.1, koed: 0.5, ost: 0.6, boenne: 0.9, sur: 0.5, brus: 0.6, aeg: 0.3, hot: 0.8, kage: -1.5, soed: -0.7, frugt: -0.5, groent: -0.3, graes: -0.3, regnbue: -1, kold: -0.2, tyg: 0.6 }, tilb: { braendt: 1.7, raa: 0.4 }, sovs: { slim: 1.4, chili: 1, ketchup: 0.4, honning: -0.7, chokolade: -0.8, krymmel: -1.4, stjernedrys: -0.8 } },
  prinsesse: { smag: { soed: 1, frugt: 0.8, kage: 1.2, broed: 0.5, ost: 0.4, kold: 0.5, brus: 0.3, groent: 0.2, aeg: 0.4, koed: 0.1, fisk: -0.4, loeg: -1.2, orm: -2, stinker: -2, slim: -1.7, jord: -1.8, stof: -2, graes: -1, hot: -1, sur: -0.6, boenne: -0.2, regnbue: 1.2, tyg: 0.4 }, tilb: { braendt: -1.9, raa: -1.2, stegt: 0.3, smaat: 0.4, kogt: 0.1, blendet: 0.4 }, sovs: { ketchup: 0.1, honning: 0.7, chokolade: 1, krymmel: 0.9, slim: -1.7, chili: -1.4, stjernedrys: 1 } },
  enhjoerning: { smag: { groent: 0.9, graes: 1.4, frugt: 0.9, soed: 0.6, regnbue: 2, kage: 0.4, koed: -1.6, fisk: -1.5, aeg: -0.4, ost: -0.1, broed: 0.4, loeg: -0.5, stinker: -1.4, orm: -1.5, slim: -0.9, jord: -0.4, stof: -1.6, kold: 0.4, brus: 0.4, hot: -1.2, sur: -0.4, boenne: 0.4, tyg: 0.4 }, tilb: { braendt: -1.6, kogt: 0.2, hel: 0.1, blendet: 0.3 }, sovs: { krymmel: 1.3, honning: 0.7, chokolade: 0.3, ketchup: -0.4, slim: -1, chili: -1.2, stjernedrys: 1.4 }, id: { gulerod: 0.6, aeble: 0.4 } },
  trold: { smag: { jord: 1.6, groent: 0.3, loeg: 0.9, koed: 1.1, orm: 0.9, stinker: 0.6, boenne: 0.9, broed: 0.2, kage: -0.4, soed: -0.7, frugt: -0.3, kold: -1, graes: 0.3, fisk: 0.6, regnbue: -1.3, slim: 0.5, stof: 0.4, brus: -0.3, hot: 0.4, sur: -0.5, tyg: -0.5, ost: 0.4 }, tilb: { braendt: 0.4, kogt: 0.6, stegt: 0.2, hel: 0.2, smaat: -0.4 }, sovs: { ketchup: 0.2, honning: 0.6, chokolade: -0.2, krymmel: -1.4, slim: 0.5, chili: 0.4, stjernedrys: -1 }, id: { svamp: 0.8, kartoffel: 0.9 } },
  snemand: { smag: { kold: 1.7, soed: 0.3, frugt: 0.5, groent: 0.4, brus: 0.8, fisk: 0.8, koed: 0.2, kage: 0.4, broed: 0.2, ost: 0.2, stinker: -1, slim: -0.7, jord: -1, hot: -2, loeg: -0.3, orm: -0.8, stof: 0.2, graes: -0.4, regnbue: 0.6, aeg: 0.1, boenne: 0, tyg: 0.3, sur: 0.2 }, tilb: { stegt: -1, braendt: -1.8, kogt: -1.4, blendet: 0.8, raa: 0.4 }, sovs: { chili: -2.2, honning: 0.3, chokolade: 0.5, krymmel: 0.7, slim: -0.6, stjernedrys: 0.9 }, id: { gulerod: -1.4 } },
  mus: { smag: { ost: 1.8, broed: 1, kage: 0.8, soed: 0.4, aeg: 0.2, stinker: 0.1, koed: -0.2, fisk: -0.5, groent: 0.2, frugt: 0.6, loeg: -0.8, slim: -0.9, stof: -0.5, jord: -0.6, hot: -1.3, sur: -0.9, kold: -0.4, orm: -1.2, boenne: 0.4, graes: 0.1, regnbue: 0.6, tyg: 0.3, brus: 0.2 }, tilb: { braendt: -1.4, smaat: 0.5, hel: -0.1 }, sovs: { honning: 0.4, chokolade: 0.5, krymmel: 0.5, slim: -0.9, chili: -1.4, stjernedrys: 0.5 }, id: { majs: 0.8 } },
  drage: { smag: { hot: 2, koed: 1.2, loeg: 0.7, kold: -1.5, brus: 0.3, soed: -0.1, groent: -0.8, fisk: 0.7, stinker: 0.2, kage: 0.3, broed: 0.3, ost: 0.4, aeg: 0.7, slim: -0.7, jord: -0.5, stof: -0.7, graes: -1, regnbue: 0.3, sur: -0.3, orm: 0.2, boenne: 0.6, tyg: 0.3 }, tilb: { stegt: 0.6, braendt: 1.6, raa: -0.2, kogt: -0.6 }, sovs: { chili: 1.9, ketchup: 0.7, honning: 0.1, chokolade: 0.1, krymmel: -0.3, slim: -0.7, stjernedrys: 0.4 } },
  robot: { smag: { stof: 1.1, brus: 1.2, salt: 0.8, tyg: 1, hot: 0.8, soed: 0.2, slim: 1, groent: -0.8, frugt: -0.7, koed: -0.2, fisk: -0.8, jord: -1.2, kage: 0.2, broed: 0.4, ost: 0.5, orm: -0.6, kold: -0.5, graes: -1, regnbue: 0.9, boenne: 0.6, loeg: -0.6, aeg: 0.2 }, tilb: { braendt: -0.6, smaat: 0.6, hel: -0.1, blendet: 1.1, kogt: -0.6 }, sovs: { honning: 0.6, slim: 1.2, ketchup: 0.2, chokolade: 0.4, krymmel: 0.9, chili: 0.9, stjernedrys: 1.1 }, id: { majs: 0.8 } },
  pirat: { smag: { fisk: 1.4, koed: 0.7, sur: 1, salt: 0.5, loeg: 0.4, broed: 0.5, brus: 0.9, boenne: 0.7, kage: -0.2, soed: -0.1, frugt: 0.2, groent: -0.8, graes: -1, slim: -0.5, jord: -0.7, stof: -0.4, stinker: -0.6, orm: 0.2, regnbue: -0.3, tyg: 0.3, hot: 0.6, ost: 0.4, aeg: 0.4 }, tilb: { stegt: 0.4, braendt: -1, raa: -0.1 }, sovs: { ketchup: 0.7, chili: 0.8, krymmel: -0.8, slim: -0.5, stjernedrys: 0.2 }, id: { banan: 0.8 } },
};
const RAAT: MadId[] = ['boef', 'fisk', 'aeg', 'kartoffel', 'poelse'];
export const erStegt = (d: Del) => d.steg >= 0.6 && d.steg <= 2.45, erBraendt = (d: Del) => d.steg > 2.45, erKogt = (d: Del) => d.kog >= 0.4;
/** Hvad gæsten synes om én del. */
export function delsmag(g: GaestId, d: Del, i: Ret['i'] = ''): number {
  const G = GANE[g], T = G.tilb, b = erBraendt(d); let s = 0;
  for (const [k, v] of Object.entries(TING[d.id].smag)) s += v! * (G.smag[k as Smag] ?? 0);
  s += G.id?.[d.id] ?? 0; if (b) s = s * 0.4 + (T.braendt ?? 0); else if (erStegt(d)) s += T.stegt ?? 0;
  if (erKogt(d)) s += T.kogt ?? 0; if (!b && d.steg < 0.5 && !erKogt(d) && RAAT.includes(d.id)) s += T.raa ?? 0;
  if (i !== 'glas') s += d.snit >= 3 ? T.smaat ?? 0 : d.snit === 0 ? T.hel ?? 0 : 0;
  return s;
}
export type Grad = 'elsker' | 'god' | 'sjov' | 'blandet' | 'braek';
/** Det, der sker i kroppen, uanset om det smager godt. */
export type Saer = 'ild' | 'taarer' | 'sur' | 'boevs' | 'prut' | 'frys' | 'regnbue' | 'boble' | 'slim' | 'stjerner' | 'klister' | 'popcorn' | 'sod' | 'orm' | 'skaeg';
export interface Dom { grad: Grad; tal: number; saer: Saer[] }
export function smag(g: GaestId, r: Ret): Dom {
  const l = r.dele.map((d) => delsmag(g, d, r.i)); let s = l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
  if (r.i === 'glas') s += GANE[g].tilb.blendet ?? 0;
  for (const [k, n] of Object.entries(r.sovs)) if (n! > 0.08) { const v = (GANE[g].sovs[k as SovsId] ?? 0) * Math.min(1, 0.35 + n!); s += v; l.push(v * 1.1); }
  const hi = Math.max(...l), lo = Math.min(...l);
  const grad: Grad = l.length > 1 && hi >= 1 && lo <= -1 && Math.abs(s) < 1.3 ? 'blandet' : s >= 1.05 ? 'elsker' : s >= 0.3 ? 'god' : s > -0.55 ? 'sjov' : 'braek';
  return { grad, tal: s, saer: saerlig(r) };
}
export function saerlig(r: Ret): Saer[] {
  const har = (f: (d: Del) => boolean) => r.dele.some(f), v = (s: SovsId) => (r.sovs[s] ?? 0) >= 0.25, raa = (d: Del) => d.steg < 0.6 && !erKogt(d), u: Saer[] = [];
  if (v('chili')) u.push('ild');
  if (har((d) => d.id === 'regnbuegulerod') || (r.i !== '' && erRegnbue(r.dele))) u.push('regnbue');
  if (v('stjernedrys')) u.push('stjerner');
  if (har((d) => d.id === 'is' && form(d) !== 'vand')) u.push('frys');
  if (har((d) => d.id === 'citron' && raa(d))) u.push('sur');
  if (har((d) => d.id === 'loeg' && raa(d))) u.push('taarer');
  if (har((d) => d.id === 'tyggegummi')) u.push('boble');
  if (har((d) => d.id === 'sodavand')) u.push('boevs');
  if (har((d) => d.id === 'boenner')) u.push('prut');
  if (har((d) => form(d) === 'popcorn')) u.push('popcorn');
  if (har(erBraendt)) u.push('sod');
  if (r.i !== 'glas' && har((d) => d.id === 'orm' && raa(d) && d.snit < 2)) u.push('orm');
  if (v('slim') || har((d) => d.id === 'slimklat')) u.push('slim');
  if (v('honning') || har((d) => form(d) === 'smeltet')) u.push('klister');
  if (r.i === 'glas') u.push('skaeg');
  return u.slice(0, 2);
}

/** Ønsker: et billede i en tankeboble og en sætning. Opfyldes de ikke, sker der ingenting. */
export interface Oenske { id: string; line: Line; vis: Ret; hvem: GaestId[]; ok: (r: Ret) => boolean }
const a = (f: (d: Del) => boolean) => (r: Ret) => r.dele.some(f), er = (id: MadId, f: (d: Del) => boolean = () => true) => a((d) => d.id === id && f(d));
const O = (id: string, vis: Ret, hvem: GaestId[], ok: (r: Ret) => boolean): Oenske => ({ id, line: ('koekken.vil.' + id) as Line, vis, hvem, ok });
export const OENSKER: Oenske[] = [
  O('gulerod', ret(del('gulerod', { steg: 1.5 })), ['enhjoerning'], er('gulerod', erStegt)),
  O('jordbaer', { ...ret(del('jordbaer', { snit: 2 })), sovs: { chokolade: 0.8 } }, ['prinsesse', 'mus'], (r) => er('jordbaer')(r) && (r.sovs.chokolade ?? 0) > 0.1),
  O('braendt', ret(del('poelse', { steg: 3 })), ['monster', 'drage'], er('poelse', erBraendt)),
  O('burger', { ...ret(del('bolle', { snit: 1 }), del('boef', { steg: 1.6 }), del('ost', { steg: 1 }), del('tomat', { snit: 2 })) }, ['drage', 'pirat', 'prinsesse', 'robot'], (r) => er('bolle')(r) && a((d) => ['boef', 'poelse'].includes(d.id))(r)),
  O('suppe', { dele: [del('gulerod', { kog: 1 }), del('kartoffel', { kog: 1 })], sovs: {}, i: 'skaal' }, ['trold', 'enhjoerning', 'prinsesse'], (r) => r.i === 'skaal' && r.dele.length > 0),
  O('smoothie', { dele: [del('jordbaer'), del('banan')], sovs: {}, i: 'glas' }, ['prinsesse', 'snemand', 'enhjoerning', 'robot'], (r) => r.i === 'glas'),
  O('orm', { ...ret(del('orm')), sovs: { slim: 0.8 } }, ['monster', 'trold'], er('orm')),
  O('popcorn', ret(del('majs', { steg: 1.2 })), ['mus', 'prinsesse', 'robot'], er('majs', (d) => d.steg > 0.9)),
  O('is', ret(del('is')), ['snemand', 'prinsesse'], er('is')),
  O('ost', ret(del('ost', { snit: 2 })), ['mus'], er('ost')),
  O('chili', { ...ret(del('boef', { steg: 1.6 })), sovs: { chili: 1 } }, ['drage', 'pirat'], (r) => (r.sovs.chili ?? 0) > 0.1),
  O('kage', { ...ret(del('kage')), sovs: { krymmel: 1 } }, ['prinsesse', 'enhjoerning', 'mus'], (r) => er('kage')(r) && (r.sovs.krymmel ?? 0) > 0.1),
];
