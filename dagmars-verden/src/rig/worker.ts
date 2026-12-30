import type { Drawing } from '../core/types';
import { buildRig } from './build';

self.onmessage = (e: MessageEvent<{ id: number; drawing: Drawing }>) => {
  const t = performance.now(), rig = buildRig(e.data.drawing), m = rig.mesh;
  self.postMessage({ id: e.data.id, rig, ms: performance.now() - t }, { transfer: [m.pos.buffer, m.uv.buffer, m.idx.buffer, m.boneIdx.buffer, m.boneW.buffer, rig.sdf.data.buffer] });
};
