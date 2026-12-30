import { bell, hiss, music, say, sfx, speaking, type Line } from '../engine/audio';
import { Scene, type G, type Node } from '../engine/scene';
import { fx, heartPath, starPath } from '../engine/particles';
import { button, grad, landmark } from '../art/places';
import { PAL, box, circle, clay, fill, gloss, line, path, quality, shadow, sprite } from '../art/kit';
import { Agnes } from '../art/agnes';
import { animal } from '../art/critters';
import { hand } from '../art/things';
import { TAU, clamp, dark, ease, light, pick, rand, seeded } from '../engine/util';
import { HEM, type Hem } from '../hemmeligheder';
import { save, store, type GameId } from '../store';
import { lines } from '../lines';
import { nav } from '../nav';
import { go, traet } from '../app';
import { Stempel, gem, gemt, ikon } from '../hub/faelles';
import { krone, vinger } from '../hub/kunst';
import { ugle } from '../hub/skov';

/** De store egne i hubben får hver deres side, så billedet øverst viser, hvor man skal lede. */
type Egn = 'skov' | 'eng' | 'soe' | 'bakke' | 'himmel' | 'agnes';
const EGN: Record<string, Egn> = {
  pindsvin: 'skov', ekko: 'skov', ugle: 'skov', fe: 'skov', boenne: 'eng', gynge: 'eng', melodi: 'eng', snemand: 'eng', vaek: 'eng', krone: 'soe', flaskepost: 'soe', guldfisk: 'soe', froekor: 'soe',
  drage: 'bakke', moelle: 'bakke', faar: 'bakke', nat: 'himmel', regnbue: 'himmel', ufo: 'himmel', stjerneskud: 'himmel', kildre: 'agnes', stille: 'agnes', sol: 'agnes', navn: 'agnes',
};
/** Hvordan man finder den: de fleste kræver mange tryk samme sted. Hånden i bogen viser de andre. */
const GEST: Record<string, 'raek' | 'traek' | 'stille'> = { 'hub.stille': 'stille' };
for (const k of ['bjorne.trappe', 'hub.melodi', 'hub.froekor', 'hub.faar', 'musik.trappe', 'musik.nattergal', 'musik.orkester', 'puslespil.flag', 'tog.fuglekor', 'tog.spoegelse', 'titel.navn', 'kage.regnbue', 'kage.gaver', 'gaard.orkester', 'koekken.kor']) GEST[k] = 'raek';
for (const k of ['puslespil.hat', 'toj.skoert', 'koekken.regnbuesuppe', 'koekken.taarn', 'mal.regnbue', 'mal.skaerm', 'farver.slurp']) GEST[k] = 'traek';
interface Side { sted: GameId | Egn; hem: Hem[] }
const FARVE: Record<GameId | Egn, string> = { skov: '#7fc98a', eng: '#ffb3cc', soe: '#8fd0f2', bakke: '#c9d96f', himmel: '#b9a5f0', agnes: '#ff9ab8', farver: '#ff9a8a', bjorne: '#d9a87a', kage: '#ffb3d0', tog: '#8fc4f5', mal: '#ffd27a', puslespil: '#a5d98a', toj: '#d5b0f2', gaard: '#f2a08a', musik: '#8fdccb', koekken: '#ffc98a' };
const RAEKKE: Side['sted'][] = ['agnes', 'eng', 'skov', 'soe', 'bakke', 'himmel', 'koekken', 'bjorne', 'kage', 'gaard', 'farver', 'puslespil', 'toj', 'tog', 'musik', 'mal'];
const stedet = (h: Hem): Side['sted'] => (h.sted === 'hub' || h.sted === 'titel' ? EGN[h.id.split('.')[1]] ?? 'eng' : h.sted);
const GAVER = [{ ved: 5, id: 'krone' }, { ved: 10, id: 'glimt' }, { ved: 20, id: 'vinger' }, { ved: 0, id: 'guld' }] as const;
const REGN = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue, PAL.purple];
interface Felt { hem: Hem; x: number; y: number; k: number; farve: number; hop: number; rul: number; stor: number; ryst: number; kig: number; s: Stempel }

/** Bogen med hemmeligheder: fundne i farver, ufundne som skygger, og en regnbue, der fører til gaverne. */
export class Bog extends Scene {
  name = 'bog';
  private a = new Agnes(); private leaving = false; private S = 1; private takt = 0;
  private sider: (Side | null)[] = []; private opslag = 0; private felter: Felt[][] = []; private hits: Node[] = [];
  private blad: { fra: number; til: number; p: number } | null = null; private an!: Node; private vej = 0;
  private get fund() { return store.hem.filter((id) => HEM.some((h) => h.id === id)); }

  enter() {
    music.pause(); const { w, h } = this; this.S = Math.min(w / 1180, h / 820);
    for (const sted of RAEKKE) { const l = HEM.filter((q) => stedet(q) === sted); for (let i = 0; i < l.length; i += 6) this.sider.push({ sted, hem: l.slice(i, i + 6) }); } if (this.sider.length % 2) this.sider.push(null);
    const nye = this.fund.slice(gemt('set', 0)); this.felter = this.sider.map((s, i) => (s?.hem ?? []).map((hem, j) => this.felt(hem, i, j, s!.hem.length, nye.includes(hem.id)))); this.vej = this.led(this.fund.length - nye.length);
    const f = this.sider.findIndex((s) => s?.hem.some((q) => nye.includes(q.id))); this.opslag = f >= 0 ? f >> 1 : clamp(gemt('opslag', 0), 0, this.antal - 1);
    this.knap('home', 56, 54, () => { this.leaving = true; go(nav.hub, 56, 54, '#a9dfa0'); });
    for (const s of [0, 1]) {
      const n = this.add((g) => { g.translate((s ? 1 : -1) * Math.abs(Math.sin(this.t * 3)) * 6, 0); g.scale(s ? 1 : -1, 1); sprite(g, 'bog.pil', 110, 120, (q) => { shadow(q, 0, 44, 40, 0.24); const p = circle(0, 0, 42); clay(q, p, PAL.orange, -42, 42, 6); q.lineJoin = 'round'; line(q, '#fffaf0', 14, (z) => { z.moveTo(-8, -18); z.lineTo(12, 0); z.lineTo(-8, 18); }); }); }, { x: s ? w - 52 : 52, y: h * 0.46, z: 60, hitW: 104, hitH: 120, tag: s ? 'btn-right' : 'btn-left' });
      n.update = (dt) => { const on = s ? this.opslag < this.antal - 1 : this.opslag > 0; n.enabled = on; n.alpha = clamp(n.alpha + (on ? 5 : -5) * dt); }; n.onDown = () => this.bladr(s ? 1 : -1);
    }
    this.gaver(); this.agnes(); this.slots(); gem('set', this.fund.length); save();
    void this.wait(0.7).then(() => this.farv());
  }
  leave() { gem('opslag', this.opslag); save(); for (const f of this.felter.flat()) f.s.slip(); }
  private get antal() { return this.sider.length / 2; }
  private knap(k: 'home', x: number, y: number, f: () => void) { const n = this.add((g) => sprite(g, 'btn' + k + PAL.pink, 130, 130, (q) => button(q, k, PAL.pink)), { x, y, z: 70, hitW: 110, hitH: 110, tag: 'btn-home' }); n.onDown = () => sfx.tap(); n.onTap = () => { if (!this.leaving) f(); }; }

  // ---- Felterne: ét for hver hemmelighed ----
  private get bog() { const { w, h, S } = this, b = Math.min(w - 150, 1090 * S), H = Math.min(h * 0.815, 690 * S); return { x: w / 2, y: h * 0.018 + H / 2, b, H }; }
  private felt(hem: Hem, side: number, j: number, n: number, ny: boolean): Felt {
    const { x, y, b, H } = this.bog, r = Math.ceil(n / 2), top = y - H / 2 + H * 0.2, plads = H * 0.775, X = x + (side % 2 ? 1 : -1) * b * 0.25, alene = n % 2 === 1 && j === n - 1, k = Math.min(1.24 * this.S, (plads / r / 178) * 0.97, (b * 0.22) / 164);
    const f: Felt = { hem, x: X + (alene ? 0 : (j % 2 ? 1 : -1) * b * 0.112), y: top + (plads * (Math.floor(j / 2) + 0.5)) / r, k, farve: store.hem.includes(hem.id) && !ny ? 1 : 0, hop: 0, rul: 0, stor: 0, ryst: 0, kig: 0, s: new Stempel(184, 92, 92, () => 5, (g) => hem.tegn(g, this.t), 0.9) }; return f;
  }
  private slots() {
    for (const n of this.hits) n.dead = true; this.hits = [];
    for (const i of [this.opslag * 2, this.opslag * 2 + 1]) {
      const s = this.sider[i]; if (!s) continue;
      for (const f of this.felter[i]) this.hits.push(this.add(() => {}, { x: f.x, y: f.y, z: 20, hitW: 176 * f.k, hitH: 170 * f.k, tag: 'hem:' + f.hem.id, onDown: () => this.tryk(f, s) }));
      const { x, y, b, H } = this.bog, m = this.add(() => {}, { x: x + (i % 2 ? 1 : -1) * b * 0.25, y: y - H / 2 + H * 0.1, z: 20, hitW: 210 * this.S, hitH: 124 * this.S, tag: 'sted', onDown: () => { this.maerke[i] = 1; sfx.boing(); if (!speaking) void say(s.sted in EGNE ? this.hint(s) : (`g.${s.sted}` as Line)); } }); this.hits.push(m);
    }
  }
  private maerke: Record<number, number> = {};
  private hint(s: Side, hem?: Hem): Line { const egen = `bog.${hem?.id}`; return (hem && egen in lines ? egen : hem?.sted === 'titel' ? 'bog.titel' : `bog.${s.sted}`) as Line; }
  private haand: Node | null = null;
  /** En hånd viser bevægelsen oven på skyggen: mange tryk, en række, et træk eller helt stille. */
  private viser(f: Felt) {
    if (this.haand) this.haand.dead = true; const t0 = this.t, gest = GEST[f.hem.id] ?? 'tryk', R = 58 * f.k; let slag = -1;
    const n = (this.haand = this.add((g) => {
      const t = this.t - t0, a = clamp(Math.min(t * 5, (3.2 - t) * 4)), p = t / 0.45, i = Math.floor(p), ned = gest === 'stille' ? 1 : gest === 'traek' ? 1 : Math.max(0, Math.sin((p - i) * Math.PI)), v = (t % 1.5) / 1.1;
      const x = gest === 'raek' ? ((i % 3) - 1) * R : gest === 'traek' ? (ease.inOut(clamp(v)) * 2 - 1) * R : 0; g.globalAlpha = a;
      if (gest !== 'stille' && ned > 0.6) { g.strokeStyle = '#ffb02e'; g.lineWidth = 6; g.beginPath(); g.arc(x, 0, 20 + ned * 14, 0, TAU); g.stroke(); }
      if (gest === 'stille') for (let k = 0; k < 3; k++) { const u = (t * 0.5 + k / 3) % 1; g.globalAlpha = a * Math.sin(u * Math.PI); g.fillStyle = '#7a6bb8'; g.font = `700 ${Math.round(24 + u * 22)}px Fredoka, sans-serif`; g.fillText('z', 26 + u * 44, -20 - u * 62); }
      g.globalAlpha = a; g.translate(x, (1 - ned) * -26); g.scale(0.8, 0.8); hand(g);
    }, { x: f.x, y: f.y, z: 90 })); n.bag = true;
    n.update = () => { const t = this.t - t0; if (t > 3.2) n.dead = true; const i = Math.floor(t / 0.45 - 0.5); if (i > slag && i < 6 && gest !== 'stille' && gest !== 'traek') { slag = i; if (i >= 0) sfx.tick(); } };
  }
  private vaelg = 0;
  private tryk(f: Felt, s: Side) {
    if (this.blad || this.leaving) return; const c = FARVE[s.sted];
    if (f.farve < 1) { f.ryst = 1; f.kig = 1.8; sfx.hoot(); fx.puff(f.x, f.y, light(c, 0.4), 6); this.maerke[this.sider.indexOf(s)] = 1; this.a.react('think', 2); this.viser(f); void this.after(say(this.hint(s, f.hem))); return; }
    this.a.react('cheer', 1.4); bell(660 * 2 ** (pick([0, 2, 4, 7, 9]) / 12), 0.25);
    switch (this.vaelg++ % 4) {
      case 0: void this.tween(f, { hop: 60 * this.S }, 0.24, ease.out).then(() => this.tween(f, { hop: 0 }, 0.5, ease.bounce)); sfx.boing(); fx.sparkle(f.x, f.y, '#ffd75e', 14, 300); break;
      case 1: f.rul = 0; void this.tween(f, { rul: TAU }, 0.8, ease.inOut).then(() => { f.rul = 0; }); sfx.whoosh(); fx.sparkle(f.x, f.y, c, 14, 320); break;
      case 2: void this.tween(f, { stor: 1 }, 0.4, ease.back).then(() => { fx.sparkle(this.bog.x, this.bog.y, '#ffffff', 22, 480); return this.wait(1.3); }).then(() => this.tween(f, { stor: 0 }, 0.4, ease.inOut)); sfx.grow(); break;
      default: for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, n = this.add((g) => f.s.tegn(g, this.takt), { x: f.x, y: f.y, z: 80, scale: 0.1 }); void this.tween(n, { x: f.x + Math.cos(a) * 190, y: f.y + Math.sin(a) * 170, scale: 0.5 * f.k, rot: rand(1, -1) }, 0.6, ease.out).then(() => this.tween(n, { scale: 0 }, 0.35, ease.in)).then(() => { n.dead = true; }); } sfx.magic(); fx.hearts(f.x, f.y, 8);
    }
  }
  /** Nye fund begynder som skygger og får farve, mens hun ser på. */
  private farv() {
    const l = [this.opslag * 2, this.opslag * 2 + 1].flatMap((i) => this.felter[i] ?? []).filter((f) => f.farve === 0 && store.hem.includes(f.hem.id));
    l.forEach((f, i) => void this.wait(i * 0.5).then(() => { sfx.magic(); bell(660 * 2 ** ([0, 4, 7, 12][i % 4] / 12), 0.3); fx.sparkle(f.x, f.y, '#ffd75e', 26, 420); f.farve = 0.01; void this.tween(f, { farve: 1 }, 0.7, ease.lin); void this.tween(f, { hop: 40 }, 0.3, ease.out).then(() => this.tween(f, { hop: 0 }, 0.5, ease.bounce)); this.a.react('cheer', 2); }));
  }
  private bladr(d: number) {
    const til = this.opslag + d; if (this.blad || this.leaving || til < 0 || til >= this.antal) return; hiss(3200, { to: 900, dur: 0.35, vol: 0.22, q: 0.5 }); if (this.haand) this.haand.dead = true; this.blad = { fra: this.opslag, til, p: 0 }; this.opslag = til; for (const n of this.hits) n.dead = true;
    void this.tween(this.blad, { p: 1 }, 0.62, ease.inOut).then(() => { this.felter.forEach((l, i) => { if (i >> 1 !== til) for (const f of l) f.s.slip(); }); this.blad = null; this.slots(); this.farv(); });
  }

  // ---- Siderne tegnes selv, så de kan bladre ----
  private side(g: G, i: number) {
    const s = this.sider[i], hoejre = i % 2 === 1, { x, y, b, H } = this.bog, B = b / 2, c = s ? FARVE[s.sted] : '#d9c8f0', S = this.S; g.save(); g.translate(x + (hoejre ? B / 2 : -B / 2), y);
    sprite(g, `bog.side${c}${hoejre}`, B + 4, H + 4, (q) => {
      const p = box(-B / 2, -H / 2, B, H, hoejre ? [4, 26, 26, 4] : [26, 4, 4, 26]); fill(q, p, '#fff8e8'); q.save(); q.clip(p); const m = q.createLinearGradient(hoejre ? -B / 2 : B / 2, 0, hoejre ? -B / 2 + 90 : B / 2 - 90, 0); m.addColorStop(0, 'rgba(120,80,50,.3)'); m.addColorStop(0.25, 'rgba(120,80,50,.1)'); m.addColorStop(1, 'rgba(120,80,50,0)'); q.fillStyle = m; q.fillRect(-B / 2, -H / 2, B, H); q.restore();
      const r = box(-B / 2 + 18, -H / 2 + 18, B - 36, H - 36, 20); q.strokeStyle = light(c, 0.35); q.lineWidth = 5; q.stroke(r); q.setLineDash([2, 15]); q.lineCap = 'round'; q.strokeStyle = c; q.lineWidth = 6; q.stroke(box(-B / 2 + 30, -H / 2 + 30, B - 60, H - 60, 14)); q.setLineDash([]);
      for (const [a, d] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { q.save(); q.translate(a * (B / 2 - 24), d * (H / 2 - 24)); fill(q, circle(0, 0, 17), '#fff8e8'); starPath(q, 14); q.fillStyle = c; q.fill(); q.restore(); }
    });
    g.restore(); if (!s) return;
    g.save(); g.translate(x + (hoejre ? 1 : -1) * B / 2, y - H / 2 + H * 0.1); const p = this.maerke[i] ?? 0; g.rotate(Math.sin(this.t * 26) * 0.12 * p); g.scale(S * (1 + p * 0.25), S * (1 + p * 0.25)); sprite(g, 'bog.m' + s.sted, 240, 132, (q) => { q.save(); q.scale(1, 1); fill(q, box(-104, -54, 208, 108, 54), '#ffffff'); clay(q, box(-98, -48, 196, 96, 48), light(c, 0.45), -48, 48, 4); q.restore(); q.save(); q.beginPath(); q.rect(-120, -80, 240, 126); q.clip(); emblem(q, s.sted); q.restore(); }); g.restore();
    for (const f of this.felter[i]) if (f.stor <= 0) this.tegnFelt(g, f, c);
  }
  private tegnFelt(g: G, f: Felt, c: string) {
    const { hem } = f, bx = this.bog; g.save(); const st = f.stor; g.translate(f.x + (bx.x - f.x) * st + Math.sin(this.t * 38) * 7 * f.ryst, f.y + (bx.y - f.y) * st - f.hop); g.rotate(f.rul + Math.sin(this.t * 1.4 + f.x) * 0.025 * f.farve); const k = f.k * (1 + st * 2.4); g.scale(k, k);
    if (st <= 0) sprite(g, 'bog.plet' + c, 190, 186, (q) => { fill(q, circle(0, 4, 80), light(c, 0.72)); q.setLineDash([3, 13]); q.lineCap = 'round'; q.strokeStyle = light(c, 0.3); q.lineWidth = 4; q.stroke(circle(0, 4, 84)); });
    if (f.farve < 1) { g.save(); g.globalAlpha *= 1 - f.farve; const bl = 1 + Math.sin(this.t * 2 + f.y) * 0.012; g.scale(bl, bl); this.skygge(g, hem, c); if (f.kig > 0) { const o = clamp(Math.min(f.kig * 4, (1.8 - f.kig) * 6)); for (const s of [-1, 1]) { fill(g, path((q) => q.ellipse(s * 15, 4, 11, 13 * o, 0, 0, TAU)), '#ffffff'); fill(g, path((q) => q.ellipse(s * 15 + Math.sin(this.t * 5) * 4, 5, 5.4, 7 * o, 0, 0, TAU)), '#4a3560'); } } g.restore(); }
    if (f.farve > 0) { g.save(); g.globalAlpha *= f.farve; f.s.tegn(g, this.takt); g.restore(); const q = (this.t * 0.45 + f.x * 0.013 + f.y * 0.007) % 1; if (q < 0.3) { g.translate(Math.cos(f.y) * 54, Math.sin(f.x) * 50); g.rotate(this.t); starPath(g, 15 * Math.sin((q / 0.3) * Math.PI), 0.32, 4); g.fillStyle = '#ffffff'; g.fill(); } } g.restore();
  }
  /** En blød skygge i sidens farve: formen kan anes, men ikke mere. */
  private skygge(g: G, hem: Hem, c: string) {
    sprite(g, 'bog.sk' + hem.id, 184, 184, (q) => { const Q = quality * 0.6, cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(184 * Q); const m = cv.getContext('2d')!; m.setTransform(Q, 0, 0, Q, 92 * Q, 92 * Q); hem.tegn(m, 1); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-in'; const s = m.createLinearGradient(0, 0, 0, cv.height); s.addColorStop(0, dark(c, 0.06)); s.addColorStop(1, dark(c, 0.2)); m.fillStyle = s; m.fillRect(0, 0, cv.width, cv.height); q.globalAlpha = 0.55; q.drawImage(cv, -92, -92, 184, 184); cv.width = 0; }, 0.6);
  }
  drawBack(g: G) {
    const { w, h, t, S } = this; grad(g, w, h, '#3b3a80', '#6a5fb8', '#a487cf'); const r = seeded(5);
    for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h * 0.92, q = 0.35 + 0.5 * Math.abs(Math.sin(t * 0.9 + i)); if (i % 6 === 0) { g.save(); g.globalAlpha = q; g.translate(x, y); starPath(g, 9); g.fillStyle = '#ffe9a8'; g.fill(); g.restore(); } else { g.globalAlpha = q; fill(g, circle(x, y, 1.4 + (i % 3)), '#fff8dc'); } } g.globalAlpha = 1;
    const { x, y, b, H } = this.bog; g.save(); g.translate(x, y);
    sprite(g, 'bog.laag', b + 90, H + 70, (q) => { q.shadowColor = 'rgba(30,16,60,.45)'; q.shadowBlur = 22; q.shadowOffsetY = 12; fill(q, box(-b / 2 - 20, -H / 2 - 8, b + 40, H + 26, 32), '#7a4fc0'); q.shadowColor = 'transparent'; clay(q, box(-b / 2 - 20, -H / 2 - 8, b + 40, H + 26, 32), '#9b6bdf', -H / 2, H / 2 + 18, 8); for (const [a, d] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) clay(q, circle(a * (b / 2 + 2), d * (H / 2) + 5, 26), '#ffcb3a', d * (H / 2) - 21, d * (H / 2) + 31, 4); for (let i = 3; i > 0; i--) fill(q, box(-b / 2 - i * 3, -H / 2 + 4, b + i * 6, H + i * 3.4, 26), i % 2 ? '#efe0c4' : '#fff6e2'); }, 0.8); g.restore();
    const o = this.opslag, l = this.blad;
    if (!l) { this.side(g, o * 2); this.side(g, o * 2 + 1); }
    else { // Bladet vender om ryggen: den ene side klapper sammen, den anden folder sig ud
      const frem = l.til > l.fra, v = frem ? l.fra * 2 : l.til * 2, hj = frem ? l.til * 2 + 1 : l.fra * 2 + 1, p = frem ? l.p : 1 - l.p, k = Math.cos(p * Math.PI); this.side(g, v); this.side(g, hj); g.save(); g.translate(x, 0); g.transform(Math.max(0.001, Math.abs(k)), Math.sin(p * Math.PI) * -0.1 * Math.sign(k || 1), 0, 1, 0, 0); g.translate(-x, 0); this.side(g, p < 0.5 ? (frem ? l.fra : l.til) * 2 + 1 : (frem ? l.til : l.fra) * 2); g.globalAlpha = Math.sin(p * Math.PI) * 0.28; g.fillStyle = '#5a3a6a'; const q = b / 2; g.fillRect(p < 0.5 ? x : x - q, y - H / 2, q, H); g.restore();
    }
    this.sti(g, S);
  }
  drawFront(g: G) { for (const l of this.felter) for (const f of l) if (f.stor > 0) { g.save(); g.globalAlpha = f.stor * 0.45; g.fillStyle = '#2a2250'; g.fillRect(0, 0, this.w, this.h); g.restore(); g.save(); g.translate(this.bog.x, this.bog.y); g.rotate(this.t * 0.5); g.globalAlpha = f.stor * 0.8; for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); g.fillStyle = 'rgba(255,240,170,.5)'; g.beginPath(); g.moveTo(-20, -90); g.lineTo(20, -90); g.lineTo(52, -330 * this.S); g.lineTo(-52, -330 * this.S); g.fill(); } g.restore(); this.tegnFelt(g, f, '#fff'); } }

  // ---- Regnbuestien med gaver ved 5, 10, 20 og alle ----
  private get spor() { return { x0: 128, x1: this.w - 74, y: this.h * 0.935 }; }
  private stop(i: number) { const ved = GAVER[i].ved || HEM.length; return { ved, x: [0.24, 0.46, 0.7, 1][i] }; }
  /** Fra antal fundne til sted på stien. */
  private led(n: number) { let a = { ved: 0, x: 0 }; for (let i = 0; i < 4; i++) { const b = this.stop(i); if (n <= b.ved) return a.x + ((b.x - a.x) * (n - a.ved)) / Math.max(1, b.ved - a.ved); a = b; } return 1; }
  private sti(g: G, S: number) {
    const { x0, x1, y } = this.spor, l = x1 - x0, H = 34 * S; g.save(); g.translate((x0 + x1) / 2, y); sprite(g, 'bog.sti', l + 50, H + 30, (q) => { q.shadowColor = 'rgba(30,16,60,.35)'; q.shadowBlur = 9; q.shadowOffsetY = 5; fill(q, box(-l / 2 - 14, -H / 2 - 6, l + 28, H + 12, H / 2 + 6), '#fff8e8'); q.shadowColor = 'transparent'; fill(q, box(-l / 2 - 6, -H / 2, l + 12, H, H / 2), '#e3d8ef'); for (let i = 1; i < 40; i++) fill(q, circle(-l / 2 + (l * i) / 40, 0, 2.6), '#cfc0e2'); }); g.restore();
    const e = x0 + l * this.vej; if (this.vej > 0) { g.save(); g.beginPath(); g.roundRect(x0 - 6, y - H / 2, e - x0 + 12, H, H / 2); g.clip(); REGN.forEach((c, i) => { g.fillStyle = c; g.fillRect(x0 - 8, y - H / 2 + (i * H) / 6, e - x0 + 16, H / 6 + 1); }); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x0 - 8, y - H / 2, e - x0 + 16, H * 0.22); g.restore(); }
  }
  private gaver() {
    const { x0, x1, y } = this.spor, fik = () => gemt<string[]>('fik', []);
    GAVER.forEach(({ id }, i) => {
      const { ved, x } = this.stop(i), S = this.S * (i === 3 ? 1.12 : 0.95), st = { aab: fik().includes(id) ? 1 : 0, l: 0 }, kan = () => this.fund.length >= ved, n = this.add((g) => {
        const klar = kan() && st.aab < 1; if (klar) { g.save(); g.rotate(this.t * 0.8); g.globalAlpha = 0.6 + Math.sin(this.t * 4) * 0.2; for (let k = 0; k < 8; k++) { g.rotate(TAU / 8); g.fillStyle = '#ffe98a'; g.beginPath(); g.moveTo(-7, -34); g.lineTo(7, -34); g.lineTo(13, -78); g.lineTo(-13, -78); g.fill(); } g.restore(); g.rotate(Math.sin(this.t * 9) * 0.08); g.translate(0, -Math.abs(Math.sin(this.t * 4.5)) * 8); }
        g.rotate(Math.sin(this.t * 34) * 0.14 * st.l);
        if (st.aab >= 1) { const paa = gemt<Record<string, boolean>>('paa', {})[id]; sprite(g, 'bog.fad', 130, 130, (q) => { shadow(q, 0, 46, 46, 0.22); clay(q, circle(0, 0, 47), '#fffaf0', -47, 47, 6); }); line(g, paa ? '#4fbf63' : '#e0d3ea', 7, (q) => q.arc(0, 0, 47, 0, TAU)); this.pris(g, id); }
        else sprite(g, 'bog.gave' + i + klar, 130, 130, (q) => { const c = klar ? [PAL.pink, PAL.blue, PAL.green, PAL.yellow][i] : '#b9aed6', b = klar ? '#fff3c4' : '#d9d0ea'; shadow(q, 0, 46, 48, 0.24); clay(q, box(-38, -18, 76, 62, 9), c, -18, 44, 5); clay(q, box(-44, -32, 88, 24, 8), light(c, 0.12), -32, -8, 4); fill(q, box(-8, -32, 16, 76, 2), b); for (const s of [-1, 1]) { q.save(); q.translate(s * 15, -42); q.rotate(s * 0.45); line(q, b, 9, (z) => z.ellipse(0, 0, 14, 8, 0, 0, TAU)); q.restore(); } clay(q, circle(0, -36, 8), b, -44, -28, 2); });
      }, { x: x0 + (x1 - x0) * x, y: y - 14 * this.S, z: 40 + i, scale: S, hitW: 112, hitH: 118, tag: 'gave:' + id });
      n.onDown = () => {
        if (this.leaving) return; if (!kan()) { st.l = 1; void this.tween(st, { l: 0 }, 0.7); sfx.snap(); const e = this.an.x; for (let k = 0; k < 9; k++) void this.wait(k * 0.07).then(() => { sfx.tick(); fx.sparkle(e + ((n.x - e) * k) / 8, y, '#ffe27a', 2, 70); }); return; }
        const paa = gemt<Record<string, boolean>>('paa', {}); if (st.aab < 1) { st.aab = 1; gem('fik', [...fik(), id]); paa[id] = true; sfx.fanfare(); sfx.magic(); fx.sparkle(n.x, n.y, '#ffd75e', 34, 520); for (let k = 0; k < 60; k++) fx.emit({ x: rand(this.w), y: rand(-20, -260), vx: rand(60, -60), vy: rand(260, 130), g: 60, life: rand(4, 2.4), size: rand(17, 10), vr: rand(9, -9), color: pick(REGN), kind: 'confetti', drag: 0.8 }); void say(id === 'guld' ? 'bog.alle' : 'bog.gave'); } else { paa[id] = !paa[id]; sfx.pop(); }
        gem('paa', paa); save(); n.poke(9); this.a.react('cheer', 2.4); if (paa[id]) { const f = this.add((g) => this.pris(g, id), { x: n.x, y: n.y - 40, z: 90 }); void this.tween(f, { x: this.an.x, y: this.an.y - 90 * this.S }, 0.6, ease.inOut).then(() => { f.dead = true; fx.sparkle(this.an.x, this.an.y - 80 * this.S, '#ffd75e', 14, 260); }); }
      };
    });
  }
  private pris(g: G, id: string) {
    if (id === 'krone') { g.translate(0, 14); krone(g, 0.8); } else if (id === 'vinger') { g.save(); g.scale(0.36, 0.36); g.translate(0, 104); vinger(g, this.t * 0.6); g.restore(); } else if (id === 'glimt') for (const [x, y, r, c] of [[-14, 8, 19, '#ffcb3a'], [15, -10, 14, '#ff8fba'], [18, 18, 9, '#6cc4ef']] as const) { g.save(); g.translate(x, y); g.rotate(Math.sin(this.t * 2 + x) * 0.3); starPath(g, r); g.fillStyle = c; g.fill(); g.restore(); }
    else sprite(g, 'bog.guld', 90, 90, (q) => guldpokal(q));
  }
  private agnes() {
    const { x0, x1, y } = this.spor, n = (this.an = this.add((g) => { const paa = gemt<Record<string, boolean>>('paa', {}); if (paa.vinger) vinger(g, this.t); this.a.draw(g); if (paa.krone) { g.translate(0, -278 - this.a['hop']); g.rotate(this.a['tilt']); krone(g, 1.05); } }, { x: x0, y: y + 12 * this.S, z: 38, scale: 0.42 * this.S, hitW: 220, hitH: 330, hitY: -140, tag: 'agnes' })), til = this.led(this.fund.length);
    n.x = x0 + (x1 - x0) * this.vej; n.update = () => { let x = x0 + (x1 - x0) * this.vej; for (let i = 0; i < 4; i++) { const g = x0 + (x1 - x0) * this.stop(i).x; if (Math.abs(g - x) < 84 * this.S) x = g - 84 * this.S; } n.x += (x - n.x) * 0.15; if (this.finger && this.t - this.finger.t < 3) this.a.lookAt(this.finger.x - n.x, this.finger.y - n.y); if (gemt<Record<string, boolean>>('paa', {}).glimt && Math.random() < 0.05) fx.emit({ x: n.x + rand(30, -30), y: n.y - rand(90), vy: -26, life: 0.9, size: 13, color: pick(['#ffd75e', '#ff8fba', '#8fd6f5']), kind: 'star' }); };
    n.onDown = () => { this.a.react(pick(['wave', 'cheer'] as const), 1.6); sfx.giggle(); fx.hearts(n.x, n.y - 100 * this.S, 4); }; void this.wait(0.9).then(() => { if (til > this.vej) { sfx.slide(); this.a.react('cheer', 1.6); } return this.tween(this, { vej: til } as never, 1.2, ease.inOut); });
  }

  // ---- Fingeren bladrer ----
  private sv: { x: number; id: number } | null = null;
  down(id: number, x: number, y: number) { this.sv = { x, id }; super.down(id, x, y); }
  rawDown(_id: number, x: number, y: number) { if (!this.blad) { sfx.tick(); fx.sparkle(x, y, '#ffe9a8', 7, 150); } return true; }
  move(id: number, x: number, y: number) { super.move(id, x, y); const s = this.sv; if (s?.id === id && Math.abs(x - s.x) > 110) { this.sv = null; this.bladr(x < s.x ? 1 : -1); } }
  update(dt: number) {
    if (traet(this) && !this.leaving) { this.leaving = true; go(nav.hub, 56, 54, '#a9dfa0'); }
    this.takt++; this.a.step(dt); for (const l of this.felter) for (const f of l) { f.ryst = Math.max(0, f.ryst - dt * 1.6); f.kig -= dt; } for (const k in this.maerke) this.maerke[k] = Math.max(0, this.maerke[k] - dt * 1.3);
    if (this.idle > 8 && !this.blad) { this.idle = 3; const l = this.hits.filter((n) => n.tag.startsWith('hem:')), n = pick(l), f = this.felter.flat().find((q) => 'hem:' + q.hem.id === n?.tag); if (f) { if (f.farve < 1) f.kig = 1.8; else void this.tween(f, { hop: 26 }, 0.2, ease.out).then(() => this.tween(f, { hop: 0 }, 0.4, ease.bounce)); } }
  }
}
const EGNE: Record<Egn, true> = { skov: true, eng: true, soe: true, bakke: true, himmel: true, agnes: true };

/** Stedets billede øverst på siden, så hun kan se, hvor hun skal lede. */
function emblem(g: G, s: Side['sted']) {
  const i = (w: Parameters<typeof ikon>[1], x: number, k: number, y = 4) => { g.save(); g.translate(x, y); g.scale(k, k); ikon(g, w); g.restore(); };
  if (s === 'skov') { for (const [x, k] of [[-58, 0.8], [58, 0.72]]) { g.save(); g.translate(x, 40); g.scale(k, k); for (const [y, b] of [[0, 34], [-26, 27], [-50, 20]]) clay(g, path((p) => { p.moveTo(-b, y); p.lineTo(0, y - 46); p.lineTo(b, y); p.closePath(); }), '#3f9e63', y - 46, y, 4); g.restore(); } g.save(); g.translate(0, 38); g.scale(0.95, 0.95); ugle(g, 1, 0.3); g.restore(); }
  else if (s === 'eng') { i('blomst', -54, 0.6); i('blomst', 54, 0.6); i('blomst', 0, 0.78); }
  else if (s === 'soe') { clay(g, path((p) => p.ellipse(0, 34, 92, 16, 0, 0, TAU)), '#6cc4ef', 18, 50, 4); g.save(); g.translate(0, 42); g.scale(0.44, 0.44); animal(g, 'and', { t: 0.9, happy: true, open: 0.2 }); g.restore(); }
  else if (s === 'bakke') { clay(g, path((p) => { p.moveTo(-94, 48); p.quadraticCurveTo(0, -14, 94, 48); p.closePath(); }), '#9ed36f', 8, 48, 4); clay(g, path((p) => { p.moveTo(-15, 24); p.lineTo(-10, -20); p.lineTo(10, -20); p.lineTo(15, 24); p.closePath(); }), '#fff3e0', -20, 24, 3); clay(g, path((p) => { p.moveTo(-14, -18); p.quadraticCurveTo(0, -46, 14, -18); p.closePath(); }), '#e2605a', -36, -18, 2); g.save(); g.translate(0, -22); g.rotate(0.5); for (let k = 0; k < 4; k++) { g.rotate(TAU / 4); clay(g, box(-1, -36, 11, 32, 2), k % 2 ? '#ffd9e6' : '#cfe9ff', -36, -4, 1.5); } clay(g, circle(0, 0, 5), '#ffcb3a', -5, 5, 1); g.restore(); }
  else if (s === 'himmel') { i('sol', -46, 0.66, 0); i('maane', 48, 0.6, 0); i('stjerne', 2, 0.3, 22); }
  else if (s === 'agnes') { const a = new Agnes(); a.t = 1; for (let k = 0; k < 30; k++) a.step(0.02); g.save(); g.translate(0, 95); g.scale(0.5, 0.5); a.draw(g); g.restore(); for (const x of [-72, 72]) { g.save(); g.translate(x, 4); g.beginPath(); heartPath(g, 14); g.fillStyle = '#ff6b8e'; g.fill(); g.restore(); } }
  else { g.translate(0, s === 'koekken' ? 44 : 42); const k = s === 'koekken' ? 0.4 : s === 'kage' || s === 'tog' ? 0.5 : 0.46; g.scale(k, k); landmark(g, s as GameId, 1); }
}
/** Pokalen for alle hemmeligheder. */
export function guldpokal(g: G) {
  for (const s of [-1, 1]) line(g, '#e8a92a', 7, (q) => q.ellipse(s * 25, -14, 11, 13, 0, 0, TAU)); clay(g, path((p) => { p.moveTo(-27, -34); p.lineTo(27, -34); p.quadraticCurveTo(26, 6, 0, 10); p.quadraticCurveTo(-26, 6, -27, -34); }), '#ffcb3a', -34, 10, 5); clay(g, box(-6, 6, 12, 16, 2), '#ffcb3a', 6, 22, 2); clay(g, box(-20, 20, 40, 13, 5), '#e8a92a', 20, 33, 3); g.save(); g.translate(0, -14); g.beginPath(); heartPath(g, 12); g.fillStyle = '#ff6b8e'; g.fill(); g.restore(); gloss(g, -15, -24, 5, 8, 0.1, 0.6);
}
