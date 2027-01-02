// Viskeren, sitting by the path of the last page: huge, bare paper, no face until somebody draws one.
import { FRAME_GLSL, setFrame, type Frame } from '../core/frame';
import { Mesh, Program, type GL } from '../core/gl';
import { clamp, damp, lerp, smooth, spring } from '../core/math';
import { INK_COLOR } from '../core/palette';
import { rng } from '../core/rng';
import { SHEET_H, SHEET_W, type Stroke } from '../core/types';
import type { Baked, InkRenderer } from '../ink/renderer';
import { readFace, type Face } from '../rig/face';
import { ACT, profileAt, type PageDef } from '../sim/page';
import { add, bone, BONES, carry, cross, DIGITS, dot, first, FLAT_FS, FLAT_VS, mix, net, ARM as WRIST, PALM, Pencil, PENCIL_GLSL, REST, sculpt, skinVs, THUMB, unit, type Bone, type Cut, type V3 } from './hand';
import { getKit } from './resources';

/** Carved in the worker by sculptGiant(), plain numbers. */
export type GiantCut = { body: Cut; hand: Cut };

/**
 * Measured from where it sits: x to the right, y up, z towards the eye. Its body is turned some forty degrees to the left, where everybody comes from;
 * `FORTH` is where its chest points, `LEFT` its own left side, which is the near one.
 */
const FORTH: V3 = [-0.64, 0, 0.77], LEFT: V3 = [0.77, 0, 0.64], LEAN = cross([0, 1, 0], FORTH);
const HIP: V3 = [4.8, 3, -5], CHEST: V3 = [4.6, 10.2, -4.6], NAPE: V3 = [1.9, 13.2, -2.8];
/** Shoulder, elbow, wrist; hip, knee, ankle, tip of the foot. As it is carved: about how it sits, but with the near arm held away from the leg. Near ones first. */
const ARMS: readonly [V3, V3, V3][] = [[[7.3, 11.5, -2.2], [10.8, 4.6, 2.4], [8.2, 5, 11.6]], [[1.2, 11.6, -7.4], [0.6, 4.2, -9.6], [-2.4, 0.9, -6.4]]];
const LEGS: readonly [V3, V3, V3, V3][] = [[[6.4, 2.9, -3.4], [4.9, 9.1, 1.4], [2.9, 1.5, 2.6], [-1.2, 0.7, 4.9]], [[3.4, 2.9, -6.6], [-1.3, 8.6, -3.6], [-2.9, 1.5, -2.2], [-7, 0.7, 0.2]]];
const far = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), along = (v: V3, axis: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a), k = dot(v, axis) * (1 - c), q = cross(axis, v); return [v[0] * c + q[0] * s + axis[0] * k, v[1] * c + q[1] * s + axis[1] * k, v[2] * c + q[2] * s + axis[2] * k]; };

// ---------------------------------------------------------------- carving

const TRUNK = 0, NECK = 2, UPPER = [3, 5], FORE = [4, 6], THIGH = [7, 10], SHIN = [8, 11], FOOT = [9, 12], KINDS = 13;
type Form = [a: V3, b: V3, ra: number, rb: number, k: number];
/** The trunk, then arms and legs: round forms that run into each other. */
const FORMS: readonly Form[][] = [
  [
    // One heavy round mass that has sat here for long, and a back that is bent over it.
    [[6.3, 3.0, -5.4], [3.2, 2.8, -5.4], 4.1, 3.6, 1], [HIP, add(CHEST, [0.2, -1.6, -0.2]), 3.7, 3.7, 3], [add(CHEST, LEFT, 1.5), add(CHEST, LEFT, -1.5), 3.3, 3.3, 2.5],
    [[6.6, 8.2, -6.4], [5, 11.8, -5.2], 3, 2.7, 3], [ARMS[0]![0], [4.9, 12.2, -4.9], 1.75, 2.2, 2.2], [ARMS[1]![0], [4.1, 12.3, -5], 1.75, 2.2, 2.2], [[4.9, 12.3, -4.4], NAPE, 2, 1.7, 1.8], [NAPE, [-0.7, 13.9, -1.3], 1.65, 1.8, 1],
  ],
  ...ARMS.map(([s, e, w]): Form[] => [[s, e, 1.72, 1.34, 0.5], [e, mix(e, w, 0.8), 1.38, 1.27, 0.6], [mix(e, w, 0.1), mix(e, w, 0.45), 1.44, 1.32, 1], [mix(e, w, 0.76), w, 1.27, 0.98, 0.5]]),
  ...LEGS.map(([h, k, a, t]): Form[] => [[h, k, 2.5, 1.85, 0.8], [k, k, 1.86, 1.86, 0.8], [k, a, 1.78, 1.2, 0.8], [add(mix(k, a, 0.16), FORTH, -0.3), add(mix(k, a, 0.55), FORTH, -0.25), 1.55, 1.4, 1.2],
    [add(a, FORTH, -0.9), a, 1.12, 1.25, 0.8], [a, mix(a, t, 0.55), 1.25, 1.16, 1.2], [mix(a, t, 0.3), t, 1.15, 0.82, 1], [add(mix(a, t, 0.5), LEFT, 0.5), add(t, LEFT, 0.5), 0.95, 0.72, 0.8]]),
];
const ROOTS = [HIP, ARMS[0]![0], ARMS[1]![0], LEGS[0]![0], LEGS[1]![0]];
const near = { r: 1, part: 0 };
function carve(x: number, y: number, z: number): number {
  let all = 1e3, thick = 1, part = 0;
  FORMS.forEach((forms, g) => {
    let d = 1e3, r = 1;
    for (const [a, b, ra, rb, m] of forms) {
      const px = x - a[0], py = y - a[1], pz = z - a[2], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1), q = ra + (rb - ra) * t;
      const e = Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - q, h = clamp(0.5 + (0.5 * (d - e)) / m, 0, 1);
      d += (e - d) * h - (d > 1e2 ? 0 : m * h * (1 - h)); r += (q - r) * h;
    }
    if (!g) { all = d; thick = r; return; }
    // Limbs grow out of the trunk, but where they only pass each other there stays a line between them.
    const o = ROOTS[g]!, k = lerp(1.5, 0.12, smooth(1.5, 4.5, Math.hypot(x - o[0], y - o[1], z - o[2]))), h = clamp(0.5 + (0.5 * (all - d)) / k, 0, 1);
    if (d < all) part = g;
    all += (d - all) * h - k * h * (1 - h); thick += (r - thick) * h;
  });
  near.r = thick; near.part = part;
  return all;
}
const PLUMP = 0.26, SHORT = 0.84;
const CELL = 0.56, LOW: V3 = [-9.5, -1.5, -12.5];
/** All of it that bends; the head is an egg and needs no carving. Free of anything a worker does not have. */
export function sculptGiant(): GiantCut {
  const { p, n, deep, tri, beside } = net(carve, LOW, [43, 36, 48], CELL), verts = new Float32Array(p.length * 20), carried: Float32Array[] = [];
  p.forEach((q, i) => {
    carve(...q);
    const w = new Float32Array(KINDS), g = near.part;
    /** How far along from a to b, in tern, b being 0. */
    const past = (a: V3, b: V3) => dot(add(q, b, -1), unit(add(b, a, -1)));
    if (!g) { const up = smooth(3.5, 9.5, q[1]), k = smooth(-1.6, 2.4, dot(add(q, NAPE, -1), unit([-0.9, 0.35, 0.5]))) * smooth(10.5, 12, q[1]); w[TRUNK] = 1 - up; w[1] = up * (1 - k); w[NECK] = up * k; }
    else if (g < 3) { const [s, e, t] = ARMS[g - 1]!, a = smooth(-1.4, 1.6, dot(add(q, s, -1), unit(add(e, s, -1)))), b = smooth(-1, 1, (past(s, e) - past(t, e)) / 2); w[1] = 1 - a; w[UPPER[g - 1]!] = a * (1 - b); w[FORE[g - 1]!] = a * b; }
    else { const [h, k, a, t] = LEGS[g - 3]!, c = smooth(-1.6, 2, dot(add(q, h, -1), unit(add(k, h, -1)))), b = smooth(-0.7, 0.7, (past(h, k) - past(a, k))), f = smooth(-0.6, 0.6, (past(k, a) - past(t, a)) / 2) * b; w[TRUNK] = 1 - c; w[THIGH[g - 3]!] = c * (1 - b); w[SHIN[g - 3]!] = c * b * (1 - f); w[FOOT[g - 3]!] = c * f; }
    carried.push(w); verts.set([...q, near.r, ...n[i]!, deep[i]!, 99, 0, 0, 99], i * 20);
  });
  carry(verts, carried, beside);
  // The hand of page 12 was all reach. At rest it is the same hand, with more flesh on it.
  const hand = sculpt(0.5, -3.1);
  for (let o = 0; o < hand.verts.length; o += 20) { for (let c = 0; c < 3; c++) hand.verts[o + c]! += PLUMP * hand.verts[o + 4 + c]!; hand.verts[o + 3]! += PLUMP; }
  return { body: { verts, idx: Uint16Array.from(tri) }, hand };
}

/** Its head: an egg, narrower at the chin, deeper behind than before. Half width and half height. */
const EGG = { x: 4.85, y: 5.95, front: 4.7, back: 5.5 };
const egg = (u: number, v: number): V3 => { const up = Math.cos(v), r = Math.sin(v) * (1 - 0.15 * smooth(0.25, -1, up)), z = Math.cos(u) * r; return [Math.sin(u) * r * EGG.x, up * EGG.y, z * (z > 0 ? EGG.front : EGG.back)]; };
function headMesh(gl: GL): Mesh {
  const U = 52, V = 34, v: number[] = [], idx: number[] = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const a = (i / U) * 6.28319, b = (0.004 + (0.992 * j) / V) * Math.PI, p = egg(a, b), e = 1e-3;
    v.push(...p, ...unit(cross(add(egg(a, b + e), p, -1), add(egg(a + e, b), p, -1))));
    if (i < U && j < V) { const o = j * (U + 1) + i; idx.push(o, o + 1, o + U + 1, o + 1, o + U + 2, o + U + 1); }
  }
  // And a sheet through its ears, for what was drawn beyond its outline: hair, a hat, anything.
  const o = v.length / 6; for (const [x, y] of [[-8, 6], [8, 6], [-8, -6], [8, -6]]) v.push(x!, y!, 0, 0, 0, 1);
  return new Mesh(gl, [3, 3], Float32Array.from(v), Uint16Array.from([...idx, o, o + 1, o + 2, o + 1, o + 3, o + 2]));
}

// ---------------------------------------------------------------- shaders

/** Bare paper, a little warmer once it lives; what the pencil left on it; and the night over both. */
const PAPER_GLSL = `
uniform float uNight,uLife; uniform vec4 uTone; // what the hour and the weather do to white paper, and how much moon there is
vec3 bare(float lead_,vec4 g,vec4 w){ vec3 c=mix(vec3(.982,.978,.962),vec3(.990,.950,.882),uLife); c*=1.-.045*smoothstep(.45,.85,w.b)*(.5+g.g);
  c*=mix(vec3(1.),vec3(1.,.93,.85),uLife*smoothstep(.42,.72,w.r)*.6);
  return mix(c,mix(vec3(.235,.245,.315),vec3(.27,.235,.285),uLife),clamp(lead_,0.,.90))*(1.+(g.r-.5)*.20); }
// The moon finds what is bare; what the pencil has shaded it leaves to the dark.
vec3 dusk(vec3 c){ return c*mix(uTone.rgb,mix(uTone.rgb,mix(uTone.rgb*1.25,vec3(.44,.53,.82),uTone.w),uNight),smoothstep(.45,.97,dot(c,vec3(.3,.59,.11)))); }
`;
const SKIN_FS = FRAME_GLSL + PENCIL_GLSL + PAPER_GLSL + `
in vec3 vRest; in vec3 vN; in vec4 vLie; in vec2 vP; in vec2 vForm; in float vDeep; out vec4 o; uniform sampler2D uPaper,uWash; uniform float uScale,uFloor;
void main(){ vec3 n=normalize(vN); float px=1./uPpt; vec4 g=texture(uPaper,vP*.125), w=texture(uWash,vRest.xz*.045+vRest.y*.03);
  float lead_=pencil(uPaper,vRest*uScale,n,vec2(vForm.x*uScale,vForm.y),g,w);
  // The creases in the hand, where the fingers bend.
  lead_=max(lead_,(1.-smoothstep(.02,.04+px/uScale,abs(vLie.w+.18*vLie.y*vLie.y)))*smoothstep(-.15,-.5,vLie.z)*.5*(.5+.7*g.g));
  // When the near arm is lifted, the skin it was carved against folds over there: rubbed out.
  if(uScale>.9) lead_=min(lead_,mix(.16,.95,smoothstep(.7,1.5,length(vRest-vec3(9.,8.2,-1.85)))));
  // An eraser has gone over it here and there, and taken the softest of it with it.
  lead_*=1.-.55*smoothstep(.60,.72,w.a)*smoothstep(.8,.3,lead_);
  lead_=min(1.,lead_+.16*smoothstep(1.,-7.,vDeep)*(.4+w.g));
  float a=1.-smoothstep(-.5*px,.10,vP.y-uFloor-.10*(w.g-.5)); o=vec4(dusk(bare(lead_,g,w)),1.)*a; }`;

const EYES = 8;
const HEAD_VS = FRAME_GLSL + `in vec3 aAt; in vec3 aOut; uniform mat3 uTurn; uniform vec3 uMid; uniform float uGrow; out vec3 vL; out vec3 vN; out vec2 vP;
void main(){ vL=aAt; vec3 p=uMid+uTurn*aAt*uGrow; vN=uTurn*aOut; vP=vec2(p.x,-p.y); gl_Position=project(vP,1.); gl_Position.z=-p.z*.03; }`;
/** The egg, and on it what was drawn. Everything on the face is in squares of the sheet. */
const HEAD_FS = FRAME_GLSL + PENCIL_GLSL + PAPER_GLSL + `
in vec3 vL; in vec3 vN; in vec2 vP; out vec4 o; uniform sampler2D uPaper,uWash;
uniform sampler2D uInk,uMat,uEyeInk,uEyeMat; uniform float uFace,uCard; uniform vec4 uRect; uniform vec2 uLod; // where the eyes were baked, and squares to texels
uniform int uMany; uniform vec4 uEye[${EYES}]; uniform vec4 uPupil[${EYES}]; /* .w: 0 all of it is dark, 1 a ring around the dark, 2 a ring around a smaller one and -1 a cross or an arc, which need no spark */ uniform float uLid[${EYES}]; uniform vec3 uLash;
uniform vec2 uGaze; uniform vec4 uMouth; uniform vec2 uBreath; uniform vec4 uWhole; // middle and height of a face without eyes, and how far it is open
uniform float uBrow; // how far what is above the eyes is lifted
uniform vec2 uWet; // how wet the ink is, and how far a gleam has run over it
vec2 onSheet(vec2 s){ return vec2(s.x/${SHEET_W}.,1.-s.y/${SHEET_H}.); }
vec2 onEyes(vec2 s){ return vec2((s.x-uRect.x)/uRect.z,1.-(s.y-uRect.y)/uRect.w); }
void main(){ vec3 n=normalize(vN); float px=1./uPpt, nz=clamp(n.z,0.,1.), card=uCard; vec4 g=texture(uPaper,vP*.125), w=texture(uWash,vL.xy*.05+.3);
  float lit=dot(n,normalize(vec3(.42,.80,.52)));
  float lead_=pencil(uPaper,vL*.8,n,vec2(4.6,1.22),g,vec4(mix(.44,w.r,.45),w.gba))*(.88-.34*uLife); lead_*=1.-.55*smoothstep(.60,.72,w.a)*smoothstep(.8,.3,lead_);
  vec3 c=card>.5?vec3(0.):bare(lead_,g,w); float a=1.-card; vec3 burn=vec3(0.);
  if(uFace>0.){ vec2 s=vec2(vL.x+8.,6.-vL.y), r=s; float on=card>.5?1.:smoothstep(-.1,.3,vL.z), lod=max(0.,log2(uLod.x*px));
    if(uWhole.w<1.){ r.y=uWhole.y+(r.y-uWhole.y)/max(uWhole.w,.05); }
    if(uMouth.z>0.){ vec2 q=(s-uMouth.xy)/(uMouth.zw*1.5+.5); float k=1.-smoothstep(.45,1.,length(q)); r-=(r-uMouth.xy)*uBreath*k; }
    for(int i=0;i<uMany;i++){ vec2 q=(s-uEye[i].xy+vec2(0.,uEye[i].w+.8))/vec2(uEye[i].z*1.3+.4,1.); r.y+=uBrow*(1.-smoothstep(.35,1.,length(q))); }
    r-=uGaze*vec2(.10,-.10);
    vec4 ink=textureLod(uInk,onSheet(r),lod)*on, mt=textureLod(uMat,onSheet(r),lod)*on; float light=textureLod(uInk,onSheet(r+vec2(.05,-.08)),lod).a;
    // The colours of the drawing warm the paper around them.
    vec3 haze=textureLod(uInk,onSheet(r),5.5).rgb*on; haze=max(haze.r,max(haze.g,haze.b))-haze; c*=1.-uLife*.8*haze*(1.-card);
    c*=mix(vec3(1.),vec3(1.,.90,.83),uLife*.55*(1.-card)*on*exp(-pow((abs(s.x-8.)-2.7)/1.5,2.)-pow((s.y-7.6)/1.6,2.)));
    float glint=0., lash=0.; vec4 eye=vec4(0.), em=eye;
    // Beyond the outline of the head there is paper behind what was drawn, cut out with it.
    float cut=card<.5?0.:textureLod(uInk,onSheet(r),5.).a*9.;
    for(int i=0;i<uMany;i++){ vec4 E=uEye[i], P=uPupil[i]; float R=min(E.z,E.w), ring=P.w; if(card>.5) cut=max(cut,1.+(1.-length((s-E.xy)/(E.zw+.3)))*R*3.); vec2 go=vec2(uGaze.x,-uGaze.y)*R*(ring>.5?.36*clamp((1.-P.z/R)*1.5,.25,1.):.34);
      vec2 d=s-E.xy; if(abs(d.x)>E.z+abs(go.x)+.2||abs(d.y)>E.w*1.3+abs(go.y)+.3) continue;
      vec2 from=s-go*(ring>.5?1.-smoothstep(.45,.98,length(d/E.zw)):1.), box=abs(from-E.xy)-E.zw-.06;
      vec2 at=ring>.5?vec2(0.):go; float u=(d.x-at.x)/E.z, v=-(d.y-at.y)/E.w, arc=pow(max(0.,1.-pow(abs(u),2.4)),1./2.4), lid=uLid[i], shut=smoothstep(.9,1.,lid), y=mix(mix(.45,-.75,min(1.,lid*1.5))+arc*mix(1.35,.75,lid),-arc*(ring>.5?.74:.38),shut), dv=(v-y)*E.w;
      float seen=(1.-smoothstep(-px,px,dv))*(1.-smoothstep(0.,.02,max(box.x,box.y)))*on;
      vec4 e=textureLod(uEyeInk,onEyes(from),lod)*seen; eye=eye*(1.-e.a)+e; em=em*(1.-e.a)+textureLod(uEyeMat,onEyes(from),lod)*seen; light=max(light,textureLod(uEyeInk,onEyes(from+vec2(.05,-.08)),lod).a*seen);
      float th=.055+.06*min(R,1.2); lash=max(lash,(1.-smoothstep(th-px*.5,th+px,abs(dv)))*smoothstep(1.05,.90,abs(u))*smoothstep(.24,.42,lid)*on);
      // An eye that lives is wet: a spark where the light comes from, and a small one across from it.
      vec2 pc=P.xy+go, to=vec2(.30,-.36)*P.z; float gr=max(P.z*.24,1.3*px), q=(1.-smoothstep(gr-px,gr+px,length(s-pc-to)))+.55*(1.-smoothstep(gr*.5-px,gr*.5+px,length(s-pc+to*1.1)));
      if(abs(ring-.5)<1.) glint=max(glint,q*seen*smoothstep(.35,.8,e.a*(1.-dot(e.rgb/max(e.a,.01),vec3(.3,.55,.15))))); }
    ink=ink*(1.-eye.a)+eye; mt=mt*(1.-eye.a)+em; if(card>.5){ cut+=.4*(w.b-.5); float rim=smoothstep(.85,1.05,cut); a=ink.a+rim*(1.-ink.a); c=bare(0.,g,w)*(1.-.12*smoothstep(1.5,1.,cut))*rim; }
    vec3 k=ink.rgb*mix(1.,.86+.16*smoothstep(-.5,.8,lit),1.-card);
    c=c*(1.-ink.a)+k;
    float hatch=texture(uPaper,vec2(dot(s,vec2(.8,.6))*.12,dot(s,vec2(-.6,.8))*.7)).a, edge=smoothstep(.10,.55,ink.a-light);
    // Chalk scatters, graphite is a mirror made of dust, amber lets the light through from behind.
    c+=vec3(1.,.99,.96)*mt.x*(.04+.10*smoothstep(.45,.8,g.a)); float wave=.5+.5*sin(dot(vP,vec2(.5,.9))*1.6+n.x*3.+uGaze.x); c+=vec3(.93,.97,1.06)*mt.y*wave*wave*wave*(.10+.30*hatch);
    c+=vec3(1.,.56,.16)*mt.z*.16+vec3(1.,.9,.7)*mt.z*edge*.35;
    // Wet ink stands up from the paper and shines along the side of the light; a gleam runs over it while it dries.
    c+=ink.a*vec3(.70,.80,.95)*(edge*(.85*uWet.x+.10)+uWet.x*.10*g.g); if(uWet.y>0.&&uWet.y<1.){ float d=(dot(s-vec2(8.,6.),vec2(.86,.51))/6.-(uWet.y*2.8-1.4))*2.4+(g.b-.5)*.6; c+=ink.a*vec3(.66,.76,.94)*exp(-d*d)*(.35+.65*edge); }
    c=mix(c,uLash,lash*.95); if(card>.5) a=max(a,lash); c=mix(c,vec3(1.,.995,.97),glint*min(1.,uLife*3.)*.95);
    // Glow ink gives light instead of taking it.
    float halo=textureLod(uMat,onSheet(s),5.).w*on+.6*textureLod(uMat,onSheet(s),3.5).w*on, core=smoothstep(.4,1.,mt.w); burn+=uNight*(mix(vec3(.10,.46,.38),vec3(.78,1.,.92),core*core)*mt.w*.85+vec3(.14,.52,.44)*halo*(1.-card*.6)*(1.-mt.w))*(.92+.08*sin(uTime*1.9)); burn+=vec3(.55,.66,.85)*glint*uNight*uLife;
    c=dusk(c)*(1.-.8*uNight*mt.w)+burn; if(card>.5) a=max(a,min(1.,uNight*halo*.3)); }
  else c=dusk(c);
  o=vec4(c,a); }`;

let made: { gl: GL; skin: Program; head: Program; flat: Program; body: Mesh; hand: Mesh; egg: Mesh; /** Where the fingers begin that are in front of whoever stands on the palm. */ front: number } | null = null;
let cut: GiantCut | null = null;
function tools(gl: GL, ready?: GiantCut) {
  if (made?.gl === gl) return made;
  cut ??= ready ?? sculptGiant();
  // The thumb and the forefinger last, so that they can be drawn once more by themselves.
  const { verts, idx } = cut.hand, before = (v: number) => { let s = 0; for (let k = 0; k < 4; k++) { const b = verts[v * 20 + 12 + k]!; if (b >= first(THUMB)) s += verts[v * 20 + 16 + k]!; } return s > 0.35; };
  const back: number[] = [], front: number[] = [];
  for (let t = 0; t < idx.length; t += 3) (before(idx[t]!) && before(idx[t + 1]!) && before(idx[t + 2]!) ? front : back).push(idx[t]!, idx[t + 1]!, idx[t + 2]!);
  const names = ['aAt', 'aOut', 'aLie', 'aWho', 'aHow'], form = [4, 4, 4, 4, 4];
  return (made = { gl, skin: new Program(gl, skinVs(BONES), SKIN_FS, names), head: new Program(gl, HEAD_VS, HEAD_FS, ['aAt', 'aOut']), flat: new Program(gl, FLAT_VS, FLAT_FS, ['aAt']), body: new Mesh(gl, form, cut.body.verts, cut.body.idx), hand: new Mesh(gl, form, verts, Uint16Array.from([...back, ...front])), egg: headMesh(gl), front: back.length });
}
/** What lies under it: softest on the ground, and a breath of grey on the paper behind its back, so that white can stand out from white. */
function shade(gl: GL, x: number, y: (x: number) => number): Mesh {
  const W = 20, H = 20, v: number[] = [], at = (i: number, j: number) => {
    const px = -14 + 1.8 * i, t = j / H, d = t < 0.5 ? -3 * (1 - t * 2) ** 2 : 20 * (t * 2 - 1) ** 2, under = smooth(-8.5, -3, px) * smooth(15, 7, px);
    const a = under * (d < 0 ? 0.30 * Math.exp(d * 1.3) : 0.34 * Math.exp(-d * 2.2)) + (d > 0 ? 0.10 * Math.exp(-(((px - 9) / 5) ** 2) - ((d - 6) / 6) ** 2) * smooth(0, 3, d) : 0);
    v.push(x + px, y(x + px) - d, a * smooth(20, 14, d));
  };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) for (const c of [0, 1, 2, 1, 3, 2]) at(i + (c & 1), j + (c >> 1));
  return new Mesh(gl, [3], Float32Array.from(v));
}

// ---------------------------------------------------------------- all of it

/** When its eyes open for the first time: seconds, and how far they are shut. They close as if to wake, try once, and then see: whoever drew them is looked at for a second and a half before the first blink. */
const OPENING = [[0, 0], [0.62, 0], [1, 1], [1.55, 1], [1.85, 0.45], [1.99, 1], [2.07, 1], [2.17, 0.7], [2.5, 0], [4, 0], [4.1, 1], [4.17, 1], [4.33, 0]] as const;
/** Seconds until it turns to whoever came, when the picture has come to rest; and from when it looks down at the small one. */
const NOTES = 1.5, DOWN = 4.5, BLINK = 0.26;
const PPT = 72, EYE_PPT = 96;
type Skin = { face: Face; rest: Baked; eyes: Baked | null; at: Float32Array; pupils: Float32Array; mouth: Float32Array; lash: Float32Array };

export class GiantView {
  /** Seconds since its face began to live, or -1 while it has none that does. */
  awake = -1;
  /** A sheet lies over its face: it holds still, upright, turned to whoever draws. In ACT.FACE it does so by itself. */
  posing = false;
  /** What white paper looks like now, and how bright the moon is, set by the World. */
  readonly tone = Float32Array.of(1, 1, 1, 1);
  private skin: Skin | null = null; private under: Mesh; private lines: Pencil; private r = rng(13);
  private bones = new Float32Array(BONES * 12); private fingers = new Float32Array(BONES * 12);
  /** How big its hand is beside the one it was carved from; where it sits. */
  private scale: number; private gx: number; private gy: number;
  private time = 0; private fresh = true;
  /** Where it was told to look. NaN: at whoever holds the book. */
  private tx = NaN; private ty = NaN;
  private yaw = { x: 0, v: 0 }; private pitch = { x: 0, v: 0 }; private bow = { x: 1, v: 0 };
  /** How still it holds, how far it has drawn in its leg, how the hand is cupped, how much it lives: 0..1. */
  private still = 0; private aside = 0; private cup = 0; private life = 0; private brow = 0; private breath = 0;
  private gaze = new Float32Array(2); private lids = new Float32Array(EYES); private blink = 2; private glance = 0; private gx1 = 0; private gy1 = 0;
  private mid: V3 = [0, 0, 0]; private turn: [V3, V3, V3] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; private palm: V3 = [0, 0, 0];
  private mat = new Float32Array(9); private mid3 = new Float32Array(3); private breaths = new Float32Array(2); private whole = Float32Array.of(0, 0, 1, 1); private wet = new Float32Array(2); private lod = Float32Array.of(PPT, 1);

  constructor(readonly gl: GL, readonly page: PageDef, ready?: GiantCut) {
    const g = page.giant!, { ground } = page;
    tools(gl, ready); this.lines = new Pencil(gl); this.scale = g.hand.w / 9; this.gx = g.x; this.gy = -profileAt(ground, g.x);
    getKit(gl); this.under = shade(gl, g.x, (x) => profileAt(ground, x));
  }
  get tris(): number { const t = tools(this.gl); return (t.body.count + 2 * t.hand.count - t.front + t.egg.count + this.under.count) / 3 + this.drawn; }
  private drawn = 0;

  /** Its face in sheet coordinates, or null for a blank one. alive: as if it had been awake for long. */
  setFace(strokes: readonly Stroke[] | null, ink: InkRenderer, alive: boolean): void {
    this.drop();
    this.awake = alive && strokes?.length ? 99 : -1; this.life = alive ? 1 : 0;
    if (!strokes?.length) return;
    const face = readFace(strokes), { eyes, mouth } = face, own = new Set(eyes.flatMap((e) => e.of));
    const at = new Float32Array(EYES * 4), pupils = new Float32Array(EYES * 4);
    eyes.forEach((e, i) => { at.set([e.x, e.y, e.rx, e.ry], i * 4); pupils.set([e.pupil.x, e.pupil.y, e.pupil.r, e.hollow ? (e.pupil.full ? 1 : 2) : e.pupil.full ? 0 : -1], i * 4); });
    const x0 = Math.min(...eyes.map((e) => e.x - e.rx)) - 0.3, y0 = Math.min(...eyes.map((e) => e.y - e.ry)) - 0.3, rect = { x: x0, y: y0, w: Math.max(...eyes.map((e) => e.x + e.rx)) + 0.3 - x0, h: Math.max(...eyes.map((e) => e.y + e.ry)) + 0.3 - y0 };
    const line = strokes[eyes[0]?.of[0] ?? 0]!, dark = line.ink === 'feather' ? 'graphite' : line.ink;
    this.skin = {
      face, at, pupils, rest: ink.bake(strokes.filter((_, i) => !own.has(i)), { x: 0, y: 0, w: SHEET_W, h: SHEET_H }, PPT), eyes: eyes.length ? ink.bake(strokes.filter((_, i) => own.has(i)), rect, Math.min(EYE_PPT, 1400 / rect.w)) : null,
      mouth: mouth ? Float32Array.of(mouth.x, mouth.y, mouth.rx, mouth.ry) : new Float32Array(4), lash: Float32Array.from(INK_COLOR[dark]),
    };
  }
  private drop() { this.skin?.rest.dispose(); this.skin?.eyes?.dispose(); this.skin = null; }
  /** What was just drawn on it opens its eyes. */
  wake(): void { this.awake = 0; this.life = 0; this.lookAt(); }
  /** Where the sheet lies when it is unfolded over its face: top left corner in the world, and world terns to one square of the sheet. */
  get sheet(): { x: number; y: number; scale: number } { const { face } = this.page.giant!; return { x: face.x - SHEET_W / 2, y: face.y - SHEET_H / 2, scale: 1 }; }
  /** The outline of its face on that sheet, to draw in. */
  readonly oval: readonly { x: number; y: number }[] = Array.from({ length: 65 }, (_, i) => { const a = (i / 64) * 2 * Math.PI, p = egg(Math.sin(a) < 0 ? -Math.PI / 2 : Math.PI / 2, Math.acos(Math.cos(a))); return { x: 8 + p[0], y: 6 - p[1] }; });
  /** It turns its face there; without an argument to whoever holds the book. */
  lookAt(x = NaN, y = NaN): void { this.tx = x; this.ty = y; }
  /** Is the point on its head, or on its hand? */
  hit(x: number, y: number): 'face' | 'hand' | null {
    const px = x - this.gx, py = -y - this.gy, h = Math.hypot((px - this.mid[0]) / (EGG.x + 0.9), (py - this.mid[1]) / (EGG.y + 0.9)), p = Math.hypot((px - this.palm[0] + 1) / 6.5, (py - this.palm[1] - 0.3) / 2.6);
    return Math.min(h, p) > 1 ? null : p < h ? 'hand' : 'face';
  }

  // ---- how it holds itself ----

  /** Who stands on the palm is carried by sim: page.things.palm. */
  update(f: Frame): void {
    const t = this.page.things, act = t?.act === ACT.SEEN && t.actT < NOTES ? ACT.WAIT : t?.act ?? ACT.FREE, g = this.page.giant!, dt = Math.min(f.dt, 0.05), calm = f.reducedMotion, now = (from: number, to: number, rate: number) => (this.fresh ? to : damp(from, to, rate, dt));
    this.time += calm ? 0 : dt;
    const w = (this.awake = this.awake >= 0 ? this.awake + f.dt : -1), waking = w >= 0 && w < 8, drawing = this.posing || act === ACT.FACE || this.skin !== null && w < 0 || waking && w < DOWN;
    this.still = now(this.still, drawing ? 1 : 0, drawing ? 3 : 1); if (drawing && this.still > 0.995) this.still = 1;
    this.aside = now(this.aside, act === ACT.FREE ? 1 : 0, 0.7); this.cup = now(this.cup, t ? (t.lifts > 0 ? 1 : clamp(t.lift * 2.5, 0, 1)) : 0, 2.5); this.life = w < 0 ? 0 : w > 90 ? 1 : Math.max(this.life, smooth(1.4, 5, w));
    // Where the face turns: to whoever it was told, and while it wakes first to the one who drew it, then to the small one on its hand.
    const px = t && Math.abs(t.palm.x - this.gx) < 24 ? t.palm.x - this.gx : g.stair.x1 + 3 - this.gx, py = t && Math.abs(t.palm.x - this.gx) < 24 ? -t.palm.y - this.gy : g.stair.top;
    this.palm = [px, py, 6.5];
    const you = drawing || waking && w < DOWN, small = act === ACT.LIFT || waking && w >= DOWN && act < ACT.FREE, tx = small ? px : this.tx - this.gx, ty = small ? py + 1 : -this.ty - this.gy, [hx, hy] = this.mid;
    let yaw = 0, pitch = 0;
    if (act === ACT.WAIT) { yaw = 0.12; pitch = -0.62; } else if (!you && Number.isFinite(tx)) { yaw = clamp(Math.atan2(tx - hx, 13), -0.74, 0.74); pitch = clamp(Math.atan2(ty - hy, Math.hypot(13, tx - hx)), -0.6, 0.35); }
    // The head is heavy: it takes its time, and the eyes are there long before it.
    const bow = act === ACT.WAIT ? 1 : drawing ? 0 : small ? 0.3 : act === ACT.SEEN ? 0 : act < ACT.LIFT ? 0.28 : 0, share = you || act <= ACT.SEEN ? 1 : 0.8;
    if (this.fresh) { this.yaw.x = yaw * share; this.pitch.x = pitch * share; this.bow.x = bow; }
    for (let k = 0; k < 2; k++) { const q = drawing ? 0.42 : act === ACT.SEEN ? 0.34 : 0.24; spring(this.yaw, yaw * share, q, 1, dt / 2); spring(this.pitch, pitch * share, q, 1, dt / 2); spring(this.bow, bow, act === ACT.SEEN ? 0.3 : 0.2, 1, dt / 2); }
    this.look(dt, yaw, pitch, w);
    // One breath in and out takes it six seconds. The one it wakes with is deep.
    const deep = w >= 0 && w < 6 ? Math.sin(Math.PI * smooth(0.5, 3.1, w)) * 2.6 : 0; this.breath = Math.sin(this.time * 1.05) * (1 - 0.6 * this.still) + deep;
    this.stand();
    this.wet[0] = w < 0 ? 0 : 1 - smooth(0.2, 1.7, w); this.wet[1] = w < 0 ? 0 : smooth(0, 1.15, w);
    this.fresh = false;
  }
  /** Eyes and lids. */
  private look(dt: number, yaw: number, pitch: number, w: number) {
    const { gaze, lids } = this;
    if (w > DOWN + 1.5 && (this.glance -= dt) < 0) { const away = this.r() < 0.35; this.glance = away ? 0.9 + this.r() : 2 + 3.5 * this.r(); this.gx1 = away ? 0.5 * (this.r() - 0.5) : 0; this.gy1 = away ? 0.24 * (this.r() - 0.5) : 0; }
    gaze[0] = damp(gaze[0]!, clamp((yaw + this.gx1 - this.yaw.x) * 2.2 + yaw * 0.35, -1, 1), 11, dt); gaze[1] = damp(gaze[1]!, clamp((pitch + this.gy1 - this.pitch.x) * 2.2 + pitch * 0.5, -1, 1), 11, dt);
    // Brows: up with the lids when it tries, and higher when it sees.
    this.brow = w < 0 ? 0 : w < 8 ? 0.34 * smooth(2.1, 2.6, w) * (1 - 0.75 * smooth(4.5, 6, w)) + 0.16 * smooth(1.5, 1.85, w) * (1 - smooth(1.9, 2.15, w)) : damp(this.brow, 0.09 + 0.25 * Math.max(0, gaze[1]!) - 0.1 * lids[0]!, 6, dt);
    if (w < 0) { lids.fill(0); gaze.fill(0); return; }
    if (w < 4.4) { const i = OPENING.findIndex(([t]) => t > w), [t0, a] = OPENING[i < 0 ? OPENING.length - 1 : i - 1]!, [t1, b] = OPENING[i < 0 ? OPENING.length - 1 : i]!; lids.fill(lerp(a, b, smooth(t0, t1, w))); this.blink = 2.4; return; }
    // One lid is a little slower than the other.
    if ((this.blink -= dt) < -BLINK - 0.1) this.blink = this.r() < 0.2 ? 0.12 : 2.6 + 4.2 * this.r();
    for (let i = 0; i < EYES; i++) { const u = clamp((-this.blink - 0.035 * (i % 3)) / BLINK, 0, 1); lids[i] = Math.min(1, Math.sin(Math.PI * u) * 1.25); }
  }

  /** A bone as it was carved goes where it is now. grow: thicker; long: only longer. */
  private put(m: Float32Array, i: number, from: Bone, to: Bone, grow = 1, long = grow) {
    for (let c = 0; c < 3; c++) { let move = to.o[c]!; for (let a = 0; a < 3; a++) { const v = to.x[c]! * from.x[a]! * long + (to.y[c]! * from.y[a]! + to.z[c]! * from.z[a]!) * grow; m[i * 12 + c * 4 + a] = v; move -= v * from.o[a]!; } m[i * 12 + c * 4 + 3] = move; }
  }
  /** Two bones from a to c, bent towards `out`, `reach` times as long as they were carved. Where they cannot reach they are drawn out a little: it holds on. */
  private limb(rest: readonly V3[], i: number, j: number, a: V3, c: V3, out: V3, reach = 1): V3 {
    const [A, B, C] = rest as [V3, V3, V3], l1 = far(A, B), l2 = far(B, C), d = far(a, c), long = Math.max(reach, d / ((l1 + l2) * 0.992)), u = unit(add(c, a, -1)), n = unit(add(out, u, -dot(out, u)));
    const p = l1 * long, q = l2 * long, x = clamp((p * p - q * q + d * d) / (2 * d), -p, p), b = add(add(a, u, x), n, Math.sqrt(Math.max(0, p * p - x * x))), U = unit(add(C, A, -1)), r = add(B, A, -1), N = unit(add(r, U, -dot(r, U)));
    const side = cross(u, n), Side = cross(U, N);
    this.put(this.bones, i, bone(A, unit(add(B, A, -1)), Side), bone(a, unit(add(b, a, -1)), side), 1, long); this.put(this.bones, j, bone(B, unit(add(C, B, -1)), Side), bone(b, unit(add(c, b, -1)), side), 1, long);
    return b;
  }
  private joints: V3[] = [];
  private stand() {
    const { bones, fingers, breath, aside, cup, scale: k, time: t } = this, { face } = this.page.giant!, free = 1 - this.still, bow = this.bow.x, still: V3 = [0, 0, 0], X: V3 = [1, 0, 0], Y: V3 = [0, 1, 0], Z: V3 = [0, 0, 1];
    const sway = Math.sin(t * 0.31) * free, lean = 0.02 + 0.13 * bow + 0.012 * sway - 0.008 * breath, grow = 1 + 0.011 * breath;
    /** Whatever the chest carries. */
    const held = (p: V3): V3 => add(along(add(p, HIP, -1), LEAN, lean), HIP), chest: Bone = { o: add(held(CHEST), Y, 0.10 * breath), x: along(X, LEAN, lean), y: along(Y, LEAN, lean), z: along(Z, LEAN, lean) }, lift = (p: V3) => { const v = add(p, CHEST, -1); return add(add(add(add(chest.o, chest.x, v[0] * grow), chest.y, v[1] * grow), chest.z, v[2] * grow), Y, 0.06 * breath); };
    this.put(bones, 0, { o: HIP, x: X, y: Y, z: Z }, { o: HIP, x: X, y: Y, z: Z }); this.put(bones, 1, { o: CHEST, x: X, y: Y, z: Z }, chest, grow);
    // The head, where the page says its face is; bowed it sinks forward onto its knees.
    const yaw = this.yaw.x + 0.02 * sway, pitch = this.pitch.x - 0.012 * breath * free, roll = -0.16 * yaw * free + 0.03 * Math.sin(t * 0.23) * free, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const z: V3 = [sy * cp, sp, cy * cp], x0: V3 = [cy, 0, -sy], x = along(x0, z, roll), y = cross(z, x), up = add(still, [face.x - this.gx, -face.y - this.gy, 1], 1);
    this.mid = [up[0] - 1.2 * bow + 0.9 * sy * free + 0.10 * sway, up[1] - 4.1 * bow + (0.10 * breath - 0.35 * Math.abs(sy)) * free, up[2] + 2.4 * bow]; this.turn = [x, y, z];
    const nape = lift(NAPE), skull = add(add(add(this.mid, x, 0.9), y, -1.6), z, -2), rest: V3 = [-0.7, 13.9, -1.3];
    this.put(bones, NECK, bone(NAPE, unit(add(rest, NAPE, -1)), LEFT), bone(nape, unit(add(skull, nape, -1)), LEFT), 1, far(skull, nape) / far(rest, NAPE));
    // The hand lies open, and whoever stands on it stands still: its middle is where the page says.
    const tip = 0.30 - 0.06 * cup, back: V3 = [0, -Math.cos(tip), -Math.sin(tip)], ahead: V3 = [-1, 0, 0], across = cross(ahead, back), at = (o: V3, v: V3) => add(add(add(o, ahead, v[0] * k), back, v[1] * k), across, v[2] * k), dir = (v: V3): V3 => add(add([ahead[0] * v[0], ahead[1] * v[0], ahead[2] * v[0]], back, v[1]), across, v[2]);
    const wrist = add(add(this.palm, ahead, -4.9 * k), back, 1.45 * k), shoulder = lift(ARMS[0]![0]);
    const elbow = this.limb(ARMS[0]!, UPPER[0]!, FORE[0]!, shoulder, wrist, [0.3, -1, 0.62], 1.15), other = this.limb(ARMS[1]!, UPPER[1]!, FORE[1]!, lift(ARMS[1]![0]), ARMS[1]![2], [0.2, -0.2, -1]);
    this.put(fingers, WRIST, REST[WRIST]!, bone(wrist, unit(add(wrist, elbow, -1)), back), k); this.put(fingers, PALM, REST[PALM]!, { o: wrist, x: ahead, y: back, z: across }, k);
    this.joints = [shoulder, elbow, wrist, other];
    DIGITS.forEach((d, i) => {
      // Open they hang a little over the edge; with somebody on it they close like a railing.
      const thumb = i === THUMB, idle = 0.05 * Math.sin(t * 0.7 - i * 0.8) * (1 - 0.7 * cup), bend = thumb ? [lerp(0.05, -0.16, cup), lerp(-0.12, -0.42, cup), lerp(-0.3, -0.72, cup)] : [lerp(0.08, -0.30, cup) + idle - 0.04 * i, lerp(0.20, -0.62, cup) + idle * 1.6 - 0.07 * i, lerp(0.28, -0.90, cup) + idle * 2 - 0.09 * i];
      let o = at(wrist, d.root); const u = unit(dir(d.dir)), b = dir(d.back), n = unit(add(b, u, -dot(b, u)));
      d.len.forEach((len, j) => { const c = Math.cos(bend[j]!), s = Math.sin(bend[j]!), to = add([u[0] * c, u[1] * c, u[2] * c], n, s), q = bone(o, to, add([n[0] * c, n[1] * c, n[2] * c], u, -s)); this.put(fingers, first(i) + j, REST[first(i) + j]!, q, k, k * SHORT); o = add(o, to, len * k * SHORT); });
    });
    // Its near leg stands across the path until the page is free; then it draws it in.
    LEGS.forEach((rest, q) => {
      const [h, , a, toe] = rest, to = q ? a : mix(a, [4.6, 1.3, -0.4], aside), v = unit(add(toe, a, -1)), y1: V3 = [0, 1, 0];
      this.joints.push(this.limb(rest, THIGH[q]!, SHIN[q]!, h, to, mix(add(rest[1], mix(h, a, 0.5), -1), q ? [-0.6, 0.8, 0.5] : [0.9, 0.7, 0.6], q ? 0 : 0.5 * aside))); this.put(bones, FOOT[q]!, bone(a, v, y1), bone(to, v, y1));
    });
  }

  // ---- the picture ----

  /** The lines it began with. y up, in the world. */
  private line(p: readonly V3[], width: number, press: number, seed: number) { this.lines.stroke(p.map((q) => [q[0] + this.gx, Math.max(q[1], 0) + this.gy] as const), width * 1.5, Math.min(1, press * 1.3), seed); }
  private ring(o: V3, r: number, seed: number, press: number, turns = 7) { this.line(Array.from({ length: turns + 1 }, (_, i): V3 => { const a = seed + i * 0.9; return [o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r * 0.94, 0]; }), 0.024, press, seed); }
  private begin() { this.lines.n = 0; this.lines.time = this.time * 0.6; }
  private sketchBody() {
    this.begin();
    const [s, e, w, e2, k1, k2] = this.joints as [V3, V3, V3, V3, V3, V3], [mx, my] = this.mid, bow = this.bow.x;
    // One long line from the crown over the back and down: the first one drawn, and the best.
    for (const [o, press, q] of [[0, 0.75, 60], [0.28, 0.32, 61]] as const) this.line([[mx + 1.5, my + EGG.y + 0.3 + o, 0], [mx + 4.7 + o, my + 3.4, 0], [lerp(5.4, 7, bow), lerp(15.3, 14.6, bow) + o, 0], [8.9 + o, 12.5, 0], [10.2 + o, 8, 0], [10.6 + o, 3.4, 0], [9.5 + o * 2, 0.3, 0]], q === 60 ? 0.045 : 0.028, press, q);
    this.ring(s, 1.9, 2.1, 0.34, 5); this.ring(e, 1.45, 4, 0.34); this.ring(k1, 1.85, 1, 0.34); this.ring(k2, 1.8, 3, 0.26, 5); this.ring(e2, 1.5, 5, 0.26, 5);
    this.line([add(s, e, 0), mix(s, e, 0.5), add(e, add(e, s, -1), 0.12)], 0.02, 0.3, 71); this.line([add(e, add(w, e, -1), -0.12), mix(e, w, 0.5), add(w, add(w, e, -1), 0.1)], 0.02, 0.34, 72);
    for (const [q, k] of [[0, k1], [1, k2]] as const) { const a = LEGS[q]![2], h = LEGS[q]![0]; this.line([add(k, add(k, a, -1), 0.16), mix(k, a, 0.5), a], 0.02, 0.28, 74 + q); this.line([h, mix(h, k, 0.5), add(k, add(k, h, -1), 0.14)], 0.018, 0.22, 77 + q); }
    // The ground under it, and a few strokes where its shadow would have been.
    for (let i = 0; i < 9; i++) this.line([[8.6 + i * 0.55, 0.1, 0], [9.4 + i * 0.55, 0.85 - i * 0.03, 0], [10.3 + i * 0.5, 1.7 - i * 0.12, 0]], 0.03, 0.42 - i * 0.03, 80 + i);
    this.line([[-9, -0.05, 0], [-2, 0.05, 0], [5, -0.04, 0], [13, 0.05, 0]], 0.03, 0.36, 91);
  }
  /** Twice around the egg, and while nobody has drawn on it the two lines that say which way it faces. */
  private sketchHead() {
    this.begin();
    const { mid, turn: [x, y, z] } = this, on = (a: V3): V3 => add(add(add(mid, x, a[0]), y, a[1]), z, a[2]), blank = this.skin ? 0 : 1;
    for (const [o, from, n, press] of [[0.14, 1.2, 8, 0.5], [0.32, 3.9, 6, 0.3]] as const) this.line(Array.from({ length: n + 1 }, (_, i): V3 => { const a = from + i * 0.62; return [mid[0] + Math.cos(a) * (EGG.x + o) + o * 0.5, mid[1] + Math.sin(a) * (EGG.y + o * 0.6), 0]; }), 0.03, press, 20 + n);
    if (!blank) return;
    const cross_ = (q: (u: number) => V3, press: number, seed: number) => { const p: V3[] = []; for (let i = 0; i <= 8; i++) { const a = q(i / 8); if (dot(turn3(a), [x[2], y[2], z[2]]) > 0.1) p.push(on(a)); } if (p.length > 2) this.line(p, 0.026, press, seed); };
    const turn3 = (a: V3): V3 => unit([a[0] / EGG.x ** 2, a[1] / EGG.y ** 2, a[2] / EGG.front ** 2]);
    cross_((u) => egg(0, 0.35 + u * 2.35), 0.62, 30); cross_((u) => egg(-1.25 + u * 2.5, 1.6), 0.62, 31); cross_((u) => egg(-0.5 + u, 2.12), 0.4, 32);
  }
  private sketchHand() {
    this.begin();
    const k = this.scale, m = this.fingers, at = (b: number, v: V3): V3 => [0, 1, 2].map((c) => m[b * 12 + c * 4]! * v[0] + m[b * 12 + c * 4 + 1]! * v[1] + m[b * 12 + c * 4 + 2]! * v[2] + m[b * 12 + c * 4 + 3]!) as V3;
    DIGITS.forEach((d, i) => { const p = [0, 1, 2].map((j) => at(first(i) + j, REST[first(i) + j]!.o)), q = REST[first(i) + 2]!; this.line([...p, at(first(i) + 2, add(q.o, q.x, d.len[2] + 0.9))], 0.018, i === THUMB ? 0.3 : 0.24, 40 + i); this.ring(p[1]!, d.r[1] * k * 1.25, i + 2, 0.24, 5); });
    this.line([at(PALM, [-2, 1.5, 0]), at(PALM, [3, 1.7, 0]), at(PALM, [8, 1.5, 0])], 0.026, 0.4, 50);
  }

  private draw(f: Frame, night: number, m: Float32Array, scale: number): Program {
    const kit = getKit(this.gl);
    return setFrame(tools(this.gl).skin.use(), f).set('uPaper', kit.paper).set('uWash', kit.wash).set('uBone', m).set('uScale', scale).set('uNight', night).set('uTone', this.tone).set('uLife', this.life).set('uFloor', -this.gy + 0.1);
  }
  private pencil(f: Frame, night: number) { const { gl, lines } = this; gl.disable(gl.DEPTH_TEST); lines.lead.set([lerp(0.24, 0.13, night), lerp(0.25, 0.15, night), lerp(0.32, 0.28, night)]); lines.draw(f, getKit(gl)); this.drawn += lines.n; gl.enable(gl.DEPTH_TEST); }
  /** Only as far as it is in the picture at all. */
  private seen = (f: Frame) => Math.abs(f.camX - this.gx) < f.resX / f.ppt / 2 + 17;
  /** World space: everything the shaders get is moved to where it sits. */
  private place(m: Float32Array): Float32Array { const o = this.moved; o.set(m); for (let i = 0; i < BONES; i++) { o[i * 12 + 3]! += this.gx; o[i * 12 + 7]! += this.gy; } return o; }
  private moved = new Float32Array(BONES * 12);

  /** Behind whoever walks there, and what of it lies in front of them: the fingers round the palm. night 0..1. */
  drawBack(f: Frame, night: number): void {
    if (!this.seen(f)) return;
    const { gl } = this, { body, hand, flat } = tools(gl);
    this.drawn = 0;
    gl.disable(gl.DEPTH_TEST); setFrame(flat.use(), f); this.under.draw();
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    this.draw(f, night, this.place(this.bones), 1); body.draw();
    this.sketchBody(); this.pencil(f, night);
    this.head(f, night);
    this.sketchHead(); this.pencil(f, night);
    this.draw(f, night, this.place(this.fingers), this.scale); hand.draw();
    this.sketchHand(); this.pencil(f, night);
    gl.disable(gl.DEPTH_TEST);
  }
  private head(f: Frame, night: number) {
    const { gl, skin: s, turn, mid, mat, mid3 } = this, { head, egg: mesh } = tools(gl), kit = getKit(gl), p = setFrame(head.use(), f).set('uPaper', kit.paper).set('uWash', kit.wash).set('uNight', night).set('uTone', this.tone).set('uLife', this.life), card = 6;
    turn.forEach((v, i) => mat.set(v, i * 3)); mid3[0] = mid[0] + this.gx; mid3[1] = mid[1] + this.gy; mid3[2] = mid[2];
    p.set('uTurn', mat).set('uMid', mid3).set('uGrow', 1 + 0.004 * this.breath * (1 - this.still)).set('uFace', s ? 1 : 0).set('uCard', 0);
    const none = kit.paper;
    if (s) {
      // One scribble blinks as a whole; a real face without eyes must not look rubbed out again.
      const open = s.eyes ? 1 : 1 - (s.face.marks > 1 ? 0.18 : 0.93) * this.lids[0]!, { box } = s.face;
      this.whole.set([0, (box.y0 + box.y1) / 2, 1, open]); this.breaths[0] = -0.02 * this.breath * this.life; this.breaths[1] = 0.075 * this.breath * this.life;
      p.set('uInk', s.rest.color.tex).set('uMat', s.rest.material.tex).set('uEyeInk', (s.eyes ?? s.rest).color.tex).set('uEyeMat', (s.eyes ?? s.rest).material.tex).set('uRect', rectOf(s.eyes ?? s.rest)).set('uLod', this.lod)
        .set('uMany', s.face.eyes.length).set('uEye', s.at).set('uPupil', s.pupils).set('uLid', this.lids).set('uLash', s.lash).set('uGaze', this.gaze).set('uMouth', s.mouth).set('uBreath', this.breaths).set('uWhole', this.whole).set('uWet', this.wet).set('uBrow', this.brow);
    } else for (const n of ['uInk', 'uMat', 'uEyeInk', 'uEyeMat']) p.set(n, none);
    mesh.draw(gl.TRIANGLES, mesh.count - card);
    if (s) { p.set('uCard', 1); gl.depthMask(false); mesh.draw(gl.TRIANGLES, card, mesh.count - card); gl.depthMask(true); }
  }
  drawFront(f: Frame, night: number): void {
    if (!this.seen(f)) return;
    const { gl } = this, { hand, front } = tools(gl);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    this.draw(f, night, this.place(this.fingers), this.scale); hand.draw(gl.TRIANGLES, hand.count - front, front);
    gl.disable(gl.DEPTH_TEST);
  }
  dispose(): void { this.drop(); this.lines.dispose(); this.under.dispose(); }
}
const rect4 = new Float32Array(4);
const rectOf = ({ rect }: Baked) => { rect4[0] = rect.x; rect4[1] = rect.y; rect4[2] = rect.w; rect4[3] = rect.h; return rect4; };
