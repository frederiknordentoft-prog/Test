import type { G } from '../engine/scene';
import { store } from '../store';
import { MH, MW, type Motiv } from './motiv-hjaelp';
import { LET } from './motiv-let';
import { MELLEM } from './motiv-mellem';
import { SVAER } from './motiv-svaer';

/** Billederne på Puslebordet. Et motiv er altid 720 × 540 og lever: t er tiden i sekunder. */
export { MH, MW, type Motiv };
export const MOTIVER: Motiv[] = [...LET, ...MELLEM, ...SVAER];

/** Elins egne billeder: 'tegn:<nøgle>' (en tegning), 'pony:<nr>' (en pony fra salonen) og 'rum:<miljø>' (et rum, hun har indrettet). Tom, hvis hun ikke har lavet noget endnu. */
export async function egne(): Promise<string[]> { return store.ponies.map((_, i) => 'pony:' + i); }
/** Gør et motiv klar (tegninger hentes fra lageret). Skal afventes, før motivet tegnes. Returnerer false, hvis det ikke findes mere. */
export async function klar(id: string): Promise<boolean> { return MOTIVER.some((m) => m.id === id) || id.includes(':'); }
/** Tegner motivet i (0, 0)–(720, 540), klippet til. Et motiv, der er væk, bliver til det første. */
export function tegnMotiv(g: G, id: string, t: number) { const m = MOTIVER.find((o) => o.id === id) ?? MOTIVER[0]; g.save(); g.beginPath(); g.rect(0, 0, MW, MH); g.clip(); m.tegn(g, t); g.restore(); }
