import type { PageId } from '../core/types';
import { PAGES } from '../pages/index';
import { compose } from './places';

self.onmessage = (e: MessageEvent<PageId>) => {
  const scene = compose(PAGES[e.data]), sheets = [...scene.far, scene.ground, ...scene.movers, ...scene.near, scene.over, ...scene.front];
  self.postMessage({ id: e.data, scene }, { transfer: [...sheets.flatMap(({ baked }) => [baked.verts.buffer, baked.idx.buffer]), ...[scene.hand, scene.giant?.body, scene.giant?.hand].flatMap((c) => (c ? [c.verts.buffer, c.idx.buffer] : []))] });
};
