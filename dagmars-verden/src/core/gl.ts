// Thin WebGL2 layer. No scene graph: passes are plain functions.
export type GL = WebGL2RenderingContext;

export function createGL(canvas: HTMLCanvasElement): GL {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, stencil: false,
    powerPreference: 'high-performance', preserveDrawingBuffer: false, desynchronized: false,
  });
  if (!gl) throw new Error('WebGL2 mangler');
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  // Metal has no last-vertex rule for `flat`. Without this, WebKit rewrites every index buffer, and iPadOS 17.4-18.4 loses the context on large ones
  // (bugs.webkit.org 286297, 289601). All our flat values are the same in every corner of a triangle.
  const flat = gl.getExtension('WEBGL_provoking_vertex') as { provokingVertexWEBGL(mode: number): void; readonly FIRST_VERTEX_CONVENTION_WEBGL: number } | null;
  flat?.provokingVertexWEBGL(flat.FIRST_VERTEX_CONVENTION_WEBGL);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.enable(gl.BLEND);
  blendPremultiplied(gl);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  return gl;
}

/** All shaders output premultiplied alpha. */
export const blendPremultiplied = (gl: GL) => { gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };
export const blendAdditive = (gl: GL) => { gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE); };
export const blendMultiply = (gl: GL) => { gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA); };

const HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n';

export type UniformValue = number | readonly number[] | Float32Array | Tex;

export class Program {
  readonly prog: WebGLProgram;
  private locs = new Map<string, { loc: WebGLUniformLocation; type: number; unit: number } | null>();
  private units = 0;
  /** Not asked about yet. Asking makes the browser wait, so programs made in a row can compile side by side until the first is used. */
  private fresh: { shader: WebGLShader; src: string }[] | null = [];
  /** Sources without the #version/precision header. Vertex attributes are bound by the order in `attribs`. */
  constructor(readonly gl: GL, vs: string, fs: string, readonly attribs: readonly string[] = []) {
    const p = (this.prog = gl.createProgram()!);
    for (const [type, body] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const shader = gl.createShader(type)!, src = HEAD + body;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      gl.attachShader(p, shader);
      this.fresh!.push({ shader, src });
    }
    attribs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
  }
  private finish(fresh: { shader: WebGLShader; src: string }[]) {
    const { gl, prog: p } = this;
    this.fresh = null;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
      for (const { shader, src } of fresh) if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(shader) ?? '', line = Number(/0:(\d+)/.exec(log)?.[1] ?? 0);
        throw new Error(`shader: ${log}\n${src.split('\n').slice(Math.max(0, line - 3), line + 2).join('\n')}`);
      }
      throw new Error(`link: ${gl.getProgramInfoLog(p)}`);
    }
    for (const { shader } of fresh) gl.deleteShader(shader);
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(p, i)!;
      const name = info.name.replace(/\[0\]$/, '');
      const loc = gl.getUniformLocation(p, info.name);
      if (loc) this.locs.set(name, { loc, type: info.type, unit: info.type === gl.SAMPLER_2D ? this.units++ : -1 });
    }
  }
  use(): this { if (this.fresh) this.finish(this.fresh); this.gl.useProgram(this.prog); return this; }
  /** Set one uniform; unknown names are ignored (the compiler may strip them). Program must be in use. */
  set(name: string, v: UniformValue): this {
    const u = this.locs.get(name);
    if (!u) return this;
    const gl = this.gl;
    if (v instanceof Tex) { gl.activeTexture(gl.TEXTURE0 + u.unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(u.loc, u.unit); return this; }
    if (typeof v === 'number') { if (u.type === gl.INT || u.type === gl.BOOL) gl.uniform1i(u.loc, v); else gl.uniform1f(u.loc, v); return this; }
    const a = v as Float32Array;
    switch (u.type) {
      case gl.FLOAT: gl.uniform1fv(u.loc, a); break;
      case gl.FLOAT_VEC2: gl.uniform2fv(u.loc, a); break;
      case gl.FLOAT_VEC3: gl.uniform3fv(u.loc, a); break;
      case gl.FLOAT_VEC4: gl.uniform4fv(u.loc, a); break;
      case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u.loc, false, a); break;
      case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.loc, false, a); break;
      default: throw new Error(`uniform ${name}: type ${u.type}`);
    }
    return this;
  }
  setAll(vals: Record<string, UniformValue>): this { for (const k in vals) this.set(k, vals[k]!); return this; }
}

export type TexOpts = { linear?: boolean; repeat?: boolean; mips?: boolean; half?: boolean };
export class Tex {
  readonly tex: WebGLTexture;
  constructor(readonly gl: GL, public w: number, public h: number, data: Uint8Array | TexImageSource | null = null, readonly opts: TexOpts = {}) {
    this.tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    const wrap = opts.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    const lin = opts.linear !== false;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, opts.mips ? gl.LINEAR_MIPMAP_LINEAR : lin ? gl.LINEAR : gl.NEAREST);
    this.upload(data);
  }
  upload(data: Uint8Array | TexImageSource | null) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    const [i, t] = this.opts.half ? [gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA8, gl.UNSIGNED_BYTE];
    if (data === null || data instanceof Uint8Array) gl.texImage2D(gl.TEXTURE_2D, 0, i, this.w, this.h, 0, gl.RGBA, t, data);
    else gl.texImage2D(gl.TEXTURE_2D, 0, i, gl.RGBA, t, data);
    if (this.opts.mips) gl.generateMipmap(gl.TEXTURE_2D);
  }
  genMips() { this.gl.bindTexture(this.gl.TEXTURE_2D, this.tex); this.gl.generateMipmap(this.gl.TEXTURE_2D); }
  dispose() { this.gl.deleteTexture(this.tex); }
}

/** Offscreen render target. With msaa > 0, call resolve() before sampling `tex`. */
export class Target {
  readonly tex: Tex;
  private fbo: WebGLFramebuffer;
  private ms: { fbo: WebGLFramebuffer; rb: WebGLRenderbuffer } | null = null;
  private z: WebGLRenderbuffer | null = null;
  /** depth: the world needs it, to skip paper that lies hidden behind other paper. 16 bits are plenty for a pile of sheets, and half the memory. */
  constructor(readonly gl: GL, readonly w: number, readonly h: number, opts: TexOpts & { msaa?: number; depth?: boolean } = {}) {
    this.tex = new Tex(gl, w, h, null, opts);
    this.fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex.tex, 0);
    if (opts.msaa) {
      const rb = gl.createRenderbuffer()!;
      const fbo = gl.createFramebuffer()!;
      const fmt = opts.half ? gl.RGBA16F : gl.RGBA8;
      const max = Math.min(opts.msaa, (gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES) as Int32Array)[0] ?? 0);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, max, fmt, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
      this.ms = { fbo, rb };
    }
    if (opts.depth) {
      this.z = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.z);
      if (opts.msaa) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, gl.getParameter(gl.SAMPLES) as number, gl.DEPTH_COMPONENT16, w, h);
      else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.z);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  bind(clear?: readonly [number, number, number, number]) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms ? this.ms.fbo : this.fbo);
    gl.viewport(0, 0, this.w, this.h);
    if (clear) { gl.clearColor(...clear); gl.clear(gl.COLOR_BUFFER_BIT); }
  }
  resolve() {
    if (!this.ms) return;
    const gl = this.gl;
    // While its pass is still running: afterwards the depth of every sample would already have been written out to memory.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms.fbo);
    if (this.z) gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fbo);
    gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  dispose() {
    this.tex.dispose(); this.gl.deleteFramebuffer(this.fbo); this.gl.deleteRenderbuffer(this.z);
    if (this.ms) { this.gl.deleteFramebuffer(this.ms.fbo); this.gl.deleteRenderbuffer(this.ms.rb); }
  }
}
export function bindScreen(gl: GL) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); }

/** Interleaved float vertex buffer. layout: component count per attribute, in Program `attribs` order. */
export class Mesh {
  readonly vao: WebGLVertexArrayObject;
  private vbo: WebGLBuffer; private ibo: WebGLBuffer | null = null;
  count = 0; private cap = 0;
  constructor(readonly gl: GL, readonly layout: readonly number[], verts?: Float32Array, idx?: Uint16Array | Uint32Array, readonly dynamic = false) {
    this.vao = gl.createVertexArray()!;
    this.vbo = gl.createBuffer()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    const stride = layout.reduce((a, b) => a + b, 0) * 4;
    let off = 0;
    layout.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); off += n * 4; });
    gl.bindVertexArray(null);
    if (verts) this.setVerts(verts);
    if (idx) this.setIndex(idx);
  }
  private idxType = 0;
  setVerts(v: Float32Array, length = v.length) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    if (v.byteLength > this.cap) { gl.bufferData(gl.ARRAY_BUFFER, v, this.dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); this.cap = v.byteLength; }
    else gl.bufferSubData(gl.ARRAY_BUFFER, 0, v, 0, length);
    if (!this.ibo) this.count = length / this.layout.reduce((a, b) => a + b, 0);
  }
  setIndex(idx: Uint16Array | Uint32Array) {
    const gl = this.gl;
    this.ibo ??= gl.createBuffer()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, this.dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.idxType = idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    this.count = idx.length;
  }
  draw(mode: number = this.gl.TRIANGLES, count = this.count, first = 0) {
    if (count <= 0) return;
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    if (this.ibo) gl.drawElements(mode, count, this.idxType, first * (this.idxType === gl.UNSIGNED_INT ? 4 : 2));
    else gl.drawArrays(mode, first, count);
    gl.bindVertexArray(null);
  }
  dispose() { this.gl.deleteVertexArray(this.vao); this.gl.deleteBuffer(this.vbo); if (this.ibo) this.gl.deleteBuffer(this.ibo); }
}

/** Fullscreen triangle: vertex shader gives `vec2 vUv` with (0,0) at the TOP-left. */
export const FULL_VS = `out vec2 vUv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUv=vec2(p.x,1.0-p.y); gl_Position=vec4(p*2.0-1.0,0.0,1.0); }`;
let emptyVao: { gl: GL; vao: WebGLVertexArrayObject } | null = null;
export function drawFull(gl: GL) {
  if (emptyVao?.gl !== gl) emptyVao = { gl, vao: gl.createVertexArray()! };
  gl.bindVertexArray(emptyVao.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
}
