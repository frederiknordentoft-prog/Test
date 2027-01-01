// All landscapes. A file in this folder called 1a.ts, 3b.ts ... exports its SetDef as default.
import type { SetDef } from '../stage/set';
const files = import.meta.glob<{ default: SetDef }>(['./[1-6][a-c].ts', './hjem.ts']);
export const SET_IDS = Object.keys(files).map((f) => f.slice(2, -3)).sort();
export async function loadSet(id: string): Promise<SetDef> { const f = files[`./${id}.ts`]; if (!f) throw new Error(`landskab ${id} findes ikke`); return (await f()).default; }
