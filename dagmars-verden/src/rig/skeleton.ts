// Centre lines of a body, as a tree. Branches are traced from the farthest unexplained point inwards
// (after TEASER, Sato et al. 2000), which needs no thinning and grows no spurs.
import { GH, GN, GW, NL, NX, NY, PPT, cx, cy } from './grid';

export type Node = {
  x: number; y: number; /** Half thickness of the body here. */ r: number;
  px: number; next: number[];
};
export type Skeleton = {
  nodes: Node[];
  /** Nearest node for every body pixel, measured inside the body. -1 outside. */
  owner: Int32Array;
};

// Scratch heap for flood(). A pixel is pushed at most once per neighbour.
const heapPixel = new Int32Array(GN * 9), heapKey = new Float64Array(GN * 9);
let heapSize = 0;

/** Ties break on pixel index: bit-stable. */
function push(v: number, key: number): void {
  let i = heapSize++;
  while (i > 0) {
    const p = (i - 1) >> 1, k = heapKey[p]!;
    if (key > k || (key === k && v >= heapPixel[p]!)) break;
    heapKey[i] = k; heapPixel[i] = heapPixel[p]!; i = p;
  }
  heapKey[i] = key; heapPixel[i] = v;
}

function pop(): number {
  const top = heapPixel[0]!, n = --heapSize, v = heapPixel[n]!, key = heapKey[n]!;
  let i = 0;
  for (let c = 1; c < n; c = 2 * i + 1) {
    if (c + 1 < n && (heapKey[c + 1]! < heapKey[c]! || (heapKey[c + 1] === heapKey[c] && heapPixel[c + 1]! < heapPixel[c]!))) c++;
    if (key < heapKey[c]! || (key === heapKey[c] && v <= heapPixel[c]!)) break;
    heapKey[i] = heapKey[c]!; heapPixel[i] = heapPixel[c]!; i = c;
  }
  heapKey[i] = key; heapPixel[i] = v;
  return top;
}

/** Shortest paths inside the mask. cost(pixel) scales the step into it. */
export function flood(inside: (i: number) => boolean, seeds: readonly number[], cost: (i: number) => number, visit?: (i: number, from: number) => void): { from: Int32Array; dist: Float64Array } {
  const dist = new Float64Array(GN).fill(Infinity), from = new Int32Array(GN).fill(-1), done = new Uint8Array(GN);
  heapSize = 0;
  for (const s of seeds) if (dist[s] !== 0) { dist[s] = 0; push(s, 0); }
  while (heapSize) {
    const i = pop();
    if (done[i]) continue;
    done[i] = 1;
    visit?.(i, from[i]!);
    const x = i % GW, y = (i - x) / GW;
    for (let q = 0; q < 8; q++) {
      const nx = x + NX[q]!, ny = y + NY[q]!;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const j = ny * GW + nx;
      if (done[j] || !inside(j)) continue;
      const v = dist[i]! + NL[q]! * cost(j);
      if (v < dist[j]!) { dist[j] = v; from[j] = i; push(j, v); }
    }
  }
  return { from, dist };
}

/** depth: half thickness per pixel, tern. region: masses that must each get a branch. seed: a pixel deep inside the group. */
export function skeleton(group: Int32Array, id: number, depth: Float32Array, region: Int32Array, seed: number, minBranch: number): Skeleton {
  const spread = 0.65 * minBranch;
  const nodes: Node[] = [], owner = new Int32Array(GN).fill(-1), at = new Int32Array(GN).fill(-1);
  const inside = (i: number) => group[i] === id;
  const dear = new Float64Array(GN);
  for (let i = 0; i < GN; i++) if (group[i] === id) { const d = depth[i]! * PPT; dear[i] = 0.01 + 1 / (d * d); }
  const walk = new Float32Array(GN);
  const add = (i: number) => { at[i] = nodes.push({ x: cx(i), y: cy(i), r: depth[i]!, px: i, next: [] }) - 1; return at[i]!; };
  // Cheap in the middle of thick parts, dear along the rim: paths run down the centre.
  const { from, dist } = flood(inside, [seed], (i) => dear[i]!, (i, f) => {
    if (f < 0) return;
    const dx = (i % GW) - (f % GW);
    walk[i] = walk[f]! + (dx !== 0 && Math.abs(i - f) !== 1 ? Math.SQRT2 : 1) / PPT;
  });
  add(seed);
  const alive = new Uint8Array(GN), left = new Float32Array(GN).fill(-1);
  const todo: number[] = [];
  for (let i = 0; i < GN; i++) if (dist[i]! < Infinity) { alive[i] = 1; todo.push(i); }
  todo.sort((a, b) => walk[b]! - walk[a]! || a - b);
  const queue: number[] = [];
  const erase = (path: number[]) => {
    queue.length = 0;
    // Widest first, so that little is overwritten.
    const by = path.length > 1 ? [...path].sort((a, b) => depth[b]! - depth[a]! || a - b) : path;
    for (const i of by) { const v = 1.25 * depth[i]! + spread; alive[i] = 0; if (v > left[i]!) { left[i] = v; queue.push(i); } }
    for (let k = 0; k < queue.length; k++) {
      const i = queue[k]!, x = i % GW, y = (i - x) / GW, b = left[i]!;
      for (let q = 0; q < 8; q++) {
        const nx = x + NX[q]!, ny = y + NY[q]!;
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const j = ny * GW + nx, v = b - NL[q]! / PPT;
        if (v > 0 && v > left[j]! + 1e-4 && group[j] === id) { left[j] = v; alive[j] = 0; queue.push(j); }
      }
    }
  };
  erase([seed]);
  const trace = (tip: number, must: boolean) => {
    const path: number[] = [];
    let i = tip;
    while (at[i]! < 0) { path.push(i); i = from[i]!; }
    const join = at[i]!;
    if (must || walk[tip]! - walk[i]! - nodes[join]!.r > minBranch) {
      let prev = join;
      for (let k = path.length - 1; k >= 0; k--) { const n = add(path[k]!); nodes[n]!.next.push(prev); nodes[prev]!.next.push(n); prev = n; }
    }
    erase(path);
  };
  for (const tip of todo) if (alive[tip]) trace(tip, false);
  const seen = new Set([0, ...nodes.map((n) => region[n.px]!)]);
  for (const tip of todo) if (!seen.has(region[tip]!)) { trace(tip, true); seen.add(region[tip]!); }
  flood(inside, nodes.map((n) => n.px), () => 1, (i, f) => { owner[i] = f < 0 ? at[i]! : owner[f]!; });
  return { nodes, owner };
}
