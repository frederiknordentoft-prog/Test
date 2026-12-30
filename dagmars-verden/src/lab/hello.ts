import { createGL, Program, FULL_VS, drawFull, bindScreen, Target } from '../core/gl';
import { FRAME_GLSL, makeFrame, setFrame } from '../core/frame';
// Smoke test of the GL layer: msaa target, resolve, shared uniforms.
export default (canvas: HTMLCanvasElement) => {
  canvas.width = innerWidth; canvas.height = innerHeight;
  const gl = createGL(canvas);
  const f = makeFrame(); f.resX = canvas.width; f.resY = canvas.height;
  const t = new Target(gl, canvas.width, canvas.height, { msaa: 4 });
  const p = new Program(gl, FULL_VS, FRAME_GLSL + `in vec2 vUv; out vec4 o; void main(){ float n=fbm(vUv*8.0); o=vec4(vec3(n),1.0); }`);
  t.bind([0, 0, 0, 1]); setFrame(p.use(), f); drawFull(gl); t.resolve();
  const q = new Program(gl, FULL_VS, `uniform sampler2D uT; in vec2 vUv; out vec4 o; void main(){ o=texture(uT,vec2(vUv.x,1.0-vUv.y)); }`);
  bindScreen(gl); q.use().set('uT', t.tex); drawFull(gl);
  (window as unknown as { __ready: boolean }).__ready = gl.getError() === 0;
};
