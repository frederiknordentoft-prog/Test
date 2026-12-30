import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, poly, shadow, sprite } from '../art/kit';
import { flower } from '../art/things';
import { say, sfx, speaking, type Line } from '../engine/audio';
import { TAU, clamp, ease, pick, rand } from '../engine/util';
import { har } from '../gaver';
import { fund } from '../hemmeligheder';
import { dyret, flok, fugl, liv, snak, type Liv } from '../liv';
import { nyt, save, store } from '../store';
import { Band, FART, KLANGE, Plan, Ur, lyd, mine, type Klang, type Lag } from '../musik/lyd';
import { ANTAL, FARVER, ikon, midt, ramt, tegnInstrument, top, type Flade } from '../musik/instrumenter';
import { GAESTER, TEMAER, bagtaeppe, dirigent, gaest, hovedtaeppe, hus, kappe, kuffert, lampe, metronom, musiker, optager, sider, straale, type Tema } from '../musik/scene';
import { SANGE, findAkkorder } from '../musik/sange';
import { OPGAVER, type OpgaveId } from '../musik/opgaver';

export interface Tone { i: number; /** Sekunder. */ d: number; /** Uden lys: skal høres. */ blind?: boolean }
/** En plads på nodebåndet: farven kan ses, være tom eller gemme sig bag et spørgsmålstegn. */
export interface Plads { i: number; vis: 'farve' | 'tom' | 'gemt' | 'spejl'; hop: number; faerdig?: boolean; /** Vist på forhånd, skal ikke spilles. */ givet?: boolean; stor?: boolean }
interface Melodi { k: Klang; stil: number; /** [ottendedel, tangent] */ n: [number, number][] }
const LINSER = [PAL.yellow, PAL.pink, '#7fe0ff', '#a8f0a0', '#c9a5ff'];
const VAERT = ['trommer', 'bas', 'harmonika', 'trompet', 'rasler', 'svaev'] as Lag[];

/** Spillestedet. Frit spil med instrumenter, band og optager, og ind imellem opgaver for øret, som pingvinen dirigerer. */
export class Musik extends Game {
  id = 'musik' as const;
  rounds = 5;
  ur = new Ur(); plan = new Plan(this.ur); band = new Band(this.ur);
  gulv = Math.round(this.h * 0.46); kant = this.h - 62;
  f: Flade = { x: 206, y: this.gulv + 18, w: this.w - 206 - 20, h: this.kant - this.gulv - 34 };
  instr: Klang = 'xylofon'; lys: number[] = Array(ANTAL).fill(0); lav = 0; med = 255;
  /** Tæppet (0 åbent, 1 lukket), instrumentet (0 væk, 1 fremme), nogen bag tæppet, bal i salen og maskinerne i venstre side. */
  st = { luk: 1, frem: 1, bul: 0, sal: 0, side: 1 };
  fri = false; baand: Plads[] = [];
  private stjerne = { x: 0, y: -120, til: -1 };
  private fingre = new Map<number, number>(); private lytter: ((i: number) => void) | null = null;
  private start: (() => void) | null = null; private naeste: (() => BotMove | null) | null = null; private forfra: (() => void) | null = null;
  private midlertidig: Node[] = []; private husk: Lag[] = []; private spor: number[] = [];
  private tempo = 1; private tema: Tema = pick(TEMAER); private gammel: Tema | null = null; rul = 0;
  private lamper: { x: number; v: number; c: number; blink: number }[] = []; private jubel = 0; private maestro = { slag: 0, glad: 0 };
  private kasse: Node[] = []; private rec: { n: { t: number; i: number }[]; fra: number; sidst: number } | null = null; private afspil = 0; private kugle = 0; private regnbue = 0;

  // ---- Scenen ----
  kulisse() {
    const { w, gulv, kant } = this;
    this.add((g) => { for (const [i, l] of this.lamper.entries()) straale(g, l.x, 78, this.vink(i), gulv - 40, LINSER[l.c], (0.34 + (this.band.spiller ? 0.2 * Math.abs(Math.sin(this.band.slag * Math.PI + i)) : 0) + l.blink * 0.4) * (1 - this.st.luk * 0.7)); if (this.kugle > 0) this.pletter(g); if (this.regnbue > 0) { g.save(); g.globalAlpha *= clamp(this.regnbue); FARVER.forEach((c, i) => line(g, c, 15, (q) => q.arc(w / 2, gulv + 60, w * 0.36 - i * 14, Math.PI, Math.PI * (1 + clamp((5 - this.regnbue) * 0.9))))); g.restore(); } }, { z: 2 });
    this.musikere();
    this.add((g) => hovedtaeppe(g, w, gulv + 12, this.st.luk, this.t, this.st.bul), { z: 6 });
    this.add((g) => sider(g, w, this.h, kant), { z: 6.5 }); this.add((g) => kappe(g, w), { z: 8.5 });
    // Projektørerne: skifter farve, kigger efter fingeren, og der bor nogen i dem
    this.lamper = [0.27, 0.4, 0.62, 0.76].map((x, i) => ({ x: w * x, v: 0, c: i, blink: 0 }));
    this.lamper.forEach((l, i) => liv(this, 'lampe', (g) => { g.translate(0, -8); lampe(g, LINSER[l.c], this.vink(i), l.blink); }, { x: l.x, y: 74, z: 8, w: 92, h: 84, hy: 4 }, [
      () => { l.c = (l.c + 1) % LINSER.length; l.blink = 1; sfx.tap(); }, () => { l.blink = 1; sfx.creak(); void this.tween(l, { v: 1.1 }, 0.4, ease.back).then(() => this.tween(l, { v: -0.9 }, 0.7, ease.inOut)).then(() => this.tween(l, { v: 0 }, 0.4)); }, () => { l.blink = 1; sfx.whoosh(); flok(this, l.x, 110, 'ildflue', 4, 24); }, () => { for (const o of this.lamper) { o.blink = 1; o.c = l.c; } sfx.magic(); },
    ], () => { l.blink = 1; flok(this, l.x, 110, 'flagermus', 2, 20); sfx.squeak(); }));
    // Tovet: et ryk ruller et nyt bagtæppe ned
    const tov = { v: 0 }; liv(this, 'tov', (g, l) => { const y = 262 + tov.v * 60; g.rotate(Math.sin(l.t * 1.3) * 0.015 + Math.sin(l.t * 10) * 0.05 * l.glad); line(g, '#c98a55', 9, (q) => { q.moveTo(0, -20); q.lineTo(0, y); }); line(g, '#e8b67c', 3, (q) => { q.moveTo(-2, -20); q.lineTo(-2, y); }); g.translate(0, y); sprite(g, 'musik-kvast', 60, 110, (q) => { q.translate(0, -26); clay(q, circle(0, 8, 15), PAL.yellow, -7, 23, 3); for (let i = -3; i <= 3; i++) line(q, i % 2 ? '#ffb52e' : PAL.yellow, 7, (p) => { p.moveTo(i * 2.5, 22); p.lineTo(i * 6, 66); }); clay(q, box(-11, 18, 22, 10, 4), '#e0525f', 18, 28, 2); }); }, { x: 196, y: 0, z: 9, w: 70, h: 330, hy: 170 }, [() => this.ryk(tov), () => this.ryk(tov), () => this.ryk(tov)], () => { this.ryk(tov); this.sandsaek(); });
    // Forhænget i siden: nogen kilder bagved
    for (const [x, k] of [[w - 34, 1], [150, 0]] as const) liv(this, 'forhaeng', (g, l) => { if (l.glad > 0) { g.globalAlpha *= l.glad * 0.6; for (let i = 0; i < 3; i++) line(g, '#ffd0c8', 5, (q) => { const u = -24 + i * 24 + Math.sin(l.t * 16 + i) * 7; q.moveTo(u, -70); q.quadraticCurveTo(u + 9, 0, u, 70); }); } }, { x, y: k ? gulv + 40 : gulv + 66, z: 6.6, w: k ? 62 : 70, h: k ? 260 : 80 }, [
      (l) => { sfx.whoosh(); fx.puff(l.x, l.y + 60, '#ffd0c8', 5); }, (l) => this.kig(l.x + (k ? -6 : 10), l.y + 60, k ? -1 : 1, pick(['killing', 'raev', 'sneugle'] as const)), (l) => { sfx.giggle(); fx.hearts(l.x, l.y, 4); }, (l) => { sfx.slide(); flok(this, l.x, l.y, 'node', 3, 20); },
    ]);
    // Kappen med frynser
    liv(this, 'kappe', () => 0, { x: w * 0.88, y: 24, z: 8.6, w: w * 0.18, h: 50 }, [(l) => { sfx.creak(); for (let i = 0; i < 7; i++) fx.emit({ x: l.x + rand(90, -90), y: 40, vy: 40, g: 160, life: 1.6, size: 9, color: '#ffe9b0', kind: 'dot' }); }, (l) => { sfx.ding(); flok(this, l.x, 60, 'sommerfugl', 2, 30); }, () => { sfx.whoosh(); void this.tween(this.st, { luk: 0.45 }, 0.4, ease.inOut).then(() => { if (this.fri) void this.tween(this.st, { luk: 0 }, 0.7, ease.back); }); }]);
    this.himmel();
    // Metronomen bestemmer, hvor hurtigt bandet spiller
    liv(this, 'metronom', (g, l) => { const p = this.band.spiller ? this.band.slag : l.t * [1.33, 1.73, 2.03][this.tempo]; g.rotate(Math.sin(l.t * 22) * 0.04 * l.glad); metronom(g, Math.sin(p * Math.PI) * (this.fri || l.glad > 0 ? 1 : 0.25), this.tempo, l.glad); }, { x: w - 176, y: gulv - 62, z: 9, s: 0.86, w: 96, h: 140, hy: -2 }, [0, 1, 2].map(() => (l: Liv) => { this.tempo = (this.tempo + 1) % 3; sfx.tick(); l.glad = 1.4; if (this.fri && !this.afspil) this.band.skift(FART[this.tempo]); fx.sparkle(l.x, l.y - 50, '#fff6d8', 6, 160); }), (l) => { sfx.boing(); this.tempo = 2; if (this.fri && !this.afspil) this.band.skift('samba'); l.poke(16); fx.sparkle(l.x, l.y - 60, '#ffd75e', 16, 360); });
    // Publikum: et tryk, og de vender sig om
    const n = Math.floor((w - 214) / 120), b = (w - 214) / n;
    for (let i = 0; i < n; i++) {
      const s = { vend: 0, arme: 0, open: 0, sov: 0 }, om = (sek = 2.2) => { void this.tween(s, { vend: 1 }, 0.25).then(() => this.wait(sek)).then(() => this.tween(s, { vend: 0 }, 0.25)); }, arme = (sek = 1.6) => { void this.tween(s, { arme: 1 }, 0.2, ease.back).then(() => this.wait(sek)).then(() => this.tween(s, { arme: 0 }, 0.3)); };
      liv(this, 'publikum', (g, l) => { const p = this.band.spiller || this.afspil ? this.band.slag : 0, op = Math.max(s.arme, this.jubel > 0 ? clamp(this.jubel * 2) * (0.7 + 0.3 * Math.sin(this.t * 9 + i)) : 0); g.translate(Math.sin(p * Math.PI + i) * 5, -Math.abs(Math.sin((p + i * 0.13) * Math.PI)) * 7 - (this.jubel > 0 ? Math.abs(Math.sin(this.t * 8 + i)) * 12 : 0)); gaest(g, i, l.t, s.vend, { open: Math.max(s.open, l.glad * 0.7), happy: l.glad > 0.2 || this.jubel > 0, arme: op, asleep: s.sov > 0.5 }); }, { x: 214 + b * (i + 0.5), y: this.h - 18, z: 30 + (i % 2) * 0.1, w: 104, h: 76, hy: -12 }, [
        () => { om(); sfx.giggle(); }, () => { om(1.4); arme(); lyd()?.klap(); sfx.squeak(); }, (l) => { arme(1); for (let k = 0; k < 7; k++) fx.emit({ x: l.x, y: l.y - 50, vx: rand(170, -170), vy: rand(-240, -420), g: 760, size: 15, color: pick(['#fff6e6', '#ffe9a8']), life: 1.2, kind: 'dot' }); sfx.pop(); }, () => { om(1.8); s.open = 1; sfx.coo(); void this.wait(1.4).then(() => { s.open = 0; }); }, () => { om(2.6); s.sov = 1; sfx.purr(); void this.wait(2.8).then(() => { s.sov = 0; }); },
      ], (l) => this.fan(i, l));
    }
    if (har('musik.disko')) liv(this, 'diskokugle', (g, l) => { line(g, '#cfd6f2', 3, (q) => { q.moveTo(0, -80); q.lineTo(0, -34); }); clay(g, circle(0, 0, 36), '#cfd6f2', -36, 36, 5); g.save(); g.clip(circle(0, 0, 36)); for (let r = -3; r <= 3; r++) for (let i = -4; i < 5; i++) { const a = (i / 9) * Math.PI + (((l.t * (0.4 + this.kugle)) % 1) * Math.PI) / 9, y = r * 11, b = Math.sqrt(Math.max(0, 1296 - y * y)), x = Math.sin(a) * b; g.fillStyle = `hsla(${(i * 53 + r * 71 + 720 + l.t * 40) % 360},85%,${74 + ((i * i + r) % 3) * 8}%,.75)`; g.fillRect(x - Math.cos(a) * 5, y - 5, Math.cos(a) * 10, 9); } g.restore(); gloss(g, -12, -15, 8, 5, -0.6, 0.8); }, { x: w * 0.51, y: 108, z: 7, w: 90, h: 100 }, [() => { this.kugle = 5; sfx.magic(); }, () => { this.kugle = 5; sfx.slide(); }, () => { this.kugle = 5; sfx.ding(); fx.sparkle(w * 0.51, 108, '#ffffff', 16, 380); }]);
  }
  private vink(i: number) { const l = this.lamper[i]; return clamp((this.w / 2 - l.x) / 900, -0.35, 0.35) + l.v + Math.sin(this.t * 0.7 + i * 2) * 0.05 + (this.band.spiller ? Math.sin(this.band.slag * Math.PI * 0.5 + i) * 0.16 : 0); }
  private pletter(g: G) { g.save(); g.globalAlpha *= clamp(this.kugle) * 0.5; for (let i = 0; i < 34; i++) { const a = i * 2.4 + this.t * 0.7, r = 60 + ((i * 53) % 480); fill(g, oval(this.w * 0.51 + Math.cos(a) * r * 1.2, 108 + Math.abs(Math.sin(a)) * r * 0.62, 13, 9, a), LINSER[i % 5]); } g.restore(); }
  /** Bandet: et tryk vækker en musiker, og et til lægger den til at sove. Under en opgave smiler de bare. */
  private musikere() {
    const hold = VAERT.filter((k) => k !== 'svaev' || har('musik.svaev')), x0 = 214, b = (this.w - x0 - 236) / hold.length;
    hold.forEach((k, i) => {
      const n = liv(this, 'band-' + k, (g, l) => { const til = this.band.til(k) || this.lader === k; if (til) { g.save(); g.globalAlpha *= 0.4; fill(g, oval(0, 4, 84, 20), '#fff3b0'); g.restore(); } musiker(g, k, this.t, til, this.band.slag, l.glad); if (har('musik.hatte')) this.hat(g, i, k); }, { x: x0 + b * (i + 0.5), y: this.gulv - 4 - (i % 2) * 8, z: 3 + (i % 2 ? 0 : 0.5), s: 0.74 * Math.min(1, b / 112), w: b / 0.74 / Math.min(1, b / 112) - 6, h: 220, hy: -92 }, [() => sfx.giggle(), () => sfx.boing(), () => sfx.squeak()]);
      const svar = n.onDown!; n.onDown = () => {
        if (this.st.luk > 0.6) return; if (!this.fri || this.afspil) { svar(); return; }
        n.tryk++; n.glad = 0.6; if (!this.band.spiller) this.band.stil = FART[this.tempo], this.band.skift(FART[this.tempo]);
        if (this.band.skiftLag(k)) { sfx.pop(); fx.emit({ x: n.x, y: n.y - 170, vy: -90, life: 1.2, size: 30, color: FARVER[i], kind: 'note' }); if (hold.every((q) => this.band.til(q))) { this.jubel = 3; this.kugle = 5; lyd()?.bifald(2); fund(this, 'musik.orkester', this.w / 2, this.gulv - 120); } } else { sfx.plop(); fx.puff(n.x, n.y - 140, '#e6e0ff', 4); }
      };
      this.bandet.set(k, n); this.plads.set(k, { x: n.x, y: n.y, scale: n.scale });
    });
  }
  bandet = new Map<Lag, Liv>(); private plads = new Map<Lag, { x: number; y: number; scale: number }>(); /** Lader som om den spiller (opgaven med den, der holder op). */ lader: Lag | null = null;
  private hat(g: G, i: number, k: Lag) { const y = { trommer: -176, bas: -184, harmonika: -182, trompet: -200, rasler: -190, svaev: -176 }[k]; g.save(); g.translate(k === 'trompet' ? -4 : 0, y); g.rotate(0.12 * (i % 2 ? 1 : -1)); sprite(g, 'musik-hat' + i, 80, 110, (q) => { const c = FARVER[(i * 2) % 8]; clay(q, poly(-25, 14, 0, -42, 25, 14), c, -42, 14, 4); for (const [x, yy] of [[-8, 2], [7, -8], [-1, -22]]) fill(q, circle(x, yy, 4), '#fffaf0'); clay(q, circle(0, -43, 9), '#fffaf0', -52, -34, 2); }); g.restore(); }
  /** Midt på bagtæppet hænger noget, der kan mere, end man tror: månen, solen, fisken eller raketten. */
  private himmel() {
    const st = { v: 0 }, x = this.w * 0.75, y = this.gulv * 0.45, ry = () => { const c = { nat: '#fff3c4', eng: '#ffe08a', hav: '#bff4ff', rum: '#ffb38a' }[this.tema]; fx.sparkle(x, y, c, 14, 320); };
    liv(this, 'himmel', (g, l) => { if (l.glad > 0) { g.globalAlpha *= l.glad * 0.7; g.rotate(l.t); for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); fill(g, poly(-6, -52, 6, -52, 0, -52 - 34 * l.glad), '#fff6c8'); } } }, { x, y, z: 0.6, w: 130, h: 110 }, [
      () => { ry(); sfx.magic(); }, () => { ry(); if (this.tema === 'hav') { flok(this, x, y, 'boble', 7, 50); } else if (this.tema === 'eng') flok(this, x, y, 'sommerfugl', 5, 40); else flok(this, x, y, 'ildflue', 7, 60); },
      () => { sfx.slide(); const n = this.add((g) => { if (this.tema === 'eng') { g.scale(-1, 1); fugl(g, this.t, PAL.blue); return; } g.rotate(0.5); starPath(g, 20, 0.5); g.fillStyle = '#ffe08a'; g.fill(); fill(g, poly(-10, -14, 10, -14, 0, -90), 'rgba(255,224,138,.4)'); }, { x, y: y - 50, z: 2.2 }); void this.tween(n, { x: x - this.w * 0.55, y: y + 60, alpha: 0 }, 1.3, ease.lin).then(() => { n.dead = true; }); }, () => { ry(); sfx.night(); void this.tween(st, { v: 1 }, 0.2); },
    ]);
  }
  private ryk(tov: { v: number }) {
    sfx.creak(); void this.tween(tov, { v: 1 }, 0.16, ease.out).then(() => this.tween(tov, { v: 0 }, 0.5, ease.elastic));
    if (this.gammel) return; this.gammel = this.tema; this.tema = TEMAER[(TEMAER.indexOf(this.tema) + 1) % TEMAER.length]; this.rul = 0; sfx.slide(false);
    void this.tween(this as Musik, { rul: 1 }, 0.7, ease.bounce).then(() => { this.gammel = null; sfx.snap(); });
  }
  /** Fem hurtige ryk: sandsækken suser ned, og en mus står ovenpå. */
  private sandsaek() {
    const n = this.add((g) => { line(g, '#c98a55', 6, (q) => { q.moveTo(0, -600); q.lineTo(0, -34); }); sprite(g, 'musik-sandsaek', 110, 130, (q) => { clay(q, path((p) => { p.moveTo(-12, -40); p.bezierCurveTo(-46, -20, -46, 44, 0, 46); p.bezierCurveTo(46, 44, 46, -20, 12, -40); p.closePath(); }), '#d9b98a', -40, 46, 5); clay(q, box(-13, -46, 26, 12, 5), '#e0525f', -46, -34, 2); starPath(q, 12); q.fillStyle = '#e0525f'; q.fill(); }); g.save(); g.translate(0, -38); g.scale(0.32, 0.32); dyret(g, 'musik-saekdyr', 'pindsvin', { t: this.t, happy: true, open: 0.6, sit: true }, 0.4); g.restore(); }, { x: 262, y: -120, z: 9.5, hitW: 110, hitH: 160, bag: true });
    n.onDown = () => { sfx.giggle(); fx.hearts(n.x, n.y - 60, 4); n.poke(10); }; sfx.slide(false);
    void this.tween(n, { y: 190 }, 0.7, ease.bounce).then(() => { sfx.boing(); fund(this, 'musik.sandsaek', n.x, n.y); return this.wait(3.4); }).then(() => this.tween(n, { y: -160 }, 0.8, ease.in)).then(() => { n.dead = true; });
  }
  private kig(x: number, y: number, s: number, id: 'killing' | 'raev' | 'sneugle') { const n = this.add((g) => { g.scale(0.5, 0.5); dyret(g, 'musik-kig' + id, id, { t: this.t, happy: true, open: 0.4 }, 0.5); }, { x: x - s * 60, y, z: 6.4, rot: s * 0.3, bag: true, hitW: 70, hitH: 90, hitY: -40 }); n.onDown = () => { sfx.giggle(); fx.hearts(n.x, n.y - 80, 3); }; sfx.squeak(); void this.tween(n, { x: x + s * 26 }, 0.35, ease.back).then(() => this.wait(1.5)).then(() => this.tween(n, { x: x - s * 80 }, 0.3, ease.in)).then(() => { n.dead = true; }); }
  /** Fem tryk på den samme gæst: så kravler den op på scenen og danser. */
  private fan(i: number, l: Liv) {
    if (l.on) return; l.on = 1; l.alpha = 0; const o = GAESTER[i % GAESTER.length], n = this.add((g) => { g.rotate(Math.sin(this.t * 9) * 0.12); dyret(g, 'musik-fan' + i, o.dyr, { t: this.t, happy: true, open: 0.7, seed: i }, 0.6); }, { x: l.x, y: this.h + 20, z: 40, scale: 0.66, bag: true, hitW: 150, hitH: 180, hitY: -90 }), st = { p: 0 }, x1 = clamp(l.x, 280, this.w - 260), y1 = this.gulv + 6; sfx.boing();
    n.onDown = () => { sfx.giggle(); fx.hearts(n.x, n.y - 120, 5); n.poke(12); }; n.update = () => { if (st.p < 1) { n.y = this.h + 20 + (y1 - this.h - 20) * st.p - Math.sin(st.p * Math.PI) * 150; n.x = l.x + (x1 - l.x) * st.p; } else n.y = y1 - Math.abs(Math.sin(this.t * 7)) * 26; };
    void this.tween(st, { p: 1 }, 0.8, ease.lin).then(() => { fx.sparkle(n.x, n.y - 80, '#ffd75e', 18, 360); this.jubel = 2; lyd()?.bifald(1.8, 0.8); fund(this, 'musik.fan', n.x, n.y - 90); return this.wait(4.5); }).then(() => { n.update = undefined; sfx.slide(false); return this.tween(n, { y: this.h + 200 }, 0.6, ease.in); }).then(() => { n.dead = true; l.on = 0; void this.tween(l, { alpha: 1 }, 0.3); });
  }

  setup() {
    this.agnesNode.z = 45;
    this.add((g) => { if (this.st.frem < 0.01) return; g.translate(0, (1 - this.st.frem) * (this.h * 0.7)); tegnInstrument(g, this.instr, this.f, this); }, { z: 10 });
    this.add((g) => this.tegnBaand(g), { z: 12 }); this.add((g) => this.tegnStjerne(g), { z: 40 });
    const d = this.add((g) => { dirigent(g, this.t, this.maestro.slag, this.maestro.glad); }, { x: this.w - 74, y: this.gulv - 12, z: 9.2, hitW: 128, hitH: 176, hitY: -66, tag: 'dirigent' });
    d.update = (dt) => { this.maestro.glad -= dt; this.maestro.slag = this.band.spiller || this.maestro.glad > 0 ? Math.sin(this.t * 8) * 0.5 : this.fri && this.t % 6 < 1 ? Math.sin(this.t * 14) * 0.4 : 0; if (this.fri && this.t % 6 < dt) d.poke(4); };
    d.onDown = () => { this.maestro.glad = 1.2; if (this.start) { sfx.ding(); this.start(); } else { sfx.tap(); this.repeat(); } };
    // Kufferten og båndoptageren
    this.add((g) => { g.translate((this.st.side - 1) * 190, 0); kuffert(g, this.t, (q) => ikon(q, this.instr)); }, { x: 78, y: 214, z: 20, hitW: 132, hitH: 116, tag: 'kuffert' }).onDown = () => { if (this.fri) this.aabnKasse(); };
    this.add((g) => { g.translate((this.st.side - 1) * 210, 0); optager(g, this.t, (this.rec || this.afspil ? this.t * 3 : 0) + this.rul0, !!this.rec, !!this.afspil, !!this.melodi); }, { x: 94, y: 356, z: 20 });
    for (const s of [-1, 1]) { const n = this.add(() => 0, { x: 94 + s * 42, y: 362, z: 21, hitW: 82, hitH: 124, tag: s < 0 ? 'optag' : 'afspil' }); n.onDown = () => { if (!this.fri) return; if (s < 0) this.optag(); else this.spilMelodi(); }; }
  }
  private rul0 = 0;
  get melodi() { return store.eget['musik.melodi'] as Melodi | undefined; }
  private tegnBaand(g: G) {
    const n = this.baand.length; if (!n) return; const b = Math.min(62, (this.w - 330) / n), W = b * n + 46, r = Math.min(23, b * 0.4); g.translate(this.w / 2, 166);
    sprite(g, `musik-baand${Math.round(W)}`, W + 30, 110, (q) => { shadow(q, 0, 42, W / 2, 0.25); clay(q, box(-W / 2, -38, W, 76, 34), '#fffaf0', -38, 38, 5); for (let i = -2; i <= 2; i++) line(q, 'rgba(59,47,74,.13)', 2.5, (p) => { p.moveTo(-W / 2 + 20, i * 11); p.lineTo(W / 2 - 20, i * 11); }); });
    this.baand.forEach((p, i) => {
      const nu = this.baand.findIndex((q) => !q.faerdig && !q.givet) === i, x = (i - (n - 1) / 2) * b, k = r * (p.stor ? 1.16 : 0.94) * (1 + p.hop * 0.3); g.save(); g.translate(x, -p.hop * 16 - (nu && this.lytter ? Math.abs(Math.sin(this.t * 5)) * 7 : 0));
      const c = FARVER[p.i], gemt = !p.faerdig && p.vis !== 'farve';
      if (nu && this.lytter) { g.strokeStyle = '#ffcb3a'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, k + 6, 0, TAU); g.stroke(); }
      if (gemt) { clay(g, circle(0, 0, k), '#e6def0', -k, k, 3); if (p.vis === 'gemt' || p.vis === 'spejl') { g.save(); g.scale(k / 23, k / 23); line(g, '#9b8fb0', 5.5, (q) => { q.moveTo(-6.5, -5); q.bezierCurveTo(-6, -15, 9, -13, 6.5, -4); q.bezierCurveTo(5, 0, 0, 0, 0, 5.5); }); fill(g, circle(0, 13, 3.4), '#9b8fb0'); g.restore(); } }
      else { clay(g, circle(0, 0, k), c, -k, k, 3.5); gloss(g, -k * 0.35, -k * 0.45, k * 0.28, k * 0.16); if (p.faerdig) { g.scale(k / 23, k / 23); line(g, '#fffaf0', 5.5, (q) => { q.moveTo(-9, 1); q.lineTo(-2, 8); q.lineTo(10, -7); }); } }
      g.restore();
    });
  }
  private tegnStjerne(g: G) { if (this.stjerne.til < 0) return; g.translate(this.stjerne.x, this.stjerne.y - Math.abs(Math.sin(this.t * 5)) * 22); g.rotate(Math.sin(this.t * 3) * 0.15); sprite(g, 'musik-stjerne', 130, 130, (q) => { q.shadowColor = 'rgba(255,220,90,.95)'; q.shadowBlur = 20; q.beginPath(); starPath(q, 36, 0.52); q.lineJoin = 'round'; q.lineWidth = 11; q.strokeStyle = q.fillStyle = '#ffd23f'; q.stroke(); q.shadowColor = 'transparent'; q.fill(); gloss(q, -9, -13, 7, 4, -0.5, 0.7); }); }
  drawBack(g: G) {
    const y = this.gulv - 30; if (this.gammel) bagtaeppe(g, this.gammel, this.w, y); g.save(); if (this.gammel) g.translate(0, -(1 - this.rul) * (y + 10)); bagtaeppe(g, this.tema, this.w, y); if (this.gammel) clay(g, box(0, y - 9, this.w, 16, 6), '#e0a56e', y - 9, y + 7, 3); g.restore(); hus(g, this.w, this.h, this.gulv, this.kant);
  }

  // ---- At spille ----
  get spilbar() { return this.st.frem > 0.9 && !this.finished && !this.kasse.length; }
  down(id: number, x: number, y: number) {
    if (this.spilbar) { const i = ramt(this.instr, this.f, x, y, this.lav); if (i >= 0) { this.idle = 0; this.finger = { x, y, t: this.t }; this.fingre.set(id, i); this.tast(i); return; } }
    super.down(id, x, y);
  }
  rawMove(id: number, x: number, y: number) {
    const var_ = this.fingre.get(id); if (var_ === undefined || !this.spilbar) return; const i = ramt(this.instr, this.f, x, y, this.lav); if (i === var_) return; this.fingre.set(id, i); if (i < 0) return;
    // Et hurtigt stryg må ikke springe tangenter over
    if (var_ >= 0 && this.instr !== 'trommer' && Math.abs(i - var_) > 1 && i % 1 === 0) { const s = Math.sign(i - var_); for (let k = Math.round(var_) + s; k !== i && k >= 0 && k < ANTAL; k += s) this.tast(k); } this.tast(i);
  }
  rawUp(id: number) { this.fingre.delete(id); }
  /** Lyd og lys på én tangent. */
  slaa(i: number, v = 1, t?: number, len?: number) { lyd()?.spil(this.instr, this.lav + i, i, t, v, len); }
  blink(i: number, lys = 1) { this.lys[i] = lys; if (lys > 0.4) { const p = top(this.instr, this.f, Math.floor(i)); fx.emit({ x: p.x, y: p.y, vx: rand(50, -50), vy: rand(-150, -230), life: 1.2, size: 30, color: FARVER[Math.floor(i)], kind: 'note', drag: 0.5 }); } }
  private tast(i: number) {
    if (!this.fri && !(this.med >> Math.floor(i) & 1)) { sfx.tick(); return; } if (!this.fri) i = Math.floor(i);
    this.slaa(i); this.blink(i); if (this.rec) { this.rec.n.push({ t: this.ur.pos, i }); this.rec.sidst = this.ur.pos; if (this.rec.n.length >= 48) this.optag(); }
    this.lytter?.(i); if (!this.fri) return;
    this.spor.push(i); if (this.spor.length > 14) this.spor.shift(); const s = this.spor.slice(-8);
    if (s.length === 8 && s.every((v, k) => v === k)) { this.regnbue = 5; sfx.grow(); fund(this, 'musik.trappe', this.w / 2, this.gulv - 60); }
    const S = SANGE.find((q) => { const m = q.m.flat().map(([n]) => n - (q.lav ?? 0)); return this.spor.length >= 9 && this.spor.slice(-9).every((v, k) => v === m[k]); }); if (S) this.nattergal(S.navn);
  }
  /** Spiller hun en rigtig sang helt uden hjælp, kommer nattergalen og synger med. */
  private nattergal(navn: Line) { this.spor = []; const n = this.add((g) => { g.scale(1.5, 1.5); fugl(g, this.t, '#c98a55', n.x > this.w * 0.52); if (n.x <= this.w * 0.52) { starPath(g, 8); g.fillStyle = '#ffd75e'; g.fill(); } }, { x: this.w + 60, y: 120, z: 41 }); void this.tween(n, { x: this.w * 0.5, y: this.gulv - 90 }, 1.3, ease.out).then(() => { this.jubel = 3; lyd()?.bifald(); [4, 7, 9, 7, 11, 9, 7].forEach((k, i) => { lyd()?.spil('glas', k, 0, (lyd()?.nu ?? 0) + i * 0.13, 0.5); }); fund(this, 'musik.nattergal', n.x, n.y); return this.wait(2.4); }).then(() => { snak(navn); return this.tween(n, { x: -80, y: 60 }, 1.4, ease.in); }).then(() => { n.dead = true; }); }

  // ---- Til opgaverne ----
  sig(...l: Line[]) { return this.ask(...l); }
  /** Den hjælpende hånd og robotten peger det samme sted hen. */
  peg(f: (() => Pt | null) | null, forkert?: () => Pt | null) { this.hint = f ? () => { const p = f(); return p && { from: p }; } : null; this.naeste = f ? () => { const p = f(), q = forkert?.(); return p && (q ? { tap: p, wrong: { tap: q } } : { tap: p }); } : null; }
  pegTraek(f: (() => [Pt, Pt] | null) | null) { this.hint = f ? () => { const p = f(); return p && { from: p[0], to: p[1] }; } : null; this.naeste = f ? () => { const p = f(); return p && { drag: p }; } : null; }
  bot(): BotMove | null { return this.finished ? null : this.naeste?.() ?? null; }
  /** Når Agnes eller pingvinen trykkes, siges opgaven igen, og lyden spilles forfra. */
  igen(f: (() => void) | null) { this.forfra = f; }
  repeat() { const f = this.forfra; if (!f) { super.repeat(); return; } void this.after(say(...this.prompt)).then(() => { if (this.forfra === f && !speaking) f(); }); }
  /** Det, der gentages, når hun ikke har svaret længe. */
  huskSig(l: Line[]) { this.prompt = l; }
  ting(n: Node) { this.midlertidig.push(n); return n; }
  ryd() { for (const n of this.midlertidig) { n.enabled = false; void this.tween(n, { scale: 0 }, 0.25, ease.in).then(() => { n.dead = true; }); } this.midlertidig = []; }
  /** Gør scenen klar til en opgave: tæppe, instrument, laveste tone og hvilke tangenter der er med. */
  async klar(o: { instr?: Klang; lav?: number; med?: number; luk?: number; frem?: number; band?: number }) {
    const frem = o.frem ?? 1, nyt = o.instr && o.instr !== this.instr; this.med = o.med ?? 255; this.igen(null); this.peg(null);
    if (this.st.frem > 0.1 && (nyt || !frem)) { sfx.slide(false); await this.tween(this.st, { frem: 0 }, 0.35, ease.in); }
    if (o.instr) this.instr = o.instr; this.lav = o.lav ?? 0; this.lys.fill(0);
    const v: Promise<void>[] = []; if (Math.abs(this.st.luk - (o.luk ?? 0)) > 0.01) { sfx.whoosh(); v.push(this.tween(this.st, { luk: o.luk ?? 0 }, 0.6, ease.inOut)); }
    if (frem && this.st.frem < 1) { sfx.slide(); v.push(this.tween(this.st, { frem: 1 }, 0.5, ease.back)); } await Promise.all(v);
  }
  /** Musikerne går frem på scenen og bliver store, eller tilbage på deres pladser. */
  frem(ja: boolean, hold = [...this.bandet.keys()]) { const b = this.f.w / hold.length; for (const [k, n] of this.bandet) { const h = this.plads.get(k)!, i = hold.indexOf(k), s = Math.min(1.12, b / 172); void this.tween(n, ja && i >= 0 ? { x: this.f.x + b * (i + 0.5), y: this.kant - 26, scale: s } : h, 0.6, ease.inOut); n.z = ja && i >= 0 ? 13 + i * 0.1 : 3 + (i % 2) * 0.1; } }
  /** Et øjeblik på uret. */
  paa(at: number) { return new Promise<void>((r) => this.plan.laeg({ at, vis: r })); }
  /** Spiller toner med lyd og lys og viser dem på nodebåndet fra plads nr. fra. */
  async fremfoer(t: Tone[], o: { fra?: number; v?: number; pause?: number } = {}) {
    let at = this.ur.pos + 0.25; for (const [k, n] of t.entries()) { if (n.i >= 0) this.plan.laeg({ at, lyd: (l, q) => l.spil(this.instr, this.lav + n.i, n.i, q, o.v ?? 0.9, n.d), vis: () => { if (!n.blind) this.blink(n.i); const p = this.baand[(o.fra ?? 0) + k]; if (p) p.hop = 1; } }); at += n.d; }
    await this.paa(at + (o.pause ?? 0.25));
  }
  /** Næste tangent, hun trykker på. */
  naesteTast() { return new Promise<number>((r) => { this.lytter = (i) => { this.lytter = null; r(i); }; }); }
  stop() { this.lytter = null; }
  midt(i: number) { return midt(this.instr, this.f, i); }
  stjernePaa(i: number) { const s = this.stjerne; if (i < 0) { s.til = -1; return; } const p = top(this.instr, this.f, i), ny = s.til < 0; s.til = i; if (ny) { s.x = p.x; s.y = -80; } void this.tween(s, { x: p.x, y: p.y - 26 }, 0.26, ease.back); }
  /** Hele bandet spiller en sang, og hendes instrument har melodien. Hun må gerne spille med. */
  async koncert(noter: { at: number; i: number; d: number }[], stil: Band['stil'], s16: number, akkorder: Band['akkorder'], op: number, slut: number) {
    const hold = [...this.bandet.keys()].filter((k) => k !== 'trompet' && k !== 'svaev'); this.band.stop(); this.band.start(stil, s16, this.ur.pos + 0.5 + op, akkorder); for (const k of hold) this.band.taend(k); const t0 = this.band.at - op; this.st.sal = 1; this.kugle = Math.max(this.kugle, har('musik.disko') ? slut : 0);
    for (const n of noter) this.plan.laeg({ at: t0 + n.at, lyd: (l, q) => l.spil(this.instr, this.lav + n.i, Math.floor(n.i), q, 1, n.d), vis: () => this.blink(n.i) });
    await this.paa(t0 + slut);
  }
  async bifald() { this.st.sal = 0; this.jubel = 2.4; this.maestro.glad = 2; lyd()?.bifald(); this.agnes.react('cheer', 2); for (let i = 0; i < 5; i++) void this.wait(i * 0.16).then(() => this.buket()); await this.wait(1.7); }
  /** En blomst kastes op på scenen. Den kan samles op. */
  private buket() { const x0 = rand(this.w - 80, 260), x1 = rand(this.w - 240, 260), st = { p: 0 }, k = Math.floor(rand(3)), c = pick([PAL.pink, PAL.yellow, PAL.purple, PAL.orange]), y1 = this.gulv + rand(20, 4), n = this.add((g) => { g.rotate(1.2 + st.p * 6); g.translate(0, 26); flower(g, k, c, 1.05); }, { x: x0, y: this.h - 40, z: 11, bag: true, hitW: 70, hitH: 60 }); n.update = () => { if (st.p < 1) { n.x = x0 + (x1 - x0) * st.p; n.y = this.h - 40 + (y1 - this.h + 40) * st.p - Math.sin(st.p * Math.PI) * 240; } }; n.onDown = () => { sfx.count(1 + k); fx.sparkle(n.x, n.y, c, 9, 220); n.dead = true; }; void this.tween(st, { p: 1 }, 0.9, ease.lin).then(() => this.wait(7)).then(() => this.tween(n, { alpha: 0 }, 0.5)).then(() => { n.dead = true; }); }

  // ---- Forløbet ----
  async intro() { this.agnes.react('wave'); void this.wait(0.1).then(() => this.tween(this.st, { luk: 0 }, 1.1, ease.inOut)); sfx.slide(); void this.ask('musik.intro'); }
  /** Fri leg, til hun trykker på pingvinen, eller til hænderne har været stille lidt. */
  private async friLeg(i: number) {
    await this.klar({ instr: this.instr, lav: 0 }); this.fri = true; this.prompt = [i ? 'musik.klar' : 'musik.intro']; if (i) { if (!speaking && i < 3) void this.ask(i === 1 ? 'musik.fri' : 'musik.klar'); for (const k of this.husk) this.band.taend(k); if (this.husk.length) this.band.start(FART[this.tempo]); }
    const d = () => ({ x: this.w - 74, y: this.gulv - 78 }); this.naeste = () => ({ tap: d() });
    await new Promise<void>((r) => { this.start = r; }); this.start = null; this.naeste = null;
    if (this.rec) this.optag(); this.stopMelodi(); this.lukKasse(); this.husk = [...this.bandet.keys()].filter((k) => this.band.til(k)); this.band.stop(); this.fri = false; this.spor = [];
  }
  async round(i: number) {
    await this.friLeg(i); this.mistakes = 0; this.hints = 0; this.idle = 0; this.maestro.glad = 1.5;
    const L = this.level, valg = (Object.keys(OPGAVER) as OpgaveId[]).filter((k) => OPGAVER[k].fra <= L), k = this.tving ?? nyt('musik.opgave', valg, Math.min(4, valg.length - 2));
    await OPGAVER[k].spil(this); this.peg(null); this.igen(null); this.stop(); this.stjernePaa(-1);
    await this.bifald(); this.baand = []; this.lader = null; this.ryd();
  }
  /** Til afprøvning: en bestemt opgave hver gang. */ tving: OpgaveId | null = (new URLSearchParams(location.search).get('opgave') as OpgaveId) || null;
  async party() { this.baand = []; void this.tween(this.st, { frem: 0, luk: 0 }, 0.5, ease.in); this.band.start('pop'); for (const k of this.bandet.keys()) this.band.taend(k); this.jubel = 4; return super.party(); }

  // ---- Kufferten ----
  private aabnKasse() {
    if (this.kasse.length) { this.lukKasse(); return; } sfx.creak(); void this.after(say('musik.kasse')); const cx = this.w / 2 + 60, cy = this.h * 0.47, W = 172, H = 178;
    const bg = this.add((g) => sprite(g, 'musik-kasse', W * 4 + 90, H * 2 + 100, (q) => { shadow(q, 0, H + 34, W * 2, 0.3); clay(q, box(-W * 2 - 28, -H - 26, W * 4 + 56, H * 2 + 52, 44), '#c9743f', -H - 26, H + 26, 10); fill(q, box(-W * 2 - 10, -H - 8, W * 4 + 20, H * 2 + 16, 32), '#8a4a2c'); }), { x: cx, y: cy, z: 600, hitW: W * 4 + 56, hitH: H * 2 + 52 }); bg.onDown = () => {}; const slør = this.add((g) => { g.fillStyle = 'rgba(46,31,71,.35)'; g.fillRect(-this.w, -this.h, this.w * 2, this.h * 2); }, { x: this.w / 2, y: this.h / 2, z: 590, hitW: this.w * 2, hitH: this.h * 2, alpha: 0 }); slør.onDown = () => this.lukKasse(); void this.tween(slør, { alpha: 1 }, 0.25);
    const M = mine(); this.kasse = [slør, bg, ...KLANGE.map((k, i) => { const har_ = M.includes(k), n = this.add((g) => { sprite(g, 'musik-kort' + k + har_ + (this.instr === k), W, H, (q) => { clay(q, box(-W / 2 + 8, -H / 2 + 8, W - 16, H - 16, 28), har_ ? (this.instr === k ? '#ffe08a' : '#fffaf0') : '#b98a6a', -H / 2 + 8, H / 2 - 8, 6); }); g.save(); g.scale(1.12, 1.12); if (har_) ikon(g, k); else sprite(g, 'musik-pakke', 130, 130, (q) => { clay(q, box(-38, -20, 76, 58, 8), PAL.purple, -20, 38, 5); clay(q, box(-44, -34, 88, 20, 6), '#b48cf0', -34, -14, 3); fill(q, box(-7, -34, 14, 72, 0), PAL.yellow); for (const s of [-1, 1]) clay(q, oval(s * 14, -44, 15, 9, s * -0.4), PAL.yellow, -53, -35, 2); }); g.restore(); }, { x: cx + ((i % 4) - 1.5) * W, y: cy + (i < 4 ? -0.5 : 0.5) * H, z: 610, scale: 0, hitW: W - 8, hitH: H - 8, tag: 'klang:' + k }); void this.tween(n, { scale: 1 }, 0.3, ease.back, i * 0.03);
      n.onDown = () => { if (!har_) { sfx.boing(); n.poke(10); void say('musik.kasse.gave'); return; } this.lukKasse(); void this.vaelg(k); }; return n; })];
  }
  private lukKasse() { for (const n of this.kasse) { n.enabled = false; void this.tween(n, n.hitW > this.w ? { alpha: 0 } : { scale: 0 }, 0.2, ease.in).then(() => { n.dead = true; }); } this.kasse = []; }
  private async vaelg(k: Klang) { if (this.rec) this.optag(); void say(`musik.i.${k}` as Line); if (k !== this.instr) { sfx.slide(false); await this.tween(this.st, { frem: 0 }, 0.3, ease.in); if (!this.fri) return; this.instr = k; this.lys.fill(0); sfx.slide(); await this.tween(this.st, { frem: 1 }, 0.5, ease.back); } if (!this.fri) return; [0, 2, 4, 7].forEach((i, n) => this.plan.laeg({ at: this.ur.pos + 0.1 + n * 0.12, lyd: (l, t) => l.spil(k, i, i, t, 0.6, 0.2), vis: () => this.blink(i, 0.9) })); }

  // ---- Båndoptageren: hendes egen melodi ----
  private optag() {
    if (!this.rec) { this.stopMelodi(); this.rec = { n: [], fra: this.ur.pos, sidst: this.ur.pos }; sfx.ding(); void say('musik.optag.1'); return; }
    const r = this.rec.n; this.rec = null; sfx.snap(); if (r.length < 2) { void say('musik.optag.tom'); return; }
    // Tonerne lægges på nærmeste ottendedel, og lange pauser kortes af, så bandet kan spille med
    const u = 60 / 104 / 2, n: [number, number][] = []; let p = 0; r.forEach((q, i) => { if (i) { const d = Math.round((q.t - r[i - 1].t) / u); p += q.t - r[i - 1].t < 0.06 ? 0 : clamp(d, 1, 4); } if (!n.some(([a, b]) => a === p && b === q.i)) n.push([p, q.i]); });
    store.eget['musik.melodi'] = { k: this.instr, stil: this.tempo, n } satisfies Melodi; save(); fx.sparkle(94, 330, '#ffd75e', 16, 320); void say('musik.optag.gemt');
  }
  private spilMelodi() {
    if (this.rec) this.optag(); if (this.afspil) { this.stopMelodi(); return; } const m = this.melodi; if (!m) { sfx.boing(); void say('musik.optag.foerst'); return; }
    const id = (this.afspil = this.ur.pos + 0.001); this.husk = [...this.bandet.keys()].filter((k) => this.band.til(k)); sfx.pop(); void this.afvikl(m, id);
  }
  private async afvikl(m: Melodi, id: number) {
    if (this.instr !== m.k) { await this.tween(this.st, { frem: 0 }, 0.25, ease.in); if (this.afspil !== id) return; this.instr = m.k; await this.tween(this.st, { frem: 1 }, 0.4, ease.back); if (this.afspil !== id) return; }
    const takter = Math.max(1, Math.ceil((m.n.at(-1)![0] + 1) / 8)), stil = FART[m.stil] ?? 'pop', s16 = 60 / { rolig: 80, pop: 104, samba: 122, vals: 104, seks: 104 }[stil] / 4, u = s16 * 2, L = takter * 8, ak = findAkkorder(m.n.map(([at, trin]) => ({ at, trin })), takter, 8);
    const om = takter > 3 ? 1 : 2, noter = Array.from({ length: om }, (_, o) => m.n.map(([a, i], k) => ({ at: (o * L + a) * u, i, d: clamp((m.n[k + 1]?.[0] ?? a + 2) - a, 1, 3) * u }))).flat();
    this.jubel = 1; await this.koncert(noter, stil, s16, ak, 0, L * om * u); if (this.afspil !== id) return; this.st.sal = 0; this.jubel = 2.5; lyd()?.bifald(); this.stopMelodi();
  }
  private stopMelodi() { if (!this.afspil) return; this.afspil = 0; this.plan.ryd(); this.band.stop(); this.st.sal = 0; if (this.fri && this.husk.length) { for (const k of this.husk) this.band.taend(k); this.band.start(FART[this.tempo]); } }

  update(dt: number) {
    this.ur.step(dt); this.plan.step(); this.band.dæmp(speaking ? 0.34 : 1); this.band.step();
    for (const k in this.lys) this.lys[k] = Math.max(0, this.lys[k] - dt * (this.instr === 'harpe' || this.instr === 'glas' ? 1.5 : 2.6)); for (const p of this.baand) p.hop = Math.max(0, p.hop - dt * 3); for (const l of this.lamper) l.blink = Math.max(0, l.blink - dt * 1.4);
    this.st.side += ((this.fri || this.finished ? 1 : 0) - this.st.side) * (1 - Math.exp(-7 * dt)); this.jubel -= dt; this.kugle -= dt; this.regnbue -= dt; if (this.rec || this.afspil) this.rul0 += dt * 0.001;
    if (this.st.sal || this.afspil) { if (Math.random() < dt * 3) flok(this, rand(this.w - 120, 240), this.gulv - 40, 'node', 1, 10); }
    if (this.rec && (this.ur.pos - this.rec.fra > 26 || (this.rec.n.length > 2 && this.ur.pos - this.rec.sidst > 5))) this.optag();
    if (this.start && this.idle > 9.4 && !this.afspil && !this.rec && !speaking && !this.kasse.length) this.start(); // hænderne er stille: pingvinen begynder selv
  }
  leave() { this.plan.ryd(); this.band.stop(); }
}
