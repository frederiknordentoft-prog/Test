import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FACTS, likeness, observe, TEMPLATES, terns, words, type Entry } from '../src/book/notes';
import type { Drawing } from '../src/core/types';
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
  }));
});
