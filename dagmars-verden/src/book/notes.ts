// What the book writes about a creature: dry, exact, and never a word of praise.
import { PAGE_ORDER } from '../core/palette';
import { hash, rng } from '../core/rng';
import type { Abilities, Drawing, Limb, LimbKind, PageId, Rig, SolutionTag } from '../core/types';

export type Entry = { drawing: Drawing; rig: Rig; abilities: Abilities };

/** Word for word from the plan, as whole sentences; the last one is not about an animal. No other claims about nature are made anywhere. */
export const FACTS: Record<PageId, string> = {
  shore: 'Giraf: en nyfødt unge rejser sig typisk inden for en time.',
  chasm: 'Kænguru: senerne i benene virker som fjedre.',
  crevice: 'Blæksprutte: kan klemme sig gennem snævre huller, for den har ingen knogler.',
  gale: 'Albatros: vingefang på op til omkring 3,5 meter.',
  pond: 'Havodder: har dyrerigets tætteste pels, som holder på luft.',
  lever: 'Elefant: voksne elefanter kan ikke hoppe.',
  trunk: 'Gekko: millioner af bittesmå hår under tæerne.',
  sleeper: 'Ugle: fjerene gør flugten næsten lydløs.',
  dark: 'Dybhavstudsefisk: lokker med lys fra bakterier.',
  deep: 'Kaskelot: kan dykke mere end 1.000 meter.',
  thread: 'Vandløber: fordeler vægten og står på vandet.',
  hand: 'Firben: mange arter kan kaste halen og gro en ny.',
  white: 'Viskeren: nogen gjorde den aldrig færdig. Det er den nu.',
};
export const TAG_WORD: Record<SolutionTag, string> = { over: 'over', under: 'under', through: 'igennem', heavy: 'tungt', light: 'let', together: 'sammen' };

/** Danish decimals, and never more precise than a ruler: whole or half squares. */
export const terns = (v: number) => { const h = Math.max(0.5, Math.round(v * 2) / 2); return `${String(h).replace('.', ',')} tern`; };
const COUNT = ['Ingen', 'Ét', 'To', 'Tre', 'Fire', 'Fem', 'Seks', 'Syv', 'Otte', 'Ni', 'Ti'];
const count = (n: number) => COUNT[n] ?? String(n);
const WEIGHT: [number, string][] = [[1, 'et frø'], [4, 'en mus'], [10, 'et egern'], [23, 'en kat'], [31, 'en hund'], [46, 'et får'], [80, 'en ko'], [Infinity, 'et klaver']];
export const likeness = (mass: number) => WEIGHT.find(([m]) => mass <= m)![1];

type Facts = {
  e: Entry; legs: Limb[]; wings: Limb[]; tail: Limb | null; heads: Limb[]; horns: number; eyes: number; w: number; h: number;
  /** Centre of mass outside the middle of the feet, in parts of the height. - is left. */
  lean: number; legLen: number; stance: number;
};
type Kind = 'size' | 'weight' | 'stance' | 'legs' | 'eyes' | 'wings' | 'tail' | 'way' | 'speed' | 'step' | 'leap' | 'wind' | 'head' | 'ink' | 'depth' | 'light';
type Template = { kind: Kind; when: (f: Facts) => boolean; say: (f: Facts) => string; /** Default 1. Rare traits are worth more. */ weight?: number };

const gait = (f: Facts, w: Rig['locomotion']) => f.e.rig.locomotion === w;
/** Eyes alone see two squares; the rest is glow. */
const shines = (f: Facts) => f.e.abilities.lightRadius > 2;
/** First drawn in the night. What is already written in a book stays word for word, so whatever is new here only speaks of those. */
const late = (f: Facts) => PAGE_ORDER.indexOf(f.e.drawing.pageId) >= PAGE_ORDER.indexOf('dark');
export const TEMPLATES: Template[] = [
  { kind: 'legs', when: (f) => f.legs.length > 0, say: (f) => `Benlængde ${terns(f.legLen)}.`, weight: 2 },
  { kind: 'legs', when: (f) => f.legs.length > 1 && spread(f.legs) > 0.35, say: () => 'Benene er ikke enige om længden.', weight: 2 },
  { kind: 'legs', when: (f) => f.legs.length % 2 === 1 && f.legs.length > 1, say: (f) => `${count(f.legs.length)} ben. Ét er i overskud.`, weight: 3 },
  { kind: 'legs', when: (f) => f.legs.length >= 6, say: (f) => `${count(f.legs.length)} ben, og de skiftes.`, weight: 3 },
  { kind: 'legs', when: (f) => f.legs.length === 1, say: () => 'Ét ben. Det må række.', weight: 4 },
  { kind: 'size', when: (f) => f.h >= f.w, say: (f) => `Højde ${terns(f.h)}.` },
  { kind: 'size', when: (f) => f.w > f.h, say: (f) => `${terns(f.w)} fra ende til anden.` },
  { kind: 'size', when: (f) => f.h <= 2.6, say: () => 'Lav nok til små huller.', weight: 2 },
  { kind: 'size', when: (f) => f.h >= 8, say: () => 'Ser over det meste.', weight: 2 },
  { kind: 'weight', when: () => true, say: (f) => `Vejer som ${likeness(f.e.abilities.mass)}.`, weight: 2 },
  { kind: 'stance', when: (f) => f.lean < -0.07, say: () => 'Hælder til venstre.', weight: 3 },
  { kind: 'stance', when: (f) => f.lean > 0.07, say: () => 'Hælder til højre.', weight: 3 },
  { kind: 'stance', when: (f) => Math.abs(f.lean) < 0.02 && f.legs.length > 1, say: () => 'Står lige.' },
  { kind: 'stance', when: (f) => f.stance > 0 && f.h / f.stance > 3, say: () => 'Vælter, hvis man puster.', weight: 3 },
  { kind: 'eyes', when: (f) => f.eyes === 0, say: () => 'Ingen øjne. Finder vej alligevel.', weight: 2 },
  { kind: 'eyes', when: (f) => f.eyes === 1, say: () => 'Ét øje, vidt åbent.', weight: 2 },
  { kind: 'eyes', when: (f) => f.eyes > 2, say: (f) => `${count(f.eyes)} øjne. Ser også bagud.`, weight: 3 },
  { kind: 'wings', when: (f) => f.wings.length > 0, say: (f) => `Vingefang ${terns(span(f))}.`, weight: 3 },
  { kind: 'wings', when: (f) => f.wings.length > 0 && (f.e.abilities.wingLoading ?? 9) >= 3, say: () => 'Vingerne er mest til pynt.', weight: 3 },
  { kind: 'wings', when: (f) => f.e.abilities.flaps > 0, say: () => 'Tre vingeslag, så er det slut.', weight: 3 },
  { kind: 'tail', when: (f) => f.tail !== null, say: (f) => `Halen måler ${terns(f.tail!.length)}.` },
  { kind: 'tail', when: (f) => f.tail !== null && f.tail.length > Math.max(3, f.w * 0.5), say: () => 'Halen kommer lidt senere end resten.', weight: 3 },
  { kind: 'head', when: (f) => f.heads.length > 1, say: (f) => `${count(f.heads.length)} hoveder, delte meninger.`, weight: 4 },
  { kind: 'head', when: (f) => f.horns > 0, say: () => 'Spidser foroven. Formål ukendt.', weight: 2 },
  { kind: 'way', when: (f) => gait(f, 'slither'), say: () => 'Ingen ben. Savner dem ikke.', weight: 4 },
  { kind: 'way', when: (f) => gait(f, 'roll'), say: () => 'Ruller helst. Standser nødigt.', weight: 4 },
  { kind: 'way', when: (f) => gait(f, 'hop'), say: () => 'Hopper i stedet for at gå.', weight: 2 },
  { kind: 'way', when: (f) => f.e.rig.fallback, say: () => 'Art ubestemt. Bevæger sig.', weight: 4 },
  { kind: 'speed', when: (f) => f.e.abilities.walkSpeed > 5.5, say: () => 'Kigger ikke tilbage.' },
  { kind: 'speed', when: (f) => f.e.abilities.walkSpeed < 3.8, say: () => 'Har ikke travlt.', weight: 2 },
  { kind: 'step', when: (f) => f.e.abilities.footPressure > 13, say: () => 'Sætter dybe spor.', weight: 2 },
  { kind: 'step', when: (f) => f.e.abilities.footPressure < 1, say: () => 'Sætter næsten ingen spor.', weight: 2 },
  { kind: 'step', when: (f) => f.e.abilities.noise > 0.7, say: () => 'Høres, før det ses.', weight: 2 },
  { kind: 'step', when: (f) => f.e.abilities.noise < 0.15, say: () => 'Høres ikke.' },
  { kind: 'step', when: (f) => late(f) && f.e.abilities.footPressure < 0.5, say: () => 'Træder, som om gulvet er tyndt.', weight: 3 },
  { kind: 'step', when: (f) => late(f) && f.legs.length >= 6 && f.e.abilities.footPressure < 2, say: () => 'Vægten er delt ud på mange fødder.', weight: 3 },
  { kind: 'leap', when: (f) => f.e.abilities.jumpHeight >= 2, say: (f) => `Springer ${terns(f.e.abilities.jumpHeight)} op.` },
  { kind: 'leap', when: (f) => f.e.abilities.jumpHeight < 1.2, say: () => 'Springer nødigt.', weight: 2 },
  { kind: 'wind', when: (f) => f.e.abilities.windFactor > 1.2, say: () => 'Holdes inde i blæsevejr.', weight: 2 },
  { kind: 'ink', when: (f) => share(f, 'feather') > 0.5, say: () => 'Mest kridt. Støver lidt.', weight: 3 },
  { kind: 'ink', when: (f) => share(f, 'graphite') > 0.5, say: () => 'Mest grafit. Smitter af.', weight: 3 },
  { kind: 'ink', when: (f) => share(f, 'graphite') > 0.1 && share(f, 'graphite') <= 0.5, say: () => 'Lidt grafit i kroppen. Det kan mærkes.', weight: 3 },
  { kind: 'ink', when: (f) => share(f, 'amber') > 0.5, say: () => 'Mest rav. Klistrer en smule.', weight: 3 },
  { kind: 'step', when: (f) => f.e.abilities.climbs && share(f, 'amber') <= 0.5, say: () => 'Hænger ved.', weight: 3 },
  { kind: 'light', when: shines, say: (f) => `Lyser ${terns(f.e.abilities.lightRadius)} frem.`, weight: 3 },
  { kind: 'light', when: (f) => shines(f) && f.e.abilities.lightRadius < 4, say: () => 'Lyser lidt. Nok til at læse ved.', weight: 4 },
  { kind: 'light', when: (f) => f.e.abilities.lightRadius >= 4, say: () => 'Lyser op. Egner sig ikke til gemmeleg.', weight: 4 },
  { kind: 'ink', when: (f) => share(f, 'glow') > 0.5, say: () => 'Tændt. Kontakten er ikke fundet.', weight: 3 },
  { kind: 'ink', when: (f) => share(f, 'glow') > 0 && share(f, 'graphite') > 0.1, say: () => 'Lys og grafit. Det ene synker med det andet.', weight: 3 },
  { kind: 'depth', when: (f) => f.e.abilities.density > 1.6, say: () => 'Synker som en sten.', weight: 3 },
  { kind: 'depth', when: (f) => f.e.abilities.density < 0.6, say: () => 'Ligger højt i vandet.', weight: 2 },
  { kind: 'depth', when: (f) => f.e.abilities.density >= 0.6 && f.e.abilities.density < 0.95, say: () => 'Flyder, men kun lige.', weight: 2 },
];

const spread = (l: Limb[]) => { const v = l.map((q) => q.length), hi = Math.max(...v); return hi > 0 ? (hi - Math.min(...v)) / hi : 0; };
const span = (f: Facts) => (f.wings.length > 1 ? Math.max(...f.wings.map((w) => Math.max(w.tip.x, w.root.x))) - Math.min(...f.wings.map((w) => Math.min(w.tip.x, w.root.x))) : f.wings[0]!.length * 2);
const share = (f: Facts, ink: string) => { const pens = f.e.drawing.strokes.filter((s) => s.tool === 'pen'), n = pens.reduce((a, s) => a + s.pts.length, 0); return n ? pens.filter((s) => s.ink === ink).reduce((a, s) => a + s.pts.length, 0) / n : 0; };

function read(e: Entry): Facts {
  const { rig } = e, of = (k: LimbKind) => rig.limbs.filter((l) => l.kind === k), legs = of('leg'), c = rig.contacts, tails = of('tail');
  const stance = c.length > 1 ? c[c.length - 1]! - c[0]! : 0, middle = c.length > 1 ? (c[0]! + c[c.length - 1]!) / 2 : 0;
  return {
    e, legs, wings: of('wing'), tail: tails.sort((a, b) => b.length - a.length)[0] ?? null, heads: of('head'), horns: of('horn').length, eyes: rig.eyes.length, w: rig.bounds.w, h: rig.bounds.h,
    lean: c.length > 1 ? -middle / Math.max(1, rig.bounds.h) : 0, legLen: legs.length ? legs.reduce((n, l) => n + l.length, 0) / legs.length : 0, stance,
  };
}

export const words = (s: string) => s.trim().split(/\s+/).length;
/** Two or three short observations, at most 12 words in all. The same drawing is always described the same way. */
export function observe(e: Entry): string {
  const f = read(e), r = rng(hash(e.drawing.id)), used = new Set<Kind>(), out: string[] = [];
  const open = TEMPLATES.filter((t) => t.when(f)).map((t) => ({ t, k: (0.35 + r()) * (t.weight ?? 1) })).sort((a, b) => b.k - a.k);
  const measured = open.find(({ t }) => /\d/.test(t.say(f)));
  // Begin with something measured, as any proper note does.
  for (const c of measured ? [measured, ...open] : open) {
    if (out.length === 3) break;
    const s = c.t.say(f);
    if (used.has(c.t.kind) || words([...out, s].join(' ')) > 12) continue;
    used.add(c.t.kind); out.push(s);
  }
  return out.join(' ');
}
