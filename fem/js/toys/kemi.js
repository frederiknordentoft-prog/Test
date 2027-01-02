// Kemi: a round flask, five bottles, and what happens when they meet. Hold a bottle and it pours; a finger on the glass is warm.
// When the flask is full everything falls silent, until a touch turns it to crystal and the crystal to a stone, with the picture she froze in it.
// kemi-brew.js knows what the stuffs do. This file has the hands, the bottles, the sound and the picture. Glass units as there.
import { makeBrew, FIZZ, SOAP, COLD, GLOW, OIL, N, LIP, TABLE, RL, PH, FOAM, FOG, LOOSE, LS, glass } from './kemi-brew.js';
import * as G from './kemi-glsl.js';

const STEP = 1 / 60, DOTS = FOAM * 2 + FOG * 2 + LOOSE + 400, DF = 12, SEG = 22, K48 = 48, GEM = 0.17, FULL = 7;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lin = (c) => c.map((v) => v ** 2.2);
const TONES = [2, 0, -3, 4, -5], TALL = [1.02, 0.90, 0.80, 0.82, 0.96], CREAM = [1, 0.86, 0.68], WHITE = [1, 1, 1];
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

let able = 2;                                             // pixel density this iPad was found to manage, kept between visits
function create(host, ctx) {
  const snd = ctx.snd, note = snd.note, calm = !!ctx.calm, rnd = Math.random, sat = [1, 4, 3, 2, 0].map((i) => hex(ctx.colors[i])), pal = sat.map(lin);
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;background:#1B0E18';
  host.appendChild(canvas);
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) { canvas.remove(); throw new Error('kemi: no WebGL2'); }

  /* ---- layout ---- */
  let w = 1, h = 1, R = 174, cx = 590, cy = 474, dpr = 1, quality = able, left = 0, top = 0, BS = 1, tray = 1.66, zone = 90;
  const bottles = [FIZZ, SOAP, COLD, GLOW, OIL].map((k) => ({ k, bx: 0, by: 0, dock: 0, side: k < 3 ? 1 : -1, sd: k < 3 ? 1 : -1, by0: 0, H: TALL[k], f: null, gulp: 0, t0: -9, t1: -9, run: false, fill: 1, lift: 0, glow: 0, dx: 0, up: 0, x: 0, y: 0, a: 0, mx: 0, my: 0, land: 0, swell: 0, ghost: 0, nod: 0, drop: 0, slot: 0, close: 0, was: 0, bead: 0, dry: 0 }));
  function layout() {
    w = host.clientWidth || 1; h = host.clientHeight || 1; const wide = w >= h, phone = !wide && w < 560; let foot; 
    if (wide) { R = Math.min(0.150 * w, 0.212 * h); cx = 0.5 * w; cy = 0.578 * h; foot = cy + 1.36 * R; BS = 1; tray = 1.66; zone = 0.58 * R; }
    else if (phone) { R = Math.min(0.29 * w, 0.14 * h); cx = 0.5 * w; cy = 0.375 * h; foot = 0.735 * h; BS = Math.min(1.08, 0.17 * w / (0.46 * R)); tray = (0.86 * h - cy) / R; zone = 0.195 * w; }
    else { R = Math.min(0.275 * w, 0.175 * h); cx = 0.5 * w; cy = 0.42 * h; foot = 0.83 * h; BS = Math.min(1, 0.155 * w / (0.46 * R)); tray = (0.915 * h - cy) / R; zone = 0.19 * w; }
    brew.sky = (10 - cy) / R; bottles.forEach((b, i) => { const x = wide ? cx + R * [-2.78, -2.20, -1.62, 1.62, 2.20][i] : phone ? w * (0.11 + 0.195 * i) : w * (0.12 + 0.19 * i); b.bx = (x - cx) / R; b.by = (foot - cy) / R + (i % 2 ? 0.035 : 0); b.H = TALL[b.k] * (phone ? 0.95 : 1); });
  }

  /* ---- sound: every stuff is a voice, every mixture a chord ---- */
  let air = null, clock = 0; const gate = {};
  const pan = (x) => clamp(x * R / w * 1.5, -0.7, 0.7), may = (k, s = 0.08) => { if (clock < (gate[k] || 0)) return false; gate[k] = clock + s; return true; };
  const voices = () => { if (!air && snd.raw()) air = { pour: snd.hiss({ q: 0.8, freq: 2400 }), brew: snd.hiss({ q: 1.2, freq: 600 }), wind: snd.hiss({ q: 0.9, freq: 420 }), pad: snd.pad([note(-10), note(-8), note(-5), note(-3)]), sing: 0, wv: 0, pv: 0, bv: 0, pd: 0 }; };
  function hush() { if (air) { air.pour.set(0); air.brew.set(0); air.wind.set(0); air.pad.set(0, 0); air.wv = air.pv = air.bv = air.pd = 0; } }
  const QUIET = new Set(['kiss', 'merge', 'burst', 'fizz', 'knock', 'hop', 'split']); let runT = 0, runN = 0;
  function emit(name, a, b, c) {
    if (muted || (QUIET.has(name) && brew.ph === PH.brew && brew.e < 0.19)) return;         // at rest it is silent, whatever still drifts
    if (name === 'turn') { snd.glass(note(TONES[a]), 0.5, pan(b)); snd.glass(note(TONES[a] + 5), 0.18, pan(b)); }
    else if (name === 'wall') { const v = smooth(0.16, 0.5, brew.e); if (v > 0.05) snd.glass(note(TONES[brew.crest === 5 ? brew.ground : brew.crest] + 5), 0.26 * v, pan(a)); }
    else if (name === 'heart') { if (may('heart', 0.2)) { snd.glass(note(6 - Math.round(8 * brew.lev)), heartN++ ? 0.5 : 0.7, pan(a)); if (air) air.pd = Math.max(air.pd, 0.95); } }
    else if (name === 'beat') { if (may('beat', 0.5)) snd.glass(note(TONES[brew.ord[(rnd() * brew.ord.length) | 0]]), 0.26, pan(a)); }
    else if (name === 'fizz') { if (may('fizz', 0.07) && rnd() < 0.4) snd.tick(0.28 + b * 9, 2200 + rnd() * 1600); }
    else if (name === 'spark') { if (may('spark', 0.11)) snd.glass(note(9 - Math.floor(rnd() * 6)), 0.26, pan(a)); }
    else if (name === 'hop') { if (may('hop', 0.09)) snd.glass(note(5 - Math.floor(rnd() * 5)), 0.13, pan(a)); }
    else if (name === 'burst') { if (b > 0.05) { if (may('bloop', 0.16)) snd.bloop(300 + 12 / b, 0.24, pan(a)); } else if (may('burst', 0.05)) snd.tick(0.26 + rnd() * 0.2, 1500 + rnd() * 1500); }
    else if (name === 'kiss') { if (may('kiss', 0.14)) snd.bloop(78 / Math.max(a, 0.08) * (brew.p[GLOW] > 0.5 ? 0.35 : 0.5), 0.36, pan(b)); }
    else if (name === 'merge') { if (may('merge', 0.1)) snd.bloop(60 / a * 0.55, 0.4, pan(b)); }
    else if (name === 'neck') { if (may('neck')) snd.bloop(190 + rnd() * 40, 0.2, pan(b)); }
    else if (name === 'leap') { if (may('leap', 0.12)) snd.bloop(36 / Math.max(a, 0.08), 0.5, pan(b)); }
    else if (name === 'plop') { if (may('plop', 0.12)) { snd.bloop(22 / Math.max(a, 0.08), 0.62, pan(b)); snd.tick(0.3, 2600); } }
    else if (name === 'spire') { if (may('spire', 0.06)) snd.glass(note(13 - Math.round(7 * Math.min(1, a))), 0.5, pan(b * 2)); }
    else if (name === 'split') { for (let i = 0; i < 3; i++) if (may('split' + i, 0.3)) snd.bloop(300 + i * 130 + rnd() * 60, 0.16, pan(a)); }
    else if (name === 'knock') { if (may('knock', 0.06)) snd.wood(520 * 0.12 / Math.max(b === undefined ? 0.1 : c, 0.03) * 0.6 + 200, clamp(a * 0.9, 0.08, 0.5), pan(b)); }
    else if (name === 'ring') { if (may('ring', 0.2)) snd.whoosh(0.34, 0.7, true); }
    else if (name === 'moon') { snd.bell(note(-5), 0.4); snd.bell(note(2), 0.22, 0, 0.25); }
    else if (name === 'tear') { snd.thud(0.22, 150); snd.whoosh(0.55, 1.1, false); if (b) snd.glass(note(7), 0.3); }
    else if (name === 'freeze') { runT = 0; runN = 0; hush(); bakeGrains = true; }
    else if (name === 'still') { stillBell = brew.quick ? 0.05 : 0.25; }
    else if (name === 'shrink') { snd.whoosh(1.6, 0.9, false); if (air) air.pd = 1; }
    else if (name === 'stone') newStone();
    else if (name === 'hop2') { snd.whoosh(1.1, 0.5, true); }
    else if (name === 'land') landed();
  }
  let heartN = 0, stillBell = 0, bakeGrains = false, muted = true;
  function listen() {                                     // the long voices, 20 times a second
    if (!air) return; let fl = 0, hz = 2000, q = 0, br = 0, sing = 0, wind = 0, held = false, fast = 0;
    for (const b of bottles) if (b.run && b.swell > 0.05 && brew.ph === PH.brew) { const v = [0.62, 0.85, 0.95, 0.0, 0.8][b.k] * b.swell; if (v > q) { q = v; hz = [4200, 620, 330, 800, 300][b.k]; } fl += v; }
    for (const f of fingers) { if (f.role === 'air' && f.hold > 0.05) wind = 0.42, br = Math.max(br, 0.80 + 0.2 * Math.min(1, Math.hypot(f.gvx, f.gvy) / 3)); if (f.role === 'wall') { sing = 1; br = Math.max(br, brew.mist * 0.25); } if (f.role === 'glass') { held = true; fast = Math.max(fast, Math.hypot(f.gvx, f.gvy)); } }
    const e = smooth(0.13, 0.7, brew.e) * (1 - brew.hush), [F, So, C, Gl, O] = brew.p, live = brew.ph === PH.brew ? 1 : 0;
    air.pour.set(Math.min(1, fl) * live * (0.9 + 0.2 * rnd()), hz * (0.85 + 0.35 * brew.lev));
    const foam = F * So * e * 0.42 + F * (1 - So) * e * 0.22, cut = clamp(fast / 3, 0, 1) * live; air.bv = Math.max(foam, cut * 0.85, O * e * 0.08); air.brew.set(air.bv * live, cut > 0.15 ? 400 + 1000 * cut : 1500 + 900 * F);
    air.wv += (Math.max(br, C * e * (0.28 + 0.30 * F)) * live - air.wv) * 0.2; air.wind.set(air.wv < 0.004 ? 0 : air.wv, 300 + 260 * air.wv + (sing ? 120 : 0));
    const base = held ? 0.72 : 0, glow = Gl * e * (0.38 + 0.4 * cut), d = brew.dome, dome = d.r > 0.1 && !d.pop ? 0.25 + 0.7 * d.r : 0;
    air.pd += (Math.max(base, glow, dome, sing * 0.75, wind, brew.ph === PH.shrink ? 1 - brew.ball : 0) * (live || brew.ph === PH.shrink ? 1 : 0) - air.pd) * 0.18; air.pad.set(air.pd < 0.01 ? 0 : air.pd, 0.12 + 0.30 * cut + 0.18 * Gl + 0.25 * (d.r || 0) + 0.2 * sing);
    for (const b of bottles) if (b.run && b.k >= GLOW) air.pd = Math.max(air.pd, (b.k === OIL ? 0.95 : 0.7) * b.swell * live);
    if (sing && may('sing', 0.5)) snd.glass(note(3 - Math.round(7 * brew.lev)), 0.42, 0);
  }

  const brew = makeBrew(emit, calm);

  /* ---- hands ---- */
  const fingers = []; let touched = false, idle = 0, over = -1, dead = false, down = 0;
  const find = (id) => fingers.find((f) => f.id === id);
  const inLiquid = (x, y) => glass(Math.abs(x), y) < 0.10 && y > brew.ys - 0.05;
  function place(f) { f.role = inLiquid(f.gx, f.gy) || ((brew.ph === PH.hush || brew.ph === PH.still || brew.ph === PH.freeze) && glass(Math.abs(f.gx), f.gy) < 0.1) ? 'glass' : glass(Math.abs(f.gx), f.gy) < 0.06 && f.gy > LIP - 0.04 ? 'wall' : 'air'; }
  function onDown(e) {
    e.preventDefault(); if (over >= 0 || dead || !raf || find(e.pointerId) || fingers.length >= 10) return;
    snd.unlock(); voices(); try { canvas.setPointerCapture(e.pointerId); } catch {}
    const x = e.clientX - left, y = e.clientY - top, X = (x - cx) / R, Y = (y - cy) / R;
    const f = { id: e.pointerId, touch: e.pointerType === 'touch', x, y, x0: x, y0: y, gx: X, gy: Y, gvx: 0, gvy: 0, ax: x, ay: y, still: 0, hold: 0, role: 'air', it: null, fresh: true, beat: 0, n: 0 };
    if (!touched) { touched = true; for (const b of bottles) b.ghost = 0; ghost = null; }
    const s = stones.findIndex((q) => !q.gone && Math.hypot(X - q.x, Y - q.y) < Math.max(GEM * 1.12, 20 / R));
    let best = null, m = 1e9; for (const b of bottles) { const d = Math.abs(X - b.bx), up = (b.by - Y), hit = Math.hypot(X - b.x, Y - b.y) < 0.3 || (d < Math.max(zone / 2, 36) / R && up > -0.16 && up < b.H * BS + 24 / R); if (hit && d < m) { m = d; best = b; } }
    if (s >= 0) { f.role = 'stone'; f.it = stones[s]; f.it.glow = 1; f.it.f = f; chord(f.it, 0.3); }
    else if (best && (!best.f || best.f === ghost)) { f.role = 'bottle'; f.it = best; best.f = f; best.gulp = 0.42; best.glow = 1; snd.glass(note(TONES[best.k]), 0.35, pan(best.bx)); }
    else { place(f); heartN = 0; if (f.role === 'air') { snd.tick(0.25, 900); dust(f, 7); } else if (f.role === 'wall') snd.glass(note(3 - Math.round(7 * brew.lev)), 0.4, pan(X)); }
    fingers.push(f);
  }
  function onMove(e) { const f = find(e.pointerId); if (f) { f.x = e.clientX - left; f.y = e.clientY - top; } }
  function release(f) { const i = fingers.indexOf(f); if (i >= 0) fingers.splice(i, 1); if (f.it && f.it.f === f) f.it.f = null; }
  // As in the sand glass: for a touch only a real lift counts, or that no finger is left.
  function onUp(e) { const f = find(e.pointerId); if (f && !(e.type !== 'pointerup' && e.pointerType === 'touch' && down)) release(f); }
  const onStart = (e) => { e.preventDefault(); down = e.targetTouches.length; };
  const onEnd = (e) => { down = e.targetTouches.length; if (!down) for (const f of fingers.slice()) if (f.touch) release(f); };
  const quiet = (e) => e.preventDefault();
  const dust = (f, n) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.28, l = 0.05 + rnd() * 0.28; brew.put(f.gx + Math.cos(a) * l, f.gy + Math.sin(a) * l, -f.gx * 0.10 + (rnd() - 0.5) * 0.15 + f.gvx * 0.2, (-0.5 - f.gy) * 0.08 + (rnd() - 0.5) * 0.15 + f.gvy * 0.2, 0.005 + rnd() * rnd() * 0.012, 2.2 + rnd() * 1.6, 3, 0); } };
  function hand(f) {
    const X = f.gx, Y = f.gy, tx = (f.x - cx) / R, ty = (f.y - cy) / R; f.gx += (tx - X) * 0.6; f.gy += (ty - Y) * 0.6;
    f.gvx += ((f.gx - X) / STEP - f.gvx) * 0.4; f.gvy += ((f.gy - Y) / STEP - f.gvy) * 0.4; f.hold += STEP;
    // A child's finger trembles: it counts as still until it gets away from an anchor that follows it slowly.
    const d = Math.hypot(f.x - f.ax, f.y - f.ay); if (d > 12) { f.still = 0; f.ax += (f.x - f.ax) * 0.25; f.ay += (f.y - f.ay) * 0.25; } else { f.still += STEP; f.ax += (f.x - f.ax) * 0.03; f.ay += (f.y - f.ay) * 0.03; if (f.hold > 0.05) { f.gvx *= 0.7; f.gvy *= 0.7; } }
    if (f.role === 'bottle' || f.role === 'stone') return;
    const was = f.role; place(f); if (was !== f.role) { f.beat = 0.3; f.still = 0; }
    f.beatW = (f.beatW || 0.35) - STEP;
    if (f.role === 'wall') { if (f.beatW <= 0) { f.beatW = 0.9; if (brew.mist > 0.25) brew.ring(f.gx * 0.3, LIP - 0.08, 0.26, 0.8); } }
    else if (f.role === 'air' && f.beatW <= 0) { f.beatW = 0.16; dust(f, 1 + (rnd() < 0.5 ? 1 : 0)); }
  }

  /* ---- bottles: lift, swing to the mouth, tip, pour ---- */
  const GRAV = 15, WIDTH = [0.034, 0.062, 0.085, 0.036, 0.060];
  const foamTop = () => { let y = LIP; const q = brew.fo; for (let i = 0; i < q.n; i += 3) if (q.y[i] < y && Math.abs(q.x[i]) < 0.35) y = q.y[i]; if (brew.dome.r > 0.1 && !brew.dome.free) y = Math.min(y, brew.dome.y - brew.dome.r); return y; };
  let high = LIP;
  function moveBottles() {
    high += (foamTop() - high) * 0.06; const busy = (b, s) => bottles.filter((q) => q !== b && q.was && q.side === s);
    for (const b of bottles) {
      const on = !!b.f || b.gulp > 0 || b.ghost > 0, was = b.dock; if (b.ghost > 0) b.ghost -= STEP;
      if (on && !b.was && b.dock < 0.5) {                  // it pours from the side with more room, in the first free place there
        const own = b.k < 3 ? 1 : -1; b.side = busy(b, own).length > busy(b, -own).length ? -own : own; if (b.dock < 0.02) b.sd = b.side;
        const taken = busy(b, b.side).map((q) => q.slot); b.slot = 0; while (taken.includes(b.slot)) b.slot++; b.start = clock;
      } b.was = on; b.sd += (b.side - b.sd) * 0.14; b.close += ((b.slot || busy(b, b.side).length ? 1 : 0) - b.close) * 0.10;
      b.dock = clamp(b.dock + (on && clock - b.start > 0.05 ? STEP / 0.27 : -STEP / 0.36), 0, 1); if (was > 0 && !b.dock) { snd.wood(420, 0.3, pan(b.bx)); b.nod = 0.03; }
      b.glow += ((on ? 0.55 : 0) - b.glow) * (on ? 0.3 : 0.08); b.lift += ((on ? 8 / R : 0) - b.lift) * 0.35;
      if (b.f) { const ex = (b.f.x - b.f.x0) / R, ey = (b.f.y - b.f.y0) / R; b.dx += (clamp(ex * 0.35, -0.26, 0.26) - b.dx) * 0.25; b.up += (clamp(-ey * 0.35, -0.10, 0.40) - b.up) * 0.2; } else { b.dx *= 0.9; b.up *= 0.9; }
      // the mouth stays clear of foam and dome, and the whole bottle under the pearls that are the clock
      const s = b.sd, wob = b.run ? Math.sin(clock * 28) * 0.022 * b.swell : 0, ang = 1.83 - b.close * 0.27 + wob, len = b.H * BS, edge = Math.max(0, -len * Math.cos(ang)) + 0.23 * BS;
      const roof = (92 - cy) / R + edge, my = Math.max(Math.min(LIP - 0.40, high - 0.15) - b.up - b.slot * 0.42, roof), mx = clamp(-s * (0.34 + b.slot * 0.10) + b.dx, -0.60, 0.60);
      const t = smooth(0, 1, b.dock), turn = smooth(0.35, 1, b.dock), a = s * (ang * turn + (1 - turn) * 0.16 * t) + b.nod * Math.sin(clock * 40); b.nod *= 0.9;
      const fx = mx - len * Math.sin(s * ang), fy = my + len * Math.cos(s * ang), arc = Math.sin(Math.PI * t) * 0.35;
      b.x = mix(b.bx, fx, t) - s * arc * 0.5; b.y = mix(b.by - b.lift, fy, t) - arc * 0.3; b.a = a; b.mx = b.x + len * Math.sin(a); b.my = b.y - len * Math.cos(a); if (b.run || !b.sy) { b.sx = b.mx; b.sy = b.my; }   // a stream let go falls from where it was
      // the stream
      const go = brew.ph === PH.brew && b.dock > 0.96 && Math.abs(b.sd) > 0.94 && on && brew.lev < 0.9;
      if (go && !b.run) { b.run = true; b.t0 = clock; b.t1 = 1e9; b.swell = 0; } if (!go && b.run) { b.run = false; b.t1 = clock; b.dry = 2; }
      if (b.run) { b.swell = Math.min(1, b.swell + STEP / 0.8 + (b.swell < 0.35 ? 0.06 : 0)); b.fill = Math.max(0.42, b.fill - STEP * 0.07); } else b.fill = Math.min(1, b.fill + STEP * (b.dock < 0.05 ? 0.25 : 0));
      if (b.gulp > 0 && (b.run || brew.ph !== PH.brew)) b.gulp -= STEP; if (!b.f && b.gulp > 0 && b.gulp < STEP * 1.5) b.gulp = 0;
      fall(b);
    }
    // a full glass: what is held hangs with a growing drop at its mouth, and that drop may be what sets it off
    if (brew.ph === PH.hush) { const b = bottles.find((q) => q.dock > 0.9 && q.f); if (b) { b.drop = Math.min(1, b.drop + STEP / 1.2); if (b.drop >= 1 && brew.pt > 1.2) { const y = b.my + 0.5 * GRAV * (b.ft = (b.ft || 0) + STEP) ** 2; if (y > brew.ys) { brew.seed(b.mx, brew.ys + 0.03); b.drop = 0; b.ft = 0; } } } } else for (const b of bottles) { b.drop = 0; b.ft = 0; }
  }
  const VX = 0.62, VY = 0.40, TAU = (b) => { const y = Math.max(0.05, brew.ys + 0.02 - brew.froth * 0.85 - b.sy); return (-VY + Math.sqrt(VY * VY + 2 * GRAV * y)) / GRAV; };
  function fall(b) {
    b.land = b.sx + b.side * VX * TAU(b); const tau = TAU(b), head = clock - b.t0, tail = Math.max(0, clock - b.t1);
    if (head > tau && tail < tau && b.t1 > b.t0) {
      const pulse = 0.85 + 0.3 * Math.sin(clock * 28), x = clamp(b.land, -0.43, 0.43); if (!brew.pour(b.k, x, b.swell * (b.run ? 1 : 0.5), b.k === SOAP ? 0.8 : 1)) return;
      b.beat = (b.beat || 0) - STEP; if (b.beat <= 0) { b.beat = 0.52; const q = brew.into(x, brew.ys + 0.12); if (b.k !== OIL) brew.dab(q[0], q[1], 3, 1); }
      if (b.k === GLOW) { b.bead -= STEP; if (b.bead <= 0) { b.bead = 0.2; snd.glass(note(4 + [0, 2, 1, 3][(clock * 5 | 0) % 4]), 0.55, pan(x)); } }
      else if (may('glug' + b.k, 0.23)) snd.bloop((b.k === OIL ? 150 : 260) + (b.k === OIL ? 70 : 260) * (brew.lev - 0.3) / 0.6 + rnd() * 14, [0.36, 0.66, 0.42, 0, 0.62][b.k] * (0.5 + 0.5 * b.swell), pan(x));
      if (b.k !== COLD && rnd() < 0.20 * pulse * b.swell) brew.put(x, brew.ys - 0.01, (rnd() - 0.5) * 0.7, -0.7 - rnd() * 0.9, 0.006 + rnd() * 0.009, 1, 2, b.k);
      if (rnd() < 0.25 && b.k !== OIL) { const q = brew.into(x + (rnd() - 0.5) * 0.1, brew.ys + 0.1 + rnd() * 0.15); brew.put(q[0], q[1], 0, 0.6, 0.004 + rnd() * 0.008, 4, 0, b.k); }
    }
  }

  /* ---- stones ---- */
  const stones = [];                                      // { a, c, s, u8, eyes, x, y, glow, f, slot }
  const home = (i) => [(i - 3) * 0.37, tray - 0.075], chordOf = (q) => [4, 3, 0, 1, 2].filter((k) => q.a[k] > 0.04);
  let queue = [], flying = null, rest = SOAP;
  function chord(q, v, gap = 0.09) { chordOf(q).forEach((k, i) => queue.push([clock + i * gap, () => snd.glass(note(TONES[k]), v, pan(q.x))])); }
  function eyes() { const l = brew.blobs.filter((b) => b.on).sort((a, b) => b.r - a.r).slice(0, 14); return l.map((b) => [b.x, b.y, Math.max(b.r, 0.045)].map((v) => Math.round(v * 100) / 100)); }
  function made() {                                       // the stone that the frozen glass is about to be
    let m = 0; for (const v of brew.all) m = Math.max(m, v); const a = Array.from(brew.all, (v) => (m ? v / m : 0)); if (m === 0) a[brew.ground] = 1;
    return { a, c: [brew.ground, brew.crest], s: Math.floor(rnd() * 1e6), u8: brew.imprint(), eyes: eyes(), x: 0, y: RL - GEM, glow: 0, f: null, at: 0, cell: -1 };
  }
  function newStone() {
    flying = made(); stones.push(flying); bakeStone(flying); flying.gone = true;
    snd.glass(note(1), 0.8); snd.glass(note(8), 0.35);
  }
  function landed() {
    if (!flying) return; const q = flying; flying = null; q.gone = false; snd.wood(700, 0.35, pan(q.x)); chord(q, 0.3, 0.12); q.glow = 0.9; rest = brew.ground;
    if (stones.length > FULL) { const o = stones.splice(Math.max(0, stones.findIndex((s) => !s.f)), 1)[0]; o.gone = true; o.at = 0; old = o; for (let i = 0; i < 6; i++) queue.push([clock + 0.06 + i * 0.04, () => snd.wood(900 - 40 * i, 0.16, 0)]); }
  }
  let old = null;
  function moveStones() {
    for (let i = 0; i < stones.length; i++) {
      const q = stones[i], [hx, hy] = home(Math.min(i, FULL - 1 + (flying ? 0 : 0)));
      if (q === flying) { if (brew.ph === PH.hop) { const t = smooth(0, 1, brew.pt / (brew.quick ? 0.5 : 0.7)), e = 1 - t, tx = home(Math.min(stones.length - 1, FULL - 1))[0], f = stones.length > FULL ? tx + 0.0 : tx; q.x = 2 * e * t * f * 0.45 + t * t * f; q.y = e * e * (RL - GEM) + 2 * e * t * -4.1 + t * t * hy; } continue; }
      const up = q.f && q.f.hold > 0.25 && brew.ph === PH.brew; q.up = clamp((q.up || 0) + (up ? STEP / 0.4 : -STEP / 0.45), 0, 1); const t = smooth(0, 1, q.up), ty = Math.min(LIP - 0.50, high - 0.3);
      if (q.hx === undefined) q.hx = hx; q.hx += (hx - q.hx) * 0.16; q.x = mix(q.hx, 0.02, t); q.y = mix(hy, ty, t) - Math.sin(Math.PI * t) * 0.25; q.glow += ((q.f ? 0.9 : 0) - q.glow) * (q.f ? 0.3 : 0.035);
      if (q.up > 0.98 && q.f) shed(q); else q.shed = 0;
    }
    if (old) { const q = old, t = (q.at += STEP) / 0.9; if (t < 1) { const e = 1 - t, a = home(0)[0] - 0.2; q.x = e * e * a + 2 * e * t * a * 1.1; q.y = e * e * home(0)[1] + 2 * e * t * -4.3 + t * t * (brew.ys + 0.1); } else { const k = q.c[0]; snd.bloop(300, 0.4); old = null; if (k !== brew.ground && k !== OIL) brew.pour(k, 0, 1); brew.rip = 1; for (let i = 0; i < 9; i++) brew.put(0, brew.ys, (rnd() - 0.5) * 0.9, -1 - rnd(), 0.008 + rnd() * 0.008, 1, 2, k); } }
  }
  /** A held stone is a bottle with a whole mixture in it. */
  function shed(q) {
    q.shed = (q.shed || 0) + STEP; if (q.shed < 0.35) return; const l = chordOf(q).filter((k) => k !== q.c[0] && k !== q.c[1]); if (q.c[1] < 5) l.push(q.c[1]); l.push(q.c[0]);
    const i = Math.min(l.length - 1, Math.floor((q.shed - 0.35) / 0.4)), k = l[i]; q.k = k; brew.pour(k, 0.02, 0.8, 0.7); q.beat = (q.beat || 0) - STEP; if (q.beat <= 0) { q.beat = 0.52; const p = brew.into(0.02, brew.ys + 0.12); brew.dab(p[0], p[1], 3, 1); } if (may('glug', 0.24)) snd.bloop(300 + 260 * (brew.lev - 0.3) / 0.6, 0.15);
  }

  /* ---- nobody touches it: a bottle shows how, and then a warm finger that is not there ---- */
  let ghost = null, sent = -1, whole = false;
  function demo() {
    idle += STEP; if (idle < 2.5 || whole) return;       // a kept brew is hers: nobody pours in it
    const t = (idle - 2.5) % 7, n = Math.floor((idle - 2.5) / 7); if (n > 3) return;
    if (t < 0.1 && sent < n) { sent = n; bottles[n % 2 ? SOAP : FIZZ].ghost = 1.15; }
    if (t > 2.9 && t < 4.6) { if (!ghost) ghost = { gx: -0.28, gy: 0.5, gvx: 0, gvy: 0, still: 1, role: 'glass', fresh: true, beat: 0, hold: 0 }; } else ghost = null;
  }

  /* ---- time ---- */
  const hands = []; let ticks = 0, lamp = 1, warmth = 0, rim = 0, sing = 0, handK = 0, handX = 0, handY = 0, time = rnd() * 50, gone = 0, done = null, doneTimer = 0, ended = null;
  function tick() {
    for (let j = 0; j < 3; j++) { GR[j] += (pal[brew.ground][j] - GR[j]) * 0.06; FC[j] += (pal[brew.foamK][j] - FC[j]) * 0.05; }
    let far = 0; for (let j = 0; j < 3; j++) far = Math.max(far, Math.abs(pal[brew.foamK][j] - FC[j])); far = Math.min(0.75, far * 2.2); for (let j = 0; j < 3; j++) FS[j] = mix(FC[j], 0.85 - 0.06 * j, far);      // one colour becomes another by way of white, not grey
    clock += STEP; time += STEP; for (let i = 0; i < fingers.length; i++) hand(fingers[i]); if (!touched && over < 0) demo();
    hands.length = 0; for (const f of fingers) if (f.role !== 'bottle' && f.role !== 'stone') hands.push(f); if (ghost) hands.push(ghost);
    moveBottles(); brew.tick(hands); moveStones(); for (const f of hands) f.fresh = false;
    const g = hands.find((f) => f.role === 'glass'), wl = hands.some((f) => f.role === 'wall'); if (g) { handX = g.gx; handY = g.gy; } handK += ((g ? 1 : 0) - handK) * (g ? 0.5 : 0.08); sing += ((wl ? 1 : 0) - sing) * 0.15;
    const ph = brew.ph, aim = ph === PH.hush ? 0.45 : ph === PH.freeze ? 0.8 : ph >= PH.still ? 1.1 : 1 - (0.48 * brew.p[GLOW] + 0.10 * brew.p[GLOW] * brew.p[SOAP]) - 0.08 * brew.p[COLD] * brew.p[OIL]; lamp += ((over >= 0 && ph === PH.brew ? 1 : aim) - lamp) * (calm ? 0.02 : ph > PH.hush ? 0.10 : 0.045);
    // the cold is always smoking a little
    const c = bottles[COLD]; if (brew.ph < PH.freeze && rnd() < 0.055 && c.dock < 0.5) { const s = rnd() < 0.5 ? -1 : 1; brew.puff(c.mx + s * 0.12 * BS, c.my - 0.03, s * 0.13, 0.05, 0.075, 0.30, 1.9, 1, 0, -c.by); }
    if (ph === PH.freeze) { runT += STEP; const n = Math.floor(runT / (brew.quick ? 0.036 : 0.064)); while (runN < n && runN < 14) { snd.glass(note(runN - 2), 0.45 + 0.03 * runN, pan(mix(brew.seedX, runN % 2 ? 0.9 : -0.9, runN / 14))); runN++; } }
    if (stillBell > 0 && (stillBell -= STEP) <= 0) { let k = brew.ground; if (brew.all[OIL] > 0) k = OIL; else if (brew.all[COLD] > 0) k = COLD; snd.bell(note(TONES[k] - 5), 1); }
    for (let i = 0; i < queue.length; i++) if (clock >= queue[i][0]) { const q = queue.splice(i--, 1)[0]; q[1](); }
    if (over >= 0) ending(); if (++ticks % 3 === 0) listen();
  }
  function ending() {
    over += STEP; const busy = brew.ph !== PH.brew || flying; warmth += ((busy ? 0.25 : 1) - warmth) * 0.03;
    if (!busy && gone === 0) { gone = clock; stones.forEach((q, i) => queue.push([clock + 0.15 + i * 0.13, () => { q.glow = 1; snd.glass(note(TONES[q.c[0]]), 0.28, pan(q.x)); }])); }
    if (over > 2.3 && !busy) settle();
  }
  function settle() { clearTimeout(doneTimer); if (done) { hush(); const d = done; done = null; d(); } }
  function finish() {
    if (ended) return ended; for (const f of fingers.slice()) release(f); for (const b of bottles) b.gulp = b.ghost = 0; ghost = null; hush(); over = 0; brew.quick = true;
    if (brew.ph === PH.brew && brew.since > 0.25) { brew.seed(handK > 0.1 ? handX : 0, handK > 0.1 ? handY : brew.ys + 0.05); } else if (brew.ph === PH.hush) brew.seed(0, brew.ys + 0.05); else snd.bell(note(-3), 0.26);
    return (ended = new Promise((ok) => { done = ok; doneTimer = setTimeout(settle, 2850); if (!raf) settle(); }));
  }

  /* ---- WebGL ---- */
  const dots = new Float32Array(DOTS * DF), pours = new Float32Array(15 * (SEG + 3) * 6 * 8), TA = new Uint8Array(N * N * 4), TB = new Uint8Array(N * N * 4), TC = new Uint8Array(N * N * 4);
  const ground = new Float32Array(N * N * 3), crest = new Float32Array(N * N * 3), LUT = new Float32Array(18), bl = new Float32Array(64), sa = new Float32Array(64), sb = new Float32Array(64), PAL = new Float32Array(pal.flat()), order = new Uint16Array(FOAM), GR = [0, 0, 0], FC = lin(sat[SOAP]), FS = FC.slice();
  for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) LUT[k * 3 + j] = sat[k][j] * 255;
  let D = null, n0 = 0, np = 0, baked = false, frameNo = 0, primed = false;
  function program(vs, fs) {
    const p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s); } gl.linkProgram(p); return { p, u: null };
  }
  function ready(r) {
    if (r.u) return r; const p = r.p; if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('kemi: ' + gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('') + gl.getProgramInfoLog(p));
    r.u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); r.u[k] = gl.getUniformLocation(p, k); } return r;
  }
  function texture(fmt, tw, th, filter = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE, mips = 1) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mips, fmt, tw, th);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips > 1 ? gl.LINEAR_MIPMAP_LINEAR : filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t;
  }
  const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }, one = (l, v) => l && gl.uniform1f(l, v), unit = (l, i) => l && gl.uniform1i(l, i);
  function into(t, tw, th) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? D.fb : null); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, tw, th); }
  // units: 0 noise, 1 room, 2 coloured light, 3 4 5 the liquid, 6 fog | grains | atlas, 7 for making things
  function use(r, x0, y0, x1, y1) {
    const u = ready(r).u; gl.useProgram(r.p); if (u.W) gl.uniform2f(u.W, w, h); if (u.V) gl.uniform4f(u.V, cx, cy, R, 0); if (u.Q) gl.uniform4f(u.Q, x0, y0, x1, y1); one(u.K, dpr); one(u.lamp, lamp); one(u.t, time % 1000);
    unit(u.nz, 0); unit(u.bg, 1); unit(u.li, 2); unit(u.A, 3); unit(u.B, 4); unit(u.C, 5); unit(u.F, 6); unit(u.X, 6); unit(u.S, 6); return u;
  }
  const quad = (n) => (n === undefined ? gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) : n > 0 && gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n));
  const all = (r) => use(r, -cx / R, -cy / R, (w - cx) / R, (h - cy) / R);
  function initGL() {
    if (gl.isContextLost()) return;
    const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'), P = (f) => program(G.BOX_VS, f);
    D = { fb: gl.createFramebuffer(), fmt: half ? gl.RGBA16F : gl.RGBA8, half: !!half, room: P(G.ROOM_FS), screen: P(G.SCREEN_FS), flask: P(G.FLASK_FS), front: P(G.FRONT_FS), bottle: P(G.BOTTLE_FS), fog: P(G.FOG_FS), lay: P(G.LAY_FS), spire: P(G.SPIRE_FS), dome: P(G.DOME_FS), grain: P(G.GRAIN_FS), crystal: P(G.CRYSTAL_FS), stone: P(G.STONE_FS), gem: P(G.GEM_FS), pour: program(G.POUR_VS, G.POUR_FS), dot: program(G.DOT_VS, G.DOT_FS), noise: P(G.NOISE_FS) };
    const qb = gl.createBuffer(); D.vq = gl.createVertexArray(); D.vd = gl.createVertexArray(); D.vp = gl.createVertexArray(); D.bd = gl.createBuffer(); D.bp = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); for (const v of [D.vq, D.vd]) { gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
    gl.bindBuffer(gl.ARRAY_BUFFER, D.bd); gl.bufferData(gl.ARRAY_BUFFER, dots.byteLength, gl.DYNAMIC_DRAW); for (let i = 1; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(D.vp); gl.bindBuffer(gl.ARRAY_BUFFER, D.bp); gl.bufferData(gl.ARRAY_BUFFER, pours.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    D.A = texture(gl.RGBA8, N, N); D.B = texture(gl.RGBA8, N, N); D.C = texture(gl.RGBA8, N, N); D.X = texture(D.fmt, 768, 768); D.S = texture(gl.RGBA8, 1280, 160); D.s = [0, 1, 2].map(() => texture(gl.RGBA8, K48, K48));
    D.noise1 = texture(gl.RGBA8, 256, 256, gl.LINEAR, gl.REPEAT, 6); gl.disable(gl.BLEND); gl.bindVertexArray(D.vq); into(D.noise1, 256, 256); const u = ready(D.noise).u; gl.useProgram(D.noise.p); gl.uniform4f(u.Q, 0, 0, 1, 1); gl.uniform4f(u.V, 0, 0, 1, 0); gl.uniform2f(u.W, 1, 1); quad(); bind(7, D.noise1); gl.generateMipmap(gl.TEXTURE_2D);
    bind(0, D.noise1); for (const k in D) if (D[k]?.p) ready(D[k]); baked = false; primed = false; stones.forEach(bakeStone); if (brew.ph >= PH.freeze) bakeGrains = true;
  }
  function bakeRoom() {
    baked = true; const W = canvas.width, H = canvas.height; for (const k of ['bg', 'li', 'fg', 'f0', 'f1']) if (D[k]) gl.deleteTexture(D[k]);
    D.lw = Math.max(32, Math.round(w / 6)); D.lh = Math.max(32, Math.round(h / 6)); D.fw = Math.max(64, Math.round(w / 3)); D.fh = Math.max(64, Math.round(h / 3)); D.bg = texture(gl.RGBA8, W, H); D.li = texture(D.fmt, D.lw, D.lh); D.fg = texture(D.fmt, D.fw, D.fh); const fk = Math.min(1, 1.1 / dpr); D.cw = Math.round(W * fk); D.ch = Math.round(H * fk); D.f0 = texture(gl.RGBA8, D.cw, D.ch); D.f1 = texture(gl.RGBA8, D.cw, D.ch);
    gl.disable(gl.BLEND); gl.bindVertexArray(D.vq); into(D.bg, W, H); bind(0, D.noise1); const u = all(D.room); gl.uniform4f(u.T, 0, tray, 1.40, 0.37); one(u.port, w < h ? 1 : 0); quad();
  }
  const ings = (u, q) => u.ing && (q ? gl.uniform4f(u.ing, q.a[0], q.a[1], q.a[2], q.a[3]) : gl.uniform4f(u.ing, brew.p[0], brew.p[1], brew.p[2], brew.p[3]));
  function bakeStone(q) {                                 // the frozen picture, small and supersampled, into a free place in the atlas
    if (!D || gl.isContextLost()) return; if (q.cell === undefined || q.cell < 0) { q.cell = 0; while (stones.some((o) => o !== q && o.cell === q.cell) || (old && old !== q && old.cell === q.cell)) q.cell++; }
    const a = new Uint8Array(K48 * K48 * 4).fill(255), b = a.slice(), c = a.slice(); for (let i = 0; i < K48 * K48; i++) { const k = q.u8[i * 3 + 2]; let g = q.c[1]; if (k === q.c[1]) g = q.c[0]; for (let j = 0; j < 3; j++) { a[i * 4 + j] = LUT[k * 3 + j]; c[i * 4 + j] = g === 5 ? LUT[k * 3 + j] * 0.60 + 96 - j * 8 : LUT[g * 3 + j]; } a[i * 4 + 3] = 0; b[i * 4] = q.u8[i * 3] * 17; b[i * 4 + 1] = q.u8[i * 3 + 1] * 255 / 31; }
    [a, b, c].forEach((d, i) => { bind(3 + i, D.s[i]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, K48, K48, gl.RGBA, gl.UNSIGNED_BYTE, d); });
    gl.disable(gl.BLEND); gl.bindVertexArray(D.vq); into(D.S, 1280, 160); gl.viewport(q.cell * 160, 0, 160, 160); bind(0, D.noise1); bind(6, D.X); const u = use(D.stone, -1, -1, 1, 1); gl.uniform4f(u.V, 0.5, 0.5, 0.5, 0); gl.uniform2f(u.W, 1, 1); one(u.lamp, 1); one(u.t, 7); one(u.NN, K48); one(u.px0, 2.12 / 160); one(u.TT, 9); one(u.scl, 1); gl.uniform2f(u.tip, 0, 0); ings(u, q);
    bl.fill(0); q.eyes.forEach((e, i) => bl.set(e, i * 4)); gl.uniform4fv(u.bl, bl); gl.uniform1i(u.nb, q.eyes.length); gl.uniform3fv(u.OILC, pal[OIL]); gl.uniform4f(u.V, 0.5, 0.5, 0.5 / 1.06, 0); gl.uniform4f(u.Q, -1.06, -1.06, 1.06, 1.06); quad();
  }
  function bakeCrystal() { bakeGrains = false; gl.disable(gl.BLEND); gl.bindVertexArray(D.vq); into(D.X, 768, 768); const u = use(D.grain, -1, -1, 1, 1); gl.uniform4f(u.V, 0.5, 0.5, 0.5, 0); gl.uniform2f(u.W, 1, 1); gl.uniform4fv(u.g, brew.grains); one(u.half0, D.half ? 1 : 0); quad(); }

  function dot(x, y, r, kind, c, a, e1 = 0, e2 = 0, ry = r, ax = 0) { if (n0 >= DOTS) return; const o = n0++ * DF; dots[o] = x; dots[o + 1] = y; dots[o + 2] = r; dots[o + 3] = ax; dots[o + 4] = c[0]; dots[o + 5] = c[1]; dots[o + 6] = c[2]; dots[o + 7] = a; dots[o + 8] = ry; dots[o + 9] = kind; dots[o + 10] = e1; dots[o + 11] = e2; }
  const tint = [0, 0, 0], glowDot = (x, y, r, c, k, ry) => { tint[0] = c[0] * k; tint[1] = c[1] * k; tint[2] = c[2] * k; dot(x, y, r, 0, tint, 0, 0, 0, ry); };
  function sprites(a, b) { if (b <= a) return; use(D.dot); gl.bindVertexArray(D.vd); gl.bindBuffer(gl.ARRAY_BUFFER, D.bd); const s = DF * 4, o = a * s; for (let i = 0; i < 3; i++) gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, s, o + i * 16); quad(b - a); gl.bindVertexArray(D.vq); }
  function picture() {                                    // the liquid into its three textures. Colours follow their cell softly
    const { u, v, lit, era, eraG, eraC, from } = brew, kx = 0.16;
    for (let i = 0, o = 0, q = 0; i < N * N; i++, o += 4, q += 3) {
      const e = era[i], g = eraG[e] * 3, c = eraC[e] * 3; for (let j = 0; j < 3; j++) { ground[q + j] += (LUT[g + j] - ground[q + j]) * kx; crest[q + j] += ((c === 15 ? LUT[g + j] * 0.60 + 96 - j * 8 : LUT[c + j]) - crest[q + j]) * kx; }
    }
    for (let i = 0, o = 0; i < N * N; i++, o += 4) { const f = from[i], q = f * 3; TA[o] = ground[q]; TA[o + 1] = ground[q + 1]; TA[o + 2] = ground[q + 2]; TA[o + 3] = lit[f] * 255; TB[o] = u[f] * 255; TB[o + 1] = Math.min(255, v[f] * 255); TB[o + 3] = 255; TC[o] = crest[q]; TC[o + 1] = crest[q + 1]; TC[o + 2] = crest[q + 2]; TC[o + 3] = 255; }
    bind(3, D.A); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, TA); bind(4, D.B); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, TB); bind(5, D.C); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, TC);
  }
  /** A falling stream from tau0 to tau1 seconds under the mouth, as wide as its speed allows. */
  function ribbon(x0, y0, vx, tau0, tau1, W0, k, ax, ay) {
    if (tau1 - tau0 < 0.01) return; const v0 = vx ? VY : 1, q = ribbon.q || (ribbon.q = new Float32Array(16)), I = [0, 1, 2, 2, 1, 3]; let first = true;
    for (let i = tau0 > 0 ? 0 : -3; i <= SEG; i++) {
      const s = Math.max(0, i) / SEG, t = mix(tau0, tau1, s), ph = t - clock, vy = v0 + GRAV * t, sp = Math.hypot(vx, vy); let wd = W0 * Math.sqrt(1.15 / (0.35 + sp)) * 1.25 * (1 + 0.14 * Math.sin(ph * 28)), x = x0 + vx * t, y = y0 + v0 * t + 0.5 * GRAV * t * t, nx = vy / sp, ny = -vx / sp;
      if (i < 0) { const l = -i * 0.03; x -= ax * l; y -= ay * l; nx = ay; ny = -ax; }                  // it begins inside the neck
      if (k === SOAP) { x += 0.030 * Math.sin(clock * 11 + t * 3) * (t / 0.4) ** 3; wd *= 1 + 0.5 * smooth(0.8, 1, s); } if (k === OIL) wd *= 0.72 + 0.5 * Math.sin(ph * 17) ** 2; if (k === COLD) { wd *= 1 + 2.2 * s; x += 0.02 * Math.sin(ph * 9) * s; } if (k === GLOW) wd = 0.0055;
      const a = i < 0 ? 0 : smooth(1.001, 0.97, s) * 0.999 + 0.001, n = s >= 1 ? 1 : 0;
      q[8] = x - nx * wd; q[9] = y - ny * wd; q[10] = -1; q[11] = t; q[12] = x + nx * wd; q[13] = y + ny * wd; q[14] = 1; q[15] = t;
      if (!first) { let o = np * 8; for (let j = 0; j < 6; j++, o += 8) { const c = I[j] * 4; pours[o] = q[c]; pours[o + 1] = q[c + 1]; pours[o + 2] = q[c + 2]; pours[o + 3] = q[c + 3]; pours[o + 4] = k; pours[o + 5] = pours[o + 6] = 0; pours[o + 7] = I[j] < 2 ? q.a : 1 - n * 0.6; } np += 6; }
      q.a = 1 - n * 0.6; for (let j = 0; j < 8; j++) q[j] = q[j + 8]; first = false;
      if (k === GLOW && i > 0) { const b = ((ph * 5) % 1 + 1) % 1, db = (tau1 - tau0) / SEG * 5; if (b < db) { const g = b / 5; dot(x - vx * g, y - vy * g, 0.085, 4, pal[GLOW], 1); dot(x - vx * g, y - vy * g, 0.040, 4, WHITE, 1); } }
    }
  }
  function drawBottle(b, flip) { const r = (b.H + 0.25) * BS, u = use(D.bottle, b.x - r, flip ? b.y - 0.2 : b.y - r, b.x + r, flip ? b.y + r : b.y + r * (b.dock > 0 ? 1 : 0.15)); gl.uniform1i(u.kind, b.k); gl.uniform4f(u.pos, b.x, b.y, b.a, b.H); gl.uniform3fv(u.C0, pal[b.k]); gl.uniform4f(u.st, b.fill, b.glow, 0, b.run ? 1 : 0); one(u.flip, flip ? 1 : 0); one(u.BS, BS); quad(); }

  function draw(lag) {
    if (!D || gl.isContextLost()) return; if (!baked) bakeRoom(); if (bakeGrains) bakeCrystal();
    const p = brew.p, Gl = p[GLOW], ph = brew.ph, climax = ph >= PH.freeze; lag *= STEP;
    if (ph < PH.still) picture(); const sw = time * (calm ? 0.8 : 1.9), tipX = mix(0.95 * Math.sin(sw), handX * 1.2, handK), tipY = mix(0.45 * Math.cos(sw * 0.8), handY, handK);      // with no finger there the light wanders by itself
    /* sprites, in the order they are drawn */
    n0 = 0; const pulse = 1 + 0.06 * Math.sin(time * 2), full = climax ? 1 - brew.ball : 1, size = 0.5 + 0.6 * brew.lev, Lt = Math.min(1, brew.lightOut * 2.5);
    glowDot(0.50, 1.33, 1.05, GR, (0.20 * lamp + 0.62 * Gl * pulse) * size * full + (ph === PH.still ? 0.35 : 0), 0.17); glowDot(0.28, 1.30, 0.42, GR, (0.34 * lamp + 0.3 * Gl) * size * full, 0.07); glowDot(0, 0.15, 1.9, GR, (0.045 * lamp + (0.34 + 0.3 * Lt) * Gl * pulse) * full);
    if (p[OIL] > 0.05 && Gl > 0.05) for (const b of brew.blobs) if (b.on && b.r > 0.07) glowDot(b.x * 1.1, b.y, 0.55 + b.r * 2, pal[OIL], Gl * 0.13 * full);
    if (ph === PH.still) for (let i = 0; i < 7; i++) { const a = 0.3 + i * 0.24 + tipX * 0.3; glowDot(0.3 + Math.sin(a) * 1.25 * (i % 2 ? 1 : 0.7), 1.28 + 0.10 * Math.cos(a) + i * 0.02, 0.30, i % 3 ? CREAM : GR, 0.34, 0.035); }
    for (const b of bottles) { const k = b.k === GLOW ? 0.34 : 0.30 * lamp; if (b.dock < 0.9) { glowDot(b.bx + 0.20 * BS, b.by + 0.035, 0.36 * BS, pal[b.k], (k + b.glow * 0.1) * (1 - b.dock), 0.065); glowDot(b.bx + 0.10 * BS, b.by + 0.01, 0.17 * BS, pal[b.k], k * 1.1 * (1 - b.dock), 0.03); } if (b.k === GLOW) glowDot(b.x, b.y - 0.3, 0.6, pal[GLOW], 0.09); if (b.run && b.k === GLOW) glowDot(b.land, -0.8, 0.9, pal[GLOW], 0.28 * b.swell); }
    for (const q of stones) if (q.glow > 0.02 && !q.gone) glowDot(q.x, q.y + 0.04, 0.5, pal[q.c[0]], 0.55 * q.glow, 0.24);
    const dm = brew.dome; if (dm.r > 0.1) { const k = (dm.free ? 1 : 0.5) * Gl * (dm.pop ? 1 - dm.pop / 0.35 : 1) * (dm.lit || 0); glowDot(dm.x, dm.y, 3.4, GR, 0.45 * k); glowDot(dm.x, dm.y, 2.4, CREAM, 0.30 * k); glowDot(0.1, 1.45, 2.6, CREAM, 0.24 * k, 0.42); }
    if (Gl > 0.05) { for (let o = 0; o < brew.puffs.length; o += 44) if (brew.puffs[o + 7] > 0) glowDot(brew.puffs[o], brew.puffs[o + 1], brew.puffs[o + 4] * 2.4, GR, 0.13 * brew.puffs[o + 9], brew.puffs[o + 4] * 1.4); for (let i = 0; i < brew.fo.n; i += 24) glowDot(brew.fo.x[i], brew.fo.y[i] + 0.1, 0.6, FC, 0.07 * Gl); }
    for (let o = 0; o < brew.loose.length; o += LS) if (brew.loose[o + 6] > 0 && brew.loose[o + 7] === 1) glowDot(brew.loose[o], brew.loose[o + 1], 0.20, pal[brew.loose[o + 8]], 0.10);
    for (const f of hands) if (f.role === 'air') glowDot(f.gx, f.gy, 0.75, CREAM, 0.07);
    const nLight = n0;
    let fx0 = 9, fy0 = 9, fx1 = -9, fy1 = -9; const P = brew.puffs; for (let o = 0; o < P.length; o += 11) if (P[o + 7] > 0) { const a = P[o + 5] * smooth(0, 0.25, P[o + 6]) * smooth(0, 1.8, P[o + 7] - P[o + 6]) * 0.42 * (1 - 0.45 * Math.max(0, P[o + 10]) * smooth(1.0, 0.2, P[o + 1])), r = P[o + 4], fl = P[o + 10] < 0 ? -P[o + 10] : TABLE, low = smooth(fl - 0.35, fl, P[o + 1]), f = P[o + 8]; fx0 = Math.min(fx0, P[o] - r * 1.9 - 0.15); fx1 = Math.max(fx1, P[o] + r * 1.9 + 0.15); fy0 = Math.min(fy0, P[o + 1] - r - 0.15); fy1 = Math.max(fy1, P[o + 1] + r + 0.15); tint[0] = f; tint[1] = 1 - f; tint[2] = 0; dot(P[o] + P[o + 2] * lag, P[o + 1] + P[o + 3] * lag + low * 0.02 + (f - 0.5) * 0.10 * low, r * (1 + 0.75 * low), 9, tint, a, P[o + 9] * 0.9, 0, r * (1 - 0.42 * low)); }
    const nFog = n0;
    for (const b of bottles) { const k = (1 - smooth(0, 0.35, b.dock)) * 0.95, wd = [0.16, 0.20, 0.23, 0.18, 0.20][b.k] * BS; if (k > 0) { dot(b.bx + 0.10 * BS, b.by + 0.012, wd * 2.5, 10, WHITE, 0.62 * k, 0, 0, 0.10 * BS); dot(b.bx + 0.01, b.by - 0.004, wd * 1.75, 10, WHITE, 0.62 * k, 0, 0, 0.052 * BS); } }
    const nShade = n0;
    const Q = brew.loose; for (let o = 0; o < Q.length; o += LS) if (Q[o + 6] > 0 && Q[o + 7] === 0 && ph < PH.shrink) dot(Q[o] + Q[o + 2] * lag, Q[o + 1] + Q[o + 3] * lag, Q[o + 4] * 1.25, 3, pal[Q[o + 8]], smooth(0, 0.12, Q[o + 5]), p[FIZZ] * Gl);
    let big = 0; bl.fill(0); for (const b of brew.blobs) if (b.on) { if (b.air && ph < PH.shrink) { const k = 1 + Math.min(0.14, Math.abs(b.vy) * 0.06); dot(b.x + b.vx * lag, b.y + b.vy * lag, b.r / k, 12, pal[OIL], Gl, b.r, brew.ys, b.r * k); } if (b.r > 0.068 && big < 16) { const o = big++ * 4; bl[o] = b.x + b.vx * lag; bl[o + 1] = b.y + b.vy * lag; bl[o + 2] = b.r; bl[o + 3] = b.hard; } else if (!climax) dot(b.x + b.vx * lag, b.y + b.vy * lag, b.r * 1.05, 7, pal[OIL], Gl, b.hard, 1); }
    if (climax && ph < PH.hop && big < 14) for (const b of brew.blobs) if (b.on && b.r <= 0.068 && big < 16) { const o = big++ * 4; bl[o] = b.x; bl[o + 1] = b.y; bl[o + 2] = Math.max(0.045, b.r); bl[o + 3] = b.hard; }
    const nIn = n0;
    const fo = brew.fo, fn = fo.n; for (let i = 0; i < fn; i++) order[i] = i; if (fn > 1) order.subarray(0, fn).sort((a, b) => fo.z[a] - fo.z[b]);
    const shade = (i) => { const l = Math.hypot(fo.nx[i], fo.ny[i], fo.nz[i]) + 0.12; return clamp(0.34 + 0.72 * ((-0.55 * fo.nx[i] - 0.68 * fo.ny[i] + 0.48 * (fo.nz[i] + 0.10)) / l) + 0.10 * (fo.k[i] / 255 - 0.5), 0.02, 1); };
    for (let j = 0; j < fn; j++) { const i = order[j]; dot(fo.x[i], fo.y[i] + fo.z[i] * 0.153, fo.r[i] * 1.28, 6, pal[fo.c[i]], Gl, shade(i)); }
    for (let j = 0; j < fn; j++) { const i = order[j], left = fo.life[i] - fo.age[i], x = fo.x[i] + fo.vx[i] * lag, y = fo.y[i] + fo.vy[i] * lag + fo.z[i] * 0.153; dot(x, y, fo.r[i] * (left < 0.12 ? 1 + (0.12 - left) * 2 : 1) * 1.08, 5, pal[fo.c[i]], Gl, shade(i), fo.k[i] + (fo.full[i] > 0.056 ? 0.75 : 0.25)); }
    const nFoam = n0;
    for (const q of brew.rings) dot(q.x, q.y, q.r * 1.4, 8, GR, smooth(0, 0.25, q.t) * smooth(3.4, 1.2, q.t) * q.a, q.lit, q.spin, q.r * 1.4 * 0.36);
    for (let o = 0; o < Q.length; o += LS) { const k = Q[o + 7]; if (Q[o + 6] <= 0 || k === 0) continue; const a = smooth(0, k === 3 ? 0.5 : 0.25, Q[o + 6] - Q[o + 5]), x = Q[o] + Q[o + 2] * lag, y = Q[o + 1] + Q[o + 3] * lag; if (k === 1) { dot(x, y, Q[o + 4] * 3.4, 4, pal[Q[o + 8]], a); } else if (k === 2) dot(x, y, Q[o + 4], 1, pal[Q[o + 8]], a); else dot(x, y, Q[o + 4] * 1.6, 11, WHITE, a * 0.55 * smooth(0, 0.3, Q[o + 5])); }
    for (const b of bottles) if (b.drop > 0) dot(b.mx, b.my + 0.02 + 0.5 * GRAV * (b.ft || 0) ** 2, 0.016 + 0.022 * b.drop, 1, pal[b.k], 1);
    np = 0; for (const b of bottles) { const tau = TAU(b), t1 = Math.min(tau, clock - b.t0), t0 = Math.max(0, clock - b.t1); if (b.t1 > b.t0 && t1 > t0 && t0 < tau) ribbon(b.sx, b.sy, b.side * VX, t0, t1, WIDTH[b.k] * (0.45 + 0.55 * b.swell), b.k, Math.sin(b.a), -Math.cos(b.a)); }
    for (const q of stones) if (q.shed > 0.05 && q.k !== undefined && q.up > 0.9) { const t = Math.min(q.shed, 0.45); ribbon(q.x, q.y + GEM * 0.9, 0, 0, t, 0.022, q.k, 0, 1); }
    for (const q of stones) if (!q.gone) { const t = 1 - (q.up || 0); if (t > 0.3) dot(q.hx === undefined ? q.x : q.hx + 0.03, home(0)[1] + GEM * 0.62, GEM * 0.95, 10, WHITE, 0.62 * t, 0, 0, GEM * 0.36); } const nEnd = n0;
    gl.bindBuffer(gl.ARRAY_BUFFER, D.bd); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dots, 0, n0 * DF);
    if (np) { gl.bindBuffer(gl.ARRAY_BUFFER, D.bp); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pours, 0, np * 8); }

    gl.bindVertexArray(D.vq); bind(0, D.noise1); bind(2, null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
    into(D.li, D.lw, D.lh); gl.clear(gl.COLOR_BUFFER_BIT); sprites(0, nLight); const foggy = nFog > nLight; if (foggy) { into(D.fg, D.fw, D.fh); gl.clear(gl.COLOR_BUFFER_BIT); sprites(nLight, nFog);
      // the fog itself: soft, so it is worked out in few pixels, back and front, and laid on later
      gl.disable(gl.BLEND); bind(2, D.li); for (const [t, back] of [[D.f0, 0], [D.f1, 1]]) { into(t, D.cw, D.ch); gl.clear(gl.COLOR_BUFFER_BIT); bind(6, D.fg); const u = use(D.fog, fx0, fy0, fx1, fy1); one(u.back, back); gl.uniform3fv(u.GR, GR); quad(); } }
    into(null, canvas.width, canvas.height); gl.disable(gl.BLEND); bind(1, D.bg); bind(2, D.li); let u = all(D.screen); one(u.seed, (frameNo = (frameNo + 1) % 8) * 17.3); one(u.warm, warmth); quad();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const fogPass = (back) => { bind(6, back ? D.f1 : D.f0); use(D.lay, fx0, fy0, fx1, fy1); quad(); };
    sprites(nFog, nShade); for (const b of bottles) { if (b.dock < 0.05) drawBottle(b, true); } if (foggy) fogPass(1); for (const b of bottles) if (b.dock < 0.02) drawBottle(b, false);
    // the flask
    bind(3, D.A); bind(4, D.B); bind(5, D.C);
    u = use(D.flask, -1.03, -1.32, 1.03, 1.03); one(u.NN, N); ings(u); const dry = climax && (ph > PH.freeze || brew.froth < 0.02); gl.uniform4f(u.srf, dry ? 3 : brew.ys, brew.tilt, brew.rip, brew.ripX); gl.uniform3f(u.fro, dry ? 0 : brew.froth, (flowed += brew.flow * STEP) % 64, p[COLD]); gl.uniform3fv(u.GR, GR); gl.uniform3fv(u.FC, FS); one(u.mist, brew.mist * full); gl.uniform4fv(u.bl, bl); gl.uniform1i(u.nb, climax ? 0 : big); gl.uniform3fv(u.OILC, pal[OIL]); one(u.oglow, Gl); quad();
    if (climax && ph < PH.hop || !primed) {
      const k = brew.ball, dt = ph === PH.drop ? brew.pt : 0, y = ph === PH.drop ? Math.min(RL - GEM, 0.25 + 9 * dt * dt) : mix(0, 0.25, k), x = ph === PH.drop && dt > 0.25 ? 0.03 * Math.sin((dt - 0.25) * 22) * (1 - (dt - 0.25) * 4) : 0; bind(6, D.X);
      u = use(D.crystal, primed ? -1 : 0, primed ? -1 : 0, primed ? 1 : 0, primed ? 1 : 0); one(u.NN, N); ings(u); one(u.TT, brew.T); one(u.ball, k); one(u.scl, D.half ? 1 : 2); one(u.sy0, brew.ys); gl.uniform4f(u.bc, x, y, mix(1, GEM, k), 0); gl.uniform2f(u.tip, tipX, tipY); gl.uniform4fv(u.bl, bl); gl.uniform1i(u.nb, big); gl.uniform3fv(u.OILC, pal[OIL]); quad(); primed = true;
      if (climax && k < 0.36) {
        let ns = 0; const P = brew.spires; for (let i = 0; i < 16; i++) { const o = i * 8, t = clamp((brew.sT - P[o + 5]) / (P[o + 6] || 1), 0, 1); if (!P[o + 4]) continue; const q = ns++ * 4, sink = smooth(0, 0.45, k); sa[q] = P[o] * (1 - 0.5 * sink); sa[q + 1] = P[o + 1] + 0.45 * sink; sa[q + 2] = P[o + 2]; sa[q + 3] = P[o + 3]; sb[q] = P[o + 4]; sb[q + 1] = (1 - (1 - t) ** 3) * (1 - sink); sb[q + 2] = P[o + 7]; }
        u = use(D.spire, -0.95, LIP - 0.60, 0.95, brew.ys + 0.6); one(u.NN, N); ings(u); gl.uniform4fv(u.s0, sa); gl.uniform4fv(u.s1, sb); gl.uniform1i(u.ns, ns); gl.uniform2f(u.tip, tipX, tipY); one(u.ball, k); one(u.sy0, brew.ys); gl.uniform3fv(u.GR, GR); quad();
      }
    }
    if (!spare) { spare = true; for (const r of [D.dome, D.pour, D.gem, D.fog, D.lay, D.spire, D.bottle]) { use(r, 0, 0, 0, 0); quad(); } }
    sprites(nShade, nIn);
    const near = flying && ph === PH.hop && brew.pt > (brew.quick ? 0.21 : 0.30); if (flying && ph === PH.hop && !near) gem(flying); if (old) gem(old);
    if (np) { use(D.pour); gl.uniform3fv(D.pour.u.pal, PAL); gl.bindVertexArray(D.vp); gl.drawArrays(gl.TRIANGLES, 0, np); gl.bindVertexArray(D.vq); }
    u = use(D.front, -1.08, -1.34, 1.08, 1.31); one(u.rim, ph === PH.still ? 0.3 : 0); one(u.sing, sing); one(u.quiv, ph === PH.hush ? smooth(0.2, 0.8, brew.pt) * (0.8 + 0.2 * Math.sin(time * 9)) : 0); gl.uniform3fv(u.GR, GR); gl.uniform4f(u.hand, handX, handY, 0, handK * (climax ? 0.3 : 1)); quad();
    sprites(nIn, nFoam); for (const b of bottles) if (b.dock >= 0.02) drawBottle(b, false);
    if (dm.r > 0.02) { const r = dm.r * 1.06; u = use(D.dome, dm.x - r, dm.y - r, dm.x + r, dm.y + r); gl.uniform4f(u.D, dm.x, dm.y, dm.r, dm.lit || 0); gl.uniform3fv(u.GR, GR); gl.uniform2f(u.torn, dm.pop / 0.35, dm.free ? 1 : 0); quad(); }
    if (foggy) fogPass(0); sprites(nFoam, nEnd); for (const q of stones) if (!q.gone) gem(q); if (near) gem(flying);
  }
  let flowed = 0, spare = false;
  function gem(q) { bind(6, D.S); const u = use(D.gem, q.x - GEM, q.y - GEM, q.x + GEM, q.y + GEM); gl.uniform4f(u.V, cx + q.x * R, cy + q.y * R, GEM * R, 0); gl.uniform4f(u.Q, -1.06, -1.06, 1.06, 1.06); gl.uniform2f(u.cell, q.cell / 8, 1 / 8); gl.uniform3fv(u.C0, pal[q.c[0]]); one(u.glow, q.glow); quad(); }
  const onLost = (e) => { e.preventDefault(); D = null; }, onBack = () => { if (!dead) initGL(); };

  /* ---- loop ---- */
  let raf = 0, last = 0, acc = 0, slow = 0, seen = 0, sharp = 2, before = 0, fixed = false;
  function frame(now) {
    raf = requestAnimationFrame(frame); const gap = now - last; last = now; acc += clamp(gap, 0, over >= 0 ? 250 : 50) / 1000;      // the ending keeps real time, also on a slow machine
    while (acc >= STEP) { acc -= STEP; tick(); } draw(acc);
    if (!fixed && gap < 200 && ++seen > 40) { slow += gap; if (seen === 85) { adapt(slow / 45); seen = slow = 0; } }
  }
  // A tired iPad gets fewer pixels, not fewer frames. Where that does not help (Low Power Mode is 30 fps), take it back and stop.
  function adapt(avg) {
    if (avg < 22) { before = 0; sharp = quality; return; }
    if (dpr > 1.25) { before = before || avg; quality = Math.max(1.25, dpr * clamp(Math.sqrt(17 / avg), 0.7, 0.87)); } else if (before && avg > before * 0.88) { fixed = true; quality = sharp; } else return;   // all the way down before it is judged: a screen counts in whole frames
    able = quality; resize();
  }
  function run() { if (raf || dead) return; last = performance.now(); raf = requestAnimationFrame(frame); }
  function halt() { cancelAnimationFrame(raf); raf = 0; for (const f of fingers.slice()) release(f); hush(); }
  function resize() {
    layout(); dpr = Math.min(self.devicePixelRatio || 1, quality); const W = Math.round(w * dpr), H = Math.round(h * dpr), r = host.getBoundingClientRect(); left = r.left; top = r.top;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    for (const f of fingers) { f.x0 = f.x; f.y0 = f.y; } baked = false; if (raf) draw(0);
  }

  /* ---- what is kept ---- */
  const K56 = 56;                                        // half the medium: enough for the picture to stand as it was
  function crests() { const g = [5, 5, 5, 5, 5]; for (let i = 0; i < N * N; i++) if (brew.inside[i]) g[brew.eraG[brew.era[i]]] = brew.eraC[brew.era[i]]; return g; }
  function unpack(p, K) {
    if (typeof p !== 'string' || p.length !== K * K * 2) return null;
    const d = new Uint8Array(K * K * 3); for (let i = 0; i < K * K; i++) { const n = Math.max(0, B64.indexOf(p[i * 2])) << 6 | Math.max(0, B64.indexOf(p[i * 2 + 1])); d[i * 3] = n >> 8; d[i * 3 + 1] = n >> 3 & 31; d[i * 3 + 2] = Math.min(3, n & 7); } return d;
  }
  function save() {
    const r = (v, k) => Math.round(v * k), pack = (d) => { let s = ''; for (let i = 0; i < d.length; i += 3) { const v = d[i] << 8 | d[i + 1] << 3 | d[i + 2]; s += B64[v >> 6] + B64[v & 63]; } return s; };
    return { v: 1, rest: brew.ground, st: (brew.ph >= PH.freeze && !flying ? stones.concat(made()) : stones).slice(-FULL).map((q) => ({ a: q.a.map((v) => r(v, 15)), c: q.c, s: q.s, e: q.eyes, p: pack(q.u8) })), mix: brew.ph <= PH.hush && brew.since > 0.25 ? { a: Array.from(brew.amt, (v) => r(v, 1000) / 1000), all: Array.from(brew.all, (v) => r(v, 100) / 100), ord: brew.ord.slice(), lev: r(brew.lev, 1000) / 1000, c: [brew.ground, brew.crest],
      p: pack(brew.imprint(K56)), g: crests(), f: r(brew.froth, 100) / 100, b: brew.blobs.filter((b) => b.on).map((b) => [r(b.x, 1000) / 1000, r(b.y, 1000) / 1000, r(b.r, 1000) / 1000, r(b.heat, 100) / 100, r(b.hard, 100) / 100]) } : null };
  }
  function load(s) {
    const int = (v, m) => Number.isInteger(v) && v >= 0 && v <= m, num = (v, a, b) => (typeof v === 'number' && v >= a && v <= b ? v : a); if (!s || typeof s !== 'object') return false;
    for (const q of Array.isArray(s.st) ? s.st.slice(-FULL) : []) {
      if (!q || !Array.isArray(q.a) || !Array.isArray(q.c) || !int(q.c[0], 3) || !(int(q.c[1], 3) || q.c[1] === 5)) continue;
      let u8 = unpack(q.p, K48); if (!u8) { u8 = new Uint8Array(K48 * K48 * 3); for (let i = 0; i < K48 * K48; i++) u8.set([0, Math.round(15 * (0.5 + 0.5 * Math.sin(Math.hypot(i % K48 - 20, i / K48 - 26) * 0.55)) ** 2), q.c[0]], i * 3); }
      stones.push({ a: [0, 1, 2, 3, 4].map((i) => num(q.a[i], 0, 15) / 15), c: [q.c[0], q.c[1]], s: num(q.s, 0, 1e9), u8, eyes: (Array.isArray(q.e) ? q.e : []).filter((e) => Array.isArray(e) && e.length === 3 && e.every((v) => typeof v === 'number' && Math.abs(v) <= 1)).slice(0, 14).map((e) => [e[0], e[1], Math.max(0.03, e[2])]), x: 0, y: 0, glow: 0, f: null, cell: -1 });
    }
    const m = s.mix; if (int(s.rest, 3)) brew.fresh(s.rest);
    if (m && typeof m === 'object' && Array.isArray(m.a) && Array.isArray(m.c) && int(m.c[0], 3) && Array.isArray(m.ord)) {
      const o = m.ord.filter((k, i) => int(k, 4) && m.ord.indexOf(k) === i).slice(0, 3); if (o.length) { brew.ord = o; for (let k = 0; k < 5; k++) { brew.amt[k] = num(m.a[k], 0, 1); brew.all[k] = num(m.all?.[k], 0, 99); brew.p[k] = 0; } brew.lev = num(m.lev, 0.3, 0.9); brew.level(); brew.setEra(m.c[0], int(m.c[1], 3) ? m.c[1] : 5); brew.since = 1;
        const kept = (Array.isArray(m.b) ? m.b : []).filter((b) => Array.isArray(b) && b.length === 5 && b.every((v) => typeof v === 'number' && v >= -1 && v <= 1)).slice(0, brew.blobs.length);
        if (o.includes(OIL)) for (let i = 0, n = kept.length || 5; i < n; i++) { const b = brew.blobs[i], k = kept[i], q = k || [...brew.into((i - 2) * 0.28, brew.ys + 0.35 + (i % 2) * 0.3, 0.15), 0.13, i % 2, 0], r = clamp(q[2], 0.02, 0.3); Object.assign(b, { on: true, x: q[0], y: q[1], vx: 0, vy: 0, r, want: r, heat: Math.max(0, q[3]), hard: Math.max(0, q[4]), seed: rnd(), age: 2, stuck: 0 }); }
        const d = unpack(m.p, K56); if (d) { brew.restore(d, K56, [0, 1, 2, 3, 4].map((k) => (int(m.g?.[k], 3) ? m.g[k] : 5))); brew.froth = num(m.f, 0, 1.5); for (let k = 0; k < 5; k++) brew.p[k] = o.includes(k) ? smooth(0.01, 0.06, brew.amt[k]) : 0; whole = true; } } }
    brew.e = 0.1; return true;
  }
  function destroy() {
    if (dead) return; halt(); dead = true; settle(); if (air) { air.pour.stop(); air.brew.stop(); air.wind.stop(); air.pad.stop(); air = null; } queue.length = 0;
    for (const [k, f] of events) canvas.removeEventListener(k, f); gl.getExtension('WEBGL_lose_context')?.loseContext(); D = null; canvas.width = canvas.height = 1; canvas.remove(); stones.length = 0;
  }
  const events = [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['lostpointercapture', onUp], ['touchstart', onStart], ['touchend', onEnd], ['touchcancel', onEnd], ['contextmenu', quiet], ['webglcontextlost', onLost], ['webglcontextrestored', onBack]];
  for (const [k, f] of events) canvas.addEventListener(k, f, { passive: false });

  layout(); load(ctx.saved); if (!whole) { brew.ripen(150, [[-0.3, 0.62]]); brew.dab(0.12, 0.55, 6, 0); brew.ripen(170, [[-0.3, 0.62]]); } stones.forEach((q, i) => { [q.x, q.y] = home(i); q.hx = q.x; });
  if (whole) lamp = 1 - 0.48 * brew.p[GLOW];
  for (let i = 0; i < 40; i++) picture2(); if (stones.length) queue.push([0.5, () => { stones[stones.length - 1].glow = 1; }]);
  function picture2() { for (let i = 0, q = 0; i < N * N; i++, q += 3) { const e = brew.era[i], g = brew.eraG[e] * 3, c = brew.eraC[e] * 3; for (let j = 0; j < 3; j++) { ground[q + j] = LUT[g + j]; crest[q + j] = c === 15 ? LUT[g + j] * 0.60 + 96 - j * 8 : LUT[c + j]; } } }
  for (let j = 0; j < 3; j++) GR[j] = pal[brew.ground][j]; muted = false; moveBottles(); resize(); initGL();
  return { start: run, pause: halt, resume: run, resize, finish, destroy, save };
}

export default { id: 'kemi', name: 'Kemi', create };
