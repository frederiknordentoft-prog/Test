import { Play } from '../scenes/play';
import type { G, Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, box, circle, clay, fill, line, oval, path, poly, shadow, sprite, live } from '../art/kit';
import { Elin } from '../art/elin';
import { Dryp } from '../art/dryp';
import { FIGS, type FigId } from '../art/figures';
import { icon } from '../art/icons';
import { audioCtx, buses, clip, hush, music, say, sfx, type Line } from '../engine/audio';
import { FX, echo, playSound, recorder, warm, type FxId } from '../engine/rec';
import { clamp, ease, lerp, light, pick, rand, sample, shuffle, mix } from '../engine/util';
import { lines } from '../lines';
import { raps, store, type Rap, type Sound } from '../store';
import { rhymeOf, spell, word, type WordId } from '../words';
import { BEATS, Groove, Kit, envelope, fit, type Fit, type Part } from './beats';
import { PAD, W, blaster, crowd, disc, micHead, micInHand, micStand, tape } from './rapkunst';

type Pair = { key: Line; a: WordId; b: WordId };
type Phase = 'beat' | 'rim' | 'hoer' | 'optag' | 'afspil';
/** Alle rim, der er skrevet en rap-linje til. a er det ord, der kommer først i linjen; b er rimordet. */
const PAIRS: Pair[] = (Object.keys(lines) as Line[]).flatMap((key) => {
  const m = /^rap\.(\w+)-(\w+)$/.exec(key); if (!m) return [];
  const at = (w: string) => lines[key].toLowerCase().split(/[^a-zæøå]+/).indexOf(spell(w as WordId));
  const [a, b] = at(m[1]) <= at(m[2]) ? [m[1], m[2]] : [m[2], m[1]]; return [{ key, a: a as WordId, b: b as WordId }];
});
const pairOf = (key: string) => PAIRS.find((p) => p.key === key);

interface Cue { at: number; words: [WordId, number][]; fit?: Fit; free?: boolean }
interface Voice { from: number; to: number; env: Float32Array; rate: number; vol: number }
interface Show { kind: 'hoer' | 'optag' | 'afspil'; cues: Cue[]; hooks: number[]; end: number; srcs: AudioScheduledSourceNode[]; talk: Voice[]; mic: boolean; t0: number; done?: boolean }
/** Slag fra optagelsens begyndelse til første takt: barnet må gerne starte lidt før. */
const LEAD = 3;
type PadId = keyof typeof PAD;

/** Rapscenen: vælg et beat, byg fire rim, hør Dryp rappe dem, og rap så selv. */
export class RapScene extends Play {
  id = 'rap' as const;
  phase: Phase = 'beat';
  private bi = -1; private slots: (Pair | null)[] = [null, null, null, null]; private slot = 0; private first: WordId | null = null;
  private elin = new Elin(); private dryp = new Dryp(); private eN!: Node; private dN!: Node; private figs: { id: FigId; n: Node; joy: number }[] = [];
  private groove: Groove | null = null; private show: Show | null = null; private voice: { stop(): void } | null = null;
  private tok = 0; private ui: Node[] = []; private chips: Node[] = []; private strip!: Node; private slotN: Node[] = [];
  private b = 0; private last = 0; private power = 0; private hist = new Float32Array(20); private histT = 0; private joy = 0; private cueX = 0; private people = 0; private veil = 0;
  private cur: { key?: number; rap: Rap; fx: FxId } | null = null; private told = new Set<string>(); private busyMic = false; private count = 0; private kits = new WeakMap<BaseAudioContext, Kit>();

  setup() {
    music.pause(); const { w, h } = this, cx = w / 2;
    this.add((g) => this.riser(g), { z: 1 });
    this.dN = this.add((g) => { g.save(); g.translate(0, this.phase === 'optag' || this.phase === 'afspil' ? 0 : -this.hop(6)); g.translate(0, -150); live(g, 'rap-dryp', 380, 420, (q) => { q.translate(0, 150); this.dryp.draw(q); }); g.restore(); if (this.phase === 'hoer') { g.save(); g.translate(2, 6); micStand(g, 152); g.restore(); } }, { x: cx - 330, y: h * 0.66, scale: 0.8, z: 5, hitW: 170, hitH: 270, hitY: -135, tag: 'dryp' });
    this.dN.onDown = () => { if (!this.show) { this.dryp.react('wave', 1.2); void say(this.prompt()); } else { this.dryp.react('cheer', 1); this.beatless(this.dryp); } };
    this.eN = this.add((g) => { const mic = this.holds(), hop = this.hop(mic ? 13 : 7); g.save(); g.translate(0, -hop); g.rotate(Math.sin(this.b * Math.PI) * (mic ? 0.05 : 0.02)); g.scale(1 + (mic ? 0.02 : 0) * (1 - hop / 13), 1); g.save(); g.translate(0, -165); live(g, 'rap-elin', 380, 440, (q) => { q.translate(0, 165); this.elin.draw(q); }); g.restore(); if (mic && this.elin.pose === 'think') micInHand(g); g.restore(); }, { x: cx + 330, y: h * 0.66, scale: 0.8, z: 6, hitW: 150, hitH: 290, hitY: -145, tag: 'elin' });
    this.eN.onDown = () => { this.elin.react('cheer', 1.1); this.beatless(this.elin); if (!this.show?.mic) sfx.giggle(); fx.hearts(this.eN.x, this.eN.y - 260 * this.eN.scale, 4); };
    const mine = store.figs.filter((f) => f !== 'elin' && f !== 'dryp'); this.figs = sample(mine, 3).map((id, i) => {
      const F = FIGS[id], f = { id, joy: 0, n: null! as Node };
      f.n = this.add((g) => { const o = Math.abs(Math.sin((this.b + i * 0.02) * Math.PI)); g.translate(0, -o * (10 + f.joy * 60)); g.rotate(Math.sin((this.b + i) * Math.PI) * 0.07); g.scale(1 + (1 - o) * 0.03, 1 - (1 - o) * 0.035); const k = 170 / F.h, H = F.h * 1.4 + 60; g.translate(0, -F.h * 0.6); live(g, 'rap-' + id, F.h * 1.6 + 70, H, (q) => { q.translate(0, F.h * 0.6); F.draw(q, { t: this.t, seed: i * 2.3, happy: f.joy > 0.05 || (this.groove !== null && Math.floor(this.b / 8 + i / 3) % 3 === 0), open: 0.3 + this.power * 0.5 }); }, Math.min(1, k * 1.15)); }, { x: cx + (i - 1) * 200, y: h * 0.62, scale: 170 / F.h, z: 2, hitW: F.h * 0.8, hitH: F.h, hitY: -F.h / 2, tag: 'fig:' + id });
      f.n.onDown = () => { f.joy = 1; F.tap(); }; f.n.update = (dt) => (f.joy = Math.max(0, f.joy - dt * 1.6)); return f;
    });
    (['beat', 'rim', 'hoer', 'optag'] as const).forEach((p, i) => {
      const n = this.add((g) => this.chip(g, p), { x: cx + (i - 1.5) * 118, y: 66, z: 800, scale: 0.94, hitW: 112, hitH: 112, tag: 'fase:' + p });
      n.update = () => { const hide = this.phase === 'optag'; n.enabled = !hide; n.alpha += ((hide ? 0 : 1) - n.alpha) * 0.12; };
      n.onDown = () => sfx.tap(); n.onTap = () => { if (p === 'beat') this.goBeat(); else if (p === 'rim') this.goRim(); else if (p === 'hoer') this.goHoer(); else this.record(); }; this.chips.push(n);
    });
    this.strip = this.add((g) => this.drawStrip(g), { x: cx, y: -120, z: 300 });
    this.slotN = [0, 1, 2, 3].map((i) => { const n = this.add(() => {}, { x: cx + (i - 1.5) * this.slotW, y: 196, z: 310, enabled: false, hitW: this.slotW - 8, hitH: 124, tag: 'slot:' + i }); n.onDown = () => { sfx.pick(); const p = this.slots[i]; if (p) { this.slots[i] = null; fx.puff(n.x, n.y, '#fffaf0', 6); } this.next(i); }; return n; });
    this.add((g) => this.prompter(g), { z: 640 });
    this.add((g) => { if (this.people > 0.01) { g.translate(0, (1 - this.people) * 220); crowd(g, w, h - 4, this.b, clamp(this.joy + (this.groove ? 0.12 : 0)), this.t); } }, { z: 650 });
    this.goBeat(true);
  }
  private get slotW() { return Math.min(232, (this.w - 316) / 4); }
  private holds() { return this.phase === 'optag' || this.phase === 'afspil'; }
  /** 0–1–0 pr. slag, som en, der hopper i knæene. */
  private hop(h: number) { return this.groove ? Math.abs(Math.sin(this.b * Math.PI)) * h : 0; }
  private beatless(a: Elin | Dryp) { void this.wait(1.15).then(() => { if (a.pose === 'idle') this.pose(); }); }
  private prompt(): Line { return this.phase === 'beat' ? 'rap.beat' : this.phase === 'rim' ? (this.first ? 'rap.andet' : 'rap.velkommen') : this.phase === 'afspil' ? 'rap.stemme' : 'rap.dig'; }
  protected nudge() { if (this.show || this.holds() && this.phase === 'optag') return null; const n = this.ui.find((q) => q.tag === 'videre' && !q.dead); return this.phase === 'beat' && this.bi >= 0 ? { n } : { say: this.prompt(), n: n ?? this.ui.find((q) => q.enabled && !q.dead) }; }
  private once(k: Line) { if (this.told.has(k)) return false; this.told.add(k); return true; }

  // ---- Lyd ----
  /** Kun fra en berøring. */
  private ctx() { return audioCtx(); }
  private get lat() { const c = this.groove?.ctx as (AudioContext & { outputLatency?: number }) | undefined; return clamp(c?.outputLatency || c?.baseLatency || 0, 0, 0.3); }
  private kit() { const c = this.ctx(); if (!c) return null; let k = this.kits.get(c); if (!k) { const g = c.createGain(); g.gain.value = 0.9; g.connect(buses().sfx); k = new Kit(c, g); this.kits.set(c, k); } k.s16 = 15 / BEATS[Math.max(0, this.bi)].bpm; return k; }
  private halt(fade = 0.12) {
    this.groove?.stop(fade); this.groove = null; this.voice?.stop(); this.voice = null;
    if (this.show) for (const s of this.show.srcs) try { s.stop(); } catch { /* slut */ }
    this.show = null;
  }
  private loop(vol = 1, part: (b: number) => Part = (b) => (b < 2 ? 'intro' : b % 8 > 5 ? 'hook' : 'vers')) {
    const c = this.ctx(); if (!c) return; this.halt(); const g = new Groove(c, buses().sfx, BEATS[this.bi]); g.part = part; g.bus.gain.value = vol; g.start(c.currentTime + 0.06, part === (() => 'vers') ? 0 : 2); this.groove = g; g.schedule(c.currentTime + 0.35); this.pose(true);
  }
  /** Dans starter præcis på et slag, så knæene bøjer, når trommen slår. */
  private pose(wait = false) {
    this.wantDance = !this.holds() || wait; if (this.holds()) { this.elin.react('think', 1e6); this.dryp.react('dance', 1e6); this.wantDance = false; }
  }
  private wantDance = false;

  // ---- Faser ----
  private go_(p: Phase) {
    this.tok++; this.phase = p; for (const n of this.ui) { n.enabled = false; void this.tween(n, { scale: 0, alpha: 0 }, 0.2, ease.in).then(() => (n.dead = true)); } this.ui = [];
    const rim = p === 'rim'; void this.tween(this.strip, { y: rim ? 196 : -140 }, 0.45, rim ? ease.back : ease.in); for (const n of this.slotN) n.enabled = rim;
    if (!this.holds()) { this.elin.react('idle', 0.01); this.pose(); }
    return this.tok;
  }
  private place(n: Node, x: number, y: number, s: number, z: number) { n.z = z; void this.tween(n, { x, y, scale: s }, 0.6, ease.inOut); }
  private stage(kind: 'beat' | 'rim' | 'dryp' | 'elin') {
    const { w, h } = this, cx = w / 2, F = (i: number, x: number, y: number, tall: number, z = 3) => { const f = this.figs[i]; if (f) this.place(f.n, x, y, tall / FIGS[f.id].h, z); };
    void this.tween(this.lift, { y: kind === 'beat' ? 0.585 : kind === 'rim' ? 0.69 : 0.8 }, 0.6, ease.inOut);
    if (kind === 'beat') { this.place(this.dN, cx - 116, h * 0.6, 0.72, 4); this.place(this.eN, cx + 116, h * 0.6, 0.72, 5); F(0, cx - 330, h * 0.575, 160); F(1, cx + 330, h * 0.575, 160); F(2, cx, h * 0.55, 150, 2); }
    else if (kind === 'rim') { this.place(this.dN, cx - 105, h * 0.7, 0.86, 5); this.place(this.eN, cx + 105, h * 0.7, 0.86, 6); F(0, cx - 290, h * 0.7, 170); F(1, cx + 290, h * 0.7, 170); F(2, cx, h * 0.66, 150, 2); }
    else if (kind === 'dryp') { this.place(this.dN, cx, h * 0.835, 1, 8); this.place(this.eN, cx - 215, h * 0.785, 0.82, 6); F(0, cx + 200, h * 0.785, 190); F(1, cx - 350, h * 0.765, 175); F(2, cx + 345, h * 0.765, 175); }
    else { this.place(this.eN, cx, h * 0.845, 1.06, 9); this.place(this.dN, cx - 228, h * 0.785, 0.82, 6); F(0, cx + 215, h * 0.785, 190); F(1, cx - 365, h * 0.765, 170); F(2, cx + 355, h * 0.765, 170); }
  }
  /** Hæve-scenen: et rundt podie, som bandet står på, når gulvet foran er optaget af bokse og ord. Overfladen er i top (andel af højden). */
  private lift = { y: 1 };
  private riser(g: G) {
    const { w, h } = this, y = this.lift.y * h, fl = h * 0.752; if (y > fl - 4) return; const r = Math.min(430, w * 0.375), ry = 34, x = w / 2;
    const side = path((p) => { p.moveTo(x - r, y); p.lineTo(x - r, fl); p.ellipse(x, fl, r, ry * 0.7, 0, Math.PI, 0, true); p.lineTo(x + r, y); p.closePath(); });
    const c = g.createLinearGradient(x - r, 0, x + r, 0); c.addColorStop(0, '#5b3a9e'); c.addColorStop(0.5, '#8d5fd3'); c.addColorStop(1, '#4b2f8a'); g.fillStyle = c; g.fill(side);
    const k = this.pulse()[0]; for (let i = 0; i < 13; i++) { const a = Math.PI * (0.06 + (i / 12) * 0.88), px = x - Math.cos(a) * r * 0.97, py = y + Math.sin(a) * ry + 24; fill(g, circle(px, py, 8), (i + Math.floor(this.b)) % 2 ? '#ffe08a' : mix('#a06be0', '#ffe08a', k * 0.5)); }
    fill(g, oval(x, y + 6, r, ry), '#4b2f8a'); fill(g, oval(x, y, r, ry), '#c79bf2'); fill(g, oval(x, y - 1, r * 0.9, ry * 0.82), '#b586ea');
  }
  private pop(n: Node, i = 0) { const s = n.scale || 1; n.scale = 0; void this.tween(n, { scale: s }, 0.4, ease.back, i * 0.06); this.ui.push(n); return n; }

  private goBeat(first = false) {
    this.keep(); this.go_('beat'); if (this.show) this.halt(); this.stage('beat'); const { w, h } = this, step = Math.min(248, (w - 60) / 4);
    BEATS.forEach((b, i) => {
      let on = 0; const n = this.pop(this.add((g) => { const [k, s] = this.pulse(), a = on > 0.5; g.translate(0, a ? -this.hop(10) : 0); g.rotate(a ? Math.sin(this.b * Math.PI) * 0.03 : 0); g.translate(0, -190); live(g, 'rap-bl' + b.id, 400, 480, (q) => { q.translate(0, 190); blaster(q, b.id, this.t + i * 1.3, on, a ? k : 0, a ? s : 0); }, step / 236); }, { x: w / 2 + (i - 1.5) * step, y: h * 0.835, z: 20, scale: step / 236, hitW: 214, hitH: 270, hitY: -120, tag: 'beat:' + b.id }), i);
      n.update = (dt) => { on += ((this.bi === i && this.groove ? 1 : 0) - on) * (1 - Math.exp(-10 * dt)); if (on > 0.5 && Math.random() < 0.05) fx.emit({ x: n.x + rand(80, -80), y: n.y - 190, vx: rand(40, -40), vy: rand(-60, -130), life: 1.4, size: rand(26, 16), color: pick([light(b.color, 0.5), '#fff6d8']), kind: 'note', drag: 0.6 }); };
      n.onDown = () => { n.poke(5); this.start(i); };
    });
    if (this.bi >= 0) { if (!this.groove) this.loop(); this.arrow(); } void this.tapes();
    if (first) void this.hils('rap.beat', () => this.phase === 'beat' && this.bi < 0);
  }
  private start(i: number) { hush(); const had = this.bi >= 0 && this.groove; this.bi = i; if (this.ctx()) this.loop(); else void this.wait(0.12).then(() => this.ctx() && this.bi === i && this.loop()); if (!had || !this.ui.some((n) => n.tag === 'videre')) this.arrow(); }
  private arrow() { const n = this.pop(this.button('right', PAL.green, this.w - 78, this.h * 0.4, () => this.goRim(), 1.3)); n.tag = 'videre'; n.update = () => (n.rot = Math.sin(this.t * 4) * 0.05); }
  /** Hylden med de seneste raps. */
  private async tapes() {
    const my = this.tok, all = await this.after(this.saved.then(() => raps.all())); if (my !== this.tok || !all.length) return;
    const n = Math.min(all.length, Math.floor((this.w - 60) / 168));
    all.slice(0, n).forEach(({ key, v }, i) => {
      const p = v.lines.map(pairOf).find(Boolean), t = this.pop(this.add((g) => tape(g, BEATS[v.beat]?.color ?? PAL.pink, 0.4, (q) => { if (p) for (const [k, x] of [[p.a, -30], [p.b, 30]] as const) { q.save(); q.translate(x, -13); q.scale(0.44, 0.44); icon(q, k); q.restore(); } else { q.save(); q.translate(0, -13); q.scale(0.5, 0.5); PAD.yeah.f(q); q.restore(); } }), { x: this.w / 2 + (i - (n - 1) / 2) * 168, y: this.h - 62, z: 30, hitW: 160, hitH: 112, tag: 'baand:' + key }), i);
      t.onDown = () => sfx.pick(); t.onTap = () => { this.cur = { key, rap: v, fx: (FX as readonly string[]).includes(v.fx) ? (v.fx as FxId) : 'ren' }; this.bi = clamp(v.beat, 0, BEATS.length - 1); this.slots = [0, 1, 2, 3].map((j) => pairOf(v.lines[j] ?? '') ?? null); this.goPlay(); };
    });
  }

  // ---- Rim ----
  private goRim() {
    this.keep(); if (this.bi < 0) this.bi = 0; this.go_('rim'); this.stage('rim');
    if (this.show || !this.groove) this.loop(0.42, () => 'vers'); else { this.groove.part = () => 'vers'; this.groove.duck(0.42, 0, 0.2); }
    const d = this.pop(this.add((g) => this.dice(g), { x: this.w - 78, y: this.h - 92, z: 40, hitW: 124, hitH: 124, tag: 'terning' })); d.onDown = () => sfx.pick(); d.onTap = () => void this.roll(d);
    const free = this.slots.indexOf(null); if (free < 0) this.ready(); else this.next(free);
  }
  private cards: Node[] = [];
  private clearCards(keep?: Node) { for (const n of this.cards) if (n !== keep) { n.enabled = false; void this.tween(n, { y: this.h + 160 }, 0.25, ease.in).then(() => (n.dead = true)); } this.cards = []; }
  private deal(ws: WordId[], tap: (w: WordId, n: Node) => void) {
    // En linje laves om: afspil-knappen må vige for kortene
    const p = this.ui.find((n) => n.tag === 'hoer'); if (p) { this.ui = this.ui.filter((n) => n !== p); p.enabled = false; p.update = undefined; void this.tween(p, { scale: 0 }, 0.18, ease.in).then(() => (p.dead = true)); }
    this.clearCards(); const step = Math.min(196, (this.w - 330) / ws.length), cx = this.w / 2 - 10;
    ws.forEach((v, i) => {
      const n = this.add((g) => this.card(g, v), { x: cx + (i - (ws.length - 1) / 2) * step, y: this.h + 160, z: 60 + i, hitW: Math.min(step, 176), hitH: 190, tag: 'ord:' + v }); this.cards.push(n); this.ui.push(n);
      void this.tween(n, { y: this.h - 112 }, 0.45, ease.back, i * 0.06); n.update = () => (n.rot = Math.sin(this.b * Math.PI + i) * 0.025);
      n.onDown = () => tap(v, n);
    });
  }
  private card(g: G, v: WordId) { sprite(g, 'rap-kort' + v, 200, 220, (q) => { q.shadowColor = 'rgba(30,14,60,.4)'; q.shadowBlur = 16; q.shadowOffsetY = 8; fill(q, box(-78, -90, 156, 180, 28), W); q.shadowColor = 'transparent'; clay(q, box(-78, -90, 156, 180, 28), W, -90, 90, 6); q.save(); q.translate(0, -17); q.scale(1.06, 1.06); icon(q, v); q.restore(); q.fillStyle = '#5a3f9c'; q.font = '700 27px Fredoka'; q.textAlign = 'center'; q.fillText(spell(v), 0, 76); }); }
  /** Et nyt ordkort til linje i. */
  private next(i: number) {
    this.slot = i; this.first = null; const my = ++this.tok, used = this.slots.flatMap((p) => (p ? [p.key] : [])), left = PAIRS.filter((p) => !used.includes(p.key)), ws: WordId[] = [];
    for (const p of shuffle(left)) { const v = pick([p.a, p.b]); if (!ws.some((x) => rhymeOf(x) === rhymeOf(v)) && !this.slots.some((q) => q && (q.a === v || q.b === v))) ws.push(v); if (ws.length === 4) break; }
    this.deal(ws, (v, n) => this.rhyme(v, n));
    if (this.once('rap.velkommen')) void this.wait(0.35).then(() => { if (my === this.tok) void say('rap.velkommen'); });
  }
  private rhyme(v: WordId, n: Node) {
    const my = ++this.tok, i = this.slot; this.first = v; this.kitHit(); this.clearCards(n); n.enabled = false; void say(word(v), 'rap.andet');
    void this.tween(n, { x: this.slotN[i].x - this.slotW * 0.22, y: 192, scale: 0.42 }, 0.4, ease.inOut).then(() => { n.dead = true; });
    const used = this.slots.flatMap((p) => (p ? [p.key] : [])), mates = PAIRS.filter((p) => (p.a === v || p.b === v) && !used.includes(p.key)), good = mates.map((p) => (p.a === v ? p.b : p.a));
    const odd = pick(PAIRS.filter((p) => rhymeOf(p.a) !== rhymeOf(v)).flatMap((p) => [p.a, p.b]));
    void this.wait(0.4).then(() => { if (my !== this.tok) return; this.deal(shuffle([...good, odd]), (x, m) => {
      const p = mates[good.indexOf(x)];
      if (!p) { m.poke(9); m.rot = 0.2; sfx.boing(); this.dryp.react('think', 1.4); this.beatless(this.dryp); void say('rap.hov'); return; }
      this.tok++; this.clearCards(m); m.enabled = false; this.kitHit('klap'); this.first = null; this.elin.react('cheer', 1); this.beatless(this.elin);
      void this.tween(m, { x: this.slotN[i].x + this.slotW * 0.22, y: 192, scale: 0.42 }, 0.4, ease.inOut).then(() => { m.dead = true; this.slots[i] = p; this.strip.poke(3); fx.sparkle(this.slotN[i].x, 196, '#ffd75e', 14, 260); });
      const t = this.tok, more = this.slots.findIndex((s, j) => !s && j !== i); this.groove?.duck(0.2, 0); const said = this.after(say(p.key)); void said.then(() => this.groove?.duck(0.42, 0));
      void this.wait(0.55).then(() => { if (t !== this.tok) return; if (more >= 0) this.next(more); else { this.play(); void said.then(() => { if (this.phase === 'rim' && !this.slots.includes(null)) this.ready(); }); } });
    }); });
  }
  private kitHit(k: 'scratch' | 'klap' = 'scratch') { const c = this.ctx(), kit = this.kit(); if (c && kit) { if (k === 'klap') kit.clap(c.currentTime + 0.01); else kit.scratch(c.currentTime + 0.01, 0.6); } }
  private play() { if (this.ui.some((n) => n.tag === 'hoer')) return; const n = this.pop(this.button('play', PAL.green, this.w / 2, this.h - 104, () => this.goHoer(), 1.7)); n.tag = 'hoer'; n.update = () => (n.scale = n.scale > 1.55 ? 1.7 + Math.sin(this.t * 5) * 0.06 : n.scale); }
  /** Strimlen er fuld: Dryp går selv i gang, hvis barnet ikke gør noget andet. */
  private ready() { this.clearCards(); this.play(); const my = this.tok; void this.after(say('rap.klar')).then(() => { if (my === this.tok && this.phase === 'rim') this.goHoer(); }); }
  private async roll(d: Node) {
    const my = ++this.tok; this.first = null; this.clearCards(); hush(); void this.tween(d, { rot: d.rot + Math.PI * 4 }, 0.7, ease.out); this.slots = [null, null, null, null];
    const ps: Pair[] = []; for (const p of shuffle(PAIRS)) if (ps.length < 4 && !ps.some((q) => rhymeOf(q.a) === rhymeOf(p.a))) ps.push(p);
    for (let i = 0; i < 4; i++) { await this.wait(0.17); if (my !== this.tok) return; this.slots[i] = ps[i]; this.strip.poke(3); this.kitHit(i === 3 ? 'klap' : 'scratch'); fx.sparkle(this.slotN[i].x, 196, '#ffd75e', 10, 220); }
    this.play(); await this.wait(0.35); if (my === this.tok) this.ready();
  }
  private drawStrip(g: G) {
    const sw = this.slotW, w = sw * 4 + 36; sprite(g, 'rap-strimmel', w + 60, 200, (q) => {
      q.shadowColor = 'rgba(30,14,60,.45)'; q.shadowBlur = 18; q.shadowOffsetY = 9; const p = path((k) => { const n = Math.round(w / 26); k.moveTo(-w / 2, -66); for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n; k.lineTo(x, -66 - (i % 2 ? 0 : 7)); } k.lineTo(w / 2, -66); k.lineTo(w / 2, 66); for (let i = n - 1; i >= 0; i--) k.lineTo(-w / 2 + ((i + 0.5) * w) / n, 66 + (i % 2 ? 0 : 7)); k.lineTo(-w / 2, 66); k.closePath(); });
      fill(q, p, '#fff3dc'); q.shadowColor = 'transparent'; clay(q, p, '#fff3dc', -72, 72, 4);
      for (let i = 0; i < 4; i++) fill(q, box(-w / 2 + 18 + i * sw + 5, -55, sw - 10, 110, 20), ['#ffd9e6', '#ffe9b8', '#d3f0dc', '#d6e6fd'][i]);
    });
    for (let i = 0; i < 4; i++) {
      const p = this.slots[i], x = (i - 1.5) * sw, active = this.phase === 'rim' && this.slot === i && !p; g.save(); g.translate(x, 0);
      if (active) { g.globalAlpha = 0.5 + Math.sin(this.t * 5) * 0.3; g.strokeStyle = PAL.purple; g.lineWidth = 6; g.stroke(box(-sw / 2 + 6, -54, sw - 12, 108, 19)); g.globalAlpha = 1; }
      const ws = p ? [p.a, p.b] : active && this.first ? [this.first] : [], s = Math.min(0.72, (sw - 24) / 250);
      for (let j = 0; j < 2; j++) { g.save(); g.translate((j - 0.5) * sw * 0.44, -10); if (ws[j]) { g.scale(s, s); icon(g, ws[j]); g.restore(); g.save(); g.translate((j - 0.5) * sw * 0.44, 47); g.fillStyle = '#5a3f9c'; g.font = '700 19px Fredoka'; g.textAlign = 'center'; g.fillText(spell(ws[j]), 0, 0); } else { g.globalAlpha = 0.5; g.setLineDash([9, 9]); g.lineWidth = 4; g.strokeStyle = '#a98bd0'; g.lineCap = 'round'; g.stroke(box(-sw * 0.17, -sw * 0.17 + 8, sw * 0.34, sw * 0.34, 14)); } g.restore(); }
      g.restore();
    }
  }
  private dice(g: G) { sprite(g, 'rap-terning', 160, 160, (q) => { shadow(q, 0, 52, 58, 0.35); q.rotate(-0.1); clay(q, box(-48, -48, 96, 96, 24), PAL.pink, -48, 48, 8); for (const [x, y] of [[-23, -23], [23, 23], [0, 0], [23, -23], [-23, 23]]) fill(q, circle(x, y, 9.5), W); }, 1.1); }

  // ---- Optræden ----
  private pads(yeah: boolean) {
    const ks: PadId[] = yeah ? ['scratch', 'klap', 'klokke', 'horn', 'yeah'] : ['scratch', 'klap', 'klokke', 'horn'], y0 = 196, step = Math.min(124, (this.h - 330) / 4.2);
    ks.forEach((k, i) => { let glow = 0; const n = this.pop(this.add((g) => { if (glow > 0.02) { g.save(); g.globalAlpha *= glow; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill(); g.restore(); } disc(g, 'pad' + k, PAD[k].c, 49, PAD[k].f); }, { x: this.w - 70, y: y0 + i * step, z: 700, hitW: 122, hitH: step, tag: 'pad:' + k }), i); n.update = (dt) => (glow = Math.max(0, glow - dt * 4)); n.onDown = () => { glow = 1; n.poke(8); this.hitPad(k); }; });
  }
  private hitPad(k: PadId) {
    const kit = this.kit(), c = this.ctx(); if (!kit || !c) return; const t = this.groove ? this.groove.snap(c.currentTime) : c.currentTime + 0.005;
    if (k === 'scratch') kit.scratch(t); else if (k === 'klap') kit.clap(t); else if (k === 'klokke') kit.cow(t); else if (k === 'horn') kit.horn(t); else kit.crowd(t, 'yeah', 1.3); this.joy = Math.min(1, this.joy + 0.35);
    if (k === 'horn') for (const f of this.figs) f.joy = 0.8;
  }
  private goHoer() {
    this.keep(); if (this.bi < 0) this.bi = 0; if (this.slots.every((s) => !s)) { const ps = sample(PAIRS, 4); this.slots = ps; }
    this.go_('hoer'); this.stage('dryp'); this.pads(false); void this.perform('hoer');
  }
  /** Direkte fra berøringen: mikrofonen åbnes, før noget andet sker. */
  private record() {
    if (this.busyMic) return; this.busyMic = true; hush(); const ask = recorder.open(); this.keep(); if (this.bi < 0) this.bi = 0; this.go_('optag'); this.halt(); this.cur = null; this.stage('elin');
    this.elin.react('think', 1e6);
    void this.after(ask).then((mic) => {
      this.busyMic = false; if (this.phase !== 'optag') return;
      const stop = this.pop(this.add((g) => { const p = 1 + Math.sin(this.b * Math.PI * 2) * 0.03; g.scale(p, p); disc(g, 'stop', PAL.red, 58, (q) => fill(q, box(-22, -22, 44, 44, 9), W)); }, { x: 72, y: this.h - 92, z: 700, hitW: 130, hitH: 130, tag: 'btn-stop' })); stop.onDown = () => sfx.tap(); stop.onTap = () => void this.finish();
      if (!mic) { this.pads(true); void this.after(say('rap.mikrofon')).then(() => { if (this.phase === 'optag' && !this.show) void this.perform('optag', false); }); } else void this.perform('optag', true);
    });
  }
  /** Lægger beat, linjer og omkvæd på samme ur. Alle tider er i slag fra takt 0. */
  private async perform(kind: Show['kind'], mic = true) {
    const my = ++this.tok, beat = BEATS[this.bi], spb = 60 / beat.bpm, lead = kind === 'hoer' ? 2 : 1, ps = this.slots.filter((p): p is Pair => !!p), cues: Cue[] = [], hooks: number[] = [], parts: Part[] = Array(lead).fill(kind === 'optag' ? 'stille' : 'intro');
    const hook = () => { hooks.push(parts.length * 4); parts.push('hook', 'hook'); };
    if (ps.length) ps.forEach((p, i) => { cues.push({ at: parts.length * 4, words: [[p.a, 0], [p.b, 4]] }); parts.push('vers', 'vers'); if (i === 1 && ps.length > 2) hook(); });
    else for (let i = 0; i < 6; i++) { const p = sample(PAIRS, 1)[0]; cues.push({ at: parts.length * 4, words: [[p.a, 1], [p.b, 4]], free: true }); parts.push(i % 3 === 2 ? 'hook' : 'vers', i % 3 === 2 ? 'hook' : 'vers'); }
    if (ps.length) hook(); parts.push('slut');
    const load = (k: Line) => Promise.race([clip(k).catch(() => undefined), new Promise<undefined>((r) => setTimeout(() => r(undefined), 1800))]), own = kind === 'hoer';
    const [bufs, h1, h2, cnt] = await this.after(Promise.all([Promise.all(ps.map((p) => load(p.key))), load('rap.hook'), load('rap.hook2'), load('rap.taelned')])); if (my !== this.tok) return;
    const c = this.ctx(); if (!c) { this.go_('beat'); this.goBeat(); return; }
    this.halt(0.06); hush(); const g = new Groove(c, buses().sfx, beat), at = c.currentTime + 0.18, srcs: AudioScheduledSourceNode[] = [], talk: Voice[] = [];
    g.part = (b) => parts[b] ?? 'stille'; g.start(at); echo.time = spb * 0.75;
    const lay = (b: AudioBuffer | undefined, key: Line, line: number, on: number, vol: number, play = true) => {
      const f = fit(b, lines[key], spb, on, key), t = g.time(line + on) - f.hit / f.rate;
      if (b) { talk.push({ from: t, to: t + b.duration / f.rate, env: play ? envelope(b.getChannelData(0), b.sampleRate) : new Float32Array(0), rate: f.rate, vol }); if (play) { const s = c.createBufferSource(), v = c.createGain(); s.buffer = b; s.playbackRate.value = f.rate; v.gain.value = vol; s.connect(v).connect(buses().voice); s.start(Math.max(c.currentTime, t)); srcs.push(s); } }
      return f;
    };
    ps.forEach((p, i) => { const f = lay(bufs[i], p.key, cues[i].at, 4, 1.05, own), txt = lines[p.key].toLowerCase(), w = (v: WordId) => Math.max(0, txt.search(new RegExp(`(^|[^a-zæøå])${spell(v)}([^a-zæøå]|$)`))); cues[i].fit = f; const n = txt.slice(0, w(p.a)).split(/\s+/).filter(Boolean).length; cues[i].words[0][1] = f.words?.[n] ?? Math.min(3, Math.round((f.from + (w(p.a) / Math.max(1, w(p.b))) * (4 - f.from)) * 2) / 2); });
    if (!own) talk.length = 0; for (const b of hooks) { lay(h1, 'rap.hook', b, 3, own ? 1 : 0.7); lay(h2, 'rap.hook2', b, 7, own ? 1 : 0.7); }
    const kit = g.kit;
    if (kind === 'optag') { for (let i = 0; i < 4; i++) kit.stick(g.time(i), i ? 0.8 : 1.1); this.countIn(cnt, g, spb, srcs) || lay(cnt, 'rap.taelned', 0, 3, 0.9); }
    // Publikum svarer i den tomme takt efter hvert rim
    if (own) cues.forEach((q, i) => { kit.crowd(g.time(q.at + 6), 'hey', 0.8); if (i % 2) kit.scratch(g.time(q.at + 7), 0.7); else kit.crowd(g.time(q.at + 7), 'hey', 0.8); });
    for (const b of hooks) for (const i of [4, 5, 6, 7]) kit.clap(g.time(b + i), 0.6);
    const end = parts.length * 4; if (kind !== 'optag') kit.cheer(g.time(end - 3.4), 2.8, 1); else kit.cheer(g.time(end - 3.4), 2, 0.6);
    // Beatet holder sig under stemmen
    g.bus.gain.value = kind === 'hoer' ? 0.62 : kind === 'afspil' ? 0.6 : 0.8;
    this.groove = g; g.schedule(c.currentTime + 0.4); this.count = kind === 'optag' ? 1 : 0; this.cueX = -0.6;
    this.show = { kind, cues, hooks, end, srcs, talk, mic: kind === 'optag' && mic, t0: 0 };
    if (kind === 'optag' && mic) this.show.t0 = recorder.start();
    if (kind === 'afspil') this.sing();
    this.pose(true);
  }
  /** "En, to, tre, og!" klippes i fire, så hvert ord lander på sit eget slag. */
  private countIn(b: AudioBuffer | undefined, g: Groove, spb: number, srcs: AudioScheduledSourceNode[]) {
    const f = fit(b, lines['rap.taelned'], spb, 3, 'rap.taelned'), c = this.ctx(); if (!b || !c || f.words?.length !== 4) return false;
    const at = f.words.map((q) => f.hit + (q - 3) * spb * f.rate), e = envelope(b.getChannelData(0), b.sampleRate);
    const cut = [0, 1, 2].map((i) => { let best = Math.round(at[i] * 100) + 6; for (let j = best; j < at[i + 1] * 100 - 3; j++) if (e[j] < e[best]) best = j; return best * 0.01; }), from = [Math.max(0, at[0] - 0.12), ...cut], to = [...cut, b.duration];
    at.forEach((t, i) => { const s = c.createBufferSource(), v = c.createGain(), t0 = g.time(i) - (t - from[i]), t1 = t0 + Math.min(to[i] - from[i], spb + t - from[i]); s.buffer = b; v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(1.15, t0 + 0.012); v.gain.setValueAtTime(1.15, t1 - 0.03); v.gain.linearRampToValueAtTime(0, t1); s.connect(v).connect(buses().voice); s.start(t0, from[i], t1 - t0); srcs.push(s); });
    return true;
  }
  private voiceEnv: Float32Array | null = null; private voiceAt = 0;
  /** Lægger barnets stemme på beatet, eller skifter effekt midt i det hele uden at tabe takten. */
  private sing() { const v = this.cur?.rap.voice, g = this.groove; if (!v || !g) return; this.voice?.stop(); this.voiceAt = g.time(LEAD); this.voice = playSound(v, this.cur!.fx, this.voiceAt); this.voiceEnv ??= envelope(new Int16Array(v.pcm), v.rate); }
  private async finish() {
    const s = this.show; if (!s || s.kind !== 'optag' || s.done) { if (this.phase === 'optag') this.goBeat(); return; } s.done = true;
    if (!s.mic) { this.halt(0.3); this.kit()?.cheer(this.ctx()!.currentTime, 2.4); this.party(); this.again(); return; }
    const g = this.groove!, raw = recorder.stop(), from = g.time(LEAD) - s.t0; this.halt(0.25); this.party();
    const snd = raw && cut(raw, from);
    if (!snd || !recorder.heard(snd)) { this.again(); void say('rap.mikrofon'); return; }
    this.cur = { rap: { beat: this.bi, lines: this.slots.flatMap((p) => (p ? [p.key] : [])), voice: snd, fx: 'ren' }, fx: 'ren' }; const cur = this.cur;
    this.goPlay(); this.fly(); this.saved = raps.add(cur.rap).then((k) => { cur.key = k; });
  }
  /** Efter en optræden: prøv igen. */
  private again() { this.go_('hoer'); this.stage('elin'); this.pads(true); this.red(); }
  private red() { const n = this.pop(this.add((g) => { const p = 1 + Math.max(0, Math.sin(this.t * 4.4)) * 0.07; g.scale(p, p); disc(g, 'rec', PAL.red, 72, (q) => { q.save(); q.rotate(0.5); q.translate(0, -24); micHead(q, 1.08); q.restore(); }); }, { x: this.w / 2, y: this.h - 92, z: 720, hitW: 170, hitH: 160, tag: 'btn-rec' })); n.onDown = () => sfx.tap(); n.onTap = () => this.record(); }
  private party() { this.joy = 1.6; sfx.fanfare(); fx.confetti(this.w, 90); this.elin.react('cheer', 2.2); this.dryp.react('cheer', 2.2); for (const f of this.figs) f.joy = 1; }
  /** Et bånd flyver op i hylden: rappen er gemt. */
  private fly() { const n = this.add((g) => tape(g, BEATS[this.bi].color, this.t * 6, () => {}), { x: this.w / 2, y: this.h * 0.45, z: 950, scale: 0 }); void this.tween(n, { scale: 1.3 }, 0.35, ease.back).then(() => this.wait(0.35)).then(() => this.tween(n, { x: this.chips[0].x, y: this.chips[0].y, scale: 0.2 }, 0.5, ease.in)).then(() => { n.dead = true; this.chips[0].poke(8); sfx.pop(); }); }
  /** Effekten huskes sammen med rappen, når barnet går videre. */
  private keep() { const c = this.cur; if (!c || c.key === undefined || c.rap.fx === c.fx) return; c.rap.fx = c.fx; const old = c.key; c.key = undefined; this.saved = raps.remove(old).then(() => raps.add(c.rap)).then((k) => { c.key = k; }); }
  private saved: Promise<unknown> = Promise.resolve();

  // ---- Hør dig selv ----
  private goPlay() {
    this.go_('afspil'); this.stage('elin'); this.voiceEnv = null; const { w, h } = this, step = Math.min(132, (w - 300) / 6);
    FX.forEach((f, i) => { const n = this.pop(this.add((g) => { const on = this.cur?.fx === f; if (on) { g.save(); g.globalAlpha = 0.9; fill(g, circle(0, 0, 60 + this.pulse()[0] * 4), '#fff3b0'); g.restore(); g.scale(1.06, 1.06); } disc(g, 'fx' + f + store.hair + store.skin, FXC[f], 53, (q) => fxFace(q, f)); }, { x: w / 2 + (i - 2.5) * step + 8, y: h - 74, z: 700, scale: Math.min(1, step / 122), hitW: 122, hitH: 128, tag: 'fx:' + f }), i);
      n.onDown = () => { if (!this.cur) return; this.cur.fx = f; n.poke(9); if (this.show?.kind === 'afspil') this.sing(); else void this.perform('afspil'); }; });
    const r = this.pop(this.add((g) => disc(g, 'rec2', PAL.red, 50, (q) => { q.save(); q.rotate(0.5); q.translate(0, -16); micHead(q, 0.72); q.restore(); }), { x: 72, y: h - 74, z: 700, hitW: 122, hitH: 128, tag: 'btn-rec' })); r.onDown = () => sfx.tap(); r.onTap = () => this.record();
    this.pads(false); void this.perform('afspil');
    const v = this.cur?.rap.voice, my = this.tok; if (v) void (async () => { await this.wait(1); for (const f of ['mus', 'kaempe', 'kor'] as const) { if (my > this.tok + 1 || !this.alive) return; await this.wait(0.35); warm(v, f); } })();
  }

  // ---- Hvert billede ----
  private pulse(): [number, number] { if (!this.groove) return [0, 0]; const b = this.b, k = b - Math.floor(b), odd = Math.floor(b) % 2 !== 0; return [Math.exp(-k * 5) * (odd ? 0.45 : 1), odd ? Math.exp(-k * 5) : 0]; }
  update(dt: number) {
    const g = this.groove, c = audioCtx(); let db = 0;
    if (g && g.ctx !== c) { this.halt(); if (this.phase === 'optag') { this.again(); } }   // iPad'en har været i baggrunden
    if (this.groove) { const now = c!.currentTime; this.groove.schedule(now + 0.35); const b = this.groove.pos(now - this.lat), d = b - this.last; db = d > 0 && d < 1 ? d : 0; this.b = this.last = b; if (this.wantDance && Math.floor(b) !== Math.floor(b - db)) { this.wantDance = false; if (!this.holds()) this.elin.react('dance', 1e6); this.dryp.react('dance', 1e6); } }
    else { this.b += dt * 0.5; this.last = this.b; }
    // Dansen er tegnet til 99,3 slag i minuttet; her følger den lydens ur
    const step = this.groove ? db * 0.6042 : dt; this.dryp.step(step); this.elin.step(this.holds() ? dt : step);
    const s = this.show; let p = 0;
    if (s && c) {
      const t = c.currentTime - this.lat, v = s.talk.find((q) => t >= q.from && t < q.to); if (v) p = (v.env[Math.floor((t - v.from) * v.rate * 100)] ?? 0) * 5; const mouth = clamp(p);
      this.dryp.mund = v ? mouth : 0;
      if (s.kind === 'optag') p = s.mic ? recorder.level() : this.pulse()[0] * 0.5; else if (s.kind === 'afspil' && this.voiceEnv) p = Math.max(p * 0.5, (this.voiceEnv[Math.floor((t - this.voiceAt) * 100)] ?? 0) * 4.5);
      this.elin.mund = this.holds() ? clamp(p) : null;
      const i = s.cues.reduce((a, q, j) => (this.b >= q.at - 1.2 ? j : a), 0); this.cueX += (i - this.cueX) * (1 - Math.exp(-9 * dt));
      for (const q of s.cues) { const hit = q.at + 4; if (this.b >= hit && this.b - db < hit) { this.joy = Math.max(this.joy, 0.7); fx.sparkle(this.w / 2 + 88, 176, '#ffd75e', 16, 380); pick(this.figs)?.n && (pick(this.figs).joy = 0.6); } }
      if (this.b >= s.end - 0.6 && !s.done) this.ended(s);
    } else { this.dryp.mund = this.elin.mund = null; if (this.groove) p = this.pulse()[0] * 0.6; }
    if (this.holds()) { this.elin['look'].x = lerp(this.elin['look'].x, Math.sin(this.b * 0.8) * 0.4, 0.2); this.elin['look'].y = -0.12; }
    this.power = lerp(this.power, clamp(p), 1 - Math.exp(-22 * dt)); this.joy = Math.max(0, this.joy - dt * 0.7);
    if ((this.histT += dt) > 0.045) { this.histT = 0; this.hist.copyWithin(1, 0); this.hist[0] = clamp(p) * (0.8 + Math.random() * 0.2); }
    const on = this.phase === 'beat' || this.phase === 'rim' ? 0 : 1; this.people += (on - this.people) * (1 - Math.exp(-5 * dt)); this.veil += ((this.holds() ? 1 : 0) - this.veil) * (1 - Math.exp(-4 * dt));
  }
  private ended(s: Show) {
    s.done = true;
    if (s.kind === 'optag') { s.done = false; void this.finish(); return; }
    this.party(); this.halt(1.2);
    if (s.kind === 'hoer') { this.red(); void this.wait(0.7).then(() => { if (this.phase === 'hoer' && !this.show) void say('rap.wow', 'rap.dig'); }); }
    else void this.wait(0.7).then(() => { if (this.phase === 'afspil' && !this.show) void (this.once('rap.stemme') ? say('rap.wow', 'rap.gemt', 'rap.stemme') : say('rap.wow')); });
  }
  leave() { this.keep(); this.halt(0.1); recorder.close(); }

  // ---- Scenen ----
  drawBack(g: G) {
    super.drawBack(g); const { w, h, b } = this, cx = w / 2, [k] = this.pulse(), run = this.groove ? 1 : 0.25;
    // Lydbølgen på bagvæggen: midten er nu, og siderne er lige før
    const n = this.hist.length, st = (w * 0.6) / (n * 2); g.save(); for (let i = 0; i < n; i++) { const v = 8 + this.hist[i] * 150 * (1 - i / n / 1.3); g.fillStyle = `rgba(255,250,240,${0.75 - (i / n) * 0.55})`; for (const s of [-1, 1]) { if (!i && s > 0) continue; g.beginPath(); g.roundRect(cx + s * i * st - st * 0.3, h * 0.47 - v / 2, st * 0.6, v, st * 0.3); g.fill(); } } g.restore();
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [i, x] of [0.24, 0.5, 0.76].entries()) { const c = ['#ff7ac8', '#ffd76a', '#6fc4ff', '#9dff9a'][(i + Math.max(0, Math.floor(b / 4))) % 4], tx = cx + Math.sin(b * 0.39 + i * 2.1) * w * 0.3, a = (0.05 + k * 0.13) * run * (1 + this.veil * 0.5), r = 105, gr = g.createLinearGradient(0, 60, 0, h * 0.9); gr.addColorStop(0, hexa(c, a * 2)); gr.addColorStop(1, hexa(c, a * 0.4)); g.fillStyle = gr; g.fill(poly(x * w - 10, 58, x * w + 10, 58, tx + r, h * 0.9, tx - r, h * 0.9)); g.save(); g.translate(tx, h * 0.89); g.scale(1, 0.2); g.fillStyle = hexa(c, a * 1.6); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }
    g.restore();
    // Scenens egne højttalere slår med på stortrommen
    if (this.groove) for (const s of [-1, 1]) for (const [x, y, q] of [[74, h * 0.8 - 48, 1], [68, h * 0.8 - 138 - 41, 0.86]] as const) { const r = 29 * q * (1 + k * 0.16), X = cx + s * (cx - x); clay(g, circle(X, y, r), '#8a74cc', y - r, y + r, 4); clay(g, circle(X, y, 11 * q * (1 + k * 0.3)), '#ff8fba', y - 12, y + 12, 2); }
    if (this.veil > 0.02) { const gr = g.createRadialGradient(cx, h * 0.62, 120, cx, h * 0.62, w * 0.62); gr.addColorStop(0, 'rgba(24,12,60,0)'); gr.addColorStop(1, `rgba(24,12,60,${0.55 * this.veil})`); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  }
  /** Teksten som billeder: karaoke, nedtælling og klap. */
  private prompter(g: G) {
    const { w, b } = this, s = this.show; if (!s) return;
    const cx = w / 2, y = 254;
    // Nedtælling
    if (this.count && b >= -0.1 && b < 4) { const i = clamp(Math.floor(b), 0, 3), q = b - i, k = 1 + Math.exp(-q * 6) * 0.6; g.save(); g.translate(cx, y); g.scale(k, k); clay(g, circle(0, 0, 62), [PAL.red, PAL.orange, PAL.yellow, PAL.green][i], -62, 62, 8); if (i < 3) { g.fillStyle = W; g.font = '700 84px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 0, 5); } else { g.fillStyle = W; g.beginPath(); starPath(g, 38); g.fill(); } g.restore(); return; }
    const hook = s.hooks.find((q) => b >= q - 0.4 && b < q + 7.8);
    if (hook !== undefined) { const q = b - hook, clap = Math.max(0, Math.cos((b % 1) * Math.PI * 2)) * (q > 3.5 ? 1 : 0.35); for (const d of [-1, 0, 1]) { g.save(); g.translate(cx + d * 150, y - Math.abs(Math.sin((b + d * 0.12) * Math.PI)) * 26); const k = (d ? 0.95 : 1.3) * (1 + clap * 0.18); g.scale(k, k); disc(g, 'klaphook', PAD.klap.c, 52, PAD.klap.f); g.restore(); } return; }
    s.cues.forEach((q, i) => {
      const d = i - this.cueX, a = clamp(1.15 - Math.abs(d) * 0.75) * clamp((q.at + 8.4 - b) * 2); if (a <= 0.02) return;
      g.save(); g.globalAlpha *= a; g.translate(cx + d * 330, y); const k = (1 - Math.min(0.5, Math.abs(d) * 0.42)) * (q.free ? 0.76 : 0.92); g.scale(k, k);
      q.words.forEach(([v, wb], j) => { const age = b - q.at - wb, hot = age >= 0 && age < 1.6, up = hot ? Math.abs(Math.sin(Math.min(1, age) * Math.PI)) * 14 : 0, z = hot ? 1.02 + Math.exp(-age * 4) * 0.16 : 0.92; g.save(); g.translate((j - 0.5) * 188, -up); g.scale(z, z); if (hot) { g.save(); g.globalAlpha *= 0.95 - age * 0.35; fill(g, box(-90, -102, 180, 204, 38), '#ffe37a'); g.restore(); } this.card(g, v); g.restore(); });
      // Stjernen hopper fra ord til ord på slagene, så man kan se, hvornår det næste kommer
      const [w0, w1] = [q.words[0][1], q.words[1][1]], r = b - q.at; if (Math.abs(d) < 0.4 && r > w0 - 1.5 && r < w1 + 1) { const u = clamp((r - w0) / (w1 - w0)), px = r < w0 ? -94 : lerp(-94, 94, u); g.save(); g.translate(px, -112 - Math.abs(Math.sin(r * Math.PI)) * 26); g.rotate(r * 1.5); g.beginPath(); starPath(g, 21); g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = W; g.stroke(); g.fillStyle = '#ffcb3a'; g.fill(); g.restore(); }
      g.restore();
    });
  }
  private chip(g: G, p: 'beat' | 'rim' | 'hoer' | 'optag') {
    const on = this.phase === p || (p === 'optag' && this.phase === 'afspil'); if (on) { fill(g, circle(0, 0, 57), 'rgba(255,243,176,.95)'); g.scale(1.04, 1.04); } else g.globalAlpha *= 0.94;
    disc(g, 'chip' + p, { beat: '#ff9a3d', rim: '#4fbf8a', hoer: '#4f9cf0', optag: PAL.red }[p], 48, (q) => {
      if (p === 'beat') { clay(q, box(-24, -33, 48, 66, 10), W, -33, 33, 4); fill(q, circle(0, 11, 16), '#5a3a63'); fill(q, circle(0, 11, 7), '#ff9a3d'); fill(q, circle(0, -18, 8), '#5a3a63'); }
      else if (p === 'rim') for (const [x, r, v] of [[-15, -0.16, 'kat'], [15, 0.14, 'hat']] as const) { q.save(); q.translate(x, x > 0 ? 5 : -3); q.rotate(r); clay(q, box(-20, -25, 40, 50, 9), W, -25, 25, 3); q.scale(0.3, 0.3); icon(q, v); q.restore(); }
      else if (p === 'hoer') { q.save(); q.beginPath(); q.arc(0, 0, 44, 0, 7); q.clip(); q.translate(4, 94); q.scale(0.44, 0.44); const d = new Dryp(); d.t = 1; d.react('cheer', 9); d.t = 1.05; q.translate(0, -8); d.draw(q); q.restore(); }
      else { q.save(); q.rotate(0.5); q.translate(0, -16); micHead(q, 0.72); q.restore(); }
    });
  }
}
const hexa = (c: string, a: number) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${clamp(a)})`; };
/** Klipper optagelsen til, så første sample ligger præcis LEAD slag inde i takt 0. */
function cut(s: Sound, from: number): Sound | null { const x = new Int16Array(s.pcm), i = Math.max(0, Math.round(from * s.rate)); return x.length - i < s.rate * 0.6 ? null : { pcm: x.slice(i).buffer, rate: s.rate }; }

const FXC: Record<FxId, string> = { ren: '#ff8fba', mus: '#b9a7d9', kaempe: '#5fb56a', robot: '#7fb8e8', ekko: '#ffb347', kor: '#ff7f6e' };
/** Seks ansigter: én Elin, en mus, en kæmpe, en robot, et ekko og et helt kor. */
function fxFace(q: G, f: FxId) {
  const elin = (x: number, y: number, s: number, a = 1) => { q.save(); q.globalAlpha *= a; q.translate(x, y); q.scale(s, s); const e = new Elin(); e.t = 1; e.react('cheer', 9); e.mund = 0.9; e.step(0); e.draw(q); q.restore(); };
  q.save(); q.beginPath(); q.arc(0, 0, 50, 0, 7); q.clip();
  if (f === 'ren') elin(2, 108, 0.52);
  else if (f === 'mus') { q.scale(0.78, 0.78); icon(q, 'mus'); }
  else if (f === 'robot') { q.scale(0.76, 0.76); q.translate(0, 4); icon(q, 'robot'); }
  else if (f === 'kaempe') {
    clay(q, box(-52, 24, 104, 60, 24), '#8a5fc0', 24, 84, 4); for (const s of [-1, 1]) clay(q, oval(s * 36, 0, 9, 11), '#f0b98e', -11, 11, 2); clay(q, box(-35, -40, 70, 82, 30), '#f5c49c', -40, 42, 5);
    clay(q, path((p) => { p.moveTo(-38, 2); p.bezierCurveTo(-34, 60, 34, 60, 38, 2); p.bezierCurveTo(26, 14, 12, 12, 0, 12); p.bezierCurveTo(-12, 12, -26, 14, -38, 2); }), '#b5572e', 0, 50, 4); clay(q, path((p) => { p.moveTo(-38, -18); p.bezierCurveTo(-40, -56, 40, -56, 38, -18); p.bezierCurveTo(20, -30, -20, -30, -38, -18); }), '#b5572e', -50, -18, 3);
    for (const s of [-1, 1]) { fill(q, circle(s * 13, -9, 5.5), '#3b2f4a'); line(q, '#8f3f20', 5, (p) => { p.moveTo(s * 20, -19); p.quadraticCurveTo(s * 13, -26, s * 6, -22); }); } clay(q, oval(0, 2, 9, 8), '#ee9f7c', -6, 10, 2); fill(q, oval(0, 25, 13, 9), '#8c2f45'); fill(q, oval(0, 29, 8, 4), '#ff7f8f');
  } else if (f === 'ekko') { elin(22, 96, 0.36, 0.3); elin(8, 101, 0.42, 0.55); elin(-10, 108, 0.5); }
  else { elin(-28, 104, 0.4); elin(26, 104, 0.4); elin(-1, 112, 0.46); }
  q.restore();
}
