import type { Program } from './gl';
import type { Quality } from './types';

/** Everything a shader needs to know about this frame. One instance, mutated in place. */
export type Frame = {
  /** World position of the screen centre at parallax 1. */
  camX: number; camY: number;
  /** Device pixels per tern. */
  ppt: number;
  /** Drawing buffer size in device pixels, and device pixel ratio. */
  resX: number; resY: number; dpr: number;
  time: number; dt: number;
  /** Colour front: origin in world, radius in tern. radius < 0 = page is faded, >= 1e5 = page fully restored. */
  revealX: number; revealY: number; revealR: number;
  /** Left of doneX everything has its colour; the present wash stops at stopX; right of drawnX the paper is still bare. */
  doneX: number; stopX: number; drawnX: number;
  /** Direction TOWARDS the light (unit, y down so light from above has negative y), and its colour. */
  lightX: number; lightY: number; lightColor: [number, number, number];
  /** Wind in tern/s, for swaying things. */
  windX: number;
  /** 0..1: squared-paper grid shown in the world while the sheet is open. */
  grid: number;
  quality: Quality; reducedMotion: boolean;
};

export const makeFrame = (): Frame => ({
  camX: 0, camY: 0, ppt: 40, resX: 1, resY: 1, dpr: 1, time: 0, dt: 1 / 60,
  revealX: 0, revealY: 0, revealR: 0, doneX: -1e6, stopX: 1e6, drawnX: 1e6, lightX: -0.45, lightY: -0.89, lightColor: [1, 0.97, 0.9],
  windX: 1, grid: 0, quality: 2, reducedMotion: false,
});

// Uniforms are handed over at once, so one array of each size will do.
const two = new Float32Array(2), three = new Float32Array(3);
const v2 = (x: number, y: number) => { two[0] = x; two[1] = y; return two; };
const v3 = (x: number, y: number, z: number) => { three[0] = x; three[1] = y; three[2] = z; return three; };

/** Set the shared uniforms. Call after prog.use(). */
export function setFrame(p: Program, f: Frame): Program {
  return p.set('uCam', v2(f.camX, f.camY)).set('uPpt', f.ppt).set('uRes', v2(f.resX, f.resY)).set('uTime', f.time)
    .set('uReveal', v3(f.revealX, f.revealY, f.revealR)).set('uDone', v3(f.doneX, f.stopX, f.drawnX)).set('uLight', v2(f.lightX, f.lightY)).set('uLightColor', f.lightColor)
    .set('uWind', f.windX).set('uGrid', f.grid);
}

export const screenToWorld = (f: Frame, px: number, py: number) => ({ x: f.camX + (px * f.dpr - f.resX / 2) / f.ppt, y: f.camY + (py * f.dpr - f.resY / 2) / f.ppt });
export const worldToScreen = (f: Frame, x: number, y: number) => ({ x: ((x - f.camX) * f.ppt + f.resX / 2) / f.dpr, y: ((y - f.camY) * f.ppt + f.resY / 2) / f.dpr });

/** Shared GLSL: uniforms, projection, noise. Prepend to vertex and fragment sources that need it. */
export const FRAME_GLSL = `
uniform vec2 uCam; uniform float uPpt; uniform vec2 uRes; uniform float uTime;
uniform vec3 uReveal; uniform vec2 uLight; uniform vec3 uLightColor; uniform float uWind; uniform float uGrid;
// World (y down) to clip space. par = parallax: 1 gameplay plane, <1 further away, >1 nearer.
vec4 project(vec2 w, float par){ vec2 s=(w-uCam*par)*uPpt/(uRes*0.5); return vec4(s.x,-s.y,0.0,1.0); }
float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=0.5,s=0.0; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; } return s; }
`;
