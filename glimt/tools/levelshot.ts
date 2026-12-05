// Dev tool: runs each level's stored solution and a no-input run, prints the outcome,
// and writes a PNG per level with terrain, digs, bricks and walker trails.
// Build+run: npx rolldown tools/levelshot.ts --platform node -f esm -o /tmp/ls.mjs && node /tmp/ls.mjs [id]
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { LEVELS } from '../src/levels/levels';
import { Sim } from '../src/sim/sim';
import { buildMask } from '../src/sim/level';
import { runPlan } from '../src/sim/plan';

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function png(w: number, h: number, rgb: Uint8Array): Buffer {
  const raw = new Uint8Array((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
  const chunk = (type: string, data: Uint8Array) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), Buffer.from(data)]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', new Uint8Array())]);
}

const STATE_COL: [number, number, number][] = [
  [255, 240, 160], [120, 200, 255], [160, 255, 255], [120, 255, 120], [120, 255, 120], [255, 80, 80], [255, 170, 60],
  [255, 170, 60], [255, 120, 255], [200, 120, 255], [255, 255, 255], [80, 255, 200], [255, 0, 0], [255, 0, 0], [255, 255, 0],
];

const only = process.argv[2];
mkdirSync('qa/shots', { recursive: true });
for (const def of LEVELS) {
  if (only && def.id !== only) continue;
  const base = buildMask(def);
  const trails: number[] = [];
  // Re-run the recorded inputs of a plan run, sampling trails along the way.
  const planned = runPlan(def, def.solution ?? [], 30000, base);
  const sim = new Sim(def, base);
  sim.inputs = planned.inputs.slice();
  let ticks = 0;
  while (!sim.done && ticks < 30000) {
    sim.step();
    ticks++;
    if (ticks % 2 === 0) for (const w of sim.walkers) if (w.st < 15) trails.push(w.x, w.y, w.st);
  }
  if (sim.hash() !== planned.hash()) console.log('  !! replay of recorded inputs diverged from the plan run');
  const free = new Sim(def, base);
  let ft = 0;
  while (!free.done && ft < 30000) {
    free.step();
    ft++;
  }
  const used = def.skills.map((n, i) => n - sim.skills[i]).join(',');
  console.log(
    `${def.id.padEnd(4)} ${def.name.padEnd(18)} solution: saved ${sim.saved}/${def.total} lost ${sim.lost} stars ${sim.stars()} ticks ${ticks} used [${used}]  | no input: saved ${free.saved} lost ${free.lost} ${free.done ? 'done' : 'stalled'}`,
  );
  const S = 2;
  const W = def.w * S;
  const H = def.h * S;
  const img = new Uint8Array(W * H * 3);
  const put = (x: number, y: number, c: [number, number, number]) => {
    for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) {
      const px = x * S + dx;
      const py = y * S + dy;
      if (px < 0 || py < 0 || px >= W || py >= H) continue;
      img.set(c, (py * W + px) * 3);
    }
  };
  const fm = sim.terrain.mask;
  for (let y = 0; y < def.h; y++) for (let x = 0; x < def.w; x++) {
    const i = y * def.w + x;
    const a = base[i];
    const b = fm[i];
    let c: [number, number, number] = [14, 16, 26];
    if (b === 1) c = [120, 95, 70];
    if (b === 2) c = [90, 110, 140];
    if (b === 3) c = [230, 150, 60];
    if (a !== 0 && b === 0) c = [70, 30, 60];
    put(x, y, c);
  }
  for (const z of def.hazards ?? []) for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) put(x, y, z.kind === 'lava' ? [200, 50, 20] : [30, 80, 200]);
  for (let i = 0; i < trails.length; i += 3) put(trails[i], trails[i + 1], STATE_COL[trails[i + 2]] ?? [255, 255, 255]);
  for (const s of def.start) for (let d = -4; d <= 4; d++) { put(s.x + d, s.y, [0, 255, 0]); put(s.x, s.y + d, [0, 255, 0]); }
  for (const e of def.exits) for (let d = -5; d <= 5; d++) { put(e.x + d, e.y, [255, 255, 0]); put(e.x, e.y - 9 + Math.abs(d), [255, 255, 0]); }
  for (let x = 0; x < def.w; x += 50) for (let y = 0; y < def.h; y += 2) put(x, y, [40, 40, 60]);
  for (let y = 0; y < def.h; y += 50) for (let x = 0; x < def.w; x += 2) put(x, y, [40, 40, 60]);
  writeFileSync(`qa/shots/level-${def.id}.png`, png(W, H, img));
}
