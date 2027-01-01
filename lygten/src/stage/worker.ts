import { loadSet } from '../stories';
import { bakeSet, setBuffers } from './set';
self.onmessage = async (e: MessageEvent<string>) => { try { const baked = bakeSet(await loadSet(e.data)); self.postMessage({ id: e.data, baked }, { transfer: setBuffers(baked) }); } catch (x) { self.postMessage({ id: e.data, fail: String(x) }); } };
