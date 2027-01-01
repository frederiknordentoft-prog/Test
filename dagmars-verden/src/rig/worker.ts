import type { Drawing } from '../core/types';
import { formTexels } from '../creature/form';
import { buildRig } from './build';

self.onmessage = (e: MessageEvent<{ id: number; drawing: Drawing }>) => {
  const t = performance.now(), rig = buildRig(e.data.drawing), m = rig.mesh, form = formTexels(rig);
  self.postMessage({ id: e.data.id, rig, form, ms: performance.now() - t }, { transfer: [form.buffer, m.pos.buffer, m.uv.buffer, m.idx.buffer, m.boneIdx.buffer, m.boneW.buffer, rig.sdf.data.buffer] });
};
