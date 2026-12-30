/** En ny dag: første gang barnet kommer ind i et rum på en ny dag, er der sket én lille ting i nat. */
import { fx } from '../engine/particles';
import { say } from '../engine/audio';
import { ENVS, save, store, type Env, type Room } from '../store';
import { FIGS } from '../art/figures';
import type { Rum } from './rum';
import { GAEST, type Nyhed } from './steder/nyt';

/** Hvor nyheden ligger (andel af skærmens bredde og højde), og hvor man kan have sovet. */
const PLADS: Record<Env, [number, number]> = { gaard: [0.47, 0.735], slot: [0.62, 0.735], is: [0.42, 0.72], skov: [0.36, 0.73], by: [0.17, 0.75] };
const SENG: Record<Env, [string, number]> = { gaard: ['lade', 2], slot: ['taarndoer', 0], is: ['iglo', 1], skov: ['hule', 0], by: ['boks', 0] };
const FUND: Record<Env, Nyhed> = { gaard: 'orm', slot: 'gave', is: 'snemand', skov: 'ring', by: 'papirdrage' };
const idag = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const nummer = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };

/** Kaldes, når rummet er stillet op. tving bruges kun til at prøve af med. */
export function nyDag(r: Rum, room: Room | undefined, tving?: Nyhed) {
  const dag = idag(), gem = (store.rooms[r.env] ??= { items: [], time: 'dag', weather: 'sol' }), foerste = !room?.dag && !room?.items.length, ny = gem.dag !== dag || !!tving; if (ny) gem.nyt = undefined; gem.dag = dag; if (foerste && !tving) { save(); return; }
  const n = nummer() + ENVS.indexOf(r.env) * 2, valg = (gem.nyt as Nyhed | undefined) ?? (ny ? tving ?? (['brev', 'sovet', FUND[r.env]] as const)[n % 3] : undefined); if (!valg) return;
  gem.nyt = laeg(r, valg, n, ny) ?? undefined; save();
}
/** Ligger det uden for skærmen, kigger kameraet derhen. Har barnet selv panoreret, rykker vi ikke i det. */
const kig = (r: Rum, x: number) => { if (Math.abs(r.camX) < 2 && x > r.w - 80 && !r.optager) r.se(x); };
function laeg(r: Rum, valg: Nyhed, n: number, ny: boolean): Nyhed | null {
  const [px, py] = PLADS[r.env], stil = (id: string, x: number, y: number) => { const a = r.sted(id); a.x = a.hx = a.tx = a.px = x; a.y = a.hy = a.ty = y; a.flip = false; r.pose(a); return a; };
  if (valg === 'sovet') {
    const [seng, i] = SENG[r.env], h = r.has('sted:' + seng), her = new Set(r.ting.map((a) => a.ref)), ude = store.figs.filter((f) => !her.has('fig:' + f) && FIGS[f].kind !== 'folk' && FIGS[f].h < 190), ref = ude.length ? 'fig:' + ude[n % ude.length] : ''; if (!h || h.load.some(Boolean) || !ref || !ny) return ny ? laeg(r, FUND[r.env], n, ny) : null;
    const b = r.put({ ref, x: h.x, y: h.y, s: 1, flip: false }); r.mount(b, h, i); b.asleep = true; b.calm = 99; const s = h.S!.seats![i], a = stil('spor', h.x + s.x, h.y + s.y); a.rv = (h.x < r.W / 2 ? 1 : -1) * -300; a.spin = Math.min(130, r.h * 0.8 - h.y); a.px = h.x + (h.S!.doer ? 20 : 40) - a.x; a.to = (h.S!.doer ? -h.h * 0.7 : -60) - s.y; a.wob = 0; a.n = +(r.env === 'is' || r.weather === 'sne'); GAEST.set(a, ref); if (!r.ref) void r.wait(1.3).then(() => kig(r, h.x)); return 'sovet';
  }
  const a = stil(valg, r.w * px, r.h * py); a.flip = valg === 'brev' && r.env === 'is'; if (valg === 'brev') a.n = n % 997; else if (valg === 'gave') a.n = 0;
  if (ny && !r.ref) void r.wait(1.3).then(() => { if (a.node.dead || r.optager) return; kig(r, a.x); void r.wait(0.5).then(() => { fx.sparkle(a.x, a.y - a.h * 0.5, '#ffd75e', 16, 280); a.node.poke(7); if (valg !== 'brev') void say('leg.fund'); }); });
  return valg;
}
