/** Figurernes ønsker: af og til en tankeboble med et billede. Opfyldes det, sker der noget varmt. Ellers svæver boblen bare væk igen; det er aldrig et krav. */
import type { G, Node } from '../engine/scene';
import { fx, heartPath, starPath } from '../engine/particles';
import { PAL, circle, clay, fill, line, path } from '../art/kit';
import { lump } from '../art/envs';
import { moon, sun } from '../art/things';
import { sfx } from '../engine/audio';
import { TAU, clamp, ease, lerp, pick, rand } from '../engine/util';
import { store } from '../store';
import type { WordId } from '../words';
import { billede } from './lager';
import { sticker } from './pynt';
import { mini, type Ting } from './ting';
import type { Rum } from './rum';

type Slags = 'mad' | 'ven' | 'sted' | 'krone' | 'musik' | 'nat' | 'dag' | 'sne' | 'sol' | 'regnbue' | 'vand';
interface Oenske { a: Ting; k: Slags; /** Maden, vennen eller stedet. */ ref: string; t: number; n: Node; slut: number }
/** Hvad de helst drømmer om. Alle andre tager det, der er. */
const SMAG: Record<string, string> = { gris: 'aeble', hest: 'aeble', pony: 'gulerod', kanin: 'gulerod', superkanin: 'gulerod', faar: 'gulerod', killing: 'fisk', superkat: 'fisk', pingvin: 'fisk', sael: 'fisk', isbjoern: 'fisk', dronning: 'kage', prinsesse: 'kage', egern: 'aeble', bjoern: 'aeble' };
const LEVETID = 28;

export class Oensker {
  private nu_: Oenske | null = null; private naeste = 25; private sidst = '';
  constructor(private r: Rum) {}
  /** Den, der ønsker sig noget lige nu. */
  get er() { return this.nu_ && !this.nu_.slut ? this.nu_.a : null; }
  vaek() { if (this.nu_) this.nu_.n.dead = true; this.nu_ = null; this.naeste = rand(110, 60); }
  /** Alt, denne ven kunne ønske sig her og nu. */
  private mulige(a: Ting): [Slags, string][] {
    const r = this.r, l: [Slags, string][] = [], mad = SMAG[a.id] ?? (a.pony ? 'gulerod' : pick(['is', 'kage', 'aeble'])), kan = (m: string) => m === 'kage' || store.stickers.includes(m as WordId) || (r.view === 'gaard' && (m === 'aeble' || m === 'gulerod')) || (r.view === 'is' && m === 'fisk');
    if (kan(mad) && !(mad === 'kage' && a.pony)) l.push(['mad', mad], ['mad', mad]);
    const ven = r.ting.filter((b) => b !== a && b.alive && b.kind !== 'tegn' && !b.on && !b.busy && Math.hypot(b.x - a.x, b.y - a.y) > 380); if (ven.length) { const v = pick(ven).ref; l.push(['ven', v], ['ven', v]); }
    if (!a.on) { const s = r.ting.filter((b) => b.S?.seats && !b.S.dag && !b.route.length && b.load.every((g) => !g)); if (s.length) { const v = pick(s).ref; l.push(['sted', v], ['sted', v]); } const i = a.slots.findIndex((p) => p.k === 'hoved'); if (!a.load[i] && !a.pony && store.stickers.includes('krone')) l.push(['krone', 'ord:krone']); if ((a.swims || a.is('and', 'froe', 'svane')) && !a.water && (r.view === 'gaard' || r.view === 'skov' || r.view === 'slot')) l.push(['vand', '']); }
    if (a.folk || a.is('robot', 'prins')) l.push(['musik', 'pynt:musik']);
    if (r.time === 'dag') { if (a.is('ugle', 'sneugle', 'stjernefe', 'pindsvin', 'spoegelse', 'rumvaesen')) l.push(['nat', ''], ['nat', '']); } else l.push(['dag', '']);
    if (r.weather === 'sol' && r.view !== 'is' && a.is('rim', 'dryp', 'hund', 'pingvin', 'elin')) l.push(['sne', '']); if (r.weather === 'sne') l.push(['sol', '']); else if (r.weather === 'sol' && a.is('enhjoerning', 'blomsterfe', 'pony')) l.push(['regnbue', '']);
    return l.filter(([k, v]) => k + v !== this.sidst);
  }
  /** En ny tankeboble (også til at prøve af med: scene.oensker.ny()). */
  ny(kun?: Slags) {
    const r = this.r; if (this.nu_) return; const l = r.ting.filter((a) => a.alive && a.kind !== 'tegn' && !a.busy && !a.on && !a.water && a.x > r.camX + 120 && a.x < r.camX + r.w - 120 && a.node.y - a.h * a.node.scale > 210); if (!l.length) { this.naeste = 12; return; }
    const a = pick(l), m = this.mulige(a).filter(([k]) => !kun || k === kun); if (!m.length) { this.naeste = 15; return; } const [k, ref] = pick(m); this.sidst = k + ref;
    const n = r.add((g) => this.tegn(g), { x: a.x, y: a.y, z: 700, hitW: 150, hitH: 130, tag: 'boble' }); this.nu_ = { a, k, ref, t: 0, n, slut: 0 }; n.onDown = () => { sfx.pop(); this.hjaelp(); }; sfx.pop(); a.happy = 1; this.sted(1);
  }
  /** Boblen følger hovedet og bliver altid inden for skærmen. */
  private sted(e: number) { const { a, n } = this.nu_!, r = this.r, d = a.node.x > r.camX + r.w * 0.62 ? -1 : 1, k = a.node.scale, x = clamp(a.node.x + d * (a.w * k * 0.4 + 66), r.camX + 96, r.camX + r.w - 96), y = Math.max(148, a.node.y - a.h * k - 62); n.x = lerp(n.x, x, e); n.y = lerp(n.y, y, e); }
  step(dt: number) {
    const o = this.nu_, r = this.r; if (!o) { if (!r.optager && !r.modal.length && r.ting.some((a) => a.alive) && (this.naeste -= dt) < 0) this.ny(); return; }
    o.t += dt; if (o.slut) { o.n.dead = true; this.nu_ = null; return; }
    if (!r.ting.includes(o.a) || r.optager) return this.vaek(); if (o.t > LEVETID) return void (o.t > LEVETID + 0.5 ? this.vaek() : 0);
    this.sted(1 - Math.exp(-10 * dt)); if (o.t < 0.6) return;
    const { a, k } = o, ven = k === 'ven' ? r.has(o.ref) : null;
    if (k === 'ven' && !ven) return this.vaek();
    if ((k === 'nat' && r.time === 'nat') || (k === 'dag' && r.time === 'dag') || ((k === 'sne' || k === 'sol' || k === 'regnbue') && r.weather === k) || (k === 'vand' && a.water) || (k === 'musik' && r.ting.some((b) => b.is('musik') && b.lit)) || (ven && !a.held && !ven.held && !ven.fall && Math.hypot(ven.x - a.x, (ven.y - a.y) * 1.2) < 190)) this.opfyld(ven);
  }
  spist(a: Ting, mad: string) { if (this.er === a && this.nu_!.k === 'mad' && this.nu_!.ref === mad) void this.r.wait(0.9).then(() => this.er === a && this.opfyld()); }
  /** a har sat sig på (eller er sat på) h. */
  sat(a: Ting, h: Ting) { const o = this.nu_; if (!o || o.slut) return; if ((o.k === 'sted' && o.a === a && h.ref === o.ref) || (o.k === 'krone' && o.a === h && a.is('krone'))) this.opfyld(); }
  loeftet(a: Ting) { if (this.er === a) this.nu_!.t = Math.min(this.nu_!.t, LEVETID - 12); }
  /** Tryk på vennen selv: boblen hopper, og vennen svarer, som den plejer. */
  tap(a: Ting) { if (this.er === a) this.nu_!.n.poke(7); return false; }
  private opfyld(ven?: Ting | null) {
    const { a, n } = this.nu_!, r = this.r; this.nu_!.slut = 1; this.naeste = rand(120, 60); fx.hearts(n.x, n.y, 8); fx.sparkle(n.x, n.y, '#ffd75e', 16, 260); r.do(a, 'oenske'); if (ven) void r.wait(0.3).then(() => r.do(ven, 'hjerte'));
    r.ting.filter((b) => b.alive && b !== a && b !== ven && !b.busy && Math.abs(b.x - a.x) < 460).slice(0, 4).forEach((b, i) => void r.wait(0.5 + i * 0.15).then(() => r.do(b, i % 2 ? 'hop' : 'vink')));
  }
  /** Tryk på boblen: det, vennen drømmer om, vinker til en. */
  private hjaelp() {
    const o = this.nu_, r = this.r; if (!o) return; o.t = Math.min(o.t, LEVETID - 14); const { k, ref } = o, i = ref && k !== 'mad' ? r.has(ref) : null, mad = k === 'mad' ? r.ting.find((b) => b.is(ref)) ?? (r.view === 'gaard' ? r.has(ref === 'aeble' ? 'sted:aebletrae' : ref === 'gulerod' ? 'sted:gulerodder' : '') : r.view === 'is' && ref === 'fisk' ? r.has('sted:fiskehul') : null) : null, maal = i ?? mad;
    if (maal) { if (maal.x < r.camX + 60 || maal.x > r.camX + r.w - 60) r.se(maal.x); maal.node.poke(8); maal.front?.poke(8); maal.wobV = 5; const q = maal.S?.hit; for (let j = 0; j < 3; j++) void r.wait(j * 0.3).then(() => fx.sparkle(maal.node.x + (q ? (q[0] + q[2]) / 2 : 0), maal.node.y + (q ? (q[1] + q[3]) / 2 : -maal.h * 0.5), '#ffd75e', 9, 230)); if (maal.alive) r.do(maal, 'vink'); return; }
    const v = k === 'mad' ? (ref === 'kage' ? 'pynt:kage' : 'ord:' + ref) : ref; if (v) return r.skuffe.vis(v);
    if (k === 'nat' || k === 'dag' || k === 'sne' || k === 'sol' || k === 'regnbue') r.vinkHimmel(k === 'nat' || k === 'dag');
  }
  private tegn(g: G) {
    const o = this.nu_; if (!o) return; const { a, n } = o, r = this.r, p = ease.back(clamp(o.t * 2.4)) * clamp((LEVETID + 0.5 - o.t) * 2), b = Math.sin(r.t * 1.8) * 3; if (p <= 0) return;
    // To små bobler på vej op fra hovedet
    const hx = a.node.x - n.x, hy = a.node.y - a.h * a.node.scale * 0.98 - n.y; for (const [k, s] of [[0.26, 7], [0.52, 11.5]]) { const q = clamp(o.t * 3 - k); clay(g, circle(lerp(hx, 0, k), lerp(hy, 26, k) + b * k, s * q), '#ffffff', -10 + lerp(hy, 26, k), 10 + lerp(hy, 26, k), 2); }
    g.translate(0, b); g.scale(p, p); billede(g, 'tanke', 180, 160, (q) => { const s = path((c) => { for (const [x, y, z] of [[-42, 4, 30], [-18, -26, 33], [22, -28, 32], [46, 2, 30], [18, 26, 32], [-20, 28, 30], [0, 0, 40]]) { c.moveTo(x + z, y); c.arc(x, y, z, 0, TAU); } }); q.save(); q.shadowColor = 'rgba(46,31,71,.25)'; q.shadowBlur = 14; q.shadowOffsetY = 6; fill(q, s, '#fff'); q.restore(); lump(q, s, '#ffffff', -62, 62, 5); });
    const k = o.k, S = 0.58; g.save();
    if (k === 'mad') { if (o.ref === 'kage' || o.ref === 'gulerod') { g.translate(0, 40); mini(g, 'pynt:' + o.ref, 82); } else { g.scale(0.62, 0.62); sticker(g, o.ref as WordId); } }
    else if (k === 'ven') { g.translate(0, 42); mini(g, o.ref, 86); g.translate(38, -66); hjerte(g, 11, r.t); }
    else if (k === 'krone') { g.scale(0.62, 0.62); sticker(g, 'krone' as WordId); } else if (k === 'musik') { g.translate(0, 38); mini(g, 'pynt:musik', 80); }
    else if (k === 'sted') { const s = r.has(o.ref), q = s?.S?.hit; if (s && q) { const z = Math.min(92 / (q[2] - q[0]), 82 / (q[3] - q[1])); g.beginPath(); g.ellipse(0, 0, 62, 50, 0, 0, TAU); g.clip(); g.scale(z, z); g.translate(-(q[0] + q[2]) / 2, -(q[1] + q[3]) / 2); const l = { t: r.t, on: s.lit, zoom: 1, nat: false, wob: 0 }; g.save(); s.S!.draw(g, s, l); g.restore(); g.save(); s.S!.over?.(g, s, l); g.restore(); } }
    else if (k === 'nat') { g.scale(S, S); g.rotate(-0.1); moon(g); } else if (k === 'dag') { g.scale(S, S); sun(g, r.t, true); } else if (k === 'sol') { g.scale(S, S); sun(g, r.t, true); }
    else if (k === 'sne') { for (let i = 0; i < 3; i++) line(g, '#7fc4f2', 9, (c) => { const v = (i * Math.PI) / 3 + 0.26 + r.t * 0.3; c.moveTo(Math.cos(v) * -32, Math.sin(v) * -32); c.lineTo(Math.cos(v) * 32, Math.sin(v) * 32); }); }
    else if (k === 'regnbue') { g.translate(0, 22); ['#ff6258', '#ffcb3a', '#4fbf63', '#3f9cf0', '#9b6bdf'].forEach((c, i) => line(g, c, 8.5, (q) => q.arc(0, 0, 48 - i * 7.6, Math.PI, TAU))); }
    else { clay(g, path((c) => { c.moveTo(0, -40); c.bezierCurveTo(34, 0, 28, 34, 0, 34); c.bezierCurveTo(-28, 34, -34, 0, 0, -40); }), '#6cc4ef', -40, 34, 5); }
    g.restore();
    // En stjerne i kanten, der langsomt blinker: her kan man trykke
    g.save(); g.translate(56, 36); g.scale(1 + Math.sin(r.t * 3) * 0.12, 1 + Math.sin(r.t * 3) * 0.12); starPath(g, 12); g.fillStyle = PAL.yellow; g.fill(); g.restore();
  }
}
const hjerte = (g: G, s: number, t: number) => { const k = 1 + Math.sin(t * 5) * 0.12, p = new Path2D(); heartPath(p, s); g.scale(k, k); clay(g, p, '#ff6b8e', -s, s, 2); };
