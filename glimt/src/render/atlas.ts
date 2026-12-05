// The glimt character, drawn procedurally with Canvas2D into a sprite atlas at startup.
// One cell is 20x20 level units; the foot point sits at (10, 17).

export const CELL = 20;
export const ANCHOR_X = 10;
export const ANCHOR_Y = 17;
export const PX = 4; // atlas pixels per level unit
export const COLS = 16;

type Tool = 'none' | 'pick' | 'shovel' | 'brick' | 'leaf';
type Pt = [number, number];
interface Pose {
  bx?: number;
  by?: number;
  sx?: number;
  sy?: number;
  rot?: number;
  fl?: Pt;
  fr?: Pt;
  eye?: 0 | 1 | 2 | 3 | 4; // open, happy-closed, surprised, determined, puzzled
  front?: boolean; // face the viewer, arms out of both sides
  ant?: number;
  // Arms (F front, B back): angle shoulder->hand in the body frame (0 = forward, PI/2 = down),
  // reach as a fraction of full length (lower bends the elbow), elbow side +1/-1.
  // hF/hB put the hand at a point instead.
  armF?: number;
  armB?: number;
  rF?: number;
  rB?: number;
  kF?: number;
  kB?: number;
  hF?: Pt;
  hB?: Pt;
  noB?: boolean; // hide the back arm
  arm?: number; // arm size multiplier
  palm?: number; // open hands instead of mittens, fingers tilted outward by this angle
  tool?: Tool;
  toolA?: number; // tool angle in the body frame
  alpha?: number;
  heat?: number; // 0..1 burn tint
  glow?: number;
}

export const ANIMS: Record<string, { start: number; count: number }> = {};
const frames: Pose[] = [];
function anim(name: string, poses: Pose[]): void {
  ANIMS[name] = { start: frames.length, count: poses.length };
  frames.push(...poses);
}

const TAU = Math.PI * 2;
const PI = Math.PI;
const seq = (n: number, f: (i: number, p: number) => Pose): Pose[] => Array.from({ length: n }, (_, i) => f(i, i / n));

// Arm geometry, in level units.
const ARM_L = 4.5; // shoulder to hand centre, arm straight
const ARM_W = 1.3;
const LINE = 0.28; // outline
const HAND_R = 1.0;
const SH_F: Pt = [3.85, -4.6];
const SH_B: Pt = [-3.6, -4.8];
const SH_SIDE = 2.9;
const LEAF_Y = -9.2;

// Where a hand grips the underside of the leaf at x, with the leaf tilted by a.
const leafHand = (x: number, a: number): Pt => [x * Math.cos(a) - 0.5 * Math.sin(a), LEAF_Y + x * Math.sin(a) + 0.5 * Math.cos(a)];

anim('walk', seq(8, (_i, p) => {
  const a = p * TAU;
  const c = Math.cos(a);
  return {
    by: -Math.abs(Math.sin(a)) * 0.6,
    sy: 1 + Math.abs(c) * 0.03,
    sx: 1 - Math.abs(c) * 0.03,
    rot: 0.07,
    fl: [c * 1.7, -Math.max(0, Math.sin(a)) * 1.1],
    fr: [-c * 1.7, -Math.max(0, -Math.sin(a)) * 1.1],
    ant: Math.sin(a) * 0.18,
    armF: 0.58 + c * 0.3,
    armB: 2.4 - c * 0.28,
    rF: 0.68,
    rB: 0.72,
  };
}));
anim('fall', seq(4, (_i, p) => {
  const s = Math.sin(p * TAU);
  return {
    sy: 1.08,
    sx: 0.94,
    eye: 2,
    fl: [0.6, 0.6 + s * 0.4],
    fr: [-0.6, 0.6 - s * 0.4],
    armF: -0.75 + s * 0.35,
    armB: -2.35 + s * 0.35,
    rF: 0.85,
    rB: 0.85,
    kB: -1,
    ant: 0.5,
  };
}));
anim('float', seq(4, (_i, p) => {
  const t = Math.sin(p * TAU) * 0.08;
  return {
    rot: Math.sin(p * TAU) * 0.08,
    tool: 'leaf',
    toolA: t,
    hF: leafHand(4.5, t),
    hB: leafHand(-4.3, t),
    kF: -1,
    kB: 1,
    fl: [0.6, 0.4 + Math.sin(p * TAU) * 0.2],
    fr: [-0.6, 0.4 - Math.sin(p * TAU) * 0.2],
    eye: 1,
    ant: -0.2,
  };
}));
anim('climb', seq(6, (_i, p) => {
  const s = Math.sin(p * TAU);
  return {
    bx: 1.2,
    rot: -0.25,
    fl: [1.6, -1 + s * 1.2],
    fr: [1.2, -1 - s * 1.2],
    armF: -0.95 + s * 0.25,
    rF: 0.86 + s * 0.12,
    noB: true,
    ant: -0.3,
    eye: 3,
  };
}));
anim('hoist', seq(4, (i) => {
  const rot = -0.25 + i * 0.15;
  return {
    bx: 1.2 + i * 0.4,
    by: -i * 0.6,
    rot,
    fl: [1.2, -1 - i * 0.3],
    fr: [0.6, -0.5],
    armF: 1.45 + i * 0.1 - rot,
    armB: 1.75 + i * 0.1 - rot,
    rF: 0.82 + i * 0.02,
    rB: 0.85,
    eye: 3,
  };
}));
anim('block', seq(4, (_i, p) => {
  const q = (1 - Math.cos(p * TAU)) / 2; // breath 0..1
  return {
    sx: 1.04 + q * 0.015,
    sy: 0.97 + q * 0.02,
    palm: 0,
    front: true,
    armF: -0.16 - q * 0.08,
    armB: PI + 0.16 + q * 0.08,
    rF: 0.95 + q * 0.05,
    rB: 0.95 + q * 0.05,
    kF: 1,
    kB: -1,
    fl: [2.3, 0],
    fr: [-2.3, 0],
    eye: 3,
    ant: 0.3 + (q - 0.5) * 0.16,
  };
}));
// Frame 0 is the moment the brick lands (the sim lays it then); the next one comes out of thin air.
const BUILD: [number, number, number, number, boolean][] = [
  // rot, by, armF, rF, brick
  [0.18, 0.4, 1.15, 0.56, false],
  [0.14, 0.3, 0.95, 0.68, false],
  [0.08, 0.1, 1.35, 0.72, false],
  [0.04, 0, 0.65, 0.6, true],
  [0.04, 0, 0.5, 0.6, true],
  [0.06, 0, 0.5, 0.55, true],
  [0.12, 0.2, 0.8, 0.74, true],
  [0.16, 0.3, 1.0, 0.7, true],
];
anim('build', BUILD.map(([rot, by, armF, rF, brick], i) => ({
  rot,
  by,
  sy: 1 - by * 0.14,
  sx: 1 + by * 0.1,
  armF,
  rF,
  armB: 1.9 + by * 0.6,
  tool: brick ? 'brick' : 'none',
  toolA: -rot,
  fl: [0.9 + (i >= 3 && i <= 5 ? 0.3 : 0), 0],
  fr: [-1, 0],
  eye: 3,
})));
// Out of bricks: elbows down, open hands up and out, brows raised.
anim('shrug', seq(4, (i) => {
  const up = i % 2;
  const hy = -6.3 - up * 0.9;
  return {
    front: true,
    palm: 0.9,
    hF: [5.7, hy],
    hB: [-5.7, hy],
    kF: 1,
    kB: -1,
    sx: 1 + up * 0.03,
    sy: 1 - up * 0.03,
    by: -up * 0.2,
    rot: (i - 1.5) * 0.03,
    eye: 4,
    ant: 0.4,
  };
}));
anim('bash', seq(8, (_i, p) => {
  const a = Math.sin(p * TAU);
  const t = (a + 1) / 2; // 0 raised, 1 strike
  return {
    rot: 0.12 + a * 0.06,
    tool: 'pick',
    toolA: -1.5 + t * t * 2.25,
    hF: [4.9 - t * 0.2, -8.3 + t * 4.6],
    armB: 2.2 - a * 0.3,
    rB: 0.9,
    fl: [1.1, 0],
    fr: [-1.3, 0],
    eye: 3,
  };
}));
anim('mine', seq(8, (_i, p) => {
  const a = (Math.sin(p * TAU) + 1) / 2;
  return {
    rot: 0.22,
    by: 0.3,
    tool: 'pick',
    toolA: -1.9 + a * a * 2.55,
    hF: [4.95 - a * 0.25, -8.8 + a * 5.0],
    armB: 2.1,
    rB: 0.9,
    fl: [1.2, 0],
    fr: [-1.2, 0],
    eye: 3,
  };
}));
anim('dig', seq(8, (_i, p) => {
  const a = Math.sin(p * TAU);
  return {
    by: 0.4 + a * 0.5,
    sy: 0.96 + a * 0.04,
    tool: 'shovel',
    toolA: 1.4 + a * 0.08,
    armF: 0.05 + a * 0.12,
    rF: 0.5,
    armB: 0.75,
    rB: 0.95,
    fl: [1.3, 0],
    fr: [-1.3, 0],
    eye: 3,
  };
}));
anim('jump', seq(4, (i) => [
  { by: 0.8, sy: 0.85, sx: 1.12, armF: 2.1, armB: 2.4, rF: 0.9, rB: 0.9, eye: 3 } as Pose,
  { sy: 1.12, sx: 0.9, armF: -1.25, armB: -1.85, rF: 0.95, rB: 0.95, kB: -1, fl: [-0.4, 0.8], fr: [-1.2, 0.6], eye: 0, ant: 0.6 } as Pose,
  { sy: 1, rot: 0.35, armF: -0.95, armB: -1.0, rF: 0.75, rB: 0.9, fl: [0.8, -0.6], fr: [-0.6, -0.4], eye: 1, ant: 0.5 } as Pose,
  { sy: 1.05, rot: 0.15, armF: 0.25, armB: 0.0, rF: 0.75, rB: 0.9, fl: [1.0, 0.4], fr: [-0.2, 0.5], eye: 0, ant: 0.2 } as Pose,
][i]));
anim('splat', seq(8, (_i, p) => ({
  by: Math.min(2.6, p * 3.5),
  sy: 1 - p * 0.75,
  sx: 1 + p * 0.6,
  armF: 0.3 - p * 0.45,
  armB: PI - 0.3 + p * 0.45,
  rF: 0.85 - p * 0.25,
  rB: 0.85 - p * 0.25,
  kB: -1,
  arm: 1 - p * 0.6,
  eye: 1,
  alpha: 1 - p * p,
  glow: 1 + p * 2,
  ant: -1.2 * p,
})));
anim('burn', seq(8, (_i, p) => {
  const s = Math.sin(p * TAU * 2);
  return {
    sy: 1 - p * 0.3,
    heat: Math.min(1, p * 1.6),
    alpha: 1 - p * 0.95,
    eye: 2,
    armF: -1.15 + s * 0.3,
    armB: -2.0 - s * 0.3,
    rF: 0.85,
    rB: 0.85,
    kB: -1,
    by: -p * 2,
  };
}));
anim('exit', seq(8, (_i, p) => ({
  sx: 1 - p * 0.9,
  sy: 1 - p * 0.9,
  by: -p * 4,
  rot: p * 3,
  glow: 1 + p * 2.5,
  eye: 1,
  armF: -0.9,
  armB: -2.25,
  rF: 0.9,
  rB: 0.9,
  kB: -1,
  alpha: 1 - p * 0.6,
})));

// Antenna bulb centre per atlas frame, relative to the foot point of a right-facing sprite.
export const TIPS: [number, number][] = frames.map((p) => {
  const a = -0.35 + (p.ant ?? 0);
  const x = (-0.3 - 0.2 * Math.cos(a) + 3.1 * Math.sin(a)) * (p.sx ?? 1);
  const y = (-10.2 - 0.2 * Math.sin(a) - 3.1 * Math.cos(a)) * (p.sy ?? 1);
  const r = p.rot ?? 0;
  return [(p.bx ?? 0) + x * Math.cos(r) - y * Math.sin(r), (p.by ?? 0) + x * Math.sin(r) + y * Math.cos(r)];
});

// ---------------- drawing ----------------

const INK = '#3a1708';

function hex(h: string): number[] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, t: number): string {
  const x = hex(a);
  const y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
}

// Strokes a path twice: dark outline, then the fill colour.
function inked(c: CanvasRenderingContext2D, w: number, col: string, path: () => void): void {
  c.beginPath();
  path();
  c.strokeStyle = INK;
  c.lineWidth = w + LINE * 2;
  c.stroke();
  c.strokeStyle = col;
  c.lineWidth = w;
  c.stroke();
}

function drawTool(c: CanvasRenderingContext2D, tool: Tool): void {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (tool === 'pick') {
    inked(c, 0.65, '#9a6030', () => {
      c.moveTo(-0.4, 0);
      c.lineTo(2.9, 0);
    });
    inked(c, 0.85, '#dcefff', () => {
      c.moveTo(2.5, -1.6);
      c.quadraticCurveTo(3.8, 0, 2.5, 1.6);
    });
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(2.5, -1.6, 0.4, 0, TAU);
    c.fill();
  } else if (tool === 'shovel') {
    inked(c, 0.65, '#9a6030', () => {
      c.moveTo(-0.2, 0);
      c.lineTo(3.4, 0);
      c.moveTo(-0.2, -0.7);
      c.lineTo(-0.2, 0.7);
    });
    c.beginPath();
    c.moveTo(3.2, -1.15);
    c.lineTo(4.0, -1.15);
    c.quadraticCurveTo(5.5, 0, 4.0, 1.15);
    c.lineTo(3.2, 1.15);
    c.closePath();
    c.strokeStyle = INK;
    c.lineWidth = LINE * 2;
    c.stroke();
    c.fillStyle = '#cfe6ff';
    c.fill();
  } else if (tool === 'brick') {
    c.fillStyle = INK;
    c.fillRect(-1.75 - LINE, -1.85 - LINE, 3.5 + LINE * 2, 1.6 + LINE * 2);
    c.fillStyle = '#ffd27a';
    c.shadowColor = '#ffcc66';
    c.shadowBlur = 6;
    c.fillRect(-1.75, -1.85, 3.5, 1.6);
    c.shadowBlur = 0;
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.fillRect(-1.55, -1.75, 3.1, 0.4);
  }
}

function drawLeaf(c: CanvasRenderingContext2D, a: number): void {
  c.save();
  c.translate(0, LEAF_Y);
  c.rotate(a);
  const g = c.createLinearGradient(0, -3, 0, 2);
  g.addColorStop(0, '#b6ffde');
  g.addColorStop(0.5, '#4fd9a6');
  g.addColorStop(1, '#1f8a72');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-7, 1.2);
  c.quadraticCurveTo(-6, -4.5, 0, -4.8);
  c.quadraticCurveTo(6, -4.5, 7, 1.2);
  c.quadraticCurveTo(3.5, -0.4, 0, 0.6);
  c.quadraticCurveTo(-3.5, -0.4, -7, 1.2);
  c.fill();
  c.strokeStyle = 'rgba(230,255,245,0.8)';
  c.lineWidth = 0.25;
  for (const x of [-4, -1.5, 1.5, 4]) {
    c.beginPath();
    c.moveTo(0, -4.4);
    c.quadraticCurveTo(x * 0.6, -2.5, x, 0.2);
    c.stroke();
  }
  c.restore();
}

interface ArmLook {
  arm: string;
  hand: string;
  pad: string;
}

// One arm from shoulder s: upper arm and forearm with a soft elbow, then the hand.
function drawArm(
  c: CanvasRenderingContext2D, s: Pt, ang: number, reach: number, k: number, target: Pt | undefined,
  scale: number, look: ArmLook, palm: number | undefined, tool: Tool, toolA: number,
): void {
  const L = ARM_L * scale;
  let d = Math.max(0.35, Math.min(1, reach)) * L;
  if (target) {
    const dx = target[0] - s[0];
    const dy = target[1] - s[1];
    ang = Math.atan2(dy, dx);
    d = Math.min(L, Math.hypot(dx, dy));
  }
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  const h = Math.sqrt(Math.max(0, (L * L) / 4 - (d * d) / 4)) * k;
  const hx = s[0] + ux * d;
  const hy = s[1] + uy * d;
  const ex = s[0] + (ux * d) / 2 - uy * h;
  const ey = s[1] + (uy * d) / 2 + ux * h;

  if (tool === 'pick' || tool === 'shovel' || tool === 'brick') {
    c.save();
    c.translate(hx, hy);
    c.rotate(toolA);
    c.scale(scale, scale);
    drawTool(c, tool);
    c.restore();
  }
  c.lineCap = 'round';
  c.lineJoin = 'round';
  inked(c, ARM_W * scale * (palm !== undefined ? 1.12 : 1), look.arm, () => {
    c.moveTo(s[0], s[1]);
    c.lineTo(ex, ey);
    c.lineTo(hx, hy);
  });

  c.save();
  c.translate(hx, hy);
  c.scale(scale, scale);
  if (palm !== undefined) {
    // An open hand held up: palm, three finger nubs and a thumb towards the body.
    const out = ux >= 0 ? 1 : -1;
    c.rotate(out * palm);
    c.translate(out * 0.25, -0.6);
    const blobs: [number, number, number, number][] = [
      [0, 0, 1.12, 1.35],
      [-0.65, -1.2, 0.4, 0.52],
      [0, -1.36, 0.4, 0.52],
      [0.65, -1.2, 0.4, 0.52],
      [-out * 1.05, 0.15, 0.44, 0.64],
    ];
    const shape = () => {
      c.beginPath();
      for (const [x, y, rx, ry] of blobs) {
        c.moveTo(x + rx, y);
        c.ellipse(x, y, rx, ry, 0, 0, TAU);
      }
    };
    shape();
    c.strokeStyle = INK;
    c.lineWidth = LINE * 2;
    c.stroke();
    c.fillStyle = look.hand;
    c.fill();
    c.fillStyle = look.pad;
    c.beginPath();
    c.ellipse(out * 0.1, 0.25, 0.55, 0.62, 0, 0, TAU);
    c.fill();
  } else {
    c.beginPath();
    c.arc(0, 0, HAND_R, 0, TAU);
    c.strokeStyle = INK;
    c.lineWidth = LINE * 2;
    c.stroke();
    c.fillStyle = look.hand;
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath();
    c.arc(-0.3, -0.35, 0.36, 0, TAU);
    c.fill();
  }
  c.restore();
}

function drawGlimt(c: CanvasRenderingContext2D, p: Pose): void {
  const bx = p.bx ?? 0;
  const by = p.by ?? 0;
  const sx = p.sx ?? 1;
  const sy = p.sy ?? 1;
  const heat = p.heat ?? 0;
  const glow = p.glow ?? 1;
  const lit = Math.min(1, glow - 1);
  c.globalAlpha = p.alpha ?? 1;
  // Ground contact shadow
  c.save();
  c.fillStyle = 'rgba(0,0,0,0.28)';
  c.beginPath();
  c.ellipse(ANCHOR_X + bx * 0.5, ANCHOR_Y + 0.4, 3.6 * sx, 0.7, 0, 0, TAU);
  c.fill();
  c.restore();

  c.save();
  c.translate(ANCHOR_X + bx, ANCHOR_Y + by);
  // feet
  const foot = heat > 0.3 ? '#3a1a12' : '#c46a2a';
  c.fillStyle = foot;
  const fl = p.fl ?? [1, 0];
  const fr = p.fr ?? [-1, 0];
  for (const f of [fr, fl]) {
    c.beginPath();
    c.ellipse(f[0], -0.5 + f[1], 1.35, 0.75, 0, 0, TAU);
    c.fill();
  }
  c.rotate(p.rot ?? 0);

  // Arms are drawn unscaled from scaled shoulders, so squash and stretch does not thin them.
  const as = Math.sqrt(sx * sy) * (p.arm ?? 1);
  const tint = (col: string) => (heat > 0 ? mix(col, '#4a1a10', Math.min(1, heat * 1.3)) : lit > 0 ? mix(col, '#fff0c8', lit * 0.7) : col);
  const lookF: ArmLook = { arm: tint('#c85a1c'), hand: tint('#fff0d2'), pad: tint('#ffd39a') };
  const lookB: ArmLook = { arm: tint('#8e3a12'), hand: tint('#e2b98c'), pad: tint('#c99868') };
  // Facing the viewer, both arms come out of the sides, behind the body.
  const shF: Pt = p.front ? [SH_SIDE * sx, -5.5 * sy] : [SH_F[0] * sx, SH_F[1] * sy];
  const shB: Pt = p.front ? [-SH_SIDE * sx, -5.5 * sy] : [SH_B[0] * sx, SH_B[1] * sy];
  const backArm = (look: ArmLook) =>
    drawArm(c, shB, p.armB ?? 1.9, p.rB ?? 0.92, p.kB ?? 1, p.hB, as, look, p.palm, 'none', 0);
  const frontArm = () =>
    drawArm(c, shF, p.armF ?? 1.2, p.rF ?? 0.92, p.kF ?? 1, p.hF, as, lookF, p.palm, p.tool ?? 'none', p.toolA ?? 0);

  if (p.tool === 'leaf') drawLeaf(c, p.toolA ?? 0);
  if (p.front) {
    backArm(lookF);
    frontArm();
  } else if (!p.noB) backArm(lookB);

  c.save();
  c.scale(sx, sy);
  // body: an egg of light
  const g = c.createRadialGradient(1.0, -7.4, 0.3, 0.2, -5.6, 6.2);
  if (heat > 0) {
    g.addColorStop(0, `rgb(${255},${Math.round(240 - heat * 180)},${Math.round(200 - heat * 190)})`);
    g.addColorStop(0.6, `rgb(${Math.round(255 - heat * 60)},${Math.round(150 - heat * 110)},${Math.round(60 - heat * 50)})`);
    g.addColorStop(1, `rgb(${Math.round(160 - heat * 100)},${Math.round(60 - heat * 50)},20)`);
  } else {
    g.addColorStop(0, '#fff6d8');
    g.addColorStop(0.35, lit > 0 ? '#ffeab0' : '#ffd479');
    g.addColorStop(0.75, lit > 0 ? '#ffd27a' : '#ffa53e');
    g.addColorStop(1, lit > 0 ? '#ffb455' : '#de6a22');
  }
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, -0.4);
  c.bezierCurveTo(4.6, -0.4, 4.8, -6.4, 3.6, -8.6);
  c.bezierCurveTo(2.4, -10.9, -2.6, -10.9, -3.6, -8.4);
  c.bezierCurveTo(-4.7, -6.0, -4.4, -0.4, 0, -0.4);
  c.fill();
  c.strokeStyle = heat > 0.3 ? 'rgba(60,10,0,0.6)' : 'rgba(150,60,10,0.55)';
  c.lineWidth = 0.35;
  c.stroke();
  // inner highlight
  c.fillStyle = 'rgba(255,255,255,0.55)';
  c.beginPath();
  c.ellipse(-1.4, -7.8, 1.0, 1.5, -0.5, 0, TAU);
  c.fill();

  // antenna with a light bulb
  c.save();
  c.translate(-0.3, -10.2);
  c.rotate(-0.35 + (p.ant ?? 0));
  c.strokeStyle = heat > 0.3 ? '#5a2418' : '#e8a040';
  c.lineWidth = 0.45;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(-0.6, -1.6, -0.2, -2.9);
  c.stroke();
  c.fillStyle = heat > 0.3 ? '#a04020' : '#fffbe0';
  c.shadowColor = '#fff2b0';
  c.shadowBlur = heat > 0.3 ? 0 : 5;
  c.beginPath();
  c.arc(-0.2, -3.1, 0.85, 0, TAU);
  c.fill();
  c.restore();

  // face
  const eye = p.eye ?? 0;
  const ex = p.front ? [-1.0, 1.0] : [0.9, 2.6];
  for (let i = 0; i < 2; i++) {
    const x = ex[i];
    const y = -6.2 + (p.front ? 0 : i * 0.1);
    if (eye === 1) {
      c.strokeStyle = '#3a1d10';
      c.lineWidth = 0.42;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(x, y + 0.2, 0.62, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
    } else {
      const r = eye === 2 ? 1.0 : 0.78;
      c.fillStyle = '#24132a';
      c.beginPath();
      c.ellipse(x, y, r * 0.82, r * (eye === 3 ? 0.9 : 1.15), 0, 0, TAU);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(x + 0.25, y - 0.38, 0.27, 0, TAU);
      c.fill();
      if (eye === 3 || eye === 4) {
        c.strokeStyle = '#7a3a14';
        c.lineWidth = 0.4;
        c.lineCap = 'round';
        c.beginPath();
        if (eye === 4) c.arc(x, y - 0.35, 1.25, PI * 1.25, PI * 1.75);
        else if (p.front) {
          // mirrored so both brows slope down to the middle
          const m = i ? -1 : 1;
          c.moveTo(x - 0.8 * m, y - 1.55);
          c.lineTo(x + 0.7 * m, y - 1.15);
        } else {
          c.moveTo(x - 0.8, y - 1.5 + i * 0.25);
          c.lineTo(x + 0.7, y - 1.2 - i * 0.25);
        }
        c.stroke();
      }
    }
  }
  c.fillStyle = 'rgba(255,110,120,0.45)';
  for (const x of p.front ? [-2.4, 2.4] : [2.75]) {
    c.beginPath();
    c.ellipse(x, -4.6, 0.8, 0.45, 0, 0, TAU);
    c.fill();
  }
  if (eye === 2) {
    c.fillStyle = '#3a1d10';
    c.beginPath();
    c.ellipse(2.2, -3.6, 0.45, 0.55, 0, 0, TAU);
    c.fill();
  } else if ((eye === 3 || eye === 4) && p.front) {
    c.strokeStyle = '#3a1d10';
    c.lineWidth = 0.42;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-0.7, -3.9);
    if (eye === 3) c.quadraticCurveTo(0, -4.15, 0.7, -3.9); // set jaw
    else {
      // wavy "dunno" mouth
      c.quadraticCurveTo(-0.35, -4.25, 0, -3.9);
      c.quadraticCurveTo(0.35, -3.55, 0.7, -3.9);
    }
    c.stroke();
  }
  c.restore();

  if (!p.front) frontArm();
  c.restore();
  c.globalAlpha = 1;
}

export interface Atlas {
  canvas: HTMLCanvasElement;
  cols: number;
  rows: number;
}

export function buildAtlas(): Atlas {
  const rows = Math.ceil(frames.length / COLS);
  const cv = document.createElement('canvas');
  cv.width = COLS * CELL * PX;
  cv.height = rows * CELL * PX;
  const c = cv.getContext('2d')!;
  frames.forEach((p, i) => {
    c.save();
    c.translate((i % COLS) * CELL * PX, Math.floor(i / COLS) * CELL * PX);
    c.scale(PX, PX);
    c.beginPath();
    c.rect(0, 0, CELL, CELL);
    c.clip();
    drawGlimt(c, p);
    c.restore();
  });
  return { canvas: cv, cols: COLS, rows };
}

/** Draws one standing glimt into a 2D context (menus, icons). */
export function drawPortrait(c: CanvasRenderingContext2D, size: number, frame = 0): void {
  c.save();
  c.scale(size / CELL, size / CELL);
  drawGlimt(c, frames[frame] ?? frames[0]);
  c.restore();
}
