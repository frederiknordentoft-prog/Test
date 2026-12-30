// Text as ink: set once in a 2D canvas at device resolution, then drawn as a stain on whatever paper is below.
import regular from '@fontsource/alegreya/files/alegreya-latin-500-normal.woff2?url';
import italic from '@fontsource/alegreya/files/alegreya-latin-400-italic.woff2?url';
import sans from '@fontsource/alegreya-sans/files/alegreya-sans-latin-500-normal.woff2?url';
import { Program, Tex, type GL } from '../core/gl';
import type { RGB } from '../core/palette';

export type Face = 'title' | 'note' | 'small';
const FACES: Record<Face, { family: string; url: string; css: string }> = {
  title: { family: 'Alegreya', url: regular, css: 'normal 500' },
  note: { family: 'Alegreya', url: italic, css: 'italic 400' },
  small: { family: 'Alegreya Sans', url: sans, css: 'normal 500' },
};
export const fontCss = (face: Face, px: number) => `${FACES[face].css} ${px}px "${FACES[face].family}", serif`;

let loading: Promise<void> | null = null;
/** Resolves when all faces can be drawn with. Await it before the first label. */
export function loadFonts(): Promise<void> {
  return (loading ??= (async () => {
    for (const { family, url, css } of Object.values(FACES)) {
      const [style, weight] = css.split(' ');
      document.fonts.add(new FontFace(family, `url(${url})`, { style: style!, weight: weight! }));
    }
    await Promise.all((Object.keys(FACES) as Face[]).map((f) => document.fonts.load(fontCss(f, 40), 'aæøåÆØÅ')));
  })());
}

/** Coverage in alpha. baseline: device px from the top edge to the first line's baseline. pad: empty rim on every side. */
export type Label = { tex: Tex; w: number; h: number; baseline: number; pad: number };
export type Align = 'left' | 'center' | 'right';

const VS = `uniform vec4 uAt; uniform vec2 uRes; uniform vec2 uTurn; out vec2 vT; out vec2 vPx; void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); vT=c; vec2 q=c*uAt.zw; q=vec2(q.x*uTurn.x-q.y*uTurn.y,q.x*uTurn.y+q.y*uTurn.x); vPx=uAt.xy+q; gl_Position=vec4(vPx.x/uRes.x*2.0-1.0,1.0-vPx.y/uRes.y*2.0,0,1); }`;
const FS = `uniform sampler2D uT; uniform sampler2D uGrain; uniform vec3 uInk; uniform float uAlpha; uniform float uTooth; uniform float uShow; in vec2 vT; in vec2 vPx; out vec4 o;
void main(){ float a=texture(uT,vT).a; vec4 g=texture(uGrain,vPx*uTooth), h=texture(uGrain,vPx*uTooth*0.13);
  // The nib runs dry and is dipped again; the paper takes the ink unevenly.
  a=smoothstep(0.10,0.80,a+(g.a-0.5)*0.22*step(0.02,a)); float d=mix(0.84,1.0,smoothstep(0.28,0.66,h.b))*(0.94+0.24*(0.5-g.r)); float wet=smoothstep(uShow,uShow-0.06,vT.x+(h.a-0.5)*0.05); a*=clamp(d,0.0,1.0)*uAlpha*wet; o=vec4(uInk*a,a); }`;

export class Typesetter {
  private prog: Program;
  private made = new Map<string, Label>();
  constructor(private gl: GL, private grain: Tex) { this.prog = new Program(gl, VS, FS); }

  /** px: font size in device px. maxW: break lines to fit, device px. Labels are kept until clear(). */
  set(text: string, face: Face, px: number, maxW = Infinity, align: Align = 'left'): Label {
    const key = `${face}|${px}|${maxW}|${align}|${text}`;
    let l = this.made.get(key);
    if (!l) this.made.set(key, l = layout(this.gl, text, face, px, maxW, align));
    return l;
  }

  /** x, y: where the first line's baseline starts, device px. show 0..1 writes it from left to right. */
  draw(l: Label, x: number, y: number, ink: RGB, res: { resX: number; resY: number; dpr: number }, o: { alpha?: number; turn?: number; show?: number } = {}) {
    const { gl } = this, t = o.turn ?? 0, c = Math.cos(t), s = Math.sin(t), show = o.show ?? 1;
    const ox = -l.pad, oy = -l.baseline;
    this.prog.use().set('uT', l.tex).set('uGrain', this.grain).set('uAt', [x + ox * c - oy * s, y + ox * s + oy * c, l.w, l.h]).set('uTurn', [c, s]).set('uRes', [res.resX, res.resY])
      .set('uInk', ink).set('uAlpha', o.alpha ?? 1).set('uTooth', 1 / (300 * res.dpr)).set('uShow', show * 1.1 + 0.001);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  clear() { for (const l of this.made.values()) l.tex.dispose(); this.made.clear(); }
}

/** Lines of text that fit, broken at spaces only. */
export function breakLines(text: string, width: (s: string) => number, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && width(next) > maxW) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}

/** The narrowest setting that needs no more lines, so no word is left alone on the last one. */
export function balance(text: string, width: (s: string) => number, maxW: number): string[] {
  const lines = breakLines(text, width, maxW);
  if (lines.length < 2) return lines;
  let lo = maxW / 2, hi = maxW;
  for (let i = 0; i < 8; i++) { const mid = (lo + hi) / 2, l = breakLines(text, width, mid); if (l.length > lines.length || l.some((s) => width(s) > mid)) lo = mid; else hi = mid; }
  return breakLines(text, width, hi);
}

function layout(gl: GL, text: string, face: Face, px: number, maxW: number, align: Align): Label {
  const c = document.createElement('canvas'), pad = Math.ceil(px * 0.35), lead = Math.round(px * 1.28);
  let g = c.getContext('2d')!;
  g.font = fontCss(face, px);
  const lines = (align === 'center' ? balance : breakLines)(text, (s) => g.measureText(s).width, maxW);
  const widths = lines.map((s) => g.measureText(s).width), w = Math.max(1, ...widths), up = Math.ceil(px * 0.95);
  c.width = Math.ceil(w) + 2 * pad; c.height = up + lead * (lines.length - 1) + Math.ceil(px * 0.4) + 2 * pad;
  g = c.getContext('2d')!;
  g.font = fontCss(face, px); g.fillStyle = '#fff';
  lines.forEach((s, i) => g.fillText(s, pad + (align === 'left' ? 0 : align === 'center' ? (w - widths[i]!) / 2 : w - widths[i]!), pad + up + i * lead));
  const tex = new Tex(gl, c.width, c.height, c, {});
  return { tex, w: c.width, h: c.height, baseline: pad + up, pad };
}
