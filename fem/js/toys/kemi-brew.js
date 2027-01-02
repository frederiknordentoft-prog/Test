// The brew in the flask: what the five stuffs do to each other. No DOM and no drawing here.
// Glass units: origin in the middle of the belly, whose radius is 1, y points down, z towards the eye.
// The liquid is an excitable medium (Barkley's waves): a touch is a heart, its rings travel, and the colour rides on them.
// There are no written reactions. Each stuff does one thing to everything (see rules()), and the ten pairs follow.

export const FIZZ = 0, SOAP = 1, COLD = 2, GLOW = 3, OIL = 4;
export const N = 112, LIP = -1.2, TABLE = 1.27, RL = 0.955, TILT = 0.153;
export const PH = { brew: 0, hush: 1, freeze: 2, still: 3, shrink: 4, drop: 5, hop: 6 };
const N2 = N * N, M = 32, M2 = M * M, DT = 1 / 60;
const A = 0.7, B = 0.03, EPS = 0.02, DIF = 3.6, WT = 0.028;
export const FOAM = 620, FOG = 110, LOOSE = 420, BLOBS = 72, LS = 9, GRAINS = 170, SPIRES = 16;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rnd = Math.random, both = () => rnd() * 2 - 1;

/** Distance to the outside of the flask: a ball with a neck, smoothly joined. Takes the distance from the axis. */
export function glass(ax, y) {
  const d1 = Math.hypot(ax, y) - 1, n = Math.max(ax - 0.5, Math.max(y + 0.8, LIP - y)), h = clamp(0.5 + (n - d1) * 5, 0, 1);
  return n + (d1 - n) * h - 0.1 * h * (1 - h);
}
/** Height of the surface when the ball is filled to the share f. */
export function surface(f) { let a = -1, b = 1; for (let i = 0; i < 18; i++) { const s = (a + b) / 2; if ((2 + 3 * s - s * s * s) / 4 < f) a = s; else b = s; } return -a * RL; }

export function makeBrew(emit, calm) {
  /* ---- the liquid ---- */
  let u = new Float32Array(N2), v = new Float32Array(N2), u2 = new Float32Array(N2), v2 = new Float32Array(N2), lit = new Float32Array(N2), lit2 = new Float32Array(N2);
  const inside = new Uint8Array(N2), from = new Uint16Array(N2), stop = new Float32Array(N2);
  let era = new Uint8Array(N2), era2 = new Uint8Array(N2), now = 0;
  const eraG = new Uint8Array(256), eraC = new Uint8Array(256);                                           // what an era's ground and crest are; crest 5 = a lighter ground
  const fx = new Float32Array(M2), fy = new Float32Array(M2), gx = new Float32Array(M2), gy = new Float32Array(M2), pr = new Float32Array(M2), dv = new Float32Array(M2), wet = new Uint8Array(M2);
  let rows = -1, fast = 0;
  const S = {
    lev: 0.3, ys: 0, e: 0.1, t: 0, ph: 0, pt: 0, quick: false, hush: 0, T: 0, ball: 0, side: 1,
    amt: new Float32Array(5), all: new Float32Array(5), p: new Float32Array(5), pouring: new Float32Array(5), ord: [], ground: SOAP, crest: 5, since: 0,
    froth: 0, flow: 0, foamK: SOAP, mist: 0, dome: { on: 0, r: 0, t: 0, x: 0, y: 0, free: false, pop: 0 }, rings: [], lightOut: 0, cold: 0, tilt: 0, vt: 0, rip: 0, ripX: 0, seedX: 0, seedY: 0, grains: new Float32Array(GRAINS * 4), spires: new Float32Array(SPIRES * 8), sT: 0,
  };
  const cell = (x) => clamp(Math.floor((x + 1) / 2 * N), 0, N - 1);

  function level() {                                     // which cells are wet, and where the dry ones borrow their colour
    S.ys = surface(S.lev); const top = Math.ceil((S.ys + 1) / 2 * N - 0.5); if (top === rows) return;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, X = (x + 0.5) / N * 2 - 1, Y = (y + 0.5) / N * 2 - 1; if (x < 1 || y < 1 || x > N - 2 || y > N - 2) { inside[i] = 0; continue; }
      const is = X * X + Y * Y < 0.93 && y >= top ? 1 : 0; if (!is) { u[i] = v[i] = 0; } inside[i] = is ? (inside[i] || 2) : 0;
    }
    for (let y = N - 2; y > 0; y--) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (inside[i] === 2) { inside[i] = 1; if (inside[i + N]) { era[i] = era[i + N]; u[i] = u[i + N]; v[i] = v[i + N]; lit[i] = lit[i + N]; } else { era[i] = now; u[i] = v[i] = lit[i] = 0; } } }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x; if (inside[i]) { from[i] = i; continue; }
      let X = x - N / 2 + 0.5, Y = Math.max(y, top) - N / 2 + 0.5; const l = Math.hypot(X, Y), k = l > 52.5 ? 52.5 / l : 1;
      let X2 = Math.round(X * k + N / 2 - 0.5), Y2 = Math.max(top, Math.round(Y * k + N / 2 - 0.5)); while (X2 > 0 && X2 < N - 1 && !inside[Y2 * N + X2] && X2 !== 56) X2 += X2 < 56 ? 1 : -1;
      from[i] = Y2 * N + X2;
    }
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const X = (x + 0.5) / M * 2 - 1, Y = (y + 0.5) / M * 2 - 1; wet[y * M + x] = x && y && x < M - 1 && y < M - 1 && X * X + Y * Y < 0.95 && Y > S.ys - 0.03 ? 1 : 0; }
    rows = top;
  }

  function react(front) {
    for (let y = 1; y < N - 1; y++) for (let x = 1, i = y * N + 1; x < N - 1; x++, i++) {
      if (!inside[i]) continue;
      const c = u[i]; if (front >= 0 && stop[i] < front) { u2[i] = c; continue; }
      const l = (inside[i - 1] ? u[i - 1] : c) + (inside[i + 1] ? u[i + 1] : c) + (inside[i - N] ? u[i - N] : c) + (inside[i + N] ? u[i + N] : c) - 4 * c;
      let z = c + WT * (c * (1 - c) * (c - (v[i] + B) / A) / EPS + DIF * l); z = z < 0 ? 0 : z > 1 ? 1 : z; u2[i] = z; v[i] += WT * (c - v[i]);
      if (era[i] !== now) { if (c > 0.5) v[i] += 0.12; else v[i] *= 0.97; }      // a spiral of the old colour must not block the new one
      if (z > 0.5 && c <= 0.5) { let j = i, b = c; if (inside[i - 1] && u[i - 1] > b) b = u[j = i - 1]; if (inside[i + 1] && u[i + 1] > b) b = u[j = i + 1]; if (inside[i - N] && u[i - N] > b) b = u[j = i - N]; if (inside[i + N] && u[i + N] > b) b = u[j = i + N]; era[i] = era[j]; }
    }
    const t = u; u = u2; u2 = t;
  }
  /** Specks of the old colour inside the new are taken over. */
  function heal() { for (let i = N + 1; i < N2 - N - 1; i++) if (inside[i] && era[i] !== now && (era[i - 1] === now) + (era[i + 1] === now) + (era[i - N] === now) + (era[i + N] === now) > 1 && u[i] < 0.5) era[i] = now; }
  /** kind 1: a heart. 0: a cut. 2: wiped, before a new colour. */
  function dab(X, Y, r, kind) {
    const cx = (X + 1) / 2 * N, cy = (Y + 1) / 2 * N, r2 = r * r;
    for (let y = Math.max(1, Math.floor(cy - r)); y <= Math.min(N - 2, cy + r); y++) for (let x = Math.max(1, Math.floor(cx - r)); x <= Math.min(N - 2, cx + r); x++) {
      const i = y * N + x; if (!inside[i] || (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 >= r2) continue;
      if (kind === 1) { u[i] = 1; v[i] = Math.min(v[i], 0.15); era[i] = now; } else { u[i] = 0; v[i] = kind ? 0 : 0.5; }
    }
  }
  /** Where the nearest place in the liquid is. */
  function into(x, y, m = 0.06) { const Y = Math.max(y, S.ys + m), l = Math.hypot(x, Y), k = l > 0.9 - m ? (0.9 - m) / l : 1; return [x * k, Math.max(Y * k, S.ys + 0.03)]; }

  /* ---- its flow: coarse, only there to carry things ---- */
  function push(X, Y, vx, vy, r, k) {
    const cx = (X + 1) / 2 * M - 0.5, cy = (Y + 1) / 2 * M - 0.5, R = r / 2 * M;
    for (let y = Math.max(1, Math.floor(cy - R)); y <= Math.min(M - 2, cy + R); y++) for (let x = Math.max(1, Math.floor(cx - R)); x <= Math.min(M - 2, cx + R); x++) {
      const i = y * M + x, d = ((x - cx) ** 2 + (y - cy) ** 2) / (R * R); if (d >= 1 || !wet[i]) continue; const w = k * (1 - d) * (1 - d); fx[i] += (vx - fx[i]) * w; fy[i] += (vy - fy[i]) * w;
    }
    fast = Math.max(fast, Math.abs(vx), Math.abs(vy));
  }
  function bil(a, x, y) { x = clamp(x, 0, M - 1.001); y = clamp(y, 0, M - 1.001); const i = x | 0, j = y | 0, s = x - i, t = y - j, k = j * M + i; return (a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + M] * (1 - s) + a[k + M + 1] * s) * t; }
  const at = [0, 0];
  function flowAt(x, y) { const X = (x + 1) / 2 * M - 0.5, Y = (y + 1) / 2 * M - 0.5; at[0] = bil(fx, X, Y); at[1] = bil(fy, X, Y); return at; }
  function stream(k) {
    if (fast < 0.004) return;
    const h = DT * M / 2; let top = 0;
    for (let y = 1; y < M - 1; y++) for (let x = 1; x < M - 1; x++) { const i = y * M + x; if (!wet[i]) { gx[i] = gy[i] = 0; continue; } gx[i] = bil(fx, x - fx[i] * h, y - fy[i] * h) * k; gy[i] = bil(fy, x - fx[i] * h, y - fy[i] * h) * k; }
    for (let i = M; i < M2 - M; i++) { dv[i] = wet[i] ? 0.5 * (gx[i + 1] - gx[i - 1] + gy[i + M] - gy[i - M]) : 0; pr[i] *= 0.8; }
    for (let q = 0; q < 12; q++) for (let i = M + 1; i < M2 - M - 1; i++) if (wet[i]) { const p = pr[i]; pr[i] = ((wet[i - 1] ? pr[i - 1] : p) + (wet[i + 1] ? pr[i + 1] : p) + (wet[i - M] ? pr[i - M] : p) + (wet[i + M] ? pr[i + M] : p) - dv[i]) * 0.25; }
    for (let i = M + 1; i < M2 - M - 1; i++) { if (!wet[i]) { fx[i] = fy[i] = 0; continue; } const p = pr[i]; fx[i] = gx[i] - 0.5 * ((wet[i + 1] ? pr[i + 1] : p) - (wet[i - 1] ? pr[i - 1] : p)); fy[i] = gy[i] - 0.5 * ((wet[i + M] ? pr[i + M] : p) - (wet[i - M] ? pr[i - M] : p)); top = Math.max(top, Math.abs(fx[i]), Math.abs(fy[i])); }
    fast = top; if (top < 0.03) return;
    // carry the picture along
    const g = DT * N / 2, hold = S.p[SOAP] * S.p[GLOW] > 0.4; let seed = (rnd() * 1e9) | 0;
    for (let y = 1; y < N - 1; y++) for (let x = 1, i = y * N + 1; x < N - 1; x++, i++) {
      if (!inside[i]) { u2[i] = u[i]; v2[i] = v[i]; lit2[i] = lit[i]; era2[i] = era[i]; continue; }
      const mx = (x + 0.5) * M / N - 0.5, my = (y + 0.5) * M / N - 0.5, a = mx | 0, b = my | 0, s = mx - a, t = my - b, q = b * M + a;
      const wx = ((fx[q] * (1 - s) + fx[q + 1] * s) * (1 - t) + (fx[q + M] * (1 - s) + fx[q + M + 1] * s) * t) * g, wy = ((fy[q] * (1 - s) + fy[q + 1] * s) * (1 - t) + (fy[q + M] * (1 - s) + fy[q + M + 1] * s) * t) * g;
      if (wx * wx + wy * wy < 1e-4) { u2[i] = u[i]; v2[i] = v[i]; lit2[i] = lit[i]; era2[i] = era[i]; continue; }
      const X = clamp(x - wx, 0, N - 1.01), Y = clamp(y - wy, 0, N - 1.01), c = X | 0, d = Y | 0, k0 = d * N + c, z = X - c, w = Y - d;
      const i0 = from[k0], i1 = from[k0 + 1], i2 = from[k0 + N], i3 = from[k0 + N + 1], w0 = (1 - z) * (1 - w), w1 = z * (1 - w), w2 = (1 - z) * w, w3 = z * w;
      u2[i] = u[i0] * w0 + u[i1] * w1 + u[i2] * w2 + u[i3] * w3; v2[i] = v[i0] * w0 + v[i1] * w1 + v[i2] * w2 + v[i3] * w3; lit2[i] = hold ? lit[i] : lit[i0] * w0 + lit[i1] * w1 + lit[i2] * w2 + lit[i3] * w3;
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0; const r = (seed >>> 8) / 16777216; era2[i] = era[r < w0 ? i0 : r < w0 + w1 ? i1 : r < w0 + w1 + w2 ? i2 : i3];
    }
    let t = u; u = u2; u2 = t; t = v; v = v2; v2 = t; t = lit; lit = lit2; lit2 = t; t = era; era = era2; era2 = t;
  }

  /* ---- what is poured ---- */
  function turn(k, x, y) {                               // a stuff takes its place among the three that act
    if (k === OIL && !S.all[SOAP] && S.ord.includes(SOAP)) { S.ord.splice(S.ord.indexOf(SOAP), 1); S.amt[SOAP] = 0; }   // the splash of soap left in the glass is too little to hold oil
    const i = S.ord.indexOf(k); if (i === S.ord.length - 1 && i >= 0) return; if (i >= 0) S.ord.splice(i, 1); S.ord.push(k);
    while (S.ord.length > 3) { const o = S.ord.findIndex((q) => S.pouring[q] < S.t - 0.2); if (o < 0) break; S.amt[S.ord[o]] = 0; S.ord.splice(o, 1); }
    if (k === OIL || k === S.ground) return;
    const c = S.ground; S.crest = c; S.ground = k; now = (now + 1) & 255; eraG[now] = k; eraC[now] = c; dab(x, y, 10, 2); dab(x, y, 4, 1); emit('turn', k, x);
  }
  /** amount per tick; gives false when the glass takes no more. */
  function pour(k, x, flow, width = 1) {
    if (S.ph !== PH.brew) return false;
    const [X, Y] = into(x, S.ys + 0.08, 0.05), d = flow * DT; if (S.pouring[k] < S.t - 0.3 || !S.ord.includes(k)) turn(k, X, Y); S.pouring[k] = S.t; S.e = 1; S.since += d;
    S.amt[k] = Math.min(1, S.amt[k] + d * 0.25); S.all[k] += d;
    S.lev = Math.min(0.9, S.lev + d * 0.05 / (S.two || 1)); level();
    push(X, S.ys + 0.14, both() * 0.2, 1.5 * (k === COLD ? 0.3 : k === GLOW ? 0.5 : 1) * flow, 0.22 * width, 0.35); S.rip = Math.min(1, S.rip + flow * 0.12); S.ripX = x; S.vt += both() * 0.03 * flow;
    light(X, S.ys + 0.10, 0.15, 0.75); if (k === OIL) oil(X, d);
    return true;
  }
  function light(x, y, r, a) {
    const cx = (x + 1) / 2 * N, cy = (y + 1) / 2 * N, R = r / 2 * N;
    for (let j = Math.max(1, Math.floor(cy - R)); j <= Math.min(N - 2, cy + R); j++) for (let i = Math.max(1, Math.floor(cx - R)); i <= Math.min(N - 2, cx + R); i++) { const q = j * N + i, d = ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2) / (R * R); if (d < 1 && inside[q]) { const w = (1 - d) * (1 - d); lit[q] = Math.max(lit[q], Math.min(1, a * w * (0.42 + 0.70 * w * w))); } }   // a bright thread with a wide glow round it
  }

  /* ---- loose things: 0 bubble, 1 spark, 2 drop, 3 mote, 4 gleam ---- */
  const loose = new Float32Array(LOOSE * LS); let ln = 0;                                              // x y vx vy r age life kind colour
  function put(x, y, vx, vy, r, life, kind, c) { const o = ln * LS; ln = (ln + 1) % LOOSE; loose[o] = x; loose[o + 1] = y; loose[o + 2] = vx; loose[o + 3] = vy; loose[o + 4] = r; loose[o + 5] = 0; loose[o + 6] = life; loose[o + 7] = kind; loose[o + 8] = c; }
  const half = (y) => Math.sqrt(Math.max(0, RL * RL - y * y));
  function bits() {
    const F = S.p[FIZZ], G = S.p[GLOW], So = S.p[SOAP], g = 4.2, hs = 1 - S.hush;
    for (let o = 0; o < loose.length; o += LS) {
      if (loose[o + 6] <= 0) continue; const k = loose[o + 7]; let x = loose[o], y = loose[o + 1]; if (S.ph >= PH.freeze && k === 0) { if (frozen(x, y)) continue; }
      if ((loose[o + 5] += DT) > loose[o + 6]) { loose[o + 6] = 0; continue; }
      if (k === 0) {
        const [a, b] = flowAt(x, y); loose[o + 4] = Math.min(loose[o + 4] + DT * 0.0035, 0.03); const up = (0.28 + loose[o + 4] * 26) * hs;
        loose[o + 2] += (a * 0.9 + Math.sin(S.t * 9 + o) * 0.06 - loose[o + 2]) * 0.2; loose[o + 3] += (b * 0.9 - up - loose[o + 3]) * 0.12; x += loose[o + 2] * DT; y += loose[o + 3] * DT;
        const h = half(y) - 0.02; x = clamp(x, -h, h);
        if (y < S.ys + 0.012) { loose[o + 6] = 0; if (Math.abs(x) < 0.42) { if (F * G * (1 - 0.65 * So) > 0.3 && S.e > 0.2 && rnd() < 0.5) spark(x); else if (rnd() < 0.35 * S.e * F * (1 - So)) put(x, S.ys, both() * 0.3, -0.9 - rnd() * 0.9, 0.006 + rnd() * 0.006, 1, 2, S.ground); } emit('fizz', x, loose[o + 4]); continue; }
        if (So * G > 0.2) light(x, y, 0.04, 0.5);
      } else if (k === 1 || k === 2) {
        loose[o + 3] += g * DT; x += loose[o + 2] * DT; y += loose[o + 3] * DT;
        const ins = y > LIP && Math.abs(x) < 1 && glass(Math.abs(x), y) < 0; if (ins) { const h = y < -0.78 ? 0.45 : half(y); if (Math.abs(x) > h) { x = clamp(x, -h, h); loose[o + 2] *= -0.3; } if (y > S.ys && loose[o + 3] > 0) { loose[o + 6] = 0; S.rip = Math.min(1, S.rip + 0.05); continue; } }
        const floor = TABLE + (o / LS % 9) * 0.03; if (y > floor && loose[o + 3] > 0) { if (k === 2 || loose[o + 3] < 0.5) { loose[o + 6] = Math.min(loose[o + 6], loose[o + 5] + 0.25); loose[o + 2] = loose[o + 3] = 0; } else { loose[o + 3] *= -0.38; loose[o + 2] *= 0.6; emit('hop', x, loose[o + 3]); } y = floor; }
      } else { loose[o + 2] *= 0.985; loose[o + 3] *= 0.985; loose[o + 2] += Math.sin(S.t * 0.7 + o * 1.7 + y * 2) * 0.0016; loose[o + 3] += Math.cos(S.t * 0.6 + o * 2.3 + x * 2) * 0.0014; x += loose[o + 2] * DT; y += loose[o + 3] * DT; }
      loose[o] = x; loose[o + 1] = y;
    }
  }
  function spark(x) { const up = Math.sqrt(2 * 4.2 * (S.ys - LIP + 0.25 + rnd() * rnd() * 0.75)); put(clamp(x, -0.3, 0.3), S.ys - 0.01, (both() * 0.62 + x * 0.6) * (calm ? 0.5 : 1), -up, 0.011 + rnd() * 0.012, 2.4, 1, rnd() < 0.5 ? FIZZ : GLOW); emit('spark', x); }

  /* ---- oil: big balls, or many pearls when there is soap ---- */
  const blobs = []; for (let i = 0; i < BLOBS; i++) blobs.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, r: 0, want: 0, heat: 0, hard: 0, seed: 0, age: 0, hit: 0, stuck: 0, air: 0, dive: 0 });
  let feed = null;
  function blob(x, y, r) { const b = blobs.find((q) => !q.on); if (!b) return null; b.on = true; b.x = x; b.y = y; b.vx = b.vy = 0; b.r = r; b.want = r; b.heat = rnd(); b.hard = 0; b.seed = rnd(); b.age = 0; b.stuck = b.air = b.dive = 0; return b; }
  const body = (b) => b.want * b.want;
  function oil(x, d) {
    let sum = 0; for (const b of blobs) if (b.on) sum += body(b); const room = S.p[SOAP] > 0.5 ? 0.09 : 0.145; if (sum > room) return;
    if (feed && (!feed.on || feed.want > 0.15 || feed.age > 0.9)) { if (feed.on) { feed.vy += 0.3; emit('neck', feed.r, feed.x); } feed = null; }
    if (!feed) feed = blob(x + both() * 0.06, S.ys + 0.06, 0.03); if (feed) { feed.want = Math.sqrt(body(feed) + d * 0.035); feed.x += (x - feed.x) * 0.05; }
  }
  function split(b) {
    const n = clamp(Math.round(body(b) / (0.036 * 0.036)), 2, 16); let m = 0; for (let i = 0; i < n; i++) { const a = i * 2.4, l = b.r * Math.sqrt((i + 0.5) / n), q = blob(b.x + Math.cos(a) * l, b.y + Math.sin(a) * l, 0.03); if (!q) break; q.want = 0.026 + rnd() * 0.018; q.vx = Math.cos(a) * 0.7 * rnd(); q.vy = Math.sin(a) * 0.7 * rnd(); m++; } if (m) b.on = false; emit('split', b.x);
  }
  function balls() {
    const F = S.p[FIZZ], So = S.p[SOAP], C = S.p[COLD], Oi = S.p[OIL], e = S.e, hs = 1 - S.hush; let n = 0; for (const b of blobs) if (b.on) n++; if (!n) return;
    for (let i = 0; i < BLOBS; i++) {
      const b = blobs[i]; if (!b.on || (S.ph >= PH.freeze && frozen(b.x, b.y))) continue; b.age += DT;
      if (Oi < 0.15 && S.ph === PH.brew && S.pouring[OIL] < S.t - 1) { b.want -= DT * 0.09; if (b.want < 0.01) { b.on = false; continue; } }
      if (So > 0.5 && b.want > 0.075 && b.age > 0.35 && b !== feed) { split(b); continue; }
      b.r += (b.want - b.r) * 0.12; if (b.air) { flight(b); continue; } if (b.dive > 0 && (b.dive -= DT) <= 0) b.heat = 1; const depth = (b.y - S.ys) / Math.max(0.3, RL - S.ys);
      const warm = b.warm || 0; b.warm = warm * 0.985; b.hard += (C * clamp(1.5 - depth * 1.1, 0.25, 1) * (1 - warm) - b.hard) * (warm > 0.3 ? 0.06 : 0.02);
      // heat: gathered at the bottom, lost at the top. With gas the circle is quick.
      b.heat += ((depth > 0.72 ? 1 : depth < 0.28 ? 0 : b.heat) - b.heat) * (0.012 + 0.05 * F * e); const small = b.r < 0.07;
      const lift = (small ? both() * 0.1 + Math.sin(S.t * 0.5 + b.seed * 40) * 0.13 * (0.3 + e) : (b.heat - 0.48) * (0.36 + 1.5 * F * e) * (0.35 + 0.65 * e)) * (1 - b.hard) + warm * 0.5 - b.hard * 0.85;
      const [a, c] = flowAt(b.x, b.y), k = small ? 0.1 : 0.05; b.vx += (a * 0.95 - b.vx) * k; b.vy += (c * 0.95 - lift * hs - b.vy) * k; if (b === feed) b.vy *= 0.9;
      b.ox = b.x; b.oy = b.y; b.x += b.vx * DT; b.y += b.vy * DT; b.hit = Math.max(0, b.hit - DT);
    }
    for (let i = 0; i < BLOBS; i++) {
      const b = blobs[i]; if (!b.on || b.air) continue;
      for (let j = i + 1; j < BLOBS; j++) {
        const c = blobs[j]; if (!c.on || c.air) continue; const dx = c.x - b.x, dy = c.y - b.y, s = b.r + c.r, d2 = dx * dx + dy * dy; if (d2 >= s * s * 1.21 || d2 < 1e-9) continue;
        const d = Math.sqrt(d2), soft = (1 - Math.max(b.hard, c.hard)) * (So < 0.4 ? 1 : 0);
        if (soft > 0.6 && b.age > 1 && c.age > 1) { b.stuck += DT; if (b.stuck > 0.9 && b.r * b.r + c.r * c.r < 0.052 - 0.022 * F) { const w = body(c) / (body(b) + body(c)); b.x = mix(b.x, c.x, w); b.y = mix(b.y, c.y, w); b.want = Math.sqrt(body(b) + body(c)); b.r = Math.max(b.r, c.r) * 1.04; c.on = false; b.stuck = 0; if (c === feed) feed = null; emit('merge', b.want, b.x); continue; } }
        const over = s * (soft > 0.6 ? 0.86 : 1) - d; if (over <= 0) continue; const ux = dx / d, uy = dy / d, m = body(c) / (body(b) + body(c)), k = soft > 0.6 ? 0.06 : 0.45;
        b.x -= ux * over * k * m; b.y -= uy * over * k * m; c.x += ux * over * k * (1 - m); c.y += uy * over * k * (1 - m);
        const vn = (c.vx - b.vx) * ux + (c.vy - b.vy) * uy; if (vn < 0 && soft < 0.6) { const q = -vn * 1.15; b.vx -= ux * q * m; b.vy -= uy * q * m; c.vx += ux * q * (1 - m); c.vy += uy * q * (1 - m); if (vn < -0.10 && b.hard + c.hard > 1 && b.hit <= 0) { b.hit = 0.15; emit('knock', -vn, b.x, b.r); } }
      }
      const lim = RL - b.r * 0.96 - 0.01, l = Math.hypot(b.x, b.y); if (l > lim) { const ux = b.x / l, uy = b.y / l, vn = b.vx * ux + b.vy * uy; b.x = ux * lim; b.y = uy * lim; if (vn > 0) { b.vx -= ux * vn * 1.2; b.vy -= uy * vn * 1.2; if (vn > 0.16 && b.hard > 0.6 && b.hit <= 0) { b.hit = 0.15; emit('knock', vn, b.x, b.r); } } }
      const roof = S.ys + b.r * (b === feed ? 0.5 : 0.9); if (b.y < roof) { if (F * e * hs > 0.3 && So < 0.5 && b.r > 0.07 && b.hard < 0.4 && b.age > 1 && b !== feed && b.dive <= 0 && S.ph === PH.brew) { leap(b); continue; } if (b.vy < -0.08 && b.r > 0.07 && b.hit <= 0) { b.hit = 0.5; emit('kiss', b.r, b.x); S.rip = Math.min(1, S.rip + 0.3); S.ripX = b.x; } b.y += (roof - b.y) * 0.3; b.vy *= 0.7; }
      if (b.r > 0.07 && !(b === feed) && Math.hypot(b.vx, b.vy) > 0.25) push(b.x, b.y, b.vx, b.vy, b.r * 1.5, 0.03); if (S.p[GLOW] * So > 0.2 && Math.hypot(b.vx, b.vy) > 0.2) light(b.x, b.y, 0.08, 0.7);
      if (b.r > 0.19 && So < 0.4 && b.age > 6 && rnd() < 0.004) { const c = blob(b.x + b.r * 0.5, b.y, b.r * 0.66); if (c) { c.want = b.want * 0.68; b.want *= 0.73; c.vx = 0.4; b.vx = -0.3; b.age = 0; } } // it parts again
    }
  }

  // With gas on its back a ball does not stop at the surface: it leaps, and dives in again.
  function leap(b) {
    const x = Math.abs(b.x), top = x < 0.46 - b.r ? LIP - 0.30 : -half(x) + b.r * 1.3, h = (S.ys - top) * (0.45 + 0.55 * rnd()) * (calm ? 0.7 : 1); if (h < 0.12) { b.heat = 0.1; b.dive = 0.5; return; }
    b.air = 1; b.vy = -Math.sqrt(2 * 4.2 * h); b.vx = -b.x * 0.35 + both() * 0.12; splash(b, 5); emit('leap', b.r, b.x);
  }
  function splash(b, n) { S.rip = 1; S.ripX = b.x; for (let i = 0; i < n; i++) put(b.x + both() * b.r, S.ys - 0.01, both() * 0.7, -0.7 - rnd() * 1.1, 0.006 + rnd() * 0.009, 1, 2, rnd() < 0.5 ? OIL : S.ground); }
  function flight(b) {
    b.vy += 4.2 * DT; b.x += b.vx * DT; b.y += b.vy * DT; const lim = b.y < -0.82 ? 0.45 - b.r : half(b.y) - b.r; if (b.y > LIP - b.r && Math.abs(b.x) > lim) { b.x = clamp(b.x, -lim, lim); b.vx *= -0.4; }
    if (b.vy > 0 && b.y > S.ys + b.r * 0.9) { b.air = 0; b.dive = 0.55 + rnd() * 0.5; b.heat = 0; b.vy *= 0.75; push(b.x, b.y, 0, 1.8, b.r * 2, 0.5); splash(b, 7); emit('plop', b.r, b.x); for (let i = 0; i < 6; i++) put(b.x + both() * b.r, b.y + rnd() * 0.1, 0, 0.5, 0.005 + rnd() * 0.008, 4, 0, FIZZ); }
  }

  /* ---- foam outside the glass: bubbles in three dimensions, only the half one sees ---- */
  const fo = { n: 0, x: new Float32Array(FOAM), y: new Float32Array(FOAM), z: new Float32Array(FOAM), vx: new Float32Array(FOAM), vy: new Float32Array(FOAM), vz: new Float32Array(FOAM), r: new Float32Array(FOAM), full: new Float32Array(FOAM), age: new Float32Array(FOAM), life: new Float32Array(FOAM), nx: new Float32Array(FOAM), ny: new Float32Array(FOAM), nz: new Float32Array(FOAM), c: new Uint8Array(FOAM), k: new Uint8Array(FOAM) };
  const keys = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'r', 'full', 'age', 'life', 'nx', 'ny', 'nz', 'c', 'k'].map((k) => fo[k]);
  const GX = 64, GY = 40, CS = 0.11, head = new Int16Array(GX * GY), link = new Int16Array(FOAM);
  let owe = 0;
  function foam(hands) {
    const F = S.p[FIZZ], So = S.p[SOAP], C = S.p[COLD], rate = F * So * S.e * (1 - S.hush) + 0.16 * So * (1 - F) * S.e * (1 - S.hush), hs = S.hush;
    // inside the glass it is one mass with a top; outside it is bubbles
    const roof = S.ys - LIP + 0.06, want = F * So * (1 - hs) * (S.e > 0.3 ? 1 : 0.55) * roof + 0.10 * So * (1 - hs), up = 1.25 * F * So * S.e + 0.05;
    S.flow = S.froth < want ? up : 0; S.froth += clamp(want - S.froth, -DT * (0.16 + 1.6 * hs), DT * up); S.froth = Math.min(S.froth, roof);
    const full = S.froth >= roof - 0.03 && F * So > 0.25 && S.e > 0.3 && hs < 0.1;
    if (full) { owe += DT * 175 * rate; owe = Math.min(owe, 6); while (owe > 1) { owe--; bubble(); } }
    const n = fo.n; if (!n) return;
    head.fill(-1); for (let i = 0; i < n; i++) { const q = clamp(Math.floor((fo.y[i] + 2.9) / CS), 0, GY - 1) * GX + clamp(Math.floor((fo.x[i] + GX * CS / 2) / CS), 0, GX - 1); link[i] = head[q]; head[q] = i; }
    const sag = 3.3 * (1 - 0.72 * C), fz = S.ph >= PH.freeze;
    for (let i = 0; i < n; i++) {
      if (fz && S.ph < PH.shrink) { fo.age[i] += DT * (18 + fo.k[i] * 0.14); continue; }   // the crystal has the stage alone
      const x = fo.x[i], y = fo.y[i], z = fo.z[i], ax = Math.hypot(x, z), neck = ax < 0.46 && y > LIP - 0.02 && y < -0.6; fo.age[i] += y > TABLE - 0.2 ? DT * 0.45 : DT; fo.r[i] += (fo.full[i] - fo.r[i]) * 0.1;
      if (fz) { const k = 0.10; fo.vx[i] += (-x * 3 - fo.vx[i]) * k; fo.vy[i] += ((LIP - 0.1 - y) * 3 - fo.vy[i]) * k; fo.vz[i] += (-z * 3 - fo.vz[i]) * k; fo.full[i] *= 0.96; }
      else if (neck) { fo.vy[i] += (-(0.55 * S.flow + (full ? 0.55 : -0.2)) - fo.vy[i]) * 0.3; fo.vx[i] *= 0.8; fo.vz[i] *= 0.8; }
      else { fo.vy[i] += sag * DT; if (y < LIP + 0.05 && ax < 0.7) { fo.vx[i] += (0.85 * S.side + x * 0.6) * DT; fo.vz[i] += (0.45 + z * 0.4) * DT; } const d = y > TABLE - 0.12 ? 0.90 : 0.955; fo.vx[i] *= d; fo.vy[i] *= 0.955; fo.vz[i] *= d; }
      fo.x[i] += fo.vx[i] * DT; fo.y[i] += fo.vy[i] * DT; fo.z[i] += fo.vz[i] * DT; fo.nx[i] *= 0.9; fo.ny[i] *= 0.9; fo.nz[i] *= 0.9; if (fo.c[i] !== S.foamK && rnd() < 0.012) fo.c[i] = S.foamK;
    }
    if (!fz) {
      for (let i = 0; i < n; i++) {
        const cx = clamp(Math.floor((fo.x[i] + GX * CS / 2) / CS), 1, GX - 2), cy = clamp(Math.floor((fo.y[i] + 2.9) / CS), 1, GY - 2); let nb = 0;
        for (let q = cy - 1; q <= cy + 1; q++) for (let p = cx - 1; p <= cx + 1; p++) for (let j = head[q * GX + p]; j >= 0; j = link[j]) {
          if (j === i) continue; const dx = fo.x[i] - fo.x[j], dy = fo.y[i] - fo.y[j], dz = fo.z[i] - fo.z[j], s = (fo.r[i] + fo.r[j]), d2 = dx * dx + dy * dy + dz * dz; if (d2 > s * s * 2.2 || d2 < 1e-9) continue;
          nb++; const d = Math.sqrt(d2); fo.nx[i] += dx / d * 0.06; fo.ny[i] += dy / d * 0.06; fo.nz[i] += dz / d * 0.06;
          if (j < i) continue; const o = s * 0.80 - d; if (o > 0) { const k = o * 0.24 / d; fo.x[i] += dx * k; fo.y[i] += dy * k; fo.z[i] += dz * k; fo.x[j] -= dx * k; fo.y[j] -= dy * k; fo.z[j] -= dz * k; }
          const t = 0.035; const ax = (fo.vx[j] - fo.vx[i]) * t, ay = (fo.vy[j] - fo.vy[i]) * t, az = (fo.vz[j] - fo.vz[i]) * t; fo.vx[i] += ax; fo.vx[j] -= ax; fo.vy[i] += ay; fo.vy[j] -= ay; fo.vz[i] += az; fo.vz[j] -= az;
        }
        if (nb < 5 && fo.y[i] < TABLE - 0.2) fo.age[i] += DT * (5 - nb) * 0.5 * (1 - 0.6 * C);                              // the outermost go first
        if (S.e < 0.5 || hs > 0) fo.age[i] += DT * (1.2 + 5 * hs);
      }
      for (let i = 0; i < n; i++) {
        let x = fo.x[i], y = fo.y[i], z = fo.z[i]; if (z < 0) { z = -z * 0.3; fo.vz[i] = Math.abs(fo.vz[i]) * 0.3; }
        const ax = Math.hypot(x, z) + 1e-6, in_ = ax < 0.47 && y > LIP - 0.01 && y < -0.5;
        if (in_) { const h = 0.47 - fo.r[i] * 0.6; if (ax > h) { x *= h / ax; z *= h / ax; } } else {
          const d = glass(ax, y) - fo.r[i] * 0.55; if (d < 0) { const g1 = (glass(ax + 0.01, y) - glass(ax - 0.01, y)) * 50, g2 = (glass(ax, y + 0.01) - glass(ax, y - 0.01)) * 50, l = Math.hypot(g1, g2) || 1, a = -d * g1 / l, b = -d * g2 / l; x += x / ax * a; z += z / ax * a; y += b; const k = 0.95 - 0.10 * C; fo.vx[i] = fo.vx[i] * k + x / ax * a * 4; fo.vz[i] = fo.vz[i] * k + z / ax * a * 4; fo.vy[i] = fo.vy[i] * k + b * 4; }
          if (y > TABLE - fo.r[i] * 0.5) { y = TABLE - fo.r[i] * 0.5; fo.vy[i] = 0; fo.vx[i] *= 0.92; fo.vz[i] *= 0.92; } if (z > 1.15) { z = 1.15; fo.vz[i] = 0; }
        }
        for (const h of hands) { const dx = x - h.gx, dy = y + z * TILT - h.gy, d = Math.hypot(dx, dy), R = 0.30; if (d < R) { const k = (1 - d / R); fo.vx[i] += (dx / (d + 0.02) * 2.2 + h.gvx * 0.5) * k * 0.25; fo.vy[i] += (dy / (d + 0.02) * 2.2 + h.gvy * 0.5) * k * 0.25; if (d < 0.11) fo.age[i] += DT * 9; } }
        fo.x[i] = x; fo.y[i] = y; fo.z[i] = z;
      }
    }
    for (let i = fo.n - 1; i >= 0; i--) if (fo.age[i] > fo.life[i] || fo.full[i] < 0.004) { if (!fz) emit('burst', fo.x[i], fo.full[i]); const j = --fo.n; if (i !== j) for (const a of keys) a[i] = a[j]; }
  }
  function bubble() {
    if (fo.n >= FOAM) return;
    const i = fo.n++, big = rnd() < 0.07, a = rnd() * Math.PI, l = 0.40 * Math.sqrt(rnd()); fo.x[i] = Math.cos(a) * l; fo.z[i] = Math.sin(a) * l; fo.y[i] = LIP + 0.22 + rnd() * 0.10; fo.vx[i] = fo.vz[i] = 0; fo.vy[i] = -0.6;
    fo.full[i] = big ? 0.058 + rnd() * 0.038 : 0.024 + rnd() * rnd() * 0.030; fo.r[i] = fo.full[i] * 0.4; fo.age[i] = 0; fo.life[i] = (5.5 + rnd() * 3.5) * (1 + S.p[COLD] * 0.9); fo.nx[i] = fo.ny[i] = fo.nz[i] = 0; fo.c[i] = S.foamK; fo.k[i] = (rnd() * 255) | 0;
  }

  /* ---- fog: heavier than air ---- */
  const puffs = new Float32Array(FOG * 11); let pn = 0, owed = 0, puffT = 0, over = 1;                 // x y vx vy r density age life front light depth (or, below 0, a floor of its own)
  function puff(x, y, vx, vy, r, a, life, front, l, z = 0) { const o = pn * 11; puffs[o + 10] = z; pn = (pn + 1) % FOG; puffs[o] = x; puffs[o + 1] = y; puffs[o + 2] = vx; puffs[o + 3] = vy; puffs[o + 4] = r; puffs[o + 5] = a; puffs[o + 6] = 0; puffs[o + 7] = life; puffs[o + 8] = front; puffs[o + 9] = l; }
  function ring(x, y, r, a) { if (S.rings.length > 5) S.rings.shift(); S.rings.push({ x, y, r, a, t: 0, vx: both() * 0.03, spin: rnd() * 6, lit: S.p[GLOW] }); emit('ring', x); }
  function fog(hands) {
    const F = S.p[FIZZ], So = S.p[SOAP], C = S.p[COLD], G = S.p[GLOW], e = S.e, hs = 1 - S.hush, dome = So * C * (1 - F), rate = C * (0.20 + 0.80 * F * e) * hs * (0.35 + 0.65 * Math.max(e, 0.1)), D = S.dome;
    S.mist += (C * hs * (1 - 0.7 * F * So) - S.mist) * 0.03;
    if (S.ph < PH.freeze) owed += DT * 26 * rate * (1 - dome) * smooth(0.25, 0.6, S.mist + F);
    while (owed > 1) { owed--; over = -over; const s = rnd() < 0.62 ? S.side : -S.side; const fr = rnd() < 0.72 ? 1 : 0, a = Math.acos(rnd() * 0.94 + 0.05) * 0.96; puff(s * 0.50 * Math.cos(a) * (0.9 + 0.2 * rnd()), LIP - 0.03 - rnd() * 0.05, s * 0.32 * Math.cos(a), -0.06 - 0.5 * F * e, 0.11 + rnd() * 0.07, 0.34 + 0.28 * F, 5 + rnd() * 2.5, fr, G, fr ? Math.sin(a) : 0); }
    if (C * F * (1 - So) * hs > 0.3 && e > 0.3 && S.ph < PH.freeze) { puffT += DT; if (puffT > 1.3) { puffT = 0; ring(both() * 0.03, LIP - 0.1, 0.30, 0.9); } }
    for (let o = 0; o < puffs.length; o += 11) {
      if (puffs[o + 7] <= 0) continue; if (S.ph === PH.freeze || S.ph === PH.still) continue; if ((puffs[o + 6] += DT * (1 + 3 * S.hush)) > puffs[o + 7]) { puffs[o + 7] = 0; continue; }
      let x = puffs[o], y = puffs[o + 1], vx = puffs[o + 2], vy = puffs[o + 3]; const r = puffs[o + 4], floor = puffs[o + 10] < 0 ? -puffs[o + 10] : TABLE, low = y > floor - 0.16;
      if (S.ph === PH.shrink) { vx += (-x * 2.4 - vx) * 0.1; vy += ((LIP - y) * 2.4 - vy) * 0.1; puffs[o + 5] *= 0.97; puffs[o + 9] *= 0.94; }
      vy += 1.5 * DT; vx *= low ? 0.992 : 0.975; vy *= 0.975; puffs[o + 4] += DT * (low ? 0.075 : 0.05);
      const z = Math.max(0, puffs[o + 10]) * (y < -0.75 ? 0.5 : Math.min(1, 0.5 + (y + 0.75) * 1.2)), ax = Math.hypot(x, z), d = glass(ax, y) - 0.05; if (d < 0 && y > LIP - 0.02) { const s = x / ax, g1 = (glass(ax + 0.01, y) - glass(ax - 0.01, y)) * 50, g2 = (glass(ax, y + 0.01) - glass(ax, y - 0.01)) * 50; x -= s * d * g1; y -= d * g2; const vn = vx * s * g1 + vy * g2; if (vn < 0) { vx -= s * g1 * vn; vy -= g2 * vn; } }
      if (y > floor - 0.05) { y = floor - 0.05; if (vy > 0) { vx += (x < 0 ? -1 : 1) * vy * 0.55; vy = 0; } } if (low) vx += Math.sign(x) * 0.02 * DT * (3 - Math.min(3, ax));
      for (const h of hands) { const dx = x - h.gx, dy = y - h.gy, l = Math.hypot(dx, dy), R = r + 0.22; if (l < R) { const k = (1 - l / R) * 0.3; vx += (dx / (l + 0.05) * 1.1 - dy * 1.6 + h.gvx * 0.7) * k; vy += (dy / (l + 0.05) * 1.1 + dx * 1.6 + h.gvy * 0.7) * k; } }
      puffs[o] = x + vx * DT; puffs[o + 1] = y + vy * DT; puffs[o + 2] = vx; puffs[o + 3] = vy;
    }
    for (let i = S.rings.length - 1; i >= 0; i--) { const q = S.rings[i]; q.t += DT; q.r += DT * 0.13; q.y -= DT * (0.55 - 0.05 * q.t); q.x += q.vx * DT; if (q.t > 3.4) { S.rings.splice(i, 1); continue; } for (const h of hands) { const dx = q.x - h.gx, dy = q.y - h.gy, l = Math.hypot(dx, dy); if (l < q.r + 0.2) { q.x += dx * 0.02 + h.gvx * 0.006; q.y += dy * 0.02 + h.gvy * 0.006; q.t += DT * 1.5; } } }
    // soap closes the mouth, the cold fills it
    D.on = dome;
    if (D.pop > 0) { D.pop += DT; if (D.pop > 0.35) { D.pop = 0; D.r = 0; D.free = false; D.t = 0; } } else if (D.free) {
      D.t += DT; D.y += (Math.max(-1.93, S.sky + 0.60) + 0.03 * Math.sin(D.t * 2) - D.y) * 0.025; D.r += (0.56 - D.r) * 0.02; D.x += Math.sin(D.t * 0.8) * 0.0006 + S.side * 0.0006; D.lit = Math.min(1, D.lit + DT * 1.2); if (D.t > 4 || S.hush > 0.15) tear();
    } else if (dome > 0.35 && S.ph === PH.brew) {
      D.r = Math.min(0.62, D.r + DT * (0.05 + 0.30 * Math.max(e, 0.25)) * dome * (1.15 - D.r)); D.x = 0; D.y = LIP - Math.sqrt(Math.max(0, D.r * D.r - 0.47 * 0.47)) + (D.r < 0.47 ? 0.47 - D.r * 1.02 : 0); D.lit = G * 0.45;
      if (D.r >= 0.6) { D.t += DT; if (D.t > 0.8) { if (G > 0.4) { D.free = true; D.t = 0; emit('moon'); } else tear(); } }
    } else if (D.r > 0) { D.r -= DT * 0.5; if (D.r < 0.05) D.r = 0; }
    if (D.r > 0.15 && !D.pop) for (const h of hands) if (h.fresh && Math.hypot(h.gx - D.x, h.gy - D.y) < D.r + 0.03 && h.gy < LIP - 0.02) tear();
  }
  function tear() {
    const D = S.dome; if (D.pop || D.r < 0.1) return; D.pop = 0.001; const n = Math.round(22 * D.r / 0.6), G = S.p[GLOW];
    for (let i = 0; i < n; i++) { const a = i / n * 6.28, l = D.r * 0.9 * Math.sqrt(rnd()); puff(D.x + Math.cos(a) * l, D.y + Math.sin(a) * l, Math.cos(a) * 0.5, Math.sin(a) * 0.3 + 0.3, 0.20 + rnd() * 0.08, 0.85, 4.5 + rnd() * 2, rnd() < 0.72 ? 1 : 0, Math.max(G, D.lit || 0)); }
    for (let i = 0; i < 22; i++) { const a = rnd() * 6.28; put(D.x + Math.cos(a) * D.r, D.y + Math.sin(a) * D.r, Math.cos(a) * (0.3 + rnd() * 0.5), Math.sin(a) * 0.5 - 0.2, 0.006 + rnd() * 0.008, 1.3, G > 0.4 ? 1 : 2, S.ground); }
    emit('tear', D.r, D.free);
  }

  /* ---- the rules ---- */
  let beatT = 0, wall = 0; const probes = [];
  for (let i = 0; i < 9; i++) { const a = 0.15 + i / 8 * 2.84; probes.push(cell(Math.cos(a) * 0.9) + cell(Math.sin(a) * 0.9) * N); } const was = new Float32Array(9);
  function rules(hands) {
    for (let k = 0; k < 5; k++) { const t = S.ord.includes(k) ? smooth(0.01, 0.06, S.amt[k]) : 0; S.p[k] += (t - S.p[k]) * (t > S.p[k] ? 0.09 : 0.02); if (S.p[k] < 0.002) S.p[k] = 0; }
    const [F, So, C, G, O] = S.p; let touch = false;
    if (S.ph === PH.brew) for (const h of hands) if (h.role === 'glass') { touch = true; warm(h, F, G); }
    S.foamK = G > 0.5 ? GLOW : C > 0.5 ? COLD : SOAP; if (S.ph === PH.brew) S.e = touch ? 1 : Math.max(0.1, S.e - (S.e - 0.1) * DT / 5); S.cold = C;
    if (S.ph === PH.brew && S.ord.length > 2 && S.e > 0.2) { beatT += DT * S.e; if (beatT > 1.1) { beatT = 0; const a = rnd() * 6.28, l = 0.75 * Math.sqrt(rnd()), q = into(Math.cos(a) * l, Math.sin(a) * l); dab(q[0], q[1], 3, 1); emit('beat', q[0]); } }
    // fizz: strings of pearls from the same few places
    if (S.ph === PH.brew && F > 0.05) { const r = F * S.e * 46 * DT * (1 - 0.35 * So); if (rnd() < r) { const s = Math.floor(rnd() * 9) * 0.61 - 2.44, y = RL - 0.05 - Math.abs(s) * 0.11, x = s * 0.30; if (y > S.ys + 0.1) put(clamp(x + both() * 0.012, -half(y) + 0.02, half(y) - 0.02), y, 0, -0.2, 0.005 + rnd() * 0.006, 6, 0, FIZZ); } if (rnd() < r * 0.5) { const q = into(both(), both()); put(q[0], q[1], 0, 0, 0.004 + rnd() * 0.005, 6, 0, FIZZ); } }
    for (let i = 0; i < 9; i++) { const q = u[probes[i]]; if (q > 0.5 && was[i] <= 0.5 && inside[probes[i]] && S.t > wall) { wall = S.t + 0.35; emit('wall', ((probes[i] % N) / N * 2 - 1)); } was[i] = q; }
    // light fades where it lies, slowly when there is soap to hold it
    const keep = Math.exp(-DT / mix(0.5, 6, So * G)); let sum = 0; for (let i = 0; i < N2; i++) { lit[i] *= keep; sum += lit[i]; } S.lightOut = sum / 9000;
  }
  function warm(h, F, G) {                               // a finger on the glass
    const q = into(h.gx, h.gy), sp = Math.hypot(h.gvx, h.gvy);
    if (h.still > 0.15 || h.fresh) { h.beat = (h.beat || 0) - DT; if (h.beat <= 0) { h.beat = 0.52; dab(q[0], q[1], 3, 1); emit('heart', h.gx, h.gy); } }
    else if (sp > 0.25) { dab(q[0], q[1], 4.6, 0); }
    if (sp > 0.05 && h.gy > S.ys - 0.1) push(q[0], q[1], clamp(h.gvx, -4, 4), clamp(h.gvy, -4, 4), 0.34, 0.5); else push(q[0], q[1], 0, -0.22, 0.25, 0.05);
    if (rnd() < 0.10 + 0.5 * F) { const a = rnd() * 6.28; put(q[0] + Math.cos(a) * 0.05, q[1] + Math.sin(a) * 0.05, 0, -0.1, 0.004 + rnd() * 0.006, 5, 0, FIZZ); }
    if (G > 0.05) light(q[0], q[1], 0.23 + 0.03 * Math.sin(S.t * 5), 1);
    for (const b of blobs) if (b.on) { const dx = q[0] - b.x, dy = q[1] - b.y, d = Math.hypot(dx, dy); if (d < 0.5) { b.warm = Math.min(1, (b.warm || 0) + DT * 2.2 * (1 - d / 0.5)); if (d > b.r * 0.8 && !b.hard) { b.vx += dx / d * 0.25 * DT * 6; b.vy += dy / d * 0.25 * DT * 6; } } }
    if (S.p[COLD] > 0.2 && rnd() < 0.10) owed += 1;
  }

  /* ---- the big moment ---- */
  const frozen = (x, y) => S.ph > PH.freeze || (S.ph === PH.freeze && stop[cell(y) * N + cell(x)] < S.T);
  function hexa(x, y, i) { const g = S.grains, o = i * 4, a = g[o + 3], dx = x - g[o], dy = y - g[o + 1], c = Math.cos(a), s = Math.sin(a), k = i ? 0.6 : 1.6, m = i ? 4.6 : 1.6, p = Math.abs(c * dx + s * dy) * k, q = Math.abs(-s * dx + c * dy) * m; return g[o + 2] + 0.55 * Math.max(p * 0.866 + q * 0.5, q); }
  function seed(x, y) {
    if (S.ph !== PH.brew && S.ph !== PH.hush) return; const q = into(x, y, 0.02), g = S.grains; S.seedX = q[0]; S.seedY = q[1];
    g[0] = q[0]; g[1] = q[1]; g[2] = 0; g[3] = rnd() * 3;
    for (let i = 1; i < GRAINS; i++) { const X = both(), Y = both(), dx = X - q[0], dy = Y - q[1]; g[i * 4] = X; g[i * 4 + 1] = Y; g[i * 4 + 2] = Math.hypot(dx, dy) * 0.5 + rnd() * 0.05; g[i * 4 + 3] = Math.atan2(dy, dx) + both() * 0.28; }
    for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) { const X = (x + 1) / N * 2 - 1, Y = (y + 1) / N * 2 - 1; let b = 9; if (X * X + Y * Y < 1) for (let i = 0; i < GRAINS; i++) { if (g[i * 4 + 2] >= b) continue; const t = hexa(X, Y, i); if (t < b) b = t; } const k = y * N + x; stop[k] = stop[k + 1] = stop[k + N] = stop[k + N + 1] = b; }
    spires(); go(PH.freeze); emit('freeze', q[0], q[1]);
  }
  const ice = (t) => 1.55 * (0.35 * t + 0.65 * t * t * (1.6 - 0.6 * t));                                // how far the ice has come, t 0..1
  /** Where the ice meets the surface it goes on up: a handful of tall crystals, the longest out through the mouth. */
  function spires() {
    const ys = S.ys, hw = Math.sqrt(Math.max(0.02, 0.912 - ys * ys)), H = Math.min(1.25, ys - LIP + 0.52), l = [], d = S.quick ? 0.5 : 0.9; S.sT = 0;
    for (let i = 0; i < SPIRES; i++) {
      const core = i < 6, a = core ? (i - 2.5) / 2.5 : 0, side = i % 2 ? 1 : -1, bx = core ? a * Math.min(0.23, hw * 0.5) + both() * 0.03 : side * hw * (0.22 + 0.68 * (i - 6) / (SPIRES - 6)) + both() * 0.03, rise = core ? 1 - 0.50 * Math.abs(a - 0.2 + both() * 0.25) : 0.20 + 0.34 * rnd();
      const lean = core ? a * 0.17 + both() * 0.07 : side * (0.10 + 0.35 * rnd()), sx = Math.sin(lean), sy = -Math.cos(lean), by = ys + hw * 0.153 * Math.sqrt(Math.max(0, 1 - (bx / hw) ** 2)) * (core ? both() * 0.5 : both() * 0.9), w = (core ? 0.075 + 0.045 * rnd() * rise : 0.038 + 0.034 * rnd()) * Math.min(1, 0.6 + H * 0.5);
      let L = H * rise; for (let s = 0.04; s < L; s += 0.03) { const X = Math.abs(bx + sx * s), Y = by + sy * s; if (Y > LIP - 0.02 && (Y < -0.88 ? X + w > 0.455 : glass(X + w, Y) > -0.055)) L = s; }
      if (L < 0.09) continue; const st = stop[cell(by + 0.04) * N + cell(bx)]; let t = 0; while (t < 1 && ice(t) < st) t += 0.02; l.push([bx, by, sx * L, sy * L, w, t * d + rnd() * 0.05, (0.30 + 0.34 * L) * (S.quick ? 0.6 : 1), rnd()]);
    }
    l.sort((p, q) => p[1] - q[1]); S.spires.fill(0); l.forEach((q, i) => S.spires.set(q, i * 8));
  }
  function go(p) { S.ph = p; S.pt = 0; }
  function moment(hands) {
    S.pt += DT; const q = S.quick, glassHand = hands.find((h) => h.role === 'glass');
    if (S.ph === PH.brew) { S.hush = Math.max(0, S.hush - DT * 2); if (S.lev >= 0.8999) { go(PH.hush); emit('hush'); } return; }
    if (S.ph === PH.hush) { S.hush = Math.min(1, S.hush + DT / 0.7); S.e = Math.max(0.02, S.e - DT * 1.5); if (S.pt > 0.7 && glassHand) seed(glassHand.gx, glassHand.gy); else if (S.pt > 2.6) seed(S.dropX || 0, S.ys + 0.03); return; }
    S.hush = Math.min(1, S.hush + DT * 2); S.e = 0.02; const s0 = S.sT; S.sT += DT; for (let o = 0; o < S.spires.length; o += 8) if (S.spires[o + 4] && S.spires[o + 5] > s0 && S.spires[o + 5] <= S.sT) emit('spire', Math.hypot(S.spires[o + 2], S.spires[o + 3]), S.spires[o]);
    if (S.ph === PH.freeze) { S.froth = Math.max(0, S.froth - DT * 3); const d = q ? 0.5 : 0.9, t = Math.min(1, S.pt / d); S.T = ice(t); if (S.pt >= d) { S.T = 9; go(PH.still); emit('still'); } }
    else if (S.ph === PH.still) { if (S.pt > (q ? 0.35 : 1.5) && (!glassHand || S.pt > 5)) { go(PH.shrink); emit('shrink'); } }
    else if (S.ph === PH.shrink) { const t = Math.min(1, S.pt / (q ? 0.6 : 0.9)); S.ball = t * t * (3 - 2 * t); if (t >= 1) { go(PH.drop); emit('stone'); } }
    else if (S.ph === PH.drop) { if (S.pt > (q ? 0.06 : 0.45)) { go(PH.hop); emit('hop2'); } }
    else if (S.ph === PH.hop && S.pt > (q ? 0.5 : 0.7)) { emit('land'); fresh(S.ground); }
  }
  /** What the stone keeps of the picture: 48 x 48, u v and which colour. */
  function imprint(K = 48) {
    const d = new Uint8Array(K * K * 3);
    for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) { const i = from[Math.floor((y + 0.5) / K * N) * N + Math.floor((x + 0.5) / K * N)], o = (y * K + x) * 3; d[o] = Math.round(u[i] * 15); d[o + 1] = Math.round(Math.min(1, v[i]) * 31); d[o + 2] = eraG[era[i]]; }
    return d;
  }
  function restore(d, K, crests) {                       // the other way: a kept picture back into the glass
    const base = now; now = (now + 5) & 255; for (let k = 0; k < 5; k++) { const e = (base + 1 + k) & 255; eraG[e] = k; eraC[e] = crests[k]; if (k === S.ground) now = e; }
    const at = (x, y, j) => d[(clamp(y, 0, K - 1) * K + clamp(x, 0, K - 1)) * 3 + j];
    for (let i = 0; i < N2; i++) {
      const x = ((i % N) + 0.5) / N * K - 0.5, y = (Math.floor(i / N) + 0.5) / N * K - 0.5, X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, get = (j) => mix(mix(at(X, Y, j), at(X + 1, Y, j), a), mix(at(X, Y + 1, j), at(X + 1, Y + 1, j), a), b);
      era[i] = (base + 1 + at(Math.round(x), Math.round(y), 2)) & 255; if (inside[i]) { u[i] = get(0) / 15; v[i] = get(1) / 31; }
    }
  }
  function fresh(rest) {                                 // a splash of the last colour is left
    S.lev = 0.3; rows = -1; level(); S.ground = rest; S.crest = 5; now = (now + 1) & 255; eraG[now] = rest; eraC[now] = 5; era.fill(now); u.fill(0); v.fill(0); lit.fill(0); S.amt.fill(0); S.all.fill(0); S.p.fill(0); S.amt[rest] = 0.06; S.ord = [rest]; S.p[rest] = 0.5; S.since = 0; S.e = 0.5;
    for (const b of blobs) b.on = false; feed = null; for (let o = 0; o < loose.length; o += LS) if (loose[o + 7] === 0) loose[o + 6] = 0; fx.fill(0); fy.fill(0); fast = 0; S.T = 0; S.ball = 0; S.froth = 0; S.hush = 0.4; S.dropX = 0; go(PH.brew); S.rip = 1; S.ripX = 0; dab(-0.2, 0.6, 3, 1); S.cut = S.t + 0.42;
  }

  let turnover = 0;
  function tick(hands) {
    S.t += DT; if (S.cut && S.t > S.cut) { S.cut = 0; dab(0.12, 0.6, 6, 0); } let two = 0; for (let k = 0; k < 5; k++) if (S.pouring[k] >= S.t - 0.1) two++; S.two = two > 1 ? two / 1.5 : 1;
    moment(hands); rules(hands);
    if (S.ph < PH.still) {
      turnover += S.ph === PH.freeze ? 4 : 4 * (S.ph === PH.hush ? Math.max(0, 0.35 - S.hush * 0.35) : 0.10 + 0.9 * smooth(0.12, 0.6, S.e)) * (calm ? 0.6 : 1); while (turnover >= 1) { turnover--; react(S.ph === PH.freeze ? S.T : -1); }
      if (S.ph < PH.freeze) heal(); if (S.ph < PH.freeze) stream(S.hush > 0 ? 0.9 : 0.986);
    }
    bits(); balls(); foam(hands); fog(hands);
    S.vt += -S.tilt * 0.9 - S.vt * 0.05; S.tilt += S.vt * DT; S.rip *= 0.965;
  }
  /** Runs the rings forward, unseen. */
  function ripen(n, hearts = [[-0.25, 0.5]]) { for (let i = 0; i < n; i++) { if (i % 45 === 0) for (const h of hearts) dab(h[0], h[1], 3, 1); for (let q = 0; q < 4; q++) react(-1); } }
  eraG[0] = SOAP; eraC[0] = 5; S.amt[SOAP] = 0.06; S.p[SOAP] = 1; S.ord = [SOAP]; level();
  for (const [k, get] of Object.entries({ u: () => u, v: () => v, lit: () => lit, era: () => era })) Object.defineProperty(S, k, { get });   // they change places all the time
  return Object.assign(S, { tick, pour, dab, into, ring, seed, tear, puff, put, fresh, ripen, imprint, restore, level, light, push, eraG, eraC, from, inside, loose, blobs, fo, puffs,
    setEra(g, c) { S.ground = g; S.crest = c; now = (now + 1) & 255; eraG[now] = g; eraC[now] = c; era.fill(now); } });
}
