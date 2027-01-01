// What she has read, and how she likes the page. Kept on this device only.
export type Settings = { /** 0..2 */ size: number; split: boolean; evening: boolean; sound: number };
export type Saved = { /** Story number -> pages read, furthest. */ pages: Record<number, number>; /** Story number -> where the bookmark lies, page index. */ mark: Record<number, number>; /** Times read to the end. */ done: Record<number, number>; words: number; settings: Settings };
const KEY = 'lygten', FRESH: Saved = { pages: {}, mark: {}, done: {}, words: 0, settings: { size: 1, split: true, evening: false, sound: 1 } };
const read = (): Saved => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Saved> | null; return s ? { ...FRESH, ...s, settings: { ...FRESH.settings, ...s.settings } } : structuredClone(FRESH); } catch { return structuredClone(FRESH); } };
export const saved = read();
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* Private window: then it is only remembered while it is open. */ } };
