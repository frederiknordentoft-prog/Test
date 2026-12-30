import { Scene, type G } from '../engine/scene';
import { grad } from '../art/places';
/** Bogen med hemmeligheder. */
export class Bog extends Scene {
  name = 'bog';
  drawBack(g: G) { grad(g, this.w, this.h, '#4a4796', '#8a7fc4'); }
}
