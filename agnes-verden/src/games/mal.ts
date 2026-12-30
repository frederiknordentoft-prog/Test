import { Game } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, box, circle, clay, dropSprites, fill, gloss, line, path, poly, quality, sprite } from '../art/kit';
import { PAGES, omrids, type Page } from '../art/pages';
import { bell, hiss, say, sfx, speaking, type Line } from '../engine/audio';
import { TAU, dist, ease, light, pick, rand } from '../engine/util';
import { addDrawing, save, store } from '../store';
import { memory } from '../nav';
import { traet } from '../app';
import { har } from '../gaver';
import { fund, fundet } from '../hemmeligheder';
import { Ark, laerred, pen, spejlinger } from '../mal/ark';
import { BREDDE, FARVER, REGNBUE, VAERKTOEJ, regnbue, vaerktoejsbillede, type Vaerktoej } from '../mal/pensler';
import { KLISTRE, STEMPLER, type Billede } from '../mal/stempler';
import { Tegner, type Valg } from '../mal/tegner';
import { BAGGRUNDE, baggrund } from '../mal/baggrunde';
import { PRIK, tegnPrik, type Motiv } from '../mal/prik';
import { gemFigur, hentFigurer, klipUd } from '../mal/figur';
import { Dans } from '../mal/dans';
import { hylde, vaerksted } from '../mal/hylde';

const FANER = ['malebog', 'prik', 'spejl', 'baggrund'] as const;
type Fane = (typeof FANER)[number];
const HYLDE = 76, SPEJLE = [1, 2, 4, 6];
/** Prik til prik lige nu: naest = den næste prik, finger = den strakte streg. */
interface Prikker { m: Motiv; naest: number; hop: number[]; finger: Map<number, { x: number; y: number }>; pause: number; vink: boolean }

/** Tegn og mal: malebog, spejlpapir, prik til prik, magiske pensler, og en tryllestav, der gør tegningen levende. Ingen opgaver, ingen trin. */
export class Mal extends Game {
  id = 'mal' as const;
  rounds = 0;
  private t_!: Tegner; private x0 = 152; private y0 = 92; private pw = 0; private ph = 0; private mx = 0; private my = 0;
  private valg: Valg = { vt: 'pen', farve: PAL.red, str: 1, stempel: 'stjerne', klister: 'oejne' };
  private bag = 'hvid'; private lyst = 'hvid'; private prik: Prikker | null = null;
  private menu: Node[] = []; private fane: Fane = 'malebog'; private blad: Record<string, number> = {}; private popup: Node[] = [];
  /** Kortene i mappen tegnes ét pr. billede, så mappen åbner uden hak. */ private klar = new Set<string>(); private bygger = -1;
  private spoeg = new Map<number, { x: number; y: number; id: string }>();
  private dans: Dans | null = null; private busy = false; private tryl_!: Node; private fortalt = false; private sagt = new Set<string>();
  private bue = 0; private knapper: Node[] = [];
  slide = 0;

  setup() {
    this.agnesNode.x = 80; this.agnesNode.y = this.h - 122; this.agnesNode.scale = 0.5; this.agnesNode.hitH = 300;
    this.pw = this.w - this.x0 - 240; this.ph = this.h - this.y0 - 132; this.mx = this.x0 + this.pw / 2; this.my = this.y0 + this.ph / 2;
    this.t_ = new Tegner(new Ark(this.pw, this.ph, Math.min(2, quality)), this.mx, this.my, Math.min(this.pw / 720, this.ph / 590));
    this.knapper = [this.button('pages', PAL.blue, 72, 184, () => (this.menu.length ? this.luk() : this.aabn(this.fane))), this.knap('fortryd', PAL.orange, 72, 294, () => this.fortryd()), this.button('new', PAL.green, 72, 404, () => this.frisk(null, 0, null))];
    this.bakker();
  }
  kulisse() { this.pw = this.w - this.x0 - 240; hylde(this, this.x0 + 6, HYLDE, this.pw - 12); }
  private knap(id: string, farve: string, x: number, y: number, f: () => void) {
    const n = this.add((g) => sprite(g, 'mal-knap-' + id, 140, 140, (q) => { q.save(); q.globalAlpha = 0.22; fill(q, path((p) => p.ellipse(0, 50, 50, 13, 0, 0, TAU)), '#2e1f47'); q.restore(); clay(q, circle(0, 0, 48), farve, -48, 48, 7); const W = '#fffaf0'; if (id === 'fortryd') { line(q, W, 10, (p) => p.arc(1, 5, 21, Math.PI * 1.02, Math.PI * 2.62)); fill(q, poly(-36, 6, -8, 9, -21, -17), W); } else { q.save(); q.rotate(-0.08); fill(q, box(-22, -26, 44, 52, 5), W); q.restore(); line(q, farve, 8, (p) => { p.moveTo(12, 0); p.lineTo(-10, 0); }); fill(q, poly(-16, 0, -3, -11, -3, 11), farve); } gloss(q, -18, -31, 13, 5, -0.4, 0.35); }), { x, y, z: 900, hitW: 116, hitH: 116, tag: 'btn-' + id });
    n.onDown = () => sfx.tap(); n.onTap = f; return n;
  }

  // ---- Bakkerne ----
  private bakker() {
    const cx = this.w - 119, b = (this.w - 256) / VAERKTOEJ.length, r = (this.h - 34) / 7, by = this.h - 64;
    FARVER.forEach(([k, c], i) => { const n = this.valgbar('tool:' + k, cx + (i % 2 ? 51 : -51), 17 + r * (Math.floor(i / 2) + 0.5), 96, r - 2, () => this.valg.farve === c && this.valg.vt !== 'eraser' && this.valg.vt !== 'klister', (g) => sprite(g, 'mal-farve' + k, 112, 112, (q) => this.farveklat(q, k, c)), () => { this.valg.farve = c; if (this.valg.vt === 'eraser' || this.valg.vt === 'klister') this.valg.vt = 'pen'; sfx.count(1 + (i % 5)); this.sig(`paint.${k}` as Line); }); void n; });
    const str = this.valgbar('tool:size', cx - 51, 17 + r * 6.5, 96, r - 2, () => false, (g) => { sprite(g, 'mal-str', 112, 112, (q) => { clay(q, box(-42, -42, 84, 84, 26), '#fffaf0', -42, 42, 6); }); [[-23, 6], [-4, 11], [22, 17]].forEach(([x, q], i) => { const on = this.valg.str === i; fill(g, circle(x, 20 - q, q + (on ? 2.5 : 0)), on ? this.valg.farve || regnbue(this.t * 90) : '#d9cfe0'); if (on && this.valg.farve === '#ffffff') { g.strokeStyle = '#cbbfe0'; g.lineWidth = 3; g.stroke(circle(x, 20 - q, q + 2.5)); } }); }, () => { this.valg.str = (this.valg.str + 1) % 3; bell([1046, 784, 523][this.valg.str], 0.3); str.poke(6); });
    this.tryl_ = this.valgbar('tryl', cx + 51, 17 + r * 6.5, 96, r - 2, () => false, (g) => { sprite(g, 'mal-stavplade', 112, 112, (q) => { clay(q, box(-42, -42, 84, 84, 26), '#ffb8d6', -42, 42, 6); }); const glad = !this.t_.travl && this.t_.maengde > 250; g.save(); g.rotate(glad ? Math.sin(this.t * 3) * 0.12 : 0); if (glad) { const k = 1 + Math.sin(this.t * 4) * 0.06; g.save(); g.globalAlpha *= 0.6 + 0.3 * Math.sin(this.t * 4); g.scale(k, k); g.lineWidth = 6; g.strokeStyle = '#ffcb3a'; g.stroke(box(-45, -45, 90, 90, 28)); g.restore(); } stav(g); g.restore(); }, () => void this.tryl()); this.tryl_.tag = 'btn-tryl';
    VAERKTOEJ.forEach((k, i) => this.valgbar('tool:' + k, 20 + b * (i + 0.5), by, b - 3, 94, () => this.valg.vt === k, (g) => { if (k === 'stamp') this.lille(g, STEMPLER, this.valg.stempel, true); else if (k === 'klister') this.lille(g, KLISTRE, this.valg.klister, false); else vaerktoejsbillede(g, k, this.valg.farve, this.t); }, () => this.vaelg(k)));
  }
  /** En ting i bakken: løfter sig, når den er valgt. */
  private valgbar(tag: string, x: number, y: number, w: number, h: number, on: () => boolean, tegn: (g: G) => void, f: () => void) {
    const st = { l: 0 }, n = this.add((g) => { const s = Math.min(1, w / 92, h / 92); if (st.l > 0.02) { g.save(); g.globalAlpha *= st.l; sprite(g, 'mal-valgt' + Math.round(s * 20), 124, 124, (q) => { fill(q, circle(0, 0, 54 * s), '#fffaf0'); q.strokeStyle = '#ffcb3a'; q.lineWidth = 6; q.stroke(circle(0, 0, 53 * s)); }); g.restore(); } const k = s * (0.94 + st.l * 0.1); g.translate(0, -st.l * 3); g.scale(k, k); tegn(g); }, { x, y, z: 20, hitW: w, hitH: h, tag });
    n.update = (dt) => { st.l += ((on() ? 1 : 0) - st.l) * (1 - Math.exp(-14 * dt)); }; n.onDown = () => { if (this.busy) return; if (this.menu.length) this.luk(); if (!tag.endsWith('stamp') && !tag.endsWith('klister')) this.lukPop(); n.poke(4); f(); }; return n;
  }
  private farveklat(q: G, k: string, c: string) { if (c) { clay(q, circle(0, 0, 42), c, -42, 42, 7); if (k === 'white') { q.strokeStyle = '#e3d9ea'; q.lineWidth = 3; q.stroke(circle(0, 0, 41)); } gloss(q, -14, -19, 12, 7, -0.6, 0.5); } else { REGNBUE.forEach((f, i) => fill(q, circle(0, 0, 43 - i * 6), f)); gloss(q, -14, -20, 12, 6, -0.6, 0.45); } }
  private lille(g: G, l: Billede[], id: string, stempel: boolean) {
    const b = l.find((q) => q.id === id)!, c = this.valg.farve || PAL.pink;
    if (stempel) { sprite(g, 'mal-stempel', 110, 110, (q) => { clay(q, path((p) => { p.moveTo(-13, 12); p.bezierCurveTo(-5, -2, -20, -12, -16, -26); p.bezierCurveTo(-10, -44, 10, -44, 16, -26); p.bezierCurveTo(20, -12, 5, -2, 13, 12); p.closePath(); }), '#b57ae0', -42, 12, 4); clay(q, box(-34, 10, 68, 20, 8), '#8f5fdb', 10, 30, 3); fill(q, box(-30, 30, 60, 8, 3), '#5b4a7a'); }); g.translate(22, 24); g.scale(0.44, 0.44); }
    else { sprite(g, 'mal-klisterark', 110, 110, (q) => { clay(q, path((p) => { p.moveTo(-38, -38); p.lineTo(38, -38); p.lineTo(38, 16); p.lineTo(16, 38); p.lineTo(-38, 38); p.closePath(); }), '#fffaf0', -38, 38, 5); clay(q, poly(38, 16, 16, 38, 12, 12), '#ffd6e6', 12, 38, 2); }); g.translate(-3, -4); g.scale(0.56, 0.56); }
    sprite(g, 'mal-lille-' + (stempel ? 's' : 'k') + id + c, 170, 170, (q) => b.tegn(q, c), 0.7);
  }
  /** Siges kun første gang, hun vælger tingen. Derefter er lyden nok. */
  private sig(l: Line) { if (this.sagt.has(l)) return; this.sagt.add(l); void say(l); }
  private vaelg(k: Vaerktoej) {
    const igen = this.valg.vt === k; this.valg.vt = k; sfx.count(1 + VAERKTOEJ.indexOf(k) % 5);
    if (k === 'neon') this.lys(igen); if (k === 'stamp' || k === 'klister') { if (this.popup.length && this.popup[0].tag === 'pop:' + k) this.lukPop(); else this.pop(k); } this.sig(`mal.v.${k}` as Line);
  }
  /** Neon lyser kun i mørke: lyset slukkes. Et tryk til på neon tænder og slukker igen. */
  private lys(skift: boolean) { const m = !!baggrund(this.bag).moerk; if (m && !skift) return; if (m) { this.saetBag(this.lyst); bell(880, 0.25); } else { this.saetBag('nat'); hiss(1200, { to: 180, dur: 0.4, vol: 0.2 }); bell(330, 0.2); } sfx.tick(); }
  private saetBag(id: string) { if (id === this.bag) return; const foer = this.bag; this.bag = id; if (!baggrund(id).moerk) this.lyst = id; const o = this.t_.ark.begynd(), f = o.tilbage; o.tilbage = () => { f?.(); this.bag = foer; }; if (!this.t_.travl) this.t_.ark.slut(); }

  // ---- Stempler og klistermærker ----
  private pop(k: 'stamp' | 'klister') {
    this.lukPop(); const l = k === 'stamp' ? STEMPLER : KLISTRE, side = this.blad[k] ?? 0, W = this.pw + 24, H = 254, b = (W - 96) / 6, y = this.h - 132 - H / 2, S = Math.min(1, b / 126);
    const bg = this.add((g) => sprite(g, 'mal-pop', W + 20, H + 30, (q) => { q.save(); q.shadowColor = 'rgba(80,48,24,.35)'; q.shadowBlur = 20; fill(q, box(-W / 2, -H / 2, W, H, 34), '#ffe9c7'); q.restore(); clay(q, box(-W / 2, -H / 2, W, H, 34), '#ffe9c7', -H / 2, H / 2, 7); }), { x: this.mx, y, z: 600, hitW: W, hitH: H, tag: 'pop:' + k }); bg.onDown = () => {};
    this.popup = [bg, ...l.slice(side * 12, side * 12 + 12).map((e, i) => {
      const fri = !e.gave || har(e.gave), x = this.mx - W / 2 + 14 + b * ((i % 6) + 0.5), n = this.add((g) => { const on = this.valg[k === 'stamp' ? 'stempel' : 'klister'] === e.id, c = this.valg.farve || PAL.pink; sprite(g, 'mal-felt' + on + Math.round(b), b, 122, (q) => clay(q, box(-b / 2 + 5, -54, b - 10, 108, 24), on ? '#ffe08a' : '#fffaf0', -54, 54, 5)); g.scale(S * 0.84, S * 0.84); if (fri) sprite(g, 'mal-lille-' + (k === 'stamp' ? 's' : 'k') + e.id + c, 170, 170, (q) => e.tegn(q, c), 0.7); else pakke(g); }, { x, y: y + (i < 6 ? -58 : 58), z: 610, hitW: b - 4, hitH: 112, tag: (k === 'stamp' ? 'stempel:' : 'klister:') + e.id });
      n.onDown = () => { if (!fri) { sfx.giggle(); n.poke(9); return; } if (k === 'stamp') this.valg.stempel = e.id; else this.valg.klister = e.id; sfx.snap(); this.lukPop(); }; return n;
    })];
    const p = this.pil(this.mx + W / 2 - 42, y, side ? -1 : 1, () => { this.blad[k] = side ? 0 : 1; this.pop(k); }); p.z = 610; this.popup.push(p); for (const n of this.popup) { const s = n.scale; n.scale = 0.6 * s; void this.tween(n, { scale: s }, 0.22, ease.back); }
  }
  private lukPop() { for (const n of this.popup) n.dead = true; this.popup = []; }
  private pil(x: number, y: number, v: number, f: () => void) { const n = this.add((g) => { g.scale(v, 1); g.translate(Math.sin(this.t * 4) * 2, 0); sprite(g, 'mal-pil', 80, 96, (q) => { clay(q, circle(0, 0, 36), PAL.pink, -36, 36, 5); fill(q, poly(-9, -19, 18, 0, -9, 19), '#fffaf0'); q.lineJoin = 'round'; q.lineWidth = 7; q.strokeStyle = '#fffaf0'; q.stroke(poly(-9, -19, 18, 0, -9, 19)); }); }, { x, y, z: 615, hitW: 76, hitH: 116, tag: v > 0 ? 'pil:naeste' : 'pil:forrige' }); n.onDown = () => { sfx.whoosh(); f(); }; return n; }

  // ---- Mappen med papir ----
  private aabn(fane: Fane) {
    const nyt = !this.menu.length; for (const n of this.menu) n.dead = true; this.lukPop(); this.fane = fane; const X = 142, W = this.w - X - 12, H = this.h - 24, cx = X + W / 2, cy = this.h / 2, fb = (W - 40) / 4;
    const bg = this.add((g) => sprite(g, 'mal-mappe', W + 20, H + 20, (q) => { clay(q, box(-W / 2, -H / 2 + 88, W, H - 88, 34), '#ffe9c7', -H / 2 + 88, H / 2, 8); }, 0.7), { x: cx, y: cy, z: 600, hitW: W + 20, hitH: H - 88, hitY: 44, tag: 'mappe' }); bg.onDown = () => {}; const l: Node[] = [bg];
    FANER.forEach((f, i) => { const n = this.add((g) => { const on = this.fane === f; sprite(g, 'mal-fane' + (on ? 'on' : i), fb, 140, (q) => clay(q, box(-fb / 2 + 5, on ? -46 : -40, fb - 10, on ? 114 : 104, [26, 26, 0, 0]), on ? '#ffe9c7' : ['#8fc7f2', '#f7a6c4', '#b9a0ec', '#9ad9a2'][i], -46, on ? 68 : 64, on ? 3 : 6)); g.translate(0, on ? 0 : 4); this.fanebillede(g, f); }, { x: X + 20 + fb * (i + 0.5), y: 62, z: 605 - (this.fane === f ? 0 : 6), hitW: fb - 6, hitH: 104, tag: 'fane:' + f }); n.onDown = () => { sfx.count(i + 1); this.aabn(f); }; l.push(n); });
    const kort = (i: number, kol: number, raek: number, bred: number, hoej: number, tag: string, noegle: string, fri: boolean, tegn: (g: G) => void, f: () => void) => { const cw = (W - 150) / kol, ch = (H - 118) / raek, s = Math.min((cw - 16) / bred, (ch - 16) / hoej), n = this.add((g) => { g.scale(s, s); const k = 'mal-kort' + noegle + fri; if (!this.klar.has(k)) { if (this.bygger === this.t) { sprite(g, 'mal-kort-tom' + bred, bred + 16, hoej + 20, (q) => clay(q, box(-bred / 2, -hoej / 2, bred, hoej, 16), '#fffdf8', -hoej / 2, hoej / 2, 5), s); return; } this.bygger = this.t; this.klar.add(k); } sprite(g, k, bred + 16, hoej + 20, (q) => { clay(q, box(-bred / 2, -hoej / 2, bred, hoej, 16), '#fffdf8', -hoej / 2, hoej / 2, 5); q.beginPath(); q.roundRect(-bred / 2 + 6, -hoej / 2 + 6, bred - 12, hoej - 12, 11); q.save(); q.clip(); if (fri) tegn(q); else pakke(q); q.restore(); }, s); }, { x: X + 75 + cw * ((i % kol) + 0.5), y: 112 + ch * (Math.floor(i / kol) + 0.5), z: 610, hitW: cw - 6, hitH: ch - 6, tag }); n.onDown = () => { sfx.tap(); if (!fri) { sfx.giggle(); n.poke(9); } }; n.onTap = () => { if (fri) { this.luk(); f(); } }; l.push(n); };
    if (fane === 'malebog') {
      const alle: (Page | null)[] = [null, ...PAGES], side = this.blad.malebog ?? 0, pr = 12; alle.slice(side * pr, side * pr + pr).forEach((p, i) => kort(i, 4, 3, 200, 160, 'page:' + (p?.id ?? 'blank'), p?.id ?? 'blank', !p || p.id !== 'drage' || har('mal.drage'), (q) => { if (p) { q.scale(0.255, 0.255); omrids(q, p, 11); } else { q.lineCap = 'round'; q.lineWidth = 15; REGNBUE.slice(0, 5).forEach((c, k) => { q.strokeStyle = c; q.beginPath(); q.moveTo(-54, -46 + k * 23); q.bezierCurveTo(-18, -74 + k * 23, 18, -18 + k * 23, 54, -46 + k * 23); q.stroke(); }); } }, () => this.frisk(p, 0, null)));
      if (side) l.push(this.pil(X + 40, cy + 40, -1, () => { this.blad.malebog = side - 1; this.aabn('malebog'); })); if ((side + 1) * pr < alle.length) l.push(this.pil(X + W - 40, cy + 40, 1, () => { this.blad.malebog = side + 1; this.aabn('malebog'); }));
    } else if (fane === 'prik') PRIK.forEach((m, i) => kort(i, 4, 3, 230, 170, 'prik:' + m.id, 'p' + m.id, !m.gave || har(m.gave), (q) => { q.scale(0.27, 0.27); q.setLineDash([2, 26]); q.lineCap = 'round'; q.lineWidth = 11; q.strokeStyle = '#d8cde3'; q.stroke(m.side.parts[0]); q.setLineDash([]); m.prik.forEach(([x, y], k) => { fill(q, circle(x, y, 17), k ? '#4a3f5c' : PAL.orange); }); q.scale(3.700, 3.700); q.font = '700 44px Fredoka'; q.textAlign = 'center'; q.textBaseline = 'middle'; clay(q, circle(84, 54, 27), PAL.yellow, 27, 81, 4); q.fillStyle = '#4a3f5c'; q.font = '700 32px Fredoka'; q.fillText(String(m.prik.length), 84, 56); }, () => this.frisk(null, 0, m)));
    else if (fane === 'spejl') SPEJLE.forEach((n, i) => kort(i, 2, 2, 330, 250, 'spejl:' + n, 's' + n, true, (q) => { spejlkort(q, n); }, () => this.frisk(null, n, null)));
    else BAGGRUNDE.forEach((b, i) => kort(i, 4, 2, 230, 230, 'bag:' + b.id, 'b' + b.id, !b.gave || har(b.gave), (q) => { q.translate(-115, -115); q.scale(0.42, 0.42); b.tegn(q, 548, 548); }, () => { this.saetBag(b.id); sfx.magic(); }));
    this.menu = l; for (const n of l) if (nyt) { n.scale = 0.7; void this.tween(n, { scale: 1 }, 0.3, ease.back); }
  }
  private fanebillede(g: G, f: Fane) {
    sprite(g, 'mal-faneb' + f, 130, 90, (q) => {
      if (f === 'malebog') { q.save(); q.scale(0.6, 0.6); for (const [x, r] of [[-44, -0.16], [42, 0.14]]) { q.save(); q.translate(x, 4); q.rotate(r); clay(q, box(-46, -56, 92, 112, 10), '#fffdf8', -56, 56, 4); q.save(); q.scale(0.125, 0.125); omrids(q, PAGES[x < 0 ? 6 : 0], 24); q.restore(); q.restore(); } q.restore(); }
      else if (f === 'prik') { const p = [[-44, 24], [-22, -18], [8, 14], [40, -20]]; line(q, '#fffaf0', 6, (c) => p.slice(0, 3).forEach(([x, y]) => c.lineTo(x, y))); p.forEach(([x, y], i) => { fill(q, circle(x, y, 15), '#fffaf0'); q.fillStyle = '#4a3f5c'; q.font = '700 21px Fredoka'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(String(i + 1), x, y + 1); }); }
      else if (f === 'spejl') { q.scale(0.29, 0.29); spejlkort(q, 6); }
      else { [['#8fd0ec', -28, -0.15], ['#fff0a8', 0, 0], ['#352a72', 28, 0.15]].forEach(([c, x, r]) => { q.save(); q.translate(x as number, 2); q.rotate(r as number); clay(q, box(-24, -32, 48, 64, 8), c as string, -32, 32, 3); q.restore(); }); q.save(); q.translate(31, -5); starPath(q, 9); q.fillStyle = '#ffe9a8'; q.fill(); q.restore(); }
    });
  }
  private luk() { for (const n of this.menu) { n.enabled = false; void this.tween(n, { scale: 0.6, alpha: 0 }, 0.16, ease.in).then(() => (n.dead = true)); } this.menu = []; }

  /** Et nyt ark. Det gamle gemmes, og fortryd henter det tilbage. */
  private frisk(side: Page | null, spejl: number, m: Motiv | null) {
    if (this.busy) return; this.luk(); this.lukPop(); void this.gem(); const p0 = this.prik; this.spoeg.clear(); this.t_.nyt(side, spejl, () => { this.prik = p0; p0?.finger.clear(); }); this.prik = m ? { m, naest: 0, hop: [], finger: new Map(), pause: 0, vink: false } : null;
    sfx.whoosh(); hiss(1500, { to: 4200, dur: 0.35, vol: 0.25 }); this.slide = 1; void this.tween(this as Mal, { slide: 0 }, 0.45, ease.out);
    void this.ask(m ? 'mal.prik.1' : spejl ? 'mal.spejl' : side ? 'mal.color' : 'mal.new');
  }
  private fortryd() { if (this.busy) return; this.lukPop(); if (this.menu.length) this.luk(); if (this.prik && this.prik.naest > 0) { this.prik.naest--; this.prik.finger.clear(); sfx.whoosh(); return; } if (this.t_.fortryd()) { sfx.whoosh(); tilbage(); } else { sfx.no(); this.knapper[1].poke(4); } }

  async round() {}
  async run() { await this.wait(0.4); await this.ask('mal.intro'); }

  // ---- Fingre på papiret ----
  private inde(x: number, y: number, m = 0) { return x > this.x0 - m && x < this.x0 + this.pw + m && y > this.y0 - m && y < this.y0 + this.ph + m; }
  down(id: number, x: number, y: number) {
    if (!this.dans) return super.down(id, x, y); this.idle = 0; this.finger = { x, y, t: this.t };
    if (this.nodes.some((n) => (n.tag === 'btn-home' || n.tag === 'btn-tilbage') && n.hits(x, y, 16))) super.down(id, x, y); else this.dans.ned(id, x, y);
  }
  rawDown(id: number, x: number, y: number) {
    if (this.busy) return true; if (this.menu.length) { this.luk(); return true; } if (this.popup.length) this.lukPop();
    if (!this.inde(x, y, 14)) return false; const X = x - this.mx, Y = y - this.my; if (this.prik) { this.prikNed(id, X, Y); return true; }
    if (this.valg.vt === 'klister') { this.spoeg.set(id, { x, y, id: this.valg.klister }); sfx.pick(); return true; } this.t_.ned(id, X, Y, this.valg); return true;
  }
  rawMove(id: number, x: number, y: number) { if (this.dans) { this.dans.flyt(id, x, y); return; } const k = this.spoeg.get(id); if (k) { k.x = x; k.y = y; return; } if (this.prik) { const f = this.prik.finger.get(id); if (f) { f.x = x - this.mx; f.y = y - this.my; this.prikTjek(id); } return; } this.t_.flyt(id, x - this.mx, y - this.my); }
  rawUp(id: number) { if (this.dans) { this.dans.op(id); return; } const k = this.spoeg.get(id); if (k) { this.spoeg.delete(id); if (this.inde(k.x, k.y - 20, 30)) this.t_.klistr(k.id, k.x - this.mx, k.y - this.my, this.valg.farve, this.valg.str); else sfx.whoosh(); return; } this.prik?.finger.delete(id); this.t_.op(id); this.regnbuen(); }

  // ---- Prik til prik ----
  private prikNed(id: number, x: number, y: number) {
    const p = this.prik!, { sk } = this.t_; p.pause = 0; p.finger.set(id, { x, y }); if (this.prikTjek(id)) return;
    const i = p.m.prik.findIndex(([a, b]) => dist(a * sk, b * sk, x, y) < 40); if (i > p.naest || (i === 0 && p.naest === 0)) { p.hop[i] = 1; p.hop[p.naest] = 1.6; sfx.tick(); }
  }
  /** Er fingeren nået til den næste prik? Den springer til, så hun ikke skal ramme helt præcist. */
  private prikTjek(id: number): boolean {
    const p = this.prik!, f = p.finger.get(id), n = p.m.prik.length; if (!f || p.naest > n) return false; const { sk } = this.t_, slut = p.naest === n, [a, b] = p.m.prik[slut ? 0 : p.naest]; if (dist(a * sk, b * sk, f.x, f.y) > 46) return false;
    if (slut) { void this.prikFaerdig(); return true; } p.hop[p.naest] = 1.4; p.naest++; p.pause = 0; const k = p.naest; if (k <= 10) void say(`n.${k}` as Line); bell(392 * 2 ** ([0, 2, 4, 5, 7, 9, 11][(k - 1) % 7] / 12 + Math.floor((k - 1) / 7)), 0.26); fx.sparkle(this.mx + a * sk, this.my + b * sk, '#ffd75e', 7, 170);
    if (k === n) { sfx.yes(); } return true;
  }
  /** Den sidste streg lukker figuren: den bliver til en side, der kan males. */
  private async prikFaerdig() {
    const p = this.prik!; this.prik = null; this.t_.saet(p.m.side, 0); const o = this.t_.ark.begynd(); o.tilbage = () => { this.t_.saet(null, 0); p.naest = p.m.prik.length - 1; p.finger.clear(); this.prik = p; }; this.t_.ark.slut(); this.t_.maengde += 200;
    sfx.fanfare(); this.agnes.react('cheer', 2); fx.sparkle(this.mx, this.my, '#ffd75e', 30, 520); await this.after(say(p.m.navn)); if (!speaking) void say('mal.color');
  }
  /** Otte farver på samme ark: en regnbue bryder frem over papiret. */
  private regnbuen() { if (this.t_.farver.size < 8 || this.bue > 0 || this.sagt.has('regnbue')) return; this.sagt.add('regnbue'); this.bue = 0.001; sfx.magic(); fund(this, 'mal.regnbue', this.mx, this.y0 + 60); }

  // ---- Tryllestaven ----
  private async tryl() {
    if (this.busy || this.dans) return; this.lukPop(); if (this.menu.length) this.luk(); this.spoeg.clear(); const ud = this.prik ? null : this.t_.side && this.t_.maengde < 60 && this.t_.ark.tomt() ? null : klipUd(this.t_); this.fortalt = true;
    if (!ud) { sfx.boing(); this.tryl_.poke(8); void say('mal.tryl.tomt'); return; } this.busy = true;
    const cx = this.x0 + ud.x + ud.w / 2, cy = this.y0 + ud.y + ud.h / 2, rx = ud.w / 2 + 36, ry = ud.h / 2 + 36, o = { a: -2.4 }, n = this.add((g) => { g.scale(1.5, 1.5); stav(g); }, { x: this.tryl_.x, y: this.tryl_.y, z: 1300, scale: 0.7 });
    sfx.magic(); await this.tween(n, { x: cx + Math.cos(o.a) * rx, y: cy + Math.sin(o.a) * ry, scale: 1 }, 0.35, ease.inOut);
    n.update = () => { n.x = cx + Math.cos(o.a) * rx; n.y = cy + Math.sin(o.a) * ry; n.rot = Math.sin(o.a) * 0.3; for (let i = 0; i < 3; i++) fx.emit({ x: n.x, y: n.y - 20, vx: rand(80, -80), vy: rand(80, -80), g: 160, life: rand(0.9, 0.4), size: rand(18, 8), color: pick(['#ffd23f', '#ffffff', '#ff9ccb', '#7fe0ff']), kind: 'star', drag: 0.2 }); };
    await this.tween(o, { a: o.a + TAU }, 0.95, ease.inOut); n.update = undefined; void this.tween(n, { y: n.y - 200, alpha: 0, scale: 0.4 }, 0.4, ease.in).then(() => (n.dead = true));
    // Den levende tegning gemmes, så den kan gå rundt ude i verdenen bagefter
    const url = gemFigur(ud), d = (this.dans = new Dans(this, ud, this.x0, this.y0, hentFigurer(url))), v = this.add((g) => d.tegn(g), { z: 950 }), hjem = this.nodes.find((q) => q.tag === 'btn-home')!, til = this.knap('tilbage', PAL.blue, 72, 194, () => void this.stopDans()); hjem.z = 1400; til.z = 1400; til.scale = 0; void this.tween(til, { scale: 1.1 }, 0.4, ease.back, 1.1); this.scenen = [v, til]; this.busy = false;
    void this.gem(); await this.after(say('mal.tryl.1')); if (this.dans === d) await this.wait(1.4); if (this.dans === d && !speaking) await this.after(say(fundet('mal.skaerm') ? 'mal.tryl.bor' : 'mal.tryl.2')); await this.wait(5); if (this.dans === d && !speaking && !fundet('mal.skaerm')) void say('mal.tryl.bor');
  }
  private scenen: Node[] = [];
  private async stopDans() { const d = this.dans; if (!d || d.slut_) return; this.scenen[1].enabled = false; void this.tween(this.scenen[1], { scale: 0 }, 0.2); await d.slut(); this.dans = null; for (const n of this.scenen) n.dead = true; const hjem = this.nodes.find((q) => q.tag === 'btn-home'); if (hjem) hjem.z = 900; }

  // ---- Tid og tegning ----
  update(dt: number) {
    if (traet(this) && !this.dans && !this.gemmer) this.exit();
    this.t_.step(dt); this.dans?.step(dt); if (this.bue > 0) { this.bue += dt; if (this.bue > 4.5) this.bue = 0; }
    const p = this.prik; if (p) { p.hop = p.hop.map((h) => Math.max(0, (h ?? 0) - dt * 3)); if (!p.finger.size) p.pause += dt; if (p.pause > 9 && !this.menu.length && !speaking) { p.pause = 0; p.hop[p.naest % p.m.prik.length] = 2; if (!p.vink) { p.vink = true; void say('mal.prik.vink'); } } }
    // Ét lille vink om tryllestaven, når der er tegnet noget, og hånden holder pause
    if (!this.fortalt && !this.dans && this.t_.maengde > 1200 && this.idle > 4 && !this.menu.length && !this.popup.length && !speaking) { this.fortalt = true; this.tryl_.poke(10); void say('mal.tryl.vink'); }
  }
  drawBack(g: G) {
    const { x0, y0, pw, ph, mx, my } = this, b = baggrund(this.bag); g.save(); g.translate(this.w / 2, this.h / 2); sprite(g, 'mal-bord', this.w, this.h, (q) => { q.translate(-this.w / 2, -this.h / 2); vaerksted(q, this.w, this.h, HYLDE); q.save(); q.shadowColor = 'rgba(80,48,24,.32)'; q.shadowBlur = 22 * quality; q.shadowOffsetY = 8 * quality; fill(q, box(x0, y0, pw, ph, 6), '#f3eadb'); q.restore(); this.traebakker(q); }); g.restore();
    g.save(); g.translate(mx, my - this.slide * (this.h + 60)); g.save(); g.beginPath(); g.rect(-pw / 2, -ph / 2, pw, ph); g.clip();
    sprite(g, 'mal-bag' + b.id, pw, ph, (q) => { q.translate(-pw / 2, -ph / 2); b.tegn(q, pw, ph); }, 0.75); if (this.t_.ark.c.width) g.drawImage(this.t_.ark.c, -pw / 2, -ph / 2, pw, ph);
    const s = this.t_.side; if (s) sprite(g, 'mal-streg' + s.id + !!b.moerk, pw, ph, (q) => { q.scale(this.t_.sk, this.t_.sk); omrids(q, s, 8, b.moerk ? '#fff1cf' : '#4a3f5c'); });
    this.t_.linjer(g, !!b.moerk); this.t_.tegn(g); const p = this.prik; if (p) tegnPrik(g, p.m, p.naest, this.t, this.t_.sk, this.valg.farve && this.valg.farve !== '#ffffff' ? this.valg.farve : regnbue(this.t * 60), !!b.moerk, [...p.finger.values()][0] ?? null, p.hop);
    if (this.dans && !this.dans.slut_) { const o = this.dans.ud; if (o.hul.width) { g.drawImage(o.hul, -pw / 2 + o.x, -ph / 2 + o.y, o.w, o.h); } }
    if (this.bue > 0) { const k = Math.min(1, this.bue / 1.4), a = Math.min(1, (4.5 - this.bue) * 1.4); g.globalAlpha = 0.8 * a; g.lineCap = 'butt'; REGNBUE.forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 21; g.beginPath(); g.arc(0, ph * 0.52, Math.min(pw * 0.48, ph * 0.94) - i * 20, Math.PI, Math.PI + Math.PI * k); g.stroke(); }); }
    g.restore();
    for (const [x, y, r, c] of [[-pw / 2 + 8, -ph / 2 + 6, -0.75, 'rgba(255,203,58,.8)'], [pw / 2 - 8, -ph / 2 + 6, 0.75, 'rgba(255,143,186,.8)']] as const) { g.save(); g.translate(x, y); g.rotate(r); fill(g, box(-36, -13, 72, 26, 3), c); g.restore(); }
    g.restore();
  }
  private traebakker(q: G) {
    const X = this.w - 232, trae = '#e9b67c', by = this.h - 118, bw = this.w - 244; for (const b of [box(X, 10, 224, this.h - 20, 38), box(10, by, bw, 108, 36)]) { q.save(); q.shadowColor = 'rgba(80,48,24,.3)'; q.shadowBlur = 14 * quality; q.shadowOffsetY = 5 * quality; fill(q, b, trae); q.restore(); }
    clay(q, box(X, 10, 224, this.h - 20, 38), trae, 10, this.h - 10, 8); clay(q, box(10, by, bw, 108, 36), trae, by, this.h - 10, 7); fill(q, box(X + 11, 21, 202, this.h - 42, 30), 'rgba(140,84,40,.16)'); fill(q, box(21, by + 10, bw - 22, 88, 28), 'rgba(140,84,40,.16)');
  }
  drawFront(g: G) { super.drawFront(g); for (const k of this.spoeg.values()) { const b = KLISTRE.find((q) => q.id === k.id)!, s = BREDDE.klister[this.valg.str], c = this.valg.farve || REGNBUE[6]; g.save(); g.translate(k.x, k.y); g.scale(s * 1.08, s * 1.08); g.globalAlpha = 0.92; g.rotate(Math.sin(this.t * 7) * 0.05); sprite(g, 'mal-kl-' + k.id + this.valg.farve, 170, 170, (q) => b.tegn(q, c), 1.3); g.restore(); } }

  // ---- Gem ----
  private gemmer: Promise<void> | null = null; private belønnet = false;
  /** Tegningen til voksenpanelet og staffeliet: et billede i IndexedDB. Kopien tages straks, så næste streg aldrig venter. */
  private async gem() {
    if (this.t_.maengde < 250 || !this.t_.ark.c.width) return; this.t_.roligNu(); this.t_.maengde = 0; if (!this.belønnet) { this.belønnet = true; store.flowers++; memory.bloom = true; save(); }
    const c = laerred(1080, (1080 * this.ph) / this.pw), g = pen(c), k = c.width / this.pw, b = baggrund(this.bag), s = this.t_.side; g.save(); g.scale(k, k); b.tegn(g, this.pw, this.ph); g.restore(); g.drawImage(this.t_.ark.c, 0, 0, c.width, c.height);
    if (s) { g.translate(c.width / 2, c.height / 2); g.scale(k * this.t_.sk, k * this.t_.sk); omrids(g, s, 8, b.moerk ? '#fff1cf' : '#4a3f5c'); }
    await new Promise<void>((r) => c.toBlob(async (q) => { c.width = 0; if (q) await addDrawing(await q.arrayBuffer()); r(); }, 'image/jpeg', 0.86));
  }
  exit() {
    if (this.gemmer) return; if (this.dans) { void this.stopDans(); } if (this.t_.maengde < 250) return super.exit(); this.agnes.react('cheer', 2); fx.hearts(this.agnesNode.x, this.agnesNode.y - 130, 6); sfx.yes();
    const sagt = this.after(say('mal.nice')); this.gemmer = this.gem(); void Promise.race([Promise.all([this.gemmer, sagt]), this.wait(6)]).then(() => { this.exit = () => {}; super.exit(); }); // den skal nå at blive gemt, før verdenen hænger den på staffeliet
  }
  leave() { void this.gem(); this.dans?.slip(); this.dans = null; this.t_.ark.slip(); dropSprites('mal-'); }
}
const tilbage = () => bell(440, 0.2);
/** Tryllestaven, ca. 90 høj. */
function stav(g: G) { sprite(g, 'mal-stav', 120, 120, (q) => { q.rotate(0.62); clay(q, box(-6, -8, 12, 58, 6), '#8f5fdb', -8, 50, 3); clay(q, box(-6, 32, 12, 18, 6), '#fffaf0', 32, 50, 2); q.translate(0, -18); starPath(q, 27, 0.5); q.lineJoin = 'round'; q.lineWidth = 9; q.strokeStyle = q.fillStyle = '#ffcb3a'; q.stroke(); q.fill(); gloss(q, -7, -9, 6, 4, -0.5, 0.75); }, 1.5); }
/** Noget, der først kommer med en gave. */
function pakke(g: G) { g.save(); g.globalAlpha *= 0.85; clay(g, box(-34, -16, 68, 54, 8), light(PAL.purple, 0.25), -16, 38, 5); clay(g, box(-7, -16, 14, 54, 0), PAL.yellow, -16, 38, 2); clay(g, box(-40, -28, 80, 18, 6), light(PAL.purple, 0.4), -28, -10, 3); for (const s of [-1, 1]) { g.save(); g.translate(0, -30); g.rotate(s * 0.8); clay(g, path((p) => p.ellipse(0, -10, 8, 13, 0, 0, TAU)), PAL.yellow, -23, 3, 2); g.restore(); } g.restore(); }
/** Et lille mønster, der viser, hvordan spejlpapiret virker. */
function spejlkort(q: G, n: number) {
  q.save(); for (const m of spejlinger(n)) { q.save(); q.transform(m[0], m[1], m[2], m[3], 0, 0); q.lineCap = 'round'; const k = n > 2 ? 0.8 : n > 1 ? 1.05 : 1.15; q.scale(k, k); line(q, PAL.pink, 13, (p) => { p.moveTo(8, -26); p.bezierCurveTo(30, -110, 86, -90, 62, -40); p.quadraticCurveTo(44, -14, 10, -16); }); if (n < 2) { line(q, PAL.blue, 11, (p) => { p.moveTo(10, 14); p.bezierCurveTo(60, 10, 90, 50, 50, 76); p.quadraticCurveTo(24, 74, 12, 32); }); } fill(q, circle(n > 2 ? 30 : 46, n > 2 ? -118 : -62, 10), PAL.yellow); fill(q, circle(n > 1 ? 16 : 90, n > 1 ? -74 : 10, 7), PAL.green); q.restore(); }
  q.strokeStyle = 'rgba(120,90,170,.4)'; q.lineWidth = 3; q.setLineDash([3, 11]); for (let i = 0; i < n; i++) { q.save(); q.rotate((i / n) * Math.PI); q.beginPath(); q.moveTo(0, -150); q.lineTo(0, 150); q.stroke(); q.restore(); } q.restore();
}
