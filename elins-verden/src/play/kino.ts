/** Biografen med sit tæppe og publikum, og reolen med de film, barnet har lavet. */
import type { G, Node } from '../engine/scene';
import { heartPath, starPath } from '../engine/particles';
import { PAL, box, circle, clay, fill, line, oval, path, poly } from '../art/kit';
import { button } from '../art/places';
import { playSound } from '../engine/rec';
import { say, sfx } from '../engine/audio';
import { clamp, dark, ease, lerp, light, seeded } from '../engine/util';
import { films, type Env, type Film } from '../store';
import { billede, flade } from './lager';
import { Ting, mini, type Beat } from './ting';
import { stederI } from './steder';
import type { Rum } from './rum';

/** Stiller filmens rum op, som det så ud til tiden T, uden lyd og drys. Nummeret i listen er det, bevægelserne peger på. */
function opstil(r: Rum, f: Film, T: number) {
  const list: Ting[] = f.start.map((p) => r.put(Ting.ok(p.ref) ? p : { ...p, ref: 'pynt:boble' })), ny = f.start.some((p) => p.ref.startsWith('sted:')); let k = 0, kam = 0;
  if (!ny) for (const id of stederI(f.env)) r.sted(id); r.settle(!ny);
  const m = f.moves as Beat[]; for (; k < m.length && m[k].t <= T; k++) kam = bevaeg(r, list, m[k]) ?? kam;
  for (const a of list) if (r.ting.includes(a)) { a.x = a.hx = a.tx; a.y = a.hy = a.ty; a.s = a.ts; a.lift = a.tl; if (a.S) { a.v = a.lit ? 1 : 0; a.S.step?.(r, a, 0); } }
  r.setCam(kam); for (const a of r.ting) r.pose(a); for (const a of r.ting) if (a.on) { r.pose(a); a.x = a.node.x; a.y = a.node.y; }
  return { list, k, kam };
}
/** Det synlige i ét udsnit. Svarer med kameraets nye plads, hvis det er det, udsnittet handler om. */
function bevaeg(r: Rum, list: Ting[], m: Beat): number | undefined {
  if (m.i < 0) return m.ev?.startsWith('kam:') ? +m.ev.slice(4) : undefined;
  if (m.add) { if (Ting.ok(m.add)) list[m.i] = r.put({ ref: m.add, x: m.x, y: m.y, s: m.s, flip: m.flip }); return; }
  const a = list[m.i]; if (!a) return; if (m.gone) { r.gone(a); return; }
  a.tx = m.x; a.ty = m.y; a.ts = m.s; a.flip = m.flip; if (m.n !== undefined) a.n = m.n; if (m.p !== undefined) { a.bits = m.p; a.tl = m.l ?? 0; r.attach(a, m.on !== undefined && m.on >= 0 ? list[m.on] ?? null : null, m.slot ?? 0); }
}

export class Kino {
  t = 0; private k = 0; private kam = 0; private list: Ting[] = []; private phase: 'ind' | 'film' | 'slut' = 'ind'; private open = 0; private off!: () => void; private sound: { stop(): void } | null = null; private bs: Node[] = []; private ude = false;
  constructor(private r: Rum, private f: Film) {}
  /** ny = lige optaget. vent = optagelsen løb ud af sig selv, og iPadOS giver først lyd efter et tryk: barnet trækker selv tæppet fra. */
  begin(how: 'ny' | 'vent' | '') {
    const r = this.r; this.off = r.stage(this.f.env, this.f.time, this.f.weather); this.reset();
    const veil = r.fast(r.add(() => {}, { x: 0, y: 0, z: 1399, hitW: 9999, hitH: 9999 })); veil.onDown = () => { if (this.phase === 'film') sfx.tick(); }; this.bs.push(veil);
    this.knap('check', PAL.green, r.w - 74, 72, () => this.finish(), 0.95);
    const intro = how ? r.after(say('leg.se')) : r.wait(0.6);
    if (how === 'vent') { const n = this.knap('play', PAL.green, r.w / 2, r.h * 0.46, () => { n.dead = true; n.enabled = false; this.roll(); }, 1.9); n.update = () => { n.scale = 1.9 + Math.sin(r.t * 4) * 0.08; }; }
    else void Promise.all([r.wait(1), intro]).then(() => this.roll());
  }
  private knap(...a: Parameters<Rum['button']>) { const n = this.r.knap(...a); n.z = 1500; this.bs.push(n); return n; }
  private reset() { const r = this.r; for (const a of [...r.ting]) r.gone(a); if (r.time !== this.f.time) r.sky(this.f.time, true); if (r.weather !== this.f.weather) r.sky(this.f.weather, true); this.t = 0; ({ list: this.list, k: this.k, kam: this.kam } = opstil(r, this.f, 0)); }
  private roll() { if (this.ude || this.r.kino !== this || this.phase === 'film') return; this.phase = 'film'; sfx.whoosh(); if (this.f.voice) this.sound = playSound(this.f.voice); }
  step(dt: number) {
    const r = this.r; this.open = clamp(this.open + (this.phase === 'film' ? 1.1 : -1.4) * dt);
    if (this.phase === 'film') {
      this.t += dt; const m = this.f.moves as Beat[];
      while (this.k < m.length && m[this.k].t <= this.t) this.apply(m[this.k++]);
      if (this.t > this.f.dur + 0.5) this.end();
    }
    r.band(dt); if (Math.abs(this.kam - r.camX) > 0.5) r.setCam(lerp(r.camX, this.kam, 1 - Math.exp(-14 * dt)));
    for (const a of r.ting) {
      const e = 1 - Math.exp(-22 * dt); a.happy -= dt; a.yum = Math.max(0, a.yum - dt * 0.2); if (a.live) a.live.age++; if (a.act) { a.at += dt; if (a.at >= a.ad) a.act = ''; }
      if (a.S) { a.x = lerp(a.x, a.tx, e); a.y = lerp(a.y, a.ty, e); a.S.step?.(r, a, dt); continue; }
      a.wobV += (-a.wob * 60 - a.wobV * 4) * dt; a.wob += a.wobV * dt; a.s = lerp(a.s, a.ts, e); a.lift = lerp(a.lift, a.tl, e); a.open = lerp(a.open, a.yum > 0 ? 0.6 : 0, e);
      if (!a.on) { const vx = (a.tx - a.x) * e; a.x += vx; a.y += (a.ty - a.y) * e; a.rot = lerp(a.rot, clamp(vx * 0.014, -0.35, 0.35), 0.2); if (a.is('bold', 'snebold')) a.spin += vx / 40; }
    }
    for (const a of r.ting) if (!a.on) r.pose(a); for (let i = 0; i < 2; i++) for (const a of r.ting) if (a.on && !!a.on.on === !!i) { r.pose(a); a.x = a.node.x; a.y = a.node.y; }
  }
  private apply(m: Beat) {
    const r = this.r; if (m.ev?.startsWith('himmel:')) return r.sky(m.ev.slice(7) as 'dag');
    this.kam = bevaeg(r, this.list, m) ?? this.kam; const a = this.list[m.i]; if (m.ev && a && r.ting.includes(a)) r.do(a, m.ev);
  }
  private end() {
    this.phase = 'slut'; this.stop(); sfx.fanfare(); const r = this.r, y = r.h * 0.46;
    const hide = () => { for (const n of [again, ok]) { n.dead = true; n.enabled = false; } }, again = this.knap('again', PAL.yellow, r.w / 2 - 105, y, () => { hide(); this.phase = 'ind'; void r.wait(0.75).then(() => { if (this.ude) return; this.reset(); void r.wait(0.35).then(() => this.roll()); }); }, 1.5), ok = this.knap('check', PAL.green, r.w / 2 + 105, y, () => this.finish(), 1.5);
    for (const n of [again, ok]) { n.scale = 0; void r.tween(n, { scale: 1.5 }, 0.5, ease.back, 0.6); }
  }
  stop() { this.sound?.stop(); this.sound = null; }
  /** Barnets rum frem igen. To fingre kan ramme hver sin færdig-knap, men rummet må kun komme tilbage én gang. */
  private finish() { if (this.ude) return; this.ude = true; this.stop(); for (const n of this.bs) { n.dead = true; n.enabled = false; } this.r.kino = null; this.off(); sfx.yes(); }
  render(g: G, scene: (g: G) => void) {
    const { w, h, t } = this.r, k = 0.77, W = w * k, H = h * k, x = (w - W) / 2, y = 46;
    // Salen er kun bløde farver, så den ligger i lav opløsning; rammen tegnes skarpt
    flade(g, 'sal', w, h, (q) => { const b = q.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#2a1c42'); b.addColorStop(1, '#46264f'); q.fillStyle = b; q.fillRect(0, 0, w, h); const gl = q.createRadialGradient(w / 2, h * 0.45, 100, w / 2, h * 0.45, w * 0.62); gl.addColorStop(0, 'rgba(255,214,140,.30)'); gl.addColorStop(1, 'rgba(255,214,140,0)'); q.fillStyle = gl; q.fillRect(0, 0, w, h); }, 0.25);
    clay(g, box(x - 22, y - 22, W + 44, H + 44, 26), '#ffcb3a', y - 22, y + H + 22, 8);
    g.save(); g.beginPath(); g.roundRect(x, y, W, H, 12); g.clip(); g.translate(x, y); g.scale(k, k); scene(g); g.restore();
    // Tæppet går fra midten ud til siderne
    const o = ease.inOut(this.open), cw = (W / 2 + 60) * (1 - o * 0.8), yb = y + H + 14; for (const s of [-1, 1]) {
      g.save(); g.translate(w / 2 + s * (W / 2 + 46), 0); g.scale(-s, 1); g.save(); g.translate(0, y - 30); g.scale(cw / 520, 1);
      flade(g, 'taeppe', 520, H + 44, (q) => { for (let i = 0; i < 6; i++) { const c = i % 2 ? '#d93f56' : '#e85068', d = 520 / 6, gr = q.createLinearGradient(i * d, 0, i * d + d, 0); gr.addColorStop(0, dark(c, 0.24)); gr.addColorStop(0.42, light(c, 0.12)); gr.addColorStop(1, dark(c, 0.18)); q.fillStyle = gr; q.fillRect(i * d, 0, d + 1, H + 44); } }, 0.6); g.restore();
      const n = Math.max(2, Math.round(cw / 62)), d = cw / n, hem = path((p) => { p.moveTo(0, yb - 2); for (let i = 0; i < n; i++) p.quadraticCurveTo(i * d + d / 2, yb + 26, i * d + d, yb - 2); p.closePath(); }); fill(g, hem, '#d93f56'); line(g, '#ffcb3a', 7, (c) => { c.moveTo(0, yb - 2); for (let i = 0; i < n; i++) c.quadraticCurveTo(i * d + d / 2, yb + 26, i * d + d, yb - 2); });
      if (o > 0.7) { g.globalAlpha *= (o - 0.7) / 0.3; clay(g, box(-4, y + H * 0.62, cw + 6, 20, 10), '#ffcb3a', y + H * 0.62, y + H * 0.62 + 20, 3); } g.restore(); }
    flade(g, 'kappe', w, 110, (q) => { for (let i = 0; i < 9; i++) { const a = x - 50 + ((W + 100) / 9) * i, b = (W + 100) / 9; clay(q, path((p) => { p.moveTo(a, 0); p.lineTo(a + b, 0); p.lineTo(a + b, 40); p.quadraticCurveTo(a + b / 2, 92, a, 40); p.closePath(); }), i % 2 ? '#e85068' : '#d93f56', 0, 70, 6); } line(q, '#ffcb3a', 6, (c) => { for (let i = 0; i < 9; i++) { const a = x - 50 + ((W + 100) / 9) * i, b = (W + 100) / 9; c.moveTo(a, 40); c.quadraticCurveTo(a + b / 2, 92, a + b, 40); } }); });
    // Publikum
    const R = seeded(4), heads = 9; for (let i = 0; i < heads; i++) { const a = R(), px = w * (0.06 + (0.88 * i) / (heads - 1)), b = Math.sin(t * (1.6 + a) + i * 2) * 4 - (this.phase === 'slut' ? Math.abs(Math.sin(t * 7 + i)) * 22 : 0); g.save(); g.translate(px, h + 6 + b); publikum(g, i % 5); g.restore(); }
    if (this.phase === 'film') { fill(g, box(x + 20, y + H + 34, W - 40, 10, 5), 'rgba(255,250,240,.18)'); fill(g, box(x + 20, y + H + 34, Math.max(10, (W - 40) * clamp(this.t / this.f.dur)), 10, 5), '#ffcb3a'); }
  }
}
/** Tilskuere set bagfra: kat, kanin, bjørn, pige med fletninger og snemand. */
function publikum(g: G, k: number) {
  billede(g, 'pub' + k, 170, 210, (q) => {
    const c = ['#5b3f73', '#6b4a80', '#54396b', '#614377', '#75538c'][k]; q.translate(0, 30);
    if (k === 0) for (const s of [-1, 1]) fill(q, poly(s * 12, -78, s * 50, -104, s * 52, -44), c); if (k === 1) for (const s of [-1, 1]) fill(q, oval(s * 20, -98, 13, 40, s * 0.14), c); if (k === 2) for (const s of [-1, 1]) fill(q, circle(s * 40, -74, 18), c);
    if (k === 3) for (const s of [-1, 1]) { fill(q, circle(s * 56, -34, 15), c); fill(q, circle(s * 62, -10, 12), c); fill(q, circle(s * 47, -46, 7), '#ff8fba'); } if (k === 4) { fill(q, box(-34, -114, 68, 40, 8), dark(c, 0.3)); fill(q, box(-48, -82, 96, 12, 6), dark(c, 0.3)); }
    clay(q, circle(0, -38, 48), c, -86, 10, 5); clay(q, path((p) => { p.moveTo(-68, 70); p.quadraticCurveTo(-66, 0, 0, 0); p.quadraticCurveTo(66, 0, 68, 70); p.closePath(); }), dark(c, 0.12), 0, 70, 5);
  });
}

// ---- Reolen ------------------------------------------------------------------------------------
interface Baand { key: number; f: Film; /** Plakaten, der først tegnes, når reolen er åben. */ c: HTMLCanvasElement | null; helt: string; pop: number; gemt?: Promise<unknown> }
const FARVE: Record<Env, string> = { gaard: '#ff8a7a', slot: '#ff8fba', is: '#6cc4ef', skov: '#4fbf63', by: '#9b6bdf' };
/** Det travleste øjeblik i filmen, og den, der laver mest. */
function hoejdepunkt(f: Film) {
  const n: number[] = [], hvem = new Map<string, number>(), refs = f.start.map((p) => p.ref);
  for (const m of f.moves as Beat[]) { if (m.add) refs[m.i] = m.add; if (m.i < 0 || m.t < 0.1) continue; const b = Math.floor(m.t), v = m.ev ? 6 : 1; n[b] = (n[b] ?? 0) + v; const r = refs[m.i]; if (/^(fig|pony|tegn)/.test(r ?? '')) hvem.set(r, (hvem.get(r) ?? 0) + v); }
  let T = 0; for (let i = 0; i < n.length; i++) if ((n[i] ?? 0) > (n[T] ?? 0)) T = i;
  return { T: Math.min(f.dur, T + 0.7), helt: [...hvem].sort((a, b) => b[1] - a[1])[0]?.[0] ?? refs.find((r) => /^(fig|pony)/.test(r)) ?? '' };
}
export class Reol {
  l: Baand[] = []; private aaben = false;
  constructor(private r: Rum) {}
  async hent() { const all = await films.all(); if (this.r.alive) this.l = [...this.l, ...all.filter((o) => !this.l.some((p) => p.key === o.key)).map(({ key, v }) => ({ key, f: v, c: null, helt: '', pop: 0 }))]; }
  gem(f: Film) { const b: Baand = { key: -1, f, c: null, helt: '', pop: 0 }; this.l.unshift(b); b.gemt = films.add(f).then(async (k) => { if (k === undefined) return; b.key = k; if (b.f.fav) await films.put(k, b.f); const all = await films.all(); if (films.ok) this.l = this.l.filter((o) => o === b || o.key < 0 || all.some((p) => p.key === o.key)); }); }
  free() { for (const b of this.l) { if (b.c) b.c.width = b.c.height = 0; b.c = null; } }
  /** Én plakat pr. billede, så reolen ikke hakker, når den åbner. */
  step() { for (const b of this.l) b.pop = Math.max(0, b.pop - 0.03); if (!this.aaben) return; const b = this.vist.find((o) => !o.c); if (b) this.plakat(b); }
  private vist: Baand[] = []; private W = 0; private H = 0;
  private plakat(b: Baand) { const r = this.r, { T, helt } = hoejdepunkt(b.f), off = r.stage(b.f.env, b.f.time, b.f.weather); try { opstil(r, b.f, T); b.c = r.foto(this.W, this.H); b.helt = Ting.ok(helt) && !helt.startsWith('tegn') ? helt : ''; } finally { off(); } }
  vis() {
    const r = this.r, luk = () => { this.aaben = false; r.closeModal(); void r.wait(0.3).then(() => { if (!this.aaben) this.free(); }); }; r.veil(luk); this.aaben = true;
    // Er der flere, end der er plads til, vises dem med hjerte altid
    const hj = this.l.filter((b) => b.f.fav).length; let fri = Math.max(0, 8 - hj); const l = (this.vist = this.l.filter((b) => b.f.fav || fri-- > 0).slice(0, 8)), cols = l.length > 4 ? 4 : l.length, W = (this.W = l.length < 3 ? 360 : l.length < 5 ? 244 : 226), H = (this.H = Math.round(W * 0.695)), rows = Math.ceil(l.length / 4);
    l.forEach((b, i) => {
      const x = r.w / 2 + ((i % 4) - (cols - 1) / 2) * (W + 34), y = r.h * 0.47 + (Math.floor(i / 4) - (rows - 1) / 2) * (H + 84), s = W / 244;
      r.card(() => b.c, W, H, x, y, 'film' + i, () => { luk(); r.show(b.f); }, (g) => {
        // Filmstrimmel i stedets farve og stjernen i rollen forrest
        billede(g, `strimmel${W}${b.f.env}`, W + 28, H + 28, (q) => { const c = FARVE[b.f.env]; for (const d of [-1, 1]) { q.save(); q.beginPath(); q.roundRect(-W / 2, -H / 2, W, H, 18); q.clip(); fill(q, box(-W / 2, d < 0 ? -H / 2 : H / 2 - 24, W, 24, 0), c); for (let j = 0; j < Math.floor(W / 24); j++) fill(q, box(-W / 2 + 8 + j * 24, (d < 0 ? -H / 2 : H / 2 - 24) + 7, 13, 10, 3.5), '#fffaf0'); q.restore(); } });
        if (b.helt) { g.save(); g.translate(-W / 2 + 46 * s, H / 2 - 30 * s); g.scale(s, s); clay(g, circle(0, 0, 45), '#fffaf0', -45, 45, 4); fill(g, circle(0, 0, 38), light(FARVE[b.f.env], 0.55)); g.beginPath(); g.rect(-72, -100, 144, 100); g.arc(0, 0, 38, 0, Math.PI); g.clip(); g.translate(0, 74); mini(g, b.helt, 150); g.restore(); }
        g.save(); g.translate(W * 0.13, H / 2 + 4); billede(g, 'kortplay', 110, 110, (q) => { q.scale(0.76, 0.76); button(q, 'play', PAL.green); }); g.restore();
      }, i * 2);
      const n = r.fast(r.add((g) => { const on = !!b.f.fav, k = 1 + Math.sin(b.pop * Math.PI) * 0.35; g.scale(k, k); clay(g, circle(0, 0, 33), '#fffaf0', -33, 33, 4); const p = new Path2D(); heartPath(p, 19); if (on) clay(g, p, '#ff5f85', -20, 20, 3); else { line(g, '#e3a7ba', 5, (q) => heartPath(q, 17)); } if (b.pop > 0) for (let j = 0; j < 6; j++) { const a = j * 1.05, d = 30 + (1 - b.pop) * 40; g.save(); g.globalAlpha *= b.pop; g.translate(Math.cos(a) * d, Math.sin(a) * d); starPath(g, 8); g.fillStyle = '#ffcb3a'; g.fill(); g.restore(); } }, { x: x + W / 2 - 8, y: y - H / 2 + 6, z: 1451 + i * 2, scale: 0, hitW: 92, hitH: 92, tag: 'hjerte' + i }));
      n.onDown = () => this.hjerte(b); void r.tween(n, { scale: 1 }, 0.4, ease.back, 0.15 + i * 0.05); r.modal.push(n);
    });
    const n = r.knap('check', PAL.green, r.w - 74, 72, luk, 0.95); n.z = 1500; n.tag = 'btn-luk'; r.modal.push(n);
  }
  /** Hjertet passer på filmen: den bliver på hylden, når der kommer nye til. */
  private hjerte(b: Baand) { b.f.fav = !b.f.fav; b.pop = b.f.fav ? 1 : 0; if (b.f.fav) { sfx.magic(); if (!this.sagt) { this.sagt = true; void say('leg.hjerte'); } } else sfx.tap(); if (b.key >= 0) void films.put(b.key, b.f); }
  private sagt = false;
}
