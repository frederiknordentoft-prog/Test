import type { G } from '../engine/scene';
import { MH, MW, type Motiv } from './motiv-hjaelp';
import { LET } from './motiv-let';
import { MELLEM } from './motiv-mellem';
import { SVAER } from './motiv-svaer';
import { eget, egenGrund, egneMotiver, klarEget, slipMotiv, tegnEget } from './motiv-egne';

/** Billederne på Puslebordet. Et motiv er altid 720 × 540 og lever: t er tiden i sekunder, og t = 1 er det stille billede. */
export { MH, MW, slipMotiv, type Motiv };
export const MOTIVER: Motiv[] = [...LET, ...MELLEM, ...SVAER];
/** Motiver, som spillene selv tegner. Formspillet melder sig til: `motivKilde.form = (g, figur, t) => …` i (0, 0)–(720, 540); engen bag ved er tegnet. */
export const motivKilde = {} as { form?: (g: G, figur: string, t: number) => void };

/** Elins egne billeder: 'tegn:<nøgle>' (en tegning), 'pony:<nr>' (en pony fra salonen) og 'rum:<miljø>' (et rum, hun har indrettet). Tom, hvis hun ikke har lavet noget endnu. */
export const egne = (): Promise<string[]> => egneMotiver().catch(() => []);
/** Gør et motiv klar (tegninger hentes fra lageret). Skal afventes, før motivet tegnes. Returnerer false, hvis det ikke findes mere. */
export async function klar(id: string): Promise<boolean> { return MOTIVER.some((m) => m.id === id) || (id.startsWith('form:') ? !!motivKilde.form : id.includes(':') && klarEget(id)); }
/** Er motivet der nu? 'vent': en tegning er på vej fra lageret. 'vaek': et andet motiv vises i stedet. Spørges der, hentes det samtidig. */
export const motivNu = (id: string): 'klar' | 'vent' | 'vaek' => (MOTIVER.some((m) => m.id === id) || (id.startsWith('form:') && motivKilde.form) ? 'klar' : id.includes(':') ? eget(id) : 'vaek');
/** Billedet, der hænger i stedet for et, der er væk: altid det samme til det samme id. */
const andet = (id: string) => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0; return MOTIVER[Math.abs(h) % LET.length]; };
/** Et rum kan have et puslespil af sig selv på væggen: så dybt tegnes der aldrig. */
let inde = 0;
/** Tegner motivet i (0, 0)–(720, 540), klippet til. Et motiv, der er væk, bliver til et af de andre. */
export function tegnMotiv(g: G, id: string, t: number) {
  g.save(); g.beginPath(); g.rect(0, 0, MW, MH); g.clip(); inde++;
  try {
    const m = MOTIVER.find((o) => o.id === id);
    if (m) m.tegn(g, t); else if (motivNu(id) === 'vaek' || (inde > 1 && id.startsWith('rum:'))) andet(id).tegn(g, t); else if (id.startsWith('form:')) { egenGrund(g, 0, t); motivKilde.form!(g, id.slice(5), t); } else tegnEget(g, id, t);
  } finally { inde--; g.restore(); }
}
