import type { PageId } from '../core/types';
import { PAGES } from '../pages/index';
import { compose } from './places';

self.onmessage = (e: MessageEvent<PageId>) => {
  const scene = compose(PAGES[e.data]), sheets = [...scene.far, scene.ground, ...scene.movers, ...scene.near, scene.over, ...scene.front];
  self.postMessage({ id: e.data, scene }, { transfer: sheets.flatMap(({ baked }) => [baked.verts.buffer, baked.idx.buffer]).concat(scene.hand ? [scene.hand.verts.buffer, scene.hand.idx.buffer] : []) });
};
