import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx } from '../engine/particles';
import { say, sfx, speaking, type Line } from '../engine/audio';
import { TAU, alpha, clamp, dark, dist, ease, lerp, light, pick, seeded } from '../engine/util';
import { box, circle, clay, dropSprites, fill, gloss, line, oval, shadow, sprite } from '../art/kit';
import { sprite2 } from '../art/places';
import { glow, lin, wash } from '../art/envs';
import { LIV, brik, egetAnsigt, foran, form, gangFor, gem, halv, levende, midt, omrids, px, py, samlet, sceneFor, silhuet, streger, verden, type Bygget } from '../art/pusle-form';
import { FORM, TYPER, farve, fyldt, lav, maaLigge, maal, mangler, plan, skriv, trin, vinkel, type FigurId, type Lag, type Opgave, type Type } from './pusle-form-geo';
import { nyt, opgave, store } from '../store';
import { word } from '../words';

interface Maal extends Target { lag: Lag }
/** En klods på bordet. lagt = dens plads i figuren, foer = pladsen, den lige er løftet fra, v = vinklen, der mangler, mens den drejer. */
interface Klods { nr: number; k: string; r: number; n: Node; lagt: Lag | null; foer: Lag | null; v: number; /** Midten af dens fag i bakken. */ fx: number; fy: number; fs: number; vip: number }
/** Det, hun var i gang med. Kommer hun tilbage, eller bygges scenen om, ligger klodserne der endnu. */
let gemt: { i: number; o: Opgave; lagt: [number, number, Lag | null][]; rester: number; at: number; ombygget: boolean } | null = null;
/** Hvor langt hun var nået. Gik noget i stykker midt i en fest, begynder hun ikke forfra. */
let naaet: { done: number; making: Form['making']; at: number } | null = null;
const LILLE = 124;

/** Formpuslespillet: klodser bliver til figurer, og figurerne vågner. */
export class Form extends Game {
  id = 'pusle' as const; maxLevel = 8;
  private o!: Opgave; private felter = new Set<number>(); private klodser: Klods[] = []; private mine: Node[] = []; private maalene = new Map<string, Maal>();
  private U = 100; private ox = 0; private oy = 0; private B = { x: 0, y: 0, w: 0, h: 0 }; private bakke = { x: 0, y: 0, w: 0, h: 0 };
  private busy = true; private wake: (() => void) | null = null; private vej: { vaek: number[]; resten: Lag[] } | null = null; private blind = 0; private blindTrin = 0; private bump = 0; private sagt = -99;
  private nr = 0; private vis = 1; private kortK = 0; private oejne: Node | null = null; private egne: Pt | null = null; private oejeplads: Target | null = null; private rester = 1; private fri = false; private mangeSagt = false; private vaagen: { b: Bygget; t: number } | null = null;

  setup() {
    const { w, h } = this, tw = clamp(w * 0.27, 292, 340); this.B = { x: 184, y: 74, w: w - 184 - tw - 28, h: h - 92 }; this.bakke = { x: w - tw - 14, y: 74, w: tw, h: h - 92 }; this.rounds = 4; this.tapTwice = false; // et tryk mere drejer klodsen i stedet for at sende den af sted
    if (gemt && Date.now() - gemt.at > 180000) gemt = null; if (naaet && Date.now() - naaet.at < 180000) { this.done = naaet.done; this.making = naaet.making; } naaet = null;
  }
  drawBack(g: G) { sprite2(g, 'formbord', this.w, this.h, (q) => bordet(q, this.w, this.h, this.B, this.bakke)); }
  private husk(ombygget: boolean) { gemt = this.finished || this.busy || !this.klodser.length || this.vaagen ? null : { i: this.done, o: this.o, lagt: this.klodser.map((s) => [s.nr, s.r, s.lagt ?? (s.foer && this.steder(s).some((t) => skriv([t.lag]) === skriv([s.foer!])) ? s.foer : null)]), rester: this.rester, at: Date.now(), ombygget }; }
  bevar() { this.husk(true); }
  leave() { if (!gemt?.ombygget) this.husk(false); naaet = this.finished || !this.done ? null : { done: this.done, making: this.making, at: Date.now() }; dropSprites('form'); }

  async round(i: number) {
    const lv = this.level, igen = gemt?.i === i ? gemt : null; gemt = null; const tving = new URLSearchParams(location.search), proeve = tving.has('test') ? tving.get('type') : null;
    const type = igen ? igen.o.type : proeve === 'fri' || (!proeve && i === this.rounds - 1 && (store.plays[this.leg] ?? 0) % 2 === 0) ? 'fri' : opgave(this.leg, TYPER as never as Record<Exclude<Type, 'fri'>, [number, number]>, lv);
    this.rester = igen?.rester ?? (type === 'to' ? (lv < 3 ? 2 : 3) : 1);
    for (let foerste = true; this.rester > 0; foerste = false) {
      const o = igen && foerste ? igen.o : lav(type, lv, (l) => nyt(type === 'to' ? 'pusle.form.to' : 'pusle.form.figur', l, Math.min(24, Math.floor(l.length * 0.8))));
      await this.spil(o, i, foerste, igen && foerste ? igen.lagt : null); this.rester--;
    }
  }
  /** Én figur: læg op, lad hende bygge, og væk den. */
  private async spil(o: Opgave, i: number, foerste: boolean, lagt: [number, number, Lag | null][] | null) {
    this.o = o; this.nr++; this.felter = mangler(o); this.busy = true; this.vej = null; this.blind = this.blindTrin = this.bump = 0; this.maalene.clear(); this.egne = null; this.vaagen = null; this.fri = o.type === 'fri'; this.mangeSagt = false; this.klodser = []; this.kortK = 1;
    const sted = this.B, m = this.fri ? { x0: 0, y0: 0, x1: o.w, y1: o.h } : maal(o.maal), n = o.net; this.U = Math.floor(Math.min((sted.w - 54) / px(n, m.x1 - m.x0, 1), (sted.h - 44) / py(n, m.y1 - m.y0, 1), o.type === 'to' ? (n === 'k' ? 168 : 190) : n === 'k' ? 150 : 172));
    this.ox = sted.x + sted.w / 2 - px(n, (m.x0 + m.x1) / 2, this.U); this.oy = sted.y + sted.h / 2 - py(n, (m.y0 + m.y1) / 2, this.U); dropSprites('form-plade'); dropSprites('form-b'); dropSprites('form-v');
    const med = o.model.length > 0; if (med && !lagt) { this.kortK = 0; }
    const pl = this.egen(this.add((g) => this.plade(g), { x: 0, y: 0, z: 5 })); pl.alpha = 0; void this.tween(pl, { alpha: 1 }, 0.35);
    const linje: Line[] = o.type === 'to' && !foerste ? [] : !i && foerste && (store.plays[this.leg] ?? 0) % 3 === 1 ? ['form.velkommen', `form.${o.type}` as Line] : [`form.${o.type}` as Line];
    if (med) { this.vis = lagt ? 1 : 0; if (!lagt) { await this.tween(this as Form & { vis: number }, { vis: 1 } as never, 0.5 + o.model.length * 0.16, ease.lin); sfx.grow(); } }
    if (linje.length) void this.ask(...linje); else this.prompt = [`form.${o.type}` as Line];
    if (med && !lagt) { await this.wait(1.5); sfx.whoosh(); await this.tween(this as unknown as { kortK: number }, { kortK: 1 }, 0.7, ease.inOut); }
    const done = new Promise<void>((r) => (this.wake = r)); this.laegOp(lagt); await this.wait(0.35); this.busy = false; this.tjek(false);
    this.hint = () => { const q = this.bot(); return q && ('tap' in q ? { from: q.tap } : 'drag' in q ? { from: q.drag[0], to: q.drag[1] } : null); };
    await done; this.wake = null; this.hint = null; this.busy = true; this.vej = null;
    for (const s of this.klodser) { s.n.drag = undefined; s.n.enabled = false; s.vip = 0; if (!s.lagt) void this.tween(s.n, { scale: 0 }, 0.3, ease.in); } if (this.oejne) { this.oejne.drag = undefined; this.oejne.enabled = false; }
    await this.fest(); for (const q of this.mine) { q.enabled = false; void this.tween(q, { alpha: 0 }, 0.28).then(() => (q.dead = true)); } this.mine = []; this.klodser = []; this.oejne = null; await this.wait(0.3); this.vaagen = null;
  }
  private egen(n: Node) { this.mine.push(n); return n; }

  // ---- Bordet ----
  private paaBordet = (l: Lag): Pt => { const m = midt(l, this.U); return { x: this.ox + m.x, y: this.oy + m.y }; };
  /** Silhuetten, stregerne, de faste klodser og pladsen, en klods er på vej til. */
  private plade(g: G) {
    if (this.vaagen) return; // figuren er sprunget ud af bordet
    const { o, U, B } = this; g.save(); g.translate(B.x + B.w / 2, B.y + B.h / 2);
    sprite(g, 'form-plade' + this.nr, B.w, B.h, (q) => {
      q.translate(this.ox - B.x - B.w / 2, this.oy - B.y - B.h / 2); const ss = o.net === 'k' ? 1 : 2;
      if (this.fri || o.skjult) for (let y = 0; y <= o.h; y++) for (let x = this.fri ? 0 : Math.ceil(o.akse); x <= o.w; x += o.net === 'k' ? 1 : ss) { const X = x + (o.net === 's' && (x + y) % 2 ? 1 : 0); if (X <= o.w) fill(q, circle(px(o.net, X, U), py(o.net, y, U), 5), 'rgba(120,130,170,.3)'); }
      if (!this.fri) silhuet(q, o.skjult ? o.fast : o.maal, U, o.type === 'to' ? '#7a6bb0' : o.tone ? '#b9c4dd' : '#5d6b8a');
      if (o.type === 'spejl') { const X = px(o.net, o.akse, U); q.setLineDash([16, 14]); line(q, '#ffb52e', 7, (c) => { c.moveTo(X, -26); c.lineTo(X, py(o.net, o.h, U) + 26); }); q.setLineDash([]); }
      streger(q, o.streger, U, o.tone);
    }); g.restore();
    for (const l of o.fast) { const p = this.paaBordet(l); g.save(); g.translate(p.x, p.y); brik(g, l.k, l.r, U); g.restore(); }
    // spejl uden streger: sidder hun fast, kommer omridset svagt frem
    if (o.skjult && this.hints > 1) { g.save(); g.translate(this.ox, this.oy); g.globalAlpha *= 0.3; fill(g, samlet(o.facit, U, 0.4), '#8d9ac4'); g.restore(); }
    for (const [n, s] of this.klodser.entries()) { const d = [...this.drags.values()].find((q) => q.node === s.n), t = d?.near as Maal | undefined; if (!t?.lag) continue; void n; const p = this.paaBordet(t.lag), f = form(s.k, s.r, U, 3, U * 0.07, p.x, p.y); fill(g, f, alpha(light(farve(s.k), 0.5), 0.75)); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#ffffff'; g.stroke(f); }
    if (o.model.length) this.kortet(g);
  }
  /** Dryps egen figur: først stor på bordet, så lille på kortet til venstre. */
  private kortet(g: G) {
    const { o, U } = this, m = maal(o.model), W = px(o.net, m.x1 - m.x0, U), H = py(o.net, m.y1 - m.y0, U), cx = 98, cy = 264, ks = Math.min(140 / W, 128 / H), k = this.kortK, s = lerp(1, ks, k), mx = this.ox + px(o.net, (m.x0 + m.x1) / 2, U), my = this.oy + py(o.net, (m.y0 + m.y1) / 2, U), n = o.model.length;
    if (k > 0) { g.save(); g.globalAlpha *= k; g.translate(cx, cy + (o.hoejst ? 36 : 0)); sprite(g, 'form-kort' + +!!o.hoejst, 200, 290, (q) => { const h = o.hoejst ? 222 : 160, b = box(-84, -76 - (o.hoejst ? 36 : 0), 168, h, 28); q.save(); q.translate(0, 5); fill(q, b, 'rgba(90,60,40,.22)'); q.restore(); clay(q, b, '#fffaf0', -112, h - 112, 5); });
      if (o.hoejst) for (let i = 0; i < Math.max(o.hoejst, this.lagt().length); i++) { const r = Math.ceil(Math.max(o.hoejst, this.lagt().length) / 4), x = ((i % 4) - (Math.min(4, Math.max(o.hoejst, this.lagt().length)) - 1) / 2) * 36, y = 62 + Math.floor(i / 4) * 32 - (r - 1) * 8, paa = i < this.lagt().length; fill(g, box(x - 13, y - 13, 26, 26, 8), paa ? (i < o.hoejst ? '#4fbf63' : '#ff9a3d') : 'rgba(120,110,150,.2)'); } g.restore(); }
    g.save(); g.translate(lerp(mx, cx, k), lerp(my, cy, k)); g.scale(s, s); g.translate(-(mx - this.ox), -(my - this.oy)); o.model.forEach((l, i) => { const v = clamp(this.vis * (n + 2) - i, 0, 1); if (!v) return; const c = midt(l, U); g.save(); g.translate(c.x, c.y - (1 - ease.out(v)) * 90); g.globalAlpha *= v; brik(g, l.k, l.r, U); g.restore(); }); g.restore();
  }
  /** Klodserne i bakken: alle i samme størrelsesforhold, så store, som pladsen tillader, og altid til at få fat i. */
  private laegOp(lagt: [number, number, Lag | null][] | null) {
    const { o, U, bakke: b } = this, maks = (k: string) => Math.max(...FORM[k].map((_, r) => { const h = halv(k, r, U); return Math.max(h.x1 - h.x0, h.y1 - h.y0); })), orden = o.lager.map((s, nr) => ({ ...s, nr, m: maks(s.k) })).sort((p, q) => q.m - p.m || p.nr - q.nr);
    let fs = 0.88, raekker: { y: number; h: number; l: { nr: number; w: number }[] }[] = [];
    for (; fs > 0.36; fs -= 0.02) { raekker = []; let x = 1e9, y = 0; for (const s of orden) { const w = Math.max(LILLE, s.m * fs + 14); if (x + w > b.w - 16) { raekker.push({ y, h: w, l: [] }); y += w; x = 0; } raekker.at(-1)!.l.push({ nr: s.nr, w }); x += w; } if (y <= b.h - 20) break; }
    const H = raekker.reduce((n, r) => n + r.h, 0), luft = Math.min(26, (b.h - 20 - H) / raekker.length);
    let y = b.y + (b.h - H - luft * (raekker.length - 1)) / 2; const fag = new Map<number, Pt>(); for (const r of raekker) { const W = r.l.reduce((n, q) => n + q.w, 0), l2 = (b.w - 16 - W) / (r.l.length + 1); let x = b.x + 8 + l2; for (const q of r.l) { fag.set(q.nr, { x: x + q.w / 2, y: y + r.h / 2 }); x += q.w + l2; } y += r.h + luft; }
    this.klodser = o.lager.map((q, nr) => this.klods(nr, q.k, lagt?.[nr]?.[1] ?? q.r, fag.get(nr)!, fs, lagt?.[nr]?.[2] ?? null));
    if (this.fri) this.oejneneOp(92, 268);
  }
  private klods(nr: number, k: string, r: number, f: Pt, fs: number, lagt: Lag | null): Klods {
    const s = { nr, k, r, lagt, foer: null, v: 0, fx: f.x, fy: f.y, fs, vip: 0 } as unknown as Klods;
    const n = (s.n = this.egen(this.add((g) => {
      if (n.z > 900) { g.save(); g.translate(10, 22); g.globalAlpha *= 0.2; fill(g, form(s.k, s.r, this.U, 0, this.U * 0.08), '#2e1f47'); g.restore(); }
      g.save(); if (s.vip) g.rotate(Math.sin(this.t * 11) * 0.07 * s.vip); if (s.v) g.rotate((s.v * Math.PI) / 180); brik(g, s.k, s.r, this.U); g.restore();
    }, { x: f.x, y: f.y, z: 20 + nr, scale: 0, tag: 'klods:' + nr })));
    // Lagte klodser rammes på deres egen form: to trekanter i en firkant ligger i samme kasse
    n.hits = (x, y, pad = 0) => { if (!s.lagt && !s.foer) return Math.abs(x - s.fx) < Math.max(LILLE, this.bred(s)) / 2 + pad && Math.abs(y - s.fy) < Math.max(LILLE, this.bred(s)) / 2 + pad; const q = omrids(s.k, s.r).map(([a, b]) => [n.x + a * this.U, n.y + b * this.U]); let i = false, naer = 1e9; for (let a = 0, b = q.length - 1; a < q.length; b = a++) { const [ax, ay] = q[a], [bx, by] = q[b]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) i = !i; const d = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)); naer = Math.min(naer, dist(x, y, ax + (bx - ax) * d, ay + (by - ay) * d)); } return i || naer < pad; };
    n.drag = {
      home: { x: f.x, y: f.y, scale: fs }, targets: () => this.steder(s), accepts: () => true,
      onPick: () => { s.foer = s.lagt; s.lagt = null; s.vip = 0; this.blind = 0; },
      onAccept: (t) => this.laeg(s, (t as Maal).lag),
    };
    this.hjem(s); const p = n.drag.home; n.x = p.x; n.y = p.y; void this.tween(n, { scale: p.scale ?? 1 }, 0.4, ease.back, 0.05 * nr); return s;
  }
  private bred(s: Klods) { const h = halv(s.k, s.r, this.U); return Math.max(h.x1 - h.x0, h.y1 - h.y0) * s.fs; }
  /** Sætter klodsens hjem: pladsen i figuren eller faget i bakken. */
  private hjem(s: Klods) {
    const h = halv(s.k, s.r, this.U), l = s.lagt ?? s.foer, p = l ? this.paaBordet(l) : { x: s.fx - ((h.x0 + h.x1) / 2) * s.fs, y: s.fy - ((h.y0 + h.y1) / 2) * s.fs }, sk = l ? 1 : s.fs;
    Object.assign(s.n.drag?.home ?? {}, { ...p, scale: sk }); s.n.hitW = Math.max(h.x1 - h.x0, l ? 0 : LILLE / sk); s.n.hitH = Math.max(h.y1 - h.y0, l ? 0 : LILLE / sk);
  }
  private lagt = (uden?: Klods) => this.klodser.filter((s) => s.lagt && s !== uden).map((s) => s.lagt!);
  /** Alle de steder, klodsen kan ligge lige nu, som den vender. */
  private steder(s: Klods, r = s.r): Maal[] {
    if (this.busy) return []; return maaLigge(this.o, s.k, r, this.lagt(s), this.felter).map((l) => { const id = skriv([l]); let t = this.maalene.get(id); if (!t) this.maalene.set(id, (t = { ...this.paaBordet(l), r: this.U * 0.6, lag: l })); return t; });
  }
  /** Det nærmeste sted ud fra, hvor klodsen svæver, og ikke hvor fingeren er. */
  closest(n: Node, x: number, y: number, extra = 0): Target | undefined {
    if (n === this.oejne) { const s = this.klodser.find((q) => q.lagt && q.n.hits(x, y, 6)); return this.maaVaagne() && s ? (this.oejeplads = { x, y, r: 60 }) : undefined; }
    const s = this.klodser.find((q) => q.n === n); if (!s) return super.closest(n, x, y, extra);
    const d = [...this.drags.values()].find((q) => q.node === n); if (d) { const e = Math.exp(-6 * d.t); x = d.px + d.ox * e; y = d.py - 34 + (d.oy + 34) * e; }
    return this.naermest(this.steder(s), x, y, extra, s.k);
  }
  /** k = klodsen, hvis en streg, den passer til, skal trække i den. */
  private naermest(l: Maal[], x: number, y: number, extra = 0, k = '') { let b: Maal | undefined, bd = 1e9; for (const t of l) { const d = dist(x, y, t.x, t.y), v = k && this.o.streger.some((q) => q.k === k && q.x === t.lag.x && q.y === t.lag.y && q.r === t.lag.r) ? d * 0.4 : d; if (d < t.r + extra && v < bd) { bd = v; b = t; } } return b; }

  private laeg(s: Klods, l: Lag) {
    if (!this.steder(s, l.r).some((t) => skriv([t.lag]) === skriv([l]))) { s.lagt = s.foer = null; this.hjem(s); s.n.enabled = true; void this.sendHome(s.n); return; }
    s.lagt = l; s.foer = null; this.hjem(s); s.n.enabled = true; s.n.rot = 0; const p = this.paaBordet(l); void this.tween(s.n, { x: p.x, y: p.y, scale: 1 }, 0.12); s.n.poke(3); sfx.snap(); this.bump = 0; this.tjek(true);
  }
  /** Efter hver klods: er figuren fyldt, eller er vejen videre spærret? */
  private tjek(nyt: boolean) {
    if (this.busy || this.fri) return; const l = this.lagt(), { o } = this; this.blind = 0;
    if (fyldt(o, l, this.felter)) { if (nyt) for (const s of this.klodser) if (s.lagt) s.n.poke(4); this.busy = true; this.wake?.(); return; }
    if (nyt) fx.sparkle(...(Object.values(this.paaBordet(l.at(-1)!)) as [number, number]), '#ffffff', 5, 120);
    const med = this.klodser.filter((s) => s.lagt), rest = this.klodser.filter((s) => !s.lagt); this.vej = plan(o, med.map((s) => s.lagt!), rest, this.felter); this.vej.vaek = this.vej.vaek.map((i) => med[i].nr); if (!this.vej.vaek.length) this.blindTrin = 0;
    if (o.hoejst && l.flatMap((q) => FORM[q.k][q.r].felt).length === this.felter.size && !this.mangeSagt) { this.mangeSagt = true; sfx.yes(); void say('form.faerre2'); this.prompt = ['form.faerre2']; }
  }

  // ---- Fingre ----
  /** Er noget valgt med et tryk, gælder det næste tryk pladsen, også når der ligger en klods lige ved siden af (eller under øjnene). */
  down(id: number, x: number, y: number) {
    const v = this.selected, s = this.klodser.find((q) => q.n === v), fri = v && !this.busy && (v === this.oejne || (s && !this.klodser.some((q) => q.n.hits(x, y)))), t = fri ? this.closest(v, x, y, s ? 10 : 0) : undefined, skaev = fri && s && !t ? this.vendt(s, x, y) : undefined;
    if (!v || (!t && !skaev)) return super.down(id, x, y); this.idle = 0; this.finger = { x, y, t: this.t }; this.selected = null;
    if (t) this.resolve(v, t, 0.35); else if (this.level < 3) this.vend(s!, skaev!); else this.ramte(s!, true);
  }
  up(id: number, x: number, y: number, afbrudt = false) {
    const d = this.drags.get(id), s = d && this.klodser.find((q) => q.n === d.node), loest = d?.node === this.oejne; super.up(id, x, y, afbrudt); if (!d || (!s && !loest)) return;
    if (!s) { if (d.far && this.oejne?.drag && !this.egne) { void this.sendHome(this.oejne); if (!this.maaVaagne()) sfx.no(); } return; }
    if (s.lagt || s.n.dead || !s.n.drag) return; // landet, eller opgaven er slut
    const fri = s.foer && this.steder(s).some((t) => skriv([t.lag]) === skriv([s.foer!])) ? s.foer : null;
    if (!d.far) { s.lagt = fri; s.foer = null; this.hjem(s); void this.sendHome(s.n); if (!afbrudt) this.drej(s); this.vejIgen(); return; }
    // Sluppet på bordet, hvor den ikke kan ligge: tilbage, hvor den kom fra. Sluppet udenfor: hjem i bakken
    const px0 = s.n.x, py0 = s.n.y, B = this.B, paa = px0 > B.x && px0 < B.x + B.w && py0 > B.y && py0 < B.y + B.h, naer = paa && !this.busy && !afbrudt && !this.fri && this.o.maal.some((l) => dist(px0, py0, ...(Object.values(this.paaBordet(l)) as [number, number])) < this.U * 1.3);
    if (naer) { // passer den, hvis den bliver drejet? På de første trin drejer den selv
      const t = this.vendt(s, px0, py0); if (t && this.level < 3) { this.vend(s, t); return; }
      s.lagt = fri; s.foer = null; this.hjem(s); void this.sendHome(s.n); this.ramte(s, !!t); this.vejIgen(); return;
    }
    s.lagt = s.foer = null; this.hjem(s); void this.sendHome(s.n); this.vejIgen();
  }
  /** Et sted tæt på, hvor klodsen kunne ligge, hvis den blev drejet. */
  private vendt(s: Klods, x: number, y: number) { return this.naermest(Array.from({ length: trin(s.k) }, (_, r) => r).filter((r) => r !== s.r).flatMap((r) => this.steder(s, r)), x, y, -this.U * 0.12, s.k); }
  private vend(s: Klods, t: Maal) { s.foer = null; s.v = -vinkel(s.k) * ((t.lag.r - s.r + trin(s.k)) % trin(s.k)); s.r = t.lag.r; void this.tween(s, { v: 0 }, 0.3, ease.back); sfx.slide(true); this.laeg(s, t.lag); }
  private vejIgen() { if (!this.busy && !this.fri && this.wake) this.tjek(false); }
  /** Klodsen kunne ikke ligge der. Det er ikke en fejl, før det sker igen og igen. */
  private ramte(s: Klods, kanDrejes: boolean) {
    sfx.boing(); this.dryp.react('think', 1.2); this.bump++;
    if (this.o.type === 'hul' && !this.o.facit.some((l) => l.k === s.k)) { if (this.mistakes < 1 || this.t - this.sagt > 5) { this.sagt = this.t; this.wrong('form.passer'); } return; }
    if (kanDrejes && this.t - this.sagt > 9) { this.sagt = this.t; s.n.poke(7); void say('form.drejhjaelp'); } else if (this.bump > 3) { this.bump = 0; this.mistakes++; this.hints = Math.max(this.hints, 1); this.idle = Math.max(this.idle, 6); }
  }
  /** Et tryk drejer klodsen. Ligger den i figuren, drejer den kun, hvis der er plads. */
  private drej(s: Klods) {
    const n = trin(s.k), a = vinkel(s.k); if (n < 2) { s.n.poke(8); sfx.tap(); return; }
    if (s.lagt) {
      const l = s.lagt, p = this.paaBordet(l); for (let i = 1; i < n; i++) { const r = (s.r + i) % n, t = this.naermest(this.steder(s, r), p.x, p.y, -this.U * 0.08); if (!t) continue; s.lagt = t.lag; s.r = r; this.hjem(s); s.v = -a * i; void this.tween(s, { v: 0 }, 0.28, ease.back); void this.tween(s.n, { x: t.x, y: t.y }, 0.2); sfx.pick(); this.tjek(true); return; }
      s.v = 14; void this.tween(s, { v: 0 }, 0.5, ease.elastic); sfx.tick(); return;
    }
    s.r = (s.r + 1) % n; s.v = -a; void this.tween(s, { v: 0 }, 0.28, ease.back); sfx.pick(); this.hjem(s); void this.sendHome(s.n, 0.28);
  }

  // ---- Hendes egen figur ----
  private maaVaagne() { return this.klodser.filter((s) => s.lagt).length > 1; }
  private oejneneOp(x: number, y: number) {
    const n = (this.oejne = this.egen(this.add((g) => { const k = this.maaVaagne() ? 1 + Math.sin(this.t * 4) * 0.05 : 1; if (this.egne) return; g.save(); g.scale(k, k); if (n.z < 900) { fill(g, oval(0, 11, 80, 56), 'rgba(150,90,40,.2)'); fill(g, oval(0, 6, 80, 56), '#fff6e2'); } egetAnsigt(g, 0, -10, this.t); g.restore(); }, { x, y, z: 60, scale: 0, hitW: 170, hitH: 116, tag: 'oejne' })));
    n.drag = { home: { x, y, scale: 1 }, targets: () => (this.busy || !this.maaVaagne() ? [] : [...this.klodser.filter((s) => s.lagt).map((s) => ({ x: s.n.x, y: s.n.y, r: this.U * 0.5 })), ...(this.oejeplads ? [this.oejeplads] : [])]), accepts: () => true, onPick: () => { if (!this.maaVaagne()) { this.idle = 9; } }, onAccept: (t) => { this.egne = { x: ((t.x - this.ox) * 100) / this.U, y: ((t.y - this.oy) * 100) / this.U }; sfx.plop(); this.busy = true; this.wake?.(); } };
    void this.tween(n, { scale: 1 }, 0.4, ease.back, 0.5);
  }

  // ---- Figuren vågner ----
  private async fest() {
    const { o, B, U } = this, dele = [...o.fast, ...this.lagt()], b: Bygget = this.fri ? { fig: 'fri', dele, oejne: this.egne! } : o.fig ? { fig: o.fig, dele } : { fig: 'fri', dele, oejne: this.midtpunkt(dele) }, m = maal(dele), cx = this.ox + px(o.net, (m.x0 + m.x1) / 2, U), cy = this.oy + py(o.net, (m.y0 + m.y1) / 2, U), bund = this.oy + py(o.net, m.y1, U);
    if (o.type !== 'to' || !this.making) this.making = { k: 'puslespil', motiv: gem(b), n: 1, m: 1 };
    this.right(cx, cy); sfx.grow(); await this.wait(0.45); const t0 = this.t, liv = b.fig === 'fri' ? null : LIV[b.fig as FigurId], lille = o.type === 'to'; this.vaagen = { b, t: t0 };
    for (const s of this.klodser) s.n.alpha = 0; const k = { v: 0 }, far = Math.hypot(B.w, B.h); let tryk = 0; const zoom = Math.min(1, (B.w * 0.74) / px(o.net, m.x1 - m.x0, U), (B.h * 0.64) / py(o.net, m.y1 - m.y0, U));
    const n = this.egen(this.add((g) => {
      const t = this.t - t0, v = clamp(t / 0.45), sc = sceneFor(b); g.save(); g.beginPath(); g.roundRect(B.x + 9, B.y + 9, B.w - 18, B.h - 18, 36); g.clip();
      if (lille) { g.fillStyle = 'rgba(255,250,240,.96)'; g.beginPath(); g.arc(cx, cy, k.v * far, 0, TAU); g.fill(); glow(g, cx, cy, 330, '#fff3b0', 0.8 * clamp(k.v * 3)); }
      else { g.save(); g.beginPath(); g.arc(cx, cy, Math.max(1, k.v * far), 0, TAU); g.clip(); g.translate(B.x, B.y); verden(g, sc, B.w, B.h, bund - B.y, t); g.restore(); if (!['hav', 'rum', 'soe'].includes(sc)) shadow(g, cx, bund + 5, px(o.net, m.x1 - m.x0, U) * 0.48, 0.24 * k.v); }
      g.save(); const z = lille ? 1 : lerp(1, zoom, k.v); g.translate(cx, bund); g.scale(z, z); g.translate(this.ox - cx, this.oy - bund); const hop = tryk > this.t ? Math.sin((tryk - this.t) * 7) * 30 : 0; g.translate(0, -Math.abs(hop)); levende(g, b, U, t, { vaagen: v }); g.restore();
      if (!lille && k.v > 0.4) { g.save(); g.globalAlpha *= clamp(k.v * 3 - 1); g.translate(B.x, B.y); foran(g, sc, B.w, B.h, bund - B.y, t); g.restore(); } g.restore();
    }, { x: 0, y: 0, z: 30 }));
    const fang = this.egen(this.add(() => {}, { x: cx, y: cy, z: 31, hitW: 320, hitH: 320, tag: 'figur' })); fang.onDown = () => { if (tryk < this.t) { tryk = this.t + 0.45; (liv?.lyd ?? sfx.giggle)(); fx.hearts(cx, cy - 60, 4); } }; void n;
    void this.tween(k, { v: 1 }, lille ? 0.4 : 0.75, ease.inOut); this.dryp.react('cheer', 3);
    if (lille) { sfx.giggle(); if (this.rester === 1) await this.after(say('form.blev')); await this.wait(this.rester === 1 ? 0.4 : 1.3); return; }
    (liv?.lyd ?? sfx.fanfare)(); fx.sparkle(cx, cy, '#ffd75e', 22, 480); if (gangFor(b) === 'flyv') void this.wait(0.7).then(() => sfx.whoosh());
    if (this.fri) this.hints = 2; if (liv?.ord) this.treat = liv.ord; // at bygge frit er hverken let eller svært
    const tale = this.fri ? (['form.ven'] as Line[]) : [...(liv?.ord ? [word(liv.ord)] : []), pick(['form.liv1', 'form.liv2'] as const)]; await Promise.all([this.wait(0.35).then(() => this.after(say(...tale))), this.wait(this.fri ? 4.2 : 3.7)]);
  }
  /** Et godt sted til øjnene på en lille, ny form (100 = en side). */
  private midtpunkt(l: Lag[]): Pt { let A = 0, x = 0, y = 0; for (const q of l) { const a = FORM[q.k][q.r].felt.length, p = midt(q, 100); A += a; x += p.x * a; y += p.y * a; } return { x: x / A, y: y / A - 14 }; }

  step(dt: number) {
    super.step(dt); if (this.busy || this.fri || !this.vej) return; if (!this.vej.vaek.length || this.drags.size) { if (!this.vej.vaek.length) for (const s of this.klodser) s.vip = 0; return; } if (speaking) return;
    // Klodserne ligger lovligt, men resten kan ikke være der. Lad hende selv opdage det, peg så, og hjælp til sidst
    const sidder = !this.klodser.some((s) => !s.lagt && Array.from({ length: trin(s.k) }, (_, r) => r).some((r) => this.steder(s, r).length)); this.blind += dt; const graense = this.blindTrin ? 9 : sidder ? 3 : this.level > 6 ? 12 : 8; if (this.blind < graense) return;
    this.blind = 0; const v = this.klodser.filter((s) => this.vej!.vaek.includes(s.nr));
    if (!this.blindTrin) { this.blindTrin = 1; this.mistakes++; for (const s of v) s.vip = 1; this.dryp.react('think', 2); if (!this.o.hoejst || !this.mangeSagt) void say('form.flyt'); this.idle = 0; }
    else { this.hints = Math.max(2, this.hints); sfx.slide(false); for (const s of v) { s.lagt = s.foer = null; s.vip = 0; this.hjem(s); void this.sendHome(s.n); } this.blindTrin = 0; this.tjek(false); }
  }

  bot(): BotMove | null {
    if (this.busy || !this.wake || this.drags.size) return null; const ro = (s: Klods) => s.n.enabled && Math.abs(s.v) < 1 && dist(s.n.x, s.n.y, s.n.drag!.home.x, s.n.drag!.home.y) < 4 && Math.abs(s.n.scale - s.n.drag!.home.scale!) < 0.04; if (!this.klodser.every(ro)) return null;
    const P = (s: Klods): Pt => ({ x: s.n.x, y: s.n.y }), hen = (t: Pt): Pt => ({ x: t.x, y: t.y + 30 });
    if (this.fri) {
      const l = this.klodser.filter((s) => s.lagt), s = this.klodser.find((q) => !q.lagt); if (l.length < 3 && s) { const st = this.steder(s); const m = { x: this.B.x + this.B.w / 2, y: this.B.y + this.B.h / 2 }; if (st.length) { st.sort((a, b) => dist(a.x, a.y, m.x, m.y) - dist(b.x, b.y, m.x, m.y)); return { drag: [P(s), hen(st[0])] }; } }
      const e = this.oejne!; return l.length && e.enabled && dist(e.x, e.y, e.drag!.home.x, e.drag!.home.y) < 4 ? { drag: [{ x: e.x, y: e.y }, { x: l[0].n.x, y: l[0].n.y }] } : null;
    }
    const v = this.vej; if (!v) return null; if (v.vaek.length) { const s = this.klodser[v.vaek[0]]; return { drag: [P(s), { x: s.fx, y: s.fy }] }; }
    const fri = this.klodser.filter((s) => !s.lagt), par = v.resten.map((l) => ({ l, s: fri.find((s) => s.k === l.k && s.r === l.r) ?? fri.find((s) => s.k === l.k)! })).filter((q) => q.s), q = par.find((a) => a.s.r === a.l.r) ?? par[0]; if (!q) return null;
    // Forkert med vilje: et lovligt sted, der ikke er med i løsningen, eller en klods, der slet ikke passer
    const skidt = fri.flatMap((s) => this.steder(s).filter((t) => !v.resten.some((l) => skriv([l]) === skriv([t.lag]))).map((t) => ({ s, t }))), d = this.o.type === 'hul' ? fri.find((s) => !this.steder(s).length && !this.o.facit.some((l) => l.k === s.k)) : null, w = d ? { s: d, t: this.paaBordet(this.o.facit[0]) } : skidt[Math.floor(this.t * 7) % Math.max(1, skidt.length)], wrong = w ? { drag: [P(w.s), hen(w.t)] as [Pt, Pt] } : undefined;
    return q.s.r !== q.l.r ? { tap: P(q.s), wrong } : { drag: [P(q.s), hen(this.paaBordet(q.l))], wrong };
  }
}

/** Et lyst træbord med en legemåtte til figuren og en bakke til klodserne. */
function bordet(g: G, w: number, h: number, B: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) {
  wash(g, w, 0, h, '#ffe3b8', '#f8d09a', '#eebd80'); const r = seeded(12), n = 7, ph = h / n;
  for (let i = 0; i < n; i++) { g.fillStyle = lin(g, i * ph, (i + 1) * ph, i % 2 ? 'rgba(255,248,226,.34)' : 'rgba(255,244,214,.1)', 'rgba(190,120,60,.06)'); g.fillRect(-2, i * ph, w + 4, ph); line(g, 'rgba(160,96,44,.2)', 3, (q) => { q.moveTo(-4, (i + 1) * ph); q.lineTo(w + 4, (i + 1) * ph); }); for (let j = 0; j < 3; j++) line(g, 'rgba(176,110,54,.11)', 2.4, (q) => { const y = (i + 0.2 + j * 0.28) * ph, a = r() * 14 - 7; q.moveTo(-4, y); q.bezierCurveTo(w * 0.3, y + a, w * 0.6, y - a, w + 4, y + a * 0.4); }); }
  glow(g, w * 0.5, h * 0.2, w * 0.6, '#ffffff', 0.5);
  const plade = (x: number, y: number, bw: number, bh: number, kant: string, flade: string[], rr: number) => { const o = box(x - 4, y - 4, bw + 8, bh + 8, rr + 4); g.save(); g.translate(0, 9); fill(g, o, 'rgba(120,70,30,.24)'); g.restore(); clay(g, o, kant, y - 4, y + bh + 4, 7); g.fillStyle = lin(g, y, y + bh, ...flade); g.fill(box(x + 9, y + 9, bw - 18, bh - 18, rr - 6)); };
  plade(B.x, B.y, B.w, B.h, '#35b5c9', ['#f4fbf8', '#fffaf0'], 42); plade(b.x, b.y, b.w, b.h, '#d79a5a', [dark('#f3cf9c', 0.05), '#f9dfb6'], 42); g.save(); g.globalAlpha = 0.5; gloss(g, B.x + 50, B.y + 5, 26, 3, 0, 0.8); g.restore(); 
}
