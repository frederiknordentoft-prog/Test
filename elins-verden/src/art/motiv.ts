import type { G } from '../engine/scene';
import { FIGS, type FigId } from './figures';
import { lin } from './envs';
import { store } from '../store';

/** Billederne på Puslebordet. Et motiv er altid 720 × 540 og lever: t er tiden i sekunder. */
export const MW = 720, MH = 540;
/** svaer: 1 = store, tydelige farver og figurer alle vegne, 3 = mange ens flader og små ting. */
export interface Motiv { id: string; svaer: 1 | 2 | 3; tegn: (g: G, t: number) => void }
const figur = (f: FigId, a: string, b: string): Motiv => ({ id: f, svaer: 1, tegn: (g, t) => { g.fillStyle = lin(g, 0, MH, a, b); g.fillRect(0, 0, MW, MH); g.save(); g.translate(MW / 2, MH - 60); g.scale(1.9, 1.9); FIGS[f].draw(g, { t, happy: true }); g.restore(); } });
export const MOTIVER: Motiv[] = [figur('kanin', '#cdeef7', '#a9dfa0'), figur('drage', '#ffe6c4', '#f7b98a'), figur('enhjoerning', '#ffd3e3', '#c9b6f5'), figur('pingvin', '#cfe4ff', '#eef7ff')];

/** Elins egne billeder: 'tegn:<nøgle>' (en tegning), 'pony:<nr>' (en pony fra salonen) og 'rum:<miljø>' (et rum, hun har indrettet). Tom, hvis hun ikke har lavet noget endnu. */
export async function egne(): Promise<string[]> { return store.ponies.map((_, i) => 'pony:' + i); }
/** Gør et motiv klar (tegninger hentes fra lageret). Skal afventes, før motivet tegnes. Returnerer false, hvis det ikke findes mere. */
export async function klar(id: string): Promise<boolean> { return MOTIVER.some((m) => m.id === id) || id.includes(':'); }
/** Tegner motivet i (0, 0)–(720, 540), klippet til. Et motiv, der er væk, bliver til det første. */
export function tegnMotiv(g: G, id: string, t: number) { const m = MOTIVER.find((o) => o.id === id) ?? MOTIVER[0]; g.save(); g.beginPath(); g.rect(0, 0, MW, MH); g.clip(); m.tegn(g, t); g.restore(); }
