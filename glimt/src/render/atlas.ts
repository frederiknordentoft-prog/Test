// The glimt character, drawn procedurally with Canvas2D into a sprite atlas at startup.
// One cell is 20x20 level units; the foot point sits at (10, 17).

export const CELL = 20;
export const ANCHOR_X = 10;
export const ANCHOR_Y = 17;
export const PX = 4; // atlas pixels per level unit
export const COLS = 16;

type Tool = 'none' | 'pick' | 'shovel' | 'brick' | 'leaf';
interface Pose {
  bx?: number;
  by?: number;
  sx?: number;
  sy?: number;
  rot?: number;
  fl?: [number, number];
  fr?: [number, number];
  eye?: 0 | 1 | 2 | 3; // open, happy-closed, surprised, determined
  ant?: number;
  armF?: number; // front arm angle (radians, 0 = pointing forward)
  armB?: number;
  tool?: Tool;
  toolA?: number;
  alpha?: number;
  heat?: number; // 0..1 burn tint
  glow?: number;
  spread?: number; // blocker arms out
}

export const ANIMS: Record<string, { start: number; count: number }> = {};
const frames: Pose[] = [];
function anim(name: string, poses: Pose[]): void {
  ANIMS[name] = { start: frames.length, count: poses.length };
  frames.push(...poses);
}

const TAU = Math.PI * 2;
const seq = (n: number, f: (i: number, p: number) => Pose): Pose[] => Array.from({ length: n }, (_, i) => f(i, i / n));

anim('walk', seq(8, (_i, p) => {
  const a = p * TAU;
  const lift = Math.max(0, Math.sin(a));
  const lift2 = Math.max(0, -Math.sin(a));
  return {
    by: -Math.abs(Math.sin(a)) * 0.6,
    sy: 1 + Math.abs(Math.cos(a)) * 0.03,
    sx: 1 - Math.abs(Math.cos(a)) * 0.03,
    rot: 0.07,
    fl: [Math.cos(a) * 1.7, -lift * 1.1],
    fr: [-Math.cos(a) * 1.7, -lift2 * 1.1],
    ant: Math.sin(a) * 0.18,
    armF: -0.6 + Math.sin(a) * 0.5,
    armB: -0.6 - Math.sin(a) * 0.5,
  };
}));
anim('fall', seq(4, (_i, p) => ({
  sy: 1.08,
  sx: 0.94,
  eye: 2,
  fl: [0.6, 0.6 + Math.sin(p * TAU) * 0.4],
  fr: [-0.6, 0.6 - Math.sin(p * TAU) * 0.4],
  armF: -2.3 + Math.sin(p * TAU) * 0.5,
  armB: -2.0 - Math.sin(p * TAU) * 0.5,
  ant: 0.5,
})));
anim('float', seq(4, (_i, p) => ({
  rot: Math.sin(p * TAU) * 0.08,
  tool: 'leaf',
  toolA: Math.sin(p * TAU) * 0.08,
  armF: -2.0,
  armB: -2.2,
  fl: [0.6, 0.4],
  fr: [-0.6, 0.4],
  eye: 1,
  ant: -0.2,
})));
anim('climb', seq(6, (_i, p) => {
  const a = p * TAU;
  return {
    bx: 1.2,
    rot: -0.25,
    fl: [1.6, -1 + Math.sin(a) * 1.2],
    fr: [1.2, -1 - Math.sin(a) * 1.2],
    armF: -1.2 + Math.sin(a) * 0.5,
    armB: -1.5 - Math.sin(a) * 0.5,
    ant: -0.3,
    eye: 3,
  };
}));
anim('hoist', seq(4, (i) => ({
  bx: 1.2 + i * 0.6,
  by: -i * 1.0,
  rot: -0.25 + i * 0.2,
  fl: [1.2, -1 - i * 0.3],
  fr: [0.6, -0.5],
  armF: -0.8 + i * 0.3,
  armB: -1.4,
  eye: 3,
})));
anim('block', seq(4, (_i, p) => ({
  sx: 1.06 + Math.sin(p * TAU) * 0.02,
  sy: 0.97,
  spread: 1,
  fl: [-1.9, 0],
  fr: [1.9, 0],
  eye: 3,
  ant: Math.sin(p * TAU) * 0.1,
})));
anim('build', seq(8, (i) => {
  const place = i < 4;
  return {
    by: place ? 0.6 : 0,
    sy: place ? 0.92 : 1,
    sx: place ? 1.05 : 1,
    rot: place ? 0.18 : 0.05,
    tool: place && i < 3 ? 'brick' : 'none',
    armF: place ? -0.2 + i * 0.15 : -0.6,
    armB: -0.4,
    fl: [place ? 0.8 : 0.5 + (i - 4) * 0.4, 0],
    fr: [-1, 0],
    eye: place ? 3 : 0,
  };
}));
anim('shrug', seq(4, (i) => ({
  armF: -2.2 + (i % 2) * 0.8,
  armB: -2.2 + (i % 2) * 0.8,
  by: -(i % 2) * 0.4,
  eye: 2,
  ant: 0.4,
})));
anim('bash', seq(8, (_i, p) => {
  const a = Math.sin(p * TAU);
  return {
    rot: 0.12 + a * 0.06,
    tool: 'pick',
    toolA: -0.4 + a * 1.25,
    armF: -0.3 + a * 0.6,
    fl: [1.1, 0],
    fr: [-1.3, 0],
    eye: 3,
  };
}));
anim('mine', seq(8, (_i, p) => {
  const a = Math.sin(p * TAU);
  return {
    rot: 0.22,
    by: 0.3,
    tool: 'pick',
    toolA: -1.6 + (a + 1) * 0.9,
    armF: -1.4 + (a + 1) * 0.5,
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
    toolA: 1.35 + a * 0.15,
    armF: 0.9 + a * 0.3,
    armB: 0.7,
    fl: [1.3, 0],
    fr: [-1.3, 0],
    eye: 3,
  };
}));
anim('jump', seq(4, (i) => [
  { by: 0.8, sy: 0.85, sx: 1.12, armF: 0.4, armB: 0.6, eye: 3 } as Pose,
  { sy: 1.15, sx: 0.9, armF: -2.4, armB: -2.6, fl: [-0.4, 0.8], fr: [-1.2, 0.6], eye: 0, ant: 0.6 } as Pose,
  { sy: 1, rot: 0.35, armF: -1.4, armB: -1.8, fl: [0.8, -0.6], fr: [-0.6, -0.4], eye: 1, ant: 0.5 } as Pose,
  { sy: 1.05, rot: 0.15, armF: -0.6, armB: -1.0, fl: [1.0, 0.4], fr: [-0.2, 0.5], eye: 0, ant: 0.2 } as Pose,
][i]));
anim('splat', seq(8, (_i, p) => ({
  by: p * 3.5,
  sy: 1 - p * 0.75,
  sx: 1 + p * 0.6,
  eye: 1,
  alpha: 1 - p * p,
  glow: 1 + p * 2,
  ant: -1.2 * p,
})));
anim('burn', seq(8, (_i, p) => ({
  sy: 1 - p * 0.3,
  heat: Math.min(1, p * 1.6),
  alpha: 1 - p * 0.95,
  eye: 2,
  armF: -2.4,
  armB: -2.6,
  by: -p * 2,
})));
anim('exit', seq(8, (_i, p) => ({
  sx: 1 - p * 0.9,
  sy: 1 - p * 0.9,
  by: -p * 4,
  rot: p * 3,
  glow: 1 + p * 2.5,
  eye: 1,
  alpha: 1 - p * 0.6,
})));

// ---------------- drawing ----------------

function drawTool(c: CanvasRenderingContext2D, tool: Tool, a: number): void {
  c.save();
  c.rotate(a);
  c.lineCap = 'round';
  if (tool === 'pick') {
    c.strokeStyle = '#7a4a22';
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(4.2, 0);
    c.stroke();
    c.strokeStyle = '#cfe7ff';
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(4.0, -2.2);
    c.quadraticCurveTo(5.3, 0, 4.0, 2.2);
    c.stroke();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(4.0, -2.2, 0.35, 0, TAU);
    c.fill();
  } else if (tool === 'shovel') {
    c.strokeStyle = '#7a4a22';
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(-1, 0);
    c.lineTo(4.6, 0);
    c.stroke();
    c.fillStyle = '#bfe0ff';
    c.beginPath();
    c.moveTo(4.3, -1.3);
    c.quadraticCurveTo(6.6, 0, 4.3, 1.3);
    c.closePath();
    c.fill();
  } else if (tool === 'brick') {
    c.fillStyle = '#ffd27a';
    c.shadowColor = '#ffcc66';
    c.shadowBlur = 6;
    c.fillRect(1.4, -1.2, 3.4, 1.6);
    c.shadowBlur = 0;
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.fillRect(1.6, -1.1, 3.0, 0.4);
  }
  c.restore();
}

function drawLeaf(c: CanvasRenderingContext2D, a: number): void {
  c.save();
  c.translate(0, -7.2);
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
  c.strokeStyle = 'rgba(255,240,200,0.7)';
  c.lineWidth = 0.3;
  c.beginPath();
  c.moveTo(-0.3, 0.6);
  c.lineTo(0.2, 5.5);
  c.stroke();
  c.restore();
}

function drawGlimt(c: CanvasRenderingContext2D, p: Pose): void {
  const bx = p.bx ?? 0;
  const by = p.by ?? 0;
  const sx = p.sx ?? 1;
  const sy = p.sy ?? 1;
  const heat = p.heat ?? 0;
  const glow = p.glow ?? 1;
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
  c.scale(sx, sy);
  // back arm
  const arm = (ang: number, front: boolean) => {
    c.save();
    c.translate(front ? 1.6 : -1.2, -5.2);
    c.rotate(ang);
    c.strokeStyle = heat > 0.3 ? '#5a2418' : front ? '#ffb24d' : '#e88a35';
    c.lineWidth = 1.15;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(2.6, 0);
    c.stroke();
    c.restore();
  };
  if (p.spread) {
    arm(Math.PI + 0.25, false);
  } else arm(p.armB ?? -0.6, false);
  if (p.tool === 'leaf') drawLeaf(c, p.toolA ?? 0);

  // body: an egg of light
  const g = c.createRadialGradient(1.0, -7.4, 0.3, 0.2, -5.6, 6.2);
  if (heat > 0) {
    g.addColorStop(0, `rgb(${255},${Math.round(240 - heat * 180)},${Math.round(200 - heat * 190)})`);
    g.addColorStop(0.6, `rgb(${Math.round(255 - heat * 60)},${Math.round(150 - heat * 110)},${Math.round(60 - heat * 50)})`);
    g.addColorStop(1, `rgb(${Math.round(160 - heat * 100)},${Math.round(60 - heat * 50)},20)`);
  } else {
    const k = Math.min(1, glow - 1);
    g.addColorStop(0, '#fff6d8');
    g.addColorStop(0.35, k > 0 ? '#ffeab0' : '#ffd479');
    g.addColorStop(0.75, k > 0 ? '#ffd27a' : '#ffa53e');
    g.addColorStop(1, k > 0 ? '#ffb455' : '#de6a22');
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
  const ex = [0.9, 2.6];
  for (let i = 0; i < 2; i++) {
    const x = ex[i];
    const y = -6.2 + i * 0.1;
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
      if (eye === 3) {
        c.strokeStyle = '#7a3a14';
        c.lineWidth = 0.4;
        c.beginPath();
        c.moveTo(x - 0.8, y - 1.5 + i * 0.25);
        c.lineTo(x + 0.7, y - 1.2 - i * 0.25);
        c.stroke();
      }
    }
  }
  c.fillStyle = 'rgba(255,110,120,0.45)';
  c.beginPath();
  c.ellipse(3.0, -4.6, 0.8, 0.45, 0, 0, TAU);
  c.fill();
  if (eye === 2) {
    c.fillStyle = '#3a1d10';
    c.beginPath();
    c.ellipse(2.2, -3.6, 0.45, 0.55, 0, 0, TAU);
    c.fill();
  }

  // front arm and tool
  if (p.spread) {
    arm(-0.25, true);
  } else {
    c.save();
    c.translate(1.6, -5.2);
    if (p.tool && p.tool !== 'leaf' && p.tool !== 'none') {
      c.save();
      c.rotate(p.armF ?? 0);
      c.translate(2.2, 0);
      drawTool(c, p.tool, (p.toolA ?? 0) - (p.armF ?? 0));
      c.restore();
    }
    c.restore();
    arm(p.armF ?? -0.6, true);
  }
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
