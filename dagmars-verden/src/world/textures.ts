import { drawFull, FULL_VS, Program, Tex, Target, type GL } from '../core/gl';
import { rng } from '../core/rng';

const SIZE = 1024;

/** Fibres (red) and two pencil hatchings (green light, blue heavy), drawn stroke by stroke along x and wrapped at the borders. */
function strokes(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const g = c.getContext('2d')!, r = rng(7);
  g.fillStyle = '#000'; g.fillRect(0, 0, SIZE, SIZE);
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  const stroke = (color: string, w: number, x: number, y: number, dx: number, dy: number, bow: number) => {
    g.strokeStyle = color; g.lineWidth = w;
    const reach = Math.abs(bow) * Math.hypot(dx, dy) + w, over = (p: number, d: number, o: number) => Math.min(p, p + d) + o < SIZE + reach && Math.max(p, p + d) + o > -reach;
    for (const ox of [0, x > SIZE / 2 ? -SIZE : SIZE]) for (const oy of [0, y > SIZE / 2 ? -SIZE : SIZE]) {
      if (!over(x, dx, ox) || !over(y, dy, oy)) continue;
      g.beginPath(); g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(x + ox + dx / 2 - dy * bow, y + oy + dy / 2 + dx * bow, x + ox + dx, y + oy + dy); g.stroke();
    }
  };
  for (let i = 0; i < 5200; i++) {
    const a = r() * 6.283, l = 10 + 46 * r() * r();
    stroke(`rgb(${18 + r() * 46},0,0)`, 0.7 + r() * 1.5, r() * SIZE, r() * SIZE, Math.cos(a) * l, Math.sin(a) * l, (r() - 0.5) * 0.9);
  }
  // A hand hatches in patches: neighbouring strokes share direction, length and pressure.
  for (let i = 0; i < 460; i++) {
    const px = r() * SIZE, py = r() * SIZE, dark = i % 2 === 0, a = (r() - 0.5) * (dark ? 0.34 : 0.16), l = 70 + r() * 150, press = 34 + r() * 70, n = 4 + Math.floor(r() * 8);
    for (let k = 0; k < n; k++) {
      const v = Math.round(press * (0.6 + 0.6 * r())), u = k * (7.5 + r() * 2.5), j = (r() - 0.5) * 26;
      stroke(dark ? `rgb(0,0,${v})` : `rgb(0,${v},0)`, 1 + r() * 1.5, px - Math.sin(a) * u + Math.cos(a) * j, py + Math.cos(a) * u + Math.sin(a) * j, Math.cos(a) * l * (0.8 + r() * 0.3), Math.sin(a) * l * (0.8 + r() * 0.3), 0.03);
    }
  }
  return c;
}

const TILE_NOISE = `
in vec2 vUv; out vec4 o; uniform sampler2D uSrc;
float h(vec2 p){ p=fract(p*vec2(0.1031,0.1030)+0.137); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float n(vec2 u,float per){ vec2 p=u*per,i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  vec4 c=vec4(h(mod(i,per)+per),h(mod(i+vec2(1,0),per)+per),h(mod(i+vec2(0,1),per)+per),h(mod(i+vec2(1,1),per)+per));
  return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y); }
float fb(vec2 u,float per,int oct){ float a=.5,s=0.,t=0.; for(int i=0;i<oct;i++){ s+=a*n(u+float(i)*.137,per); t+=a; per*=2.; a*=.5; } return s/t; }`;
const PAPER_FS = TILE_NOISE + `
float relief(vec2 u){ return .62*texture(uSrc,u).r*2. + .38*fb(u,150.,3) + .30*fb(u,36.,3)
  + .055*sin(u.y*6.28318*62.) + .05*smoothstep(.93,1.,sin(u.x*6.28318*5.)); }
void main(){ vec2 u=vUv; float e=1.3/1024.;
  float lit=relief(u)-relief(u+vec2(-.55,-.84)*e);
  float pit=fb(u,210.,3);
  vec4 s=texture(uSrc,u);
  o=vec4(clamp(.5+lit*1.5,0.,1.), smoothstep(.25,.75,pit*.7+.3*fb(u,40.,2)), s.g, s.b); }`;
const WASH_FS = TILE_NOISE + `
void main(){ vec2 u=vUv;
  vec2 w=vec2(fb(u+.31,5.,5),fb(u+.77,5.,5))-.5;
  float a=fb(u+w*.16,6.,6);
  // Backruns: pigment pushed to the rim of an older, half-dry puddle.
  vec2 w2=vec2(fb(u+.13,14.,5),fb(u+.57,14.,5))-.5;
  float p=fb(u+w2*.035+w*.05,4.,4), lv=fract(p*5.5), rim=pow(lv,9.)*(1.-smoothstep(.985,1.,lv));
  float keep=smoothstep(.45,.62,fb(u+.4,5.,3));
  float wash=clamp(.5+(a-.5)*1.5-.1*lv*keep+.22*rim*keep,0.,1.);
  // Wet front: long feathered fingers.
  vec2 f=u+w*.10+w2*.05; float r1=1.-abs(2.*fb(f,12.,5)-1.), r2=1.-abs(2.*fb(f+.2,30.,4)-1.);
  float front=clamp(.5+(fb(u+w*.05,5.,3)-.5)*1.15+.10*(r1*r1-.4)+.05*(r2*r2-.4),0.,1.);
  float dry=fb(vec2(u.x*.5,u.y*4.)+w*.012,16.,4)*.6+.4*fb(u*vec2(1.,6.),40.,3);
  o=vec4(wash,front,smoothstep(.3,.7,dry),smoothstep(.2,.8,fb(u+.9,34.,4))); }`;

/** Two baked, tiling 1024 maps. paper: lit relief, granulation, hatch 1, hatch 2. wash: puddles, wet front, dry brush, wobble. */
export function bakeTextures(gl: GL): { paper: Tex; wash: Tex } {
  const src = new Tex(gl, SIZE, SIZE, strokes(), { repeat: true });
  gl.disable(gl.BLEND);
  const bake = (fs: string) => {
    const t = new Target(gl, SIZE, SIZE, { repeat: true, mips: true });
    const p = new Program(gl, FULL_VS, fs);
    t.bind(); p.use().set('uSrc', src); drawFull(gl); t.tex.genMips();
    gl.deleteProgram(p.prog);
    return t.tex;
  };
  const out = { paper: bake(PAPER_FS), wash: bake(WASH_FS) };
  gl.enable(gl.BLEND);
  src.dispose();
  return out;
}
