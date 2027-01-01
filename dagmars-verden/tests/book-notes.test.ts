import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FACTS, likeness, observe, TEMPLATES, terns, words, type Entry } from '../src/book/notes';
import type { Drawing, InkId, PageId } from '../src/core/types';
import { deriveAbilities } from '../src/creature/abilities';
import { buildRig } from '../src/rig/build';

const entries: Entry[] = readdirSync('fixtures/golden').filter((n) => n.endsWith('.json') && n !== 'expected.json').map((n) => {
  const drawing = JSON.parse(readFileSync(`fixtures/golden/${n}`, 'utf8')) as Drawing, rig = buildRig(drawing);
  return { drawing, rig, abilities: deriveAbilities(rig, drawing) };
});

describe('observations', () => {
  it('has at least 25 ways of saying something', () => expect(TEMPLATES.length).toBeGreaterThanOrEqual(25));
  it('says something short and dry about every drawing, and the same thing twice', () => {
    for (const e of entries) {
      const s = observe(e);
      expect(s, e.drawing.id).toBe(observe(e));
      expect(words(s), s).toBeGreaterThan(1);
      expect(words(s), s).toBeLessThanOrEqual(12);
      expect(s).not.toMatch(/[!?%]|NaN|undefined|\b(flot|godt|dygtig|sej|super|fin|smuk)t?\b/i);
    }
  });
  it('has something to say about every ink, still in twelve words', () => {
    const say = (ink: InkId) => entries.map(({ drawing: d, rig: r }) => { const drawing = { ...d, strokes: d.strokes.map((s) => ({ ...s, ink })) }, rig = { ...r, limbs: r.limbs.map((l) => ({ ...l, tipInk: ink })) }; return observe({ drawing, rig, abilities: deriveAbilities(rig, drawing) }); });
    for (const [ink, own] of [['graphite', /grafit|sten/], ['amber', /rav\.|Hænger ved/], ['feather', /kridt|højt i vandet/], ['glow', /[Ll]yse?r? |Tændt/]] as const) {
      const all = say(ink);
      for (const s of all) { expect(words(s), s).toBeLessThanOrEqual(12); expect(s).not.toMatch(/[!?%]|NaN|undefined/); }
      expect(all.filter((s) => own.test(s)).length, ink).toBeGreaterThan(all.length * 0.4);
    }
    for (const s of say('ink')) expect(s).not.toMatch(/[Ll]yser|Tændt|grafit|rav\.|kridt|som en sten|vandet|Hænger/);
  });
  it('only says the new things about whoever was first drawn in the night', () => {
    const fresh = /gulvet er tyndt|mange fødder/, on = (pageId: PageId) => entries.flatMap(({ drawing: d, rig }) => 'abcde'.split('').map((k) => { const drawing = { ...d, id: d.id + k, pageId, strokes: d.strokes.map((s) => ({ ...s, ink: 'feather' as const })) }; return observe({ drawing, rig, abilities: deriveAbilities(rig, drawing) }); }));
    for (const s of [...on('shore'), ...on('sleeper')]) expect(s).not.toMatch(fresh);
    expect(on('dark').some((s) => fresh.test(s))).toBe(true);
    expect(on('hand').some((s) => fresh.test(s))).toBe(true);
  });
  it('leaves what is already written in a book word for word', () => {
    const note = (name: string, id: string) => { const d = JSON.parse(readFileSync(`fixtures/golden/${name}.json`, 'utf8')) as Drawing, drawing = { ...d, id, strokes: d.strokes.map((s) => ({ ...s, ink: 'feather' as const })) }, rig = buildRig(drawing); return observe({ drawing, rig, abilities: deriveAbilities(rig, drawing) }); };
    expect(note('spider', 'a')).toBe('Benlængde 5,5 tern. Vejer som et egern. Sætter næsten ingen spor.');
    expect(note('snake', 'e')).toBe('Halen måler 7,5 tern. Mest kridt. Støver lidt. Vejer som en mus.');
  });
  it('is not the same note over and over', () => expect(new Set(entries.map(observe)).size).toBeGreaterThan(entries.length * 0.6));
  it('writes numbers the Danish way', () => { expect(terns(2.4)).toBe('2,5 tern'); expect(terns(5.1)).toBe('5 tern'); expect(terns(0)).toBe('0,5 tern'); });
  it('weighs', () => { expect(likeness(0.1)).toBe('et frø'); expect(likeness(1e6)).toBe('et klaver'); });
});

describe('facts', () => {
  it('are word for word those of the plan, with their full stop', () => expect(FACTS).toEqual({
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
  }));
});
