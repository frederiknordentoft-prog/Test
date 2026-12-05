// Progress and settings in localStorage. Everything works without it (private mode, sandboxed frames).
export interface SaveData {
  stars: Record<string, number>;
  music: boolean;
  sfx: boolean;
  /** Draw the aim path (where the walker will go with the chosen skill). */
  aimPath: boolean;
  seenHelp: boolean;
}

const KEY = 'glimt.v1';
const fresh = (): SaveData => ({ stars: {}, music: true, sfx: true, aimPath: true, seenHelp: false });

export function load(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const d = JSON.parse(raw) as Partial<SaveData>;
    return { ...fresh(), ...d, stars: { ...(d.stars ?? {}) } };
  } catch {
    return fresh();
  }
}

export function store(d: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    /* storage unavailable: progress lives for this visit only */
  }
}
