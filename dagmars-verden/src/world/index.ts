import type { GL } from '../core/gl';
import { getKit } from './resources';

export { World, pageLight, type Actor } from './world';
export { prepareWorld } from './prepare';
export { Post, type Grade } from './post';
/** Paper textures and programs, shared by all pages: made here before anybody waits for them. */
export const warmWorld = (gl: GL): void => { getKit(gl); };
