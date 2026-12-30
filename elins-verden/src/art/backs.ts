import type { G } from '../engine/scene';
import type { PlaceId } from '../store';
import { bunting, floor, grad, hill, tree } from './places';

/** Baggrund til spil og kreative steder. Statisk: tegnes én gang. */
export function gameBack(g: G, id: PlaceId, w: number, h: number) { void id; grad(g, w, h * 0.8, '#c9b8f2', '#ffe3ef'); hill(g, w, h, h * 0.78, 14, 2, 0, '#a9dfa0'); floor(g, w, h, h * 0.9, '#8ed481'); bunting(g, w, 40); tree(g, w * 0.9, h * 0.8, 1, '#5cb865'); }
